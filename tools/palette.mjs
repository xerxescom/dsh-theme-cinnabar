/**
 * Generates the palette from the installed baseline.
 *
 * The theme is defined by one rule — **readability first, then the tilt**:
 *
 *   1. Read the baseline from the running harness (tools/baseline.mjs).
 *   2. Recolour each family in OKLCH keeping WCAG *luminance* — hue and chroma
 *      move, lightness does not, so contrast is preserved by construction.
 *   3. Write the ramp members and the semantic tokens that alias them.
 *   4. Style the leftovers: the literal-hex semantic tokens that no ramp feeds,
 *      the code-highlight colours, and the non-colour axes (`--dsh-*` font
 *      stacks and radii, which the user-facing font setting reads through).
 *   5. Run the readability gate over every conversation pair. Any pair that the
 *      baseline already passes must still pass; the 28 pairs that matter for
 *      reading a session carry a hard minimum.
 *
 * Outputs: tools/tokens.json (data), tools/report.json (evidence), stdout (summary).
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readBaseline, resolveToken, resolveWithSource } from './baseline.mjs'
import {
  apcaContrast,
  composite,
  contrast,
  isColor,
  luminance,
  oklchToSrgb,
  parseColor,
  remap,
  toHex,
  toOklch,
} from './color.mjs'
import { deriveProse } from './prose.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

// ---------------------------------------------------------------------------
// Strategy constants — change these to re-tune the theme, then rerun.
// ---------------------------------------------------------------------------

/**
 * Colour families by ramp prefix (two entries share `--dsw-static-neutral-` and
 * are told apart by their next segment, longest prefix wins).
 *
 * Direction: **warm ink with a cinnabar accent** (暖墨 + 朱砂).
 *
 *   - The stone ladder is a warm charcoal-ink neutral at 80° instead of a blue
 *     grey: at these chroma levels (0.006–0.015) the tint is barely measurable as
 *     colour, but it is what separates paper-ink from "SaaS blue grey".
 *   - The accent is cinnabar (朱砂) at 30°, not blue. Cinnabar is the one colour
 *     in the set that may stay saturated: it carries links, the business state
 *     and the focus ring, so it needs to read as *red, and loud*.
 *   - Every other rainbow family is pushed away from the accent hue so code and
 *     state colours never compete with the brand red.
 */
export const FAMILIES = {
  '--dsw-static-neutral-bluish': { hue: 80, chroma: 0.7, label: 'ink' },
  // Accent seed. Baseline values here are blue; the remap lands them on cinnabar.
  // `minChroma` keeps the red saturated through the contrast search, which
  // otherwise collapses it into a washed salmon as it moves toward the target.
  '--dsw-static-deepseek': { hue: 30, chroma: 1.6, minChroma: 0.2, label: 'cinnabar' },
  // Surfaces. `#fff` carries no chroma to tint, so both get an explicit floor
  // value and a light-mode lightness cap: the paper surface must sit just below
  // pure white for the warmth to be measurable at all (OKLCH 0.98 ≈ #fbf7f0).
  '--dsw-static-neutral-bluish-00': { hue: 80, chroma: 1, minChroma: 0.011, lightnessCap: { light: 0.978 }, label: 'paper' },
  '--dsw-static-neutral-00': { hue: 80, chroma: 1, minChroma: 0.011, lightnessCap: { light: 0.978 }, label: 'paper' },
  // The ash family paints the dark cards, bubbles and inputs. Its baseline
  // chroma is ~0.002, which the `chroma` multiplier cannot lift into visibility,
  // so it gets a floor like the paper family — otherwise dark mode is grey, and
  // grey is the whole "flat black layout" problem.
  '--dsw-static-neutral-': { hue: 80, chroma: 2.2, minChroma: 0.008, label: 'ash' },
  // Code/UI secondary hue, kept far from the accent so it never reads as a link.
  '--dsw-static-blue': { hue: 250, chroma: 1.0, label: 'slate-blue' },
  '--dsw-static-violet': { hue: 300, chroma: 0.9, label: 'violet' },
}

/** Families the theme leaves exactly as the baseline defines them. */
/**
 * Accent presets (墨韵系列). Every preset shares the warm paper / warm ink
 * neutral ladder and only moves the accent seed, accent hover wash, link
 * syntax token, and accent contrast ceiling. Each preset is solved through the
 * exact same readability, reading-surface, motion, and high-contrast gates.
 */
export const ACCENTS = {
  cinnabar: { id: 'cinnabar', name: '朱砂', hue: 30, chroma: 1.6, minChroma: 0.2, maxLightness: { light: 0.52, dark: 0.70 } },
  indigo: { id: 'indigo', name: '靛青', hue: 248, chroma: 1.25, minChroma: 0.13, maxLightness: { light: 0.52, dark: 0.76 } },
  pine: { id: 'pine', name: '竹青', hue: 158, chroma: 1.1, minChroma: 0.10, maxLightness: { light: 0.50, dark: 0.74 } },
  ink: { id: 'ink', name: '松烟', hue: 80, chroma: 0.25, minChroma: 0.012, maxLightness: { light: 0.48, dark: 0.74 } },
}

export const PRESERVED_FAMILIES = ['--dsw-static-green', '--dsw-static-amber', '--dsw-static-red']

/**
 * Accent families are nudged in lightness to survive their own backdrop:
 * slightly darker in light mode, slightly lighter in dark mode.
 */
const ACCENT_TILT = { light: -0.012, dark: 0.008 }

/**
 * Semantic tokens that keep the baseline role but move to a themed hue.
 * Hover washes follow the neutral tint instead of staying blue.
 */
export const SEMANTIC_HUES = {
  '--dsw-alias-interactive-bg-hover': { hue: 80, chroma: 0.7 },
  '--dsw-alias-interactive-bg-active': { hue: 80, chroma: 0.7 },
  '--dsw-alias-interactive-bg-hover-accent': { hue: 30, chroma: 1.4 },
  '--dsw-alias-button-tool-bar-fill': { hue: 80, chroma: 0.6 },
  '--dsw-alias-button-tool-bar-hover': { hue: 80, chroma: 0.6 },
  '--dsw-alias-menu-group-header-fill': { hue: 80, chroma: 0.7 },
  '--dsw-alias-bg-mask-drop': { hue: 80, chroma: 0.7 },
  '--dsw-alias-chart-messages': { hue: 235, chroma: 0.65 },
  '--dsw-alias-chart-tools': { hue: 305, chroma: 0.62 },
  '--dsw-alias-hovercard-state-done': { hue: 305, chroma: 0.62 },
}

/** Literal-hex semantic tokens that should follow a ramp value instead. */
const LITERAL_ALIASES = {
  '--dsw-alias-border-inverted': '--dsw-static-neutral-bluish-00',
  '--dsw-alias-border-inverted2': '--dsw-static-neutral-bluish-50',
  '--dsw-alias-brand-primary-new-colorprimary-new-color': '--dsw-static-deepseek-500',
}

/**
 * Code-highlight roles. A syntax scheme needs at least four distinguishable
 * hues to stay readable across a long code block. With the brand accent on
 * cinnabar (30°), the warm slot goes to amber and keywords take violet-magenta,
 * so highlighted keywords do not look like links.
 */
export const SHIKI_ROLES = {
  '--shiki-token-constant': { hue: 250, chroma: 1.0, altHue: 205 },
  '--shiki-token-string': { hue: 150, chroma: 0.9, altHue: 115 },
  '--shiki-token-string-expression': { hue: 150, chroma: 0.9, altHue: 115 },
  '--shiki-token-comment': { hue: 80, chroma: 0.5 },
  '--shiki-token-keyword': { hue: 335, chroma: 1.0, altHue: 315 },
  '--shiki-token-parameter': { hue: 55, chroma: 0.9, altHue: 75 },
  '--shiki-token-function': { hue: 285, chroma: 0.95, altHue: 315 },
  '--shiki-token-punctuation': { hue: 80, chroma: 0.35 },
  '--shiki-token-link': { hue: 30, chroma: 1.6 },
}

/**
 * JSON tree viewer roles (DSH 0.4 `JsonTree.module.css` renders over
 * `--dsw-alias-bg-layer-1`). Hues mirror `SHIKI_ROLES` so tool-result JSON
 * reads as part of the same warm paper-and-ink syntax family.
 */
export const JSON_TREE_HOVER = { token: '--dsw-alias-json-tree-hover', hue: 80, chroma: 0.7 }
export const JSON_TREE_ROLES = {
  '--dsw-alias-json-tree-icon': { hue: 80, chroma: 0.6, floor: 3.0, indicator: true, why: 'JSON 树图标' },
  '--dsw-alias-json-tree-punctuation': { hue: 80, chroma: 0.35, floor: 4.5, why: 'JSON 树标点' },
  '--dsw-alias-json-tree-property': { hue: 285, chroma: 0.95, altHue: 315, floor: 4.5, why: 'JSON 树键名' },
  '--dsw-alias-json-tree-keyword': { hue: 250, chroma: 1.0, altHue: 205, floor: 4.5, why: 'JSON 树关键字' },
  '--dsw-alias-json-tree-number': { hue: 55, chroma: 0.9, altHue: 75, floor: 4.5, why: 'JSON 树数值' },
  '--dsw-alias-json-tree-string': { hue: 150, chroma: 0.9, altHue: 115, floor: 4.5, why: 'JSON 树字符串' },
}

/**
 * File diff surface and gutter tokens (`dsh-client-ui-deliverables`).
 * Baseline dark gutters (`#132016` / `#28130e`) dip below our warm ink surface
 * (`#23201c`, L 0.245), creating cold sunken holes; light tints (`#e6f4e7`)
 * read as clinical mint against warm paper. Re-anchor both schemes on warm
 * ink/paper planes with gentle mineral green/vermilion chroma.
 */
export const DIFF_SURFACES = {
  '--dsw-alias-file-diff-added-bg': { light: [0.945, 0.030, 152], dark: [0.295, 0.038, 152] },
  '--dsw-alias-file-diff-added-gutter': { light: [0.960, 0.022, 152], dark: [0.270, 0.032, 152] },
  '--dsw-alias-file-diff-deleted-bg': { light: [0.935, 0.030, 26], dark: [0.295, 0.044, 26] },
  '--dsw-alias-file-diff-deleted-gutter': { light: [0.955, 0.022, 26], dark: [0.270, 0.036, 26] },
}

