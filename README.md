# dsh-theme-cinnabar 朱砂

DeepSeek Harness Web 客户端的主题插件。配色方向是**暖墨加一点朱砂**：纸白的暖中性阶，
一个朱砂红承担全部强调色。两个目标，按优先级排序：

1. **会话可读性**——正文、气泡、代码块、输入框、侧栏的每一对前景/背景都有对比度下限，
   生成器不达标就不产出。
2. **可选的背景图**——一张图铺在会话后面，上面盖一层固定强度的表面色遮罩，再叠一点模糊。
   默认关闭，纯色表面就是完整主题。

在此之上还有四项装饰：**消息正文的阅读面排版**——标题一道朱砂短线、引用块换纸色、
表格成账本、分隔线收成一笔短墨，见「阅读面排版」一节；**纸纹与暖阴影**——消息行铺一层
极细噪点，卡片和菜单的投影从黑色换成暖墨色，见「纸纹与暖阴影」一节；**每次打开客户端时
的一次入场**——铺纸、官方鲸鱼标记浮出、雾化散开、揭幕，约 1.5s，默认开启，设置里可以关，
系统开了「减少动效」时完全不播；以及**侧栏里运行中会话的朱砂竖条**，见「运行中的会话」一节。

它**不注册第三方主题**，而是把全部 token 作为**一层覆盖**叠在 DSH 自带的浅色/深色上，再加
**一个设置行**、**一套双模式的液态玻璃**（暗色墨玻璃 / 浅色宣纸玻璃）、**一层阅读面排版**
和**一层纸纹与暖阴影**；不碰布局、不改动 DSH 自带的外观设置。装上默认开启，深浅沿用「外观」里的
浅色/深色/跟随系统——**选过一次深色，重启还是深色**。浅色在开启背景图时退回实心纸面，理由见玻璃一节。

```
纸白  #faf7f2        暖中性阶：OKLCH 80°，彩度 0.006–0.016
墨黑  #23201c        深色表面，同样暖偏
朱砂  #c41002        浅色强调（对比度 5.74:1）
      #f07461        深色强调（对比度 5.70:1）
```

![palette](preview.png)

<sub><i>深浅两套调的对比，由 <code>tools/render-preview.mjs</code> 从真实 token 值绘制。
想看交互效果请打开 <code>preview.html</code>：正文、气泡、代码块、菜单、状态色，含遮罩强度滑杆，
以及一个可以重播的「进入动画」按钮。</i></sub>

## 它做了什么

**165 个 token + 8 个非颜色声明**，全部按 `{light, dark}` 成对写出：

| 来源 | 数量 | 说明 |
|---|---|---|
| 色阶成员 | 63 | 暖墨中性阶（80°）、朱砂强调（30°）、原样保留的绿/琥珀/红/蓝/紫族 |
| 语义 token | 91 | 由色阶别名派生，字面量 hex 改为指向色阶，纯前景色单独抬到下限，1 个阅读表面；其中 16 个是 rc.5 新增的（Toast 动作、浮卡三层文字、卡片底色、图表色、轨迹强调等） |
| 代码高亮 | 11 | 9 个 `--shiki-token-*` 对代码块重新定标 + 前景/背景 |
| 非颜色 | 8 | 正文/代码字体栈（`--dsh-font-*`，设置里的字体行读的就是它们）、圆角 |

另外六层——启动动效、阅读面、纸纹与暖影、液态玻璃、运行中竖条、背景图——都**不新增 token**，
也不改任何一组配对；它们的颜色要么来自已定标的 token，要么由 `tools/prose.mjs` / `tools/paper.mjs` 现算。

### 启动动效

**不是 token，是两层 DOM。** 首次加载时先铺一层表面色（浅色纸白 / 深色墨色），然后官方鲸鱼标记
从一层薄雾里浮出来、停在正中，接着雾化变淡、放大，散进纸里；最后纸层揭开，主界面露出来。
总时长约 1.5s（鲸鱼 1.08s + 揭幕 0.42s），两层都固定居中，不读任何 DSH 的哈希类名，也不改宿主元素。

两个实现上的决定：

- **鲸鱼在纸掀开之前就散尽。** 否则红色模糊会压在半透明的正文上，看起来像一块擦不掉的污渍；
  现在的顺序是「鲸鱼散进纸里 → 纸再掀开」，交接处正好是空白纸面。
- **标记是独立的一层。** 挂在遮罩里面的话，它的淡出会被遮罩的淡出再乘一次，两次变暗看起来
  就不像墨在散，而像 logo 被谁关掉了。

**鲸鱼路径来自官方品牌图形**（`tools/whale.mjs`，取自 DSH 自己的 `welcome-brand.svg` 里的
`FishLogo`，和侧栏那个标记是同一条路径），所以形状与客户端里的一致，不是手绘的近似图形。
注意这是 DeepSeek 的商标图形：这里只用于在 DeepSeek Harness 客户端里显示它自己的 logo；
如果把主题改用在自己的产品上或单独分发，请换成自己的标记。颜色走 `--dsw-alias-state-business-primary`，
所以浅色是朱砂、深色是浅朱砂，和主题一致（想用品牌蓝，改这一个变量即可）。

它**只在页面加载时播一次**：模块里的 `bootPlayed` 兜住，切深浅、开合开关、设置行重渲染都不会
重播；只有设置里把「启动动画」重新打开时会当场预览一次。系统设了「减少动效」就不挂载这两个节点。

### 运行中的会话

侧栏里正在跑的那个会话，行首有一条 2px 朱砂竖条，颜色走 `--dsw-alias-state-business-primary`，
会随状态轻轻呼吸（2.4s；`prefers-reduced-motion` 下只留竖条、不呼吸）。竖条是非文字指示，
对比度下限 3:1，它和链接同色（浅 5.74:1 / 深 5.70:1），余量足够。

