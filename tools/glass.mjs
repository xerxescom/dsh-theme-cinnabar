/**
 * The liquid-glass material: a third stylesheet layer, one recipe per scheme.
 *
 * What "liquid glass" means here, in the order the browser paints it:
 *
 *   1. **A translucent fill.** The composer is its surface token at a fixed
 *      percentage over whatever blurs behind it. The remaining slice is what
 *      makes scrolled chat text smear through the pane instead of vanishing
 *      under it.
 *   2. **A backdrop blur with a saturation lift.** The blur is the effect; the
 *      saturation keeps a flat surface from going grey, which is what a plain
 *      `blur()` does to near-black (and to warm paper).
 *   3. **A specular rim.** One hairline on the top edge, one on the bottom.
 *      That pair is what reads as *glass* and not as *translucency*, because it
 *      implies a light source above the pane.
 *   4. **An accent bloom.** A cinnabar radial in the top-left corner, mixed
 *      from `--dsw-alias-state-business-primary` rather than a literal, so the
 *      glow can never drift from the accent.
 *
 * Two intensities, two schemes:
 *
 *   - **standard (润泽):**
 *     - dark — ink glass. 88% of the surface, white rim, smoked brightness.
 *       Bound: a pure-white backdrop (body text clears 7:1 there).
 *     - light — paper glass. 92% over a 45/55 paper/white mix, warm cinnabar
 *       rim, no brightness shift. Bound: a pure-black backdrop (secondary text
 *       clears 4.5:1 there).
 *   - **crystal (晶透):**
 *     - dark — 76% fill, 30px blur, stronger sheen, ring, and bloom. Checked
 *       against reading surfaces (`bg-base` and `markdown-code-block`).
 *     - light — 82% over a 40/60 paper/white mix, 26px blur, stronger warm
 *       rim, ring, and bloom. Checked against reading surfaces.
 *
 * Surfaces covered (all keyed on stable DSH 0.4 `data-*` hooks):
 *   - `[data-composer-card]` (plus clearing `[data-composer-seat]` fade and
 *     flooring `[data-composer-dock]` with paper + grain)
 *   - Takeover cards: `[data-approval-key] > div`, `[data-question-key] > section`,
 *     `[data-plan-review-key] > section`
 *   - Stack bars: `[data-goal-bar] > div`, `[data-queue-dock] > div` (glass on
 *     `::before`; `::after` border stays untouched)
 *   - Session panel: `[data-session-panel]` (no `::before` ring — `overflow-y: auto`)
 *   - Settings modal & floating windows: `[data-shortcut-modal="settings"]`,
 *     `[data-dockkit-float]:not([data-dockkit-content])` (rebinds
 *     `--dsw-alias-settings-card-fill` so inner cards let the modal glass breathe)
 *
 * The light pane steps aside while the optional background image is on: that
 * image makes the backdrop arbitrary, and light readability is built on an
 * opaque paper surface. Without the image the composer is glass; with it the
 * composer and its seat scrim stay solid.
 *
 * Two rules the layer keeps:
 *
 *   - **Readability is still the gate.** `tools/check.mjs` recomputes both
 *     bounds on every run from `tokens.json` and the numbers below.
 *   - **Only what DSH does not already have.** The design system ships its own
 *     frosted menus (`--dsw-menu-surface-fill` + `--dsw-menu-backdrop-filter:
 *     blur(40px)`), so this file does not re-implement them; it does not even
 *     set those variables. The composer is the surface with no material, and
 *     that is what this layer fills in.
 *
 * One thing rides here only because of this layer: the statistics dock under
 * the card gets a sheet of paper of its own. Removing the seat's fade (see
 * `schemeCss`) is what lets the transcript smear under the glass, and it also
 * let scrolled prose print through the readings at article size. The card keeps
 * the smear; the dock, which is chrome and not a surface, gets a floor.
 */

