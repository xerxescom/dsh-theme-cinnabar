/**
 * Checks a *running* client, not the files on disk.
 *
 * `check.mjs` proves the artefacts are self-consistent and `smoke.mjs` proves
 * the bundle behaves against a stubbed host. Neither proves the thing the user
 * is looking at: that this palette actually reached the live page, that the
 * glass recipe is the one on screen, that the margin note painted, that the
 * stamps hang where they should. The README used to answer that with "paste
 * this into the console" — four snippets, read by eye, every time. This script
 * runs them.
 *
 * It speaks the Chrome DevTools Protocol over the debug port an Electron app
 * opens with `--remote-debugging-port`. It has no dependencies: Node's global
 * `WebSocket` (Node 22+) carries the frames, `fetch` lists the targets.
 *
 *   node tools/live-check.mjs                      # discover on 127.0.0.1:9222
 *   node tools/live-check.mjs --port 9333
 *   node tools/live-check.mjs --url ws://127.0.0.1:9222/devtools/page/<id>
 *   DSH_CDP_URL=... node tools/live-check.mjs
 *
 * Every probe reports one of three states:
 *
 *   pass     the page matches the artefact
 *   pending  the page does not contain the state this probe needs (an empty
 *            session, a failed turn, a quote block) — listed, never counted as
 *            a pass, never counted as a failure
 *   fail     the state is there and the page does not match
 *
 * Exit codes: 0 every covered probe holds (pending ones are reported), 1 a
 * probe failed, 2 could not connect (the client is not running with a debug
 * port — not a repository problem).
 */
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import { Cdp } from './cdp.mjs'
import { readingExpression, summarizeReading } from './reading-audit.mjs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GLASS, GLASS_CRYSTAL, GLASS_CRYSTAL_LIGHT, GLASS_LIGHT } from './glass.mjs'
import { derivePaper } from './paper.mjs'
import { ROUND } from './round.mjs'
import { STAMP } from './stamp.mjs'
import { CODEBLOCK } from './codeblock.mjs'
import { TOC, tocSelectionColor } from './toc.mjs'
import { HERO } from './hero.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

const { tokens } = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))

// The warm elevation as the page ends up rendering it. A custom property that
// references `var(--dsw-elevation-stroke)` is substituted at computed-value
// time, so the live value carries the host's resolved hairline instead of the
// literal `var(...)`; the theme's own two blur passes are what we compare.
const paper = derivePaper(tokens)
const shadowLayers = (mode) => paper[mode].shadows.panel.replace(/^var\(--dsw-elevation-stroke\),\s*/, '')

// ---------------------------------------------------------------------------
// What the page should look like, taken from the artefacts rather than typed in
// ---------------------------------------------------------------------------

