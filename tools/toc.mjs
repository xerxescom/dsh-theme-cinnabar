/**
 * The sidebar as a table of contents (目录).
 *
 * The sidebar is a list of chips today: every session row is the same weight,
 * separated by nothing but space; the row you are reading is told apart by a
 * fill. This layer sets the list like a contents page instead:
 *
 *   - each session row sits on a hairline (a faint rule, not a border, so the
 *     row keeps its height and its two inset shadows),
 *   - the row that is open gets a 24px cinnabar stroke along its bottom edge,
 *     the way a finger marks the entry you are on.
 *
 * Two hooks, both real attributes rather than CSS-module hashes:
 *
 *   `[data-row-key^="session:"]` — the workspace package puts `data-row-key`,
 *     `role="treeitem"` and `aria-selected` on its own session row element.
 *   `[aria-selected="true"]`     — the session currently open.
 *
 * The rules are painted into `background-image` on purpose: the leading running
 * bar and the trailing waiting mark are `box-shadow` insets from
 * `tools/running.mjs`, and a second shadow on the same element would erase one
 * of them. Background layers never collide with shadows.
 *
 * No new tokens: the rule is the secondary label at 14%, the stroke is the
 * business accent (already gated on paper at 5.7:1).
 */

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

/* The open session: a short cinnabar stroke on the row's bottom edge, 10px in
   from the left and 24px long — long enough to read as a mark, short enough
   that it never looks like an underline for a link. */
body [data-row-key^="session:"][aria-selected="true"] {
  background-image:
    linear-gradient(90deg,
      var(--dsw-alias-state-business-primary),
      var(--dsw-alias-state-business-primary)),
    linear-gradient(90deg,
      color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent),
      transparent 82%);
  background-size: 24px 2px, 100% 1px;
  background-position: 10px 100%, left top;
  background-repeat: no-repeat;
}
`
}

/** Geometry of the current-row stroke, checked against the live page. */
export const TOC = { markPx: 24, markThicknessPx: 2, markInsetPx: 10 }
