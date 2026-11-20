/**
 * The composer as a sheet of writing paper (信笺).
 *
 * The glass layer already gives the composer its material; what it does not give
 * it is a **collar** — a line saying where the sheet starts. This layer adds the
 * two rules a sheet of Chinese letter paper actually has: a cinnabar head rule
 * and a faint foot rule, both inset from the rounded corners. Nothing else: no
 * ruled background behind the text (the ink would have to sit exactly on the
 * host's line-height, and the glass's layered background owns that surface),
 * and no restyling of the send button (its only stable hook would be an
 * aria-label, which is locale text).
 *
 * Two implementation constraints:
 *
 * 1. **`::after`, never `::before`.** The glass layer paints the composer's 1px
 *    rim on `::before` with a mask-composite; a second consumer would erase it.
 * 2. **No layout.** Both rules are absolutely positioned inside the card, so the
 *    composer's height, padding and text metrics are untouched.
 *
 * Colours are mixed from the existing accent, so the layer adds no token. Focus
 * strengthens the head rule — the only "state" this surface has.
 */

/**
 * The letterhead stylesheet.
 * @returns {string}
 */
export function letterheadCss() {
  return /* css */ `
/* ---- composer letterhead -------------------------------------------------
   The head rule is the cinnabar one: it starts solid at the left edge and fades
   out past the midpoint, the way a printed rule runs out of ink. The foot rule
   is a neutral hairline — a sheet has two edges, but only one of them is the
   heading.

   Both rules sit 9px inside the card's edge, not on it: the glass layer already
   draws a 1px rim, and a second line on top of that rim reads as a thicker rim,
   not as letter paper. */
body [data-composer-card]::after {
  content: "";
  position: absolute;
  left: 18px;
  right: 18px;
  top: 0;
  bottom: 0;
  border-radius: inherit;
  pointer-events: none;
  background-image:
    linear-gradient(90deg,
      color-mix(in srgb, var(--dsw-alias-state-business-primary) 52%, transparent),
      color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent) 58%,
      transparent),
    linear-gradient(90deg,
      color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent),
      transparent);
  background-size: 100% 1px, 100% 1px;
  background-position: left 9px, left calc(100% - 9px);
  background-repeat: no-repeat;
}

/* Caret in the sheet: the head rule comes up to full ink. The foot rule lifts a
   little too, so the pair reads as one sheet rather than one line waking up. */
body [data-composer-card]:focus-within::after {
  background-image:
    linear-gradient(90deg,
      var(--dsw-alias-state-business-primary),
      color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent) 62%,
      transparent),
    linear-gradient(90deg,
      color-mix(in srgb, var(--dsw-alias-label-secondary) 16%, transparent),
      transparent);
}
`
}
