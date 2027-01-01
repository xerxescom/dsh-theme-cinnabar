/** 书口版框。宿主将提问、过程组和回答渲染为同级行，共同拼成一张纸。 */
export const ROUND = {
  framePx: 1,
  spinePx: 5,
  radiusPx: 12,
  markerPx: 22,
  gapPx: 34,
  padPx: 22,
}

export function roundCss() {
  // 过程组本身承接书脊，避免组内的工具行重复绘制。空槽位与收口底边由
  // src/client.js 的 applyRoundFrames() 用非子树 MutationObserver 标在
  // data-cinnabar-round-empty / data-cinnabar-round-end 上，彻底避开 Blink
  // 在流式输出期间对兄弟 `:has(+ ...)` 与 `:nth-last-child(1 of ...)` 的
  // 全局失效重算（60 帧实测 +582ms → ~14ms）。
  const scope = 'body:not([data-cinnabar-round="off"])'
  const visible = '[data-chat-turn]:not([hidden], [data-turn-process-hidden], :empty, [data-cinnabar-round-empty])'
  const row = `${scope} [data-chat-turn]:where(${visible}):not(:where([data-chat-turn] [data-chat-turn]))`
  const question = ':has([data-message-bubble])'
  return /* css */ `
${scope} {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 26%, transparent);
  --cinnabar-round-fill: color-mix(in srgb, #fff 55%, var(--dsw-alias-bg-base));
}
body[data-ds-dark-theme]:not([data-cinnabar-round="off"]) {
  --cinnabar-round-frame: color-mix(in srgb, var(--dsw-alias-label-secondary) 30%, transparent);
  --cinnabar-round-fill: color-mix(in srgb, var(--dsw-alias-label-primary) 2.2%, var(--dsw-alias-bg-base));
}

${row} {
  border-left: ${ROUND.spinePx}px solid var(--cinnabar-round-frame);
  border-right: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  padding-inline: ${ROUND.padPx}px;
  background: var(--cinnabar-round-fill);
  background-clip: padding-box;
  /* 宿主用高优先级的兄弟选择器加外边距；把行距放进纸面，书脊才连续。 */
  margin-top: 0 !important;
  padding-top: var(--dsh-chat-flow-gap, 4px);
  /* 挡住末个子元素的下外边距，代码块也能接上下一段书脊。 */
  padding-bottom: 1px;
}

/* 宿主给 ≥4 列的表格开了一条「撑满整个对话区」的通道：.md-table-wide 用
   100cqw 与 --dsh-chat-content-width 反推内缩，把表格从消息栏里放出去，去用
   两侧的留白。版框的右缘就是这一行的边界，放出去就是「框外有内容」。
   框内收回原宽，横向滚动交回宿主自己的 .tableScroll。 */
${scope} [data-chat-turn] .md-table-wide {
  width: 100%;
  max-width: 100%;
  margin-left: 0;
  padding-left: 0;
  padding-bottom: 0;
  overflow-x: auto;
}

${row}${question} {
  position: relative;
  border-top: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-top-left-radius: ${ROUND.radiusPx}px;
  border-top-right-radius: ${ROUND.radiusPx}px;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  border-left: ${ROUND.spinePx}px solid var(--cinnabar-round-frame);
  padding: 14px ${ROUND.padPx}px 8px;
  margin-top: ${ROUND.gapPx}px !important;
}

${row}${question}::before {
  content: "";
  position: absolute;
  top: 16px;
  left: -${ROUND.spinePx}px;
  width: ${ROUND.spinePx}px;
  height: ${ROUND.markerPx}px;
  border-radius: 2px;
  background-color: var(--dsw-alias-state-business-primary);
  pointer-events: none;
}

${row}${question} [data-message-bubble] {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-size: 15px;
  line-height: 26px;
}

/* 分别指定下角，使只含提问的一轮同时保有上、下圆角。 */
${row}[data-cinnabar-round-end] {
  border-bottom: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-bottom-left-radius: ${ROUND.radiusPx}px;
  border-bottom-right-radius: ${ROUND.radiusPx}px;
  padding-bottom: 14px;
}
`
}

/**
 * 仅供不运行 `lib/client.js` 的离线静态 HTML 渲染器使用（preview / regression /
 * screenshots / render-harness）。严禁拼入 `lib/client.js`！
 */
export function roundFallbackCss() {
  const scope = 'body:not([data-cinnabar-round="off"])'
  const visible = '[data-chat-turn]:not([hidden], [data-turn-process-hidden], :empty, :has(> [data-slot="conversation.chat.node"]:empty))'
  const row = `${scope} [data-chat-turn]:where(${visible}):not(:where([data-chat-turn] [data-chat-turn]))`
  return /* css */ `
${row}:has(+ [data-chat-turn]:not([hidden]) [data-message-bubble]),
${row}:nth-last-child(1 of ${visible}) {
  border-bottom: ${ROUND.framePx}px solid var(--cinnabar-round-frame);
  border-bottom-left-radius: ${ROUND.radiusPx}px;
  border-bottom-right-radius: ${ROUND.radiusPx}px;
  padding-bottom: 14px;
}
`
}
