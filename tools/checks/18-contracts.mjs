import { join } from 'node:path'
import { readClientBundle } from '../baseline.mjs'
import { IDENTITY, identityCss } from '../identity.mjs'
import { ROUND, roundCss } from '../round.mjs'
import { STAMP, stampCss } from '../stamp.mjs'
import { CODEBLOCK, codeblockCss } from '../codeblock.mjs'
import { TOC, tocCss } from '../toc.mjs'
import { HERO, heroCss } from '../hero.mjs'
import { runningCss } from '../running.mjs'
import { check, pkg, data, tokens, clientSource, baseline } from './context.mjs'

// --------------------------------------------------------------------------
// DOM contract for the background layer, read from the installed bundles
// --------------------------------------------------------------------------

const ANCHORS = [
  ['dsh-client-ui-conversation', 'data-conversation-content'],
  ['dsh-client-ui-conversation', 'data-conversation-scroll'],
  ['dsh-client-ui-conversation', 'data-conversation-session'],
  ['dsh-client-ui-chat', 'data-chat-turn'],
]
const missingAnchors = []
for (const [packageName, attribute] of ANCHORS) {
  const source = readClientBundle(baseline.pkg.dir, packageName)
  if (source === null || !source.includes(attribute)) missingAnchors.push(`${attribute} (${packageName})`)
}
check(
  'background DOM contract intact',
  missingAnchors.length === 0,
  missingAnchors.length === 0 ? ANCHORS.map(([, a]) => a).join(', ') : `gone upstream: ${missingAnchors.join(', ')}`,
)

// The layers added after the reading surface each ride on one attribute the
// host emits. Every one of them degrades quietly when that attribute goes away
// (the bubble comes back, the stamp never appears, the hero keeps its stock
// mark), which is the right behaviour but the wrong way to learn about an
// upgrade — so each hook is asserted against the installed bundles.
const LAYER_HOOKS = [
  ['message identity', 'dsh-client-ui-chat', ['data-message-bubble']],
  ['round frames', 'dsh-client-ui-chat', ['data-chat-turn', 'data-message-bubble']],
  ['state stamps', 'dsh-client-ui-chat', ['data-chat-flow-kind', 'turn-error', 'turn-max-tokens']],
  ['code-block banner', 'dsh-client-ui-chat', ['data-code-block-banner']],
  ['sidebar contents', 'dsh-client-ui-workspace', ['data-row-key', 'session:', 'aria-selected']],
  ['hero seal', 'dsh-client-ui-conversation', ['conversation.hero.brand.mark']],
  ['wide-table break-out', 'dsh-client-ui-chat', ['md-table-wide']],
]
for (const [label, packageName, hooks] of LAYER_HOOKS) {
  const source = readClientBundle(baseline.pkg.dir, packageName)
  const missing = hooks.filter((hook) => source === null || !source.includes(hook))
  check(
    `${label} DOM contract intact`,
    missing.length === 0,
    missing.length === 0
      ? hooks.join(', ')
      : `gone upstream in ${packageName}: ${missing.join(', ')}`,
  )
}

// `tools/live-check.mjs` asserts the live page against numbers the generators
// export (2px rule, 24px seal, 56px mark…). A constant that drifts from its own
// stylesheet would make that probe confidently wrong, so each exported number
// has to appear in the sheet it describes.
const LAYER_GEOMETRY = [
  ['message identity', identityCss(), [`${IDENTITY.rulePx}px`]],
  ['state stamps', stampCss(), [`${STAMP.sizePx}px`, ...Object.values(STAMP.glyphs)]],
  ['code-block banner', codeblockCss(), [`${CODEBLOCK.languageFontPx}px`, `opacity: ${CODEBLOCK.actionsRestOpacity}`]],
  ['sidebar contents', tocCss(), [`${TOC.markPx}px ${TOC.markThicknessPx}px`]],
  ['hero seal', heroCss(), [`${HERO.sealPx}px`, `${HERO.rulePx}px`]],
  ['round frames', roundCss(), [`border-left: ${ROUND.spinePx}px`, `border-right: ${ROUND.framePx}px`, `border-top-left-radius: ${ROUND.radiusPx}px`, `border-bottom-right-radius: ${ROUND.radiusPx}px`, `height: ${ROUND.markerPx}px`]],
]
const geometryDrift = LAYER_GEOMETRY.filter(([, sheet, needles]) => !needles.every((needle) => sheet.includes(needle)))
check(
  'live-probe geometry agrees with the stylesheets',
  geometryDrift.length === 0,
  geometryDrift.length === 0
    ? LAYER_GEOMETRY.map(([label]) => label).join(', ')
    : `drifted: ${geometryDrift.map(([label]) => label).join(', ')}`,
)

