/**
 * The client half, as real JavaScript.
 *
 * This file is checked in and `node --check` runs on it as-is: the placeholders
 * (`__PALETTE_LIGHT__`, `__MOTION_CSS__`, …) are plain identifiers, so any
 * bracket or quote mistake is reported against THIS file and this line, not
 * against a string array in a generator. `tools/build-client.mjs` reads it,
 * substitutes the generated values and writes `lib/client.js`.
 *
 * Rules for editing:
 *   - Everything before the `window.__ModuleLoader__.load({` line is dropped by
 *     the build, so it is documentation only.
 *   - Placeholder values are injected as JSON strings or template literals; a
 *     value that contains a backtick or `${` cannot travel in a template and the
 *     build refuses it.
 *   - No imports: the module table hands the factory its `require`.
 */

window.__ModuleLoader__.load({
	id: __PACKAGE_ID__,
	// `require` is the factory's parameter, not a global: the module table hands it
	// aliases for the baseline runtime (react among them). Arrow-omitting it makes
	// every require() inside throw a ReferenceError at apply time.
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const SOURCE = __SOURCE__;
		/** localStorage holds the on/off switch only; the scheme is the settings document's. */
		const STORAGE_KEY = "dsh-theme-cinnabar:enabled";
		/** The first-load curtain has its own switch: it is not part of the palette. */
		const MOTION_KEY = "dsh-theme-cinnabar:motion";
		/** Accent preset id (cinnabar / indigo / pine / ink / custom). */
		const ACCENT_KEY = "dsh-theme-cinnabar:accent";
		/** Custom BYO OKLCH hue (0–359). */
		const CUSTOM_HUE_KEY = "dsh-theme-cinnabar:custom-hue";
		/** Optional per-workspace accent overrides ({ [workspaceId]: accentId }). */
		const WORKSPACE_ACCENTS_KEY = "dsh-theme-cinnabar:workspace-accents";
		/** Orthogonal paper/ink surface preset ids. */
		const SURFACE_LIGHT_KEY = "dsh-theme-cinnabar:surface-light";
		const SURFACE_DARK_KEY = "dsh-theme-cinnabar:surface-dark";
		/** Independent switches for optional decorative layers. */
		const PAPER_KEY = "dsh-theme-cinnabar:paper";
		const ROUND_KEY = "dsh-theme-cinnabar:round";
		const GLASS_KEY = "dsh-theme-cinnabar:glass";
		/** Optional state-stamp script style ("hanzi" | "latin"). */
		const STAMP_KEY = "dsh-theme-cinnabar:stamp";
		/** Optional per-scheme accent & glass memory (light/dark decoupled). */
		const PER_SCHEME_KEY = "dsh-theme-cinnabar:per-scheme";
		const SCHEME_PREFS_KEY = "dsh-theme-cinnabar:scheme-prefs";
		/** Body attributes driving the single static stylesheet (no full CSS rewrites). */
		const ATTR_ACCENT = "data-cinnabar-accent";
		const ATTR_SURFACE_LIGHT = "data-cinnabar-surface-light";
		const ATTR_SURFACE_DARK = "data-cinnabar-surface-dark";
		const ATTR_PAPER = "data-cinnabar-paper";
		const ATTR_ROUND = "data-cinnabar-round";
		const ATTR_GLASS = "data-cinnabar-glass";
		const ATTR_STAMP = "data-cinnabar-stamp";
		const GLASS_MODES = ["off", "standard", "crystal"];
		/** One-click scene presets orthogonal to the chosen accent. */
		const PRESETS = {
			study: { glass: "standard", paper: true, round: true },
			reading: { glass: "off", paper: true, round: false },
			crystal: { glass: "crystal", paper: true, round: true },
		};
		const PRESET_ORDER = ["study", "reading", "crystal"];
		/** Curtain runtime is 1080ms of mark + 420ms of lift; the fallback only exists for a throttled tab. */
		const BOOT_FALLBACK_MS = 2600;
		const BOOT_CLASS = "cinnabar-boot";
		const SVG_NS = "http://www.w3.org/2000/svg";
		/** The official whale mark, sliced out of DSH's own brand artwork (tools/whale.mjs). */
		const WHALE_VIEWBOX = __WHALE_VIEWBOX__;
		const WHALE_PATH = __WHALE_PATH__;
		/** Pre-0.4 key under the old package name, which stored a scheme id. */
		const LEGACY_KEY = "dsh-theme-inkstone:choice";
		/** The old package name's on/off switch, carried to STORAGE_KEY once. */
		const LEGACY_ENABLED_KEY = "dsh-theme-inkstone:enabled";

		/**
		 * The motion layer, embedded rather than fetched: it is static text that the
		 * bundle already carries, and a second network round-trip would flash an
		 * unthemed frame on every load.
		 * Colours reach it as the --cinnabar-* variables below, so the CSS itself has
		 * no literals that could drift from the palette.
		 */
		const MOTION_VARIABLES = __MOTION_VARIABLES__;
		const MOTION_CSS = __MOTION_CSS__;

		/**
		 * The liquid-glass material, standard and crystal intensities. Kept as its own
		 * sheets so the whole effect can be found, read and removed in one place — and
		 * because template literals keep the CSS legible in the bundle (see tools/glass.mjs).
		 */
		const GLASS_CSS = __GLASS_CSS__;
		const GLASS_CRYSTAL_CSS = __GLASS_CRYSTAL_CSS__;
		const RUNNING_CSS = __RUNNING_CSS__;

		/**
		 * The reading surface. Same split as the motion layer: derived colours as
		 * variables, the sheet itself free of literals. Every rule in it is scoped to
		 * [data-chat-turn], so it cannot reach a menu, a dialog or the composer.
		 */
		const PROSE_VARIABLES = __PROSE_VARIABLES__;
		const PROSE_CSS = __PROSE_CSS__;

		/**
		 * Who is speaking: the user message as a margin note, not a chip.
		 * Kept apart from the reading surface because it changes layout, not just ink.
		 */
		const IDENTITY_CSS = __IDENTITY_CSS__;

		/**
		 * One question and one answer, framed together. The frame is what makes a
		 * round findable in a column of five. See tools/round.mjs.
		 */
		const ROUND_CSS = __ROUND_CSS__;
		const TOOLROW_CSS = __TOOLROW_CSS__;
		const WORKBENCH_CSS = __WORKBENCH_CSS__;

		/**
		 * Exceptional states — a failed turn, a truncated one — get a seal.
		 * Two rules, no animation; see tools/stamp.mjs for why only these two.
		 */
		const STAMP_CSS = __STAMP_CSS__;

		/**
		 * The code block's banner: a small language seal and a hairline; the copy
		 * and wrap actions wait for the pointer. See tools/codeblock.mjs.
		 */
		const CODEBLOCK_CSS = __CODEBLOCK_CSS__;

		/**
		 * The sidebar as a contents page: a hairline per entry and a short stroke
		 * under the open session. See tools/toc.mjs.
		 */
		const TOC_CSS = __TOC_CSS__;

		/**
		 * The empty-session hero: the whale stamped as a seal, plus a colophon rule.
		 * Keyed on the brand-mark slot; see tools/hero.mjs.
		 */
		const HERO_CSS = __HERO_CSS__;

		/**
		 * The paper layer: a noise tile on message rows (a background image, so it
		 * never blurs glyphs) and warm versions of the host's three elevation shadows.
		 * The shadow override restates the host's own `body, body *` selector because
		 * the design system declares those variables per element, not by inheritance.
		 */
		const PAPER_VARIABLES = __PAPER_VARIABLES__;
		const PAPER_CSS = __PAPER_CSS__;

		/**
		 * The finish layer: scrollbar hover/active in cinnabar, task-list
		 * checkboxes on the accent, and a keycap for raw-HTML kbd. It restates no
		 * geometry — the host's 5px pill and its clip stay exactly as they are.
		 */
		const DETAILS_CSS = __DETAILS_CSS__;

		/**
		 * The accessibility layer: raised floors under prefers-contrast: more and
		 * the grain opt-out under forced-colors. !important is structural — the
		 * normal layer is published on this same body element.
		 */
		const ACCESS_VARIABLES = __ACCESS_VARIABLES__;
		const ACCESS_CSS = __ACCESS_CSS__;

		/**
		 * The two palettes. Each is a full set of resolved values for ONE colour
		 * scheme; PALETTE below folds them into the { light, dark } pairs the theme
		 * service resolves against whichever built-in scheme is active.
		 */
		const PALETTE_LIGHT = __PALETTE_LIGHT__;

		const PALETTE_DARK = __PALETTE_DARK__;

		/**
		 * Fold the two palettes into the one { light, dark } token layer the theme
		 * service takes. It resolves each pair against the ACTIVE built-in theme's
		 * colour scheme, so a single layer serves light and dark both.
		 */
		const PALETTE = {};
		for (const name of Object.keys(PALETTE_LIGHT)) PALETTE[name] = { light: PALETTE_LIGHT[name], dark: PALETTE_DARK[name] };

		/** Multi-accent presets sharing the warm paper / warm ink neutral ladder. */
		const ACCENT_PRESETS = __ACCENT_PRESETS__;
		const ACCENT_VARIABLES_CSS = __ACCENT_VARIABLES_CSS__;
		const ACCENT_ORDER = Object.keys(ACCENT_PRESETS);

		/** Orthogonal paper / ink surface presets (xuan / sujian / warm / obsidian). */
		const SURFACE_PRESETS = __SURFACE_PRESETS__;
		const SURFACE_VARIABLES_CSS = __SURFACE_VARIABLES_CSS__;
		const SURFACE_LIGHT_ORDER = Object.keys(SURFACE_PRESETS.light || {});
		const SURFACE_DARK_ORDER = Object.keys(SURFACE_PRESETS.dark || {});

		const CUSTOM_VAR_NAMES = [
			"--cinnabar-selection",
			"--cinnabar-selection-text",
			"--cinnabar-focus-halo",
			"--cinnabar-prose-quote-rule",
			"--cinnabar-prose-head-rule",
			"--cinnabar-access-link",
		];

		function clampNum(v, lo, hi) {
			return v < lo ? lo : v > hi ? hi : v;
		}

		function normalizeHue(h) {
			const n = Number(h);
			if (!Number.isFinite(n)) return 30;
			return ((Math.round(n) % 360) + 360) % 360;
		}

		function hexToRgb(hex) {
			const m = /^#([0-9a-f]{6})/i.exec(String(hex || "").trim());
			if (!m) return [0, 0, 0];
			const s = m[1];
			return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
		}

		function rgbToHex(rgb, alpha) {
			const hx = (v) => Math.round(clampNum(v, 0, 255)).toString(16).padStart(2, "0");
			const base = "#" + hx(rgb[0]) + hx(rgb[1]) + hx(rgb[2]);
			return alpha === undefined || alpha >= 1 ? base : base + hx(alpha * 255);
		}

		function srgbLin(c) {
			const v = c / 255;
			return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
		}

		function linSrgb(v) {
			return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055);
		}

		function relLuminance(rgb) {
			return 0.2126 * srgbLin(rgb[0]) + 0.7152 * srgbLin(rgb[1]) + 0.0722 * srgbLin(rgb[2]);
		}

		function wcagContrast(a, b) {
			const la = relLuminance(a);
			const lb = relLuminance(b);
			const hi = la > lb ? la : lb;
			const lo = la > lb ? lb : la;
			return (hi + 0.05) / (lo + 0.05);
		}

		function oklchToRgb(L, C, hDeg) {
			let c = Math.max(0, C);
			const h = (hDeg * Math.PI) / 180;
			const cosH = Math.cos(h);
			const sinH = Math.sin(h);
			for (let i = 0; i < 64; i++) {
				const ac = c * cosH;
				const bc = c * sinH;
				const l = Math.pow(L + 0.3963377774 * ac + 0.2158037573 * bc, 3);
				const m = Math.pow(L - 0.1055613458 * ac - 0.0638541728 * bc, 3);
				const s = Math.pow(L - 0.0894841775 * ac - 1.291485548 * bc, 3);
				const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
				const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
				const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
				if (r >= -0.0005 && r <= 1.0005 && g >= -0.0005 && g <= 1.0005 && b >= -0.0005 && b <= 1.0005) {
					return [clampNum(linSrgb(r), 0, 255), clampNum(linSrgb(g), 0, 255), clampNum(linSrgb(b), 0, 255)];
				}
				c = c <= 0.0001 ? 0 : c * 0.96;
			}
			const v = linSrgb(Math.pow(clampNum(L, 0, 1), 3));
			return [clampNum(v, 0, 255), clampNum(v, 0, 255), clampNum(v, 0, 255)];
		}

		function solveHueOnBg(hueDeg, targetC, targetRatio, floorRatio, bgRgb, preferDarker) {
			const chromas = [targetC, targetC * 0.85, targetC * 0.7, targetC * 0.5, targetC * 0.3, 0];
			for (let ci = 0; ci < chromas.length; ci++) {
				const c = chromas[ci];
				let lo = 0.02;
				let hi = 0.98;
				for (let i = 0; i < 24; i++) {
					const mid = (lo + hi) / 2;
					const rgb = oklchToRgb(mid, c, hueDeg);
					const ratio = wcagContrast(rgb, bgRgb);
					if (preferDarker) {
						if (ratio < targetRatio) hi = mid;
						else lo = mid;
					} else {
						if (ratio < targetRatio) lo = mid;
						else hi = mid;
					}
				}
				const L = preferDarker ? lo : hi;
				const hex = rgbToHex(oklchToRgb(L, c, hueDeg));
				if (wcagContrast(hexToRgb(hex), bgRgb) >= floorRatio) return { hex, L, c };
			}
			const black = [0, 0, 0];
			const white = [255, 255, 255];
			const hex = wcagContrast(black, bgRgb) >= wcagContrast(white, bgRgb) ? "#000000" : "#ffffff";
			return { hex, L: hex === "#000000" ? 0 : 1, c: 0 };
		}

		function solveCustomAccent(hueDeg, lightBgHex, darkBgHex, lightInkHex, darkInkHex) {
			const h = normalizeHue(hueDeg);
			const lBg = hexToRgb(lightBgHex || "#faf7f2");
			const dBg = hexToRgb(darkBgHex || "#23201c");
			const lInk = hexToRgb(lightInkHex || "#12110f");
			const dInk = hexToRgb(darkInkHex || "#fef9f1");

			const lPrimary = solveHueOnBg(h, 0.16, 5.2, 4.5, lBg, true);
			const dPrimary = solveHueOnBg(h, 0.15, 5.4, 4.5, dBg, false);
			const lHoverHex = rgbToHex(oklchToRgb(Math.max(0.05, lPrimary.L - 0.04), lPrimary.c, h));
			const dHoverHex = rgbToHex(oklchToRgb(Math.min(0.95, dPrimary.L + 0.04), dPrimary.c, h));
			const lHover = wcagContrast(hexToRgb(lHoverHex), lBg) >= 4.5 ? lHoverHex : lPrimary.hex;
			const dHover = wcagContrast(hexToRgb(dHoverHex), dBg) >= 4.5 ? dHoverHex : dPrimary.hex;
			const lTertiary = rgbToHex(oklchToRgb(0.92, 0.04, h));
			const dTertiary = rgbToHex(oklchToRgb(0.30, 0.05, h));
			const lSel = rgbToHex(oklchToRgb(0.86, 0.08, h));
			const dSel = rgbToHex(oklchToRgb(0.34, 0.07, h));
			const pickInk = (selHex, inkRgb, fallbackHex) => {
				const selRgb = hexToRgb(selHex);
				if (wcagContrast(inkRgb, selRgb) >= 4.5) return fallbackHex;
				return wcagContrast([0, 0, 0], selRgb) >= wcagContrast([255, 255, 255], selRgb) ? "#000000" : "#ffffff";
			};
			const lSelText = pickInk(lSel, lInk, lightInkHex || "#12110f");
			const dSelText = pickInk(dSel, dInk, darkInkHex || "#fef9f1");
			const lAccess = solveHueOnBg(h, 0.16, 7.2, 7.0, lBg, true).hex;
			const dAccess = solveHueOnBg(h, 0.15, 7.2, 7.0, dBg, false).hex;
			const lPrimaryRgb = hexToRgb(lPrimary.hex);
			const dPrimaryRgb = hexToRgb(dPrimary.hex);
			const lDocSel = rgbToHex(lPrimaryRgb, 0.24);
			const dDocSel = rgbToHex(dPrimaryRgb, 0.34);

			return {
				swatch: { light: lPrimary.hex, dark: dPrimary.hex },
				tokens: {
					"--dsw-alias-link": { light: lPrimary.hex, dark: dPrimary.hex },
					"--dsw-alias-state-business-primary": { light: lPrimary.hex, dark: dPrimary.hex },
					"--dsw-alias-state-business-tertiary": { light: lTertiary, dark: dTertiary },
					"--dsw-alias-button-info-fill": { light: lPrimary.hex, dark: dPrimary.hex },
					"--dsw-alias-button-info-hover": { light: lHover, dark: dHover },
					"--dsw-alias-brand-primary-new-colorprimary-new-color": { light: lPrimary.hex, dark: dPrimary.hex },
					"--dsw-alias-bg-document-selection": { light: lDocSel, dark: dDocSel },
					"--dsw-static-deepseek-500": { light: lPrimary.hex, dark: dPrimary.hex },
					"--dsw-static-deepseek-450": { light: lPrimary.hex, dark: dPrimary.hex },
					"--dsw-static-deepseek-400": { light: lPrimary.hex, dark: dPrimary.hex },
					"--shiki-token-link": { light: lPrimary.hex, dark: dPrimary.hex },
				},
				vars: {
					light: {
						"--cinnabar-selection": lSel,
						"--cinnabar-selection-text": lSelText,
						"--cinnabar-focus-halo": "color-mix(in srgb, " + lPrimary.hex + " 28%, transparent)",
						"--cinnabar-prose-quote-rule": lPrimary.hex,
						"--cinnabar-prose-head-rule": lPrimary.hex,
						"--cinnabar-access-link": lAccess,
					},
					dark: {
						"--cinnabar-selection": dSel,
						"--cinnabar-selection-text": dSelText,
						"--cinnabar-focus-halo": "color-mix(in srgb, " + dPrimary.hex + " 28%, transparent)",
						"--cinnabar-prose-quote-rule": dPrimary.hex,
						"--cinnabar-prose-head-rule": dPrimary.hex,
						"--cinnabar-access-link": dAccess,
					},
				},
			};
		}

		function isValidAccent(id) {
			return id === "custom" || Boolean(ACCENT_PRESETS[id]);
		}

		function resolveSurfaceBg(lightSurfaceId, darkSurfaceId) {
			const lDelta = lightSurfaceId && lightSurfaceId !== "xuan" ? SURFACE_PRESETS.light?.[lightSurfaceId]?.tokens : null;
			const dDelta = darkSurfaceId && darkSurfaceId !== "warm" ? SURFACE_PRESETS.dark?.[darkSurfaceId]?.tokens : null;
			return {
				light: lDelta?.["--dsw-alias-bg-base"] ?? PALETTE["--dsw-alias-bg-base"]?.light ?? "#faf7f2",
				dark: dDelta?.["--dsw-alias-bg-base"] ?? PALETTE["--dsw-alias-bg-base"]?.dark ?? "#23201c",
				lightInk: lDelta?.["--dsw-alias-label-primary"] ?? PALETTE["--dsw-alias-label-primary"]?.light ?? "#12110f",
				darkInk: dDelta?.["--dsw-alias-label-primary"] ?? PALETTE["--dsw-alias-label-primary"]?.dark ?? "#fef9f1",
			};
		}

		function buildPalette(accentId, lightSurfaceId, darkSurfaceId, customHue) {
			let accentTokens = null;
			if (accentId === "custom") {
				const bg = resolveSurfaceBg(lightSurfaceId, darkSurfaceId);
				accentTokens = solveCustomAccent(customHue, bg.light, bg.dark, bg.lightInk, bg.darkInk).tokens;
			} else {
				const preset = ACCENT_PRESETS[accentId];
				accentTokens = preset && accentId !== "cinnabar" ? preset.tokens : null;
			}
			const lightDelta = lightSurfaceId && lightSurfaceId !== "xuan" ? SURFACE_PRESETS.light?.[lightSurfaceId]?.tokens : null;
			const darkDelta = darkSurfaceId && darkSurfaceId !== "warm" ? SURFACE_PRESETS.dark?.[darkSurfaceId]?.tokens : null;
			if (!accentTokens && !lightDelta && !darkDelta) return PALETTE;
			const out = {};
			for (const name of Object.keys(PALETTE)) {
				const base = accentTokens && accentTokens[name] ? accentTokens[name] : PALETTE[name];
				out[name] = {
					light: lightDelta && lightDelta[name] !== undefined ? lightDelta[name] : base.light,
					dark: darkDelta && darkDelta[name] !== undefined ? darkDelta[name] : base.dark,
				};
			}
			return out;
		}

		/** Optional locale dictionary registered with ctx.locale when available. */
		const LOCALE_NS = "cinnabar";
		const MESSAGES = {
			zh: {
				"accent.cinnabar": "朱砂",
				"accent.indigo": "靛青",
				"accent.pine": "竹青",
				"accent.ink": "松烟",
				"accent.custom": "自定义",
				"accent.label": "点缀色",
				"accent.groupAria": "选择点缀色",
				"accent.aria": "点缀色：{name}",
				"workspace.label": "工作区点缀色",
				"workspace.groupAria": "为当前工作区选择点缀色",
				"workspace.global": "跟随全局",
				"workspace.aria": "工作区点缀色：{name}",
				"workspace.hintGlobal": "当前：{label} · 跟随全局",
				"workspace.hintBound": "当前：{label} · 已绑定「{accent}」",
				"surface.label": "纸墨基底",
				"surface.groupAria": "选择纸墨基底",
				"surface.aria": "底色基底：{name}",
				"surface.light.xuan": "宣纸",
				"surface.light.sujian": "素笺",
				"surface.dark.warm": "暖墨",
				"surface.dark.obsidian": "玄墨",
				"scheme.light": "浅色",
				"scheme.dark": "深色",
				"scheme.pair": "{accent} · {scheme}",
				"title": "{accent} · 主题",
				"switch.aria": "启用朱砂主题",
				"hint.system": "已启用「{accent}」· 深浅跟随系统",
				"hint.scheme": "已启用「{label}」",
				"hint.off": "已关闭，使用 DSH 自带外观",
				"motion.title": "启动动画",
				"motion.aria": "启用启动动画",
				"motion.on": "每次打开客户端，水墨晕开一次",
				"motion.off": "已关闭，打开直接进入界面",
				"layers.label": "装饰层",
				"layer.paper": "纸纹",
				"layer.paper.aria": "启用纸纹",
				"layer.round": "回合版框",
				"layer.round.aria": "启用回合版框",
				"stamp.label": "印章语境",
				"stamp.groupAria": "选择状态印章样式",
				"stamp.hanzi": "汉字印（误/断）",
				"stamp.latin": "缩印（ERR/CUT）",
				"stamp.aria": "状态印章：{name}",
				"glass.label": "液态玻璃",
				"glass.groupAria": "选择液态玻璃强度",
				"glass.off": "关闭",
				"glass.standard": "润泽",
				"glass.crystal": "晶透",
				"glass.aria": "液态玻璃：{mode}",
				"presets.label": "场景预设",
				"presets.groupAria": "选择场景预设",
				"preset.study": "文房标准",
				"preset.reading": "纯粹阅读",
				"preset.crystal": "晶透光影",
				"preset.aria": "场景预设：{name}",
				"perScheme.title": "浅深独立配色",
				"perScheme.aria": "启用浅深独立配色",
				"perScheme.on": "浅色与深色分别记住点缀色与液态玻璃",
				"perScheme.off": "关闭，浅色与深色共用同一套点缀色与玻璃",
				"shortcut.toggle": "开关朱砂主题",
				"shortcut.cycleAccent": "切换墨韵点缀色",
				"shortcut.cycleGlass": "切换液态玻璃档位",
				"shortcut.toggleRound": "开关回合版框",
				"advanced.label": "自定义与配方",
				"advanced.open": "展开",
				"advanced.close": "收起",
				"custom.hueLabel": "自定义色相",
				"custom.hueAria": "选择自定义点缀色相",
				"custom.use": "使用自定义色",
				"recipe.copy": "复制配方",
				"recipe.copied": "已复制",
				"recipe.import": "导入配方",
				"recipe.placeholder": "粘贴朱砂配方 JSON…",
				"recipe.apply": "应用",
				"recipe.imported": "配方已导入",
				"recipe.invalid": "配方格式无效",
				"summary": "宣纸暖白与暖墨主题：四套墨韵点缀色、液态玻璃、纸纹与回合版框均可独立开关。",
			},
			en: {
				"accent.cinnabar": "Cinnabar",
				"accent.indigo": "Indigo",
				"accent.pine": "Bamboo Green",
				"accent.ink": "Pine Soot",
				"accent.custom": "Custom",
				"accent.label": "Accent",
				"accent.groupAria": "Choose accent color",
				"accent.aria": "Accent: {name}",
				"workspace.label": "Workspace accent",
				"workspace.groupAria": "Choose accent for current workspace",
				"workspace.global": "Global",
				"workspace.aria": "Workspace accent: {name}",
				"workspace.hintGlobal": "Current: {label} · Using global",
				"workspace.hintBound": "Current: {label} · Bound to {accent}",
				"surface.label": "Surface",
				"surface.groupAria": "Choose paper or ink surface",
				"surface.aria": "Surface: {name}",
				"surface.light.xuan": "Xuan Paper",
				"surface.light.sujian": "Plain Paper",
				"surface.dark.warm": "Warm Ink",
				"surface.dark.obsidian": "Obsidian Ink",
				"scheme.light": "Light",
				"scheme.dark": "Dark",
				"scheme.pair": "{accent} · {scheme}",
				"title": "{accent} · Theme",
				"switch.aria": "Enable Cinnabar theme",
				"hint.system": "{accent} enabled · Following system appearance",
				"hint.scheme": "{label} enabled",
				"hint.off": "Disabled, using default DSH appearance",
				"motion.title": "Launch animation",
				"motion.aria": "Enable launch animation",
				"motion.on": "Ink blooms once when opening the client",
				"motion.off": "Disabled, open directly into the interface",
				"layers.label": "Layers",
				"layer.paper": "Paper Grain",
				"layer.paper.aria": "Enable paper grain",
				"layer.round": "Round Frames",
				"layer.round.aria": "Enable round frames",
				"stamp.label": "State stamps",
				"stamp.groupAria": "Choose state stamp style",
				"stamp.hanzi": "Hanzi (误/断)",
				"stamp.latin": "Latin (ERR/CUT)",
				"stamp.aria": "State stamp: {name}",
				"glass.label": "Liquid Glass",
				"glass.groupAria": "Choose liquid glass intensity",
				"glass.off": "Off",
				"glass.standard": "Soft",
				"glass.crystal": "Crystal",
				"glass.aria": "Liquid glass: {mode}",
				"presets.label": "Presets",
				"presets.groupAria": "Choose a scene preset",
				"preset.study": "Classic Study",
				"preset.reading": "Pure Reading",
				"preset.crystal": "Crystal Glass",
				"preset.aria": "Preset: {name}",
				"perScheme.title": "Per-scheme palette",
				"perScheme.aria": "Enable per-scheme palette",
				"perScheme.on": "Remember accent and glass separately for light and dark",
				"perScheme.off": "Off, share one accent and glass mode across schemes",
				"shortcut.toggle": "Toggle Cinnabar theme",
				"shortcut.cycleAccent": "Cycle Cinnabar accent",
				"shortcut.cycleGlass": "Cycle liquid glass intensity",
				"shortcut.toggleRound": "Toggle round frames",
				"advanced.label": "Custom & Recipe",
				"advanced.open": "Show",
				"advanced.close": "Hide",
				"custom.hueLabel": "Custom hue",
				"custom.hueAria": "Choose custom accent hue",
				"custom.use": "Use custom",
				"recipe.copy": "Copy recipe",
				"recipe.copied": "Copied",
				"recipe.import": "Import recipe",
				"recipe.placeholder": "Paste Cinnabar recipe JSON…",
				"recipe.apply": "Apply",
				"recipe.imported": "Recipe imported",
				"recipe.invalid": "Invalid recipe JSON",
				"summary": "Warm paper-and-ink theme with 4 stationery accents, liquid glass, paper grain, and round frames.",
			},
			ja: {
				"accent.cinnabar": "朱砂",
				"accent.indigo": "藍青",
				"accent.pine": "竹青",
				"accent.ink": "松煙",
				"accent.custom": "カスタム",
				"accent.label": "アクセント",
				"accent.groupAria": "アクセントカラーを選択",
				"accent.aria": "アクセント：{name}",
				"surface.label": "紙墨ベース",
				"surface.groupAria": "紙墨ベースを選択",
				"surface.aria": "紙墨ベース：{name}",
				"surface.light.xuan": "宣紙",
				"surface.light.sujian": "素箋",
				"surface.dark.warm": "暖墨",
				"surface.dark.obsidian": "玄墨",
				"workspace.label": "ワークスペース色",
				"workspace.groupAria": "現在のワークスペースのアクセントを選択",
				"workspace.global": "全体設定に従う",
				"workspace.aria": "ワークスペース色：{name}",
				"workspace.hintGlobal": "現在：{label} · 全体設定に従う",
				"workspace.hintBound": "現在：{label} · 「{accent}」を割当",
				"scheme.light": "ライト",
				"scheme.dark": "ダーク",
				"scheme.pair": "{accent} · {scheme}",
				"title": "{accent} · テーマ",
				"switch.aria": "朱砂テーマを有効にする",
				"hint.system": "「{accent}」を有効化 · システム設定に追従",
				"hint.scheme": "「{label}」を有効化",
				"hint.off": "無効（DSH 標準の外観を使用）",
				"motion.title": "起動アニメーション",
				"motion.aria": "起動アニメーションを有効にする",
				"motion.on": "起動時に一度だけ墨が滲み開きます",
				"motion.off": "無効（直接インターフェースを表示）",
				"layers.label": "装飾レイヤー",
				"layer.paper": "紙紋",
				"layer.paper.aria": "紙紋を有効にする",
				"layer.round": "ターン枠",
				"layer.round.aria": "ターン枠を有効にする",
				"stamp.label": "状態スタンプ",
				"stamp.groupAria": "状態スタンプの形式を選択",
				"stamp.hanzi": "漢字印（误/断）",
				"stamp.latin": "英字印（ERR/CUT）",
				"stamp.aria": "状態スタンプ：{name}",
				"glass.label": "リキッドグラス",
				"glass.groupAria": "リキッドグラスの強度を選択",
				"glass.off": "オフ",
				"glass.standard": "潤沢",
				"glass.crystal": "晶透",
				"glass.aria": "リキッドグラス：{mode}",
				"presets.label": "プリセット",
				"presets.groupAria": "シーンプリセットを選択",
				"preset.study": "文房標準",
				"preset.reading": "純粋読書",
				"preset.crystal": "晶透光影",
				"preset.aria": "プリセット：{name}",
				"perScheme.title": "明暗別パレット",
				"perScheme.aria": "明暗別の配色記憶を有効にする",
				"perScheme.on": "ライトとダークでアクセントとグラスを個別に記憶",
				"perScheme.off": "無効（ライトとダークで共通設定を使用）",
				"shortcut.toggle": "朱砂テーマを切り替え",
				"shortcut.cycleAccent": "アクセントカラーを切り替え",
				"shortcut.cycleGlass": "リキッドグラス強度を切り替え",
				"shortcut.toggleRound": "ターン枠を切り替え",
				"advanced.label": "カスタムとレシピ",
				"advanced.open": "開く",
				"advanced.close": "閉じる",
				"custom.hueLabel": "カスタム色相",
				"custom.hueAria": "カスタムアクセント色相を選択",
				"custom.use": "カスタム色を使う",
				"recipe.copy": "レシピをコピー",
				"recipe.copied": "コピー済み",
				"recipe.import": "レシピをインポート",
				"recipe.placeholder": "朱砂レシピ JSON を貼り付け…",
				"recipe.apply": "適用",
				"recipe.imported": "レシピを適用しました",
				"recipe.invalid": "無効なレシピ形式です",
				"summary": "宣紙と暖墨のテーマ：4つの墨韻アクセント、リキッドグラス、紙紋、ターン枠を個別に切り替え可能。",
			},
		};

		let translate = null;

		function formatMessage(template, params) {
			if (!params) return template;
			return String(template).replace(/\{(\w+)\}/g, (match, key) => (Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match));
		}

		function t(key, params) {
			if (typeof translate === "function") return translate(key, params);
			const fallback = Object.prototype.hasOwnProperty.call(MESSAGES.zh, key) ? MESSAGES.zh[key] : key;
			return formatMessage(fallback, params);
		}

		function installLocale(ctx, onLocaleChange) {
			const attach = (scope, locale) => {
				const disposeDict = scope.effect(() => locale.register(LOCALE_NS, MESSAGES), SOURCE + ": locale");
				const bound = locale.bind(LOCALE_NS);
				translate = bound;
				const stopChange = typeof scope.on === "function"
					? scope.effect(() => scope.on("locale/change", onLocaleChange), SOURCE + ": locale subscription")
					: null;
				scope.effect(() => () => {
					if (translate === bound) translate = null;
					void disposeDict;
					void stopChange;
					onLocaleChange();
				}, SOURCE + ": locale reset");
				onLocaleChange();
			};
			if (typeof ctx.inject === "function") {
				ctx.inject(["locale"], (scope) => {
					if (scope.locale && typeof scope.locale.register === "function") attach(scope, scope.locale);
				});
			} else if (ctx.locale && typeof ctx.locale.register === "function") {
				attach(ctx, ctx.locale);
			}
		}

		function accentName(accentId) {
			if (accentId === "custom") return t("accent.custom");
			const id = ACCENT_PRESETS[accentId] ? accentId : "cinnabar";
			return t("accent." + id);
		}

		function schemeLabel(accentId, schemeId) {
			return t("scheme.pair", {
				accent: accentName(accentId),
				scheme: t(schemeId === "dark" ? "scheme.dark" : "scheme.light"),
			});
		}

		const FADE_ATTRIBUTE = "data-dsh-theme-fade";
		const FREEZE_ATTRIBUTE = "data-dsh-vt-freeze";
		const VT_BACKGROUND = "--cinnabar-vt-bg";
		const FADE_MS = 220;
		const ANCHOR_PROBE = "[data-conversation-content], [data-chat-turn]";
		const CLEARED_CONTAINERS = [
			"[data-conversation-content]",
			"[data-conversation-scroll]",
			"[data-conversation-session]",
			"[data-chat-turn]",
		];

		/** The row attribute the live-session stylesheet keys off; the row carries no state itself. */
		const LIVE_ATTRIBUTE = "data-cinnabar-live";
		/** The waiting-on-you mark. Values are the pending interaction kind. */
		const PENDING_ATTRIBUTE = "data-cinnabar-pending";
		/** The unread/failed completion reminder mark when neither running nor pending. */
		const COMPLETION_ATTRIBUTE = "data-cinnabar-completion";
		/** Round-frame closing/empty markers (replaces costly sibling `:has()` in CSS). */
		const ROUND_END_ATTRIBUTE = "data-cinnabar-round-end";
		const ROUND_EMPTY_ATTRIBUTE = "data-cinnabar-round-empty";
		const PENDING_KINDS = ["approval", "plan-review", "question"];
		const inject = ["theme", "slots", "sessions"];

		/** Read the switch. A fresh install starts with 朱砂 on. */
		function readEnabled() {
			try {
				const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
				return stored !== "false";
			} catch {
				return true;
			}
		}

		function writeEnabled(on) {
			try {
				globalThis.localStorage?.setItem(STORAGE_KEY, on ? "true" : "false");
			} catch {
				/* private mode or a blocked store: the switch still applies this session */
			}
		}

		/** Read the entrance switch. A fresh install plays it once. */
		function readMotion() {
			try {
				return globalThis.localStorage?.getItem(MOTION_KEY) !== "false";
			} catch {
				return true;
			}
		}

		function writeMotion(on) {
			try {
				globalThis.localStorage?.setItem(MOTION_KEY, on ? "true" : "false");
			} catch {
				/* the switch still applies to this session */
			}
		}

		function readAccent() {
			try {
				const stored = globalThis.localStorage?.getItem(ACCENT_KEY);
				return stored && isValidAccent(stored) ? stored : "cinnabar";
			} catch {
				return "cinnabar";
			}
		}

		function writeAccent(id) {
			try {
				globalThis.localStorage?.setItem(ACCENT_KEY, id);
			} catch {
				/* session only */
			}
		}

		function readCustomHue() {
			try {
				const stored = globalThis.localStorage?.getItem(CUSTOM_HUE_KEY);
				return stored !== null ? normalizeHue(stored) : 30;
			} catch {
				return 30;
			}
		}

		function writeCustomHue(hue) {
			try {
				globalThis.localStorage?.setItem(CUSTOM_HUE_KEY, String(normalizeHue(hue)));
			} catch {
				/* session only */
			}
		}

		function readWorkspaceAccents() {
			try {
				const raw = globalThis.localStorage?.getItem(WORKSPACE_ACCENTS_KEY);
				if (!raw) return {};
				const parsed = JSON.parse(raw);
				if (!parsed || typeof parsed !== "object") return {};
				const out = {};
				for (const key of Object.keys(parsed)) {
					if (ACCENT_PRESETS[parsed[key]]) out[key] = parsed[key];
				}
				return out;
			} catch {
				return {};
			}
		}

		function writeWorkspaceAccents(map) {
			try {
				globalThis.localStorage?.setItem(WORKSPACE_ACCENTS_KEY, JSON.stringify(map));
			} catch {
				/* session only */
			}
		}

		function workspaceBasename(path) {
			const parts = String(path || "").replace(/[\\/]+$/, "").split(/[\\/]/);
			return parts[parts.length - 1] || String(path || "");
		}

		function activeSessionRecord(listSnapshot) {
			if (!listSnapshot || !listSnapshot.byId || typeof listSnapshot.byId !== "object") return null;
			const byId = listSnapshot.byId;
			let session = null;
			for (const row of Object.values(byId)) {
				if (row && (row.retainedBy?.mainView ?? 0) > 0) {
					session = row;
					break;
				}
			}
			if (!session) {
				const fallbackId = listSnapshot.currentId || listSnapshot.activeId;
				if (fallbackId && byId[fallbackId]) session = byId[fallbackId];
			}
			const seen = new Set();
			while (session && (session.origin === "subagent" || session.origin === "side") && session.parentId !== undefined && !seen.has(session.id)) {
				seen.add(session.id);
				const parent = byId[session.parentId];
				if (!parent) break;
				session = parent;
			}
			return session;
		}

		function resolveActiveWorkspace(sessionsSnapshot, workspacesSnapshot) {
			const session = activeSessionRecord(sessionsSnapshot);
			if (!session) return null;
			const items = workspacesSnapshot && Array.isArray(workspacesSnapshot.items) ? workspacesSnapshot.items : null;
			if (items) {
				const ws = items.find((item) => item && Array.isArray(item.sessionIds) && item.sessionIds.includes(session.id));
				if (ws && ws.workspaceId) {
					return {
						id: ws.workspaceId,
						label: ws.title || workspaceBasename(ws.path) || ws.workspaceId,
					};
				}
			}
			if (typeof session.cwd === "string" && session.cwd.trim().length > 0) {
				const cwd = session.cwd.trim();
				return { id: "cwd:" + cwd, label: workspaceBasename(cwd) };
			}
			return null;
		}

		function effectiveAccentFor(globalAccentId, workspace, bindings) {
			const bound = workspace && bindings ? bindings[workspace.id] : null;
			return bound && isValidAccent(bound) ? bound : globalAccentId;
		}

		function readSurface(mode) {
			const fallback = mode === "dark" ? "warm" : "xuan";
			const key = mode === "dark" ? SURFACE_DARK_KEY : SURFACE_LIGHT_KEY;
			try {
				const stored = globalThis.localStorage?.getItem(key);
				return stored && SURFACE_PRESETS[mode]?.[stored] ? stored : fallback;
			} catch {
				return fallback;
			}
		}

		function writeSurface(mode, id) {
			const key = mode === "dark" ? SURFACE_DARK_KEY : SURFACE_LIGHT_KEY;
			try {
				globalThis.localStorage?.setItem(key, id);
			} catch {
				/* session only */
			}
		}

		function readFlag(key) {
			try {
				return globalThis.localStorage?.getItem(key) !== "false";
			} catch {
				return true;
			}
		}

		function writeFlag(key, on) {
			try {
				globalThis.localStorage?.setItem(key, on ? "true" : "false");
			} catch {
				/* session only */
			}
		}

		function readGlassMode() {
			try {
				const stored = globalThis.localStorage?.getItem(GLASS_KEY);
				if (stored === "false" || stored === "off") return "off";
				if (stored === "crystal") return "crystal";
				return "standard";
			} catch {
				return "standard";
			}
		}

		function writeGlassMode(mode) {
			try {
				const value = mode === "off" ? "false" : mode === "crystal" ? "crystal" : "true";
				globalThis.localStorage?.setItem(GLASS_KEY, value);
			} catch {
				/* session only */
			}
		}

		function readStampStyle() {
			try {
				return globalThis.localStorage?.getItem(STAMP_KEY) === "latin" ? "latin" : "hanzi";
			} catch {
				return "hanzi";
			}
		}

		function writeStampStyle(mode) {
			try {
				globalThis.localStorage?.setItem(STAMP_KEY, mode === "latin" ? "latin" : "hanzi");
			} catch {
				/* session only */
			}
		}

		function readLayerPrefs() {
			return {
				paper: readFlag(PAPER_KEY),
				round: readFlag(ROUND_KEY),
				glass: readGlassMode(),
			};
		}

		function readPerScheme() {
			try {
				return globalThis.localStorage?.getItem(PER_SCHEME_KEY) === "true";
			} catch {
				return false;
			}
		}

		function writePerScheme(on) {
			try {
				globalThis.localStorage?.setItem(PER_SCHEME_KEY, on ? "true" : "false");
			} catch {
				/* session only */
			}
		}

		function sanitizeSchemeEntry(entry, fallback) {
			const accent = entry && isValidAccent(entry.accent) ? entry.accent : fallback.accent;
			const glass = entry && GLASS_MODES.indexOf(entry.glass) !== -1 ? entry.glass : fallback.glass;
			return { accent, glass };
		}

		function readSchemePrefs(fallback) {
			try {
				const raw = globalThis.localStorage?.getItem(SCHEME_PREFS_KEY);
				if (!raw) return null;
				const parsed = JSON.parse(raw);
				if (!parsed || typeof parsed !== "object") return null;
				return {
					light: sanitizeSchemeEntry(parsed.light, fallback),
					dark: sanitizeSchemeEntry(parsed.dark, fallback),
				};
			} catch {
				return null;
			}
		}

		function writeSchemePrefs(prefs) {
			try {
				globalThis.localStorage?.setItem(SCHEME_PREFS_KEY, JSON.stringify(prefs));
			} catch {
				/* session only */
			}
		}

		function activePresetId(layers) {
			for (const id of PRESET_ORDER) {
				const p = PRESETS[id];
				if (layers.glass === p.glass && layers.paper === p.paper && layers.round === p.round) return id;
			}
			return null;
		}


		/**
		 * Carry the old package's state over, once. Its on/off switch moves to
		 * STORAGE_KEY; its pre-0.4 choice stored a theme id, so "inkstone-dark" also
		 * writes the built-in dark preference — that is the selection the user made,
		 * and the settings document is where it belongs.
		 * @param ctx - client cordis context.
		 */
		function adoptLegacyChoice(ctx) {
			try {
				const store = globalThis.localStorage;
				if (!store) return;
				const oldEnabled = store.getItem(LEGACY_ENABLED_KEY);
				if (oldEnabled !== null) {
					if (store.getItem(STORAGE_KEY) === null) store.setItem(STORAGE_KEY, oldEnabled);
					store.removeItem(LEGACY_ENABLED_KEY);
				}
				if (store.getItem(STORAGE_KEY) !== null) return;
				const legacy = store.getItem(LEGACY_KEY);
				if (legacy === null) return;
				store.setItem(STORAGE_KEY, legacy === "original" ? "false" : "true");
				store.removeItem(LEGACY_KEY);
				if (legacy === "inkstone-dark") chooseScheme(ctx, "dark");
				else if (legacy === "inkstone-light") chooseScheme(ctx, "light");
			} catch {
				/* a blocked store leaves DSH's own preference alone */
			}
		}

		/**
		 * Install or retract the palette layer.
		 *
		 * A layer, not a theme id: only light/dark/system are preferences the settings
		 * document persists. A third-party id selected at boot is reverted as soon as
		 * ThemeRuntime.adopt() reads the stored preference — which is exactly why the
		 * dark scheme used to need re-picking on every launch. The layer rides on the
		 * built-in preference instead, and nothing can revert it.
		 * @param ctx - client cordis context.
		 * @param on - whether 朱砂 paints the active palette.
		 */
		let paletteLayer = null;
		let currentAccent = "cinnabar";
		let currentCustomHue = 30;
		let currentSurfaceLight = "xuan";
		let currentSurfaceDark = "warm";
		let currentLayers = { paper: true, round: true, glass: "standard" };
		let currentStamp = "hanzi";
		let workspaceAccents = {};
		let activeWorkspace = null;
		let workspacesService = null;
		let syncRoundFrames = () => {};

		function applyPalette(ctx, on, accentId, lightSurfaceId, darkSurfaceId, customHue) {
			const nextAccent = accentId && isValidAccent(accentId) ? accentId : currentAccent;
			const nextLight = lightSurfaceId && SURFACE_PRESETS.light?.[lightSurfaceId] ? lightSurfaceId : currentSurfaceLight;
			const nextDark = darkSurfaceId && SURFACE_PRESETS.dark?.[darkSurfaceId] ? darkSurfaceId : currentSurfaceDark;
			const nextHue = customHue !== undefined ? normalizeHue(customHue) : currentCustomHue;
			if (on) {
				if (paletteLayer !== null && currentAccent === nextAccent && currentSurfaceLight === nextLight && currentSurfaceDark === nextDark && (nextAccent !== "custom" || currentCustomHue === nextHue)) return;
				if (typeof ctx.theme?.overrideTokens !== "function") {
					console.warn("[cinnabar] theme service has no overrideTokens() — palette not applied (needs dsh-client-ui-theme >= 0.2)");
					return;
				}
				currentAccent = nextAccent;
				currentSurfaceLight = nextLight;
				currentSurfaceDark = nextDark;
				currentCustomHue = nextHue;
				// Replace in place by SOURCE key so DSH emits one publish() with no
				// intermediate unthemed flash or re-entrant theme/change race.
				paletteLayer = ctx.theme.overrideTokens(SOURCE, buildPalette(nextAccent, nextLight, nextDark, nextHue));
				return;
			}
			if (paletteLayer === null) return;
			const dispose = paletteLayer;
			paletteLayer = null;
			try {
				dispose();
			} catch (error) {
				console.warn("[cinnabar] could not retract the palette layer:", error);
			}
		}

		/** The preference the chips mirror; "system" is a preference, not a resolution. */
		function readPreference(ctx) {
			const preference = typeof ctx.theme?.getTheme === "function" ? ctx.theme.getTheme().preference : ctx.theme?.snapshot?.preference;
			return preference === "light" || preference === "dark" ? preference : "system";
		}

		/** The effective light/dark scheme currently painted (resolving "system"). */
		function resolveActiveScheme(ctx) {
			const pref = readPreference(ctx);
			if (pref === "light" || pref === "dark") return pref;
			if (globalThis.document?.body?.hasAttribute?.("data-ds-dark-theme")) return "dark";
			return globalThis.matchMedia?.("(prefers-color-scheme: dark)")?.matches === true ? "dark" : "light";
		}

		/**
		 * Choose the colour scheme. This writes DSH's own preference: the settings
		 * document persists it, the Appearance row above shows it, and the palette
		 * layer follows it. There is no separate 朱砂 scheme to remember.
		 * @param ctx - client cordis context.
		 * @param id - "light" or "dark".
		 */
		function chooseScheme(ctx, id) {
			if (id !== "light" && id !== "dark") return;
			try {
				if (typeof ctx.theme?.setTheme === "function") ctx.theme.setTheme(id);
			} catch (error) {
				console.warn("[cinnabar] could not switch scheme:", error);
			}
		}

		/**
		 * The settings row: on/off plus the two scheme chips. Written with
		 * createElement rather than JSX so the bundle still needs no build step, and it
		 * follows the same slot contract as DSH's own rows.
		 * @param ctx - client cordis context.
		 */
		function applySettingsRow(ctx) {
			if (typeof ctx.slots?.inject !== "function" || typeof ctx.slots.register !== "function") {
				console.warn("[cinnabar] slots service unavailable — settings row not registered");
				return;
			}

			const react = require("react");
			const h = react.createElement;

			function CinnabarRow(props) {
				const state = props.useStore((s) => s);
				const on = state.enabled;
				const scheme = state.preference;
				const motion = state.motion;
				const accent = state.accent;
				const activeWs = state.activeWorkspace;
				const wsAccent = state.workspaceAccent;
				const surfaces = state.surfaces;
				const activeScheme = state.activeScheme;
				const layers = state.layers;
				const stamp = state.stamp;
				const perScheme = state.perScheme;
				const presetId = activePresetId(layers);
				const label = accentName(accent);
				return h("div", { style: props.framed ? FRAMED_ROW_STYLE : ROW_STYLE },
					h("div", { style: SECTION_FIRST_STYLE },
						h("div", { style: HEAD_STYLE },
							h("div", null,
								h("div", { style: TITLE_STYLE }, h("span", { "aria-hidden": true, style: SEAL_STYLE }), t("title", { accent: label })),
								h("div", { style: HINT_STYLE }, on
									? scheme === "system" ? t("hint.system", { accent: label }) : t("hint.scheme", { label: schemeLabel(accent, scheme) })
									: t("hint.off")),
							),
							// The switch. Off retracts the token layer and the stylesheet, so the
							// built-in appearance comes back untouched.
							h("button", {
								type: "button",
								role: "switch",
								"aria-checked": on,
								"aria-label": t("switch.aria"),
								onClick: () => props.setEnabled(!on),
								style: switchStyle(on),
							}, h("span", { style: knobStyle(on) })),
						),
						// Scheme chips. They write the built-in preference, which is the one the
						// settings document keeps — that is why the choice survives a restart.
						on && h("div", { style: SCHEME_STYLE },
							["light", "dark"].map((id) => h(
								"button",
								{
									key: id,
									type: "button",
									"aria-pressed": scheme === id,
									onClick: () => props.setScheme(id),
									style: schemeChipStyle(scheme === id),
								},
								schemeLabel(accent, id),
							)),
						),
					),
					// One-click scene presets (orthogonal to accent colour).
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, t("presets.label")),
						h("div", { role: "radiogroup", "aria-label": t("presets.groupAria"), style: ACCENT_GROUP_STYLE },
							PRESET_ORDER.map((id) => {
								const name = t("preset." + id);
								const active = presetId === id;
								return h("button", {
									key: id,
									type: "button",
									role: "radio",
									"aria-checked": active,
									"aria-label": t("preset.aria", { name }),
									onClick: () => props.applyPreset(id),
									style: chipStyle(active),
								}, name);
							}),
						),
					),
					// Accent presets (墨韵系列): same warm paper / ink base, different accent.
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, t("accent.label")),
						h("div", { role: "radiogroup", "aria-label": t("accent.groupAria"), style: ACCENT_GROUP_STYLE },
							ACCENT_ORDER.map((id) => {
								const item = ACCENT_PRESETS[id];
								const active = accent === id;
								const name = accentName(id);
								return h("button", {
									key: id,
									type: "button",
									role: "radio",
									"aria-checked": active,
									"aria-label": t("accent.aria", { name }),
									onClick: () => props.setAccent(id),
									style: accentChipStyle(active),
								},
									h("span", { "aria-hidden": true, style: dotStyle(item.swatch[scheme === "dark" ? "dark" : "light"]) }),
									name,
								);
							}),
						),
					),
					// Orthogonal paper / ink surface axis for the active scheme.
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, t("surface.label")),
						h("div", { role: "radiogroup", "aria-label": t("surface.groupAria"), style: ACCENT_GROUP_STYLE },
							(activeScheme === "dark" ? SURFACE_DARK_ORDER : SURFACE_LIGHT_ORDER).map((id) => {
								const mode = activeScheme === "dark" ? "dark" : "light";
								const item = SURFACE_PRESETS[mode][id];
								const active = surfaces[mode] === id;
								const name = t("surface." + mode + "." + id);
								return h("button", {
									key: id,
									type: "button",
									role: "radio",
									"aria-checked": active,
									"aria-label": t("surface.aria", { name }),
									onClick: () => props.setSurface(mode, id),
									style: accentChipStyle(active),
								},
									h("span", { "aria-hidden": true, style: dotStyle(item.swatch) }),
									name,
								);
							}),
						),
					),
					// Workspace-aware accent binding: only shown when an active session maps to a workspace/cwd.
					on && activeWs && h("div", { style: SECTION_ROW_STYLE },
						h("div", null,
							h("div", { style: SUBTITLE_STYLE }, t("workspace.label")),
							h("div", { style: HINT_STYLE }, wsAccent
								? t("workspace.hintBound", { label: activeWs.label, accent: accentName(wsAccent) })
								: t("workspace.hintGlobal", { label: activeWs.label })),
						),
						h("div", { role: "radiogroup", "aria-label": t("workspace.groupAria"), style: ACCENT_GROUP_STYLE },
							h("button", {
								key: "global",
								type: "button",
								role: "radio",
								"aria-checked": !wsAccent,
								"aria-label": t("workspace.aria", { name: t("workspace.global") }),
								onClick: () => props.setWorkspaceAccent(null),
								style: chipStyle(!wsAccent),
							}, t("workspace.global")),
							ACCENT_ORDER.map((id) => {
								const item = ACCENT_PRESETS[id];
								const active = wsAccent === id;
								const name = accentName(id);
								return h("button", {
									key: id,
									type: "button",
									role: "radio",
									"aria-checked": active,
									"aria-label": t("workspace.aria", { name }),
									onClick: () => props.setWorkspaceAccent(id),
									style: accentChipStyle(active),
								},
									h("span", { "aria-hidden": true, style: dotStyle(item.swatch[scheme === "dark" ? "dark" : "light"]) }),
									name,
								);
							}),
						),
					),
					// Liquid glass intensity: off / soft (standard) / crystal.
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, t("glass.label")),
						h("div", { role: "radiogroup", "aria-label": t("glass.groupAria"), style: ACCENT_GROUP_STYLE },
							[
								["off", t("glass.off")],
								["standard", t("glass.standard")],
								["crystal", t("glass.crystal")],
							].map(([id, text]) => h("button", {
								key: id,
								type: "button",
								role: "radio",
								"aria-checked": layers.glass === id,
								"aria-label": t("glass.aria", { mode: text }),
								onClick: () => props.setLayer("glass", id),
								style: chipStyle(layers.glass === id),
							}, text)),
						),
					),
					// Optional decorative layers: keep what you love, turn off what gets in your way.
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, t("layers.label")),
						h("div", { style: ACCENT_GROUP_STYLE },
							[
								["paper", t("layer.paper"), t("layer.paper.aria")],
								["round", t("layer.round"), t("layer.round.aria")],
							].map(([key, text, aria]) => h("button", {
								key,
								type: "button",
								role: "switch",
								"aria-checked": layers[key],
								"aria-label": aria,
								onClick: () => props.setLayer(key, !layers[key]),
								style: chipStyle(layers[key]),
							}, text)),
						),
					),
					// State stamp script style: Hanzi seal (误/断) or compact Latin (ERR/CUT).
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, t("stamp.label")),
						h("div", { role: "radiogroup", "aria-label": t("stamp.groupAria"), style: ACCENT_GROUP_STYLE },
							[
								["hanzi", t("stamp.hanzi")],
								["latin", t("stamp.latin")],
							].map(([id, text]) => h("button", {
								key: id,
								type: "button",
								role: "radio",
								"aria-checked": stamp === id,
								"aria-label": t("stamp.aria", { name: text }),
								onClick: () => props.setStamp(id),
								style: chipStyle(stamp === id),
							}, text)),
						),
					),
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", null,
							h("div", { style: SUBTITLE_STYLE }, t("perScheme.title")),
							h("div", { style: HINT_STYLE }, perScheme ? t("perScheme.on") : t("perScheme.off")),
						),
						h("button", {
							type: "button",
							role: "switch",
							"aria-checked": perScheme,
							"aria-label": t("perScheme.aria"),
							onClick: () => props.setPerScheme(!perScheme),
							style: switchStyle(perScheme),
						}, h("span", { style: knobStyle(perScheme) })),
					),
					on && h("div", { style: SECTION_ROW_STYLE },
						h("div", null,
							h("div", { style: SUBTITLE_STYLE }, t("motion.title")),
							h("div", { style: HINT_STYLE }, motion ? t("motion.on") : t("motion.off")),
						),
						h("button", {
							type: "button",
							role: "switch",
							"aria-checked": motion,
							"aria-label": t("motion.aria"),
							onClick: () => props.setMotion(!motion),
							style: switchStyle(motion),
						}, h("span", { style: knobStyle(motion) })),
					),
					on && h(AdvancedSection, {
						accent,
						customHue: state.customHue,
						surfaces,
						activeScheme,
						setAccent: props.setAccent,
						setCustomHue: props.setCustomHue,
						exportRecipe: props.exportRecipe,
						importRecipe: props.importRecipe,
					}),
				);
			}

			function AdvancedSection(props) {
				const openState = react.useState(false);
				const open = openState[0];
				const setOpen = openState[1];
				const draftState = react.useState("");
				const draft = draftState[0];
				const setDraft = draftState[1];
				const statusState = react.useState("");
				const status = statusState[0];
				const setStatus = statusState[1];
				const bg = resolveSurfaceBg(props.surfaces.light, props.surfaces.dark);
				const solved = solveCustomAccent(props.customHue, bg.light, bg.dark, bg.lightInk, bg.darkInk);
				const activeSwatch = solved.swatch[props.activeScheme === "dark" ? "dark" : "light"];

				const onCopy = () => {
					const payload = props.exportRecipe();
					if (globalThis.navigator?.clipboard?.writeText) {
						globalThis.navigator.clipboard.writeText(payload).catch(() => {});
					}
					setStatus(t("recipe.copied"));
				};
				const onImport = () => {
					const res = props.importRecipe(draft);
					if (res && res.ok) {
						setStatus(t("recipe.imported"));
						setDraft("");
					} else {
						setStatus(t("recipe.invalid"));
					}
				};

				return h("div", { style: SECTION_LAST_STYLE },
					h("div", { style: Object.assign({}, HEAD_STYLE, { width: "100%" }) },
						h("div", { style: SUBTITLE_STYLE }, t("advanced.label")),
						h("button", {
							type: "button",
							"aria-expanded": open,
							onClick: () => setOpen(!open),
							style: chipStyle(open),
						}, open ? t("advanced.close") : t("advanced.open")),
					),
					open && h("div", { style: { display: "flex", flexDirection: "column", gap: "12px", width: "100%", marginTop: "12px" } },
						h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" } },
							h("button", {
								type: "button",
								role: "radio",
								"aria-checked": props.accent === "custom",
								"aria-label": t("custom.use"),
								onClick: () => props.setAccent("custom"),
								style: accentChipStyle(props.accent === "custom"),
							},
								h("span", { "aria-hidden": true, style: dotStyle(activeSwatch) }),
								t("custom.use"),
							),
							h("div", { style: { display: "flex", alignItems: "center", gap: "8px", flex: "1 1 180px", justifyContent: "flex-end" } },
								h("input", {
									type: "range",
									min: 0,
									max: 355,
									step: 5,
									value: props.customHue,
									"aria-label": t("custom.hueAria"),
									onChange: (e) => props.setCustomHue(Number(e.target.value)),
									style: { width: "140px", accentColor: activeSwatch },
								}),
								h("span", { style: HINT_STYLE }, props.customHue + "°"),
							),
						),
						h("div", { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
							h("button", {
								type: "button",
								onClick: onCopy,
								style: schemeChipStyle(false),
							}, t("recipe.copy")),
							h("input", {
								type: "text",
								value: draft,
								placeholder: t("recipe.placeholder"),
								"aria-label": t("recipe.import"),
								onChange: (e) => setDraft(e.target.value),
								style: {
									flex: "1 1 160px",
									minWidth: "120px",
									fontSize: "12px",
									padding: "5px 10px",
									borderRadius: "8px",
									border: "0.5px solid var(--dsw-alias-border-l2)",
									background: "var(--dsw-alias-bg-base)",
									color: "var(--dsw-alias-label-primary)",
								},
							}),
							h("button", {
								type: "button",
								onClick: onImport,
								style: schemeChipStyle(false),
							}, t("recipe.apply")),
							status && h("span", { style: HINT_STYLE }, status),
						),
					),
				);
			}

			// One store for the row: whether the theme is on, the live preference,
			// the accent preset, the entrance switch, per-scheme memory, and layer toggles.
			let enabled = readEnabled();
			let motion = readMotion();
			let globalAccent = readAccent();
			let customHue = currentCustomHue;
			let surfaces = { light: currentSurfaceLight, dark: currentSurfaceDark };
			let layers = Object.assign({}, currentLayers);
			let stamp = currentStamp;
			let perScheme = readPerScheme();
			let schemePrefs = readSchemePrefs({ accent: globalAccent, glass: layers.glass });
			if (perScheme) {
				const saved = schemePrefs?.[resolveActiveScheme(ctx)];
				if (saved) globalAccent = saved.accent;
			}
			let lastScheme = resolveActiveScheme(ctx);
			const listeners = new Set();
			const notify = () => {
				for (const fn of listeners) fn();
			};

			const resolveEffective = () => effectiveAccentFor(globalAccent, activeWorkspace, workspaceAccents);

			const refreshWorkspaceContext = (withTransition) => {
				const sessSnap = ctx.sessions?.list && typeof ctx.sessions.list.getSnapshot === "function"
					? ctx.sessions.list.getSnapshot()
					: null;
				const wsSnap = workspacesService?.list && typeof workspacesService.list.getSnapshot === "function"
					? workspacesService.list.getSnapshot()
					: null;
				const nextWs = resolveActiveWorkspace(sessSnap, wsSnap);
				const prevWsId = activeWorkspace ? activeWorkspace.id : null;
				const prevWsLabel = activeWorkspace ? activeWorkspace.label : null;
				const nextWsId = nextWs ? nextWs.id : null;
				const nextWsLabel = nextWs ? nextWs.label : null;
				const nextEffective = effectiveAccentFor(globalAccent, nextWs, workspaceAccents);
				const accentChanged = nextEffective !== currentAccent;
				const wsChanged = nextWsId !== prevWsId || nextWsLabel !== prevWsLabel;
				if (!accentChanged && !wsChanged) return;
				activeWorkspace = nextWs;
				if (accentChanged) {
					const commit = () => {
						if (enabled) applyPalette(ctx, true, nextEffective, surfaces.light, surfaces.dark);
						else currentAccent = nextEffective;
						syncBodyAttrs(enabled, nextEffective, layers, surfaces);
						notify();
					};
					if (withTransition) withThemeFade(commit);
					else commit();
					return;
				}
				notify();
			};

			const applySchemeEntry = (schemeKey) => {
				if (!schemePrefs || !schemePrefs[schemeKey]) return;
				const entry = sanitizeSchemeEntry(schemePrefs[schemeKey], { accent: globalAccent, glass: layers.glass });
				const globalChanged = entry.accent !== globalAccent;
				const glassChanged = entry.glass !== layers.glass;
				if (!globalChanged && !glassChanged) return;
				globalAccent = entry.accent;
				writeAccent(globalAccent);
				const nextEffective = resolveEffective();
				if (enabled && nextEffective !== currentAccent) applyPalette(ctx, true, nextEffective, surfaces.light, surfaces.dark);
				else currentAccent = nextEffective;
				layers = Object.assign({}, layers, { glass: entry.glass });
				currentLayers = Object.assign({}, layers);
				writeGlassMode(entry.glass);
				syncBodyAttrs(enabled, nextEffective, layers, surfaces);
			};

			// Re-render when the scheme changes anywhere: the chips mirror DSH's own
			// preference, so the Appearance row above moves them too. When per-scheme
			// mode is enabled, also restore that scheme's saved accent and glass mode.
			const onThemeChange = () => {
				const nextScheme = resolveActiveScheme(ctx);
				if (perScheme && nextScheme !== lastScheme) applySchemeEntry(nextScheme);
				lastScheme = nextScheme;
				syncCustomAccentVars(enabled, currentAccent, customHue, surfaces.light, surfaces.dark, nextScheme);
				notify();
			};
			if (typeof ctx.on === "function") ctx.effect(() => ctx.on("theme/change", onThemeChange), SOURCE + ": row subscription");
			const onWorkspaceChange = () => refreshWorkspaceContext(true);
			if (ctx.sessions?.list && typeof ctx.sessions.list.subscribe === "function") {
				ctx.effect(() => ctx.sessions.list.subscribe(onWorkspaceChange), SOURCE + ": workspace session watch");
			}
			const attachWorkspaces = (scope, workspaces) => {
				workspacesService = workspaces;
				refreshWorkspaceContext(false);
				const stopWs = workspaces?.list && typeof workspaces.list.subscribe === "function"
					? workspaces.list.subscribe(onWorkspaceChange)
					: null;
				scope.effect(() => () => {
					if (typeof stopWs === "function") stopWs();
					if (workspacesService === workspaces) workspacesService = null;
					refreshWorkspaceContext(false);
				}, SOURCE + ": workspaces service");
			};
			if (typeof ctx.inject === "function") {
				ctx.inject(["workspaces"], (scope) => {
					if (scope.workspaces) attachWorkspaces(scope, scope.workspaces);
				});
			} else if (ctx.workspaces) {
				attachWorkspaces(ctx, ctx.workspaces);
			}
			step("register locale", () => installLocale(ctx, notify));

			const useStore = (selector) => {
				const [, force] = react.useReducer((n) => n + 1, 0);
				react.useEffect(() => {
					listeners.add(force);
					return () => listeners.delete(force);
				}, []);
				const effective = resolveEffective();
				const wsAccent = activeWorkspace ? (workspaceAccents[activeWorkspace.id] || null) : null;
				return selector({
					enabled,
					preference: readPreference(ctx),
					activeScheme: resolveActiveScheme(ctx),
					motion,
					accent: effective,
					globalAccent,
					customHue,
					activeWorkspace,
					workspaceAccent: wsAccent,
					surfaces,
					layers,
					stamp,
					perScheme,
				});
			};

			const setEnabled = (next) => {
				if (next === enabled) return;
				const effective = resolveEffective();
				withThemeFade(() => {
					enabled = next;
					writeEnabled(next);
					applyPalette(ctx, next, effective, surfaces.light, surfaces.dark);
					setStyleEnabled(next);
					syncBodyAttrs(next, effective, layers, surfaces);
					notify();
				});
			};

			const setScheme = (id) => chooseScheme(ctx, id);

			const setSurface = (mode, id) => {
				if (mode !== "light" && mode !== "dark") return;
				if (!SURFACE_PRESETS[mode]?.[id] || surfaces[mode] === id) return;
				const effective = resolveEffective();
				withThemeFade(() => {
					surfaces = Object.assign({}, surfaces, { [mode]: id });
					writeSurface(mode, id);
					if (enabled) applyPalette(ctx, true, effective, surfaces.light, surfaces.dark);
					else if (mode === "dark") currentSurfaceDark = id;
					else currentSurfaceLight = id;
					syncBodyAttrs(enabled, effective, layers, surfaces);
					notify();
				});
			};

			const setAccent = (next) => {
				if (!isValidAccent(next) || next === globalAccent) return;
				withThemeFade(() => {
					globalAccent = next;
					writeAccent(next);
					if (perScheme) {
						const key = resolveActiveScheme(ctx);
						schemePrefs = Object.assign({}, schemePrefs || {
							light: { accent: currentAccent, glass: layers.glass },
							dark: { accent: currentAccent, glass: layers.glass },
						});
						schemePrefs[key] = { accent: next, glass: layers.glass };
						writeSchemePrefs(schemePrefs);
					}
					const effective = resolveEffective();
					if (enabled) applyPalette(ctx, true, effective, surfaces.light, surfaces.dark, customHue);
					else currentAccent = effective;
					syncBodyAttrs(enabled, effective, layers, surfaces);
					notify();
				});
			};

			const setCustomHue = (nextHue) => {
				const hue = normalizeHue(nextHue);
				if (hue === customHue && globalAccent === "custom") return;
				customHue = hue;
				currentCustomHue = hue;
				writeCustomHue(hue);
				globalAccent = "custom";
				writeAccent("custom");
				if (perScheme) {
					const key = resolveActiveScheme(ctx);
					schemePrefs = Object.assign({}, schemePrefs || {
						light: { accent: "custom", glass: layers.glass },
						dark: { accent: "custom", glass: layers.glass },
					});
					schemePrefs[key] = { accent: "custom", glass: layers.glass };
					writeSchemePrefs(schemePrefs);
				}
				const effective = resolveEffective();
				if (enabled) applyPalette(ctx, true, effective, surfaces.light, surfaces.dark, hue);
				else currentAccent = effective;
				syncBodyAttrs(enabled, effective, layers, surfaces);
				notify();
			};

			function exportRecipe() {
				return JSON.stringify({
					v: 1,
					accent: globalAccent,
					customHue,
					surface: { light: surfaces.light, dark: surfaces.dark },
					layers: { glass: layers.glass, paper: layers.paper, round: layers.round },
					stamp,
					perScheme,
					motion,
					workspaceAccents,
				});
			}

			function importRecipe(raw) {
				let parsed = null;
				try {
					parsed = JSON.parse(String(raw || "").trim());
				} catch {
					return { ok: false, error: "invalid" };
				}
				if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
					return { ok: false, error: "invalid" };
				}
				const nextAccent = isValidAccent(parsed.accent) ? parsed.accent : globalAccent;
				const nextHue = parsed.customHue !== undefined ? normalizeHue(parsed.customHue) : customHue;
				const nextLight = parsed.surface && SURFACE_PRESETS.light?.[parsed.surface.light] ? parsed.surface.light : surfaces.light;
				const nextDark = parsed.surface && SURFACE_PRESETS.dark?.[parsed.surface.dark] ? parsed.surface.dark : surfaces.dark;
				const nextGlass = parsed.layers && GLASS_MODES.indexOf(parsed.layers.glass) !== -1 ? parsed.layers.glass : layers.glass;
				const nextPaper = parsed.layers && typeof parsed.layers.paper === "boolean" ? parsed.layers.paper : layers.paper;
				const nextRound = parsed.layers && typeof parsed.layers.round === "boolean" ? parsed.layers.round : layers.round;
				const nextStamp = parsed.stamp === "latin" || parsed.stamp === "hanzi" ? parsed.stamp : stamp;
				const nextPerScheme = typeof parsed.perScheme === "boolean" ? parsed.perScheme : perScheme;
				const nextMotion = typeof parsed.motion === "boolean" ? parsed.motion : motion;
				const nextWsAccents = {};
				if (parsed.workspaceAccents && typeof parsed.workspaceAccents === "object" && !Array.isArray(parsed.workspaceAccents)) {
					for (const key of Object.keys(parsed.workspaceAccents)) {
						if (isValidAccent(parsed.workspaceAccents[key])) nextWsAccents[key] = parsed.workspaceAccents[key];
					}
				} else {
					Object.assign(nextWsAccents, workspaceAccents);
				}
				withThemeFade(() => {
					globalAccent = nextAccent;
					customHue = nextHue;
					currentCustomHue = nextHue;
					surfaces = { light: nextLight, dark: nextDark };
					layers = { glass: nextGlass, paper: nextPaper, round: nextRound };
					currentLayers = Object.assign({}, layers);
					stamp = nextStamp;
					currentStamp = nextStamp;
					perScheme = nextPerScheme;
					motion = nextMotion;
					workspaceAccents = nextWsAccents;
					writeAccent(globalAccent);
					writeCustomHue(customHue);
					writeSurface("light", nextLight);
					writeSurface("dark", nextDark);
					writeGlassMode(nextGlass);
					writeFlag(PAPER_KEY, nextPaper);
					writeFlag(ROUND_KEY, nextRound);
					writeStampStyle(nextStamp);
					writePerScheme(nextPerScheme);
					writeMotion(nextMotion);
					writeWorkspaceAccents(workspaceAccents);
					const effective = resolveEffective();
					if (enabled) applyPalette(ctx, true, effective, nextLight, nextDark, nextHue);
					else currentAccent = effective;
					syncBodyAttrs(enabled, effective, layers, surfaces);
					notify();
				});
				return { ok: true };
			}

			const setWorkspaceAccent = (next) => {
				if (!activeWorkspace) return;
				const wsId = activeWorkspace.id;
				const cleaned = next && ACCENT_PRESETS[next] ? next : null;
				const currentBound = workspaceAccents[wsId] || null;
				if (cleaned === currentBound) return;
				withThemeFade(() => {
					const updated = Object.assign({}, workspaceAccents);
					if (cleaned) updated[wsId] = cleaned;
					else delete updated[wsId];
					workspaceAccents = updated;
					writeWorkspaceAccents(workspaceAccents);
					const effective = resolveEffective();
					if (enabled) applyPalette(ctx, true, effective, surfaces.light, surfaces.dark);
					else currentAccent = effective;
					syncBodyAttrs(enabled, effective, layers, surfaces);
					notify();
				});
			};

			// Local layer toggles (glass / paper / round / stamp) mutate body attributes
			// only — skipping full-window View Transitions keeps toggles instant (~7ms)
			// even over multiple backdrop-filter glass surfaces.
			const setLayer = (key, next) => {
				const value = key === "glass"
					? (next === "off" || next === "crystal" ? next : "standard")
					: Boolean(next);
				if (layers[key] === value) return;
				const effective = resolveEffective();
				layers = Object.assign({}, layers, { [key]: value });
				currentLayers = Object.assign({}, layers);
				if (key === "paper") writeFlag(PAPER_KEY, value);
				else if (key === "round") writeFlag(ROUND_KEY, value);
				else if (key === "glass") {
					writeGlassMode(value);
					if (perScheme) {
						const schemeKey = resolveActiveScheme(ctx);
						schemePrefs = Object.assign({}, schemePrefs || {
							light: { accent: globalAccent, glass: value },
							dark: { accent: globalAccent, glass: value },
						});
						schemePrefs[schemeKey] = { accent: globalAccent, glass: value };
						writeSchemePrefs(schemePrefs);
					}
				}
				syncBodyAttrs(enabled, effective, layers, surfaces);
				notify();
			};

			const setStamp = (next) => {
				const value = next === "latin" ? "latin" : "hanzi";
				if (stamp === value) return;
				stamp = value;
				currentStamp = value;
				writeStampStyle(value);
				syncBodyAttrs(enabled, resolveEffective(), layers, surfaces);
				notify();
			};

			const applyPreset = (presetId) => {
				const preset = PRESETS[presetId];
				if (!preset) return;
				if (layers.glass === preset.glass && layers.paper === preset.paper && layers.round === preset.round) return;
				const effective = resolveEffective();
				layers = Object.assign({}, layers, {
					glass: preset.glass,
					paper: preset.paper,
					round: preset.round,
				});
				currentLayers = Object.assign({}, layers);
				writeGlassMode(preset.glass);
				writeFlag(PAPER_KEY, preset.paper);
				writeFlag(ROUND_KEY, preset.round);
				if (perScheme) {
					const schemeKey = resolveActiveScheme(ctx);
					schemePrefs = Object.assign({}, schemePrefs || {
						light: { accent: globalAccent, glass: preset.glass },
						dark: { accent: globalAccent, glass: preset.glass },
					});
					schemePrefs[schemeKey] = { accent: globalAccent, glass: preset.glass };
					writeSchemePrefs(schemePrefs);
				}
				syncBodyAttrs(enabled, effective, layers, surfaces);
				notify();
			};

			const setPerScheme = (next) => {
				const flag = Boolean(next);
				if (flag === perScheme) return;
				perScheme = flag;
				writePerScheme(flag);
				if (flag) {
					if (!schemePrefs) {
						schemePrefs = {
							light: { accent: globalAccent, glass: layers.glass },
							dark: { accent: globalAccent, glass: layers.glass },
						};
						writeSchemePrefs(schemePrefs);
					}
					lastScheme = resolveActiveScheme(ctx);
					applySchemeEntry(lastScheme);
				}
				notify();
			};

			const setMotion = (next) => {
				if (next === motion) return;
				motion = next;
				writeMotion(next);
				// Turning it on shows it once; the switch is otherwise a promise with no
				// visible effect until the next launch.
				if (next) playBoot(ctx, true);
				notify();
			};

			step("register shortcuts", () => installShortcuts(ctx, {
				toggleEnabled: () => setEnabled(!enabled),
				cycleAccent: () => {
					const idx = ACCENT_ORDER.indexOf(globalAccent);
					setAccent(ACCENT_ORDER[(idx + 1) % ACCENT_ORDER.length]);
				},
				cycleGlass: () => {
					const idx = GLASS_MODES.indexOf(layers.glass);
					setLayer("glass", GLASS_MODES[(idx + 1) % GLASS_MODES.length]);
				},
				toggleRound: () => setLayer("round", !layers.round),
			}));

			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "cinnabar-theme",
				// 13 sits between font-size (11) and transcript-view (12)... which is taken;
				// 13 keeps us next to the other appearance rows without colliding.
				order: 13,
				inject: () => ({ useStore, setEnabled, setScheme, setAccent, setCustomHue, setWorkspaceAccent, setSurface, setLayer, setStamp, applyPreset, setPerScheme, setMotion, exportRecipe, importRecipe }),
			}, CinnabarRow));

			function CinnabarBundleConfig(props) {
				if (props && props.view === "summary") return t("summary");
				return h(CinnabarRow, { framed: true, useStore, setEnabled, setScheme, setAccent, setCustomHue, setWorkspaceAccent, setSurface, setLayer, setStamp, applyPreset, setPerScheme, setMotion, exportRecipe, importRecipe });
			}

			ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: SOURCE,
			}, CinnabarBundleConfig));
		}

		const ROW_STYLE = { display: "flex", flexDirection: "column" };
		const FRAMED_ROW_STYLE = {
			display: "flex",
			flexDirection: "column",
			padding: "0 16px",
			border: "0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l2))",
			borderRadius: "var(--dsw-radius-xl, 20px)",
			background: "var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))",
		};
		const SECTION_FIRST_STYLE = { display: "flex", flexDirection: "column", padding: "16px 0" };
		const SECTION_ROW_STYLE = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "16px",
			flexWrap: "wrap",
			padding: "14px 0",
			borderTop: "0.5px solid var(--dsw-alias-border-l2)",
		};
		const SECTION_LAST_STYLE = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "16px",
			padding: "14px 0 16px",
			borderTop: "0.5px solid var(--dsw-alias-border-l2)",
		};
		const HEAD_STYLE = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "16px",
		};
		const TITLE_STYLE = {
			display: "flex",
			alignItems: "center",
			gap: "8px",
			fontSize: "14px",
			lineHeight: "22px",
			fontWeight: "500",
			color: "var(--dsw-alias-label-primary)",
		};
		const SEAL_STYLE = { flex: "none", width: "12px", height: "12px", borderRadius: "2px", background: "var(--dsw-alias-state-business-primary)", boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.45)" };
		const HINT_STYLE = { fontSize: "12px", lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)", marginTop: "4px" };
		const SCHEME_STYLE = { display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" };
		const ACCENT_GROUP_STYLE = { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" };
		const dotStyle = (color) => ({
			display: "inline-block",
			width: "9px",
			height: "9px",
			borderRadius: "999px",
			cornerShape: "round",
			background: color,
			boxShadow: "inset 0 0 0 1px rgba(0, 0, 0, 0.14)",
			flex: "none",
		});
		const accentChipStyle = (active) => ({
			display: "inline-flex",
			alignItems: "center",
			gap: "6px",
			font: "inherit",
			fontSize: "13px",
			lineHeight: "20px",
			fontWeight: active ? "500" : "400",
			padding: "6px 12px",
			borderRadius: "999px",
			cornerShape: "round",
			cursor: "pointer",
			border: "1px solid " + (active ? "var(--dsw-alias-state-business-primary)" : "transparent"),
			background: active ? "var(--dsw-alias-appearance-selected-fill)" : "var(--dsw-alias-bg-module-platform)",
			color: active ? "var(--dsw-alias-label-primary)" : "var(--dsw-alias-label-secondary)",
		});
		const SUBTITLE_STYLE = {
			fontSize: "14px",
			lineHeight: "22px",
			fontWeight: "400",
			color: "var(--dsw-alias-label-primary)",
		};

		/** The switch track. Colours come from tokens so it follows either palette. */
		const switchStyle = (on) => ({
			position: "relative",
			flex: "none",
			width: "40px",
			height: "22px",
			padding: 0,
			border: "none",
			borderRadius: "999px",
			cornerShape: "round",
			cursor: "pointer",
			background: on ? "var(--dsw-alias-state-business-primary)" : "var(--dsw-alias-bg-module-platform)",
			boxShadow: on ? "none" : "inset 0 0 0 1px var(--dsw-alias-border-l2)",
			transition: "background .15s",
		});

		/** The knob. */
		const knobStyle = (on) => ({
			position: "absolute",
			top: "2px",
			left: on ? "20px" : "2px",
			width: "18px",
			height: "18px",
			borderRadius: "999px",
			cornerShape: "round",
			background: on ? "var(--dsw-alias-label-on-color, #ffffff)" : "var(--dsw-alias-label-tertiary)",
			transition: "left .15s",
		});

		/** A layer switch pill. */
		const chipStyle = (active) => ({
			font: "inherit",
			fontSize: "13px",
			lineHeight: "20px",
			fontWeight: active ? "500" : "400",
			padding: "6px 12px",
			borderRadius: "999px",
			cornerShape: "round",
			cursor: "pointer",
			border: "1px solid " + (active ? "var(--dsw-alias-state-business-primary)" : "transparent"),
			background: active ? "var(--dsw-alias-appearance-selected-fill)" : "var(--dsw-alias-bg-module-platform)",
			color: active ? "var(--dsw-alias-label-primary)" : "var(--dsw-alias-label-secondary)",
		});

		/** A scheme chip: light / dark. */
		const schemeChipStyle = (active) => Object.assign({}, chipStyle(active), {
			fontSize: "12px",
			lineHeight: "18px",
			padding: "5px 12px",
		});

		/** The one <style> this plugin owns; disabled (not removed) while the theme is off. */
		let styleElement = null;

		const ALL_LAYERS_CSS = MOTION_VARIABLES + MOTION_CSS + GLASS_CSS + RUNNING_CSS + PROSE_VARIABLES + PROSE_CSS + IDENTITY_CSS + STAMP_CSS + CODEBLOCK_CSS + PAPER_VARIABLES + PAPER_CSS + DETAILS_CSS + ACCESS_VARIABLES + ACCESS_CSS + TOC_CSS + HERO_CSS + ROUND_CSS + TOOLROW_CSS + WORKBENCH_CSS + GLASS_CRYSTAL_CSS + ACCENT_VARIABLES_CSS + SURFACE_VARIABLES_CSS;

		function syncCustomAccentVars(enabled, accentId, customHue, lightSurfaceId, darkSurfaceId, schemeOverride) {
			const body = globalThis.document?.body;
			if (!body || !body.style || typeof body.style.setProperty !== "function" || typeof body.style.removeProperty !== "function") return;
			if (!enabled || accentId !== "custom") {
				for (let i = 0; i < CUSTOM_VAR_NAMES.length; i++) body.style.removeProperty(CUSTOM_VAR_NAMES[i]);
				return;
			}
			const bg = resolveSurfaceBg(lightSurfaceId, darkSurfaceId);
			const solved = solveCustomAccent(customHue, bg.light, bg.dark, bg.lightInk, bg.darkInk);
			const mode = schemeOverride === "dark" || (schemeOverride !== "light" && body.hasAttribute?.("data-ds-dark-theme")) ? "dark" : "light";
			const map = solved.vars[mode];
			for (let i = 0; i < CUSTOM_VAR_NAMES.length; i++) {
				const k = CUSTOM_VAR_NAMES[i];
				body.style.setProperty(k, map[k]);
			}
		}

		function clearBodyAttrs() {
			const body = globalThis.document?.body;
			if (!body || typeof body.removeAttribute !== "function") return;
			body.removeAttribute(ATTR_ACCENT);
			body.removeAttribute(ATTR_SURFACE_LIGHT);
			body.removeAttribute(ATTR_SURFACE_DARK);
			body.removeAttribute(ATTR_PAPER);
			body.removeAttribute(ATTR_ROUND);
			body.removeAttribute(ATTR_GLASS);
			body.removeAttribute(ATTR_STAMP);
			syncCustomAccentVars(false);
		}

		function syncBodyAttrs(enabled, accentId, layers, surfaces) {
			const body = globalThis.document?.body;
			if (!body || typeof body.setAttribute !== "function" || typeof body.removeAttribute !== "function") return;
			if (!enabled) {
				clearBodyAttrs();
				return;
			}
			const sLight = surfaces ? surfaces.light : currentSurfaceLight;
			const sDark = surfaces ? surfaces.dark : currentSurfaceDark;
			if (accentId && accentId !== "cinnabar" && ACCENT_PRESETS[accentId]) body.setAttribute(ATTR_ACCENT, accentId);
			else body.removeAttribute(ATTR_ACCENT);
			syncCustomAccentVars(true, accentId, currentCustomHue, sLight, sDark);
			if (sLight && sLight !== "xuan" && SURFACE_PRESETS.light?.[sLight]) body.setAttribute(ATTR_SURFACE_LIGHT, sLight);
			else body.removeAttribute(ATTR_SURFACE_LIGHT);
			if (sDark && sDark !== "warm" && SURFACE_PRESETS.dark?.[sDark]) body.setAttribute(ATTR_SURFACE_DARK, sDark);
			else body.removeAttribute(ATTR_SURFACE_DARK);
			if (layers.paper) body.removeAttribute(ATTR_PAPER);
			else body.setAttribute(ATTR_PAPER, "off");
			if (layers.round) body.removeAttribute(ATTR_ROUND);
			else body.setAttribute(ATTR_ROUND, "off");
			if (layers.glass === "crystal" || layers.glass === "off") body.setAttribute(ATTR_GLASS, layers.glass);
			else body.removeAttribute(ATTR_GLASS);
			if (currentStamp === "latin") body.setAttribute(ATTR_STAMP, "latin");
			else body.removeAttribute(ATTR_STAMP);
			syncRoundFrames();
		}

		function installShortcuts(ctx, actions) {
			const commands = [
				{ id: "cinnabar.toggle", label: () => t("shortcut.toggle"), aliases: ["cinnabar", "theme", "toggle"], run: actions.toggleEnabled },
				{ id: "cinnabar.cycleAccent", label: () => t("shortcut.cycleAccent"), aliases: ["cinnabar", "accent", "color"], run: actions.cycleAccent },
				{ id: "cinnabar.cycleGlass", label: () => t("shortcut.cycleGlass"), aliases: ["cinnabar", "glass", "liquid"], run: actions.cycleGlass },
				{ id: "cinnabar.toggleRound", label: () => t("shortcut.toggleRound"), aliases: ["cinnabar", "round", "frame"], run: actions.toggleRound },
			];
			const attach = (scope, shortcuts) => {
				for (const cmd of commands) {
					scope.effect(() => shortcuts.register({
						id: cmd.id,
						label: cmd.label,
						aliases: cmd.aliases,
						defaults: {},
						regions: ["page", "editable", "terminal"],
						modals: [],
						resolve: () => ({ status: "handled", run: cmd.run }),
					}), SOURCE + ": shortcut " + cmd.id);
				}
			};
			if (typeof ctx.inject === "function") {
				ctx.inject(["shortcuts"], (scope) => {
					if (scope.shortcuts && typeof scope.shortcuts.register === "function") attach(scope, scope.shortcuts);
				});
			} else if (ctx.shortcuts && typeof ctx.shortcuts.register === "function") {
				attach(ctx, ctx.shortcuts);
			}
		}

		function setStyleEnabled(on) {
			if (styleElement !== null) styleElement.disabled = !on;
		}

		function applyStyleLayer(ctx) {
			if (typeof document === "undefined") return;
			// One static stylesheet for all decorative layers: mounted once and
			// switched purely via body data-cinnabar-* attributes so toggles never
			// rewrite or re-parse the sheet.
			const enabled = readEnabled();
			const style = document.createElement("style");
			style.dataset.plugin = SOURCE;
			style.textContent = ALL_LAYERS_CSS;
			style.disabled = !enabled;
			document.head.appendChild(style);
			styleElement = style;
			syncBodyAttrs(enabled, currentAccent, currentLayers);

			// ctx.effect runs its body now and disposes what it returns, so the cleanup
			// has to be the returned function. Written as a bare body it removed the
			// stylesheet the instant it was appended.
			ctx.effect(() => () => {
				clearBodyAttrs();
				style.remove();
				styleElement = null;
			}, SOURCE + ": style layer");
		}

		/**
		 * The first-load curtain.
		 *
		 * This bundle runs after DSH has started painting, so it cannot be a splash
		 * screen: it is a short veil over the shell, painted with the reading surface
		 * (never a white flash in dark mode), the official whale mark and a warm ink
		 * bloom. The mark is a separate fixed layer above the paper so its own fade is
		 * not doubled by the paper's; it surfaces, holds, then spreads into the page.
		 * It takes no pointer events, and it is removed on animationend OR by a
		 * timeout — a hidden tab can throttle the animation and never deliver the
		 * event, and a curtain that stayed up would be worse than no animation.
		 *
		 * Plays once per page load: bootPlayed is module state, so a theme switch or
		 * a re-render cannot replay it. Turning the switch on in settings replays it
		 * on purpose, as a preview.
		 * @param ctx - client cordis context.
		 * @param force - replay even though this page already played it.
		 */
		let bootPlayed = false;
		let bootTimer = null;
		let bootNodes = null;

		function playBoot(ctx, force) {
			const doc = globalThis.document;
			if (!doc || !doc.body || typeof doc.createElement !== "function") return;
			if (!force && bootPlayed) return;
			if (!readEnabled() || !readMotion()) return;
			// Reduced motion means the user asked the interface to hold still.
			if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true) return;
			bootPlayed = true;
			if (bootNodes !== null) return;

			const veil = doc.createElement("div");
			veil.className = BOOT_CLASS;
			veil.setAttribute("aria-hidden", "true");

			const mark = doc.createElement("div");
			mark.className = BOOT_CLASS + "-mark";
			mark.setAttribute("aria-hidden", "true");
			const svg = doc.createElementNS(SVG_NS, "svg");
			svg.setAttribute("viewBox", WHALE_VIEWBOX);
			svg.setAttribute("focusable", "false");
			const shape = doc.createElementNS(SVG_NS, "path");
			shape.setAttribute("d", WHALE_PATH);
			shape.setAttribute("fill", "currentColor");
			svg.appendChild(shape);
			mark.appendChild(svg);

			doc.body.appendChild(veil);
			doc.body.appendChild(mark);
			bootNodes = [veil, mark];

			const drop = () => {
				if (bootTimer !== null) {
					globalThis.clearTimeout(bootTimer);
					bootTimer = null;
				}
				if (bootNodes !== null) {
					for (const node of bootNodes) node.remove?.();
					bootNodes = null;
				}
			};
			veil.addEventListener?.("animationend", (event) => {
				if (event?.target === veil) drop();
			});
			// Fallback for a throttled tab that may never deliver animationend.
			bootTimer = globalThis.setTimeout(drop, BOOT_FALLBACK_MS);
			ctx.effect(() => () => drop(), SOURCE + ": boot entrance");
		}

		/**
		 * Crossfade one theme switch.
		 *
		 * Preferred path: the View Transitions API snapshots the page and dissolves
		 * it on the compositor. Per-element transitions were the first attempt and
		 * dropped frames on a long session — hundreds of elements animating
		 * box-shadow/transform at once is exactly the wrong bill to pay for a colour
		 * swap.
		 *
		 * Fallback (no View Transitions): arm FADE_ATTRIBUTE, flush styles, write,
		 * then disarm. The flush matters because the layout presenter applies every
		 * token synchronously inside setTheme(); a class added in a theme/change
		 * listener would land in the same style calculation as the new values and
		 * the browser would just snap.
		 * @param run - the preference write.
		 */
		let fadeTimer = null;
		let activeTransition = null;
		let releaseTimer = null;
		function withThemeFade(run) {
			const doc = globalThis.document;
			const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
			let invoked = false;
			const execOnce = () => {
				if (invoked) return;
				invoked = true;
				run();
			};
			// Never stack overlapping View Transitions: run synchronously so rapid
			// clicks or back-to-back scheme writes cannot abort each other.
			if (!doc || reduced || activeTransition !== null) { execOnce(); return; }
			if (typeof doc.startViewTransition === "function") {
				// The UA crossfade is translucent at its midpoint, so the overlay needs an
				// opaque surface behind it. Use the CURRENT (outgoing) surface and set it
				// before the transition exists: if the overlay paints ahead of the
				// snapshots, it matches the page it covers instead of flashing the incoming
				// theme. A new-theme fill here showed up as a one-frame white/black flash.
				const background = globalThis.getComputedStyle?.(doc.body)?.backgroundColor;
				if (background) doc.documentElement.style.setProperty(VT_BACKGROUND, background);
				try {
					const transition = doc.startViewTransition(() => {
						// Snap colours to their final values before the new snapshot. A
						// running colour transition is captured at its START value, and the
						// element then "changes a beat late" when the live DOM returns.
						doc.body?.setAttribute(FREEZE_ATTRIBUTE, "");
						execOnce();
					});
					const hasFinished = transition && transition.finished && typeof transition.finished.then === "function";
					if (hasFinished) {
						activeTransition = transition;
						if (transition.updateCallbackDone?.catch) {
							transition.updateCallbackDone.catch(() => execOnce());
						}
						const release = () => {
							if (releaseTimer !== null) { globalThis.clearTimeout(releaseTimer); releaseTimer = null; }
							if (activeTransition === transition) activeTransition = null;
							doc.body?.removeAttribute(FREEZE_ATTRIBUTE);
						};
						transition.finished.then(release, release);
						releaseTimer = globalThis.setTimeout(release, FADE_MS + 320);
					} else {
						activeTransition = null;
						const release = () => {
							if (releaseTimer !== null) { globalThis.clearTimeout(releaseTimer); releaseTimer = null; }
							doc.body?.removeAttribute(FREEZE_ATTRIBUTE);
						};
						releaseTimer = globalThis.setTimeout(release, FADE_MS + 320);
					}
					return;
				} catch {
					/* a refused transition must not swallow the switch */
					activeTransition = null;
					execOnce();
					return;
				}
			}
			if (!doc.body || !doc.documentElement) { execOnce(); return; }
			const body = doc.body;
			body.setAttribute(FADE_ATTRIBUTE, "");
			void doc.documentElement.offsetHeight;
			try {
				execOnce();
			} finally {
				if (fadeTimer !== null) globalThis.clearTimeout(fadeTimer);
				fadeTimer = globalThis.setTimeout(() => {
					body.removeAttribute(FADE_ATTRIBUTE);
					fadeTimer = null;
				}, FADE_MS + 60);
			}
		}

		/**
		 * Patch the one preference entry point so both settings rows fade. The
		 * wrapper is removed again on dispose, and a host that made the method
		 * non-writable simply keeps the stock switch.
		 * @param ctx - client cordis context.
		 */
		function installThemeFade(ctx) {
			const theme = ctx.theme;
			if (!theme || typeof theme.setTheme !== "function") return;
			const original = theme.setTheme;
			const own = Object.getOwnPropertyDescriptor(theme, "setTheme");
			const patched = (id) => withThemeFade(() => original.call(theme, id));
			try {
				theme.setTheme = patched;
			} catch {
				return;
			}
			ctx.effect(() => () => {
				if (fadeTimer !== null) { globalThis.clearTimeout(fadeTimer); fadeTimer = null; }
				if (releaseTimer !== null) { globalThis.clearTimeout(releaseTimer); releaseTimer = null; }
				activeTransition = null;
				globalThis.document?.body?.removeAttribute(FADE_ATTRIBUTE);
				globalThis.document?.body?.removeAttribute(FREEZE_ATTRIBUTE);
				globalThis.document?.documentElement?.style?.removeProperty(VT_BACKGROUND);
				try {
					const current = Object.getOwnPropertyDescriptor(theme, "setTheme");
					if (current?.value !== patched) return;
					if (own) Object.defineProperty(theme, "setTheme", own);
					else delete theme.setTheme;
				} catch { /* a replaced service keeps the host method */ }
			}, SOURCE + ": theme fade");
		}

		/**
		 * Run one step, and swallow its failure.
		 *
		 * A theme is a decoration: if the settings row cannot mount because a service
		 * changed shape, the rest of the app must still start. Each registration is
		 * boxed for that reason — an exception escaping apply() is attributed to the
		 * whole plugin and takes the session down with it.
		 * @param label - step name for the warning.
		 * @param fn - the step.
		 */
		function step(label, fn) {
			try {
				fn();
			} catch (error) {
				console.warn("[cinnabar] " + label + " failed; continuing without it:", error);
			}
		}

		/**
		 * Unified session-status cues on sidebar rows, data half.
		 *
		 * Reads DSH 0.4's `ctx.uiSession.sessionStatus` service directly via
		 * optional `ctx.inject(["uiSession", "uiSession:sessionStatus"], ...)` and
		 * falls back to `ctx.sessions.list` for `running` when the status service
		 * is absent. Marks running, pending interaction, and unread/failed
		 * completion reminders on `data-row-key="session:<id>"`.
		 * @param ctx - client cordis context.
		 */
		function applyLiveRows(ctx) {
			const doc = globalThis.document;
			if (!doc || typeof doc.querySelectorAll !== "function") return;
			const list = ctx.sessions && ctx.sessions.list;
			const hasList = !!(list && typeof list.getSnapshot === "function");
			let statusService = null;

			const syncAttr = (row, name, value) => {
				if (value.length > 0) {
					if (row.getAttribute(name) !== value) row.setAttribute(name, value);
				} else if (row.hasAttribute(name)) {
					row.removeAttribute(name);
				}
			};

			const clearRows = () => {
				const rows = doc.querySelectorAll("[data-row-key^='session:']");
				for (const row of rows) {
					if (row.hasAttribute(LIVE_ATTRIBUTE)) row.removeAttribute(LIVE_ATTRIBUTE);
					if (row.hasAttribute(PENDING_ATTRIBUTE)) row.removeAttribute(PENDING_ATTRIBUTE);
					if (row.hasAttribute(COMPLETION_ATTRIBUTE)) row.removeAttribute(COMPLETION_ATTRIBUTE);
				}
			};

			const paint = () => {
				const statusMap = statusService && typeof statusService.getSnapshot === "function" ? statusService.getSnapshot() : null;
				const listSnapshot = hasList ? list.getSnapshot() : null;
				const listById = (listSnapshot && listSnapshot.byId) || {};
				const rows = doc.querySelectorAll("[data-row-key^='session:']");
				for (const row of rows) {
					const key = row.getAttribute("data-row-key") || "";
					const id = key.startsWith("session:") ? key.slice(8) : "";
					const st = id.length > 0 && statusMap && typeof statusMap.get === "function" ? statusMap.get(id) : undefined;
					const summary = id.length > 0 ? listById[id] : undefined;
					const isRunning = st && st.running !== undefined ? st.running === true : summary !== undefined && summary.running === true;
					const pending = st && st.pendingInteraction ? st.pendingInteraction : null;
					const pendingKind = pending && PENDING_KINDS.indexOf(pending.kind) !== -1 ? pending.kind : "";
					const completion = !isRunning && pendingKind.length === 0 && st && st.completionUnread === true
						? (st.completionFailed === true ? "failed" : "unread")
						: "";
					syncAttr(row, LIVE_ATTRIBUTE, isRunning ? "running" : "");
					syncAttr(row, PENDING_ATTRIBUTE, pendingKind);
					syncAttr(row, COMPLETION_ATTRIBUTE, completion);
				}
			};

			let frame = 0;
			const schedule = () => {
				if (typeof globalThis.requestAnimationFrame !== "function") {
					paint();
					return;
				}
				if (frame !== 0) return;
				frame = globalThis.requestAnimationFrame(() => {
					frame = 0;
					paint();
				});
			};

			const attachStatus = (scope, status) => {
				statusService = status;
				schedule();
				const stop = typeof status.subscribe === "function" ? status.subscribe(schedule) : null;
				scope.effect(() => () => {
					if (typeof stop === "function") stop();
					if (statusService === status) statusService = null;
					schedule();
				}, SOURCE + ": session status");
			};

			if (typeof ctx.inject === "function") {
				ctx.inject(["uiSession", "uiSession:sessionStatus"], (scope) => {
					const status = scope.uiSession && scope.uiSession.sessionStatus;
					if (status && typeof status.getSnapshot === "function") attachStatus(scope, status);
				});
			} else if (ctx.uiSession && ctx.uiSession.sessionStatus && typeof ctx.uiSession.sessionStatus.getSnapshot === "function") {
				attachStatus(ctx, ctx.uiSession.sessionStatus);
			}

			// A capture-phase listener sees the Workspace header's click and the row's
			// keyboard expansion alike; visibilitychange covers a tab that was hidden
			// while the state moved on.
			const gestures = ["click", "keydown", "focusin", "visibilitychange"];
			const canListen = typeof doc.addEventListener === "function";
			if (canListen) {
				for (const name of gestures) doc.addEventListener(name, schedule, true);
			}

			paint();
			const stop = hasList && typeof list.subscribe === "function" ? list.subscribe(schedule) : null;
			ctx.effect(() => () => {
				if (typeof stop === "function") stop();
				if (canListen && typeof doc.removeEventListener === "function") {
					for (const name of gestures) doc.removeEventListener(name, schedule, true);
				}
				if (frame !== 0 && typeof globalThis.cancelAnimationFrame === "function") globalThis.cancelAnimationFrame(frame);
				frame = 0;
				clearRows();
			}, SOURCE + ": live rows");
		}

		/**
		 * Mark round-frame closing rows and empty chat-node slots via a non-subtree
		 * `MutationObserver({ childList: true })`.
		 *
		 * Keeping this out of CSS removes sibling `:has(+ ...)` and
		 * `:nth-last-child(1 of ...:has())` from Blink's invalidation set, cutting
		 * 60-frame streaming `RecalcStyleDuration` from ~582ms down to ~14ms while
		 * firing zero times during token streaming inside a paragraph.
		 * @param ctx - client cordis context.
		 */
		function applyRoundFrames(ctx) {
			const doc = globalThis.document;
			if (!doc || typeof doc.querySelector !== "function") return;
			let observer = null;
			let observedFlow = null;
			let frame = 0;

			const setAttr = (el, name, on) => {
				if (on) {
					if (typeof el.hasAttribute !== "function" || !el.hasAttribute(name)) el.setAttribute?.(name, "");
				} else if (typeof el.hasAttribute !== "function" || el.hasAttribute(name)) {
					el.removeAttribute?.(name);
				}
			};

			const clearRoundAttrs = () => {
				if (typeof doc.querySelectorAll !== "function") return;
				const nodes = doc.querySelectorAll("[" + ROUND_END_ATTRIBUTE + "], [" + ROUND_EMPTY_ATTRIBUTE + "]");
				for (const el of nodes) {
					el.removeAttribute?.(ROUND_END_ATTRIBUTE);
					el.removeAttribute?.(ROUND_EMPTY_ATTRIBUTE);
				}
			};

			const disconnect = () => {
				if (observer !== null) {
					observer.disconnect?.();
					observer = null;
					observedFlow = null;
				}
			};

			const isSlotEmpty = (el) => {
				const kids = el.children || el.childNodes || [];
				if (kids.length !== 1) return false;
				const only = kids[0];
				if (only?.getAttribute?.("data-slot") !== "conversation.chat.node") return false;
				const innerKids = only.children || only.childNodes || [];
				return innerKids.length === 0 && String(only.textContent || "").trim().length === 0;
			};

			const paint = () => {
				if (!readEnabled() || !currentLayers.round) {
					disconnect();
					clearRoundAttrs();
					return;
				}
				const flow = doc.querySelector('[data-slot="conversation.chat.flow"]');
				if (!flow) {
					disconnect();
					return;
				}
				if (flow !== observedFlow && typeof globalThis.MutationObserver === "function") {
					disconnect();
					observer = new globalThis.MutationObserver(schedule);
					observer.observe(flow, { childList: true });
					observedFlow = flow;
				}
				const children = flow.children || flow.childNodes || [];
				const visible = [];
				for (const el of children) {
					if (!el || typeof el.hasAttribute !== "function" || !el.hasAttribute("data-chat-turn")) continue;
					const emptySlot = isSlotEmpty(el);
					setAttr(el, ROUND_EMPTY_ATTRIBUTE, emptySlot);
					const kids = el.children || el.childNodes || [];
					const hasContent = kids.length > 0 || String(el.textContent || "").trim().length > 0;
					const isVisible = !el.hasAttribute("hidden") && !el.hasAttribute("data-turn-process-hidden") && !emptySlot && hasContent;
					if (isVisible) visible.push(el);
					else setAttr(el, ROUND_END_ATTRIBUTE, false);
				}
				for (let i = 0; i < visible.length; i++) {
					const next = visible[i + 1];
					const isEnd = !next || (typeof next.querySelector === "function" && next.querySelector("[data-message-bubble]") !== null);
					setAttr(visible[i], ROUND_END_ATTRIBUTE, isEnd);
				}
			};

			const schedule = () => {
				if (typeof globalThis.requestAnimationFrame !== "function") {
					paint();
					return;
				}
				if (frame !== 0) return;
				frame = globalThis.requestAnimationFrame(() => {
					frame = 0;
					paint();
				});
			};

			syncRoundFrames = schedule;
			const gestures = ["click", "keydown", "visibilitychange"];
			const canListen = typeof doc.addEventListener === "function";
			if (canListen) {
				for (const name of gestures) doc.addEventListener(name, schedule, true);
			}
			const list = ctx.sessions && ctx.sessions.list;
			const stopList = list && typeof list.subscribe === "function" ? list.subscribe(schedule) : null;
			paint();
			ctx.effect(() => () => {
				syncRoundFrames = () => {};
				if (typeof stopList === "function") stopList();
				if (canListen && typeof doc.removeEventListener === "function") {
					for (const name of gestures) doc.removeEventListener(name, schedule, true);
				}
				if (frame !== 0 && typeof globalThis.cancelAnimationFrame === "function") globalThis.cancelAnimationFrame(frame);
				frame = 0;
				disconnect();
				clearRoundAttrs();
			}, SOURCE + ": round frames");
		}

		function apply(ctx) {
			// Carry a pre-0.4 selection over before anything paints.
			step("adopt legacy choice", () => adoptLegacyChoice(ctx));
			workspaceAccents = readWorkspaceAccents();
			let globalBootAccent = readAccent();
			currentCustomHue = readCustomHue();
			currentSurfaceLight = readSurface("light");
			currentSurfaceDark = readSurface("dark");
			currentLayers = readLayerPrefs();
			currentStamp = readStampStyle();
			if (readPerScheme()) {
				const saved = readSchemePrefs({ accent: globalBootAccent, glass: currentLayers.glass });
				const active = saved?.[resolveActiveScheme(ctx)];
				if (active) {
					globalBootAccent = active.accent;
					currentLayers = Object.assign({}, currentLayers, { glass: active.glass });
				}
			}
			activeWorkspace = resolveActiveWorkspace(
				ctx.sessions?.list && typeof ctx.sessions.list.getSnapshot === "function" ? ctx.sessions.list.getSnapshot() : null,
				workspacesService?.list && typeof workspacesService.list.getSnapshot === "function" ? workspacesService.list.getSnapshot() : null,
			);
			currentAccent = effectiveAccentFor(globalBootAccent, activeWorkspace, workspaceAccents);
			// Install synchronously so the first frame already has the palette; the
			// effect owns the teardown only.
			step("palette layer", () => {
				applyPalette(ctx, readEnabled(), currentAccent, currentSurfaceLight, currentSurfaceDark, currentCustomHue);
				ctx.effect(() => () => applyPalette(ctx, false), SOURCE + ": palette layer");
			});
			step("register settings row", () => applySettingsRow(ctx));
			step("theme crossfade", () => installThemeFade(ctx));
			step("style layer", () => applyStyleLayer(ctx));
			// The sheet is up, so the rows it accents can be marked.
			step("live rows", () => applyLiveRows(ctx));
			step("round frames", () => applyRoundFrames(ctx));
			// After the stylesheet, because the curtain is styled by it.
			step("boot entrance", () => playBoot(ctx));
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	},
});
