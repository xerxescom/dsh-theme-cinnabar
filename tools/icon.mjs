/**
 * Draw the package icon: a cinnabar seal with a paper-white 朱 cut out of it.
 *
 * Why it is drawn here instead of committed as hand-made art: the two colours
 * come from `tools/tokens.json`, so a palette change cannot leave the icon
 * showing last month's cinnabar. Nothing else about the picture is derived —
 * the glyph is a fixed set of strokes — but the colours are the same values the
 * theme paints with, which is the part that would rot silently.
 *
 * Rendering: no canvas, no fonts, no browser. Every shape is a signed-distance
 * test against a 4× supersampled buffer, then box-downsampled to 180 px. That
 * buys smooth edges on the diagonals without an anti-aliasing library, and the
 * glyph is stroke geometry rather than text, so it renders the same on a
 * machine with no CJK font installed.
 *
 *   node tools/icon.mjs            # writes assets/icon-180.png
 *
 * The seal is the theme's own mark: the settings row carries a 12 px cinnabar
 * square, the welcome page stamps the whale into one, and the sidebar marks a
 * running session with a 2 px cinnabar bar. A square seal is the one shape all
 * of them share.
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
/** Supersample factor — the diagonals are the reason this exists. */
const SS = 4

const { tokens } = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))

/** @param {string} name */
const rgba = (name) => {
  const [r, g, b, a] = parseColor(tokens[name].light)
  return [Math.round(r), Math.round(g), Math.round(b), Math.round((a ?? 1) * 255)]
}

const PAPER = rgba('--dsw-alias-bg-base')
const CINNABAR = rgba('--dsw-alias-state-business-primary')

// ---------------------------------------------------------------------------
// A tiny supersampled raster
// ---------------------------------------------------------------------------

const W = SIZE * SS
const pixels = new Uint8Array(W * W * 4)

/** @param {number[]} color */
function clear(color) {
  for (let i = 0; i < W * W; i++) {
    pixels[i * 4] = color[0]
    pixels[i * 4 + 1] = color[1]
    pixels[i * 4 + 2] = color[2]
    pixels[i * 4 + 3] = color[3]
  }
}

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
      const inside = (px + 0.5 - cx) ** 2 + (py + 0.5 - cy) ** 2 <= rad * rad
      if (!inside) continue
      const i = (py * W + px) * 4
      pixels[i] = color[0]
      pixels[i + 1] = color[1]
      pixels[i + 2] = color[2]
      pixels[i + 3] = color[3]
    }
  }
}

/**
 * Fill a stroke with round caps: every sample within `width / 2` of the
 * segment counts as ink.
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {number} width
 * @param {number[]} color
 */
function stroke(x1, y1, x2, y2, width, color) {
  const ax = x1 * SS
  const ay = y1 * SS
  const bx = x2 * SS
  const by = y2 * SS
  const half = (width * SS) / 2
  const minX = Math.floor(Math.min(ax, bx) - half)
  const maxX = Math.ceil(Math.max(ax, bx) + half)
  const minY = Math.floor(Math.min(ay, by) - half)
  const maxY = Math.ceil(Math.max(ay, by) + half)
  const dx = bx - ax
  const dy = by - ay
  const lengthSq = dx * dx + dy * dy
  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const sx = px + 0.5
      const sy = py + 0.5
      const t = lengthSq === 0 ? 0 : Math.min(1, Math.max(0, ((sx - ax) * dx + (sy - ay) * dy) / lengthSq))
      const nx = ax + t * dx - sx
      const ny = ay + t * dy - sy
      if (nx * nx + ny * ny > half * half) continue
      const i = (py * W + px) * 4
      pixels[i] = color[0]
      pixels[i + 1] = color[1]
      pixels[i + 2] = color[2]
      pixels[i + 3] = color[3]
    }
  }
}

// ---------------------------------------------------------------------------
// The mark
// ---------------------------------------------------------------------------

clear(PAPER)

// The seal: a square, slightly inset, with a radius small enough to stay a
// square at 96 px.
const INSET = 12
roundRect(INSET, INSET, SIZE - INSET * 2, SIZE - INSET * 2, 18, CINNABAR)

// 朱, as six strokes in a 180-unit box. Proportions follow the printed
// character rather than a font: the top 丿 sits above the first horizontal, the
// second horizontal is the widest, the vertical runs from the first horizontal
// past the second, and the two lower diagonals leave the vertical at about
// two-thirds height.
const INK = 11.5
stroke(97, 42, 81, 51, 8.5, PAPER) // 丿
stroke(70, 62, 110, 62, INK, PAPER) // 一 (short)
stroke(59, 82, 121, 82, INK, PAPER) // 一 (long)
stroke(90, 62, 90, 124, INK, PAPER) // 丨
stroke(90, 98, 67, 123, 9.5, PAPER) // 丿
stroke(90, 98, 113, 120, 9.5, PAPER) // 丶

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

console.log(`wrote assets/icon-180.png (${png.length} bytes) — ${SIZE}×${SIZE}, seal ${CINNABAR.slice(0, 3).join(',')}`)
