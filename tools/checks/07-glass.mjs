import { join } from 'node:path'
import { readClientBundle } from '../baseline.mjs'
import { contrast, parseColor } from '../color.mjs'
import {
  GLASS,
  GLASS_CRYSTAL,
  GLASS_CRYSTAL_LIGHT,
  GLASS_LIGHT,
  GLASS_WORST_CASE,
  GLASS_WORST_CASE_LIGHT,
  glassCrystalCss,
  glassCss,
} from '../glass.mjs'
import { check, checks, pkg, data, tokens, clientSource, baseline } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Liquid glass
// --------------------------------------------------------------------------
//
// The glass layer is the only place this theme paints translucency, so it gets
// the strictest checks in the file: it must stay dark-only, it must ship in the
// bundle exactly as `tools/glass.mjs` generates it, and its panes must clear the
// text floors *over a pure-white backdrop* — the bound, not the usual case.

const glassSource = glassCss()
const embeddedGlass = /const GLASS_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'glass layer matches its generator',
  embeddedGlass !== undefined && normalise(embeddedGlass) === normalise(glassSource),
  embeddedGlass === undefined
    ? 'GLASS_CSS template literal not found in lib/client.js'
    : embeddedGlass !== undefined && normalise(embeddedGlass) === normalise(glassSource)
      ? `${glassSource.length} bytes of material`
      : 'stale: run node tools/build-client.mjs',
)

const glassWired = /MOTION_VARIABLES \+ MOTION_CSS \+ GLASS_CSS/.test(clientSource)
check(
  'glass ships in the injected stylesheet',
  glassWired,
  glassWired ? 'one <style>, same cleanup path' : 'GLASS_CSS is defined but never injected',
)

