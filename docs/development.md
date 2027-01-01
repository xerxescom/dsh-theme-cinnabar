# 开发、验证与调色

工具链、门禁、运行时冒烟与真实 DOM 验证。设计取舍见 [design.md](design.md)，
安装与切换见 [install.md](install.md)，与基线的差异见 [limitations.md](limitations.md)。

## 开发

```sh
node tools/syntax.mjs         # 卫生检查：lib/client.js 能否编译 + 行尾是否都是 LF
node tools/palette.mjs        # 读基线 → 求解配色 → 跑门禁 → 写 tokens.json / report.json
node tools/icon.mjs           # → assets/icon-180.png（Node 自绘 PNG，不经过浏览器）
node tools/build-client.mjs   # src/client.js + 占位符 → lib/client.js
node tools/check.mjs          # 产物检查（条数见下方 check-count 标记）
node tools/smoke.mjs          # 运行时冒烟（vm 里加载真实 bundle）
node tools/preview.mjs        # → preview.html
node tools/render-preview.mjs # → preview.png（Node 自绘 PNG，不经过浏览器）
node tools/render-harness.mjs # → tmp/harness/{light,dark}.png（宿主真实 CSS + 无头 Chrome）
node tools/live-check.mjs     # 对着运行中的客户端验证真实 DOM（需要调试端口）
npm run verify                # 依次执行卫生检查、调色、构建、预览、产物检查和冒烟
npm run hygiene               # 只跑卫生检查
npm run render                # 只跑渲染还原
```

### 更新展示图

在项目根目录执行 `npm run verify`，再执行 `npm run screenshots`。后者用本机 DSH 样式、当前构建产物和独立的无头 Chromium 配置生成图片。找不到浏览器时可设置 `CHROME` 指向 Chrome 或 Edge。截图脚本不读取个人会话或桌面设置。

| 展示图 | 内容 | 尺寸 |
|---|---|---|
| `light.png`、`dark.png` | 同一段示例对话，比较纸纹、引用、代码和输入框 | 1280 × 800 |
| `settings.png` | 客户端配置卡组件，左侧纯粹阅读，右侧晶透光影 | 1280 × 840 |
| `accents.png` | 四套点缀色，色值与通过数来自生成产物 | 1280 × 820 |
| `startup.png` | 浅深两套启动样式，动画暂停在 350 ms | 1280 × 360 |
| `welcome.png` | 欢迎页鲸鱼印和输入框 | 1280 × 620 |

图片写入 `assets/screenshots/`，展示顺序由根目录的 `screenshots.json` 指定。两者都包含在 npm 包内。交付前核对中英文 README 图片、清单中的相对路径和 `npm pack --dry-run` 输出。展示图使用示例内容，桌面端行为仍由 `live-check` 与实际操作验收。

**没有打包步骤，但客户端不再是"拼字符串"出来的。** 浏览器半侧的真实代码在
`src/client.js`，文件头有一份说明；`tools/build-client.mjs` 只做一件事：把
`__PALETTE_LIGHT__` / `__MOTION_CSS__` 这类占位符换成 `tokens.json` 与各生成器产出的值，
写到 `lib/client.js`。

以前的写法是在 `build-client.mjs` 里用一个字符串数组 + `${T}${T}` 缩进前缀拼出整个客户端，
代价是每一个括号都是猜的：少一个逗号会在**生成物**里报 `SyntaxError`，行号对不上生成器，
一个下午踩了五次。现在 `src/client.js` 是能直接 `node --check` 的普通 JS，占位符是合法标识符，
所以错误行号就是真实行号。

**注入规则只有一条：值必须能原样往返。** 字符串走 `JSON.stringify`；CSS 走模板字面量，
因此那些样式表被断言不含反引号与 `${`，否则构建直接报错——这也是为什么 CSS 注释里
不能出现反引号（踩过三次，报错是"Unexpected identifier"，指在散文上）。

