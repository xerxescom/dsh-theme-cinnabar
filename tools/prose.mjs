/**
 * The reading-surface layer: the ink work done *inside* a message, not around it.
 *
 * The palette already solved colour. What is left in a session is shape: DSH
 * renders Markdown with its own CSS Module — headings that are only a size jump,
 * blockquotes that are a grey rule, tables that are hairlines, a divider that is
 * the same hairline again. None of it is wrong; all of it is anonymous. This
 * layer gives the reading surface a paper-and-seal identity without moving a
 * single token, because everything it paints is derived from tokens it never
 * overrides.
 *
 * **Scoping is the contract.** Every selector in the generated sheet starts
 * with `body [data-chat-turn]`. That attribute is emitted by the chat package on
 * the message row, it is not a CSS Module hash, and it exists only where prose
 * lives — so the styles stop at the edge of a conversation. Menus, dialogs, the
 * composer and the settings panels never see them. If DSH ever stops emitting
 * the attribute the rules go inert; the theme keeps working, the flourishes just
 * disappear.
 *
 * **Tints are derived, not picked.** A quote wash or a zebra row is a *text
 * background*, so it has to clear the same gate as every token pair. The values
 * are composed here from the accent and the surface, and the gate rows come back
 * with the colours — a hand-written `rgba(196,16,2,.06)` would look identical and
 * silently drop quoted links below 4.5:1. `tools/check.mjs` recomputes every row
 * from `tokens.json` on each run.
 *
 * **Nothing here changes the type scale.** DSH ships `--dsw-font-markdown-*`
 * (180 variables, defined in the shell rather than registered as theme tokens),
 * and overriding it is a separate decision with its own trade-offs — font
 * fallback, CJK metrics, existing font-size settings. This layer only draws.
 * `tools/check.mjs` fails if it ever restates one of those variables.
 */
import { apcaContrast, composite, contrast, parseColor, toHex } from './color.mjs'

/** The token the quote rule and the heading rule are mixed from. */
const ACCENT = '--dsw-alias-state-business-primary'

/** The surface every tint is flattened over; also the worst case a zebra row's text sits on. */
const SURFACE = '--dsw-alias-bg-base'

/** Pure ends of the neutral ramp — used to recess or lift a surface, never as a colour of their own. */
const INK = '--dsw-static-neutral-1000'
const PAPER = '--dsw-static-neutral-00'

/**
 * Every number the layer prints. Kept here rather than in the CSS so the gate
 * and the stylesheet cannot disagree about what the tint actually is.
 *
 * **Why the two schemes quote differently.** A quote gets a wash only where a
 * wash is free. In light mode the accent is a dark red on paper: 6% of it reads
 * as warm paper and quoted links still clear 5.1:1. In dark mode the accent is
 * *light* coral, so any wash lifts the backdrop toward the link's own
 * luminance — even 3% drops `link` from 5.04:1 to 4.35:1, under the floor. The
 * dark quote therefore recesses into the ink instead (16% of pure black), which
 * lifts link contrast to 4.8:1 and reads as quoted text cut into the page. The
 * two recipes are separate numbers, not a taste call: the gate chose them.
 */
export const PROSE = {
  /** What a quote is mixed from, per scheme. */
  quoteMix: {
    light: { token: ACCENT, alpha: 0.06 },
    dark: { token: INK, alpha: 0.16 },
  },
  /** Alpha of the quote's left rule; a line has to be visible, text does not sit on it. */
  quoteRuleTint: 0.55,
  /**
   * Zebra rows step *away* from the surface: a shade darker on paper, a shade
   * lighter on ink. The design system's own layer tokens do not help here — all
   * three light layers are the same near-white — so the step is mixed from the
   * neutral ends instead.
   */
  zebraMix: {
    light: { token: INK, alpha: 0.025 },
    dark: { token: PAPER, alpha: 0.05 },
  },
  /** The hover step above a zebra row, same mixing token. */
  zebraHoverAlpha: { light: 0.04, dark: 0.075 },
  /** Header underline under a table head — a rule, not a fill. */
  headRuleTint: 0.38,
  /** Inline-code inner bottom edge. */
  codeEdgeTint: 0.12,
  /** Geometry of the short rule under h1/h2. */
  headingRule: { widthPx: 34, heightPx: 2, offsetPx: 8 },
  /** The divider: a short stroke instead of a full-width hairline. */
  dividerWidthPx: 64,
  /** Warm paper shadow under a picture; decoration, so it carries no gate. */
  imageShadow: {
    light: 'rgba(74, 52, 36, 0.18)',
    dark: 'rgba(0, 0, 0, 0.55)',
  },
}

/**
 * Flatten `hex` at `alpha` over `backdrop` and return an opaque hex.
 * @param {string} hex
 * @param {string} backdrop
 * @param {number} alpha 0–1
 * @returns {string}
 */
