/**
 * The finish layer: scrollbars and the small, high-frequency details.
 *
 * Everything here is a *detail* — none of it carries reading text, so it has no
 * place in the contrast gate, and none of it changes layout. The rule the layer
 * follows is the one the rest of the theme follows: keep the host's geometry,
 * change only the ink.
 *
 * 1. **Scrollbar.** DSH ships a 5px pill thumb, a transparent track and a
 *    `corner-shape: round` silhouette; the theme already recolours the two
 *    scrollbar tokens through the palette. What is still neutral is the *hover*
 *    state: the thumb turns grey. This layer tints hover/active with cinnabar,
 *    at 65%/75% so the thumb clears the 3:1 non-text floor against the surface
 *    instead of merely looking pink. Width and `background-clip` are inherited
 *    from the host rule and never restated — restating geometry is how a theme
 *    ends up shifting a scroll container by a few pixels.
 *
 * 2. **Task-list checkboxes.** The markdown stylesheet gives them
 *    `accent-color: var(--dsw-alias-label-secondary)` (grey). They are controls,
 *    not text, so the accent is the honest colour: one line, scoped to a
 *    message row.
 *
 * 3. **`kbd`.** Raw HTML in a message may carry keyboard keys; the host has no
 *    rule for them. They get the inline-code surface plus the same 1px bottom
 *    edge the reading surface gives inline code, so a key and a code span look
 *    like siblings.
 *
 * No selector here reaches a menu, a dialog, the composer or a settings panel:
 * the scrollbar rules are pseudo-elements on the page's own scroll containers,
 * and the rest is scoped to `[data-chat-turn]`.
 */

/**
 * The hover/active mixes, exported so `check.mjs` can assert them without
 * scraping CSS.
 */
export const DETAILS = {
  /** Accent share of the scrollbar thumb on hover and while dragging. */
  thumbHover: 0.65,
  thumbActive: 0.75,
}

/**
 * The stylesheet.
 * @returns {string}
 */
export function detailsCss() {
  return /* css */ `
/* ---- scrollbar ---------------------------------------------------------
   The host draws a 5px pill: width, border, background-clip and the rounded
   silhouette all stay as they are. Only the pointer states are restated, in
   cinnabar. Mixing with the host's own hover token keeps a trace of the grey
   so the bar still reads as a scrollbar and not as an accent stripe. */
@media (hover: hover) {
  body :not([data-sidebar-scrollbar-quiet])::-webkit-scrollbar-thumb:hover {
    background-color: color-mix(in srgb,
      var(--dsw-alias-state-business-primary) 65%,
      var(--dsw-alias-scrollbar-hover-l2, var(--dsw-alias-scrollbar-bg-l2)));
  }
}

body :not([data-sidebar-scrollbar-quiet])::-webkit-scrollbar-thumb:active {
  background-color: color-mix(in srgb,
    var(--dsw-alias-state-business-primary) 75%,
    var(--dsw-alias-scrollbar-hover-l2, var(--dsw-alias-scrollbar-bg-l2)));
}

body ::-webkit-scrollbar-corner {
  background: transparent;
}

/* ---- task list ---------------------------------------------------------
   A checkbox is a control, not text: the accent colour is what tells a
   checked task apart from an unchecked one at a glance. */
body [data-chat-turn] input[type="checkbox"] {
  accent-color: var(--dsw-alias-state-business-primary);
}

/* ---- keyboard keys -----------------------------------------------------
   Only raw HTML produces a kbd, and the host has no rule for it. It borrows
   the inline-code surface and the reading surface's bottom edge so a key and
   a code span read as the same family. */
body [data-chat-turn] kbd {
  display: inline-block;
  box-sizing: border-box;
  padding: 0 5px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-xs, 4px);
  background: var(--dsw-alias-markdown-inline-code);
  font-family: var(--ds-font-family-code, var(--dsh-font-family-code-default));
  font-size: 0.875em;
  line-height: 1.6;
  box-shadow: inset 0 -1px 0 var(--cinnabar-prose-code-edge);
}
`
}