**改完 `lib/client.js` 要不要重启，取决于构建。** DSH 有 `client-hmr`：它每 500ms
轮询插件 bundle 的 mtime，一变就通过 `/plugins/events` 推 `rebuilt` 帧，浏览器侧调
`entries.reload(id, rev)` 把这个模块重跑一遍。但**在这台桌面构建上实测没有发生**
（控制台诊断显示样式仍没注入），所以现在得**重启客户端**才拿得到新 bundle。
宿主半侧（`lib/index.js`）的改动任何情况下都要重启；装/卸插件同理（层栈在启动时读一次）。

判断到底是"没加载"还是"太淡"，一行就够：

```js
[...document.querySelectorAll('style')].some(s => s.textContent?.includes('liquid glass'))
```

`false` = bundle 还是旧的；`true` 但看不出效果 = 材质需要调强，改 `tools/glass.mjs`
里的数字再重新构建。

### 产物与计数约定

四个生成物**签入仓库**，不是缓存——`check.mjs` 拿它们当基准比对，删掉就等于自废检查：

| 文件 | 谁写 | 为什么签入 |
|---|---|---|
| `tools/tokens.json` | `palette.mjs` | 全部颜色 token（当前数量见 `tools/report.json` 的 `counts.tokens`）与四套点缀色增量的唯一真值，`client.js` 与报告都从它派生 |
| `tools/report.json` | `palette.mjs` | 门禁明细与基线来源；`check.mjs` 逐项核对是否来自当前安装 |
| `tools/preview.json` | `render-preview.mjs` | `tokens.json` 与 `preview.png` 的 sha256，用来判断预览图是否过期 |
| `preview.png` | `render-preview.mjs` | README 里的配色卡，由真实 token 值绘制 |
| `assets/icon.json` | `icon.mjs` | `tokens.json` 与 `assets/icon-180.png` 的 sha256，判断插件图标是否过期 |
| `assets/icon-180.png` | `icon.mjs` | 包图标：朱砂底上的一页纸 + 墨色书脊，插件行与市场卡片都用它 |

`preview.json` / `icon.json` 是这条链的补丁：改了调色板却忘了重绘图时，`check.mjs` 会直接红，
而不是让 README 与市场卡片长期挂着一张旧色。

**数量写在文档里会烂。** 所以 `docs` 不靠人肉同步两个数字，而是各放一个标记，由脚本自己核对：

<!-- check-count: 127 -->
<!-- smoke-count: 100 -->

`check.mjs` 断言 `check-count` 等于本次实际跑了多少项，`smoke.mjs` 断言 `smoke-count`；
加一条检查却没更新标记，构建就红。

### 门禁的代码布局

`tools/check.mjs` 只做编排：按顺序 import `tools/checks/` 下的 19 节，打印结果，有红就以退出码 1 结束。
每一节自查一层——token 形状、上游契约、report、表面、内嵌调色板、加载器与动效、玻璃、阅读面、
身份、印章、代码块、目录、空态、纸纹、细节、无障碍、接线、DOM 契约、预览新鲜度。

- **加检查就加到对应那一节**，别往 `check.mjs` 里堆。顺序由 import 顺序决定。
- 只有跨节共用的东西才进 `checks/context.mjs`（一次 run 的输入与结果数组）或 `checks/util.mjs`
  （纯函数，如 `normalise` 和 `contrastRowsAgree`）；某一节专用的中间变量留在自己文件里。
- 拆分的验收标准是**输出逐字节相同**：条数、顺序、每一条的 detail 都不许变。改这一层之前先
  `node tools/check.mjs > before.txt`，改完再对照逐项结果。

### 为什么没有"样式段注册表"

`tools/` 下有十个模块各自生成一段 CSS（动效、玻璃、阅读面、纸纹、细节、系统适配、运行中竖条…），
`build-client.mjs` 把它们按固定顺序拼进同一个 `<style>`。有人会想抽一张注册表，让模块自己登记。
没有做的原因：

