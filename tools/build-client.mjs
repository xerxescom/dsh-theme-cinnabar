/**
 * Emits `lib/client.js` — the browser half — from `tools/tokens.json`.
 *
 * The client bundle is a plain `window.__ModuleLoader__.load({ factory })` CJS
 * module, which is what the DSH Loader's lazy module table expects. A theme
 * needs no bundler: it is assembled as text so the plugin stays installable
 * from a checkout with no build step.
 *
 * What it mounts:
 *
 *   1. **One token layer** — the palette as `{ light, dark }` pairs, folded over
 *      the active built-in theme with `ctx.theme.overrideTokens`. It is a layer,
 *      not a third-party theme id, because only light/dark/system are
 *      *preferences* the settings document keeps: `ThemeRuntime.adopt()`
 *      restores the stored preference whenever it lands, so an id selected at
 *      boot is session-scoped and gets reverted. Riding on the built-in
 *      preference is what makes "朱砂·深色" survive a restart.
 *   2. **A settings row** under Settings → General: an on/off switch, 浅色 /
 *      深色 chips, and an entrance-animation switch. The chips write the
 *      built-in preference, so the Appearance row above and this one are one
 *      choice, not two.
 *   3. **A liquid-glass layer**: the composer becomes a frosted pane (墨玻璃 /
 *      宣纸玻璃); the design system's own frosted menus are left alone.
 *   4. **An optional background layer**, off unless an image is supplied.
 *   5. **A first-load curtain** — surface colour, a cinnabar seal, a warm ink
 *      bloom, then it lifts. Once per page load; skipped under reduced motion.
 *   6. **A reading surface** — heading rules, a washed quote, ledger tables,
 *      a short divider, picture hairlines — scoped to `[data-chat-turn]`, with
 *      every tint derived and gated in tools/prose.mjs.
 *   7. **A paper layer** — a fractal-noise tile on message rows and warm
 *      versions of the host's three elevation shadows, derived in
 *      tools/paper.mjs.
 *   8. **A finish layer** — scrollbar pointer states, task-list checkboxes,
 *      keyboard keys, defined in tools/details.mjs.
 *   9. **An accessibility layer** — raised contrast floors under
 *      `prefers-contrast: more` and a grain opt-out under forced colors,
 *      defined in tools/access.mjs.
 *
 * `localStorage` now holds only whether 朱砂 is on; the scheme lives in the
 * settings document. The old package's switch, and its pre-0.4 `choice` key,
 * are migrated once.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { accessCss, accessVariables } from './access.mjs'
import { glassCss } from './glass.mjs'
import { detailsCss } from './details.mjs'
import { motionCss, motionVariables } from './motion.mjs'
import { derivePaper, paperCss, paperVariables } from './paper.mjs'
import { proseCss, proseVariables } from './prose.mjs'
import { WHALE_PATH as BOOT_WHALE_PATH, WHALE_VIEWBOX as BOOT_WHALE_VIEWBOX } from './whale.mjs'
import { runningCss } from './running.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const data = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const tokens = data.tokens ?? {}
const typography = data.typography ?? {}
const radius = data.radius ?? {}

/** The motion palette is derived by the generator and shipped in report.json. */
const motion = (() => {
  try {
    const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
    return report.motion ?? null
  } catch {
    return null
  }
})()
if (motion === null) throw new Error('report.json has no motion block — run `node tools/palette.mjs` first')

/** The reading-surface tints and their gate rows, derived by the generator. */
const prose = (() => {
  try {
    const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
    return report.prose ?? null
  } catch {
    return null
  }
})()
if (prose === null) throw new Error('report.json has no prose block — run `node tools/palette.mjs` first')

/** The high-contrast variants, derived by the generator. */
const access = (() => {
  try {
    return JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8')).access ?? null
  } catch {
    return null
  }
})()
if (access === null) throw new Error('report.json has no access block — run `node tools/palette.mjs` first')

if (Object.keys(tokens).length === 0) throw new Error('tokens.json has no tokens')

const report = readReport()
const overlay = report.overlay ?? { light: 0.82, dark: 0.88 }
const surface = report.surface ?? { light: '#faf7f2', dark: '#191513' }

function readReport() {
  try {
    return JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
  } catch {
    return {}
  }
}

/**
 * The motion stylesheet, embedded as a string so the bundle stays a single file
 * with no sidecar reads at load time. The palette reaches it as `--cinnabar-*`
 * variables written by the client half, so the CSS carries no colour literals.
 */
const MOTION_CSS = motionCss({
  surface: report.surface ?? { light: '#faf7f2', dark: '#191513' },
  overlay: report.overlay ?? { light: 0.82, dark: 0.88 },
  radius,
})

const MOTION_VARS = motionVariables({
  selection: motion.selection,
  selectionText: motion.selectionText,
  focusHalo: motion.focusHalo,
  surface: report.surface ?? { light: '#faf7f2', dark: '#191513' },
  overlay: report.overlay ?? { light: 0.82, dark: 0.88 },
})

/**
 * The liquid-glass stylesheet. Embedded as a template literal rather than a
 * JSON string because it is long, multi-line and full of `{`/`}`: escaping it
 * would make the shipped copy unreadable in the bundle, and there is nothing in
 * it that a template literal cannot carry. The guard below keeps that true.
 */
const GLASS_CSS = glassCss()
if (GLASS_CSS.includes('`') || GLASS_CSS.includes('${')) {
  throw new Error('glass CSS must not contain a backtick or ${ — it is embedded as a template literal')
}

/**
 * The live-session accent. Same embedding rule as the glass material: it is
 * long, multi-line CSS, so it ships as a template literal and the guard below
 * keeps that possible.
 */
const RUNNING_CSS = runningCss()
if (RUNNING_CSS.includes('`') || RUNNING_CSS.includes('${')) {
  throw new Error('live-session CSS must not contain a backtick or ${ — it is embedded as a template literal')
}

/**
 * The reading-surface layer, same embedding rule as the glass material: long,
 * multi-line CSS ships as a template literal, and its derived colours ship as a
 * separate variable block so the sheet itself has no literal.
 */
const PROSE_CSS = proseCss()
if (PROSE_CSS.includes('`') || PROSE_CSS.includes('${')) {
  throw new Error('reading-surface CSS must not contain a backtick or ${ — it is embedded as a template literal')
}
const PROSE_VARS = proseVariables(prose)

/**
 * The paper layer: grain on message rows and warm elevation under every floating
 * surface. Its colours are derived from tokens at build time, so the sheet only
 * carries variables.
 */
const PAPER_CSS = paperCss()
if (PAPER_CSS.includes('`') || PAPER_CSS.includes('${')) {
  throw new Error('paper CSS must not contain a backtick or ${ — it is embedded as a template literal')
}
const PAPER_VARS = paperVariables(derivePaper(tokens))

/**
 * The finish layer: scrollbar pointer states, task-list checkboxes, keyboard
 * keys. Small enough to ship as its own literal, and it carries no colours of
 * its own — the mixes are built from variable references.
 */
const DETAILS_CSS = detailsCss()
if (DETAILS_CSS.includes('`') || DETAILS_CSS.includes('${')) {
  throw new Error('details CSS must not contain a backtick or ${ — it is embedded as a template literal')
}

/**
 * The accessibility layer: raised floors under `prefers-contrast: more` and the
 * one forced-colors concession. Its values come from report.json, so the
 * stylesheet only carries variable references.
 */
const ACCESS_CSS = accessCss()
if (ACCESS_CSS.includes('`') || ACCESS_CSS.includes('${')) {
  throw new Error('access CSS must not contain a backtick or ${ — it is embedded as a template literal')
}
const ACCESS_VARS = accessVariables(access)

/** One scheme's tokens, as a flat `--name: value` map. */
const schemeRows = (mode) =>
  Object.entries(tokens)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, pair]) => `\t\t\t\t${JSON.stringify(name)}: ${JSON.stringify(pair[mode])},`)
    .join('\n')

