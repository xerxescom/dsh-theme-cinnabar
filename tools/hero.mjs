/**
 * The empty-session hero: the whale hand-stamped as a seal, with a colophon
 * rule under the headline.
 *
 * **The only stable hook here is a slot.** The hero's own classes are
 * CSS-module hashes (`HeroShell_module_css_default.*`); nothing on the element
 * carries a data attribute. The fish mark, however, is rendered through the slot
 * system, and the slot renderer wraps every outlet in
 * `<div data-slot="<key>">`, so `conversation.hero.brand.mark` is addressable.
 *
 * The headline and its title group have no hooks at all, so they are reached by
 * walking *up* from the slot with `:has()` — the host itself already uses
 * `:has()`, so the engine is not in question:
 *
 *   div.headline            :has(> span > [data-slot="…”])
 *   span.titleGroup         > span:last-child
 *   span (the headline text) > span:first-child
 *
 * If the host ever reorders that row, the seal still lands (it is keyed on the
 * slot) and only the serif/rule step goes quiet — the two are separate rules on
 * purpose.
 *
 * No new tokens: the seal is the accent filled, the whale knocked out to the
 * page colour; the rule is the same accent, fading.
 */

/**
 * The hero stylesheet.
 * @returns {string}
 */
export function heroCss() {
  return /* css */ `
/* ---- the whale, stamped ------------------------------------------------
   A 56px square of cinnabar with the whale knocked out to paper, an inset
   hairline standing in for the carved edge, and two degrees of tilt. It is the
   same accent as every other mark in this theme, so it needs no colour of its
   own. */
body [data-conversation-content] [data-slot="conversation.hero.brand.mark"] {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  color: var(--dsw-alias-bg-base);
  background: var(--dsw-alias-state-business-primary);
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-base) 42%, transparent);
  transform: rotate(-2deg);
}

/* ---- the colophon ------------------------------------------------------
   The headline is set in serif, like the section titles in tools/prose.mjs, and
   carries a short cinnabar rule underneath — 48px, long enough to read as a
   closing stroke rather than an underline belonging to a link.

   Split from the seal on purpose: if the title row's shape changes, the rule
   quietly stops applying while the seal stays. */
body [data-conversation-content] :has(> span > [data-slot="conversation.hero.brand.mark"]) > span:last-child {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC",
    "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
}

body [data-conversation-content] :has(> span > [data-slot="conversation.hero.brand.mark"]) > span:last-child > span:first-child {
  padding-bottom: 10px;
  background-image: linear-gradient(90deg,
    var(--dsw-alias-state-business-primary),
    transparent);
  background-size: 48px 2px;
  background-position: center bottom;
  background-repeat: no-repeat;
}
`
}

/** Geometry of the seal and the colophon rule, checked against the live page. */
export const HERO = { sealPx: 56, rulePx: 48 }
