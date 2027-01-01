import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { locateThemePackage, readBaseline } from './baseline.mjs'
import { isColor } from './color.mjs'
import { contractDetail, contractPackages, inspectContracts, verifiedHost } from './host-contract.mjs'
import { PRESERVED_FAMILIES } from './palette.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

function parseArgs(argv) {
  const out = { mode: 'check', json: false, reportFile: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--packages') out.mode = 'packages'
    else if (arg === '--verified') out.mode = 'verified'
    else if (arg === '--json') out.json = true
    else if (arg === '--report-file') {
      const next = argv[++i]
      if (!next) throw new Error('缺少 --report-file 参数路径')
      out.reportFile = next
    } else {
      throw new Error(`未知参数：${arg}`)
    }
  }
  return out
}

function diffBaselineTokens(baseline, shippedTokens, shippedReport) {
  const candidateNames = new Set([
    ...Object.keys(baseline.modes.light ?? {}),
    ...Object.keys(baseline.modes.dark ?? {}),
    ...Object.keys(baseline.shiki?.light ?? {}),
    ...Object.keys(baseline.shiki?.dark ?? {}),
  ])
  const removedShipped = Object.keys(shippedTokens)
    .filter((name) => !candidateNames.has(name))
    .sort()
  const addedRamps = (baseline.ramps ?? [])
    .filter((name) => shippedTokens[name] === undefined && !PRESERVED_FAMILIES.some((p) => name.startsWith(p)))
    .sort()
  const semanticDelta = (baseline.semantic?.length ?? 0) - (shippedReport.counts?.semantic ?? 0)
  const rampsDelta = (baseline.ramps?.length ?? 0) - (shippedReport.counts?.ramps ?? 0)
  const uncoveredLiteralSemantic = (baseline.semantic ?? [])
    .filter((name) => {
      if (shippedTokens[name] !== undefined) return false
      if (name.startsWith('--dsw-menu-')) return false
      if (!name.startsWith('--dsw-alias-') && !name.startsWith('--dsw-specific-')) return false
      const lv = baseline.modes.light?.[name]
      const dv = baseline.modes.dark?.[name]
      return (typeof lv === 'string' && !lv.includes('var(') && isColor(lv))
        || (typeof dv === 'string' && !dv.includes('var(') && isColor(dv))
    })
    .sort()

  return {
    candidateRamps: baseline.ramps?.length ?? 0,
    candidateSemantic: baseline.semantic?.length ?? 0,
    removedShipped,
    addedRamps,
    rampsDelta,
    semanticDelta,
    uncoveredLiteralSemantic,
  }
}

function buildMarkdown({ verified, candidate, channel, hasDrift, failedContracts, tokenDiff, rows }) {
  const lines = [
    `## DSH 宿主漂移巡检 · \`${channel}\``,
    '',
    '| 维度 | 结果 |',
    '|---|---|',
    `| 已验证桌面版本 | \`${verified}\` |`,
    `| 候选版本 | \`${candidate}\` |`,
    `| 契约通过 | ${rows.length - failedContracts.length}/${rows.length} |`,
    `| 已发布 token 缺失 | ${tokenDiff.removedShipped.length} |`,
    `| 新增非保留 ramp | ${tokenDiff.addedRamps.length}（Δramps ${tokenDiff.rampsDelta >= 0 ? '+' : ''}${tokenDiff.rampsDelta}） |`,
    `| semantic 数量变化 | Δsemantic ${tokenDiff.semanticDelta >= 0 ? '+' : ''}${tokenDiff.semanticDelta}（候选 ${tokenDiff.candidateSemantic}） |`,
    `| 未覆盖字面量 semantic | ${tokenDiff.uncoveredLiteralSemantic.length} |`,
    `| 漂移判定 | ${hasDrift ? '检测到漂移，请核查' : '无漂移'} |`,
  ]
  if (failedContracts.length > 0) {
    lines.push('', '### 失败契约', '')
    for (const row of failedContracts) {
      lines.push(`- **${row.label}**：${contractDetail(row)}`)
    }
  }
  if (tokenDiff.removedShipped.length > 0) {
    lines.push('', '### 缺失的已发布 token', '', ...tokenDiff.removedShipped.map((t) => `- \`${t}\``))
  }
  if (tokenDiff.addedRamps.length > 0) {
    lines.push('', '### 新增色阶 ramp', '', ...tokenDiff.addedRamps.slice(0, 40).map((t) => `- \`${t}\``))
    if (tokenDiff.addedRamps.length > 40) lines.push(`- …（其余 ${tokenDiff.addedRamps.length - 40} 项省略）`)
  }
  if (tokenDiff.uncoveredLiteralSemantic.length > 0) {
    lines.push('', '<details><summary>候选版本中未覆盖的字面量 semantic token（' + tokenDiff.uncoveredLiteralSemantic.length + '）</summary>', '')
    for (const t of tokenDiff.uncoveredLiteralSemantic.slice(0, 80)) lines.push(`- \`${t}\``)
    if (tokenDiff.uncoveredLiteralSemantic.length > 80) lines.push(`- …（其余 ${tokenDiff.uncoveredLiteralSemantic.length - 80} 项省略）`)
    lines.push('', '</details>')
  }
  lines.push('', '<details><summary>完整契约结果（' + rows.length + ' 项）</summary>', '')
  for (const row of rows) lines.push(`- ${row.pass ? '通过' : '失败'} **${row.label}** · ${contractDetail(row)}`)
  lines.push('', '</details>')
  return lines.join('\n')
}

