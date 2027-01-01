# 朱砂（dsh-theme-cinnabar）演进路线图与详细开发计划

更新于 2027-01-01。基线版本：`v0.19.3`（已验证宿主：DSH `0.4.0-rc.2` 桌面端 `app.asar`）。
此前的历史发布安排、0.16 验收记录、侧栏选中态与输入框边界对照已归档于 [docs/roadmap-archive.md](roadmap-archive.md)。

本文件作为后续迭代的**唯一执行清单**：每完成一项，即回写勾选状态与实测结果，避免长上下文或跨会话开发时遗忘设计决策与边界约束。

---

## 演进底线（任何阶段不可违背）

1. **阅读优先，数学门禁不可绕过**：新增任何颜色、底色基底、玻璃配方或工作台表面，必须进入自动化对比度门禁，不接受“肉眼看起来还行”。
2. **开箱即最佳，复杂性渐进披露**：默认安装即是最克制好看的形态；高级定制（基底切换、浅深独立配色、自定义色相、工作区绑定）统一收在预设之后或二级区域。
3. **只绑稳定契约，不向哈希类名妥协**：仅依赖宿主确定性 `data-*` 属性、ARIA 状态与插槽，并在 [tools/host-contract.mjs](../tools/host-contract.mjs) 登记契约；缺少稳定钩子的区域宁缺毋滥。
4. **退场与无障碍对称**：所有视觉增强必须同时具备 `prefers-reduced-motion`、`prefers-reduced-transparency`、`forced-colors` 退路，关闭开关或卸载插件时 100% 干净回收。
5. **真机与离线双闭环**：每次改动必须通过本地 `npm run verify`（基线指向桌面端 `app.asar`）；视觉与交互改动补跑 `npm run regression`，涉及真实 DOM 的阶段性收口补跑 `node tools/live-check.mjs`（带调试端口重启客户端前先征得确认）。

---

## 当前基线快照（2027-01-01）

