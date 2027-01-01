# dsh-theme-cinnabar 朱砂

**中文** | [English](README.en.md)

为 DeepSeek Harness 设计的纸墨主题。浅色用宣纸或素笺，深色用暖墨或玄墨。你可以给不同工作区选不同的点缀色，也可以让浅色和深色各自记住喜欢的配色与玻璃效果。

[0.20.0 变更记录](CHANGELOG.md#0200) · 升级后请重启桌面客户端。

[在线调色工坊（Theme Playground & 交互预览）](https://xerxescom.github.io/dsh-theme-cinnabar/) · [快速安装](#快速安装) · [它做了什么](#它做了什么) · [文档](#文档)

| 浅色 · 宣纸 (`#faf7f2`) | 深色 · 暖墨 (`#23201c`) |
| :---: | :---: |
| ![浅色 · 宣纸对话界面](assets/screenshots/light.png) | ![深色 · 暖墨对话界面](assets/screenshots/dark.png) |

### 同一张设置卡，两种用法

左侧用「纯粹阅读」，保留纸纹，关闭玻璃和回合版框。右侧用「晶透光影」，配上深色靛青。两边都可以点「工作区点缀色」为当前项目单独选色。

![浅色朱砂与深色靛青的设置卡，按钮靠右排列](assets/screenshots/settings.png)

### 启动时的鲸鱼落印

印底和墨晕跟随点缀色，鲸鱼沿用纸墨底色。图中定格在第 350 毫秒。要重播动画，关闭再打开「启动动画」即可。

![鲸鱼落印与淡墨涟漪，左为宣纸朱砂，右为暖墨靛青](assets/screenshots/startup.png)

<details>
<summary>查看四套点缀色和浅深欢迎页</summary>

![朱砂、靛青、竹青和松烟的链接、代码标记与侧栏状态](assets/screenshots/accents.png)

![欢迎页的浅色与深色鲸鱼印章](assets/screenshots/welcome.png)

</details>

展示图由 [截图脚本](tools/screenshots.mjs) 用 DSH 桌面样式、当前主题和示例内容渲染。设置卡取自客户端组件。实际界面会随宿主版本、字体和缩放变化。

## 快速安装

### 桌面端一键安装（推荐）

1. 打开 DeepSeek Harness 桌面端，进入 **插件 → 发现**
2. 搜索 **`朱砂`** 或 **`dsh-theme-cinnabar`**
3. 点击安装，然后**重启客户端**生效

装上**默认开启**。前往 **设置 → 通用 → 朱砂 · 主题**（或插件详情页配置卡片）可以一键开关主题、切换四套点缀色（朱砂 / 靛青 / 竹青 / 松烟）、调整 **液态玻璃（关闭 / 润泽 / 晶透）**，以及独立开关 **纸纹 / 回合版框 / 启动动画**。主题沿用 DeepSeek Harness 自带的「浅色 / 深色 / 跟随系统」偏好，**选过一次深色，重启还是深色**。

### CLI 安装（`web` 及其他 profile）

```sh
dsh plugin --profile web add dsh-theme-cinnabar
```

重启对应进程后生效（其他 profile 将 `web` 换成对应名称即可）。桌面端的 `desktop` profile 由 Electron 独占，CLI 会拒绝，请直接走上方「插件 → 发现」安装（本地开发用软链方式见 [docs/install.md](docs/install.md#用本地检出改代码时)）。

<details>
<summary><b>开发者命令</b>（本地检出与调试）</summary>

```sh
npm run verify                # 卫生检查 → 调色 → 构建 → 预览 → 产物检查 → 冒烟
npm run screenshots           # 重新生成 assets/screenshots/ 下的展示图
npm run render                # 出浅/深两张渲染图，不启动客户端也能看观感
npm run regression -- --core  # 截图并测量浅深 × 680/1280px
npm run host:drift            # 核对已安装宿主的 DOM 钩子
npm run live                  # 对着运行中的桌面端核对真实 DOM（需调试端口）
```

</details>

## 它做了什么

一层 token 覆盖，外加不新增 token 的阅读排版与材质装饰：

| 层 | 一句话 | 细节 |
|---|---|---|
| 配色与基底 | 189 个 token + 8 个非颜色声明，4 套点缀色 × 2 浅（宣纸 / 素笺）× 2 深（暖墨 / 玄墨）= **16/16 正交矩阵全过**，每套点缀色通过 82 组对比度检查，另列 APCA-W3 `0.0.98G-4g` 测量值 | [design](docs/design.md#它做了什么) |
| 启动动效 | 窗口加载完成并可见后，鲸鱼印章与双层墨晕沿用当前点缀色，幕布沿用当前纸墨基底。约 1.05s，后台静默跳过且不补播，按键或点击可跳过，可关闭，`reduced-motion` 下不播 | [design](docs/design.md#启动动效) |
| 运行中竖条 | 侧栏正在跑的会话行首一条 2px 朱砂竖条，随状态呼吸；等你回答的会话行尾一条 4px 实心竖条 | [design](docs/design.md#运行中与等你回答) |
| 侧栏目录 | 会话行之间一条渐隐细线，当前会话用独立暖底和 24px 朱砂短线标记 | [design](docs/design.md#侧栏目录) |
| 欢迎页落印 | 空会话的鲸鱼变成 56px 实心朱砂印（鲸鱼镂空成纸色），标题换衬线并压一道 48px 朱砂短线 | [design](docs/design.md#欢迎页落印) |
| 消息身份 | 用户消息改成页边批注：撤掉气泡，左侧一条朱砂线，正文回到整栏（不写「你」这类署名） | [design](docs/design.md#消息身份页边批注) |
| 回合版框 | 每轮问答合成一页，12px 圆角、左侧墨色书脊；非子树 `MutationObserver` 维护收尾，60 轮流式基准中，额外样式重算时间从约 582 ms 降至 15.4 ms | [design](docs/design.md#回合版框) |
| 状态印章 | 失败盖「误」、被截断盖「断」，支持切换缩印「`ERR` / `CUT`」（24px 方印挂在行左缘） | [design](docs/design.md#状态印章) |
| 代码块语言印 | 头条的语言名变实心朱砂小印，头条改发丝线；复制/换行悬停或聚焦才出现 | [design](docs/design.md#代码块语言印) |
| 动效与质感 | 配色切换支持交叉淡入。场景预设、纸纹、版框和玻璃直接切换，无需等待整页动画 | [design](docs/design.md#动效与质感) |
| 液态玻璃 | 润泽 / 晶透双档 × 深浅双色，覆盖输入框、审批/提问/计划评审卡、底部叠栏、会话面板、设置弹窗与浮动窗口；不碰菜单（宿主雾面更准）；输入框页脚另垫整宽纸底 | [design](docs/design.md#液态玻璃双色--双档) |
| DSH 0.4 全工作台 | 直连 `ctx.uiSession.sessionStatus`、`ctx.locale`（`zh/en/ja`）、`plugins.bundle.config`、`ctx.shortcuts`（4 条命令）、6 个文件 Diff token、计划卡/子代理/团队任务细节与 Dockkit 书签线 | [design](docs/design.md#dsh-04-工作台工具行与多语言) |
| 场景与预设 | 3 套场景预设、浅深独立配色与 Workspace 感知点缀色（OKLCH 自由调色求解与 `v: 1` 配方 JSON 导出见在线调色工坊） | [compatibility](docs/compatibility.md) |
| 阅读面排版 | 标题短线、引用纸色、表格账本、短分隔线、链接下划线，作用域 `[data-chat-turn]` | [design](docs/design.md#阅读面排版) |
| 纸纹与暖阴影 | 构建期烘焙双八度无缝 PNG 纸纹瓷砖（取代 SVG `feTurbulence`），三档投影从黑换成暖墨 | [design](docs/design.md#纸纹与暖阴影) |
| 滚动条与细节 | 拇指悬停变朱砂、任务勾选框用强调色、`kbd` 有键帽；不重述滚动条几何 | [design](docs/design.md#滚动条与细节) |
| 系统适配 | `prefers-contrast: more` 抬下限，`forced-colors` 撤纸纹；在线预览自带色觉障碍与高对比模拟 | [design](docs/design.md#系统适配) |

它**不注册第三方主题**，而是把全部 token 作为**一层覆盖**叠在 DSH 自带的浅色/深色上，再加一个设置行。不碰布局、不改动 DSH 自带的外观设置。为什么不用第三方主题 id、为什么玻璃不碰菜单、为什么深色引用块是"收墨"而不是"洗色"，都在 [docs/design.md](docs/design.md) 里逐条写了理由和实测数字。

<details>
<summary><b>色板与对比度色卡</b>（点击展开）</summary>

```
纸白  #faf7f2        暖中性阶：OKLCH 80°，彩度 0.006–0.016
墨黑  #23201c        深色表面，同样暖偏
朱砂  #c41002        浅色强调（对比度 5.74:1）
      #f07461        深色强调（对比度 5.70:1）
```

![palette](preview.png)

<sub><i>深浅两套调的对比，由 <code>tools/render-preview.mjs</code> 从真实 token 值绘制；<code>check.mjs</code> 会用哈希确认它没过期。</i></sub>

</details>

## 目标平台

主题本身是标准 `platform: "web"` 客户端样式层，支持通过 **`dsh plugin --profile web add dsh-theme-cinnabar`** 装进 `web` 及其他 CLI 管理的 profile；**桌面端（Electron `desktop` profile）**请通过「插件 → 发现」安装并重启生效。

注：本仓库的对比度测量、真机 DOM 探针与截图回归默认以**桌面端 `app.asar` 基线**为准；如果你在 `web` profile 下发现样式差异，欢迎提 Issue 并附上 DSH 版本与截图。详见 [docs/install.md](docs/install.md#适用范围desktop-与-web-profile)。

## 文档

| 文件 | 内容 |
|---|---|
| [docs/install.md](docs/install.md) | 装到哪个 profile、怎么确认生效、怎么切换、从旧版本升级 |
| [docs/design.md](docs/design.md) | 每一层做了什么、为什么这样做、实测数字 |
| [docs/development.md](docs/development.md) | 工具链、重新调色、门禁查什么、真实 DOM 验证 |
| [docs/limitations.md](docs/limitations.md) | 与基线的差异、已知限制、为什么某些地方没做 |
| [docs/roadmap.md](docs/roadmap.md) | 上架后计划、侧栏与输入框验收结果、宿主升级维护 |
| [docs/compatibility.md](docs/compatibility.md) | 1.x SemVer、存储键、属性、CSS 变量与配方 Schema 兼容承诺 |
| [docs/theme-kit.md](docs/theme-kit.md) | `dsh-theme-kit` 通用主题引擎抽离蓝图 |
| [docs/upstream-rfc.md](docs/upstream-rfc.md) | 面向 DSH 上游的 4 项主题契约 RFC 草案 |
| [docs/release.md](docs/release.md) | 发版前的检查清单与 OIDC 发布流程 |
| [CHANGELOG.md](CHANGELOG.md) | 逐版变化 |
| [NOTICE](NOTICE) | 鲸鱼标记的商标说明 |

## 许可与品牌

MIT。启动动效里的鲸鱼标记取自 DSH 自己的 `welcome-brand.svg`，是 DeepSeek 的商标图形：这里只用于在 DeepSeek Harness 客户端里显示它自己的 logo；如果把主题改用在自己的产品上或单独分发，请换成自己的标记（改 `--dsw-alias-state-business-primary` 只能换颜色，换形状要换 `tools/whale.mjs` 里的路径）。
