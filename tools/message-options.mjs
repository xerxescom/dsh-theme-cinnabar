/**
 * The two candidates for "who is speaking", rendered side by side.
 *
 * This is a *design probe*, not a shipped layer: it exists so a decision about
 * message identity is made by looking at type, not by reading CSS. It renders
 * the same three messages twice — once with the bubble the host already has,
 * once as a margin note — under the real theme sheet.
 *
 * Everything here is demo markup with `cx-` class names. Nothing in this file
 * is loaded by the plugin; `tools/render-harness.mjs --options` reads it.
 */

/** The conversation both variants render. Same words, so only the frame differs. */
const CONVERSATION = {
  you: '朱砂这版能不能只换标题的字形？正文和代码我看着已经舒服了。',
  assistant:
    '可以。标题换衬线，正文与代码保持原样，字号阶梯一个数都不动——这样行高和换行位置都不会移位，长会话的节奏也不受影响。',
  quote: '遮住朱砂红，仍然认得出是这套主题。',
}

const BUBBLE = /* css */ `
/* 甲 · 气泡不动，只把它的边收干净：本宿主的气泡是 --dsw-specific-bubble 铺底、
   xl 圆角、正文色。这里只加一枚很淡的暖边，让它更像一张压过戳的便笺。 */
.cx-bubble-row {
  display: flex;
  justify-content: flex-end;
}
.cx-bubble {
  max-width: 100%;
  background: var(--dsw-specific-bubble);
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-xl);
  padding: 10px 16px;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 22px;
  white-space: pre-wrap;
}
`

const MARGIN = /* css */ `
/* 乙 · 气泡撤掉，改成页边批注：左边一条朱砂细线，顶上一行小字署名，
   正文占满整栏——像在书页空白处写的一行字，而不是一个对话框。 */
.cx-note {
  position: relative;
  padding: 2px 0 2px 18px;
}
.cx-note::before {
  content: "";
  position: absolute;
  left: 0;
  top: 2px;
  bottom: 2px;
  width: 2px;
  border-radius: 1px;
  background: var(--cinnabar-prose-quote-rule);
}
.cx-note-who {
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.08em;
  color: var(--dsw-alias-label-tertiary);
}
.cx-note-text {
  margin-top: 2px;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 22px;
  white-space: pre-wrap;
}
`

const assistantTurn = () => `
<div class="cx-turn">
  <h2 style="margin:0 0 10px">为什么只动标题</h2>
  <p style="margin:0 0 10px">${CONVERSATION.assistant}</p>
  <blockquote style="margin:0 0 10px">${CONVERSATION.quote}</blockquote>
  <p style="margin:0">正文、表格、代码块的字号与行高全部沿用宿主；改变的只有标题的字形。<code>npm run verify</code> 仍然全绿。</p>
</div>`

export const MESSAGE_OPTIONS = [
  {
    id: 'bubble',
    label: '甲 · 保留气泡',
    note: '用户消息仍是右下角一块便笺，只把边收干净。改动最小，和宿主一致。',
    css: BUBBLE,
    body: () => `
<div data-chat-turn>${assistantTurn()}</div>
<div class="cx-bubble-row" style="margin-top:26px">
  <div class="cx-bubble">${CONVERSATION.you}</div>
</div>`,
  },
  {
    id: 'margin',
    label: '乙 · 页边批注',
    note: '气泡撤掉，左边一条朱砂线、顶上一行小字署名，正文占满整栏。',
    css: MARGIN,
    body: () => `
<div data-chat-turn>${assistantTurn()}</div>
<div class="cx-note" style="margin-top:26px">
  <div class="cx-note-who">你 · 13:41</div>
  <div class="cx-note-text">${CONVERSATION.you}</div>
</div>`,
  },
]
