/**
 * Three candidates for telling one 问答回合 from the next inside the reading
 * column.
 *
 * The problem this board answers: a user turn is a margin note (2px cinnabar
 * rule, `tools/identity.mjs`) and an assistant turn is plain paper text. With
 * nothing between them, five rounds of that read as one long column — you
 * cannot find the question you asked three rounds ago without scrolling and
 * squinting.
 *
 * Design probe only. The real layer would key off the same hooks, all of them
 * real attributes rather than CSS-module hashes:
 *
 *   `[data-chat-turn]`                 — a message row (`data-chat-turn` is the
 *                                        turn *number*, so several rows can share it)
 *   `[data-chat-turn]:has([data-message-bubble])`
 *                                      — the row that carries the user's question
 *
 * Two deliberate omissions:
 *
 * - **No 轮次编号.** A CSS counter would number the rows in document order, and
 *   DSH pages long histories (`data-chat-paging-anchor`, `[hidden]` rows), so the
 *   numbers would restart or skip depending on what is mounted. A wrong number
 *   in the margin is worse than no number.
 * - **No mark that repeats on every round unless it is quiet.** Every round is a
 *   round; a heavy seal on all of them is wallpaper, which is why the state
 *   stamps (`tools/stamp.mjs`) refuse to stamp "completed".
 *
 * `::before` is taken on a turn only when it failed or was truncated
 * (`tools/stamp.mjs`), and those are never user turns.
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

/** The hairline that starts a round: it runs out from the question's rule and fades. */
const RULE = `linear-gradient(90deg,
    color-mix(in srgb, var(--dsw-alias-label-secondary) 34%, transparent),
    transparent 62%)`

/** Every candidate keeps the identity layer's margin note for the question row. */
const note = (v, { gap = 34 } = {}) => `
.cx-v-${v} [data-chat-turn]:has([data-message-bubble]) {
  position: relative;
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-radius: 1px;
  margin: ${gap}px 0 6px;
  padding: 14px 0 2px 18px;
  background-image: ${RULE};
  background-size: 100% 1px;
  background-position: left top;
  background-repeat: no-repeat;
}
.cx-v-${v} [data-chat-turn]:not(:has([data-message-bubble])) {
  padding: 0 0 0 20px;
  margin: 0;
}
`

const A = note('a') + /* css */ `
/* 甲 · 翻页线
   只做两件事：轮间留白拉到 34px，提问行上缘一道从朱砂线起笔、向右 62% 渐隐的
   横线。横格纸的语汇，和侧栏目录线同一套。 */
`

const B = note('b') + /* css */ `
/* 乙 · 题首小印
   横线之外，提问行左缘一枚 20px 方印，内刻「问」。与「误」「断」同一套语汇
   （双层描边、2° 倾斜），但比状态印章小一号、底色更淡，避免每轮都在喊。 */
.cx-v-b [data-chat-turn]:has([data-message-bubble]) {
  border-left: 0;
  padding-left: 30px;
  background-position: 0 top;
}
.cx-v-b [data-chat-turn]:has([data-message-bubble])::before {
  content: "问";
  position: absolute;
  left: 0;
  top: 0;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 2px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 40%, transparent);
  font-family: "Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-size: 12px;
  line-height: 1;
  font-weight: 600;
  color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 85%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, transparent);
  transform: rotate(-2deg);
  pointer-events: none;
}
`

const C = note('c', { gap: 46 }) + /* css */ `
/* 丙 · 只加呼吸（最轻的一版）
   不画横线、不盖印：留白拉到 46px，提问的朱砂线加粗到 3px，提问文字加一档字重。
   靠节奏和字重分开，不新增任何图形。 */
.cx-v-c [data-chat-turn]:has([data-message-bubble]) {
  border-left: 3px solid var(--cinnabar-prose-quote-rule);
  padding-left: 20px;
  background-image: none;
}
.cx-v-c [data-chat-turn]:has([data-message-bubble]) [data-message-bubble] {
  font-weight: 600;
}
`


/* 框：左右边由每一行各画一段，上下边只落在回合的首行与末行 */
const frame = (v, { band }) => `
.cx-v-${v} {
  --cx-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 24%, transparent);
}
.cx-v-${v} [data-chat-turn] {
  border-left: 1px solid var(--cx-frame);
  border-right: 1px solid var(--cx-frame);
  padding-left: 20px;
  padding-right: 20px;
}
.cx-v-${v} [data-chat-turn]:has([data-message-bubble]) {
  border-left: 2px solid var(--cinnabar-prose-quote-rule);
  border-top: 1px solid var(--cx-frame);
  ${band ? 'border-bottom: 1px solid color-mix(in srgb, var(--cx-frame) 60%, transparent); background-color: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);' : ''}
  border-radius: 8px 8px 0 0;
  padding-top: 13px;
  padding-bottom: 13px;
  margin-top: 30px;
}
.cx-v-${v} [data-chat-turn]:has(+ [data-chat-turn] [data-message-bubble]),
.cx-v-${v} [data-chat-turn]:not(:has(~ [data-chat-turn])) {
  border-bottom: 1px solid var(--cx-frame);
  border-radius: 0 0 8px 8px;
}
`

const D = frame('d', { band: true }) + /* css */ `
/* 丁 · 版框 + 题头带
   整轮包进一个 1px 发丝框，提问那一段是题头：淡底、下缘一道更淡的分隔线，
   左缘保留朱砂短线（比框线粗一号）。回答在框内自由流动。 */
`

const E = frame('e', { band: false }) + /* css */ `
/* 戊 · 素框
   只有框：不铺底、不加分隔线，提问靠左缘那道朱砂线认。最克制的一版。 */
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
    id: 'rule',
    label: '甲 · 翻页线',
    note: '轮间留白 34px，提问行上缘一道从朱砂线起笔、向右渐隐的横线。不动字形、不加图形。',
    css: COLUMN + A,
    body: () => body('a'),
  },
  {
    id: 'seal',
    label: '乙 · 题首小印',
    note: '横线之外，提问左缘一枚 20px 方印，内刻「问」，与「误」「断」同一套语汇。最好找，也最响。',
    css: COLUMN + B,
    body: () => body('b'),
  },
  {
    id: 'band',
    label: '丁 · 版框 + 题头带',
    note: '整轮包进 1px 发丝框；提问是题头，淡底加一道分隔线，左缘保留朱砂短线。',
    css: COLUMN + D,
    body: () => body('d'),
  },
  {
    id: 'plain',
    label: '戊 · 素框',
    note: '只有框，不铺底不加分隔线；提问靠左缘朱砂线认。最克制。',
    css: COLUMN + E,
    body: () => body('e'),
  },
  {
    id: 'breath',
    label: '丙 · 只加呼吸',
    note: '不画线不盖印：留白 46px、朱砂线加粗到 3px、提问文字加一档字重。最安静的一版。',
    css: COLUMN + C,
    body: () => body('c'),
  },
]
