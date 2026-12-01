import { join } from 'node:path'
import { check, pkg, data, tokens, baseline } from './context.mjs'

// --------------------------------------------------------------------------
// Every token still exists in the installed DSH
// --------------------------------------------------------------------------

const known = new Set([
  ...baseline.ramps,
  ...baseline.semantic,
  ...Object.keys(baseline.shiki.light),
  ...Object.keys(baseline.shiki.dark),
])

/** Non-colour declarations this theme may legitimately introduce. */
const INTRODUCED = new Set([
  ...Object.keys(data.typography ?? {}),
  ...Object.keys(data.radius ?? {}),
  '--shiki-foreground',
  '--shiki-background',
])

const missing = Object.keys(tokens).filter((name) => !known.has(name) && !INTRODUCED.has(name))
check(
  'tokens exist in installed DSH',
  missing.length === 0,
  missing.length === 0
    ? `baseline @deepseek-ai/dsh-client-ui-theme@${baseline.pkg.version}, ${known.size} names`
    : `gone upstream: ${missing.slice(0, 6).join(', ')}`,
)

// A failed upgrade usually surfaces as "some tokens vanished", which is correct
// but useless on its own: the fix is to find what they were renamed to. When a
// token is gone, print the baseline names that share a long prefix with it —
// that is what a rename looks like — so the repair starts from a candidate
// instead of from a full 228-name diff.
if (missing.length > 0) {
  const longestSharedPrefix = (a, b) => {
    let i = 0
    while (i < a.length && i < b.length && a[i] === b[i]) i++
    return i
  }
  console.log('\n── baseline drift ─────────────────────────────────────────────')
  console.log(`  installed @deepseek-ai/dsh-client-ui-theme@${baseline.pkg.version}`)
  console.log(`  ${missing.length} token(s) this theme writes no longer exist upstream:`)
  for (const name of missing) {
    const candidates = [...known]
      .filter((other) => !(other in tokens) && longestSharedPrefix(other, name) >= 10)
      .slice(0, 3)
    console.log(`    ${name}${candidates.length ? `  →  ${candidates.join(' | ')}` : ''}`)
  }
  console.log('  ↳ 先确认改名目标，再改 tools/palette.mjs 的 FAMILIES / TARGETS，然后重跑 palette。')
  console.log('───────────────────────────────────────────────────────────────\n')
}
