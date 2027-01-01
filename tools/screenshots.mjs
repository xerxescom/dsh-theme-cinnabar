/**
 * Render polished showcase screenshots into `assets/screenshots/`:
 *   - `light.png`   (1280×800): light paper conversation with sidebar, code seal, prose, and glass composer
 *   - `dark.png`    (1280×800): dark warm-ink conversation with the same layout
 *   - `welcome.png` (1280×620): split-screen light/dark welcome hero with the cinnabar whale seal
 *
 *   - accents.png, settings.png, startup.png: accent grid, plugin cards and a paused entrance frame
 *
 * Uses the real host CSS from the installed `app.asar` and the shipped theme
 * stylesheet from `lib/client.js`, so screenshots stay faithful to what users get.
 *
 *   node tools/screenshots.mjs
 */
import { runInNewContext } from 'node:vm'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { findBrowser, renderStyles } from './render-styles.mjs'
import { motionVariables } from './motion.mjs'
import { proseVariables } from './prose.mjs'
import { accessVariables } from './access.mjs'
import { WHALE_PATH, WHALE_VIEWBOX } from './whale.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const OUT_DIR = join(ROOT, 'assets', 'screenshots')
const TMP_DIR = join(ROOT, 'tmp', 'screenshots')

const tokensData = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const reportData = JSON.parse(readFileSync(join(HERE, 'report.json'), 'utf8'))
const { hostSheets, pageCss, palette, themeSheet } = renderStyles({ workspace: true })

const fish = (width) =>
  `<svg width="${width}" viewBox="${WHALE_VIEWBOX}" fill="currentColor" aria-hidden="true"><path d="${WHALE_PATH}"/></svg>`

