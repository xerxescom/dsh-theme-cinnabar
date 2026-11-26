import { WHALE_PATH, WHALE_VIEWBOX } from './whale.mjs'

// 此文件只被离线渲染器引用。类名用于还原桌面布局，候选样式只用公开属性。
const candidateCss = `
body {
  --preview-row-rule: color-mix(in srgb, var(--dsw-alias-label-secondary) 8%, transparent);
  --preview-selection: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, var(--dsw-alias-bg-base));
}
body[data-ds-dark-theme] {
  --preview-row-rule: color-mix(in srgb, var(--dsw-alias-label-secondary) 5%, transparent);
  --preview-selection: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, var(--dsw-alias-bg-base));
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 23%, transparent);
}
body [data-row-key^="session:"] {
  background-image: linear-gradient(90deg, var(--preview-row-rule), transparent 82%);
}
body [data-row-key^="session:"][aria-selected="true"] {
  background-color: var(--preview-selection);
  background-image: linear-gradient(var(--dsw-alias-state-business-primary), var(--dsw-alias-state-business-primary)),
    linear-gradient(90deg, var(--preview-row-rule), transparent 82%);
}
@supports (backdrop-filter: blur(1px)) {
  @media (prefers-reduced-transparency: no-preference) {
    body:not([data-ds-dark-theme]) [data-composer-card]:not(:focus-within) {
      box-shadow: inset 0 1px 0 var(--dsw-alias-border-l2), 0 3px 12px -5px #573f3029;
    }
    body[data-ds-dark-theme] [data-composer-card]:not(:focus-within) {
      box-shadow: inset 0 1px 0 #ffffff29, 0 4px 16px -6px #0008;
    }
    body [data-composer-card]:not(:focus-within)::before {
      opacity: .48;
    }
  }
}
body[data-ds-dark-theme] [data-conversation-content] :has(> span > [data-slot="conversation.hero.brand.mark"]) > span:last-child > span:first-child {
  background-image: linear-gradient(90deg, color-mix(in srgb, var(--dsw-alias-state-business-primary) 54%, transparent), transparent);
}
`

const stageCss = `
body { margin: 0; color: var(--dsw-alias-label-primary); font: 14px/1.6 "Segoe UI", "Microsoft YaHei", sans-serif; }
.preview-shell { display:grid; grid-template-columns:clamp(190px,22vw,300px) minmax(0,1fr); height:100dvh; }
.preview-sidebar {padding:22px 14px; background:var(--dsw-alias-bg-layer-1); border-right:1px solid var(--dsw-alias-border-l2); }
.preview-brand {font-weight:600; font-size:16px; margin-bottom:20px; display:flex; align-items:center; gap:9px}
.preview-new {width:100%; color:inherit; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-base); border-radius:8px; padding:8px;}
.preview-heading {color:var(--dsw-alias-label-secondary); margin:26px 8px 7px}
.preview-sidebar [role=treeitem] {width:100%; min-height:36px; text-align:left; padding-inline:12px; color:inherit; font:inherit;}
.preview-scroll {flex:1; min-height:0; overflow:auto; padding:0 20px 16px;}
.preview-flow,.preview-seat {box-sizing:border-box; width:min(100%,740px); margin-inline:auto;}
.preview-flow > [data-chat-turn] {min-width:0;}
.preview-flow p {margin:0; padding:6px 0;}
.preview-flow pre {overflow-x:auto; padding:10px 14px; background:var(--shiki-background); color:var(--shiki-foreground); border-radius:6px;}
.preview-flow details {color:var(--dsw-alias-label-secondary); font-size:13px;}
.preview-flow summary {cursor:pointer;}
.preview-seat {padding:10px 14px 16px;}
.preview-workspace {flex:1; min-height:0; display:flex; flex-direction:column; background:var(--dsw-alias-bg-base);}
.preview-hero {flex:1; min-height:0; --dsh-composer-card-max-width:740px;}
.preview-hero .WOwLGG_stack {gap:28px;}
.preview-hero .preview-seat {padding-top:0;}
.preview-tabs {display:flex;gap:22px;padding:12px 24px;border-bottom:1px solid var(--dsw-alias-border-l2);}
.preview-tabs strong {font-weight:500; margin-right:auto;}
.preview-workspace [data-composer-card] {position:relative;}
.preview-placeholder {color:var(--dsw-alias-label-caption);}
`