export const DIFF_MARKERS = {
  '--dsw-alias-file-diff-added-marker': { hue: 152, chroma: 0.9, floor: 4.5, bgToken: '--dsw-alias-file-diff-added-gutter', why: 'Diff 新增行号' },
  '--dsw-alias-file-diff-deleted-marker': { hue: 26, chroma: 0.95, floor: 4.5, bgToken: '--dsw-alias-file-diff-deleted-gutter', why: 'Diff 删除行号' },
}

/** Circular angular distance in degrees [0, 180]. */
export function hueDistance(a, b) {
  const diff = Math.abs((((a - b) % 360) + 360) % 360)
  return diff > 180 ? 360 - diff : diff
}

/**
 * Shift high-chroma syntax roles away from the active chromatic accent so code
 * tokens do not visually collide with links. Neutral accents (pine soot) leave
 * syntax hues untouched.
 */
export function resolveSyntaxRoles(roles, accent) {
  const avoid = (accent?.minChroma ?? 0) >= 0.05 && typeof accent?.hue === 'number'
  /** @type {Record<string, any>} */
  const out = {}
  for (const [name, spec] of Object.entries(roles)) {
    const shouldShift =
      avoid &&
      name !== '--shiki-token-link' &&
      spec.chroma >= 0.7 &&
      spec.altHue !== undefined &&
      hueDistance(spec.hue, accent.hue) < 24
    out[name] = shouldShift ? { ...spec, hue: spec.altHue } : spec
  }
  return out
}

/**
 * Orthogonal paper / ink surface axis. Every light surface pairs with every
 * dark surface and every accent preset (4 accents × 2 light × 2 dark = 16
 * combinations), all verified through the readability, prose, motion,
 * high-contrast, and dark-stack separation gates.
 */
export const SURFACES = {
  light: {
    xuan: { id: 'xuan', name: '宣纸', hex: '#faf7f2', paperLightnessCap: 0.978, paperChroma: 0.011, diffDeltaL: 0 },
    sujian: { id: 'sujian', name: '素笺', hex: '#fdfcf9', paperLightnessCap: 0.992, paperChroma: 0.005, diffDeltaL: 0.012 },
  },
  dark: {
    warm: {
      id: 'warm',
      name: '暖墨',
      hex: '#23201c',
      ladder: { 950: 0.245, 900: 0.278, 875: 0.308, 850: 0.338, 800: 0.368, neutral850: 0.368, neutral800: 0.398 },
      minChroma: 0.008,
      diffDeltaL: 0,
    },
    obsidian: {
      id: 'obsidian',
      name: '玄墨',
      hex: '#181614',
      ladder: { 950: 0.200, 900: 0.233, 875: 0.264, 850: 0.295, 800: 0.326, neutral850: 0.326, neutral800: 0.358 },
      minChroma: 0.005,
      diffDeltaL: -0.045,
    },
  },
}

/**
 * The default reading surface (宣纸 / 暖墨).
 *
 * Dark is `#23201c` at OKLCH L 0.245: warm ink rather than black. Below about
 * L 0.25 the warm tint stops registering on most panels and the whole UI reads
 * as a black field; the four ladder steps above it are spaced ~0.03 L so cards,
 * bubbles and menus separate without needing stronger borders.
 */
export const SURFACE = { light: SURFACES.light.xuan.hex, dark: SURFACES.dark.warm.hex }

/**
 * Non-colour axes. The `--dsh-*` names are what the "font" rows in Settings write
 * through, so redefining them re-styles text without touching layout.
 */
const TYPOGRAPHY = {
  '--dsh-font-family-text-default':
    '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif',
  // Omit trailing bare `monospace` to match DSH 0.4 base.css (Windows CJK falls back to SimSun otherwise).
  '--dsh-font-family-code-default':
    '"SF Mono", "JetBrains Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, Courier, "PingFang SC", "Microsoft YaHei"',
}

const RADIUS = {
  '--dsw-radius-xs': '4px',
  '--dsw-radius-sm': '8px',
  '--dsw-radius-md': '12px',
  '--dsw-radius-lg': '16px',
  '--dsw-radius-xl': '20px',
  '--dsw-radius-panel': '28px',
}

/**
 * Readability pairs, measured on the *composited* result (translucent tokens
 * flattened over the surface). `floor` is the hard minimum; `inherited` means
 * the baseline itself misses it, and the theme may not make it worse.
 */
const PAIRS = [
  // Body text — the session itself.
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-bg-base', floor: 7.0, why: '正文' },
  { fg: '--dsw-alias-label-secondary', bg: '--dsw-alias-bg-base', floor: 4.5, why: '次要文字' },
  { fg: '--dsw-alias-label-tertiary', bg: '--dsw-alias-bg-base', floor: 4.5, why: '辅助文字' },
  { fg: '--dsw-alias-label-caption', bg: '--dsw-alias-bg-base', floor: 3.0, why: '说明文字', inherited: true },
  { fg: '--dsw-alias-link', bg: '--dsw-alias-bg-base', floor: 4.5, why: '链接' },
  // Bubbles — a user message must read as clearly as an assistant message.
  { fg: '--dsw-alias-label-primary', bg: '--dsw-specific-bubble', floor: 7.0, why: '用户气泡' },
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-markdown-citation', floor: 7.0, why: '引用块' },
  // Code, the largest single colour area in a session.
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-markdown-code-block', floor: 7.0, why: '代码块' },
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-markdown-inline-code', floor: 7.0, why: '行内代码' },
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-markdown-code-block-banner', floor: 7.0, why: '代码块标题条' },
  // Composer and navigation.
  { fg: '--dsw-alias-label-primary', bg: '--dsw-specific-input-major', floor: 7.0, why: '输入框' },
  { fg: '--dsw-alias-label-secondary', bg: '--dsw-specific-input-major', floor: 4.5, why: '输入框占位' },
  { fg: '--dsw-alias-label-primary', bg: '--dsw-specific-sidebar-fill', floor: 7.0, why: '侧栏' },
  { fg: '--dsw-alias-label-secondary', bg: '--dsw-specific-sidebar-fill', floor: 4.5, why: '侧栏次级' },
  { fg: '--dsw-alias-label-primary', bg: '--dsw-specific-sidebar-nav-item-active', floor: 7.0, why: '侧栏选中项' },
  // Floating surfaces.
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-menu-group-header-fill', floor: 7.0, why: '菜单分组标题' },
  { fg: '--dsw-alias-toast-label', bg: '--dsw-alias-toast-bg', floor: 4.5, why: 'Toast 文字' },
  { fg: '--dsw-alias-toast-action', bg: '--dsw-alias-toast-bg', floor: 4.5, why: 'Toast 动作' },
  { fg: '--dsw-alias-tooltip-label', bg: '--dsw-alias-tooltip-bg', floor: 4.5, why: '提示框文字' },
  // rc.5's hovercard is a dark card in BOTH schemes, so its three text roles are
  // measured against the card, not against the reading surface.
  { fg: '--dsw-alias-hovercard-label-primary', bg: '--dsw-alias-hovercard-bg', floor: 7.0, why: '浮卡正文' },
  { fg: '--dsw-alias-hovercard-label-secondary', bg: '--dsw-alias-hovercard-bg', floor: 4.5, why: '浮卡次级' },
  { fg: '--dsw-alias-hovercard-label-tertiary', bg: '--dsw-alias-hovercard-bg', floor: 4.5, why: '浮卡辅助' },
  // rc.5's primary button (the send button) puts the inverted label on the
  // brand fill, not on the contrast fill.
  { fg: '--dsw-alias-label-primary-foreground', bg: '--dsw-alias-button-primary-fill', floor: 4.5, why: '主按钮文字' },
  // States.
  { fg: '--dsw-alias-state-business-primary', bg: '--dsw-alias-bg-base', floor: 4.5, why: '业务色（链接/按钮）' },
  { fg: '--dsw-alias-state-error-primary', bg: '--dsw-alias-bg-base', floor: 4.5, why: '错误色' },
  { fg: '--dsw-alias-state-warn-label', bg: '--dsw-alias-bg-base', floor: 3.0, why: '警告文字', inherited: true },
  { fg: '--dsw-alias-state-success-primary', bg: '--dsw-alias-bg-base', floor: 3.0, why: '成功色', inherited: true },
  // Contrast button.
  { fg: '--dsw-alias-label-primary-foreground', bg: '--dsw-alias-button-contrast-fill', floor: 4.5, why: '反色按钮', inherited: true },
  // Disabled controls. The host paints a disabled control as
  // `:disabled{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-caption)}`
  // (see dsh-client-ui-theme), so the caption floor has to hold on the disabled
  // *surface*, not just on the page — and a disabled field keeps the composer
  // fill, which is the other place the same pair can land.
  { fg: '--dsw-alias-label-caption', bg: '--dsw-alias-bg-layer-1', floor: 3.0, why: '禁用控件文字' },
  { fg: '--dsw-alias-label-caption', bg: '--dsw-specific-input-major', floor: 3.0, why: '禁用输入框文字' },
  // Focus ring. The host draws it as
  // `outline: solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary))`,
  // i.e. the accent on whatever surface the control sits on. A ring is a
  // non-text indicator, so it carries the 3:1 floor rather than 4.5:1 — but it
  // has to be *measured*, because the accent is the one colour this theme
  // re-solves against the page and a ring can land on the composer instead.
  { fg: '--dsw-alias-state-business-primary', bg: '--dsw-alias-bg-base', floor: 3.0, why: '焦点环 · 页面', indicator: true },
  { fg: '--dsw-alias-state-business-primary', bg: '--dsw-specific-input-major', floor: 3.0, why: '焦点环 · 输入框', indicator: true },
  // 0.4 CodeMirror 6 document selection and JSON tree viewer.
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-bg-document-selection', floor: 7.0, why: '文档选区' },
  ...Object.entries(JSON_TREE_ROLES).map(([fg, spec]) => ({
    fg,
    bg: '--dsw-alias-bg-layer-1',
    floor: spec.floor,
    why: spec.why,
    ...(spec.indicator ? { indicator: true } : {}),
  })),
  // 0.4 file diff deliverables: body code text over added/deleted lines and
  // markers over their respective gutters.
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-file-diff-added-bg', floor: 7.0, why: 'Diff 新增行正文' },
  { fg: '--dsw-alias-label-primary', bg: '--dsw-alias-file-diff-deleted-bg', floor: 7.0, why: 'Diff 删除行正文' },
  { fg: '--dsw-alias-file-diff-added-marker', bg: '--dsw-alias-file-diff-added-gutter', floor: 4.5, why: 'Diff 新增行号' },
  { fg: '--dsw-alias-file-diff-deleted-marker', bg: '--dsw-alias-file-diff-deleted-gutter', floor: 4.5, why: 'Diff 删除行号' },
]

