/**
 * Render the theme against the host's REAL stylesheets, in headless Chrome, and
 * screenshot it.
 *
 * Why it exists: two attempts at the background picture were designed from a
 * static reading of the bundles, and both were wrong in ways only a rendered
 * page shows. The first put an 82% wash on a fixed z-index:0 overlay and painted
 * the whole conversation out; the second moved it onto the body and the picture
 * disappeared behind the frame and the columns. Reading the CSS could not have
 * settled either question — rendering could.
 *
 * What is real: the host's own CSS, pulled out of the installed `app.asar`
 * (hashed class names and all), plus the theme sheet exactly as the bundle
 * ships it (variables included).
 * What is NOT real: the DOM contents. A skeleton with the host's class names
 * stands in for the app, so this checks *styles*, not behaviour. Anything
 * driven by React state, data or plugins still needs the live client
 * (`tools/live-check.mjs`).
 *
 *   node tools/render-harness.mjs                 # light + dark into tmp/harness/
 *   node tools/render-harness.mjs --mode dark
 *   node tools/render-harness.mjs --width 1440 --height 900
 *
 * Exit codes: 0 rendered, 2 could not launch a browser (not a repository fault —
 * see the note it prints about the sandbox).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { listDirSmart, readTextSmart } from './asar.mjs'
import { readBaseline, readClientBundle } from './baseline.mjs'
import { workspacePreview } from './workspace-preview.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const OUT_DIR = join(ROOT, 'tmp', 'harness')

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}
const modes = opt('mode') === undefined ? ['light', 'dark'] : [opt('mode')]
const width = Number(opt('width', 1600))
const height = Number(opt('height', 1000))
const optionsArg = args.indexOf('--options')
const optionsKind = optionsArg >= 0 ? (args[optionsArg + 1] && !args[optionsArg + 1].startsWith('--') ? args[optionsArg + 1] : 'messages') : null
const optionsMode = optionsKind !== null
const workspaceMode = args.includes('--workspace')
if (optionsMode && workspaceMode) throw new Error('--workspace 与 --options 分别使用')

// ---------------------------------------------------------------------------
// Host CSS — the real thing, out of the installed asar
// ---------------------------------------------------------------------------

const baseline = readBaseline()
const root = baseline.pkg.dir.replace(/dsh-client-ui-theme$/, '')
const HOST_PACKAGES = [
  'dsh-client-ui-theme',
  'dsh-client-ui-layout',
  'dsh-client-ui-sidebar',
  'dsh-client-ui-conversation',
  'dsh-client-ui-chat',
  ...(workspaceMode ? ['dsh-client-ui-workspace'] : []),
]

const hostSheets = []
for (const name of HOST_PACKAGES) {
  const text = readClientBundle(join(root, name), name)
  if (!text) throw new Error(`cannot read ${name} from the installed DSH — is the desktop app present?`)
  for (const m of text.matchAll(/(?:const css(?:\$\d+)?|var \w+_css_default)\s*=\s*`([\s\S]*?)`\s*;/g)) hostSheets.push(m[1])
}

// The page shell (`dsh-web-frontend/dist/assets/index-*.css`): the few rules that
// aim at html/body/#root and decide what is painted behind everything. Read
// through the asar helpers — a plain `existsSync` cannot see inside app.asar,
// and a silently empty pageCss is what makes the frame collapse to content
// height instead of the viewport.
const ASSETS = join(root, 'dsh-web-frontend', 'dist', 'assets')
let pageCss = ''
try {
  const pageFiles = listDirSmart(ASSETS).filter((f) => f.endsWith('.css') && f.startsWith('index-'))
  pageCss = pageFiles.map((f) => readTextSmart(join(ASSETS, f))).filter(Boolean).join('\n')
} catch (error) {
  console.warn(`page shell css unavailable (${error.message}) — the render will lack html/body height rules`)
}
if (pageCss.length === 0) console.warn('page shell css is empty — the frame may collapse instead of filling the viewport')

// ---------------------------------------------------------------------------
// The theme, exactly as the bundle ships it
// ---------------------------------------------------------------------------

const tokens = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8')).tokens
const clientSource = readFileSync(join(ROOT, 'lib', 'client.js'), 'utf8')

/** Read a JS string literal from the bundle, whether JSON-encoded or a template. */
const literal = (name) => {
  const json = new RegExp(`const ${name} = ("(?:[^"\\\\]|\\\\.)*");`).exec(clientSource)
  if (json) return JSON.parse(json[1])
  const tpl = new RegExp(`const ${name} = \`([\\s\\S]*?)\`;`).exec(clientSource)
  if (tpl) return tpl[1]
  throw new Error(`lib/client.js has no ${name} — run npm run build:client`)
}