- **拼接顺序本身是语义。** 系统适配的 `!important` 必须压在普通层之后，阅读面和细节都依赖
  同名变量的先后；注册表要么把顺序也写进配置，要么就悄悄改变层叠结果——两者都不比现在这行
  显式拼接更清楚。
- **每一段都有独立的逐字节比对。** `check.mjs` 对每层各有一条"与生成器一致"的断言，注册表
  不会让这条更强，只会让"哪一层变了"更难定位。
- **收益是零散件数，成本是一次全链路回归。** 除非以后要支持第三方往样式表里加段（那时候
  注册表才有明确需求），否则维持显式列表。

### 渲染还原（视觉验证，不需要真实客户端）

`tools/render-harness.mjs` 把**宿主自己的样式表**（从已安装的 `app.asar` 里抠出来，哈希类名
原样保留）与本主题**已发布的样式表**（变量 + 各层 CSS，和 bundle 里逐字节相同）拼成一个页面，
配一个骨架 DOM，在本机 Chrome 里无头截图：

```sh
node tools/render-harness.mjs              # 浅色 + 深色 → tmp/harness/
node tools/render-harness.mjs --mode dark --width 1440 --height 900
```

它存在的原因很具体：两次背景图的实现都是"读源码推断"出来的，两次都错，而**渲染一次就看清了**。
它查的是样式（纸张、玻璃、阅读面、纸纹、行尾竖条），不查行为；数据和插件驱动的部分仍要
真实客户端。

前提：需要能起 Chrome 子进程（文件沙箱会拒绝，报 `EPERM` 并以退出码 2 结束——此时 HTML 已经
生成，可以直接在浏览器里打开）。浏览器缺失时同样退出 2，不会假装成功。

### 桌面样式回归

```sh
npm run regression -- --core
npm run regression -- --accents
npm run regression
npm run regression -- --compare tmp/regression-<基准目录>/report.json
npm run bench -- --turns 60
```

命令读取桌面安装包中的 CSS 和生成好的主题 bundle，使用独立的无头 Chromium 运行固定会话样本。需要 Node 22+，可用 `CHROME` 指定浏览器路径。若终端无法定位桌面归档，可将 `DSH_INSTALL_DIR` 设为 `<app.asar>/dsh/node_modules/@deepseek-ai/dsh`。

- 基础矩阵包含浅色、深色和 680px、1280px；`--accents` 另覆盖 4 套点缀色 × 浅深及关闭/润泽/晶透三档玻璃（12 例）。完整矩阵把常规、高对比、减少透明度、强制颜色及高对比叠加减少透明度分别与 DPR 1/1.25/1.75/2、100%/125%/175%/200% 缩放组合。
- 每次保存在独立的 `tmp/regression-*/`。指定 `--compare` 后，相同条件的截图三栏并排（当前 / 基准 / 朱砂红像素差分热力图与变更占比），数值标出变化量。
- `npm run bench` 构造长会话样本（默认 100 轮），对照原生 DSH、朱砂润泽与朱砂晶透的滚屏/流式帧耗时（Avg & P95）、`RecalcStyleDuration` 与属性切换延迟。
- `tools/report.json` 同步记录 **WCAG 2.1 + APCA-W3（`0.0.98G-4g`）** 双轨对比度指标（APCA 当前为观测审计，展示于 `preview.html`）。
- 报告探针检查玻璃与纸纹、侧栏选中与双状态、版框几何、宽表边界、链接下划线和文本对比度。真实窗口的键盘交互、系统配色与宿主渲染状态仍用桌面端复核。

### 真实 DOM 验证

验证一律对着 **桌面端（`desktop` profile）** 做；浏览器里的 Web GUI 没装本主题，不在验收范围内。

