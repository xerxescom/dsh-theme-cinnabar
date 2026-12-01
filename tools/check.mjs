/**
 * Verifies the artefacts on disk — no colour maths, that is palette.mjs's job.
 *
 * This script only proves four things:
 *
 *   1. **Consistency.** `lib/client.js` embeds exactly the token set that
 *      `tokens.json` holds, and `report.json` was generated from the current
 *      `tokens.json`. A palette edited by hand or regenerated halfway fails here.
 *   2. **Contract.** Every token name still exists in the installed DSH, and the
 *      DOM anchors the background layer rides on are still present in the client
 *      bundles. This is where an upstream upgrade surfaces.
 *   3. **Gate.** The readability gate in `report.json` has no BROKEN pair, and
 *      the pairs actually got re-measured by this run rather than trusted.
 *   4. **Wiring.** `lib/index.js` is a side-effect-free host anchor; the client
 *      half injects the `theme` service and hands its disposers to `ctx.effect`;
 *      the package name is the same in `package.json`, `cordis.patch.yml` and the
 *      bundle id.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readBaseline, readClientBundle } from './baseline.mjs'
import { contrast, composite, isColor, parseColor, toOklch } from './color.mjs'
import { accessCss, accessVariables } from './access.mjs'
import { GLASS, GLASS_LIGHT, GLASS_WORST_CASE, GLASS_WORST_CASE_LIGHT, glassCss } from './glass.mjs'
import { DETAILS, detailsCss } from './details.mjs'
import { IDENTITY, identityCss } from './identity.mjs'
import { ROUND, roundCss } from './round.mjs'
import { STAMP, stampCss } from './stamp.mjs'
import { CODEBLOCK, codeblockCss } from './codeblock.mjs'
import { TOC, tocCss, tocSelectionColor } from './toc.mjs'
import { HERO, heroCss } from './hero.mjs'
import { deriveAccess, gate, generate } from './palette.mjs'
import { PAPER, derivePaper, paperCss, paperVariables } from './paper.mjs'
import { deriveProse, proseCss, proseVariables } from './prose.mjs'
import { runningCss } from './running.mjs'
import { WHALE_PATH } from './whale.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

/** @type {{ ok: boolean, name: string, detail: string }[]} */
const checks = []
const check = (name, ok, detail) => checks.push({ name, ok, detail })

// --------------------------------------------------------------------------
// Load artefacts
// --------------------------------------------------------------------------

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const data = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
const clientSource = readFileSync(join(ROOT, 'lib', 'client.js'), 'utf8')
const hostSource = readFileSync(join(ROOT, 'lib', 'index.js'), 'utf8')
const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')

const tokens = data.tokens

// --------------------------------------------------------------------------
// 1. Shape of tokens.json
// --------------------------------------------------------------------------

const shapeErrors = []
const seen = new Set()
for (const [name, pair] of Object.entries(tokens)) {
  if (seen.has(name)) shapeErrors.push(`duplicate key ${name}`)
  seen.add(name)
  if (!/^--(dsw|dsh|shiki)-[a-z0-9-]+$/.test(name)) shapeErrors.push(`bad token name ${name}`)
  if (pair === null || typeof pair !== 'object') {
    shapeErrors.push(`${name} is not a {light,dark} pair`)
    continue
  }
  for (const mode of ['light', 'dark']) {
    if (typeof pair[mode] !== 'string' || pair[mode].length === 0) shapeErrors.push(`${name} missing ${mode}`)
  }
}
check('tokens.json shape', shapeErrors.length === 0, shapeErrors.slice(0, 5).join('; ') || `${seen.size} tokens`)

// --------------------------------------------------------------------------
// 2. Every token still exists in the installed DSH
// --------------------------------------------------------------------------

const baseline = readBaseline()
const known = new Set([
  ...baseline.ramps,
  ...baseline.semantic,
  ...Object.keys(baseline.shiki.light),
  ...Object.keys(baseline.shiki.dark),
])

/** Non-colour declarations this theme may legitimately introduce. */
const INTRODUCED = new Set([
  ...Object.keys(data.typography ?? {}),
  ...Object.keys(data.radius ?? {}),
  '--shiki-foreground',
  '--shiki-background',
])

const missing = Object.keys(tokens).filter((name) => !known.has(name) && !INTRODUCED.has(name))
check(
  'tokens exist in installed DSH',
  missing.length === 0,
  missing.length === 0
    ? `baseline @deepseek-ai/dsh-client-ui-theme@${baseline.pkg.version}, ${known.size} names`
    : `gone upstream: ${missing.slice(0, 6).join(', ')}`,
)

// A failed upgrade usually surfaces as "some tokens vanished", which is correct
// but useless on its own: the fix is to find what they were renamed to. When a
// token is gone, print the baseline names that share a long prefix with it —
// that is what a rename looks like — so the repair starts from a candidate
// instead of from a full 228-name diff.
if (missing.length > 0) {
  const longestSharedPrefix = (a, b) => {
    let i = 0
    while (i < a.length && i < b.length && a[i] === b[i]) i++
    return i
  }
  console.log('\n── baseline drift ─────────────────────────────────────────────')
  console.log(`  installed @deepseek-ai/dsh-client-ui-theme@${baseline.pkg.version}`)
  console.log(`  ${missing.length} token(s) this theme writes no longer exist upstream:`)
  for (const name of missing) {
    const candidates = [...known]
      .filter((other) => !(other in tokens) && longestSharedPrefix(other, name) >= 10)
      .slice(0, 3)
    console.log(`    ${name}${candidates.length ? `  →  ${candidates.join(' | ')}` : ''}`)
  }
  console.log('  ↳ 先确认改名目标，再改 tools/palette.mjs 的 FAMILIES / TARGETS，然后重跑 palette。')
  console.log('───────────────────────────────────────────────────────────────\n')
}

// --------------------------------------------------------------------------
// 3. report.json describes the current tokens.json, and the gate is clean
// --------------------------------------------------------------------------

const regenerated = generate()
const regenerateDiff = Object.keys({ ...regenerated.tokens, ...tokens }).filter((name) => {
  const a = regenerated.tokens[name]
  const b = tokens[name]
  if (a === undefined || b === undefined) return true
  return a.light !== b.light || a.dark !== b.dark
})
check(
  'tokens.json matches the generator',
  regenerateDiff.length === 0,
  regenerateDiff.length === 0 ? 'deterministic' : `stale: ${regenerateDiff.slice(0, 6).join(', ')}`,
)

const freshGate = gate(tokens)
check(
  'readability gate passes',
  freshGate.failures.length === 0,
  freshGate.failures.length === 0
    ? `${freshGate.pairs.length} pairs, ${freshGate.shiki.length} code colours, 0 broken`
    : `${freshGate.failures.length} broken: ${freshGate.failures.slice(0, 4).map((f) => `${f.fg ?? f.token}@${f.mode}`).join(', ')}`,
)

const reportStale = report.generatedFrom !== `@deepseek-ai/dsh-client-ui-theme@${baseline.pkg.version}`
check(
  'report.json is from this baseline',
  !reportStale,
  reportStale ? `report says ${report.generatedFrom}, installed is @${baseline.pkg.version}` : report.generatedFrom,
)

// The desktop app ships its own DSH inside `app.asar`, and that is the build a
// theme actually paints. A silent fallback to the npm-global CLI install would
// make every number in this run describe a build nobody is looking at, so the
// *source* is asserted too: when the desktop profile is running, the baseline
// must have come through the asar reader from `app.asar`.
const desktopExpected = process.env.DSH_PROFILE === 'desktop' && typeof process.env.DSH_INSTALL_DIR === 'string'
const baselineFromDesktop = !desktopExpected || baseline.pkg.source === 'desktop app.asar'
const sourceAgrees = report.baselineSource === undefined || report.baselineSource === baseline.pkg.source
check(
  'baseline comes from the running build',
  baselineFromDesktop && sourceAgrees,
  `${baseline.pkg.source} · @${baseline.pkg.version}${baselineFromDesktop ? '' : ' — desktop profile but not app.asar'}`,
)