做法上有一点必须说清楚：**DSH 的会话行本身没有状态属性**。类名是 CSS Module 哈希，
`data-row-key="session:<id>"` 是它身上唯一稳定的钩子。所以这一层不是纯 CSS——
客户端半侧订阅 `ctx.sessions.list`，把 `byId[id].running` 抄到那一行的 `data-cinnabar-live` 上，
样式表只认这个属性。三处取舍：

- **用 inset box-shadow，不用伪元素。** DSH 自己在同一个行的 `::before` / `::after` 上画拖拽插入线，
  再占一层会把插入线盖掉。阴影不占布局，也不动焦点环、hover 底色和标题的遮罩。
- **重绘挂在手势上，不挂 MutationObserver。** 展开工作区分组会挂出列表里从没出现过的行，
  而列表数据没变；`click` / `keydown` / `focusin` / `visibilitychange` 四个捕获阶段监听加 rAF 合帧，
  比盯整个 `body` 便宜得多——会话流式输出时 `body` 每秒要变几百次。
- **只做「运行中」，没做「等你回答」。** `SessionSummary` 只有 `running`；待审批、待回答是侧栏
  自己的 status store 里的 `pendingInteraction`，不在公开的列表契约里。要做这一半，
  得先确认那个 store 能不能从插件侧读到。

`data-row-key` 哪天改了，竖条就不再出现（不报错、不影响配色），`check.mjs` 里有一条专门盯它。

### 两条来自实测的约束

**一、对比度由相对亮度决定，不是 OKLCH 明度。** 同一明度下挪色相，对比度能差 0.08 个
亮度值——link 在浅色下因此从 4.23 掉到 3.9。所以生成器的做法是：**保留色相、求解对比度**。
每个受力面的种子写一个目标比值，生成器在 OKLCH 里二分明度（不够就退彩度）直到命中。

**二、朱砂需要三样东西同时约束，否则会变成"深红"或"珊瑚粉"。**

| 约束 | 作用 | 不做的后果 |
|---|---|---|
| `target: 5.6` | 比 4.5 下限略高 | 刚好卡在 4.5 时，求解器把彩度压到 0.16，红变暗红 |
| `maxLightness` | 浅色上限 0.52 / 深色 0.70 | 深色上限压到 0.64 时只到 4.51:1，贴着下限；再往上就进入橙红到粉的那段 |
| `minChroma: 0.2` | 绝对彩度下限 | 基线的深色蓝彩度只有 0.10，乘系数后仍是弱红 |

深色朱砂的上界是明度：墨面 `#23201c` 上要 5.7:1，明度得到 0.70；这个亮度下色域还放得下
0.157 彩度，出来的就是 `#f07461`——比旧的 `#db6150` 亮一档，但仍是朱砂而不是荧光粉。
旧的 0.64 上限只做到 4.51:1，等于把"留余量"变成了"贴着下限"，rc.5 对齐时一并修掉。

### 可读性门禁：50 组配对

所有配对都在**合成后**的颜色上算：半透明 token 先叠到表面上，再算 WCAG 对比度。
基线本身有 3 组低于阈值（caption 2.13、warning 2.79、success 2.28），本主题**全部修到下限之上**：

| 模式 | 场景 | 浅色 | 深色 | 结果 |
|---|---|---|---|---|
| 正文 | `label-primary` on `bg-base` | 17.67:1 | 15.47:1 | PASS（下限 7.0） |
| 代码块 | `label-primary` on `markdown-code-block` | 18.01:1 | 14.04:1 | PASS（下限 7.0） |
| 气泡 | `label-primary` on `specific-bubble` | 16.22:1 | 11.33:1 | PASS（下限 7.0） |
| 输入框 | `label-primary` on `input-major` | 17.71:1 | 11.33:1 | PASS（下限 7.0） |
| 引用块 | `label-primary` on `markdown-citation` | 16.10:1 | 10.00:1 | PASS（下限 7.0） |
| 次要文字 | `label-secondary` | 5.44:1 | 11.05:1 | PASS（下限 4.5） |
| 辅助文字 | `label-tertiary` | 5.42:1 | 7.59:1 | PASS（下限 4.5） |
| 朱砂链接 | `link` on `bg-base` | 5.74:1 | 5.70:1 | PASS（下限 4.5） |
| 浮卡辅助 | `hovercard-label-tertiary` on `hovercard-bg` | 4.97:1 | 5.56:1 | PASS（下限 4.5） |
| Toast 动作 | `toast-action` on `toast-bg` | 4.99:1 | 5.01:1 | PASS（下限 4.5） |
| 主按钮文字 | `label-primary-foreground` on `button-primary-fill` | 18.88:1 | 18.00:1 | PASS（下限 4.5） |
| 说明文字 | `label-caption` | 3.20:1 | 4.38:1 | PASS（下限 3.0，基线 2.13） |
| 警告文字 | `state-warn-label` | 3.05:1 | 6.00:1 | PASS（下限 3.0，基线 2.79） |

**50 组全部 PASS，没有 INHERITED，没有 BROKEN。** 基线那 3 组低于阈值的
（caption 2.13、warning 2.79、success 2.28）全部被抬到下限之上；success 是绿族，
属于"不动颜色含义"的范围，它靠的是中性的不动 + 表面色略深一点的重新计算，不是改绿。

rc.5 新增的 Toast 动作、浮卡三层文字、主按钮文字都在门禁里：Toast 和浮卡在**浅色下也是深色卡片**，
它们的前景因此按卡片算而不是按纸面算——浅色 Toast 动作原先被算成 `#b13a2c`，在深色 Toast 上
只有 2.01:1，现在重新求解到 4.99:1（见生成器 `PAIR_FIXES`）。