function fish(width) {
  return `<svg width="${width}" viewBox="${WHALE_VIEWBOX}" fill="currentColor" aria-hidden="true"><path d="${WHALE_PATH}"/></svg>`
}

function sidebar(chat) {
  const sessions = [
    ['从书目整理出阅读顺序', chat ? 'aria-selected="true"' : ''],
    ['整理下周的读书笔记', ''],
    ['核对引用来源', 'data-cinnabar-live="running"'],
    ['确认章节排序', 'data-cinnabar-pending="approval"'],
  ]
  return `<aside class="preview-sidebar"><div class="preview-brand">${fish(26)}DeepSeek Harness</div>
    <button class="preview-new">＋ 新会话</button><div class="preview-heading">工作区</div>
    <div class="wnFoaW_projectRow">⌄　读书笔记</div><div role="tree" aria-label="会话">
    ${sessions.map(([title, attrs], i) => `<div tabindex="0" class="wnFoaW_sessionRow" role="treeitem" data-row-key="session:${i}" ${attrs}><span class="wnFoaW_title">${title}</span></div>`).join('\n')}
    </div></aside>`
}

function composer(chat) {
  return `<div class="preview-seat" data-composer-seat data-conversation-region="composer">
    <div class="GRgSLq_card" data-composer-card>
      <div class="GRgSLq_input" role="textbox" contenteditable="true" aria-label="消息">${chat ? '把第二章放在开头。' : '<span class="preview-placeholder">发消息或创建任务，/ 调用指令，@ 文件或会话</span>'}</div>
      <div class="GRgSLq_row"><div class="GRgSLq_tools"><button class="GRgSLq_add" aria-label="添加附件">＋</button></div>
        <div class="GRgSLq_trailing"><button class="GRgSLq_primary" aria-label="发送">↑</button></div></div>
    </div></div>`
}

function chatView() {
  return `<div class="preview-tabs"><strong>从书目整理出阅读顺序</strong><span>对话</span><span>轨迹</span></div>
    <div class="preview-scroll" data-conversation-scroll><div class="preview-flow" data-slot="conversation.chat.flow">
    <div data-chat-turn="1"><div data-message-bubble>这几章先读哪一章？</div></div>
    <div data-chat-turn="1"><p>先读第二章的访谈。作者从码头上一班摆渡船写起，后面几章提到的地名和人物，在这里都能找到来历。</p></div>
    <div data-chat-turn="2"><div data-message-bubble>把对应的摘录也找出来。<br>我想对照原文看。</div></div>
    <div data-chat-turn="2" data-chat-group-key="notes"><details open><summary>查看摘录 · 1 个文件</summary><div data-chat-turn="2">第二章 / 渡口.md</div></details></div>
    <div data-chat-turn="2"><blockquote>清早的船靠岸时，沿街的门才开了一半。</blockquote>
    <pre><code>notes.find(entry =&gt; entry.chapter === 2 &amp;&amp; entry.references.some(reference =&gt; reference.location === "旧渡口" &amp;&amp; reference.kind === "访谈记录"))</code></pre></div>
    <div data-chat-turn="3"><div data-message-bubble>下一章呢？</div></div>
    </div></div>${composer(true)}`
}

function welcomeView() {
  return `<div class="preview-hero WOwLGG_root"><div class="WOwLGG_stack"><div class="WOwLGG_headline">
    <span class="WOwLGG_fishHitbox"><span data-slot="conversation.hero.brand.mark">${fish(34)}</span></span>
    <span class="WOwLGG_titleGroup"><span>探索未至之境</span><span class="WOwLGG_previewBadge">预览版</span></span>
    </div><div class="WOwLGG_body">${composer(false)}</div></div></div>`
}

export function workspacePreview(scene, mode, css) {
  const chat = scene === 'chat'
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>朱砂 · ${chat ? '对话' : '欢迎页'}</title><style>${css}\n${stageCss}\n${candidateCss}</style></head>
    <body ${mode === 'dark' ? 'data-ds-dark-theme' : ''}><div class="preview-shell">${sidebar(chat)}
    <main class="preview-workspace" data-conversation-content>${chat ? chatView() : welcomeView()}</main></div></body></html>`
}

