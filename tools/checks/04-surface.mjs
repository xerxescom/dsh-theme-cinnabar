import { isColor, parseColor } from '../color.mjs'
import { SURFACES } from '../palette.mjs'
import { check, clientSource, data, report, tokens } from './context.mjs'

// --------------------------------------------------------------------------
// Surface: solid background is opaque, overlay is a translucency of it
// --------------------------------------------------------------------------

const surface = tokens['--dsw-alias-bg-base']
check(
  'reading surface is opaque',
  isColor(surface?.light ?? '') && isColor(surface?.dark ?? '') && (parseColor(surface.light)[3] ?? 1) === 1,
  `${surface?.light} / ${surface?.dark}`,
)

// Orthogonal paper / ink surface presets (宣纸 / 素笺 / 暖墨 / 玄墨)
const expectedLight = Object.keys(SURFACES.light)
const expectedDark = Object.keys(SURFACES.dark)
const embeddedSurfaces = /const SURFACE_PRESETS = (\{[\s\S]*?\});/.exec(clientSource)?.[1]
let parsedSurfaces = null
try {
  if (embeddedSurfaces !== undefined) parsedSurfaces = JSON.parse(embeddedSurfaces)
} catch {
  parsedSurfaces = null
}
const missingSurfaces = [
  ...expectedLight.filter((id) => !data.surfaces?.light?.[id] || !parsedSurfaces?.light?.[id]),
  ...expectedDark.filter((id) => !data.surfaces?.dark?.[id] || !parsedSurfaces?.dark?.[id]),
]
check(
  'surface presets exist in tokens and client bundle',
  missingSurfaces.length === 0,
  missingSurfaces.length === 0 ? `${expectedLight.join('/')} × ${expectedDark.join('/')}` : `missing: ${missingSurfaces.join(', ')}`,
)

const matrix = report.surfaceMatrix
const expectedTotal = 4 * expectedLight.length * expectedDark.length
check(
  'all 16 accent × surface combinations pass contrast gates',
  matrix?.total === expectedTotal && Array.isArray(matrix.failures) && matrix.failures.length === 0,
  matrix?.failures?.length
    ? `${matrix.failures.length} failed: ${matrix.failures.map((f) => f.combo).slice(0, 4).join(', ')}`
    : `${matrix?.total ?? 0}/${expectedTotal} matrix PASS`,
)

const darkSeparationIssues = expectedDark.filter((id) => {
  const steps = report.surfaces?.dark?.[id]?.darkSteps
  return !Array.isArray(steps) || steps.some((d) => !Number.isFinite(d) || d < 0.025)
})
check(
  'all dark surfaces keep layer separation',
  darkSeparationIssues.length === 0,
  darkSeparationIssues.length === 0
    ? expectedDark.map((id) => `${id} min=${Math.min(...report.surfaces.dark[id].darkSteps).toFixed(3)}`).join(' · ')
    : `collapsed: ${darkSeparationIssues.join(', ')}`,
)