const themeSheet = [
  'MOTION_VARIABLES',
  'MOTION_CSS',
  'GLASS_CSS',
  'RUNNING_CSS',
  'PROSE_VARIABLES',
  'PROSE_CSS',
  'IDENTITY_CSS',
  'STAMP_CSS',
  'CODEBLOCK_CSS',
  'PAPER_VARIABLES',
  'PAPER_CSS',
  'DETAILS_CSS',
  'ACCESS_VARIABLES',
  'ACCESS_CSS',
  'TOC_CSS',
  'HERO_CSS',
  'ROUND_CSS',
].map(literal).join('\n')

/** The palette as the runtime publishes it: one rule per scheme. */
const palette = (mode) =>
  `body${mode === 'dark' ? '[data-ds-dark-theme]' : ''}{` +
  Object.entries(tokens)
    .filter(([name]) => /^--(dsw|shiki)/.test(name))
    .map(([name, pair]) => `${name}:${pair[mode]}`)
    .join(';') +
  '}'

// ---------------------------------------------------------------------------
// The skeleton — the host's class names, invented contents
// ---------------------------------------------------------------------------

const turn = (who, text) =>
  `<div data-chat-turn><p style="margin:0;padding:14px 0"><strong>${who}</strong> ${text}</p></div>`

/** A markdown-shaped turn, so the reading surface (headings, quotes) has something to paint. */
const richTurn = () =>
  `<div data-chat-turn><div style="padding:14px 0">
  <h2 style="margin:0 0 10px">为什么只动标题</h2>
  <p style="margin:0 0 10px">正文的行高、字重与底色层次，用来判断这套纸色读久了累不累。</p>
  <blockquote style="margin:0">引用块是一张引用过的纸，不是一对灰括号。</blockquote>
</div></div>`

/**
 * The host's wide-table hook, exactly as the app builds it.
 *
 * A ≥4-column table is wrapped in `.tableScroll.md-table-wide`, and
 * AssistantMarkdown's body widens that wrapper to the whole transcript with
 * `calc()` over `100cqw` and `--dsh-chat-content-width`. Both class names are
 * build hashes, so they are read out of the host sheet instead of hard-coded —
 * an upgrade that re-hashes them changes nothing here, and a sheet that loses
 * the hook drops the turn instead of rendering a table that no longer
 * demonstrates anything.
 */
const hostSheet = [...hostSheets, pageCss].join('\n')
/** Find a hashed class by the declaration only that module's block carries. */
const classCarrying = (suffix, declaration) => {
  for (const rule of hostSheet.matchAll(/\.([_A-Za-z][-_A-Za-z0-9]*)\{([^}]*)\}/g)) {
    if (rule[1].includes(suffix) && rule[2].includes(declaration)) return rule[1]
  }
  return undefined
}
const mdBodyClass = classCarrying('_body', '--dsh-assistant-block-gap')
const tableScrollClass = classCarrying('_tableScroll', 'overflow-x:auto')

/** A four-column table — the host's own break-out case, inside a 版框 row. */
const wideTableTurn = () => {
  if (mdBodyClass === undefined || tableScrollClass === undefined) return ''
  const rootClass = mdBodyClass.replace(/_body$/, '_root')
  return `<div data-chat-turn><div class="${rootClass}"><div class="${mdBodyClass}">
           <p style="margin:0 0 12px">四列的表格走宿主的宽表通道，在版框里要留在框内。</p>
           <div class="${tableScrollClass} md-table-wide"><table>
             <thead><tr><th>渠道</th><th>条目数</th><th>来源</th><th>不发 npm</th></tr></thead>
             <tbody>
               <tr><td>DSH 发现页索引</td><td>6974</td><td>6974 条全是 npm 源，0 条 GitHub-only</td><td>搜不到</td></tr>
               <tr><td>dshmarket 注册表</td><td>13281</td><td>6306 条无 npm，装法是 dsh plugin add github:owner/repo</td><td>能装，从源码装</td></tr>
             </tbody>
           </table></div>
         </div></div></div>`
}

