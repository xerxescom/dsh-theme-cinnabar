/**
 * Who is speaking, said by the paper instead of a chat bubble.
 *
 * The host draws a user message as a right-aligned chip (`UserMessageBubble`,
 * `--dsw-specific-bubble`). This layer turns that chip into a **margin note**:
 * the fill goes away, the text goes back to the full column width, and the
 * message hangs from a cinnabar rule in the margin.
 *
 * 0.16 曾在这条线顶上加一行小字「你」当署名，实际用下来是多余的：那一行只在第一个
 * 用户消息上方看得见意义，后面的每一轮都在重复同一句话，还把第一行正文往下挤了 18px。
 * 署名撤掉，线保留——谁在说话由对齐方式和位置自己说明。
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
 * No new tokens: the rule borrows the reading surface's quote colour.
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

/** Geometry the live probe checks against (`tools/live-check.mjs`). */
export const IDENTITY = { rulePx: 2 }
