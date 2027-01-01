/**
 * File hygiene: does the built bundle still compile, and does the tree use the
 * line endings `.gitattributes` promises?
 *
 * Two failures from this project's history, both caught late:
 *
 * 1. **A backtick inside a CSS template literal.** A comment mentioned
 *    `` `:has()` ``, which closed the template early; the report was
 *    "Unexpected identifier" pointing at prose, not at code. (That one is caught
 *    by importing `tools/motion.mjs`, which every tool already does.)
 * 2. **A bundle that does not parse.** `lib/client.js` is assembled from string
 *    arrays, so a dropped comma is a syntax error that only appears in the
 *    generated file, with a line number that means nothing in the generator.
 *    This compiles it without executing it.
 * 3. **CRLF in the working copy.** `.gitattributes` says `eol=lf`; a CRLF file
 *    produces a `git status` entry whose diff is empty (the stat cache calls it
 *    dirty, the content is identical).
 *
 * Compilation is done in-process (`vm.Script`), deliberately: spawning
 * `node --check` fails with EPERM under the file sandbox, and a guard that only
 * works outside the sandbox is not a guard.
 *
 *   node tools/syntax.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const SKIP = new Set(['node_modules', '.git', '.tmp', 'tmp', '.idea'])

/**
 * Whether a directory holds repository content.
 *
 * Hidden directories are never content: they are VCS state, an IDE project, or
 * a package-manager cache. The last one earned this rule — running `dsh plugin`
 * from the checkout makes pnpm drop a `.pnpm-store/` here, and a store with a
 * pruned project directory makes `statSync` throw ENOENT mid-walk. A hygiene
 * gate that a cache can break is not a gate.
 */
const isContentDir = (name) => !SKIP.has(name) && !name.startsWith('.')

function walk(pred, dir = ROOT, out = []) {
  for (const name of readdirSync(dir)) {
    if (!isContentDir(name)) continue
    const full = join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) walk(pred, full, out)
    else if (pred(name)) out.push(relative(ROOT, full))
  }
  return out
}

const failures = []

// 1. The generated bundle must compile. This is the file whose errors cannot be
//    traced back to a line in tools/build-client.mjs, so it gets its own check.
const bundle = join(ROOT, 'lib', 'client.js')
try {
  new Script(readFileSync(bundle, 'utf8'), { filename: 'lib/client.js' })
} catch (error) {
  const where = error.stack?.split('\n').slice(0, 3).join('\n    ') ?? String(error)
  failures.push(`lib/client.js does not compile:\n    ${where}\n    (the generator builds it from string arrays — look for an unbalanced bracket in tools/build-client.mjs)`)
}

// 2. The generated preview.html inline script must also parse cleanly (catches
//    escaped-newline or template-literal mistakes inside tools/preview.mjs).
const previewFile = join(ROOT, 'preview.html')
let previewChecked = false
if (existsSync(previewFile)) {
  const html = readFileSync(previewFile, 'utf8')
  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  if (match) {
    try {
      new Script(match[1], { filename: 'preview.html:<script>' })
      previewChecked = true
    } catch (error) {
      const where = error.stack?.split('\n').slice(0, 3).join('\n    ') ?? String(error)
      failures.push(`preview.html inline <script> does not compile:\n    ${where}`)
    }
  }
}

// 3. Line endings.
const crlf = []
for (const file of walk((name) => /\.(mjs|js|md|json|yml|css|html)$/.test(name) || name === 'NOTICE')) {
  if (readFileSync(join(ROOT, file)).includes(0x0d)) crlf.push(file)
}
if (crlf.length > 0) {
  failures.push(`CRLF line endings (the repo is eol=lf):\n    ${crlf.slice(0, 10).join('\n    ')}`)
}

if (failures.length > 0) {
  for (const failure of failures) console.error(` FAIL  ${failure}`)
  console.error(`\n${failures.length} hygiene failure(s)`)
  process.exit(1)
}

console.log('  ok   lib/client.js compiles')
if (previewChecked) console.log('  ok   preview.html inline script compiles')
console.log(`  ok   ${walk((name) => /\.(mjs|js|md|json|yml|css|html)$/.test(name) || name === 'NOTICE').length} text file(s) use LF`)