`node tools/palette.mjs` 一次跑完所有配对，任何一组跌破下限就 `exit 1`；最弱的三组会打印出来。

## 背景图

默认不启用。背景层做两件事，**顺序就是可读性的保证**：

1. 一张图固定在视口上（不随会话滚动）；
2. 盖一层**同色表面色**，不透明度浅色 82% / 深色 88%，再叠 3px 模糊。

遮罩是**不透明基底的一部分**：图再花，文字永远读在遮罩上，而所有对比度配对就是按这个颜色算的。
模糊只是装饰，掉帧或不被支持都不影响可读性。

背景层依赖 DSH 自己的 DOM 属性，不依赖哈希类名，并做了三件事：

- 挂载前探测 `[data-conversation-content]` / `[data-chat-turn]`，找不到就**自我放弃并 warn**；
- 只清空四个真正画实色背景的容器的背景；
- `ctx.effect` 里注册清理，卸载时把 `<style>`、`data-dsh-cinnabar-bg` 属性和三个 CSS 变量全部回收。

**启用方式**：运行时设置 `globalThis.__CINNABAR_BACKGROUND__ = { url: "file:///..." }`（或 `data:` URL、
`http:` 地址）。旧名 `__INKSTONE_BACKGROUND__` 仍然认，迁移期不必改脚本。没有设置它就是纯色主题。
**这是全部——不读设置文件、不做界面**，因为你只说"图后面再找"。

## 从 0.4 升级

0.5 起包名、bundle id 和内部标识从 `inkstone` 改成 `cinnabar`，配色与行为不变。旧的
`localStorage` 开关（`dsh-theme-inkstone:enabled`）和 pre-0.4 的 `choice` 键会在首次启动时
迁移一次；背景图的旧全局名仍然可用。已经装进 profile 的需要把依赖名和软链换成新包名，
步骤见下一节。0.6 起浅色也有玻璃；开启背景图时浅色仍退回实心纸面。0.8 起多了一次启动时的
鲸鱼入场（默认开，设置行可关；系统设了「减少动效」时不播）。0.9 起侧栏里运行中的会话有朱砂
竖条。0.10 起消息正文多了阅读面排版（标题短线、引用纸色、表格账本、短分隔线、链接下划线），
跟主题开关一起启停，不需要额外设置。0.11 起**基线以桌面端 `app.asar` 里的 rc.5 为准**：
token 从 149 增到 165（rc.5 新增 Toast 动作、浮卡、卡片底色、图表色等），门禁从 38 组扩到 50 组，
深色强调色从 `#db6150`（4.51:1）提到 `#f07461`（5.70:1）拿到余量。同一版还加了纸纹与暖阴影：
消息行铺一层内联噪点，宿主的三档投影从黑色换成暖墨色（`tools/paper.mjs`），不新增 token。

## 安装

> **先确认目标 profile。** 桌面客户端（Electron）读的是 `desktop`，CLI 默认的 `web` 是另一套。
> 装错 profile 的症状很难查：服务端完全正常（层栈、软链、patch 全对），但界面毫无变化。
>
> 下文用 `<检出目录>` 指代本地检出。本机当前是 `E:\github_own\dsh-theme-inkstone`
> （目录名可以随时改成 `dsh-theme-cinnabar`，包 id 只认 `package.json`）。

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

**命令行 profile（`web`）**：

```sh
dsh plugin --profile web add <检出目录>
```

`dsh plugin` 是 pnpm 的转发器；装完它把包名加进该 profile 的 `dsh.profile.bundles` 层栈。
**重启对应进程后生效**——运行中的进程不会重读层栈。

卸载：`dsh plugin --profile <name> remove dsh-theme-cinnabar`，`ctx.effect` 精确回收两层。
desktop profile 同样要走界面或 pnpm。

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

## 动效与质感

全部来自一个 `<style>`（`tools/motion.mjs`），只用标准 CSS 选择器，不碰 DSH 的哈希类名。

| 效果 | 实现 | 退路 |
|---|---|---|
| 主题切换过渡 | `body` 与对话容器的 `background-color`/`color` 180ms 缓动 | 无（纯过渡） |
| 切换交叉淡入 | 优先 View Transitions：整页快照交给合成器做 240ms 交叉；过渡层垫旧表面色、拍新快照前冻结颜色过渡；不支持时退回 220ms 颜色过渡 | `prefers-reduced-motion` 时直接切换 |
| 选区色 | `::selection` 用朱砂暖调，替换浏览器默认蓝 | 无 |
| 焦点环 | `:focus-visible` 朱砂描边 + 28% 透明度光晕 | 无 |
| 消息上浮 | `[data-chat-turn]` 6px 上移淡入，220ms | 靠 DSH 属性，属性没了只是不播 |
| 进入动画 | 表面色遮罩 → 官方鲸鱼标记浮出 → 雾化散开 → 揭幕，1500ms，`pointer-events: none` | `animationend` 或 2.6s 兜底计时器移除；`prefers-reduced-motion` 时根本不挂载 |
| 面板弹出 | **不播**——菜单/对话框交给 DSH 自己的 40ms enter；主题层一碰它们，浮层的毛玻璃就没了（见约束 6） | — |
| 光标色 | `caret-color` 跟随强调色 | 无 |

**七条硬约束：**

1. **动效不影响可读性。** 选区是"文字背景"，所以它也要过门禁：浅色 `#ffbfb4` 上是
   12.0:1，深色 `#753930` 上是 8.4:1，都高于正文的 4.5 下限。这两个值由
   `deriveMotion()` 算出来并写进 `report.json`，不是手填的。