const stageCss = `
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: 14px/1.68 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  -webkit-font-smoothing: antialiased;
}
.shot-shell {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  height: 100vh;
  background: var(--dsw-alias-bg-base);
}
.shot-sidebar {
  display: flex;
  flex-direction: column;
  padding: 20px 14px 16px;
  background: var(--dsw-specific-sidebar-fill);
  border-right: 0.5px solid var(--dsw-alias-border-l2);
}
.shot-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 6px;
  margin-bottom: 18px;
  font-size: 15px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.shot-new {
  width: 100%;
  padding: 8px 12px;
  border-radius: 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
}
.shot-nav-group {
  margin-top: 22px;
}
.shot-nav-heading {
  padding: 0 10px 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--dsw-alias-label-tertiary);
}
.shot-project {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  font-size: 13px;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}
.shot-sessions {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.shot-session {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 7px 10px;
  border-radius: 2px;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
}
.shot-session[aria-selected="true"] {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.shot-session-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shot-session-meta {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.shot-sidebar-foot {
  margin-top: auto;
  padding: 10px 10px 2px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
.shot-seal-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: var(--dsw-alias-state-business-primary);
  margin-right: 6px;
  vertical-align: -1px;
}

.shot-main {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
  background: var(--dsw-alias-bg-base);
}
.shot-topbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 22px;
  height: 50px;
  padding: 0 28px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 13px;
  color: var(--dsw-alias-label-tertiary);
}
.shot-topbar strong {
  margin-right: auto;
  font-weight: 600;
  font-size: 14px;
  color: var(--dsw-alias-label-primary);
}
.shot-topbar .active-tab {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.shot-scroll {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0 36px 140px;
  display: flex;
  justify-content: center;
}
.shot-flow {
  width: min(100%, 760px);
  --dsh-chat-content-width: 760px;
}
.shot-flow [data-chat-turn] {
  animation: none !important;
  transition: none !important;
  opacity: 1 !important;
  transform: none !important;
}
.shot-flow [data-chat-turn] p {
  margin: 0 0 10px;
  line-height: 1.72;
}
.shot-flow [data-chat-turn] h2 {
  margin: 8px 0 12px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}
.shot-flow [data-chat-turn] blockquote {
  margin: 10px 0 12px;
  padding: 8px 14px;
  border-radius: 0 6px 6px 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--dsw-alias-label-secondary);
}
.shot-flow [data-chat-turn] code:not(pre code) {
  background: var(--dsw-alias-markdown-inline-code);
  padding: 1px 6px;
  border-radius: 4px;
  font-family: "JetBrains Mono", "SF Mono", "Cascadia Code", Consolas, monospace;
  font-size: 12.5px;
  color: var(--dsw-alias-label-primary);
}
.shot-flow [data-chat-turn] pre {
  margin: 0;
  padding: 13px 16px;
  background: var(--shiki-background);
  color: var(--shiki-foreground);
  font-family: "JetBrains Mono", "SF Mono", "Cascadia Code", Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.65;
  overflow: hidden;
}
.shot-code-card {
  margin: 10px 0 14px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  overflow: hidden;
}
.shot-code-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 14px;
  background: var(--dsw-alias-markdown-code-block-banner);
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.shot-code-banner-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.shot-code-banner-actions {
  display: flex;
  gap: 10px;
}
.shot-code-banner button {
  all: unset;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.shot-details {
  font-size: 12.5px;
  color: var(--dsw-alias-label-tertiary);
  padding: 2px 0 6px;
}
.shot-details summary {
  cursor: default;
  list-style: none;
}
.shot-details summary::before {
  content: "▸ ";
  opacity: 0.7;
}
.shot-tok-k { color: var(--shiki-token-keyword); }
.shot-tok-f { color: var(--shiki-token-function); }
.shot-tok-s { color: var(--shiki-token-string); }
.shot-tok-c { color: var(--shiki-token-constant); }
.shot-tok-m { color: var(--shiki-token-comment); }
.shot-tok-p { color: var(--shiki-token-parameter); }
.shot-tok-x { color: var(--shiki-token-punctuation); }

.shot-seat {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 36px 14px;
  pointer-events: none;
}
.shot-composer {
  position: relative;
  width: min(100%, 760px);
  padding: 14px 16px 12px;
  border-radius: 20px;
  overflow: hidden;
}
.shot-composer-input {
  min-height: 28px;
  font-size: 14px;
  color: var(--dsw-alias-label-caption);
  margin-bottom: 12px;
}
.shot-composer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.shot-composer-tools {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.shot-chip {
  padding: 4px 10px;
  border-radius: 999px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 70%, transparent);
}
.shot-send {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: none;
  display: grid;
  place-items: center;
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-bg-base);
  font-size: 15px;
  font-weight: 700;
}
.shot-dock {
  width: min(100%, 760px);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 6px 0;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

/* Welcome scene */
.shot-welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  padding: 40px 44px;
  gap: 34px;
  background: var(--dsw-alias-bg-base);
}
.shot-welcome-headline {
  display: flex;
  align-items: center;
  gap: 18px;
}
.shot-welcome-title-group {
  display: flex;
  align-items: baseline;
  gap: 12px;
}
.shot-welcome-title {
  font-size: 32px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-primary);
}
.shot-welcome-badge {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
  font-size: 11px;
  font-weight: 500;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-tertiary);
  color: var(--dsw-alias-state-business-primary);
  vertical-align: middle;
}
.shot-welcome-composer-wrap {
  position: relative;
  width: 100%;
  max-width: 520px;
}
.shot-welcome-hint {
  margin-top: 14px;
  text-align: center;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
`

