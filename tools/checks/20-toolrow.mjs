import { toolrowCss } from '../toolrow.mjs'
import { check, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

const src = toolrowCss()
const embedded = /const TOOLROW_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'tool rows match their generator',
  embedded !== undefined && normalise(embedded) === normalise(src),
  embedded === undefined ? 'TOOLROW_CSS not found in lib/client.js' : 'stale or fresh: see build-client',
)
check('tool rows ship in the injected stylesheet', /ROUND_CSS \+ TOOLROW_CSS/.test(clientSource), 'TOOLROW_CSS must be injected')

const rules = [...src.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((m) => m[1].trim()).filter((s) => s && !s.startsWith('@'))
const leaks = rules.filter((s) => !s.startsWith('body [data-chat-turn]') && !s.startsWith('${') )
check(
  'tool rows stay inside a message row and use real hooks',
  leaks.length === 0 && src.includes('data-disclosure-row') && src.includes('[data-variant="think"]'),
  leaks.length ? `reaches outside a message row: ${leaks[0]}` : `${rules.length} rules`,
)
