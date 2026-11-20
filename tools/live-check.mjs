/**
 * Checks a *running* client, not the files on disk.
 *
 * `check.mjs` proves the artefacts are self-consistent and `smoke.mjs` proves
 * the bundle behaves against a stubbed host. Neither proves the thing the user
 * is looking at: that this palette actually reached the live page, that the
 * glass recipe is the one on screen, that the reading surface painted. The
 * README used to answer that with "paste this into the console" — four snippets,
 * read by eye, every time. This script runs them.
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
 * Exit codes: 0 all probes hold, 1 a probe failed, 2 could not connect (the
 * client is not running with a debug port — not a repository problem).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GLASS, GLASS_LIGHT } from './glass.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

const { tokens } = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))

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
  prose: report.prose,
  glass: {
    // The recipe as CSS serialises it: what `getComputedStyle().backdropFilter`
    // returns for the composer card.
    dark: `blur(${GLASS.blurPx}px) saturate(${GLASS.saturate / 100}) brightness(${GLASS.brightness})`,
    light: `blur(${GLASS_LIGHT.blurPx}px) saturate(${GLASS_LIGHT.saturate / 100})`,
  },
}

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const out = { port: Number(process.env.DSH_CDP_PORT ?? 9222), url: process.env.DSH_CDP_URL ?? null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--port') out.port = Number(argv[++i])
    else if (arg === '--url') out.url = argv[++i]
    else if (arg === '--help' || arg === '-h') out.help = true
  }
  return out
}

function usage() {
  console.log(`用法: node tools/live-check.mjs [--port 9222] [--url ws://...]

先让客户端带着调试端口启动（Electron 参数，不是 DSH 参数）:

  "DeepSeek Harness.exe" --remote-debugging-port=9222

也可以设置环境变量 DSH_CDP_PORT / DSH_CDP_URL。`)
}

// ---------------------------------------------------------------------------
// A minimal CDP client
// ---------------------------------------------------------------------------

class Cdp {
  constructor(socket) {
    this.socket = socket
    this.nextId = 1
    this.pending = new Map()
    socket.addEventListener('message', (event) => {
      const frame = JSON.parse(String(event.data))
      const waiter = this.pending.get(frame.id)
      if (waiter === undefined) return
      this.pending.delete(frame.id)
      if (frame.error) waiter.reject(new Error(frame.error.message))
      else waiter.resolve(frame.result)
    })
  }

  static async connect(url) {
    if (typeof WebSocket === 'undefined') {
      throw new Error('需要 Node 22+（内置 WebSocket）。当前 Node: ' + process.version)
    }
    const socket = new WebSocket(url)
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true })
      socket.addEventListener('error', () => reject(new Error(`无法连接 ${url}`)), { once: true })
    })
    return new Cdp(socket)
  }

  send(method, params = {}) {
    const id = this.nextId++
    this.socket.send(JSON.stringify({ id, method, params }))
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      setTimeout(() => {
        if (!this.pending.has(id)) return
        this.pending.delete(id)
        reject(new Error(`${method} 超时`))
      }, 15000)
    })
  }

  close() {
    this.socket.close()
  }
}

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
 * @returns {string} an expression evaluating to `{ name, ok, detail }[]`
 */