/**
 * The dark material's numbers. Every literal the dark stylesheet prints comes
 * from here, so a colour check can read the same constants instead of scraping
 * CSS.
 */
export const GLASS = {
  /** Pane fill as a fraction of its surface token, over the blurred backdrop. */
  fill: 0.88,
  /** Blur radius of the pane. */
  blurPx: 26,
  /** Saturation lift: the ingredient that keeps a near-black surface from going grey. */
  saturate: 180,
  /** Backdrop brightness. Slightly under 1 so the pane reads as smoked glass. */
  brightness: 0.96,
  /** White wash along the top edge of the pane, and its softer midpoint. */
  sheen: 0.14,
  sheenSoft: 0.045,
  /** The same wash while the composer has focus, and its midpoint. */
  sheenActive: 0.19,
  sheenActiveSoft: 0.06,
  /** Black wash along the bottom edge. */
  bottomWash: 0.06,
  /** White inset hairline, top edge, and the stronger focused value. */
  rimTop: 'rgba(255, 255, 255, 0.34)',
  rimTopActive: 'rgba(255, 255, 255, 0.44)',
  /** Black inset hairline, bottom edge, and the stronger focused value. */
  rimBottom: 'rgba(0, 0, 0, 0.36)',
  rimBottomActive: 'rgba(0, 0, 0, 0.38)',
  /** The 1px gradient ring: bright where the light enters, faint on the swing. */
  ring: {
    head: 'rgba(255, 255, 255, 0.65)',
    mid: 'rgba(255, 255, 255, 0.14)',
    tail: 'rgba(255, 255, 255, 0.36)',
    headActive: 'rgba(255, 255, 255, 0.78)',
    midActive: 'rgba(255, 255, 255, 0.18)',
    tailActive: 'rgba(255, 255, 255, 0.44)',
  },
  /** Accent bloom in the pane's top-left corner, as a percentage of the token. */
  bloom: 26,
  bloomActive: 32,
  /** Drop shadow under the pane, resting and focused. */
  shadow: '0 22px 56px -20px rgba(0, 0, 0, 0.72)',
  shadowActive: '0 26px 64px -22px rgba(0, 0, 0, 0.76)',
}

/**
 * The light material's numbers. The dark recipe inverted: the pane is lifted
 * off the paper instead of smoked, and the rim is warm instead of white.
 */
export const GLASS_LIGHT = {
  /**
   * 92% over a 45/55 paper/white mix keeps `label-secondary` at 4.72:1 over a
   * pure-black backdrop. At 88% (the dark value) it would be 4.15:1, under the
   * 4.5 floor; the lift also makes the pane read as a sheet above the paper
   * rather than as the same surface with a border.
   */
  fill: 0.92,
  /** Share of `--dsw-alias-bg-base` in the pane's fill; the rest is white. */
  tint: 45,
  blurPx: 22,
  saturate: 150,
  brightness: 1,
  /** A white wash still helps over the translucent edge of a photo. */
  sheen: 0.48,
  sheenSoft: 0.15,
  sheenActive: 0.58,
  sheenActiveSoft: 0.20,
  bottomWash: 0.03,
  /** The light source is warm here: a cinnabar hairline over paper. */
  rimTop: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 26%, transparent)',
  rimTopActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 34%, transparent)',
  /** A brown-black, not a neutral black: the shadow belongs to the paper. */
  rimBottom: 'rgba(96, 64, 44, 0.10)',
  rimBottomActive: 'rgba(96, 64, 44, 0.12)',
  ring: {
    head: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 38%, transparent)',
    mid: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent)',
    tail: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, transparent)',
    headActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 46%, transparent)',
    midActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent)',
    tailActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent)',
  },
  bloom: 14,
  bloomActive: 19,
  shadow: '0 18px 40px -22px rgba(122, 84, 56, 0.24)',
  shadowActive: '0 22px 48px -24px rgba(122, 84, 56, 0.30)',
}

