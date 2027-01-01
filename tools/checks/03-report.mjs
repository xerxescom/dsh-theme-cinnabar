import { join } from 'node:path'
import { apcaContrast, parseColor, toOklch } from '../color.mjs'
import { ACCENTS, DIFF_MARKERS, DIFF_SURFACES, JSON_TREE_HOVER, JSON_TREE_ROLES, SEMANTIC_HUES, SHIKI_ROLES, gate, generate, hueDistance } from '../palette.mjs'
import { check, data, pkg, tokens, report, baseline, baselineMode, clientSource } from './context.mjs'

// --------------------------------------------------------------------------
// report.json describes the current tokens.json, and the gate is clean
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
if (baselineMode === 'npm-ci') {
  const npmCiOk = baseline.pkg.source === 'DSH_UI_THEME_DIR' && !reportStale
  check(
    'baseline comes from the running build',
    npmCiOk,
    npmCiOk
      ? `npm-ci · @${baseline.pkg.version}`
      : `npm-ci expected DSH_UI_THEME_DIR matching ${report.generatedFrom}, got ${baseline.pkg.source} · @${baseline.pkg.version}`,
  )
} else {
  check(
    'baseline comes from the running build',
    baselineFromDesktop && sourceAgrees,
    `${baseline.pkg.source} · @${baseline.pkg.version}${baselineFromDesktop ? '' : ' — desktop profile but not app.asar'}`,
  )
}

check(
  'report gate is clean',
  Array.isArray(report.failures) && report.failures.length === 0,
  `${report.failures?.length ?? 'missing'} broken pairs recorded`,
)

const semanticHueIssues = Object.keys(SEMANTIC_HUES).filter(
  (name) => tokens[name] === undefined || report.provenance?.[name] !== 'semantic:hue',
)
check(
  'semantic hue overrides are applied',
  semanticHueIssues.length === 0,
  semanticHueIssues.length === 0
    ? `${Object.keys(SEMANTIC_HUES).length} literal/alias hue overrides active`
    : `inactive: ${semanticHueIssues.join(', ')}`,
)

const workbenchTokenIssues = []
if (tokens['--dsw-alias-bg-document-selection'] === undefined || report.provenance?.['--dsw-alias-bg-document-selection'] !== 'accent:selection') {
  workbenchTokenIssues.push('--dsw-alias-bg-document-selection')
}
if (tokens[JSON_TREE_HOVER.token] === undefined || report.provenance?.[JSON_TREE_HOVER.token] !== 'json-tree:hue') {
  workbenchTokenIssues.push(JSON_TREE_HOVER.token)
}
for (const name of Object.keys(JSON_TREE_ROLES)) {
  if (tokens[name] === undefined || report.provenance?.[name] !== 'json-tree:contrast') workbenchTokenIssues.push(name)
}
for (const name of Object.keys(DIFF_SURFACES)) {
  if (tokens[name] === undefined || report.provenance?.[name] !== 'diff:surface') workbenchTokenIssues.push(name)
}
for (const name of Object.keys(DIFF_MARKERS)) {
  if (tokens[name] === undefined || report.provenance?.[name] !== 'diff:contrast') workbenchTokenIssues.push(name)
}
check(
  'workbench tokens are themed',
  workbenchTokenIssues.length === 0,
  workbenchTokenIssues.length === 0
    ? `document selection + ${Object.keys(JSON_TREE_ROLES).length + 1} JSON tree + ${Object.keys(DIFF_SURFACES).length + Object.keys(DIFF_MARKERS).length} diff tokens active`
    : `inactive: ${workbenchTokenIssues.join(', ')}`,
)

// Every accent preset in ACCENTS must be reported with zero contrast failures.
const expectedAccents = Object.keys(ACCENTS)
const reportedAccents = report.accents ?? {}
const accentGateIssues = []
for (const id of expectedAccents) {
  const entry = reportedAccents[id]
  if (!entry) accentGateIssues.push(`missing ${id}`)
  else if (!Array.isArray(entry.failures) || entry.failures.length > 0) accentGateIssues.push(`${id} has ${entry.failures?.length ?? 'unknown'} failure(s)`)
  else if ((entry.motion?.contrast ?? []).some((row) => row.ratio < row.floor)) accentGateIssues.push(`${id} motion contrast below floor`)
}
check(
  'accent presets pass all contrast gates',
  accentGateIssues.length === 0,
  accentGateIssues.length === 0 ? expectedAccents.map((id) => reportedAccents[id].name).join(' / ') : accentGateIssues.join('; '),
)

