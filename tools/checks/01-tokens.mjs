import { join } from 'node:path'
import { check, tokens } from './context.mjs'

// --------------------------------------------------------------------------
// Shape of tokens.json
// --------------------------------------------------------------------------

const shapeErrors = []
const seen = new Set()
for (const [name, pair] of Object.entries(tokens)) {
  if (seen.has(name)) shapeErrors.push(`duplicate key ${name}`)
  seen.add(name)
  if (!/^--(dsw|dsh|shiki)-[a-z0-9-]+$/.test(name)) shapeErrors.push(`bad token name ${name}`)
  if (pair === null || typeof pair !== 'object') {
    shapeErrors.push(`${name} is not a {light,dark} pair`)
    continue
  }
  for (const mode of ['light', 'dark']) {
    if (typeof pair[mode] !== 'string' || pair[mode].length === 0) shapeErrors.push(`${name} missing ${mode}`)
  }
}
check('tokens.json shape', shapeErrors.length === 0, shapeErrors.slice(0, 5).join('; ') || `${seen.size} tokens`)