/**
 * The high-clarity ("crystal" / 晶透) dark material. Lower fill opacity and a
 * wider blur radius make scrolling content clearly smear through the pane;
 * checked against reading surfaces (`--dsw-alias-bg-base` and
 * `--dsw-alias-markdown-code-block`).
 */
export const GLASS_CRYSTAL = {
  fill: 0.76,
  blurPx: 30,
  saturate: 195,
  brightness: 0.98,
  sheen: 0.18,
  sheenSoft: 0.06,
  sheenActive: 0.24,
  sheenActiveSoft: 0.08,
  bottomWash: 0.05,
  rimTop: 'rgba(255, 255, 255, 0.42)',
  rimTopActive: 'rgba(255, 255, 255, 0.54)',
  rimBottom: 'rgba(0, 0, 0, 0.34)',
  rimBottomActive: 'rgba(0, 0, 0, 0.38)',
  ring: {
    head: 'rgba(255, 255, 255, 0.76)',
    mid: 'rgba(255, 255, 255, 0.18)',
    tail: 'rgba(255, 255, 255, 0.44)',
    headActive: 'rgba(255, 255, 255, 0.88)',
    midActive: 'rgba(255, 255, 255, 0.22)',
    tailActive: 'rgba(255, 255, 255, 0.52)',
  },
  bloom: 32,
  bloomActive: 38,
  shadow: '0 22px 56px -20px rgba(0, 0, 0, 0.72)',
  shadowActive: '0 26px 64px -22px rgba(0, 0, 0, 0.76)',
}

/**
 * The high-clarity ("crystal" / 晶透) light material. Lower fill opacity and
 * paper tint lift the sheet brighter above the page while keeping warm
 * cinnabar specular edges.
 */
export const GLASS_CRYSTAL_LIGHT = {
  fill: 0.82,
  tint: 40,
  blurPx: 26,
  saturate: 165,
  brightness: 1.02,
  sheen: 0.56,
  sheenSoft: 0.18,
  sheenActive: 0.66,
  sheenActiveSoft: 0.24,
  bottomWash: 0.025,
  rimTop: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 34%, transparent)',
  rimTopActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 42%, transparent)',
  rimBottom: 'rgba(96, 64, 44, 0.10)',
  rimBottomActive: 'rgba(96, 64, 44, 0.13)',
  ring: {
    head: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 46%, transparent)',
    mid: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent)',
    tail: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent)',
    headActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 54%, transparent)',
    midActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent)',
    tailActive: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 36%, transparent)',
  },
  bloom: 18,
  bloomActive: 24,
  shadow: '0 18px 42px -22px rgba(122, 84, 56, 0.24)',
  shadowActive: '0 22px 50px -24px rgba(122, 84, 56, 0.30)',
}

/**
 * The backdrops each fill was sized against.
 *
 * `#ffffff` is not the usual case for dark, it is the bound: a bright
 * photograph behind the optional background layer, or a code block full of
 * white text averaged by a 26px blur. `#000000` is the same bound for light: a
 * dark photo scrolling under the composer. If the pane passes there, it passes
 * everywhere the app can take it.
 */
export const GLASS_WORST_CASE = {
  backdrop: '#ffffff',
  floors: { '--dsw-alias-label-primary': 7, '--dsw-alias-label-secondary': 4.5 },
}

export const GLASS_WORST_CASE_LIGHT = {
  backdrop: '#000000',
  floors: { '--dsw-alias-label-primary': 7, '--dsw-alias-label-secondary': 4.5 },
}

const DARK_SCOPE = 'body[data-ds-dark-theme]'
/**
 * Light has no body attribute of its own, so it is the absence of the dark one.
 *
 * The background picture no longer disables it. It used to: the picture makes
 * the backdrop arbitrary, so the pane fell back to solid paper. But the gate
 * already measures this recipe over PURE BLACK — the worst a photo can be —
 * and `label-secondary` still clears 4.72:1. A surface that is 92% opaque over
 * a known bound does not need the picture switched off; refusing it was
 * caution, not arithmetic.
 */
