# dsh-theme-cinnabar

[中文](README.md) | **English**

**Warm paper-and-ink theme for DeepSeek Harness** — four WCAG-gated Chinese stationery accents (**Cinnabar / Indigo / Bamboo Green / Pine Soot**) plus a **BYO OKLCH custom hue solver**, orthogonal **paper/ink surfaces** (`Xuan / Plain / Warm Ink / Obsidian`), multi-surface dual-scheme liquid glass (**Off / Soft / Crystal**), baked seamless PNG grain, full DSH 0.4 workbench/status/shortcut integration, **zh/en/ja** i18n, and JSON recipe export/import.

[Live Theme Playground](https://xerxescom.github.io/dsh-theme-cinnabar/) · [Quick Install](#quick-install) · [Highlights](#highlights) · [Platform Support](#platform-support)

| Light · Paper (`#faf7f2`) | Dark · Warm Ink (`#23201c`) |
| :---: | :---: |
| ![Light paper conversation](assets/screenshots/light.png) | ![Dark warm-ink conversation](assets/screenshots/dark.png) |

![Welcome hero whale seal · Light / Dark](assets/screenshots/welcome.png)

![Four WCAG-gated stationery accents: Cinnabar / Indigo / Bamboo Green / Pine Soot](assets/screenshots/accents.png)

## Quick Install

### Desktop (Recommended)

1. Open DeepSeek Harness Desktop and go to **Plugins → Discover**
2. Search for **`dsh-theme-cinnabar`** (or **`朱砂`**)
3. Install and **restart the client**

The theme is enabled by default. Open **Settings → General → 朱砂 · 主题** to turn it off, pick an accent color, or toggle optional layers individually.

### Web & CLI Profiles

```sh
dsh plugin --profile web add dsh-theme-cinnabar
```

Replace `web` with any other CLI-managed profile name, then restart the process. (The `desktop` profile is locked by Electron, so install via **Plugins → Discover**.)

## Highlights

- **4 accents × 4 surfaces (16/16 matrix PASS)**: `朱砂` Cinnabar, `靛青` Indigo, `竹青` Bamboo Green, and `松烟` Pine Soot paired orthogonally with **Xuan Paper / Plain Paper** (light) and **Warm Ink / Obsidian Ink** (dark) — **82/82** WCAG 2.1 contrast pairs across **189** tokens, **18** Shiki syntax tokens, **12** prose checks, plus **APCA-W3 `0.0.98G-4g`** dual-track audit.
- **BYO OKLCH accent & recipes**: Built-in zero-dependency OKLCH solver (`0°–355°`, verified `72/72` across 36 hue angles × light/dark) and portable `v: 1` JSON recipe export/import.
- **37.8× faster streaming**: Round-frame closing markers moved off Blink sibling `:has()` to a non-subtree `MutationObserver`, dropping 60-turn streaming `RecalcStyle` from `+582ms` to **`+15.4ms`**. Single static `<style>` switched purely via `body[data-cinnabar-*]` attributes with View Transitions.
- **Full DSH 0.4 workbench & shortcuts**: Direct `ctx.uiSession.sessionStatus`, `ctx.shortcuts` (4 optional commands), **workspace-aware accents**, **3 scene presets**, optional **per-scheme preference**, 6 warm file-diff tokens, plan/subagent/team surfaces, and Dockkit active-tab bookmark rules.
- **Trilingual `zh / en / ja` & Playground**: Full key-parity dictionaries, Hanzi (`误`/`断`) vs Latin (`ERR`/`CUT`) state stamps, bilingual GitHub Pages **Theme Playground** with live WCAG/APCA lamps, CVD & high-contrast simulators, and one-click recipe/CSS export.

## Platform Support

The plugin targets `platform: "web"` (`dsh-theme-cinnabar` works on both Electron Desktop and `web` / CLI-managed profiles). Automated DOM probes, contrast gates, and visual regressions are verified against the **desktop Electron `app.asar` baseline**; `web` profile users can install via `dsh plugin --profile web add dsh-theme-cinnabar` and report any UI differences via Issues.

## License & Brand

MIT. The whale mark used in the entrance animation and welcome hero is taken from DeepSeek Harness's own `welcome-brand.svg` and remains a trademark of DeepSeek. See [NOTICE](NOTICE) for details.