2. **尊重 reduced-motion。** 所有动画都在 `@media (prefers-reduced-motion: no-preference)`
   里；系统设了减少动效时，一切瞬间完成、无位移。
3. **不要逐元素过渡整棵树。** 第一版给所有元素挂 220ms 过渡，长会话里几百个元素同时
   动 `box-shadow`/`transform`，掉帧明显。现在优先 View Transitions：整页快照在合成器
   上交叉，主线程只做一次 token 写入。退回路径才用颜色过渡，并且必须**先挂属性、强制
   一次样式刷新**——宿主在 `setTheme` 里同步写 token，事后加类会和新值落进同一次样式
   计算，浏览器直接跳变，这就是"生硬"的根因。
4. **过渡层必须垫一块不透明的主题色，而且要用「旧」表面色。** UA 的交叉在中点时两帧
   各半透明，背后露出的不是页面背景而是画布；`color-scheme` 又在切换瞬间就翻了。所以
   在创建过渡**之前**把当前（旧）body 底色挂到 `--cinnabar-vt-bg`、垫在 `::view-transition`
   上：如果过渡层先于快照被画出来，它和当前页面同色，不会闪；中点会略偏旧色，但不会跳变。
   用新主题色垫底会变成整整一帧的白/黑闪。快照回调同时必须保持同步。
5. **拍新快照前必须冻结颜色过渡。** 宿主的按钮和导航行自带 `background-color`/`color`
   过渡：token 写入的同一刻它们从旧色开始动画，快照抓到的还是起始色；等交叉结束换回
   真实 DOM，它们才变成新色——看起来就是「这些地方比背景慢了一拍」。捕获前给 `body`
   挂 `data-dsh-vt-freeze`，把 `transition-duration`/`delay` 归零，颜色直接落到终值，
   过渡结束后再撤掉。
6. **不要给菜单/对话框挂入场动画。** DSH 的浮层材质是「70% 填充 + `backdrop-filter: blur(40px)`」，
   模糊就是它挡住背后列表的那层雾。只要在浮层根节点上动 `transform`/`opacity`，它当场变成
   自己的 backdrop root，模糊失效——面板退化成一层 70% 的淡色，背后的工作区列表、输入框里的
   模型名、发送按钮全都清晰透出来，和菜单文字互相打架。更糟的是 `animation-fill-mode: both`
   会让这个动画状态一直留着，模糊再也回不来（这就是「浮窗挡住文字」）。`backwards` 只能把
   问题缩到 140ms 入场那一下（结束时霜面会突然补上），而宿主自己已经有 40ms 的菜单入场，
   所以主题层干脆不碰浮层。`check.mjs` 有两条盯着：入场动画不许保留填充状态、菜单/对话框
   规则里不许出现 `animation`。
7. **入场遮罩必须自己收。** 它盖住的是已经画好的界面，一旦没被收掉就是整页不可见。所以 JS
   同时挂 `animationend` 和 2.6s 兜底计时器（后台标签页会把动画节流到不触发事件），卸载时也收。
   `check.mjs` 与 `smoke.mjs` 各有一条盯着这件事。

背景图也并进了同一个 `<style>`，卸载时整块回收。

## 液态玻璃（双色）

两套配方共用一份样式表（`tools/glass.mjs` → `lib/client.js` 里的 `GLASS_CSS`），都不新增
token、不改任何一组配对，结构也一样：填充 + 模糊 + 透镜边 + 朱砂辉光。

| 模式 | 填充 | 模糊 | 上下光边 | 辉光 |
|---|---|---|---|---|
| 暗色 · 墨玻璃 | 输入框色 88% | 26px + saturate 160% + brightness 0.94 | 白 26% / 黑 36% | 朱砂 22% |
| 浅色 · 宣纸玻璃 | 45% 纸白 + 55% 白，取 92% | 22px + saturate 130% | 朱砂 20% / 棕黑 10% | 朱砂 10% |

输入框是唯一的主角：它贴在会话底部，消息从它下面滚过。1px 的透镜边（mask 出 content-box）
是"玻璃"和"淡了"的分界：顶部亮边 + 底部暗边，暗示上方有光源。

**两种模式为什么参数不同。** 暗色的上界是纯白——亮照片、满屏白字的代码块被模糊摊平后
就是最坏的底，88% 让正文 7.8:1、次级文字 5.6:1。浅色的上界是纯黑——会话里可能滚过深色
图片；如果照搬 88%，次级文字只有 4.15:1。所以浅色取 92% 的「纸白 + 白」混合：亮度抬一档，
文字过 4.7:1，面板也比纸面略亮，边界清楚。材质感来自模糊、提亮和朱砂描边，不靠加大
透明度。

**浅色为什么在背景图开启时退回实心。** 背景图让输入框下面的底不可控，而浅色的可读性
前提本来就是"不透明纸面"。这时浅色那段选择器（带 `:not([data-dsh-cinnabar-bg])`）整段
失配，座位渐隐保留，输入框回到 `--dsw-specific-input-major`；暗色不受影响。

**为什么撤掉那层渐隐。** 输入框的座位上，DSH 垫了一段 36px 的渐隐（透明 →
`--dsw-alias-bg-base` 不透明），那是给**实心**输入框用的：没有它，滚动文字会直接撞进
输入框。玻璃自己就是可读性措施（填充 + 模糊，见下），留着那段渐隐等于把材质挡在
后面——所以玻璃生效时把它撤掉，文字这才真的从玻璃背面过。

