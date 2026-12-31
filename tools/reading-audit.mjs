import { composite, contrast } from './color.mjs'

// 此函数在 Chromium 页内执行。只返回数值和颜色，适用于真实会话。
function measureReading(rootSelector) {
  const selectors = {
    paragraph: 'p', heading: 'h2, h3', list: 'li', nestedList: 'li li',
    code: ':not(pre) > code', link: 'a[href]', quote: 'blockquote p', nestedQuote: 'blockquote blockquote p',
  }
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = color => {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }
  const roots = [...document.querySelectorAll(rootSelector)]
  return Object.fromEntries(Object.entries(selectors).map(([role, selector]) => {
    const nodes = new Set(roots.flatMap(root => {
      return [...root.querySelectorAll(selector)].filter(node => node.getBoundingClientRect().height > 0)
    }))
    const samples = [...nodes].map(node => {
      const style = getComputedStyle(node)
      const fills = []
      for (let parent = node; parent; parent = parent.parentElement) {
        const color = getComputedStyle(parent).backgroundColor
        if (color === 'rgba(0, 0, 0, 0)') continue
        const fill = rgba(color)
        fills.push(fill)
        if (fill[3] === 1) break
      }
      return {
        fontPx: parseFloat(style.fontSize), linePx: parseFloat(style.lineHeight) || null,
        fg: rgba(style.color), fills, underlined: style.textDecorationLine.includes('underline'),
      }
    })
    return [role, samples]
  }))
}

export const readingExpression = (selector = '[data-chat-turn]:not(:has([data-message-bubble]))') =>
  `(${measureReading.toString()})(${JSON.stringify(selector)})`

export function summarizeReading(roles) {
  return Object.fromEntries(Object.entries(roles).map(([role, samples]) => {
    const min = values => values.length ? Math.min(...values) : null
    const scores = samples.filter(sample => sample.fills.at(-1)?.[3] === 1).map(({ fg, fills }) => {
      const bg = fills.reduceRight((base, fill) => composite(fill, base))
      return contrast(fg, bg)
    })
    return [role, {
      count: samples.length,
      fontPx: min(samples.map(sample => sample.fontPx)),
      linePx: min(samples.map(sample => sample.linePx).filter(value => value !== null)),
      lineRatio: min(samples.filter(sample => sample.linePx !== null).map(sample => sample.linePx / sample.fontPx)),
      contrast: min(scores),
      contrastSamples: scores.length,
      underlined: samples.filter(sample => sample.underlined).length,
    }]
  }))
}

export function readingFixture(hostSheet) {
  const rules = [...hostSheet.matchAll(/\.([\w-]+)\{([^{}]*)\}/g)]
  // 0.4+：正文容器仍由 `--dsh-assistant-block-gap` 认出来；Markdown 根从
  // `font:var(--dsw-font-markdown-base)` 认（正文块）。宽表规则在新版被
  // 拆进 `> :where(:not(.reasoning)) .md-table-wide`，所以用「同一段
  // 样式表里出现 `<类名> ... .md-table-wide`」来核，而不是旧版的相邻祖先写法。
  const body = rules.find(([, name, css]) => name.endsWith('_body') && css.includes('--dsh-assistant-block-gap:'))?.[1]
  const markdown =
    rules.find(([, name, css]) => name.includes('_markdown') && /^\{?[^}]*font:var\(--dsw-font-markdown-base\)/.test(css))?.[1] ??
    rules.find(([, name, css]) => name.includes('_markdown') && css.includes('font:var(--dsw-font-markdown-base)'))?.[1]
  const tableScoped = markdown !== undefined && hostSheet.includes(markdown) && hostSheet.includes('.md-table-wide')
  if (!body || !markdown || !tableScoped) throw new Error('宿主 CSS 缺少 Markdown 正文或宽表规则')
  // 0.4+：宽表外面多了一层滚动容器；围栏代码的头部换成 `CodeCard.header`。
  // 两处都有就照新结构搭，没有就退回旧结构（旧宿主照样能跑）。
  const tableScroll = rules.find(([, name, css]) => name.endsWith('_tableScroll') && css.includes('overflow-x'))?.[1]
  const cardHeader = rules.find(([, name, css]) => name.endsWith('_header') && css.includes('var(--dsl-code-block-background'))?.[1]
  const cardLanguage = rules.find(([, name, css]) => name.endsWith('_language') && css.includes('--dsw-alias-label-tertiary'))?.[1]
  const tableScope = tableScroll ? ` class="${tableScroll}"` : ''
  const banner = cardHeader
    ? `<div class="${cardHeader}" data-code-block-banner><div><span${cardLanguage ? ` class="${cardLanguage}"` : ''}>ts</span></div><div><button>复制</button></div></div>`
    : '<div data-code-block-banner><div><span>ts</span></div><div><button>复制</button></div></div>'
  return `<div data-chat-turn="3"><div class="${body.replace(/_body$/, '_root')}"><div class="${body}"><div id="reading-audit" class="${markdown}">
    <h2>按主题重排读书笔记</h2>
    <p>先找到贯穿各章的问题，再决定保留哪段摘录。访谈里的地名有时和书末索引用法不同，核对时可以先从<a href="#audit-source">原始目录</a>查别名，再把相关章节记在 <code>references.md</code>。下一轮整理时沿用同一套地名，便于对照。</p>
    <ol><li>核对第一章的口述材料。<ul><li>把引号里的原话和整理者的概括分开。<ol><li>对照扫描件所在页码。</li></ol></li><li>标记日期缺失的条目。</li></ul></li><li>整理后续章节的地图。</li></ol>
    <blockquote><p>保留带上下文的摘录，方便后续核对方言用字。</p><blockquote><p>河面起雾之后，摆渡船才开出码头。参见<a href="#audit-source">第二章页码表</a>。</p></blockquote></blockquote>
    <h3 id="audit-source">逐页索引</h3>
    <div${tableScope}><div class="md-table-wide"><table><thead><tr><th>章节</th><th>页码</th><th>采访时间</th><th>地点与核对线索</th></tr></thead>
    <tbody><tr><td>第二章</td><td>22–43</td><td>第一次访谈</td><td>旧渡口的地图与索引附录</td></tr></tbody></table></div></div>
    ${banner}
    <pre><code>const chapter = references.find(entry =&gt; entry.section === "第二章" &amp;&amp; entry.kind === "访谈记录")</code></pre>
    <p>核对完一处就回到目录，检查下一段需要和哪张地图一起阅读。</p>
    </div></div></div></div>`
}