const page = (mode) => `<!doctype html><html lang="zh" data-windows-titlebar data-platform="win32"><head><meta charset="utf-8"><style>
${hostSheets.join('\n')}
${pageCss}
${palette(mode)}
${themeSheet}
</style></head>
<body ${mode === 'dark' ? 'data-ds-dark-theme' : ''}>
<div id="root"><div data-slot="root" style="display:contents">
 <div class="mP3x-q_frame" data-windows-titlebar>
  <div class="mP3x-q_sidebarCol"><div data-slot="sidebar" style="display:contents"><div class="wtg9ga_root">
     <div style="padding:10px 6px">新会话</div>
     <div style="padding:10px 6px">插件</div>
     <div data-row-key="workspace:personal" aria-expanded="true" style="padding:10px 6px">工作区 · 个人文件夹</div>
     <div data-row-key="session:a" aria-selected="true" style="padding:10px 6px">当前会话：检查纸张的层次</div>
     <div data-row-key="session:b" style="padding:10px 6px;color:var(--dsw-alias-label-secondary)">上一次的会话：配色门禁</div>
     <div data-row-key="session:c" data-cinnabar-live="running" style="padding:10px 6px;color:var(--dsw-alias-label-secondary)">运行中的会话</div>
     <div data-row-key="session:d" data-cinnabar-pending="approval" style="padding:10px 6px;color:var(--dsw-alias-label-secondary)">等你回答的会话</div>
  </div></div></div>
  <div class="mP3x-q_centerCol"><div data-slot="main.conversation" style="display:contents">
   <div class="an3WzG_root" data-conversation-content>
     <div style="padding:14px 24px;display:flex;gap:28px"><span>对话</span><span>轨迹</span><span>上下文</span><span>编队</span></div>
     <div data-conversation-scroll data-conversation-session style="flex:1;overflow:auto;display:flex;justify-content:center;container-type:inline-size">
       <div data-slot="conversation.chat.flow" style="width:720px;--dsh-chat-content-width:720px">
         <div data-chat-turn><div data-message-bubble>代码块里的复制按钮在哪里？</div></div>
         <div data-chat-turn><div class="_block_kjs70_4" data-code-wrap="false" style="margin:14px 0;border:0.5px solid var(--dsw-alias-border-l1);border-radius:10px;overflow:hidden">
           <div class="_banner_kjs70_24" data-code-block-banner style="background:var(--dsw-alias-markdown-code-block-banner);display:flex;justify-content:space-between;align-items:center;padding:9px 14px;gap:12px">
             <div style="display:flex;gap:8px;align-items:center"><span>ts</span><span style="color:var(--dsw-alias-label-tertiary);font-size:11px">gate.mjs</span></div>
             <div style="display:flex;gap:10px;font-size:11px;color:var(--dsw-alias-label-tertiary)"><button style="all:unset;cursor:pointer">复制</button><button style="all:unset;cursor:pointer">换行</button></div>
           </div>
           <pre style="margin:0;padding:14px 16px;background:var(--shiki-background);color:var(--shiki-foreground);font-family:var(--ds-font-family-code);font-size:12px;line-height:20px"><code>const ok = contrast(fg, bg) >= 4.5</code></pre>
         </div></div>
         <div data-chat-turn><div class="_block_kjs70_4" data-code-wrap="false" style="margin:14px 0;border:0.5px solid var(--dsw-alias-border-l1);border-radius:10px;overflow:hidden">
           <div class="_banner_kjs70_24" data-code-block-banner style="background:var(--dsw-alias-markdown-code-block-banner);display:flex;justify-content:space-between;align-items:center;padding:9px 14px;gap:12px">
             <div style="display:flex;gap:8px;align-items:center"><span>ts</span><span style="color:var(--dsw-alias-label-tertiary);font-size:11px">聚焦/悬停时（操作出现）</span></div>
             <div style="display:flex;gap:10px;font-size:11px;color:var(--dsw-alias-label-tertiary)"><button autofocus style="all:unset;cursor:pointer">复制</button><button style="all:unset;cursor:pointer">换行</button></div>
           </div>
           <pre style="margin:0;padding:14px 16px;background:var(--shiki-background);color:var(--shiki-foreground);font-family:var(--ds-font-family-code);font-size:12px;line-height:20px"><code>const ok = contrast(fg, bg) >= 4.5</code></pre>
         </div></div>
         <div data-chat-turn><div style="display:flex;justify-content:flex-end"><div class="_bubble_1sgyj_1" data-message-bubble data-text-interaction-source>这张图用来检查纸张、玻璃和正文的实际观感。</div></div></div>
         ${turn('助手', '这一段是回答正文，用来观察行高、字重与底色层次是否读得舒服。')}
         ${richTurn()}
         ${wideTableTurn()}
         ${turn('助手', '行内代码 <code>accept="image/*"</code> 与次级信息也要保持清晰。')}
         <div data-chat-turn data-chat-flow-kind="turn-error"><div style="padding:12px 0;color:var(--dsw-alias-label-secondary)">这一轮失败了：模型返回了不完整的结果。</div></div>
         <div data-chat-turn data-chat-flow-kind="turn-max-tokens"><div style="padding:12px 0;color:var(--dsw-alias-label-secondary)">达到本次输出上限，回答在这里被截断。</div></div>
         <div data-chat-turn><div data-message-bubble>那只有一句提问的时候呢？</div></div>
       </div>
     </div>
     <div data-composer-card style="margin:12px auto;width:720px;padding:16px;border-radius:20px">发消息或创建任务…</div>
   </div>
  </div></div>
  <div class="mP3x-q_rightbarCol"></div>
 </div>
</div></div></body></html>`