function chatPage(mode) {
  return `<!doctype html>
<html lang="zh-CN" data-windows-titlebar data-platform="win32">
<head>
<meta charset="utf-8">
<style>
${hostSheets.join('\n')}
${pageCss}
${palette(mode)}
${themeSheet}
${stageCss}
</style>
</head>
<body ${mode === 'dark' ? 'data-ds-dark-theme' : ''}>
<div class="shot-shell">
  <aside class="shot-sidebar">
    <div class="shot-brand">${fish(24)}DeepSeek Harness</div>
    <button class="shot-new">＋ 新会话</button>

    <div class="shot-nav-group">
      <div class="shot-nav-heading">工作区</div>
      <div class="shot-project">▾ 读书与写作</div>
      <div role="tree" aria-label="会话" class="shot-sessions">
        <div class="shot-session" role="treeitem" data-row-key="session:1" aria-selected="true">
          <span class="shot-session-title">《东京梦华录》摘录索引</span>
          <span class="shot-session-meta">刚刚</span>
        </div>
        <div class="shot-session" role="treeitem" data-row-key="session:2">
          <span class="shot-session-title">对比两版译文的注释体例</span>
          <span class="shot-session-meta">14:20</span>
        </div>
        <div class="shot-session" role="treeitem" data-row-key="session:3" data-cinnabar-live="running">
          <span class="shot-session-title">提取第三章地名与年表</span>
          <span class="shot-session-meta">运行中</span>
        </div>
        <div class="shot-session" role="treeitem" data-row-key="session:4" data-cinnabar-pending="approval">
          <span class="shot-session-title">写入参考文献清单</span>
          <span class="shot-session-meta">待确认</span>
        </div>
      </div>
    </div>

    <div class="shot-nav-group">
      <div class="shot-nav-heading">更早</div>
      <div role="tree" class="shot-sessions">
        <div class="shot-session" role="treeitem" data-row-key="session:5">
          <span class="shot-session-title">校对附录中的引用页码</span>
          <span class="shot-session-meta">昨天</span>
        </div>
        <div class="shot-session" role="treeitem" data-row-key="session:6">
          <span class="shot-session-title">设计 Markdown 导出模板</span>
          <span class="shot-session-meta">周一</span>
        </div>
      </div>
    </div>

    <div class="shot-sidebar-foot">
      <span><span class="shot-seal-dot"></span>朱砂 · ${mode === 'light' ? '浅色' : '深色'}</span>
      <span>设置</span>
    </div>
  </aside>

  <main class="shot-main" data-conversation-content>
    <div class="shot-topbar">
      <strong>《东京梦华录》摘录索引</strong>
      <span class="active-tab">对话</span>
      <span>轨迹</span>
      <span>上下文</span>
    </div>

    <div class="shot-scroll" data-conversation-scroll data-conversation-session>
      <div class="shot-flow" data-slot="conversation.chat.flow">
        <div data-chat-turn="1">
          <div data-message-bubble>帮我给《东京梦华录》的读书笔记做个索引，能按正文和标签查找。</div>
        </div>
        <div data-chat-turn="1" data-chat-group-key="search">
          <details class="shot-details"><summary>已查阅 3 份笔记 · 用时 1.8s</summary></details>
        </div>
        <div data-chat-turn="1">
          <h2>茶坊与瓦舍摘录</h2>
          <p>笔记存到 <code>notes/index.json</code>。这条可搜正文「灯火」，也可搜标签「瓦舍」。</p>
          <blockquote>夜市的灯火亮了，茶坊里还有人在听书。</blockquote>
          <div class="shot-code-card" data-code-wrap="false">
            <div class="shot-code-banner" data-code-block-banner>
              <div class="shot-code-banner-left">
                <span>ts</span>
                <span>search-notes.ts</span>
              </div>
              <div class="shot-code-banner-actions">
                <button type="button">复制</button>
                <button type="button">换行</button>
              </div>
            </div>
            <pre><code><span class="shot-tok-m">// 按正文或标签检索笔记</span>
<span class="shot-tok-k">export</span> <span class="shot-tok-k">function</span> <span class="shot-tok-f">findEntries</span><span class="shot-tok-x">(</span><span class="shot-tok-p">entries</span><span class="shot-tok-x">:</span> <span class="shot-tok-c">Entry</span><span class="shot-tok-x">[],</span> <span class="shot-tok-p">keyword</span><span class="shot-tok-x">:</span> <span class="shot-tok-c">string</span><span class="shot-tok-x">)</span> <span class="shot-tok-x">{</span>
  <span class="shot-tok-k">const</span> <span class="shot-tok-p">q</span> <span class="shot-tok-x">=</span> <span class="shot-tok-p">keyword</span><span class="shot-tok-x">.</span><span class="shot-tok-f">trim</span><span class="shot-tok-x">()</span>
  <span class="shot-tok-k">return</span> <span class="shot-tok-p">entries</span><span class="shot-tok-x">.</span><span class="shot-tok-f">filter</span><span class="shot-tok-x">((</span><span class="shot-tok-p">item</span><span class="shot-tok-x">)</span> <span class="shot-tok-k">=&gt;</span> <span class="shot-tok-p">item</span><span class="shot-tok-x">.</span><span class="shot-tok-p">text</span><span class="shot-tok-x">.</span><span class="shot-tok-f">includes</span><span class="shot-tok-x">(</span><span class="shot-tok-p">q</span><span class="shot-tok-x">)</span> <span class="shot-tok-x">||</span> <span class="shot-tok-p">item</span><span class="shot-tok-x">.</span><span class="shot-tok-p">tags</span><span class="shot-tok-x">.</span><span class="shot-tok-f">includes</span><span class="shot-tok-x">(</span><span class="shot-tok-p">q</span><span class="shot-tok-x">))</span>
<span class="shot-tok-x">}</span></code></pre>
          </div>
        </div>

        <div data-chat-turn="2"><div data-message-bubble>搜一下「瓦舍」，按卷次统计条数。</div></div>
        <div data-chat-turn="2"><p>共 6 条，第三卷 4 条，第五卷 2 条。</p></div>
      </div>
    </div>

    <div class="shot-seat" data-composer-seat data-conversation-region="composer">
      <div class="shot-composer" data-composer-card>
        <div class="shot-composer-input">输入消息，或按 / 选择指令…</div>
        <div class="shot-composer-row">
          <div class="shot-composer-tools">
            <span class="shot-chip">＋ 附件</span>
            <span class="shot-chip">读书与写作</span>
          </div>
          <button class="shot-send" type="button" aria-label="发送">↑</button>
        </div>
      </div>
      <div class="shot-dock" data-composer-dock>
        <span>2 轮对话 · 4 步</span>
        <span>上下文 18% · 缓存命中 72%</span>
      </div>
    </div>
  </main>
</div>
</body>
</html>`
}

