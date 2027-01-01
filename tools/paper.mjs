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
import { encodePng } from './png.mjs'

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
   * Legacy reference strength per scheme (preserved for diagnostics/docs).
   * Actual rendered grain is baked into deterministic seamless PNG tiles below
   * so scrolling long sessions never re-runs an SVG `feTurbulence` filter.
   */
  grain: { light: 0.16, dark: 0.12 },
  /** Maximum per-pixel alpha (0–255) for the baked seamless PNG grain tile. */
  grainAlpha: { light: 14, dark: 11 },
  /** Discrete tonal levels around neutral mid-point for crisp, tiny PNG compression. */
  grainLevels: 4,
  /** Deterministic seeds for light and dark paper grain tiles. */
  grainSeed: { light: 0xc144ab01, dark: 0xc144ab02 },
  /** Tile size of the noise, in CSS pixels. Small tiles repeat visibly, so keep
   *  the tile larger than one line of text. */
  grainTilePx: 128,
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
 * A deterministic, seamlessly tileable two-octave paper grain PNG data URI.
 *
 * Pre-baking the noise into a tiny PNG at build time keeps the bundle 100%
 * offline and reproducible while eliminating runtime SVG `feTurbulence` filter
 * rasterisation during long-session scrolling. Black and white pixels balance
 * symmetrically around zero so mean surface luminance does not drift.
 *
 * @param {number} maxAlpha 0–255 maximum opacity of a grain fleck.
 * @param {number} seed 32-bit PRNG seed.
 * @returns {string}
 */
function grainTilePng(maxAlpha, seed) {
  const size = PAPER.grainTilePx
  const half = size >> 1
  const levels = PAPER.grainLevels
  let s = seed >>> 0
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
  const fineGrid = new Float32Array(size * size)
  const coarseGrid = new Float32Array(half * half)
  for (let i = 0; i < fineGrid.length; i++) fineGrid[i] = rand()
  for (let i = 0; i < coarseGrid.length; i++) coarseGrid[i] = rand()
  const sampleBilinear = (grid, n, x, y) => {
    const x0 = Math.floor(x) % n
    const y0 = Math.floor(y) % n
    const x1 = (x0 + 1) % n
    const y1 = (y0 + 1) % n
    const fx = x - Math.floor(x)
    const fy = y - Math.floor(y)
    const top = grid[y0 * n + x0] * (1 - fx) + grid[y0 * n + x1] * fx
    const bot = grid[y1 * n + x0] * (1 - fx) + grid[y1 * n + x1] * fx
    return top * (1 - fy) + bot * fy
  }
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fine = fineGrid[y * size + x]
      const left = fineGrid[y * size + ((x + size - 1) % size)]
      const coarse = sampleBilinear(coarseGrid, half, x * 0.5, y * 0.5)
      // Light horizontal bias reads softly as laid paper fibre rather than digital static.
      const v = 0.45 * fine + 0.2 * left + 0.35 * coarse
      const q = Math.round((v - 0.5) * levels) / levels
      const idx = (y * size + x) * 4
      const val = q < 0 ? 0 : 255
      const a = Math.round(Math.min(1, Math.abs(q) * 2) * maxAlpha)
      pixels[idx] = val
      pixels[idx + 1] = val
      pixels[idx + 2] = val
      pixels[idx + 3] = a
    }
  }
  const png = encodePng({ width: size, height: size, pixels })
  return `url("data:image/png;base64,${png.toString('base64')}")`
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
    out[mode] = {
      grainOpacity: PAPER.grain[mode],
      grain: grainTilePng(PAPER.grainAlpha[mode], PAPER.grainSeed[mode]),
      shadows,
      surface,
    }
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
   blurs text nor changes what a backdrop-filter samples. Turned off under
   reduced transparency. */
body [data-conversation-scroll] {
  background-image: var(--cinnabar-grain);
  background-repeat: repeat;
  background-size: var(--cinnabar-grain-tile) var(--cinnabar-grain-tile);
}

body[data-cinnabar-paper="off"] [data-conversation-scroll] {
  background-image: none;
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
