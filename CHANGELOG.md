# 变更记录

版本号以 `package.json` 为准；每一版只写"使用者能感觉到的东西"和"升级时会踩的坑"。
设计推理不在这里，见 [docs/design.md](docs/design.md)。

## 未发布

- **用户消息改成页边批注**：气泡的底、圆角、内边距全部撤掉，正文回到整栏宽，左侧一条 2px
  朱砂线、上面一行小字「你」。判定靠 `[data-message-bubble]` 这个属性，属性消失就静默回退成气泡。
  不新增 token，门禁新增三条（生成器一致 / 确实注入 / 不越出消息行）。**还没在真实客户端验证过**，
  见 [docs/limitations.md](docs/limitations.md)。
- **标题换衬线**（`tools/prose.mjs`）：只有 `h1`–`h6` 换衬线栈，字号、字重、行高、边距一个数
  都不动；正文、表格、代码块保持无衬线。不打包字体，缺字体回落到系统衬线，再缺就静默失效。
  理由见 [docs/design.md](docs/design.md#为什么只给标题换衬线)。
- **消息身份两版对比图**：`node tools/render-harness.mjs --options` 出 `tmp/harness/options-*.png`，
  甲（保留气泡）与乙（页边批注）并排，用来选型；候选写在 `tools/message-options.mjs`，不进插件。
- **`render-harness` 骨架补一条 Markdown 形状的消息**，标题、引用块、正文层次能在还原图里看到。
- 路线图：[docs/roadmap.md](docs/roadmap.md)。

## 0.15

- **「等你回答」有了自己的标记**（审批 / 计划确认 / 提问）：侧栏行**尾部**一条 4px 实心朱砂竖条，
  不呼吸；「运行中」仍是行首那条 2px 呼吸竖条。两者可以同时出现，不会互相覆盖。
  做法是往 `sidebar.footer.action` 注册一个渲染 `null` 的槽位组件，借它的 `useSessionStatus`
  去读状态——插件侧没有别的读取入口，细节见 [docs/design.md](docs/design.md#运行中与等你回答)。
- **浅色玻璃始终出场**：以前它只在"没有背景图"时生效，现在两套配色都只认深浅，
  门禁按纯黑算过最坏情况（次级文字 4.72:1），不需要再为此关掉材质。
- **门禁从 50 组扩到 58 组**：补上禁用态（`label-caption` on `bg-layer-1` / `input-major`）与
  焦点环（强调色 on 页面 / 输入框），依据是宿主的 `:disabled` 与 `:focus-visible` 规则。
- **真实 DOM 验证**：`tools/live-check.mjs` 通过 CDP 对着运行中的客户端核对关键状态，
  不再靠人工往控制台贴代码。
- **预览图不再会悄悄过期**：`tools/preview.json` 记录两个哈希，`check.mjs` 比对。
- **文档拆分**：README 只留总览，细节进 `docs/`；两个检查数量由文档标记反向核对。
- **客户端改成真实源文件**：浏览器半侧从"字符串数组拼装"搬到 `src/client.js`，构建只替换占位符。
  生成物逐字节不变（只有生成头的说明文字变了），但少一个逗号的报错现在指向真实行号。
- **新增两道卫生守卫**（`npm run hygiene`，接在 `verify` 首尾）：`lib/client.js` 必须能编译；
  全树必须都是 LF 行尾。两条都是这一轮真实踩到的坑。
- **新增渲染还原** `tools/render-harness.mjs`：用宿主真实 CSS + 骨架 DOM 在无头 Chrome 里出图，
  浅深各一张。两次背景图的错误判断都是它纠正的。
- **`live-check` 可以离线自检**：`node tools/live-check.mjs --check-only` 只编译探针源码，
  没连客户端也能发现探针里的语法错误。
- **移除了背景图功能**：它和宿主的多层纸材冲突——照片要么被不透明容器挡住看不见，要么为了让它透出来而拆掉宿主的层次；两种都试过，视觉上都收敛不到"精致"。现在把图片加载、压缩、遮罩、设置行里的选图/地址/滑杆全部删掉，旧存储键也不再读取。纸面回到纯色 + 纸纹。
- 无配色变化。token 仍是 165 个。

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