function probeSource(expect) {
  return `(() => {
  const expect = ${JSON.stringify(expect)}
  const rows = []
  const add = (name, ok, detail) => rows.push({ name, ok, detail })

  const body = document.body
  const dark = body.hasAttribute('data-ds-dark-theme')
  const mode = dark ? 'dark' : 'light'
  add('正在运行的配色', true, mode)

  const hexToRgb = (hex) => {
    const h = hex.replace('#', '')
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6)
    const n = parseInt(full, 16)
    return 'rgb(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ')'
  }

  // 1. The token layer actually reached the page.
  const surface = getComputedStyle(body).getPropertyValue('--dsw-alias-bg-base').trim()
  add('主题 token 层已装入', surface.toLowerCase() === expect.surface[mode].toLowerCase(),
    'bg-base=' + surface + '，期望 ' + expect.surface[mode])

  const link = getComputedStyle(body).getPropertyValue('--dsw-alias-link').trim()
  add('链接色是朱砂', link.toLowerCase() === expect.link[mode].toLowerCase(),
    'link=' + link + '，期望 ' + expect.link[mode])

  // 2. The reading surface painted — only meaningful inside a message row.
  const quote = document.querySelector('[data-chat-turn] blockquote')
  if (quote === null) {
    add('阅读面：引用块', false, '会话里没有引用块（先发一条带 > 引用的消息再跑）')
  } else {
    const qs = getComputedStyle(quote)
    add('阅读面：引用块底色', qs.backgroundColor === hexToRgb(expect.prose[mode].quoteBg),
      qs.backgroundColor + '，期望 ' + hexToRgb(expect.prose[mode].quoteBg))
    add('阅读面：引用块边线', qs.borderLeftColor === hexToRgb(expect.prose[mode].quoteRule),
      qs.borderLeftColor + '，期望 ' + hexToRgb(expect.prose[mode].quoteRule))
  }

    // 3. Glass: the composer is the one surface it is allowed to touch.
    const card = document.querySelector('[data-composer-card]')
    if (card === null) {
      add('液态玻璃', false, '找不到 [data-composer-card]')
    } else {
      const filter = getComputedStyle(card).backdropFilter
      // Both schemes wear the material; the picture no longer switches light off.
      add('液态玻璃配方', filter === expect.glass[mode], filter + '，期望 ' + expect.glass[mode])
    }

  // 4. Paper grain.
  const scroll = document.querySelector('[data-conversation-scroll]')
  if (scroll === null) {
    add('纸纹', false, '找不到 [data-conversation-scroll]')
  } else {
    const image = getComputedStyle(scroll).backgroundImage
    add('纸纹是内联 SVG', image.startsWith('url("data:image/svg+xml'), image.slice(0, 48) || '(none)')
  }

  // 4b. The picture lives on the body background, never on a fixed overlay:
  // an overlay at z-index 0 would paint above the conversation and wash it out.
  if (body.hasAttribute('data-dsh-cinnabar-bg')) {
    const layers = getComputedStyle(body).backgroundImage
    add(
      '背景图铺在 body 上',
      layers.includes('linear-gradient') && layers.includes('url('),
      layers.slice(0, 72) || '(none)',
    )
    add('背景层没有盖住内容', getComputedStyle(body).backdropFilter === 'none', 'body backdrop-filter=' + getComputedStyle(body).backdropFilter)
  }

  // 4c. The sidebar column joins the picture's wash — and only when there is one.
  const column = document.querySelector("[data-slot='sidebar'] > *")
  if (column === null) {
    add('侧栏列', false, "找不到 [data-slot='sidebar'] > *（锚点结构可能变了）")
  } else {
    const filter = getComputedStyle(column).backdropFilter
    const picture = body.hasAttribute('data-dsh-cinnabar-bg')
    const expected = picture ? 'blur(18px) saturate(1.2)' : 'none'
    add('侧栏只在有图时铺材质', filter === expected, filter + '，期望 ' + expected + (picture ? '（已开启背景图）' : '（未开启背景图）'))
  }

  // 5. Warm elevation.
  const shadow = getComputedStyle(body).getPropertyValue('--cinnabar-shadow-panel').trim()
  add('暖阴影已接管', shadow.includes('var(--dsw-elevation-stroke)'), shadow || '(none)')

  // 6. The entrance animation cleaned up after itself.
  const boot = document.querySelectorAll('.cinnabar-boot, .cinnabar-boot-mark')
  add('入场幕布已回收', boot.length === 0, boot.length + ' 个节点残留')

  // 7. The stylesheet is the current one, not a stale bundle.
  const marker = [...document.querySelectorAll('style')].some((s) => s.textContent && s.textContent.includes('reading surface'))
  add('样式表包含阅读面', marker, marker ? 'reading surface 已注入' : 'bundle 是旧的（重启客户端）')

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

let socketUrl
try {
  socketUrl = await resolveTarget(args)
} catch (error) {
  console.error(`连不上调试端口：${error.message}`)
  console.error('')
  usage()
  process.exit(2)
}

const cdp = await Cdp.connect(socketUrl)
try {
  const result = await cdp.send('Runtime.evaluate', {
    expression: probeSource(EXPECT),
    returnByValue: true,
    awaitPromise: false,
  })
  if (result.exceptionDetails !== undefined) {
    console.error('页面里执行探针失败：', result.exceptionDetails.text ?? JSON.stringify(result.exceptionDetails))
    process.exitCode = 1
  } else {
    const rows = result.result.value
    let failed = 0
    for (const { name, ok, detail } of rows) {
      if (!ok) failed++
      console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`)
    }
    console.log(`\n${rows.length - failed}/${rows.length} live checks passed`)
    if (failed > 0) process.exitCode = 1
  }
} finally {
  cdp.close()
}