/** Code-highlight pairs: same gate, measured against the code block. */
const SHIKI_FLOOR = 4.5

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

/**
 * Per-seed contrast targets, applied to the **recoloured** value measured
 * against its own surface. `target` is the ratio a text colour must reach;
 * `maxTarget` is the ceiling for large fills.
 *
 * Only seeds whose role is known are listed: pinning a ramp member to a
 * contrast ratio (rather than re-tinting it) would flatten the ladder, so the
 * generator changes lightness for these and hue for everything else.
 */
const TARGETS = {
  '--dsw-static-neutral-bluish-1000': { target: 15 },
  '--dsw-static-neutral-bluish-950': { target: 14 },
  '--dsw-static-neutral-bluish-900': { target: 10 },
  '--dsw-static-neutral-bluish-700': { target: 7.2 }, // contrast-button fill (white label on it)
  // Surfaces that should read as warm paper, not cool grey: these sit just under
  // white in the baseline, where their own chroma is ~0.002 and cannot be scaled
  // into visibility.
  '--dsw-static-neutral-bluish-50': { minChroma: 0.012 },
  '--dsw-static-neutral-bluish-60': { minChroma: 0.014 },
  '--dsw-static-neutral-bluish-75': { minChroma: 0.016 },
  '--dsw-static-neutral-bluish-100': { minChroma: 0.016 },
  '--dsw-static-neutral-bluish-150': { minChroma: 0.016 },
  '--dsw-static-neutral-bluish-200': { minChroma: 0.012 },
  '--dsw-static-neutral-50': { minChroma: 0.012 },
  '--dsw-static-neutral-100': { minChroma: 0.016 },
  '--dsw-static-neutral-150': { minChroma: 0.016 },
  '--dsw-static-neutral-200': { minChroma: 0.014 },
  '--dsw-static-neutral-bluish-600': { target: 5.4 },
  '--dsw-static-neutral-bluish-400': { target: 3.2 },
  // The 16-step ladder the neutral family never quite reaches: its top is `-00`
  // (the input surface) and everything between `-00` and `-100` is warm wash.
  //
  // Two different mechanisms, one per scheme:
  //   - light: re-anchored to *contrast*, so the stack stays readable while the
  //     family tint supplies the warmth (near-white layers cannot be tinted by
  //     scaling a chroma of 0.002);
  //   - dark: pinned to *lightness*. With a near-black surface the contrast
  //     ratios between adjacent layers are nearly equal, so the stack collapses
  //     into one black field with faint edges — the "pure black layout" look.
  '--dsw-static-neutral-600': { target: 6.0 },
  '--dsw-static-neutral-300': { target: 3.0 },
  // Dark surface ladder. The background moves to L 0.245 (from 0.200, close
  // enough to black that the warm tint vanished), then ~0.03 L per step — the
  // smallest gap at which a card edge still reads as an edge. The steps are
  // checked by tools/check.mjs, which fails if any gap drops below 0.025.
  '--dsw-static-neutral-bluish-950': { target: 14, fixedLightness: { dark: 0.245 } }, // reading surface
  '--dsw-static-neutral-bluish-900': { target: 10, fixedLightness: { dark: 0.278 }, minChroma: 0.008 }, // sidebar, code block
  '--dsw-static-neutral-bluish-875': { fixedLightness: { dark: 0.308 }, minChroma: 0.008 }, // layer-1
  '--dsw-static-neutral-bluish-850': { fixedLightness: { dark: 0.338 }, minChroma: 0.008 }, // layer-2, bubble, input
  '--dsw-static-neutral-bluish-800': { target: 6.5, maxLightness: { light: 0.46 }, fixedLightness: { dark: 0.368 }, minChroma: 0.009 }, // citation, layer-3
  '--dsw-static-neutral-850': { target: 1.0, maxLightness: { light: 0.4 }, fixedLightness: { dark: 0.368 }, minChroma: 0.008 },
  '--dsw-static-neutral-800': { target: 1.0, maxLightness: { light: 0.46 }, fixedLightness: { dark: 0.398 }, minChroma: 0.008 },
  // Cinnabar accent. Two separate corrections:
  //   - light mode solved at 5.6: at the 4.5 floor the ratio forces saturation
  //     down until the red reads as "dark red", not vermilion;
  //   - dark mode gets an explicit lightness ceiling. The 5.6 target is only
  //     reachable by lightening the salmon: at 0.64 it lands on #db6150 and
  //     measures 4.51:1 on the ink surface — technically above the 4.5 floor,
  //     but with 0.01 of headroom and short of the target the theme declares.
  //     0.70 is the smallest cap that actually reaches ~5.7:1 here; the hue and
  //     chroma are unchanged (C 0.157), so it stays a vermilion coral rather
  //     than a neon pink.
  '--dsw-static-deepseek-500': { target: 5.6, maxLightness: { light: 0.52, dark: 0.70 } },
  '--dsw-static-deepseek-450': { target: 5.6, maxLightness: { light: 0.52, dark: 0.70 } },
  '--dsw-static-deepseek-400': { target: 5.6, maxLightness: { light: 0.52, dark: 0.70 } },
  '--dsw-static-red-600': { target: 5.2 },
  '--dsw-static-red-400': { target: 5.2 },
}

/** Rainbows: re-tinted only, never re-anchored. */
const TINT_ONLY = ['--dsw-static-amber', '--dsw-static-green', '--dsw-static-blue', '--dsw-static-violet']

/**
 * Recolour one ramp or accent value onto a declared **contrast** against the
 * surface it sits on.
 *
 * Contrast is decided by relative luminance, and relative luminance is what
 * changes when a colour moves. Measured in WCAG terms: the baseline set has
 * links at 3.9:1 on white and 3.16:1 nearly everywhere else, which is exactly
 * what a "readability first" theme must not ship. So each seed names a target
 * ratio, and `matchContrast` finds the hue/chroma/lightness point that hits it.
 *
 * @param {string} value Baseline declaration.
 * @param {{ hue?: number, chroma?: number, target?: number, minTarget?: number }} spec
 * @param {'light' | 'dark'} mode
 * @returns {string | null} null when the value is not a literal colour.
 */
export function recolourContrast(value, spec, mode, backdropHex = SURFACE[mode]) {
  const rgba = isColor(value) ? parseColor(value) : null
  if (rgba === null) return null
  const alpha = rgba[3]
  const backdrop = parseColor(backdropHex)
  const surfaceLum = luminance(backdrop)

  // Start from the tinted colour, then move it only as far as the target needs.
  const tintedRgba = tintSpec(value, spec, alpha)
  const tinted = toHex(tintedRgba)
  const { L, C } = toOklch(tintedRgba)

  const wanted = spec.target

  // An absolute lightness, used for the dark-mode surface ladder. A ratio target
  // cannot express "this card must sit at L 0.315": on a near-black backdrop the
  // ratio distances between adjacent layers collapse (0.285 and 0.315 differ by
  // less than one contrast step), so the stack reads as one flat black field.
  // The ladder is therefore pinned by lightness and its contrast is only checked
  // afterwards.
  const fixed = spec.fixedLightness?.[mode]
  if (fixed !== undefined) {
    const { C: fixedC } = toOklch(tintedRgba)
    const pinned = matchLuminance(luminanceOf(fixed, fixedC, spec.hue ?? toOklch(tintedRgba).h), fixedC, spec.hue ?? toOklch(tintedRgba).h, alpha)
    if (pinned !== null) return pinned
  }

  // A hue that reads right but is "too bright" is a different defect from one
  // that fails its ratio. A colour-scheme-specific lightness ceiling caps the
  // volume before the ratio search, which then trades chroma for contrast at the
  // capped lightness — so a neon coral becomes a deep cinnabar instead.
  const cap = spec.maxLightness?.[mode]
  const hueForCap = spec.hue ?? toOklch(tintedRgba).h
  const cappedHex = cap === undefined || L <= cap ? null : matchLuminance(luminanceOf(cap, C, hueForCap), C, hueForCap, alpha)
  const startRgba = cappedHex === null ? tintedRgba : parseColor(cappedHex)
  const startHex = cappedHex ?? tinted

  // Volume control alone: the cap was the whole request.
  if (wanted === undefined) return startHex
  if (contrast(startRgba, backdrop) >= wanted) return startHex

  const { L: startL, C: startC } = toOklch(startRgba)
  const startHue = spec.hue ?? toOklch(startRgba).h
  const darker = luminanceNeededFor(wanted, surfaceLum, 'dark')
  const lighter = luminanceNeededFor(wanted, surfaceLum, 'light')
  // Move in the direction that costs the least lightness change — but never past
  // the cap: a capped colour may only trade chroma for ratio, not lightness.
  const options = []
  if (darker !== null) options.push({ goal: darker, from: luminanceOf(startL, startC, startHue) })
  if (lighter !== null) options.push({ goal: lighter, from: luminanceOf(startL, startC, startHue) })
  options.sort((a, b) => Math.abs(a.goal - a.from) - Math.abs(b.goal - b.from))

  for (const option of options) {
    const hit = matchLuminance(option.goal, startC, startHue, 1)
    if (hit === null) continue
    const hitRgba = parseColor(hit)
    const hitOklch = toOklch(hitRgba)
    if (cap !== undefined && hitOklch.L > cap + 1e-6) continue
    // Chroma is what makes cinnabar cinnabar. Without this floor the search
    // happily trades saturation for ratio and returns salmon.
    const chromaFloor = spec.minChroma ?? 0
    if (hitOklch.C < chromaFloor) {
      const richer = matchLuminance(option.goal, chromaFloor, startHue, 1)
      if (richer !== null && toOklch(parseColor(richer)).L <= (cap ?? 1) + 1e-6 && contrast(parseColor(richer), backdrop) >= wanted) {
        return richer
      }
      continue
    }
    if (contrast(hitRgba, backdrop) >= wanted) return hit
  }

  // The cap and the ratio can be jointly unreachable: on a near-black surface a
  // "3.2:1 surface fill" requires a lightness far above the cap. In that case the
  // cap wins and the seed keeps the closest reachable value — what matters is
  // that the caller sees a deliberate choice, not a silently over-bright fill.
  return startHex
}

