import { join } from 'node:path'
import { contrast, parseColor, toOklch } from '../color.mjs'
import { WHALE_PATH } from '../whale.mjs'
import { bootEntranceCss } from '../motion.mjs'
import { check, data, tokens, report, clientSource } from './context.mjs'

// --------------------------------------------------------------------------
// Loader protocol: factory MUST receive `require`
// --------------------------------------------------------------------------
//
// The module table passes `require` as the factory's argument. A factory written
// as `() => {...}` that calls require() anywhere throws ReferenceError the first
// time apply() runs — which took the whole page down once already.

// ---- motion layer ---------------------------------------------------------
// Every animation must sit behind prefers-reduced-motion, and the selection
// pair must stay above the text floor (it is a text background).

const motionGate = (report.motion?.contrast ?? [])
const motionBroken = motionGate.filter((c) => c.ratio < c.floor)
check(
  "selection colours pass their floor",
  motionGate.length === 2 && motionBroken.length === 0,
  motionBroken.length === 0
    ? motionGate.map((c) => c.pair.replace("selection-text on ", "") + " " + c.ratio.toFixed(1) + ":1").join(", ")
    : motionBroken.map((c) => c.pair + " " + c.ratio.toFixed(2)).join(", "),
)

const reducedMotionGuarded = /prefers-reduced-motion:\s*no-preference/.test(clientSource) && /prefers-reduced-motion:\s*reduce/.test(clientSource)
check(
  "motion respects reduced-motion",
  reducedMotionGuarded,
  reducedMotionGuarded ? "animations gated on no-preference" : "animations must be wrapped in a prefers-reduced-motion guard",
)

// A finished animation that keeps filling (`both` / `forwards`) leaves the
// element animated for its whole life. Chromium then stops treating it as a
// backdrop, and any `backdrop-filter` on it or its material drops out silently.
// Entrance animations must use `backwards`. The one exception is the first-load
// curtain: it fades itself out and the client half removes it on `animationend`,
// so it can never be a backdrop root — see the check right below.
const fillingEntrances = [...clientSource.matchAll(/animation:\s*cinnabar-[^;]*;/g)]
  .map((match) => match[0])
  .filter((declaration) => /\b(?:both|forwards)\b/.test(declaration) && !/cinnabar-boot-lift/.test(declaration))
check(
  'entrance animations keep no fill state',
  fillingEntrances.length === 0,
  fillingEntrances.length === 0
    ? 'every entrance ends with backwards (the curtain lifts then is removed)'
    : `${fillingEntrances.join(' ')} — a filling animation disables the popover backdrop-filter`,
)