`check.mjs` 证明磁盘上的产物自洽，`smoke.mjs` 证明 bundle 在桩宿主里能跑；两者都不证明
**屏幕上那一眼**：配色有没有真的落上去、玻璃配方是不是现场这一套、阅读面有没有画出来。
以前这靠把四段代码贴进控制台人工看，现在交给 `tools/live-check.mjs`。

前提是客户端带调试端口启动（Electron 参数，不是 DSH 参数）：

```sh
"DeepSeek Harness.exe" --remote-debugging-port=9222
node tools/live-check.mjs                      # 自动发现 127.0.0.1:9222 的页面
node tools/live-check.mjs --port 9333
node tools/live-check.mjs --url ws://127.0.0.1:9222/devtools/page/<id>
node tools/live-check.mjs --reading            # 只输出当前已渲染回答的字号、行高和对比度
```

脚本通过 CDP 读取桌面端实际 DOM，按当前浅深模式、纸墨基底和点缀色核对背景、链接、引用块、文件差异色与暖阴影。玻璃按关闭、润泽、晶透分别验收，关闭或系统要求降低透明度时检查无模糊。纸纹开启时核对内联 PNG，关闭时核对背景图已清空。

其余检查覆盖启动幕布回收、消息批注、回合版框与宽表、汉字或拉丁印章、代码块、侧栏及欢迎页鲸鱼。关闭回合版框时仍检查消息批注，跳过依赖版框的几何测量。期望值取自生成产物和各层生成器。

每一项报三种状态：**通过**、**待准备数据**（页面上没有这个状态，例如空会话、失败回合、引用块）、
**失败**（状态在、但对不上）。待准备数据只列出、不计入通过，也不算失败——这样"没测到"不会被
伪装成"测过且合格"。退出码：`0` 覆盖到的项全过（可能仍有未覆盖项），`1` 有失败，
`2` 连不上调试端口（客户端没开着调试端口，不是仓库的问题）。
Node 22+ 才有内置 `WebSocket`，更低版本会明确报出来。

**两条来自第一次真机运行的教训。**

1. **边框宽度按设备像素取整。** Chromium 会把边框落到整数设备像素；2px 的批注线在
   `devicePixelRatio` 1.75 的屏上实测是 `1.71429px`（3 个设备像素）。这是渲染结果，
   不是设计偏差，所以探针按「一个设备像素内」判定，而不是比字符串。
2. **自定义属性里的 `var()` 会被提前解析。** `--cinnabar-shadow-panel` 写作
   `var(--dsw-elevation-stroke), 0 3px 8px …`，但页面读到的 computed value 里已经换成宿主
   解析后的描边值（`0 0 0 .5px #fff3, …`）。探针不能找字面量 `var(...)`，而是拿
   `derivePaper()` 派生出的两段墨色模糊层去比对结尾。

这两条都只在真实客户端里暴露：`new Script` 只证明探针能编译，不证明它问对了问题。

### DSH 升级之后

`npm run host:drift` 用同一份 [DOM 钩子清单](../tools/host-contract.mjs) 检查本地宿主，同时输出 Token 差异摘要（支持 `-- --json` 与 `-- --report-file <path>` 导出结构化报告与 Issue Markdown）。GitHub 工作流每日香港时间 10:23 读取官方 Windows x64 更新源和 npm 的 `latest`、`next`、`alpha` 标签，也可手动运行。工作流下载候选版本的 UI 包并扫描 bundle 与 `design-platform.css` token 差异；检测到漂移时按 `[host-drift] DSH <channel>` 去重创建或更新带有 `host-drift` 标签的 GitHub Issue，恢复无漂移后自动评论关闭。官方桌面频道用更新源确定候选版本，随后取同版本的 npm UI 包。绿色表示静态契约与 token 仍在，升级验收仍以桌面安装包和实际 DOM 为准。

主题不是"跑在浏览器里的 CSS"，它读的是桌面端 `app.asar` 里那一份 DSH：token 名字、DOM 钩子、
包布局都可能变。升级宿主后按下面的顺序走，**每一步先看它自己报什么，再决定改哪里**。