/**
 * Apply a spec's hue / chroma to a seed colour.
 *
 * `chroma` is a *multiplier* on the seed's own chroma, which is the right default
 * for the neutral ladders but wrong for an accent: a pale seed (the dark-mode
 * blue is 0.10 chroma) survives the multiplier as a weak red. `minChroma` sets an
 * absolute floor so the accent keeps its saturation regardless of what it was.
 *
 * @param {string} value Seed colour.
 * @param {{ hue?: number, chroma?: number, minChroma?: number }} spec
 * @param {number} alpha
 * @returns {[number, number, number, number]}
 */
function tintSpec(value, spec, alpha) {
  const base = parseColor(value)
  const remapped = spec.hue === undefined && spec.chroma === undefined
    ? toHex(base)
    : remap(value, { hue: spec.hue, chroma: spec.chroma })
  const { L, C, h } = toOklch(parseColor(remapped))
  const chroma = Math.max(C, spec.minChroma ?? 0)
  if (chroma === C) return parseColor(remapped)
  return parseColor(toHex([...oklchToSrgb(L, chroma, spec.hue ?? h), alpha]))
}

/** Luminance of an OKLCH point, for choosing the cheaper direction. */
function luminanceOf(L, C, hue) {
  const [r, g, b] = oklchToSrgb(L, C, hue)
  return luminance([r, g, b, 1])
}

/**
 * Recolour one **foreground** token — a value that will be typed on top of a
 * named background token — onto a contrast target measured against that
 * background.
 *
 * Separate from {@link recolourContrast} because a foreground lives inside the
 * pair it serves (a button label belongs to its button, not to the page), and
 * because `matchLuminance` re-tints rather than re-anchors: calling it on an
 * already-tinted colour must not lose the tint.
 *
 * @param {string} value Baseline foreground declaration.
 * @param {{ hue?: number, chroma?: number, floor: number, bgToken: string }} spec
 * @param {Record<string, { light: string, dark: string }>} tokens Resolved so far.
 * @param {'light' | 'dark'} mode
 * @returns {string | null}
 */
export function recolourPair(value, spec, tokens, mode) {
  const rgba = isColor(value) ? parseColor(value) : null
  if (rgba === null) return null
  const bgEntry = tokens[spec.bgToken]
  if (bgEntry === undefined) return null
  const bg = parseColor(bgEntry[mode])
  const tintedRgba = tintSpec(value, spec, rgba[3])
  const tinted = toHex(tintedRgba)
  if (contrast(tintedRgba, bg) >= spec.floor) return tinted

  const bgLum = luminance(bg)
  const { L, C } = toOklch(tintedRgba)
  const hue = spec.hue ?? toOklch(tintedRgba).h

  // Ladder of goals above the floor: a hue can be out of gamut at one specific
  // luminance, and 8-bit rounding eats ~0.02 of ratio near white, so accepting
  // only the exact floor would report a token as unreadable when it is not.
  const from = luminanceOf(L, C, hue)
  const options = []
  for (const goal of [spec.floor, spec.floor + 0.5, spec.floor + 1.5, spec.floor + 3]) {
    for (const candidate of luminanceCandidates(goal, bgLum)) {
      options.push({ goal, target: candidate.target, cost: Math.abs(candidate.target - from) })
    }
  }
  options.sort((a, b) => a.cost - b.cost)
  const floor = spec.floor
  const accepted = (hex) => hex !== null && contrast(parseColor(hex), bg) >= floor
  for (const option of options) {
    const hit = matchLuminance(option.target, C, hue, 1)
    if (accepted(hit)) return hit
  }
  // 8-bit rounding can leave a hue a hair under the floor at every representable
  // point on that side; try the far side, then go grey. A readable token always
  // exists: white on a dark fill, black on a light one.
  for (const option of options) {
    const hit = matchLuminance(option.target, 0, hue, 1)
    if (accepted(hit)) return hit
  }
  return accepted('#000000') ? '#000000' : accepted('#ffffff') ? '#ffffff' : tinted
}
function luminanceNeededFor(ratio, surfaceLum, direction) {
  if (direction === 'dark') {
    const y = (surfaceLum + 0.05) / ratio - 0.05
    return y >= 0 ? y : null
  }
  const y = ratio * (surfaceLum + 0.05) - 0.05
  return y <= 1 ? y : null
}

/**
 * The luminance a foreground needs, on whichever side of a surface still has
 * room. Near-white and near-black surfaces only allow one side, so asking for
 * "darker text" on a 0.92-luminance surface silently asks for the impossible.
 *
 * @param {number} ratio
 * @param {number} surfaceLum
 * @returns {{ target: number, side: 'dark' | 'light' }[]} Best-first.
 */
function luminanceCandidates(ratio, surfaceLum) {
  const out = []
  const darker = luminanceNeededFor(ratio, surfaceLum, 'dark')
  const lighter = luminanceNeededFor(ratio, surfaceLum, 'light')
  if (darker !== null) out.push({ target: darker, side: /** @type {const} */ ('dark') })
  if (lighter !== null) out.push({ target: lighter, side: /** @type {const} */ ('light') })
  return out
}

/**
 * Recolour a foreground that must **invert** its background: the label sits on
 * a surface whose colour is the opposite of the reading surface (a dark button
 * on a light page). Remapping both ends to the same hue family would collide —
 * so the foreground keeps its role (light text on dark fill, or the reverse)
 * and only enough contrast is enforced.
 *
 * @param {string} value Baseline foreground declaration.
 * @param {{ floor: number, bgToken: string }} spec
 * @param {Record<string, { light: string, dark: string }>} tokens
 * @param {'light' | 'dark'} mode
 * @returns {string | null}
 */
export function recolourInverse(value, spec, tokens, mode) {
  const rgba = isColor(value) ? parseColor(value) : null
  const bgEntry = tokens[spec.bgToken]
  if (rgba === null || bgEntry === undefined) return null
  const bg = parseColor(bgEntry[mode])
  const current = toHex(rgba)
  if (contrast(rgba, bg) >= spec.floor) return current

  const bgLum = luminance(bg)
  // Invert: the label wants the *far* side of the fill's luminance.
  const direction = /** @type {const} */ (bgLum > 0.5 ? 'dark' : 'light')
  const { C, h } = toOklch(rgba)
  for (const goal of [spec.floor, spec.floor + 1, spec.floor + 3]) {
    const target = luminanceNeededFor(goal, bgLum, direction)
    if (target === null) continue
    const hit = matchLuminance(target, C * 0.3, h, 1)
    if (hit !== null && contrast(parseColor(hit), bg) >= spec.floor) return hit
  }
  return contrast(parseColor('#000000'), bg) >= spec.floor ? '#000000' : '#ffffff'
}

/**
 * Find the colour at `hue` whose luminance is closest to `target`, by bisecting
 * OKLCH lightness at decreasing chroma until a representable colour hits the
 * request.
 * @param {number} target Clamped to [0, 1].
 * @param {number} chroma Seed chroma.
 * @param {number} hue
 * @param {number} alpha
 * @returns {string | null}
 */
export function matchLuminance(target, chroma, hue, alpha) {
  const goal = Math.min(1, Math.max(0, target))
  /** @type {string | null} */
  let best = null
  let bestErr = Infinity
  for (let attempt = 0; attempt < 8; attempt++) {
    const c = chroma * 0.7 ** attempt
    let lo = 0
    let hi = 1
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2
      const [r, g, b] = oklchToSrgb(mid, c, hue)
      if (luminance([r, g, b, 1]) < goal) lo = mid
      else hi = mid
    }
    const L = (lo + hi) / 2
    const [r, g, b] = oklchToSrgb(L, c, hue)
    const err = Math.abs(luminance([r, g, b, 1]) - goal)
    if (err < bestErr) {
      best = toHex([r, g, b, alpha])
      bestErr = err
    }
    // One 8-bit step on a near-white surface is ~0.015 luminance; below that
    // the search has converged as far as hex can represent and rounding the
    // ratio further is pointless.
    if (bestErr < 0.002) break
  }
  return best
}
function familyOf(name, families = FAMILIES) {
  let best = null
  for (const [prefix, spec] of Object.entries(families)) {
    if (!name.startsWith(prefix)) continue
    if (best === null || prefix.length > best.key.length) best = { key: prefix, spec }
  }
  return best
}

/** @param {string} name */
function isPreserved(name) {
  return PRESERVED_FAMILIES.some((prefix) => name.startsWith(prefix))
}

/**
 * Recolour one ramp member.
 *
 * Most members carry chroma already, so scaling it is all they need. Pure white
 * and pure black are the exception: `#fff` has no hue to rotate, so multiplying
 * its chroma by anything leaves it grey. For those, a family may supply an
 * explicit `minChroma` — the minimum chroma the result must have — and a light
 * mode `lightnessCap` so a "paper white" lands at roughly 0.98 instead of 1.0,
 * which is where a warm tint becomes visible at all.
 *
 * @param {string} value Baseline declaration.
 * @param {{ hue?: number, chroma?: number, minChroma?: number, lightnessCap?: Record<string, number> }} family
 * @param {'light' | 'dark'} mode
 * @returns {string | null} null when the value is not a literal colour.
 */
function recolour(value, family, mode) {
  if (!isColor(value)) return null
  const tilt = ACCENT_TILT[mode] ?? 0
  const rgba = parseColor(value)
  const { L, C, h } = toOklch(rgba)
  const hue = family.hue ?? h
  const seedChroma = Math.max(C * (family.chroma ?? 1), family.minChroma ?? 0)
  const light = Math.min(L + tilt, family.lightnessCap?.[mode] ?? 1)
  return toHex([...oklchToSrgb(Math.max(0, light), seedChroma, hue), rgba[3]])
}

/**
 * Step a colour darker in OKLCH until it meets `target` against `against`.
 * Used for the one inherited warning label, which is a pure foreground token:
 * darkening it changes no fill anywhere.
 *
 * @param {string} value
 * @param {string} against
 * @param {number} target
 * @returns {string} The input when it already passes or cannot be resolved.
 */
