import { appendFileSync } from 'node:fs'
import { locateThemePackage } from './baseline.mjs'
import { contractDetail, contractPackages, inspectContracts, verifiedHost } from './host-contract.mjs'

const [option] = process.argv.slice(2)
if (option === '--packages') {
  console.log(contractPackages.join('\n'))
} else if (option === '--verified') {
  console.log(verifiedHost())
} else if (option) {
  console.error('用法：npm run host:drift [-- --packages | --verified]')
  process.exitCode = 2
} else {
  try {
    const host = locateThemePackage()
    const verified = verifiedHost()
    const rows = inspectContracts(host.dir)
    const source = process.env.DSH_CHECK_CHANNEL ?? host.source
    const report = [
      `已验证桌面版本 ${verified} · 候选 UI 包 ${host.version} · ${source}`,
      host.version === verified ? '版本与桌面验收标记一致。' : '候选版本尚待桌面验收。',
      '',
      ...rows.map(row => `- ${row.pass ? '通过' : '失败'} ${row.label} · ${contractDetail(row)}`),
    ].join('\n')
    console.log(report)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`)
    if (rows.some(row => !row.pass)) process.exitCode = 1
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
