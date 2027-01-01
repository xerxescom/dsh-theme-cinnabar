import { workbenchCss } from '../workbench.mjs'
import { check, clientSource } from './context.mjs'
import { normalise } from './util.mjs'

// --------------------------------------------------------------------------
// Right-workbench active tab bookmark
// --------------------------------------------------------------------------
const workbenchSource = workbenchCss()
const embeddedWorkbench = /const WORKBENCH_CSS = `([\s\S]*?)`;/.exec(clientSource)?.[1]
check(
  'workbench layer matches its generator',
  embeddedWorkbench !== undefined && normalise(embeddedWorkbench) === normalise(workbenchSource),
  embeddedWorkbench === undefined
    ? 'WORKBENCH_CSS template literal not found in lib/client.js'
    : normalise(embeddedWorkbench) === normalise(workbenchSource)
      ? `${workbenchSource.length} bytes of rules`
      : 'stale: run node tools/build-client.mjs',
)

const workbenchWired = /TOOLROW_CSS \+ WORKBENCH_CSS/.test(clientSource)
check(
  'workbench layer ships in the injected stylesheet',
  workbenchWired,
  workbenchWired ? 'same <style>, same cleanup path' : 'WORKBENCH_CSS is defined but never injected',
)

const ALLOWED_PREFIXES = [
  'body [data-dockkit-host]',
  'body [data-diff-hunk-header]',
  'body [data-changed-files]',
  'body [data-plan-card]',
  'body [data-subagent-panel]',
  'body [data-team-task-details]',
]
const stripped = workbenchSource.replace(/\/\*[\s\S]*?\*\//g, '')
const ruleMatches = [...stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map((match) => ({ selector: match[1].trim(), body: match[2] }))
  .filter((rule) => rule.selector.length > 0 && !rule.selector.startsWith('@'))
const leaks = ruleMatches.filter((rule) =>
  rule.selector.split(',').some((sel) => !ALLOWED_PREFIXES.some((prefix) => sel.trim().startsWith(prefix))),
)
const geometry = ruleMatches.filter((rule) => /(?:^|[;\s])(?:width|height|padding|margin|box-shadow)\s*:/.test(rule.body))
check(
  'workbench layer stays inside documented hooks without geometry changes',
  ruleMatches.length > 0 && leaks.length === 0 && geometry.length === 0,
  leaks.length > 0
    ? `unexpected selector: ${leaks[0].selector}`
    : geometry.length > 0
      ? `geometry restated in: ${geometry[0].selector}`
      : `${ruleMatches.length} rules scoped to ${ALLOWED_PREFIXES.length} workbench hooks`,
)