export function darkenToMeet(value, against, target) {
  const fg = isColor(value) ? parseColor(value) : null
  const bg = isColor(against) ? parseColor(against) : null
  if (fg === null || bg === null) return value
  if (contrast(fg, bg) >= target) return value
  const { L, C, h } = toOklch(fg)
  for (let step = 1; step <= 40; step++) {
    const [r, g, b] = oklchToSrgb(Math.max(0, L - step * 0.01), C, h)
    const candidate = toHex([r, g, b, fg[3]])
    if (contrast(parseColor(candidate), bg) >= target) return candidate
  }
  return value
}

/**
 * Build the final token map for one accent preset and surface pair.
 * @param {typeof ACCENTS.cinnabar} [accent]
 * @param {{ light: typeof SURFACES.light.xuan, dark: typeof SURFACES.dark.warm }} [surfaceSpec]
 * @returns {{ baseline: any, tokens: Record<string, { light: string, dark: string }>, provenance: Record<string, string>, typography: typeof TYPOGRAPHY, radius: typeof RADIUS }}
 */
export function generate(accent = ACCENTS.cinnabar, surfaceSpec = { light: SURFACES.light.xuan, dark: SURFACES.dark.warm }) {
  const baseline = readBaseline()
  const { modes, shiki } = baseline
  const lightSurface = surfaceSpec.light ?? SURFACES.light.xuan
  const darkSurface = surfaceSpec.dark ?? SURFACES.dark.warm
  const activeSurface = { light: lightSurface.hex, dark: darkSurface.hex }

  const families = {
    ...FAMILIES,
    '--dsw-static-neutral-bluish-00': { hue: 80, chroma: 1, minChroma: lightSurface.paperChroma, lightnessCap: { light: lightSurface.paperLightnessCap }, label: 'paper' },
    '--dsw-static-neutral-00': { hue: 80, chroma: 1, minChroma: lightSurface.paperChroma, lightnessCap: { light: lightSurface.paperLightnessCap }, label: 'paper' },
    '--dsw-static-neutral-': { hue: 80, chroma: 2.2, minChroma: darkSurface.minChroma, label: 'ash' },
    '--dsw-static-deepseek': {
      hue: accent.hue,
      chroma: accent.chroma,
      minChroma: accent.minChroma,
      label: accent.id,
    },
  }
  const semanticHues = {
    ...SEMANTIC_HUES,
    '--dsw-alias-interactive-bg-hover-accent': {
      hue: accent.hue,
      chroma: Math.min(accent.chroma, 1.4),
    },
  }
  const shikiRoles = {
    ...resolveSyntaxRoles(SHIKI_ROLES, accent),
    '--shiki-token-link': { hue: accent.hue, chroma: accent.chroma },
  }
  const jsonTreeRoles = resolveSyntaxRoles(JSON_TREE_ROLES, accent)
  const ladder = darkSurface.ladder
  const targets = {
    ...TARGETS,
    '--dsw-static-neutral-bluish-950': { target: 14, fixedLightness: { dark: ladder[950] } },
    '--dsw-static-neutral-bluish-900': { target: 10, fixedLightness: { dark: ladder[900] }, minChroma: darkSurface.minChroma },
    '--dsw-static-neutral-bluish-875': { fixedLightness: { dark: ladder[875] }, minChroma: darkSurface.minChroma },
    '--dsw-static-neutral-bluish-850': { fixedLightness: { dark: ladder[850] }, minChroma: darkSurface.minChroma },
    '--dsw-static-neutral-bluish-800': { target: 6.5, maxLightness: { light: 0.46 }, fixedLightness: { dark: ladder[800] }, minChroma: darkSurface.minChroma + 0.001 },
    '--dsw-static-neutral-850': { target: 1.0, maxLightness: { light: 0.4 }, fixedLightness: { dark: ladder.neutral850 }, minChroma: darkSurface.minChroma },
    '--dsw-static-neutral-800': { target: 1.0, maxLightness: { light: 0.46 }, fixedLightness: { dark: ladder.neutral800 }, minChroma: darkSurface.minChroma },
    '--dsw-static-deepseek-500': { target: 5.6, maxLightness: accent.maxLightness },
    '--dsw-static-deepseek-450': { target: 5.6, maxLightness: accent.maxLightness },
    '--dsw-static-deepseek-400': { target: 5.6, maxLightness: accent.maxLightness },
  }

  /** @type {Record<string, { light: string, dark: string }>} */
  const tokens = {}
  /** @type {Record<string, string>} */
  const provenance = {}
  let light = { ...modes.light }
  let dark = { ...modes.dark }

  // 1. Ramps: hue by family, then lift/darken the known text roles onto their
  //    contrast target. Everything else is tint only — except tint-only specs
  //    that still need volume control (`maxLightness`), which must go through
  //    the same path or the cap is never applied.
  for (const name of baseline.ramps) {
    const family = familyOf(name, families)
    if (family === null || isPreserved(name)) continue
    // State families keep their baseline volume; the neutral/surface families may
    // carry a lightness cap, which recolourContrast applies.
    const spec = targets[name] ?? (isPreserved(name) ? null : (family.spec.maxLightness === undefined ? null : {}))
    const lv = recolour(light[name], family.spec, 'light')
    const dv = recolour(dark[name], family.spec, 'dark')
    if (lv === null && dv === null) continue
    // Family first, then the per-seed spec: the seed's target/cap must win over
    // the family's defaults, never the other way round.
    const l = spec === null || lv === null ? lv : recolourContrast(light[name], { ...family.spec, ...spec }, 'light', activeSurface.light)
    const d = spec === null || dv === null ? dv : recolourContrast(dark[name], { ...family.spec, ...spec }, 'dark', activeSurface.dark)
    tokens[name] = { light: l ?? light[name], dark: d ?? dark[name] }
    provenance[name] = spec === null ? `ramp:${family.spec.label}` : `ramp:${family.spec.label}:contrast`
  }

  // 2. Semantic tokens are emitted only when they *alias* a themed seed.
  //
  //    A token declared as a literal hex already lives in the ramp it names, so
  //    overriding it would be a second, independent edit; a `color-mix()` cannot
  //    be pre-computed without dropping colours from DSH's own palette. Both are
  //    left to inherit from the ramp (the presenter writes ramp overrides to
  //    `body`, which every consumer under it reads).
  for (const name of baseline.semantic) {
    if (name === '--dsw-alias-bg-base') continue
    const hitLight = resolveWithSource(name, modes.light)
    const hitDark = resolveWithSource(name, modes.dark)
    if (hitLight === null || hitDark === null) continue
    if (hitLight.source === name || hitDark.source === name) continue
    if (tokens[hitLight.source] === undefined || tokens[hitDark.source] === undefined) continue

    const lHex = tokens[hitLight.source].light
    const dHex = tokens[hitDark.source].dark
    const spec = semanticHues[name]
    if (spec !== undefined) {
      tokens[name] = { light: remap(lHex, spec), dark: remap(dHex, spec) }
      provenance[name] = 'semantic:hue'
    } else {
      tokens[name] = { light: lHex, dark: dHex }
      provenance[name] = 'semantic:alias'
    }
  }

  // 2b. Literal-colour semantic hue overrides (DSH 0.4 declares interactive
  //     hover/active washes and toolbar buttons as literal colours rather than
  //     var(--dsw-static-*) aliases, so Step 2 skips them).
  for (const [name, spec] of Object.entries(semanticHues)) {
    if (tokens[name] !== undefined) continue
    const lRaw = resolveToken(name, modes.light)
    const dRaw = resolveToken(name, modes.dark)
    if (lRaw === null || dRaw === null || !isColor(lRaw) || !isColor(dRaw)) continue
    tokens[name] = { light: remap(lRaw, spec), dark: remap(dRaw, spec) }
    provenance[name] = 'semantic:hue'
  }

  // 3. Literal-hex semantic tokens that should follow a ramp instead.
  for (const [name, source] of Object.entries(LITERAL_ALIASES)) {
    const seed = tokens[source]
    if (seed === undefined) continue
    tokens[name] = { light: seed.light, dark: seed.dark }
    provenance[name] = 'semantic:literal-remapped'
  }

  // 4. Pure foreground tokens the ladder does not reach. Both are typed, never
  //    painted as fills, so lifting them changes no surface:
  //    - the caption sits at ~2.0:1 on white in the baseline, under every floor;
  //    - the warning label sits at 2.79:1 in light mode.
  const FOREGROUND_FIXES = [
    { token: '--dsw-alias-label-caption', hue: 80, chroma: 0.5, target: 3.2 },
    { token: '--dsw-alias-state-warn-label', hue: 55, chroma: 0.9, target: 3.05 },
  ]
  for (const fix of FOREGROUND_FIXES) {
    /** @type {{ light: string, dark: string } | null} */
    let entry = null
    for (const mode of /** @type {const} */ (['light', 'dark'])) {
      const seed = resolveToken(fix.token, modes[mode])
      if (seed === null || !isColor(seed)) continue
      // A foreground is measured against the surface it will be typed on, so the
      // seed is first made *horizontal* (same hue, low chroma) before the target
      // ratio is solved — a saturated seed can leave the target out of gamut.
      const fixed = recolourContrast(toHex([...oklchToSrgb(toOklch(parseColor(seed)).L, 0.02, fix.hue), 1]), { hue: fix.hue, chroma: 1, target: fix.target }, mode, activeSurface[mode])
      if (fixed === null) continue
      if (entry === null) entry = { light: fixed, dark: fixed }
      entry[mode] = fixed
    }
    if (entry === null) continue
    tokens[fix.token] = entry
    provenance[fix.token] = 'foreground:contrast'
  }

  const applySemanticOverrides = () => {
    for (const name of baseline.semantic) {
      if (name === '--dsw-alias-bg-base') continue
      const entry = tokens[name]
      if (entry === undefined) continue
      if (provenance[name] === 'semantic:alias' || provenance[name] === 'semantic:literal-remapped') continue
      light[name] = entry.light
      dark[name] = entry.dark
    }
  }

  // 5. The reading surface itself.
  tokens['--dsw-alias-bg-base'] = { light: activeSurface.light, dark: activeSurface.dark }
  provenance['--dsw-alias-bg-base'] = 'surface'
  light['--dsw-alias-bg-base'] = activeSurface.light
  dark['--dsw-alias-bg-base'] = activeSurface.dark

  applySemanticOverrides()

  // 7. Code colours: line numbers and comments must read on the code block, so
  //    each is anchored to a contrast floor against the *themed* code block,
  //    keeping its role hue. A rainbow is preserved but anchored.
  const codeBlock = tokens['--dsw-alias-markdown-code-block']
  if (codeBlock !== undefined) {
    tokens['--shiki-foreground'] = { light: tokens['--dsw-alias-label-primary'].light, dark: tokens['--dsw-alias-label-primary'].dark }
    tokens['--shiki-background'] = { ...codeBlock }
    for (const [name, spec] of Object.entries(shikiRoles)) {
      if (name === '--shiki-foreground' || name === '--shiki-background') continue
      /** @type {{ light: string, dark: string } | null} */
      let entry = null
      for (const mode of /** @type {const} */ (['light', 'dark'])) {
        const original = shiki[mode][name] ?? shiki.light[name]
        if (original === undefined || !isColor(original)) continue
        const anchored = recolourPair(original, { hue: spec.hue, chroma: spec.chroma, floor: SHIKI_FLOOR, bgToken: '--dsw-alias-markdown-code-block' }, tokens, mode)
        if (anchored === null) continue
        if (entry === null) entry = { light: anchored, dark: anchored }
        entry[mode] = anchored
      }
      if (entry !== null) {
        tokens[name] = entry
        provenance[name] = 'shiki:contrast'
      }
    }
  }

  // 8. Contrast button: its fill aliases a mid grey, so the label is pinned to
  //    the pure opposite end instead of being searched for.
  const FORCED = {
    '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#12110f' },
  }
  for (const [name, value] of Object.entries(FORCED)) {
    tokens[name] = value
    provenance[name] = 'pair:fixed'
  }

  // 8b. Foregrounds whose background is not the reading surface. rc.5 added the
  //     toast and the hovercard as *dark cards in both schemes*, so a value
  //     solved against the page lands on the wrong side of their fill: the light
  //     scheme produced a dark red toast action on a dark toast (2.01:1) and a
  //     tertiary hovercard label at 4.06:1. Each is re-solved against the fill it
  //     is actually typed on, keeping its hue.
  const PAIR_FIXES = [
    { token: '--dsw-alias-toast-action', bgToken: '--dsw-alias-toast-bg', floor: 4.5 },
    { token: '--dsw-alias-hovercard-label-primary', bgToken: '--dsw-alias-hovercard-bg', floor: 7.0 },
    { token: '--dsw-alias-hovercard-label-secondary', bgToken: '--dsw-alias-hovercard-bg', floor: 4.5 },
    { token: '--dsw-alias-hovercard-label-tertiary', bgToken: '--dsw-alias-hovercard-bg', floor: 4.5 },
  ]
  for (const fix of PAIR_FIXES) {
    const bgEntry = tokens[fix.bgToken]
    const entry = tokens[fix.token]
    if (bgEntry === undefined || entry === undefined) continue
    let changed = false
    for (const mode of /** @type {const} */ (['light', 'dark'])) {
      const seed = entry[mode]
      if (!isColor(seed)) continue
      const fixed = recolourPair(seed, { floor: fix.floor, bgToken: fix.bgToken }, tokens, mode)
      if (fixed !== null && fixed !== seed) {
        entry[mode] = fixed
        changed = true
      }
    }
    if (changed) provenance[fix.token] = 'pair:contrast'
  }

  // 8c. DSH 0.4 workbench tokens: document selection follows the active accent
  //     (translucent wash over `--dsw-alias-bg-base`), and JSON tree colours
  //     are re-solved against `--dsw-alias-bg-layer-1` in the same warm family
  //     as Shiki.
  const accentPrimary = tokens['--dsw-alias-state-business-primary']
  if (baseline.semantic.includes('--dsw-alias-bg-document-selection') && accentPrimary !== undefined) {
    const lRgb = parseColor(accentPrimary.light)
    const dRgb = parseColor(accentPrimary.dark)
    if (lRgb !== null && dRgb !== null) {
      tokens['--dsw-alias-bg-document-selection'] = {
        light: toHex([lRgb[0], lRgb[1], lRgb[2], 0.24]),
        dark: toHex([dRgb[0], dRgb[1], dRgb[2], 0.34]),
      }
      provenance['--dsw-alias-bg-document-selection'] = 'accent:selection'
    }
  }

  const jsonHoverL = resolveToken(JSON_TREE_HOVER.token, modes.light)
  const jsonHoverD = resolveToken(JSON_TREE_HOVER.token, modes.dark)
  if (jsonHoverL !== null && jsonHoverD !== null && isColor(jsonHoverL) && isColor(jsonHoverD)) {
    tokens[JSON_TREE_HOVER.token] = {
      light: remap(jsonHoverL, { hue: JSON_TREE_HOVER.hue, chroma: JSON_TREE_HOVER.chroma }),
      dark: remap(jsonHoverD, { hue: JSON_TREE_HOVER.hue, chroma: JSON_TREE_HOVER.chroma }),
    }
    provenance[JSON_TREE_HOVER.token] = 'json-tree:hue'
  }

  if (tokens['--dsw-alias-bg-layer-1'] !== undefined) {
    for (const [name, spec] of Object.entries(jsonTreeRoles)) {
      const lRaw = resolveToken(name, modes.light)
      const dRaw = resolveToken(name, modes.dark)
      if (lRaw === null || dRaw === null || !isColor(lRaw) || !isColor(dRaw)) continue
      const lFixed = recolourPair(lRaw, { hue: spec.hue, chroma: spec.chroma, floor: spec.floor, bgToken: '--dsw-alias-bg-layer-1' }, tokens, 'light')
      const dFixed = recolourPair(dRaw, { hue: spec.hue, chroma: spec.chroma, floor: spec.floor, bgToken: '--dsw-alias-bg-layer-1' }, tokens, 'dark')
      if (lFixed !== null && dFixed !== null) {
        tokens[name] = { light: lFixed, dark: dFixed }
        provenance[name] = 'json-tree:contrast'
      }
    }
  }

  // 8d. File diff surfaces and markers (`dsh-client-ui-deliverables`).
  const clampL = (L) => Math.min(1, Math.max(0, L))
  for (const [name, spec] of Object.entries(DIFF_SURFACES)) {
    if (!baseline.semantic.includes(name)) continue
    tokens[name] = {
      light: toHex([...oklchToSrgb(clampL(spec.light[0] + (lightSurface.diffDeltaL ?? 0)), spec.light[1], spec.light[2]), 1]),
      dark: toHex([...oklchToSrgb(clampL(spec.dark[0] + (darkSurface.diffDeltaL ?? 0)), spec.dark[1], spec.dark[2]), 1]),
    }
    provenance[name] = 'diff:surface'
  }
  for (const [name, spec] of Object.entries(DIFF_MARKERS)) {
    if (tokens[spec.bgToken] === undefined) continue
    const lRaw = resolveToken(name, modes.light)
    const dRaw = resolveToken(name, modes.dark)
    if (lRaw === null || dRaw === null || !isColor(lRaw) || !isColor(dRaw)) continue
    const lFixed = recolourPair(lRaw, { hue: spec.hue, chroma: spec.chroma, floor: spec.floor, bgToken: spec.bgToken }, tokens, 'light')
    const dFixed = recolourPair(dRaw, { hue: spec.hue, chroma: spec.chroma, floor: spec.floor, bgToken: spec.bgToken }, tokens, 'dark')
    if (lFixed !== null && dFixed !== null) {
      tokens[name] = { light: lFixed, dark: dFixed }
      provenance[name] = 'diff:contrast'
    }
  }

  // 9. Typography and shape (not colours; kept in a separate map so the colour
  //    functions never see them).
  return { baseline, tokens, provenance, typography: TYPOGRAPHY, radius: RADIUS }
}

