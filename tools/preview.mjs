/**
 * Emits `preview.html` — a self-contained, interactive showcase of Cinnabar (朱砂).
 *
 * Deployed to GitHub Pages as `index.html` by `.github/workflows/pages.yml`.
 * Every colour, contrast number and decorative stylesheet layer is pulled from
 * `tools/tokens.json`, `tools/report.json` and the real generator modules so the
 * demo cannot drift from what `lib/client.js` ships.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contrast, parseColor } from './color.mjs'
import { GLASS, GLASS_CRYSTAL, GLASS_CRYSTAL_LIGHT, GLASS_LIGHT, glassCrystalCss, glassCss } from './glass.mjs'
import { detailsCss } from './details.mjs'
import { bootEntranceCss } from './motion.mjs'
import { derivePaper, paperCss, paperVariables } from './paper.mjs'
import { deriveProse, proseCss, proseVariables } from './prose.mjs'
import { identityCss } from './identity.mjs'
import { roundCss, roundFallbackCss } from './round.mjs'
import { toolrowCss } from './toolrow.mjs'
import { workbenchCss } from './workbench.mjs'
import { stampCss } from './stamp.mjs'
import { codeblockCss } from './codeblock.mjs'
import { tocCss } from './toc.mjs'
import { heroCss } from './hero.mjs'
import { runningCss } from './running.mjs'
import { WHALE_PATH, WHALE_VIEWBOX } from './whale.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const data = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
const tokens = data.tokens
const motion = report.motion ?? null
if (motion === null) throw new Error('report.json has no motion block — run `node tools/palette.mjs` first')

const REPO_URL = 'https://github.com/xerxescom/dsh-theme-cinnabar'

/**
 * @param {string} name
 * @param {'light' | 'dark'} mode
 * @returns {string}
 */
const colour = (name, mode) => tokens[name]?.[mode] ?? 'currentColor'

/**
 * @param {string} fgName
 * @param {string} bgName
 * @param {'light' | 'dark'} mode
 */
const ratioOf = (fgName, bgName, mode) =>
  contrast(parseColor(colour(fgName, mode)), parseColor(colour(bgName, mode))).toFixed(2)

/** Render the `--dsw-*` and `--shiki-*` token map for one scheme. */
function cssTokenLines(mode) {
  return Object.entries(tokens)
    .map(([name, pair]) => `  ${name}: ${pair[mode]};`)
    .join('\n')
}

/**
 * Re-scope a shipped stylesheet (written against `body ...`) so it paints
 * inside `#workbench:not([data-stock])`. That lets the visitor flip the
 * simulated desktop app between Cinnabar and stock DSH without turning off the
 * surrounding page's theme.
 */
function scopeToWorkbench(css) {
  const stdDark = 'body[data-ds-dark-theme]:not([data-cinnabar-glass="off"]):not([data-cinnabar-glass="crystal"])'
  const stdLight = 'body:not([data-ds-dark-theme]):not([data-cinnabar-glass="off"]):not([data-cinnabar-glass="crystal"])'
  return css
    .replaceAll(`${stdDark}[data-cinnabar-paper="off"] `, 'body[data-ds-dark-theme] #workbench:not([data-stock])[data-no-paper] ')
    .replaceAll(`${stdLight}[data-cinnabar-paper="off"] `, 'body:not([data-ds-dark-theme]) #workbench:not([data-stock])[data-no-paper] ')
    .replaceAll(`${stdDark} `, 'body[data-ds-dark-theme] #workbench:not([data-stock]) ')
    .replaceAll(`${stdLight} `, 'body:not([data-ds-dark-theme]) #workbench:not([data-stock]) ')
    .replaceAll('body[data-ds-dark-theme]:not([data-cinnabar-round="off"])', 'body[data-ds-dark-theme] #workbench:not([data-stock]):not([data-no-round])')
    .replaceAll('body:not([data-cinnabar-round="off"])', '#workbench:not([data-stock]):not([data-no-round])')
    .replaceAll('body[data-cinnabar-paper="off"] ', '#workbench:not([data-stock])[data-no-paper] ')
    .replaceAll('body[data-cinnabar-stamp="latin"] ', 'body[data-cinnabar-stamp="latin"] #workbench:not([data-stock]) ')
    .replaceAll('body:not([data-ds-dark-theme]) ', 'body:not([data-ds-dark-theme]) #workbench:not([data-stock]) ')
    .replaceAll('body[data-ds-dark-theme] ', 'body[data-ds-dark-theme] #workbench:not([data-stock]) ')
    .replaceAll('body,\nbody *', '#workbench:not([data-stock]),\n#workbench:not([data-stock]) *')
    .replaceAll('body {\n', '#workbench:not([data-stock]) {\n')
    .replaceAll('body[data-ds-dark-theme] {\n', 'body[data-ds-dark-theme] #workbench:not([data-stock]) {\n')
    .replaceAll('body [', '#workbench:not([data-stock]) [')
    .replaceAll('body ::', '#workbench:not([data-stock]) ::')
}

const prose = deriveProse(tokens)
const paper = derivePaper(tokens)
const accessLines = (mode) => Object.entries(report.access?.[mode] ?? {}).map(([k, v]) => `  --dsw-alias-${k}: ${v} !important;`).join('\n')
const simContrastCss = `
#workbench[data-cvd="deutan"] { filter: url(#cvd-deutan); }
#workbench[data-cvd="protan"] { filter: url(#cvd-protan); }
#workbench[data-cvd="tritan"] { filter: url(#cvd-tritan); }
#workbench[data-sim-contrast="more"] {
${accessLines('light')}
}
body[data-ds-dark-theme] #workbench[data-sim-contrast="more"] {
${accessLines('dark')}
}
.wb-sim-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin: 0 0 12px;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
.playground-card {
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  padding: 22px 24px;
  margin: 0 0 38px;
}
.pg-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.pg-head h2 { margin: 0 0 4px; font-size: 19px; }
.pg-head p { margin: 0; font-size: 13px; color: var(--dsw-alias-label-tertiary); }
.pg-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 22px;
}
@media (max-width: 760px) { .pg-grid { grid-template-columns: 1fr; } }
.pg-controls { display: flex; flex-direction: column; gap: 14px; }
.pg-slider-row { display: flex; flex-direction: column; gap: 6px; }
.pg-slider-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
}
.pg-slider-meta strong {
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}
.pg-slider-row input[type="range"] {
  width: 100%;
  accent-color: var(--dsw-alias-state-business-primary);
  cursor: pointer;
}
.pg-meters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.pg-meter {
  padding: 10px 12px;
  border-radius: 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-base);
}
.pg-meter-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
}
.pg-lamp {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 999px;
}
.pg-lamp.pass { background: var(--dsw-alias-state-success-primary); }
.pg-lamp.warn { background: var(--dsw-alias-state-warn-label); }
.pg-lamp.fail { background: var(--dsw-alias-state-error-primary); }
.pg-meter-val {
  margin-top: 4px;
  font-size: 15px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}
.pg-meter-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.pg-export {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pg-export-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.pg-export pre {
  margin: 0;
  padding: 10px 12px;
  border-radius: 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 1.5;
  overflow-x: auto;
}
`
const accentsData = data.accents ?? {}
const accentsReport = report.accents ?? {}
const accentPresets = Object.values(accentsData).map((entry) => {
  const rep = accentsReport[entry.id]
  return {
    id: entry.id,
    name: entry.name,
    swatch: entry.swatch,
    tokens: entry.tokens ?? {},
    motion: rep?.motion ?? motion,
    prose: rep?.prose ?? prose,
  }
})

const proseRow = (mode, fg, on) => prose.contrast.find((row) => row.mode === mode && row.fg === fg && row.on === on)

/** What the composer's text clears once the pane is translucent over its bound. */
const glassWorstCaseDark = (() => {
  const [r, g, b] = parseColor(colour('--dsw-specific-input-major', 'dark'))
  return contrast(parseColor(colour('--dsw-alias-label-primary', 'dark')), [r, g, b, GLASS.fill], parseColor('#ffffff'))
})()

const glassWorstCaseLight = (() => {
  const [r, g, b] = parseColor(colour('--dsw-alias-bg-base', 'light'))
  const tint = GLASS_LIGHT.tint / 100
  const pane = [r, g, b].map((channel) => Math.round(channel * tint + 255 * (1 - tint)))
  return contrast(parseColor(colour('--dsw-alias-label-secondary', 'light')), [...pane, GLASS_LIGHT.fill], parseColor('#000000'))
})()

/** Same re-scoping, targeting the crystal glass preview mode. */
function scopeToCrystalWorkbench(css) {
  const cryDark = 'body[data-ds-dark-theme][data-cinnabar-glass="crystal"]'
  const cryLight = 'body:not([data-ds-dark-theme])[data-cinnabar-glass="crystal"]'
  return css
    .replaceAll(`${cryDark}[data-cinnabar-paper="off"] `, 'body[data-ds-dark-theme] #workbench:not([data-stock])[data-glass="crystal"][data-no-paper] ')
    .replaceAll(`${cryLight}[data-cinnabar-paper="off"] `, 'body:not([data-ds-dark-theme]) #workbench:not([data-stock])[data-glass="crystal"][data-no-paper] ')
    .replaceAll(`${cryDark} `, 'body[data-ds-dark-theme] #workbench:not([data-stock])[data-glass="crystal"] ')
    .replaceAll(`${cryLight} `, 'body:not([data-ds-dark-theme]) #workbench:not([data-stock])[data-glass="crystal"] ')
    .replaceAll('body:not([data-ds-dark-theme]) ', 'body:not([data-ds-dark-theme]) #workbench:not([data-stock])[data-glass="crystal"] ')
    .replaceAll('body[data-ds-dark-theme] ', 'body[data-ds-dark-theme] #workbench:not([data-stock])[data-glass="crystal"] ')
}

const workbenchCrystalCss = scopeToCrystalWorkbench(glassCrystalCss())

/** Real shipped decorative stylesheets, scoped to `#workbench:not([data-stock])`. */
const workbenchCinnabarCss = scopeToWorkbench(
  [
    glassCss(),
    runningCss(),
    proseCss(),
    identityCss(),
    roundCss(),
    roundFallbackCss(),
    toolrowCss(),
    workbenchCss(),
    stampCss(),
    codeblockCss(),
    tocCss(),
    heroCss(),
    paperCss(),
    detailsCss(),
  ].join('\n\n'),
)

const proseVarsCss = proseVariables(prose)
const paperVarsCss = paperVariables(paper)

const formatLc = (val) => (Number.isFinite(val) ? (val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)) : '—')

const ratioRows = report.pairs
  .map(
    (p) =>
      `<tr><td>${p.mode === 'light' ? '浅色' : '深色'}</td><td>${p.why}</td><td class="num">${p.ratio.toFixed(2)}</td><td class="num">${formatLc(p.apcaLc)}</td><td class="num">${p.floor.toFixed(1)}</td><td class="${p.status === 'PASS' ? 'pass' : p.status === 'INHERITED' ? 'inherit' : 'fail'}">${p.status}</td></tr>`,
  )
  .join('\n          ')

const shikiRows = report.shiki
  .map(
    (s) =>
      `<tr><td>${s.mode === 'light' ? '浅色' : '深色'}</td><td><code>${s.token.replace('--shiki-token-', '')}</code></td><td class="num">${s.ratio.toFixed(2)}</td><td class="num">${formatLc(s.apcaLc)}</td><td class="${s.status === 'PASS' ? 'pass' : 'fail'}">${s.status}</td></tr>`,
  )
  .join('\n          ')

const lowest = [...report.pairs].sort((a, b) => a.ratio - b.ratio).slice(0, 3)

const fishSvg = (width) =>
  `<svg width="${width}" viewBox="${WHALE_VIEWBOX}" fill="currentColor" aria-hidden="true"><path d="${WHALE_PATH}"/></svg>`

const lightSwatches = Object.entries(tokens)
  .filter(([name]) => name.startsWith('--dsw-static-'))
  .map(([, pair]) => `<div class="swatch" style="background:${pair.light}" title="${pair.light}"></div>`)
  .join('\n          ')

const darkSwatches = Object.entries(tokens)
  .filter(([name]) => name.startsWith('--dsw-static-'))
  .map(([, pair]) => `<div class="swatch" style="background:${pair.dark}" title="${pair.dark}"></div>`)
  .join('\n          ')

const tokenCount = Object.keys(tokens).length
const pairCount = report.pairs.length
const passCount = report.pairs.filter((p) => p.status === 'PASS').length
const shikiCount = report.shiki.length

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>朱砂 Cinnabar — DeepSeek Harness 暖墨朱砂主题预览</title>
<meta name="description" content="宣纸暖白与墨黑朱砂：${pairCount} 组对比度门禁、双色液态玻璃输入框、回合版框与侧栏运行状态提示，不改动原深浅偏好。">
<style>
/* ---- theme tokens (generated from tools/tokens.json) ---- */
body {
  color-scheme: light;
${cssTokenLines('light')}
  --dsw-elevation-stroke: 0 0 0 .5px var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  --dsw-alias-border-l1: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
  --dsw-alias-border-l2: color-mix(in srgb, var(--dsw-alias-label-primary) 15%, transparent);
  --dsw-alias-border-l3: color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent);
  --cinnabar-selection: ${motion.selection.light};
  --cinnabar-selection-text: ${motion.selectionText.light};
  --cinnabar-focus-halo: ${motion.focusHalo.light};
  --cinnabar-ease: cubic-bezier(.22, .61, .36, 1);
  --cinnabar-dur: 180ms;
}