function welcomeHalfPage(mode) {
  return `<!doctype html>
<html lang="zh-CN" data-windows-titlebar data-platform="win32">
<head>
<meta charset="utf-8">
<style>
${hostSheets.join('\n')}
${pageCss}
${palette(mode)}
${themeSheet}
${stageCss}
</style>
</head>
<body ${mode === 'dark' ? 'data-ds-dark-theme' : ''}>
<div class="shot-welcome" data-conversation-content>
  <div class="shot-welcome-headline">
    <span><div data-slot="conversation.hero.brand.mark">${fish(34)}</div></span>
    <span class="shot-welcome-title-group">
      <span class="shot-welcome-title">探索未至之境</span>
      <span class="shot-welcome-badge">预览版</span>
    </span>
  </div>
  <div class="shot-welcome-composer-wrap">
    <div class="shot-composer" data-composer-card>
      <div class="shot-composer-input">发消息或创建任务，/ 调用指令，@ 文件</div>
      <div class="shot-composer-row">
        <div class="shot-composer-tools">
          <span class="shot-chip">＋ 附件</span>
          <span class="shot-chip">默认工作区</span>
        </div>
        <button class="shot-send" type="button" aria-label="发送">↑</button>
      </div>
    </div>
    <div class="shot-welcome-hint">${mode === 'light' ? '浅色 · 宣纸白  #faf7f2' : '深色 · 暖墨黑  #23201c'}</div>
  </div>
</div>
</body>
</html>`
}

function splitPage(lightFile, darkFile) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }
.split {
  display: grid;
  grid-template-columns: 1fr 1px 1fr;
  width: 100vw;
  height: 100vh;
}
iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}
.divider {
  background: rgba(128, 112, 100, 0.28);
}
</style>
</head>
<body>
<div class="split">
  <iframe src="${pathToFileURL(lightFile).href}"></iframe>
  <div class="divider"></div>
  <iframe src="${pathToFileURL(darkFile).href}"></iframe>