const embeddedAccents = /const ACCENT_PRESETS = (\{[\s\S]*?\});/.exec(clientSource)?.[1]
let parsedAccents = null
try {
  if (embeddedAccents !== undefined) parsedAccents = JSON.parse(embeddedAccents)
} catch {
  parsedAccents = null
}
const missingEmbeddedAccents = expectedAccents.filter((id) => parsedAccents?.[id] === undefined)
check(
  'client bundle carries all accent presets',
  parsedAccents !== null && missingEmbeddedAccents.length === 0,
  parsedAccents === null
    ? 'ACCENT_PRESETS not found or invalid JSON in lib/client.js'
    : missingEmbeddedAccents.length === 0
      ? expectedAccents.join(', ')
      : `missing: ${missingEmbeddedAccents.join(', ')}`,
)

// High-chroma syntax colours (Shiki + JSON tree) must stay visually distinct
// from every chromatic accent preset so links do not blend into code tokens.
const syntaxRoleSpecs = [
  ...Object.entries(SHIKI_ROLES).filter(([name]) => name !== '--shiki-token-link'),
  ...Object.entries(JSON_TREE_ROLES),
].filter(([, spec]) => spec.chroma >= 0.7)
const hueCollisions = []
for (const [id, preset] of Object.entries(ACCENTS)) {
  if (preset.minChroma < 0.05) continue
  const merged = { ...tokens, ...(data.accents?.[id]?.tokens ?? {}) }
  for (const mode of ['light', 'dark']) {
    const accentHex = merged['--dsw-alias-state-business-primary']?.[mode]
    const accentRgba = accentHex ? parseColor(accentHex) : null
    if (!accentRgba) continue
    const accentHue = toOklch(accentRgba).h
    for (const [name] of syntaxRoleSpecs) {
      const hex = merged[name]?.[mode]
      const rgba = hex ? parseColor(hex) : null
      if (!rgba) continue
      const dist = hueDistance(toOklch(rgba).h, accentHue)
      if (dist < 20) hueCollisions.push(`${id}/${mode}/${name}=${dist.toFixed(1)}°`)
    }
  }
}
check(
  'accent presets avoid syntax hue collisions',
  hueCollisions.length === 0,
  hueCollisions.length === 0
    ? `${Object.values(ACCENTS).filter((p) => p.minChroma >= 0.05).length} chromatic accents × ${syntaxRoleSpecs.length} syntax roles ≥ 20°`
    : hueCollisions.slice(0, 6).join(', '),
)

// APCA-W3 (0.0.98G-4g) observational contrast audit: verify our formula
// against reference pairs and ensure report.json records `apcaLc` everywhere.
const apcaRefs = [
  ['#000000', '#ffffff', 106.04],
  ['#ffffff', '#000000', -107.88],
  ['#888888', '#ffffff', 63.06],
  ['#888888', '#000000', -38.62],
]
const apcaRefErrors = apcaRefs
  .map(([fg, bg, expected]) => ({ fg, bg, expected, got: apcaContrast(parseColor(fg), parseColor(bg)) }))
  .filter((row) => Math.abs(row.got - row.expected) > 0.15)
const missingApca = [
  ...(report.pairs ?? []).filter((row) => !Number.isFinite(row.apcaLc)),
  ...(report.shiki ?? []).filter((row) => !Number.isFinite(row.apcaLc)),
]
check(
  'APCA-W3 perceptual contrast audit is valid',
  apcaRefErrors.length === 0 && missingApca.length === 0 && report.apca?.version === '0.0.98G-4g',
  apcaRefErrors.length > 0
    ? `ref mismatch: ${apcaRefErrors.map((r) => `${r.fg}@${r.bg}=${r.got}≠${r.expected}`).join(', ')}`
    : missingApca.length > 0
      ? `${missingApca.length} report row(s) missing apcaLc — run node tools/palette.mjs`
      : `0.0.98G-4g · ${report.pairs.length} pairs + ${report.shiki.length} shiki`,
)
