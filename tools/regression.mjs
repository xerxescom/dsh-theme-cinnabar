import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { once } from 'node:events'
import { Cdp } from './cdp.mjs'
import { GLASS, GLASS_CRYSTAL, GLASS_CRYSTAL_LIGHT, GLASS_LIGHT } from './glass.mjs'
import { decodePng, diffPng } from './png.mjs'
import { ROUND } from './round.mjs'
import { readingExpression, readingFixture, summarizeReading } from './reading-audit.mjs'
import { findBrowser, renderStyles } from './render-styles.mjs'
import { workspacePreview } from './workspace-preview.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const mediaProfiles = {
  default: {},
  contrast: { 'prefers-contrast': 'more' },
  opaque: { 'prefers-reduced-transparency': 'reduce' },
  forced: { 'forced-colors': 'active' },
  combined: { 'prefers-contrast': 'more', 'prefers-reduced-transparency': 'reduce' },
}
const scales = [1.25, 1.75, 2]
const axes = [
  ...Object.keys(mediaProfiles).flatMap(profile => [
    { profile, dpr: 1, zoom: 1 },
    ...scales.map(dpr => ({ profile, dpr, zoom: 1 })),
    ...scales.map(zoom => ({ profile, dpr: 1, zoom })),
  ]),
  { profile: 'forced', dpr: 1.75, zoom: 2 },
]
const matrix = [680, 1280].flatMap(width => ['light', 'dark'].flatMap(mode => axes.map(settings => ({ width, mode, ...settings, accent: 'cinnabar', glassMode: 'standard' }))))
const accentNames = ['cinnabar', 'indigo', 'pine', 'ink']
const accentMatrix = [
  ...accentNames.flatMap(accent => ['light', 'dark'].map(mode => ({ width: 1280, mode, profile: 'default', dpr: 1, zoom: 1, accent, glassMode: 'standard' }))),
  ...['off', 'crystal'].flatMap(glassMode => ['light', 'dark'].map(mode => ({ width: 1280, mode, profile: 'default', dpr: 1, zoom: 1, accent: 'cinnabar', glassMode }))),
]

function measurePage(mode) {
  const select = selector => document.querySelector(selector)
  const css = (selector, pseudo) => getComputedStyle(select(selector), pseudo)
  const card = css('[data-composer-card]', '::before')
  const grain = css('[data-conversation-scroll]').backgroundImage.startsWith('url(')
  const selected = '[data-row-key][aria-selected=true]'
  const row = css(selected)
  const status = [
    '[data-cinnabar-live]',
    '[data-cinnabar-pending]',
    '[data-cinnabar-completion="unread"]',
    '[data-cinnabar-completion="failed"]',
  ].map(selector => css(selector).boxShadow.includes('inset'))
  const workbenchTab = css('[data-dockkit-host] [data-dockkit-pane-active] [data-dockkit-tab][aria-selected="true"]')
  const programCallTick = parseFloat(css('[data-program-call][data-state="ok"]', '::before').width)
  const table = select('.md-table-wide').getBoundingClientRect()
  const turn = select('#reading-audit').closest('[data-chat-turn]')
  const rect = turn.getBoundingClientRect()
  const question = select('[data-chat-turn="3"]')
  const border = getComputedStyle(turn)
  const token = name => getComputedStyle(document.body).getPropertyValue(name).trim()
  const tone = document.createElement('span')
  tone.style.color = token('--dsw-alias-link')
  document.body.append(tone)
  const expectedLink = getComputedStyle(tone).color
  tone.remove()
  const dark = mode === 'dark'
  return {
    width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    contentWidth: rect.width,
    mode: document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light',
    surface: token('--dsw-alias-bg-base'), link: token('--dsw-alias-link'),
    boostLink: token('--cinnabar-hc-link'),
    appliesLink: css('#reading-audit a').color === expectedLink,
    preferredDark: matchMedia('(prefers-color-scheme: dark)').matches === dark,
    contrast: matchMedia('(prefers-contrast: more)').matches,
    opaque: matchMedia('(prefers-reduced-transparency: reduce)').matches,
    forced: matchMedia('(forced-colors: active)').matches,
    grain, glass: card.backdropFilter, fill: card.backgroundColor,
    selectedFill: row.backgroundColor, selectedMark: row.backgroundImage.includes('linear-gradient'),
    selectedUnderline: row.textDecorationLine.includes('underline'), status,
    workbenchTabMark: workbenchTab.backgroundImage.includes('linear-gradient'),
    workbenchTabUnderline: workbenchTab.textDecorationLine.includes('underline'),
    programCallTick: Number.isFinite(programCallTick) ? programCallTick : 0,
    docSelection: token('--dsw-alias-bg-document-selection'),
    jsonString: token('--dsw-alias-json-tree-string'),
    radius: parseFloat(border.borderBottomRightRadius),
    seam: Math.abs(question.getBoundingClientRect().bottom - rect.top),
    tableOutside: Math.max(rect.left - table.left, table.right - rect.right, 0),
  }
}