const LIGHT_SCOPE = 'body:not([data-ds-dark-theme])'

/** One decimal, as a percentage, for gradients. */
const pct = (value) => `${Math.round(value * 100)}%`

/**
 * How far the footer's sheet of paper spills past the dock's own box, in px.
 *
 * The dock is the last row of the composer and the InputBar root keeps 4px of
 * bottom padding under it, so a sheet that stops at the dock's border box
 * leaves a 4px slot where a clipped line of prose survives. The spill closes
 * that slot; it changes no height, because the padding it rides on is cancelled
 * by the same negative margin.
 */
const DOCK_SPILL_PX = 16

/**
 * One scheme's rules: the composer, takeover cards, composer stack bars,
 * session panel, settings modal, floating dockkit windows, their lens edges,
 * the seat change, and the two fallbacks. Written as a function so every
 * recipe and scheme keeps the same structure and cannot drift.
 *
 * @param {typeof GLASS} glass Numeric material constants.
 * @param {string} scope The body selector the rules hang from.
 * @param {string} label Human-readable recipe name for the comment.
 * @param {{ fill: string, panelFill: string, modalFill: string, modalCardPct: string }} surfaces Surface fills.
 * @returns {string} One scheme's stylesheet text.
 */
function schemeCss(glass, scope, label, { fill, panelFill, modalFill, modalCardPct }) {
  const backdrop = `blur(${glass.blurPx}px) saturate(${glass.saturate}%) brightness(${glass.brightness})`
  const paneBackground = (surfaceFill, active = false) => `
    radial-gradient(120% 140% at 10% -20%,
      color-mix(in srgb, var(--dsw-alias-state-business-primary) ${active ? glass.bloomActive : glass.bloom}%, transparent),
      transparent 62%),
    linear-gradient(180deg,
      rgba(255, 255, 255, ${active ? glass.sheenActive : glass.sheen}),
      rgba(255, 255, 255, ${active ? glass.sheenActiveSoft : glass.sheenSoft}) 36%,
      rgba(255, 255, 255, 0) 64%,
      rgba(0, 0, 0, ${glass.bottomWash})),
    ${surfaceFill}`
  const ring = (state) => `linear-gradient(150deg,
      ${glass.ring[state === 'active' ? 'headActive' : 'head']} 0%,
      ${glass.ring[state === 'active' ? 'midActive' : 'mid']} 24%,
      transparent 52%,
      ${glass.ring[state === 'active' ? 'midActive' : 'mid']} 76%,
      ${glass.ring[state === 'active' ? 'tailActive' : 'tail']} 100%)`
  /*
   * Why the glass lives on ::before and not on the card itself: an element with
   * its own backdrop-filter becomes a Backdrop Root, so every descendant's
   * backdrop-filter only sees what is inside the card. The composer hosts the
   * slash-command menu as a child; with the blur on the card, that menu's own
   * frosted material blurred nothing and the transcript printed straight
   * through it. A z-index:-1 pseudo-element inside an isolated host gives the
   * same look without making the host a Backdrop Root.
   */
  const composerHost = '[data-composer-card]'
  const takeoverHosts = ['[data-approval-key] > div', '[data-question-key] > section', '[data-plan-review-key] > section']
  const modalHosts = ['[data-shortcut-modal="settings"]', '[data-dockkit-float]:not([data-dockkit-content])']
  const sel = (list, suffix = '') => list.map((item) => `${scope} ${item}${suffix}`).join(',\n')
  const allHosts = [composerHost, ...takeoverHosts, ...modalHosts]
  const glassLayer = (surfaceFill) => `{
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  pointer-events: none;
  background:${paneBackground(surfaceFill)};
  -webkit-backdrop-filter: ${backdrop};
  backdrop-filter: ${backdrop};
}`
  const solidFallback = `
  ${scope} [data-composer-seat][data-conversation-region=composer] {
    background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-base) 0%, transparent) 0px, var(--dsw-alias-bg-base) 36px);
  }

  ${scope} [data-composer-card],
  ${scope} [data-composer-card]:focus-within,
  ${scope} [data-approval-key] > div,
  ${scope} [data-question-key] > section,
  ${scope} [data-plan-review-key] > section {
    background: var(--dsw-specific-input-major);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: var(--dsw-elevation-soft);
  }

  ${scope} [data-session-panel] {
    background: var(--dsw-alias-bg-layer-1);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: none;
  }

  ${scope} [data-shortcut-modal="settings"],
  ${scope} [data-dockkit-float]:not([data-dockkit-content]) {
    background: var(--dsw-alias-bg-layer-2);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: var(--dsw-elevation-soft);
  }

  ${scope} [data-shortcut-modal="settings"] {
    --dsw-alias-settings-card-fill: var(--dsw-alias-bg-layer-2);
  }

  ${scope} [data-goal-bar] > div::before,
  ${scope} [data-queue-dock] > div::before {
    background: var(--dsw-alias-bg-layer-2);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }

  ${scope} [data-goal-bar] > div,
  ${scope} [data-queue-dock] > div {
    box-shadow: none;
  }

  ${sel(allHosts, '::before')},
  ${scope} [data-composer-card]:focus-within::before {
    background: none;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }

  ${scope} [data-composer-card]:not([class*="cardWorkspaceTrigger"])::after,
  ${sel([...takeoverHosts, ...modalHosts], '::after')} {
    display: none;
  }

  /* The stock scrim is back, so the footer already stands on paper: the sheet
     would only paint the same paper twice, and its grain would become the one
     grained surface on an otherwise flat page. */
  ${scope} [data-composer-seat] [data-composer-dock] {
    padding-bottom: 0;
    margin-bottom: 0;
    background: none;
  }`

  return `
/* ---- liquid glass: ${label} (${scope}) ---- */
/* The fill is at ${pct(glass.fill)}; tools/check.mjs re-measures the recipes
   every run. Menus are not here: DSH already ships a frosted menu material of its own. */

/* The composer: floating over the session, so the blur has something to chew
   on while messages scroll by. */
${sel(allHosts)} {
  isolation: isolate;
  background: transparent;
}

${sel([composerHost, ...takeoverHosts], '::before')} ${glassLayer(fill)}

${sel(modalHosts, '::before')} ${glassLayer(modalFill)}

${scope} [data-composer-card] {
  /* The design system's own elevation stroke stays in the stack: it is the
     0.5px rim outside the glass, and dropping it would leave the pane edgeless. */
  box-shadow:
    inset 0 1px 0 ${glass.rimTop},
    inset 0 -1px 0 ${glass.rimBottom},
    var(--dsw-elevation-soft),
    ${glass.shadow};
  transition: box-shadow var(--cinnabar-dur) var(--cinnabar-ease);
}

/* Composer takeover cards: approval, user question, and plan review. */
${scope} [data-approval-key] > div,
${scope} [data-question-key] > section,
${scope} [data-plan-review-key] > section {
  position: relative;
  box-shadow:
    inset 0 1px 0 ${glass.rimTop},
    inset 0 -1px 0 ${glass.rimBottom},
    var(--dsw-elevation-soft),
    ${glass.shadow};
  transition: box-shadow var(--cinnabar-dur) var(--cinnabar-ease);
}

/* Composer stack bars: goal bar and queue dock already render their backdrop
   on ::before and their border on ::after; keep ::after untouched. */
${scope} [data-goal-bar] > div::before,
${scope} [data-queue-dock] > div::before {
  background:${paneBackground(modalFill)};
  -webkit-backdrop-filter: ${backdrop};
  backdrop-filter: ${backdrop};
}

${scope} [data-goal-bar] > div,
${scope} [data-queue-dock] > div {
  box-shadow:
    inset 0 1px 0 ${glass.rimTop},
    inset 0 -1px 0 ${glass.rimBottom};
}

/* Session panel: has overflow-y: auto, so intentionally omits the ::before ring. */
${scope} [data-session-panel] {
  background:${paneBackground(panelFill)};
  -webkit-backdrop-filter: ${backdrop};
  backdrop-filter: ${backdrop};
  box-shadow:
    inset 0 1px 0 ${glass.rimTop},
    inset 0 -1px 0 ${glass.rimBottom},
    var(--dsw-elevation-soft);
}

/* Settings modal and dockkit floating windows. */
${scope} [data-shortcut-modal="settings"],
${scope} [data-dockkit-float]:not([data-dockkit-content]) {
  box-shadow:
    inset 0 1px 0 ${glass.rimTop},
    inset 0 -1px 0 ${glass.rimBottom},
    var(--dsw-elevation-soft),
    ${glass.shadow};
}

/* Soften inner settings cards so the modal glass reads behind them. */
${scope} [data-shortcut-modal="settings"] {
  --dsw-alias-settings-card-fill: color-mix(in srgb, var(--dsw-alias-bg-layer-1) ${modalCardPct}, transparent);
}

/* The lens edge: a 1px gradient ring, bright where the light enters at the top
   left and faint on the opposite swing. This is the cue that makes a
   translucent pane read as glass instead of as a faded panel, and it costs no
   layout — a masked pseudo-element, no border, no padding on the card itself.
   Guarded, because without mask support the ring would paint over the pane. */
@supports ((mask-composite: exclude) or (-webkit-mask-composite: xor)) {
  ${scope} [data-composer-card]:not([class*="cardWorkspaceTrigger"])::after,
  ${sel([...takeoverHosts, ...modalHosts], '::after')} {
    content: '';
    box-sizing: border-box;
    position: absolute;
    inset: 0;
    z-index: 1;
    padding: 1px;
    border-radius: inherit;
    pointer-events: none;
    background: ${ring('rest')};
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
  }

  ${scope} [data-composer-card]:not([class*="cardWorkspaceTrigger"]):focus-within::after {
    background: ${ring('active')};
  }
}

/* The seat behind the composer paints an opaque fade, and it exists for one
   reason: the stock composer is a solid fill, so scrolled text would crash into
   it. The glass card *is* that readability measure now — its fill and blur are
   gated to clear the text floors over the bound — so keeping the fade would
   only hide the material. What the fade also did, without saying so, was end
   the transcript above the statistics row; the dock rule below gives that one
   row its floor back. */
${scope} [data-composer-seat][data-conversation-region=composer] {
  background: none;
}

/* The one row of the composer that is not material: the dock under the card
   (turns and steps, output speed, tokens, cache hits, the context meter, and
   whatever else a plugin registers there). With the seat's fade gone, scrolled
   prose prints straight through those readings at the same size, weight and
   near enough the same colour as the article, and the two cannot be told apart
   — a readability defect, not a matter of taste.
   So the fade comes back as a sheet, and only where it is needed: the dock's
   own box, at the card's full width, in paper and grain. The card keeps its
   glass and the text still smears under *it*; the footer, which is not a
   surface the transcript should show through, gets a floor. */
${scope} [data-composer-seat] [data-composer-dock] {
  width: 100%;
  padding-bottom: ${DOCK_SPILL_PX}px;
  margin-bottom: -${DOCK_SPILL_PX}px;
  background-color: var(--dsw-alias-bg-base);
  background-image: var(--cinnabar-grain);
  background-size: var(--cinnabar-grain-tile) var(--cinnabar-grain-tile);
}

${scope}[data-cinnabar-paper="off"] [data-composer-seat] [data-composer-dock] {
  background-image: none;
}

/* While the caret is in the composer the pane catches a little more light:
   the "liquid" half of the material is that it reacts, not that it moves. */
${scope} [data-composer-card]:focus-within::before {
  background:${paneBackground(fill, true)};
}

${scope} [data-composer-card]:focus-within {
  box-shadow:
    inset 0 1px 0 ${glass.rimTopActive},
    inset 0 -1px 0 ${glass.rimBottomActive},
    var(--dsw-elevation-soft),
    ${glass.shadowActive};
}

/* No backdrop-filter (older engines, or a compositor that refused it): restore
   the stock scrim and fall back to the opaque surface, so the pane is never a
   washed-out smear. */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
${solidFallback}
}

/* The OS-level "reduce transparency" switch is the user saying they want the
   material gone, not softened. Same treatment as an unsupported engine. */
@media (prefers-reduced-transparency: reduce) {
${solidFallback}
}
`
}