function over(hex, backdrop, alpha) {
  const [r, g, b] = parseColor(hex)
  return toHex(composite([r, g, b, alpha], parseColor(backdrop)))
}

/**
 * Derive the reading-surface colours and re-measure them.
 *
 * The contrast rows are the point. Every colour this layer introduces is a
 * surface for text that the host already renders at body or secondary weight,
 * so each one is measured against the text that will sit on it — not against
 * the accent it was mixed from.
 *
 * @param {Record<string, { light: string, dark: string }>} tokens
 * @returns {{
 *   light: Record<string, string>,
 *   dark: Record<string, string>,
 *   contrast: { mode: string, fg: string, on: string, ratio: number, floor: number, why: string }[],
 *   failures: { mode: string, fg: string, on: string, ratio: number, floor: number, why: string }[],
 * }}
 */
export function deriveProse(tokens) {
  /** @type {Record<'light' | 'dark', Record<string, string>>} */
  const modes = { light: {}, dark: {} }
  const rows = []

  for (const mode of /** @type {const} */ (['light', 'dark'])) {
    const surface = tokens[SURFACE]?.[mode] ?? (mode === 'light' ? '#faf7f2' : '#23201c')
    const accent = tokens[ACCENT]?.[mode] ?? (mode === 'light' ? '#c41002' : '#db6150')
    const quoteRecipe = PROSE.quoteMix[mode]
    const zebraRecipe = PROSE.zebraMix[mode]
    const mixToken = (token, fallback) => tokens[token]?.[mode] ?? fallback

    const palette = {
      quoteBg: over(mixToken(quoteRecipe.token, surface), surface, quoteRecipe.alpha),
      quoteRule: over(accent, surface, PROSE.quoteRuleTint),
      zebra: over(mixToken(zebraRecipe.token, surface), surface, zebraRecipe.alpha),
      zebraHover: over(mixToken(zebraRecipe.token, surface), surface, PROSE.zebraHoverAlpha[mode]),
      headRule: over(accent, surface, PROSE.headRuleTint),
      codeEdge: over(accent, surface, PROSE.codeEdgeTint),
      imageShadow: PROSE.imageShadow[mode],
    }
    modes[mode] = palette

    // The text that can land on each tinted surface. Body text keeps the body
    // floor (7:1); quotes and cells may also carry secondary text and links, so
    // they are measured at their own floors.
    const surfaces = {
      quoteBg: { why: '引用块', floors: [
        ['--dsw-alias-label-primary', 7.0],
        ['--dsw-alias-label-secondary', 4.5],
        ['--dsw-alias-link', 4.5],
      ] },
      zebra: { why: '表格斑马行', floors: [
        ['--dsw-alias-label-primary', 7.0],
        ['--dsw-alias-label-secondary', 4.5],
      ] },
      zebraHover: { why: '表格悬停行', floors: [
        ['--dsw-alias-label-primary', 7.0],
      ] },
    }

    for (const [surfaceKey, spec] of Object.entries(surfaces)) {
      for (const [fgToken, floor] of spec.floors) {
        const fg = tokens[fgToken]?.[mode]
        if (fg === undefined) continue
        const fgRgba = parseColor(fg)
        const bgRgba = parseColor(palette[surfaceKey])
        const ratio = contrast(fgRgba, bgRgba)
        const apcaLc = apcaContrast(fgRgba, bgRgba)
        rows.push({ mode, fg: fgToken, on: surfaceKey, ratio, apcaLc, floor, why: spec.why })
      }
    }
  }

  return {
    ...modes,
    contrast: rows,
    failures: rows.filter((row) => row.ratio < row.floor),
  }
}

/**
 * The derived colours as CSS custom properties, one block per scheme.
 *
 * Emitted as variables for the same reason the motion layer is: the stylesheet
 * itself then has no colour literal that could drift from `report.json`.
 *
 * @param {ReturnType<typeof deriveProse>} prose
 * @returns {string}
 */
export function proseVariables(prose) {
  const names = ['quoteBg', 'quoteRule', 'zebra', 'zebraHover', 'headRule', 'codeEdge', 'imageShadow']
  const kebab = (name) => name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
  const block = (mode) =>
    [`body${mode === 'dark' ? '[data-ds-dark-theme]' : ''} {`]
      .concat(names.map((name) => `  --cinnabar-prose-${kebab(name)}: ${prose[mode][name]};`))
      // Geometry is scheme-independent, but it is written per block so a rule
      // that reads one variable never depends on which block won the cascade.
      .concat([
        `  --cinnabar-prose-heading-width: ${PROSE.headingRule.widthPx}px;`,
        `  --cinnabar-prose-heading-height: ${PROSE.headingRule.heightPx}px;`,
        `  --cinnabar-prose-heading-offset: ${PROSE.headingRule.offsetPx}px;`,
        `  --cinnabar-prose-divider-width: ${PROSE.dividerWidthPx}px;`,
      ])
      .concat(['}'])
      .join('\n')
  return [block('light'), block('dark')].join('\n\n')
}

