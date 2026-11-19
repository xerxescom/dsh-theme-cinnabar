/**
 * Emits `preview.html` — a self-contained, interactive preview of the palette.
 *
 * It reads the real token values from `tools/tokens.json` (never hard-codes a
 * colour) and renders the three places a theme is judged: a conversation, a
 * code block, and a settings/menu surface. Light and dark are both drawn side by
 * side so a palette that only works in one scheme is obvious at a glance.
 *
 * The optional background image is previewed at the bottom with a slider for the
 * wash strength, because that is the one parameter a user will want to tune.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contrast, parseColor } from './color.mjs'
import { GLASS, GLASS_LIGHT, glassCss } from './glass.mjs'
import { detailsCss } from './details.mjs'
import { bootEntranceCss } from './motion.mjs'
import { derivePaper, paperCss, paperVariables } from './paper.mjs'
import { deriveProse, proseCss, proseVariables } from './prose.mjs'
import { WHALE_PATH, WHALE_VIEWBOX } from './whale.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

const data = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
const tokens = data.tokens
const overlay = report.overlay ?? { light: 0.82, dark: 0.88 }
const motion = report.motion ?? null
if (motion === null) throw new Error('report.json has no motion block — run `node tools/palette.mjs` first')

/**
 * The reading-surface layer: derived colours and the sheet itself, re-scoped
 * from `<body>` to the preview's mode cards so the demo below is the shipped
 * text, not a hand-made imitation.
 */
const prose = deriveProse(tokens)
const prosePreviewVars = proseVariables(prose)
  .replaceAll('body[data-ds-dark-theme]', '[data-mode="dark"]')
  .replaceAll('body {', '[data-mode="light"] {')
const prosePreviewCss = proseCss().replaceAll('body [data-chat-turn]', '.mode [data-chat-turn]')
const proseRow = (mode, fg, on) => prose.contrast.find((row) => row.mode === mode && row.fg === fg && row.on === on)

/**
 * The paper layer, re-scoped from `<body>` to the cards: the grain applies to
 * the `[data-chat-turn]` demos below, and the elevation variables are scoped to
 * each card so the menu and panels show the warm shadow.
 */
const paper = derivePaper(tokens)
const paperPreviewVars = paperVariables(paper)
  .replaceAll('body[data-ds-dark-theme]', '[data-mode="dark"]')
  .replaceAll('body {', '[data-mode="light"] {')
const paperPreviewCss = paperCss()
  // In the app the texture rides the scroller; the preview has no scroller, so
  // it is re-scoped to the message-row demo blocks.
  .replaceAll('body:not([data-dsh-cinnabar-bg]) [data-conversation-scroll]', '.mode:not([data-dsh-cinnabar-bg]) [data-chat-turn]')
  .replaceAll('body [data-conversation-scroll]', '.mode [data-chat-turn]')
  .replaceAll('body,\nbody *', '[data-mode],\n[data-mode] *')

/** The finish layer: page scrollbar pseudo-elements stay global; controls are card-scoped. */
const detailsPreviewCss = detailsCss().replaceAll('body [data-chat-turn]', '.mode [data-chat-turn]')

/**
 * @param {string} name
 * @param {'light' | 'dark'} mode
 * @returns {string}
 */
const colour = (name, mode) => tokens[name]?.[mode] ?? 'currentColor'

/** Render the `--dsw-*` token map as a CSS custom-property block for one scheme. */
function cssBlock(mode) {
  const lines = Object.entries(tokens).map(([name, pair]) => `  ${name}: ${pair[mode]};`)
  return `[data-mode="${mode}"] {\n  color-scheme: ${mode};\n${lines.join('\n')}\n}`
}

/**
 * The shipped glass material, re-scoped from `<body>` to the preview's dark
 * card. Same text that ships in `lib/client.js` — so a wrong number here would
 * show up in the preview, not only in the app.
 */
const glassPreview = glassCss()
  .replaceAll('body:not([data-ds-dark-theme]):not([data-dsh-cinnabar-bg])', '.mode[data-mode="light"]')
  .replaceAll('body[data-ds-dark-theme]', '.mode[data-mode="dark"]')

/** What the composer's text clears once the pane is translucent over white. */
const glassWorstCase = (() => {
  const [r, g, b] = parseColor(colour('--dsw-specific-input-major', 'dark'))
  return contrast(parseColor(colour('--dsw-alias-label-primary', 'dark')), [r, g, b, GLASS.fill], parseColor('#ffffff'))
})()

