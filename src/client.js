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
		/** Accent preset id (cinnabar / indigo / pine / ink). */
		const ACCENT_KEY = "dsh-theme-cinnabar:accent";
		/** Independent switches for optional decorative layers. */
		const PAPER_KEY = "dsh-theme-cinnabar:paper";
		const ROUND_KEY = "dsh-theme-cinnabar:round";
		const GLASS_KEY = "dsh-theme-cinnabar:glass";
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
		 * The liquid-glass material, dark scheme only. Kept as its own sheet so the
		 * whole effect can be found, read and removed in one place — and because a
		 * template literal keeps the CSS legible in the bundle (see tools/glass.mjs).
		 */
		const GLASS_CSS = __GLASS_CSS__;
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
		const ACCENT_ORDER = Object.keys(ACCENT_PRESETS);

		const PAPER_OFF_CSS = "\nbody [data-conversation-scroll], body [data-composer-seat] [data-composer-dock] { background-image: none; }\n";

		function buildPalette(accentId) {
			const preset = ACCENT_PRESETS[accentId];
			if (!preset || accentId === "cinnabar") return PALETTE;
			return Object.assign({}, PALETTE, preset.tokens);
		}

		function accentName(accentId) {
			return ACCENT_PRESETS[accentId]?.name || "朱砂";
		}

		function schemeLabel(accentId, schemeId) {
			return accentName(accentId) + " · " + (schemeId === "dark" ? "深色" : "浅色");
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
				return stored && ACCENT_PRESETS[stored] ? stored : "cinnabar";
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

		function readLayerPrefs() {
			return {
				paper: readFlag(PAPER_KEY),
				round: readFlag(ROUND_KEY),
				glass: readFlag(GLASS_KEY),
			};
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
		let currentLayers = { paper: true, round: true, glass: true };

		function applyPalette(ctx, on, accentId) {
			const nextAccent = accentId && ACCENT_PRESETS[accentId] ? accentId : currentAccent;
			if (on) {
				if (paletteLayer !== null && currentAccent === nextAccent) return;
				if (paletteLayer !== null) {
					const oldDispose = paletteLayer;
					paletteLayer = null;
					try {
						oldDispose();
					} catch (error) {
						console.warn("[cinnabar] could not retract the previous palette layer:", error);
					}
				}
				if (typeof ctx.theme?.overrideTokens !== "function") {
					console.warn("[cinnabar] theme service has no overrideTokens() — palette not applied (needs dsh-client-ui-theme >= 0.2)");
					return;
				}
				currentAccent = nextAccent;
				paletteLayer = ctx.theme.overrideTokens(SOURCE, buildPalette(nextAccent));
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
				const layers = state.layers;
				const label = accentName(accent);
				return h("div", { style: ROW_STYLE },
					h("div", { style: HEAD_STYLE },
						h("div", null,
							h("div", { style: TITLE_STYLE }, h("span", { "aria-hidden": true, style: SEAL_STYLE }), label + " · 主题"),
							h("div", { style: HINT_STYLE }, on
								? scheme === "system" ? "已启用「" + label + "」· 深浅跟随系统" : "已启用「" + schemeLabel(accent, scheme) + "」"
								: "已关闭，使用 DSH 自带外观"),
						),
						// The switch. Off retracts the token layer and the stylesheet, so the
						// built-in appearance comes back untouched.
						h("button", {
							type: "button",
							role: "switch",
							"aria-checked": on,
							"aria-label": "启用朱砂主题",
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
								style: chipStyle(scheme === id),
							},
							schemeLabel(accent, id),
						)),
					),
					// Accent presets (墨韵系列): same warm paper / ink base, different accent.
					on && h("div", { style: SUB_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, "点缀色"),
						h("div", { role: "radiogroup", "aria-label": "选择点缀色", style: ACCENT_GROUP_STYLE },
							ACCENT_ORDER.map((id) => {
								const item = ACCENT_PRESETS[id];
								const active = accent === id;
								return h("button", {
									key: id,
									type: "button",
									role: "radio",
									"aria-checked": active,
									"aria-label": "点缀色：" + item.name,
									onClick: () => props.setAccent(id),
									style: accentChipStyle(active),
								},
									h("span", { "aria-hidden": true, style: dotStyle(item.swatch[scheme === "dark" ? "dark" : "light"]) }),
									item.name,
								);
							}),
						),
					),
					// Optional decorative layers: keep what you love, turn off what gets in your way.
					on && h("div", { style: DIVIDER_STYLE }),
					on && h("div", { style: SUB_ROW_STYLE },
						h("div", null,
							h("div", { style: SUBTITLE_STYLE }, "启动动画"),
							h("div", { style: HINT_STYLE }, motion ? "每次打开客户端，水墨晕开一次" : "已关闭，打开直接进入界面"),
						),
						h("button", {
							type: "button",
							role: "switch",
							"aria-checked": motion,
							"aria-label": "启用启动动画",
							onClick: () => props.setMotion(!motion),
							style: switchStyle(motion),
						}, h("span", { style: knobStyle(motion) })),
					),
					on && h("div", { style: LAYER_ROW_STYLE },
						h("div", { style: SUBTITLE_STYLE }, "装饰层"),
						h("div", { style: ACCENT_GROUP_STYLE },
							[
								["paper", "纸纹", "启用纸纹"],
								["round", "回合版框", "启用回合版框"],
								["glass", "液态玻璃", "启用液态玻璃"],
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
				);
			}

			// One store for the row: whether the theme is on, the live preference,
			// the accent preset, the entrance switch, and optional layer toggles.
			let enabled = readEnabled();
			let motion = readMotion();
			let accent = currentAccent;
			let layers = Object.assign({}, currentLayers);
			const listeners = new Set();
			const notify = () => {
				for (const fn of listeners) fn();
			};

			// Re-render when the scheme changes anywhere: the chips mirror DSH's own
			// preference, so the Appearance row above moves them too.
			if (typeof ctx.on === "function") ctx.effect(() => ctx.on("theme/change", notify), SOURCE + ": row subscription");

			const useStore = (selector) => {
				const [, force] = react.useReducer((n) => n + 1, 0);
				react.useEffect(() => {
					listeners.add(force);
					return () => listeners.delete(force);
				}, []);
				return selector({ enabled, preference: readPreference(ctx), motion, accent, layers });
			};

			const setEnabled = (next) => {
				if (next === enabled) return;
				enabled = next;
				writeEnabled(next);
				applyPalette(ctx, next, accent);
				setStyleEnabled(next);
				notify();
			};

			const setScheme = (id) => chooseScheme(ctx, id);

			const setAccent = (next) => {
				if (!ACCENT_PRESETS[next] || next === accent) return;
				accent = next;
				writeAccent(next);
				if (enabled) applyPalette(ctx, true, next);
				else currentAccent = next;
				syncStyleLayer();
				notify();
			};

			const setLayer = (key, next) => {
				if (layers[key] === next) return;
				layers = Object.assign({}, layers, { [key]: next });
				currentLayers = Object.assign({}, layers);
				if (key === "paper") writeFlag(PAPER_KEY, next);
				else if (key === "round") writeFlag(ROUND_KEY, next);
				else if (key === "glass") writeFlag(GLASS_KEY, next);
				syncStyleLayer();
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

			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "cinnabar-theme",
				// 13 sits between font-size (11) and transcript-view (12)... which is taken;
				// 13 keeps us next to the other appearance rows without colliding.
				order: 13,
				inject: () => ({ useStore, setEnabled, setScheme, setAccent, setLayer, setMotion }),
			}, CinnabarRow));
		}

		const ROW_STYLE = { display: "flex", flexDirection: "column", gap: "8px" };
		const HEAD_STYLE = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "12px",
		};
		const TITLE_STYLE = { display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: "500" };
		const SEAL_STYLE = { flex: "none", width: "12px", height: "12px", borderRadius: "2px", background: "var(--dsw-alias-state-business-primary)", boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.55)" };
		const HINT_STYLE = { fontSize: "12px", opacity: 0.6, marginTop: "2px" };
		const SCHEME_STYLE = { display: "flex", gap: "6px", flexWrap: "wrap" };
		const ACCENT_GROUP_STYLE = { display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" };
		const LAYER_ROW_STYLE = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "12px",
			flexWrap: "wrap",
		};
		const dotStyle = (color) => ({
			display: "inline-block",
			width: "9px",
			height: "9px",
			borderRadius: "999px",
			background: color,
			boxShadow: "inset 0 0 0 1px rgba(0, 0, 0, 0.14)",
			flex: "none",
		});
		const accentChipStyle = (active) => ({
			display: "inline-flex",
			alignItems: "center",
			gap: "5px",
			font: "inherit",
			fontSize: "12px",
			padding: "3px 9px",
			borderRadius: "999px",
			cursor: "pointer",
			border: "1px solid " + (active ? "var(--dsw-alias-brand-primary)" : "var(--dsw-alias-border-l2)"),
			background: active ? "var(--dsw-alias-bg-layer-3)" : "transparent",
			color: "var(--dsw-alias-label-primary)",
		});
		const SUB_ROW_STYLE = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "12px",
			flexWrap: "wrap",
		};
		const SUBTITLE_STYLE = { fontSize: "13px", fontWeight: "500" };
		const DIVIDER_STYLE = { height: "1px", background: "var(--dsw-alias-border-l1)" };

		/** The switch track. Colours come from tokens so it follows either palette. */
		const switchStyle = (on) => ({
			position: "relative",
			flex: "none",
			width: "36px",
			height: "20px",
			padding: 0,
			border: "none",
			borderRadius: "999px",
			cursor: "pointer",
			background: on ? "var(--dsw-alias-brand-primary)" : "var(--dsw-alias-bg-layer-3)",
			transition: "background .15s",
		});

		/** The knob. */
		const knobStyle = (on) => ({
			position: "absolute",
			top: "2px",
			left: on ? "18px" : "2px",
			width: "16px",
			height: "16px",
			borderRadius: "999px",
			background: on ? "var(--dsw-alias-label-primary-foreground)" : "var(--dsw-alias-label-tertiary)",
			transition: "left .15s",
		});

		/** A scheme chip: light / dark. */
		const chipStyle = (active) => ({
			font: "inherit",
			fontSize: "12px",
			padding: "3px 10px",
			borderRadius: "999px",
			cursor: "pointer",
			border: "1px solid " + (active ? "var(--dsw-alias-brand-primary)" : "var(--dsw-alias-border-l2)"),
			background: active ? "var(--dsw-alias-bg-layer-3)" : "transparent",
			color: "var(--dsw-alias-label-primary)",
		});

		/** The one <style> this plugin owns; disabled (not removed) while the theme is off. */
		let styleElement = null;

		const ALL_LAYERS_CSS = MOTION_VARIABLES + MOTION_CSS + GLASS_CSS + RUNNING_CSS + PROSE_VARIABLES + PROSE_CSS + IDENTITY_CSS + STAMP_CSS + CODEBLOCK_CSS + PAPER_VARIABLES + PAPER_CSS + DETAILS_CSS + ACCESS_VARIABLES + ACCESS_CSS + TOC_CSS + HERO_CSS + ROUND_CSS + TOOLROW_CSS;

		function buildStyleText(accentId, layers) {
			const base = layers.glass && layers.round
				? ALL_LAYERS_CSS
				: MOTION_VARIABLES + MOTION_CSS + (layers.glass ? GLASS_CSS : "") + RUNNING_CSS + PROSE_VARIABLES + PROSE_CSS + IDENTITY_CSS + STAMP_CSS + CODEBLOCK_CSS + PAPER_VARIABLES + PAPER_CSS + DETAILS_CSS + ACCESS_VARIABLES + ACCESS_CSS + TOC_CSS + HERO_CSS + (layers.round ? ROUND_CSS : "") + TOOLROW_CSS;
			const paperOff = layers.paper ? "" : PAPER_OFF_CSS;
			const accentVars = ACCENT_PRESETS[accentId]?.variablesCss || "";
			return base + paperOff + (accentVars ? "\n" + accentVars : "");
		}

		function syncStyleLayer() {
			if (styleElement !== null) styleElement.textContent = buildStyleText(currentAccent, currentLayers);
		}

		function setStyleEnabled(on) {
			if (styleElement !== null) styleElement.disabled = !on;
		}

		function applyStyleLayer(ctx) {
			if (typeof document === "undefined") return;
			// One stylesheet for all decorative layers: they share the same <style>
			// so a single cleanup path retracts all of them.
			const style = document.createElement("style");
			style.dataset.plugin = SOURCE;
			style.textContent = buildStyleText(currentAccent, currentLayers);
			style.disabled = !readEnabled();
			document.head.appendChild(style);
			styleElement = style;

			// ctx.effect runs its body now and disposes what it returns, so the cleanup
			// has to be the returned function. Written as a bare body it removed the
			// stylesheet the instant it was appended.
			ctx.effect(() => () => {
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
		function withThemeFade(run) {
			const doc = globalThis.document;
			const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
			if (!doc || reduced) { run(); return; }
			if (typeof doc.startViewTransition === "function") {
				let invoked = false;
				// The UA crossfade is translucent at its midpoint, so the overlay needs an
				// opaque surface behind it. Use the CURRENT (outgoing) surface and set it
				// before the transition exists: if the overlay paints ahead of the
				// snapshots, it matches the page it covers instead of flashing the incoming
				// theme. A new-theme fill here showed up as a one-frame white/black flash.
				const background = globalThis.getComputedStyle?.(doc.body)?.backgroundColor;
				if (background) doc.documentElement.style.setProperty(VT_BACKGROUND, background);
				try {
					const transition = doc.startViewTransition(() => {
						invoked = true;
						// Snap colours to their final values before the new snapshot. A
						// running colour transition is captured at its START value, and the
						// element then "changes a beat late" when the live DOM returns.
						doc.body?.setAttribute(FREEZE_ATTRIBUTE, "");
						run();
					});
					const release = () => doc.body?.removeAttribute(FREEZE_ATTRIBUTE);
					if (transition?.finished?.then) transition.finished.then(release, release);
					globalThis.setTimeout(release, FADE_MS + 320);
					return;
				} catch {
					/* a refused transition must not swallow the switch */
					if (invoked) return;
				}
			}
			if (!doc.body || !doc.documentElement) { run(); return; }
			const body = doc.body;
			body.setAttribute(FADE_ATTRIBUTE, "");
			void doc.documentElement.offsetHeight;
			try {
				run();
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
		 * The live-session accent, data half.
		 *
		 * DSH renders the sidebar row without a state attribute, so this copies
		 * ctx.sessions.list's running flag onto the row DSH already marks with
		 * data-row-key="session:<id>"; the stylesheet does the rest. Repaints run on
		 * list changes and on the gestures that mount rows the list never sees
		 * (expanding a Workspace group renders rows that were not in the tree yet).
		 * The listeners are capture-phase and rAF-coalesced, so a burst of updates
		 * costs at most one scan per frame.
		 * @param ctx - client cordis context.
		 */
		function applyLiveRows(ctx) {
			const doc = globalThis.document;
			if (!doc || typeof doc.querySelectorAll !== "function" || typeof doc.addEventListener !== "function") return;
			const list = ctx.sessions && ctx.sessions.list;
			if (!list || typeof list.getSnapshot !== "function") return;

			const paint = () => {
				const snapshot = list.getSnapshot();
				const byId = (snapshot && snapshot.byId) || {};
				const rows = doc.querySelectorAll("[data-row-key^='session:']");
				for (const row of rows) {
					const key = row.getAttribute("data-row-key") || "";
					const summary = key.startsWith("session:") ? byId[key.slice(8)] : undefined;
					if (summary !== undefined && summary.running === true) {
						if (row.getAttribute(LIVE_ATTRIBUTE) !== "running") row.setAttribute(LIVE_ATTRIBUTE, "running");
					} else if (row.hasAttribute(LIVE_ATTRIBUTE)) {
						row.removeAttribute(LIVE_ATTRIBUTE);
					}
				}
				// Rows can mount after the status store last changed (expanding a group),
				// so every gesture repaint re-applies the waiting mark from the last snapshot.
				paintPending(doc, pendingSnapshot);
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

			// A capture-phase listener sees the Workspace header's click and the row's
			// keyboard expansion alike; visibilitychange covers a tab that was hidden
			// while the state moved on.
			const gestures = ["click", "keydown", "focusin", "visibilitychange"];
			for (const name of gestures) doc.addEventListener(name, schedule, true);

			paint();
			const stop = typeof list.subscribe === "function" ? list.subscribe(schedule) : null;
			ctx.effect(() => () => {
				if (typeof stop === "function") stop();
				for (const name of gestures) doc.removeEventListener(name, schedule, true);
				if (frame !== 0 && typeof globalThis.cancelAnimationFrame === "function") globalThis.cancelAnimationFrame(frame);
				frame = 0;
			}, SOURCE + ": live rows");
		}

		/**
		 * The waiting-on-you mark, data half.
		 *
		 * `running` is on the public session list, so applyLiveRows reads it without
		 * React. `pendingInteraction` is not: it lives in the session-status store that
		 * dsh-client-ui-session registers as a ROOT slot hook, which reaches a plugin
		 * only as a `useSessionStatus` prop on a slot component. This file therefore
		 * registers a component that renders nothing and does exactly one thing: keep
		 * the store's pending kind on the matching sidebar row.
		 *
		 * The same gesture listeners as the running mark repaint from the last snapshot
		 * so a Workspace group that expands later still gets its marks.
		 */
		let pendingSnapshot = null;

		function paintPending(doc, statuses) {
			if (!statuses || typeof statuses.get !== "function") return;
			const rows = doc.querySelectorAll("[data-row-key^='session:']");
			for (const row of rows) {
				const key = row.getAttribute("data-row-key") || "";
				const status = key.startsWith("session:") ? statuses.get(key.slice(8)) : undefined;
				const pending = status && status.pendingInteraction ? status.pendingInteraction : null;
				const kind = pending && PENDING_KINDS.indexOf(pending.kind) !== -1 ? pending.kind : "";
				if (kind.length > 0) {
					if (row.getAttribute(PENDING_ATTRIBUTE) !== kind) row.setAttribute(PENDING_ATTRIBUTE, kind);
				} else if (row.hasAttribute(PENDING_ATTRIBUTE)) {
					row.removeAttribute(PENDING_ATTRIBUTE);
				}
			}
		}

		function applyPendingRows(ctx) {
			if (typeof ctx.slots?.inject !== "function" || typeof ctx.slots.register !== "function") return;
			const react = require("react");
			const h = react.createElement;

			function CinnabarPendingWatch(props) {
				const statuses = props.useSessionStatus((state) => state);
				react.useEffect(() => {
					pendingSnapshot = statuses;
					const doc = globalThis.document;
					if (doc && typeof doc.querySelectorAll === "function") paintPending(doc, statuses);
				}, [statuses]);
				return null;
			}

			// The hook is only called where it exists: a host without the session
			// package still renders this entry, it just has nothing to watch.
			function CinnabarPendingBridge(props) {
				if (typeof props.useSessionStatus !== "function") return null;
				return h(CinnabarPendingWatch, props);
			}

			ctx.slots.inject("sidebar.footer.action", () => ctx.slots.register({
				name: "sidebar.footer.action",
				id: "cinnabar-pending",
				// Renders null, so the order only decides where an invisible node sits.
				order: 0,
			}, CinnabarPendingBridge));
		}

		function apply(ctx) {
			// Carry a pre-0.4 selection over before anything paints.
			step("adopt legacy choice", () => adoptLegacyChoice(ctx));
			currentAccent = readAccent();
			currentLayers = readLayerPrefs();
			// Install synchronously so the first frame already has the palette; the
			// effect owns the teardown only.
			step("palette layer", () => {
				applyPalette(ctx, readEnabled(), currentAccent);
				ctx.effect(() => () => applyPalette(ctx, false), SOURCE + ": palette layer");
			});
			step("register settings row", () => applySettingsRow(ctx));
			step("theme crossfade", () => installThemeFade(ctx));
			step("style layer", () => applyStyleLayer(ctx));
			// The sheet is up, so the rows it accents can be marked.
			step("live rows", () => applyLiveRows(ctx));
			// The waiting mark needs the session-status root hook, which only arrives as a
			// slot component prop: an invisible entry does the watching.
			step("pending rows", () => applyPendingRows(ctx));
			// After the stylesheet, because the curtain is styled by it.
			step("boot entrance", () => playBoot(ctx));
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	},
});
