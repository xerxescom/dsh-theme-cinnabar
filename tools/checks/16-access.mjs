import { join } from 'node:path'
import { contrast } from '../color.mjs'
import { accessCss, accessVariables } from '../access.mjs'
import { deriveAccess } from '../palette.mjs'
import { check, tokens, report, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Accessibility layer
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