/**
 * The reading-surface stylesheet.
 *
 * Only additive declarations, and every one is documented with what the host
 * already does, so a future upgrade can tell a broken rule from a redundant one.
 * @returns {string}
 */
export function proseCss() {
  return /* css */ `
/* ---- reading surface ----------------------------------------------------
   The ink work inside a message. Every selector is scoped to
   [data-chat-turn] — the one stable hook the chat package puts on a message
   row — so nothing here can reach a menu, a dialog, the composer or the
   settings panels. Nothing is animated except the table's hover wash, and that
   sits inside the reduced-motion guard.

   Colours arrive as --cinnabar-prose-* variables derived in tools/prose.mjs and
   gated in tools/check.mjs; the sheet itself carries no literal. */

/* A section title gets a short cinnabar rule in the space the host already
   reserves below it. Absolute, so the heading does not move and the 16px
   margin the host sets is untouched. */
body [data-chat-turn] :is(h1, h2) {
  position: relative;
}

/* Titles are set in serif, the body stays sans — the one change in this sheet
   that is about *voice* rather than colour. Nothing else about the scale moves:
   no size, no weight, no margin, no line-height. The stack starts with Latin
   serifs and falls through to CJK ones, so a machine with none of them gets the
   host's own sans and the layer simply stops being visible. No font file ships
   with this plugin — the roadmap rejected that (bundling fonts is a different
   product, with its own licence and weight budget). */
body [data-chat-turn] :is(h1, h2, h3, h4, h5, h6) {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
}

body [data-chat-turn] :is(h1, h2)::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: calc(-1 * var(--cinnabar-prose-heading-offset));
  width: var(--cinnabar-prose-heading-width);
  height: var(--cinnabar-prose-heading-height);
  border-radius: 1px;
  background: linear-gradient(90deg, var(--cinnabar-prose-quote-rule), transparent);
  pointer-events: none;
}

/* A quote is a piece of quoted paper, not a grey bracket: the host's 2px
   caption-coloured rule becomes cinnabar, the block gets a wash, and the right
   corners soften. The wash is derived and gated, not eyeballed. */
body [data-chat-turn] blockquote {
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-radius: 0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0;
  background: var(--cinnabar-prose-quote-bg);
  padding: 8px 14px;
}

/* Tables: the host draws a hairline under every row. Keep the lines, add the
   other half of a ledger — a cinnabar head rule and alternating paper. */
body [data-chat-turn] thead th {
  border-bottom-color: var(--cinnabar-prose-head-rule);
}

body [data-chat-turn] tbody tr:nth-child(even) {
  background: var(--cinnabar-prose-zebra);
}

@media (hover: hover) {
  body [data-chat-turn] tbody tr:hover {
    background: var(--cinnabar-prose-zebra-hover);
  }
}

/* The wash is the only thing that moves, and only while the pointer is already
   on the row — so it is a colour transition, not an entrance. */
@media (prefers-reduced-motion: no-preference) {
  body [data-chat-turn] tbody tr {
    transition: background-color 120ms var(--cinnabar-ease, cubic-bezier(.22, .61, .36, 1));
  }
}

/* The divider: one short ink stroke instead of a full-width hairline. The
   host's 32px vertical margin stays, so the rhythm of a long answer does not
   shift. */
body [data-chat-turn] hr {
  width: var(--cinnabar-prose-divider-width);
  height: 1px;
  background: linear-gradient(90deg, var(--cinnabar-prose-quote-rule), transparent);
}

/* Pictures sit *on* the paper, so they get a hairline and a warm drop shadow;
   the host already rounds them. */
body [data-chat-turn] img {
  border: 0.5px solid var(--dsw-alias-border-l1);
  box-shadow: 0 12px 28px -18px var(--cinnabar-prose-image-shadow);
}

/* A resting underline makes a link identifiable before the pointer arrives
   (WCAG 1.4.1). It is drawn in the same 55% ink line as the heading rule and
   the quote edge, so a session has one accent line colour, not four. The host's
   dotted hover underline still wins on :hover — it is a class plus a
   pseudo-class, so it out-specifies this rule — and that is the intended
   hand-off. */
body [data-chat-turn] :is(p, li, blockquote, td) a {
  text-decoration-line: underline;
  text-decoration-color: var(--cinnabar-prose-quote-rule);
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}

/* Inline code keeps the host's fill and hairline; the inner bottom edge is what
   makes it read as set type rather than as a highlighted word. */
body [data-chat-turn] :not(pre) > code {
  box-shadow: inset 0 -1px 0 var(--cinnabar-prose-code-edge);
}
`
}