</div>
</body>
</html>`
}

function accentOverrideCss(accentId, mode) {
  const entry = tokensData.accents?.[accentId]
  const rep = reportData.accents?.[accentId]
  if (!entry || !rep || accentId === 'cinnabar') return ''
  const sel = mode === 'dark' ? 'body[data-ds-dark-theme]' : 'body'
  const deltaLines = Object.entries(entry.tokens ?? {}).map(([k, pair]) => `${k}:${pair[mode]};`)
  const derived = [
    motionVariables({
      selection: rep.motion.selection,
      selectionText: rep.motion.selectionText,
      focusHalo: rep.motion.focusHalo,
    }),
    proseVariables(rep.prose),
    accessVariables(rep.access),
  ].join('\n')
  return `${sel}{${deltaLines.join('')}}\n${derived}`
}

function accentQuadPage(accentId, mode, subtitle) {
  const entry = tokensData.accents[accentId]
  const hex = entry.swatch[mode]
  const quadCss = `
.quad {
  height: 100vh;
  padding: 20px 24px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
}
.quad-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.quad-title {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 16px;
  font-weight: 600;
}
.quad-dot {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: var(--dsw-alias-state-business-primary);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-base) 42%, transparent);
  transform: rotate(-2deg);
  flex: none;
}
.quad-meta {
  font-family: "JetBrains Mono", "SF Mono", Consolas, monospace;
  font-size: 11.5px;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  border: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
}
.quad-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 158px minmax(0, 1fr);
  gap: 14px;
}
.quad-side {
  border-radius: 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-specific-sidebar-fill);
  padding: 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.quad-side .shot-session {
  min-height: 32px;
  padding: 6px 9px;
  font-size: 12px;
}
.quad-side [data-cinnabar-live="running"] {
  animation: none !important;
  box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary) !important;
}
.quad-chat {
  border-radius: 10px;
  overflow: hidden;
  padding: 2px 4px 0;
}
.quad-chat .shot-flow {
  width: 100%;
  --dsh-chat-content-width: 100%;
}
.quad-chat [data-chat-turn] {
  font-size: 12.5px;
  line-height: 1.58;
}
.quad-chat [data-chat-turn] h2 {
  margin: 4px 0 10px;
  font-size: 14.5px;
}
.quad-chat [data-chat-turn] blockquote {
  margin: 6px 0 8px;
  padding: 6px 11px;
  font-size: 12px;
}
.quad-chat .shot-code-card {
  margin: 6px 0 0;
}
.quad-chat .shot-code-card pre {
  padding: 9px 12px;
  font-size: 11.5px;
  line-height: 1.55;
}
`
  return `<!doctype html>
<html lang="zh-CN" data-windows-titlebar data-platform="win32">
<head>
<meta charset="utf-8">
<style>
${hostSheets.join('\n')}
${pageCss}
${palette(mode)}
${themeSheet}
${accentOverrideCss(accentId, mode)}
${stageCss}
${quadCss}
</style>
</head>
<body ${mode === 'dark' ? 'data-ds-dark-theme' : ''}>
<div class="quad">
  <div class="quad-head">
    <div class="quad-title"><span class="quad-dot"></span><span>${entry.name} · ${subtitle}</span></div>
    <span class="quad-meta">${hex} · ${reportData.accents[accentId].passCount}/${reportData.accents[accentId].totalPairs} PASS</span>
  </div>
  <div class="quad-body">
    <div class="quad-side">
      <div class="shot-session" role="treeitem" data-row-key="session:1" aria-selected="true">
        <span class="shot-session-title">当前会话</span>
      </div>
      <div class="shot-session" role="treeitem" data-row-key="session:2" data-cinnabar-live="running">
        <span class="shot-session-title">正在运行</span>
      </div>
      <div class="shot-session" role="treeitem" data-row-key="session:3" data-cinnabar-pending="approval">
        <span class="shot-session-title">等待确认</span>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:flex-end;padding:4px 4px 2px">
        <span class="shot-send" style="width:26px;height:26px;font-size:13px">↑</span>
      </div>
    </div>
    <div class="quad-chat" data-conversation-scroll>
      <div class="shot-flow" data-slot="conversation.chat.flow">
        <div data-chat-turn="1">
          <div data-message-bubble>把点缀色和底色写成 TypeScript 常量。</div>
        </div>
        <div data-chat-turn="1">
          <h2>墨韵点缀 · ${entry.name}</h2>
          <blockquote>按钮、链接和代码语言标记共用点缀色。</blockquote>
          <div class="shot-code-card" data-code-wrap="false">
            <div class="shot-code-banner" data-code-block-banner>
              <div class="shot-code-banner-left">
                <span>ts</span>
                <span>accent.ts</span>
              </div>
              <div class="shot-code-banner-actions">
                <button type="button">复制</button>
              </div>
            </div>
            <pre><code><span class="shot-tok-k">export const</span> <span class="shot-tok-p">accent</span> <span class="shot-tok-x">=</span> <span class="shot-tok-s">'${hex}'</span>
