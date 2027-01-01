import { join } from 'node:path'
import { gate } from '../palette.mjs'
import { PAPER, derivePaper, paperCss, paperVariables } from '../paper.mjs'
import { check, data, tokens, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// Paper grain and warm elevation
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

const bakedPaper = derivePaper(tokens)
const lightGrain = bakedPaper.light.grain
const darkGrain = bakedPaper.dark.grain
const grainPngPrefix = 'url("data:image/png;base64,'
const grainTotalBytes = lightGrain.length + darkGrain.length
const grainPngOk =
  lightGrain.startsWith(grainPngPrefix)
  && darkGrain.startsWith(grainPngPrefix)
  && grainTotalBytes < 16384
check(
  'paper grain uses compact inline PNG tiles',
  grainPngOk,
  grainPngOk
    ? `${PAPER.grainTilePx}px seamless PNG ×2, ${grainTotalBytes} bytes total`
    : `unexpected grain URI or size (${grainTotalBytes} bytes)`,
)