**为什么没碰菜单。** 查基线时发现 `--dsw-menu-backdrop-filter: blur(40px) saturate(150%)`
和 `--dsw-menu-surface-fill` 本来就是 DSH 的菜单材质，菜单早就是雾面的；主题再覆盖一遍
只会把它做糊。`check.mjs` 里有一条专门盯着这件事：玻璃样式里出现菜单变量就报错。

**可读性怎么保证。** 两套配方各自叠在最坏底色上算。暗色取**纯白**：
`--dsw-specific-input-major`（#393733）取 88% 叠在 #fff 上得到 #514f4b，正文 7.78:1、
次级 5.56:1。浅色取**纯黑**：纸白混合色取 92%，正文 15.3:1、次级 4.7:1。
`check.mjs` 每次用 `tokens.json` 的当前值重算这四组，不信任这里写死的数字。

**退路两条**：`@supports not (backdrop-filter…)` 时回到不透明表面；
`prefers-reduced-transparency: reduce` 时整块材质撤掉。两条都只改玻璃自己的声明。

**已知取舍**：设置弹窗（`role=dialog`）和侧栏这一版没做。侧栏根节点没有稳定钩子
（类名哈希，`data-slot=sidebar` 是 `display:contents` 的空壳），而 `role=dialog` 在
DSH 里既可能是面板也可能是全屏遮罩——猜错的代价是整页糊一层。等有确定性钩子再加。
（会话行本身是例外：它有 `data-row-key`，「运行中的会话」那一层就落在行上；
但整列玻璃仍然没有落点。）
浅色玻璃在开启背景图时不出场，见上一段。

## 阅读面排版

配色收口之后，会话里剩下的问题是**形状**：DSH 自带的 Markdown 样式里，标题只是字号变大，
引用块是一条灰色边，表格只有每行一条细线，分隔线还是同一条细线。都不算错，但都不像"纸"。
这一层只负责画，不改字号、不改字体栈、不动排版 token，所以它和上面 165 个 token 完全不冲突。

| 元素 | 宿主原本 | 主题加了什么 |
|---|---|---|
| `h1` / `h2` | 32px 上 / 16px 下留白 + 字号 token | 标题下方一道 34×2 的朱砂短线，绝对定位画在已有下边距里，**标题不位移** |
| `blockquote` | 2px 灰边 + 左内边距 | 边线换朱砂，加纸色/收墨底，右侧两角圆角，上下补 8px 内边距 |
| 表格 | 表头底部 0.5px 灰线，行行一条 | 表头线换朱砂，奇数行纸色斑马，悬停再亮一档 |
| `hr` | 通栏 0.5px 线 | 收成一笔 64px 的短墨，左右渐隐；上下 32px 留白保持不动 |
| 图片 | 圆角 + 本体底色 | 加 0.5px 描边和一层暖色纸影 |
| 链接 | 悬停时才出现点状下划线 | 静止时一条与标题短线同色的朱砂下划线（WCAG 1.4.1 的可辨识性），悬停仍交回宿主的点线 |
| 行内代码 | 底色 + 描边 + 圆角 | 内底再加一道 12% 朱砂的压边，读起来像"排"进去的，不是"涂"上去的 |

### 作用域是这一层的硬约束

每条规则都以 `body [data-chat-turn]` 开头。这个属性是聊天包自己打在消息行上的，不是 CSS Module
哈希；它只出现在正文所在的 DOM 里，所以**设置面板、菜单、对话框、输入框全都碰不到这一层**。
`check.mjs` 有一条专门断言"每个选择器都带 `[data-chat-turn]`"，另一条断言样式表里不出现
菜单/对话框/输入框/材质覆盖——写错一条就红。`data-chat-turn` 哪天没了，这一层只是**静默失效**，
配色和玻璃照常工作。

### 引用块为什么浅深两套配方

| 模式 | 配方 | 引用里的链接 | 引用正文 | 次级文字 |
|---|---|---|---|---|
| 浅色 | 6% 朱砂叠在纸面上（`#f7e9e4`） | 5.18:1 | 15.94:1 | 4.91:1 |
| 深色 | 16% 纯黑向内收（`#1d1b18`） | 6.03:1 | 16.39:1 | 11.71:1 |

浅色必须是洗色：墨面上的强调色是亮珊瑚，洗到纸面上才读得出"这是引文"。

深色选收墨而不是洗色，**是一个设计选择，不是门禁逼出来的**。最早确实是门禁逼的：当时深色强调色
是偏暗的 `#db6150`，任何洗色都把底色抬向链接自己的亮度，3% 就让引用里的链接从 5.04:1 掉到
4.35:1。rc.5 对齐时把深色强调色提到 `#f07461`（5.7:1，见上一节），洗色已经能过门禁（4% 时
5.41:1）——但深色的代码块本来就比墨面**亮**（`#2a2824`），引用再洗一层就会和代码块归成同一类
"浮起来的块"。收墨让它变成唯一"凹进去"的一层，两种引用在深浅两边也就各自成立。

斑马行同理：宿主的三层浅色 token 在浅色下几乎同色（`#fcf7f0` 对纸面 `#faf7f2`），所以斑马不取
色阶，而是从纸面往"远离表面"的方向各挪一步——浅色压 2.5% 墨，深色提 5% 白。

### 它故意不做什么

- **不改 `--dsw-font-markdown-*`**。那 180 个变量是宿主的字号阶梯（定义在 shell 里，不在主题
  token 注册表里），覆盖它要连带处理字体回退、中文度量、以及设置里的字号偏好，是另一个决定。
  `check.mjs` 断言这一层里不出现 `--dsw-font-`。
- **不给浮层加动效**。表格悬停是这里唯一会动的属性，并且包在 `prefers-reduced-motion` 守卫里；
  菜单/对话框的毛玻璃问题见「动效与质感」第 6 条。