<span class="shot-tok-k">export const</span> <span class="shot-tok-p">surface</span> <span class="shot-tok-x">=</span> <span class="shot-tok-s">'${tokensData.tokens['--dsw-alias-bg-base'][mode]}'</span></code></pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
</body>
</html>`
}

function accentsGridPage(files) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #8c8276; }
.grid {
  display: grid;
  grid-template-columns: 1fr 1px 1fr;
  grid-template-rows: 1fr 1px 1fr;
  width: 100vw;
  height: 100vh;
}
iframe { width: 100%; height: 100%; border: 0; display: block; }
.line { background: rgba(128, 112, 100, 0.34); }
</style>
</head>
<body>
<div class="grid">
  <iframe src="${pathToFileURL(files[0]).href}"></iframe>
  <div class="line"></div>
  <iframe src="${pathToFileURL(files[1]).href}"></iframe>
  <div class="line"></div>
  <div class="line"></div>
  <div class="line"></div>
  <iframe src="${pathToFileURL(files[2]).href}"></iframe>
  <div class="line"></div>
  <iframe src="${pathToFileURL(files[3]).href}"></iframe>
</div>
</body>
</html>`
}

// 用构建后的配置卡渲染示例数据。只序列化静态布局，不访问桌面 profile。
function settingsCard(mode) {
  const preferences = mode === 'dark'
    ? { accent: 'indigo', glass: 'crystal', stamp: 'latin', 'per-scheme': 'true' }
    : { accent: 'cinnabar', glass: 'false', round: 'false' }
  let card
  const react = {
    useReducer: () => [0, () => {}],
    useEffect: () => {},
    createElement(tag, props, ...children) {
      if (typeof tag === 'function') return tag(props)
      const style = Object.entries(props?.style ?? {}).map(([name, value]) =>
        name.replace(/[A-Z]/g, ch => '-' + ch.toLowerCase()) + ':' + value).join(';')
      return '<' + tag + ' style="' + style + '">' + children.flat().join('') + '</' + tag + '>'
    },
  }
  const ctx = {
    effect: fn => fn(),
    theme: { getTheme: () => ({ preference: mode }), overrideTokens: () => () => {} },
    sessions: { list: { getSnapshot: () => ({ currentId: 'sample', byId: { sample: { id: 'sample', cwd: '/demo/读书与写作' } } }) } },
    slots: {
      inject: (_, register) => register(),
      register(slot, component) {
        if (slot.name === 'plugins.bundle.config') card = component({})
      },
    },
  }
  const sandbox = {
    console,
    localStorage: { getItem: key => preferences[key.replace(/^dsh-theme-cinnabar:/, '')] ?? null },
    window: { __ModuleLoader__: { load: entry => entry.factory(() => react).apply(ctx) } },
  }
  runInNewContext(readFileSync(join(ROOT, 'lib/client.js'), 'utf8'), sandbox)
  if (!card?.includes('工作区点缀色') || !card.includes('启动动画')) throw new Error('主题配置卡渲染不完整')
  return card
}