```sh
npm run verify          # 1. 先让它红
node tools/check.mjs    #    红在哪一条，决定了后面走哪条支路
```

`verify` 会以三种方式拦住你，各自对应不同的事：

| 报的是什么 | 说明 | 该做什么 |
|---|---|---|
| `documented host version matches the installed DSH` 红 | 宿主版本变了，但 [limitations.md](limitations.md) 里那张「已验证宿主版本」表还没更新 | 下面整段流程走完再改标记；**不要先改标记把灯变绿** |
| `report.json is from the installed DSH` 红 | `tools/report.json` 是旧宿主生成的 | 重跑 `node tools/palette.mjs`，看新基线产出什么 |
| `token still exists in the installed DSH` 红 | 宿主删了或改名了 token | 按提示的候选改名；确实没了就改生成器，不要伪造一个值 |
| `… DOM contract intact` 红 | 宿主改了属性名（`data-chat-turn`、`data-message-bubble`、`data-code-block-banner` 等） | 改对应的选择器；**不要**改用哈希类名凑合，那会在下一次升级静默失效 |

然后：

1. **确认新基线。** `node tools/check.mjs` 输出的 `installed @deepseek-ai/dsh-client-ui-theme@<版本>`
   要和 `report.json` 的 `generatedFrom` 一致，来源必须是 `desktop app.asar`——不是 npm 全局 CLI，
   也不是 `web` profile 里的那份。
2. **审差异，不要审总数。** 重跑调色后看 `tools/report.json` 的 `counts` 与 `failures`：
   token 数量变了是信号（新控件、新浮层），配对失败是必须修的东西。最弱的三组要逐条看。
3. **重跑对照矩阵。** 先用 `npm run regression -- --compare <旧报告>` 对照宿主升级前后。带调试端口重启桌面端后跑 `node tools/live-check.mjs`：
   通过 / 待准备数据 / 失败三态分开看，缺状态就补状态，不要为了凑齐去改真实会话。
   **带调试端口重启会中断当前会话，动手前先征得同意。**
4. **回写。** 更新 [limitations.md](limitations.md) 的版本表与 `host-version` 标记、把新发现的
   边界写进「已知限制」，再提交。文档和门禁要在同一次提交里对齐。

两条不许做的事：**不为了让检查变绿而换基线来源或删断言**；**不把本机安装路径当成通用环境**——
`check.mjs` 依赖本机桌面 `app.asar`，所以这套门禁不能直接搬上 CI。

### 重新调色

改 `tools/palette.mjs` 顶部的常量，然后重跑 `palette` + `build:client`：

| 常量 | 作用 |
|---|---|
| `FAMILIES` | 各色族的目标 OKLCH 色相、彩度系数、`minChroma`、`lightnessCap` |
| `PRESERVED_FAMILIES` | 保持基线原样的色族（绿/琥珀/红：改状态色是改含义，不是主题化） |
| `TARGETS` | 每个种子要解的对比度比值，可带 `maxLightness`（按模式的明度上限） |
| `SURFACE` | 阅读表面（浅 `#faf7f2` / 深 `#23201c`），也是遮罩色 |
| `OVERLAY` | 背景遮罩强度（浅 0.82 / 深 0.88） |
| `PAIRS` | 门禁配对与下限 |
| `PAIR_FIXES` | 背景不是阅读表面的前景（rc.5 的 Toast 动作、浮卡三层文字）：按各自的底色重新求解 |
| `TYPOGRAPHY` / `RADIUS` | 字体栈与圆角 |

**基线从哪来。** 默认按 `DSH_UI_THEME_DIR` → `DSH_DESKTOP_ASAR` / `DSH_INSTALL_DIR`（桌面端
`app.asar`）→ npm 全局 CLI → `DSH_HOME/profiles/web` 的顺序找；在桌面端里跑时第一条命中的就是
`app.asar` 里的 rc.5。要对着别的安装调色，设 `DSH_UI_THEME_DIR` 指向那个
`dsh-client-ui-theme` 目录即可，其余步骤不变。

