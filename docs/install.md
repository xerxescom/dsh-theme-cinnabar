# 安装与切换

装到哪个 profile、怎么确认生效、怎么切深浅。设计取舍见 [design.md](design.md)。

## 适用范围：`desktop` 与 `web` profile

主题本身是标准的 `platform: "web"` 客户端样式层：

- **桌面端（Electron）`desktop` profile**：主验收目标。视觉验收、渲染截图、`tools/live-check.mjs` 调试端口探针和 `app.asar` 基线均对着桌面端执行；日常使用请通过「插件 → 发现」安装，改完需要**重启客户端**才会重读 `lib/client.js`。
- **`web` 及其他 CLI 管理的 profile**：支持通过 `dsh plugin --profile web add dsh-theme-cinnabar` 安装并重启生效。若在 `web` profile 下遇到与桌面端不同的样式表现，欢迎提交 Issue 附上 DSH 版本与截图。
- 本机开发时刻意不往 `web` profile 混装本地软链：避免两边 profile 不同导致难以判断“改了没生效”是代码问题还是 profile 问题。

装错 profile 的症状很难查：服务端完全正常（层栈、软链、patch 全对），但界面毫无变化。

下文用 `<检出目录>` 指代本地检出。本机当前是 `E:\github_own\dsh-theme-inkstone`
（目录名可以随时改成 `dsh-theme-cinnabar`，包 id 只认 `package.json`）。

## 安装

包已发布到 npm（`dsh-theme-cinnabar`），所以有两种装法：**用发布的包**，或者**用本地检出**。
日常使用选前者；改代码、看效果选后者。

### 从 npm 装（推荐）

```sh
dsh plugin --profile web add dsh-theme-cinnabar
```

`dsh plugin` 是 pnpm 的转发器：它把包装进 profile 的 `node_modules`，并把包名追加到
`dsh.profile.bundles` 层栈。**重启对应进程后生效**——运行中的进程不会重读层栈。
装完确认版本：`node -e "console.log(require('<profile>/node_modules/dsh-theme-cinnabar/package.json').version)"`。

桌面端（`desktop` profile）由 Electron 独占，CLI 会直接拒绝，见下一节。

### 用本地检出（改代码时）

**桌面端（`desktop` profile）**——该 profile 被 Electron 独占，CLI 会直接拒绝：

```sh
dsh plugin --profile desktop add <检出目录>
# error: profile "desktop" is managed exclusively by the Electron application
```

实测可行的做法是**不经过 pnpm 重装**，只改清单 + 建软链：

1. 编辑 `$DSH_HOME/profiles/desktop/package.json`：
   - `dependencies` 里加 `"dsh-theme-cinnabar": "link:<检出目录>"`
   - `dsh.profile.bundles` 末尾加 `"dsh-theme-cinnabar"`
2. 在该 profile 的 `node_modules/` 下建一条软链指向本地检出：
   `ln -s <检出目录> node_modules/dsh-theme-cinnabar`
   （Windows 下用 `mklink /D`，或 Git Bash 的 `ln -s`）
3. 重启桌面客户端。

**不要运行 `pnpm install`。** 改了清单后 pnpm 会判定 `node_modules` 需要重建
（`hoisted` 模式下会清空整个目录），这个 profile 装着几十个插件，重装失败会导致客户端
起不来——而本地链接根本不需要重装，软链一步就够了。

卸载：`dsh plugin --profile <name> remove dsh-theme-cinnabar`，`ctx.effect` 精确回收两层。
desktop profile 同样要走界面或 pnpm。

## 从旧版本升级

逐版的变化见 [CHANGELOG.md](../CHANGELOG.md)。升级时只需要注意两件事：

- **0.5 改过包名**（`inkstone` → `cinnabar`）。已经装进 profile 的，要把依赖名和软链换成
  新包名，步骤见上文「安装」一节。旧的 `localStorage` 开关
  （`dsh-theme-inkstone:enabled`）和 pre-0.4 的 `choice` 键会在首次启动时迁移一次；
- **0.11 起基线以桌面端 `app.asar` 里的 rc.5 为准。** 如果你换上的是别的 DSH 版本，
  先跑 `node tools/check.mjs`：token 消失会直接报出来，并给出改名候选。

## 怎么切换

设置 → 通用 里有一行「朱砂 · 主题」（插件详情页也有同状态配置卡片），标题前有一枚 12px 的朱砂方印（浅深跟随强调色）：

- **开关**：打开即用朱砂，关闭立刻回到 DSH 自带外观（token 层撤掉，动效/玻璃那张样式表整块停用）
- **浅色 / 深色**：开关打开时出现。点它写的就是 DSH 自己的主题偏好，和上方「外观」行是**同一个值**——
  两边谁点都同步，副标题随之显示「已启用「朱砂 · 深色」」