check(
  'report gate is clean',
  Array.isArray(report.failures) && report.failures.length === 0,
  `${report.failures?.length ?? 'missing'} broken pairs recorded`,
)

// --------------------------------------------------------------------------
// 4. Surface: solid background is opaque, overlay is a translucency of it
// --------------------------------------------------------------------------

const surface = tokens['--dsw-alias-bg-base']
check(
  'reading surface is opaque',
  isColor(surface?.light ?? '') && isColor(surface?.dark ?? '') && (parseColor(surface.light)[3] ?? 1) === 1,
  `${surface?.light} / ${surface?.dark}`,
)

// --------------------------------------------------------------------------
// 5. The client bundle carries exactly the same tokens
// --------------------------------------------------------------------------

const lightBlock = /const PALETTE_LIGHT = \{([\s\S]*?)\n\t\t\};/.exec(clientSource)
const darkBlock = /const PALETTE_DARK = \{([\s\S]*?)\n\t\t\};/.exec(clientSource)
const collect = (block) => {
  const set = new Set()
  if (block !== null) for (const m of block[1].matchAll(/"(--[a-z0-9-]+)":/g)) set.add(m[1])
  return set
}
const lightEmbedded = collect(lightBlock)
const darkEmbedded = collect(darkBlock)
const nonColourNames = [...Object.keys(data.typography ?? {}), ...Object.keys(data.radius ?? {})]
const paletteNames = new Set([...Object.keys(tokens), ...nonColourNames])
const missingLight = Object.keys(tokens).filter((name) => !lightEmbedded.has(name))
const missingDark = Object.keys(tokens).filter((name) => !darkEmbedded.has(name))
const extraLight = [...lightEmbedded].filter((name) => !paletteNames.has(name))
const extraDark = [...darkEmbedded].filter((name) => !paletteNames.has(name))
const paletteProblems = missingLight.length + missingDark.length + extraLight.length + extraDark.length
check(
  'client bundle carries both palettes',
  lightBlock !== null && darkBlock !== null && paletteProblems === 0,
  lightBlock === null || darkBlock === null
    ? 'PALETTE block not found'
    : paletteProblems === 0
      ? lightEmbedded.size + ' light + ' + darkEmbedded.size + ' dark'
      : 'light missing ' + missingLight.length + ', dark missing ' + missingDark.length + ', extra ' + (extraLight.length + extraDark.length),
)


// --------------------------------------------------------------------------
// 6. Client wiring
// --------------------------------------------------------------------------

// --------------------------------------------------------------------------
// 5b. Loader protocol: factory MUST receive `require`
// --------------------------------------------------------------------------
//
// The module table passes `require` as the factory's argument. A factory written
// as `() => {...}` that calls require() anywhere throws ReferenceError the first
// time apply() runs — which took the whole page down once already.

// ---- motion layer ---------------------------------------------------------
// Every animation must sit behind prefers-reduced-motion, and the selection
// pair must stay above the text floor (it is a text background).

const motionGate = (report.motion?.contrast ?? [])
const motionBroken = motionGate.filter((c) => c.ratio < c.floor)
check(
  "selection colours pass their floor",
  motionGate.length === 2 && motionBroken.length === 0,
  motionBroken.length === 0
    ? motionGate.map((c) => c.pair.replace("selection-text on ", "") + " " + c.ratio.toFixed(1) + ":1").join(", ")
    : motionBroken.map((c) => c.pair + " " + c.ratio.toFixed(2)).join(", "),
)

const reducedMotionGuarded = /prefers-reduced-motion:\s*no-preference/.test(clientSource) && /prefers-reduced-motion:\s*reduce/.test(clientSource)
check(
  "motion respects reduced-motion",
  reducedMotionGuarded,
  reducedMotionGuarded ? "animations gated on no-preference" : "animations must be wrapped in a prefers-reduced-motion guard",
)

// A finished animation that keeps filling (`both` / `forwards`) leaves the
// element animated for its whole life. Chromium then stops treating it as a
// backdrop, and any `backdrop-filter` on it or its material drops out silently.
// Entrance animations must use `backwards`. The one exception is the first-load
// curtain: it fades itself out and the client half removes it on `animationend`,
// so it can never be a backdrop root — see the check right below.
const fillingEntrances = [...clientSource.matchAll(/animation:\s*cinnabar-[^;]*;/g)]
  .map((match) => match[0])
  .filter((declaration) => /\b(?:both|forwards)\b/.test(declaration) && !/cinnabar-boot-lift/.test(declaration))
check(
  'entrance animations keep no fill state',
  fillingEntrances.length === 0,
  fillingEntrances.length === 0
    ? 'every entrance ends with backwards (the curtain lifts then is removed)'
    : `${fillingEntrances.join(' ')} — a filling animation disables the popover backdrop-filter`,
)

