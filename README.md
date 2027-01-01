# dsh-theme-cinnabar 朱砂

**中文** | [English](README.en.md)

**宣纸暖白与墨黑朱砂**——为 DeepSeek Harness 打造的阅读优先主题。内置 **朱砂 / 靛青 / 竹青 / 松烟** 四套墨韵点缀色（全部 72/72 组配对过对比度门禁）、多表面双色液态玻璃（支持 **关闭 / 润泽 / 晶透** 三档）、细腻纸纹、DSH 0.4 工作台与状态服务深度适配；纸纹、回合版框、液态玻璃和启动动画均可单独开关。

[在线试看（交互预览 & 重播启动动画）](https://xerxescom.github.io/dsh-theme-cinnabar/) · [快速安装](#快速安装) · [它做了什么](#它做了什么) · [文档](#文档)

| 浅色 · 宣纸 (`#faf7f2`) | 深色 · 暖墨 (`#23201c`) |
| :---: | :---: |
| ![浅色 · 宣纸对话界面](assets/screenshots/light.png) | ![深色 · 暖墨对话界面](assets/screenshots/dark.png) |

![欢迎页朱砂落印 · 浅色 / 深色](assets/screenshots/welcome.png)

![四套墨韵点缀色对比 · 朱砂 / 靛青 / 竹青 / 松烟](assets/screenshots/accents.png)

<sub><i>以上展示图由 <code>node tools/screenshots.mjs</code> 基于已安装的宿主样式表与本主题真实产物渲染。想亲自体验四套点缀色、装饰层开关、浅深切换、原生对比并重播 1.5s 鲸鱼落印启动动画，请打开 <a href="https://xerxescom.github.io/dsh-theme-cinnabar/">在线预览页</a>（或本地打开 <code>preview.html</code>）。</i></sub>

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
| 配色 | 181 个 token + 8 个非颜色声明，按 `{light, dark}` 成对写出，72 组对比度门禁 | [design](docs/design.md#它做了什么) |
| 启动动效 | 铺纸 → 官方鲸鱼标记浮出 → 雾化 → 揭幕，约 1.5s，可关，`reduced-motion` 下不播 | [design](docs/design.md#启动动效) |
| 运行中竖条 | 侧栏正在跑的会话行首一条 2px 朱砂竖条，随状态呼吸；等你回答的会话行尾一条 4px 实心竖条 | [design](docs/design.md#运行中与等你回答) |
| 侧栏目录 | 会话行之间一条渐隐细线，当前会话用独立暖底和 24px 朱砂短线标记 | [design](docs/design.md#侧栏目录) |
| 欢迎页落印 | 空会话的鲸鱼变成 56px 实心朱砂印（鲸鱼镂空成纸色），标题换衬线并压一道 48px 朱砂短线 | [design](docs/design.md#欢迎页落印) |
| 消息身份 | 用户消息改成页边批注：撤掉气泡，左侧一条朱砂线，正文回到整栏（不写「你」这类署名） | [design](docs/design.md#消息身份页边批注) |
| 回合版框 | 每轮问答合成一页，12px 圆角、左侧墨色书脊，衬线提问旁有一道朱砂短线 | [design](docs/design.md#回合版框) |
| 状态印章 | 失败盖「误」、被截断盖「断」，24px 方印挂在行的左缘；完成与待回答不盖 | [design](docs/design.md#状态印章) |
| 代码块语言印 | 头条的语言名变实心朱砂小印，头条改发丝线；复制/换行悬停或聚焦才出现 | [design](docs/design.md#代码块语言印) |
| 动效与质感 | 视图过渡交叉淡入、选区色、焦点环、消息上浮；七条硬约束写在文档里 | [design](docs/design.md#动效与质感) |
| 液态玻璃 | 润泽 / 晶透双档 × 深浅双色，覆盖输入框、审批/提问/计划评审卡、底部叠栏、会话面板、设置弹窗与浮动窗口；不碰菜单（宿主雾面更准）；输入框页脚另垫整宽纸底 | [design](docs/design.md#液态玻璃双色) |
| DSH 0.4 适配 | 直连 `ctx.uiSession.sessionStatus`（含完成未读/失败竖条）、`ctx.locale` 中英双语、`plugins.bundle.config` 专属配置页、文档选区与 JSON 树暖色、Dockkit 活跃页签书签线 | [limitations](docs/limitations.md#已验证宿主版本) |
| 阅读面排版 | 标题短线、引用纸色、表格账本、短分隔线、链接下划线，作用域 `[data-chat-turn]` | [design](docs/design.md#阅读面排版) |
| 纸纹与暖阴影 | 会话滚动区一层内联 SVG 噪点，三档投影从黑换成暖墨 | [design](docs/design.md#纸纹与暖阴影) |
| 滚动条与细节 | 拇指悬停变朱砂、任务勾选框用强调色、`kbd` 有键帽；不重述滚动条几何 | [design](docs/design.md#滚动条与细节) |
| 系统适配 | `prefers-contrast: more` 抬下限，`forced-colors` 撤纸纹 | [design](docs/design.md#系统适配) |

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
| [docs/release.md](docs/release.md) | 发版前的检查清单 |
| [CHANGELOG.md](CHANGELOG.md) | 逐版变化 |
| [NOTICE](NOTICE) | 鲸鱼标记的商标说明 |

## 许可与品牌

MIT。启动动效里的鲸鱼标记取自 DSH 自己的 `welcome-brand.svg`，是 DeepSeek 的商标图形：这里只用于在 DeepSeek Harness 客户端里显示它自己的 logo；如果把主题改用在自己的产品上或单独分发，请换成自己的标记（改 `--dsw-alias-state-business-primary` 只能换颜色，换形状要换 `tools/whale.mjs` 里的路径）。
