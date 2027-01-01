import { readFileSync } from 'node:fs'
import { readClientBundle } from './baseline.mjs'

export function verifiedHost() {
  const doc = readFileSync(new URL('../docs/limitations.md', import.meta.url), 'utf8')
  const version = /<!-- host-version: ([\w.-]+) -->/.exec(doc)?.[1]
  if (!version) throw new Error('docs/limitations.md 缺少已验证宿主版本标记')
  return version
}

const chat = 'dsh-client-ui-chat'
const conversation = 'dsh-client-ui-conversation'
const workspace = 'dsh-client-ui-workspace'
const primitives = 'dsh-client-ui-primitives'

const contracts = [
  ['background', {
    [conversation]: ['data-conversation-content', 'data-conversation-scroll', 'data-conversation-session'],
    [chat]: ['data-chat-turn'],
  }],
  ['message identity', { [chat]: ['data-message-bubble'] }],
  ['round frames', { [chat]: ['data-chat-turn', 'data-message-bubble', 'data-turn-process-hidden', 'conversation.chat.node'] }],
  ['state stamps', { [chat]: ['data-chat-flow-kind', 'turn-error', 'turn-max-tokens'] }],
  // 新宿主把 Markdown 的工具栏放进共享组件包。旧版的契约仍由聊天包提供信号。
  ['code-block banner', { [primitives]: ['data-code-block-banner'], [chat]: ['data-code-block-banner'] }, { anyPackage: true }],
  ['sidebar contents', { [workspace]: ['data-row-key', 'session:', 'aria-selected'] }],
  ['hero seal', { [conversation]: ['conversation.hero.brand.mark'] }],
  ['wide-table break-out', { [chat]: ['md-table-wide'] }],
  ['live-session', {
    [workspace]: ['data-row-key', 'session:'],
    'dsh-client-ui-session-status': ['uiSession:sessionStatus', 'completionUnread', 'completionFailed', 'pendingInteraction'],
  }],
  ['plugin config', { 'dsh-client-ui-plugin-manager': ['plugins.bundle.config'] }],
  ['quiet scrollbar', { [workspace]: ['data-sidebar-scrollbar-quiet'] }],
  ['workbench tabs', { 'dsh-client-ui-dockkit': ['data-dockkit-host', 'data-dockkit-pane-active', 'data-dockkit-tab', 'data-dockkit-tab-quiet', 'aria-selected'] }],
  // 工序行（工具调用、思考块）：外壳属性在 ui-tool / ui-chat，展开结构在共享
  // 组件包；0.4 的「程序调用行」外壳换成了 data-program-call，同样带 data-state。
  ['tool rows', {
    'dsh-client-ui-tool': ['data-tool', 'data-state'],
    'dsh-client-ui-chat': ['data-variant', 'think', 'data-expanded'],
    [primitives]: ['data-disclosure-header', 'data-disclosure-row', 'data-open'],
  }],
  ['composer glass', { [conversation]: ['data-composer-seat', 'data-composer-card', 'data-composer-dock', 'data-conversation-region'] }],
  ['extended glass surfaces', {
    'dsh-client-ui-session-panel': ['data-session-panel'],
    'dsh-client-ui-settings-general': ['data-shortcut-modal'],
    'dsh-client-ui-approval': ['data-approval-key'],
    'dsh-client-ui-user-questions': ['data-question-key', 'data-plan-review-key'],
    'dsh-client-ui-goal': ['data-goal-bar'],
    [conversation]: ['data-queue-dock'],
    'dsh-client-ui-dockkit': ['data-dockkit-float', 'data-dockkit-content'],
  }],
  ['shortcuts', { 'dsh-client-shortcuts': ['register', 'defaults', 'resolve'] }],
  ['diff deliverables', { 'dsh-client-ui-deliverables': ['data-changed-files', 'data-diff-code', 'data-diff-hunk-header', '--dsw-alias-file-diff-added-bg', '--dsw-alias-file-diff-deleted-bg'] }],
  ['plan & subagent', {
    'dsh-client-ui-plan': ['data-plan-card', 'data-plan-preview'],
    'dsh-client-ui-subagent': ['data-subagent-panel', 'data-subagent-current'],
    'dsh-client-ui-agent-team': ['data-team-task-details'],
  }],
  ['right sidebar & terminal', {
    'dsh-client-ui-sidebar-right': ['data-sidebar-right-panel', '--dsw-specific-sidebar-right-flash'],
    'dsh-client-ui-sidebar-terminal': ['data-sidebar-right-guide-entry'],
  }],
  ['workspace sessions', { 'dsh-client-ui-workspace': ['workspaces', 'workspaceId', 'sessionIds', 'retainedBy'] }],
  ['theme and overlay', { 'dsh-client-ui-theme': ['data-ds-dark-theme', 'data-menu-material'] }],
]

export const contractPackages = [...new Set(['dsh-client-ui-theme', ...contracts.flatMap(([, groups]) => Object.keys(groups))])]

export function inspectContracts(themeDir) {
  const bundles = new Map(contractPackages.map(name => [name, readClientBundle(themeDir, name)]))
  return contracts.map(([label, groups, { anyPackage = false } = {}]) => {
    const details = Object.entries(groups).map(([pkg, hooks]) => {
      const source = bundles.get(pkg)
      return { pkg, hooks, readable: source !== null, missing: hooks.filter(hook => !source?.includes(hook)) }
    })
    const intact = details.filter(group => group.missing.length === 0)
    return {
      label,
      pass: anyPackage ? intact.length > 0 : intact.length === details.length,
      details: anyPackage && intact.length > 0 ? intact : details,
    }
  })
}

export function contractDetail({ details }) {
  return details.map(({ pkg, hooks, readable, missing }) => {
    if (!readable) return `${pkg}: 无法读取 bundle`
    if (missing.length) return `${pkg}: 缺少 ${missing.join(', ')}`
    return `${pkg}: ${hooks.join(', ')}`
  }).join(' | ')
}
