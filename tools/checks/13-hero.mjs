import { heroCss } from '../hero.mjs'
import { check, data, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Empty-session hero
// --------------------------------------------------------------------------
const heroSource = heroCss()
const embeddedHero = /const HERO_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'hero layer matches its generator',
  embeddedHero !== undefined && normalise(embeddedHero) === normalise(heroSource),
  embeddedHero === undefined
    ? 'HERO_CSS template literal not found in lib/client.js'
    : normalise(embeddedHero) === normalise(heroSource)
      ? `${heroSource.length} bytes of seal`
      : 'stale: run node tools/build-client.mjs',
)

const heroWired = /TOC_CSS \+ HERO_CSS/.test(clientSource)
check(
  'hero layer ships in the injected stylesheet',
  heroWired,
  heroWired ? 'same <style>, same cleanup path' : 'HERO_CSS is defined but never injected',
)

const heroRules = [...heroSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const heroLeaks = heroRules.filter(
  (selector) => !selector.startsWith('body [data-conversation-content]') || !/conversation\.hero\.brand\.mark/.test(selector),
)
check(
  'hero layer only reaches the hero through its brand-mark slot',
  heroLeaks.length === 0 && /48px 2px/.test(heroSource),
  heroLeaks.length > 0 ? `unexpected: ${heroLeaks[0]}` : `${heroRules.length} rules, slot-keyed, 48px rule`,
)
