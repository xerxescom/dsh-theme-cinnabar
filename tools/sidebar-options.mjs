/**
 * Two candidates for the sidebar: a table of contents, not a list of chips.
 *
 * Design probe — the real layer would key off the same hooks:
 *
 *   `[data-row-key^="session:"]`  — a session row (real attribute, set by the
 *                                   workspace package on its own row element)
 *   `[aria-selected="true"]`      — the session currently open
 *
 * Both candidates leave the running bar (leading edge) and the waiting mark
 * (trailing edge) alone: those are `box-shadow` insets from tools/running.mjs,
 * and a second shadow on the same element is how the two cues would erase each
 * other. Everything here is a background line or a colour.
 *
 * Each variant is scoped to its own class, because the board renders all of
 * them on one page — unscoped rules would let the last one win everywhere.
 */

const COLUMN = /* css */ `
.cx-sidebar {
  width: 240px;
  padding: 6px 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
  overflow: hidden;
}
.cx-sidebar [data-row-key] {
  box-sizing: border-box;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
`

/** The hairline every entry in a contents page sits on. */
const rule = (v) => `
.cx-v-${v} [data-row-key^="session:"] {
  background-image: linear-gradient(90deg,
    color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent),
    transparent 82%);
  background-size: 100% 1px;
  background-position: left top;
  background-repeat: no-repeat;
}
`

const A = rule('a') + /* css */ `
/* 甲 · 当前这一行像被指甲在目录上划过一道：下缘 24px 朱砂短线。
   贴在行内，和左缘的运行中竖条、右缘的待回答竖条都不抢。 */
.cx-v-a [data-row-key^="session:"][aria-selected="true"] {
  background-image:
    linear-gradient(90deg, var(--dsw-alias-state-business-primary), var(--dsw-alias-state-business-primary)),
    linear-gradient(90deg,
      color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent),
      transparent 82%);
  background-size: 24px 2px, 100% 1px;
  background-position: 10px 100%, left top;
  background-repeat: no-repeat;
  color: var(--dsw-alias-label-primary);
}
`

const B = rule('b') + /* css */ `
/* 乙 · 会话名换衬线（与标题同一套回落链），当前行右侧一枚 6px 实心方点，
   像书页边上夹的索引签。 */
.cx-v-b [data-row-key^="session:"] {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
}
.cx-v-b [data-row-key^="session:"][aria-selected="true"] {
  background-image:
    linear-gradient(90deg, var(--dsw-alias-state-business-primary), var(--dsw-alias-state-business-primary)),
    linear-gradient(90deg,
      color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent),
      transparent 82%);
  background-size: 6px 6px, 100% 1px;
  background-position: calc(100% - 12px) 50%, left top;
  background-repeat: no-repeat;
  color: var(--dsw-alias-label-primary);
}
`

const rows = (v) => `
<div class="cx-sidebar cx-v-${v}">
  <div style="padding:2px 10px 8px;font-size:10px;letter-spacing:.1em;color:var(--dsw-alias-label-tertiary)">目录</div>
  <div data-row-key="workspace:personal" aria-expanded="true"
       style="padding:8px 10px;font-size:11px;letter-spacing:.06em;color:var(--dsw-alias-label-tertiary)">工作区 · 个人文件夹</div>
  <div data-row-key="session:a" aria-selected="true" style="padding:8px 10px;font-size:13px">检查纸张的层次</div>
  <div data-row-key="session:b" style="padding:8px 10px;font-size:13px;color:var(--dsw-alias-label-secondary)">配色门禁从 38 组扩到 58 组</div>
  <div data-row-key="session:c" data-cinnabar-live="running" style="padding:8px 10px;font-size:13px;color:var(--dsw-alias-label-secondary)">运行中的会话</div>
  <div data-row-key="session:d" data-cinnabar-pending="approval" style="padding:8px 10px;font-size:13px;color:var(--dsw-alias-label-secondary)">等你回答的会话</div>
</div>`

export const SIDEBAR_OPTIONS = [
  {
    id: 'rule',
    label: '甲 · 目录线 + 当前行划痕',
    note: '会话行之间一条淡横线；当前会话下缘一道 24px 朱砂短线。不动字形。',
    css: COLUMN + A,
    body: () => rows('a'),
  },
  {
    id: 'serif',
    label: '乙 · 目录线 + 衬线会话名 + 索引点',
    note: '甲的分隔之外，会话名换衬线；当前行右侧一枚 6px 朱砂方点。',
    css: COLUMN + B,
    body: () => rows('b'),
  },
]
