import { check, data, tokens, clientSource } from './context.mjs'

// --------------------------------------------------------------------------
// The client bundle carries exactly the same tokens
// --------------------------------------------------------------------------

const lightBlock = /const PALETTE_LIGHT = \{([\s\S]*?)\n\t\t\};/.exec(clientSource)
const darkBlock = /const PALETTE_DARK = \{([\s\S]*?)\n\t\t\};/.exec(clientSource)
const collect = (block) => {
  const set = new Set()
  if (block !== null) for (const m of block[1].matchAll(/"(--[a-z0-9-]+)":/g)) set.add(m[1])
  return set
}
const lightEmbedded = collect(lightBlock)
const darkEmbedded = collect(darkBlock)
const nonColourNames = [...Object.keys(data.typography ?? {}), ...Object.keys(data.radius ?? {})]
const paletteNames = new Set([...Object.keys(tokens), ...nonColourNames])
const missingLight = Object.keys(tokens).filter((name) => !lightEmbedded.has(name))
const missingDark = Object.keys(tokens).filter((name) => !darkEmbedded.has(name))
const extraLight = [...lightEmbedded].filter((name) => !paletteNames.has(name))
const extraDark = [...darkEmbedded].filter((name) => !paletteNames.has(name))
const paletteProblems = missingLight.length + missingDark.length + extraLight.length + extraDark.length
check(
  'client bundle carries both palettes',
  lightBlock !== null && darkBlock !== null && paletteProblems === 0,
  lightBlock === null || darkBlock === null
    ? 'PALETTE block not found'
    : paletteProblems === 0
      ? lightEmbedded.size + ' light + ' + darkEmbedded.size + ' dark'
      : 'light missing ' + missingLight.length + ', dark missing ' + missingDark.length + ', extra ' + (extraLight.length + extraDark.length),
)
