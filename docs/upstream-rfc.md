# DSH 上游主题契约改进建议（RFC 草案）

本文件整理了 `dsh-theme-cinnabar`（朱砂）在适配 DeepSeek Harness `0.2.2-rc.5` → `0.4.0-rc.2` 过程中积累的实测证据与克制的上游改进建议，供向 DSH 仓库提交 Issue / RFC 时直接引用。

## RFC-1：修复桌面端（Electron）插件 `client-hmr` 热重载

- **现状**：DSH 已实现 `client-hmr`（每 500ms 轮询插件 bundle mtime 并通过 `/plugins/events` 推送 `rebuilt`），但在 Electron 桌面构建（`0.4.0-rc.2`）中实测未触发浏览器侧 `entries.reload(id, rev)`，开发者与用户修改或更新客户端主题 bundle 后必须完整重启桌面客户端。
- **影响**：主题调色、材质调试与插件更新周期拉长，且用户在升级主题后容易误判“没生效”。
- **建议**：在桌面端补齐 `client-hmr` 事件转发链路，或在插件管理器提示“此插件需要重启生效”的明确状态徽标。

## RFC-2：稳定 DOM 主题契约（`data-*` 与插槽承诺）

- **现状**：绝大多数区域已有确定性 `data-*` 属性，本仓库在 [tools/host-contract.mjs](../tools/host-contract.mjs) 登记了 21 组契约并通过 `host-drift.yml` 每日巡检；但仍有少数区域缺少语义钩子：
  - 欢迎页标题与徽标行（目前仅能从 `[data-slot="conversation.hero.brand.mark"]` 使用 `:has()` 向上反查结构）；
  - 通用侧栏与设置面板外层容器（纸纹目前只能落在 `[data-conversation-scroll]`）。
- **建议**：在 `@deepseek-ai/dsh-client-ui-*` 中将核心布局容器、欢迎页标题与常用语义卡片的 `data-*` 属性纳入文档化主题契约，并在破坏性重命名时提前一个 minor 版本发布弃用公告。

## RFC-3：集成终端暴露 16 色 ANSI CSS 变量接口

- **现状**：经审计 DSH `0.4.0-rc.2` 的 `dsh-client-ui-sidebar-terminal`（`client.terminal.js`），`TerminalTheme.update(background, foreground)` 仅读取 `._70dcBq_screen` 上的 `--dsw-alias-bg-base` 与 `--dsw-alias-label-primary`，并未向 CSS 暴露 16 色 xterm ANSI 槽位（`black`–`brightWhite`、`cursor`、`selectionBackground`）。
- **影响**：暖纸/暖墨主题无法在不 monkey-patch xterm 实例的前提下统一终端语法高亮色盘，导致终端 ANSI 配色与 Shiki/JSON 树风格割裂。
- **建议**：在 `TerminalTheme` 中支持读取可选 CSS 变量（如 `--dsw-terminal-ansi-0` ~ `--dsw-terminal-ansi-15`、`--dsw-terminal-cursor`、`--dsw-terminal-selection-bg`），缺失时保持 xterm 默认值，零破坏性且完全兼容现有 `overrideTokens()`。

## RFC-4：剩余字面量语义色 Token 化与插件持久化存储 API

- **实测数据**：通过 `node tools/host-drift.mjs --json` 对 `0.4.0-rc.2` `app.asar` 的扫描，仍存在 **13 个**未纳入主题覆盖的字面量 semantic token（非 `var(--dsw-static-*)` 引用）。
- **建议**：
  1. 将组件级硬编码色与剩余字面量 semantic token 收敛到语义色阶别名，便于 `overrideTokens()` 统一换肤；
  2. 提供官方插件级持久化 KV API（按插件 ID 命名空间隔离），减少主题插件直接依赖 `localStorage` 带来的跨 profile 同步与清理限制。
