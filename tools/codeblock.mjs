/**
 * The code block's banner, turned into a piece of stationery: the language name
 * becomes a small solid seal, the banner gets a hairline instead of a colour
 * step, and the copy/wrap actions stay out of the way until the pointer or the
 * keyboard arrives.
 *
 * Hooks are the two attributes the page shell puts on its own code block:
 *
 *   `[data-code-wrap]`        — the card
 *   `[data-code-block-banner]` — the header strip (language + actions)
 *
 * The language span has no attribute of its own, so it is addressed
 * structurally: the banner's first child is the heading, and the heading's
 * first span is the language (`heading > span.language`, then an optional
 * title). That is the one brittle selector here — if the shell ever puts the
 * status before the language, the chip would land on the wrong element. The
 * render probe (`tools/code-options.mjs`) is what caught the shape; `check.mjs`
 * asserts the layer only ever addresses banner descendants.
 *
 * The actions are the banner's `button`s: copy and wrap. The "expand" control
 * for long code lives in the body, not the banner, so it keeps its visibility —
 * hiding a way to see the rest of the code would be a real loss.
 *
 * No new tokens: the seal is the accent on the page colour (already a gated
 * pair), the hairline is the secondary label at 12%.
 */

/**
 * The code-block stylesheet.
 * @returns {string}
 */
export function codeblockCss() {
  return /* css */ `
/* ---- code block banner --------------------------------------------------
   A hairline instead of a colour step: the shell paints the banner one surface
   lighter than the body, which reads as a second material. Inset shadow, so the
   banner keeps its 9px padding and its height. */
body [data-chat-turn] [data-code-block-banner] {
  box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent);
}

/* The language name as a seal: solid cinnabar, page-coloured letters, and set
   in the code face at 10px. It marks what the block *is*, so it is square, not
   tilted — the stamp tilt belongs to the error marks in tools/stamp.mjs. */
body [data-chat-turn] [data-code-block-banner] > :first-child > span:first-child {
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-bg-base);
  border-radius: 2px;
  padding: 0 6px;
  font-size: 10px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

/* Copy and wrap wait for the pointer. They are text-only affordances; on a
   long session they were a row of grey words on every code block. Hidden with
   opacity, not visibility, so they stay tabbable and keep their layout. */
body [data-chat-turn] [data-code-block-banner] button {
  opacity: 0;
}

@media (prefers-reduced-motion: no-preference) {
  body [data-chat-turn] [data-code-block-banner] button {
    transition: opacity 120ms var(--cinnabar-ease, cubic-bezier(.22, .61, .36, 1));
  }
}

body [data-chat-turn] [data-code-block-banner]:hover button,
body [data-chat-turn] [data-code-block-banner]:focus-within button {
  opacity: 1;
}
`
}

/** What the live probe checks: the seal's type size and the actions' rest state. */
export const CODEBLOCK = { languageFontPx: 10, actionsRestOpacity: 0 }
