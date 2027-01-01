/**
 * The motion and finish layer: the CSS this theme injects as one `<style>` tag.
 *
 * Everything here is deliberately built from Standard CSS that needs no DSH
 * internals: pseudo-elements, `::selection`, `:focus-visible`, transitions and
 * `@keyframes`. Nothing selects a hashed class name, so an upstream redesign
 * can only make a rule inert — never break the page.
 *
 * Two rules the layer must keep:
 *
 *   1. **Never raise contrast risk.** The readability gate measured 38 pairs of
 *      text-on-surface; this layer changes selection colour, focus rings and
 *      transitions, none of which are in that set, and it re-tints nothing the
 *      gate measures.
 *   2. **Respect reduced motion.** Every animation is inside a
 *      `prefers-reduced-motion: no-preference` block, so a user who asked the OS
 *      for calm gets instant, motionless UI.
 *
 * The palette values arrive as CSS variables (`--cinnabar-*`) written by the
 * client half, so this file carries no colour literals that could drift from
 * tokens.json.
 */

/**
 * The first-load curtain ("朱砂落印" / Cinnabar Seal).
 *
 * It paints after the client bundle runs, so it cannot be a real splash screen
 * — it is a veil over the shell that is already drawn. That is why it finishes
 * in ~1.05s, animates strictly on the compositor (transform + opacity, zero
 * dynamic `filter: blur()`), skips windows still hidden at load, and
 * dismisses immediately on any keydown or pointerdown.
 *
 * Animations are gated on `[data-run]` so the opaque paper veil appears
 * immediately to mask startup flashes while the animation clock waits for the
 * first real painted frame (double `requestAnimationFrame` in the browser, or
 * synchronous fallback when `requestAnimationFrame` is unavailable).
 *
 * Colours read `--cinnabar-boot-bg` and `--cinnabar-boot-accent` (written
 * inline by the client half / preview harness) so the seal and ink bloom match
 * the user's chosen accent and paper/ink surface from frame 0.
 *
 * Three beats:
 *   1. 0–250ms: a 78×78px rounded accent seal (::before) with the official
 *      whale mark (<svg>) knocked out in paper colour drops onto the textured
 *      surface while a double-layer ink wash and expanding ink ripple bloom.
 *   2. 250–700ms: the seal holds steady while a 36px accent rule unfolds below.
 *   3. 700–1050ms: the seal disperses outward gently while the paper lifts.
 *
 * One animation fills forwards: the paper itself (`cinnabar-boot-lift`), which
 * the client half removes on `animationend`. The mark is its own fixed layer
 * above the paper so it is never dimmed twice.
 *
 * Exported on its own so `tools/preview.mjs` plays this very text instead of
 * keeping a hand-made copy that would drift.
 * @returns {string} The boot-entrance stylesheet text.
 */
