/**
 * Long-session rendering performance benchmark for Cinnabar vs stock DSH.
 *
 * Uses the real host CSS from the installed `app.asar` and the generated theme
 * stylesheet in an isolated headless Chromium window, measuring:
 *   - initial DOM nodes, style recalc duration, and layout duration
 *   - 30-frame continuous scrolling frame times (avg & P95)
 *   - 60-frame simulated streaming append frame times & style recalc delta
 *   - 20-step attribute toggle latency (glass / round / paper / accent)
 *
 *   npm run bench
 *   node tools/bench-perf.mjs --turns 100 --mode dark
 *   node tools/bench-perf.mjs --turns 60 --mode both
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { Cdp } from './cdp.mjs'
import { findBrowser, renderStyles } from './render-styles.mjs'

const ROOT = fileURLToPath(new URL('../', import.meta.url))

function parseArgs(argv) {
  const out = { turns: 100, mode: 'dark', help: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') out.help = true
    else if (arg === '--turns' && argv[i + 1]) out.turns = Math.max(10, Number(argv[++i]) || 100)
    else if (arg === '--mode' && argv[i + 1]) out.mode = argv[++i]
    else throw new Error(`未知参数：${arg}`)
  }
  if (!['dark', 'light', 'both'].includes(out.mode)) throw new Error(`--mode 必须是 dark / light / both，收到：${out.mode}`)
  return out
}

function buildHtml(turns, mode, variant, css) {
  const rows = []
  for (let i = 1; i <= turns; i++) {
    rows.push(
      `<div data-chat-turn="${i}"><div data-message-bubble>第 ${i} 轮：请分析这段代码的复杂度并给出改进方案。</div></div>`,
      `<div data-chat-turn="${i}" data-chat-group-key="g-${i}"><div data-tool="read_file" data-state="ok"><div data-disclosure-row><div data-disclosure-header>读取 src/module-${i % 8}.js</div></div></div><div data-variant="think" data-state="ok" data-expanded><div data-disclosure-row data-open><div data-disclosure-header>思考</div><div>检查边界条件与缓存命中路径。</div></div></div></div>`,
      `<div data-chat-turn="${i}"><h3>第 ${i} 轮分析</h3><p>这段实现的主要开销来自重复遍历与未缓存的样式查询，建议将热路径收敛到 <a href="#t-${i}">单次遍历</a> 并复用 <code>Map</code> 缓存。</p><blockquote>引用记录 #${i}：在 1280px 与 680px 下均应保持零横向溢出与清晰的书脊接缝。</blockquote><table><thead><tr><th>指标</th><th>原实现</th><th>优化后</th></tr></thead><tbody><tr><td>耗时</td><td>${(12 + (i % 7) * 1.4).toFixed(1)}ms</td><td>${(4 + (i % 5) * 0.6).toFixed(1)}ms</td></tr><tr><td>内存</td><td>${32 + (i % 9)}MB</td><td>${18 + (i % 5)}MB</td></tr></tbody></table><pre data-code-wrap><div data-code-block-banner><div><span>ts</span><span>bench-${i}.ts</span></div><div><button>复制</button><button>换行</button></div></div><code>export const step${i} = (xs: number[]) =&gt; xs.reduce((a, b) =&gt; a + b, 0)</code></pre></div>`,
    )
  }
  const attrs = [
    mode === 'dark' ? 'data-ds-dark-theme' : '',
    variant === 'cinnabar-crystal' ? 'data-cinnabar-glass="crystal"' : '',
  ].filter(Boolean).join(' ')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>bench-${variant}-${mode}</title><style>${css}
body{margin:0;color:var(--dsw-alias-label-primary);font:14px/1.6 "Segoe UI","Microsoft YaHei",sans-serif}
.bench-shell{display:grid;grid-template-columns:220px minmax(0,1fr);height:100dvh;background:var(--dsw-alias-bg-base)}
.bench-side{padding:16px 12px;background:var(--dsw-specific-sidebar-fill);border-right:1px solid var(--dsw-alias-border-l2)}
.bench-main{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--dsw-alias-bg-base)}
.bench-scroll{flex:1;min-height:0;overflow:auto;padding:0 24px 120px}
.bench-flow{width:min(100%,740px);margin:0 auto}
.bench-seat{position:relative;padding:10px 24px 14px;width:min(100%,740px);margin:0 auto;box-sizing:border-box}
.bench-card{position:relative;border-radius:16px;padding:12px 14px;background:var(--dsw-specific-input-major)}
.bench-dock{font-size:11px;color:var(--dsw-alias-label-tertiary);padding-top:6px}
</style></head><body ${attrs}><div class="bench-shell"><aside class="bench-side"><div data-row-key="session:1" aria-selected="true">长会话基准样本</div><div data-row-key="session:2" data-cinnabar-live="running">运行中会话</div></aside><main class="bench-main" data-conversation-content><div class="bench-scroll" data-conversation-scroll><div class="bench-flow" data-slot="conversation.chat.flow">${rows.join('\n')}<div data-chat-turn="${turns + 1}" id="stream-target"><p id="stream-p">流式起点：</p></div></div></div><div class="bench-seat" data-composer-seat data-conversation-region="composer"><div data-goal-bar style="margin-bottom:8px;padding:6px 12px;border-radius:10px;font-size:12px"><div>基准目标：评估长会话渲染开销</div></div><div class="bench-card" data-composer-card>输入框玻璃采样层</div><div class="bench-dock" data-composer-dock>${turns} 轮对话 · 性能测试</div></div></main></div></body></html>`
}

const metricsMap = (list) => Object.fromEntries(list.map((m) => [m.name, m.value]))
const avg = (arr) => (arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)) : 0)
const p95 = (arr) => {
  if (!arr.length) return 0
  const sorted = [...arr].sort((a, b) => a - b)
  return Number(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))].toFixed(2))
}

async function connectToBrowser(profile, child, launchError) {
  const deadline = Date.now() + 8000
  while (Date.now() < deadline) {
    if (launchError()) throw launchError()
    if (child.exitCode !== null) throw new Error(`Chromium 退出（${child.exitCode}）`)
    try {
      const [port] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')
      const res = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1000) })
      const page = (await res.json()).find((target) => target.type === 'page')
      if (page) return await Cdp.connect(page.webSocketDebuggerUrl)
    } catch (error) {
      if (error.code && error.code !== 'ENOENT') throw error
    }
    await delay(100)
  }
  throw new Error('无法连接独立 Chromium 的本地调试端口')
}

async function runCase(cdp, fileUrl, variant) {
  const nav = await cdp.send('Page.navigate', { url: fileUrl })
  if (nav.errorText) throw new Error(nav.errorText)
  for (let i = 0; i < 60; i++) {
    if (await cdp.evaluate(`location.href === ${JSON.stringify(fileUrl)} && document.readyState === 'complete'`)) break
    await delay(100)
  }
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1.5, mobile: false })
  if (variant !== 'stock') {
    await cdp.evaluate(`(() => {
      const flow = document.querySelector('[data-slot="conversation.chat.flow"]');
      if (!flow) return;
      const sync = () => {
        const vis = [...flow.children].filter((el) => el.hasAttribute('data-chat-turn') && !el.hasAttribute('hidden') && !el.hasAttribute('data-turn-process-hidden'));
        for (let i = 0; i < vis.length; i++) {
          const next = vis[i + 1];
          const isEnd = !next || next.querySelector('[data-message-bubble]') !== null;
          if (isEnd) vis[i].setAttribute('data-cinnabar-round-end', '');
          else vis[i].removeAttribute('data-cinnabar-round-end');
        }
      };
      sync();
      new MutationObserver(sync).observe(flow, { childList: true });
    })()`)
  }
  await cdp.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')

  const m0 = metricsMap((await cdp.send('Performance.getMetrics')).metrics)

  const scrollTimes = await cdp.evaluate(`new Promise((resolve) => {
    const scroller = document.querySelector('[data-conversation-scroll]');
    const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    const times = [];
    let frame = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      if (frame > 0) times.push(now - last);
      last = now;
      if (frame >= 30) { resolve(times); return; }
      scroller.scrollTop = (frame / 30) * maxScroll;
      frame++;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })`)

  const m1 = metricsMap((await cdp.send('Performance.getMetrics')).metrics)

  const streamTimes = await cdp.evaluate(`new Promise((resolve) => {
    const p = document.getElementById('stream-p');
    const scroller = document.querySelector('[data-conversation-scroll]');
    scroller.scrollTop = scroller.scrollHeight;
    const times = [];
    let frame = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      if (frame > 0) times.push(now - last);
      last = now;
      if (frame >= 60) { resolve(times); return; }
      const span = document.createElement('span');
      span.textContent = '追加流式片段 #' + frame + ' ';
      p.appendChild(span);
      scroller.scrollTop = scroller.scrollHeight;
      frame++;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })`)

  const m2 = metricsMap((await cdp.send('Performance.getMetrics')).metrics)

  let toggleAvgMs = null
  if (variant !== 'stock') {
    toggleAvgMs = await cdp.evaluate(`(() => {
      const b = document.body;
      const start = performance.now();
      const states = [
        ['data-cinnabar-glass', 'crystal'],
        ['data-cinnabar-glass', 'off'],
        ['data-cinnabar-glass', null],
        ['data-cinnabar-round', 'off'],
        ['data-cinnabar-round', null],
        ['data-cinnabar-paper', 'off'],
        ['data-cinnabar-paper', null],
        ['data-cinnabar-accent', 'indigo'],
        ['data-cinnabar-accent', 'pine'],
        ['data-cinnabar-accent', null],
      ];
      for (let i = 0; i < 20; i++) {
        const [k, v] = states[i % states.length];
        if (v === null) b.removeAttribute(k);
        else b.setAttribute(k, v);
        void b.offsetHeight;
      }
      return Number(((performance.now() - start) / 20).toFixed(2));
    })()`)
  }

  return {
    nodes: m0.Nodes ?? 0,
    initialRecalcMs: Number(((m0.RecalcStyleDuration ?? 0) * 1000).toFixed(2)),
    initialLayoutMs: Number(((m0.LayoutDuration ?? 0) * 1000).toFixed(2)),
    scrollAvgMs: avg(scrollTimes),
    scrollP95Ms: p95(scrollTimes),
    scrollRecalcDeltaMs: Number((((m1.RecalcStyleDuration ?? 0) - (m0.RecalcStyleDuration ?? 0)) * 1000).toFixed(2)),
    streamAvgMs: avg(streamTimes),
    streamP95Ms: p95(streamTimes),
    streamRecalcDeltaMs: Number((((m2.RecalcStyleDuration ?? 0) - (m1.RecalcStyleDuration ?? 0)) * 1000).toFixed(2)),
    toggleAvgMs,
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) {
    console.log('用法：npm run bench -- [--turns 100] [--mode dark|light|both]')
    return
  }
  if (typeof WebSocket === 'undefined') throw new Error('性能基准需要 Node 22+')
  const browser = findBrowser()
  if (!browser) throw new Error('找不到 Chromium 系浏览器，可用 CHROME 指定程序路径')

  const { baseline, hostSheets, pageCss, palette, themeSheet } = renderStyles({ workspace: true, roundFallback: false })
  const modes = opts.mode === 'both' ? ['light', 'dark'] : [opts.mode]
  const variants = ['stock', 'cinnabar-standard', 'cinnabar-crystal']

  const parent = join(ROOT, 'tmp')
  mkdirSync(parent, { recursive: true })
  const dir = mkdtempSync(join(parent, 'bench-'))
  const profile = join(dir, 'chromium')
  const child = spawn(browser, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-background-networking',
    '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
  let error
  child.on('error', (failure) => { error = failure })
  let cdp
  try {
    cdp = await connectToBrowser(profile, child, () => error)
    await cdp.send('Performance.enable')
    const { product } = await cdp.send('Browser.getVersion')
    const rows = []
    for (const mode of modes) {
      for (const variant of variants) {
        const css = variant === 'stock'
          ? [...hostSheets, pageCss, palette(mode)].join('\n')
          : [...hostSheets, pageCss, palette(mode), themeSheet].join('\n')
        const htmlFile = join(dir, `${variant}-${mode}.html`)
        writeFileSync(htmlFile, buildHtml(opts.turns, mode, variant, css))
        const stats = await runCase(cdp, pathToFileURL(htmlFile).href, variant)
        rows.push({ mode, variant, ...stats })
        console.log(
          `${mode.padEnd(5)} ${variant.padEnd(18)} scroll ${stats.scrollAvgMs}/${stats.scrollP95Ms}ms · stream ${stats.streamAvgMs}/${stats.streamP95Ms}ms · recalc+${stats.streamRecalcDeltaMs}ms${stats.toggleAvgMs !== null ? ` · toggle ${stats.toggleAvgMs}ms` : ''}`,
        )
      }
    }
    const report = {
      schema: 1,
      turns: opts.turns,
      host: { version: baseline.pkg.version, source: baseline.pkg.source },
      browser: product,
      rows,
    }
    writeFileSync(join(dir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
    const trs = rows.map((r) => `<tr><td>${r.mode}</td><td>${r.variant}</td><td>${r.nodes}</td><td>${r.initialRecalcMs}</td><td>${r.scrollAvgMs} / ${r.scrollP95Ms}</td><td>${r.streamAvgMs} / ${r.streamP95Ms}</td><td>${r.streamRecalcDeltaMs}</td><td>${r.toggleAvgMs ?? '—'}</td></tr>`).join('')
    writeFileSync(join(dir, 'index.html'), `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>朱砂 · 性能基准</title><style>body{font:14px/1.6 system-ui,sans-serif;margin:24px;background:#faf7f2;color:#23201c}table{border-collapse:collapse;width:100%}th,td{padding:8px 10px;border-bottom:1px solid #d7cfc2;text-align:left}</style><h1>朱砂长会话渲染性能基准（${opts.turns} 轮）</h1><p>宿主 ${baseline.pkg.version} · ${product}</p><table><thead><tr><th>模式</th><th>变体</th><th>节点</th><th>初始 Recalc ms</th><th>滚屏 Avg/P95 ms</th><th>流式 Avg/P95 ms</th><th>流式 Recalc Δ ms</th><th>属性切换 ms</th></tr></thead><tbody>${trs}</tbody></table><p><a href="report.json">report.json</a></p></html>`)
    console.log(join(dir, 'index.html'))
  } finally {
    const exited = child.exitCode !== null || child.signalCode !== null ? Promise.resolve() : once(child, 'exit').catch(() => {})
    if (cdp) await cdp.send('Browser.close').catch(() => {})
    cdp?.close()
    if (!error) await Promise.race([exited, delay(1500, undefined, { ref: false })])
    if (child.exitCode === null && child.signalCode === null) child.kill()
    try {
      if (dirname(realpathSync(profile)) === realpathSync(dir)) {
        rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
      }
    } catch (cleanupErr) {
      if (cleanupErr.code !== 'ENOENT') console.warn(`临时 Chromium profile 清理失败：${cleanupErr.message}`)
    }
  }
}

main().catch((err) => {
  console.error(err.message)
  process.exitCode = 2
})