// ---- first-load curtain ----------------------------------------------------
// It paints over an already-drawn shell, so the failure modes are specific:
// it must not outlive its animation (a stuck veil hides the whole app), it must
// honour both switches and reduced motion, and it must not replay on a theme
// switch. All four are asserted here, and the runtime behaviour in smoke.mjs.
const embeddedWhale = /const WHALE_PATH = ("(?:[^"\\]|\\.)*");/.exec(clientSource)?.[1]
const whaleMatches = embeddedWhale !== undefined && JSON.parse(embeddedWhale) === WHALE_PATH
const bootShips = /\.cinnabar-boot\s*\{/.test(clientSource) && /cinnabar-boot-mark/.test(clientSource) && whaleMatches
const bootPlayedOnce = /let bootPlayed = false/.test(clientSource) && /if \(!force && bootPlayed\) return/.test(clientSource)
check(
  'first-load curtain ships',
  bootShips && bootPlayedOnce,
  bootShips && bootPlayedOnce
    ? 'paper + official whale mark (path matches tools/whale.mjs) + bloom, played once'
    : !bootShips && embeddedWhale !== undefined
      ? 'stale whale path in lib/client.js — run node tools/build-client.mjs'
      : 'boot styles or the whale path missing from the injected bundle',
)

const bootComesDown = /"animationend"/.test(clientSource) && /BOOT_FALLBACK_MS/.test(clientSource) && /node\.remove\?\.\(\)/.test(clientSource)
const bootRespectsSwitches = /function readMotion\(\)/.test(clientSource) && /MOTION_KEY/.test(clientSource) && /prefers-reduced-motion: reduce/.test(clientSource)
check(
  'curtain cannot stick and honours the switches',
  bootComesDown && bootRespectsSwitches,
  bootComesDown && bootRespectsSwitches
    ? 'animationend + timeout removal; motion switch and reduced-motion both skip it'
    : `${bootComesDown ? '' : 'no removal path '}${bootRespectsSwitches ? '' : 'no motion switch / reduced-motion guard'}`.trim(),
)

// Menus and dialogs carry DSH's own translucent material: a 70% fill over
// `backdrop-filter: blur(40px)`. Animating the popover root (transform or
// opacity) makes it its own backdrop root, the blur stops applying, and the
// workspace list / composer labels read through the open panel. The host already
// runs a 40ms menu enter, so this layer must not animate popovers at all.
const animatedPopovers = /(?:data-menu-surface|role='menu'|role='dialog')\s*\{[^}]*animation:/.test(clientSource)
check(
  'popovers keep the host material',
  !animatedPopovers,
  animatedPopovers
    ? 'a menu/dialog rule animates the popover root — the frost will drop out'
    : 'menus and dialogs carry no theme animation',
)

const styleLayerRetractable = /style\.remove\(\)/.test(clientSource) && /function applyStyleLayer/.test(clientSource)
check(
  "style layer is retractable",
  styleLayerRetractable,
  styleLayerRetractable ? "one <style>, removed on dispose" : "the injected stylesheet must be removed when the plugin unloads",
)

// ---- dark surface ladder --------------------------------------------------
// "Do not ship a black layout": the dark reading surface must clear L 0.24
// (below that the warm tint disappears on most panels) and each step up the
// stack must gain enough lightness to read as a separate surface.

const darkSurface = tokens["--dsw-alias-bg-base"]?.dark
const darkSurfaceOklch = darkSurface ? toOklch(parseColor(darkSurface)) : null
check(
  "dark surface is ink, not black",
  darkSurfaceOklch !== null && darkSurfaceOklch.L >= 0.24 && darkSurfaceOklch.C >= 0.006,
  darkSurfaceOklch === null
    ? "no dark surface"
    : `${darkSurface} L=${darkSurfaceOklch.L.toFixed(3)} C=${darkSurfaceOklch.C.toFixed(3)}`,
)

const ladder = ["--dsw-specific-sidebar-fill", "--dsw-alias-bg-layer-1", "--dsw-alias-bg-layer-2", "--dsw-alias-bg-layer-3"]
const ladderL = [darkSurfaceOklch?.L, ...ladder.map((n) => (tokens[n]?.dark ? toOklch(parseColor(tokens[n].dark)).L : NaN))]
const steps = ladderL.slice(1).map((L, i) => L - ladderL[i])
const minStep = 0.025
check(
  "dark stack separates into layers",
  steps.every((d) => Number.isFinite(d) && d >= minStep),
  steps.map((d) => d.toFixed(3)).join(" / ") + " (min " + minStep + ")",
)

// --------------------------------------------------------------------------
// 5c. Liquid glass
// --------------------------------------------------------------------------
//
// The glass layer is the only place this theme paints translucency, so it gets
// the strictest checks in the file: it must stay dark-only, it must ship in the
// bundle exactly as `tools/glass.mjs` generates it, and its panes must clear the
// text floors *over a pure-white backdrop* — the bound, not the usual case.

const glassSource = glassCss()
const embeddedGlass = /const GLASS_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
const normalise = (css) => css.replace(/\s+/g, ' ').trim()
check(
  'glass layer matches its generator',
  embeddedGlass !== undefined && normalise(embeddedGlass) === normalise(glassSource),
  embeddedGlass === undefined
    ? 'GLASS_CSS template literal not found in lib/client.js'
    : embeddedGlass !== undefined && normalise(embeddedGlass) === normalise(glassSource)
      ? `${glassSource.length} bytes of material`
      : 'stale: run node tools/build-client.mjs',
)

const glassWired = /MOTION_VARIABLES \+ MOTION_CSS \+ GLASS_CSS/.test(clientSource)
check(
  'glass ships in the injected stylesheet',
  glassWired,
  glassWired ? 'one <style>, same cleanup path' : 'GLASS_CSS is defined but never injected',
)

const glassRules = [...glassSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const isDarkRule = (selector) => selector.includes('body[data-ds-dark-theme]')
const isLightRule = (selector) => selector.includes('body:not([data-ds-dark-theme])')
const unscopedGlass = glassRules.filter((selector) => !isDarkRule(selector) && !isLightRule(selector))
check(
  'glass layer is scheme-scoped',
  unscopedGlass.length === 0,
  unscopedGlass.length === 0
    ? `${glassRules.length} rules, ${glassRules.filter(isDarkRule).length} dark + ${glassRules.filter(isLightRule).length} light`
    : `${unscopedGlass.length} unscoped: ${unscopedGlass.slice(0, 2).join(' | ')}`,
)

const glassFallbacks = /@supports not \(\(backdrop-filter/.test(glassSource) && /prefers-reduced-transparency: reduce/.test(glassSource)
check(
  'glass degrades to an opaque pane',
  glassFallbacks,
  glassFallbacks ? '@supports fallback + prefers-reduced-transparency' : 'a pane with no blur support must fall back to the solid token',
)

const glassRecipes = [
  {
    name: 'dark',
    fill: GLASS.fill,
    worst: GLASS_WORST_CASE,
    pane: () => parseColor(tokens['--dsw-specific-input-major'].dark),
  },
  {
    name: 'light',
    fill: GLASS_LIGHT.fill,
    worst: GLASS_WORST_CASE_LIGHT,
    // The light fill is a paper/white mix, not a bare token: reproduce it.
    pane: () => {
      const base = parseColor(tokens['--dsw-alias-bg-base'].light)
      const tint = GLASS_LIGHT.tint / 100
      return base.map((channel) => Math.round(channel * tint + 255 * (1 - tint)))
    },
  },
]
const glassRows = []
for (const recipe of glassRecipes) {
  const backdrop = parseColor(recipe.worst.backdrop)
  const [r, g, b] = recipe.pane()
  const glassFill = [r, g, b, recipe.fill]
  for (const [fgToken, floor] of Object.entries(recipe.worst.floors)) {
    const fg = tokens[fgToken]?.[recipe.name]
    if (fg === undefined) continue
    glassRows.push({ recipe: recipe.name, fg: fgToken, floor, backdrop: recipe.worst.backdrop, ratio: contrast(parseColor(fg), glassFill, backdrop) })
  }
}
const glassBroken = glassRows.filter((row) => row.ratio < row.floor)
const glassExpected = glassRecipes.reduce((count, recipe) => count + Object.keys(recipe.worst.floors).length, 0)
check(
  'glass panes stay readable over their bounds',
  glassBroken.length === 0 && glassRows.length === glassExpected,
  glassBroken.length === 0
    ? glassRows.map((row) => `${row.recipe}/${row.fg.replace('--dsw-alias-', '')} ${row.ratio.toFixed(1)}:1 over ${row.backdrop}`).join(', ')
    : glassBroken.map((row) => `${row.recipe}/${row.fg} ${row.ratio.toFixed(2)} < ${row.floor}`).join(', '),
)

// The composer hook and the seat scrim are the DOM contracts the glass rides
// on. Menus are deliberately absent: DSH ships its own frosted menu material.
const conversationSource = readClientBundle(baseline.pkg.dir, 'dsh-client-ui-conversation')
const glassHooks = ['data-composer-card', 'data-composer-seat', 'data-composer-dock', 'data-conversation-region']
const missingHooks = glassHooks.filter((hook) => conversationSource === null || !conversationSource.includes(hook))
check(
  'glass DOM contract intact',
  missingHooks.length === 0,
  missingHooks.length === 0 ? glassHooks.join(', ') : `gone upstream: ${missingHooks.join(', ')}`,
)

// The statistics dock is the one row of the composer that is not material, and
// it is the row scrolled prose used to print through: with the seat's fade gone
// (see the glass layer) the readings landed on the same line, in the same size,
// as the article. Its paper floor is therefore a readability requirement, in
// both schemes — one mode without it is one mode unreadable.
const dockFloors = [...glassSource.matchAll(/([^{}]+)\{([^}]*)\}/g)]
  .filter(([, selector, body]) => selector.includes('[data-composer-dock]') && /background-color:\s*var\(--dsw-alias-bg-base\)/.test(body))
  .map(([, selector]) => selector.trim())
const dockFloorBoth = dockFloors.some(isDarkRule) && dockFloors.some(isLightRule)
check(
  'composer footer stands on paper',
  dockFloorBoth,
  dockFloorBoth
    ? `${dockFloors.length} dock rules, paper + grain in both schemes`
    : 'the statistics dock needs an opaque paper ground in both schemes, or the transcript shows through it',
)

const reimplementsMenus = /--dsw-menu-surface-fill|--dsw-menu-backdrop-filter|--dsw-specific-menu/.test(glassSource)
check(
  'glass leaves the menu material to DSH',
  !reimplementsMenus,
  reimplementsMenus ? 'glass must not restate the design system\'s menu material' : 'composer only; menus keep the host material',
)

// --------------------------------------------------------------------------
// 5d. Reading surface
// --------------------------------------------------------------------------
// A typographic layer is the easiest place to leak into the rest of the app: a
// bare `h2 { }` restyles settings headings, a `tr` rule reaches the plugin
// manager, `pre` repaints tool output. So the scope is asserted, not assumed —
// every selector must carry [data-chat-turn], the one attribute the chat
// package puts on a message row, and the sheet must not name host chrome.
const proseSource = proseCss()
const embeddedProse = /const PROSE_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'reading surface matches its generator',
  embeddedProse !== undefined && normalise(embeddedProse) === normalise(proseSource),
  embeddedProse === undefined
    ? 'PROSE_CSS template literal not found in lib/client.js'
    : normalise(embeddedProse) === normalise(proseSource)
      ? `${proseSource.length} bytes of typography`
      : 'stale: run node tools/build-client.mjs',
)

const proseSelectors = [...proseSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const unscopedProse = proseSelectors.filter((selector) => !selector.includes('[data-chat-turn]'))
check(
  'reading surface is scoped to message rows',
  unscopedProse.length === 0,
  unscopedProse.length === 0
    ? `${proseSelectors.length} rules, all under [data-chat-turn]`
    : `${unscopedProse.length} unscoped: ${unscopedProse.slice(0, 2).join(' | ')}`,
)

const proseTouchesChrome = /data-menu|role='(?:menu|dialog)'|data-composer|backdrop-filter|--dsw-menu/.test(proseSource)
check(
  'reading surface leaves host chrome alone',
  !proseTouchesChrome,
  proseTouchesChrome
    ? 'the prose sheet names menus, dialogs or the composer — it must stay inside a turn'
    : 'no menus, dialogs, composer or material overrides',
)

// Type scale is a separate decision (font fallback, CJK metrics, the host's own
// font-size setting). This layer is additive, so it must not restate a font
// token — if it ever does, that belongs in palette.mjs with its own gate.
const proseRestatesType = /--dsw-font-/.test(proseSource)
check(
  'reading surface does not restate the type scale',
  !proseRestatesType,
  proseRestatesType ? 'move type-scale overrides into palette.mjs as tokens' : 'shape only; --dsw-font-markdown-* untouched',
)

const proseMotionBlock = /@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}/.exec(proseSource)?.[1] ?? ''
const proseTransitions = (proseSource.match(/transition:/g) ?? []).length
const guardedTransitions = (proseMotionBlock.match(/transition:/g) ?? []).length
check(
  'reading-surface motion stays in the guard',
  proseTransitions > 0 && proseTransitions === guardedTransitions,
  `${guardedTransitions}/${proseTransitions} transitions inside prefers-reduced-motion: no-preference`,
)

// The tints are not tokens, so the rows are re-measured here from tokens.json.
// A stale report and a tint that drifted are different failures; both are named.
const proseGate = deriveProse(tokens)
const reportedProse = report.prose
const proseRowsAgree = reportedProse !== undefined && JSON.stringify(reportedProse.contrast) === JSON.stringify(proseGate.contrast)
check(
  'reading-surface tints stay readable',
  proseRowsAgree && proseGate.failures.length === 0,
  !proseRowsAgree
    ? 'report.json prose rows are missing or stale — run node tools/palette.mjs'
    : proseGate.failures.length === 0
      ? `${proseGate.contrast.length} tinted rows PASS (quote / zebra / hover)`
      : proseGate.failures.map((row) => `${row.mode} ${row.fg} on ${row.on} ${row.ratio.toFixed(2)} < ${row.floor}`).join('; '),
)

const embeddedProseVars = (() => {
  const raw = /const PROSE_VARIABLES = ("(?:[^"\\]|\\.)*");/.exec(clientSource)?.[1]
  if (raw === undefined) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
})()
check(
  'reading-surface colours match the generator',
  embeddedProseVars !== null && embeddedProseVars === proseVariables(proseGate),
  embeddedProseVars === null
    ? 'PROSE_VARIABLES not found in lib/client.js'
    : embeddedProseVars === proseVariables(proseGate)
      ? 'derived variables are byte-identical to tools/prose.mjs'
      : 'stale: run node tools/build-client.mjs',
)

const proseWired = /MOTION_VARIABLES \+ MOTION_CSS \+ GLASS_CSS \+ RUNNING_CSS \+ PROSE_VARIABLES \+ PROSE_CSS/.test(clientSource)
check(
  'reading surface ships in the injected stylesheet',
  proseWired,
  proseWired ? 'same <style>, same cleanup path' : 'PROSE_CSS is defined but never injected',
)

// --------------------------------------------------------------------------
// 5e-ter. Message identity (the user turn drawn as a margin note)
// --------------------------------------------------------------------------
// This layer edits layout, not just ink: it turns the host's bubble into a
// full-width note. The gate is therefore about the HOOK, not the colours — a
// selector that reaches outside a message row would restyle other people's
// panels, and a layer that no longer ships is silently dead.
const identitySource = identityCss()
const embeddedIdentity = /const IDENTITY_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'message-identity layer matches its generator',
  embeddedIdentity !== undefined && normalise(embeddedIdentity) === normalise(identitySource),
  embeddedIdentity === undefined
    ? 'IDENTITY_CSS template literal not found in lib/client.js'
    : normalise(embeddedIdentity) === normalise(identitySource)
      ? `${identitySource.length} bytes of margin note`
      : 'stale: run node tools/build-client.mjs',
)

