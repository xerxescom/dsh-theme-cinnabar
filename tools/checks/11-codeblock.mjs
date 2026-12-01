import { codeblockCss } from '../codeblock.mjs'
import { check, data, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Code-block banner
// --------------------------------------------------------------------------
const codeblockSource = codeblockCss()
const embeddedCodeblock = /const CODEBLOCK_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'code-block layer matches its generator',
  embeddedCodeblock !== undefined && normalise(embeddedCodeblock) === normalise(codeblockSource),
  embeddedCodeblock === undefined
    ? 'CODEBLOCK_CSS template literal not found in lib/client.js'
    : normalise(embeddedCodeblock) === normalise(codeblockSource)
      ? `${codeblockSource.length} bytes of stationery`
      : 'stale: run node tools/build-client.mjs',
)

const codeblockWired = /IDENTITY_CSS \+ STAMP_CSS \+ CODEBLOCK_CSS/.test(clientSource)
check(
  'code-block layer ships in the injected stylesheet',
  codeblockWired,
  codeblockWired ? 'same <style>, same cleanup path' : 'CODEBLOCK_CSS is defined but never injected',
)

const codeblockRules = [...codeblockSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const codeblockLeaks = codeblockRules.filter(
  (selector) => !selector.startsWith('body [data-chat-turn]') || !/data-code-block-banner/.test(selector),
)
check(
  'code-block layer only addresses the banner inside a message',
  codeblockLeaks.length === 0,
  codeblockLeaks.length === 0
    ? `${codeblockRules.length} rules, all on [data-code-block-banner]`
    : `unexpected: ${codeblockLeaks[0]}`,
)