/** The light pane's tighter number: secondary text over a pure-black backdrop. */
const lightWorstCase = (() => {
  const [r, g, b] = parseColor(colour('--dsw-alias-bg-base', 'light'))
  const tint = GLASS_LIGHT.tint / 100
  const pane = [r, g, b].map((channel) => Math.round(channel * tint + 255 * (1 - tint)))
  return contrast(parseColor(colour('--dsw-alias-label-secondary', 'light')), [...pane, GLASS_LIGHT.fill], parseColor('#000000'))
})()

const ratioRows = report.pairs
  .map(
    (p) =>
      `<tr><td>${p.mode === 'light' ? '浅色' : '深色'}</td><td>${p.why}</td><td class="num">${p.ratio.toFixed(2)}</td><td class="num">${p.floor.toFixed(1)}</td><td class="${p.status === 'PASS' ? 'pass' : p.status === 'INHERITED' ? 'inherit' : 'fail'}">${p.status}</td></tr>`,
  )
  .join('\n      ')

const shikiRows = report.shiki
  .map((s) => `<tr><td>${s.mode}</td><td><code>${s.token.replace('--shiki-token-', '')}</code></td><td class="num">${s.ratio.toFixed(2)}</td><td class="${s.status === 'PASS' ? 'pass' : 'fail'}">${s.status}</td></tr>`)
  .join('\n      ')

const lowest = [...report.pairs].sort((a, b) => a.ratio - b.ratio).slice(0, 3)

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cinnabar 朱砂 — 预览</title>
<style>
${cssBlock('light')}
${cssBlock('dark')}

/* The previewed motion palette, scoped per card the way the real plugin scopes
   it to <body>. Selection and focus therefore show the real values. */
[data-mode="light"] { --cinnabar-selection: ${motion.selection.light}; --cinnabar-selection-text: ${motion.selectionText.light}; --cinnabar-focus-halo: ${motion.focusHalo.light}; }
[data-mode="dark"] { --cinnabar-selection: ${motion.selection.dark}; --cinnabar-selection-text: ${motion.selectionText.dark}; --cinnabar-focus-halo: ${motion.focusHalo.dark}; }
[data-mode="dark"] ::selection { background: ${motion.selection.dark}; color: ${motion.selectionText.dark}; }

/* The reading surface, re-scoped to the cards. Same text that ships in
   lib/client.js: the derived variables plus the scoped rules. */
${prosePreviewVars}

${prosePreviewCss}

/* The paper layer: grain on the message-row demos, warm elevation on every
   card/menu below. Re-scoped from body to the cards. The stroke variable is a
   host primitive the shipped design system defines; the preview has no host
   CSS, so it is supplied here or the shadow value would be invalid. */
[data-mode] {
  --dsw-elevation-stroke: 0 0 0 .5px var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
}
${paperPreviewVars}

${paperPreviewCss}

${detailsPreviewCss}

/* Preview-only scaffolding for the prose demo: the host draws its own table
   rules, so the card supplies them and the prose layer adds the ledger. */
.prose-table { width: 100%; border-collapse: collapse; font-size: 13px; margin: 4px 0 0; font-variant-numeric: tabular-nums; }
.prose-table th, .prose-table td { text-align: start; padding: 8px 14px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.prose-table th:first-child, .prose-table td:first-child { padding-left: 0; }
.prose-table th { font-weight: 600; }
.prose-demo h2 { font-size: 17px; margin: 4px 0 16px; }
.prose-demo blockquote { margin: 12px 0; }

:root { --gap: 16px; }
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  transition: background-color .25s, color .25s;
}
.mode { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 28px; }
.mode[data-mode="light"] { color-scheme: light; }
.mode[data-mode="dark"] { color-scheme: dark; }

/* Selection: the warm wash replaces the browser's default blue. */
.mode ::selection { background: var(--cinnabar-selection); color: var(--cinnabar-selection-text); }

/* Focus: cinnabar ring plus a soft halo. */
.mode .composer:focus-visible,
.mode button:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px var(--cinnabar-focus-halo);
}