const identityWired = /PROSE_CSS \+ IDENTITY_CSS \+ STAMP_CSS/.test(clientSource)
check(
  'message identity ships in the injected stylesheet',
  identityWired,
  identityWired ? 'same <style>, same cleanup path' : 'IDENTITY_CSS is defined but never injected',
)

const identityRules = [...identitySource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const identityLeaks = identityRules.filter((selector) => !selector.startsWith('body [data-chat-turn]'))
check(
  'message identity stays inside a message row',
  identityLeaks.length === 0,
  identityLeaks.length === 0
    ? `${identityRules.length} rules, all scoped to [data-chat-turn]`
    : `reaches outside a message row: ${identityLeaks[0]}`,
)

// --------------------------------------------------------------------------
// 5e-quater. State stamps (failed / truncated turns)
// --------------------------------------------------------------------------
const stampSource = stampCss()
const embeddedStamp = /const STAMP_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'state stamps match their generator',
  embeddedStamp !== undefined && normalise(embeddedStamp) === normalise(stampSource),
  embeddedStamp === undefined
    ? 'STAMP_CSS template literal not found in lib/client.js'
    : normalise(embeddedStamp) === normalise(stampSource)
      ? `${stampSource.length} bytes of seal`
      : 'stale: run node tools/build-client.mjs',
)

const stampWired = /IDENTITY_CSS \+ STAMP_CSS \+ CODEBLOCK_CSS/.test(clientSource)
check(
  'state stamps ship in the injected stylesheet',
  stampWired,
  stampWired ? 'same <style>, same cleanup path' : 'STAMP_CSS is defined but never injected',
)

const stampRules = [...stampSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const stampLeaks = stampRules.filter((selector) => !selector.startsWith('body [data-chat-turn]'))
const stampKinds = ['turn-error', 'turn-max-tokens'].filter((kind) => stampSource.includes(kind))
check(
  'state stamps key off real turn kinds and stay in a row',
  stampLeaks.length === 0 && stampKinds.length === 2,
  stampLeaks.length > 0
    ? `reaches outside a message row: ${stampLeaks[0]}`
    : `${stampRules.length} rules, kinds: ${stampKinds.join(', ')}`,
)

// --------------------------------------------------------------------------
// 5e-sedies. Code-block banner
// --------------------------------------------------------------------------
const codeblockSource = codeblockCss()
const embeddedCodeblock = /const CODEBLOCK_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'code-block layer matches its generator',
  embeddedCodeblock !== undefined && normalise(embeddedCodeblock) === normalise(codeblockSource),
  embeddedCodeblock === undefined
    ? 'CODEBLOCK_CSS template literal not found in lib/client.js'
    : normalise(embeddedCodeblock) === normalise(codeblockSource)
      ? `${codeblockSource.length} bytes of stationery`
      : 'stale: run node tools/build-client.mjs',
)

const codeblockWired = /IDENTITY_CSS \+ STAMP_CSS \+ CODEBLOCK_CSS/.test(clientSource)
check(
  'code-block layer ships in the injected stylesheet',
  codeblockWired,
  codeblockWired ? 'same <style>, same cleanup path' : 'CODEBLOCK_CSS is defined but never injected',
)

