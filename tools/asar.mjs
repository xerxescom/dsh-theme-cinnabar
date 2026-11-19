/**
 * A minimal reader for Electron's `.asar` archive.
 *
 * The desktop host ships its own DSH — including the `@deepseek-ai/*` client
 * packages this theme derives its baseline from — *inside* `resources/app.asar`.
 * Plain Node cannot `fs.readFile` a path that crosses an archive, and the
 * toolchain here deliberately has no dependencies, so this module reads the
 * archive format directly: an 8-byte size header, a JSON directory listing, and
 * file bytes stored contiguously after it.
 *
 * Two properties matter for the caller:
 *
 *   1. **Reads are exact.** A missing entry returns `null` rather than throwing,
 *      so `tools/baseline.mjs` can keep its "try the next candidate" loop.
 *   2. **The archive is opened once.** Every `read` reuses the parsed index and
 *      the open descriptor; the tools read a handful of bundles per run.
 *
 * The format is stable and documented by Electron; this file only implements
 * the subset the theme toolchain needs (`read` a file, `list` a directory).
 * @module tools/asar
 */
import { existsSync, openSync, readFileSync, readdirSync, readSync, statSync } from 'node:fs'

/** @type {Map<string, { fd: number, dataStart: number, index: any }>} */
const archives = new Map()

/**
 * Split a path that crosses an asar archive into the archive and the entry
 * path inside it. Returns `null` for an ordinary filesystem path.
 * @param {string} path
 * @returns {{ asar: string, inner: string } | null}
 */
export function splitAsarPath(path) {
  const match = /^(.*?\.asar)[\\/](.+)$/i.exec(path)
  if (match === null) return null
  return { asar: match[1], inner: match[2].replace(/\\/g, '/') }
}

/**
 * Open (or reuse) one archive's directory index.
 * @param {string} asar
 * @returns {{ fd: number, dataStart: number, index: any }}
 */
function openArchive(asar) {
  const cached = archives.get(asar)
  if (cached !== undefined) return cached

  const fd = openSync(asar, 'r')
  const head = Buffer.alloc(8)
  readSync(fd, head, 0, 8, 0)
  const headerSize = head.readUInt32LE(4)
  const header = Buffer.alloc(headerSize)
  readSync(fd, header, 0, headerSize, 8)

  // The header is a V8 pickle wrapper around the directory JSON: locate the
  // JSON object itself and brace-match it (a regex would cut at the first `}`
  // inside a filename).
  const raw = header.toString('utf8')
  const start = raw.indexOf('{"file')
  if (start < 0) throw new Error(`asar header has no file table: ${asar}`)
  let depth = 0
  let inString = false
  let escaped = false
  let end = -1
  for (let i = start; i < raw.length; i += 1) {
    const ch = raw[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) {
        end = i + 1
        break
      }
    }
  }
  if (end < 0) throw new Error(`asar header JSON is unterminated: ${asar}`)

  const record = { fd, dataStart: 8 + headerSize, index: JSON.parse(raw.slice(start, end)) }
  archives.set(asar, record)
  return record
}

/**
 * Walk the directory tree to one entry.
 * @param {any} index
 * @param {string} inner Slash-separated entry path.
 * @returns {any | null}
 */
function entryOf(index, inner) {
  const parts = inner.split('/').filter((part) => part.length > 0)
  let node = index
  for (const part of parts) {
    if (node?.files === undefined) return null
    node = node.files[part]
    if (node === undefined) return null
  }
  return node
}

/**
 * Read one file out of an archive, or `null` when the entry is absent.
 * @param {string} asar
 * @param {string} inner
 * @returns {Buffer | null}
 */
export function readFromAsar(asar, inner) {
  const { fd, dataStart, index } = openArchive(asar)
  const entry = entryOf(index, inner)
  if (entry === null || entry.files !== undefined) return null
  const size = Number(entry.size)
  const buffer = Buffer.alloc(size)
  readSync(fd, buffer, 0, size, dataStart + Number(entry.offset))
  return buffer
}

/**
 * List a directory inside an archive, or `null` when it is not a directory.
 * @param {string} asar
 * @param {string} inner
 * @returns {string[] | null}
 */
export function listFromAsar(asar, inner) {
  const { index } = openArchive(asar)
  const entry = entryOf(index, inner)
  if (entry === null || entry.files === undefined) return null
  return Object.keys(entry.files)
}

/**
 * Read a file at an ordinary path or an `…/app.asar/<entry>` path.
 * @param {string} path
 * @returns {Buffer | null}
 */
export function readFileSmart(path) {
  const split = splitAsarPath(path)
  if (split === null) return existsSync(path) ? readFileSync(path) : null
  if (!existsSync(split.asar)) return null
  return readFromAsar(split.asar, split.inner)
}

/**
 * Read a UTF-8 file at an ordinary or asar path.
 * @param {string} path
 * @returns {string | null}
 */
export function readTextSmart(path) {
  const buffer = readFileSmart(path)
  return buffer === null ? null : buffer.toString('utf8')
}

/**
 * List a directory at an ordinary or asar path, or `null` when it is absent.
 * @param {string} path
 * @returns {string[] | null}
 */
export function listDirSmart(path) {
  const split = splitAsarPath(path)
  if (split === null) {
    try {
      return statSync(path).isDirectory() ? readdirSync(path) : null
    } catch {
      return null
    }
  }
  if (!existsSync(split.asar)) return null
  return listFromAsar(split.asar, split.inner)
}