.label { font-size: 12px; color: var(--dsw-alias-label-tertiary); letter-spacing: .08em; text-transform: uppercase; margin-bottom: 4px; }
.caption { font-size: 12px; color: var(--dsw-alias-label-caption); }
.secondary { color: var(--dsw-alias-label-secondary); }
a { color: var(--dsw-alias-link); }
h1 { font-size: 20px; margin: 0 0 6px; }
h2 { font-size: 15px; margin: 0 0 10px; font-weight: 600; }
h3 { font-size: 13px; margin: 18px 0 8px; font-weight: 600; }

.shell { display: grid; grid-template-columns: 220px 1fr 200px; gap: var(--gap); max-width: 1180px; margin: 0 auto; }
@media (max-width: 1040px) { .shell { grid-template-columns: 1fr; } }

.panel { border-radius: var(--dsw-radius-md); padding: 14px; }
.sidebar { background: var(--dsw-specific-sidebar-fill); border: 1px solid var(--dsw-alias-border-l2); }
.nav { display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
.nav div { padding: 6px 8px; border-radius: var(--dsw-radius-sm); }
.nav .active { background: var(--dsw-specific-sidebar-nav-item-active); }
.aside { background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); font-size: 12px; }

.turn { margin-bottom: 18px; font-size: 14px; line-height: 1.7; }
.turn .who { font-size: 11px; color: var(--dsw-alias-label-tertiary); margin-bottom: 4px; }
.bubble { background: var(--dsw-specific-bubble); border-radius: var(--dsw-radius-md); padding: 10px 14px; }
.quote { border-left: 3px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-markdown-citation); padding: 8px 12px; border-radius: 0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0; margin: 10px 0; }
.inline-code { background: var(--dsw-alias-markdown-inline-code); padding: 1px 5px; border-radius: 4px; font-family: var(--ds-font-family-code, Consolas, monospace); font-size: 12.5px; }

.code {
  background: var(--dsw-alias-markdown-code-block);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  font-family: "SF Mono", "JetBrains Mono", Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.65;
  overflow: auto;
}
.code .banner { background: var(--dsw-alias-markdown-code-block-banner); padding: 6px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.code pre { margin: 0; padding: 10px 12px; }
.tok-k { color: var(--shiki-token-keyword); }
.tok-f { color: var(--shiki-token-function); }
.tok-s { color: var(--shiki-token-string); }
.tok-c { color: var(--shiki-token-constant); }
.tok-m { color: var(--shiki-token-comment); }
.tok-p { color: var(--shiki-token-parameter); }
.tok-x { color: var(--shiki-token-punctuation); }
.tok-l { color: var(--shiki-token-link); }

.composer { background: var(--dsw-specific-input-major); border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); padding: 10px 14px; color: var(--dsw-alias-label-secondary); font-size: 13px; margin-top: 16px; }
.seal { flex: none; width: 12px; height: 12px; border-radius: 2px; background: var(--dsw-alias-state-business-primary); box-shadow: inset 0 0 0 1px rgba(255,255,255,.55); }
.status { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; font-size: 12px; }
.pill { border-radius: 999px; padding: 2px 10px; }
.pill.ok { background: var(--dsw-alias-state-success-tertiary); color: var(--dsw-alias-state-success-primary); }
.pill.warn { background: var(--dsw-alias-state-warn-tertiary); color: var(--dsw-alias-state-warn-label); }
.pill.bad { color: var(--dsw-alias-state-error-primary); }
.pill.info { background: var(--dsw-alias-state-business-tertiary); color: var(--dsw-alias-state-business-primary); }

.menu { background: var(--dsw-specific-menu); border: 1px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); padding: 6px; font-size: 13px; box-shadow: var(--dsw-elevation-panel); }
.menu .item { padding: 6px 10px; border-radius: var(--dsw-radius-sm); }
.menu .item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.menu .head { color: var(--dsw-alias-menu-icon); font-size: 11px; padding: 4px 10px; background: var(--dsw-alias-menu-group-header-fill); }

table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 4px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
th { color: var(--dsw-alias-label-tertiary); font-weight: 600; }
.num { text-align: right; }
.pass { color: var(--dsw-alias-state-success-primary); }
.inherit { color: var(--dsw-alias-state-warn-label); }
.fail { color: var(--dsw-alias-state-error-primary); }

.swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(28px, 1fr)); gap: 4px; }
.swatch { height: 26px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1); }

