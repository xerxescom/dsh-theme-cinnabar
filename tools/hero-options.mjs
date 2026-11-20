/**
 * Two candidates for the empty-session hero: the whale hand-stamped as a seal
 * instead of floating as a logo.
 *
 * The hero itself has no data attributes — its classes are CSS-module hashes
 * (`HeroShell_module_css_default.*`). The one stable hook inside it is the slot
 * the fish mark is rendered into:
 *
 *   `data-slot="conversation.hero.brand.mark"`
 *
 * The slot renderer (`dsh-client-ui-renderer`) wraps every outlet in
 * `<div data-slot="<key>">`, so that attribute is ours to style.
 *
 * The probe rebuilds the hero from the JSX in `dsh-client-ui-conversation`
 * (`HeroShell`: a headline row with the mark, then a title group and a body),
 * with the real slot attribute and the real whale path from tools/whale.mjs.
 */

import { WHALE_PATH, WHALE_VIEWBOX } from './whale.mjs'

const [vx, vy, vw, vh] = WHALE_VIEWBOX.split(' ').map(Number)

const mark = () => `
<span class="cx-fishhit">
  <div data-slot="conversation.hero.brand.mark" class="cx-mark">
    <svg viewBox="${WHALE_VIEWBOX}" width="34" height="${Math.round((34 * vh) / vw)}" fill="currentColor" aria-hidden="true"><path d="${WHALE_PATH}"/></svg>
  </div>
</span>`

const hero = (v) => `
<div class="cx-hero cx-v-${v}">
  <div class="cx-headline">
    ${mark()}
    <span class="cx-heroTitleGroup"><span class="cx-heroTitle">探索未至之境</span><span class="cx-badge">预览版</span></span>
  </div>
  <div class="cx-herobody">推荐卡片 / 工作区选择的占位</div>
</div>`

const STAGE = /* css */ `
.cx-hero { width: 720px; margin: 0 auto; padding: 56px 0 24px; text-align: center; }
.cx-headline { display: flex; align-items: center; justify-content: center; gap: 12px; }
.cx-fishhit { display: inline-flex; }
.cx-heroTitleGroup { display: inline-flex; align-items: baseline; gap: 8px; }
.cx-heroTitle { font-size: 28px; line-height: 40px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.cx-badge { font-size: 10px; line-height: 16px; padding: 0 6px; border-radius: 2px;
  color: var(--dsw-alias-label-tertiary); border: 0.5px solid var(--dsw-alias-border-l1); }
.cx-herobody { margin-top: 40px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
`

const SEAL = /* css */ `
/* 鲸鱼落进一枚实心印里：朱砂底、纸色鲸鱼、内框一道纸色细线当作"刻"出来的边，
   2° 倾斜。鲸鱼用 currentColor 取纸色，所以只有两个颜色。 */
.cx-v-seal .cx-mark,
.cx-v-colophon .cx-mark {
  width: 56px; height: 56px;
  display: grid; place-items: center;
  color: var(--dsw-alias-bg-base);
  background: var(--dsw-alias-state-business-primary);
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-base) 42%, transparent);
  transform: rotate(-2deg);
}
`

const A = STAGE + SEAL
const B = SEAL + /* css */ `
/* 乙 · 在甲之上加落款：标题换衬线，标题下一道 34px 朱砂短线，标题与印之间拉开一点。 */
.cx-v-colophon .cx-heroTitle {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  letter-spacing: 0.02em;
  padding-bottom: 10px;
  background-image: linear-gradient(90deg,
    var(--dsw-alias-state-business-primary),
    transparent);
  background-size: 48px 2px;
  background-position: center bottom;
  background-repeat: no-repeat;
}
.cx-v-colophon .cx-headline { gap: 18px; }
`

export const HERO_OPTIONS = [
  {
    id: 'seal',
    label: '甲 · 鲸鱼落印',
    note: '鲸鱼外面套一枚 56px 朱砂双线方印，印底极淡、倾斜 2°；标题保持无衬线。',
    css: A,
    body: () => hero('seal'),
  },
  {
    id: 'colophon',
    label: '乙 · 落印 + 落款',
    note: '甲之上：标题换衬线，标题下面一道朱砂短线，印与标题之间拉开。',
    css: B,
    body: () => hero('colophon'),
  },
  {
    id: 'live',
    label: '落地版（主题里的真实样式，线 48px）',
    note: '这一格不加任何探针样式：样式全部来自 tools/hero.mjs，靠 data-slot 与 :has() 生效。',
    css: STAGE,
    body: () => `<div data-conversation-content>${hero('live')}</div>`,
  },
]
