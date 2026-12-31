/**
 * 工具行页边竖线 + 思考块草稿批注。
 *
 * 真实钩子（2026-12 对着 0.4.0-rc.2 桌面端 app.asar 的 DisclosureRow / ReasoningRow 复核）：
 *   [data-tool][data-state]      工具调用行外壳，state: preparing | running | ok | error | stopped
 *   [data-program-call][data-state] 程序调用行外壳（0.4 起替代部分工具行），同带 data-state
 *   [data-variant="others"]      命令状态行，同带 data-state
 *   [data-team-command]          团队命令行，同带 data-state
 *   [data-variant="think"]       思考行，state: running | ok，展开时带 data-expanded
 *   [data-open]                  DisclosureRow 展开后的根
 *
 * 0.4 的「停止」是 `data-state="stopped"`（中断的工具调用走这里），颜色按淡墨处理，
 * 不冒充失败；它和 running 共用同一个呼吸位。
 *
 * 语言：工具行 = 页边的一笔。完成是淡墨竖线，运行中半浓朱砂，失败实心朱砂；
 * 思考 = 草稿，同样一条竖线，但画成虚线，字改衬线斜体。
 * 静态，不新增动画；也不新增 token，颜色全从现有 alias 派生。
 */
export const TOOLROW = {
  tickPx: 2,
  gutterPx: 12,
}

// 版框沿用宿主给 `[data-chat-turn]` 的定位：内容列居中，版框就是列宽的纸页。
// 工具行外壳有时被宿主拉满整条会话栏（`[data-tool]` 的卡片容器），
// `left: -12px` 会落在版框左侧的留白里，和书脊打架。
// 让行容器收回内容列，竖线就固定在列左侧的留白里：
//   `[data-chat-turn]` 的可视宽度 = `--dsh-chat-content-width`。
// 两端收口用宿主自己的列宽变量；取不到时 `100%` 兜底。
const ROW = 'body [data-chat-turn] :where([data-tool], [data-program-call], [data-variant="others"], [data-team-command], [data-variant="think"])[data-state]'
const THINK = 'body [data-chat-turn] [data-variant="think"][data-state]'

export function toolrowCss() {
  return /* css */ `
/* ---- 工具行：页边竖线 -----------------------------------------------------
   竖线挂在行的左侧留白里。行折叠时只有一行高，展开后自然随内容变长，
   「展开时竖线拉长」不需要任何脚本。 */
${ROW} {
  width: min(100%, var(--dsh-chat-content-width, 748px));
  margin-inline: auto;
  position: relative;
  --cinnabar-tick: color-mix(in srgb, var(--dsw-alias-label-secondary) 30%, transparent);
}
${ROW}::before {
  content: "";
  position: absolute;
  left: -${TOOLROW.gutterPx}px;
  top: 3px;
  bottom: 3px;
  width: ${TOOLROW.tickPx}px;
  border-radius: 1px;
  background: var(--cinnabar-tick);
  pointer-events: none;
}
${ROW}:hover::before,
${ROW}[data-state="ok"]:has([data-open])::before {
  --cinnabar-tick: color-mix(in srgb, var(--dsw-alias-label-secondary) 55%, transparent);
}
${ROW}[data-state="preparing"],
${ROW}[data-state="running"] {
  --cinnabar-tick: color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, transparent);
}
${ROW}[data-state="stopped"] {
  --cinnabar-tick: color-mix(in srgb, var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary)) 45%, transparent);
}
${ROW}[data-state="error"] {
  --cinnabar-tick: var(--dsw-alias-state-business-primary);
}
${ROW}[data-state="error"] [data-disclosure-header] svg {
  color: var(--dsw-alias-state-business-primary);
}

/* ---- 思考块：草稿批注 -----------------------------------------------------
   同一条竖线改画成虚线（点画而非连笔），标题与正文换衬线斜体。 */
${THINK}::before {
  background: repeating-linear-gradient(
    to bottom,
    var(--cinnabar-tick) 0 4px,
    transparent 4px 7px
  );
}
${THINK} [data-disclosure-row] {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-style: italic;
}
${THINK}[data-expanded] [data-open] > :not([data-disclosure-header]) {
  margin: 2px 0 6px;
  padding: 6px 12px 8px;
  border-radius: 0 6px 6px 0;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent);
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-style: italic;
  color: var(--dsw-alias-label-secondary);
}

@media (forced-colors: active) {
  ${ROW}::before { background: CanvasText; }
}
`
}
