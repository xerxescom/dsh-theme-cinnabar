/**
 * State stamps: the two exceptional states get a seal of their own.
 *
 * A failed turn and a turn cut off at the token ceiling are the only two
 * conversation states that deserve a mark. "Completed" is not one of them —
 * every single message completes, so stamping it would be wallpaper — and the
 * "waiting on you" state already owns the sidebar's trailing edge
 * (`tools/running.mjs`), where a second, unrelated mark would fight it.
 *
 * The hooks are `data-chat-flow-kind` values the chat package writes on the
 * same row that carries `data-chat-turn`:
 *
 *   "turn-error"      — a turn that ended in an error
 *   "turn-max-tokens" — a turn the model cut off at its output limit
 *
 * Both are real attributes (not CSS-module hashes), and both are emitted for
 * rows that also carry `[data-chat-turn]`, which is why every selector below is
 * scoped the same way as the reading surface.
 *
 * Static by design: the theme animates exactly two things (the launch curtain
 * and the running bar). A stamp that fades in would re-fire every time the
 * conversation re-renders — the opposite of a stamp.
 */

/**
 * The stamp stylesheet.
 * @returns {string}
 */
export function stampCss() {
  return /* css */ `
/* ---- state stamps -------------------------------------------------------
   A 24px square seal hung in the row's leading margin, exactly where a note in
   the margin would sit. The glyph carries the meaning; the double rule and the
   two-degree tilt are what make it read as a stamp rather than a badge.

   Cinnabar, not a new red: "correction in red ink" is the same colour the
   accent already is, and it clears 5.7:1 on paper in both schemes. */
body [data-chat-turn][data-chat-flow-kind="turn-error"],
body [data-chat-turn][data-chat-flow-kind="turn-max-tokens"] {
  position: relative;
  padding-left: 32px;
}

body [data-chat-turn][data-chat-flow-kind="turn-error"]::before,
body [data-chat-turn][data-chat-flow-kind="turn-max-tokens"]::before {
  position: absolute;
  left: 0;
  top: 1px;
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 2px;
  /* The inner hairline is the second stroke of a carved seal; 45% keeps it
     visible on paper without reading as a second box. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 45%, transparent);
  font-family: "Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  font-size: 13px;
  line-height: 1;
  font-weight: 600;
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, currentColor 5%, transparent);
  transform: rotate(-2deg);
  pointer-events: none;
  user-select: none;
}

/* 误 — the turn failed. */
body [data-chat-turn][data-chat-flow-kind="turn-error"]::before {
  content: "误";
}

/* 断 — the turn hit the output ceiling. */
body [data-chat-turn][data-chat-flow-kind="turn-max-tokens"]::before {
  content: "断";
}

/* Optional Latin seal labels (ERR / CUT) for non-CJK reading contexts. */
body[data-cinnabar-stamp="latin"] [data-chat-turn][data-chat-flow-kind="turn-error"]::before,
body[data-cinnabar-stamp="latin"] [data-chat-turn][data-chat-flow-kind="turn-max-tokens"]::before {
  font-family: var(--dsh-font-family-code-default, Consolas, Menlo, sans-serif);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

body[data-cinnabar-stamp="latin"] [data-chat-turn][data-chat-flow-kind="turn-error"]::before {
  content: "ERR";
}

body[data-cinnabar-stamp="latin"] [data-chat-turn][data-chat-flow-kind="turn-max-tokens"]::before {
  content: "CUT";
}
`
}

/** Geometry and glyphs the live probe checks against (`tools/live-check.mjs`). */
export const STAMP = {
  sizePx: 24,
  glyphs: { 'turn-error': '误', 'turn-max-tokens': '断' },
  latinGlyphs: { 'turn-error': 'ERR', 'turn-max-tokens': 'CUT' },
}
