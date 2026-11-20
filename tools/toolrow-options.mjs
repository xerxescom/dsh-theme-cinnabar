/**
 * Three candidates for the tool-call row (the disclosure row every command,
 * search and file read renders as).
 *
 * Design probe. The markup uses the shell's own disclosure classes
 * (`_root_l4nv8_9`, `_header_l4nv8_16`, `_row_l4nv8_26`, `_leading_l4nv8_52`,
 * `_title_l4nv8_104`) and its state dot (`_dot_1i3xo_2` + `data-state`), all
 * read from the installed page bundle, so the rows have the real height, the
 * real 13px title and the real hover behaviour.
 *
 * The hooks a real layer could key off — verified against the installed rc.5
 * bundle on 2026-11-20, **not** guessed from the probe markup:
 *
 *   `[data-disclosure-header]`  — real; the sticky header strip
 *   `[data-expanded]`           — real, on the disclosure root
 *   `[data-open]`               — real, on the open panel wrapper
 *   `[data-state]`              — real, but on the reasoning row
 *                                 (`data-variant="think"`), not on a generic
 *                                 tool dot
 *
 *   `data-disclosure-row` and `data-expandable` do **not** exist in rc.5 —
 *   they appear only in this fixture. A real layer must be designed against
 *   the attributes above, not against these rows.
 *
 * Variants:
 *   甲 现状（不动）           — the reference
 *   乙 只换方点               — dot goes square, cinnabar when live/failed
 *   丙 竖线 + 方点            — plus a 2px margin line, extended when open
 */

const row = (state, open) => `
<div class="cx-tool${open ? ' cx-open' : ''}">
  <div class="_header_l4nv8_16" data-disclosure-header>
    <div class="_row_l4nv8_26" data-disclosure-row data-expandable aria-expanded="${open ? 'true' : 'false'}">
      <span class="_leading_l4nv8_52"><span class="_dot_1i3xo_2" data-state="${state}" style="width:8px;height:8px"></span></span>
      <span class="_title_l4nv8_104">npm run verify</span>
    </div>
  </div>
  ${open ? '<div class="cx-tool-body">门禁 62/62 · 冒烟 44/44 · 用时 12.4s</div>' : ''}
</div>`

const block = (v) => (open) => `
<div class="cx-tools cx-v-${v}">
  ${row('done', open)}
  ${row('running', open)}
  ${row('error', open)}
</div>`

const STAGE = /* css */ `
.cx-tools { width: 640px; margin: 0 auto; padding: 4px 0 20px; }
.cx-tool { padding: 2px 0; }
.cx-tool-body {
  margin: 2px 0 6px 22px; padding: 8px 12px;
  border-left: 0.5px solid var(--dsw-alias-border-l1);
  font-family: var(--ds-font-family-code); font-size: 11px; line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  background: var(--dsw-alias-markdown-code-block);
  border-radius: 0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0;
}
`

/** 乙：把圆点换成方点，并按状态重配色——完成是安静的墨点，运行中是空心朱砂，
   失败是实心朱砂。宿主原本用绿/红/灰三个色相，这里收成一个色相 + 空心/实心两种形。 */
const SQUARE = STAGE + /* css */ `
.cx-v-square [data-disclosure-row] [data-state]::after,
.cx-v-margin [data-disclosure-row] [data-state]::after {
  border-radius: 1px;
  inset: 15%;
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 75%, transparent);
  box-shadow: none;
}
.cx-v-square [data-disclosure-row] [data-state="running"]::after,
.cx-v-margin [data-disclosure-row] [data-state="running"]::after {
  inset: 0;
  background: transparent;
  box-shadow: inset 0 0 0 1.5px var(--dsw-alias-state-business-primary);
}
.cx-v-square [data-disclosure-row] [data-state="error"]::after,
.cx-v-margin [data-disclosure-row] [data-state="error"]::after {
  inset: 15%;
  background: var(--dsw-alias-state-business-primary);
  box-shadow: none;
}
`

/** 丙：方点之外，行首一道 2px 竖线；展开时竖线一直包到输出底部。 */
const MARGIN = SQUARE + /* css */ `
.cx-v-margin [data-disclosure-row] {
  padding-left: 10px;
  box-shadow: inset 2px 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 26%, transparent);
}
.cx-v-margin .cx-open {
  box-shadow: inset 2px 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 26%, transparent);
}
.cx-v-margin .cx-open [data-disclosure-row] {
  box-shadow: none;
}
`

export const TOOLROW_OPTIONS = [
  {
    id: 'now',
    label: '甲 · 现状（参考）',
    note: '不动：圆点 + 13px 灰字，展开后输出块与行首没有关系。',
    css: STAGE,
    body: () => { const b = block('now'); return b(false) + b(true) },
  },
  {
    id: 'square',
    label: '乙 · 只换方点',
    note: '状态点从圆点变 4px 方点：运行中与失败是朱砂，完成是中性墨。其余不动。',
    css: SQUARE,
    body: () => { const b = block('square'); return b(false) + b(true) },
  },
  {
    id: 'margin',
    label: '丙 · 竖线 + 方点',
    note: '乙之上，行首一道 2px 淡朱砂竖线；展开时竖线一直包到输出底部，像页边批注的括号。',
    css: MARGIN,
    body: () => { const b = block('margin'); return b(false) + b(true) },
  },
]