// The live-session accent rides on data-row-key, the one stable hook the sidebar
// row carries (its classes are CSS Module hashes). If DSH stops emitting it the
// marking stops on its own — the theme keeps working, the accent just never
// appears — so this is the line that tells you why after an upgrade.
const sessionRows = readClientBundle(baseline.pkg.dir, 'dsh-client-ui-workspace')
const liveHookIntact = sessionRows !== null && sessionRows.includes('data-row-key') && sessionRows.includes('session:')
check(
  'live-session DOM contract intact',
  liveHookIntact,
  sessionRows === null
    ? 'dsh-client-ui-workspace not readable'
    : liveHookIntact
      ? 'data-row-key="session:<id>" still emitted by the sidebar session row'
      : 'gone upstream: data-row-key on the sidebar session row',
)

// Drift guard for the embedded copy, same shape as the glass one: the sheet in
// lib/client.js must be exactly what tools/running.mjs generates.
const embeddedRunning = /const RUNNING_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'live-session CSS matches tools/running.mjs',
  embeddedRunning !== undefined && embeddedRunning === runningCss(),
  embeddedRunning === undefined
    ? 'lib/client.js has no RUNNING_CSS — run node tools/build-client.mjs'
    : embeddedRunning === runningCss()
      ? 'bundle matches the generator'
      : 'stale copy in lib/client.js — run node tools/build-client.mjs',
)

// 版框是拼出来的：左右边由每一行各画一段，上下边落在首行与末行，所以选择器必须
// 在宿主真实 DOM 上成立。`:has()` 不能嵌套——规范禁止，Chromium 会把整条规则丢掉，
// 而且不报错，框就这么静默消失了。这一条就是拦这个的。
const embeddedRound = /const ROUND_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'round-frame CSS matches tools/round.mjs',
  embeddedRound !== undefined && embeddedRound === roundCss(),
  embeddedRound === undefined
    ? 'lib/client.js has no ROUND_CSS — run node tools/build-client.mjs'
    : embeddedRound === roundCss()
      ? 'bundle matches the generator'
      : 'stale copy in lib/client.js — run node tools/build-client.mjs',
)

const roundWired = /HERO_CSS \+ ROUND_CSS/.test(clientSource)
check(
  'round frames ship in the injected stylesheet',
  roundWired,
  roundWired ? 'same <style>, same cleanup path' : 'ROUND_CSS is defined but never injected',
)

// 宿主的 ≥4 列宽表有一条「撑满整个对话区」的通道（`.md-table-wide` 按 100cqw 与
// --dsh-chat-content-width 反推内缩）。版框的右缘就是这一行的边界，表格撑出去就是
// 「框外有内容」——宿主自己的留白逻辑没错，是框把那条边界画出来了。所以框内必须
// 把这条通道收回，横向滚动交回宿主的 .tableScroll。
const wideTableContained = /\[data-chat-turn\] \.md-table-wide \{[^}]*max-width: 100%/.test(roundCss())
check(
  'wide tables stay inside the round frame',
  wideTableContained,
  wideTableContained
    ? 'md-table-wide re-clamped to the message column, scrolls inside the frame'
    : 'the host break-out is unclamped — a ≥4-column table will cross the frame border',
)

const nestedHas = /:has\([^)]*:has\(/.test(roundCss())
check(
  'round-frame selectors never nest :has()',
  !nestedHas,
  nestedHas
    ? ':has() inside :has() is invalid — Chromium drops the whole rule and the frame disappears without a trace'
    : 'no nested :has() — sibling combinator plus descendant selector only',
)

// The background layer clears a container's own fill so the page shows through.
// That only works while the container defaults to the surface colour; if DSH
// ever gives it a different fill, clearing it would reveal the wrong backdrop.
const conversationRootPaintsSurface = [['dsh-client-ui-conversation', 'root']].every(([packageName, role]) => {
  const source = readClientBundle(baseline.pkg.dir, packageName)
  if (source === null) return false
  return [...source.matchAll(new RegExp('\\.' + '[A-Za-z0-9_]*_' + role + '\\{[^}]*\\}', 'g'))].some(
    (m) => m[0].includes('background:var(--dsw-alias-bg-base)'),
  )
})
check(
  'containers being cleared paint the surface',
  conversationRootPaintsSurface,
  conversationRootPaintsSurface
    ? 'conversation root defaults to var(--dsw-alias-bg-base)'
    : 'conversation root no longer defaults to the surface — re-check the background layer',
)