const codeblockRules = [...codeblockSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const codeblockLeaks = codeblockRules.filter(
  (selector) => !selector.startsWith('body [data-chat-turn]') || !/data-code-block-banner/.test(selector),
)
check(
  'code-block layer only addresses the banner inside a message',
  codeblockLeaks.length === 0,
  codeblockLeaks.length === 0
    ? `${codeblockRules.length} rules, all on [data-code-block-banner]`
    : `unexpected: ${codeblockLeaks[0]}`,
)

// --------------------------------------------------------------------------
// 5e-octies. Sidebar as a contents page
// --------------------------------------------------------------------------
const tocSource = tocCss()
const embeddedToc = /const TOC_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'sidebar contents layer matches its generator',
  embeddedToc !== undefined && normalise(embeddedToc) === normalise(tocSource),
  embeddedToc === undefined
    ? 'TOC_CSS template literal not found in lib/client.js'
    : normalise(embeddedToc) === normalise(tocSource)
      ? `${tocSource.length} bytes of rules`
      : 'stale: run node tools/build-client.mjs',
)

const tocWired = /ACCESS_CSS \+ TOC_CSS/.test(clientSource)
check(
  'sidebar contents layer ships in the injected stylesheet',
  tocWired,
  tocWired ? 'same <style>, same cleanup path' : 'TOC_CSS is defined but never injected',
)

const tocDeclarations = tocSource.replace(/\/\*[\s\S]*?\*\//g, '')
const tocRules = [...tocDeclarations.matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
// The running bar and the waiting mark are inset shadows on the same element;
// a third shadow here would silently erase one of them.
const tocLeaks = tocRules.filter(
  (selector) => !/^body(?:\[data-ds-dark-theme\])? \[data-row-key\^="session:"\]/.test(selector),
)
check(
  'sidebar contents layer only paints session rows, never shadows',
  tocLeaks.length === 0 && !/box-shadow\s*:/.test(tocDeclarations),
  tocLeaks.length === 0
    ? `${tocRules.length} rules scoped to session rows`
    : `unexpected: ${tocLeaks[0]}`,
)

const tocContrast = ['light', 'dark'].map((mode) => {
  const color = (name) => parseColor(tokens[name]?.[mode] ?? baseline.modes[mode][name])
  const surface = color('--dsw-specific-sidebar-fill')
  const hover = composite(color('--dsw-alias-interactive-bg-hover'), surface)
  const selected = tocSelectionColor(tokens, mode)
  const fill = contrast(selected, surface)
  const title = contrast(color('--dsw-alias-label-primary'), selected)
  const time = contrast(color('--dsw-alias-label-tertiary'), selected)
  const accent = contrast(color('--dsw-alias-state-business-primary'), selected)
  return {
    ok: fill > contrast(hover, surface) && title >= 7 && time >= 4.5 && accent >= 3,
    detail: `${mode}: fill ${fill.toFixed(2)}, hover ${contrast(hover, surface).toFixed(2)}, title ${title.toFixed(2)}, time ${time.toFixed(2)}, accent ${accent.toFixed(2)}`,
  }
})
check('sidebar selected fill preserves contrast', tocContrast.every(({ ok }) => ok), tocContrast.map(({ detail }) => detail).join(' / '))

// --------------------------------------------------------------------------
// 5e-nonies. Empty-session hero
// --------------------------------------------------------------------------
const heroSource = heroCss()
const embeddedHero = /const HERO_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'hero layer matches its generator',
  embeddedHero !== undefined && normalise(embeddedHero) === normalise(heroSource),
  embeddedHero === undefined
    ? 'HERO_CSS template literal not found in lib/client.js'
    : normalise(embeddedHero) === normalise(heroSource)
      ? `${heroSource.length} bytes of seal`
      : 'stale: run node tools/build-client.mjs',
)

const heroWired = /TOC_CSS \+ HERO_CSS/.test(clientSource)
check(
  'hero layer ships in the injected stylesheet',
  heroWired,
  heroWired ? 'same <style>, same cleanup path' : 'HERO_CSS is defined but never injected',
)

const heroRules = [...heroSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const heroLeaks = heroRules.filter(
  (selector) => !selector.startsWith('body [data-conversation-content]') || !/conversation\.hero\.brand\.mark/.test(selector),
)
check(
  'hero layer only reaches the hero through its brand-mark slot',
  heroLeaks.length === 0 && /48px 2px/.test(heroSource),
  heroLeaks.length > 0 ? `unexpected: ${heroLeaks[0]}` : `${heroRules.length} rules, slot-keyed, 48px rule`,
)

// --------------------------------------------------------------------------
// 5e-sedies. Code-block banner

// --------------------------------------------------------------------------
// 5e. Paper grain and warm elevation
// --------------------------------------------------------------------------
// This layer paints a background image and overrides the host's elevation
// variables, so two failure modes matter: an external URL (the theme must stay a
// self-contained bundle) and a selector that reaches content other than a
// message row. Text is never painted here, so the gate does not apply.
const paperSource = paperCss()
const embeddedPaper = /const PAPER_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'paper layer matches its generator',
  embeddedPaper !== undefined && normalise(embeddedPaper) === normalise(paperSource),
  embeddedPaper === undefined
    ? 'PAPER_CSS template literal not found in lib/client.js'
    : normalise(embeddedPaper) === normalise(paperSource)
      ? `${paperSource.length} bytes of material`
      : 'stale: run node tools/build-client.mjs',
)

const embeddedPaperVars = (() => {
  const raw = /const PAPER_VARIABLES = ("(?:[^"\\]|\\.)*");/.exec(clientSource)?.[1]
  if (raw === undefined) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
})()
check(
  'paper colours match the generator',
  embeddedPaperVars !== null && embeddedPaperVars === paperVariables(derivePaper(tokens)),
  embeddedPaperVars === null ? 'PAPER_VARIABLES not found' : embeddedPaperVars === paperVariables(derivePaper(tokens)) ? 'derived variables are byte-identical to tools/paper.mjs' : 'stale: run node tools/build-client.mjs',
)

const paperWired = /STAMP_CSS \+ CODEBLOCK_CSS \+ PAPER_VARIABLES \+ PAPER_CSS/.test(clientSource)
check(
  'paper layer ships in the injected stylesheet',
  paperWired,
  paperWired ? 'same <style>, same cleanup path' : 'PAPER_CSS is defined but never injected',
)