body[data-ds-dark-theme] {
  color-scheme: dark;
${cssTokenLines('dark')}
  --dsw-alias-border-l1: color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent);
  --dsw-alias-border-l2: color-mix(in srgb, var(--dsw-alias-label-primary) 17%, transparent);
  --dsw-alias-border-l3: color-mix(in srgb, var(--dsw-alias-label-primary) 28%, transparent);
  --cinnabar-selection: ${motion.selection.dark};
  --cinnabar-selection-text: ${motion.selectionText.dark};
  --cinnabar-focus-halo: ${motion.focusHalo.dark};
}

${proseVarsCss}

${paperVarsCss}

/* ---- stock DSH tokens for interactive Before/After comparison ---- */
#workbench[data-stock] {
  --dsw-alias-bg-base: #ffffff;
  --dsw-alias-bg-layer-1: #fafafa;
  --dsw-alias-bg-layer-2: #f5f5f5;
  --dsw-alias-bg-layer-3: #ededed;
  --dsw-specific-sidebar-fill: #f7f7f8;
  --dsw-specific-sidebar-nav-item-active: #ebebed;
  --dsw-specific-bubble: #eff6ff;
  --dsw-specific-input-major: #f4f4f5;
  --dsw-specific-menu: #ffffff;
  --dsw-alias-label-primary: #18181b;
  --dsw-alias-label-secondary: #52525b;
  --dsw-alias-label-tertiary: #71717a;
  --dsw-alias-label-caption: #a1a1aa;
  --dsw-alias-border-l1: #e4e4e7;
  --dsw-alias-border-l2: #d4d4d8;
  --dsw-alias-border-l3: #a1a1aa;
  --dsw-alias-link: #4176e6;
  --dsw-alias-state-business-primary: #4176e6;
  --dsw-alias-state-business-tertiary: #dbeafe;
  --dsw-alias-markdown-inline-code: #f4f4f5;
  --dsw-alias-markdown-code-block: #f8f9fa;
  --dsw-alias-markdown-code-block-banner: #eef0f3;
  --dsw-alias-file-diff-added-bg: #e6f4e7;
  --dsw-alias-file-diff-added-gutter: #edf7ed;
  --dsw-alias-file-diff-added-marker: #01a241;
  --dsw-alias-file-diff-deleted-bg: #fce6e2;
  --dsw-alias-file-diff-deleted-gutter: #fdece9;
  --dsw-alias-file-diff-deleted-marker: #ba2723;
  --shiki-background: #f8f9fa;
  --shiki-foreground: #24292e;
  --shiki-token-keyword: #cf222e;
  --shiki-token-function: #8250df;
  --shiki-token-string: #0a3069;
  --shiki-token-constant: #0550ae;
  --shiki-token-comment: #6e7781;
  --shiki-token-parameter: #24292e;
  --shiki-token-punctuation: #57606a;
  --dsw-elevation-soft: 0 2px 10px rgba(0, 0, 0, 0.06);
  --dsw-elevation-panel: 0 4px 16px rgba(0, 0, 0, 0.08);
  --dsw-elevation-prominent: 0 8px 24px rgba(0, 0, 0, 0.12);
}

body[data-ds-dark-theme] #workbench[data-stock] {
  --dsw-alias-bg-base: #151517;
  --dsw-alias-bg-layer-1: #1c1c1f;
  --dsw-alias-bg-layer-2: #242428;
  --dsw-alias-bg-layer-3: #2e2e33;
  --dsw-specific-sidebar-fill: #1a1a1d;
  --dsw-specific-sidebar-nav-item-active: #27272c;
  --dsw-specific-bubble: #1e293b;
  --dsw-specific-input-major: #222226;
  --dsw-specific-menu: #242428;
  --dsw-alias-label-primary: #f4f4f5;
  --dsw-alias-label-secondary: #a1a1aa;
  --dsw-alias-label-tertiary: #71717a;
  --dsw-alias-label-caption: #52525b;
  --dsw-alias-border-l1: #27272a;
  --dsw-alias-border-l2: #3f3f46;
  --dsw-alias-border-l3: #52525b;
  --dsw-alias-link: #7aaaff;
  --dsw-alias-state-business-primary: #7aaaff;
  --dsw-alias-state-business-tertiary: #1e3a5f;
  --dsw-alias-markdown-inline-code: #27272a;
  --dsw-alias-markdown-code-block: #1b1b1f;
  --dsw-alias-markdown-code-block-banner: #232329;
  --dsw-alias-file-diff-added-bg: #1f3124;
  --dsw-alias-file-diff-added-gutter: #132016;
  --dsw-alias-file-diff-added-marker: #41c977;
  --dsw-alias-file-diff-deleted-bg: #3c1f1b;
  --dsw-alias-file-diff-deleted-gutter: #28130e;
  --dsw-alias-file-diff-deleted-marker: #fa423e;
  --shiki-background: #1b1b1f;
  --shiki-foreground: #e4e4e7;
  --shiki-token-keyword: #ff7b72;
  --shiki-token-function: #d2a8ff;
  --shiki-token-string: #a5d6ff;
  --shiki-token-constant: #79c0ff;
  --shiki-token-comment: #8b949e;
  --shiki-token-parameter: #e4e4e7;
  --shiki-token-punctuation: #a1a1aa;
  --dsw-elevation-soft: 0 2px 12px rgba(0, 0, 0, 0.35);
  --dsw-elevation-panel: 0 4px 18px rgba(0, 0, 0, 0.45);
  --dsw-elevation-prominent: 0 8px 28px rgba(0, 0, 0, 0.55);
}

/* ---- page shell & typography ---- */
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: 14px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  -webkit-font-smoothing: antialiased;
  transition: background-color 220ms var(--cinnabar-ease), color 220ms var(--cinnabar-ease);
}
body ::selection { background: var(--cinnabar-selection); color: var(--cinnabar-selection-text); }
body :is(a, button, input, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px var(--cinnabar-focus-halo);
}
a { color: var(--dsw-alias-link); }

.serif {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
}
.mono {
  font-family: "JetBrains Mono", "SF Mono", "Cascadia Code", Consolas, ui-monospace, monospace;
}

.page-wrap {
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 24px;
}

/* ---- sticky minimal top bar ---- */
.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  backdrop-filter: blur(16px) saturate(140%);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 86%, transparent);
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}
.topbar-inner {
  max-width: 1160px;
  margin: 0 auto;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--dsw-alias-label-primary);
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
}
.brand-seal {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  background: var(--dsw-alias-state-business-primary);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-base) 45%, transparent);
  transform: rotate(-3deg);
  flex: none;
}
.version-pill {
  font-size: 11px;
  font-weight: 500;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-tertiary);
  color: var(--dsw-alias-state-business-primary);
}
.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  appearance: none;
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.2;
  padding: 7px 13px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background-color 140ms var(--cinnabar-ease), border-color 140ms var(--cinnabar-ease), color 140ms var(--cinnabar-ease);
}
.btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.btn-primary {
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-bg-base);
  border-color: transparent;
}
.btn-primary:hover { opacity: 0.92; background: var(--dsw-alias-state-business-primary); }
.btn-ghost { background: transparent; border-color: transparent; color: var(--dsw-alias-label-secondary); }
.btn-ghost:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }

.segmented {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
}
.segmented button {
  appearance: none;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 11px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 140ms var(--cinnabar-ease), color 140ms var(--cinnabar-ease);
}
.segmented button[aria-pressed="true"] {
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 1px 3px rgba(35, 32, 28, 0.12), inset 0 0 0 1px var(--dsw-alias-border-l1);
}
body[data-ds-dark-theme] .segmented button[aria-pressed="true"] {
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.42), inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.accent-swatches {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.accent-btn {
  appearance: none;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 140ms var(--cinnabar-ease), border-color 140ms var(--cinnabar-ease), color 140ms var(--cinnabar-ease);
}
.accent-btn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.accent-btn[aria-pressed="true"] {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-primary);
}
.accent-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14);
  flex: none;
}
.layer-pills {
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
}
.layer-pill {
  appearance: none;
  font: inherit;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.layer-pill[aria-checked="true"] {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-primary);
}
#workbench[data-no-paper] [data-conversation-scroll],
#workbench[data-no-paper] [data-composer-seat] [data-composer-dock] {
  background-image: none !important;
}
#workbench[data-no-round] [data-chat-turn] {
  border-left: 0 !important;
  border-right: 0 !important;
  border-top: 0 !important;
  border-bottom: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  padding-inline: 0 !important;
  margin-top: 16px !important;
}
#workbench[data-no-round] [data-chat-turn]::before { display: none !important; }
#workbench[data-no-round] [data-chat-turn]:has([data-message-bubble]) {
  border-left: 2px solid var(--cinnabar-prose-quote-rule) !important;
  padding-left: 16px !important;
}
#workbench[data-no-glass] [data-composer-card],
#workbench[data-no-glass] [data-approval-key] > div,
#workbench[data-no-glass] [data-question-key] > section,
#workbench[data-no-glass] [data-plan-review-key] > section {
  background: var(--dsw-specific-input-major) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: var(--dsw-elevation-soft) !important;
}
#workbench[data-no-glass] [data-composer-card]::before,
#workbench[data-no-glass] [data-composer-card]::after,
#workbench[data-no-glass] [data-approval-key] > div::before,
#workbench[data-no-glass] [data-approval-key] > div::after,
#workbench[data-no-glass] [data-question-key] > section::before,
#workbench[data-no-glass] [data-question-key] > section::after,
#workbench[data-no-glass] [data-plan-review-key] > section::before,
#workbench[data-no-glass] [data-plan-review-key] > section::after {
  display: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
#workbench[data-no-glass] [data-composer-seat] {
  background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-base) 0%, transparent) 0px, var(--dsw-alias-bg-base) 32px) !important;
}

/* ---- editorial hero ---- */
.hero {
  padding: 34px 0 22px;
  text-align: center;
}
.hero-mark-row {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 14px;
}
.hero-seal {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  color: var(--dsw-alias-bg-base);
  background: var(--dsw-alias-state-business-primary);
  border-radius: 6px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-base) 42%, transparent), var(--cinnabar-shadow-soft);
  transform: rotate(-2deg);
  flex: none;
}
.hero-title {
  margin: 0;
  font-size: clamp(28px, 4.4vw, 38px);
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.2;
  padding-bottom: 10px;
  background-image: linear-gradient(90deg, var(--dsw-alias-state-business-primary), transparent);
  background-size: 56px 2px;
  background-position: left bottom;
  background-repeat: no-repeat;
  text-align: left;
}
.hero-sub {
  margin: 0 auto 18px;
  max-width: 620px;
  font-size: 15px;
  line-height: 1.72;
  color: var(--dsw-alias-label-secondary);
}
.hero-cta {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.hero-stats {
  display: inline-flex;
  align-items: center;
  gap: 18px;
  padding: 7px 18px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
  flex-wrap: wrap;
  justify-content: center;
}
.hero-stats strong {
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

/* ---- workbench controls & simulated desktop window ---- */
.wb-section {
  padding: 12px 0 42px;
}
.wb-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.wb-toolbar-left, .wb-toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.wb-hint {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

#workbench {
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--cinnabar-shadow-prominent);
  transition: background-color 220ms var(--cinnabar-ease), color 220ms var(--cinnabar-ease);
}
#workbench[data-stock] {
  box-shadow: 0 18px 48px -20px rgba(0, 0, 0, 0.22);
}
.wb-chrome {
  height: 36px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--dsw-specific-sidebar-fill);
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
}
.wb-dots { display: flex; gap: 6px; margin-right: 6px; }
.wb-dots span { width: 10px; height: 10px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 32%, transparent); }
.wb-badge {
  margin-left: auto;
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-tertiary);
  color: var(--dsw-alias-state-business-primary);
  font-weight: 500;
}

.wb-shell {
  display: grid;
  grid-template-columns: 244px minmax(0, 1fr);
  height: 580px;
}
@media (max-width: 820px) {
  .wb-shell { grid-template-columns: 1fr; height: auto; min-height: 580px; }
  .wb-sidebar { display: none; }
}

.wb-sidebar {
  display: flex;
  flex-direction: column;
  padding: 16px 12px 14px;
  background: var(--dsw-specific-sidebar-fill);
  border-right: 0.5px solid var(--dsw-alias-border-l2);
}
.wb-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px;
  margin-bottom: 14px;
  font-size: 14px;
  font-weight: 600;
}
.wb-new {
  width: 100%;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}
.wb-nav-heading {
  padding: 18px 8px 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--dsw-alias-label-tertiary);
}
.wb-project {
  padding: 6px 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}
.wb-sessions {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.wb-session {
  appearance: none;
  width: 100%;
  text-align: left;
  border: 0;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 7px 10px;
  border-radius: 4px;
  font: inherit;
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.wb-session:hover { background-color: var(--dsw-alias-interactive-bg-hover); }
.wb-session[aria-selected="true"] {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
#workbench[data-stock] .wb-session[aria-selected="true"] {
  background: var(--dsw-specific-sidebar-nav-item-active);
  border-radius: 8px;
}
.wb-session-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wb-session-meta {
  flex: none;
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary);
}
.wb-sidebar-foot {
  margin-top: auto;
  padding: 10px 8px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
}
.wb-sidebar-foot button {
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
}
.wb-sidebar-foot button:hover { color: var(--dsw-alias-label-primary); }

.wb-main {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--dsw-alias-bg-base);
}
.wb-scene { display: none; flex: 1; min-height: 0; flex-direction: column; position: relative; }
.wb-scene[data-active="true"] { display: flex; }