export function bootEntranceCss() {
  return /* css */ `
/* ---- boot entrance ------------------------------------------------------ */
@media (prefers-reduced-motion: no-preference) {
  .cinnabar-boot {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    pointer-events: none;
    contain: strict;
    background-color: var(--cinnabar-boot-bg, var(--dsw-alias-bg-base, #faf7f2));
    background-image: var(--cinnabar-grain, none);
    background-repeat: repeat;
    background-size: var(--cinnabar-grain-tile, 128px) var(--cinnabar-grain-tile, 128px);
    will-change: opacity, transform;
  }

  .cinnabar-boot[data-run] {
    /* Paper holds while the seal lands and blooms, then lifts softly. */
    animation: cinnabar-boot-lift 350ms var(--cinnabar-ease, cubic-bezier(.22,.61,.36,1)) 700ms forwards;
  }

  body[data-cinnabar-paper="off"] .cinnabar-boot {
    background-image: none;
  }

  @media (prefers-reduced-transparency: reduce) {
    .cinnabar-boot {
      background-image: none;
    }
  }

  /* Primary warm ink wash blooming under the seal — pure transform + opacity. */
  .cinnabar-boot::before {
    content: "";
    position: absolute;
    inset: -12%;
    background: radial-gradient(circle at 50% 48%,
      color-mix(in srgb, var(--cinnabar-boot-accent, var(--dsw-alias-state-business-primary, #c41002)) 13%, transparent) 0%,
      color-mix(in srgb, var(--cinnabar-boot-accent, var(--dsw-alias-state-business-primary, #c41002)) 7%, transparent) 18%,
      transparent 46%);
    transform: scale(.28);
    opacity: 0;
    will-change: transform, opacity;
  }

  .cinnabar-boot[data-run]::before {
    animation: cinnabar-boot-bloom 820ms var(--cinnabar-ease, cubic-bezier(.22,.61,.36,1)) 40ms backwards;
  }

  /* Expanding ink ripple ring layered over the wash for unmistakable diffusion. */
  .cinnabar-boot::after {
    content: "";
    position: absolute;
    inset: -16%;
    background: radial-gradient(circle at 50% 48%,
      transparent 16%,
      color-mix(in srgb, var(--cinnabar-boot-accent, var(--dsw-alias-state-business-primary, #c41002)) 8%, transparent) 24%,
      transparent 38%);
    transform: scale(.32);
    opacity: 0;
    will-change: transform, opacity;
  }

  .cinnabar-boot[data-run]::after {
    animation: cinnabar-boot-ripple 780ms var(--cinnabar-ease, cubic-bezier(.22,.61,.36,1)) 90ms backwards;
  }

  /* The mark layer. Fixed and pointer-transparent; direct <svg> child keeps
     the DOM contract used by smoke.mjs and preview.mjs. */
  .cinnabar-boot-mark {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    display: grid;
    place-items: center;
    pointer-events: none;
    contain: strict;
  }

  /* Rounded accent seal box rendered behind the whale SVG. */
  .cinnabar-boot-mark::before {
    content: "";
    grid-area: 1 / 1;
    width: 78px;
    height: 78px;
    border-radius: 18px;
    background: var(--cinnabar-boot-accent, var(--dsw-alias-state-business-primary, #c41002));
    box-shadow:
      0 12px 32px -8px color-mix(in srgb, var(--cinnabar-boot-accent, var(--dsw-alias-state-business-primary, #c41002)) 18%, transparent),
      0 0 0 1px color-mix(in srgb, var(--cinnabar-boot-bg, var(--dsw-alias-bg-base, #faf7f2)) 16%, transparent) inset;
    opacity: 0;
    will-change: transform, opacity;
  }

  .cinnabar-boot-mark[data-run]::before {
    animation: cinnabar-boot-seal 720ms var(--cinnabar-ease, cubic-bezier(.22,.61,.36,1)) backwards;
  }

  /* Official whale mark hollowed in paper colour, free of <svg> padding quirks. */
  .cinnabar-boot-mark svg {
    grid-area: 1 / 1;
    position: relative;
    z-index: 1;
    display: block;
    width: 46px;
    height: 33px;
    color: var(--cinnabar-boot-bg, var(--dsw-alias-bg-base, #faf7f2));
    opacity: 0;
    will-change: transform, opacity;
  }

  .cinnabar-boot-mark[data-run] svg {
    animation: cinnabar-boot-seal 720ms var(--cinnabar-ease, cubic-bezier(.22,.61,.36,1)) backwards;
  }

  /* Thin 36px accent rule unfolding beneath the seal. */
  .cinnabar-boot-mark::after {
    content: "";
    position: absolute;
    top: calc(50% + 54px);
    left: 50%;
    margin-left: -18px;
    width: 36px;
    height: 2px;
    border-radius: 1px;
    background: var(--cinnabar-boot-accent, var(--dsw-alias-state-business-primary, #c41002));
    opacity: 0;
    will-change: transform, opacity;
  }

  .cinnabar-boot-mark[data-run]::after {
    animation: cinnabar-boot-rule 680ms var(--cinnabar-ease, cubic-bezier(.22,.61,.36,1)) 70ms backwards;
  }

  @keyframes cinnabar-boot-seal {
    0% { opacity: 0; transform: scale(1.15) translateY(-4px); }
    28% { opacity: 1; transform: scale(.985) translateY(0); }
    40% { opacity: 1; transform: scale(1) translateY(0); }
    72% { opacity: 1; transform: scale(1) translateY(0); }
    100% { opacity: 0; transform: scale(1.08) translateY(0); }
  }

  @keyframes cinnabar-boot-rule {
    0% { opacity: 0; transform: scaleX(0); }
    34% { opacity: .9; transform: scaleX(1); }
    72% { opacity: .9; transform: scaleX(1); }
    100% { opacity: 0; transform: scaleX(.55); }
  }

  @keyframes cinnabar-boot-lift {
    from { opacity: 1; transform: translateY(0); }
    to { opacity: 0; transform: translateY(-6px); }
  }

  @keyframes cinnabar-boot-bloom {
    0% { opacity: 0; transform: scale(.28); }
    32% { opacity: 1; transform: scale(.86); }
    100% { opacity: 0; transform: scale(1.38); }
  }

  @keyframes cinnabar-boot-ripple {
    0% { opacity: 0; transform: scale(.32); }
    30% { opacity: .9; transform: scale(.88); }
    100% { opacity: 0; transform: scale(1.55); }
  }
}
`
}