const paperRules = [...paperSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const paperReachesContent = paperRules.filter((selector) => !selector.includes('[data-conversation-scroll]') && !selector.includes('body *') && selector !== 'body')
const paperExternal = /url\(\s*["']?(?!data:)/.test(paperSource)
check(
  'paper layer stays on the reading surface and stays offline',
  paperReachesContent.length === 0 && !paperExternal,
  paperReachesContent.length > 0
    ? `unexpected selector: ${paperReachesContent.slice(0, 2).join(' | ')}`
    : paperExternal
      ? 'grain must be an inline data: URI — the bundle carries no external asset'
      : `${PAPER.grain.light * 100}% / ${PAPER.grain.dark * 100}% grain, ${Object.keys(PAPER.shadows).length} shadows`,
)

const paperDegrades = /prefers-reduced-transparency: reduce/.test(paperSource)
check(
  'paper layer steps aside for reduced transparency',
  paperDegrades,
  paperDegrades ? 'grain off under reduced transparency and with a background image' : 'grain must be opt-out-safe',
)

// --------------------------------------------------------------------------
// 5f. Scrollbar and controls
// --------------------------------------------------------------------------
// The finish layer is the one place a careless rule can change layout: a
// scrollbar width or a border restated here would move every scroll container
// by a few pixels. So geometry is asserted absent, and the one colour that
// matters (a scrollbar is a UI control) is measured against the surface.
const detailsSource = detailsCss()
const embeddedDetails = /const DETAILS_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'finish layer matches its generator',
  embeddedDetails !== undefined && normalise(embeddedDetails) === normalise(detailsSource),
  embeddedDetails === undefined
    ? 'DETAILS_CSS template literal not found in lib/client.js'
    : normalise(embeddedDetails) === normalise(detailsSource)
      ? `${detailsSource.length} bytes of finish`
      : 'stale: run node tools/build-client.mjs',
)

const detailsWired = /PAPER_CSS \+ DETAILS_CSS/.test(clientSource)
check(
  'finish layer ships in the injected stylesheet',
  detailsWired,
  detailsWired ? 'same <style>, same cleanup path' : 'DETAILS_CSS is defined but never injected',
)

// Geometry belongs to the host: only pointer-state colours may be restated.
const scrollbarRules = [...detailsSource.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((match) => match[1].includes('scrollbar'))
  .map((match) => ({ selector: match[1].trim(), body: match[2] }))
const restatedGeometry = scrollbarRules.filter((rule) => /(?:^|[;\s])(?:width|height|border|border-radius|background-clip|margin)\s*:/.test(rule.body))
check(
  'scrollbar keeps the host geometry',
  scrollbarRules.length > 0 && restatedGeometry.length === 0,
  restatedGeometry.length === 0
    ? `${scrollbarRules.length} pointer-state rules, no geometry restated`
    : `geometry restated in: ${restatedGeometry.map((rule) => rule.selector).join(' | ')}`,
)

const detailsContentRules = [...detailsSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@') && !selector.includes('scrollbar'))
const detailsReach = detailsContentRules.filter((selector) => !selector.includes('[data-chat-turn]'))
const detailsChrome = /data-menu|role='(?:menu|dialog)'|data-composer|backdrop-filter/.test(detailsSource)
check(
  'finish layer stays inside a message row',
  detailsReach.length === 0 && !detailsChrome,
  detailsReach.length > 0 ? `unexpected selector: ${detailsReach.slice(0, 2).join(' | ')}` : detailsChrome ? 'finish layer names host chrome' : 'checkbox and kbd scoped, scrollbars are page pseudo-elements',
)

// A scrollbar thumb is a UI control, so it needs 3:1 against the surface. The
// accent is mixed with the host's hover grey; measure the mix, not the accent.
const thumbMix = (share) => {
  const accent = parseColor(tokens['--dsw-alias-state-business-primary'].light)
  const grey = parseColor(tokens['--dsw-alias-scrollbar-hover-l2']?.light ?? '#d4d4d4')
  return [accent[0] * share + grey[0] * (1 - share), accent[1] * share + grey[1] * (1 - share), accent[2] * share + grey[2] * (1 - share), 1]
}
const thumbHoverRatio = contrast(thumbMix(DETAILS.thumbHover), parseColor(tokens['--dsw-alias-bg-base'].light))
check(
  'scrollbar thumb clears the non-text floor',
  thumbHoverRatio >= 3,
  `${thumbHoverRatio.toFixed(2)}:1 at ${Math.round(DETAILS.thumbHover * 100)}% accent (floor 3.0)`,
)

// --------------------------------------------------------------------------
// 5g. Accessibility layer
// --------------------------------------------------------------------------
// `prefers-contrast: more` is a promise: the raised values have to be measured,
// not merely different, and they must be mapped with `!important` because the
// runtime publishes the normal layer on the same body element.
const accessSource = accessCss()
const embeddedAccess = /const ACCESS_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'accessibility layer matches its generator',
  embeddedAccess !== undefined && normalise(embeddedAccess) === normalise(accessSource),
  embeddedAccess === undefined ? 'ACCESS_CSS template literal not found' : normalise(embeddedAccess) === normalise(accessSource) ? `${accessSource.length} bytes of adaptation` : 'stale: run node tools/build-client.mjs',
)

const embeddedAccessVars = (() => {
  const raw = /const ACCESS_VARIABLES = ("(?:[^"\\]|\\.)*");/.exec(clientSource)?.[1]
  if (raw === undefined) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
})()
const accessGate = deriveAccess(tokens)
check(
  'high-contrast values match the generator',
  embeddedAccessVars !== null && embeddedAccessVars === accessVariables(accessGate),
  embeddedAccessVars === null ? 'ACCESS_VARIABLES not found' : embeddedAccessVars === accessVariables(accessGate) ? 'derived variables are byte-identical to tools/palette.mjs' : 'stale: run node tools/build-client.mjs',
)

const accessWired = /DETAILS_CSS \+ ACCESS_VARIABLES \+ ACCESS_CSS/.test(clientSource)
check(
  'accessibility layer ships in the injected stylesheet',
  accessWired,
  accessWired ? 'same <style>, same cleanup path' : 'ACCESS_CSS is defined but never injected',
)

const accessRowsAgree = report.access !== undefined && JSON.stringify(report.access.contrast) === JSON.stringify(accessGate.contrast)
check(
  'raised floors are measured and met',
  accessRowsAgree && accessGate.failures.length === 0,
  !accessRowsAgree
    ? 'report.json access rows are missing or stale — run node tools/palette.mjs'
    : accessGate.failures.length === 0
      ? `${accessGate.contrast.length} high-contrast rows PASS (text AAA-like, borders ≥3:1)`
      : accessGate.failures.map((row) => `${row.mode} ${row.token} ${row.ratio.toFixed(2)} < ${row.floor}`).join('; '),
)

const accessImportant = /prefers-contrast: more[\s\S]*?body \{[\s\S]*?!important/.test(accessSource)
const forcedColors = /@media \(forced-colors: active\)[\s\S]*?background-image: none/.test(accessSource)
check(
  'accessibility layer overrides the published layer and drops the grain',
  accessImportant && forcedColors,
  `${accessImportant ? 'important mapping' : 'mapping without !important would lose'} / ${forcedColors ? 'forced-colors grain opt-out' : 'no forced-colors opt-out'}`,
)

const factorySignature = /factory:\s*\(\s*require\s*\)\s*=>/.test(clientSource)
check(
  "factory accepts require",
  factorySignature,
  factorySignature ? "factory(require)" : "factory must take require as its parameter, not a bare () =>",
)

// The theme service persists only light/dark/system: ThemeRuntime.adopt()
// restores the stored preference whenever the settings document lands, so a
// third-party theme id selected at boot is reverted. The palette must therefore
// be a token layer over the built-in preference, never a registered theme.

const paletteIsLayer = /ctx\.theme\.overrideTokens\(SOURCE, PALETTE\)/.test(clientSource) && /for \(const name of Object\.keys\(PALETTE_LIGHT\)\)/.test(clientSource)
check(
  "palette is a layer, not a theme id",
  paletteIsLayer,
  paletteIsLayer ? "{light,dark} pairs folded over the active built-in theme" : "applyPalette must call overrideTokens(SOURCE, PALETTE) with both schemes",
)

const noThirdPartyThemeId = !/ctx\.theme\.register\(/.test(clientSource)
check(
  "no third-party theme id to lose on restart",
  noThirdPartyThemeId,
  noThirdPartyThemeId ? "the scheme is DSH's own persisted preference" : "register() ids are session-scoped; adopt() reverts them on every launch",
)

const applyGuarded = /function step\(label, fn\)/.test(clientSource) && /step\("register settings row"/.test(clientSource)
check(
  "apply steps are isolated",
  applyGuarded,
  applyGuarded ? "each step wrapped; a failure cannot abort plugin mount" : "apply() has an unguarded step - a throw there escapes into the host",
)

const wiring = [
  ['injects theme + slots + sessions', /const inject = \["theme", "slots", "sessions"\]/.test(clientSource)],
  ['installs one token layer', /ctx\.theme\.overrideTokens\(SOURCE, PALETTE\)/.test(clientSource)],
  ['registers a settings row', /ctx\.slots\.register\(/.test(clientSource)],
  ['remembers the switch', /localStorage\??\.setItem\(STORAGE_KEY/.test(clientSource)],
  ['writes the built-in scheme', /function chooseScheme\(ctx, id\)/.test(clientSource) && /ctx\.theme\.setTheme\(id\)/.test(clientSource)],
  ['migrates the pre-0.4 key', /LEGACY_KEY/.test(clientSource) && /removeItem\(LEGACY_KEY\)/.test(clientSource)],
  ['migrates the old package switch', /LEGACY_ENABLED_KEY/.test(clientSource) && /removeItem\(LEGACY_ENABLED_KEY\)/.test(clientSource)],
  ['chips follow the live preference', /readPreference\(ctx\)/.test(clientSource) && /ctx\.on\("theme\/change", notify\)/.test(clientSource)],
  ['style layer follows the switch', /style\.disabled = !readEnabled\(\)/.test(clientSource) && /function setStyleEnabled/.test(clientSource)],
  ['background layer is retractable', /style\.remove\(\)/.test(clientSource)],
  ['style layer is present', /MOTION_CSS/.test(clientSource)],
  ['reading surface ships', /PROSE_CSS/.test(clientSource) && /PROSE_VARIABLES/.test(clientSource)],
  ['paper layer ships', /PAPER_CSS/.test(clientSource) && /PAPER_VARIABLES/.test(clientSource)],
  ['crossfades theme switches', /function withThemeFade/.test(clientSource) && /startViewTransition/.test(clientSource) && /data-dsh-vt-freeze/.test(clientSource) && /cinnabar-vt-bg/.test(clientSource) && /body\[data-dsh-theme-fade\]/.test(clientSource)],
  ['plays the curtain after styling', /step\("boot entrance", \(\) => playBoot\(ctx\)\)/.test(clientSource)],
  ['remembers the curtain switch', /function writeMotion\(on\)/.test(clientSource) && /writeMotion\(next\)/.test(clientSource)],
  ['marks rows waiting on you', /PENDING_ATTRIBUTE/.test(clientSource) && /useSessionStatus/.test(clientSource) && /sidebar\.footer\.action/.test(clientSource)],
]
const wiringFailures = wiring.filter(([, ok]) => !ok).map(([name]) => name)
check('client half wiring', wiringFailures.length === 0, wiringFailures.join('; ') || wiring.length + ' checks')

check(
  'host half has no side effects',
  /export function apply\(\) \{\}/.test(hostSource),
  hostSource.includes('export') ? 'empty apply()' : 'no export found',
)

// --------------------------------------------------------------------------
// 7. Package wiring: three places must agree on the plugin id
// --------------------------------------------------------------------------

const bundleId = /id: "([^"]+)"/.exec(clientSource)?.[1]
const patchId = /id:\s*'?([a-z0-9-]+)'?/.exec(patch)?.[1]
check(
  'package id agrees',
  bundleId === pkg.name && patchId === pkg.name,
  `package.json=${pkg.name} client.js=${bundleId} cordis.patch.yml=${patchId}`,
)

// Every path the manifest promises has to exist. `exports` may use a pattern
// (`./locale/*.json`), which `existsSync` cannot answer — and treating the
// literal `*` as a missing file would fail a correct manifest, so patterns are
// expanded against the directory they name. The top-level `icon` is checked the
// same way: a broken icon is a packaging bug that only shows up after install.
const declaredPaths = [...Object.values(pkg.exports ?? {}), ...(typeof pkg.icon === 'string' ? [pkg.icon] : [])]
const pathExists = (target) => {
  if (!target.includes('*')) return existsSync(join(ROOT, target))
  const dir = dirname(target)
  const pattern = new RegExp(`^${basename(target).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\*', '.*')}$`)
  try {
    return readdirSync(join(ROOT, dir)).some((entry) => pattern.test(entry))
  } catch {
    return false
  }
}
check(
  'exports point at real files',
  declaredPaths.every(pathExists),
  declaredPaths.join(', '),
)

// --------------------------------------------------------------------------
// 8. DOM contract for the background layer, read from the installed bundles
// --------------------------------------------------------------------------

const ANCHORS = [
  ['dsh-client-ui-conversation', 'data-conversation-content'],
  ['dsh-client-ui-conversation', 'data-conversation-scroll'],
  ['dsh-client-ui-conversation', 'data-conversation-session'],
  ['dsh-client-ui-chat', 'data-chat-turn'],
]
const missingAnchors = []
for (const [packageName, attribute] of ANCHORS) {
  const source = readClientBundle(baseline.pkg.dir, packageName)
  if (source === null || !source.includes(attribute)) missingAnchors.push(`${attribute} (${packageName})`)
}
check(
  'background DOM contract intact',
  missingAnchors.length === 0,
  missingAnchors.length === 0 ? ANCHORS.map(([, a]) => a).join(', ') : `gone upstream: ${missingAnchors.join(', ')}`,
)

// The layers added after the reading surface each ride on one attribute the
// host emits. Every one of them degrades quietly when that attribute goes away
// (the bubble comes back, the stamp never appears, the hero keeps its stock
// mark), which is the right behaviour but the wrong way to learn about an
// upgrade — so each hook is asserted against the installed bundles.
const LAYER_HOOKS = [
  ['message identity', 'dsh-client-ui-chat', ['data-message-bubble']],
  ['round frames', 'dsh-client-ui-chat', ['data-chat-turn', 'data-message-bubble']],
  ['state stamps', 'dsh-client-ui-chat', ['data-chat-flow-kind', 'turn-error', 'turn-max-tokens']],
  ['code-block banner', 'dsh-client-ui-chat', ['data-code-block-banner']],
  ['sidebar contents', 'dsh-client-ui-workspace', ['data-row-key', 'session:', 'aria-selected']],
  ['hero seal', 'dsh-client-ui-conversation', ['conversation.hero.brand.mark']],
  ['wide-table break-out', 'dsh-client-ui-chat', ['md-table-wide']],
]
for (const [label, packageName, hooks] of LAYER_HOOKS) {
  const source = readClientBundle(baseline.pkg.dir, packageName)
  const missing = hooks.filter((hook) => source === null || !source.includes(hook))
  check(
    `${label} DOM contract intact`,
    missing.length === 0,
    missing.length === 0
      ? hooks.join(', ')
      : `gone upstream in ${packageName}: ${missing.join(', ')}`,
  )
}

// `tools/live-check.mjs` asserts the live page against numbers the generators
// export (2px rule, 24px seal, 56px mark…). A constant that drifts from its own
// stylesheet would make that probe confidently wrong, so each exported number
// has to appear in the sheet it describes.
const LAYER_GEOMETRY = [
  ['message identity', identityCss(), [`${IDENTITY.rulePx}px`]],
  ['state stamps', stampCss(), [`${STAMP.sizePx}px`, ...Object.values(STAMP.glyphs)]],
  ['code-block banner', codeblockCss(), [`${CODEBLOCK.languageFontPx}px`, `opacity: ${CODEBLOCK.actionsRestOpacity}`]],
  ['sidebar contents', tocCss(), [`${TOC.markPx}px ${TOC.markThicknessPx}px`]],
  ['hero seal', heroCss(), [`${HERO.sealPx}px`, `${HERO.rulePx}px`]],
  ['round frames', roundCss(), [`border-left: ${ROUND.spinePx}px`, `border-right: ${ROUND.framePx}px`, `border-top-left-radius: ${ROUND.radiusPx}px`, `border-bottom-right-radius: ${ROUND.radiusPx}px`, `height: ${ROUND.markerPx}px`]],
]
const geometryDrift = LAYER_GEOMETRY.filter(([, sheet, needles]) => !needles.every((needle) => sheet.includes(needle)))
check(
  'live-probe geometry agrees with the stylesheets',
  geometryDrift.length === 0,
  geometryDrift.length === 0
    ? LAYER_GEOMETRY.map(([label]) => label).join(', ')
    : `drifted: ${geometryDrift.map(([label]) => label).join(', ')}`,
)

// The live-session accent rides on data-row-key, the one stable hook the sidebar
// row carries (its classes are CSS Module hashes). If DSH stops emitting it the
// marking stops on its own — the theme keeps working, the accent just never
// appears — so this is the line that tells you why after an upgrade.
const sessionRows = readClientBundle(baseline.pkg.dir, 'dsh-client-ui-workspace')
const liveHookIntact = sessionRows !== null && sessionRows.includes('data-row-key') && sessionRows.includes('session:')
check(
  'live-session DOM contract intact',
  liveHookIntact,
  sessionRows === null
    ? 'dsh-client-ui-workspace not readable'
    : liveHookIntact
      ? 'data-row-key="session:<id>" still emitted by the sidebar session row'
      : 'gone upstream: data-row-key on the sidebar session row',
)

// Drift guard for the embedded copy, same shape as the glass one: the sheet in
// lib/client.js must be exactly what tools/running.mjs generates.
const embeddedRunning = /const RUNNING_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'live-session CSS matches tools/running.mjs',
  embeddedRunning !== undefined && embeddedRunning === runningCss(),
  embeddedRunning === undefined
    ? 'lib/client.js has no RUNNING_CSS — run node tools/build-client.mjs'
    : embeddedRunning === runningCss()
      ? 'bundle matches the generator'
      : 'stale copy in lib/client.js — run node tools/build-client.mjs',
)

// 版框是拼出来的：左右边由每一行各画一段，上下边落在首行与末行，所以选择器必须
// 在宿主真实 DOM 上成立。`:has()` 不能嵌套——规范禁止，Chromium 会把整条规则丢掉，
// 而且不报错，框就这么静默消失了。这一条就是拦这个的。
const embeddedRound = /const ROUND_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'round-frame CSS matches tools/round.mjs',
  embeddedRound !== undefined && embeddedRound === roundCss(),
  embeddedRound === undefined
    ? 'lib/client.js has no ROUND_CSS — run node tools/build-client.mjs'
    : embeddedRound === roundCss()
      ? 'bundle matches the generator'
      : 'stale copy in lib/client.js — run node tools/build-client.mjs',
)

const roundWired = /HERO_CSS \+ ROUND_CSS/.test(clientSource)
check(
  'round frames ship in the injected stylesheet',
  roundWired,
  roundWired ? 'same <style>, same cleanup path' : 'ROUND_CSS is defined but never injected',
)

// 宿主的 ≥4 列宽表有一条「撑满整个对话区」的通道（`.md-table-wide` 按 100cqw 与
// --dsh-chat-content-width 反推内缩）。版框的右缘就是这一行的边界，表格撑出去就是
// 「框外有内容」——宿主自己的留白逻辑没错，是框把那条边界画出来了。所以框内必须
// 把这条通道收回，横向滚动交回宿主的 .tableScroll。
const wideTableContained = /\[data-chat-turn\] \.md-table-wide \{[^}]*max-width: 100%/.test(roundCss())
check(
  'wide tables stay inside the round frame',
  wideTableContained,
  wideTableContained
    ? 'md-table-wide re-clamped to the message column, scrolls inside the frame'
    : 'the host break-out is unclamped — a ≥4-column table will cross the frame border',
)

const nestedHas = /:has\([^)]*:has\(/.test(roundCss())
check(
  'round-frame selectors never nest :has()',
  !nestedHas,
  nestedHas
    ? ':has() inside :has() is invalid — Chromium drops the whole rule and the frame disappears without a trace'
    : 'no nested :has() — sibling combinator plus descendant selector only',
)

// The background layer clears a container's own fill so the page shows through.
// That only works while the container defaults to the surface colour; if DSH
// ever gives it a different fill, clearing it would reveal the wrong backdrop.
const conversationRootPaintsSurface = [['dsh-client-ui-conversation', 'root']].every(([packageName, role]) => {
  const source = readClientBundle(baseline.pkg.dir, packageName)
  if (source === null) return false
  return [...source.matchAll(new RegExp('\\.' + '[A-Za-z0-9_]*_' + role + '\\{[^}]*\\}', 'g'))].some(
    (m) => m[0].includes('background:var(--dsw-alias-bg-base)'),
  )
})
check(
  'containers being cleared paint the surface',
  conversationRootPaintsSurface,
  conversationRootPaintsSurface
    ? 'conversation root defaults to var(--dsw-alias-bg-base)'
    : 'conversation root no longer defaults to the surface — re-check the background layer',
)

// --------------------------------------------------------------------------
// 10. Preview freshness, and the documented counts stay honest
// --------------------------------------------------------------------------

// Two generated images carry palette colours into places the build cannot see:
// `preview.png` is the picture in the README, `assets/icon-180.png` is the mark
// the plugin manager and the market show. Each is drawn from `tokens.json` and
// each records what it was drawn from, so comparing both hashes is the
// difference between "the palette changed" and "the palette changed and the
// picture still shows the old one".
const images = [
  { path: 'preview.png', meta: join(HERE, 'preview.json'), file: join(ROOT, 'preview.png'), render: 'node tools/render-preview.mjs' },
  { path: 'assets/icon-180.png', meta: join(ROOT, 'assets', 'icon.json'), file: join(ROOT, 'assets', 'icon-180.png'), render: 'node tools/icon.mjs' },
]
const tokensHash = createHash('sha256').update(readFileSync(join(HERE, 'tokens.json'))).digest('hex')
const staleImages = []
for (const image of images) {
  if (!existsSync(image.meta) || !existsSync(image.file)) {
    staleImages.push(`${image.path}: missing — run ${image.render}`)
    continue
  }
  const meta = JSON.parse(readFileSync(image.meta, 'utf8'))
  if (meta.tokensSha256 !== tokensHash) staleImages.push(`${image.path} predates the current tokens.json — run ${image.render}`)
  else if (meta.pngSha256 !== createHash('sha256').update(readFileSync(image.file)).digest('hex')) {
    staleImages.push(`${image.path} was replaced by hand — re-render it instead`)
  }
}
check(
  'generated images are current',
  staleImages.length === 0,
  staleImages.length === 0 ? images.map((image) => image.path).join(' + ') : staleImages.join('; '),
)

// The verified host version is written in limitations.md, and that table is the
// one place a reader looks to answer "does this work on my DSH?". Left alone it
// keeps describing last month's build after an upgrade, which is the quiet kind
// of wrong: nothing fails, the claim just stops being true. The marker is
// compared against what is actually installed, so a host upgrade turns the gate
// red with the exact pair to look at — and re-verifying is what clears it.
const LIMITS_DOC = join(ROOT, 'docs', 'limitations.md')
const HOST_MARKER = /<!--\s*host-version:\s*([^\s]+)\s*-->/
const limitsDoc = existsSync(LIMITS_DOC) ? readFileSync(LIMITS_DOC, 'utf8') : ''
const hostRecorded = HOST_MARKER.exec(limitsDoc)?.[1] ?? null
check(
  'documented host version matches the installed DSH',
  hostRecorded === baseline.pkg.version,
  hostRecorded === null
    ? 'docs/limitations.md has no <!-- host-version: x --> marker'
    : hostRecorded === baseline.pkg.version
      ? `@${hostRecorded}`
      : `docs say ${hostRecorded}, installed is @${baseline.pkg.version} — re-verify per development.md, then update the marker`,
)

// The check count is repeated in prose, and prose rots. Rather than trusting a
// human to update "60 项" after adding a check, the doc carries a marker that
// this run has to agree with.
const DEV_DOC = join(ROOT, 'docs', 'development.md')
const CHECK_MARKER = /<!--\s*check-count:\s*(\d+)\s*-->/
const documented = existsSync(DEV_DOC) ? CHECK_MARKER.exec(readFileSync(DEV_DOC, 'utf8')) : null
// +1 for the check being added on the next line: the marker describes the total
// this run prints, not the total before this row existed.
const totalChecks = checks.length + 1
check(
  'documented check count matches this run',
  documented !== null && Number(documented[1]) === totalChecks,
  documented === null
    ? 'docs/development.md has no <!-- check-count: N --> marker'
    : Number(documented[1]) === totalChecks
      ? `${totalChecks} checks`
      : `docs say ${documented[1]}, this run ran ${totalChecks} — update the marker`,
)

// --------------------------------------------------------------------------
// Report
// --------------------------------------------------------------------------

let failed = 0
for (const { ok, name, detail } of checks) {
  if (!ok) failed++
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`)
}
console.log(`\n${checks.length - failed}/${checks.length} checks passed`)
if (failed > 0) process.exitCode = 1

void contrast