const EXPECT = {
  surface: {
    light: tokens['--dsw-alias-bg-base'].light,
    dark: tokens['--dsw-alias-bg-base'].dark,
  },
  link: {
    light: tokens['--dsw-alias-link'].light,
    dark: tokens['--dsw-alias-link'].dark,
  },
  accent: {
    light: tokens['--dsw-alias-state-business-primary'].light,
    dark: tokens['--dsw-alias-state-business-primary'].dark,
  },
  diffAddedBg: {
    light: tokens['--dsw-alias-file-diff-added-bg'].light,
    dark: tokens['--dsw-alias-file-diff-added-bg'].dark,
  },
  diffDeletedBg: {
    light: tokens['--dsw-alias-file-diff-deleted-bg'].light,
    dark: tokens['--dsw-alias-file-diff-deleted-bg'].dark,
  },
  prose: report.prose,
  paperPanel: {
    light: shadowLayers('light'),
    dark: shadowLayers('dark'),
  },
  glass: {
    // The recipes as CSS serialises them: what `getComputedStyle().backdropFilter`
    // returns for the composer card.
    dark: {
      standard: `blur(${GLASS.blurPx}px) saturate(${GLASS.saturate / 100}) brightness(${GLASS.brightness})`,
      crystal: `blur(${GLASS_CRYSTAL.blurPx}px) saturate(${GLASS_CRYSTAL.saturate / 100}) brightness(${GLASS_CRYSTAL.brightness})`,
    },
    light: {
      standard: `blur(${GLASS_LIGHT.blurPx}px) saturate(${GLASS_LIGHT.saturate / 100}) brightness(${GLASS_LIGHT.brightness})`,
      crystal: `blur(${GLASS_CRYSTAL_LIGHT.blurPx}px) saturate(${GLASS_CRYSTAL_LIGHT.saturate / 100}) brightness(${GLASS_CRYSTAL_LIGHT.brightness})`,
    },
  },
  // The later layers check their own geometry, exported by the generator that
  // draws them — no second copy of "56px" lives in this file.
  round: ROUND,
  stamp: STAMP,
  codeblock: CODEBLOCK,
  toc: TOC,
  tocSelection: Object.fromEntries(['light', 'dark'].map((mode) => [
    mode, tocSelectionColor(tokens, mode).slice(0, 3).map(Math.round),
  ])),
  hero: HERO,
}

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const out = { port: Number(process.env.DSH_CDP_PORT ?? 9222), url: process.env.DSH_CDP_URL ?? null, checkOnly: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--port') out.port = Number(argv[++i])
    else if (arg === '--url') out.url = argv[++i]
    else if (arg === '--check-only') out.checkOnly = true
    else if (arg === '--reading') out.reading = true
    else if (arg === '--help' || arg === '-h') out.help = true
  }
  return out
}

function usage() {
  console.log(`用法: node tools/live-check.mjs [--port 9222] [--url ws://...] [--reading]

先让客户端带着调试端口启动（Electron 参数，不是 DSH 参数）:

  "DeepSeek Harness.exe" --remote-debugging-port=9222

也可以设置环境变量 DSH_CDP_PORT / DSH_CDP_URL。
--reading 输出当前已渲染回答的字号、行高和配色测量，不读取会话正文。`)
}

// ---------------------------------------------------------------------------
// A minimal CDP client
// ---------------------------------------------------------------------------

async function resolveTarget({ port, url }) {
  if (url !== null) return url
  const endpoint = `http://127.0.0.1:${port}/json/list`
  const response = await fetch(endpoint)
  if (!response.ok) throw new Error(`${endpoint} → HTTP ${response.status}`)
  const targets = await response.json()
  const page = targets.find((t) => t.type === 'page' && typeof t.webSocketDebuggerUrl === 'string' && !t.url.startsWith('devtools://'))
  if (page === undefined) throw new Error(`${endpoint} 里没有可用的页面目标`)
  return page.webSocketDebuggerUrl
}

// ---------------------------------------------------------------------------
// The probes, evaluated in the page
// ---------------------------------------------------------------------------

/**
 * One evaluation, many probes: round trips are the expensive part.
 * @param {typeof EXPECT} expect
 * @returns {string} an expression evaluating to `{ name, status, detail }[]`
 */