- **场景预设**只改变玻璃、纸纹和回合版框，保留当前配色。三套预设都开启纸纹。文房标准使用润泽玻璃与版框，纯粹阅读关闭玻璃和版框，晶透光影使用晶透玻璃与版框。
- **点缀色**可选朱砂、靛青、竹青、松烟。工作区点缀色优先显示，选择「跟随全局」即可恢复全局色。
- **纸墨基底**在浅色下可选宣纸和素笺，深色下可选暖墨和玄墨。两种模式分别保存基底。
- **印章语境**可选汉字印「误 / 断」和缩印「ERR / CUT」，分别标记失败与截断。
- **液态玻璃**：三档单选 **关闭 / 润泽 / 晶透**（默认润泽），同时作用在输入框、审批/提问/计划评审卡、底部叠栏、会话面板、设置弹窗与浮动窗口
- **装饰层**：**纸纹** 与 **回合版框** 各自独立开关
- **浅深独立配色**：默认关；开启后浅色与深色分别记住各自的点缀色与液态玻璃档位，随系统或手动切换自动联动
- **快捷键**：宿主提供 `shortcuts` 服务时，可在命令面板或快捷键设置中搜索绑定 `cinnabar.toggle` / `cinnabar.cycleAccent` / `cinnabar.cycleGlass` / `cinnabar.toggleRound`（默认无热键绑定，不抢占已有快捷键）
- **启动动画**默认开启，重新打开会立即预览。按键或点击可跳过。系统启用减少动效或窗口加载完成时仍在后台，动画会跳过。
- 偏好是「跟随系统」时两个 chip 都不高亮，副标题写「已启用「朱砂」· 深浅跟随系统」

![配置卡示例，左侧纯粹阅读，右侧晶透光影](../assets/screenshots/settings.png)

**装上默认就是开启。** 深浅不由朱砂自己记：DSH 的设置文档只持久化 `light` / `dark` / `system`，
所以朱砂把配色做成 token 层跟着这个偏好走，**选一次深色，之后每次启动都是深色**。

为什么不能像普通主题那样注册 `cinnabar-dark` 再 `setTheme()`：第三方 id 不写进设置文档，
`ThemeRuntime.adopt()` 每次拿到持久化快照都会把 preference 改回 `light`/`dark`/`system`，
启动时切过去的 id 几百毫秒后就被宿主覆盖回来——这就是「每次进来都要重新选」的根因。

## 装好之后怎么确认

### 桌面端验收记录

2026-12-11 已确认从「插件 → 发现」安装发布包，重启后主题生效，切换浅深后偏好可保留，关闭或卸载后恢复原生外观。此轮的原始截图与宿主版本尚待补档。

下面两图取自 2026-11-26 的桌面端欢迎页验收，当时宿主为 0.2.2-rc.5，使用 `desktop` profile。可对照欢迎页的纸面、墨面与标题下方的短线。**当前验收版本已是 0.4.0-rc.2**，以 [已验证宿主版本](limitations.md#已验证宿主版本) 为准。

![朱砂浅色，DSH 桌面欢迎页](images/desktop-welcome-light.png)

![朱砂深色，DSH 桌面欢迎页](images/desktop-welcome-dark.png)

### 本机检查

控制台执行：

```js
getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base')
```

- 浅色下，宣纸为 `#faf7f2`，素笺为 `#fdfcf9`。深色下，暖墨为 `#23201c`，玄墨为 `#181614`。
- 如果是原生的 `#fff` 或 `#151517`，先检查主题开关和安装的 profile。

链接色 `--dsw-alias-link` 随点缀色变化。朱砂的浅色值为 `#c41002`，深色为 `#f07461`。若工作区已绑定其他颜色，按当前工作区核对。

前台启动动画约 1.05 秒，结束后 `.cinnabar-boot` 和 `.cinnabar-boot-mark` 都会移除。可重新打开动画开关观察预览。

检查输入框的玻璃档位可执行以下命令。

```js
getComputedStyle(document.querySelector('[data-composer-card]'), '::before').backdropFilter
```

- 润泽 · 深色：`blur(26px) saturate(1.8) brightness(0.96)`
- 润泽 · 浅色：`blur(22px) saturate(1.5) brightness(1)`
- 晶透 · 深色：`blur(30px) saturate(1.95) brightness(0.98)`
- 晶透 · 浅色：`blur(26px) saturate(1.65) brightness(1.02)`
- 关闭、未启用朱砂或系统要求降低透明度时为 `none`。

浮层（打开任一菜单/下拉后）查它的材质层：

```js
getComputedStyle(document.querySelector('[data-menu-material] > div[aria-hidden]')).backdropFilter
```

- `blur(40px) saturate(1.5)` → 浮层雾面正常，背后的列表不会透字
- `none` → 浮层又被挂了动画（或宿主改了材质），先跑 `node tools/check.mjs`

阅读面查一个引用块（会话里先发一条带 `> 引用` 的消息）：

```js
const quote = document.querySelector('[data-chat-turn] blockquote')
getComputedStyle(quote).backgroundColor + ' / ' + getComputedStyle(quote).borderLeftColor
```

- 浅色：`rgb(247, 233, 228)` / `rgb(220, 120, 110)` → 纸色洗 + 朱砂边
- 深色：`rgb(29, 27, 24)` / `rgb(136, 68, 57)` → 向内收墨 + 朱砂边
- `rgba(0, 0, 0, 0)` / 基线的灰色 → 阅读面没生效，先确认样式表里有 `reading surface`：

```js
[...document.querySelectorAll('style')].some(s => s.textContent?.includes('reading surface'))
```

纸纹与暖阴影查两行：

```js
getComputedStyle(document.querySelector('[data-conversation-scroll]')).backgroundImage.startsWith('url("data:image/png;base64,')
getComputedStyle(document.body).getPropertyValue('--cinnabar-shadow-panel').includes('var(--dsw-elevation-stroke)')
```

- `true` / `true` → 生效
- `false` → 样式表还是旧的（重启客户端），或这张表被关掉了
