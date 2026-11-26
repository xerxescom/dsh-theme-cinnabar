/**
 * 回合版框：把一问一答包进一个框里，并且让这个框看起来是"画"上去的。
 *
 * 要解决的问题不是配色，是"找不到"：提问是页边批注（2px 朱砂线），回答是普通
 * 正文，中间没有任何东西。连着五轮，整列读下来就是一段长文——想找回三轮前问过
 * 的那句话，只能滚回去一行行看。
 *
 * 第一版是一个 1px 圆角矩形，反馈是"太简单了"：它只是个框。这一版在同一个骨架上
 * 加三处笔触，都是这套主题已经在用的语汇：
 *
 *   1. 题首一枚 18px「问」小印（和「误」「断」同一套：双层描边、2° 倾斜）
 *   2. 题头下缘一道 40px 朱砂短线，其余渐隐——和欢迎页、目录用的是同一种短线
 *   3. 四角各一段 16px 包角，压在框线内侧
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
  radiusPx: 4,
  gapPx: 32,
  padPx: 20,
  sealPx: 22,
  tickPx: 40,
  cornerPx: 20,
}

/**
 * The round-frame stylesheet.
 * @returns {string}
 */
export function roundCss() {
  return /* css */ `
/* ---- 回合版框 ------------------------------------------------------------
   四个颜色都是算出来的，不新增 token：框线、包角、分隔线是次级文字兑透明，
   题头底色是正文色兑透明（深色下"提亮一档"，浅色下"压灰一档"）。 */

body {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 18%, transparent);
  --cinnabar-round-corner: color-mix(in srgb, var(--dsw-alias-label-secondary) 34%, transparent);
  --cinnabar-round-band: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent);
  --cinnabar-round-fill: color-mix(in srgb, var(--dsw-alias-label-primary) 1.5%, transparent);
  --cinnabar-round-divider: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent);
}

/* 墨底上同样的百分比会淡一档，所以深色单独一组。 */
body[data-ds-dark-theme] {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 30%, transparent);
  --cinnabar-round-corner: color-mix(in srgb, var(--dsw-alias-label-secondary) 50%, transparent);
  --cinnabar-round-band: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
  --cinnabar-round-fill: color-mix(in srgb, var(--dsw-alias-label-primary) 2%, transparent);
  --cinnabar-round-divider: color-mix(in srgb, var(--dsw-alias-label-secondary) 18%, transparent);
}

/* 左右两道边由每一行各画一段。行与行之间没有外边距时，这些段拼起来就是一条线。 */
body [data-chat-turn]:not(:has([data-chat-turn])) {
  border-left: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-right: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  padding-left: ${ROUND.padPx}px;
  padding-right: ${ROUND.padPx}px;
  background-color: var(--cinnabar-round-fill);
}

/* 提问行是题头：上边、极淡底色、左上右上一段包角，下缘一道 40px 朱砂短线接渐隐细线，
   左缘保留身份层那道朱砂短线（2px，比框线粗一号），行首挂一枚「问」小印。 */
body [data-chat-turn]:not(:has([data-chat-turn])):has([data-message-bubble]) {
  position: relative;
  border-top: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-radius: ${ROUND.radiusPx}px ${ROUND.radiusPx}px 0 0;
  background-color: var(--cinnabar-round-band);
  background-image:
    linear-gradient(90deg, var(--cinnabar-round-corner), var(--cinnabar-round-corner)),
    linear-gradient(90deg, var(--cinnabar-round-corner), var(--cinnabar-round-corner)),
    linear-gradient(90deg, var(--cinnabar-prose-quote-rule), var(--cinnabar-prose-quote-rule)),
    linear-gradient(90deg, transparent 0 ${ROUND.tickPx}px, var(--cinnabar-round-divider) ${ROUND.tickPx}px);
  background-size:
    ${ROUND.cornerPx}px 2px,
    ${ROUND.cornerPx}px 2px,
    ${ROUND.tickPx}px 2px,
    100% 1px;
  background-position: 0 0, 100% 0, 0 100%, 0 100%;
  background-repeat: no-repeat;
  padding: 14px ${ROUND.padPx}px 15px ${ROUND.sealPx + 20}px;
  margin-top: ${ROUND.gapPx}px;
}

body [data-chat-turn]:not(:has([data-chat-turn])):has([data-message-bubble])::before {
  content: "问";
  position: absolute;
  left: 13px;
  top: 14px;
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

/* 末行收口：下一行就是下一个提问，或者后面没有回合行了。同时补上下两个包角。 */
body [data-chat-turn]:not(:has([data-chat-turn])):has(+ [data-chat-turn] [data-message-bubble]),
body [data-chat-turn]:not(:has([data-chat-turn])):not(:has(~ [data-chat-turn])) {
  border-bottom: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-radius: 0 0 ${ROUND.radiusPx}px ${ROUND.radiusPx}px;
  background-image:
    linear-gradient(90deg, var(--cinnabar-round-corner), var(--cinnabar-round-corner)),
    linear-gradient(90deg, var(--cinnabar-round-corner), var(--cinnabar-round-corner));
  background-size: ${ROUND.cornerPx}px 2px, ${ROUND.cornerPx}px 2px;
  background-position: 0 100%, 100% 100%;
  background-repeat: no-repeat;
}

/* 只问了、还没答的那一行：首行同时是末行，四角都圆。 */
body [data-chat-turn]:has([data-message-bubble]):not(:has(~ [data-chat-turn])) {
  border-radius: ${ROUND.radiusPx}px;
}
`
}
