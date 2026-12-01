import { composite, parseColor } from './color.mjs'

/**
 * The sidebar as a table of contents (目录).
 *
 * The sidebar is a list of chips today: every session row is the same weight,
 * separated by nothing but space; the row you are reading is told apart by a
 * fill. This layer sets the list like a contents page instead:
 *
 *   - each session row sits on a hairline (a faint rule, not a border, so the
 *     row keeps its height and its two inset shadows),
 *   - the row that is open gets its own warm fill and a 24px cinnabar stroke
 *     along its bottom edge.
 *
 * Two hooks, both real attributes rather than CSS-module hashes:
 *
 *   `[data-row-key^="session:"]` — the workspace package puts `data-row-key`,
 *     `role="treeitem"` and `aria-selected` on its own session row element.
 *   `[aria-selected="true"]`     — the session currently open.
 *
 * The lines are painted into `background-image` on purpose: the leading running
 * bar and the trailing waiting mark are `box-shadow` insets from
 * `tools/running.mjs`, and a second shadow on the same element would erase one
 * of them. Background layers never collide with shadows.
 *
 * The fill mixes the primary label into the sidebar surface. The lighter
 * paper and darker ink need different weights to keep timestamps legible.
 */

/** Current-row geometry and colour weights shared by the checks. */
export const TOC = {
  markPx: 24,
  markThicknessPx: 2,
  markInsetPx: 10,
  selectionInk: { light: 9, dark: 13 },
}

/** Opaque selected-row colour, in the same sRGB space as the stylesheet. */
export function tocSelectionColor(tokens, mode) {
  const [r, g, b] = parseColor(tokens['--dsw-alias-label-primary'][mode])
  const surface = parseColor(tokens['--dsw-specific-sidebar-fill'][mode])
  return composite([r, g, b, TOC.selectionInk[mode] / 100], surface)
}

/**
 * The table-of-contents stylesheet.
 * @returns {string}
 */
export function tocCss() {
  return /* css */ `
/* ---- sidebar as a contents page ----------------------------------------
   One hairline per entry, running from the left inset and fading out before
   the row's trailing controls, so the line reads as ruled paper rather than a
   divider between two boxes. */
body [data-row-key^="session:"] {
  background-image: linear-gradient(90deg,
    color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent),
    transparent 82%);
  background-size: 100% 1px;
  background-position: left top;
  background-repeat: no-repeat;
}

/* The open session: an independent fill and a short cinnabar stroke. */
body [data-row-key^="session:"][aria-selected="true"] {
  background-image:
    linear-gradient(90deg,
      var(--dsw-alias-state-business-primary),
      var(--dsw-alias-state-business-primary)),
    linear-gradient(90deg,
      color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent),
      transparent 82%);
  background-size: ${TOC.markPx}px ${TOC.markThicknessPx}px, 100% 1px;
  background-position: ${TOC.markInsetPx}px 100%, left top;
  background-repeat: no-repeat;
}

@media (forced-colors: none) {
  body [data-row-key^="session:"][aria-selected="true"] {
    background-color: color-mix(in srgb, var(--dsw-alias-label-primary) ${TOC.selectionInk.light}%, var(--dsw-specific-sidebar-fill));
  }
  body[data-ds-dark-theme] [data-row-key^="session:"][aria-selected="true"] {
    background-color: color-mix(in srgb, var(--dsw-alias-label-primary) ${TOC.selectionInk.dark}%, var(--dsw-specific-sidebar-fill));
  }
}

/* System colours suppress the two gradient lines. Keep a selection cue
   in currentColor without replacing the host's keyboard focus outline. */
@media (forced-colors: active) {
  body [data-row-key^="session:"][aria-selected="true"] {
    text-decoration-line: underline;
  }
}
`
}