let args
try {
  args = parseArgs(process.argv.slice(2))
} catch (error) {
  console.error(`${error.message}\n用法：npm run host:drift [-- --packages | --verified | --json | --report-file <path>]`)
  process.exit(2)
}

if (args.mode === 'packages') {
  console.log(contractPackages.join('\n'))
} else if (args.mode === 'verified') {
  console.log(verifiedHost())
} else {
  try {
    const host = locateThemePackage()
    const verified = verifiedHost()
    const rows = inspectContracts(host.dir)
    const failedContracts = rows.filter((row) => !row.pass)
    const source = process.env.DSH_CHECK_CHANNEL ?? host.source
    const baseline = readBaseline()
    const shippedTokensData = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
    const shippedReport = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
    const tokenDiff = diffBaselineTokens(baseline, shippedTokensData.tokens ?? {}, shippedReport)
    const versionChanged = host.version !== verified
    const hasDrift =
      failedContracts.length > 0
      || tokenDiff.removedShipped.length > 0
      || (versionChanged && (tokenDiff.addedRamps.length > 0 || tokenDiff.semanticDelta !== 0 || tokenDiff.rampsDelta !== 0))

    const markdown = buildMarkdown({ verified, candidate: host.version, channel: source, hasDrift, failedContracts, tokenDiff, rows })
    const payload = {
      verified,
      candidate: host.version,
      channel: source,
      versionChanged,
      hasDrift,
      failedContracts: failedContracts.map((row) => ({ label: row.label, detail: contractDetail(row) })),
      tokenDiff,
      contracts: rows.map((row) => ({ label: row.label, pass: row.pass, detail: contractDetail(row) })),
      markdown,
    }

    if (args.reportFile) {
      mkdirSync(dirname(args.reportFile), { recursive: true })
      writeFileSync(args.reportFile, JSON.stringify(payload, null, 2) + '\n')
    }

    const summary = [
      `已验证桌面版本 ${verified} · 候选 UI 包 ${host.version} · ${source}`,
      host.version === verified ? '版本与桌面验收标记一致。' : '候选版本尚待桌面验收。',
      `token 差异：缺失 ${tokenDiff.removedShipped.length} · 新增 ramp ${tokenDiff.addedRamps.length} · Δramps ${tokenDiff.rampsDelta >= 0 ? '+' : ''}${tokenDiff.rampsDelta} · Δsemantic ${tokenDiff.semanticDelta >= 0 ? '+' : ''}${tokenDiff.semanticDelta} · 未覆盖字面量 ${tokenDiff.uncoveredLiteralSemantic.length}`,
      '',
      ...rows.map((row) => `- ${row.pass ? '通过' : '失败'} ${row.label} · ${contractDetail(row)}`),
    ].join('\n')

    if (args.json) {
      console.log(JSON.stringify(payload, null, 2))
    } else {
      console.log(summary)
      if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
    }
    if (failedContracts.length > 0 || tokenDiff.removedShipped.length > 0) process.exitCode = 1
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