.wb-topbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 18px;
  height: 46px;
  padding: 0 24px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12.5px;
  color: var(--dsw-alias-label-tertiary);
}
.wb-topbar strong {
  margin-right: auto;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wb-topbar .active-tab { color: var(--dsw-alias-label-primary); font-weight: 500; }

/* scrollable conversation viewport */
.wb-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 28px 168px;
  display: flex;
  justify-content: center;
  scroll-behavior: smooth;
}
@media (max-width: 820px) {
  .wb-scroll { max-height: 520px; padding: 0 16px 156px; }
}
.wb-flow {
  width: min(100%, 720px);
  padding-top: 8px;
  padding-bottom: 24px;
  --dsh-chat-flow-gap: 8px;
}
/* Base turn styles (what stock DSH renders; Cinnabar layers enhance them when not [data-stock]) */
.wb-flow [data-chat-turn] {
  margin-top: 14px;
  font-size: 13.5px;
  line-height: 1.7;
}
.wb-flow [data-chat-turn] p { margin: 0 0 10px; }
.wb-flow [data-chat-turn] h2 { margin: 8px 0 14px; font-size: 16px; font-weight: 600; line-height: 1.4; }
.wb-flow [data-chat-turn] blockquote {
  margin: 10px 0 12px;
  padding: 6px 12px;
  border-left: 2px solid var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-secondary);
}
.wb-flow [data-chat-turn] code:not(pre code) {
  background: var(--dsw-alias-markdown-inline-code);
  padding: 1px 5px;
  border-radius: 4px;
  font-family: "JetBrains Mono", "SF Mono", Consolas, monospace;
  font-size: 12px;
}
.wb-flow [data-chat-turn] hr {
  border: 0;
  height: 1px;
  background: var(--dsw-alias-border-l2);
  margin: 16px 0;
}
.wb-flow [data-message-bubble] {
  display: inline-block;
  max-width: 82%;
  padding: 9px 14px;
  border-radius: 14px;
  background: var(--dsw-specific-bubble);
  color: var(--dsw-alias-label-primary);
}
#workbench[data-stock] .wb-flow [data-chat-turn]:has([data-message-bubble]) {
  display: flex;
  justify-content: flex-end;
}
#workbench[data-stock] .wb-flow [data-chat-turn][data-chat-flow-kind] {
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid var(--dsw-alias-border-l2);
}

.wb-topbar .wb-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 100%;
}
.wb-topbar [data-dockkit-tab] {
  display: inline-flex;
  align-items: center;
  height: 100%;
  padding: 0 10px;
  color: var(--dsw-alias-label-tertiary);
}
.wb-topbar [data-dockkit-tab][aria-selected="true"] {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.wb-toolrow {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  padding: 3px 0;
  margin: 2px 0;
}
.wb-toolrow summary { cursor: pointer; }
.wb-toolrow-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wb-toolrow-tag {
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary);
  opacity: 0.85;
}
.wb-approval {
  margin: 10px 0 12px;
}
.wb-approval-card {
  position: relative;
  border-radius: 12px;
  padding: 10px 14px;
  font-size: 12.5px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-specific-input-major);
  border: 0.5px solid var(--dsw-alias-border-l2);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
#workbench:not([data-stock]) .wb-approval-card { border: 0; }
.wb-approval-meta {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.wb-approval-actions {
  display: inline-flex;
  gap: 6px;
}
.wb-approval-btn {
  font: inherit;
  font-size: 11.5px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
}
.wb-approval-btn.primary {
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-bg-base);
  border-color: transparent;
}
.wb-details {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  padding: 2px 0 4px;
}
.wb-details summary { cursor: pointer; }
.wb-details-body {
  margin-top: 6px;
  padding: 8px 12px;
  border-left: 1px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}

.wb-code-card {
  margin: 10px 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  overflow: hidden;
  background: var(--shiki-background);
}
.wb-code-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 14px;
  background: var(--dsw-alias-markdown-code-block-banner);
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.wb-code-banner-left { display: flex; align-items: center; gap: 8px; }
.wb-code-banner-actions { display: flex; gap: 10px; }
.wb-code-banner button {
  all: unset;
  font-size: 11px;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary);
  padding: 1px 4px;
  border-radius: 4px;
}
.wb-code-banner button:hover { color: var(--dsw-alias-label-primary); }
.wb-code-card pre {
  margin: 0;
  padding: 12px 14px;
  background: var(--shiki-background);
  color: var(--shiki-foreground);
  font-family: "JetBrains Mono", "SF Mono", Consolas, monospace;
  font-size: 12px;
  line-height: 1.65;
  overflow-x: auto;
}
.wb-code-card[data-code-wrap="true"] pre { white-space: pre-wrap; word-break: break-word; }
.wb-plan-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin: 8px 0 10px;
  padding: 10px 14px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}
.wb-plan-card-meta { color: var(--dsw-alias-label-tertiary); font-size: 11.5px; }
.wb-changed-files {
  margin: 8px 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-1);
  font-size: 12px;
}
.wb-diff-hunk {
  padding: 5px 12px;
  border-block: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-family: "JetBrains Mono", "SF Mono", Consolas, monospace;
  font-size: 11px;
}
.wb-diff-line {
  display: grid;
  grid-template-columns: 34px 1fr;
  font-family: "JetBrains Mono", "SF Mono", Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.6;
}
.wb-diff-line span:first-child { text-align: right; padding-right: 8px; }
.wb-diff-line span:last-child { padding: 0 10px; color: var(--dsw-alias-label-primary); }
.wb-diff-add { background: var(--dsw-alias-file-diff-added-bg); }
.wb-diff-add span:first-child { background: var(--dsw-alias-file-diff-added-gutter); color: var(--dsw-alias-file-diff-added-marker); }
.wb-diff-del { background: var(--dsw-alias-file-diff-deleted-bg); }
.wb-diff-del span:first-child { background: var(--dsw-alias-file-diff-deleted-gutter); color: var(--dsw-alias-file-diff-deleted-marker); }
.tok-k { color: var(--shiki-token-keyword); }
.tok-f { color: var(--shiki-token-function); }
.tok-s { color: var(--shiki-token-string); }
.tok-c { color: var(--shiki-token-constant); }
.tok-m { color: var(--shiki-token-comment); }
.tok-p { color: var(--shiki-token-parameter); }
.tok-x { color: var(--shiki-token-punctuation); }

.wb-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
  margin: 8px 0 12px;
  font-variant-numeric: tabular-nums;
}
.wb-table th, .wb-table td {
  text-align: left;
  padding: 7px 12px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}
.wb-table th:first-child, .wb-table td:first-child { padding-left: 0; }
.wb-table th { font-weight: 600; color: var(--dsw-alias-label-secondary); }
.wb-stamp-row {
  padding: 6px 0 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}

/* composer seat & floating card */
.wb-seat {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 28px 10px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-base) 0%, transparent) 0px, var(--dsw-alias-bg-base) 32px);
}
.wb-composer {
  position: relative;
  width: min(100%, 720px);
  padding: 12px 14px 10px;
  border-radius: 20px;
  background: var(--dsw-specific-input-major);
  border: 0.5px solid var(--dsw-alias-border-l2);
  overflow: hidden;
}
#workbench:not([data-stock]) .wb-composer { border: 0; }
.wb-composer textarea {
  width: 100%;
  height: 36px;
  resize: none;
  border: 0;
  outline: none;
  box-shadow: none !important;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13.5px;
  line-height: 1.5;
  padding: 0;
}
.wb-composer textarea::placeholder { color: var(--dsw-alias-label-caption); }
.wb-composer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
}
.wb-composer-tools { display: flex; gap: 6px; }
.wb-chip {
  font-size: 11.5px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 70%, transparent);
}
.wb-send {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 0;
  display: grid;
  place-items: center;
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-bg-base);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.wb-dock {
  width: min(100%, 720px);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 4px 0;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

/* welcome scene */
.wb-welcome {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 30px;
  padding: 32px;
}
.wb-welcome-head {
  display: flex;
  align-items: center;
  gap: 16px;
}
.wb-welcome-title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.wb-welcome-title {
  font-size: 30px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.wb-welcome-badge {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
  font-size: 11px;
  font-weight: 500;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-tertiary);
  color: var(--dsw-alias-state-business-primary);
}
.wb-welcome-composer {
  position: relative;
  width: min(100%, 540px);
}

/* settings & popover scene */
.wb-settings {
  flex: 1;
  padding: 28px 34px;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(220px, 0.85fr);
  gap: 24px;
  align-content: start;
  overflow-y: auto;
}
@media (max-width: 720px) {
  .wb-settings { grid-template-columns: 1fr; padding: 20px; }
}
.wb-card {
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  padding: 16px 18px;
}
.wb-setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 12px 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.wb-setting-row:last-child { border-bottom: 0; padding-bottom: 4px; }
.wb-setting-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  font-weight: 500;
}
.wb-setting-desc {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  margin-top: 2px;
}
.wb-switch {
  appearance: none;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  border: 0;
  position: relative;
  cursor: pointer;
  flex: none;
  background: var(--dsw-alias-border-l2);
  transition: background-color 160ms var(--cinnabar-ease);
}
.wb-switch::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: #ffffff;
  transition: transform 160ms var(--cinnabar-ease);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}
.wb-switch[aria-checked="true"] { background: var(--dsw-alias-state-business-primary); }
.wb-switch[aria-checked="true"]::after { transform: translateX(16px); }

.wb-menu-stage {
  position: relative;
  padding: 18px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-base);
  overflow: hidden;
  min-height: 230px;
}
.wb-menu-under {
  font-size: 12px;
  line-height: 2.1;
  color: var(--dsw-alias-label-tertiary);
  user-select: none;
}
.wb-menu-pop {
  position: relative;
  z-index: 2;
  margin: -146px auto 0;
  width: 100%;
  max-width: 210px;
  padding: 6px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: color-mix(in srgb, var(--dsw-specific-menu) 82%, transparent);
  backdrop-filter: blur(28px) saturate(150%);
  -webkit-backdrop-filter: blur(28px) saturate(150%);
  box-shadow: var(--dsw-elevation-panel);
  font-size: 12.5px;
}
.wb-menu-head { padding: 4px 10px; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.wb-menu-item { padding: 7px 10px; border-radius: 7px; cursor: default; }
.wb-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }

/* ---- highlights grid ---- */
.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.section-head h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}
.section-head p {
  margin: 0;
  font-size: 13px;
  color: var(--dsw-alias-label-tertiary);
}
.features {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 42px;
}
@media (max-width: 720px) { .features { grid-template-columns: 1fr; } }
.feat {
  padding: 20px 22px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
}
.feat-tag {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--dsw-alias-state-business-primary);
  margin-bottom: 6px;
}
.feat h3 {
  margin: 0 0 8px;
  font-size: 15.5px;
  font-weight: 600;
}
.feat p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--dsw-alias-label-secondary);
}
.feat .metric {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

/* ---- quick install ---- */
.install-card {
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  padding: 26px 28px;
  margin-bottom: 36px;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 24px;
}
@media (max-width: 760px) { .install-card { grid-template-columns: 1fr; padding: 20px; } }
.install-card h2 { margin: 0 0 10px; font-size: 19px; }
.install-steps {
  margin: 0;
  padding-left: 20px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13.5px;
  line-height: 1.9;
}
.install-steps strong { color: var(--dsw-alias-label-primary); }
.cmd-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-base);
  font-size: 12px;
  overflow-x: auto;
}
.cmd-box code { white-space: nowrap; }

/* ---- collapsible engineering proof ---- */
.proof {
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  margin-bottom: 14px;
  overflow: hidden;
}
.proof > summary {
  padding: 14px 18px;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.proof > summary::-webkit-details-marker { display: none; }
.proof > summary::after {
  content: "展开";
  font-size: 12px;
  font-weight: 400;
  color: var(--dsw-alias-label-tertiary);
}
.proof[open] > summary::after { content: "收起"; }
.proof[open] > summary { border-bottom: 0.5px solid var(--dsw-alias-border-l1); }
.proof-body { padding: 14px 18px 18px; overflow-x: auto; }
.proof table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.proof th, .proof td { text-align: left; padding: 5px 8px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); }
.proof th { color: var(--dsw-alias-label-tertiary); font-weight: 600; }
.proof .num { text-align: right; }
.pass { color: var(--dsw-alias-state-success-primary); font-weight: 500; }
.inherit { color: var(--dsw-alias-state-warn-label); }
.fail { color: var(--dsw-alias-state-error-primary); font-weight: 600; }
.swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(26px, 1fr)); gap: 4px; margin-top: 6px; }
.swatch { height: 26px; border-radius: 4px; border: 0.5px solid var(--dsw-alias-border-l1); }
.swatch-label { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); margin-top: 12px; }
.swatch-label:first-child { margin-top: 0; }

