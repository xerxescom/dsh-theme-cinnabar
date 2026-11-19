/**
 * The paper layer: grain on the reading surface, and warm elevation under every
 * floating surface.
 *
 * The palette solves colour; the reading surface solves prose *shape*. What is
 * still missing is material: a flat `#faf7f2` rectangle reads as a screen, and
 * a neutral black shadow reads as software. This layer adds the two cheapest
 * material cues that do not touch layout, contrast pairs or the popover
 * material:
 *
 *   1. **Grain.** A tiled fractal-noise tile painted as the *background image*
 *      of the conversation scroller. Because it is a background layer it sits
 *      under the text, so it cannot blur glyphs and cannot change what a
 *      `backdrop-filter` samples. The tile is baked at a strength that measures
 *      a handful of luminance levels: enough to feel like fibre when a long
 *      answer scrolls, quiet enough that the contrast gate's solid surface still
 *      describes what the eye sees. It covers the whole reading area on purpose
 *      (a per-row patch would draw a rectangle around the message column).
 *   2. **Warm elevation.** DSH prints its own shadows from three CSS variables
 *      (`--dsw-elevation-soft|panel|prominent`) that begin with a hairline and
 *      two near-black blur passes. They are re-stated here with a warm shadow
 *      colour derived from the theme's ink, so cards and menus sit on paper
 *      instead of on glass. The hairline stays: it is the surface's edge.
 *
 * **Why `!important` on the elevation variables.** The design system declares
 * them on `body, body *` — a rule per *element*, not an inherited value — so a
 * declaration on `body` alone loses to the one the host puts on every
 * descendant. The alternative is a stronger selector that would still lose if
 * the host re-injected its sheet after ours. One `!important` pair on a
 * decorative shadow is the honest way to win regardless of sheet order; the
 * whole style element is disabled when the theme is off, so it cannot leak.
 *
 * **What this layer must never do.** It sets no colour on text, adds no filter
 * or transform to a popover (the frost would drop out), and it does not touch
 * the reading surface's background *colour* — only an image tile on top of it.
 *
 * Grain is off under `prefers-reduced-transparency: reduce`, and it is not
 * painted while the optional background image is on (that layer already owns
 * the paper, and two textures fight).
 */
import { parseColor } from './color.mjs'

/** Ink used to derive the warm shadow; the dark scheme shadows with pure black. */
const INK = '--dsw-alias-label-primary'
const NEUTRAL_BLACK = '--dsw-static-neutral-1000'
const SURFACE = '--dsw-alias-bg-base'

/**
 * The numbers this layer prints. Kept together so `check.mjs` can read the same
 * constants instead of scraping CSS.
 */
export const PAPER = {
  /**
   * Noise strength per scheme, applied as the SVG rect's own opacity. These
   * read high compared with a CSS `opacity` because feTurbulence's alpha is
   * itself sparse. The tile is painted on the whole scrolling surface, not on
   * each message row: a row-sized patch darkens its own column by a few levels
   * and leaves the page beside it plain, which reads as a rectangular seam
   * (measured at 22%: 6.5 levels — visible in a long session). On the full
   * surface the same tone shift lands on the panel's natural edges instead.
   */
  grain: { light: 0.16, dark: 0.12 },
  /** Tile size of the noise, in CSS pixels. Small tiles repeat visibly, so keep
   *  the tile larger than one line of text. */
  grainTilePx: 180,
  /**
   * Shadow recipes: [dy, blur, alpha] per host variable. Geometry follows the
   * design system's own (3/8, 4/16, 3/8 + 20) so elevations keep their weight;
   * only the colour is the theme's warm ink, and the alphas are nudged up
   * because a brown shadow needs more presence than the same alpha in black.
   */
  shadows: {
    soft: [
      [4, 16, { light: 0.12, dark: 0.45 }],
      [0, 24, { light: 0.07, dark: 0.30 }],
    ],
    panel: [
      [3, 8, { light: 0.14, dark: 0.50 }],
      [0, 16, { light: 0.08, dark: 0.34 }],
    ],
    prominent: [
      [3, 8, { light: 0.18, dark: 0.56 }],
      [0, 20, { light: 0.10, dark: 0.40 }],
    ],
  },
}

/**
 * The tiled noise, as an inline SVG data URI.
 *
 * `feTurbulence` is the only way to get real grain without shipping a bitmap;
 * `stitchTiles` makes the tile seamless, and the saturate matrix keeps the
 * noise neutral so it never casts a hue. The strength is baked into the rect's
 * own opacity because a CSS background image has no independent opacity — one
 * tile per scheme is cheaper than a pseudo-element overlay.
 * @param {number} strength 0–1
 * @returns {string}
 */
