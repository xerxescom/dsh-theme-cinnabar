import { isColor, parseColor } from '../color.mjs'
import { check, tokens } from './context.mjs'

// --------------------------------------------------------------------------
// Surface: solid background is opaque, overlay is a translucency of it
// --------------------------------------------------------------------------

const surface = tokens['--dsw-alias-bg-base']
check(
  'reading surface is opaque',
  isColor(surface?.light ?? '') && isColor(surface?.dark ?? '') && (parseColor(surface.light)[3] ?? 1) === 1,
  `${surface?.light} / ${surface?.dark}`,
)
