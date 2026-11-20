/**
 * Two candidates for the code block, rendered side by side.
 *
 * Design probe, not a shipped layer: same reason as `message-options.mjs` —
 * the decision should be made by looking at type, not by reading CSS.
 *
 * What is real here: the banner's own class names (`_banner_kjs70_24`,
 * `_infostring_kjs70_45`, `_copyButton_kjs70_62`) and the `data-code-wrap` /
 * `data-code-block-banner` attributes, taken from the installed page shell.
 * What is not: the code text, and the card wrapper's border, which the shell
 * draws with a class this probe does not claim to reproduce.
 */

const SAMPLE = `const gate = (pair) => {
  const ratio = contrast(pair.foreground, pair.background)
  return ratio >= 4.5 ? 'ok' : 'fail'
}`

const banner = () => `
<div class="_banner_kjs70_24" data-code-block-banner
     style="background:var(--dsw-alias-markdown-code-block-banner);display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 14px">
  <span class="_infostring_kjs70_45" data-cx-lang>ts</span>
  <span class="_action_kjs70_56" data-cx-actions style="display:flex;align-items:center;gap:10px;font-size:11px;color:var(--dsw-alias-label-tertiary)">
    <span data-cx-copy>复制</span><span data-cx-wrap>换行</span>
  </span>
</div>`

const body = (bg = 'var(--shiki-background)') => `
<pre style="margin:0;padding:16px;background:${bg};color:var(--shiki-foreground);
  font-family:var(--ds-font-family-code);font-size:12px;line-height:20px;overflow:auto"><code>${SAMPLE}</code></pre>`

/** Common card chrome: the real demo needs *some* wrapper; the shell's own is not reproduced. */
const card = (inner, extra = '') => `
<div data-code-wrap class="cx-codecard" style="margin:16px 0;border:0.5px solid var(--dsw-alias-border-l1);
  border-radius:var(--dsw-radius-md);overflow:hidden;background:var(--shiki-background);${extra}">
  ${inner}
</div>`

const SEAL = /* css */ `
/* 语言名从一行灰字变成一枚实心小印：朱砂底、纸色字，两度倾斜都没有——
   印是正的，它标的是"这是什么"，不是"这一页写得对不对"。 */
.cx-codecard [data-cx-lang] {
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-bg-base);
  border-radius: 2px;
  padding: 0 6px;
  font-size: 10px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
/* 头线与纸分开：一条发丝线，不是材质。 */
.cx-codecard [data-code-block-banner] {
  border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent);
}
/* 复制/换行默认隐身，指到卡片上才出来；键盘聚焦同样能看见。 */
.cx-codecard [data-cx-actions] {
  opacity: 0;
  transition: opacity 120ms ease;
}
.cx-codecard:hover [data-cx-actions],
.cx-codecard:focus-within [data-cx-actions] {
  opacity: 1;
}
`

const INKSTONE = SEAL + /* css */ `
/* 砚台：深色下把代码块的底再收一档墨，浅色下不动。
   这一版**只是观感**——真正落地要重解 Shiki 九色（颜色是对着当前底色过的门禁），
   所以图上给的是"再深两档"的近似。 */
body[data-ds-dark-theme] .cx-codecard {
  --shiki-background: #201e1b;
  --dsw-alias-markdown-code-block-banner: #2b2926;
}
`

export const CODE_OPTIONS = [
  {
    id: 'seal',
    label: '甲 · 只换语言印',
    note: '底色不动：语言名变一枚朱砂小印，头线变发丝线，复制/换行悬停才出现。改动最小。',
    css: SEAL,
    body: () => card(banner() + body()),
  },
  {
    id: 'inkstone',
    label: '乙 · 砚台（深色收墨）',
    note: '甲 + 深色下代码块底色再收一档墨。落地要重解九个 Shiki 颜色并重跑门禁，图上只是近似。',
    css: INKSTONE,
    body: () => card(banner() + body('var(--shiki-background)')),
  },
]