function buildGlassSheet(darkGlass, lightGlass, labelPrefix, modalCardPct, darkScope = DARK_SCOPE, lightScope = LIGHT_SCOPE) {
  const darkFill = `color-mix(in srgb, var(--dsw-specific-input-major) ${pct(darkGlass.fill)}, transparent)`
  const darkPanelFill = `color-mix(in srgb, var(--dsw-alias-bg-layer-1) ${pct(darkGlass.fill)}, transparent)`
  const darkModalFill = `color-mix(in srgb, var(--dsw-alias-bg-layer-2) ${pct(darkGlass.fill)}, transparent)`
  const lightPaperMix = `color-mix(in srgb, var(--dsw-alias-bg-base) ${lightGlass.tint}%, white)`
  const lightFill = `color-mix(in srgb, ${lightPaperMix} ${pct(lightGlass.fill)}, transparent)`
  const lightPanelFill = `color-mix(in srgb, ${lightPaperMix} ${pct(lightGlass.fill)}, transparent)`
  const lightModalFill = `color-mix(in srgb, ${lightPaperMix} ${pct(lightGlass.fill)}, transparent)`
  return (
    schemeCss(darkGlass, darkScope, `${labelPrefix} dark / ink`, {
      fill: darkFill,
      panelFill: darkPanelFill,
      modalFill: darkModalFill,
      modalCardPct,
    }) +
    schemeCss(lightGlass, lightScope, `${labelPrefix} light / paper`, {
      fill: lightFill,
      panelFill: lightPanelFill,
      modalFill: lightModalFill,
      modalCardPct,
    })
  )
}