/**
 * @returns {string} The stylesheet text.
 */
export function motionCss() {
  return /* css */ `
/* ---- motion and finish layer ------------------------------------------- */

/* Theme switch: colour changes ease instead of snapping. The 180ms is short
   enough to feel instant on a click and long enough to read as intentional. */
:root {
  --cinnabar-ease: cubic-bezier(.22, .61, .36, 1);
  --cinnabar-dur: 180ms;
}

body,
body [data-conversation-content],
body [data-conversation-scroll] {
  transition: background-color var(--cinnabar-dur) var(--cinnabar-ease),
              color var(--cinnabar-dur) var(--cinnabar-ease);
}

/* Theme switch crossfade. The primary path is the View Transitions API: the
   browser snapshots the whole page and dissolves old into new on the
   compositor, so a heavy session cannot drop frames. The fallback (engines
   without the API) is a cheap colour-only transition on the tree, armed by
   the client half for the switch window — never always-on, because that would
   replace the host's own opacity/transform transitions. */
@media (prefers-reduced-motion: no-preference) {
  /* The UA crossfade leaves both snapshots translucent at the midpoint, so
     whatever sits behind the overlay shows through. Painting the overlay with
     the incoming surface keeps the midpoint a blend of the two themes instead
     of a flash of the canvas/colour-scheme. */
  ::view-transition {
    background-color: var(--cinnabar-vt-bg, Canvas);
  }

  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation-duration: 240ms;
    animation-timing-function: var(--cinnabar-ease);
  }

  body[data-dsh-theme-fade],
  body[data-dsh-theme-fade] * {
    transition-property: color, background-color, border-color, outline-color !important;
    transition-duration: 220ms !important;
    transition-timing-function: var(--cinnabar-ease) !important;
    transition-delay: 0s !important;
  }

  /* Freeze: while the incoming snapshot is being captured, colour transitions
     must not be running — the capture records their start value and the element
     then looks like it changed after the crossfade (one beat late). Zero
     duration makes every token change land at its final value synchronously. */
  body[data-dsh-vt-freeze],
  body[data-dsh-vt-freeze] *,
  body[data-dsh-vt-freeze] *::before,
  body[data-dsh-vt-freeze] *::after {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }
}

/* Selection: a warm ink wash instead of the browser default blue, which is
   the loudest unthemed thing left on the page once the palette lands. */
::selection {
  background: var(--cinnabar-selection);
  color: var(--cinnabar-selection-text);
}

/* Focus rings: cinnabar, matching the accent, with a soft halo so keyboard
   users see the target without a hard rectangle. */
:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
  border-radius: var(--dsw-radius-xs, 4px);
  transition: outline-color var(--cinnabar-dur) var(--cinnabar-ease),
              box-shadow var(--cinnabar-dur) var(--cinnabar-ease);
  box-shadow: 0 0 0 4px var(--cinnabar-focus-halo);
}

/* Thin ink hairlines where the design system already draws borders: a warm
   undertone reads as paper rather than as a UI wireframe. */
body {
  caret-color: var(--dsw-alias-state-business-primary);
}

/* ---- motion ------------------------------------------------------------- */
@media (prefers-reduced-motion: no-preference) {
  /* Message rows settle upward as they arrive. Short travel (6px) and a fast
     ease keep long sessions from feeling animated.

     "backwards", never "both": an animation that keeps filling leaves the row
     animated for its whole life, which keeps a compositor layer per message and
     disables any backdrop-filter inside the row. The entrance is the whole
     point; the resting state belongs to the element's own style. */
  @keyframes cinnabar-rise {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: none; }
  }

  body [data-chat-turn] {
    animation: cinnabar-rise 220ms var(--cinnabar-ease) backwards;
  }

  /* Menus and dialogs get no entrance animation from this layer, on purpose.

     DSH's popovers are a translucent material: a 70% fill over
     "backdrop-filter: blur(40px)". The frost is what keeps the workspace list,
     the composer labels and the send button from reading through an open menu.
     Any animation that touches transform or opacity on the popover root makes
     it its own backdrop root for the duration, and the blur stops applying —
     the panel becomes a plain 70% tint over sharp page content. With "both" it
     never comes back, because the element stays animated for its whole life:
     that is the "floating panel covers the text" report, where the list behind
     the menu fought the menu labels.

     "backwards" would only limit the damage to the entrance (the frost snaps on
     at the end), and the host already animates its own menus
     (--dsh-menu-enter, 40ms). So the honest fix is to leave popovers alone. */

  /* Hover on interactive rows: a quick wash, not a fade. */
  body button,
  body [role='button'] {
    transition: background-color 120ms var(--cinnabar-ease),
                border-color 120ms var(--cinnabar-ease),
                color 120ms var(--cinnabar-ease);
  }

  /* The settings row's own switch, so it matches the shell's motion. */
  body [role='switch'] {
    transition: background-color 160ms var(--cinnabar-ease);
  }

  /* Scrollbar: keep the design system's thin bar, only soften its colour
     transition when the pointer enters it. */
  body ::-webkit-scrollbar-thumb {
    transition: background-color 160ms var(--cinnabar-ease);
  }
}

${bootEntranceCss()}

/* A user who asked for reduced motion gets every colour change instantly and
   no transform animations at all. */
@media (prefers-reduced-motion: reduce) {
  body,
  body * {
    animation: none !important;
    transition-duration: 0ms !important;
  }
}
`
}

/**
 * The variable block the client half writes before injecting {@link motionCss},
 * so the stylesheet never hard-codes a palette value.
 *
 * @param {{ selection: { light: string, dark: string }, selectionText: { light: string, dark: string }, focusHalo: { light: string, dark: string } }} config
 * @returns {string}
 */
export function motionVariables(config) {
  const block = (mode) => [
    `  --cinnabar-selection: ${config.selection[mode]};`,
    `  --cinnabar-selection-text: ${config.selectionText[mode]};`,
    `  --cinnabar-focus-halo: ${config.focusHalo[mode]};`,
  ].join('\n')

  return `body { color-scheme: light; ${block('light')} }\nbody[data-ds-dark-theme] { color-scheme: dark; ${block('dark')} }`
}
