/**
 * Fills the placeholders in `src/client.js` and writes `lib/client.js`.
 *
 * The client half used to be assembled here as an array of string literals with
 * `${T}${T}` indentation prefixes. That made every bracket a guess: a dropped
 * comma produced `SyntaxError` in the *generated* file, on a line number that
 * meant nothing in the generator — it happened five times in one afternoon.
 *
 * So the JavaScript now lives in `src/client.js` as real code, checked by
 * `node --check` on every `npm run verify`, and this script does nothing but
 * substitute the values that come from `tools/tokens.json` / `report.json`.
 *
 * Two kinds of value, and the rule is the same for both: the injected text must
 * round-trip. Strings go in as JSON; CSS goes in as a template literal, which is
 * only safe because those sheets are asserted to carry no backtick and no `${`.
 *
 *   node tools/palette.mjs && node tools/build-client.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { accessCss, accessVariables } from './access.mjs'
import { detailsCss } from './details.mjs'
import { glassCrystalCss, glassCss } from './glass.mjs'
import { identityCss } from './identity.mjs'
import { codeblockCss } from './codeblock.mjs'
import { motionCss, motionVariables } from './motion.mjs'
import { derivePaper, paperCss, paperVariables } from './paper.mjs'
import { proseCss, proseVariables } from './prose.mjs'
import { runningCss } from './running.mjs'
import { roundCss } from './round.mjs'
import { toolrowCss } from './toolrow.mjs'
import { workbenchCss } from './workbench.mjs'
import { stampCss } from './stamp.mjs'
import { tocCss } from './toc.mjs'
import { heroCss } from './hero.mjs'
import { WHALE_PATH, WHALE_VIEWBOX } from './whale.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const data = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))

const tokens = data.tokens ?? {}
const typography = data.typography ?? {}
const radius = data.radius ?? {}
const accentsData = data.accents ?? {}
const accentsReport = report.accents ?? {}
const surfacesData = data.surfaces ?? { light: {}, dark: {} }
const surfacesReport = report.surfaces ?? { light: {}, dark: {} }
if (Object.keys(tokens).length === 0) throw new Error('tokens.json has no tokens')

for (const block of ['motion', 'prose', 'access']) {
  if (report[block] === undefined) throw new Error(`report.json has no ${block} block — run \`node tools/palette.mjs\` first`)
}

const surface = report.surface ?? { light: '#faf7f2', dark: '#191513' }
const q = JSON.stringify

/** CSS that travels as a template literal; the guard is what makes that safe. */
const template = (css, what) => {
  if (css.includes('`') || css.includes('${')) {
    throw new Error(`${what} must not contain a backtick or \${ — it is embedded as a template literal`)
  }
  return `\`${css}\``
}

/** One scheme's flat `--name: value` rows, sorted, indented for the bundle. */
const rows = (mode) => {
  const colour = Object.entries(tokens)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, pair]) => `\t\t\t\t${q(name)}: ${q(pair[mode])},`)
  const extra = Object.entries({ ...typography, ...radius })
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `\t\t\t\t${q(name)}: ${q(value)},`)
  return `{\n${[...colour, ...extra].join('\n')}\n\t\t}`
}

