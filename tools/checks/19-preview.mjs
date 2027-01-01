import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { gate } from '../palette.mjs'
import { check, checks, TOOLS, ROOT, pkg, tokens, baseline } from './context.mjs'

// --------------------------------------------------------------------------
// Preview freshness, and the documented counts stay honest
// --------------------------------------------------------------------------

// Two generated images carry palette colours into places the build cannot see:
// `preview.png` is the picture in the README, `assets/icon-180.png` is the mark
// the plugin manager and the market show. Each is drawn from `tokens.json` and
// each records what it was drawn from, so comparing both hashes is the
// difference between "the palette changed" and "the palette changed and the
// picture still shows the old one".
const images = [
  { path: 'preview.png', meta: join(TOOLS, 'preview.json'), file: join(ROOT, 'preview.png'), render: 'node tools/render-preview.mjs' },
  { path: 'assets/icon-180.png', meta: join(ROOT, 'assets', 'icon.json'), file: join(ROOT, 'assets', 'icon-180.png'), render: 'node tools/icon.mjs' },
]
const tokensHash = createHash('sha256').update(readFileSync(join(TOOLS, 'tokens.json'))).digest('hex')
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

// Keep `preview.mjs` in lockstep with the shipped client layers and ensure
// its off-glass override clears both the `::before` pane and `::after` ring.
const previewScript = readFileSync(join(TOOLS, 'preview.mjs'), 'utf8')
const expectedPreviewSheets = [
  'glassCss()',
  'glassCrystalCss()',
  'runningCss()',
  'proseCss()',
  'identityCss()',
  'roundCss()',
  'toolrowCss()',
  'workbenchCss()',
  'stampCss()',
  'codeblockCss()',
  'tocCss()',
  'heroCss()',
  'paperCss()',
  'detailsCss()',
]
const missingPreviewSheets = expectedPreviewSheets.filter((call) => !previewScript.includes(call))
const noGlassResetsBeforeAndAfter =
  /#workbench\[data-no-glass\] \[data-composer-card\]::before/.test(previewScript) &&
  /#workbench\[data-no-glass\] \[data-composer-card\]::after/.test(previewScript)
check(
  'preview.mjs embeds all decorative stylesheets',
  missingPreviewSheets.length === 0 && noGlassResetsBeforeAndAfter,
  missingPreviewSheets.length > 0
    ? `missing in preview.mjs: ${missingPreviewSheets.join(', ')}`
    : noGlassResetsBeforeAndAfter
      ? `${expectedPreviewSheets.length} sheets + ::before/::after off-glass reset`
      : 'preview.mjs [data-no-glass] must reset both ::before and ::after',
)

const previewHtml = existsSync(join(ROOT, 'preview.html')) ? readFileSync(join(ROOT, 'preview.html'), 'utf8') : ''
const previewFeatures = ['id="langToggleBtn"', 'id="cvd-deutan"', 'id="cvd-protan"', 'id="cvd-tritan"', 'data-sim-contrast', 'data-cinnabar-stamp']
const missingPreviewFeatures = previewFeatures.filter((token) => !previewHtml.includes(token))
check(
  'preview.html ships bilingual switch, CVD and high-contrast simulators',
  missingPreviewFeatures.length === 0,
  missingPreviewFeatures.length === 0
    ? 'zh/en toggle + deutan/protan/tritan + high-contrast + stamp toggle'
    : `missing: ${missingPreviewFeatures.join(', ')}`,
)

const pgFeatures = ['id="playground"', 'id="pgHue"', 'id="pgWarmth"', 'id="pgInkL"', 'id="pgBlur"', 'id="pgMeters"', 'id="pgCopyRecipeBtn"', 'id="pgCopyCssBtn"', 'pgApca']
const missingPgFeatures = pgFeatures.filter((token) => !previewHtml.includes(token))
check(
  'preview.html ships Theme Playground with live contrast & export',
  missingPgFeatures.length === 0,
  missingPgFeatures.length === 0
    ? 'hue/warmth/ink/blur sliders + live WCAG/APCA lamps + recipe/CSS export'
    : `missing: ${missingPgFeatures.join(', ')}`,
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
