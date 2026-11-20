/**
 * Who is speaking, said by the paper instead of a chat bubble.
 *
 * The host draws a user message as a right-aligned chip (`UserMessageBubble`,
 * `--dsw-specific-bubble`). This layer turns that chip into a **margin note**:
 * the fill goes away, the text goes back to the full column width, and the
 * message hangs from a cinnabar rule with a small "你" colophon above it.
 *
 * The hook is `[data-message-bubble]`, an empty attribute the chat package puts
 * on its own bubble component (`showBubble && <UserMessageBubble
 * data-message-bubble />`). It is deliberately not a CSS-module class: hashed
 * names change every build, attributes do not. If the attribute ever disappears
 * this layer goes quiet and the bubble simply comes back — the intended failure
 * mode, same as the rest of the reading surface.
 *
 * The host aligns the bubble with a hashed class on an ancestor. Rather than
 * naming it, the turn's direct children are forced to block and the bubble to
 * 100%, which makes the note fill the column whatever the ancestor's layout is.
 *
 * No new tokens: the rule borrows the reading surface's quote colour, the
 * label borrows the secondary text colour.
 */

/**
 * The margin-note stylesheet.
 * @returns {string}
 */
export function identityCss() {
  return /* css */ `
/* ---- message identity ---------------------------------------------------
   A turn that carries a user bubble becomes a note in the margin. The rule is
   drawn as a border on the turn, so it spans the whole message — attachments
   included — without a pseudo-element fighting the label for :before. */

body [data-chat-turn]:has([data-message-bubble]) {
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-radius: 1px;
  padding-left: 18px;
}

/* The colophon: one small line saying whose note this is. It borrows the
   secondary label colour (4.5:1 on paper in both schemes) rather than the
   caption colour, because it carries meaning, not decoration. */
body [data-chat-turn]:has([data-message-bubble])::before {
  content: "你";
  display: block;
  margin-bottom: 2px;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.08em;
  color: var(--dsw-alias-label-secondary);
}

/* Whatever the host wrapped the bubble in, make it fill the column. */
body [data-chat-turn]:has([data-message-bubble]) > * {
  display: block;
  width: 100%;
  max-width: 100%;
}

/* The chip itself becomes plain paper text: same size and line-height the host
   already set, no fill, no rounding, no padding. */
body [data-chat-turn] [data-message-bubble] {
  width: 100%;
  max-width: 100%;
  align-self: stretch;
  justify-self: stretch;
  margin: 0;
  background: none;
  border: 0;
  border-radius: 0;
  padding: 0;
  color: var(--dsw-alias-label-primary);
}
`
}

/** Geometry and copy the live probe checks against (`tools/live-check.mjs`). */
export const IDENTITY = { rulePx: 2, colophon: '你' }
