/**
 * The live-session accent: the only layer that reacts to Session state.
 *
 * DSH's sidebar row renders no state of its own. Its classes are CSS Module
 * hashes, and the one stable hook it carries is `data-row-key="session:<id>"`.
 * The client half reads `ctx.uiSession.sessionStatus` (falling back to
 * `ctx.sessions.list` for `running`) and stamps `data-cinnabar-live`,
 * `data-cinnabar-pending`, and `data-cinnabar-completion` onto that row; this
 * sheet keys off nothing else.
 *
 * Kept in its own module for the same reason as glass: the whole effect can be
 * found, read and removed in one place, and tools/check.mjs can diff it against
 * the copy embedded in lib/client.js.
 */
export function runningCss() {
  return `
/* ---- live sessions ------------------------------------------------------
   A 2px cinnabar bar on the row's leading edge.

   It is an inset box-shadow, not a pseudo-element, on purpose: DSH draws its
   own drop indicator on ::before and ::after of this same row, so a third
   consumer of those pseudo-elements would hide the drop line while a row is
   being dragged. An inset shadow also costs no layout and leaves the row's
   focus ring, hover fill and text masking exactly as they were.

   The shadow is clipped to the row's padding box, so the bar lands at the
   content edge — level with the status dot it belongs to, not under the
   Workspace indent. */
body [data-row-key][data-cinnabar-live="running"] {
  box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary);
}

/* While the Session is live the bar breathes. 2.4s reads as "still working";
   anything faster reads as a spinner, which this is not. Reduced motion keeps
   the bar at full strength and drops the pulse: the cue is the bar, the pulse
   is a bonus. */
@media (prefers-reduced-motion: no-preference) {
  @keyframes cinnabar-live-breath {
    0%, 100% {
      box-shadow: inset 2px 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent);
    }
    50% {
      box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary);
    }
  }

  body [data-row-key][data-cinnabar-live="running"] {
    animation: cinnabar-live-breath 2.4s ease-in-out infinite;
  }
}

/* ---- waiting on you ----------------------------------------------------
   A row that is *not* running but is waiting for an answer carries a mark on
   the trailing edge instead: the leading bar belongs to "working", and one
   edge answering two different questions is how a status cue turns into
   noise. Steady, not animated — nothing is progressing, that is the point.

   Same mechanism as the bar (inset shadow), same reasons: no layout, no
   pseudo-elements (DSH's drop indicator owns those), full height, and it sits
   in the padding box so text never reflows. The 4px is the smallest width that
   still reads at 100% zoom next to the 2px running bar. */
body [data-row-key][data-cinnabar-pending] {
  box-shadow: inset -4px 0 0 var(--dsw-alias-state-business-primary);
}

/* A row can be both: running here, waiting on you there (an approval request
   arrives while the agent is mid-turn). Two shadows, one rule — writing them
   as two separate declarations would let the later one win. */
body [data-row-key][data-cinnabar-pending][data-cinnabar-live="running"] {
  box-shadow:
    inset 2px 0 0 var(--dsw-alias-state-business-primary),
    inset -4px 0 0 var(--dsw-alias-state-business-primary);
}

@media (prefers-reduced-motion: no-preference) {
  body [data-row-key][data-cinnabar-pending][data-cinnabar-live="running"] {
    animation: cinnabar-live-breath-dual 2.4s ease-in-out infinite;
  }

  @keyframes cinnabar-live-breath-dual {
    0%, 100% {
      box-shadow:
        inset 2px 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent),
        inset -4px 0 0 var(--dsw-alias-state-business-primary);
    }
    50% {
      box-shadow:
        inset 2px 0 0 var(--dsw-alias-state-business-primary),
        inset -4px 0 0 var(--dsw-alias-state-business-primary);
    }
  }
}

/* ---- completion reminders ----------------------------------------------
   Quiet trailing-edge cues when a row is neither running nor waiting for an
   interaction: unread completion uses a softer accent bar; an observed failed
   completion uses the error colour. Mutually exclusive with running/pending
   in JS so the inset shadows never collide. */
body [data-row-key][data-cinnabar-completion="unread"] {
  box-shadow: inset -2px 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, transparent);
}

body [data-row-key][data-cinnabar-completion="failed"] {
  box-shadow: inset -3px 0 0 var(--dsw-alias-state-error-primary);
}
`;
}