const accentPresets = {}
const accentVariableBlocks = []
for (const [id, entry] of Object.entries(accentsData)) {
  const rep = accentsReport[id]
  if (id === 'cinnabar' || !rep) {
    accentPresets[id] = { id: entry.id, name: entry.name, swatch: entry.swatch, tokens: entry.tokens ?? {}, variablesCss: '' }
    continue
  }
  const rawVariablesCss = [
    motionVariables({
      selection: rep.motion.selection,
      selectionText: rep.motion.selectionText,
      focusHalo: rep.motion.focusHalo,
    }),
    proseVariables(rep.prose),
    accessVariables(rep.access),
  ].join('\n\n')
  const scopedVariablesCss = rawVariablesCss
    .replace(/^body \{/gm, `body[data-cinnabar-accent="${id}"] {`)
    .replace(/^body\[data-ds-dark-theme\] \{/gm, `body[data-ds-dark-theme][data-cinnabar-accent="${id}"] {`)
  accentVariableBlocks.push(scopedVariablesCss)
  accentPresets[id] = { id: entry.id, name: entry.name, swatch: entry.swatch, tokens: entry.tokens ?? {}, variablesCss: scopedVariablesCss }
}
const accentVariablesCss = accentVariableBlocks.join('\n\n')

const stripAccentVars = (css) =>
  css
    .split('\n')
    .filter((line) => !/^\s*--cinnabar-(?:prose-quote-rule|access-link):/.test(line))
    .join('\n')

const basePaperVars = paperVariables(derivePaper(tokens))
const basePaperLines = new Set(basePaperVars.split('\n').map((l) => l.trim()))

const extractSchemeDecls = (css, scheme) => {
  const re = scheme === 'dark' ? /^body\[data-ds-dark-theme\]\s*\{([\s\S]*?)^\}/gm : /^body\s*\{([\s\S]*?)^\}/gm
  const decls = []
  for (const m of css.matchAll(re)) {
    const cleaned = stripAccentVars(m[1])
      .split('\n')
      .filter((line) => {
        const trimmed = line.trim()
        // Avoid duplicating the identical baked PNG noise tile (~7 KB per scheme).
        if (trimmed.includes('data:image/png') && basePaperLines.has(trimmed)) return false
        return true
      })
      .join('\n')
      .trim()
    if (cleaned.length > 0) decls.push(cleaned)
  }
  return decls.join('\n')
}

const surfacePresets = { light: {}, dark: {} }
const surfaceVariableBlocks = []
for (const scheme of ['light', 'dark']) {
  for (const [id, entry] of Object.entries(surfacesData[scheme] ?? {})) {
    surfacePresets[scheme][id] = { id: entry.id, name: entry.name, swatch: entry.swatch, tokens: entry.tokens ?? {} }
    const rep = surfacesReport[scheme]?.[id]
    if (!rep || Object.keys(entry.tokens ?? {}).length === 0) continue
    const merged = {}
    for (const [name, pair] of Object.entries(tokens)) {
      merged[name] = {
        light: scheme === 'light' ? (entry.tokens[name] ?? pair.light) : pair.light,
        dark: scheme === 'dark' ? (entry.tokens[name] ?? pair.dark) : pair.dark,
      }
    }
    const rawVars = [
      proseVariables(rep.prose),
      paperVariables(derivePaper(merged)),
      accessVariables(rep.access),
    ].join('\n\n')
    const decls = extractSchemeDecls(rawVars, scheme)
    if (decls.length > 0) {
      const sel = scheme === 'dark'
        ? `body[data-ds-dark-theme][data-cinnabar-surface-dark="${id}"]`
        : `body:not([data-ds-dark-theme])[data-cinnabar-surface-light="${id}"]`
      surfaceVariableBlocks.push(`${sel} {\n${decls}\n}`)
    }
  }
}
const surfaceVariablesCss = surfaceVariableBlocks.join('\n\n')

const values = {
  __PACKAGE_ID__: q(pkg.name),
  __SOURCE__: q(pkg.name),
  __WHALE_VIEWBOX__: q(WHALE_VIEWBOX),
  __WHALE_PATH__: q(WHALE_PATH),
  __PALETTE_LIGHT__: rows('light'),
  __PALETTE_DARK__: rows('dark'),
  __ACCENT_PRESETS__: q(accentPresets),
  __ACCENT_VARIABLES_CSS__: q(accentVariablesCss),
  __SURFACE_PRESETS__: q(surfacePresets),
  __SURFACE_VARIABLES_CSS__: q(surfaceVariablesCss),
  __MOTION_VARIABLES__: q(
    motionVariables({
      selection: report.motion.selection,
      selectionText: report.motion.selectionText,
      focusHalo: report.motion.focusHalo,
    }),
  ),
  __MOTION_CSS__: q(motionCss({ surface, radius })),
  __GLASS_CSS__: template(glassCss(), 'glass CSS'),
  __GLASS_CRYSTAL_CSS__: template(glassCrystalCss(), 'crystal glass CSS'),
  __RUNNING_CSS__: template(runningCss(), 'live-session CSS'),
  __PROSE_VARIABLES__: q(proseVariables(report.prose)),
  __PROSE_CSS__: template(proseCss(), 'reading-surface CSS'),
  __IDENTITY_CSS__: template(identityCss(), 'message-identity CSS'),
  __ROUND_CSS__: template(roundCss(), 'round-frame CSS'),
  __TOOLROW_CSS__: template(toolrowCss(), 'tool-row CSS'),
  __WORKBENCH_CSS__: template(workbenchCss(), 'workbench CSS'),
  __STAMP_CSS__: template(stampCss(), 'state-stamp CSS'),
  __CODEBLOCK_CSS__: template(codeblockCss(), 'code-block CSS'),
  __TOC_CSS__: template(tocCss(), 'sidebar-toc CSS'),
  __HERO_CSS__: template(heroCss(), 'hero CSS'),
  __PAPER_VARIABLES__: q(paperVariables(derivePaper(tokens))),
  __PAPER_CSS__: template(paperCss(), 'paper CSS'),
  __DETAILS_CSS__: template(detailsCss(), 'details CSS'),
  __ACCESS_VARIABLES__: q(accessVariables(report.access)),
  __ACCESS_CSS__: template(accessCss(), 'accessibility CSS'),
}

const source = readFileSync(join(ROOT, 'src', 'client.js'), 'utf8')
// Anchored to a line start: the doc comment above mentions this call, and a
// plain indexOf would slice the body out of the middle of that comment.
const bodyAt = source.indexOf('\nwindow.__ModuleLoader__.load({')
if (bodyAt < 0) throw new Error('src/client.js has no window.__ModuleLoader__.load({ at a line start — the build cannot find the body')
let body = source.slice(bodyAt + 1)

for (const [placeholder, value] of Object.entries(values)) {
  const hits = body.split(placeholder).length - 1
  if (hits !== 1) throw new Error(`${placeholder} appears ${hits} time(s) in src/client.js — expected exactly 1`)
  body = body.replace(placeholder, () => value)
}

const header = [
  '/**',
  ' * GENERATED by tools/build-client.mjs from src/client.js + tools/tokens.json —',
  ' * do not edit by hand. Regenerate with: node tools/palette.mjs && node tools/build-client.mjs',
  ' *',
  ` * ${pkg.description}`,
  ' *',
  ' * Nine mounts: one token layer over the built-in light/dark themes, one',
  ' * settings row (switch + scheme chips + entrance switch), a liquid-glass',
  ' * material, a first-load curtain, the live-session accent the sidebar rows are',
  ' * marked for, the reading surface the message rows are typeset with, the paper',
  ' * grain and warm elevation under it, and the scrollbar and input controls.',
  ' * See applyPalette for why the palette is a layer rather than a theme id.',
  ' */',
].join('\n')

const out = `${header}\n${body}`
mkdirSync(join(ROOT, 'lib'), { recursive: true })
writeFileSync(join(ROOT, 'lib', 'client.js'), out)

console.log(`wrote lib/client.js from src/client.js (${Object.keys(tokens).length} tokens + ${Object.keys({ ...typography, ...radius }).length} non-colour, ${out.length} bytes)`)