.footer {
  padding: 26px 0 48px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  margin-top: 28px;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.footer a { color: var(--dsw-alias-label-secondary); text-decoration: none; }
.footer a:hover { color: var(--dsw-alias-link); }

/* ---- shipped Cinnabar layers (scoped to #workbench:not([data-stock])) ---- */
${workbenchCinnabarCss}
${workbenchCrystalCss}
${simContrastCss}

/* ---- view transition polish for scheme switch ---- */
::view-transition-old(root),
::view-transition-new(root) { animation-duration: 240ms; }
</style>
<style id="boot-style">
${bootEntranceCss()}
</style>
</head>
<body>
<svg aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">
  <defs>
    <filter id="cvd-deutan"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"/></filter>
    <filter id="cvd-protan"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter>
    <filter id="cvd-tritan"><feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"/></filter>
  </defs>
</svg>

<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="#top">
      <span class="brand-seal" aria-hidden="true"></span>
      <span data-i18n="brand">朱砂 · Cinnabar</span>
      <span class="version-pill">v${pkg.version}</span>
    </a>
    <div class="topbar-actions">
      <div class="segmented" role="group" aria-label="切换配色">
        <button type="button" data-scheme-btn="light" aria-pressed="true" data-i18n="schemeLight">浅色 · 宣纸</button>
        <button type="button" data-scheme-btn="dark" aria-pressed="false" data-i18n="schemeDark">深色 · 暖墨</button>
      </div>
      <button type="button" class="btn" id="langToggleBtn" aria-label="Switch preview language">EN</button>
      <button type="button" class="btn" id="replayBootTop" data-i18n="replayTop">▶ 入场动画</button>
      <a class="btn btn-ghost" href="${REPO_URL}" target="_blank" rel="noopener">GitHub</a>
    </div>
  </div>
</header>

<main class="page-wrap" id="top">
  <section class="hero">
    <div class="hero-mark-row">
      <div class="hero-seal" aria-hidden="true">${fishSvg(34)}</div>
      <h1 class="hero-title serif" data-i18n="brand">朱砂 · Cinnabar</h1>
    </div>
    <p class="hero-sub">
      <span data-i18n="heroPaper">宣纸暖白</span>（<code class="mono">${colour('--dsw-alias-bg-base', 'light')}</code>）<span data-i18n="heroAnd">与暖墨黑</span>（<code class="mono">${colour('--dsw-alias-bg-base', 'dark')}</code>），<span id="heroAccentPhrase">配一点朱砂红</span>。<br>
      <span data-i18n="heroTagline">为 DeepSeek Harness 打造的阅读优先主题，不改动原有深浅偏好，设置里一键开关。</span>
    </p>
    <div class="hero-cta">
      <a class="btn btn-primary" href="#install" data-i18n="ctaInstall">桌面端一键安装</a>
      <button type="button" class="btn" id="copyPkgBtn" data-i18n="ctaCopyPkg">复制包名 dsh-theme-cinnabar</button>
      <button type="button" class="btn" id="replayBootHero" data-i18n="ctaReplay">▶ 播放落印动画（1.05 秒）</button>
    </div>
    <div class="hero-stats">
      <span><strong>${passCount}/${pairCount}</strong> <span data-i18n="statGate">对比度门禁全过</span></span>
      <span><strong>${accentPresets.length}</strong> <span data-i18n="statAccents">套墨韵点缀色</span></span>
      <span><strong>${tokenCount}</strong> <span data-i18n="statTokens">对语义色</span></span>
      <span><strong>MIT</strong> <span data-i18n="statMit">开源</span></span>
    </div>
  </section>

  <section class="wb-section" id="workbench-wrap">
    <div class="wb-toolbar">
      <div class="wb-toolbar-left">
        <div class="segmented" role="group" aria-label="切换预览场景">
          <button type="button" data-scene-btn="chat" aria-pressed="true" data-i18n="sceneChat">对话界面</button>
          <button type="button" data-scene-btn="welcome" aria-pressed="false" data-i18n="sceneWelcome">欢迎页落印</button>
          <button type="button" data-scene-btn="settings" aria-pressed="false" data-i18n="sceneSettings">设置与浮层</button>
        </div>
        <div class="segmented" role="group" aria-label="对比原生外观">
          <button type="button" data-mode-btn="cinnabar" aria-pressed="true" data-i18n="modeTheme">主题效果</button>
          <button type="button" data-mode-btn="stock" aria-pressed="false" data-i18n="modeStock">对比原生</button>
        </div>
        <div class="accent-swatches" role="group" aria-label="选择点缀色">
          ${accentPresets.map((a) => `<button type="button" class="accent-btn" data-accent-btn="${a.id}" aria-pressed="${a.id === 'cinnabar'}"><span class="accent-dot" style="background:${a.swatch.light}"></span><span data-accent-label="${a.id}">${a.name}</span></button>`).join('\n          ')}
        </div>
      </div>
      <span class="wb-hint" id="wbHint">↕ 滚动下方对话，观察正文从液态玻璃输入框背后模糊滑过</span>
    </div>
    <div class="wb-sim-bar">
      <span data-i18n="simLabel">无障碍模拟：</span>
      <div class="segmented" role="group" aria-label="色觉障碍模拟">
        <button type="button" data-cvd-btn="normal" aria-pressed="true" data-i18n="cvdNormal">正常</button>
        <button type="button" data-cvd-btn="deutan" aria-pressed="false" data-i18n="cvdDeutan">绿色弱</button>
        <button type="button" data-cvd-btn="protan" aria-pressed="false" data-i18n="cvdProtan">红色弱</button>
        <button type="button" data-cvd-btn="tritan" aria-pressed="false" data-i18n="cvdTritan">蓝黄色弱</button>
      </div>
      <button type="button" class="layer-pill" id="simContrastBtn" role="switch" aria-checked="false" data-i18n="simContrast">高对比模拟</button>
      <button type="button" class="layer-pill" id="simStampBtn" role="switch" aria-checked="false" data-i18n="simStamp">印章：ERR/CUT</button>
    </div>

    <div id="workbench">
      <div class="wb-chrome">
        <div class="wb-dots" aria-hidden="true"><span></span><span></span><span></span></div>
        <span>DeepSeek Harness — Desktop</span>
        <span class="wb-badge" id="wbBadge">朱砂 · 浅色</span>
      </div>

      <div class="wb-shell">
        <aside class="wb-sidebar">
          <div class="wb-brand">${fishSvg(22)}<span>DeepSeek Harness</span></div>
          <button type="button" class="wb-new" id="wbNewSession">＋ 新会话</button>

          <div class="wb-nav-heading">工作区</div>
          <div class="wb-project">▾ 读书与写作</div>
          <div role="tree" aria-label="会话列表" class="wb-sessions">
            <button type="button" class="wb-session" role="treeitem" data-row-key="session:1" aria-selected="true">
              <span class="wb-session-title">《东京梦华录》摘录索引</span>
              <span class="wb-session-meta">刚刚</span>
            </button>
            <button type="button" class="wb-session" role="treeitem" data-row-key="session:2" aria-selected="false">
              <span class="wb-session-title">对比两版译文注释体例</span>
              <span class="wb-session-meta">14:20</span>
            </button>
            <button type="button" class="wb-session" role="treeitem" data-row-key="session:3" aria-selected="false" data-cinnabar-live="running">
              <span class="wb-session-title">提取第三章地名与年表</span>
              <span class="wb-session-meta">运行中</span>
            </button>
            <button type="button" class="wb-session" role="treeitem" data-row-key="session:4" aria-selected="false" data-cinnabar-pending="approval">
              <span class="wb-session-title">写入参考文献清单</span>
              <span class="wb-session-meta">待确认</span>
            </button>
          </div>

          <div class="wb-nav-heading">更早</div>
          <div class="wb-sessions">
            <button type="button" class="wb-session" role="treeitem" data-row-key="session:5" aria-selected="false">
              <span class="wb-session-title">校对附录中的引用页码</span>
              <span class="wb-session-meta">昨天</span>
            </button>
          </div>

          <div class="wb-sidebar-foot">
            <span style="display:flex;align-items:center;gap:6px"><span class="brand-seal" style="width:10px;height:10px;border-radius:2px"></span><span id="wbSideLabel">朱砂 · 浅色</span></span>
            <button type="button" id="wbOpenSettings">设置</button>
          </div>
        </aside>

        <div class="wb-main" data-conversation-content>
          <!-- Scene 1: Conversation -->
          <div class="wb-scene" data-scene="chat" data-active="true">
            <div class="wb-topbar" data-dockkit-host>
              <strong id="wbConvTitle">《东京梦华录》摘录索引</strong>
              <div class="wb-tabs" data-dockkit-pane-active role="tablist" aria-label="工作台页签">
                <span role="tab" data-dockkit-tab aria-selected="true">对话</span>
                <span role="tab" data-dockkit-tab aria-selected="false">轨迹</span>
                <span role="tab" data-dockkit-tab aria-selected="false">上下文</span>
              </div>
            </div>

            <div class="wb-scroll" data-conversation-scroll data-conversation-session>
              <div class="wb-flow" data-slot="conversation.chat.flow">
                <div data-chat-turn="1">
                  <div data-message-bubble>把第三卷里提到茶坊和瓦舍的段落理出来，再写一个按关键词检索的函数。</div>
                </div>
                <div data-chat-turn="1" data-chat-group-key="search">
                  <div class="wb-toolrow" data-variant="think" data-state="ok" data-expanded>
                    <div data-disclosure-row data-open>
                      <div data-disclosure-header class="wb-toolrow-head">
                        <span>思考 · 先校验异体字再建立索引</span>
                      </div>
                      <div>「茶坊 / 茶肆」与「瓦舍 / 瓦子」需要归并到同一条目，避免检索漏项。</div>
                    </div>
                  </div>
                  <details class="wb-details wb-toolrow" data-tool="read_file" data-state="ok">
                    <summary data-disclosure-header>已查阅 3 份笔记 · 用时 1.8s</summary>
                    <div class="wb-details-body" data-open>卷三_茶坊.md · 卷三_瓦舍.md · 异体字对照表.json</div>
                  </details>
                  <div class="wb-toolrow" data-program-call data-state="running">
                    <div data-disclosure-header class="wb-toolrow-head">
                      <span>程序调用 · build_index.mjs</span>
                      <span class="wb-toolrow-tag">运行中</span>
                    </div>
                  </div>
                </div>
                <div data-chat-turn="1">
                  <h2>茶坊与瓦舍摘录</h2>
                  <p>按时辰排列后，清晨的茶坊与夜市的瓦舍正好构成两条线索；检索前先做轻量规范化，避免异体字漏掉。返回值可直接写入 <code>notes/index.json</code>，也附带了 <a href="#workbench-wrap">引用出处链接</a>。</p>
                  <blockquote>汴京相国寺每月五次开放，万姓交易；茶坊多设在街口转角，瓦舍则聚集了百戏与说书。引用里的链接在浅深两色下分别有 <strong>${proseRow('light', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1</strong> 与 <strong>${proseRow('dark', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1</strong> 对比度。</blockquote>
                  <div class="wb-code-card" data-code-wrap="false" id="demoCodeCard">
                    <div class="wb-code-banner" data-code-block-banner>
                      <div class="wb-code-banner-left">
                        <span>ts</span>
                        <span>search-notes.ts</span>
                      </div>
                      <div class="wb-code-banner-actions">
                        <button type="button" id="demoCopyCode">复制</button>
                        <button type="button" id="demoWrapCode">换行</button>
                      </div>
                    </div>
                    <pre><code><span class="tok-m">// 悬停头条即可看到「复制 / 换行」操作</span>
<span class="tok-k">export</span> <span class="tok-k">function</span> <span class="tok-f">findEntries</span><span class="tok-x">(</span><span class="tok-p">entries</span><span class="tok-x">:</span> <span class="tok-c">Entry</span><span class="tok-x">[],</span> <span class="tok-p">keyword</span><span class="tok-x">:</span> <span class="tok-c">string</span><span class="tok-x">)</span> <span class="tok-x">{</span>
  <span class="tok-k">const</span> <span class="tok-p">q</span> <span class="tok-x">=</span> <span class="tok-p">keyword</span><span class="tok-x">.</span><span class="tok-f">trim</span><span class="tok-x">().</span><span class="tok-f">toLowerCase</span><span class="tok-x">()</span>
  <span class="tok-k">return</span> <span class="tok-p">entries</span><span class="tok-x">.</span><span class="tok-f">filter</span><span class="tok-x">((</span><span class="tok-p">item</span><span class="tok-x">)</span> <span class="tok-k">=&gt;</span> <span class="tok-p">item</span><span class="tok-x">.</span><span class="tok-p">text</span><span class="tok-x">.</span><span class="tok-f">includes</span><span class="tok-x">(</span><span class="tok-p">q</span><span class="tok-x">)</span> <span class="tok-x">||</span> <span class="tok-p">item</span><span class="tok-x">.</span><span class="tok-p">tags</span><span class="tok-x">.</span><span class="tok-f">includes</span><span class="tok-x">(</span><span class="tok-s">'茶坊'</span><span class="tok-x">))</span>
<span class="tok-x">}</span></code></pre>
                  </div>
                </div>

                <div data-chat-turn="2">
                  <div data-message-bubble>把纸面、引用和表格斑马行的对比度也整理成账本吧。</div>
                </div>
                <div data-chat-turn="2">
                  <table class="wb-table">
                    <thead><tr><th>受力面</th><th>浅色正文</th><th>深色正文</th><th>浅色链接</th><th>深色链接</th></tr></thead>
                    <tbody>
                      <tr><td>阅读纸面</td><td>${ratioOf('--dsw-alias-label-primary', '--dsw-alias-bg-base', 'light')}:1</td><td>${ratioOf('--dsw-alias-label-primary', '--dsw-alias-bg-base', 'dark')}:1</td><td>${ratioOf('--dsw-alias-link', '--dsw-alias-bg-base', 'light')}:1</td><td>${ratioOf('--dsw-alias-link', '--dsw-alias-bg-base', 'dark')}:1</td></tr>
                      <tr><td>引用纸色 / 收墨</td><td>${proseRow('light', '--dsw-alias-label-primary', 'quoteBg').ratio.toFixed(2)}:1</td><td>${proseRow('dark', '--dsw-alias-label-primary', 'quoteBg').ratio.toFixed(2)}:1</td><td>${proseRow('light', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1</td><td>${proseRow('dark', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1</td></tr>
                      <tr><td>表格斑马行</td><td>${proseRow('light', '--dsw-alias-label-primary', 'zebra').ratio.toFixed(2)}:1</td><td>${proseRow('dark', '--dsw-alias-label-primary', 'zebra').ratio.toFixed(2)}:1</td><td>—</td><td>—</td></tr>
                    </tbody>
                  </table>
                  <p>快捷键 <kbd>Ctrl</kbd> + <kbd>K</kbd> 唤起命令；任务列表：<label><input type="checkbox" checked> 对比度门禁</label>　<label><input type="checkbox"> 下次重启保留深浅</label></p>
                  <hr>
                  <p style="font-size:12px;color:var(--dsw-alias-label-tertiary)">上面那道渐隐短线就是 <code>&lt;hr&gt;</code>，不增加任何 DOM 节点。</p>
                </div>

                <div data-chat-turn="3">
                  <div data-message-bubble>如果一轮回答出错或者被截断了，会怎么标记？</div>
                </div>
                <div data-chat-turn="3" data-chat-flow-kind="turn-error">
                  <div class="wb-stamp-row">异常中断：行首盖 24px「误」方印，不给正常完成的轮次盖章，避免满屏噪声。</div>
                </div>
                <div data-chat-turn="3" data-chat-flow-kind="turn-max-tokens">
                  <div class="wb-stamp-row">达到输出上限：行首盖 24px「断」方印，一眼看出哪里被截断。</div>
                </div>
                <div data-chat-turn="3">
                  <div class="wb-approval" data-approval-key="demo">
                    <div class="wb-approval-card">
                      <div>
                        <div style="font-weight:500">审批接管卡示例</div>
                        <div class="wb-approval-meta">写回 <code>notes/index.json</code> · 切换「关闭 / 润泽 / 晶透」查看多表面玻璃</div>
                      </div>
                      <div class="wb-approval-actions">
                        <span class="wb-approval-btn">拒绝</span>
                        <span class="wb-approval-btn primary">允许</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" class="wb-plan-card" data-plan-card="demo">
                    <span><strong>执行计划</strong> · 更新茶坊与瓦舍索引</span>
                    <span class="wb-plan-card-meta">3 个步骤 →</span>
                  </button>
                  <div class="wb-changed-files" data-changed-files>
                    <div class="wb-diff-hunk" data-diff-hunk-header>@@ -12,2 +12,2 @@ notes/search-notes.ts</div>
                    <div class="wb-diff-line wb-diff-del"><span>-12</span><span>return entries.filter((item) =&gt; item.text.includes(q))</span></div>
                    <div class="wb-diff-line wb-diff-add"><span>+12</span><span>return entries.filter((item) =&gt; item.text.includes(q) || item.tags.includes('茶坊'))</span></div>
                  </div>
                  <p>继续向下滚动，这段正文会从底部的<strong>液态玻璃输入框</strong>背后模糊滑过。默认「润泽」档浅色 ${Math.round(GLASS_LIGHT.fill * 100)}% / ${GLASS_LIGHT.blurPx}px、深色 ${Math.round(GLASS.fill * 100)}% / ${GLASS.blurPx}px；切换到「晶透」档则进一步放开通透度（浅色 ${Math.round(GLASS_CRYSTAL_LIGHT.fill * 100)}% / ${GLASS_CRYSTAL_LIGHT.blurPx}px、深色 ${Math.round(GLASS_CRYSTAL.fill * 100)}% / ${GLASS_CRYSTAL.blurPx}px）。输入框下面那行状态读数另垫了一张纸，正文不会透出来干扰阅读。</p>
                  <p>点击顶部「<strong>对比原生</strong>」，整个工作台会立刻切回 DSH 原生白/灰配色、蓝强调色和聊天圆角气泡，两者的层次感与阅读舒适度一眼可见。</p>
                </div>
              </div>
            </div>

            <div class="wb-seat" data-composer-seat data-conversation-region="composer">
              <div class="wb-composer" data-composer-card>
                <textarea placeholder="聚焦这里看玻璃高光边缘反应 · 发消息或输入 / 调用指令…"></textarea>
                <div class="wb-composer-row">
                  <div class="wb-composer-tools">
                    <span class="wb-chip">＋ 附件</span>
                    <span class="wb-chip">读书与写作</span>
                  </div>
                  <button type="button" class="wb-send" aria-label="发送">↑</button>
                </div>
              </div>
              <div class="wb-dock" data-composer-dock>
                <span>3 轮对话 · 6 步</span>
                <span>上下文 18% · 缓存命中 72%</span>
              </div>
            </div>
          </div>

          <!-- Scene 2: Welcome Hero -->
          <div class="wb-scene" data-scene="welcome" data-active="false">
            <div class="wb-welcome">
              <div class="wb-welcome-head">
                <span><div data-slot="conversation.hero.brand.mark">${fishSvg(34)}</div></span>
                <span class="wb-welcome-title-group">
                  <span class="wb-welcome-title">探索未至之境</span>
                  <span class="wb-welcome-badge">预览版</span>
                </span>
              </div>
              <div class="wb-welcome-composer">
                <div class="wb-composer" data-composer-card>
                  <textarea placeholder="发消息或创建任务，/ 调用指令，@ 文件"></textarea>
                  <div class="wb-composer-row">
                    <div class="wb-composer-tools">
                      <span class="wb-chip">＋ 附件</span>
                      <span class="wb-chip">默认工作区</span>
                    </div>
                    <button type="button" class="wb-send" aria-label="发送">↑</button>
                  </div>
                </div>
              </div>
              <button type="button" class="btn" id="replayBootWelcome">▶ 播放一次启动落印动画</button>
            </div>
          </div>

          <!-- Scene 3: Settings & Popover -->
          <div class="wb-scene" data-scene="settings" data-active="false">
            <div class="wb-topbar">
              <strong>设置 · 通用</strong>
              <span class="active-tab">外观与主题</span>
            </div>
            <div class="wb-settings">
              <div class="wb-card">
                <div class="wb-setting-row">
                  <div>
                    <div class="wb-setting-title"><span class="brand-seal" style="width:12px;height:12px"></span><span id="wbSettingTitle">朱砂 · 主题</span></div>
                    <div class="wb-setting-desc" id="wbSettingStatus">已启用「朱砂 · 浅色」</div>
                  </div>
                  <button type="button" class="wb-switch" id="swMaster" role="switch" aria-checked="true" aria-label="启用朱砂主题"></button>
                </div>
                <div class="wb-setting-row">
                  <div>
                    <div class="wb-setting-title">深浅偏好</div>
                    <div class="wb-setting-desc">直接写入宿主偏好，重启客户端不丢失</div>
                  </div>
                  <div class="segmented" role="group" aria-label="深浅偏好">
                    <button type="button" data-scheme-btn="light" aria-pressed="true">浅色</button>
                    <button type="button" data-scheme-btn="dark" aria-pressed="false">深色</button>
                  </div>
                </div>
                <div class="wb-setting-row">
                  <div>
                    <div class="wb-setting-title">点缀色（墨韵系列）</div>
                    <div class="wb-setting-desc">同一暖纸 / 暖墨基底，四套点缀色均全过对比度门禁</div>
                  </div>
                  <div class="accent-swatches" role="group" aria-label="设置中的点缀色">
                    ${accentPresets.map((a) => `<button type="button" class="accent-btn" data-accent-btn="${a.id}" aria-pressed="${a.id === 'cinnabar'}"><span class="accent-dot" style="background:${a.swatch.light}"></span>${a.name}</button>`).join('\n                    ')}
                  </div>
                </div>
                <div class="wb-setting-row">
                  <div>
                    <div class="wb-setting-title">启动动画</div>
                    <div class="wb-setting-desc">重新打开时会当场播一次预览（系统减少动效时不播）</div>
                  </div>
                  <button type="button" class="wb-switch" id="swMotion" role="switch" aria-checked="true" aria-label="启用启动动画"></button>
                </div>
                <div class="wb-setting-row">
                  <div>
                    <div class="wb-setting-title">液态玻璃</div>
                    <div class="wb-setting-desc">覆盖输入框、接管卡、底部叠栏、会话面板、设置弹窗与浮动窗口</div>
                  </div>
                  <div class="layer-pills" role="radiogroup" aria-label="选择液态玻璃强度">
                    <button type="button" class="layer-pill" data-glass-btn="off" role="radio" aria-checked="false">关闭</button>
                    <button type="button" class="layer-pill" data-glass-btn="standard" role="radio" aria-checked="true">润泽</button>
                    <button type="button" class="layer-pill" data-glass-btn="crystal" role="radio" aria-checked="false">晶透</button>
                  </div>
                </div>
                <div class="wb-setting-row">
                  <div>
                    <div class="wb-setting-title">装饰层</div>
                    <div class="wb-setting-desc">按习惯独立开关，偏好自动持久化</div>
                  </div>
                  <div class="layer-pills">
                    <button type="button" class="layer-pill" data-layer-btn="paper" role="switch" aria-checked="true">纸纹</button>
                    <button type="button" class="layer-pill" data-layer-btn="round" role="switch" aria-checked="true">回合版框</button>
                  </div>
                </div>
              </div>

              <div class="wb-menu-stage">
                <div class="wb-menu-under" aria-hidden="true">
                  <div>… 浮层保留宿主自带雾面材质 …</div>
                  <div>… 仅把投影从纯黑换成暖墨 …</div>
                  <div>… 背后列表不会透字干扰操作 …</div>
                  <div>… blur(40px) saturate(1.5) …</div>
                  <div>… 主题不向菜单挂入场动画 …</div>
                </div>
                <div class="wb-menu-pop" role="menu">
                  <div class="wb-menu-head">外观</div>
                  <div class="wb-menu-item"><span data-menu-accent>朱砂</span> · 浅色（宣纸）</div>
                  <div class="wb-menu-item"><span data-menu-accent>朱砂</span> · 深色（暖墨）</div>
                  <div class="wb-menu-head">更多</div>
                  <div class="wb-menu-item">跟随系统</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="playground-card" id="playground">
    <div class="pg-head">
      <div>
        <h2 class="serif" data-i18n="pgTitle">朱砂调色工坊 · Theme Playground</h2>
        <p data-i18n="pgSub">实时调节纸温、墨深、点缀色相与玻璃模糊，右侧灯效同步计算 WCAG 2.1 与 APCA-W3 对比度，并一键导出朱砂配方或 CSS。</p>
      </div>
      <button type="button" class="btn" id="pgResetBtn" data-i18n="pgReset">恢复默认</button>
    </div>
    <div class="pg-grid">
      <div class="pg-controls">
        <div class="pg-slider-row">
          <div class="pg-slider-meta"><span data-i18n="pgHue">点缀色相（0°–355°）</span><strong id="pgHueVal">30°</strong></div>
          <input type="range" id="pgHue" min="0" max="355" step="5" value="30" aria-label="Accent hue">
        </div>
        <div class="pg-slider-row">
          <div class="pg-slider-meta"><span data-i18n="pgWarmth">纸温彩度（浅色宣纸）</span><strong id="pgWarmthVal">C 0.011</strong></div>
          <input type="range" id="pgWarmth" min="0" max="22" step="1" value="11" aria-label="Paper warmth">
        </div>
        <div class="pg-slider-row">
          <div class="pg-slider-meta"><span data-i18n="pgInkL">墨深明度（深色暖墨）</span><strong id="pgInkLVal">L 0.245</strong></div>
          <input type="range" id="pgInkL" min="180" max="270" step="5" value="245" aria-label="Ink depth">
        </div>
        <div class="pg-slider-row">
          <div class="pg-slider-meta"><span data-i18n="pgBlur">液态玻璃模糊半径</span><strong id="pgBlurVal">24px</strong></div>
          <input type="range" id="pgBlur" min="0" max="36" step="2" value="24" aria-label="Glass blur">
        </div>
      </div>
      <div class="pg-meters" id="pgMeters"></div>
    </div>
    <div class="pg-export">
      <div class="pg-export-actions">
        <button type="button" class="btn btn-primary" id="pgCopyRecipeBtn" data-i18n="pgCopyRecipe">复制朱砂配方码</button>
        <button type="button" class="btn" id="pgCopyCssBtn" data-i18n="pgCopyCss">复制 CSS 片段</button>
        <span class="wb-hint" id="pgStatus"></span>
      </div>
      <pre class="mono" id="pgPreviewCode"></pre>
    </div>
  </section>

  <section>
    <div class="section-head">
      <h2 data-i18n="featHead">克制背后的工程底气</h2>
      <p data-i18n="featSub">每一处材质与排版都不靠肉眼凑数，全部由生成器求解并过门禁</p>
    </div>
    <div class="features">
      <article class="feat">
        <span class="feat-tag" data-i18n="f1Tag">01 · 可读性门禁</span>
        <h3 data-i18n="f1Title">暖纸暖墨，不牺牲对比度</h3>
        <p data-i18n="f1Body">正文、气泡、引用、代码块、链接和状态胶囊全部按 OKLCH 暖中性阶（80°）重解，任何一对低于下限生成器直接拒绝产出。</p>
        <div class="metric">浅色正文 ${ratioOf('--dsw-alias-label-primary', '--dsw-alias-bg-base', 'light')}:1 · 深色正文 ${ratioOf('--dsw-alias-label-primary', '--dsw-alias-bg-base', 'dark')}:1 · ${passCount}/${pairCount} PASS</div>
      </article>
      <article class="feat">
        <span class="feat-tag" data-i18n="f2Tag">02 · 多表面液态玻璃</span>
        <h3 data-i18n="f2Title">润泽 / 晶透双档，读数落在纸上</h3>
        <p data-i18n="f2Body">覆盖输入框、审批/提问/计划评审卡、底部叠栏、会话面板、设置弹窗与浮动窗口；增强透镜高光环与光晕，菜单保留宿主原生雾面材质。</p>
        <div class="metric">润泽最坏底：浅色 ${glassWorstCaseLight.toFixed(1)}:1 · 深色 ${glassWorstCaseDark.toFixed(1)}:1 · 晶透档阅读面全过门禁</div>
      </article>
      <article class="feat">
        <span class="feat-tag" data-i18n="f3Tag">03 · 偏好持久化</span>
        <h3 data-i18n="f3Title">选过一次深色，重启还是深色</h3>
        <p data-i18n="f3Body">不注册易被宿主覆盖的第三方主题 ID，而是作为覆盖层叠在浅色 / 深色之上。开关关闭或卸载后，所有样式表与变量精确回收。</p>
        <div class="metric">1 个 &lt;style&gt; · 零布局侵入 · 支持减少动效与高对比度模式</div>
      </article>
      <article class="feat">
        <span class="feat-tag" data-i18n="f4Tag">04 · 墨韵系列与自由开关</span>
        <h3 data-i18n="f4Title">四套点缀色，装饰层各自可控</h3>
        <p data-i18n="f4Body">内置朱砂、靛青、竹青、松烟四套点缀色，共用暖纸/暖墨基底并全部通过门禁；液态玻璃（关闭 / 润泽 / 晶透）、纸纹、回合版框与启动动画均可单独开关。</p>
        <div class="metric">朱砂 / 靛青 / 竹青 / 松烟 · 全部 ${pairCount}/${pairCount} PASS</div>
      </article>
    </div>
  </section>

  <section class="install-card" id="install">
    <div>
      <h2 data-i18n="installHead">桌面端一键安装</h2>
      <ol class="install-steps">
        <li data-i18n="installS1">打开 DeepSeek Harness，进入 <strong>插件 → 发现</strong></li>
        <li data-i18n="installS2">搜索 <strong>朱砂</strong> 或 <strong>dsh-theme-cinnabar</strong></li>
        <li data-i18n="installS3">点击安装并<strong>重启客户端</strong>，即可默认开启</li>
      </ol>
      <p style="margin:12px 0 0;font-size:12.5px;color:var(--dsw-alias-label-tertiary)" data-i18n="installNote">想临时切回原生外观，前往「设置 → 通用 → 朱砂 · 主题」一键关闭。</p>
    </div>
    <div style="display:flex;flex-direction:column;justify-content:center;gap:10px">
      <div style="font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary)" data-i18n="installCli">其他 profile · CLI 安装</div>
      <div class="cmd-box">
        <code class="mono" id="cliCmd">dsh plugin --profile &lt;profile&gt; add dsh-theme-cinnabar</code>
        <button type="button" class="btn" id="copyCliBtn" data-i18n="copyBtn">复制</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
        <a class="btn" href="${REPO_URL}" target="_blank" rel="noopener" data-i18n="srcLink">查看源码与文档</a>
        <a class="btn" href="${REPO_URL}/blob/main/CHANGELOG.md" target="_blank" rel="noopener" data-i18n="chgLink">更新日志</a>
      </div>
    </div>
  </section>

  <section>
    <details class="proof">
      <summary data-i18n="proofPairs">全部 ${pairCount} 组可读性配对实测数据（门禁结果）</summary>
      <div class="proof-body">
        <table>
          <thead><tr><th>模式</th><th>场景</th><th class="num">WCAG</th><th class="num">APCA Lc</th><th class="num">下限</th><th>结果</th></tr></thead>
          <tbody>
          ${ratioRows}
          </tbody>
        </table>
      </div>
    </details>

    <details class="proof">
      <summary data-i18n="proofShiki">代码块高亮校验（${shikiCount} 个 Shiki token）与完整中性色阶</summary>
      <div class="proof-body">
        <table>
          <thead><tr><th>模式</th><th>角色</th><th class="num">WCAG</th><th class="num">APCA Lc</th><th>结果</th></tr></thead>
          <tbody>
          ${shikiRows}
          </tbody>
        </table>
        <div class="swatch-label">浅色阶</div>
        <div class="swatches">
          ${lightSwatches}
        </div>
        <div class="swatch-label">深色阶</div>
        <div class="swatches">
          ${darkSwatches}
        </div>
      </div>
    </details>
  </section>

  <footer class="footer">
    <span>由 <code>tools/preview.mjs</code> 从真实的 <code>tools/tokens.json</code> 生成，无手写色值。最低三项：${lowest.map((p) => `${p.why} ${p.ratio.toFixed(2)}:1`).join('、')}。</span>
    <span>MIT · <a href="${REPO_URL}" target="_blank" rel="noopener">xerxescom/dsh-theme-cinnabar</a></span>
  </footer>
</main>

<script>
  const SVG_NS = 'http://www.w3.org/2000/svg'
  const WHALE_VIEWBOX = ${JSON.stringify(WHALE_VIEWBOX)}
  const WHALE_PATH = ${JSON.stringify(WHALE_PATH)}
  const ACCENTS = ${JSON.stringify(Object.fromEntries(accentPresets.map((a) => [a.id, a])))}
  const BASE_ACCENT_KEYS = [...new Set(Object.values(ACCENTS).flatMap((a) => Object.keys(a.tokens || {})))]

  const wb = document.getElementById('workbench')
  const wbBadge = document.getElementById('wbBadge')
  const wbSideLabel = document.getElementById('wbSideLabel')
  const wbSettingStatus = document.getElementById('wbSettingStatus')
  const swMaster = document.getElementById('swMaster')
  const swMotion = document.getElementById('swMotion')
  const wbHint = document.getElementById('wbHint')
  const accentOverrideStyle = document.createElement('style')
  accentOverrideStyle.id = 'accent-override'
  document.head.appendChild(accentOverrideStyle)

  const I18N = {
    zh: {
      brand: '朱砂 · Cinnabar',
      schemeLight: '浅色 · 宣纸',
      schemeDark: '深色 · 暖墨',
      replayTop: '▶ 入场动画',
      heroPaper: '宣纸暖白',
      heroAnd: '与暖墨黑',
      heroTagline: '为 DeepSeek Harness 打造的阅读优先主题，不改动原有深浅偏好，设置里一键开关。',
      ctaInstall: '桌面端一键安装',
      ctaCopyPkg: '复制包名 dsh-theme-cinnabar',
      ctaReplay: '▶ 播放落印动画（1.05 秒）',
      statGate: '对比度门禁全过',
      statAccents: '套墨韵点缀色',
      statTokens: '对语义色',
      statMit: '开源',
      sceneChat: '对话界面',
      sceneWelcome: '欢迎页落印',
      sceneSettings: '设置与浮层',
      modeTheme: '主题效果',
      modeStock: '对比原生',
      simLabel: '无障碍模拟：',
      cvdNormal: '正常',
      cvdDeutan: '绿色弱',
      cvdProtan: '红色弱',
      cvdTritan: '蓝黄色弱',
      simContrast: '高对比模拟',
      simStamp: '印章：ERR/CUT',
      featHead: '克制背后的工程底气',
      featSub: '每一处材质与排版都不靠肉眼凑数，全部由生成器求解并过门禁',
      f1Tag: '01 · 可读性门禁',
      f1Title: '暖纸暖墨，不牺牲对比度',
      f1Body: '正文、气泡、引用、代码块、链接和状态胶囊全部按 OKLCH 暖中性阶（80°）重解，任何一对低于下限生成器直接拒绝产出。',
      f2Tag: '02 · 多表面液态玻璃',
      f2Title: '润泽 / 晶透双档，读数落在纸上',
      f2Body: '覆盖输入框、审批/提问/计划评审卡、底部叠栏、会话面板、设置弹窗与浮动窗口；增强透镜高光环与光晕，菜单保留宿主原生雾面材质。',
      f3Tag: '03 · 偏好持久化',
      f3Title: '选过一次深色，重启还是深色',
      f3Body: '不注册易被宿主覆盖的第三方主题 ID，而是作为覆盖层叠在浅色 / 深色之上。开关关闭或卸载后，所有样式表与变量精确回收。',
      f4Tag: '04 · 墨韵系列与自由开关',
      f4Title: '四套点缀色，装饰层各自可控',
      f4Body: '内置朱砂、靛青、竹青、松烟四套点缀色，共用暖纸/暖墨基底并全部通过门禁；液态玻璃（关闭 / 润泽 / 晶透）、纸纹、回合版框与启动动画均可单独开关。',
      installHead: '桌面端一键安装',
      installNote: '想临时切回原生外观，前往「设置 → 通用 → 朱砂 · 主题」一键关闭。',
      installCli: '其他 profile · CLI 安装',
      copyBtn: '复制',
      srcLink: '查看源码与文档',
      chgLink: '更新日志',
      proofPairs: '全部 ${pairCount} 组可读性配对实测数据（门禁结果）',
      proofShiki: '代码块高亮校验（${shikiCount} 个 Shiki token）与完整中性色阶',
      pgTitle: '朱砂调色工坊 · Theme Playground',
      pgSub: '实时调节纸温、墨深、点缀色相与玻璃模糊，右侧灯效同步计算 WCAG 2.1 与 APCA-W3 对比度，并一键导出朱砂配方或 CSS。',
      pgReset: '恢复默认',
      pgHue: '点缀色相（0°–355°）',
      pgWarmth: '纸温彩度（浅色宣纸）',
      pgInkL: '墨深明度（深色暖墨）',
      pgBlur: '液态玻璃模糊半径',
      pgCopyRecipe: '复制朱砂配方码',
      pgCopyCss: '复制 CSS 片段',
      pgCopied: '已复制到剪贴板',
    },
    en: {
      brand: 'Cinnabar · 朱砂',
      schemeLight: 'Light · Xuan Paper',
      schemeDark: 'Dark · Warm Ink',
      replayTop: '▶ Intro',
      heroPaper: 'Warm Xuan paper',
      heroAnd: 'and warm ink',
      heroTagline: 'A readability-first theme for DeepSeek Harness that preserves your light/dark preference with a single toggle.',
      ctaInstall: 'Install on Desktop',
      ctaCopyPkg: 'Copy dsh-theme-cinnabar',
      ctaReplay: '▶ Play seal intro (1.05 s)',
      statGate: 'contrast pairs passing',
      statAccents: 'stationery accents',
      statTokens: 'semantic tokens',
      statMit: 'open source',
      sceneChat: 'Chat',
      sceneWelcome: 'Welcome Seal',
      sceneSettings: 'Settings & Menu',
      modeTheme: 'Cinnabar',
      modeStock: 'Stock DSH',
      simLabel: 'Vision Sim:',
      cvdNormal: 'Normal',
      cvdDeutan: 'Deutan',
      cvdProtan: 'Protan',
      cvdTritan: 'Tritan',
      simContrast: 'High Contrast',
      simStamp: 'Stamps: ERR/CUT',
      featHead: 'Engineering Behind the Restraint',
      featSub: 'Every surface and colour is solved and verified by automated gates, never eyeballed.',
      f1Tag: '01 · READABILITY GATE',
      f1Title: 'Warm paper & ink without losing contrast',
      f1Body: 'Body text, bubbles, quotes, code blocks, links, and badges are re-solved along an 80° warm OKLCH neutral ladder and rejected if any pair drops below its floor.',
      f2Tag: '02 · LIQUID GLASS',
      f2Title: 'Soft & Crystal tiers, footer stays on paper',
      f2Body: 'Covers composer, approval/question/plan cards, bottom dock bars, session panel, settings modal, and floating panes while keeping native menu frost intact.',
      f3Tag: '03 · PERSISTENT PREFERENCE',
      f3Title: 'Pick dark once, stays dark on restart',
      f3Body: 'Layered via overrideTokens instead of replacing the built-in theme ID. Turning off or uninstalling retracts every rule and attribute cleanly.',
      f4Tag: '04 · STATIONERY ACCENTS',
      f4Title: 'Four accents, independent layer switches',
      f4Body: 'Cinnabar, Indigo, Bamboo Green, and Pine Soot all share the warm paper/ink base and clear every contrast gate; glass, grain, frames, and intro toggle independently.',
      installHead: 'Desktop Quick Install',
      installNote: 'Toggle off anytime in Settings → General → Cinnabar · Theme.',
      installCli: 'Other profiles · CLI install',
      copyBtn: 'Copy',
      srcLink: 'Source & Docs',
      chgLink: 'Changelog',
      proofPairs: 'All ${pairCount} measured contrast pairs (gate results)',
      proofShiki: 'Syntax highlighting check (${shikiCount} Shiki tokens) & neutral ramps',
      pgTitle: 'Cinnabar Theme Playground',
      pgSub: 'Tune paper warmth, ink depth, accent hue, and glass blur live with WCAG 2.1 + APCA-W3 readouts and one-click recipe or CSS export.',
      pgReset: 'Reset defaults',
      pgHue: 'Accent hue (0°–355°)',
      pgWarmth: 'Paper warmth (light surface)',
      pgInkL: 'Ink depth (dark surface)',
      pgBlur: 'Liquid glass blur radius',
      pgCopyRecipe: 'Copy Cinnabar Recipe',
      pgCopyCss: 'Copy CSS Snippet',
      pgCopied: 'Copied to clipboard',
    },
  }
  const ACCENT_EN = { cinnabar: 'Cinnabar', indigo: 'Indigo', pine: 'Bamboo Green', ink: 'Pine Soot' }

  let lang = 'zh'
  let scheme = 'light'
  let stock = false
  let scene = 'chat'
  let accent = 'cinnabar'
  let cvd = 'normal'
  let simContrast = false
  let simLatinStamp = false
  const layers = { paper: true, round: true, glass: 'standard' }
  const langToggleBtn = document.getElementById('langToggleBtn')
  const simContrastBtn = document.getElementById('simContrastBtn')
  const simStampBtn = document.getElementById('simStampBtn')
  const pgStyle = document.createElement('style')
  pgStyle.id = 'playground-override'
  document.head.appendChild(pgStyle)
  const pgState = { active: false, hue: 30, warmth: 11, inkL: 245, blur: 24 }
  const pgHueEl = document.getElementById('pgHue')
  const pgWarmthEl = document.getElementById('pgWarmth')
  const pgInkLEl = document.getElementById('pgInkL')
  const pgBlurEl = document.getElementById('pgBlur')
  const pgHueVal = document.getElementById('pgHueVal')
  const pgWarmthVal = document.getElementById('pgWarmthVal')
  const pgInkLVal = document.getElementById('pgInkLVal')
  const pgBlurVal = document.getElementById('pgBlurVal')
  const pgMeters = document.getElementById('pgMeters')
  const pgPreviewCode = document.getElementById('pgPreviewCode')
  const pgStatus = document.getElementById('pgStatus')

  function pgClamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v }
  function pgSrgbLin(c) { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
  function pgLinSrgb(v) { return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055) }
  function pgLum(rgb) { return 0.2126 * pgSrgbLin(rgb[0]) + 0.7152 * pgSrgbLin(rgb[1]) + 0.0722 * pgSrgbLin(rgb[2]) }
  function pgWcag(a, b) { const la = pgLum(a), lb = pgLum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05) }
  function pgApca(fg, bg) {
    const yOf = (r) => 0.2126729 * Math.pow(r[0] / 255, 2.4) + 0.7151522 * Math.pow(r[1] / 255, 2.4) + 0.072175 * Math.pow(r[2] / 255, 2.4)
    const cY = (y) => (y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414))
    const yt = cY(yOf(fg)), yb = cY(yOf(bg))
    if (Math.abs(yb - yt) < 0.0005) return 0
    if (yb > yt) { const s = (Math.pow(yb, 0.56) - Math.pow(yt, 0.57)) * 1.14; return Number((s < 0.1 ? 0 : (s - 0.027) * 100).toFixed(2)) }
    const s = (Math.pow(yb, 0.65) - Math.pow(yt, 0.62)) * 1.14
    return Number((s > -0.1 ? 0 : (s + 0.027) * 100).toFixed(2))
  }
  function pgOklchToRgb(L, C, hDeg) {
    let c = Math.max(0, C)
    const h = (hDeg * Math.PI) / 180
    const ch = Math.cos(h), sh = Math.sin(h)
    for (let i = 0; i < 64; i++) {
      const ac = c * ch, bc = c * sh
      const l = Math.pow(L + 0.3963377774 * ac + 0.2158037573 * bc, 3)
      const m = Math.pow(L - 0.1055613458 * ac - 0.0638541728 * bc, 3)
      const s = Math.pow(L - 0.0894841775 * ac - 1.291485548 * bc, 3)
      const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
      const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
      const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
      if (r >= -0.0005 && r <= 1.0005 && g >= -0.0005 && g <= 1.0005 && b >= -0.0005 && b <= 1.0005) {
        return [pgClamp(pgLinSrgb(r), 0, 255), pgClamp(pgLinSrgb(g), 0, 255), pgClamp(pgLinSrgb(b), 0, 255)]
      }
      c = c <= 0.0001 ? 0 : c * 0.96
    }
    const v = pgLinSrgb(Math.pow(pgClamp(L, 0, 1), 3))
    return [pgClamp(v, 0, 255), pgClamp(v, 0, 255), pgClamp(v, 0, 255)]
  }
  function pgHex(rgb) {
    const h = (v) => Math.round(pgClamp(v, 0, 255)).toString(16).padStart(2, '0')
    return '#' + h(rgb[0]) + h(rgb[1]) + h(rgb[2])
  }
  function pgSolve(h, targetC, targetRatio, bgRgb, darker) {
    const cs = [targetC, targetC * 0.85, targetC * 0.7, targetC * 0.5, 0]
    for (let ci = 0; ci < cs.length; ci++) {
      let lo = 0.02, hi = 0.98
      for (let i = 0; i < 22; i++) {
        const mid = (lo + hi) / 2
        const r = pgWcag(pgOklchToRgb(mid, cs[ci], h), bgRgb)
        if (darker) { if (r < targetRatio) hi = mid; else lo = mid }
        else { if (r < targetRatio) lo = mid; else hi = mid }
      }
      const rgb = pgOklchToRgb(darker ? lo : hi, cs[ci], h)
      if (pgWcag(rgb, bgRgb) >= 4.5) return rgb
    }
    return darker ? [0, 0, 0] : [255, 255, 255]
  }
  function pgCompute() {
    const h = pgState.hue
    const wC = pgState.warmth / 1000
    const dL = pgState.inkL / 1000
    const lBgRgb = pgOklchToRgb(0.978, wC, 80)
    const dBgRgb = pgOklchToRgb(dL, 0.008, 80)
    const lInkRgb = pgOklchToRgb(0.18, 0.006, 80)
    const dInkRgb = pgOklchToRgb(0.98, 0.008, 80)
    const lAccRgb = pgSolve(h, 0.16, 5.2, lBgRgb, true)
    const dAccRgb = pgSolve(h, 0.15, 5.4, dBgRgb, false)
    const lSelRgb = pgOklchToRgb(0.86, 0.08, h)
    const dSelRgb = pgOklchToRgb(0.34, 0.07, h)
    const lSelInk = pgWcag(lInkRgb, lSelRgb) >= 4.5 ? lInkRgb : (pgWcag([0, 0, 0], lSelRgb) >= pgWcag([255, 255, 255], lSelRgb) ? [0, 0, 0] : [255, 255, 255])
    const dSelInk = pgWcag(dInkRgb, dSelRgb) >= 4.5 ? dInkRgb : (pgWcag([0, 0, 0], dSelRgb) >= pgWcag([255, 255, 255], dSelRgb) ? [0, 0, 0] : [255, 255, 255])
    const step = 0.031
    return {
      h, wC, dL, blur: pgState.blur, step,
      light: { bg: pgHex(lBgRgb), bgRgb: lBgRgb, ink: pgHex(lInkRgb), inkRgb: lInkRgb, acc: pgHex(lAccRgb), accRgb: lAccRgb, sel: pgHex(lSelRgb), selRgb: lSelRgb, selInk: pgHex(lSelInk), selInkRgb: lSelInk },
      dark: {
        bg: pgHex(dBgRgb), bgRgb: dBgRgb, ink: pgHex(dInkRgb), inkRgb: dInkRgb, acc: pgHex(dAccRgb), accRgb: dAccRgb, sel: pgHex(dSelRgb), selRgb: dSelRgb, selInk: pgHex(dSelInk), selInkRgb: dSelInk,
        side: pgHex(pgOklchToRgb(dL + step, 0.008, 80)),
        l1: pgHex(pgOklchToRgb(dL + step * 2, 0.008, 80)),
        l2: pgHex(pgOklchToRgb(dL + step * 3, 0.008, 80)),
        l3: pgHex(pgOklchToRgb(dL + step * 4, 0.008, 80)),
      },
    }
  }
  function pgRecipeJson(c) {
    return JSON.stringify({
      v: 1,
      accent: 'custom',
      customHue: c.h,
      surface: { light: c.wC <= 0.007 ? 'sujian' : 'xuan', dark: c.dL <= 0.22 ? 'obsidian' : 'warm' },
      layers: { glass: layers.glass, paper: layers.paper, round: layers.round },
    })
  }
  function pgCssSnippet(c) {
    return [
      'body {',
      '  --dsw-alias-bg-base: ' + c.light.bg + ';',
      '  --dsw-alias-link: ' + c.light.acc + ';',
      '  --dsw-alias-state-business-primary: ' + c.light.acc + ';',
      '  --cinnabar-selection: ' + c.light.sel + ';',
      '  --cinnabar-selection-text: ' + c.light.selInk + ';',
      '}',
      'body[data-ds-dark-theme] {',
      '  --dsw-alias-bg-base: ' + c.dark.bg + ';',
      '  --dsw-specific-sidebar-fill: ' + c.dark.side + ';',
      '  --dsw-alias-bg-layer-1: ' + c.dark.l1 + ';',
      '  --dsw-alias-bg-layer-2: ' + c.dark.l2 + ';',
      '  --dsw-alias-link: ' + c.dark.acc + ';',
      '  --dsw-alias-state-business-primary: ' + c.dark.acc + ';',
      '}',
    ].join('\\n')
  }
  function updatePlayground() {
    const c = pgCompute()
    if (pgHueVal) pgHueVal.textContent = c.h + '°'
    if (pgWarmthVal) pgWarmthVal.textContent = 'C ' + c.wC.toFixed(3)
    if (pgInkLVal) pgInkLVal.textContent = 'L ' + c.dL.toFixed(3)
    if (pgBlurVal) pgBlurVal.textContent = c.blur + 'px'
    if (pgPreviewCode) pgPreviewCode.textContent = pgRecipeJson(c)
    const active = c[scheme]
    const isEn = lang === 'en'
    const items = [
      { label: isEn ? 'Body text' : '正文对比', fg: active.inkRgb, bg: active.bgRgb, floor: 7.0 },
      { label: isEn ? 'Link / accent' : '链接 / 点缀', fg: active.accRgb, bg: active.bgRgb, floor: 4.5 },
      { label: isEn ? 'Selection' : '文字选区', fg: active.selInkRgb, bg: active.selRgb, floor: 4.5 },
    ]
    const cards = items.map((m) => {
      const ratio = pgWcag(m.fg, m.bg)
      const lc = pgApca(m.fg, m.bg)
      const cls = ratio >= m.floor ? 'pass' : ratio >= 3.0 ? 'warn' : 'fail'
      return '<div class="pg-meter"><div class="pg-meter-top"><span>' + m.label + '</span><span class="pg-lamp ' + cls + '"></span></div><div class="pg-meter-val">' + ratio.toFixed(2) + ':1</div><div class="pg-meter-sub">APCA Lc ' + (lc > 0 ? '+' : '') + lc.toFixed(2) + ' · ≥ ' + m.floor.toFixed(1) + '</div></div>'
    })
    const stepCls = c.step >= 0.025 ? 'pass' : 'fail'
    cards.push('<div class="pg-meter"><div class="pg-meter-top"><span>' + (isEn ? 'Dark layer step' : '暗阶层间距') + '</span><span class="pg-lamp ' + stepCls + '"></span></div><div class="pg-meter-val">ΔL ' + c.step.toFixed(3) + '</div><div class="pg-meter-sub">' + active.bg + ' · ' + active.acc + '</div></div>')
    if (pgMeters) pgMeters.innerHTML = cards.join('')
    if (!pgStyle) return
    if (!pgState.active) { pgStyle.textContent = ''; return }
    pgStyle.textContent = [
      'body:not([data-ds-dark-theme]) #workbench:not([data-stock]) {',
      '  --dsw-alias-bg-base: ' + c.light.bg + ';',
      '  --dsw-alias-link: ' + c.light.acc + ';',
      '  --dsw-alias-state-business-primary: ' + c.light.acc + ';',
      '  --cinnabar-selection: ' + c.light.sel + ';',
      '  --cinnabar-selection-text: ' + c.light.selInk + ';',
      '  --cinnabar-prose-quote-rule: ' + c.light.acc + ';',
      '  --cinnabar-prose-head-rule: ' + c.light.acc + ';',
      '}',
      'body[data-ds-dark-theme] #workbench:not([data-stock]) {',
      '  --dsw-alias-bg-base: ' + c.dark.bg + ';',
      '  --dsw-specific-sidebar-fill: ' + c.dark.side + ';',
      '  --dsw-alias-bg-layer-1: ' + c.dark.l1 + ';',
      '  --dsw-alias-bg-layer-2: ' + c.dark.l2 + ';',
      '  --dsw-alias-bg-layer-3: ' + c.dark.l3 + ';',
      '  --dsw-alias-link: ' + c.dark.acc + ';',
      '  --dsw-alias-state-business-primary: ' + c.dark.acc + ';',
      '  --cinnabar-selection: ' + c.dark.sel + ';',
      '  --cinnabar-selection-text: ' + c.dark.selInk + ';',
      '  --cinnabar-prose-quote-rule: ' + c.dark.acc + ';',
      '  --cinnabar-prose-head-rule: ' + c.dark.acc + ';',
      '}',
      '#workbench:not([data-stock]):not([data-no-glass]) [data-composer-card]::before {',
      '  backdrop-filter: blur(' + c.blur + 'px) saturate(1.7);',
      '  -webkit-backdrop-filter: blur(' + c.blur + 'px) saturate(1.7);',
      '}',
    ].join('\\n')
  }

  function applyLang() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'
    const dict = I18N[lang]
    for (const el of document.querySelectorAll('[data-i18n]')) {
      const k = el.dataset.i18n
      if (dict && dict[k] !== undefined) el.textContent = dict[k]
    }
    for (const el of document.querySelectorAll('[data-accent-label]')) {
      const id = el.dataset.accentLabel
      el.textContent = lang === 'en' ? (ACCENT_EN[id] || id) : (ACCENTS[id]?.name || id)
    }
    if (langToggleBtn) langToggleBtn.textContent = lang === 'en' ? '中文' : 'EN'
  }

  function applyAccentVars() {
    const preset = ACCENTS[accent]
    if (!preset || accent === 'cinnabar') {
      accentOverrideStyle.textContent = ''
      return
    }
    const buildBlock = (mode, sel) => {
      const lines = Object.entries(preset.tokens).map(([k, pair]) => '  ' + k + ': ' + pair[mode] + ';')
      const m = preset.motion
      const p = preset.prose[mode]
      lines.push(
        '  --cinnabar-selection: ' + m.selection[mode] + ';',
        '  --cinnabar-selection-text: ' + m.selectionText[mode] + ';',
        '  --cinnabar-focus-halo: ' + m.focusHalo[mode] + ';',
        '  --cinnabar-prose-quote-bg: ' + p.quoteBg + ';',
        '  --cinnabar-prose-quote-rule: ' + p.quoteRule + ';',
        '  --cinnabar-prose-head-rule: ' + p.headRule + ';',
        '  --cinnabar-prose-code-edge: ' + p.codeEdge + ';',
      )
      return sel + ' {\\n' + lines.join('\\n') + '\\n}'
    }
    accentOverrideStyle.textContent =
      buildBlock('light', 'body:not([data-ds-dark-theme])') + '\\n' +
      buildBlock('dark', 'body[data-ds-dark-theme]')
  }

  function syncUi() {
    const isEn = lang === 'en'
    const schemeName = isEn ? (scheme === 'light' ? 'Light' : 'Dark') : (scheme === 'light' ? '浅色' : '深色')
    const aName = isEn ? (ACCENT_EN[accent] || 'Cinnabar') : (ACCENTS[accent]?.name || '朱砂')
    const label = stock ? (isEn ? 'Stock · ' : '原生 · ') + schemeName : aName + ' · ' + schemeName
    wb.toggleAttribute('data-stock', stock)
    wb.toggleAttribute('data-no-paper', !layers.paper)
    wb.toggleAttribute('data-no-round', !layers.round)
    wb.dataset.glass = layers.glass
    wb.toggleAttribute('data-no-glass', layers.glass === 'off')
    if (cvd === 'normal') wb.removeAttribute('data-cvd')
    else wb.dataset.cvd = cvd
    if (simContrast) wb.dataset.simContrast = 'more'
    else wb.removeAttribute('data-sim-contrast')
    document.body.toggleAttribute('data-cinnabar-stamp', simLatinStamp)
    if (simLatinStamp) document.body.setAttribute('data-cinnabar-stamp', 'latin')
    if (simContrastBtn) simContrastBtn.setAttribute('aria-checked', String(simContrast))
    if (simStampBtn) simStampBtn.setAttribute('aria-checked', String(simLatinStamp))
    for (const btn of document.querySelectorAll('[data-cvd-btn]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.cvdBtn === cvd))
    }
    wbBadge.textContent = label
    wbSideLabel.textContent = label
    wbSettingStatus.textContent = stock
      ? (isEn ? 'Disabled (showing stock DSH)' : '已关闭（当前显示原生外观）')
      : (isEn ? aName + ' · ' + schemeName + ' enabled' : '已启用「' + aName + ' · ' + schemeName + '」')
    const settingTitle = document.getElementById('wbSettingTitle')
    if (settingTitle) settingTitle.textContent = aName + (isEn ? ' · Theme' : ' · 主题')
    const heroPhrase = document.getElementById('heroAccentPhrase')
    if (heroPhrase) heroPhrase.textContent = isEn
      ? ('accented with ' + aName)
      : (accent === 'cinnabar' ? '配一点朱砂红' : '当前点缀色：' + aName)
    for (const el of document.querySelectorAll('[data-menu-accent]')) el.textContent = aName
    swMaster.setAttribute('aria-checked', String(!stock))

    for (const btn of document.querySelectorAll('[data-scheme-btn]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.schemeBtn === scheme))
    }
    for (const btn of document.querySelectorAll('[data-mode-btn]')) {
      btn.setAttribute('aria-pressed', String((btn.dataset.modeBtn === 'stock') === stock))
    }
    for (const btn of document.querySelectorAll('[data-scene-btn]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.sceneBtn === scene))
    }
    for (const btn of document.querySelectorAll('[data-accent-btn]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.accentBtn === accent))
      const dot = btn.querySelector('.accent-dot')
      const sw = ACCENTS[btn.dataset.accentBtn]?.swatch
      if (dot && sw) dot.style.background = sw[scheme]
    }
    for (const btn of document.querySelectorAll('[data-layer-btn]')) {
      btn.setAttribute('aria-checked', String(layers[btn.dataset.layerBtn]))
    }
    for (const btn of document.querySelectorAll('[data-glass-btn]')) {
      btn.setAttribute('aria-checked', String(layers.glass === btn.dataset.glassBtn))
    }
    for (const el of document.querySelectorAll('.wb-scene')) {
      el.dataset.active = String(el.dataset.scene === scene)
    }

    const hints = lang === 'en'
      ? {
          chat: '↕ Scroll below to see prose blur softly behind the liquid glass composer',
          welcome: 'Welcome: 56px ' + aName + ' whale seal + serif title with 48px rule',
          settings: 'Accent, scheme, and layer toggles update the workbench live',
        }
      : {
          chat: '↕ 滚动下方对话，观察正文从液态玻璃输入框背后模糊滑过',
          welcome: '欢迎页：56px ' + aName + '鲸鱼印 + 衬线标题与 48px 短线',
          settings: '点缀色、深浅偏好与装饰层开关直接联动左侧工作台',
        }
    wbHint.textContent = hints[scene] || ''
    applyAccentVars()
    updatePlayground()
    void BASE_ACCENT_KEYS
  }

  for (const [el, key] of [[pgHueEl, 'hue'], [pgWarmthEl, 'warmth'], [pgInkLEl, 'inkL'], [pgBlurEl, 'blur']]) {
    if (!el) continue
    el.addEventListener('input', () => {
      pgState[key] = Number(el.value)
      pgState.active = true
      stock = false
      updatePlayground()
    })
  }
  const pgResetBtn = document.getElementById('pgResetBtn')
  if (pgResetBtn) {
    pgResetBtn.addEventListener('click', () => {
      pgState.active = false
      pgState.hue = 30
      pgState.warmth = 11
      pgState.inkL = 245
      pgState.blur = 24
      if (pgHueEl) pgHueEl.value = '30'
      if (pgWarmthEl) pgWarmthEl.value = '11'
      if (pgInkLEl) pgInkLEl.value = '245'
      if (pgBlurEl) pgBlurEl.value = '24'
      if (pgStatus) pgStatus.textContent = ''
      updatePlayground()
    })
  }
  const pgCopyRecipeBtn = document.getElementById('pgCopyRecipeBtn')
  if (pgCopyRecipeBtn) {
    pgCopyRecipeBtn.addEventListener('click', () => {
      const txt = pgRecipeJson(pgCompute())
      navigator.clipboard?.writeText(txt).catch(() => {})
      if (pgStatus) pgStatus.textContent = I18N[lang].pgCopied
    })
  }
  const pgCopyCssBtn = document.getElementById('pgCopyCssBtn')
  if (pgCopyCssBtn) {
    pgCopyCssBtn.addEventListener('click', () => {
      const txt = pgCssSnippet(pgCompute())
      navigator.clipboard?.writeText(txt).catch(() => {})
      if (pgStatus) pgStatus.textContent = I18N[lang].pgCopied
    })
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener('click', () => {
      lang = lang === 'zh' ? 'en' : 'zh'
      applyLang()
      syncUi()
    })
  }
  for (const btn of document.querySelectorAll('[data-cvd-btn]')) {
    btn.addEventListener('click', () => { cvd = btn.dataset.cvdBtn; syncUi() })
  }
  if (simContrastBtn) {
    simContrastBtn.addEventListener('click', () => { simContrast = !simContrast; syncUi() })
  }
  if (simStampBtn) {
    simStampBtn.addEventListener('click', () => { simLatinStamp = !simLatinStamp; syncUi() })
  }

  function setScheme(next) {
    if (next === scheme) return
    const apply = () => {
      scheme = next
      document.body.toggleAttribute('data-ds-dark-theme', scheme === 'dark')
      syncUi()
    }
    if (document.readyState === 'complete' && typeof document.startViewTransition === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(apply)
    } else {
      apply()
    }
  }

  for (const btn of document.querySelectorAll('[data-scheme-btn]')) {
    btn.addEventListener('click', () => setScheme(btn.dataset.schemeBtn))
  }
  for (const btn of document.querySelectorAll('[data-mode-btn]')) {
    btn.addEventListener('click', () => { stock = btn.dataset.modeBtn === 'stock'; syncUi() })
  }
  for (const btn of document.querySelectorAll('[data-scene-btn]')) {
    btn.addEventListener('click', () => { scene = btn.dataset.sceneBtn; syncUi() })
  }
  for (const btn of document.querySelectorAll('[data-accent-btn]')) {
    btn.addEventListener('click', () => { accent = btn.dataset.accentBtn; pgState.active = false; stock = false; syncUi() })
  }
  for (const btn of document.querySelectorAll('[data-layer-btn]')) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.layerBtn
      layers[key] = !layers[key]
      syncUi()
    })
  }
  for (const btn of document.querySelectorAll('[data-glass-btn]')) {
    btn.addEventListener('click', () => {
      layers.glass = btn.dataset.glassBtn
      syncUi()
    })
  }

  document.getElementById('wbOpenSettings').addEventListener('click', () => { scene = 'settings'; syncUi() })
  document.getElementById('wbNewSession').addEventListener('click', () => { scene = 'welcome'; syncUi() })

  swMaster.addEventListener('click', () => { stock = !stock; syncUi() })
  swMotion.addEventListener('click', () => {
    const next = swMotion.getAttribute('aria-checked') !== 'true'
    swMotion.setAttribute('aria-checked', String(next))
    if (next) replayBoot()
  })

  // Clickable sidebar session rows
  for (const row of document.querySelectorAll('.wb-session')) {
    row.addEventListener('click', () => {
      for (const r of document.querySelectorAll('.wb-session')) r.setAttribute('aria-selected', 'false')
      row.setAttribute('aria-selected', 'true')
      const title = row.querySelector('.wb-session-title')?.textContent
      if (title) document.getElementById('wbConvTitle').textContent = title
      scene = 'chat'
      syncUi()
    })
  }

  // Code block actions
  const demoCodeCard = document.getElementById('demoCodeCard')
  document.getElementById('demoWrapCode').addEventListener('click', (e) => {
    const next = demoCodeCard.dataset.codeWrap !== 'true'
    demoCodeCard.dataset.codeWrap = String(next)
    e.currentTarget.textContent = next ? '不换行' : '换行'
  })
  document.getElementById('demoCopyCode').addEventListener('click', (e) => {
    const btn = e.currentTarget
    const text = demoCodeCard.querySelector('pre code')?.textContent || ''
    navigator.clipboard?.writeText(text).catch(() => {})
    btn.textContent = '已复制'
    setTimeout(() => { btn.textContent = '复制' }, 1400)
  })

  // Copy helpers
  function bindCopy(btnId, text, resetLabel) {
    const btn = document.getElementById(btnId)
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(text).catch(() => {})
      btn.textContent = '✓ 已复制'
      setTimeout(() => { btn.textContent = resetLabel }, 1600)
    })
  }
  bindCopy('copyPkgBtn', 'dsh-theme-cinnabar', '复制包名 dsh-theme-cinnabar')
  bindCopy('copyCliBtn', 'dsh plugin --profile <profile> add dsh-theme-cinnabar', '复制')

  // Replay the real ~1.05s cinnabar seal entrance curtain in the active accent and scheme
  function replayBoot() {
    for (const node of document.querySelectorAll('.cinnabar-boot, .cinnabar-boot-mark')) node.remove()
    const veil = document.createElement('div')
    veil.className = 'cinnabar-boot'
    const mark = document.createElement('div')
    mark.className = 'cinnabar-boot-mark'
    const wb = document.getElementById('workbench')
    const cs = wb ? getComputedStyle(wb) : getComputedStyle(document.body)
    const accent = cs.getPropertyValue('--dsw-alias-state-business-primary').trim()
    const bg = cs.getPropertyValue('--dsw-alias-bg-base').trim()
    if (accent) {
      veil.style.setProperty('--cinnabar-boot-accent', accent)
      mark.style.setProperty('--cinnabar-boot-accent', accent)
    }
    if (bg) {
      veil.style.setProperty('--cinnabar-boot-bg', bg)
      mark.style.setProperty('--cinnabar-boot-bg', bg)
    }
    const svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('viewBox', WHALE_VIEWBOX)
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', WHALE_PATH)
    path.setAttribute('fill', 'currentColor')
    svg.appendChild(path)
    mark.appendChild(svg)
    let raf1 = null
    let raf2 = null
    let timer = null
    let armed = false
    const onSkip = (event) => {
      if (event && event.type === 'keydown' && event.isComposing) return
      drop()
    }
    const drop = () => {
      if (raf1 !== null) { cancelAnimationFrame(raf1); raf1 = null }
      if (raf2 !== null) { cancelAnimationFrame(raf2); raf2 = null }
      if (timer !== null) { clearTimeout(timer); timer = null }
      if (armed) {
        document.removeEventListener('keydown', onSkip, true)
        document.removeEventListener('pointerdown', onSkip, true)
        armed = false
      }
      veil.remove()
      mark.remove()
    }
    veil.addEventListener('animationend', (event) => { if (event.target === veil && event.animationName === 'cinnabar-boot-lift') drop() })
    timer = setTimeout(drop, 1600)
    document.body.appendChild(veil)
    document.body.appendChild(mark)
    raf1 = requestAnimationFrame(() => {
      raf1 = null
      raf2 = requestAnimationFrame(() => {
        raf2 = null
        veil.setAttribute('data-run', '')
        mark.setAttribute('data-run', '')
        armed = true
        document.addEventListener('keydown', onSkip, true)
        document.addEventListener('pointerdown', onSkip, true)
      })
    })
  }
  document.getElementById('replayBootTop').addEventListener('click', replayBoot)
  document.getElementById('replayBootHero').addEventListener('click', replayBoot)
  document.getElementById('replayBootWelcome').addEventListener('click', replayBoot)

  syncUi()
</script>
</body>
</html>
`

writeFileSync(join(ROOT, 'preview.html'), html)
console.log(`wrote preview.html (${html.length} bytes, ${tokenCount} tokens, ${pairCount} pairs)`)