/**
 * Check the readability gate over a full token map.
 * @param {Record<string, { light: string, dark: string }>} tokens
 * @returns {{ pairs: object[], failures: object[], shiki: object[] }}
 */
export function gate(tokens) {
  const surface = { light: tokens['--dsw-alias-bg-base'].light, dark: tokens['--dsw-alias-bg-base'].dark }

  /** Resolve a token to a colour, falling back to the surface for containers. */
  const colourOf = (name, mode) => {
    const entry = tokens[name]
    const raw = entry?.[mode]
    if (raw === undefined || !isColor(raw)) return null
    return parseColor(raw)
  }

  const pairs = []
  for (const pair of PAIRS) {
    const fgL = colourOf(pair.fg, 'light')
    const bgL = colourOf(pair.bg, 'light')
    const fgD = colourOf(pair.fg, 'dark')
    const bgD = colourOf(pair.bg, 'dark')
    if (fgL !== null && bgL !== null) {
      const bdL = parseColor(surface.light)
      const ratioL = contrast(fgL, bgL, bdL)
      pairs.push({
        ...pair,
        mode: 'light',
        ratio: ratioL,
        apcaLc: apcaContrast(fgL, bgL, bdL),
        status: status(ratioL, pair.floor, pair.inherited ?? false),
      })
    }
    if (fgD !== null && bgD !== null) {
      const bdD = parseColor(surface.dark)
      const ratioD = contrast(fgD, bgD, bdD)
      pairs.push({
        ...pair,
        mode: 'dark',
        ratio: ratioD,
        apcaLc: apcaContrast(fgD, bgD, bdD),
        status: status(ratioD, pair.floor, pair.inherited ?? false),
      })
    }
  }

  const shiki = []
  for (const name of Object.keys(SHIKI_ROLES)) {
    for (const mode of ['light', 'dark']) {
      const fg = colourOf(name, mode)
      const bg = colourOf('--dsw-alias-markdown-code-block', mode)
      if (fg === null || bg === null) continue
      const bd = parseColor(surface[mode])
      const ratio = contrast(fg, bg, bd)
      shiki.push({ token: name, mode, ratio, apcaLc: apcaContrast(fg, bg, bd), status: status(ratio, SHIKI_FLOOR, false) })
    }
  }

  const failures = [
    ...pairs.filter((p) => p.status === 'BROKEN'),
    ...shiki.filter((s) => s.status === 'BROKEN'),
  ]
  return { pairs, shiki, failures }
}

