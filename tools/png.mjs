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
import { deflateSync, inflateSync } from 'node:zlib'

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

/** Paeth predictor for PNG scanline reconstruction. */
function paeth(a, b, c) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  return pb <= pc ? b : c
}

/**
 * Decode an 8-bit non-interlaced RGB or RGBA PNG into an RGBA buffer.
 * @param {Buffer | Uint8Array} input
 * @returns {{ width: number, height: number, pixels: Uint8Array }}
 */
export function decodePng(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input)
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (buf.length < 8 || !buf.subarray(0, 8).equals(sig)) throw new Error('无效的 PNG 文件头')
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 0
  const idatParts = []
  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset)
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii')
    const dataStart = offset + 8
    const dataEnd = dataStart + length
    if (dataEnd + 4 > buf.length) throw new Error(`PNG 块截断：${type}`)
    const data = buf.subarray(dataStart, dataEnd)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'IDAT') {
      idatParts.push(data)
    } else if (type === 'IEND') {
      break
    }
    offset = dataEnd + 4
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
    throw new Error(`暂不支持的 PNG 格式（depth=${bitDepth}, colorType=${colorType}, interlace=${interlace}）`)
  }
  const bpp = colorType === 6 ? 4 : 3
  const stride = width * bpp
  const inflated = inflateSync(Buffer.concat(idatParts))
  const expectedLen = (stride + 1) * height
  if (inflated.length !== expectedLen) throw new Error(`PNG 扫描线长度不匹配（${inflated.length} !== ${expectedLen}）`)

  const decoded = new Uint8Array(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (stride + 1)]
    const rowStart = y * (stride + 1) + 1
    const dstStart = y * stride
    const prevStart = (y - 1) * stride
    for (let x = 0; x < stride; x++) {
      const raw = inflated[rowStart + x]
      const left = x >= bpp ? decoded[dstStart + x - bpp] : 0
      const up = y > 0 ? decoded[prevStart + x] : 0
      const upLeft = y > 0 && x >= bpp ? decoded[prevStart + x - bpp] : 0
      let value = raw
      if (filter === 1) value = (raw + left) & 0xff
      else if (filter === 2) value = (raw + up) & 0xff
      else if (filter === 3) value = (raw + ((left + up) >> 1)) & 0xff
      else if (filter === 4) value = (raw + paeth(left, up, upLeft)) & 0xff
      else if (filter !== 0) throw new Error(`未知 PNG 滤波器：${filter}`)
      decoded[dstStart + x] = value
    }
  }

  if (bpp === 4) return { width, height, pixels: decoded }
  const rgba = new Uint8Array(width * height * 4)
  for (let i = 0, j = 0; i < width * height; i++, j += 3) {
    const o = i * 4
    rgba[o] = decoded[j]
    rgba[o + 1] = decoded[j + 1]
    rgba[o + 2] = decoded[j + 2]
    rgba[o + 3] = 255
  }
  return { width, height, pixels: rgba }
}

/**
 * Compare two decoded RGBA canvases and emit a cinnabar-highlighted diff PNG.
 * @param {{ width: number, height: number, pixels: Uint8Array }} current
 * @param {{ width: number, height: number, pixels: Uint8Array }} baseline
 * @param {{ threshold?: number }} [opts]
 */
export function diffPng(current, baseline, { threshold = 2 } = {}) {
  const totalPixels = Math.max(current.width * current.height, baseline.width * baseline.height)
  if (current.width !== baseline.width || current.height !== baseline.height) {
    return { width: current.width, height: current.height, totalPixels, changedPixels: totalPixels, diffRatio: 1, diffPngBuffer: null, sizeMismatch: true }
  }
  const { width, height, pixels: a } = current
  const b = baseline.pixels
  const out = new Uint8Array(width * height * 4)
  let changedPixels = 0
  for (let i = 0; i < a.length; i += 4) {
    const delta = Math.max(
      Math.abs(a[i] - b[i]),
      Math.abs(a[i + 1] - b[i + 1]),
      Math.abs(a[i + 2] - b[i + 2]),
      Math.abs(a[i + 3] - b[i + 3]),
    )
    if (delta > threshold) {
      changedPixels++
      out[i] = 224
      out[i + 1] = 49
      out[i + 2] = 33
      out[i + 3] = 255
    } else {
      const lum = Math.round(0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2])
      const muted = Math.round(255 - (255 - lum) * 0.25)
      out[i] = muted
      out[i + 1] = muted
      out[i + 2] = muted
      out[i + 3] = 255
    }
  }
  return {
    width,
    height,
    totalPixels,
    changedPixels,
    diffRatio: totalPixels > 0 ? changedPixels / totalPixels : 0,
    diffPngBuffer: encodePng({ width, height, pixels: out }),
    sizeMismatch: false,
  }
}