- **不改布局**。唯一增加高度的是引用块的上下 8px 内边距；标题短线是绝对定位，分隔线只改宽度。

## 纸纹与暖阴影

配色和排版都收口之后，剩下的问题是"材质"：一块纯色矩形读起来是屏幕，一条中性黑投影读起来是软件。
这一层补两个最便宜的材质线索，不动布局、不新增 token、不碰浮层的毛玻璃。

### 纸纹

消息行（`[data-chat-turn]`）的 **background-image** 铺一块 180×180 的 `feTurbulence` 噪点，
浅色 22% / 深色 16% 的矩形不透明度——实测在纸面上约 12 级、墨面上约 8 级亮度波动，够在长回答里
看出"纤维"，又不至于让细边框和正文打架。

三个实现决定：

- **画成背景图，不画成覆盖层。** 覆盖层要么压在文字上（模糊字形），要么要 `backdrop-filter` 采样——
  两者都和"可读性优先"打架。背景图天然在字形之下、在行的背景盒之内。
- **强度烘进 SVG 的 `rect` opacity。** CSS 的背景图没有独立透明度；每套配色各生成一张 180px 的
  data URI，比再加一个伪元素覆盖层便宜。
- **不用外链。** 噪点是内联 `data:image/svg+xml`；`check.mjs` 有一条断言它会拒绝任何非 `data:` 的 `url()`。

会主动退场的地方：开启背景图时（那一层已经在管"纸"）、`prefers-reduced-transparency: reduce` 时。

### 暖阴影

DSH 的三档投影是三个 CSS 变量：`--dsw-elevation-soft|panel|prominent`，值都是"一道 0.5px 描边 +
两遍近黑模糊"。这一层保留描边和几何，只把颜色换成暖墨：

| 变量 | 浅色阴影（墨） | 深色阴影（黑） |
|---|---|---|
| `soft` | `.12` + `.07` | `.45` + `.30` |
| `panel` | `.14` + `.08` | `.50` + `.34` |
| `prominent` | `.18` + `.10` | `.56` + `.40` |

**为什么带 `!important`。** 设计系统把这三个变量声明在 `body, body *` 上——是给**每个元素**各写一份，
不是靠继承；只写在 `body` 上的声明会被宿主写在每个后代上的那份盖掉。若宿主在主题之后重新注入样式表，
选择器打得再具体也可能输。所以这一层复述同一个 `body, body *` 选择器并加 `!important`；它只作用于
装饰性投影，而整张样式表在主题关闭时是 disabled 的，不会泄漏。

### 它故意不做什么

- **不碰浮层的材质。** 只改 `box-shadow`，不碰 `backdrop-filter` / `transform` / `opacity`——
  菜单和对话框的雾面不受影响。
- **不新增 token。** 噪点和阴影都不进 `overrideTokens`；它们是派生值，`check.mjs` 逐字节比对生成器。
- **不给正文加留白。** 纸纹是背景层，引用块的 8px 内边距是阅读面那一层的事。

## 怎么切换

设置 → 通用 里有一行「朱砂 · 主题」，标题前有一枚 12px 的朱砂方印（浅深跟随强调色）：

- **开关**：打开即用朱砂，关闭立刻回到 DSH 自带外观（token 层撤掉，动效/玻璃那张样式表整块停用）
- **浅色 / 深色**：开关打开时出现。点它写的就是 DSH 自己的主题偏好，和上方「外观」行是**同一个值**——
  两边谁点都同步，副标题随之显示「已启用「朱砂 · 深色」」
- **启动动画**：开关打开时出现（默认开）。关掉后下次启动直接进入界面；重新打开会当场播一次预览，
  因为它的效果要到下次启动才看得见
- 偏好是「跟随系统」时两个 chip 都不高亮，副标题写「已启用「朱砂」· 深浅跟随系统」

**装上默认就是开启。** 深浅不由朱砂自己记：DSH 的设置文档只持久化 `light` / `dark` / `system`，
所以朱砂把配色做成 token 层跟着这个偏好走，**选一次深色，之后每次启动都是深色**。

为什么不能像普通主题那样注册 `cinnabar-dark` 再 `setTheme()`：第三方 id 不写进设置文档，
`ThemeRuntime.adopt()` 每次拿到持久化快照都会把 preference 改回 `light`/`dark`/`system`，
启动时切过去的 id 几百毫秒后就被宿主覆盖回来——这就是「每次进来都要重新选」的根因。

## 装好之后怎么确认

控制台执行：

```js
getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base')
```

- `#faf7f2`（浅色）/ `#23201c`（深色）→ 生效
- `#fff` / `#151517` → 未生效，先查是不是装错了 profile

再查链接色 `--dsw-alias-link`：生效时是 `#c41002`（浅）/ `#db6150`（深），
未生效时是基线的 `#4176e6` / `#7aaaff`。

启动动画查这两个节点：启动后约 1.5 秒内 `document.querySelectorAll('.cinnabar-boot, .cinnabar-boot-mark')`
应该从有到无（纸层和鲸鱼层）。一直是空 = 开关关了、系统开了「减少动效」，或者样式层没生效（先看下面那行判断）。

两套玻璃都查输入框：

```js
getComputedStyle(document.querySelector('[data-composer-card]')).backdropFilter
```