function probeSource(expect) {
  return `(() => {
  const expect = ${JSON.stringify(expect)}
  const rows = []
  const add = (name, status, detail) => rows.push({ name, status, detail })
  const pass = (name, detail) => add(name, 'pass', detail)
  const fail = (name, detail) => add(name, 'fail', detail)
  const pending = (name, detail) => add(name, 'pending', detail)

  const body = document.body
  const dark = body.hasAttribute('data-ds-dark-theme')
  const mode = dark ? 'dark' : 'light'
  const dpr = window.devicePixelRatio || 1
  pass('正在运行的配色', mode + ' · DPR ' + dpr)

  const hexToRgb = (hex) => {
    const h = hex.replace('#', '')
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6)
    const n = parseInt(full, 16)
    return 'rgb(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ')'
  }

  // 1. The token layer actually reached the page.
  const surface = getComputedStyle(body).getPropertyValue('--dsw-alias-bg-base').trim()
  surface.toLowerCase() === expect.surface[mode].toLowerCase()
    ? pass('主题 token 层已装入', 'bg-base=' + surface)
    : fail('主题 token 层已装入', 'bg-base=' + surface + '，期望 ' + expect.surface[mode])

  const link = getComputedStyle(body).getPropertyValue('--dsw-alias-link').trim()
  link.toLowerCase() === expect.link[mode].toLowerCase()
    ? pass('链接色是朱砂', link)
    : fail('链接色是朱砂', 'link=' + link + '，期望 ' + expect.link[mode])

  const diffAddedBg = getComputedStyle(body).getPropertyValue('--dsw-alias-file-diff-added-bg').trim()
  const diffDeletedBg = getComputedStyle(body).getPropertyValue('--dsw-alias-file-diff-deleted-bg').trim()
  const diffOk =
    diffAddedBg.toLowerCase() === expect.diffAddedBg[mode].toLowerCase() &&
    diffDeletedBg.toLowerCase() === expect.diffDeletedBg[mode].toLowerCase()
  diffOk
    ? pass('文件 Diff 底色 token 已装入', 'add=' + diffAddedBg + ' del=' + diffDeletedBg)
    : fail(
      '文件 Diff 底色 token 已装入',
      'add=' + diffAddedBg + '（期望 ' + expect.diffAddedBg[mode] + '），del=' + diffDeletedBg + '（期望 ' + expect.diffDeletedBg[mode] + '）',
    )

  // 2. The reading surface painted — only meaningful inside a message row.
  const quote = document.querySelector('[data-chat-turn] blockquote')
  if (quote === null) {
    pending('阅读面：引用块', '会话里没有引用块（先发一条带 > 引用的消息）')
  } else {
    const qs = getComputedStyle(quote)
    const bgOk = qs.backgroundColor === hexToRgb(expect.prose[mode].quoteBg)
    const ruleOk = qs.borderLeftColor === hexToRgb(expect.prose[mode].quoteRule)
    bgOk && ruleOk
      ? pass('阅读面：引用块', '底色与边线都对')
      : fail('阅读面：引用块', '底色 ' + qs.backgroundColor + '（期望 ' + hexToRgb(expect.prose[mode].quoteBg) + '），边线 ' + qs.borderLeftColor + '（期望 ' + hexToRgb(expect.prose[mode].quoteRule) + '）')
  }

  // 3. Glass: accept either standard (润泽) or crystal (晶透) recipe.
  const card = document.querySelector('[data-composer-card]')
  if (card === null) {
    fail('液态玻璃', '找不到 [data-composer-card]')
  } else {
    const filter = getComputedStyle(card, '::before').backdropFilter
    const recipes = expect.glass[mode]
    const normFilter = (value) => value.replace(/\s+brightness\(1\)$/, '')
    const matches = (target) => filter === target || normFilter(filter) === normFilter(target)
    if (matches(recipes.standard)) {
      pass('液态玻璃配方', filter + '（润泽）')
    } else if (matches(recipes.crystal)) {
      pass('液态玻璃配方', filter + '（晶透）')
    } else {
      fail('液态玻璃配方', filter + '，期望 ' + recipes.standard + ' 或 ' + recipes.crystal)
    }
  }

  // 4. Paper grain (baked seamless PNG tile).
  const scroll = document.querySelector('[data-conversation-scroll]')
  if (scroll === null) {
    fail('纸纹', '找不到 [data-conversation-scroll]')
  } else {
    const image = getComputedStyle(scroll).backgroundImage
    image.startsWith('url("data:image/png;base64,')
      ? pass('纸纹是内联 PNG', image.slice(0, 48))
      : fail('纸纹是内联 PNG', image.slice(0, 48) || '(none)')
  }

  // 5. Warm elevation. The host's hairline resolves to its own colour, so the
  // theme's contribution is the two blur passes at the end of the value.
  const shadow = getComputedStyle(body).getPropertyValue('--cinnabar-shadow-panel').trim()
  shadow.endsWith(expect.paperPanel[mode])
    ? pass('暖阴影已接管', '两段墨色模糊层与生成器一致')
    : fail('暖阴影已接管', shadow || '(none)')

  // 6. The entrance animation cleaned up after itself.
  const boot = document.querySelectorAll('.cinnabar-boot, .cinnabar-boot-mark')
  boot.length === 0
    ? pass('入场幕布已回收', '0 个节点残留')
    : fail('入场幕布已回收', boot.length + ' 个节点残留')

  // 7. The stylesheet is the current one, not a stale bundle.
  const marker = [...document.querySelectorAll('style')].some((s) => s.textContent && s.textContent.includes('reading surface'))
  marker
    ? pass('样式表包含阅读面', 'bundle 是当前这一份')
    : fail('样式表包含阅读面', 'bundle 是旧的（重启客户端）')

  // 8. Message identity: the user turn is a margin note, not a bubble.
  const bubble = document.querySelector('[data-chat-turn] [data-message-bubble]')
  if (bubble === null) {
    pending('消息身份：页边批注', '会话里没有用户消息（先发一条）')
  } else {
    const turn = bubble.closest('[data-chat-turn]')
    const bs = getComputedStyle(bubble)
    const problems = []
    if (bs.backgroundColor !== 'rgba(0, 0, 0, 0)') problems.push('气泡仍有底色 ' + bs.backgroundColor)
    if (turn === null) {
      problems.push('气泡不在 [data-chat-turn] 里')
    } else {
      const ts = getComputedStyle(turn)
      const marker = getComputedStyle(turn, '::before')
      // Chromium floors border widths to whole device pixels, so at DPR 1.75 a
      // 2px rule measures 1.71429px (3 device pixels). One device pixel of
      // tolerance separates "rendered thinner" from "the rule is wrong".
      const usedBorder = parseFloat(ts.borderLeftWidth)
      if (!(Math.abs(usedBorder - expect.round.spinePx) <= 1 / dpr + 1e-6)) {
        problems.push('书脊宽度 ' + ts.borderLeftWidth)
      }
      if ([ts.borderTopLeftRadius, ts.borderTopRightRadius].some(r => parseFloat(r) !== expect.round.radiusPx)) problems.push('题头圆角 ' + ts.borderRadius)
      if (marker.content !== '""' || parseFloat(marker.width) !== expect.round.spinePx || parseFloat(marker.height) !== expect.round.markerPx || marker.backgroundColor !== hexToRgb(expect.accent[mode])) {
        problems.push('题头朱砂标记 ' + marker.width + ' × ' + marker.height + '，' + marker.backgroundColor)
      }
    }
    problems.length === 0
      ? pass('消息身份：页边批注', expect.round.radiusPx + 'px 圆角书口、朱砂标记、无署名')
      : fail('消息身份：页边批注', problems.join('；'))
  }

  // 在桌面端按实际书口分组量边：与 roundCss() / applyRoundFrames() 一致，
  // 仅在带 [data-message-bubble] 的提问/插话行处新开书口（无气泡的续写/重试行
  // 仍归入当前书脊，保持连续纸页）。历史分页可能从中段开始，只核对以气泡开头的书口。
  const frames = []
  for (const row of document.querySelectorAll('[data-chat-turn]')) {
    if (row.parentElement.closest('[data-chat-turn]') || row.getBoundingClientRect().height === 0) continue
    const key = row.getAttribute('data-chat-turn')
    const startsFrame = row.querySelector('[data-message-bubble]') !== null
    const prev = frames[frames.length - 1]
    if (startsFrame || prev === undefined) frames.push({ key, rows: [row] })
    else prev.rows.push(row)
  }
  const complete = frames.filter(({ rows }) => rows[0].querySelector('[data-message-bubble]'))
  if (!complete.length) {
    pending('回合书口：圆角与接缝', '需要至少一轮带提问的会话')
  } else {
    const problems = []
    for (const { key, rows } of complete) {
      const first = getComputedStyle(rows[0])
      const last = getComputedStyle(rows[rows.length - 1])
      const radii = [first.borderTopLeftRadius, first.borderTopRightRadius, last.borderBottomLeftRadius, last.borderBottomRightRadius]
      if (!radii.every(r => parseFloat(r) === expect.round.radiusPx)) problems.push('第 ' + key + ' 轮圆角 ' + radii.join('/'))
      const rects = rows.map(row => row.getBoundingClientRect())
      if (rects.slice(1).some((rect, i) => Math.max(Math.abs(rect.top - rects[i].bottom), Math.abs(rect.left - rects[0].left), Math.abs(rect.right - rects[0].right)) > 1 / dpr + 0.01)) {
        problems.push('第 ' + key + ' 轮边缘未接齐')
      }
    }
    problems.length ? fail('回合书口：圆角与接缝', problems.join('；')) : pass('回合书口：圆角与接缝', complete.length + ' 个书口首尾闭合，行间接齐')
  }

  // 版框边界：宿主的 ≥4 列宽表会按 100cqw 撑到整个对话区，框内必须把它收回来。
  // 判据只用几何——宽表容器的左右边不得越过所在行的内容盒。
  const wideTables = [...document.querySelectorAll('[data-chat-turn] .md-table-wide')]
  if (wideTables.length === 0) {
    pending('版框：宽表留在框内', '会话里没有 ≥4 列的表格（先发一条带四列表格的消息）')
  } else {
    const problems = []
    for (const wide of wideTables) {
      const row = wide.closest('[data-chat-turn]')
      const rs = getComputedStyle(row)
      const rb = row.getBoundingClientRect()
      const innerLeft = rb.left + parseFloat(rs.borderLeftWidth) + parseFloat(rs.paddingLeft)
      const innerRight = rb.right - parseFloat(rs.borderRightWidth) - parseFloat(rs.paddingRight)
      const wb = wide.getBoundingClientRect()
      const tolerance = 1 / dpr + 0.01
      if (wb.left < innerLeft - tolerance || wb.right > innerRight + tolerance) {
        problems.push('表格 ' + Math.round(wb.left) + '→' + Math.round(wb.right) + '，框内 ' + Math.round(innerLeft) + '→' + Math.round(innerRight))
      }
    }
    problems.length === 0
      ? pass('版框：宽表留在框内', wideTables.length + ' 张宽表在框内横向滚动')
      : fail('版框：宽表留在框内', problems.join('；'))
  }

  // 9. State stamps: only failed and truncated turns carry one.
  const stamps = [...document.querySelectorAll('[data-chat-turn][data-chat-flow-kind="turn-error"], [data-chat-turn][data-chat-flow-kind="turn-max-tokens"]')]
  if (stamps.length === 0) {
    pending('状态印章：误 / 断', '需要一条失败回合和一条输出截断回合')
  } else {
    const problems = []
    const seen = []
    for (const row of stamps) {
      const kind = row.getAttribute('data-chat-flow-kind')
      seen.push(kind)
      const glyph = expect.stamp.glyphs[kind]
      const before = getComputedStyle(row, '::before')
      if (!before.content.includes(glyph)) problems.push(kind + ' 印文 ' + before.content)
      if (before.width !== expect.stamp.sizePx + 'px') problems.push(kind + ' 印宽 ' + before.width)
    }
    problems.length === 0
      ? pass('状态印章：误 / 断', seen.join('、') + ' 各一枚 ' + expect.stamp.sizePx + 'px 方印')
      : fail('状态印章：误 / 断', problems.join('；'))
  }

  // 10. Code-block banner: the language name is a seal, the actions wait.
  const banner = document.querySelector('[data-chat-turn] [data-code-block-banner]')
  if (banner === null) {
    pending('代码块：语言印', '会话里没有代码块（先发一条带围栏代码的消息）')
  } else {
    // Mirrors the layer's own selector: banner > heading > first span.
    const heading = banner.firstElementChild
    const lang = heading === null || heading.firstElementChild === null || heading.firstElementChild.tagName !== 'SPAN'
      ? null
      : heading.firstElementChild
    if (lang === null) {
      fail('代码块：语言印', '[data-code-block-banner] 里找不到语言名')
    } else {
      const ls = getComputedStyle(lang)
      const sealOk = ls.backgroundColor === hexToRgb(expect.accent[mode])
      const sizeOk = ls.fontSize === expect.codeblock.languageFontPx + 'px'
      sealOk && sizeOk
        ? pass('代码块：语言印', ls.backgroundColor + ' / ' + ls.fontSize)
        : fail('代码块：语言印', '底色 ' + ls.backgroundColor + '，字号 ' + ls.fontSize)
    }
    const button = banner.querySelector('button')
    if (button === null) {
      pending('代码块：操作悬停前隐身', '这个代码块没有复制/换行按钮')
    } else {
      const focused = banner.matches(':focus-within')
      const opacity = getComputedStyle(button).opacity
      const expected = focused ? '1' : String(expect.codeblock.actionsRestOpacity)
      opacity === expected
        ? pass('代码块：操作悬停前隐身', (focused ? '键盘聚焦下' : '静止态') + ' opacity=' + opacity)
        : fail('代码块：操作悬停前隐身', 'opacity=' + opacity + '，期望 ' + expected)
    }
  }

  // 11. Sidebar contents page: the open row has its own fill and marker.
  const selectionProbe = '侧栏目录：当前行选中态'
  const sessionRows = [...document.querySelectorAll('[data-row-key^="session:"]')]
  if (sessionRows.length === 0) {
    pending('侧栏目录：目录线', '侧栏没有会话行')
    pending(selectionProbe, '侧栏没有会话行')
  } else {
    const forced = matchMedia('(forced-colors: active)').matches
    if (!forced) {
      const ruled = sessionRows.filter((row) => getComputedStyle(row).backgroundImage.includes('linear-gradient')).length
      ruled === sessionRows.length
        ? pass('侧栏目录：目录线', sessionRows.length + ' 行都压了渐隐细线')
        : fail('侧栏目录：目录线', ruled + '/' + sessionRows.length + ' 行有细线')
    }
    const selected = sessionRows.find((row) => row.getAttribute('aria-selected') === 'true')
    if (selected === undefined) {
      pending(selectionProbe, '没有 aria-selected="true" 的会话行')
    } else if (forced) {
      getComputedStyle(selected).textDecorationLine.includes('underline')
        ? pass(selectionProbe, '强制颜色下有下划线')
        : fail(selectionProbe, '强制颜色下缺少下划线')
    } else {
      const style = getComputedStyle(selected)
      const canvas = new OffscreenCanvas(1, 1).getContext('2d')
      canvas.fillStyle = style.backgroundColor
      canvas.fillRect(0, 0, 1, 1)
      const rgba = canvas.getImageData(0, 0, 1, 1).data
      const fillOk = rgba[3] === 255 && expect.tocSelection[mode].every((channel, i) => Math.abs(channel - rgba[i]) <= 1)
      const layers = style.backgroundImage.split('linear-gradient').length - 1
      const markOk = layers === 2 && style.backgroundSize.startsWith(expect.toc.markPx + 'px ' + expect.toc.markThicknessPx + 'px,')
      const detail = '底色 ' + style.backgroundColor + '，背景尺寸 ' + style.backgroundSize
      fillOk && markOk
        ? pass(selectionProbe, detail)
        : fail(selectionProbe, detail + '，期望底色 rgb(' + expect.tocSelection[mode].join(', ') + ') 和朱砂短线')
    }
  }

  // 12. The status bars still own their edges alongside the selection fill.
  const liveRows = [...document.querySelectorAll('[data-row-key][data-cinnabar-live="running"]')]
  const waitingRows = [...document.querySelectorAll('[data-row-key][data-cinnabar-pending]')]
  const completionRows = [...document.querySelectorAll('[data-row-key][data-cinnabar-completion]')]
  if (liveRows.length + waitingRows.length + completionRows.length === 0) {
    pending('侧栏：状态竖条', '没有运行中、等你回答或未读完成提醒的会话')
  } else {
    const missing = [...liveRows, ...waitingRows, ...completionRows].filter((row) => !getComputedStyle(row).boxShadow.includes('inset')).length
    missing === 0
      ? pass('侧栏：状态竖条', liveRows.length + ' 运行中 / ' + waitingRows.length + ' 待回答 / ' + completionRows.length + ' 完成提醒，inset 阴影都在')
      : fail('侧栏：状态竖条', missing + ' 行的 inset 阴影被盖掉了')
  }

  // 13. The empty-session hero: the whale stamped as a seal.
  const mark = document.querySelector('[data-conversation-content] [data-slot="conversation.hero.brand.mark"]')
  if (mark === null) {
    pending('欢迎页：鲸鱼落印', '需要空闲会话（欢迎页）')
  } else {
    const ms = getComputedStyle(mark)
    const sizeOk = ms.width === expect.hero.sealPx + 'px'
    const fillOk = ms.backgroundColor === hexToRgb(expect.accent[mode])
    sizeOk && fillOk
      ? pass('欢迎页：鲸鱼落印', expect.hero.sealPx + 'px 朱砂方印')
      : fail('欢迎页：鲸鱼落印', '尺寸 ' + ms.width + '，底色 ' + ms.backgroundColor)
  }

  return rows
})()`
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

const args = parseArgs(process.argv.slice(2))
if (args.help) {
  usage()
  process.exit(0)
}

// The probes are a string evaluated in the page, so a typo inside them would
// only surface once a client is connected — the worst time to find out. Compile
// it here: `--check-only` (and every real run) refuses to proceed otherwise.
const probeText = probeSource(EXPECT)
try {
  new Script(probeText, { filename: 'live-probes.js' })
} catch (error) {
  console.error('探针源码自己就有语法错误（还没连客户端）：')
  console.error(`  ${error.message}`)
  process.exit(1)
}
if (args.checkOnly) {
  const probes = (probeText.match(/\b(pass|fail|pending)\(/g) ?? []).length
  console.log(`  ok   探针源码可编译（${probeText.split('\n').length} 行，${probes} 个探针）`)
  console.log('  ok   期望值来自 tokens.json / report.json / 各层生成器，未连接任何客户端')
  process.exit(0)
}

let cdp
try {
  cdp = await Cdp.connect(await resolveTarget(args))
} catch (error) {
  console.error(`连不上调试端口：${error.message}`)
  console.error('')
  usage()
  process.exit(2)
}

try {
  if (args.reading) {
    const reading = summarizeReading(await cdp.evaluate(readingExpression()))
    console.log(JSON.stringify(reading, null, 2))
    if (!Object.values(reading).some(row => row.count > 0)) process.exitCode = 1
  } else {
    const result = await cdp.send('Runtime.evaluate', {
      expression: probeText,
      returnByValue: true,
      awaitPromise: false,
    })
    if (result.exceptionDetails !== undefined) {
      console.error('页面里执行探针失败：', result.exceptionDetails.text ?? JSON.stringify(result.exceptionDetails))
      process.exitCode = 1
    } else {
      const rows = result.result.value
      let failed = 0
      let pendingCount = 0
      for (const { name, status, detail } of rows) {
        if (status === 'fail') failed++
        if (status === 'pending') pendingCount++
        const tag = status === 'fail' ? ' FAIL ' : status === 'pending' ? '  --  ' : '  ok  '
        console.log(`${tag} ${name}${detail ? ` — ${detail}` : ''}`)
      }
      const covered = rows.length - pendingCount
      console.log(
        `\n${covered - failed}/${covered} live checks passed` +
          (pendingCount > 0 ? ` · ${pendingCount} 项待准备数据（未计入）` : ''),
      )
      if (failed > 0) process.exitCode = 1
    }
  }
} finally {
  cdp.close()
}
