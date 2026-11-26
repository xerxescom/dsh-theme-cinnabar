/**
 * A minimal PNG encoder — the one piece of raster plumbing the toolchain needs
 * twice (the palette card and the package icon) and that Node cannot do alone
 * without a dependency.
 *
 * Only what is used is implemented: 8-bit RGBA, one IDAT, no interlacing, no
 * palette, no ancillary chunks. `deflateSync` does the compression, so the
 * output is a normal PNG that any decoder reads; the earlier "stored blocks
 * only" note in `render-preview.mjs` was about not needing a compressor, and
 * zlib has shipped with Node the whole time.
 *
 * @module tools/png
 */
import { deflateSync } from 'node:zlib'

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

/** @param {Uint8Array} bytes */
function crc32(bytes) {
  let c = 0xffffffff
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/**
 * @param {string} type Four ASCII bytes.
 * @param {Buffer} data
 */
function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const typeBytes = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])))
  return Buffer.concat([length, typeBytes, data, crc])
}

/**
 * Encode an RGBA canvas as a PNG.
 * @param {{ width: number, height: number, pixels: Uint8Array }} canvas
 * @returns {Buffer}
 */
export function encodePng(canvas) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(canvas.width, 0)
  header.writeUInt32BE(canvas.height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  const raw = Buffer.alloc((canvas.width * 4 + 1) * canvas.height)
  for (let y = 0; y < canvas.height; y++) {
    raw[y * (canvas.width * 4 + 1)] = 0
    canvas.pixels.subarray(y * canvas.width * 4, (y + 1) * canvas.width * 4).forEach((v, i) => {
      raw[y * (canvas.width * 4 + 1) + 1 + i] = v
    })
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
