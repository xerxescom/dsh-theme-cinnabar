import { join } from 'node:path'
import { contrast, composite, parseColor } from '../color.mjs'
import { tocCss, tocSelectionColor } from '../toc.mjs'
import { check, data, tokens, clientSource, baseline } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Sidebar as a contents page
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
