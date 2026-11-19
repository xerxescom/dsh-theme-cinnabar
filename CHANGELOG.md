# 变更记录

版本号以 `package.json` 为准；每一版只写"使用者能感觉到的东西"和"升级时会踩的坑"。
设计推理不在这里，见 [docs/design.md](docs/design.md)。

## 0.14

- **门禁从 50 组扩到 58 组**：补上禁用态（`label-caption` on `bg-layer-1` / `input-major`）与
  焦点环（强调色 on 页面 / 输入框）。依据是宿主的 `:disabled` 与 `:focus-visible` 规则，
  不是猜的；四个值都进了 `palette.mjs` 的 `PAIRS`，每次重算。
- **背景图有了设置行**：设置 → 通用 →「朱砂 · 主题」里填地址即可，不用再往控制台贴全局变量。
  只接受 `http(s)` / `file` / `data:`，打字不重绘、点「应用」才生效，清除后回到纯色纸面。
  控制台全局量 `__CINNABAR_BACKGROUND__` 仍然优先，保留给临时调试。
- **真实 DOM 验证**：新增 `tools/live-check.mjs`，通过 CDP 连着跑着的客户端核对八件事，
  不再靠人工往控制台贴代码。
- **预览图不再会悄悄过期**：`render-preview.mjs` 写 `tools/preview.json`（tokens 与 png 的
  sha256），`check.mjs` 比对；改了调色板忘了重绘直接红。
- **升级时 token 改名有了线索**：`check.mjs` 发现 token 在上游消失时，会打印出前缀最接近的
  候选名，而不是只说"gone upstream"。
- **文档拆分**：README 只留总览，细节进 `docs/`；两个检查数量由文档标记反向核对，不再靠人肉同步。
- 无配色变化。token 仍是 165 个，深浅两套的实测比值与 0.13 一致。

## 0.13

- **系统适配**（`tools/access.mjs`）：`prefers-contrast: more` 时把四个文字角色与两条细边框
  按实际底色重解到更高下限（带 `!important`），`forced-colors: active` 时撤掉纸纹。
- 不新增 token。

## 0.12

- **滚动条与细节**（`tools/details.mjs`）：滚动条拇指悬停/拖拽变朱砂，任务清单勾选框用强调色，
  `kbd` 有了键帽。
- 只改颜色，**不重述滚动条几何**（宽度、圆角、`background-clip` 全部继承宿主）。

## 0.11

- **基线切到桌面端 `app.asar` 里的 rc.5**：token 从 149 增到 165（新增 Toast 动作、浮卡三层、
  卡片底色、图表色、轨迹强调等），门禁从 38 组扩到 50 组。
- 深色强调色从 `#db6150`（4.51:1，贴着下限）提到 `#f07461`（5.70:1），拿到余量。
- **纸纹与暖阴影**（`tools/paper.mjs`）：会话滚动区铺一层内联 SVG 噪点（背景图，不压字），
  宿主三档投影从黑色换成暖墨色（保留 0.5px 描边）。不新增 token。
- 纸纹先铺在消息行上，侧边留出一条矩形断层，本版改为铺满滚动区。

## 0.10

- **阅读面排版**（`tools/prose.mjs`）：标题下一道朱砂短线、引用块换纸色（深色收墨）、
  表格变账本（朱砂表头线 + 斑马行）、分隔线收成 64px 短墨、链接常态下划线、图片暖色纸影。
- 作用域是 `[data-chat-turn]`，只作用于消息正文，不碰设置、菜单、输入框。
- 不新增 token，不改字号阶梯（`--dsw-font-markdown-*` 不动）。

## 0.9

- **侧栏运行中会话**：行首一条 2px 朱砂竖条，随状态呼吸；`prefers-reduced-motion` 下只留竖条。
- 做法是客户端半侧订阅 `ctx.sessions.list`，把 `running` 抄到行的 `data-cinnabar-live` 上
  （会话行没有状态属性，`data-row-key` 是唯一稳定钩子）。
- 只做「运行中」，没做「等你回答」——原因见 [docs/limitations.md](docs/limitations.md)。

## 0.8

- **启动入场**：铺纸 → 官方鲸鱼标记浮出 → 雾化散开 → 揭幕，约 1.5s。
- 默认开启，设置行可关；系统开了「减少动效」时完全不播；只在页面加载时播一次。
- 标记路径取自 DSH 自己的 `welcome-brand.svg`（`tools/whale.mjs`），不是手绘近似。

## 0.6

- 浅色也有液态玻璃（宣纸玻璃）：45% 纸白 + 55% 白取 92%，模糊 22px。
- **开启背景图时浅色退回实心纸面**：背景图让输入框下的底不可控，而浅色的可读性前提是
  "不透明纸面"。

## 0.5

- **包名从 `inkstone` 改成 `cinnabar`**（bundle id、内部标识、软链同步）。配色与行为不变。
- 旧的 `localStorage` 开关（`dsh-theme-inkstone:enabled`）与 pre-0.4 的 `choice` 键在首次启动
  时迁移一次；背景图的旧全局名 `__INKSTONE_BACKGROUND__` 仍然认。
- 升级需要手工换依赖名与软链，见 [docs/install.md](docs/install.md) 的升级一节。

## 0.4 及更早

- 单层 `overrideTokens` 配色（暖墨中性阶 + 朱砂强调）、双模式液态玻璃、可选背景图与遮罩、
  设置行开关与浅色/深色 chip。
- 这些在地基上没再变过：配色永远是一层 token 覆盖，**不注册第三方主题 id**
  （第三方 id 会被 `ThemeRuntime.adopt()` 用持久化偏好覆盖回来，表现为"每次进来都要重新选"）。
