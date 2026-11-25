/**
 * 回合版框：把一问一答包进一个框里。
 *
 * 要解决的问题不是配色，是"找不到"：提问是页边批注（2px 朱砂线），回答是普通
 * 正文，中间没有任何东西。连着五轮，整列读下来就是一段长文——想找回三轮前问过
 * 的那句话，只能滚回去一行行看。
 *
 * 做法是给每一轮画一个版框（古书页面上那个框），提问那一段当题头：上边、极淡的
 * 底色、下缘一道更淡的分隔线，左缘保留身份层的朱砂短线。回答在框里自由流动。
 *
 * 三个必须说清楚的约束：
 *
 * - **没有"轮"这个元素可用。** `data-chat-turn` 是轮次编号（数字），同一轮里的
 *   思考、调工具、正文各自成行，外层还套着一个 group 行。所以框的左右边只能由
 *   每一行各画一段，上下边落在首行和末行——拼起来才是一个框。
 * - **`:has()` 不能嵌套。** 规范禁止 `:has()` 里再写 `:has()`，Chromium 会整条
 *   规则丢弃（不是只丢那一段）。"下一行是提问"因此写成
 *   `:has(+ [data-chat-turn] [data-message-bubble])`——同级选择器后面接后代选择器，
 *   没有嵌套。
 * - **只画在最深的那一层。** 带着别的回合行的外层（group 行）不画，否则同一处会
 *   出现两道边。`check.mjs` 有一条断言盯着这里不出现嵌套的 `:has()`。
 *
 * 宿主哪天换了 `data-chat-turn`，框整体消失、正文照旧——和别的层一样的失效方式。
 */

/** Geometry the live probe checks against (`tools/live-check.mjs`). */
export const ROUND = {
  framePx: 1,
  radiusPx: 8,
  gapPx: 30,
  padPx: 20,
}

/**
 * The round-frame stylesheet.
 * @returns {string}
 */
export function roundCss() {
  return /* css */ `
/* ---- 回合版框 ------------------------------------------------------------
   三个颜色都是算出来的，不是新 token：框线是次级文字兑透明，题头底色是正文色
   兑透明（深色下是"提亮一档"，浅色下是"压灰一档"），分隔线再淡一档。 */

body {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 18%, transparent);
  --cinnabar-round-band: color-mix(in srgb, var(--dsw-alias-label-primary) 2.5%, transparent);
  --cinnabar-round-divider: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent);
}

/* 墨底上同样的百分比会淡一档，所以深色单独一组。 */
body[data-ds-dark-theme] {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 26%, transparent);
  --cinnabar-round-band: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent);
  --cinnabar-round-divider: color-mix(in srgb, var(--dsw-alias-label-secondary) 18%, transparent);
}

/* 左右两道边由每一行各画一段。行与行之间没有外边距时，这些段拼起来就是一条线。 */
body [data-chat-turn]:not(:has([data-chat-turn])) {
  border-left: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-right: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  padding-left: ${ROUND.padPx}px;
  padding-right: ${ROUND.padPx}px;
}

/* 提问行是题头：上边、极淡底色、下缘一道更淡的分隔线，左缘留身份层那道朱砂短线
   （2px，比框线粗一号，是这一轮唯一的朱砂）。 */
body [data-chat-turn]:not(:has([data-chat-turn])):has([data-message-bubble]) {
  border-top: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-bottom: 1px solid var(--cinnabar-round-divider);
  border-radius: ${ROUND.radiusPx}px ${ROUND.radiusPx}px 0 0;
  background-color: var(--cinnabar-round-band);
  padding-top: 13px;
  padding-bottom: 13px;
  margin-top: ${ROUND.gapPx}px;
}

/* 末行收口：下一行就是下一个提问，或者后面没有回合行了。 */
body [data-chat-turn]:not(:has([data-chat-turn])):has(+ [data-chat-turn] [data-message-bubble]),
body [data-chat-turn]:not(:has([data-chat-turn])):not(:has(~ [data-chat-turn])) {
  border-bottom: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-radius: 0 0 ${ROUND.radiusPx}px ${ROUND.radiusPx}px;
}

/* 只问了、还没答的那一行：首行同时是末行，四角都圆。 */
body [data-chat-turn]:has([data-message-bubble]):not(:has(~ [data-chat-turn])) {
  border-radius: ${ROUND.radiusPx}px;
}
`
}
