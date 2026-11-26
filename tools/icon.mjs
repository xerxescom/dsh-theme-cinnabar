/**
 * Draw the package icon: a page with a cinnabar ground and an ink spine.
 *
 * Why this shape and not a letterform: the theme's whole visual argument is
 * that every turn is a page — the round frame gives each Q&A a 12px-cornered
 * sheet with a 5px ink spine down the left edge. A 朱 seal was the first
 * attempt; it carries the name but not the idea, and its strokes merge below
 * 48px. The page-and-spine silhouette is two rectangles, so it survives every
 * size the plugin manager and the market draw it at (the market uses ~96px).
 *
 * Why it is drawn here instead of committed as hand-made art: the three colours
 * come from `tools/tokens.json`, so a palette change cannot leave the icon
 * showing last month's cinnabar. The geometry is fixed; the colours are the
 * part that would rot silently.
 *
 * Rendering: no canvas, no fonts, no browser. Every shape is a signed-distance
 * test against a 4× supersampled buffer, then box-downsampled to 180 px. That
 * buys smooth edges on the rounded corners without an anti-aliasing library,
 * and nothing depends on a font being installed.
 *
 *   node tools/icon.mjs            # writes assets/icon-180.png + assets/icon.json
 *
 * @module tools/icon
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseColor } from './color.mjs'
import { encodePng } from './png.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

/** Output size in pixels; the market card draws it at ~96 px, so this is 2×. */
const SIZE = 180
/** Supersample factor — the rounded corners are the reason this exists. */
const SS = 4

const { tokens } = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))

/** @param {string} name */
const rgba = (name) => {
  const [r, g, b, a] = parseColor(tokens[name].light)
  return [Math.round(r), Math.round(g), Math.round(b), Math.round((a ?? 1) * 255)]
}

const CINNABAR = rgba('--dsw-alias-state-business-primary')
const PAPER = rgba('--dsw-alias-bg-base')
const INK = rgba('--dsw-alias-label-primary')
const RULE = rgba('--dsw-alias-label-secondary')

// ---------------------------------------------------------------------------
// A tiny supersampled raster
// ---------------------------------------------------------------------------

const W = SIZE * SS
const pixels = new Uint8Array(W * W * 4)

/**
 * Fill every sample inside a rounded rectangle.
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} r
 * @param {number[]} color
 */
function roundRect(x, y, w, h, r, color) {
  const x0 = x * SS
  const y0 = y * SS
  const x1 = (x + w) * SS
  const y1 = (y + h) * SS
  const rad = r * SS
  for (let py = Math.floor(y0); py < Math.ceil(y1); py++) {
    for (let px = Math.floor(x0); px < Math.ceil(x1); px++) {
      // Distance from the corner arc centre, clamped to the straight edges.
      const cx = Math.min(Math.max(px + 0.5, x0 + rad), x1 - rad)
      const cy = Math.min(Math.max(py + 0.5, y0 + rad), y1 - rad)
      if ((px + 0.5 - cx) ** 2 + (py + 0.5 - cy) ** 2 > rad * rad) continue
      const i = (py * W + px) * 4
      pixels[i] = color[0]
      pixels[i + 1] = color[1]
      pixels[i + 2] = color[2]
      pixels[i + 3] = color[3]
    }
  }
}

// ---------------------------------------------------------------------------
// The mark: a page on a cinnabar ground, ink spine on its left edge
// ---------------------------------------------------------------------------

// Ground. A full-bleed tile rather than an inset seal: the card it sits on can
// be light or dark, and cinnabar stays legible on both.
roundRect(0, 0, SIZE, SIZE, 40, CINNABAR)

// The page.
const PAGE = { x: 44, y: 32, w: 92, h: 116, r: 10 }
roundRect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, PAGE.r, PAPER)

// The spine — the same left-edge bar the round frame puts on every turn.
roundRect(PAGE.x, PAGE.y, 14, PAGE.h, PAGE.r, INK)

// Three text rules, so the page reads as a page and not as a blank slab.
const RULE_X = PAGE.x + 28
for (const [y, w] of [
  [70, 46],
  [96, 46],
  [122, 32],
]) {
  roundRect(RULE_X, y, w, 6, 3, RULE)
}

// ---------------------------------------------------------------------------
// Downsample and write
// ---------------------------------------------------------------------------

const out = new Uint8Array(SIZE * SIZE * 4)
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    let r = 0
    let g = 0
    let b = 0
    let a = 0
    for (let sy = 0; sy < SS; sy++) {
      for (let sx = 0; sx < SS; sx++) {
        const i = ((y * SS + sy) * W + (x * SS + sx)) * 4
        r += pixels[i]
        g += pixels[i + 1]
        b += pixels[i + 2]
        a += pixels[i + 3]
      }
    }
    const n = SS * SS
    const o = (y * SIZE + x) * 4
    out[o] = Math.round(r / n)
    out[o + 1] = Math.round(g / n)
    out[o + 2] = Math.round(b / n)
    out[o + 3] = Math.round(a / n)
  }
}

const png = encodePng({ width: SIZE, height: SIZE, pixels: out })
writeFileSync(join(ROOT, 'assets', 'icon-180.png'), png)

// Record what the picture was drawn from. `check.mjs` compares both hashes, so
// a palette edit that was never re-rendered fails the build instead of shipping
// an icon in last month's cinnabar.
writeFileSync(
  join(ROOT, 'assets', 'icon.json'),
  `${JSON.stringify(
    {
      tokensSha256: createHash('sha256').update(readFileSync(join(HERE, 'tokens.json'))).digest('hex'),
      pngSha256: createHash('sha256').update(png).digest('hex'),
      bytes: png.length,
      size: SIZE,
    },
    null,
    2,
  )}\n`,
)

console.log(`wrote assets/icon-180.png (${png.length} bytes) — ${SIZE}×${SIZE}, page on cinnabar`)