// ---------------------------------------------------------------------------
// Option boards — two design candidates, same conversation, side by side
// ---------------------------------------------------------------------------

const OPTION_BOARDS = {
  messages: (await import('./message-options.mjs')).MESSAGE_OPTIONS,
  code: (await import('./code-options.mjs')).CODE_OPTIONS,
  sidebar: (await import('./sidebar-options.mjs')).SIDEBAR_OPTIONS,
  hero: (await import('./hero-options.mjs')).HERO_OPTIONS,
  tools: (await import('./toolrow-options.mjs')).TOOLROW_OPTIONS,
  rounds: (await import('./round-options.mjs')).ROUND_OPTIONS,
}
const board = optionsMode ? OPTION_BOARDS[optionsKind] : undefined
if (optionsMode && board === undefined) throw new Error(`--options ${optionsKind}: expected one of ${Object.keys(OPTION_BOARDS).join(', ')}`)

const optionsPage = (mode) => `<!doctype html><html lang="zh" data-windows-titlebar data-platform="win32"><head><meta charset="utf-8"><style>
${hostSheets.join('\n')}
${pageCss}
${palette(mode)}
${themeSheet}
${board.map((o) => o.css).join('\n')}
body { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
       font-family: var(--dsh-font-family-text-default); }
.cx-board { width: 760px; margin: 0 auto; padding: 28px 0 8px; }
.cx-band { padding: 22px 0; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.cx-band:first-child { border-top: 0; }
.cx-title { font-size: 12px; letter-spacing: 0.1em; color: var(--cinnabar-prose-quote-rule); }
.cx-note-line { margin: 4px 0 18px; font-size: 12px; line-height: 18px;
                color: var(--dsw-alias-label-tertiary); }
</style></head>
<body ${mode === 'dark' ? 'data-ds-dark-theme' : ''}>
<div id="root"><div class="cx-board">
${board.map(
  (o) => `<section class="cx-band">
  <div class="cx-title">${o.label}</div>
  <div class="cx-note-line">${o.note}</div>
  ${o.body()}
</section>`,
).join('\n')}
</div></div></body></html>`


const CHROME_CANDIDATES = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p) => typeof p === 'string' && p.length > 0)

const browser = CHROME_CANDIDATES.find((p) => existsSync(p))
mkdirSync(OUT_DIR, { recursive: true })

const written = []
for (const mode of modes) {
  const pages = workspaceMode
    ? ['chat', 'welcome'].map(scene => ({
        name: `workspace-${scene}-${mode}`,
        html: workspacePreview(scene, mode, [...hostSheets, pageCss, palette(mode), themeSheet].join('\n')),
      }))
    : [{ name: optionsMode ? `options-${optionsKind}-${mode}` : mode, html: optionsMode ? optionsPage(mode) : page(mode) }]
  for (const { name, html } of pages) {
    const htmlPath = join(OUT_DIR, `${name}.html`)
    const pngPath = join(OUT_DIR, `${name}.png`)
    writeFileSync(htmlPath, html)
    written.push({ mode, htmlPath, pngPath })
  }
}

if (browser === undefined) {
  console.error('找不到 Chrome / Edge。设 CHROME=<可执行文件> 再试。')
  console.error(`HTML 已写好，可以直接在浏览器里打开：\n${written.map((w) => '  ' + w.htmlPath).join('\n')}`)
  process.exit(2)
}

for (const { mode, htmlPath, pngPath } of written) {
  const fileUrl = `file:///${htmlPath.replace(/\\/g, '/')}`
  try {
    execFileSync(
      browser,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--disable-extensions',
        '--disable-background-networking',
        `--user-data-dir=${join(OUT_DIR, `profile-${mode}`)}`,
        `--window-size=${width},${height}`,
        '--virtual-time-budget=2000',
        `--screenshot=${pngPath}`,
        fileUrl,
      ],
      { stdio: 'pipe' },
    )
  } catch (error) {
    // Spawning a browser is refused inside the file sandbox (EPERM), and the
    // HTML is already on disk — say so instead of failing with a stack trace.
    console.error(`无法启动浏览器（${error.code ?? error.message}）。`)
    console.error('沙箱不允许起子进程；HTML 已经生成，可以直接在浏览器里打开：')
    console.error(`  ${htmlPath}`)
    console.error('或者在放宽权限的环境里重跑这条命令。')
    process.exit(2)
  }
  if (!existsSync(pngPath)) {
    console.error(`浏览器没有写出 ${pngPath}`)
    process.exit(1)
  }
  console.log(`wrote ${pngPath}`)
}