const nonColour = { ...typography, ...radius }
const nonColourRows = (mode) =>
  Object.entries(nonColour)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `\t\t\t\t${JSON.stringify(name)}: ${JSON.stringify(value)},`)
    .join('\n')

const T = '\t'
const N = '\n'
const q = JSON.stringify

const source = [
  '/**',
  ' * GENERATED by tools/build-client.mjs from tools/tokens.json — do not edit by',
  ' * hand. Regenerate with: node tools/palette.mjs && node tools/build-client.mjs',
  ' *',
  ` * ${pkg.description}`,
  ' *',
  ' * Nine mounts: one token layer over the built-in light/dark themes, one',
  ' * settings row (switch + scheme chips + entrance switch), a liquid-glass',
  ' * material, an optional background-image layer, a first-load curtain, the',
  ' * live-session accent the sidebar rows are marked for, the reading surface',
  ' * the message rows are typeset with, the paper grain and warm elevation',
  ' * under it, and the scrollbar and input controls.',
  ' * See applyPalette for why the palette is a layer rather than a theme id.',
  ' */',
  'window.__ModuleLoader__.load({',
  `${T}id: ${q(pkg.name)},`,
  `${T}// \`require\` is the factory's parameter, not a global: the module table hands it`,
  `${T}// aliases for the baseline runtime (react among them). Arrow-omitting it makes`,
  `${T}// every require() inside throw a ReferenceError at apply time.`,
  `${T}factory: (require) => {`,
  `${T}${T}var module = { exports: {} };`,
  `${T}${T}var exports = module.exports;`,
  `${T}${T}Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });`,
  '',
  `${T}${T}const SOURCE = ${q(pkg.name)};`,
  `${T}${T}/** localStorage holds the on/off switch only; the scheme is the settings document's. */`,
  `${T}${T}const STORAGE_KEY = "dsh-theme-cinnabar:enabled";`,
  `${T}${T}/** The first-load curtain has its own switch: it is not part of the palette. */`,
  `${T}${T}const MOTION_KEY = "dsh-theme-cinnabar:motion";`,
  `${T}${T}/** The optional picture has its own key too: URL or data URI, empty means none. */`,
  `${T}${T}const BACKGROUND_KEY = "dsh-theme-cinnabar:background";`,
  `${T}${T}/** Curtain runtime is 1080ms of mark + 420ms of lift; the fallback only exists for a throttled tab. */`,
  `${T}${T}const BOOT_FALLBACK_MS = 2600;`,
  `${T}${T}const BOOT_CLASS = "cinnabar-boot";`,
  `${T}${T}const SVG_NS = "http://www.w3.org/2000/svg";`,
  `${T}${T}/** The official whale mark, sliced out of DSH's own brand artwork (tools/whale.mjs). */`,
  `${T}${T}const WHALE_VIEWBOX = ${q(BOOT_WHALE_VIEWBOX)};`,
  `${T}${T}const WHALE_PATH = ${q(BOOT_WHALE_PATH)};`,
  `${T}${T}/** Pre-0.4 key under the old package name, which stored a scheme id. */`,
  `${T}${T}const LEGACY_KEY = "dsh-theme-inkstone:choice";`,
  `${T}${T}/** The old package name's on/off switch, carried to STORAGE_KEY once. */`,
  `${T}${T}const LEGACY_ENABLED_KEY = "dsh-theme-inkstone:enabled";`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The motion layer, embedded rather than fetched: it is static text that the`,
  `${T}${T} * bundle already carries, and a second network round-trip would flash an`,
  `${T}${T} * unthemed frame on every load.`,
  `${T}${T} * Colours reach it as the --cinnabar-* variables below, so the CSS itself has`,
  `${T}${T} * no literals that could drift from the palette.`,
  `${T}${T} */`,
  `${T}${T}const MOTION_VARIABLES = ${q(MOTION_VARS)};`,
  `${T}${T}const MOTION_CSS = ${q(MOTION_CSS)};`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The liquid-glass material, dark scheme only. Kept as its own sheet so the`,
  `${T}${T} * whole effect can be found, read and removed in one place — and because a`,
  `${T}${T} * template literal keeps the CSS legible in the bundle (see tools/glass.mjs).`,
  `${T}${T} */`,
  `${T}${T}const GLASS_CSS = \`${GLASS_CSS}\`;`,
  `${T}${T}const RUNNING_CSS = \`${RUNNING_CSS}\`;`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The reading surface. Same split as the motion layer: derived colours as`,
  `${T}${T} * variables, the sheet itself free of literals. Every rule in it is scoped to`,
  `${T}${T} * [data-chat-turn], so it cannot reach a menu, a dialog or the composer.`,
  `${T}${T} */`,
  `${T}${T}const PROSE_VARIABLES = ${q(PROSE_VARS)};`,
  `${T}${T}const PROSE_CSS = \`${PROSE_CSS}\`;`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The paper layer: a noise tile on message rows (a background image, so it`,
  `${T}${T} * never blurs glyphs) and warm versions of the host's three elevation shadows.`,
  `${T}${T} * The shadow override restates the host's own \`body, body *\` selector because`,
  `${T}${T} * the design system declares those variables per element, not by inheritance.`,
  `${T}${T} */`,
  `${T}${T}const PAPER_VARIABLES = ${q(PAPER_VARS)};`,
  `${T}${T}const PAPER_CSS = \`${PAPER_CSS}\`;`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The finish layer: scrollbar hover/active in cinnabar, task-list`,
  `${T}${T} * checkboxes on the accent, and a keycap for raw-HTML kbd. It restates no`,
  `${T}${T} * geometry — the host's 5px pill and its clip stay exactly as they are.`,
  `${T}${T} */`,
  `${T}${T}const DETAILS_CSS = \`${DETAILS_CSS}\`;`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The accessibility layer: raised floors under prefers-contrast: more and`,
  `${T}${T} * the grain opt-out under forced-colors. !important is structural — the`,
  `${T}${T} * normal layer is published on this same body element.`,
  `${T}${T} */`,
  `${T}${T}const ACCESS_VARIABLES = ${q(ACCESS_VARS)};`,
  `${T}${T}const ACCESS_CSS = \`${ACCESS_CSS}\`;`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The two palettes. Each is a full set of resolved values for ONE colour`,
  `${T}${T} * scheme; PALETTE below folds them into the { light, dark } pairs the theme`,
  `${T}${T} * service resolves against whichever built-in scheme is active.`,
  `${T}${T} */`,
  `${T}${T}const PALETTE_LIGHT = {`,
  schemeRows('light'),
  nonColourRows('light'),
  `${T}${T}};`,
  '',
  `${T}${T}const PALETTE_DARK = {`,
  schemeRows('dark'),
  nonColourRows('dark'),
  `${T}${T}};`,
  '',
  `${T}${T}/**`,
  `${T}${T} * Fold the two palettes into the one { light, dark } token layer the theme`,
  `${T}${T} * service takes. It resolves each pair against the ACTIVE built-in theme's`,
  `${T}${T} * colour scheme, so a single layer serves light and dark both.`,
  `${T}${T} */`,
  `${T}${T}const PALETTE = {};`,
  `${T}${T}for (const name of Object.keys(PALETTE_LIGHT)) PALETTE[name] = { light: PALETTE_LIGHT[name], dark: PALETTE_DARK[name] };`,
  '',
  `${T}${T}const SCHEME_LABELS = { light: "朱砂 · 浅色", dark: "朱砂 · 深色" };`,
  '',
  `${T}${T}const BACKGROUND = {`,
  `${T}${T}${T}overlay: { light: ${overlay.light}, dark: ${overlay.dark} },`,
  `${T}${T}${T}wash: { light: ${q(surface.light)}, dark: ${q(surface.dark)} },`,
  `${T}${T}${T}blurPx: 3,`,
  `${T}${T}};`,
  '',
  `${T}${T}const BG_ATTRIBUTE = "data-dsh-cinnabar-bg";`,
  `${T}${T}const FADE_ATTRIBUTE = "data-dsh-theme-fade";`,
  `${T}${T}const FREEZE_ATTRIBUTE = "data-dsh-vt-freeze";`,
  `${T}${T}const VT_BACKGROUND = "--cinnabar-vt-bg";`,
  `${T}${T}const FADE_MS = 220;`,
  `${T}${T}const ANCHOR_PROBE = "[data-conversation-content], [data-chat-turn]";`,
  `${T}${T}const CLEARED_CONTAINERS = [`,
  `${T}${T}${T}"[data-conversation-content]",`,
  `${T}${T}${T}"[data-conversation-scroll]",`,
  `${T}${T}${T}"[data-conversation-session]",`,
  `${T}${T}${T}"[data-chat-turn]",`,
  `${T}${T}];`,
  '',
  `${T}${T}/** The row attribute the live-session stylesheet keys off; the row carries no state itself. */`,
  `${T}${T}const LIVE_ATTRIBUTE = "data-cinnabar-live";`,
  `${T}${T}const inject = ["theme", "slots", "sessions"];`,
  '',
  `${T}${T}/** Read the switch. A fresh install starts with 朱砂 on. */`,
  `${T}${T}function readEnabled() {`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}const stored = globalThis.localStorage?.getItem(STORAGE_KEY);`,
  `${T}${T}${T}${T}return stored !== "false";`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}return true;`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}function writeEnabled(on) {`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}globalThis.localStorage?.setItem(STORAGE_KEY, on ? "true" : "false");`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}/* private mode or a blocked store: the switch still applies this session */`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}/** Read the entrance switch. A fresh install plays it once. */`,
  `${T}${T}function readMotion() {`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}return globalThis.localStorage?.getItem(MOTION_KEY) !== "false";`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}return true;`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}function writeMotion(on) {`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}globalThis.localStorage?.setItem(MOTION_KEY, on ? "true" : "false");`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}/* the switch still applies to this session */`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The optional picture.`,
  `${T}${T} *`,
  `${T}${T} * It used to be a console-only setting: assign a global, reload. That is fine`,
  `${T}${T} * for a developer and useless for anyone else, so the settings row now owns it.`,
  `${T}${T} * The global still wins when it is set, because it is the escape hatch that`,
  `${T}${T} * survives a reload without touching storage.`,
  `${T}${T} */`,
  `${T}${T}const BACKGROUND_SCHEMES = ["http:", "https:", "data:", "file:"];`,
  '',
  `${T}${T}/** Only the schemes a stylesheet can safely paint; anything else is refused. */`,
  `${T}${T}function isBackgroundUrl(value) {`,
  `${T}${T}${T}if (typeof value !== "string" || value.length === 0) return false;`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}return BACKGROUND_SCHEMES.includes(new URL(value).protocol);`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}return false;`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}function readBackground() {`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}const stored = globalThis.localStorage?.getItem(BACKGROUND_KEY);`,
  `${T}${T}${T}${T}return isBackgroundUrl(stored) ? stored : "";`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}return "";`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}function writeBackground(url) {`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}if (url.length === 0) globalThis.localStorage?.removeItem(BACKGROUND_KEY);`,
  `${T}${T}${T}${T}else globalThis.localStorage?.setItem(BACKGROUND_KEY, url);`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}/* the picture still applies to this session */`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * Paint or retract the picture. The wash and the blur live in the stylesheet`,
  `${T}${T} * keyed off BG_ATTRIBUTE, so this only has to flip one attribute and two`,
  `${T}${T} * custom properties — the readable result is the same as on first load.`,
  `${T}${T} */`,
  `${T}${T}function applyBackgroundImage(url) {`,
  `${T}${T}${T}if (typeof document === "undefined") return;`,
  `${T}${T}${T}const body = document.body;`,
  `${T}${T}${T}if (!isBackgroundUrl(url)) {`,
  `${T}${T}${T}${T}body.removeAttribute(BG_ATTRIBUTE);`,
  `${T}${T}${T}${T}body.style.removeProperty("--cinnabar-bg-image");`,
  `${T}${T}${T}${T}body.style.removeProperty("--cinnabar-bg-blur");`,
  `${T}${T}${T}${T}return;`,
  `${T}${T}${T}}`,
  `${T}${T}${T}body.setAttribute(BG_ATTRIBUTE, "");`,
  `${T}${T}${T}body.style.setProperty("--cinnabar-bg-image", "url(" + JSON.stringify(url) + ")");`,
  `${T}${T}${T}body.style.setProperty("--cinnabar-bg-blur", BACKGROUND.blurPx + "px");`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * Carry the old package's state over, once. Its on/off switch moves to`,
  `${T}${T} * STORAGE_KEY; its pre-0.4 choice stored a theme id, so "inkstone-dark" also`,
  `${T}${T} * writes the built-in dark preference — that is the selection the user made,`,
  `${T}${T} * and the settings document is where it belongs.`,
  `${T}${T} * @param ctx - client cordis context.`,
  `${T}${T} */`,
  `${T}${T}function adoptLegacyChoice(ctx) {`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}const store = globalThis.localStorage;`,
  `${T}${T}${T}${T}if (!store) return;`,
  `${T}${T}${T}${T}const oldEnabled = store.getItem(LEGACY_ENABLED_KEY);`,
  `${T}${T}${T}${T}if (oldEnabled !== null) {`,
  `${T}${T}${T}${T}${T}if (store.getItem(STORAGE_KEY) === null) store.setItem(STORAGE_KEY, oldEnabled);`,
  `${T}${T}${T}${T}${T}store.removeItem(LEGACY_ENABLED_KEY);`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}${T}if (store.getItem(STORAGE_KEY) !== null) return;`,
  `${T}${T}${T}${T}const legacy = store.getItem(LEGACY_KEY);`,
  `${T}${T}${T}${T}if (legacy === null) return;`,
  `${T}${T}${T}${T}store.setItem(STORAGE_KEY, legacy === "original" ? "false" : "true");`,
  `${T}${T}${T}${T}store.removeItem(LEGACY_KEY);`,
  `${T}${T}${T}${T}if (legacy === "inkstone-dark") chooseScheme(ctx, "dark");`,
  `${T}${T}${T}${T}else if (legacy === "inkstone-light") chooseScheme(ctx, "light");`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}/* a blocked store leaves DSH's own preference alone */`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * Install or retract the palette layer.`,
  `${T}${T} *`,
  `${T}${T} * A layer, not a theme id: only light/dark/system are preferences the settings`,
  `${T}${T} * document persists. A third-party id selected at boot is reverted as soon as`,
  `${T}${T} * ThemeRuntime.adopt() reads the stored preference — which is exactly why the`,
  `${T}${T} * dark scheme used to need re-picking on every launch. The layer rides on the`,
  `${T}${T} * built-in preference instead, and nothing can revert it.`,
  `${T}${T} * @param ctx - client cordis context.`,
  `${T}${T} * @param on - whether 朱砂 paints the active palette.`,
  `${T}${T} */`,
  `${T}${T}let paletteLayer = null;`,
  `${T}${T}function applyPalette(ctx, on) {`,
  `${T}${T}${T}if (on) {`,
  `${T}${T}${T}${T}if (paletteLayer !== null) return;`,
  `${T}${T}${T}${T}if (typeof ctx.theme?.overrideTokens !== "function") {`,
  `${T}${T}${T}${T}${T}console.warn("[cinnabar] theme service has no overrideTokens() — palette not applied (needs dsh-client-ui-theme >= 0.2)");`,
  `${T}${T}${T}${T}${T}return;`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}${T}paletteLayer = ctx.theme.overrideTokens(SOURCE, PALETTE);`,
  `${T}${T}${T}${T}return;`,
  `${T}${T}${T}}`,
  `${T}${T}${T}if (paletteLayer === null) return;`,
  `${T}${T}${T}const dispose = paletteLayer;`,
  `${T}${T}${T}paletteLayer = null;`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}dispose();`,
  `${T}${T}${T}} catch (error) {`,
  `${T}${T}${T}${T}console.warn("[cinnabar] could not retract the palette layer:", error);`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}/** The preference the chips mirror; "system" is a preference, not a resolution. */`,
  `${T}${T}function readPreference(ctx) {`,
  `${T}${T}${T}const preference = typeof ctx.theme?.getTheme === "function" ? ctx.theme.getTheme().preference : ctx.theme?.snapshot?.preference;`,
  `${T}${T}${T}return preference === "light" || preference === "dark" ? preference : "system";`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * Choose the colour scheme. This writes DSH's own preference: the settings`,
  `${T}${T} * document persists it, the Appearance row above shows it, and the palette`,
  `${T}${T} * layer follows it. There is no separate 朱砂 scheme to remember.`,
  `${T}${T} * @param ctx - client cordis context.`,
  `${T}${T} * @param id - "light" or "dark".`,
  `${T}${T} */`,
  `${T}${T}function chooseScheme(ctx, id) {`,
  `${T}${T}${T}if (id !== "light" && id !== "dark") return;`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}if (typeof ctx.theme?.setTheme === "function") ctx.theme.setTheme(id);`,
  `${T}${T}${T}} catch (error) {`,
  `${T}${T}${T}${T}console.warn("[cinnabar] could not switch scheme:", error);`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The settings row: on/off plus the two scheme chips. Written with`,
  `${T}${T} * createElement rather than JSX so the bundle still needs no build step, and it`,
  `${T}${T} * follows the same slot contract as DSH's own rows.`,
  `${T}${T} * @param ctx - client cordis context.`,
  `${T}${T} */`,
  `${T}${T}function applySettingsRow(ctx) {`,
  `${T}${T}${T}if (typeof ctx.slots?.inject !== "function" || typeof ctx.slots.register !== "function") {`,
  `${T}${T}${T}${T}console.warn("[cinnabar] slots service unavailable — settings row not registered");`,
  `${T}${T}${T}${T}return;`,
  `${T}${T}${T}}`,
  '',
  `${T}${T}${T}const react = require("react");`,
  `${T}${T}${T}const h = react.createElement;`,
  '',
  `${T}${T}${T}function CinnabarRow(props) {`,
  `${T}${T}${T}${T}const state = props.useStore((s) => s);`,
  `${T}${T}${T}${T}const on = state.enabled;`,
  `${T}${T}${T}${T}const scheme = state.preference;`,
  `${T}${T}${T}${T}const motion = state.motion;`,
  `${T}${T}${T}${T}const background = state.background;`,
  `${T}${T}${T}${T}// The field is local state on purpose: typing must not repaint the page,`,
  `${T}${T}${T}${T}// only "应用" does.`,
  `${T}${T}${T}${T}const [draft, setDraft] = react.useState(background);`,
  `${T}${T}${T}${T}return h("div", { style: ROW_STYLE },`,
  `${T}${T}${T}${T}${T}h("div", { style: HEAD_STYLE },`,
  `${T}${T}${T}${T}${T}${T}h("div", null,`,
  `${T}${T}${T}${T}${T}${T}${T}h("div", { style: TITLE_STYLE }, h("span", { "aria-hidden": true, style: SEAL_STYLE }), "朱砂 · 主题"),`,
  `${T}${T}${T}${T}${T}${T}${T}h("div", { style: HINT_STYLE }, on`,
  `${T}${T}${T}${T}${T}${T}${T}${T}? scheme === "system" ? "已启用「朱砂」· 深浅跟随系统" : "已启用「" + SCHEME_LABELS[scheme] + "」"`,
  `${T}${T}${T}${T}${T}${T}${T}${T}: "已关闭，使用 DSH 自带外观"),`,
  `${T}${T}${T}${T}${T}${T}),`,
  `${T}${T}${T}${T}${T}${T}// The switch. Off retracts the token layer and the stylesheet, so the`,
  `${T}${T}${T}${T}${T}${T}// built-in appearance comes back untouched.`,
  `${T}${T}${T}${T}${T}${T}h("button", {`,
  `${T}${T}${T}${T}${T}${T}${T}type: "button",`,
  `${T}${T}${T}${T}${T}${T}${T}role: "switch",`,
  `${T}${T}${T}${T}${T}${T}${T}"aria-checked": on,`,
  `${T}${T}${T}${T}${T}${T}${T}"aria-label": "启用朱砂主题",`,
  `${T}${T}${T}${T}${T}${T}${T}onClick: () => props.setEnabled(!on),`,
  `${T}${T}${T}${T}${T}${T}${T}style: switchStyle(on),`,
  `${T}${T}${T}${T}${T}${T}}, h("span", { style: knobStyle(on) })),`,
  `${T}${T}${T}${T}${T}),`,
  `${T}${T}${T}${T}${T}// Scheme chips. They write the built-in preference, which is the one the`,
  `${T}${T}${T}${T}${T}// settings document keeps — that is why the choice survives a restart.`,
  `${T}${T}${T}${T}${T}on && h("div", { style: SCHEME_STYLE },`,
  `${T}${T}${T}${T}${T}${T}["light", "dark"].map((id) => h(`,
  `${T}${T}${T}${T}${T}${T}${T}"button",`,
  `${T}${T}${T}${T}${T}${T}${T}{`,
  `${T}${T}${T}${T}${T}${T}${T}${T}key: id,`,
  `${T}${T}${T}${T}${T}${T}${T}${T}type: "button",`,
  `${T}${T}${T}${T}${T}${T}${T}${T}"aria-pressed": scheme === id,`,
  `${T}${T}${T}${T}${T}${T}${T}${T}onClick: () => props.setScheme(id),`,
  `${T}${T}${T}${T}${T}${T}${T}${T}style: chipStyle(scheme === id),`,
  `${T}${T}${T}${T}${T}${T}${T}},`,
  `${T}${T}${T}${T}${T}${T}${T}${T}SCHEME_LABELS[id],`,
  `${T}${T}${T}${T}${T}${T}${T})),`,
  `${T}${T}${T}${T}${T}),`,
  `${T}${T}${T}${T}// The curtain is a separate choice from the palette: some people want the`,
  `${T}${T}${T}${T}// colours but not a second of coverage on every launch. Turning it on plays`,
  `${T}${T}${T}${T}// it once, so the switch is not blind.`,
  `${T}${T}${T}${T}on && h("div", { style: DIVIDER_STYLE }),`,
  `${T}${T}${T}${T}on && h("div", { style: SUB_ROW_STYLE },`,
  `${T}${T}${T}${T}${T}h("div", null,`,
  `${T}${T}${T}${T}${T}${T}h("div", { style: SUBTITLE_STYLE }, "启动动画"),`,
  `${T}${T}${T}${T}${T}${T}h("div", { style: HINT_STYLE }, motion ? "每次打开客户端，水墨晕开一次" : "已关闭，打开直接进入界面"),`,
  `${T}${T}${T}${T}${T}),`,
  `${T}${T}${T}${T}${T}h("button", {`,
  `${T}${T}${T}${T}${T}${T}type: "button",`,
  `${T}${T}${T}${T}${T}${T}role: "switch",`,
  `${T}${T}${T}${T}${T}${T}"aria-checked": motion,`,
  `${T}${T}${T}${T}${T}${T}"aria-label": "启用启动动画",`,
  `${T}${T}${T}${T}${T}${T}onClick: () => props.setMotion(!motion),`,
  `${T}${T}${T}${T}${T}${T}style: switchStyle(motion),`,
  `${T}${T}${T}${T}${T}}, h("span", { style: knobStyle(motion) })),`,
  `${T}${T}${T}${T}),`,
  `${T}${T}${T}${T}// The picture. Deliberately last: it is the one setting that asks the user`,
  `${T}${T}${T}${T}// to bring something (a URL), so it should not sit between the switch and`,
  `${T}${T}${T}${T}// the colour chips.`,
  `${T}${T}${T}${T}on && h("div", { style: DIVIDER_STYLE }),`,
  `${T}${T}${T}${T}on && h("div", { style: BG_BLOCK_STYLE },`,
  `${T}${T}${T}${T}${T}h("div", { style: SUBTITLE_STYLE }, "背景图"),`,
  `${T}${T}${T}${T}${T}h("div", { style: HINT_STYLE }, background.length > 0`,
  `${T}${T}${T}${T}${T}${T}? "已启用，图片铺在会话后面，上面盖一层同色遮罩"`,
  `${T}${T}${T}${T}${T}${T}: "留空就是纯色纸面；填 http(s) / file / data URI 后点应用"),`,
  `${T}${T}${T}${T}${T}h("div", { style: BG_CONTROLS_STYLE },`,
  `${T}${T}${T}${T}${T}${T}h("input", {`,
  `${T}${T}${T}${T}${T}${T}${T}type: "text",`,
  `${T}${T}${T}${T}${T}${T}${T}value: draft,`,
  `${T}${T}${T}${T}${T}${T}${T}placeholder: "https://… 或 data:image/…",`,
  `${T}${T}${T}${T}${T}${T}${T}"aria-label": "背景图地址",`,
  `${T}${T}${T}${T}${T}${T}${T}onChange: (event) => setDraft(event.target.value),`,
  `${T}${T}${T}${T}${T}${T}${T}style: BG_INPUT_STYLE,`,
  `${T}${T}${T}${T}${T}${T}}),`,
  `${T}${T}${T}${T}${T}${T}h("button", {`,
  `${T}${T}${T}${T}${T}${T}${T}type: "button",`,
  `${T}${T}${T}${T}${T}${T}${T}onClick: () => props.setBackground(draft),`,
  `${T}${T}${T}${T}${T}${T}${T}style: chipStyle(false),`,
  `${T}${T}${T}${T}${T}${T}}, "应用"),`,
  `${T}${T}${T}${T}${T}${T}h("button", {`,
  `${T}${T}${T}${T}${T}${T}${T}type: "button",`,
  `${T}${T}${T}${T}${T}${T}${T}onClick: () => {`,
  `${T}${T}${T}${T}${T}${T}${T}${T}setDraft("");`,
  `${T}${T}${T}${T}${T}${T}${T}${T}props.setBackground("");`,
  `${T}${T}${T}${T}${T}${T}${T}},`,
  `${T}${T}${T}${T}${T}${T}${T}style: chipStyle(false),`,
  `${T}${T}${T}${T}${T}${T}}, "清除"),`,
  `${T}${T}${T}${T}${T}),`,
  `${T}${T}${T}${T}),`,
  `${T}${T}${T}${T});`,
  `${T}${T}${T}}`,
  '',
  `${T}${T}${T}// One store for the row: whether 朱砂 is on, the live preference, and the`,
  `${T}${T}${T}// entrance switch (its own key, because it is its own choice).`,
  `${T}${T}${T}let enabled = readEnabled();`,
  `${T}${T}${T}let motion = readMotion();`,
  `${T}${T}${T}let background = readBackground();`,
  `${T}${T}${T}const listeners = new Set();`,
  `${T}${T}${T}const notify = () => {`,
  `${T}${T}${T}${T}for (const fn of listeners) fn();`,
  `${T}${T}${T}};`,
  '',
  `${T}${T}${T}// Re-render when the scheme changes anywhere: the chips mirror DSH's own`,
  `${T}${T}${T}// preference, so the Appearance row above moves them too.`,
  `${T}${T}${T}if (typeof ctx.on === "function") ctx.effect(() => ctx.on("theme/change", notify), SOURCE + ": row subscription");`,
  '',
  `${T}${T}${T}const useStore = (selector) => {`,
  `${T}${T}${T}${T}const [, force] = react.useReducer((n) => n + 1, 0);`,
  `${T}${T}${T}${T}react.useEffect(() => {`,
  `${T}${T}${T}${T}${T}listeners.add(force);`,
  `${T}${T}${T}${T}${T}return () => listeners.delete(force);`,
  `${T}${T}${T}${T}}, []);`,
  `${T}${T}${T}${T}return selector({ enabled, preference: readPreference(ctx), motion, background });`,
  `${T}${T}${T}};`,
  '',
  `${T}${T}${T}const setEnabled = (next) => {`,
  `${T}${T}${T}${T}if (next === enabled) return;`,
  `${T}${T}${T}${T}enabled = next;`,
  `${T}${T}${T}${T}writeEnabled(next);`,
  `${T}${T}${T}${T}applyPalette(ctx, next);`,
  `${T}${T}${T}${T}setStyleEnabled(next);`,
  `${T}${T}${T}${T}notify();`,
  `${T}${T}${T}};`,
  '',
  `${T}${T}${T}const setScheme = (id) => chooseScheme(ctx, id);`,
  '',
  `${T}${T}${T}const setMotion = (next) => {`,
  `${T}${T}${T}${T}if (next === motion) return;`,
  `${T}${T}${T}${T}motion = next;`,
  `${T}${T}${T}${T}writeMotion(next);`,
  `${T}${T}${T}${T}// Turning it on shows it once; the switch is otherwise a promise with no`,
  `${T}${T}${T}${T}// visible effect until the next launch.`,
  `${T}${T}${T}${T}if (next) playBoot(ctx, true);`,
  `${T}${T}${T}${T}notify();`,
  `${T}${T}${T}};`,
  '',
  `${T}${T}${T}const setBackground = (url) => {`,
  `${T}${T}${T}${T}const next = typeof url === "string" ? url.trim() : "";`,
  `${T}${T}${T}${T}if (next.length > 0 && !isBackgroundUrl(next)) {`,
  `${T}${T}${T}${T}${T}console.warn("[cinnabar] 背景图只接受 http(s) / file / data URI，已忽略: " + next.slice(0, 64));`,
  `${T}${T}${T}${T}${T}return;`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}${T}background = next;`,
  `${T}${T}${T}${T}writeBackground(next);`,
  `${T}${T}${T}${T}applyBackgroundImage(next);`,
  `${T}${T}${T}${T}notify();`,
  `${T}${T}${T}};`,
  '',
  `${T}${T}${T}ctx.slots.inject("settings.general.item", () => ctx.slots.register({`,
  `${T}${T}${T}${T}name: "settings.general.item",`,
  `${T}${T}${T}${T}id: "cinnabar-theme",`,
  `${T}${T}${T}${T}// 13 sits between font-size (11) and transcript-view (12)... which is taken;`,
  `${T}${T}${T}${T}// 13 keeps us next to the other appearance rows without colliding.`,
  `${T}${T}${T}${T}order: 13,`,
  `${T}${T}${T}${T}inject: () => ({ useStore, setEnabled, setScheme, setMotion, setBackground }),`,
  `${T}${T}${T}}, CinnabarRow));`,
  `${T}${T}}`,
  '',
  `${T}${T}const ROW_STYLE = { display: "flex", flexDirection: "column", gap: "8px" };`,
  `${T}${T}const HEAD_STYLE = {`,
  `${T}${T}${T}display: "flex",`,
  `${T}${T}${T}alignItems: "center",`,
  `${T}${T}${T}justifyContent: "space-between",`,
  `${T}${T}${T}gap: "12px",`,
  `${T}${T}};`,
  `${T}${T}const TITLE_STYLE = { display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: "500" };`,
  `${T}${T}const SEAL_STYLE = { flex: "none", width: "12px", height: "12px", borderRadius: "2px", background: "var(--dsw-alias-state-business-primary)", boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.55)" };`,
  `${T}${T}const HINT_STYLE = { fontSize: "12px", opacity: 0.6, marginTop: "2px" };`,
  `${T}${T}const SCHEME_STYLE = { display: "flex", gap: "6px" };`,
  `${T}${T}const SUB_ROW_STYLE = {`,
  `${T}${T}${T}display: "flex",`,
  `${T}${T}${T}alignItems: "center",`,
  `${T}${T}${T}justifyContent: "space-between",`,
  `${T}${T}${T}gap: "12px",`,
  `${T}${T}};`,
  `${T}${T}const SUBTITLE_STYLE = { fontSize: "13px", fontWeight: "500" };`,
  `${T}${T}const DIVIDER_STYLE = { height: "1px", background: "var(--dsw-alias-border-l1)" };`,
  '',
  `${T}${T}/** The picture row: label above, then a field and two buttons. */`,
  `${T}${T}const BG_BLOCK_STYLE = { display: "flex", flexDirection: "column", gap: "6px" };`,
  `${T}${T}const BG_CONTROLS_STYLE = { display: "flex", alignItems: "center", gap: "8px" };`,
  `${T}${T}const BG_INPUT_STYLE = {`,
  `${T}${T}${T}flex: 1,`,
  `${T}${T}${T}minWidth: 0,`,
  `${T}${T}${T}fontSize: "12px",`,
  `${T}${T}${T}padding: "5px 8px",`,
  `${T}${T}${T}borderRadius: "var(--dsw-radius-xs, 4px)",`,
  `${T}${T}${T}border: "1px solid var(--dsw-alias-border-l1)",`,
  `${T}${T}${T}background: "var(--dsw-alias-bg-layer-1)",`,
  `${T}${T}${T}color: "var(--dsw-alias-label-primary)",`,
  `${T}${T}${T}outline: "none",`,
  `${T}${T}};`,
  '',
  `${T}${T}/** The switch track. Colours come from tokens so it follows either palette. */`,
  `${T}${T}const switchStyle = (on) => ({`,
  `${T}${T}${T}position: "relative",`,
  `${T}${T}${T}flex: "none",`,
  `${T}${T}${T}width: "36px",`,
  `${T}${T}${T}height: "20px",`,
  `${T}${T}${T}padding: 0,`,
  `${T}${T}${T}border: "none",`,
  `${T}${T}${T}borderRadius: "999px",`,
  `${T}${T}${T}cursor: "pointer",`,
  `${T}${T}${T}background: on ? "var(--dsw-alias-brand-primary)" : "var(--dsw-alias-bg-layer-3)",`,
  `${T}${T}${T}transition: "background .15s",`,
  `${T}${T}});`,
  '',
  `${T}${T}/** The knob. */`,
  `${T}${T}const knobStyle = (on) => ({`,
  `${T}${T}${T}position: "absolute",`,
  `${T}${T}${T}top: "2px",`,
  `${T}${T}${T}left: on ? "18px" : "2px",`,
  `${T}${T}${T}width: "16px",`,
  `${T}${T}${T}height: "16px",`,
  `${T}${T}${T}borderRadius: "999px",`,
  `${T}${T}${T}background: on ? "var(--dsw-alias-label-primary-foreground)" : "var(--dsw-alias-label-tertiary)",`,
  `${T}${T}${T}transition: "left .15s",`,
  `${T}${T}});`,
  '',
  `${T}${T}/** A scheme chip: light / dark. */`,
  `${T}${T}const chipStyle = (active) => ({`,
  `${T}${T}${T}font: "inherit",`,
  `${T}${T}${T}fontSize: "12px",`,
  `${T}${T}${T}padding: "3px 10px",`,
  `${T}${T}${T}borderRadius: "999px",`,
  `${T}${T}${T}cursor: "pointer",`,
  `${T}${T}${T}border: "1px solid " + (active ? "var(--dsw-alias-brand-primary)" : "var(--dsw-alias-border-l2)"),`,
  `${T}${T}${T}background: active ? "var(--dsw-alias-bg-layer-3)" : "transparent",`,
  `${T}${T}${T}color: "var(--dsw-alias-label-primary)",`,
  `${T}${T}});`,
  '',
  `${T}${T}/** The one <style> this plugin owns; disabled (not removed) while 朱砂 is off. */`,
  `${T}${T}let styleElement = null;`,
  '',
  `${T}${T}function setStyleEnabled(on) {`,
  `${T}${T}${T}if (styleElement !== null) styleElement.disabled = !on;`,
  `${T}${T}}`,
  '',
  `${T}${T}function applyStyleLayer(ctx, background) {`,
  `${T}${T}${T}if (typeof document === "undefined") return;`,
  `${T}${T}${T}// One stylesheet for the motion layer, the glass material, the live-session`,
  `${T}${T}${T}// accent and the optional picture: they share the same <style> so a single`,
  `${T}${T}${T}// cleanup path retracts all of them.`,
  `${T}${T}${T}const style = document.createElement("style");`,
  `${T}${T}${T}style.dataset.plugin = SOURCE;`,
  `${T}${T}${T}style.textContent = MOTION_VARIABLES + MOTION_CSS + GLASS_CSS + RUNNING_CSS + PROSE_VARIABLES + PROSE_CSS + PAPER_VARIABLES + PAPER_CSS + DETAILS_CSS + ACCESS_VARIABLES + ACCESS_CSS;`,
  `${T}${T}${T}style.disabled = !readEnabled();`,
  `${T}${T}${T}document.head.appendChild(style);`,
  `${T}${T}${T}styleElement = style;`,
  '',
  `${T}${T}${T}applyBackgroundImage(background !== undefined && background !== null ? background.url : "");`,
  `${T}${T}${T}// ctx.effect runs its body now and disposes what it returns, so the cleanup`,
  `${T}${T}${T}// has to be the returned function. Written as a bare body it removed the`,
  `${T}${T}${T}// stylesheet the instant it was appended.`,
  `${T}${T}${T}ctx.effect(() => () => {`,
  `${T}${T}${T}${T}style.remove();`,
  `${T}${T}${T}${T}styleElement = null;`,
  `${T}${T}${T}${T}if (typeof document !== "undefined") applyBackgroundImage("");`,
  `${T}${T}${T}}, SOURCE + ": style layer");`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The first-load curtain.`,
  `${T}${T} *`,
  `${T}${T} * This bundle runs after DSH has started painting, so it cannot be a splash`,
  `${T}${T} * screen: it is a short veil over the shell, painted with the reading surface`,
  `${T}${T} * (never a white flash in dark mode), the official whale mark and a warm ink`,
  `${T}${T} * bloom. The mark is a separate fixed layer above the paper so its own fade is`,
  `${T}${T} * not doubled by the paper's; it surfaces, holds, then spreads into the page.`,
  `${T}${T} * It takes no pointer events, and it is removed on animationend OR by a`,
  `${T}${T} * timeout — a hidden tab can throttle the animation and never deliver the`,
  `${T}${T} * event, and a curtain that stayed up would be worse than no animation.`,
  `${T}${T} *`,
  `${T}${T} * Plays once per page load: bootPlayed is module state, so a theme switch or`,
  `${T}${T} * a re-render cannot replay it. Turning the switch on in settings replays it`,
  `${T}${T} * on purpose, as a preview.`,
  `${T}${T} * @param ctx - client cordis context.`,
  `${T}${T} * @param force - replay even though this page already played it.`,
  `${T}${T} */`,
  `${T}${T}let bootPlayed = false;`,
  `${T}${T}let bootTimer = null;`,
  `${T}${T}let bootNodes = null;`,
  '',
  `${T}${T}function playBoot(ctx, force) {`,
  `${T}${T}${T}const doc = globalThis.document;`,
  `${T}${T}${T}if (!doc || !doc.body || typeof doc.createElement !== "function") return;`,
  `${T}${T}${T}if (!force && bootPlayed) return;`,
  `${T}${T}${T}if (!readEnabled() || !readMotion()) return;`,
  `${T}${T}${T}// Reduced motion means the user asked the interface to hold still.`,
  `${T}${T}${T}if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true) return;`,
  `${T}${T}${T}bootPlayed = true;`,
  `${T}${T}${T}if (bootNodes !== null) return;`,
  '',
  `${T}${T}${T}const veil = doc.createElement("div");`,
  `${T}${T}${T}veil.className = BOOT_CLASS;`,
  `${T}${T}${T}veil.setAttribute("aria-hidden", "true");`,
  '',
  `${T}${T}${T}const mark = doc.createElement("div");`,
  `${T}${T}${T}mark.className = BOOT_CLASS + "-mark";`,
  `${T}${T}${T}mark.setAttribute("aria-hidden", "true");`,
  `${T}${T}${T}const svg = doc.createElementNS(SVG_NS, "svg");`,
  `${T}${T}${T}svg.setAttribute("viewBox", WHALE_VIEWBOX);`,
  `${T}${T}${T}svg.setAttribute("focusable", "false");`,
  `${T}${T}${T}const shape = doc.createElementNS(SVG_NS, "path");`,
  `${T}${T}${T}shape.setAttribute("d", WHALE_PATH);`,
  `${T}${T}${T}shape.setAttribute("fill", "currentColor");`,
  `${T}${T}${T}svg.appendChild(shape);`,
  `${T}${T}${T}mark.appendChild(svg);`,
  '',
  `${T}${T}${T}doc.body.appendChild(veil);`,
  `${T}${T}${T}doc.body.appendChild(mark);`,
  `${T}${T}${T}bootNodes = [veil, mark];`,
  '',
  `${T}${T}${T}const drop = () => {`,
  `${T}${T}${T}${T}if (bootTimer !== null) {`,
  `${T}${T}${T}${T}${T}globalThis.clearTimeout(bootTimer);`,
  `${T}${T}${T}${T}${T}bootTimer = null;`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}${T}if (bootNodes !== null) {`,
  `${T}${T}${T}${T}${T}for (const node of bootNodes) node.remove?.();`,
  `${T}${T}${T}${T}${T}bootNodes = null;`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}};`,
  `${T}${T}${T}veil.addEventListener?.("animationend", (event) => {`,
  `${T}${T}${T}${T}if (event?.target === veil) drop();`,
  `${T}${T}${T}});`,
  `${T}${T}${T}// Fallback for a throttled tab that may never deliver animationend.`,
  `${T}${T}${T}bootTimer = globalThis.setTimeout(drop, BOOT_FALLBACK_MS);`,
  `${T}${T}${T}ctx.effect(() => () => drop(), SOURCE + ": boot entrance");`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * Crossfade one theme switch.`,
  `${T}${T} *`,
  `${T}${T} * Preferred path: the View Transitions API snapshots the page and dissolves`,
  `${T}${T} * it on the compositor. Per-element transitions were the first attempt and`,
  `${T}${T} * dropped frames on a long session — hundreds of elements animating`,
  `${T}${T} * box-shadow/transform at once is exactly the wrong bill to pay for a colour`,
  `${T}${T} * swap.`,
  `${T}${T} *`,
  `${T}${T} * Fallback (no View Transitions): arm FADE_ATTRIBUTE, flush styles, write,`,
  `${T}${T} * then disarm. The flush matters because the layout presenter applies every`,
  `${T}${T} * token synchronously inside setTheme(); a class added in a theme/change`,
  `${T}${T} * listener would land in the same style calculation as the new values and`,
  `${T}${T} * the browser would just snap.`,
  `${T}${T} * @param run - the preference write.`,
  `${T}${T} */`,
  `${T}${T}let fadeTimer = null;`,
  `${T}${T}function withThemeFade(run) {`,
  `${T}${T}${T}const doc = globalThis.document;`,
  `${T}${T}${T}const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;`,
  `${T}${T}${T}if (!doc || reduced) { run(); return; }`,
  `${T}${T}${T}if (typeof doc.startViewTransition === "function") {`,
  `${T}${T}${T}${T}let invoked = false;`,
  `${T}${T}${T}${T}// The UA crossfade is translucent at its midpoint, so the overlay needs an`,
  `${T}${T}${T}${T}// opaque surface behind it. Use the CURRENT (outgoing) surface and set it`,
  `${T}${T}${T}${T}// before the transition exists: if the overlay paints ahead of the`,
  `${T}${T}${T}${T}// snapshots, it matches the page it covers instead of flashing the incoming`,
  `${T}${T}${T}${T}// theme. A new-theme fill here showed up as a one-frame white/black flash.`,
  `${T}${T}${T}${T}const background = globalThis.getComputedStyle?.(doc.body)?.backgroundColor;`,
  `${T}${T}${T}${T}if (background) doc.documentElement.style.setProperty(VT_BACKGROUND, background);`,
  `${T}${T}${T}${T}try {`,
  `${T}${T}${T}${T}${T}const transition = doc.startViewTransition(() => {`,
  `${T}${T}${T}${T}${T}${T}invoked = true;`,
  `${T}${T}${T}${T}${T}${T}// Snap colours to their final values before the new snapshot. A`,
  `${T}${T}${T}${T}${T}${T}// running colour transition is captured at its START value, and the`,
  `${T}${T}${T}${T}${T}${T}// element then "changes a beat late" when the live DOM returns.`,
  `${T}${T}${T}${T}${T}${T}doc.body?.setAttribute(FREEZE_ATTRIBUTE, "");`,
  `${T}${T}${T}${T}${T}${T}run();`,
  `${T}${T}${T}${T}${T}});`,
  `${T}${T}${T}${T}${T}const release = () => doc.body?.removeAttribute(FREEZE_ATTRIBUTE);`,
  `${T}${T}${T}${T}${T}if (transition?.finished?.then) transition.finished.then(release, release);`,
  `${T}${T}${T}${T}${T}globalThis.setTimeout(release, FADE_MS + 320);`,
  `${T}${T}${T}${T}${T}return;`,
  `${T}${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}${T}/* a refused transition must not swallow the switch */`,
  `${T}${T}${T}${T}${T}if (invoked) return;`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}}`,
  `${T}${T}${T}if (!doc.body || !doc.documentElement) { run(); return; }`,
  `${T}${T}${T}const body = doc.body;`,
  `${T}${T}${T}body.setAttribute(FADE_ATTRIBUTE, "");`,
  `${T}${T}${T}void doc.documentElement.offsetHeight;`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}run();`,
  `${T}${T}${T}} finally {`,
  `${T}${T}${T}${T}if (fadeTimer !== null) globalThis.clearTimeout(fadeTimer);`,
  `${T}${T}${T}${T}fadeTimer = globalThis.setTimeout(() => {`,
  `${T}${T}${T}${T}${T}body.removeAttribute(FADE_ATTRIBUTE);`,
  `${T}${T}${T}${T}${T}fadeTimer = null;`,
  `${T}${T}${T}${T}}, FADE_MS + 60);`,
  `${T}${T}${T}}`,
  `${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * Patch the one preference entry point so both settings rows fade. The`,
  `${T}${T} * wrapper is removed again on dispose, and a host that made the method`,
  `${T}${T} * non-writable simply keeps the stock switch.`,
  `${T}${T} * @param ctx - client cordis context.`,
  `${T}${T} */`,
  `${T}${T}function installThemeFade(ctx) {`,
  `${T}${T}${T}const theme = ctx.theme;`,
  `${T}${T}${T}if (!theme || typeof theme.setTheme !== "function") return;`,
  `${T}${T}${T}const original = theme.setTheme;`,
  `${T}${T}${T}const own = Object.getOwnPropertyDescriptor(theme, "setTheme");`,
  `${T}${T}${T}const patched = (id) => withThemeFade(() => original.call(theme, id));`,
  `${T}${T}${T}try {`,
  `${T}${T}${T}${T}theme.setTheme = patched;`,
  `${T}${T}${T}} catch {`,
  `${T}${T}${T}${T}return;`,
  `${T}${T}${T}}`,
  `${T}${T}${T}ctx.effect(() => () => {`,
  `${T}${T}${T}${T}if (fadeTimer !== null) { globalThis.clearTimeout(fadeTimer); fadeTimer = null; }`,
  `${T}${T}${T}${T}globalThis.document?.body?.removeAttribute(FADE_ATTRIBUTE);`,
  `${T}${T}${T}${T}globalThis.document?.body?.removeAttribute(FREEZE_ATTRIBUTE);`,
  `${T}${T}${T}${T}globalThis.document?.documentElement?.style?.removeProperty(VT_BACKGROUND);`,
  `${T}${T}${T}${T}try {`,
  `${T}${T}${T}${T}${T}const current = Object.getOwnPropertyDescriptor(theme, "setTheme");`,
  `${T}${T}${T}${T}${T}if (current?.value !== patched) return;`,
  `${T}${T}${T}${T}${T}if (own) Object.defineProperty(theme, "setTheme", own);`,
  `${T}${T}${T}${T}${T}else delete theme.setTheme;`,
  `${T}${T}${T}${T}} catch { /* a replaced service keeps the host method */ }`,
  `${T}${T}${T}}, SOURCE + ": theme fade");`,
  `${T}${T}}`,
  '',
  `${T}${T}/**
${T}${T} * Run one step, and swallow its failure.
${T}${T} *
${T}${T} * A theme is a decoration: if the settings row cannot mount because a service
${T}${T} * changed shape, the rest of the app must still start. Each registration is
${T}${T} * boxed for that reason — an exception escaping apply() is attributed to the
${T}${T} * whole plugin and takes the session down with it.
${T}${T} * @param label - step name for the warning.
${T}${T} * @param fn - the step.
${T}${T} */
${T}${T}function step(label, fn) {
${T}${T}${T}try {
${T}${T}${T}${T}fn();
${T}${T}${T}} catch (error) {
${T}${T}${T}${T}console.warn("[cinnabar] " + label + " failed; continuing without it:", error);
${T}${T}${T}}
${T}${T}}`,
  '',
  `${T}${T}/**`,
  `${T}${T} * The live-session accent, data half.`,
  `${T}${T} *`,
  `${T}${T} * DSH renders the sidebar row without a state attribute, so this copies`,
  `${T}${T} * ctx.sessions.list's running flag onto the row DSH already marks with`,
  `${T}${T} * data-row-key="session:<id>"; the stylesheet does the rest. Repaints run on`,
  `${T}${T} * list changes and on the gestures that mount rows the list never sees`,
  `${T}${T} * (expanding a Workspace group renders rows that were not in the tree yet).`,
  `${T}${T} * The listeners are capture-phase and rAF-coalesced, so a burst of updates`,
  `${T}${T} * costs at most one scan per frame.`,
  `${T}${T} * @param ctx - client cordis context.`,
  `${T}${T} */`,
  `${T}${T}function applyLiveRows(ctx) {`,
  `${T}${T}${T}const doc = globalThis.document;`,
  `${T}${T}${T}if (!doc || typeof doc.querySelectorAll !== "function" || typeof doc.addEventListener !== "function") return;`,
  `${T}${T}${T}const list = ctx.sessions && ctx.sessions.list;`,
  `${T}${T}${T}if (!list || typeof list.getSnapshot !== "function") return;`,
  '',
  `${T}${T}${T}const paint = () => {`,
  `${T}${T}${T}${T}const snapshot = list.getSnapshot();`,
  `${T}${T}${T}${T}const byId = (snapshot && snapshot.byId) || {};`,
  `${T}${T}${T}${T}const rows = doc.querySelectorAll("[data-row-key^='session:']");`,
  `${T}${T}${T}${T}for (const row of rows) {`,
  `${T}${T}${T}${T}${T}const key = row.getAttribute("data-row-key") || "";`,
  `${T}${T}${T}${T}${T}const summary = key.startsWith("session:") ? byId[key.slice(8)] : undefined;`,
  `${T}${T}${T}${T}${T}if (summary !== undefined && summary.running === true) {`,
  `${T}${T}${T}${T}${T}${T}if (row.getAttribute(LIVE_ATTRIBUTE) !== "running") row.setAttribute(LIVE_ATTRIBUTE, "running");`,
  `${T}${T}${T}${T}${T}} else if (row.hasAttribute(LIVE_ATTRIBUTE)) {`,
  `${T}${T}${T}${T}${T}${T}row.removeAttribute(LIVE_ATTRIBUTE);`,
  `${T}${T}${T}${T}${T}}`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}};`,
  '',
  `${T}${T}${T}let frame = 0;`,
  `${T}${T}${T}const schedule = () => {`,
  `${T}${T}${T}${T}if (typeof globalThis.requestAnimationFrame !== "function") {`,
  `${T}${T}${T}${T}${T}paint();`,
  `${T}${T}${T}${T}${T}return;`,
  `${T}${T}${T}${T}}`,
  `${T}${T}${T}${T}if (frame !== 0) return;`,
  `${T}${T}${T}${T}frame = globalThis.requestAnimationFrame(() => {`,
  `${T}${T}${T}${T}${T}frame = 0;`,
  `${T}${T}${T}${T}${T}paint();`,
  `${T}${T}${T}${T}});`,
  `${T}${T}${T}};`,
  '',
  `${T}${T}${T}// A capture-phase listener sees the Workspace header's click and the row's`,
  `${T}${T}${T}// keyboard expansion alike; visibilitychange covers a tab that was hidden`,
  `${T}${T}${T}// while the state moved on.`,
  `${T}${T}${T}const gestures = ["click", "keydown", "focusin", "visibilitychange"];`,
  `${T}${T}${T}for (const name of gestures) doc.addEventListener(name, schedule, true);`,
  '',
  `${T}${T}${T}paint();`,
  `${T}${T}${T}const stop = typeof list.subscribe === "function" ? list.subscribe(schedule) : null;`,
  `${T}${T}${T}ctx.effect(() => () => {`,
  `${T}${T}${T}${T}if (typeof stop === "function") stop();`,
  `${T}${T}${T}${T}for (const name of gestures) doc.removeEventListener(name, schedule, true);`,
  `${T}${T}${T}${T}if (frame !== 0 && typeof globalThis.cancelAnimationFrame === "function") globalThis.cancelAnimationFrame(frame);`,
  `${T}${T}${T}${T}frame = 0;`,
  `${T}${T}${T}}, SOURCE + ": live rows");`,
  `${T}${T}}`,
  '',
  `${T}${T}function apply(ctx) {`,
  `${T}${T}${T}// Carry a pre-0.4 selection over before anything paints.`,
  `${T}${T}${T}step("adopt legacy choice", () => adoptLegacyChoice(ctx));`,
  `${T}${T}${T}// Install synchronously so the first frame already has the palette; the`,
  `${T}${T}${T}// effect owns the teardown only.`,
  `${T}${T}${T}step("palette layer", () => {`,
  `${T}${T}${T}${T}applyPalette(ctx, readEnabled());`,
  `${T}${T}${T}${T}ctx.effect(() => () => applyPalette(ctx, false), SOURCE + ": palette layer");`,
  `${T}${T}${T}});`,
  `${T}${T}${T}step("register settings row", () => applySettingsRow(ctx));`,
  `${T}${T}${T}step("theme crossfade", () => installThemeFade(ctx));`,
  `${T}${T}${T}// The old global is still honoured so a saved snippet keeps working.`,
  `${T}${T}${T}// The console escape hatch wins over the stored picture: it is the one that`,
  `${T}${T}${T}// survives a reload without writing anything, and the settings row owns`,
  `${T}${T}${T}// what a normal user sets.`,
  `${T}${T}${T}const configuredBackground = globalThis.__CINNABAR_BACKGROUND__ ?? globalThis.__INKSTONE_BACKGROUND__;`,
  `${T}${T}${T}const storedBackground = readBackground();`,
  `${T}${T}${T}step("style layer", () => applyStyleLayer(ctx, configuredBackground ?? (storedBackground.length > 0 ? { url: storedBackground } : undefined)));`,
  `${T}${T}${T}// The sheet is up, so the rows it accents can be marked.`,
  `${T}${T}${T}step("live rows", () => applyLiveRows(ctx));`,
  `${T}${T}${T}// After the stylesheet, because the curtain is styled by it.`,
  `${T}${T}${T}step("boot entrance", () => playBoot(ctx));`,
  `${T}${T}}`,
  '',
  `${T}${T}exports.apply = apply;`,
  `${T}${T}exports.inject = inject;`,
  `${T}${T}return module.exports;`,
  `${T}},`,
  '});',
  '',
].join(N)

mkdirSync(join(ROOT, 'lib'), { recursive: true })
writeFileSync(join(ROOT, 'lib', 'client.js'), source)
console.log(
  `wrote lib/client.js (one ${Object.keys(tokens).length}-token layer + ${Object.keys(nonColour).length} non-colour declarations, ${source.length} bytes)`,
)