const glassRules = [...glassSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const isDarkRule = (selector) => selector.includes('body[data-ds-dark-theme]')
const isLightRule = (selector) => selector.includes('body:not([data-ds-dark-theme])')
const unscopedGlass = glassRules.filter((selector) => !isDarkRule(selector) && !isLightRule(selector))
check(
  'glass layer is scheme-scoped',
  unscopedGlass.length === 0,
  unscopedGlass.length === 0
    ? `${glassRules.length} rules, ${glassRules.filter(isDarkRule).length} dark + ${glassRules.filter(isLightRule).length} light`
    : `${unscopedGlass.length} unscoped: ${unscopedGlass.slice(0, 2).join(' | ')}`,
)

const glassFallbacks = /@supports not \(\(backdrop-filter/.test(glassSource) && /prefers-reduced-transparency: reduce/.test(glassSource)
check(
  'glass degrades to an opaque pane',
  glassFallbacks,
  glassFallbacks ? '@supports fallback + prefers-reduced-transparency' : 'a pane with no blur support must fall back to the solid token',
)

const glassRecipes = [
  {
    name: 'dark',
    fill: GLASS.fill,
    worst: GLASS_WORST_CASE,
    pane: () => parseColor(tokens['--dsw-specific-input-major'].dark),
  },
  {
    name: 'light',
    fill: GLASS_LIGHT.fill,
    worst: GLASS_WORST_CASE_LIGHT,
    // The light fill is a paper/white mix, not a bare token: reproduce it.
    pane: () => {
      const base = parseColor(tokens['--dsw-alias-bg-base'].light)
      const tint = GLASS_LIGHT.tint / 100
      return base.map((channel) => Math.round(channel * tint + 255 * (1 - tint)))
    },
  },
]
const glassRows = []
for (const recipe of glassRecipes) {
  const backdrop = parseColor(recipe.worst.backdrop)
  const [r, g, b] = recipe.pane()
  const glassFill = [r, g, b, recipe.fill]
  for (const [fgToken, floor] of Object.entries(recipe.worst.floors)) {
    const fg = tokens[fgToken]?.[recipe.name]
    if (fg === undefined) continue
    glassRows.push({ recipe: recipe.name, fg: fgToken, floor, backdrop: recipe.worst.backdrop, ratio: contrast(parseColor(fg), glassFill, backdrop) })
  }
}
const glassBroken = glassRows.filter((row) => row.ratio < row.floor)
const glassExpected = glassRecipes.reduce((count, recipe) => count + Object.keys(recipe.worst.floors).length, 0)
check(
  'glass panes stay readable over their bounds',
  glassBroken.length === 0 && glassRows.length === glassExpected,
  glassBroken.length === 0
    ? glassRows.map((row) => `${row.recipe}/${row.fg.replace('--dsw-alias-', '')} ${row.ratio.toFixed(1)}:1 over ${row.backdrop}`).join(', ')
    : glassBroken.map((row) => `${row.recipe}/${row.fg} ${row.ratio.toFixed(2)} < ${row.floor}`).join(', '),
)

// The composer hook and the seat scrim are the DOM contracts the glass rides
// on. Menus are deliberately absent: DSH ships its own frosted menu material.
const conversationSource = readClientBundle(baseline.pkg.dir, 'dsh-client-ui-conversation')
const glassHooks = ['data-composer-card', 'data-composer-seat', 'data-composer-dock', 'data-conversation-region']
const missingHooks = glassHooks.filter((hook) => conversationSource === null || !conversationSource.includes(hook))
check(
  'glass DOM contract intact',
  missingHooks.length === 0,
  missingHooks.length === 0 ? glassHooks.join(', ') : `gone upstream: ${missingHooks.join(', ')}`,
)

// The statistics dock is the one row of the composer that is not material, and
// it is the row scrolled prose used to print through: with the seat's fade gone
// (see the glass layer) the readings landed on the same line, in the same size,
// as the article. Its paper floor is therefore a readability requirement, in
// both schemes — one mode without it is one mode unreadable.
const dockFloors = [...glassSource.matchAll(/([^{}]+)\{([^}]*)\}/g)]
  .filter(([, selector, body]) => selector.includes('[data-composer-dock]') && /background-color:\s*var\(--dsw-alias-bg-base\)/.test(body))
  .map(([, selector]) => selector.trim())
const dockFloorBoth = dockFloors.some(isDarkRule) && dockFloors.some(isLightRule)
check(
  'composer footer stands on paper',
  dockFloorBoth,
  dockFloorBoth
    ? `${dockFloors.length} dock rules, paper + grain in both schemes`
    : 'the statistics dock needs an opaque paper ground in both schemes, or the transcript shows through it',
)

const reimplementsMenus = /--dsw-menu-surface-fill|--dsw-menu-backdrop-filter|--dsw-specific-menu/.test(glassSource)
check(
  'glass leaves the menu material to DSH',
  !reimplementsMenus,
  reimplementsMenus ? 'glass must not restate the design system\'s menu material' : 'composer only; menus keep the host material',
)

const crystalSource = glassCrystalCss()
const embeddedCrystal = /const GLASS_CRYSTAL_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
const crystalRules = [...crystalSource.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
  .map((match) => match[1].trim())
  .filter((selector) => selector.length > 0 && !selector.startsWith('@'))
const unscopedCrystal = crystalRules.filter((selector) => !isDarkRule(selector) && !isLightRule(selector))
const crystalFallbacks = /@supports not \(\(backdrop-filter/.test(crystalSource) && /prefers-reduced-transparency: reduce/.test(crystalSource)
const crystalMenus = /--dsw-menu-surface-fill|--dsw-menu-backdrop-filter|--dsw-specific-menu/.test(crystalSource)
check(
  'crystal glass layer matches its generator',
  embeddedCrystal !== undefined
    && normalise(embeddedCrystal) === normalise(crystalSource)
    && unscopedCrystal.length === 0
    && crystalFallbacks
    && !crystalMenus,
  embeddedCrystal === undefined
    ? 'GLASS_CRYSTAL_CSS template literal not found in lib/client.js'
    : unscopedCrystal.length > 0
      ? `${unscopedCrystal.length} unscoped: ${unscopedCrystal.slice(0, 2).join(' | ')}`
      : !crystalFallbacks
        ? 'crystal glass is missing fallbacks'
        : crystalMenus
          ? 'crystal glass must not restate the design system\'s menu material'
          : normalise(embeddedCrystal) === normalise(crystalSource)
            ? `${crystalSource.length} bytes, ${crystalRules.length} scoped rules, fallbacks intact`
            : 'stale: run node tools/build-client.mjs',
)

const crystalRecipes = [
  {
    name: 'dark',
    fill: GLASS_CRYSTAL.fill,
    pane: () => parseColor(tokens['--dsw-specific-input-major'].dark),
  },
  {
    name: 'light',
    fill: GLASS_CRYSTAL_LIGHT.fill,
    pane: () => {
      const base = parseColor(tokens['--dsw-alias-bg-base'].light)
      const tint = GLASS_CRYSTAL_LIGHT.tint / 100
      return base.map((channel) => Math.round(channel * tint + 255 * (1 - tint)))
    },
  },
]
const crystalBackdrops = ['--dsw-alias-bg-base', '--dsw-alias-markdown-code-block']
const crystalFloors = { '--dsw-alias-label-primary': 7, '--dsw-alias-label-secondary': 4.5 }
const crystalRows = []
for (const recipe of crystalRecipes) {
  const [r, g, b] = recipe.pane()
  const glassFill = [r, g, b, recipe.fill]
  for (const bgToken of crystalBackdrops) {
    const bgHex = tokens[bgToken]?.[recipe.name]
    if (bgHex === undefined) continue
    const backdrop = parseColor(bgHex)
    for (const [fgToken, floor] of Object.entries(crystalFloors)) {
      const fg = tokens[fgToken]?.[recipe.name]
      if (fg === undefined) continue
      crystalRows.push({
        recipe: recipe.name,
        bg: bgToken,
        fg: fgToken,
        floor,
        ratio: contrast(parseColor(fg), glassFill, backdrop),
      })
    }
  }
}
const crystalBroken = crystalRows.filter((row) => row.ratio < row.floor)
const crystalExpected = crystalRecipes.length * crystalBackdrops.length * Object.keys(crystalFloors).length
check(
  'crystal glass panes stay readable on reading surfaces',
  crystalBroken.length === 0 && crystalRows.length === crystalExpected,
  crystalBroken.length === 0
    ? crystalRows
      .map((row) => `${row.recipe}/${row.fg.replace('--dsw-alias-', '')}@${row.bg.replace('--dsw-alias-', '')} ${row.ratio.toFixed(1)}:1`)
      .join(', ')
    : crystalBroken.map((row) => `${row.recipe}/${row.fg}@${row.bg} ${row.ratio.toFixed(2)} < ${row.floor}`).join(', '),
)