// ---- first-load curtain ----------------------------------------------------
// It paints over an already-drawn shell, so the failure modes are specific:
// it must not outlive its animation (a stuck veil hides the whole app), it must
// honour both switches and reduced motion, and it must not replay on a theme
// switch. All four are asserted here, and the runtime behaviour in smoke.mjs.
const embeddedWhale = /const WHALE_PATH = ("(?:[^"\\]|\\.)*");/.exec(clientSource)?.[1]
const whaleMatches = embeddedWhale !== undefined && JSON.parse(embeddedWhale) === WHALE_PATH
const bootShips = /\.cinnabar-boot\s*\{/.test(clientSource) && /cinnabar-boot-mark/.test(clientSource) && whaleMatches
const bootPlayedOnce = /let bootPlayed = false/.test(clientSource) && /if \(!force && bootPlayed\) return/.test(clientSource)
check(
  'first-load curtain ships',
  bootShips && bootPlayedOnce,
  bootShips && bootPlayedOnce
    ? 'paper + official whale mark (path matches tools/whale.mjs) + bloom, played once'
    : !bootShips && embeddedWhale !== undefined
      ? 'stale whale path in lib/client.js — run node tools/build-client.mjs'
      : 'boot styles or the whale path missing from the injected bundle',
)

const bootComesDown = /"animationend"/.test(clientSource) && /BOOT_FALLBACK_MS/.test(clientSource) && /node\.remove\?\.\(\)/.test(clientSource)
const bootRespectsSwitches = /function readMotion\(\)/.test(clientSource) && /MOTION_KEY/.test(clientSource) && /prefers-reduced-motion: reduce/.test(clientSource)
check(
  'curtain cannot stick and honours the switches',
  bootComesDown && bootRespectsSwitches,
  bootComesDown && bootRespectsSwitches
    ? 'animationend + timeout removal; motion switch and reduced-motion both skip it'
    : `${bootComesDown ? '' : 'no removal path '}${bootRespectsSwitches ? '' : 'no motion switch / reduced-motion guard'}`.trim(),
)

const bootCss = bootEntranceCss()
const bootCompositorOnly = !/\bfilter\s*:/.test(bootCss)
  && /contain:\s*strict/.test(bootCss)
  && /doc\.hidden/.test(clientSource)
  && /pointerdown/.test(clientSource)
check(
  'boot curtain uses compositor-only animation',
  bootCompositorOnly,
  bootCompositorOnly
    ? 'no filter blur; contain: strict; visibility gate + keydown/pointerdown skip'
    : 'boot curtain must avoid filter blur, isolate with contain: strict, and support visibility/input handling',
)

// Menus and dialogs carry DSH's own translucent material: a 70% fill over
// `backdrop-filter: blur(40px)`. Animating the popover root (transform or
// opacity) makes it its own backdrop root, the blur stops applying, and the
// workspace list / composer labels read through the open panel. The host already
// runs a 40ms menu enter, so this layer must not animate popovers at all.
const animatedPopovers = /(?:data-menu-surface|role='menu'|role='dialog')\s*\{[^}]*animation:/.test(clientSource)
check(
  'popovers keep the host material',
  !animatedPopovers,
  animatedPopovers
    ? 'a menu/dialog rule animates the popover root — the frost will drop out'
    : 'menus and dialogs carry no theme animation',
)

const styleLayerRetractable = /style\.remove\(\)/.test(clientSource) && /function applyStyleLayer/.test(clientSource)
check(
  "style layer is retractable",
  styleLayerRetractable,
  styleLayerRetractable ? "one <style>, removed on dispose" : "the injected stylesheet must be removed when the plugin unloads",
)

// ---- dark surface ladder --------------------------------------------------
// "Do not ship a black layout": the dark reading surface must clear L 0.24
// (below that the warm tint disappears on most panels) and each step up the
// stack must gain enough lightness to read as a separate surface.

const darkSurface = tokens["--dsw-alias-bg-base"]?.dark
const darkSurfaceOklch = darkSurface ? toOklch(parseColor(darkSurface)) : null
check(
  "dark surface is ink, not black",
  darkSurfaceOklch !== null && darkSurfaceOklch.L >= 0.24 && darkSurfaceOklch.C >= 0.006,
  darkSurfaceOklch === null
    ? "no dark surface"
    : `${darkSurface} L=${darkSurfaceOklch.L.toFixed(3)} C=${darkSurfaceOklch.C.toFixed(3)}`,
)

const ladder = ["--dsw-specific-sidebar-fill", "--dsw-alias-bg-layer-1", "--dsw-alias-bg-layer-2", "--dsw-alias-bg-layer-3"]
const ladderL = [darkSurfaceOklch?.L, ...ladder.map((n) => (tokens[n]?.dark ? toOklch(parseColor(tokens[n].dark)).L : NaN))]
const steps = ladderL.slice(1).map((L, i) => L - ladderL[i])
const minStep = 0.025
check(
  "dark stack separates into layers",
  steps.every((d) => Number.isFinite(d) && d >= minStep),
  steps.map((d) => d.toFixed(3)).join(" / ") + " (min " + minStep + ")",
)