function showcaseHalf(mode, kind) {
  const accent = mode === 'light' ? 'cinnabar' : 'indigo'
  const content = kind === 'settings' ? settingsCard(mode) : `
    <div class="cinnabar-boot" data-run></div>
    <div class="cinnabar-boot-mark" data-run>${fish(46)}</div>
    <script>
      // 定格在印章落稳、墨晕尚未散尽的同一帧。
      for (const animation of document.getAnimations()) {
        animation.pause()
        animation.currentTime = 350
      }
    </script>`
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
    ${hostSheets.join('\n')}
    ${pageCss}
    ${palette(mode)}
    ${themeSheet}
    ${accentOverrideCss(accent, mode)}
    ${stageCss}
    body { display: grid; place-items: center; }
    main { width: calc(100% - 68px); }
  </style><body ${mode === 'dark' ? 'data-ds-dark-theme' : ''}>
    <main>${content}</main>
  </body></html>`
}

function splitShowcase(kind) {
  const halves = ['light', 'dark'].map(mode => {
    const file = join(TMP_DIR, kind + '-' + mode + '.html')
    writeFileSync(file, showcaseHalf(mode, kind))
    return file
  })
  const file = join(TMP_DIR, kind + '.html')
  writeFileSync(file, splitPage(...halves))
  return file
}

mkdirSync(OUT_DIR, { recursive: true })
mkdirSync(TMP_DIR, { recursive: true })

const lightHtml = join(TMP_DIR, 'chat-light.html')
const darkHtml = join(TMP_DIR, 'chat-dark.html')
const welcomeLightHtml = join(TMP_DIR, 'welcome-light.html')
const welcomeDarkHtml = join(TMP_DIR, 'welcome-dark.html')
const welcomeSplitHtml = join(TMP_DIR, 'welcome-split.html')
const accentQuadFiles = [
  ['cinnabar', 'light', '宣纸浅色'],
  ['indigo', 'light', '宣纸浅色'],
  ['pine', 'dark', '暖墨深色'],
  ['ink', 'dark', '暖墨深色'],
].map(([id, mode, subtitle]) => {
  const file = join(TMP_DIR, `accent-${id}-${mode}.html`)
  writeFileSync(file, accentQuadPage(id, mode, subtitle))
  return file
})
const accentsGridHtml = join(TMP_DIR, 'accents-grid.html')

writeFileSync(lightHtml, chatPage('light'))
writeFileSync(darkHtml, chatPage('dark'))
writeFileSync(welcomeLightHtml, welcomeHalfPage('light'))
writeFileSync(welcomeDarkHtml, welcomeHalfPage('dark'))
writeFileSync(welcomeSplitHtml, splitPage(welcomeLightHtml, welcomeDarkHtml))
writeFileSync(accentsGridHtml, accentsGridPage(accentQuadFiles))

const browser = findBrowser()
if (browser === undefined) {
  console.error('找不到 Chrome / Edge。设 CHROME=<可执行文件> 再试。')
  process.exit(2)
}

const captureDir = mkdtempSync(join(TMP_DIR, 'capture-'))
const shots = [
  { name: 'settings.png', html: splitShowcase('settings'), width: 1280, height: 840 },
  { name: 'startup.png', html: splitShowcase('startup'), width: 1280, height: 360 },
  { name: 'light.png', html: lightHtml, width: 1280, height: 800 },
  { name: 'dark.png', html: darkHtml, width: 1280, height: 800 },
  { name: 'welcome.png', html: welcomeSplitHtml, width: 1280, height: 620 },
  { name: 'accents.png', html: accentsGridHtml, width: 1280, height: 820 },
]

for (const shot of shots) {
  const pngPath = join(captureDir, shot.name)
  const fileUrl = `${pathToFileURL(shot.html).href}`
  execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--disable-lcd-text',
      '--no-first-run',
      '--disable-extensions',
      '--disable-background-networking',
      `--user-data-dir=${join(TMP_DIR, `profile-${shot.name.replace('.png', '')}`)}`,
      `--window-size=${shot.width},${shot.height}`,
      '--virtual-time-budget=2000',
      `--screenshot=${pngPath}`,
      fileUrl,
    ],
    { stdio: 'pipe', windowsHide: true },
  )
  if (!existsSync(pngPath)) {
    console.error(`浏览器没有写出 ${pngPath}`)
    process.exit(1)
  }
  const png = readFileSync(pngPath)
  if (png.readUInt32BE(16) !== shot.width || png.readUInt32BE(20) !== shot.height) throw new Error('截图尺寸异常 ' + shot.name)
  copyFileSync(pngPath, join(OUT_DIR, shot.name))
  console.log(`wrote ${join(OUT_DIR, shot.name)}`)
}
