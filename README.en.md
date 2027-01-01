# dsh-theme-cinnabar

[中文](README.md) | **English**

A paper-and-ink theme for DeepSeek Harness. Choose Xuan or Plain Paper for light mode and Warm Ink or Obsidian for dark mode. Give each workspace a distinct accent, or remember a different accent and glass setting for each mode.

[Changes in 0.20.0](CHANGELOG.md#0200) · Restart the desktop app after upgrading.

[Live Theme Playground](https://xerxescom.github.io/dsh-theme-cinnabar/) · [Quick Install](#quick-install) · [Highlights](#highlights) · [Platform Support](#platform-support)

| Light · Paper (`#faf7f2`) | Dark · Warm Ink (`#23201c`) |
| :---: | :---: |
| ![Light paper conversation](assets/screenshots/light.png) | ![Dark warm-ink conversation](assets/screenshots/dark.png) |

### Two ways to set up the same theme

The light card uses the reading preset, with grain on and glass and round frames off. The dark card pairs Indigo with crystal glass. The workspace row lets you override the global accent for one project.

![Right-aligned controls on the light and dark settings cards](assets/screenshots/settings.png)

### The whale seal at startup

The seal and ink wash use the active accent. The whale takes its color from the paper. This frame shows the animation at 350 ms. Turn the startup animation off and back on to replay it.

![Cinnabar on Xuan Paper and Indigo on Warm Ink at startup](assets/screenshots/startup.png)

<details>
<summary>Compare the four accents and both welcome screens</summary>

![Cinnabar, Indigo, Bamboo Green and Pine Soot](assets/screenshots/accents.png)

![Light and dark welcome screens](assets/screenshots/welcome.png)

</details>

The [screenshot script](tools/screenshots.mjs) renders sample conversations with desktop DSH styles and the current theme. The settings cards use the client component. Fonts, scale and the host version can affect the appearance.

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

- **Appearance.** Combine four accents with four light and dark surfaces. Each accent passes 82 contrast checks. The palette report also includes APCA measurements.
- **Reading.** Use one of three presets, then adjust glass, paper grain and round frames independently. Local controls update immediately. In a 60-turn streaming benchmark, additional style recalculation time fell from about 582 ms to 15.4 ms.
- **Startup.** The animation lasts about 1.05 seconds. Click or press a key to skip it. It also skips background launches and respects reduced motion.
- **Workbench.** File diffs, plans, subagent cards and active tabs share the theme. Four optional commands are available for custom keyboard shortcuts.
- **Languages and recipes.** Desktop settings support Chinese, English and Japanese. Choose Chinese or Latin status stamps. The bilingual Theme Playground provides custom hue controls, contrast measurements, color vision simulations and JSON or CSS export. Existing custom colors and the `v: 1` recipe API remain supported.

## Platform Support

The plugin targets `platform: "web"` (`dsh-theme-cinnabar` works on both Electron Desktop and `web` / CLI-managed profiles). Automated DOM probes, contrast gates, and visual regressions are verified against the **desktop Electron `app.asar` baseline**; `web` profile users can install via `dsh plugin --profile web add dsh-theme-cinnabar` and report any UI differences via Issues.

## License & Brand

MIT. The whale mark used in the entrance animation and welcome hero is taken from DeepSeek Harness's own `welcome-brand.svg` and remains a trademark of DeepSeek. See [NOTICE](NOTICE) for details.
