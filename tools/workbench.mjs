/**
 * Right-workbench & DSH 0.4 panel accents: a restrained bookmark stroke under
 * the active Dockkit tab plus warm paper-and-ink color/border alignment for
 * diff headers, changed-files cards, plan cards, subagent panels, and team task
 * details. Never alters geometry, padding, margin, width, height, or shadows.
 */
export const WORKBENCH = {
  markPx: 18,
  markThicknessPx: 2,
}

export function workbenchCss() {
  return /* css */ `
/* ---- right workbench & deliverables ------------------------------------
   A short bookmark rule under the selected tab of the active pane, plus quiet
   paper-and-ink surface/border tuning on DSH 0.4 workbench cards. */
body [data-dockkit-host] [data-dockkit-pane-active] [data-dockkit-tab][aria-selected="true"]:not([data-dockkit-tab-quiet]) {
  background-image: linear-gradient(var(--dsw-alias-state-business-primary), var(--dsw-alias-state-business-primary));
  background-repeat: no-repeat;
  background-size: ${WORKBENCH.markPx}px ${WORKBENCH.markThicknessPx}px;
  background-position: 10px 100%;
}

body [data-diff-hunk-header] {
  background-color: var(--dsw-alias-markdown-code-block-banner);
  color: var(--dsw-alias-label-secondary);
  border-block-color: var(--dsw-alias-border-l1);
}

body [data-changed-files] {
  border-color: var(--dsw-alias-border-l2);
}

body [data-plan-card] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 26%, var(--dsw-alias-border-l2));
}

body [data-plan-card]:hover {
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 46%, var(--dsw-alias-border-l2));
}

body [data-subagent-panel] {
  background-color: var(--dsw-alias-bg-layer-1);
  border-color: var(--dsw-alias-border-l2);
}

body [data-team-task-details] {
  background-image: linear-gradient(var(--dsw-alias-border-l2), var(--dsw-alias-border-l2));
  background-repeat: no-repeat;
  background-size: 2px calc(100% - 8px);
  background-position: 14px 0;
}

@media (forced-colors: active) {
  body [data-dockkit-host] [data-dockkit-pane-active] [data-dockkit-tab][aria-selected="true"]:not([data-dockkit-tab-quiet]) {
    background-image: none;
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  body [data-diff-hunk-header] {
    background-color: Canvas;
    color: CanvasText;
    border-block-color: CanvasText;
  }

  body [data-changed-files] {
    border-color: CanvasText;
  }

  body [data-plan-card] {
    border-color: CanvasText;
  }

  body [data-subagent-panel] {
    border-color: CanvasText;
  }

  body [data-team-task-details] {
    background-image: none;
  }
}
`
}
