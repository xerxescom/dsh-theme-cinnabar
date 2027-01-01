import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { listDirSmart, readTextSmart } from './asar.mjs'
import { readBaseline, readClientBundle } from './baseline.mjs'
import { roundFallbackCss } from './round.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

export function renderStyles({ workspace = false, roundFallback = true } = {}) {
  const baseline = readBaseline()
  const root = dirname(baseline.pkg.dir)
  const HOST_PACKAGES = [
    'dsh-client-ui-theme',
    'dsh-client-ui-layout',
    'dsh-client-ui-sidebar',
    'dsh-client-ui-conversation',
    'dsh-client-ui-chat',
    // 0.4+ 把 Markdown 正文与宽表样式搬进了共享组件包；少了它，回归样本
    // 找不到 `_markdown` 根与 `.md-table-wide` 的规则。
    'dsh-client-ui-primitives',
    ...(workspace ? ['dsh-client-ui-workspace'] : []),
  ]

  const hostSheets = []
  for (const name of HOST_PACKAGES) {
    const text = readClientBundle(baseline.pkg.dir, name)
    if (!text) throw new Error(`cannot read ${name} from the installed DSH — is the desktop app present?`)
    // 0.4+ 把内联 CSS 装进 `"src/…css":{text:context=>`…`}` 的映射；rc.x 是
    // `const css = `…`` / `var x_css_default = `…``。两种都要读，否则 0.4
    // 之后 hostSheets 会悄悄为空（只剩 ui-theme 的 sheet）。
    const legacy = [...text.matchAll(/(?:const css(?:\$\d+)?|var \w+_css_default)\s*=\s*`([\s\S]*?)`\s*;/g)]
    const mapped = [...text.matchAll(/"src\/[^"]+\.css":\{text:context=>`([\s\S]*?)`\}/g)]
    const sheets = [...mapped, ...legacy]
    hostSheets.push(...sheets.map(match => match[1]))
    if (name === 'dsh-client-ui-theme' && !sheets.some(match => match[1] === baseline.sheets['design-platform.css'])) {
      hostSheets.unshift(...Object.values(baseline.sheets))
    }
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
    'TOOLROW_CSS',
    'WORKBENCH_CSS',
    'GLASS_CRYSTAL_CSS',
    'ACCENT_VARIABLES_CSS',
  ].map(literal).concat(roundFallback ? [roundFallbackCss()] : []).join('\n')

  /** The palette as the runtime publishes it: one rule per scheme. */
  const palette = (mode) =>
    `body${mode === 'dark' ? '[data-ds-dark-theme]' : ''}{` +
    Object.entries(tokens)
      .filter(([name]) => /^--(dsw|shiki)/.test(name))
      .map(([name, pair]) => `${name}:${pair[mode]}`)
      .join(';') +
    '}'

  return { baseline, hostSheets, pageCss, palette, themeSheet }
}

const CHROME_CANDIDATES = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p) => typeof p === 'string' && p.length > 0)

export const findBrowser = () => CHROME_CANDIDATES.find((path) => existsSync(path))