function status(ratio, floor, inherited) {
  if (ratio >= floor) return 'PASS'
  return inherited ? 'INHERITED' : 'BROKEN'
}

/**
 * The three colours the motion layer needs but the design system has no token
 * for — selection background, the text on it, and the focus halo.
 *
 * They are derived here, not in CSS, for one reason: a selection colour is a
 * *text background*, so it has to pass the same gate as every other pair. A
 * hard-coded `rgba(196,16,2,.2)` would look fine and drop selected text below
 * 4.5:1 without anyone noticing.
 *
 * @param {Record<string, { light: string, dark: string }>} tokens
 * @returns {{ selection: {light: string, dark: string}, selectionText: {light: string, dark: string}, focusHalo: {light: string, dark: string}, contrast: object[] }}
 */
export function deriveMotion(tokens) {
  const accent = '--dsw-alias-state-business-primary'
  const out = { selection: {}, selectionText: {}, focusHalo: {}, contrast: [] }

  for (const mode of /** @type {const} */ (['light', 'dark'])) {
    const surface = parseColor(tokens['--dsw-alias-bg-base']?.[mode] ?? SURFACE[mode])
    const ink = tokens['--dsw-alias-label-primary'][mode]
    const accentHex = tokens[accent]?.[mode] ?? (mode === 'light' ? '#c41002' : '#db6150')

    // A wash of the accent over the surface: enough to read as "selected",
    // light enough that body text on top still clears the body floor.
    const { L, C, h } = toOklch(parseColor(accentHex))
    const washL = mode === 'light' ? L + 0.34 : L - 0.22
    const selection = toHex([...oklchToSrgb(washL, C * 0.55, h), 1])
    out.selection[mode] = selection

    // Text on the selection: keep the theme's ink when it passes, otherwise the
    // far extreme, so a highlight can never make text unreadable.
    const inkRatio = contrast(parseColor(ink), parseColor(selection))
    out.selectionText[mode] = inkRatio >= 4.5 ? ink : contrast(parseColor('#000000'), parseColor(selection)) >= contrast(parseColor('#ffffff'), parseColor(selection)) ? '#000000' : '#ffffff'
    out.contrast.push({ pair: `selection-text on selection (${mode})`, ratio: contrast(parseColor(out.selectionText[mode]), parseColor(selection)), floor: 4.5 })

    // The halo is decoration, not text: a low-alpha accent ring reads as a glow
    // without competing with the outline itself.
    out.focusHalo[mode] = `color-mix(in srgb, ${accentHex} 28%, transparent)`

    void surface
  }
  return out
}

/**
 * The `prefers-contrast: more` palette.
 *
 * High contrast is not a different theme: it is the same theme with the floors
 * raised. The four text roles that sit below AAA on the reading surface are
 * re-solved against it (the raised contrast is only worth anything if it is
 * measured), and the two hairline borders are lifted to the 3:1 non-text floor
 * so a border does not disappear for a user who asked for more contrast.
 *
 * The values are applied by `tools/access.mjs` inside the media query, with
 * `!important`, because the theme runtime publishes the normal layer on the
 * same `body` element: an important declaration is what survives no matter
 * whether the runtime uses a stylesheet or inline properties.
 *
 * @param {Record<string, { light: string, dark: string }>} tokens
 * @returns {{
 *   light: Record<string, string>, dark: Record<string, string>,
 *   contrast: { mode: string, token: string, ratio: number, floor: number, why: string }[],
 *   failures: object[],
 * }}
 */
export function deriveAccess(tokens) {
  const surface = '--dsw-alias-bg-base'
  /** @type {Record<'light' | 'dark', Record<string, string>>} */
  const modes = { light: {}, dark: {} }
  const rows = []

  const TEXT = [
    ['--dsw-alias-label-secondary', 7.0, '次级文字'],
    ['--dsw-alias-label-tertiary', 5.5, '辅助文字'],
    ['--dsw-alias-label-caption', 4.5, '说明文字'],
    ['--dsw-alias-link', 7.0, '链接'],
  ]

  for (const mode of /** @type {const} */ (['light', 'dark'])) {
    const bg = parseColor(tokens[surface][mode])
    const ink = parseColor(tokens['--dsw-alias-label-primary'][mode])

    for (const [token, floor, why] of TEXT) {
      const seed = tokens[token]?.[mode]
      if (seed === undefined) continue
      // recolourPair keeps the hue and only moves luminance; a value that
      // already passes comes back unchanged.
      const fixed = recolourPair(seed, { floor, bgToken: surface }, tokens, mode)
      if (fixed === null) continue
      modes[mode][token.replace('--dsw-alias-', '')] = fixed
      const ratio = contrast(parseColor(fixed), bg)
      rows.push({ mode, token, ratio, floor, why })
    }

    // Borders: the smallest alpha of ink over the surface that clears the
    // floor. l2 keeps its stronger role from the normal layer, so it is solved
    // higher than l1 instead of both landing on the 3:1 minimum.
    for (const [name, key, floor] of [
      ['--dsw-alias-border-l1', 'border-l1', 3.0],
      ['--dsw-alias-border-l2', 'border-l2', 4.2],
    ]) {
      let chosen = null
      for (let alpha = 0.18; alpha <= 0.7; alpha += 0.02) {
        const rgba = [ink[0], ink[1], ink[2], alpha]
        if (contrast(rgba, bg) >= floor) {
          chosen = toHex([ink[0], ink[1], ink[2], alpha])
          break
        }
      }
      if (chosen === null) continue
      modes[mode][key] = chosen
      rows.push({ mode, token: name, ratio: contrast(parseColor(chosen), bg), floor, why: '边框' })
    }
  }

  return {
    ...modes,
    contrast: rows,
    failures: rows.filter((row) => row.ratio < row.floor),
  }
}

/**
 * Report whether every ramp keeps its baseline relative luminance, which is the
 * invariant that makes "readability first" hold for tokens this theme never saw.
 * @param {Record<string, { light: string, dark: string }>} tokens
 * @param {Record<string, string>} baselineMode
 * @param {'light' | 'dark'} mode
 * @returns {{ name: string, drift: number }[]}
 */