| 维度 | 现状 |
|---|---|
| 配色与门禁 | 189 个 token + 8 个非颜色声明，4 套点缀色（朱砂 / 靛青 / 竹青 / 松烟）× 2 浅（宣纸 / 素笺）× 2 深（暖墨 / 玄墨）= **16/16 正交矩阵 PASS**，82/82 组配对 PASS + APCA-W3 `0.0.98G-4g` 双轨审计 |
| 离线校验 | 门禁 126/126、运行时冒烟 90/90、宿主契约 21/21、核心回归 4/4（含像素差分）、点缀色/玻璃回归 12/12、60 轮流式 RecalcStyle +15.4ms（标准）/ +15.52ms（晶透） |
| 真机验收 | DSH `0.4.0-rc.2` 浅色（DPR 1.75，port 9333）**`live-check` 14/14 通过**（正文 18.29:1、代码 18.01:1，含 Diff token / PNG 纸纹 / 2 书口闭合 / 印章 / 侧栏目录）；同日深色 `12/12` 通过（正文 14.55:1）；详见 [docs/limitations.md](limitations.md#已验证宿主版本) |
| 上游巡检 | `.github/workflows/host-drift.yml` 每日巡检 4 个频道，自动输出 Token Diff 并按频道去重创建/更新/关闭 `host-drift` GitHub Issue |
| 历史遗留观测项 | 含嵌套元素的专用阅读验收会话（`live-check --reading`）与 Windows 高对比/实机缩放复核仍保留为真机验收常备项 |

---

## 总览：按紧迫性划分的四阶段路线

| 阶段 | 目标版本 | 核心定位 | 紧迫性依据 |
|---|---|---|---|
| **P0 · 止血与基线对齐** | `0.19.4` | 解决发版阻塞、修复已上线视觉/预览/文档漂移、清理 CI Hack | 2027-01 npm token 限制已到节点；多点缀色撞色与预览页漂移正在线上生效 |
| **P1 · 体验质变与性能护城河** | `0.20.0` | 纸纹静态化、分层样式与全切换淡入、浅深独立偏好/预设/快捷键、性能基准、APCA 双轨审计 | 决定长会话日常流畅度与高频交互手感，直接提升留存与口碑 |
| **P2 · DSH 0.4+ 全工作台与高阶个性化** | `0.21.0`–`0.22.0` | 覆盖 Diff/Plan/Subagent/Terminal 工作台、纸墨基底正交轴、工作区感知点缀色、三语化与客户端实时调色 | 把主题从“聊天栏皮肤”升级为“完整 Agent IDE 视觉系统” |
| **P3 · `v1.0.0` 正式毕业与平台生态** | `1.0.0`+ | 面向 DSH 0.4 正式版收口、在线调色工坊、抽离 `dsh-theme-kit`、反哺 DSH 上游标准 | 完成长期护城河与社区影响力跃迁 |

---

## 阶段 P0 · 止血与基线对齐（目标：`0.19.4`）

### [x] P0-1 · npm 发布迁移至 OIDC Trusted Publishing 与自动发版流水线
- **完成记录（2027-01-01）**：已新增 [`.github/workflows/release.yml`](../.github/workflows/release.yml)（Node 24、`id-token: write`、`npm publish --provenance --access public`、自动提取 CHANGELOG 发 GitHub Release）并更新 [docs/release.md](release.md) 的 npmjs.com 一次性绑定步骤。
- **紧迫性**：最高。[docs/release.md](release.md#npm-发布凭据2027-年-1-月起要改) 记录 npm 自 2027 年 1 月起限制 bypass-2FA token 直发，不迁移会阻塞后续所有版本发布。
- **涉及文件**：新增 `.github/workflows/release.yml`、更新 [docs/release.md](release.md)。
- **详细设计**：
  1. 触发条件：推送 `v*` tag（如 `v0.19.4`）或支持 `workflow_dispatch` 预演（dry-run）。
  2. 发布前自动守门：校验 tag 与 `package.json` 版本一致 → 运行 `tools/syntax.mjs`、`tools/smoke.mjs`、`check.mjs`（CI 模式）→ 核验 `npm pack --dry-run` 清单。
  3. 声明 `permissions: { contents: write, id-token: write }`，执行 `npm publish --provenance --access public` 走 npm OIDC Trusted Publishing。
  4. 自动提取 [CHANGELOG.md](../CHANGELOG.md) 对应版本章节创建 GitHub Release，并联动触发 Pages 更新。
  5. 在 [docs/release.md](release.md) 补齐 npmjs.com 侧绑定仓库/workflow 的一次性配置步骤与回滚命令。
- **验收标准**：workflow 语法与权限配置无误；dry-run 校验通过；文档步骤可直接照做。

### [x] P0-2 · 修复多点缀色语法色相撞车与遗漏冷色 token
- **完成记录（2027-01-01）**：已在 `tools/palette.mjs` 加入 `hueDistance` / `resolveSyntaxRoles`（靛青最小色相距 36.7°、竹青 42.9°、朱砂 24.5° 保持原值），扩充 `SEMANTIC_HUES` 覆盖 `--dsw-alias-menu-group-header-fill`、`--dsw-alias-bg-mask-drop` 与矿石色系 `chart-*`/`hovercard-state-done`（183 token / 74 组全 PASS），并在 `tools/checks/03-report.mjs` 新增色相排斥门禁。
- **紧迫性**：高。0.19.0 开放 4 套点缀色后，`indigo`（248°）与 `--shiki-token-constant`（250°）、`pine`（158°）与 `--shiki-token-string`（150°）存在明显同色相撞车；且实测 `0.4.0-rc.2` `app.asar` 仍有若干字面量冷灰/高饱和色未融入宣纸/暖墨。
- **涉及文件**：[tools/palette.mjs](../tools/palette.mjs)、[tools/tokens.json](../tools/tokens.json)、[tools/report.json](../tools/report.json)、[tools/checks/01-tokens.mjs](../tools/checks/01-tokens.mjs)（或新增检查项）、[docs/development.md](development.md)。
- **详细设计**：
  1. **语法色相排斥（Hue Repulsion）**：在 `palette.mjs` 的 `generate(accent)` 中，计算每个 Shiki 与 JSON 树角色色相与当前 `accent.hue` 的环形角距；当非 link 角色（如 `constant`/`keyword`/`string`）与当前点缀色夹角 `< 24°` 时，自动移至预定义安全替代色相槽位，再经 `recolourPair` 过 4.5:1 门禁。
  2. **清理遗漏冷色语义 token**：
     - `--dsw-alias-menu-group-header-fill`（原生 `#f8f9faf0` / `#303136f0`）改为暖纸/暖墨半透底色（不碰 `--dsw-menu-surface-fill` 与 `--dsw-menu-backdrop-filter`）；
     - `--dsw-alias-bg-mask-drop`（深色原生 `#272730b3` 偏冷蓝灰）重映射到暖墨遮罩；
     - `--dsw-alias-chart-messages`、`--dsw-alias-chart-tools`、`--dsw-alias-hovercard-state-done` 收拢到暖韵矿石色盘（降低刺眼荧光感，保持图例间明显色相分离）。
  3. **补门禁**：在 `tools/checks/` 新增“4 套点缀色均无 Shiki/JSON 树色相冲突”断言，并同步更新 `check-count`。
- **验收标准**：`npm run verify` 全绿；4 套点缀色全部 0 门禁失败、0 语法色相冲突；菜单雾面与现有 72 组配对无任何退化。

### [x] P0-3 · 修复 `tools/preview.mjs` 漂移并补齐 DSH 0.4 新层预览
- **完成记录（2027-01-01）**：已接入 `toolrowCss()` 与 `workbenchCss()`，修复 `#workbench[data-no-glass]` 同时复位 `::before` 与 `::after`（覆盖接管卡与输入框），在示例会话补齐思考块、工具行、程序调用行、Dockkit 页签书签与审批接管卡，并在 `tools/checks/19-preview.mjs` 新增同步防漂移检查。
- **紧迫性**：高。0.19.3 将液态玻璃迁到 `::before`、透镜环迁到 `::after`，但 `tools/preview.mjs` 中 `#workbench[data-no-glass]` 仅隐藏了 `::before`，且预览页未接入 0.18–0.19 新增的 `toolrowCss()`、`workbenchCss()` 与扩展表面玻璃展示。
- **涉及文件**：[tools/preview.mjs](../tools/preview.mjs)、`preview.html`、[tools/checks/19-preview.mjs](../tools/checks/19-preview.mjs)。
- **详细设计**：
  1. 将 `toolrowCss()` 与 `workbenchCss()` 接入 `workbenchCinnabarCss`，保持与 `lib/client.js` 逐层一致。
  2. 修复 `#workbench[data-no-glass]` 规则，同步隐藏并清除 `::before` 玻璃层与 `::after` 透镜环。
  3. 在交互工作台示例会话中补齐：折叠/展开工具行（含 `running`/`ok`/`error`）、思考块草稿批注、右侧迷你 Dockkit 页签栏、审批/提问接管卡片，使三档玻璃（关闭 / 润泽 / 晶透）和四套点缀色的变化在在线预览页一目了然。
  4. 在 `tools/checks/19-preview.mjs` 增加断言，检查 `preview.mjs` 引入的样式层与 `build-client.mjs` 同步，杜绝再次漏接。
- **验收标准**：`npm run verify` 全绿；本地打开或无头渲染 `preview.html` 检查 4 点缀色 × 3 玻璃档 × 浅/深切换无残影、无控制台报错。

### [x] P0-4 · 文档事实源同步清理（消灭过时数字与旧架构描述）
- **完成记录（2027-01-01）**：已同步 [docs/design.md](design.md)、[docs/development.md](development.md)、[docs/install.md](install.md) 至 183 token / 74 配对 / 112 门禁 / 64 冒烟、`#f07461`、`::before`/`::after` 玻璃方案与 `ctx.uiSession.sessionStatus` 直连架构。
- **紧迫性**：中高。当前 [docs/design.md](design.md)、[docs/development.md](development.md)、[docs/install.md](install.md) 仍有多处停留在 0.16/0.17 的旧信息（`168 个 token`、`58 组配对`、`44 项冒烟`、深色链接 `#db6150`、`sidebar.footer.action` 渲染 `null` 借道等）。
- **涉及文件**：[docs/design.md](design.md)、[docs/development.md](development.md)、[docs/install.md](install.md)、[docs/limitations.md](limitations.md)。
- **详细设计**：
  1. 全面同步 `design.md` 至 0.19.x 实际状态：181+ token、72+ 配对、4 套墨韵点缀色、三档多表面液态玻璃（`::before`/`::after` 方案）、`ctx.uiSession.sessionStatus` 直连（含完成未读/失败）、工具行与思考块、右侧 Dockkit 书签线、插件专属配置页与 `ctx.locale` 中英文。
  2. 修正 `install.md` 控制台验收示例中的旧色值 `#db6150` → `#f07461` 及同步自检命令。
  3. 清理 `development.md` 中残留的 `0.3.0-rc.1`、`168 个 token`、`44 项运行时断言` 等静态手抄数字，改由标记或指向 `report.json`。
- **验收标准**：文档描述与 `src/client.js`、`tools/report.json` 逐条一致，`npm run verify` 全绿。

### [x] P0-5 · CI 离线门禁去 Hack 化（支持 `--baseline-mode=npm-ci`）
- **完成记录（2027-01-01）**：已在 `tools/checks/context.mjs` 与 `03-report.mjs` 新增显式 `--baseline-mode=npm-ci` 参数，[`.github/workflows/verify.yml`](../.github/workflows/verify.yml) 改为要求退出码 `0` 全绿通过。
- **紧迫性**：中。[.github/workflows/verify.yml](../.github/workflows/verify.yml) 目前靠“允许恰好失败 1 项来源断言”放行，一旦增加新检查或输出文案调整容易误报或遮盖问题。
- **涉及文件**：[tools/check.mjs](../tools/check.mjs)、[tools/checks/context.mjs](../tools/checks/context.mjs)、[tools/checks/03-report.mjs](../tools/checks/03-report.mjs)（及来源断言所在节）、[.github/workflows/verify.yml](../.github/workflows/verify.yml)、[docs/development.md](development.md)。
- **详细设计**：
  1. 本机默认模式保持严格不变：必须校验基线来自 `desktop app.asar` 且与 `report.json` 的 `baselineSource` 一致。
  2. 新增显式参数 `--baseline-mode=npm-ci`：仅允许 `DSH_UI_THEME_DIR` 指向与 `docs/limitations.md` 同版本的 npm 包，且继续执行全部 110+ 项产物、门禁、契约与新鲜度校验；来源检查项在 CI 模式下改为校验版本号一致并明确打印 `npm-ci verified @<version>`。
  3. 简化 `.github/workflows/verify.yml`，直接要求 `node tools/check.mjs --baseline-mode=npm-ci` 退出码为 `0`。
- **验收标准**：本机 `npm run verify` 依旧拒绝非 `app.asar` 来源；CI 模式全绿退出码 `0`。

---

## 阶段 P1 · 体验质变与性能护城河（目标：`0.20.0`）

### [x] P1-1 · 纸纹升级：SVG `feTurbulence` → 构建期烘焙无缝 PNG 噪点瓷砖
- **完成记录（2027-01-01）**：已改用 `tools/png.mjs` 在构建期按固定种子生成浅/深两张 128×128 双八度无缝 PNG 噪点瓷砖（合计 13,478 bytes，`< 16 KB`），均值亮度对称平衡；同步更新 `tools/checks/14-paper.mjs`、`tools/live-check.mjs`、`docs/design.md` 与 `docs/install.md`。
- **价值**：消除高 DPI 长会话滚动时 Chromium 对内联 SVG `feTurbulence` 滤镜的光栅化负担，同时保持 0 外部请求与 100% 离线确定性。
- **涉及文件**：[tools/paper.mjs](../tools/paper.mjs)、[tools/png.mjs](../tools/png.mjs)、[tools/checks/14-paper.mjs](../tools/checks/14-paper.mjs)、[tools/live-check.mjs](../tools/live-check.mjs)、[docs/design.md](design.md)。
- **详细设计**：
  1. 基于固定种子的确定性二维周期噪声（seamless tileable noise），用仓库已有零依赖 PNG 编码器 [tools/png.mjs](../tools/png.mjs) 在构建期烘焙浅色 / 深色两张 128×128（或 160×160）无损灰度透明噪点图，编码为 `data:image/png;base64,...`。
  2. 通过亮度统计校准，使浅/深两张噪点在页面上的实测亮度波动保持在当前约 8–10 级范围，确保视觉细腻度不退步、不压字、不触发色彩偏移。
  3. 更新 `14-paper.mjs`（校验仍为内联 `data:` URI、体积上限与确定性输出）与 `live-check.mjs`（校验 `url("data:image/png;base64,`）。
- **验收标准**：`npm run verify` 全绿；`regression` 对比观感持平或更干净；包体积增量 `< 15 KB`；长对话滚动性能提升。

### [x] P1-2 · CSS 注入分层化 + 全切换 View Transition 交叉淡入
- **完成记录（2027-01-01）**：单张 `<style>` 挂载后永不重写 `textContent`，全部可选层（点缀色 / 纸纹 / 回合版框 / 三档液态玻璃）通过 `body` 上的 `data-cinnabar-*` 属性切换，关闭或卸载时精准清理；`setEnabled` / `setAccent` / `setLayer` / `applyPreset` 均接入 `withThemeFade`（View Transitions + `data-dsh-vt-freeze` + `prefers-reduced-motion` 守卫）。
- **价值**：消除当前切点缀色/玻璃/纸纹/版框时整段重写 `style.textContent` 的全表重解析和视觉硬跳。
- **涉及文件**：[src/client.js](../src/client.js)、[tools/motion.mjs](../tools/motion.mjs)、[tools/glass.mjs](../tools/glass.mjs)、[tools/round.mjs](../tools/round.mjs)、[tools/paper.mjs](../tools/paper.mjs)、[tools/smoke.mjs](../tools/smoke.mjs)、[tools/checks/17-wiring.mjs](../tools/checks/17-wiring.mjs)。
- **详细设计**：
  1. 将可选装饰层开关收敛到 `body` 数据属性（如 `data-cinnabar-glass="off|standard|crystal"`、`data-cinnabar-paper="off"`、`data-cinnabar-round="off"`），卸载或关闭主题时同步清理属性，静态样式表仅挂载一次，切开关不再重写 40+ KB CSS。
  2. 将 `setAccent`、`setEnabled`、`setLayer("glass", ...)`、`setLayer("round", ...)` 统一接入 `withThemeFade`（沿用 `startViewTransition` + `data-dsh-vt-freeze` + `prefers-reduced-motion` 守卫）。
- **验收标准**：`smoke.mjs` 新增属性清理、过渡触发与无泄漏用例；真机切换点缀色、三档玻璃与总开关均无闪烁。

### [x] P1-3 · 浅/深独立偏好 + 场景预设（Presets）+ 宿主快捷键接入
- **完成记录（2027-01-01）**：新增「文房标准 / 纯粹阅读 / 晶透光影」三套一键预设、可选「浅深独立配色」开关（随 `theme/change` 自动恢复各色系点缀色与玻璃档位），并以可选 `ctx.inject(['shortcuts'])` 注册 4 条无默认热键冲突的命令（`cinnabar.toggle` / `cycleAccent` / `cycleGlass` / `toggleRound`），已补齐双语词典、宿主契约与 9 项运行时冒烟断言。
- **价值**：满足“日间宣纸朱砂润泽 / 夜间暖墨松烟晶透”的真实使用习惯，收束设置项认知负担，并提供免进设置页的快速切换。
- **涉及文件**：[src/client.js](../src/client.js)、[tools/smoke.mjs](../tools/smoke.mjs)、[tools/checks/17-wiring.mjs](../tools/checks/17-wiring.mjs)、[docs/install.md](install.md)。
- **详细设计**：
  1. **场景预设**：设置卡片增加 3 个轻量一键预设（「文房标准」「纯粹阅读」「晶透暗房」），一键设置点缀色/玻璃/纸纹/版框组合，下方单选项仍可随时微调。
  2. **浅深解耦模式**：新增可选开关“浅色与深色分别记住点缀色与玻璃”（默认关，完全兼容现有存储键）；开启后随 `theme/change` 自动按当前实际色系恢复对应点缀色与玻璃档位。
  3. **快捷键接入**：调研 DSH 0.4 `ctx.shortcuts`（`dsh-client-shortcuts`）公开注册签名，以可选 `ctx.inject(['shortcuts'], ...)` 接入常用快捷动作（如循环点缀色、循环液态玻璃、开关回合版框）；服务不可用时静默跳过，卸载时精准反注册。
- **验收标准**：`smoke.mjs` 全覆盖预设、浅深独立存储、快捷键注册与反注册及中英文文案。

### [x] P1-4 · 长会话渲染性能基准（`tools/bench-perf.mjs`）+ 像素级回归扩充
- **完成记录（2027-01-01）**：
  - `tools/png.mjs` 新增零依赖 `decodePng` 与 `diffPng`（朱砂红差分热力图）；
  - `tools/regression.mjs` 新增 `--accents`（12/12 通过：4 点缀色 × 浅深 + 关闭/晶透 × 浅深）与 `--compare` 像素差分（`--core --compare` 4/4，diff 0.00%）；
  - 新增 `npm run bench`（`tools/bench-perf.mjs`），60 轮深色实测定位并修复流式 `RecalcStyleDuration` 瓶颈：
    - `tools/round.mjs` 将兄弟 `:has(+ ...)` / `:nth-last-child(1 of ...)` 拆分为仅限静态离线渲染器的 `roundFallbackCss()`，线上 `roundCss()` 改用 `[data-cinnabar-round-end]` / `:not([data-cinnabar-round-empty])` 属性选择器，由 `src/client.js` 的 `applyRoundFrames()` 通过非子树 `MutationObserver({ childList: true })` 维护（流式吐字期间 0 次触发）；
    - 60 轮深色基准（`npm run bench -- --turns 60`）实测：`stock +2.31ms`、`cinnabar-standard +15.4ms`（由 `+581.96ms` 降至 `+15.4ms`，**37.8× 提速**，toggle `7.77ms`）、`cinnabar-crystal +15.52ms`（由 `+585.45ms` 降至 `+15.52ms`，**37.7× 提速**，toggle `7.04ms`）；`regression -- --core` 4/4 与 `--accents` 12/12 全过。
- **价值**：让“流畅不掉帧”和“像素变化可量化”成为工程硬指标。
- **涉及文件**：新增 `tools/bench-perf.mjs`、扩展 [tools/regression.mjs](../tools/regression.mjs)、[package.json](../package.json)、[docs/development.md](development.md)。
- **详细设计**：
  1. `bench-perf.mjs`：在独立无头 Chromium 中构造 100 轮长会话样本（含代码块、表格、工具行、思考块）并同时打开会话面板/接管卡片，通过 CDP 测量：原生 DSH vs 朱砂（润泽）vs 朱砂（晶透）的 **Style Recalc 耗时、流式追加 60 帧 P95 耗时、滚屏帧率与合成层数**，输出 JSON + 对比摘要。
  2. `regression.mjs` 扩充：除基础浅/深矩阵外，新增 `--accents`（覆盖 4 点缀色 × 3 玻璃档 × 设置弹窗/接管卡片/悬浮窗样本）选项；在 `--compare` 报告中结合 [tools/png.mjs](../tools/png.mjs) 生成像素差分高亮图与变更像素占比。
- **验收标准**：`npm run bench` 与 `npm run regression -- --core`、`--accents` 稳定运行并产出可检视报告。

### [x] P1-5 · APCA（WCAG 3 感知对比度）双轨审计
- **完成记录（2027-01-01）**：已在 `tools/color.mjs` 实现 APCA-W3 `0.0.98G-4g` 纯函数 `apcaContrast`，同步写入 `report.json`（74 配对 + 18 Shiki + 12 阅读面着色行）并展示于 `preview.html`；`tools/checks/03-report.mjs` 校验 4 组官方参考色对精度（115/115 通过）。首批观测发现：最弱文本 APCA 为浅色浮卡辅助 `Lc -43.62`（WCAG 4.97:1）、深色链接/业务色 `Lc -45.62`（WCAG 5.70:1），为后续深色强调色微调提供量化依据。
- **价值**：弥补 WCAG 2.1 在深色模式与暖红/暗墨灰上与人眼感知不一致的短板。
- **涉及文件**：[tools/color.mjs](../tools/color.mjs)、[tools/palette.mjs](../tools/palette.mjs)、[tools/report.json](../tools/report.json)、[tools/preview.mjs](../tools/preview.mjs)。
- **详细设计**：
  1. 在 `color.mjs` 中实现标准 APCA-W3（`0.0.98G-4g`）`apcaContrast(fg, bg, backdrop)` 纯函数（含单测/自检基准用例）。
  2. 在 `palette.mjs` 为全部 72+ 配对、Shiki 9 色、阅读面着色面与 4 套点缀色记录 `apcaLc` 值，写入 `report.json` 并在 CLI 打印最弱 APCA 项。
  3. 第一阶段作为观测审计展示在 `preview.html` 对比度表；收集真机与实测数据后再评估是否设为二级硬门禁。
- **验收标准**：APCA 算法通过官方参考色对校验，`report.json` 与 `preview.html` 同步展示双轨指标。

---

## 阶段 P2 · DSH 0.4+ 全工作台纵深与高阶个性化（目标：`0.21.0`–`0.22.0`）

### [x] P2-1 · 全工作台深度主题化（Diff / 计划卡 / 子代理 / 终端）
- **完成记录（2027-01-01）**：
  - `tools/palette.mjs` 纳入 6 个文件 Diff token（`--dsw-alias-file-diff-added-{bg,gutter,marker}` / `deleted-{bg,gutter,marker}`）并补齐 4 组对比度配对（增删行正文 ≥ 7.0:1、行号 ≥ 4.5:1），4 套点缀色均 82/82 PASS（共 189 token）；
  - `tools/workbench.mjs` 扩充 13 条零几何改动规则覆盖 `[data-diff-hunk-header]`、`[data-changed-files]`、`[data-plan-card]`、`[data-subagent-panel]`、`[data-team-task-details]`（均附 `forced-colors` 退路）；
  - `tools/host-contract.mjs` 新增 3 组宿主契约（17 → 20），`tools/preview.mjs` 补齐 Diff 对比原生示例与计划卡预览，`tools/live-check.mjs` 新增文件 Diff token 探针；
  - 集成终端审计结果已记录于 [docs/limitations.md](limitations.md)：`TerminalTheme` 自动继承背景/前景 token，未暴露 16 色 ANSI 接口，不侵入式 monkey-patch。
- **背景**：已从 DSH `0.4.0-rc.2` `app.asar` 确认以下真实 token 与稳定 `data-*` 钩子：
  - Diff（`dsh-client-ui-deliverables`）：`--dsw-alias-file-diff-added-{bg,gutter,marker}`、`--dsw-alias-file-diff-deleted-{bg,gutter,marker}`、`[data-diff-code]`、`[data-diff-hunk-header]`、`[data-changed-files]`；
  - 计划与编排（`dsh-client-ui-plan` / `dsh-client-ui-subagent` / `dsh-client-ui-agent-team`）：`[data-plan-card]`、`[data-plan-preview]`、`[data-subagent-panel]`、`[data-team-task-details]`；
  - 右侧工作台与终端（`dsh-client-ui-sidebar-right` / `dsh-client-ui-sidebar-terminal`）：`[data-sidebar-right-panel]`、`--dsw-specific-sidebar-right-flash` 等。
- **涉及文件**：[tools/palette.mjs](../tools/palette.mjs)、[tools/workbench.mjs](../tools/workbench.mjs)、[tools/host-contract.mjs](../tools/host-contract.mjs)、[tools/checks/21-workbench.mjs](../tools/checks/21-workbench.mjs)、[tools/live-check.mjs](../tools/live-check.mjs)。
- **详细设计**：
  1. 将 6 个文件 Diff token 纳入 `palette.mjs`，按宣纸/暖墨底色重解增删底色、行号沟槽与标记色，并新增 Diff 前景/背景对比度配对门禁。
  2. 为 `plan-card`、`changed-files`、`subagent-panel` 设计克制的页边批注/纸页层次（严格不碰布局、不压迫工具信息密度）。
  3. 审计 `dsh-client-ui-sidebar-terminal` 的颜色接入机制，若支持 CSS 变量或主题配置，为集成终端提供暖墨/宣纸友好 ANSI 调色板。
  4. 全部新依赖钩子登记进 `host-contract.mjs` 与 `live-check.mjs`。
- **验收标准**：`npm run verify` + `host:drift` + 回归矩阵与桌面端真机核验全过。

### [x] P2-2 · 底色/纸质正交轴（宣纸 / 素笺 / 暖墨 / 玄墨）
- **完成记录（2027-01-01）**：
  - `tools/palette.mjs` 导出 `SURFACES`（浅：`xuan` `#faf7f2` / `sujian` `#fdfcf9` Δ39；深：`warm` `#23201c` / `obsidian` `#181614` Δ57），并自动求解/校验全部 **4 × 2 × 2 = 16** 组正交组合（WCAG 2.1 + 阅读面 + 动效 + 高对比 + 暗阶间隔 ≥ 0.025：`warm` min `0.029`、`obsidian` min `0.030`），**16/16 PASS**；
  - `tools/build-client.mjs` 按增量 delta 打包并自动去重相同的内联 PNG 纸纹瓷砖（省去 ~13.5 KB 重复字节），排除点缀色变量以避免与 `data-cinnabar-accent` 冲突；
  - `src/client.js` 新增 `data-cinnabar-surface-light` / `data-cinnabar-surface-dark`、持久化存储键、双语「纸墨基底」设置行及 View Transition 切换；`tools/checks/04-surface.mjs` 与 `tools/smoke.mjs` 补齐 3 项门禁与 4 项冒烟（**122/122** + **79/79**）。
- **涉及文件**：[tools/palette.mjs](../tools/palette.mjs)、[tools/build-client.mjs](../tools/build-client.mjs)、[src/client.js](../src/client.js)、[tools/checks/04-surface.mjs](../tools/checks/04-surface.mjs)。
- **详细设计**：
  1. 抽象 `SURFACES` 预设：浅色提供「宣纸 `#faf7f2`（默认）」「素笺（低彩度高洁暖白）」；深色提供「暖墨 `#23201c`（默认）」「玄墨（更深 OLED 低发光暗墨）」。
  2. 每套基底与现有 4 套点缀色正交求解，全组合通过 WCAG 2.1 + APCA 审计与暗面层级间隔（`>= 0.025 L`）门禁。
  3. 客户端按基底 delta 增量打包，控制 bundle 体积增幅。
- **验收标准**：全组合门禁 0 失败，暗墨层级不糊成一片，设置页交互简洁无冗余。

### [x] P2-3 · Workspace 感知点缀色（多项目防误操作）
- **完成记录（2027-01-01）**：
  - `src/client.js` 订阅 `ctx.sessions.list`（识别 `retainedBy.mainView > 0` 并回溯子代理父会话）与可选 `ctx.inject(["workspaces"])`，支持为当前工作区绑定专属点缀色（`dsh-theme-cinnabar:workspace-accents`），切换会话时自动通过 View Transition 过渡，无绑定回归全局，无 `workspaces` 服务时按 `session.cwd` 兜底；
  - `tools/host-contract.mjs` 新增 `workspace sessions` 契约（20 → **21**），`tools/checks/17-wiring.mjs` 与 `tools/smoke.mjs` 补齐 1 项接线检查与 4 项运行时冒烟（**123/123** + **83/83**）。
- **涉及文件**：[src/client.js](../src/client.js)、[tools/smoke.mjs](../tools/smoke.mjs)、[docs/design.md](design.md)。
- **详细设计**：
  1. 调研 DSH 0.4 会话/工作区服务中当前活跃会话与 workspaceId 的只读订阅方式（异常隔离、无服务时自动降级）。
  2. 允许用户为当前工作区指定专属点缀色（例如生产项目=朱砂、实验项目=竹青、文档项目=靛青），切换会话时自动通过 View Transition 切换点缀色，无绑定时回到全局点缀色。
- **验收标准**：冒烟覆盖多工作区切换、删除绑定、宿主无此服务时的静默退化。

### [x] P2-4 · 国际化深化（中 / 英 / 日 + 印章语境 + 双语在线预览）
- **完成记录（2027-01-01）**：
  - 新增 [locale/ja.json](../locale/ja.json) 与客户端 `MESSAGES.ja`，在 `tools/checks/17-wiring.mjs` 加入 `zh/en/ja` 三语元数据与键集合 100% 一致性校验；
  - `tools/stamp.mjs` 与 `src/client.js` 新增可选「缩印（ERR/CUT）」（`data-cinnabar-stamp="latin"`，`dsh-theme-cinnabar:stamp`），默认仍为汉字印（`误`/`断`）；
  - `tools/preview.mjs` 新增顶栏中/英切换、SVG 色觉障碍模拟（绿色弱 / 红色弱 / 蓝黄色弱）、基于 `report.access` 的高对比模拟与印章实时切换；补齐门禁与冒烟（**125/125** + **86/86**）。
- **涉及文件**：[src/client.js](../src/client.js)、`locale/ja.json`、[tools/stamp.mjs](../tools/stamp.mjs)、[tools/preview.mjs](../tools/preview.mjs)、[tools/smoke.mjs](../tools/smoke.mjs)。
- **详细设计**：
  1. 增加 `ja`（日语）词典与包元数据本地化。
  2. 状态印章支持「汉字印（误/断，默认）」与「本地化缩印（英文 `ERR`/`CUT`）」切换或自动适配选项。
  3. 在线预览页 `preview.html` 支持中/英一键切换，并增加**色觉障碍模拟（红绿/蓝黄）**与**高对比度模拟**演示开关。
- **验收标准**：三语冒烟全过，`preview.html` 双语切换与模拟器正常工作。

### [x] P2-5 · 配置导入/导出与客户端自定义点缀色（BYO Accent）
- **完成记录（2027-01-01）**：
  - `src/client.js` 新增默认收起的「自定义与配方」折叠区（三语词典同步），内置精简 OKLCH 求解器 `solveCustomAccent()`，支持 `0°–355°` 自定义点缀色相并随浅/深基底实时重解强调色、选区、焦点光晕与高对比链接（切回预设或卸载精准回收 6 个内联变量）；
  - 新增 `exportRecipe()` / `importRecipe()` JSON 配方复制与导入（非法输入安全拒绝，不污染现有状态）；
  - `tools/smoke.mjs` 实测全部 **36 个色相角度（0°..350°）× 浅/深 = 72/72** 均过 `≥ 4.5:1`（链接/选区）与 `≥ 7.0:1`（高对比链接），总计 **125/125** 门禁 + **90/90** 冒烟。
- **涉及文件**：[src/client.js](../src/client.js)、（可选公共纯函数模块复用 OKLCH 求解）、[tools/smoke.mjs](../tools/smoke.mjs)。
- **详细设计**：
  1. 设置页底部提供紧凑的「复制配方 / 导入配方」能力（JSON 或短串），便于跨 profile / 换机迁移。
  2. 高级折叠区支持自定义点缀色相（0°–360°），客户端内置精简 OKLCH 求解器实时计算出浅/深两套符合 WCAG 下限的派生色（强调色、选区、引用边、高对比链接），确保用户怎么调都不会调出看不清的配色。
- **验收标准**：抽样 36 个色相角度（每 10° 一档）自动校验全部通过 4.5:1+ 链接与选区门禁。

### [x] P2-6 · 宿主漂移工作流升级为“自动 Diff + 自动建 Issue”
- **完成记录（2027-01-01）**：
  - `tools/host-drift.mjs` 扩展 `--json` 与 `--report-file <path>`，新增 `diffBaselineTokens()` 输出已发布 token 缺失、新增色阶 ramp、`Δramps`/`Δsemantic` 与未覆盖字面量 semantic token，以及可直接用作 Issue 正文的 Markdown 报告；
  - `.github/workflows/host-drift.yml` 增加 `issues: write` 与 `actions/github-script@v7` 去重同步步骤（按 `[host-drift] DSH <channel>` 复用或更新同一开放 Issue，无漂移时自动评论并关闭）；已完成离线 dry-run 验证。
- **涉及文件**：[.github/workflows/host-drift.yml](../.github/workflows/host-drift.yml)、[tools/host-drift.mjs](../tools/host-drift.mjs)。
- **详细设计**：
  1. 扩展 `tools/host-drift.mjs` 支持输出新旧版本 `design-platform.css` 的 token 增删改清单（不仅看 DOM 钩子）。
  2. 当检测到新 DSH 候选版本存在契约缺失或新增未覆盖 token 时，workflow 自动创建或更新带 `host-drift` 标签的去重 GitHub Issue，附上受影响包名、缺失钩子与新增 token 清单。
- **验收标准**：离线 dry-run 验证差异报告格式与 Issue 去重逻辑。

---

## 阶段 P3 · `v1.0.0` 正式毕业与平台生态跃迁（目标：`1.0.0`+）

### [ ] P3-1 · `v1.0.0` 正式版收口与跨平台验收
- **已完成离线准备（2027-01-01）**：
  - 精简 `package.json` `files`（移除 `src`、`docs`、`preview.html`），大幅降低 npm tarball 体积；
  - 新增 [docs/compatibility.md](compatibility.md)（1.x SemVer、13 个存储键、7 个 `body` 属性、13 个 `--cinnabar-*` 变量与 `v: 1` 配方 Schema 兼容承诺）；
  - 全面刷新 [README.md](../README.md) 与 [README.en.md](../README.en.md)（同步 189 token / 82 配对 / 16 矩阵 / 37.8× 提速 / Theme Playground）。
- **待外部条件达成后完成**：
  1. 对齐 DSH `0.4.0` 正式版（非 rc）完成全量门禁、回归与真机验收；
  2. 补齐 `web` profile、macOS（Retina / PingFang）与 Linux（Noto 字体回退 / 缩放）实测记录；
  3. 刷新商店展示图并正式 bump `v1.0.0` 发版。

### [x] P3-2 · 在线交互预览升级为“朱砂调色工坊（Theme Playground）”
- **完成记录（2027-01-01）**：在 [tools/preview.mjs](../tools/preview.mjs) 新增交互式调色工坊（`#playground`，中/英双语联动），支持实时调节**点缀色相（0°–355°）、纸温彩度、墨深明度与液态玻璃模糊半径**，内置纯 JS OKLCH 求解器与 APCA-W3 `0.0.98G-4g` 计算器实时刷新 4 项 WCAG + APCA 红黄绿灯效，并支持一键复制兼容 `importRecipe()` 的朱砂配方 JSON 与 CSS 自定义属性片段；[tools/checks/19-preview.mjs](../tools/checks/19-preview.mjs) 新增门禁守卫（**126/126**）。
- 让 GitHub Pages 支持访客实时调节纸温、墨深、点缀色相与玻璃参数，实时反馈 WCAG + APCA 对比度灯效，并支持一键导出朱砂配置码或自定义 CSS 片段。

### [x] P3-3 · 抽离通用主题引擎 `dsh-theme-kit` 与上游标准反哺
- **完成记录（2027-01-01）**：已完成 [docs/theme-kit.md](theme-kit.md)（8 个零依赖可复用模块抽离边界与推荐包结构，待 DSH 0.4 正式版定型后拆分）与 [docs/upstream-rfc.md](upstream-rfc.md)（4 项带实测证据的 DSH 上游 RFC 草案：桌面端 `client-hmr`、稳定 DOM 主题契约、终端 16 色 ANSI CSS 变量、剩余 13 个字面量 token 与持久化 KV API）。
- 将本仓库的 `asar` 基线读取、OKLCH 对比度求解器、WCAG/APCA 门禁框架、CDP 真机探针与无头回归矩阵抽象为独立可复用脚手架/套件，降低整个 DSH 社区高质量主题的开发门槛。
- 整理本仓库实测沉淀的宿主改进建议（桌面端 client HMR 修复、官方稳定 DOM 主题契约、剩余字面量色 token 化、插件持久化存储），以克制、带量化数据的 RFC/Issue 反哺 DSH 上游。

---

## 明确不做（长期边界）

- 不恢复整页背景图功能（与多层纸材和可读性存在根本冲突）；
- 不打包大型自定义字体文件（维持零打包、系统栈回落策略）；
- 不接管宿主自带的雾面菜单材质（`--dsw-menu-surface-fill` / `--dsw-menu-backdrop-filter`），不给浮层挂入场动画；
- 不把主题膨胀为与阅读/视觉无关的功能插件集合。