function grainTile(strength) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PAPER.grainTilePx}" height="${PAPER.grainTilePx}">` +
    `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>` +
    `<feColorMatrix type="saturate" values="0"/></filter>` +
    `<rect width="100%" height="100%" filter="url(#n)" opacity="${strength}"/>` +
    `</svg>`
  // encodeURIComponent keeps the URI valid without base64 and keeps it readable.
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/**
 * @param {string} hex
 * @param {number} alpha
 * @returns {string}
 */
function rgba(hex, alpha) {
  const [r, g, b] = parseColor(hex)
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`
}

/**
 * Derive the grain strength and the three shadow stacks, per scheme.
 *
 * Light shadows are the theme's ink (a warm near-black at 18,17,14), dark
 * shadows are pure black: on an ink surface a near-white shadow colour would
 * have to be mixed with alpha and would read as a glow.
 *
 * @param {Record<string, { light: string, dark: string }>} tokens
 * @returns {{
 *   light: { grainOpacity: number, grain: string, shadows: Record<string, string> },
 *   dark: { grainOpacity: number, grain: string, shadows: Record<string, string> },
 * }}
 */
export function derivePaper(tokens) {
  /** @type {any} */
  const out = {}
  for (const mode of /** @type {const} */ (['light', 'dark'])) {
    const surface = tokens[SURFACE]?.[mode] ?? (mode === 'light' ? '#faf7f2' : '#23201c')
    const ink = mode === 'light'
      ? tokens[INK]?.[mode] ?? '#12110e'
      : tokens[NEUTRAL_BLACK]?.[mode] ?? '#000000'
    const shadows = {}
    for (const [name, stops] of Object.entries(PAPER.shadows)) {
      const layers = stops
        .map(([dy, blur, alpha]) => `0 ${dy}px ${blur}px 0 ${rgba(ink, alpha[mode])}`)
        .join(', ')
      // The hairline the design system draws first is kept verbatim: it is the
      // edge of the surface, not a shadow.
      shadows[name] = `var(--dsw-elevation-stroke), ${layers}`
    }
    out[mode] = { grainOpacity: PAPER.grain[mode], grain: grainTile(PAPER.grain[mode]), shadows, surface }
  }
  return out
}

/**
 * The derived values as CSS custom properties, one block per scheme.
 * @param {ReturnType<typeof derivePaper>} paper
 * @returns {string}
 */
export function paperVariables(paper) {
  const block = (mode) => {
    const entry = paper[mode]
    const lines = [
      `  --cinnabar-grain: ${entry.grain};`,
      `  --cinnabar-grain-tile: ${PAPER.grainTilePx}px;`,
      `  --cinnabar-shadow-soft: ${entry.shadows.soft};`,
      `  --cinnabar-shadow-panel: ${entry.shadows.panel};`,
      `  --cinnabar-shadow-prominent: ${entry.shadows.prominent};`,
    ]
    return `body${mode === 'dark' ? '[data-ds-dark-theme]' : ''} {\n${lines.join('\n')}\n}`
  }
  return [block('light'), block('dark')].join('\n\n')
}

/**
 * The stylesheet.
 *
 * Selectors: the grain rides on `[data-chat-turn]`, the one stable attribute the
 * chat package puts on a message row (the same hook the reading-surface layer
 * uses). The shadow override reproduces the host's own `body, body *` selector;
 * see the module comment for why it carries `!important`.
 * @returns {string}
 */
export function paperCss() {
  return /* css */ `
/* ---- paper grain -------------------------------------------------------
   A neutral fractal-noise tile painted as the scroller's background image.
   It is deliberately NOT per message row: a row-sized patch darkens its own
   column by a few levels while the page beside it stays plain, and that edge
   reads as a rectangular seam down the whole conversation. Painted on the
   scrolling surface, the texture covers the reading area edge to edge and the
   only boundary is the panel's own. Because it is a background layer it sits
   under the glyphs and inside the scroller's background box, so it neither
   blurs text nor changes what a backdrop-filter samples. Turned off with the
   optional background picture and under reduced transparency. */
body:not([data-dsh-cinnabar-bg]) [data-conversation-scroll] {
  background-image: var(--cinnabar-grain);
  background-repeat: repeat;
  background-size: var(--cinnabar-grain-tile) var(--cinnabar-grain-tile);
}

@media (prefers-reduced-transparency: reduce) {
  body [data-conversation-scroll] {
    background-image: none;
  }
}

/* ---- warm elevation ----------------------------------------------------
   DSH prints its shadows from three variables it declares on body AND on every
   descendant, so this restates the same selector and the same hairline; only
   the two blur passes change colour. !important is what survives the host
   re-injecting its sheet after this one — it applies to decoration only, and
   the whole stylesheet is disabled while the theme is off. */
body,
body * {
  --dsw-elevation-soft: var(--cinnabar-shadow-soft) !important;
  --dsw-elevation-panel: var(--cinnabar-shadow-panel) !important;
  --dsw-elevation-prominent: var(--cinnabar-shadow-prominent) !important;
}
`
}
