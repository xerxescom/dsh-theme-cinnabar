# dsh-theme-cinnabar

[中文](README.md) | **English**

**Warm paper-and-ink theme for DeepSeek Harness** — four WCAG-gated Chinese stationery accents (**Cinnabar / Indigo / Bamboo Green / Pine Soot**), multi-surface dual-scheme liquid glass (**Off / Soft / Crystal**), subtle paper grain, deep DSH 0.4 workbench/status/locale integration, and independent toggles for optional layers. One-click toggle in Settings that preserves your light/dark preference across restarts.

[Live Interactive Demo](https://xerxescom.github.io/dsh-theme-cinnabar/) · [Quick Install](#quick-install) · [Highlights](#highlights) · [Platform Support](#platform-support)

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

- **4 WCAG-gated stationery accents**: `朱砂` Cinnabar (`#c41002` / `#f07461`), `靛青` Indigo (`#066cb3` / `#5db1fc`), `竹青` Bamboo Green (`#037649` / `#43c686`), and `松烟` Pine Soot (`#6b5b40` / `#b6a993`). Every preset shares the warm paper/ink neutral ladder and passes all **72/72** contrast pairs across **181** tokens, **18** Shiki syntax tokens, and **12** tinted prose checks.
- **Persistent light/dark preference**: Implemented as a single `overrideTokens` layer on top of DSH's built-in `light` / `dark` / `system` themes rather than a session-scoped third-party theme ID — choose Dark once and it stays Dark after restart.
- **Independent layer toggles**: Keep what you love and turn off what you don't — **Liquid Glass** (**Off / Soft / Crystal**), **Paper grain**, **Round turn frames**, and the **1.5s whale-mark entrance animation** each have a persistent control in Settings.
- **Multi-surface dual-scheme liquid glass**: Smoked ink glass in dark mode and warm paper glass in light mode across the composer, takeover cards (approval/question/plan-review), stack bars (goal/queue dock), session panel, settings modal (with softened inner cards), and dockkit floating windows — with full opaque fallbacks for reduced transparency and unsupported engines. Menus keep DSH's native frosted material.
- **DSH 0.4 workbench & live cues**: Direct `ctx.uiSession.sessionStatus` subscription (running, pending approval, completion unread/failed bars), live bilingual `ctx.locale` switching (`zh`/`en`), dedicated `plugins.bundle.config` settings page, accent-tinted CodeMirror 6 selection, warm JSON tree tokens, and Dockkit active-tab bookmark rules.
- **Reading surface & accessibility**: Serif headings with short rules, tinted/recessed blockquotes, ledger tables, `TS`/language seals on code blocks, `误`/`断` state stamps on error/truncated turns; `prefers-contrast: more` raises contrast floors, `forced-colors` removes grain, and `prefers-reduced-motion` skips animations.

## Platform Support

The plugin targets `platform: "web"` (`dsh-theme-cinnabar` works on both Electron Desktop and `web` / CLI-managed profiles). Automated DOM probes, contrast gates, and visual regressions are verified against the **desktop Electron `app.asar` baseline**; `web` profile users can install via `dsh plugin --profile web add dsh-theme-cinnabar` and report any UI differences via Issues.

## License & Brand

MIT. The whale mark used in the entrance animation and welcome hero is taken from DeepSeek Harness's own `welcome-brand.svg` and remains a trademark of DeepSeek. See [NOTICE](NOTICE) for details.
