import { join } from 'node:path'
import { stampCss } from '../stamp.mjs'
import { check, data, tokens, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// State stamps (failed / truncated turns)
// --------------------------------------------------------------------------
const stampSource = stampCss()
const embeddedStamp = /const STAMP_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'state stamps match their generator',
  embeddedStamp !== undefined && normalise(embeddedStamp) === normalise(stampSource),
  embeddedStamp === undefined
    ? 'STAMP_CSS template literal not found in lib/client.js'
    : normalise(embeddedStamp) === normalise(stampSource)
      ? `${stampSource.length} bytes of seal`
      : 'stale: run node tools/build-client.mjs',
)

const stampWired = /IDENTITY_CSS \+ STAMP_CSS \+ CODEBLOCK_CSS/.test(clientSource)
check(
  'state stamps ship in the injected stylesheet',
  stampWired,
  stampWired ? 'same <style>, same cleanup path' : 'STAMP_CSS is defined but never injected',
)

const stampRules = [...stampSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const stampPrefixes = ['body [data-chat-turn]', 'body[data-cinnabar-stamp="latin"] [data-chat-turn]']
const stampLeaks = stampRules.filter((selector) =>
  selector.split(',').some((part) => !stampPrefixes.some((prefix) => part.trim().startsWith(prefix))),
)
const stampKinds = ['turn-error', 'turn-max-tokens'].filter((kind) => stampSource.includes(kind))
const stampGlyphs = ['误', '断', 'ERR', 'CUT'].filter((glyph) => stampSource.includes(glyph))
check(
  'state stamps key off real turn kinds and stay in a row',
  stampLeaks.length === 0 && stampKinds.length === 2 && stampGlyphs.length === 4,
  stampLeaks.length > 0
    ? `reaches outside a message row: ${stampLeaks[0]}`
    : `${stampRules.length} rules, kinds: ${stampKinds.join(', ')}, glyphs: ${stampGlyphs.join('/')}`,
)