**换一个强调色时的顺序**（朱砂就是这么调出来的，换成别的色相同理）：

1. 在 `FAMILIES` 里改色相，先给一个偏低的 `minChroma`（0.1 左右）看基线会产出什么；
2. 跑一次 `palette`，记下强调色在浅/深两侧的实测对比度；
3. 若浅色偏暗（彩度被压掉）→ 提高 `target`；若深色偏荧光 → 降 `maxLightness`；
4. 两者都调到满意，再把 `minChroma` 抬到目标色相在 sRGB 里放得下的值。

彩度上限受色域限制：明度越高，同色相能放下的彩度越小。深色强调色永远比浅色淡一档，
这是几何决定的，不是没调好。

### `check.mjs` 查什么

只证明磁盘上的产物互相自洽、且与已安装的 DSH 一致（条数以运行时输出为准，本文的
`check-count` 标记与它逐次核对）；玻璃和阅读面两组会重算颜色：

**基线来源**

桌面端把整套 DSH 打进 `resources/app.asar`（已验证版本见 [limitations.md](limitations.md#已验证宿主版本)），工具链通过 `tools/asar.mjs`
直接读这份归档——**不是** npm 全局的 CLI 安装。profile 是 `desktop` 且 `DSH_INSTALL_DIR`
指向 asar 时，基线必须来自 `desktop app.asar`，否则这一项直接红；`report.json` 里的
`baselineSource` 也一并核对，防止用旧基线生成的报告冒充当前构建。

GitHub Actions 的离线检查通过显式参数 `node tools/check.mjs --baseline-mode=npm-ci`
使用锁定版本的 npm UI 包代替桌面归档：仍严格核对版本号与全部产物、门禁、契约及新鲜度，
期望退出码为 `0`。本机 `npm run verify` 不传该参数，仍要求基线来自 `desktop app.asar`。

阅读面和高对比报告逐行核对。Node 20 和 24 重算同一颜色时，比值末位可能不同，
因此只有 `ratio` 允许最多 `4 × Number.EPSILON` 的相对误差。对比度下限不使用容差。

**产物自洽**

1. `tokens.json` 名字合法、无重复键、每项都有 light/dark；
2. `tokens.json` 与当前生成器输出逐 token 一致；
3. `lib/client.js` 的两份调色板都与 `tokens.json` 完全一致；
4. `package.json` / `cordis.patch.yml` / bundle id 三者同名；
5. `exports`（含 `./locale/*.json` 这类通配）与顶层 `icon` 指向的文件存在。

**与已安装 DSH 一致**

6. 每个 token 在已安装的 DSH 里仍然存在（升级后第一时间发现）；
7. 背景层依赖的四个 DOM 属性仍在对话包里；
8. 被清空背景的容器默认仍是 `var(--dsw-alias-bg-base)`；
9. 玻璃依赖的 `data-composer-card`、`--dsw-specific-menu`、`--dsw-menu-backdrop-filter`
   仍被对话包消费；
10. 后加五层各自的钩子仍在：`data-message-bubble`（消息身份）、`data-chat-flow-kind` 的
    `turn-error` / `turn-max-tokens`（状态印章）、`data-code-block-banner`（代码块头条）、
    `data-row-key` / `session:` / `aria-selected`（侧栏目录）、插槽
    `conversation.hero.brand.mark`（欢迎页落印）。这五条是分开的检查，哪一层断了一目了然；
11. `live-check` 探针引用的几何常量（线宽、印尺寸、落印尺寸…）确实出现在各自生成器的
    样式表里——常量漂移会让真实 DOM 验证对着一个不存在的数字报通过。

**运行时契约**（这几条都是踩过坑补上的）

10. `factory` 接收 `require`（否则整页崩）；
11. `apply` 的每一步都隔离（失败不波及宿主）；
12. 配色是 `overrideTokens` 的一层、不是第三方主题 id（第三方 id 是会话级的，重启会被 adopt 覆盖）；
13. 客户端 inject 了 `theme` 与 `slots`，装 token 层 + 设置行，记开关，写内置深浅偏好，
    迁移旧包开关与 pre-0.4 的 `choice` 键，chip 跟随实时偏好，样式表跟随开关；
14. 切换主题时优先走 View Transition（不支持才挂过渡并强制刷新）；`setTheme` 的包装在卸载时还原；
15. 宿主半侧仍是无副作用的空 `apply()`。

**可读性与动效**

16. 全部会话配对 PASS（组数见 `report.json` 的 `pairs`），且报告来自当前基线；
17. 选区色对文字的对比度过 4.5 下限；
18. 动效全部置于 `prefers-reduced-motion` 守卫内；
19. 入场动画不保留填充状态（幕布是唯一例外：它淡出后由 `animationend` 移除）；
20. 菜单/对话框规则里没有 `animation`（浮层材质归宿主，主题一碰就透字）；
21. 启动幕布在加载完成时判断可见性，后台跳过且不补播，播放中切到后台立即收幕。前台播一次，揭幕动画结束或 2s 超时自动回收，墨晕和涟漪结束不触发回收；
22. 幕布同时遵守主题开关、启动动画开关与 reduced-motion；
23. 样式层可回收。

**液态玻璃**

24. `lib/client.js` 里的玻璃样式与 `tools/glass.mjs` 生成的一致（防手改漂移）；
25. 玻璃确实拼进了那个 `<style>`；
26. 每条玻璃规则都限定在明确配色下：暗色带 `data-ds-dark-theme`，浅色带 `:not([data-ds-dark-theme])`；
27. 有 `@supports` 与 `prefers-reduced-transparency` 两条退路；
28. 两套填充各自叠在最坏底色上（暗色纯白 / 浅色纯黑）后，正文仍 ≥7:1、次级文字仍 ≥4.5:1；
29. 玻璃依赖的输入框钩子（`data-composer-card` / `data-composer-seat` /
    `data-conversation-region`）仍被对话包消费；
30. 玻璃样式里没有出现菜单材质变量（不重写 DSH 自己的雾面菜单）。

**暗表面**

31. 暗色阅读表面「是墨不是黑」（L ≥ 0.24 且有暖色彩度）；
32. 暗色层级栈每一步都拉开 ≥0.025 明度。

**阅读面**

33. `lib/client.js` 里的阅读面样式与 `tools/prose.mjs` 生成的一致（防手改漂移）；
34. 每个选择器都带 `[data-chat-turn]`（不泄漏到设置、菜单、输入框）；
35. 样式表里不出现菜单/对话框/输入框/`backdrop-filter`/菜单材质变量；
36. 不重写 `--dsw-font-*`（字号阶梯归另一个决定，见 [design.md 的阅读面一节](design.md#阅读面排版)）；
37. 唯一的过渡落在 `prefers-reduced-motion: no-preference` 守卫里；
38. 12 组着色面（深浅 × 引用块正文/次级/链接、斑马行正文/次级、悬停行正文）全部过门禁，
    且行由本次从 `tokens.json` 重算得出，不信任 `report.json` 里的旧值；
39. 派生颜色变量与生成器逐字节一致，且确实拼进了那个 `<style>`。

**纸纹与暖阴影**

40. `lib/client.js` 里的纸纹样式与 `tools/paper.mjs` 生成的一致；
41. 派生变量（噪点 data URI、三档阴影）与生成器逐字节一致；
42. 纸纹只落在 `[data-chat-turn]`，加上宿主自己的 `body` / `body *` 选择器，没有别的落点；
43. 噪点必须是内联 `data:` URI，不出现外部 `url()`；
44. 有 `prefers-reduced-transparency: reduce` 这条退场路径。

**滚动条与细节**

45. `lib/client.js` 里的细节样式与 `tools/details.mjs` 生成的一致；
46. 确实拼进了同一个 `<style>`；
47. 滚动条规则只改指针态颜色，不重述 `width` / `height` / `border` /
    `border-radius` / `background-clip` / `margin`；
48. 勾选框与 `kbd` 只在 `[data-chat-turn]` 内，且细节层不出现浮层/输入框选择器；
49. 拇指悬停的混色对表面 ≥3:1（滚动条是非文字控件）。

**系统适配**

50. `lib/client.js` 里的适配样式与 `tools/access.mjs` 生成的一致；
51. 高对比派生值与生成器逐字节一致，且确实拼进了同一个 `<style>`；
52. 高对比的 12 行（深浅 × 次级/辅助/说明/链接/边框×2）全部达到各自下限，
    且行由本次从 token 重算得出；
53. 映射确实带 `!important`（否则会被发布的普通层盖掉）；
54. `forced-colors: active` 下确实撤掉纸纹。

**产物新鲜度与文档一致**

55. `preview.png` / `assets/icon-180.png` 与各自的 json 里两个哈希都还对得上当前的 `tokens.json`
    （改了调色板却没重绘图就红）；
56. [limitations.md](limitations.md) 的 `host-version` 标记等于当前安装的
    `dsh-client-ui-theme` 版本——宿主升级后没重新验收，就红在这一条；
57. 本文档里的 `check-count` 标记等于本次实际跑了多少项检查。

（其余为上面的产物/契约检查；总数以 `check.mjs` 的输出和本文的 `check-count` 标记为准，
不在正文里再抄一个数字。）

`node tools/smoke.mjs` 另跑运行时断言（条数见上方 `smoke-count` 标记），`check.mjs` 看不到的那类问题归它：它用 Node 的
`vm` 加载**真实的** `lib/client.js`，配一份会像 `ThemeRuntime` 一样 `adopt()` 持久化偏好的桩，
验证 token 层装上、adopt 之后不被撤掉、开关真的能撤层和停样式表、点「深色」写的是内置偏好、
旧 key 迁移一次，以及卸载后 `<style>` 和层都收回。启动幕布也覆盖了后台跳过、加载时序和配色恢复等场景：节点挂上、带官方
鲸鱼路径、`animationend` 收得掉、关掉开关不挂、减少动效不挂、重新打开当场预览、卸载时一起撤走。
另有一条盯阅读面、一条盯纸纹、一条盯细节、一条盯系统适配：四块 CSS 和它们的变量必须真在
同一张样式表里，而不是定义完忘了拼进去。最后一条核对自己头上的 `smoke-count` 标记。


## 开发时容易踩的三件事

**一、`factory` 必须接收 `require`。** 模块表把 `require` 作为 factory 的参数传进来；
写成 `factory: () => {}` 再在内部调用 `require("react")` 会抛 `ReferenceError`，
而这次异常发生在 `apply` 期间，**直接把整个页面拖垮了**。

```js
// 对
factory: (require) => { const React = require("react"); ... }
// 错——require 不存在
factory: () => { const React = require("react"); ... }
```

**二、`apply` 的每一步都要异常隔离。** 主题是装饰，设置行挂不上也不该让应用起不来。
`apply` 里用 `step(label, fn)` 包住每一段，失败只 `console.warn`。

**三、`ctx.effect` 的返回值才是清理函数。** 它**现在**就执行回调，把回调的返回当作 disposer；
写成 `ctx.effect(() => { style.remove() })` 会在样式注入的同一帧又把它删掉。
本仓库的样式层曾经就是这个写法，玻璃和动效其实一直没上过屏，很容易误判成 HMR 没生效。

前两条由 `tools/check.mjs` 守着（"factory accepts require" / "apply steps are isolated"），
第三条由 `tools/smoke.mjs` 里「unmount removes the stylesheet」守着。