function checkCase(config, page, reading, palette) {
  const is = feature => mediaProfiles[config.profile][feature] !== undefined
  const glassMode = config.glassMode ?? 'standard'
  const glass = config.mode === 'dark'
    ? (glassMode === 'crystal' ? GLASS_CRYSTAL : GLASS)
    : (glassMode === 'crystal' ? GLASS_CRYSTAL_LIGHT : GLASS_LIGHT)
  const expectedFilter = glassMode === 'off'
    ? 'none'
    : `blur(${glass.blurPx}px) saturate(${glass.saturate / 100}) brightness(${glass.brightness})`
  const checks = {
    '尺寸、DPR 与配色': page.width === Math.round(config.width / config.zoom) &&
      Math.abs(page.dpr - config.dpr * config.zoom) < 0.001 && page.mode === config.mode && page.preferredDark,
    '媒体条件': page.opaque === is('prefers-reduced-transparency') &&
      page.forced === is('forced-colors') && (page.forced || page.contrast === is('prefers-contrast')),
    '表面与高对比链接 token': page.surface === palette['--dsw-alias-bg-base'][config.mode] &&
      (page.forced || (page.appliesLink && page.link === (page.contrast ? page.boostLink : palette['--dsw-alias-link'][config.mode]))),
    '玻璃与纸纹退化': (page.glass === (page.opaque ? 'none' : expectedFilter) || page.forced && page.glass === 'none') &&
      page.grain === (!page.opaque && !page.forced),
    '侧栏选中与双状态': page.forced ? page.selectedUnderline : page.selectedMark && page.status.every(Boolean),
    '0.4 工作台与工序行': (page.forced ? page.workbenchTabUnderline : page.workbenchTabMark) &&
      page.programCallTick >= 1.5 &&
      page.docSelection === palette['--dsw-alias-bg-document-selection'][config.mode] &&
      page.jsonString === palette['--dsw-alias-json-tree-string'][config.mode],
    '版框、宽表与页面宽度': page.overflow <= 1 && page.tableOutside <= 1 && page.seam <= 1 && page.radius === ROUND.radiusPx,
    '正文、列表、嵌套引用、链接与行内代码': Object.values(reading).every(role =>
      role.count > 0 && role.count === role.contrastSamples && role.contrast >= 4.5) && reading.link.count === reading.link.underlined,
  }
  return Object.entries(checks).filter(([, passed]) => !passed).map(([label]) => label)
}

async function connectToBrowser(profile, child, launchError) {
  const deadline = Date.now() + 8000
  while (Date.now() < deadline) {
    if (launchError()) throw launchError()
    if (child.exitCode !== null) throw new Error(`Chromium 退出（${child.exitCode}）`)
    try {
      const [port] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')
      const res = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1000) })
      const page = (await res.json()).find(target => target.type === 'page')
      if (page) return await Cdp.connect(page.webSocketDebuggerUrl)
    } catch (error) {
      if (error.code && error.code !== 'ENOENT') throw error
    }
    await delay(100)
  }
  throw new Error('无法连接独立 Chromium 的本地调试端口')
}