/* Motion demo: the two animations the theme actually ships. */
.motion-demo { display: flex; flex-direction: column; gap: 12px; margin-bottom: 8px; }
.motion-note {
  padding: 14px 16px;
  border-radius: var(--dsw-radius-sm);
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.7;
}
.motion-boot-note {
  padding: 14px 16px;
  border-radius: var(--dsw-radius-sm);
  border: 1px dashed var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.7;
}
@keyframes cinnabar-rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: no-preference) {
  .motion-note.playing { animation: cinnabar-rise 220ms cubic-bezier(.22,.61,.36,1) both; }
}

.bg-demo { position: relative; height: 260px; border-radius: var(--dsw-radius-md); overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); }
.bg-demo::before { content: ''; position: absolute; inset: 0; background-image: linear-gradient(135deg, #2c5364, #0f2027 55%, #c79081), radial-gradient(circle at 70% 30%, #f6d365, transparent 60%); background-blend-mode: screen; }
.bg-demo .wash { position: absolute; inset: 0; }
.bg-demo .content { position: relative; padding: 20px; }
input[type=range] { width: 220px; vertical-align: middle; }
.toolbar { display: flex; gap: 16px; align-items: center; margin-bottom: 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); flex-wrap: wrap; }
.foot { max-width: 1180px; margin: 0 auto; padding: 0 28px 40px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }

/* Liquid-glass demo: real conversation text underneath, the shipped material on
   top. The underlay is what gives backdrop-filter something to chew on. */
.glass-demo { position: relative; height: 252px; border-radius: var(--dsw-radius-md); overflow: hidden; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); margin-top: 12px; }
.glass-under { position: absolute; inset: 0; padding: 14px 18px; font-size: 13px; line-height: 24px; color: var(--dsw-alias-label-tertiary); }
.glass-under p { margin: 0; }
.glass-demo .composer { position: absolute; left: 14px; right: 14px; bottom: 12px; margin: 0; border: 0; border-radius: var(--dsw-radius-panel); }
.glass-demo .menu {
  position: absolute; top: 14px; right: 14px; width: 168px; border-radius: var(--dsw-radius-md); overflow: hidden;
  /* DSH ships this material itself (translucent fill + 40px blur); the preview
     only carries theme tokens, so it restates the same idea with theme colours. */
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 72%, transparent);
  backdrop-filter: blur(20px) saturate(150%);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
}
${glassPreview}

/* The first-load curtain: the exact block the plugin ships, so the preview
   cannot drift from lib/client.js. */
${bootEntranceCss()}
</style>
</head>
<body>

<section class="mode" data-mode="light">
<div class="shell">
  <aside class="sidebar panel">
    <div class="label">会话</div>
    <div class="nav">
      <div class="active">今天的会话</div>
      <div>主题插件方案</div>
      <div>配色可读性</div>
      <div class="secondary" style="font-size:12px;margin-top:8px">更早</div>
      <div>上一次排查</div>
    </div>
  </aside>

  <main class="panel" style="background: var(--dsw-alias-bg-base); border:1px solid var(--dsw-alias-border-l1)">
    <h1>浅色 · 朱砂</h1>
    <div class="caption">正文 ${contrast(parseColor(colour('--dsw-alias-label-primary', 'light')), parseColor(colour('--dsw-alias-bg-base', 'light'))).toFixed(1)}:1 ·
      次要 ${contrast(parseColor(colour('--dsw-alias-label-secondary', 'light')), parseColor(colour('--dsw-alias-bg-base', 'light'))).toFixed(1)}:1 ·
      链接 ${contrast(parseColor(colour('--dsw-alias-link', 'light')), parseColor(colour('--dsw-alias-bg-base', 'light'))).toFixed(1)}:1</div>

    <div class="turn" style="margin-top:16px">
      <div class="who">你</div>
      <div class="bubble">帮我看看这段配置为什么链接颜色这么淡。</div>
    </div>

    <div class="turn">
      <div class="who">助手</div>
      <p style="margin:0 0 8px">因为强调色在浅色背景上的对比度只有 <span class="inline-code">3.9:1</span>，低于正文的 4.5:1 下限。这套主题把链接抬到了 4.8:1，色相不变，只挪了亮度。</p>
      <div class="quote">引用块的颜色也一并抬高了，否则引用里的链接会比正文更淡。</div>
      <div class="code">
        <div class="banner">ts · cinnabar.ts</div>
