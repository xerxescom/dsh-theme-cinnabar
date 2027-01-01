# 1.x 兼容性与语义化版本承诺

从 `v1.0.0` 起，`dsh-theme-cinnabar`（朱砂）遵循 [SemVer 2.0.0](https://semver.org/)，并承诺在所有 `1.x` 版本内保持下列契约向后兼容。

## 1. 版本策略

- **PATCH（`1.x.y`）**：修复对比度退化、DSH 兼容补丁、文档/翻译修正、无视觉破坏的性能优化。
- **MINOR（`1.x.0`）**：新增可选点缀色/基底/预设/快捷键、新增 DSH 工作台表面适配、扩展配方字段（保持旧配方可导入）。
- **MAJOR（`2.0.0`）**：移除或重命名下述持久化键、CSS 变量、属性名，或放弃当前受支持的 DSH 主版本范围。

## 2. 稳定 `localStorage` 键

| 键名 | 取值 | 默认值 | 说明 |
|---|---|---|---|
| `dsh-theme-cinnabar:enabled` | `"true"` / `"false"` | `"true"` | 主题总开关 |
| `dsh-theme-cinnabar:motion` | `"true"` / `"false"` | `"true"` | 约 1.05 秒的启动落印动画 |
| `dsh-theme-cinnabar:accent` | `"cinnabar"` / `"indigo"` / `"pine"` / `"ink"` / `"custom"` | `"cinnabar"` | 全局点缀色 |
| `dsh-theme-cinnabar:custom-hue` | `"0"`–`"359"` | `"30"` | 自定义 OKLCH 色相 |
| `dsh-theme-cinnabar:surface-light` | `"xuan"` / `"sujian"` | `"xuan"` | 浅色纸面基底 |
| `dsh-theme-cinnabar:surface-dark` | `"warm"` / `"obsidian"` | `"warm"` | 深色墨面基底 |
| `dsh-theme-cinnabar:glass` | `"false"` / `"true"` / `"crystal"` | `"true"` | 液态玻璃档位（兼容 `"off"` 读取） |
| `dsh-theme-cinnabar:paper` | `"true"` / `"false"` | `"true"` | 无缝 PNG 纸纹 |
| `dsh-theme-cinnabar:round` | `"true"` / `"false"` | `"true"` | 回合版框 |
| `dsh-theme-cinnabar:stamp` | `"hanzi"` / `"latin"` | `"hanzi"` | 状态印章（`误/断` 或 `ERR/CUT`） |
| `dsh-theme-cinnabar:per-scheme` | `"true"` / `"false"` | `"false"` | 浅深独立记忆点缀色与玻璃 |
| `dsh-theme-cinnabar:scheme-prefs` | JSON `{ light, dark }` | `null` | 浅深独立配色存档 |
| `dsh-theme-cinnabar:workspace-accents` | JSON `{ [workspaceId]: accentId }` | `{}` | 工作区专属点缀色绑定 |

## 3. 稳定 `body` 状态属性

- `data-cinnabar-accent="indigo|pine|ink"`（缺省为 `cinnabar`）
- `data-cinnabar-surface-light="sujian"`（缺省为 `xuan`）
- `data-cinnabar-surface-dark="obsidian"`（缺省为 `warm`）
- `data-cinnabar-glass="off|crystal"`（缺省为 `standard`）
- `data-cinnabar-paper="off"`（缺省开启）
- `data-cinnabar-round="off"`（缺省开启）
- `data-cinnabar-stamp="latin"`（缺省为 `hanzi`）

关闭主题或卸载插件时，上述全部属性必须被 100% 清除。

## 4. 稳定 `--cinnabar-*` 自定义属性

- 选区与焦点：`--cinnabar-selection`、`--cinnabar-selection-text`、`--cinnabar-focus-halo`
- 阅读面：`--cinnabar-prose-quote-bg`、`--cinnabar-prose-quote-rule`、`--cinnabar-prose-head-rule`、`--cinnabar-prose-code-edge`
- 纸纹与阴影：`--cinnabar-grain`、`--cinnabar-grain-tile`、`--cinnabar-shadow-soft`、`--cinnabar-shadow-panel`、`--cinnabar-shadow-prominent`
- 高对比覆写：`--cinnabar-access-link`（及其余 `--cinnabar-access-*`）

## 5. JSON 配方 Schema（`v: 1`）

桌面设置卡已移除开发版的「自定义与配方」区块。在线调色工坊支持导出配方，客户端保留 `exportRecipe()` 和 `importRecipe()` 接口及旧色相存储。显式指定不支持的版本时，导入会被拒绝，当前设置保持不变。

```json
{
  "v": 1,
  "accent": "cinnabar",
  "customHue": 30,
  "surface": { "light": "xuan", "dark": "warm" },
  "layers": { "glass": "standard", "paper": true, "round": true },
  "stamp": "hanzi",
  "perScheme": false,
  "motion": true,
  "workspaceAccents": {}
}
```

所有字段均支持部分导入（缺失字段保留当前值，非法取值自动回退并安全拒绝无效 JSON）。`1.x` 保证 `v: 1` 配方持续可导入。
