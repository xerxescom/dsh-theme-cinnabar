import { join } from 'node:path'
import { contrast } from '../color.mjs'
import { gate } from '../palette.mjs'
import { deriveProse, proseCss, proseVariables } from '../prose.mjs'
import { check, data, tokens, report, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Reading surface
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