const slug = ({ width, mode, profile, dpr, zoom, accent = 'cinnabar', glassMode = 'standard' }) => {
  const base = `${mode}-${width}-${profile}-dpr${dpr}-zoom${zoom}`
  return accent === 'cinnabar' && glassMode === 'standard' ? base : `${base}-accent-${accent}-glass-${glassMode}`
}
const html = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
const link = path => path.split(/[\\/]/).map(part => encodeURIComponent(part)).join('/')
const roles = { paragraph: '正文', heading: '标题', list: '列表', nestedList: '嵌套列表', code: '行内代码', link: '链接', quote: '引用', nestedQuote: '嵌套引用' }
const pageMetrics = {
  width: 'CSS 视口宽度', dpr: '有效 DPR', glass: '输入框滤镜', fill: '输入框底色', grain: '纸纹',
  selectedFill: '侧栏选中底色', selectedUnderline: '侧栏选中下划线', radius: '版框下角', seam: '版框行间缝隙',
  tableOutside: '宽表超出版框',
}

function writeReport(dir, report, previous) {
  const before = new Map(previous?.data.cases.map(row => [slug(row.config), row]))
  const metric = (value, old) => {
    if (value === null) return '—'
    const delta = old == null ? 0 : value - old
    return value.toFixed(2) + (Math.abs(delta) >= 0.01 ? ` (${delta > 0 ? '+' : ''}${delta.toFixed(2)})` : '')
  }
  const card = ({ config, page, reading, failures, image, pixelDiff }) => {
    const old = before.get(slug(config))
    const past = old ? link(relative(dir, join(previous.dir, old.image))) : null
    const actual = link(image)
    const diffImg = pixelDiff?.image ? link(pixelDiff.image) : null
    const diffText = pixelDiff ? ` · 像素变化 ${(pixelDiff.diffRatio * 100).toFixed(2)}%` : ''
    const pageRows = Object.entries(pageMetrics).map(([key, label]) => {
      const value = page[key]
      const prior = old?.page[key]
      const display = typeof value === 'number' ? metric(value, prior) :
        [value, prior].filter((item, index) => index === 0 || item != null && item !== value).join(' ← ')
      return `<tr><th>${label}</th><td>${html(display)}</td></tr>`
    }).join('')
    return `<section><h2>${html(slug(config))}</h2><p>${html(failures.join('、') || '通过')} · 内容栏 ${metric(page.contentWidth, old?.page.contentWidth)}px · 页面溢出 ${page.overflow}px${html(diffText)}</p>
    <div class="shots"><a href="${actual}"><img loading="lazy" src="${actual}" alt="当前截图"></a>${past ? `<a href="${past}"><img loading="lazy" src="${past}" alt="基准截图"></a>` : ''}${diffImg ? `<a href="${diffImg}"><img loading="lazy" src="${diffImg}" alt="像素差分"></a>` : ''}</div>
    <table><thead><tr><th>元素</th><th>字号 px</th><th>行高 px</th><th>行高 / 字号</th><th>最低对比度</th></tr></thead><tbody>
    ${Object.entries(reading).map(([name, row]) => {
      const prior = old?.reading[name]
      return `<tr><th>${roles[name]} (${row.count})</th>${['fontPx', 'linePx', 'lineRatio', 'contrast'].map(key => `<td>${metric(row[key], prior?.[key])}</td>`).join('')}</tr>`
    }).join('')}</tbody></table><details><summary>材质与布局</summary><table>${pageRows}</table></details></section>`
  }
  const failed = report.cases.filter(row => row.failures.length).length
  writeFileSync(join(dir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
  writeFileSync(join(dir, 'index.html'), `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>朱砂 · 回归</title>
    <style>body{font:15px/1.55 system-ui,sans-serif;margin:24px;background:#faf7f2;color:#23201c}.grid,.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:16px}.shots{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}section{padding:16px;border:1px solid #9f9386;border-radius:10px}img{width:100%;display:block}table{border-collapse:collapse;width:100%;margin-top:12px}th,td{text-align:left;padding:4px;border-bottom:1px solid #ded6ca}h2{font-size:17px;overflow-wrap:anywhere}</style>
    <h1>朱砂桌面样式回归</h1><p>宿主 CSS ${html(report.host.version)} · ${html(report.host.source)} · ${html(report.browser)} · ${report.cases.length - failed}/${report.cases.length} 通过</p>
    <p>截图来自桌面 CSS 和固定会话样本。字号、行高与对比度为各类元素最小值。${previous ? '截图依次为当前、基准、像素差分（朱砂红标出变化）。括号记录相对基准的变化。' : ''}</p>
    <p><a href="report.json">原始测量</a></p><div class="grid">${report.cases.map(card).join('')}</div></html>`)
  return failed
}

async function run() {
  const args = process.argv.slice(2)
  if (args.includes('--help')) {
    console.log('用法：npm run regression -- [--core] [--accents] [--compare <先前的 report.json>]')
    return
  }
  let core = false
  let accents = false
  let previous
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--core') core = true
    else if (args[i] === '--accents') accents = true
    else if (args[i] === '--compare' && args[i + 1] && !args[i + 1].startsWith('--')) {
      const file = resolve(args[++i])
      const data = JSON.parse(readFileSync(file, 'utf8'))
      if (data.schema !== 1 || !Array.isArray(data.cases)) throw new Error('基准报告格式不兼容')
      previous = { dir: dirname(file), data }
    } else throw new Error(`未知参数或缺少参数值：${args[i]}`)
  }
  if (typeof WebSocket === 'undefined') throw new Error('回归命令需要 Node 22+')
  const browser = findBrowser()
  if (!browser) throw new Error('找不到 Chromium 系浏览器，可用 CHROME 指定程序路径')
  const { baseline, hostSheets, pageCss, themeSheet } = renderStyles({ workspace: true })
  const tokensData = JSON.parse(readFileSync(join(root, 'tools/tokens.json'), 'utf8'))
  const tokens = tokensData.tokens
  const tokensFor = (accent) => ({ ...tokens, ...(tokensData.accents?.[accent]?.tokens ?? {}) })
  const paletteCssFor = (mode, accent) => {
    const map = tokensFor(accent)
    return `body${mode === 'dark' ? '[data-ds-dark-theme]' : ''}{` +
      Object.entries(map)
        .filter(([name]) => /^--(dsw|shiki)/.test(name))
        .map(([name, pair]) => `${name}:${pair[mode]}`)
        .join(';') +
      '}'
  }
  const reading = readingFixture([...hostSheets, pageCss].join('\n'))
  const cases = accents
    ? accentMatrix
    : matrix.filter(row => !core || row.profile === 'default' && row.dpr === 1 && row.zoom === 1)
  const parent = join(root, 'tmp')
  mkdirSync(parent, { recursive: true })
  const dir = mkdtempSync(join(parent, 'regression-'))
  const profile = join(dir, 'chromium')
  const child = spawn(browser, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-background-networking',
    '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
  let stderr = ''
  child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-2000) })
  let error
  child.on('error', failure => { error = failure })
  let cdp
  try {
    cdp = await connectToBrowser(profile, child, () => error)
    const { product } = await cdp.send('Browser.getVersion')
    const report = { schema: 1, host: { version: baseline.pkg.version, source: baseline.pkg.source }, browser: product, cases: [] }
    const writtenPages = new Set()
    const previousBySlug = new Map(previous?.data.cases.map(row => [slug(row.config), row]))
    for (const config of cases) {
      const pageKey = `${config.mode}-${config.accent}`
      const pageFile = `${pageKey}.html`
      if (!writtenPages.has(pageKey)) {
        const source = [...hostSheets, pageCss, paletteCssFor(config.mode, config.accent), themeSheet].join('\n')
        writeFileSync(join(dir, pageFile), workspacePreview('chat', config.mode, source, { reading, candidates: false }))
        writtenPages.add(pageKey)
      }
      const prevConfig = report.cases.at(-1)?.config
      if (!prevConfig || `${prevConfig.mode}-${prevConfig.accent}` !== pageKey) {
        const url = pathToFileURL(join(dir, pageFile)).href
        const nav = await cdp.send('Page.navigate', { url })
        if (nav.errorText) throw new Error(nav.errorText)
        for (let retry = 0; retry < 50; retry++) {
          if (await cdp.evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)) break
          if (retry === 49) throw new Error('固定会话样本未加载')
          await delay(100)
        }
      }
      await cdp.evaluate(`(() => {
        const b = document.body;
        const accent = ${JSON.stringify(config.accent)};
        const glass = ${JSON.stringify(config.glassMode)};
        if (accent !== 'cinnabar') b.setAttribute('data-cinnabar-accent', accent);
        else b.removeAttribute('data-cinnabar-accent');
        if (glass !== 'standard') b.setAttribute('data-cinnabar-glass', glass);
        else b.removeAttribute('data-cinnabar-glass');
      })()`)
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: Math.round(config.width / config.zoom), height: Math.round(820 / config.zoom),
        deviceScaleFactor: config.dpr * config.zoom, mobile: false,
      })
      await cdp.send('Emulation.setEmulatedMedia', { features: Object.entries({
        'prefers-color-scheme': config.mode, 'prefers-reduced-motion': 'reduce', ...mediaProfiles[config.profile],
      }).map(([name, value]) => ({ name, value })) })
      await cdp.evaluate(`document.fonts.ready.then(() => document.querySelector('#reading-audit').scrollIntoView())`)
      const page = await cdp.evaluate(`(${measurePage.toString()})(${JSON.stringify(config.mode)})`)
      const prose = summarizeReading(await cdp.evaluate(readingExpression('#reading-audit')))
      const failures = checkCase(config, page, prose, tokensFor(config.accent))
      const image = `${slug(config)}.png`
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })
      const currentPng = Buffer.from(data, 'base64')
      writeFileSync(join(dir, image), currentPng)
      let pixelDiff = null
      const prior = previousBySlug.get(slug(config))
      if (prior?.image) {
        try {
          const basePng = readFileSync(join(previous.dir, prior.image))
          const result = diffPng(decodePng(currentPng), decodePng(basePng))
          const diffFile = `diff-${slug(config)}.png`
          if (result.diffPngBuffer) writeFileSync(join(dir, diffFile), result.diffPngBuffer)
          pixelDiff = {
            changedPixels: result.changedPixels,
            totalPixels: result.totalPixels,
            diffRatio: Number(result.diffRatio.toFixed(6)),
            sizeMismatch: result.sizeMismatch,
            image: result.diffPngBuffer ? diffFile : null,
          }
        } catch (err) {
          console.warn(`像素差分跳过（${slug(config)}）：${err.message}`)
        }
      }
      report.cases.push({ config, page, reading: prose, failures, image, ...(pixelDiff ? { pixelDiff } : {}) })
      const diffLabel = pixelDiff ? ` (diff ${(pixelDiff.diffRatio * 100).toFixed(2)}%)` : ''
      console.log(`${failures.length ? 'FAIL' : '  ok'} ${slug(config)}${diffLabel} ${failures.join('、')}`)
    }
    process.exitCode = writeReport(dir, report, previous) ? 1 : 0
    console.log(join(dir, 'index.html'))
  } catch (failure) {
    if (!cdp && stderr.trim()) console.error(stderr.trim())
    throw failure
  } finally {
    const exited = child.exitCode !== null || child.signalCode !== null ? Promise.resolve() : once(child, 'exit').catch(() => {})
    if (cdp) await cdp.send('Browser.close').catch(() => {})
    cdp?.close()
    if (!error) await Promise.race([exited, delay(1500, undefined, { ref: false })])
    if (child.exitCode === null && child.signalCode === null) child.kill()
    try {
      if (dirname(realpathSync(profile)) === realpathSync(dir)) {
        rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
      }
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn(`临时 Chromium profile 清理失败：${error.message}`)
    }
  }
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 2
})
