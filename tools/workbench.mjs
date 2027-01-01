/**
 * Right-workbench tab bookmark: a restrained accent stroke under the active
 * tab of the focused dockkit pane, echoing `tools/toc.mjs` without altering
 * tab geometry, padding, hover fills, close buttons, or shadows.
 */
export const WORKBENCH = {
  markPx: 18,
  markThicknessPx: 2,
}

export function workbenchCss() {
  return /* css */ `
/* ---- right workbench ---------------------------------------------------
   A short bookmark rule under the selected tab of the active pane. Quiet tabs
   (single-tab panes that cannot be switched) stay unadorned. */
body [data-dockkit-host] [data-dockkit-pane-active] [data-dockkit-tab][aria-selected="true"]:not([data-dockkit-tab-quiet]) {
  background-image: linear-gradient(var(--dsw-alias-state-business-primary), var(--dsw-alias-state-business-primary));
  background-repeat: no-repeat;
  background-size: ${WORKBENCH.markPx}px ${WORKBENCH.markThicknessPx}px;
  background-position: 10px 100%;
}

@media (forced-colors: active) {
  body [data-dockkit-host] [data-dockkit-pane-active] [data-dockkit-tab][aria-selected="true"]:not([data-dockkit-tab-quiet]) {
    background-image: none;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
}
`
}
