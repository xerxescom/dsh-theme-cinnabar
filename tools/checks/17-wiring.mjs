import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { check, checks, ROOT, pkg, data, clientSource, hostSource, patch } from './context.mjs'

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

const paletteIsLayer = /ctx\.theme\.overrideTokens\(SOURCE, buildPalette\(/.test(clientSource) && /for \(const name of Object\.keys\(PALETTE_LIGHT\)\)/.test(clientSource)
check(
  "palette is a layer, not a theme id",
  paletteIsLayer,
  paletteIsLayer ? "{light,dark} pairs folded over the active built-in theme" : "applyPalette must call overrideTokens(SOURCE, buildPalette(...)) with both schemes",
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
  ['installs one token layer', /ctx\.theme\.overrideTokens\(SOURCE, buildPalette\(/.test(clientSource)],
  ['registers a settings row', /ctx\.slots\.register\(/.test(clientSource)],
  ['remembers the switch', /localStorage\??\.setItem\(STORAGE_KEY/.test(clientSource)],
  ['writes the built-in scheme', /function chooseScheme\(ctx, id\)/.test(clientSource) && /ctx\.theme\.setTheme\(id\)/.test(clientSource)],
  ['migrates the pre-0.4 key', /LEGACY_KEY/.test(clientSource) && /removeItem\(LEGACY_KEY\)/.test(clientSource)],
  ['migrates the old package switch', /LEGACY_ENABLED_KEY/.test(clientSource) && /removeItem\(LEGACY_ENABLED_KEY\)/.test(clientSource)],
  ['chips follow the live preference', /readPreference\(ctx\)/.test(clientSource) && /ctx\.on\("theme\/change",\s*(?:notify|onThemeChange)\)/.test(clientSource)],
  ['style layer follows the switch', /style\.disabled = !(?:readEnabled\(\)|enabled)/.test(clientSource) && /function setStyleEnabled/.test(clientSource)],
  ['background layer is retractable', /style\.remove\(\)/.test(clientSource)],
  ['style layer is present', /MOTION_CSS/.test(clientSource)],
  ['reading surface ships', /PROSE_CSS/.test(clientSource) && /PROSE_VARIABLES/.test(clientSource)],
  ['paper layer ships', /PAPER_CSS/.test(clientSource) && /PAPER_VARIABLES/.test(clientSource)],
  ['crossfades theme switches', /function withThemeFade/.test(clientSource) && /startViewTransition/.test(clientSource) && /data-dsh-vt-freeze/.test(clientSource) && /cinnabar-vt-bg/.test(clientSource) && /body\[data-dsh-theme-fade\]/.test(clientSource)],
  ['plays the curtain after styling', /step\("boot entrance", \(\) => playBoot\(ctx\)\)/.test(clientSource)],
  ['remembers the curtain switch', /function writeMotion\(on\)/.test(clientSource) && /writeMotion\(next\)/.test(clientSource)],
  ['reads session status service directly', /PENDING_ATTRIBUTE/.test(clientSource) && /COMPLETION_ATTRIBUTE/.test(clientSource) && /uiSession:sessionStatus/.test(clientSource) && !/sidebar\.footer\.action/.test(clientSource)],
  ['registers locale dictionary', /locale\.register\(LOCALE_NS, MESSAGES\)/.test(clientSource) && /locale\/change/.test(clientSource)],
  ['registers plugin bundle config page', /plugins\.bundle\.config/.test(clientSource) && /key:\s*SOURCE/.test(clientSource)],
  ['switches layers via body attributes without rewriting stylesheet', /function syncBodyAttrs\(/.test(clientSource) && /function clearBodyAttrs\(/.test(clientSource) && /data-cinnabar-glass/.test(clientSource) && !/styleElement\.textContent\s*=/.test(clientSource)],
  ['marks round-frame closing rows without subtree observer', /ROUND_END_ATTRIBUTE/.test(clientSource) && /function applyRoundFrames\(/.test(clientSource) && /childList:\s*true/.test(clientSource) && !/subtree:\s*true/.test(clientSource)],
  ['ships scene presets and per-scheme preference', /const PRESETS = \{/.test(clientSource) && /PER_SCHEME_KEY/.test(clientSource) && /SCHEME_PREFS_KEY/.test(clientSource)],
  ['registers optional shortcuts commands', /ctx\.inject\(\["shortcuts"\]/.test(clientSource) && /cinnabar\.cycleAccent/.test(clientSource) && /cinnabar\.cycleGlass/.test(clientSource)],
  ['ships orthogonal paper/ink surface presets', /SURFACE_PRESETS/.test(clientSource) && /SURFACE_LIGHT_KEY/.test(clientSource) && /SURFACE_DARK_KEY/.test(clientSource) && /ATTR_SURFACE_LIGHT/.test(clientSource) && /ATTR_SURFACE_DARK/.test(clientSource)],
  ['supports workspace-aware accent bindings', /WORKSPACE_ACCENTS_KEY/.test(clientSource) && /ctx\.inject\(\["workspaces"\]/.test(clientSource) && /workspaceId/.test(clientSource) && /sessionIds/.test(clientSource)],
  ['supports stamp style toggle and ja locale', /STAMP_KEY/.test(clientSource) && /ATTR_STAMP/.test(clientSource) && /\bja:\s*\{/.test(clientSource)],
  ['ships BYO OKLCH accent solver and recipe export/import', /CUSTOM_HUE_KEY/.test(clientSource) && /function solveCustomAccent\(/.test(clientSource) && /function exportRecipe\(/.test(clientSource) && /function importRecipe\(/.test(clientSource)],
  ['caps round pills against superellipse', (() => {
    const pills = [...clientSource.matchAll(/borderRadius:\s*"999px"/g)].length
    const round = [...clientSource.matchAll(/cornerShape:\s*"round"/g)].length
    return pills > 0 && pills === round
  })()],
]
const wiringFailures = wiring.filter(([, ok]) => !ok).map(([name]) => name)
check('client half wiring', wiringFailures.length === 0, wiringFailures.join('; ') || wiring.length + ' checks')

// Trilingual locale files + client dictionary key parity (zh / en / ja).
const localeIssues = []
for (const lang of ['zh', 'en', 'ja']) {
  const file = join(ROOT, 'locale', `${lang}.json`)
  if (!existsSync(file)) {
    localeIssues.push(`missing locale/${lang}.json`)
    continue
  }
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    if (!parsed?.meta?.title || !parsed?.meta?.description) localeIssues.push(`locale/${lang}.json missing meta fields`)
  } catch {
    localeIssues.push(`locale/${lang}.json invalid JSON`)
  }
}
const msgBlock = /const MESSAGES = (\{[\s\S]*?\n\t\t\});/.exec(clientSource)?.[1]
const extractKeys = (block, lang) => {
  const re = new RegExp(`\\t\\t\\t${lang}: \\{([\\s\\S]*?)\\n\\t\\t\\t\\},`)
  const body = re.exec(block ?? '')?.[1] ?? ''
  return [...body.matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]).sort()
}
const zhKeys = extractKeys(msgBlock, 'zh')
const enKeys = extractKeys(msgBlock, 'en')
const jaKeys = extractKeys(msgBlock, 'ja')
const sameKeys = (a, b) => a.length === b.length && a.every((k, i) => k === b[i])
if (zhKeys.length === 0) localeIssues.push('MESSAGES.zh empty')
if (!sameKeys(zhKeys, enKeys)) localeIssues.push(`en key drift (${enKeys.length} vs ${zhKeys.length})`)
if (!sameKeys(zhKeys, jaKeys)) localeIssues.push(`ja key drift (${jaKeys.length} vs ${zhKeys.length})`)
check(
  'locale dictionaries (zh/en/ja) exist and share identical keys',
  localeIssues.length === 0,
  localeIssues.length === 0 ? `zh/en/ja · ${zhKeys.length} keys each` : localeIssues.join('; '),
)

check(
  'host half has no side effects',
  /export function apply\(\) \{\}/.test(hostSource),
  hostSource.includes('export') ? 'empty apply()' : 'no export found',
)

// Client wiring, and the three places that must agree on the plugin id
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
