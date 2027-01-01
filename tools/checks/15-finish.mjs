import { join } from 'node:path'
import { contrast, parseColor } from '../color.mjs'
import { DETAILS, detailsCss } from '../details.mjs'
import { check, data, tokens, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Scrollbar and controls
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

const quietScrollbarOptOut = detailsSource.includes(':not([data-sidebar-scrollbar-quiet])::-webkit-scrollbar-thumb:hover')
  && detailsSource.includes(':not([data-sidebar-scrollbar-quiet])::-webkit-scrollbar-thumb:active')
check(
  'scrollbar hover respects quiet sidebar',
  quietScrollbarOptOut,
  quietScrollbarOptOut
    ? 'skips [data-sidebar-scrollbar-quiet] so sidebar fade animation works'
    : 'missing :not([data-sidebar-scrollbar-quiet]) guard on scrollbar hover/active rules',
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
