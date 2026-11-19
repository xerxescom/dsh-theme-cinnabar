/**
 * The accessibility layer: what the theme does when the operating system asks
 * for *more contrast*, or when Windows forced-colors mode takes the palette
 * away entirely.
 *
 * **High contrast is the same theme with the floors raised.** Nothing here
 * invents colours: `tools/palette.mjs` re-solves four text roles and the two
 * hairlines against the reading surface, and this layer maps those values over
 * the normal tokens inside `prefers-contrast: more`. The mapping carries
 * `!important` for the same structural reason the warm elevation does — the
 * runtime publishes the normal layer on the same `body` element, so a plain
 * declaration would lose to the cascade or to publication order.
 *
 * **Forced colors cannot be themed.** Windows High Contrast replaces every
 * author colour with a system one; the honest response is to remove the one
 * thing that is an image rather than a colour (the paper grain) so the mode is
 * not fighting a texture. Everything else — borders, text, selection — is
 * already left to the system.
 *
 * Both blocks are inert unless the OS condition is on, and the whole stylesheet
 * is disabled while the theme is off.
 */

/**
 * The derived high-contrast values as variables.
 *
 * Each scheme's block defines `--cinnabar-hc-*`; the media query below then maps
 * the real tokens onto them. Keeping the mapping separate means the values are
 * visible in one place and `check.mjs` can compare them byte-for-byte.
 *
 * @param {{ light: Record<string, string>, dark: Record<string, string> }} access
 * @returns {string}
 */
export function accessVariables(access) {
  const KEYS = ['label-secondary', 'label-tertiary', 'label-caption', 'link', 'border-l1', 'border-l2']
  const block = (mode) =>
    `body${mode === 'dark' ? '[data-ds-dark-theme]' : ''} {\n` +
    KEYS.map((key) => `  --cinnabar-hc-${key}: ${access[mode][key]};`).join('\n') +
    '\n}'
  return [block('light'), block('dark')].join('\n\n')
}

/**
 * The stylesheet.
 * @returns {string}
 */
export function accessCss() {
  return /* css */ `
/* ---- high contrast -----------------------------------------------------
   Four text roles are re-solved to AAA-like floors (7:1 body/secondary,
   5.5:1 tertiary, 4.5:1 caption) and the two hairlines are lifted to the 3:1
   non-text floor, l2 staying stronger than l1. !important is required: the
   runtime publishes the normal layer on this same body element. */
@media (prefers-contrast: more) {
  body {
    --dsw-alias-label-secondary: var(--cinnabar-hc-label-secondary) !important;
    --dsw-alias-label-tertiary: var(--cinnabar-hc-label-tertiary) !important;
    --dsw-alias-label-caption: var(--cinnabar-hc-label-caption) !important;
    --dsw-alias-link: var(--cinnabar-hc-link) !important;
    --dsw-alias-border-l1: var(--cinnabar-hc-border-l1) !important;
    --dsw-alias-border-l2: var(--cinnabar-hc-border-l2) !important;
  }
}

/* ---- forced colors -----------------------------------------------------
   Windows High Contrast replaces every author colour, so the only theme
   decoration that can survive as itself is the paper grain — and an image
   fighting a system palette is exactly the thing to drop. */
@media (forced-colors: active) {
  body:not([data-dsh-cinnabar-bg]) [data-conversation-scroll] {
    background-image: none;
  }
}
`
}
