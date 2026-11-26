/**
 * 回合版框：把一问一答装裱成一张卡。
 *
 * 要解决的问题不是配色，是"找不到"：提问是页边批注（2px 朱砂线），回答是普通
 * 正文，中间没有任何东西。连着五轮，整列读下来就是一段长文——想找回三轮前问过
 * 的那句话，只能滚回去一行行看。
 *
 * 经过两轮反馈（"太简单了" → "不够精美"），最后落在"装裱"上，而不是继续加小装饰：
 *
 *   1. 双框：外 1px 发丝线 + 内 1px 细线（内缩 5px），像裱画的两道边
 *   2. 卡面：框内一层极淡底色，深色下比纸面亮一档，浅色下压灰一档
 *   3. 抬升：题头上缘与末行下缘各一道短投影，卡从纸面上浮起来
 *   4. 题头：衬线提问 + 22px「问」小印 + 40px 朱砂短线接渐隐
 *
 * 三个必须说清楚的约束：
 *
 * - **没有"轮"这个元素可用。** `data-chat-turn` 是轮次编号（数字），同一轮里的
 *   思考、调工具、正文各自成行，外层还套着一个 group 行。所以框的左右边只能由
 *   每一行各画一段，上下边落在首行和末行——拼起来才是一个框。
 * - **`:has()` 不能嵌套。** 规范禁止 `:has()` 里再写 `:has()`，Chromium 会整条
 *   规则丢弃（不是只丢那一段）。"下一行是提问"因此写成
 *   `:has(+ [data-chat-turn] [data-message-bubble])`——同级选择器后面接后代选择器。
 * - **只画在最深的那一层。** 带着别的回合行的外层（group 行）不画，否则同一处会
 *   出现两道边。`check.mjs` 有一条断言盯着这里不出现嵌套的 `:has()`。
 *
 * 宿主哪天换了 `data-chat-turn`，框整体消失、正文照旧——和别的层一样的失效方式。
 */

/** Geometry the live probe checks against (`tools/live-check.mjs`). */
export const ROUND = {
  framePx: 1,
  innerPx: 6,
  radiusPx: 6,
  gapPx: 34,
  padPx: 22,
  sealPx: 22,
  tickPx: 40,
  liftPx: 10,
}

/**
 * The round-frame stylesheet.
 * @returns {string}
 */
export function roundCss() {
  return /* css */ `
/* ---- 回合版框 ------------------------------------------------------------
   颜色全部是算出来的，不新增 token：框线、内线、分隔线是次级文字兑透明，
   卡面是正文色兑透明，投影是一层暖黑。 */

body {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 20%, transparent);
  --cinnabar-round-inner: color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent);
  --cinnabar-round-fill: color-mix(in srgb, #ffffff 55%, transparent);
  --cinnabar-round-band: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent);
  --cinnabar-round-edge: color-mix(in srgb, #ffffff 85%, transparent);
  --cinnabar-round-divider: color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent);
  --cinnabar-round-lift: color-mix(in srgb, #2a1f18 14%, transparent);
}

/* 墨底上同样的百分比会淡一档，投影也得加重，所以深色单独一组。 */
body[data-ds-dark-theme] {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 30%, transparent);
  --cinnabar-round-inner: color-mix(in srgb, var(--dsw-alias-label-secondary) 20%, transparent);
  --cinnabar-round-fill: color-mix(in srgb, var(--dsw-alias-label-primary) 2.2%, transparent);
  --cinnabar-round-band: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
  --cinnabar-round-divider: color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, transparent);
  --cinnabar-round-edge: color-mix(in srgb, #ffffff 5%, transparent);
  --cinnabar-round-lift: color-mix(in srgb, #000 55%, transparent);
}

/* 卡面：左右两道边 + 一条内缩的细线。行与行之间没有外边距时，这些段拼起来就是两条线。 */
body [data-chat-turn]:not(:has([data-chat-turn])) {
  border-left: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-right: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  box-shadow:
    inset ${ROUND.innerPx}px 0 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner),
    inset -${ROUND.innerPx}px 0 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner);
  padding-left: ${ROUND.padPx}px;
  padding-right: ${ROUND.padPx}px;
  background-color: var(--cinnabar-round-fill);
}

/* 题头：衬线提问 + 行首小印 + 下缘 40px 朱砂短线接渐隐细线 + 上缘一道短投影。 */
body [data-chat-turn]:not(:has([data-chat-turn])):has([data-message-bubble]) {
  position: relative;
  border-top: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-radius: ${ROUND.radiusPx}px ${ROUND.radiusPx}px 0 0;
  background-color: var(--cinnabar-round-band);
  background-image:
    linear-gradient(90deg, var(--cinnabar-prose-quote-rule), var(--cinnabar-prose-quote-rule)),
    linear-gradient(90deg, transparent 0 ${ROUND.tickPx}px, var(--cinnabar-round-divider) ${ROUND.tickPx}px);
  background-size: ${ROUND.tickPx}px 2px, 100% 1px;
  background-position: 0 100%, 0 100%;
  background-repeat: no-repeat;
  box-shadow:
    inset ${ROUND.innerPx}px 0 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner),
    inset -${ROUND.innerPx}px 0 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner),
    inset 0 ${ROUND.innerPx}px 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner),
    inset 0 1px 0 var(--cinnabar-round-edge),
    0 -${ROUND.liftPx}px ${ROUND.liftPx * 2}px -${ROUND.liftPx * 1.6}px var(--cinnabar-round-lift);
  padding: 16px ${ROUND.padPx}px 17px ${ROUND.sealPx + 24}px;
  margin-top: ${ROUND.gapPx}px;
}

/* 提问换衬线，和标题、目录同一套回落链；字号抬 1px，让它读起来是题头而不是正文。 */
body [data-chat-turn]:not(:has([data-chat-turn])):has([data-message-bubble]) [data-message-bubble] {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-size: 15px;
  line-height: 26px;
}

body [data-chat-turn]:not(:has([data-chat-turn])):has([data-message-bubble])::before {
  content: "问";
  position: absolute;
  left: 15px;
  top: 15px;
  width: ${ROUND.sealPx}px;
  height: ${ROUND.sealPx}px;
  display: grid;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 1px;
  /* 内层发丝线是刻出来的边，和状态印章同一个做法。 */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 40%, transparent);
  font-family: "Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-size: 13px;
  line-height: 1;
  font-weight: 600;
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, transparent);
  transform: rotate(-2deg);
  pointer-events: none;
  user-select: none;
}

/* 末行收口：下一行就是下一个提问，或者后面没有回合行了。补内框底边与下缘投影。 */
body [data-chat-turn]:not(:has([data-chat-turn])):has(+ [data-chat-turn] [data-message-bubble]),
body [data-chat-turn]:not(:has([data-chat-turn])):not(:has(~ [data-chat-turn])) {
  border-bottom: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-radius: 0 0 ${ROUND.radiusPx}px ${ROUND.radiusPx}px;
  box-shadow:
    inset ${ROUND.innerPx}px 0 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner),
    inset -${ROUND.innerPx}px 0 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner),
    inset 0 -${ROUND.innerPx}px 0 -${ROUND.innerPx - 1}px var(--cinnabar-round-inner),
    0 ${ROUND.liftPx}px ${ROUND.liftPx * 2}px -${ROUND.liftPx * 1.6}px var(--cinnabar-round-lift);
}

/* 只问了、还没答的那一行：首行同时是末行，四角都圆。 */
body [data-chat-turn]:has([data-message-bubble]):not(:has(~ [data-chat-turn])) {
  border-radius: ${ROUND.radiusPx}px;
}
`
}