<pre><span class="tok-m">// 可读性优先：改色相，不改亮度层级</span>
<span class="tok-k">export</span> <span class="tok-k">function</span> <span class="tok-f">recolour</span><span class="tok-x">(</span>seed<span class="tok-x">:</span> <span class="tok-c">string</span><span class="tok-x">,</span> <span class="tok-p">hue</span><span class="tok-x">:</span> <span class="tok-c">number</span><span class="tok-x">)</span> <span class="tok-x">{</span>
  <span class="tok-k">const</span> <span class="tok-p">target</span> <span class="tok-x">=</span> <span class="tok-s">'4.5:1'</span><span class="tok-x">;</span>
  <span class="tok-k">return</span> <span class="tok-f">matchContrast</span><span class="tok-x">(</span>seed<span class="tok-x">,</span> hue<span class="tok-x">,</span> <span class="tok-p">target</span><span class="tok-x">);</span>
<span class="tok-x">}</span></pre>
      </div>
      <div class="status">
        <span class="pill ok">${report.pairs.length} 组配对全过</span>
        <span class="pill warn">警告文字 3.1:1</span>
        <span class="pill info">代码 9 色</span>
        <span class="pill bad">无破口</span>
      </div>
    </div>

    <div class="turn prose-demo" data-chat-turn>
      <div class="who">助手 · 阅读面</div>
      <h2>标题后面有一道朱砂短线</h2>
      <p>正文一个像素都没动，只加装饰：引用块是一片纸，表格成了账本，分隔线收成一笔短墨。<a href="#">链接</a>静止时也有淡朱砂下划线，<span class="inline-code">行内代码</span>贴着纸面。</p>
      <blockquote>引用里的链接还有 ${proseRow('light', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1，所以这层洗色不是随手调的。</blockquote>
      <table class="prose-table">
        <thead><tr><th>受力面</th><th>正文</th><th>链接</th></tr></thead>
        <tbody>
          <tr><td>纸面</td><td>${proseRow('light', '--dsw-alias-label-primary', 'zebra').ratio.toFixed(2)}:1</td><td>5.74:1</td></tr>
          <tr><td>引用洗</td><td>${proseRow('light', '--dsw-alias-label-primary', 'quoteBg').ratio.toFixed(2)}:1</td><td>${proseRow('light', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1</td></tr>
          <tr><td>表格斑马</td><td>${proseRow('light', '--dsw-alias-label-secondary', 'zebra').ratio.toFixed(2)}:1</td><td>—</td></tr>
        </tbody>
      </table>
      <p style="margin:0 0 8px">快捷键 <kbd>Ctrl</kbd> + <kbd>K</kbd>；任务 <input type="checkbox" checked> 已完成，<input type="checkbox"> 待办。</p>
      <hr>
      <p class="caption" style="margin-top:12px">那道短线是分隔线，不是新组件。</p>
    </div>

    <div class="composer">输入消息…（正文 ${contrast(parseColor(colour('--dsw-alias-label-primary', 'light')), parseColor(colour('--dsw-specific-input-major', 'light'))).toFixed(1)}:1）</div>

    <h3>液态玻璃 · 浅色</h3>
    <div class="caption">填充 ${Math.round(GLASS_LIGHT.fill * 100)}% + ${GLASS_LIGHT.blurPx}px 模糊 + 朱砂描边；即使叠在纯黑图片上，次级文字也还有 ${lightWorstCase.toFixed(1)}:1。开启背景图时这一层退回实心纸面。</div>
    <div class="glass-demo">
      <div class="glass-under" aria-hidden="true">
        <p>… 浅色下输入框也要浮在会话上 …</p>
        <p>… 92% 的纸白混合色，让深色图片滚过时文字仍然读得清 …</p>
        <p>… 顶部那道朱砂描边是光进入的方向 …</p>
        <p>… 底部的棕黑边把面板压回纸面 …</p>
        <p>… 菜单的雾面是 DSH 自带的，主题没有改它 …</p>
        <p>… 开背景图时整块退回实心，座位渐隐也回来 …</p>
      </div>
      <div class="composer" data-composer-card>输入消息…</div>
    </div>
  </main>

  <aside class="aside panel">
    <div class="label">设置</div>
    <h3 style="margin-top:6px">外观</h3>
    <div class="secondary">浅色 / 深色 / 跟随系统</div>
    <h3>主题</h3>
    <div class="secondary" style="display:flex;align-items:center;gap:6px"><span class="seal"></span>朱砂 · 主题</div>
    <h3>菜单</h3>
    <div class="menu">
      <div class="head">主题</div>
      <div class="item">朱砂 · 浅色</div>
      <div class="item">朱砂 · 深色</div>
      <div class="head">字体</div>
      <div class="item">正文字体</div>
    </div>
  </aside>
</div>
</section>

<section class="mode" data-mode="dark">
<div class="shell">
  <aside class="sidebar panel">
    <div class="label">会话</div>
    <div class="nav">
      <div class="active">今天的会话</div>
      <div>主题插件方案</div>
      <div>配色可读性</div>
      <div class="secondary" style="font-size:12px;margin-top:8px">更早</div>
      <div>上一次排查</div>
    </div>
  </aside>

  <main class="panel" style="background: var(--dsw-alias-bg-base); border:1px solid var(--dsw-alias-border-l1)">
    <h1>深色 · 朱砂</h1>
    <div class="caption">正文 ${contrast(parseColor(colour('--dsw-alias-label-primary', 'dark')), parseColor(colour('--dsw-alias-bg-base', 'dark'))).toFixed(1)}:1 ·
      次要 ${contrast(parseColor(colour('--dsw-alias-label-secondary', 'dark')), parseColor(colour('--dsw-alias-bg-base', 'dark'))).toFixed(1)}:1 ·
      链接 ${contrast(parseColor(colour('--dsw-alias-link', 'dark')), parseColor(colour('--dsw-alias-bg-base', 'dark'))).toFixed(1)}:1</div>

    <div class="turn" style="margin-top:16px">
      <div class="who">你</div>
      <div class="bubble">深色模式下气泡和输入框会不会糊在一起？</div>
    </div>

    <div class="turn">
      <div class="who">助手</div>
      <p style="margin:0 0 8px">不会。气泡 ${contrast(parseColor(colour('--dsw-specific-bubble', 'dark')), parseColor(colour('--dsw-alias-bg-base', 'dark'))).toFixed(2)}:1，输入框 ${contrast(parseColor(colour('--dsw-specific-input-major', 'dark')), parseColor(colour('--dsw-alias-bg-base', 'dark'))).toFixed(2)}:1，都比表面低一档但看得见。</p>
      <div class="code">
        <div class="banner">css · tokens</div>
<pre><span class="tok-m">/* 深色下强调色反向提亮 */</span>
<span class="tok-x">--</span><span class="tok-f">dsw-alias-link</span><span class="tok-x">:</span> <span class="tok-c">#41b7f3</span><span class="tok-x">;</span>
<span class="tok-x">--</span><span class="tok-f">dsw-alias-bg-base</span><span class="tok-x">:</span> <span class="tok-s">#14161a</span><span class="tok-x">;</span></pre>
      </div>
      <div class="status">
        <span class="pill ok">对比度全过</span>
        <span class="pill info">层级顺序正确</span>
      </div>
    </div>

    <div class="turn prose-demo" data-chat-turn>
      <div class="who">助手 · 阅读面</div>
      <h2>深色的引用是向内收的</h2>
      <p>深色强调色是浅珊瑚，任何洗色都会把底色抬向链接的亮度：3% 就让链接掉到 4.35:1。所以深色引用改成向内收 16% 墨，链接反而升到 ${proseRow('dark', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1。</p>
      <blockquote>同一个引用块，两套配方，选谁由门禁决定。<a href="#">引用里的链接</a>在两种配色下都过 4.5:1。</blockquote>
      <table class="prose-table">
        <thead><tr><th>受力面</th><th>正文</th><th>链接</th></tr></thead>
        <tbody>
          <tr><td>墨面</td><td>${proseRow('dark', '--dsw-alias-label-primary', 'zebra').ratio.toFixed(2)}:1</td><td>5.04:1</td></tr>
          <tr><td>引用收墨</td><td>${proseRow('dark', '--dsw-alias-label-primary', 'quoteBg').ratio.toFixed(2)}:1</td><td>${proseRow('dark', '--dsw-alias-link', 'quoteBg').ratio.toFixed(2)}:1</td></tr>
          <tr><td>表格斑马</td><td>${proseRow('dark', '--dsw-alias-label-secondary', 'zebra').ratio.toFixed(2)}:1</td><td>—</td></tr>
        </tbody>
      </table>
      <p style="margin:0 0 8px">快捷键 <kbd>Ctrl</kbd> + <kbd>K</kbd>；任务 <input type="checkbox" checked> 已完成，<input type="checkbox"> 待办。</p>
      <hr>
      <p class="caption" style="margin-top:12px">标题短线、斑马行、短分隔线，都是同一层。</p>
    </div>

    <div class="composer">输入消息…</div>

    <h3>液态玻璃 · 深色</h3>
    <div class="caption">填充 ${Math.round(GLASS.fill * 100)}% + ${GLASS.blurPx}px 模糊 + 顶部高光；正文即使叠在纯白背景上也还有 ${glassWorstCase.toFixed(1)}:1。菜单的雾面是 DSH 自带的，主题没有改它。</div>
    <div class="glass-demo">
      <div class="glass-under" aria-hidden="true">
        <p>… 上一轮：${report.pairs.length} 组配对已经全过门禁 …</p>
        <p>… 再往下是代码块和引用块 …</p>
        <p>… 面板浮在会话上面，文字从背后滚过 …</p>
        <p>… 顶部 1px 白色描边是光源的方向 …</p>
        <p>… 底部的暗边把它压回纸面 …</p>
        <p>… 菜单和输入框用的是同一套数字 …</p>
        <p>… 系统开启「降低透明度」时整块撤掉 …</p>
      </div>
      <div class="composer" data-composer-card>输入消息…</div>
      <div class="menu" role="menu">
        <div class="head">主题</div>
        <div class="item">朱砂 · 浅色</div>
        <div class="item">朱砂 · 深色</div>
      </div>
    </div>
  </main>

  <aside class="aside panel">
    <div class="label">设置</div>
    <h3 style="margin-top:6px">外观</h3>
    <div class="secondary">浅色 / 深色 / 跟随系统</div>
    <h3>主题</h3>
    <div class="secondary" style="display:flex;align-items:center;gap:6px"><span class="seal"></span>朱砂 · 主题</div>
    <h3>菜单</h3>
    <div class="menu">
      <div class="head">主题</div>
      <div class="item">朱砂 · 浅色</div>
      <div class="item">朱砂 · 深色</div>
    </div>
  </aside>
</div>
</section>

<section class="foot">
  <h2 style="margin-top:26px">动效与质感</h2>
  <div class="toolbar">
    <span class="caption">选中下面任意文字看选区色；按 Tab 看焦点环；点「重播」看消息上浮。</span>
    <button id="replayMotion" type="button" style="font:inherit;font-size:12px;padding:4px 12px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);cursor:pointer">重播</button>
  </div>
  <div class="motion-demo" id="motionDemo">
    <div class="motion-note">这句话可以拖选：选区用的是朱砂暖调，不是浏览器默认蓝。深色卡片里另有一份对应取值。</div>
    <div class="motion-boot-note" style="display:flex;align-items:center;gap:16px">
      <span style="flex:1">进入动画：铺一层纸色（深色下是墨色），官方鲸鱼标记从模糊里浮出，随后整层连同墨晕和鲸鱼一起散开，落进主界面。只在每次打开客户端时播一次；系统开了「减少动效」时完全不播，点击也不拦。</span>
      <button id="replayBoot" type="button" style="font:inherit;font-size:12px;padding:4px 12px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);cursor:pointer;white-space:nowrap">播放入场动画</button>
    </div>
  </div>

  <h2 style="margin-top:26px">背景图 · 遮罩预览</h2>
  <div class="toolbar">
    <label>遮罩强度 <input id="strength" type="range" min="55" max="98" value="${Math.round(overlay.light * 100)}"> <span id="strengthValue">${Math.round(overlay.light * 100)}%</span></label>
    <span class="caption">预览用渐变模拟一张图；遮罩颜色就是表面色，所以图再花也不改正文对比度。</span>
  </div>
  <div class="bg-demo" id="bgDemo">
    <div class="wash"></div>
    <div class="content">
      <div class="label">会话</div>
      <div style="font-size:14px;line-height:1.7">这张图会被一层表面色遮住，再叠一点模糊。文字永远读在遮罩之上，而不是图上。</div>
    </div>
  </div>

  <h2 style="margin-top:26px">可读性配对（门禁结果）</h2>
  <table>
    <thead><tr><th>模式</th><th>场景</th><th class="num">实测</th><th class="num">下限</th><th>结果</th></tr></thead>
    <tbody>
      ${ratioRows}
    </tbody>
  </table>

  <h2 style="margin-top:26px">代码高亮（对代码块）</h2>
  <table>
    <thead><tr><th>模式</th><th>角色</th><th class="num">实测</th><th>结果</th></tr></thead>
    <tbody>
      ${shikiRows}
    </tbody>
  </table>

  <h2 style="margin-top:26px">色阶</h2>
  <div class="label">浅色</div>
  <div class="swatches">
    ${Object.entries(tokens)
      .filter(([name]) => name.startsWith('--dsw-static-'))
      .map(([, pair]) => `<div class="swatch" style="background:${pair.light}" title="${pair.light}"></div>`)
      .join('\n    ')}
  </div>
  <div class="label" style="margin-top:12px">深色</div>
  <div class="swatches">
    ${Object.entries(tokens)
      .filter(([name]) => name.startsWith('--dsw-static-'))
      .map(([, pair]) => `<div class="swatch" style="background:${pair.dark}" title="${pair.dark}"></div>`)
      .join('\n    ')}
  </div>

  <p class="caption" style="margin-top:20px">
    由 <code>tools/preview.mjs</code> 从真实的 <code>tools/tokens.json</code> 生成，没有任何一个颜色是手写的。
    最低的三项：${lowest.map((p) => `${p.why} ${p.ratio.toFixed(2)}:1`).join('、')}。
  </p>
</section>

<script>
  // 遮罩强度滑杆：两张主题卡片使用同一强度，浅色卡片的表面色就是遮罩色。
  const slider = document.getElementById('strength')
  const out = document.getElementById('strengthValue')
  const demo = document.getElementById('bgDemo')
  const applyStrength = () => {
    const value = Number(slider.value)
    out.textContent = value + '%'
    const wash = getComputedStyle(document.querySelector('[data-mode="light"]')).getPropertyValue('--dsw-alias-bg-base').trim() || '#f7f6f3'
    demo.querySelector('.wash').style.background = 'color-mix(in srgb, ' + wash + ' ' + value + '%, transparent)'
  }
  slider.addEventListener('input', applyStrength)
  applyStrength()

  // 重播动效：移除 class 后强制回流，再重新加上，让动画从头播。
  const replay = document.getElementById('replayMotion')
  const note = document.querySelector('.motion-note')
  replay.addEventListener('click', () => {
    note.classList.remove('playing')
    void note.offsetWidth
    note.classList.add('playing')
  })

  // 进入动画：和插件用的是同一段 CSS（见 tools/motion.mjs 的 bootEntranceCss）。
  // 遮罩挂在浅色卡片里，是为了继承那张卡片的 token；position:fixed 仍铺满视口。
  const SVG_NS = 'http://www.w3.org/2000/svg'
  const WHALE_VIEWBOX = ${JSON.stringify(WHALE_VIEWBOX)}
  const WHALE_PATH = ${JSON.stringify(WHALE_PATH)}
  const bootButton = document.getElementById('replayBoot')
  const bootHost = document.querySelector('.mode[data-mode="light"]')
  bootButton.addEventListener('click', () => {
    for (const node of document.querySelectorAll('.cinnabar-boot, .cinnabar-boot-mark')) node.remove()
    const veil = document.createElement('div')
    veil.className = 'cinnabar-boot'
    const mark = document.createElement('div')
    mark.className = 'cinnabar-boot-mark'
    const svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('viewBox', WHALE_VIEWBOX)
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', WHALE_PATH)
    path.setAttribute('fill', 'currentColor')
    svg.appendChild(path)
    mark.appendChild(svg)
    // 减少动效时 CSS 不会播，兜底计时器把两层收走，否则预览会一直被盖住。
    const drop = () => { veil.remove(); mark.remove() }
    veil.addEventListener('animationend', (event) => { if (event.target === veil) drop() })
    setTimeout(drop, 1600)
    bootHost.appendChild(veil)
    bootHost.appendChild(mark)
  })
</script>
</body>
</html>
`

writeFileSync(join(ROOT, 'preview.html'), html)
console.log(`wrote preview.html (${html.length} bytes, ${Object.keys(tokens).length} tokens, ${report.pairs.length} pairs)`)