export function luminanceDrift(tokens, baselineMode, mode) {
  const out = []
  for (const [name, value] of Object.entries(baselineMode)) {
    const entry = tokens[name]
    if (entry === undefined) continue
    const before = parseColor(value)
    const after = parseColor(entry[mode])
    if (before === null || after === null) continue
    const drift = Math.abs(luminance(composite(before, [255, 255, 255, 1])) - luminance(composite(after, [255, 255, 255, 1])))
    out.push({ name, drift })
  }
  return out.sort((a, b) => b.drift - a.drift)
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const isMain = process.argv[1] !== undefined && process.argv[1].endsWith('palette.mjs')
if (isMain) {
  const { baseline, tokens, provenance, typography, radius } = generate()
  const result = gate(tokens)
  const sorted = Object.fromEntries(Object.entries(tokens).sort(([a], [b]) => a.localeCompare(b)))

  const drift = {
    light: luminanceDrift(tokens, baseline.modes.light, 'light').slice(0, 5),
    dark: luminanceDrift(tokens, baseline.modes.dark, 'dark').slice(0, 5),
  }

  // The reading-surface tints are not tokens: they are composed from tokens at
  // paint time, so their gate rows travel with the palette into report.json and
  // check.mjs re-measures them from tokens.json on every run.
  const prose = deriveProse(tokens)
  const access = deriveAccess(tokens)
  const motion = deriveMotion(tokens)

  /** @type {Record<string, any>} */
  const accentTokens = {}
  /** @type {Record<string, any>} */
  const accentReports = {}
  let accentFailed = false

  for (const preset of Object.values(ACCENTS)) {
    if (preset.id === 'cinnabar') {
      const swatch = {
        light: tokens['--dsw-alias-state-business-primary'].light,
        dark: tokens['--dsw-alias-state-business-primary'].dark,
      }
      accentTokens[preset.id] = { id: preset.id, name: preset.name, swatch, tokens: {} }
      const motionFails = motion.contrast.filter((c) => c.ratio < c.floor)
      accentReports[preset.id] = {
        id: preset.id,
        name: preset.name,
        swatch,
        motion,
        prose,
        access,
        failures: [...result.failures, ...prose.failures, ...access.failures, ...motionFails],
        passCount: result.pairs.filter((p) => p.status === 'PASS').length,
        totalPairs: result.pairs.length,
        shikiCount: result.shiki.length,
      }
      continue
    }

    const alt = generate(preset)
    const altGate = gate(alt.tokens)
    const altProse = deriveProse(alt.tokens)
    const altAccess = deriveAccess(alt.tokens)
    const altMotion = deriveMotion(alt.tokens)
    const altMotionFails = altMotion.contrast.filter((c) => c.ratio < c.floor)
    const delta = {}
    for (const [name, pair] of Object.entries(alt.tokens).sort(([a], [b]) => a.localeCompare(b))) {
      const base = tokens[name]
      if (base === undefined || base.light !== pair.light || base.dark !== pair.dark) {
        delta[name] = pair
      }
    }
    const swatch = {
      light: alt.tokens['--dsw-alias-state-business-primary'].light,
      dark: alt.tokens['--dsw-alias-state-business-primary'].dark,
    }
    const failures = [...altGate.failures, ...altProse.failures, ...altAccess.failures, ...altMotionFails]
    if (failures.length > 0) accentFailed = true
    accentTokens[preset.id] = { id: preset.id, name: preset.name, swatch, tokens: delta }
    accentReports[preset.id] = {
      id: preset.id,
      name: preset.name,
      swatch,
      motion: altMotion,
      prose: altProse,
      access: altAccess,
      failures,
      passCount: altGate.pairs.filter((p) => p.status === 'PASS').length,
      totalPairs: altGate.pairs.length,
      shikiCount: altGate.shiki.length,
    }
  }

  const measureDarkSteps = (map) => {
    const keys = ['--dsw-alias-bg-base', '--dsw-specific-sidebar-fill', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-2', '--dsw-alias-bg-layer-3']
    const ls = keys.map((k) => toOklch(parseColor(map[k].dark)).L)
    return ls.slice(1).map((L, i) => Number((L - ls[i]).toFixed(4)))
  }

  // Orthogonal paper / ink surfaces: store light/dark deltas against the default
  // Xuan Paper / Warm Ink palette, then verify all 16 (4 accents × 2 × 2) combos.
  const sujianGen = generate(ACCENTS.cinnabar, { light: SURFACES.light.sujian, dark: SURFACES.dark.warm })
  const obsidianGen = generate(ACCENTS.cinnabar, { light: SURFACES.light.xuan, dark: SURFACES.dark.obsidian })
  const lightDelta = {}
  const darkDelta = {}
  for (const name of Object.keys(tokens).sort((a, b) => a.localeCompare(b))) {
    if (sujianGen.tokens[name] && sujianGen.tokens[name].light !== tokens[name].light) lightDelta[name] = sujianGen.tokens[name].light
    if (obsidianGen.tokens[name] && obsidianGen.tokens[name].dark !== tokens[name].dark) darkDelta[name] = obsidianGen.tokens[name].dark
  }
  const surfaceTokens = {
    light: {
      xuan: { id: 'xuan', name: SURFACES.light.xuan.name, swatch: SURFACES.light.xuan.hex, tokens: {} },
      sujian: { id: 'sujian', name: SURFACES.light.sujian.name, swatch: SURFACES.light.sujian.hex, tokens: lightDelta },
    },
    dark: {
      warm: { id: 'warm', name: SURFACES.dark.warm.name, swatch: SURFACES.dark.warm.hex, tokens: {} },
      obsidian: { id: 'obsidian', name: SURFACES.dark.obsidian.name, swatch: SURFACES.dark.obsidian.hex, tokens: darkDelta },
    },
  }
  const surfaceReports = {
    light: {
      xuan: { id: 'xuan', name: SURFACES.light.xuan.name, hex: SURFACES.light.xuan.hex, deltaCount: 0, prose, access },
      sujian: {
        id: 'sujian',
        name: SURFACES.light.sujian.name,
        hex: SURFACES.light.sujian.hex,
        deltaCount: Object.keys(lightDelta).length,
        prose: deriveProse(sujianGen.tokens),
        access: deriveAccess(sujianGen.tokens),
      },
    },
    dark: {
      warm: {
        id: 'warm',
        name: SURFACES.dark.warm.name,
        hex: SURFACES.dark.warm.hex,
        deltaCount: 0,
        darkSteps: measureDarkSteps(tokens),
        prose,
        access,
      },
      obsidian: {
        id: 'obsidian',
        name: SURFACES.dark.obsidian.name,
        hex: SURFACES.dark.obsidian.hex,
        deltaCount: Object.keys(darkDelta).length,
        darkSteps: measureDarkSteps(obsidianGen.tokens),
        prose: deriveProse(obsidianGen.tokens),
        access: deriveAccess(obsidianGen.tokens),
      },
    },
  }

  // Verify the exact client merge logic over all 4 × 2 × 2 = 16 combinations.
  const matrixResults = []
  const matrixFailures = []
  for (const accentPreset of Object.values(ACCENTS)) {
    for (const lightPreset of Object.values(SURFACES.light)) {
      for (const darkPreset of Object.values(SURFACES.dark)) {
        const merged = {}
        const aDelta = accentTokens[accentPreset.id].tokens
        const lDelta = surfaceTokens.light[lightPreset.id].tokens
        const dDelta = surfaceTokens.dark[darkPreset.id].tokens
        for (const name of Object.keys(tokens)) {
          const base = aDelta[name] ?? tokens[name]
          merged[name] = {
            light: lDelta[name] ?? base.light,
            dark: dDelta[name] ?? base.dark,
          }
        }
        const mGate = gate(merged)
        const mProse = deriveProse(merged)
        const mAccess = deriveAccess(merged)
        const mMotion = deriveMotion(merged)
        const mMotionFails = mMotion.contrast.filter((c) => c.ratio < c.floor)
        const mSteps = measureDarkSteps(merged)
        const mStepFails = mSteps.filter((d) => !Number.isFinite(d) || d < 0.025)
        const fails = [...mGate.failures, ...mProse.failures, ...mAccess.failures, ...mMotionFails]
        const key = `${accentPreset.id}/${lightPreset.id}/${darkPreset.id}`
        if (fails.length > 0 || mStepFails.length > 0) {
          matrixFailures.push({ combo: key, failures: fails, darkSteps: mSteps })
        }
        matrixResults.push({
          combo: key,
          passCount: mGate.pairs.filter((p) => p.status === 'PASS').length,
          totalPairs: mGate.pairs.length,
          broken: fails.length,
          minDarkStep: Math.min(...mSteps),
        })
      }
    }
  }
  const surfaceMatrix = { total: matrixResults.length, failures: matrixFailures, combos: matrixResults }
  if (matrixFailures.length > 0) accentFailed = true

  writeFileSync(join(HERE, 'tokens.json'), JSON.stringify({ tokens: sorted, typography, radius, accents: accentTokens, surfaces: surfaceTokens }, null, '\t') + '\n')

  const apcaPick = (items) =>
    items
      .filter((p) => Number.isFinite(p.apcaLc))
      .sort((a, b) => Math.abs(a.apcaLc) - Math.abs(b.apcaLc))
      .slice(0, 3)
      .map((p) => ({ mode: p.mode, why: p.why ?? p.token, fg: p.fg ?? p.token, bg: p.bg ?? '--dsw-alias-markdown-code-block', apcaLc: p.apcaLc, ratio: p.ratio }))
  const apcaSummary = {
    version: '0.0.98G-4g',
    weakestBody: apcaPick(result.pairs.filter((p) => p.floor >= 7.0)),
    weakestText: apcaPick(result.pairs.filter((p) => p.floor >= 4.5 && !p.indicator)),
    weakestDark: apcaPick(result.pairs.filter((p) => p.mode === 'dark' && !p.indicator)),
    weakestShiki: apcaPick(result.shiki),
  }

  const report = {
    generatedFrom: `@deepseek-ai/dsh-client-ui-theme@${baseline.pkg.version}`,
    baselineSource: baseline.pkg.source,
    counts: {
      tokens: Object.keys(tokens).length,
      ramps: baseline.ramps.length,
      semantic: baseline.semantic.length,
      shiki: Object.keys(SHIKI_ROLES).length,
    },
    surface: SURFACE,
    motion,
    access,
    prose,
    apca: apcaSummary,
    pairs: result.pairs,
    shiki: result.shiki,
    failures: result.failures,
    luminanceDrift: drift,
    provenance,
    accents: accentReports,
    surfaces: surfaceReports,
    surfaceMatrix,
  }
  writeFileSync(join(HERE, 'report.json'), JSON.stringify(report, null, '\t') + '\n')

  const pass = result.pairs.filter((p) => p.status === 'PASS').length
  const inherited = result.pairs.filter((p) => p.status === 'INHERITED').length
  console.log(`baseline @deepseek-ai/dsh-client-ui-theme@${baseline.pkg.version}`)
  console.log(`tokens written: ${Object.keys(tokens).length} (ramps ${baseline.ramps.length}, semantic ${baseline.semantic.length})`)
  console.log(`readability: ${pass} PASS / ${inherited} INHERITED / ${result.failures.length} BROKEN over ${result.pairs.length} pairs`)
  console.log(`reading surface: ${prose.contrast.length - prose.failures.length} PASS / ${prose.failures.length} BROKEN over ${prose.contrast.length} tinted rows`)
  console.log(`accents: ${Object.values(accentReports).map((a) => `${a.name}(${a.swatch.light}/${a.swatch.dark}, ${a.passCount}/${a.totalPairs}, delta ${Object.keys(accentTokens[a.id].tokens).length}, fail ${a.failures.length})`).join(' · ')}`)
  console.log(`surfaces: ${surfaceMatrix.total - surfaceMatrix.failures.length}/${surfaceMatrix.total} matrix PASS (sujian Δ${Object.keys(lightDelta).length}, obsidian Δ${Object.keys(darkDelta).length}, obsidian steps ${surfaceReports.dark.obsidian.darkSteps.join('/')})`)
  for (const mf of surfaceMatrix.failures) {
    console.log(`  BROKEN MATRIX [${mf.combo}] failures=${mf.failures.length} steps=${mf.darkSteps.join('/')}`)
  }
  for (const a of Object.values(accentReports)) {
    for (const f of a.failures) console.log(`  BROKEN [${a.id}] ${f.mode ?? ''} ${f.fg ?? f.token ?? f.pair} on ${f.bg ?? f.on ?? '-'} = ${(f.ratio ?? 0).toFixed(2)} (floor ${f.floor})`)
  }
  for (const f of prose.failures) console.log(`  BROKEN ${f.mode} ${f.fg} on ${f.on} = ${f.ratio.toFixed(2)} (floor ${f.floor})`)
  for (const f of result.failures) console.log(`  BROKEN ${f.mode} ${f.fg ?? f.token} on ${f.bg ?? 'code-block'} = ${f.ratio.toFixed(2)}`)
  for (const f of result.pairs.filter((p) => p.status === 'INHERITED')) {
    console.log(`  INHERITED ${f.mode} ${f.fg} on ${f.bg} = ${f.ratio.toFixed(2)} (baseline also below ${f.floor})`)
  }
  if (process.env.INKSTONE_DEBUG) {
    for (const n of ['--dsw-static-deepseek-500', '--dsw-static-neutral-bluish-600', '--dsw-alias-link', '--dsw-alias-label-tertiary']) {
      const e = tokens[n]
      console.log(`  dbg ${n} ${e ? e.light : 'missing'} lum=${e ? luminance(parseColor(e.light)).toFixed(4) : '-'}`)
    }
  }
  const worst = result.pairs.filter((p) => Number.isFinite(p.ratio)).sort((a, b) => a.ratio - b.ratio).slice(0, 5)
  console.log('lowest ratios:')
  for (const p of worst) console.log(`  ${p.ratio.toFixed(2)}  ${p.mode} ${p.why} (Lc ${p.apcaLc})`)
  console.log('lowest APCA text (observational):')
  for (const p of apcaSummary.weakestText) console.log(`  Lc ${p.apcaLc}  ${p.mode} ${p.why} (${p.ratio.toFixed(2)}:1)`)
  console.log(`max luminance drift (ramps): light ${drift.light[0]?.drift.toFixed(4)} / dark ${drift.dark[0]?.drift.toFixed(4)}`)
  if (result.failures.length > 0 || prose.failures.length > 0 || access.failures.length > 0 || accentFailed) process.exitCode = 1
}
