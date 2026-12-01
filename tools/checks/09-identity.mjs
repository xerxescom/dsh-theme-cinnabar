import { identityCss } from '../identity.mjs'
import { gate } from '../palette.mjs'
import { check, data, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Message identity (the user turn drawn as a margin note)
// --------------------------------------------------------------------------
// This layer edits layout, not just ink: it turns the host's bubble into a
// full-width note. The gate is therefore about the HOOK, not the colours — a
// selector that reaches outside a message row would restyle other people's
// panels, and a layer that no longer ships is silently dead.
const identitySource = identityCss()
const embeddedIdentity = /const IDENTITY_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'message-identity layer matches its generator',
  embeddedIdentity !== undefined && normalise(embeddedIdentity) === normalise(identitySource),
  embeddedIdentity === undefined
    ? 'IDENTITY_CSS template literal not found in lib/client.js'
    : normalise(embeddedIdentity) === normalise(identitySource)
      ? `${identitySource.length} bytes of margin note`
      : 'stale: run node tools/build-client.mjs',
)

const identityWired = /PROSE_CSS \+ IDENTITY_CSS \+ STAMP_CSS/.test(clientSource)
check(
  'message identity ships in the injected stylesheet',
  identityWired,
  identityWired ? 'same <style>, same cleanup path' : 'IDENTITY_CSS is defined but never injected',
)

const identityRules = [...identitySource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const identityLeaks = identityRules.filter((selector) => !selector.startsWith('body [data-chat-turn]'))
check(
  'message identity stays inside a message row',
  identityLeaks.length === 0,
  identityLeaks.length === 0
    ? `${identityRules.length} rules, all scoped to [data-chat-turn]`
    : `reaches outside a message row: ${identityLeaks[0]}`,
)
