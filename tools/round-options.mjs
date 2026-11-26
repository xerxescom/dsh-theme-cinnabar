/**
 * Three ways to make the 版框 (round frame) look like it was drawn, not merely
 * computed. The plain 1px rounded box shipped first and read as "太简单了".
 *
 * Shared skeleton, one builder, three decorations:
 *
 *   A · 起首红线 + 题首「问」印   — 版框上缘左端一小段朱砂，题头挂一枚小印
 *   B · 双线版框                  — 外 1px，左右各一条 4px 内缩的内线
 *   C · 四角包角 + 题首「问」印   — 四个角各一段 14px 加粗折线，像版框的包角
 *
 * Hooks (all real attributes, no CSS-module hashes):
 *   `[data-chat-turn]`                                  — 一行
 *   `[data-chat-turn]:has([data-message-bubble])`       — 提问那一行
 *
 * `::before` on a turn is used by the state stamps only for failed/truncated
 * turns, which are never user turns, so the 问 seal is safe there.
 */

const COLUMN = /* css */ `
.cx-column {
  width: 620px;
  margin: 0 auto;
  font-size: 14px;
  line-height: 24px;
  color: var(--dsw-alias-label-primary);
}
.cx-column [data-chat-turn] {
  box-sizing: border-box;
}
.cx-column [data-chat-turn] > * {
  display: block;
  width: 100%;
  max-width: 100%;
}
.cx-column [data-message-bubble] {
  background: none;
  border: 0;
  border-radius: 0;
  padding: 0;
  margin: 0;
  color: var(--dsw-alias-label-primary);
}
`

/** The frame every candidate shares: 1px hairline, square-ish corners, a banded header. */
const base = (v, { seal }) => `
.cx-v-${v} {
  --f: color-mix(in srgb, var(--dsw-alias-label-secondary) 26%, transparent);
  --fi: color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent);
  --band: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
  --div: color-mix(in srgb, var(--dsw-alias-label-secondary) 18%, transparent);
}
.cx-v-${v} [data-chat-turn] {
  border-left: 1px solid var(--f);
  border-right: 1px solid var(--f);
  padding-left: 20px;
  padding-right: 20px;
}
.cx-v-${v} [data-chat-turn]:has([data-message-bubble]) {
  position: relative;
  border-top: 1px solid var(--f);
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-bottom: 1px solid var(--div);
  border-radius: 4px 4px 0 0;
  background-color: var(--band);
  background-repeat: no-repeat;
  margin-top: 32px;
  padding: 14px 20px 14px ${seal ? '38px' : '20px'};
}
.cx-v-${v} [data-chat-turn]:has(+ [data-chat-turn] [data-message-bubble]),
.cx-v-${v} [data-chat-turn]:not(:has(~ [data-chat-turn])) {
  border-bottom: 1px solid var(--f);
  border-radius: 0 0 4px 4px;
}
${seal ? `
.cx-v-${v} [data-chat-turn]:has([data-message-bubble])::before {
  content: "问";
  position: absolute;
  left: 14px;
  top: 15px;
  width: 16px;
  height: 16px;
  display: grid;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 1px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 40%, transparent);
  font-family: "Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-size: 10px;
  line-height: 1;
  font-weight: 600;
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, transparent);
  transform: rotate(-2deg);
  pointer-events: none;
}
` : ''}
`

const A = base('a', { seal: true }) + /* css */ `
/* 甲 · 起首红线：版框上缘左端起笔，40px 朱砂，像一页开头那一道。 */
.cx-v-a [data-chat-turn]:has([data-message-bubble]) {
  background-image: linear-gradient(90deg, var(--dsw-alias-state-business-primary), var(--dsw-alias-state-business-primary));
  background-size: 40px 2px;
  background-position: 0 0;
}
`

const B = base('b', { seal: false }) + /* css */ `
/* 乙 · 双线：外框之内，左右各一条 4px 内缩的细线（四周双边的简化版）。 */
.cx-v-b [data-chat-turn]:not(:has([data-message-bubble])) {
  box-shadow:
    inset 4px 0 0 -3px var(--fi),
    inset -4px 0 0 -3px var(--fi);
}
`

const C = base('c', { seal: true }) + /* css */ `
/* 丙 · 四角包角：每个角一段 14px×2px 的折线，压在框线内侧。 */
.cx-v-c [data-chat-turn]:has([data-message-bubble]) {
  background-image:
    linear-gradient(90deg, var(--f), var(--f)),
    linear-gradient(90deg, var(--f), var(--f));
  background-size: 14px 2px, 14px 2px;
  background-position: 0 0, 100% 0;
}
.cx-v-c [data-chat-turn]:has(+ [data-chat-turn] [data-message-bubble]),
.cx-v-c [data-chat-turn]:not(:has(~ [data-chat-turn])) {
  background-image:
    linear-gradient(90deg, var(--f), var(--f)),
    linear-gradient(90deg, var(--f), var(--f));
  background-size: 14px 2px, 14px 2px;
  background-position: 0 100%, 100% 100%;
  background-repeat: no-repeat;
}
`

const ROUNDS = `
<div class="cx-column cx-v-V">
  <div data-chat-turn><div data-message-bubble>这几条对比度门禁是怎么算出来的？</div></div>
  <div data-chat-turn><p style="margin:0">保留色相、求解对比度：每个受力面写一个目标比值，生成器在 OKLCH 里二分明度，不够就退彩度，直到命中。</p></div>
  <div data-chat-turn><p style="margin:0">所以同一个朱砂在浅色和深色下是两个值，不是同色加深——深色那边的上界是明度，浅色那边是彩度。</p></div>
  <div data-chat-turn><div data-message-bubble>深色下的引用块为什么是「收墨」而不是洗色？</div></div>
  <div data-chat-turn><p style="margin:0">洗色是在纸面上兑白，深色里兑白就是发灰；收墨是把这一块压得比周围更深一档，读起来仍然是一张纸。</p></div>
  <div data-chat-turn><div data-message-bubble>先把暗色改完，再动浅色。</div></div>
  <div data-chat-turn><p style="margin:0">收到，这一轮只出深色的对比图。</p></div>
</div>`

const body = (v) => ROUNDS.replace('cx-v-V', `cx-v-${v}`)

export const ROUND_OPTIONS = [
  {
    id: 'lead',
    label: '甲 · 起首红线 + 问印',
    note: '版框上缘左端一道 40px 朱砂起笔；题头挂一枚 16px「问」小印。',
    css: COLUMN + A,
    body: () => body('a'),
  },
  {
    id: 'double',
    label: '乙 · 双线版框',
    note: '外框之内左右各一条 4px 内缩的细线；题头只靠底色和朱砂左缘。',
    css: COLUMN + B,
    body: () => body('b'),
  },
  {
    id: 'corner',
    label: '丙 · 四角包角 + 问印',
    note: '四个角各一段 14px 折线压在内侧，题头挂「问」印。最像古籍版框。',
    css: COLUMN + C,
    body: () => body('c'),
  },
]