/**
 * The standard ("润泽") glass stylesheet, both schemes.
 * Active by default and whenever `data-cinnabar-glass` is neither `"off"` nor `"crystal"`.
 *
 * Written as one string so the client bundle can carry it without a network
 * round-trip, and so `tools/check.mjs` can scan exactly what ships.
 *
 * @returns {string} The stylesheet text.
 */
export function glassCss() {
  return buildGlassSheet(
    GLASS,
    GLASS_LIGHT,
    'standard',
    '72%',
    `${DARK_SCOPE}:not([data-cinnabar-glass="off"]):not([data-cinnabar-glass="crystal"])`,
    `${LIGHT_SCOPE}:not([data-cinnabar-glass="off"]):not([data-cinnabar-glass="crystal"])`,
  )
}

/**
 * The high-clarity ("晶透") glass stylesheet, both schemes.
 * Active when `body[data-cinnabar-glass="crystal"]` is set.
 *
 * @returns {string} The stylesheet text.
 */
export function glassCrystalCss() {
  return buildGlassSheet(
    GLASS_CRYSTAL,
    GLASS_CRYSTAL_LIGHT,
    'crystal',
    '58%',
    `${DARK_SCOPE}[data-cinnabar-glass="crystal"]`,
    `${LIGHT_SCOPE}[data-cinnabar-glass="crystal"]`,
  )
}