- 深色：`blur(26px) saturate(1.6) brightness(0.94)` → 墨玻璃生效
- 浅色：`blur(22px) saturate(1.3)` → 宣纸玻璃生效
- 浅色 + 背景图，或未启用朱砂：`none`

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
getComputedStyle(document.querySelector('[data-chat-turn]')).backgroundImage.startsWith('url("data:image/svg+xml')
getComputedStyle(document.body).getPropertyValue('--cinnabar-shadow-panel').includes('var(--dsw-elevation-stroke)')
```

- `true` / `true` → 生效
- `false` → 样式表还是旧的（重启客户端），或这张表被关掉了


## 开发

```sh
node tools/palette.mjs        # 读基线 → 求解配色 → 跑门禁 → 写 tokens.json / report.json
node tools/build-client.mjs   # tokens.json → lib/client.js
node tools/check.mjs          # 50 项产物检查
node tools/smoke.mjs          # 41 项运行时冒烟（vm 里加载真实 bundle）
node tools/preview.mjs        # → preview.html
node tools/render-preview.mjs # → preview.png（Node 自绘 PNG，不经过浏览器）
npm run verify                # 以上全部
```

**没有打包步骤。** 纯配色主题用不到 React / JSX / 样式表导入，所以 `lib/client.js`
由 `tools/build-client.mjs` 拼装生成，签入仓库。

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

50 项，只证明磁盘上的产物互相自洽、且与已安装的 DSH 一致；玻璃和阅读面两组会重算颜色：

**基线来源**

桌面端把整套 DSH 打进 `resources/app.asar`（当前 0.2.2-rc.5），工具链通过 `tools/asar.mjs`
直接读这份归档——**不是** npm 全局的 CLI 安装。profile 是 `desktop` 且 `DSH_INSTALL_DIR`
指向 asar 时，基线必须来自 `desktop app.asar`，否则这一项直接红；`report.json` 里的
`baselineSource` 也一并核对，防止用旧基线生成的报告冒充当前构建。

**产物自洽**

1. `tokens.json` 名字合法、无重复键、每项都有 light/dark；
2. `tokens.json` 与当前生成器输出逐 token 一致；
3. `lib/client.js` 的两份调色板都与 `tokens.json` 完全一致；
4. `package.json` / `cordis.patch.yml` / bundle id 三者同名；
5. `exports` 指向的文件存在。

**与已安装 DSH 一致**

6. 每个 token 在已安装的 DSH 里仍然存在（升级后第一时间发现）；
7. 背景层依赖的四个 DOM 属性仍在对话包里；
8. 被清空背景的容器默认仍是 `var(--dsw-alias-bg-base)`；
9. 玻璃依赖的 `data-composer-card`、`--dsw-specific-menu`、`--dsw-menu-backdrop-filter`
   仍被对话包消费。

**运行时契约**（这几条都是踩过坑补上的）

10. `factory` 接收 `require`（否则整页崩）；
11. `apply` 的每一步都隔离（失败不波及宿主）；
12. 配色是 `overrideTokens` 的一层、不是第三方主题 id（第三方 id 是会话级的，重启会被 adopt 覆盖）；
13. 客户端 inject 了 `theme` 与 `slots`，装 token 层 + 设置行，记开关，写内置深浅偏好，
    迁移旧包开关与 pre-0.4 的 `choice` 键，chip 跟随实时偏好，样式表跟随开关；
14. 切换主题时优先走 View Transition（不支持才挂过渡并强制刷新）；`setTheme` 的包装在卸载时还原；
15. 宿主半侧仍是无副作用的空 `apply()`。

**可读性与动效**

16. 50 组会话配对全 PASS，且报告来自当前基线；
17. 选区色对文字的对比度过 4.5 下限；
18. 动效全部置于 `prefers-reduced-motion` 守卫内；
19. 入场动画不保留填充状态（幕布是唯一例外：它淡出后由 `animationend` 移除）；
20. 菜单/对话框规则里没有 `animation`（浮层材质归宿主，主题一碰就透字）；
21. 启动幕布只在页面加载时播一次（模块级 `bootPlayed`），且 `animationend` 与 2.6s 兜底两条回收路径都在；
22. 幕布同时遵守主题开关、启动动画开关与 reduced-motion；
23. 样式层可回收。

**液态玻璃**

24. `lib/client.js` 里的玻璃样式与 `tools/glass.mjs` 生成的一致（防手改漂移）；
25. 玻璃确实拼进了那个 `<style>`；
26. 每条玻璃规则都限定在明确配色下：暗色带 `data-ds-dark-theme`，浅色带 `:not([data-ds-dark-theme])` 且排除背景图；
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
36. 不重写 `--dsw-font-*`（字号阶梯归另一个决定，见「阅读面」一节）；
37. 唯一的过渡落在 `prefers-reduced-motion: no-preference` 守卫里；
38. 12 组着色面（深浅 × 引用块正文/次级/链接、斑马行正文/次级、悬停行正文）全部过门禁，
    且行由本次从 `tokens.json` 重算得出，不信任 `report.json` 里的旧值；
39. 派生颜色变量与生成器逐字节一致，且确实拼进了那个 `<style>`。

**纸纹与暖阴影**

40. `lib/client.js` 里的纸纹样式与 `tools/paper.mjs` 生成的一致；
41. 派生变量（噪点 data URI、三档阴影）与生成器逐字节一致；
42. 纸纹只落在 `[data-chat-turn]`，加上宿主自己的 `body` / `body *` 选择器，没有别的落点；
43. 噪点必须是内联 `data:` URI，不出现外部 `url()`；
44. 有 `prefers-reduced-transparency: reduce` 与背景图两条退场路径。

（其余为上面的产物/契约检查，合计 50 项。）

`node tools/smoke.mjs` 另跑 41 项运行时断言，`check.mjs` 看不到的那类问题归它：它用 Node 的
`vm` 加载**真实的** `lib/client.js`，配一份会像 `ThemeRuntime` 一样 `adopt()` 持久化偏好的桩，
验证 token 层装上、adopt 之后不被撤掉、开关真的能撤层和停样式表、点「深色」写的是内置偏好、
旧 key 迁移一次，以及卸载后 `<style>` 和层都收回。启动幕布那 9 条也在里面：节点挂上、带官方
鲸鱼路径、`animationend` 收得掉、关掉开关不挂、减少动效不挂、重新打开当场预览、卸载时一起撤走。
另有一条盯阅读面、一条盯纸纹：两块 CSS 和它们的变量必须真在同一张样式表里，而不是定义完忘了拼进去。

## 与基线的差异

| 项 | 结论 |
|---|---|
| 基线来源 | **以桌面端 `app.asar` 里的 rc.5 为准**，不是 npm 全局 CLI。工具链用 `tools/asar.mjs` 直接读归档；`check.mjs` 断言来源，防止对着另一份 DSH 通过检查 |
| 主题选择 | **不注册第三方 id**，改成一层 `overrideTokens`。第三方 id 是会话级的，`ThemeRuntime.adopt()` 会用持久化偏好覆盖它；朱砂的深浅沿用 DSH 的 `light`/`dark`/`system`，所以选择能被设置文档保存，重启即恢复 |
| 液态玻璃 | 两种配色各一层材质（暗色墨玻璃 / 浅色宣纸玻璃），**不新增 token**、不改配对；玻璃生效时撤掉输入框座位那层不透明渐隐；浅色开背景图时退回实心 |
| 状态色阶 | 完全保留基线。状态胶囊底色（`*-tertiary`）跟着色阶走，只换中性阶与强调色 |
| 代码块 | 9 个 Shiki token 对**改色后的代码块**重解对比度，不是复制基线的明度 |
| 字体 | 只覆盖 `--dsh-font-*` 默认栈，不替换成具体字体，机器缺字体时回落到系统栈 |
| 进入动画 | 基线没有。新增两层遮罩（表面色 + 官方鲸鱼标记 + 墨晕），每次加载播一次，默认开、设置行可关；不新增 token、不动配对 |
| 阅读面 | 基线只有字号与颜色。新增一层纯装饰排版（标题短线、引用纸色/收墨、表格账本、短分隔线、链接下划线、图片描边），**不新增 token**，全部由 `tools/prose.mjs` 从 token 派生并过门禁；改动只发生在 `[data-chat-turn]` 内 |
| 纸纹与暖阴影 | 基线是纯色表面和近黑投影。消息行铺一块内联 SVG 噪点（背景图，不压字），三档 `--dsw-elevation-*` 换成暖墨（保留 0.5px 描边）；**不新增 token**，强度由 `tools/paper.mjs` 派生，`check.mjs` 校验落点、离线与退场 |

## 已知限制

- **「跟随系统」不在朱砂这一行里。** 它和上方「外观」行是同一个偏好，去那里选更直接；
  朱砂这行只保留浅色/深色两个 chip，选中状态跟着偏好实时同步。
- **阅读面只覆盖消息行。** 作用域是 `[data-chat-turn]`，所以文档预览、轨迹面板、插件设置这些
  同样渲染 Markdown 的地方仍是宿主的排版——这是有意的取舍：那些面板的标题层级和这里不一样，
  硬套会把工具界面也改成"文章"。
- **纸纹也只覆盖消息行。** 侧栏、设置页、输入框仍是纯色表面。那些区域没有可靠的内容钩子，
  把噪点铺到整页要么被不透明容器挡住，要么需要把容器背景清空——后者是背景图那一层的做法，
  只为纸纹这么做不划算。
- **暖阴影带 `!important`。** 宿主把三档投影写在 `body, body *` 上（每个元素一份），普通声明
  盖不掉；只有投影受影响，正文、边框和浮层材质都不变。
- **阅读面的引用块会高 16px。** 上下各 8px 内边距是唯一会改变正文高度的地方；标题短线是绝对定位，
  分隔线只改宽度，所以长会话的节奏基本不动。
- **进入动画不是启动闪屏。** 插件在客户端启动后才执行，所以它盖在已经画好的壳上；进程启动到
  首帧之间那段（Electron 自身的白/黑闪）它盖不到。它不接收点击，约 1.5s 内自己撤走，卡住的风险
  由 `animationend` + 兜底计时器 + 卸载清理三重收口。
- **背景层是唯一的脆弱点。** 它依赖 DSH 的 DOM 属性；属性一改，图上不来（会 warn），但配色不受影响。
  `check.mjs` 第 7、9 项就是为了在升级后立刻告诉你。
- **背景图需要手动设置一个全局变量。** 没有设置界面——要的话得先确认 DSH 的设置项 API 再说。
- **浅色玻璃在开启背景图时不出场。** 背景图让输入框下面的底不可控，浅色退回实心纸面；
  暗色玻璃不受影响。
- **系统跟随的切换没有交叉淡入。** 交叉淡入挂在 `setTheme`（用户主动写偏好）上；系统
  配色翻转走的是 `publish()`，到我们手里时已经画完了。宿主若把 `setTheme` 设成不可写，
  包装会安静退回无过渡切换，不影响功能。
- **`--dsw-alias-label-primary` 只有一组值**，深色下要同时读在页面表面（17.8:1）和菜单分组标题、
  提示框这类近白/近黑浮层上。浮层上的配对已经在门禁里覆盖并通过；这不是拆分 token 的问题，
  而是这类浮层本来就该用 `--dsw-alias-tooltip-label` 之类的专用前景色。
- **依赖源码扫描。** 基线从已安装的 `dsh-client-ui-theme` 包里读；bundle 布局一变，
  生成器会**明确报错**而不是产出错色板。
