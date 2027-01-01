# `dsh-theme-kit` 通用主题引擎抽离蓝图

本文件定义如何将 `dsh-theme-cinnabar` 中与“朱砂”审美无关的工程基础设施抽离为独立的 `dsh-theme-kit` 工具包，让 DSH 社区其他高质量主题也能开箱获得 `asar` 基线读取、OKLCH/WCAG/APCA 求解与门禁、宿主契约巡检和无头视觉回归矩阵。

## 抽离边界

### 1. 可直接抽离为 `dsh-theme-kit` 的通用模块

| 当前文件 | 职责 | 对外 API 建议 |
|---|---|---|
| `tools/asar.mjs` | 零依赖 Electron `app.asar` 只读解析器 | `readTextSmart`, `listDirSmart`, `splitAsarPath` |
| `tools/baseline.mjs` | 自动定位 DSH 桌面端/npm `dsh-client-ui-theme` 并抽取 token 与样式表 | `locateThemePackage`, `readBaseline`, `readClientBundle` |
| `tools/color.mjs` | OKLCH ↔ sRGB、透明合成、WCAG 2.1、APCA-W3 `0.0.98G-4g` | `parseColor`, `toOklch`, `oklchToSrgb`, `contrast`, `apcaContrast`, `remap` |
| `tools/png.mjs` | 零依赖 PNG 编解码与像素差分热力图 | `encodePng`, `decodePng`, `diffPng` |
| `tools/cdp.mjs` | 基于 Node 22+ 原生 `WebSocket` 的轻量 CDP 客户端 | `Cdp` |
| `tools/host-drift.mjs` | 宿主 DOM 契约检查、Token Diff、JSON/Markdown 漂移报告 | `dsh-theme-kit drift` CLI |
| `tools/regression.mjs` | 无头 Chromium 视口/DPR/点缀色视觉回归与 `--compare` 差分 | `dsh-theme-kit regress` CLI |
| `tools/bench-perf.mjs` | 长会话滚屏 / 流式 `RecalcStyleDuration` / 切换耗时基准 | `dsh-theme-kit bench` CLI |

### 2. 留在主题仓库（如 `dsh-theme-cinnabar`）的审美层

- `tools/palette.mjs` 中的色系参数（`FAMILIES`、`ACCENTS`、`SURFACES`、`SEMANTIC_HUES`、`DIFF_SURFACES`、`SHIKI_ROLES`）；
- 全部视觉装饰层生成器：`glass.mjs`、`prose.mjs`、`identity.mjs`、`round.mjs`、`toolrow.mjs`、`workbench.mjs`、`stamp.mjs`、`codeblock.mjs`、`toc.mjs`、`hero.mjs`、`paper.mjs`、`details.mjs`、`motion.mjs`、`running.mjs`；
- 主题自有客户端交互（`src/client.js`）、品牌资产（`assets/icon-180.png`、`whale.mjs`）与多语言文案（`locale/*.json`）。

## 推荐包结构

```text
dsh-theme-kit/
  src/
    asar.mjs
    baseline.mjs
    color.mjs
    png.mjs
    cdp.mjs
    drift.mjs
    regression.mjs
    bench.mjs
  bin/
    dsh-theme-kit.mjs   # drift / regress / bench / audit-apca
  package.json          # zero runtime dependencies, Node >= 22
```

## 迁入原则

1. 保持**零运行时依赖**，不把 Playwright / Sharp / Canvas 拉进主题开发链路；
2. 先在 `dsh-theme-cinnabar` 内保持单仓稳定（避免在 DSH 0.4 正式版定型前过早拆分带来双仓维护税）；
3. 待 DSH `0.4.0` 正式版发布并完成 `dsh-theme-cinnabar v1.0.0` 收口后，再将上述 8 个模块原样迁移并接入 `dsh-theme-kit`。
