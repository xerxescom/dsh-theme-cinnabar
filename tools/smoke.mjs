/**
 * Runtime smoke test for `lib/client.js`.
 *
 * `check.mjs` only reads text; the bug this file guards against was a runtime
 * race, not a typo. `ThemeRuntime.adopt()` restores the persisted preference
 * whenever the settings document lands, so a third-party theme id selected at
 * boot is reverted a few frames later — the dark scheme needed re-picking on
 * every launch. The fix is structural (a token layer over the built-in
 * preference), and these cases are what prove it:
 *
 *   1. a fresh mount installs ONE layer with every token as a {light,dark} pair,
 *      registers no third-party id, and leaves DSH's preference alone;
 *   2. a late settings adoption ("system" → whatever is stored) does not remove
 *      the layer, and the row's chips follow the live preference;
 *   3. the switch really toggles: off retracts the layer and disables the
 *      stylesheet, on restores both;
 *   4. choosing 深色 writes DSH's own preference — the value the settings
 *      document keeps, which is what makes the choice survive a restart;
 *   5. the old package's switch and pre-0.4 `choice` key are migrated once,
 *      and the chosen scheme is carried over;
 *   6. unloading the plugin retracts both the layer and the stylesheet.
 *
 * Everything is a stub: no DOM, no React, no theme service. Node's `vm` runs
 * the bundle exactly as shipped.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { contrast, parseColor } from './color.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const CLIENT = readFileSync(join(ROOT, 'lib', 'client.js'), 'utf8')
const data = JSON.parse(readFileSync(join(HERE, 'tokens.json'), 'utf8'))
const TOKEN_NAMES = new Set([
  ...Object.keys(data.tokens ?? {}),
  ...Object.keys(data.typography ?? {}),
  ...Object.keys(data.radius ?? {}),
])

const results = []
const verify = (name, ok, detail) => {
  results.push({ name, ok, detail })
}

// --------------------------------------------------------------------------
// Stubs
// --------------------------------------------------------------------------

const createNode = (tag) => {
  const styles = new Map()
  const node = {
    tagName: String(tag).toUpperCase(),
    dataset: {},
    style: {
      setProperty: (name, value) => styles.set(name, value),
      removeProperty: (name) => styles.delete(name),
      getPropertyValue: (name) => styles.get(name) ?? '',
    },
    textContent: '',
    disabled: false,
    removed: false,
    className: '',
    children: [],
    attributes: new Map(),
    listeners: [],
    setAttribute(name, value) {
      this.attributes.set(name, value)
    },
    getAttribute(name) {
      return this.attributes.get(name) ?? null
    },
    hasAttribute(name) {
      return this.attributes.has(name)
    },
    removeAttribute(name) {
      this.attributes.delete(name)
    },
    appendChild(child) {
      this.children.push(child)
      child.parent = node
      return child
    },
    addEventListener(type, fn) {
      this.listeners.push({ type, fn })
    },
    remove() {
      this.removed = true
      const parent = this.parent
      if (parent) parent.children = parent.children.filter((child) => child !== this)
    },
  }
  return node
}

const createDocument = (rows = [], flow = null, { hidden = false } = {}) => {
  const head = []
  const bodyStyle = new Map()
  const listeners = []
  const body = {
    children: [],
    attributes: new Map(),
    style: {
      setProperty: (name, value) => bodyStyle.set(name, value),
      removeProperty: (name) => bodyStyle.delete(name),
      getPropertyValue: (name) => bodyStyle.get(name) ?? '',
    },
    setAttribute(name, value) {
      this.attributes.set(name, value)
    },
    getAttribute(name) {
      return this.attributes.get(name) ?? null
    },
    hasAttribute(name) {
      return this.attributes.has(name)
    },
    removeAttribute(name) {
      this.attributes.delete(name)
    },
    appendChild: (node) => {
      body.children.push(node)
      node.parent = body
      return node
    },
  }
  return {
    hidden,
    visibilityState: hidden ? 'hidden' : 'visible',
    listeners,
    head: { appendChild(node) {
      // Chromium 插入 style 时才创建并启用样式表。
      if (node.tagName === 'STYLE') node.disabled = false
      head.push(node)
    } },
    body,
    documentElement: { offsetHeight: 0 },
    styles: head,
    createElement: (tag) => createNode(tag),
    createElementNS: (_ns, tag) => createNode(tag),
    querySelector: (selector) => (selector === '[data-slot="conversation.chat.flow"]' ? flow : null),
    querySelectorAll: (selector) => {
      if (selector === "[data-row-key^='session:']") return rows
      if (flow && selector.includes('data-cinnabar-round-end')) {
        return flow.children.filter((el) => el.hasAttribute('data-cinnabar-round-end') || el.hasAttribute('data-cinnabar-round-empty'))
      }
      return []
    },
    addEventListener(type, fn, capture = false) {
      listeners.push({ type, fn, capture: Boolean(capture) })
    },
    removeEventListener(type, fn, capture = false) {
      const cap = Boolean(capture)
      const idx = listeners.findIndex((entry) => entry.type === type && entry.fn === fn && entry.capture === cap)
      if (idx !== -1) listeners.splice(idx, 1)
    },
    dispatchEvent(event) {
      for (const entry of [...listeners]) {
        if (entry.type === event.type) entry.fn(event)
      }
    },
  }
}

const createTheme = () => {
  const listeners = new Set()
  const layers = new Map()
  const builtins = [
    { id: 'light', colorScheme: 'light' },
    { id: 'dark', colorScheme: 'dark' },
  ]
  let seq = 0
  const emit = () => {
    const snapshot = [...layers.values()].at(-1)?.tokens
    for (const fn of [...listeners]) fn(snapshot)
  }
  const theme = {
    preference: 'system',
    layers,
    registrations: 0,
    getTheme() {
      return { preference: theme.preference, themes: builtins, revision: seq }
    },
    /** Not expected: ids are session-scoped, which is the whole bug. */
    register() {
      theme.registrations += 1
      throw new Error('third-party theme id registered')
    },
    setTheme(id) {
      if (id !== 'system' && !builtins.some((t) => t.id === id)) throw new Error(`theme "${id}" is not registered`)
      if (theme.preference === id) return
      theme.preference = id
      emit()
    },
    overrideTokens(source, tokens) {
      const layer = { seq: seq++, tokens: { ...tokens } }
      layers.set(source, layer)
      emit()
      return () => {
        if (layers.get(source) === layer) layers.delete(source)
      }
    },
    listen(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    /** ThemeRuntime.adopt(): the durable preference lands late and rewrites it. */
    adopt(preference) {
      if (theme.preference === preference) return
      theme.preference = preference
      emit()
    },
  }
  return theme
}

const react = {
  createElement: (type, props, ...children) => ({ type, props: { ...(props ?? {}), children } }),
  useReducer: () => [0, () => {}],
  useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
  useRef: (initial) => ({ current: initial ?? null }),
  useEffect: (fn) => {
    fn()
  },
}

const createContext = (theme, { locale, sessionStatus, sessions, workspaces, shortcuts } = {}) => {
  const effects = []
  const localeListeners = new Set()
  let registration = null
  /** Every slot registration, keyed by slot name. */
  const registrations = new Map()
  const denyWithoutInject = (name) => ({
    enumerable: false,
    configurable: true,
    get() {
      throw new Error(`cannot get property "${name}" without inject`)
    },
  })
  const ctx = {
    theme,
    ...(sessions ? { sessions } : {}),
    on(event, fn) {
      if (event === 'theme/change') return theme.listen(fn)
      if (event === 'locale/change') {
        localeListeners.add(fn)
        return () => localeListeners.delete(fn)
      }
      return () => {}
    },
    emitLocale() {
      for (const fn of [...localeListeners]) fn()
    },
    effect(execute) {
      const cleanup = execute()
      effects.push(cleanup)
      return () => {
        if (typeof cleanup === 'function') cleanup()
      }
    },
    inject(deps, callback) {
      const scope = Object.create(ctx)
      if (deps.includes('locale') && locale) {
        Object.defineProperty(scope, 'locale', { value: locale, enumerable: true })
        callback(scope)
      }
      if (deps.includes('shortcuts') && shortcuts) {
        Object.defineProperty(scope, 'shortcuts', { value: shortcuts, enumerable: true })
        callback(scope)
      }
      if (deps.includes('workspaces') && workspaces) {
        Object.defineProperty(scope, 'workspaces', { value: workspaces, enumerable: true })
        callback(scope)
      }
      if (deps.includes('uiSession:sessionStatus') && sessionStatus) {
        Object.defineProperty(scope, 'uiSession', { value: { sessionStatus }, enumerable: true })
        callback(scope)
      }
    },
    slots: {
      inject: (_key, callback) => callback(),
      register(declaration, component) {
        const entry = { declaration, component }
        registrations.set(declaration.name, entry)
        if (declaration.name === 'settings.general.item') registration = entry
        return () => {}
      },
    },
  }
  for (const name of ['locale', 'shortcuts', 'workspaces', 'uiSession']) {
    Object.defineProperty(ctx, name, denyWithoutInject(name))
  }
  return {
    ctx,
    effects,
    registrations,
    get registration() {
      return registration
    },
  }
}

const mount = ({ storage = {}, theme = createTheme(), viewTransition, reducedMotion = false, hidden = false, readyState = 'complete', rows = [], flow = null, locale, sessionStatus, sessions, workspaces, shortcuts } = {}) => {
  const document = createDocument(rows, flow, { hidden })
  document.readyState = readyState
  if (viewTransition) document.startViewTransition = viewTransition
  const setThemeBefore = Object.getOwnPropertyDescriptor(theme, 'setTheme')
  const map = new Map(Object.entries(storage))
  const localStorage = {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
  const matchMedia = (query) => ({ matches: reducedMotion && /prefers-reduced-motion:\s*reduce/.test(query) })
  const sandbox = {
    console,
    document,
    addEventListener: document.addEventListener,
    removeEventListener: document.removeEventListener,
    localStorage,
    queueMicrotask,
    setTimeout,
    clearTimeout,
    matchMedia,
    URL,
  }
  sandbox.window = sandbox
  sandbox.globalThis = sandbox
  let entry = null
  sandbox.__ModuleLoader__ = {
    load: (value) => {
      entry = value
    },
  }
  runInNewContext(CLIENT, sandbox, { filename: 'lib/client.js' })
  if (entry === null) throw new Error('lib/client.js never called __ModuleLoader__.load')
  const exported = entry.factory((name) => (name === 'react' ? react : {}))
  const context = createContext(theme, { locale, sessionStatus, sessions, workspaces, shortcuts })
  exported.apply(context.ctx)
  return { exported, theme, localStorage, document, setThemeBefore, ...context }
}

const find = (node, predicate) => {
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = find(child, predicate)
      if (hit !== null) return hit
    }
    return null
  }
  if (node === null || typeof node !== 'object') return null
  if (predicate(node)) return node
  return find(node.props?.children ?? [], predicate)
}

const rowProps = (mounted) => mounted.registration.declaration.inject()

/** Render the row, click the first matching control, then render it again. */
const press = (mounted, predicate) => {
  const tree = mounted.registration.component(rowProps(mounted))
  const node = find(tree, predicate)
  if (node === null) throw new Error(`row has no control matching ${predicate}`)
  node.props.onClick()
  return mounted.registration.component(rowProps(mounted))
}

// --------------------------------------------------------------------------
// 1. A fresh mount
// --------------------------------------------------------------------------

const fresh = mount()
const layer = fresh.theme.layers.get('dsh-theme-cinnabar')
verify('installs exactly one palette layer', fresh.theme.layers.size === 1, `${fresh.theme.layers.size} layer(s)`)
verify(
  'layer carries every token as a light/dark pair',
  layer !== undefined
    && TOKEN_NAMES.size === Object.keys(layer.tokens).length
    && [...TOKEN_NAMES].every((name) => typeof layer.tokens[name]?.light === 'string' && typeof layer.tokens[name]?.dark === 'string'),
  layer === undefined ? 'no layer' : `${Object.keys(layer.tokens).length} pairs`,
)
verify('registers no third-party theme id', fresh.theme.registrations === 0, `${fresh.theme.registrations} registration(s)`)
verify('leaves the DSH preference alone on mount', fresh.theme.preference === 'system', fresh.theme.preference)
verify('injects theme + slots + sessions', Array.isArray(fresh.exported.inject) && fresh.exported.inject.join(',') === 'theme,slots,sessions', String(fresh.exported.inject))
verify('settings row is registered', fresh.registration !== null && fresh.registration.declaration.id === 'cinnabar-theme', fresh.registration?.declaration.id ?? 'none')
const freshStyle = fresh.document.styles[0]
verify(
  'injects one stylesheet, enabled',
  fresh.document.styles.length === 1 && freshStyle.disabled === false && freshStyle.textContent.includes('liquid glass'),
  `${fresh.document.styles.length} style(s), disabled=${freshStyle?.disabled}`,
)
verify(
  'ships the reading surface in that stylesheet',
  freshStyle.textContent.includes('reading surface') && freshStyle.textContent.includes('--cinnabar-prose-quote-bg') && freshStyle.textContent.includes('[data-chat-turn]'),
  'prose variables + scoped rules are in the same <style>',
)
verify(
  'ships the paper layer in that stylesheet',
  freshStyle.textContent.includes('paper grain') && freshStyle.textContent.includes('--cinnabar-grain') && freshStyle.textContent.includes('--cinnabar-shadow-soft'),
  'grain tile + warm elevation variables are in the same <style>',
)
verify(
  'ships the finish layer in that stylesheet',
  freshStyle.textContent.includes('scrollbar-thumb:hover') && freshStyle.textContent.includes('accent-color'),
  'scrollbar pointer states and control accents are in the same <style>',
)
verify(
  'ships the accessibility layer in that stylesheet',
  freshStyle.textContent.includes('prefers-contrast: more') && freshStyle.textContent.includes('--cinnabar-hc-label-secondary'),
  'contrast mapping and its derived variables are in the same <style>',
)
verify(
  'ships the workbench layer in that stylesheet',
  freshStyle.textContent.includes('[data-dockkit-host]') && freshStyle.textContent.includes('[data-dockkit-tab][aria-selected="true"]'),
  'dockkit active tab bookmark is in the same <style>',
)

const veils = (mounted) => mounted.document.body.children.filter((node) => node.className === 'cinnabar-boot')
const marks = (mounted) => mounted.document.body.children.filter((node) => node.className === 'cinnabar-boot-mark')
const freshVeil = veils(fresh)[0]
verify(
  'plays the first-load curtain',
  veils(fresh).length === 1 && marks(fresh).length === 1,
  `${veils(fresh).length} veil(s), ${marks(fresh).length} mark layer(s)`,
)
const freshSvg = marks(fresh)[0]?.children[0]
const freshPath = freshSvg?.children[0]
verify(
  'curtain carries the official whale mark',
  freshVeil?.attributes.get('aria-hidden') === 'true'
    && freshSvg?.tagName === 'SVG'
    && typeof freshSvg?.attributes.get('viewBox') === 'string'
    && freshPath?.tagName === 'PATH'
    && String(freshPath?.attributes.get('d')).startsWith('M168.384')
    && freshPath?.attributes.get('fill') === 'currentColor',
  freshSvg === undefined
    ? 'no svg'
    : `viewBox=${freshSvg.attributes.get('viewBox')}, d=${String(freshPath?.attributes.get('d')).slice(0, 12)}…`,
)

// --------------------------------------------------------------------------
// 2. The settings document lands after the plugin did
// --------------------------------------------------------------------------

fresh.theme.adopt('light')
verify('late adoption does not retract the layer', fresh.theme.layers.size === 1, `${fresh.theme.layers.size} layer(s) after adopt(light)`)
fresh.theme.adopt('dark')
const tree = fresh.registration.component(rowProps(fresh))
const pressed = find(tree, (node) => node.type === 'button' && node.props['aria-pressed'] === true)
verify('chips follow the adopted preference', pressed !== null && pressed.props.children.includes('朱砂 · 深色'), pressed?.props.children ?? 'no pressed chip')
const hint = find(tree, (node) => Array.isArray(node.props?.children) && node.props.children.some((child) => typeof child === 'string' && child.startsWith('已启用')))
verify('row reports the live scheme', hint !== null && hint.props.children.join('').includes('朱砂 · 深色'), hint?.props.children.join('') ?? 'no hint')
const seal = find(tree, (node) => node?.props?.style?.background === 'var(--dsw-alias-state-business-primary)')
verify('settings row carries the cinnabar seal', seal !== null && seal.props['aria-hidden'] === true, seal === null ? 'no seal element' : '12px seal at the row title')

// --------------------------------------------------------------------------
// 3. The switch
// --------------------------------------------------------------------------

press(fresh, (node) => node.props?.role === 'switch')
verify('switch off retracts the layer', fresh.theme.layers.size === 0, `${fresh.theme.layers.size} layer(s)`)
verify('switch off disables the stylesheet', freshStyle.disabled === true, `disabled=${freshStyle.disabled}`)
verify('switch off is remembered', fresh.localStorage.getItem('dsh-theme-cinnabar:enabled') === 'false', fresh.localStorage.getItem('dsh-theme-cinnabar:enabled'))
verify('switch off leaves the DSH preference alone', fresh.theme.preference === 'dark', fresh.theme.preference)
press(fresh, (node) => node.props?.role === 'switch')
verify('switch on restores the layer', fresh.theme.layers.size === 1, `${fresh.theme.layers.size} layer(s)`)
verify('switch on re-enables the stylesheet', freshStyle.disabled === false, `disabled=${freshStyle.disabled}`)

// --------------------------------------------------------------------------
// 3b. The first-load curtain
// --------------------------------------------------------------------------

const endVeil = (mounted, animationName = 'cinnabar-boot-lift') => {
  const veil = veils(mounted)[0]
  if (veil === undefined) return
  const listener = veil.listeners.find((entry) => entry.type === 'animationend')
  if (listener !== undefined) listener.fn({ target: veil, animationName })
}

const freshMark = marks(fresh)[0]
endVeil(fresh, 'cinnabar-boot-bloom')
endVeil(fresh, 'cinnabar-boot-ripple')
const survivedBloom = !freshVeil.removed && !freshMark.removed
endVeil(fresh)
verify(
  'curtain removes itself on animationend',
  survivedBloom && veils(fresh).length === 0 && marks(fresh).length === 0 && freshVeil.removed === true && freshMark.removed === true,
  `${veils(fresh).length} veil(s), ${marks(fresh).length} mark(s) left`,
)

const curtainOff = mount({ storage: { 'dsh-theme-cinnabar:motion': 'false' } })
verify(
  'curtain switch off skips the veil',
  veils(curtainOff).length === 0 && marks(curtainOff).length === 0 && curtainOff.theme.layers.size === 1,
  `${veils(curtainOff).length} veil(s), ${curtainOff.theme.layers.size} layer(s)`,
)
verify(
  'curtain switch off still ships the stylesheet',
  curtainOff.document.styles[0].textContent.includes('cinnabar-boot'),
  'boot CSS present, just not mounted',
)

const calm = mount({ reducedMotion: true })
verify(
  'reduced motion skips the curtain',
  veils(calm).length === 0 && marks(calm).length === 0,
  `${veils(calm).length} veil(s), ${marks(calm).length} mark(s)`,
)

const background = mount({ hidden: true })
const skipped = !veils(background).length && !marks(background).length
Object.assign(background.document, { hidden: false, visibilityState: 'visible' })
background.document.dispatchEvent({ type: 'visibilitychange' })
const interrupted = mount()
const visibilityCount = mounted => mounted.document.listeners.filter(entry => entry.type === 'visibilitychange').length
const baselineVisibility = visibilityCount(curtainOff)
const watching = visibilityCount(interrupted) === baselineVisibility + 1
interrupted.document.hidden = true
interrupted.document.dispatchEvent({ type: 'visibilitychange' })
verify(
  'background launches never replay and hiding a running curtain dismisses it',
  skipped && watching && [background, interrupted].every(mounted =>
    !veils(mounted).length && !marks(mounted).length && visibilityCount(mounted) === baselineVisibility),
  `visibility listeners: baseline=${baselineVisibility}, after hide=${visibilityCount(interrupted)}`,
)

const bgBoot = mount({ hidden: true, readyState: 'interactive' })
const deferred = veils(bgBoot).length === 0 && marks(bgBoot).length === 0
bgBoot.theme.adopt('dark')
Object.assign(bgBoot.document, { hidden: false, visibilityState: 'visible' })
bgBoot.document.dispatchEvent({ type: 'visibilitychange' })
const waitingForLoad = veils(bgBoot).length === 0
bgBoot.document.readyState = 'complete'
bgBoot.document.dispatchEvent({ type: 'load' })
const resumed = marks(bgBoot)[0]?.hasAttribute('data-run') && veils(bgBoot)[0]?.style.getPropertyValue('--cinnabar-boot-bg') === '#23201c'
endVeil(bgBoot)
bgBoot.document.dispatchEvent({ type: 'visibilitychange' })
verify(
  'hidden window waits for visibility and plays once with the adopted scheme',
  deferred && waitingForLoad && resumed && veils(bgBoot).length === 0 && marks(bgBoot).length === 0,
  `${veils(bgBoot).length} veil(s), ${marks(bgBoot).length} mark(s)`,
)

const themedBoot = mount({
  storage: {
    'dsh-theme-cinnabar:accent': 'indigo',
    'dsh-theme-cinnabar:surface-light': 'sujian',
  },
})
const themedVeil = veils(themedBoot)[0]
const themedMark = marks(themedBoot)[0]
verify(
  'boot curtain paints inline accent and surface colours from stored preferences',
  themedVeil?.hasAttribute('data-run')
    && themedMark?.hasAttribute('data-run')
    && themedVeil?.style.getPropertyValue('--cinnabar-boot-accent') === '#066cb3'
    && themedMark?.style.getPropertyValue('--cinnabar-boot-accent') === '#066cb3'
    && themedVeil?.style.getPropertyValue('--cinnabar-boot-bg') === '#fdfcf9'
    && themedMark?.style.getPropertyValue('--cinnabar-boot-bg') === '#fdfcf9',
  `run=${themedVeil?.hasAttribute('data-run')} accent=${themedVeil?.style.getPropertyValue('--cinnabar-boot-accent')} bg=${themedVeil?.style.getPropertyValue('--cinnabar-boot-bg')}`,
)

const baseInputListeners = bgBoot.document.listeners.filter((e) => e.type === 'keydown' || e.type === 'pointerdown').length

const skipKey = mount()
const keyListenersBefore = skipKey.document.listeners.filter((e) => e.type === 'keydown' || e.type === 'pointerdown').length
skipKey.document.dispatchEvent({ type: 'keydown', isComposing: false })
const keyListenersAfter = skipKey.document.listeners.filter((e) => e.type === 'keydown' || e.type === 'pointerdown').length

const skipPointer = mount()
skipPointer.document.dispatchEvent({ type: 'pointerdown' })
const ptrListenersAfter = skipPointer.document.listeners.filter((e) => e.type === 'keydown' || e.type === 'pointerdown').length

verify(
  'keydown or pointerdown skips the running curtain immediately and cleans up listeners',
  keyListenersBefore === baseInputListeners + 2
    && veils(skipKey).length === 0
    && marks(skipKey).length === 0
    && keyListenersAfter === baseInputListeners
    && veils(skipPointer).length === 0
    && marks(skipPointer).length === 0
    && ptrListenersAfter === baseInputListeners,
  `base=${baseInputListeners} before=${keyListenersBefore} keyAfter=${keyListenersAfter} ptrAfter=${ptrListenersAfter}`,
)

press(curtainOff, (node) => node.props?.['aria-label'] === '启用启动动画')
verify(
  'turning the curtain on previews it once',
  veils(curtainOff).length === 1 && marks(curtainOff).length === 1 && curtainOff.localStorage.getItem('dsh-theme-cinnabar:motion') === 'true',
  `${veils(curtainOff).length} veil(s), motion=${curtainOff.localStorage.getItem('dsh-theme-cinnabar:motion')}`,
)
press(curtainOff, (node) => node.props?.['aria-label'] === '启用启动动画')
verify(
  'turning the curtain off is remembered',
  curtainOff.localStorage.getItem('dsh-theme-cinnabar:motion') === 'false',
  `motion=${curtainOff.localStorage.getItem('dsh-theme-cinnabar:motion')}`,
)

// --------------------------------------------------------------------------
// 3c. Accent presets and independent layer toggles
// --------------------------------------------------------------------------

const initialStyleText = freshStyle.textContent
const expectedIndigo = data.accents?.indigo?.tokens?.['--dsw-alias-state-business-primary']?.light
const expectedPine = data.accents?.pine?.tokens?.['--dsw-alias-state-business-primary']?.light
press(fresh, (node) => node.props?.['aria-label'] === '点缀色：靛青')
const indigoLayer = fresh.theme.layers.get('dsh-theme-cinnabar')
verify(
  'switching accent updates palette layer in place',
  fresh.theme.layers.size === 1 && expectedIndigo !== undefined && indigoLayer?.tokens['--dsw-alias-state-business-primary']?.light === expectedIndigo,
  `${fresh.theme.layers.size} layer(s), primary=${indigoLayer?.tokens['--dsw-alias-state-business-primary']?.light}`,
)
verify(
  'switching accent persists and updates derived vars',
  fresh.localStorage.getItem('dsh-theme-cinnabar:accent') === 'indigo'
    && fresh.document.body.getAttribute('data-cinnabar-accent') === 'indigo'
    && freshStyle.textContent.includes('[data-cinnabar-accent="indigo"]')
    && freshStyle.textContent.includes(expectedIndigo),
  `accent=${fresh.localStorage.getItem('dsh-theme-cinnabar:accent')}, attr=${fresh.document.body.getAttribute('data-cinnabar-accent')}`,
)
const expectedIndigoSel = data.accents?.indigo?.tokens?.['--dsw-alias-bg-document-selection']?.light
verify(
  'switching accent updates document selection token',
  expectedIndigoSel !== undefined && indigoLayer?.tokens['--dsw-alias-bg-document-selection']?.light === expectedIndigoSel,
  `docSelection=${indigoLayer?.tokens['--dsw-alias-bg-document-selection']?.light}`,
)

const pineBoot = mount({ storage: { 'dsh-theme-cinnabar:accent': 'pine' } })
const pineLayer = pineBoot.theme.layers.get('dsh-theme-cinnabar')
verify(
  'stored accent preset loads on boot',
  expectedPine !== undefined
    && pineLayer?.tokens['--dsw-alias-state-business-primary']?.light === expectedPine
    && pineBoot.document.body.getAttribute('data-cinnabar-accent') === 'pine',
  `primary=${pineLayer?.tokens['--dsw-alias-state-business-primary']?.light}`,
)

press(fresh, (node) => node.props?.['aria-label'] === '启用纸纹')
verify(
  'paper toggle off disables grain and persists',
  fresh.localStorage.getItem('dsh-theme-cinnabar:paper') === 'false'
    && fresh.document.body.getAttribute('data-cinnabar-paper') === 'off'
    && freshStyle.textContent.includes('body[data-cinnabar-paper="off"] [data-conversation-scroll]'),
  `paper=${fresh.localStorage.getItem('dsh-theme-cinnabar:paper')}, attr=${fresh.document.body.getAttribute('data-cinnabar-paper')}`,
)
press(fresh, (node) => node.props?.['aria-label'] === '启用回合版框')
verify(
  'round toggle off strips round-frame CSS and persists',
  fresh.localStorage.getItem('dsh-theme-cinnabar:round') === 'false'
    && fresh.document.body.getAttribute('data-cinnabar-round') === 'off'
    && freshStyle.textContent.includes('body:not([data-cinnabar-round="off"])'),
  `round=${fresh.localStorage.getItem('dsh-theme-cinnabar:round')}, attr=${fresh.document.body.getAttribute('data-cinnabar-round')}`,
)
press(fresh, (node) => node.props?.['aria-label'] === '液态玻璃：关闭')
verify(
  'glass toggle off strips glass CSS and persists',
  fresh.localStorage.getItem('dsh-theme-cinnabar:glass') === 'false'
    && fresh.document.body.getAttribute('data-cinnabar-glass') === 'off',
  `glass=${fresh.localStorage.getItem('dsh-theme-cinnabar:glass')}, attr=${fresh.document.body.getAttribute('data-cinnabar-glass')}`,
)
press(fresh, (node) => node.props?.['aria-label'] === '液态玻璃：晶透')
verify(
  'crystal glass mode swaps to high-clarity stylesheet and persists',
  fresh.localStorage.getItem('dsh-theme-cinnabar:glass') === 'crystal'
    && fresh.document.body.getAttribute('data-cinnabar-glass') === 'crystal'
    && freshStyle.textContent.includes('blur(30px)')
    && freshStyle.textContent.includes('[data-session-panel]')
    && freshStyle.textContent.includes('[data-shortcut-modal="settings"]')
    && freshStyle.textContent.includes('[data-dockkit-float]'),
  `glass=${fresh.localStorage.getItem('dsh-theme-cinnabar:glass')}, attr=${fresh.document.body.getAttribute('data-cinnabar-glass')}`,
)
verify(
  'layer and accent toggles never rewrite the stylesheet',
  freshStyle.textContent === initialStyleText,
  freshStyle.textContent === initialStyleText ? 'static <style> unchanged across toggles' : 'stylesheet text mutated',
)

// Scene presets
press(fresh, (node) => node.props?.['aria-label'] === '场景预设：纯粹阅读')
verify(
  'pure reading preset sets glass off, paper on, round off',
  fresh.localStorage.getItem('dsh-theme-cinnabar:glass') === 'false'
    && fresh.localStorage.getItem('dsh-theme-cinnabar:paper') === 'true'
    && fresh.localStorage.getItem('dsh-theme-cinnabar:round') === 'false'
    && fresh.document.body.getAttribute('data-cinnabar-glass') === 'off'
    && !fresh.document.body.hasAttribute('data-cinnabar-paper')
    && fresh.document.body.getAttribute('data-cinnabar-round') === 'off',
  `glass=${fresh.document.body.getAttribute('data-cinnabar-glass')} round=${fresh.document.body.getAttribute('data-cinnabar-round')}`,
)
press(fresh, (node) => node.props?.['aria-label'] === '场景预设：晶透光影')
verify(
  'crystal preset restores round frames and enables crystal glass',
  fresh.document.body.getAttribute('data-cinnabar-glass') === 'crystal'
    && !fresh.document.body.hasAttribute('data-cinnabar-round'),
  `glass=${fresh.document.body.getAttribute('data-cinnabar-glass')}`,
)
press(fresh, (node) => node.props?.['aria-label'] === '场景预设：文房标准')
verify(
  'study preset restores default layers and clears layer attributes',
  !fresh.document.body.hasAttribute('data-cinnabar-glass')
    && !fresh.document.body.hasAttribute('data-cinnabar-paper')
    && !fresh.document.body.hasAttribute('data-cinnabar-round'),
  'default attrs cleared',
)
press(fresh, (node) => node.props?.['aria-label'] === '点缀色：朱砂')

const crystalBoot = mount({ storage: { 'dsh-theme-cinnabar:glass': 'crystal' } })
const crystalBootStyle = crystalBoot.document.styles[0]
verify(
  'stored crystal glass mode loads on boot',
  crystalBoot.document.body.getAttribute('data-cinnabar-glass') === 'crystal'
    && crystalBootStyle?.textContent.includes('liquid glass: crystal')
    && crystalBootStyle?.textContent.includes('blur(30px)'),
  crystalBoot.document.body.getAttribute('data-cinnabar-glass') === 'crystal' ? 'crystal attr active on boot' : 'crystal attr missing on boot',
)

// Per-scheme accent & glass memory
const psMount = mount()
let paintedLink
psMount.theme.listen(tokens => { paintedLink = tokens?.["--dsw-alias-link"]?.[psMount.theme.preference] })
psMount.theme.adopt('light')
await Promise.resolve()
press(psMount, (node) => node.props?.['aria-label'] === '启用浅深独立配色')
press(psMount, (node) => node.props?.['aria-label'] === '点缀色：朱砂')
press(psMount, (node) => node.props?.['aria-label'] === '液态玻璃：润泽')
psMount.theme.adopt('dark')
await Promise.resolve()
press(psMount, (node) => node.props?.['aria-label'] === '点缀色：靛青')
press(psMount, (node) => node.props?.['aria-label'] === '液态玻璃：晶透')
psMount.theme.adopt('light')
await Promise.resolve()
const psLightRestored = paintedLink === '#c41002' && !psMount.document.body.hasAttribute('data-cinnabar-accent')
  && !psMount.document.body.hasAttribute('data-cinnabar-glass')
psMount.theme.adopt('dark')
await Promise.resolve()
const psDarkRestored = paintedLink === '#5db1fc' && psMount.document.body.getAttribute('data-cinnabar-accent') === 'indigo'
  && psMount.document.body.getAttribute('data-cinnabar-glass') === 'crystal'
verify(
  'per-scheme mode remembers accent and glass independently for light and dark',
  psMount.localStorage.getItem('dsh-theme-cinnabar:per-scheme') === 'true' && psLightRestored && psDarkRestored,
  `lightRestored=${psLightRestored} darkRestored=${psDarkRestored}`,
)

// Orthogonal paper / ink surface axis
const surfLight = mount()
surfLight.theme.adopt('light')
press(surfLight, (node) => node.props?.['aria-label'] === '底色基底：素笺')
const sujianLayer = [...surfLight.theme.layers.values()][0]
verify(
  'switching light surface to sujian updates attr, palette, and storage',
  surfLight.document.body.getAttribute('data-cinnabar-surface-light') === 'sujian'
    && sujianLayer?.tokens['--dsw-alias-bg-base']?.light === '#fdfcf9'
    && surfLight.localStorage.getItem('dsh-theme-cinnabar:surface-light') === 'sujian',
  `bg=${sujianLayer?.tokens['--dsw-alias-bg-base']?.light}`,
)

const surfDark = mount()
surfDark.theme.adopt('dark')
press(surfDark, (node) => node.props?.['aria-label'] === '底色基底：玄墨')
const obsidianLayer = [...surfDark.theme.layers.values()][0]
verify(
  'switching dark surface to obsidian updates attr, palette, and storage',
  surfDark.document.body.getAttribute('data-cinnabar-surface-dark') === 'obsidian'
    && obsidianLayer?.tokens['--dsw-alias-bg-base']?.dark === '#181614'
    && surfDark.localStorage.getItem('dsh-theme-cinnabar:surface-dark') === 'obsidian',
  `bg=${obsidianLayer?.tokens['--dsw-alias-bg-base']?.dark}`,
)

const comboBoot = mount({
  storage: {
    'dsh-theme-cinnabar:accent': 'indigo',
    'dsh-theme-cinnabar:surface-light': 'sujian',
    'dsh-theme-cinnabar:surface-dark': 'obsidian',
  },
})
const comboLayer = [...comboBoot.theme.layers.values()][0]
verify(
  'stored accent and orthogonal surfaces restore together on boot',
  comboBoot.document.body.getAttribute('data-cinnabar-accent') === 'indigo'
    && comboBoot.document.body.getAttribute('data-cinnabar-surface-light') === 'sujian'
    && comboBoot.document.body.getAttribute('data-cinnabar-surface-dark') === 'obsidian'
    && comboLayer?.tokens['--dsw-alias-bg-base']?.light === '#fdfcf9'
    && comboLayer?.tokens['--dsw-alias-bg-base']?.dark === '#181614',
  `accent=${comboBoot.document.body.getAttribute('data-cinnabar-accent')} light=${comboLayer?.tokens['--dsw-alias-bg-base']?.light} dark=${comboLayer?.tokens['--dsw-alias-bg-base']?.dark}`,
)

press(comboBoot, (node) => node.props?.['aria-label'] === '启用朱砂主题')
verify(
  'turning theme off clears surface attributes',
  !comboBoot.document.body.hasAttribute('data-cinnabar-surface-light')
    && !comboBoot.document.body.hasAttribute('data-cinnabar-surface-dark'),
  'surface attrs cleared',
)

// Workspace-aware accent bindings
const wsSubs = new Set()
let wsSessSnap = {
  ids: ['s-exp', 's-prod'],
  byId: {
    's-exp': { id: 's-exp', cwd: '/repo/exp', retainedBy: { mainView: 1 } },
    's-prod': { id: 's-prod', cwd: '/repo/prod', retainedBy: {} },
  },
}
const wsSessions = {
  list: {
    getSnapshot: () => wsSessSnap,
    subscribe: (fn) => { wsSubs.add(fn); return () => wsSubs.delete(fn) },
  },
}
const wsService = {
  list: {
    getSnapshot: () => ({
      items: [
        { workspaceId: 'ws-exp', title: 'Experiments', path: '/repo/exp', sessionIds: ['s-exp'] },
        { workspaceId: 'ws-prod', title: 'Production', path: '/repo/prod', sessionIds: ['s-prod'] },
      ],
    }),
    subscribe: () => () => {},
  },
}
let wsTransitions = 0
const wsMount = mount({
  sessions: wsSessions,
  workspaces: wsService,
  viewTransition: (cb) => { wsTransitions += 1; cb() },
})
press(wsMount, (node) => node.props?.['aria-label'] === '工作区点缀色：竹青')
const boundTree = wsMount.registration.component(rowProps(wsMount))
verify(
  'workspace override keeps the global radio independent',
  find(boundTree, n => n.props?.['aria-label'] === '点缀色：朱砂')?.props['aria-checked'] === true
    && find(boundTree, n => n.props?.['aria-label'] === '工作区点缀色：竹青')?.props['aria-checked'] === true,
  'global cinnabar, workspace pine',
)
const wsBoundLayer = [...wsMount.theme.layers.values()][0]
verify(
  'binding workspace accent updates attr, palette, and storage',
  wsMount.document.body.getAttribute('data-cinnabar-accent') === 'pine'
    && wsBoundLayer?.tokens['--dsw-alias-state-business-primary']?.light === expectedPine
    && JSON.parse(wsMount.localStorage.getItem('dsh-theme-cinnabar:workspace-accents') || '{}')['ws-exp'] === 'pine',
  `attr=${wsMount.document.body.getAttribute('data-cinnabar-accent')}`,
)
wsSessSnap = {
  ids: ['s-exp', 's-prod'],
  byId: {
    's-exp': { id: 's-exp', cwd: '/repo/exp', retainedBy: {} },
    's-prod': { id: 's-prod', cwd: '/repo/prod', retainedBy: { mainView: 1 } },
  },
}
for (const fn of wsSubs) fn()
verify(
  'switching active session to unbound workspace restores global accent with transition',
  !wsMount.document.body.hasAttribute('data-cinnabar-accent') && wsTransitions >= 2,
  `attr=${wsMount.document.body.getAttribute('data-cinnabar-accent')} transitions=${wsTransitions}`,
)
wsSessSnap = {
  ids: ['s-exp', 's-prod'],
  byId: {
    's-exp': { id: 's-exp', cwd: '/repo/exp', retainedBy: { mainView: 1 } },
    's-prod': { id: 's-prod', cwd: '/repo/prod', retainedBy: {} },
  },
}
for (const fn of wsSubs) fn()
press(wsMount, (node) => node.props?.['aria-label'] === '工作区点缀色：跟随全局')
verify(
  'clearing workspace accent binding removes entry and restores global accent',
  !wsMount.document.body.hasAttribute('data-cinnabar-accent')
    && JSON.parse(wsMount.localStorage.getItem('dsh-theme-cinnabar:workspace-accents') || '{}')['ws-exp'] === undefined,
  'binding cleared',
)
const noWsMount = mount({
  sessions: {
    list: {
      getSnapshot: () => ({ ids: ['s-cwd'], byId: { 's-cwd': { id: 's-cwd', cwd: 'E:\\work\\docs', retainedBy: { mainView: 1 } } } }),
      subscribe: () => () => {},
    },
  },
})
const noWsTree = noWsMount.registration.component(rowProps(noWsMount))
const noWsHint = find(noWsTree, (node) => Array.isArray(node.props?.children) && node.props.children.some((c) => typeof c === 'string' && c.includes('docs')))
const emptySessTree = fresh.registration.component(rowProps(fresh))
const hiddenWsRow = find(emptySessTree, (node) => node.props?.['aria-label'] === '为当前工作区选择点缀色')
verify(
  'missing workspaces service falls back to session cwd and hides when no session active',
  noWsHint !== null && hiddenWsRow === null,
  `cwdFallback=${noWsHint !== null} hiddenWhenEmpty=${hiddenWsRow === null}`,
)

// --------------------------------------------------------------------------
// 4. A chip writes the persisted preference
// --------------------------------------------------------------------------

fresh.theme.adopt('light')
press(fresh, (node) => node.type === 'button' && Array.isArray(node.props.children) && node.props.children.includes('朱砂 · 深色'))
verify('choosing 深色 writes the built-in preference', fresh.theme.preference === 'dark', fresh.theme.preference)
verify('theme switch arms the crossfade', fresh.document.body.attributes.has('data-dsh-theme-fade'), 'data-dsh-theme-fade')

let transitions = 0
const smooth = mount({ viewTransition: (callback) => { transitions += 1; callback() } })
smooth.theme.adopt('light')
press(smooth, (node) => node.type === 'button' && Array.isArray(node.props.children) && node.props.children.includes('朱砂 · 深色'))
verify(
  'view transitions replace the per-element fade',
  transitions === 1 && smooth.document.body.attributes.has('data-dsh-theme-fade') === false,
  `transitions=${transitions}`,
)
verify(
  'incoming snapshot freezes colour transitions',
  smooth.document.body.attributes.has('data-dsh-vt-freeze') === true,
  'data-dsh-vt-freeze',
)
press(smooth, (node) => node.props?.['aria-label'] === '点缀色：靛青')
press(smooth, (node) => node.props?.['aria-label'] === '底色基底：玄墨')
verify(
  'accent and surface toggles reuse view transitions',
  transitions === 3,
  `transitions=${transitions}`,
)

let instantTransitions = 0
const instant = mount({ viewTransition: (callback) => { instantTransitions += 1; callback(); return { finished: Promise.resolve() } } })
press(instant, (node) => node.props?.['aria-label'] === '场景预设：纯粹阅读')
press(instant, (node) => node.props?.['aria-label'] === '液态玻璃：晶透')
press(instant, (node) => node.props?.['aria-label'] === '状态印章：缩印（ERR/CUT）')
verify(
  'preset and layer toggles apply synchronously without stalling on view transitions',
  instantTransitions === 0
    && instant.document.body.getAttribute('data-cinnabar-glass') === 'crystal'
    && instant.document.body.getAttribute('data-cinnabar-round') === 'off'
    && instant.document.body.getAttribute('data-cinnabar-stamp') === 'latin',
  `transitions=${instantTransitions}`,
)

let pendingVtCb = null
let resolveVt = null
const asyncVt = mount({
  viewTransition: (callback) => {
    pendingVtCb = callback
    return {
      finished: new Promise((res) => { resolveVt = res }),
      updateCallbackDone: Promise.resolve(),
    }
  },
})
asyncVt.theme.adopt('light')
const asyncProps = rowProps(asyncVt)
asyncProps.setAccent('pine')
// Before the deferred VT callback fires, overlap with setScheme('dark'): it must
// run immediately without being swallowed or dropped.
asyncProps.setScheme('dark')
const darkRanImmediately = asyncVt.theme.preference === 'dark'
if (pendingVtCb) pendingVtCb()
const pineAfterCallback = asyncVt.localStorage.getItem('dsh-theme-cinnabar:accent') === 'pine'
if (resolveVt) resolveVt()
verify(
  'async view transition never drops overlapping scheme or accent writes',
  darkRanImmediately && pineAfterCallback,
  `darkImmediate=${darkRanImmediately} pineApplied=${pineAfterCallback}`,
)

// --------------------------------------------------------------------------
let lateWrite
const racing = mount({ viewTransition: cb => {
  lateWrite = cb
  return { finished: new Promise(() => {}) }
} })
const racingProps = rowProps(racing)
racingProps.setAccent('pine')
racingProps.setAccent('cinnabar')
lateWrite()
verify(
  'a delayed transition cannot overwrite the latest selection',
  racing.localStorage.getItem('dsh-theme-cinnabar:accent') === 'cinnabar'
    && !racing.document.body.hasAttribute('data-dsh-vt-freeze'),
  'pine then cinnabar before first snapshot',
)
for (const cleanup of racing.effects) cleanup?.()

// 5. The old package's keys
// --------------------------------------------------------------------------

const legacyDark = mount({ storage: { 'dsh-theme-inkstone:choice': 'inkstone-dark' } })
verify('legacy dark is carried into the preference', legacyDark.theme.preference === 'dark', legacyDark.theme.preference)
verify(
  'legacy key is migrated and dropped',
  legacyDark.localStorage.getItem('dsh-theme-cinnabar:enabled') === 'true' && legacyDark.localStorage.getItem('dsh-theme-inkstone:choice') === null,
  `choice=${legacyDark.localStorage.getItem('dsh-theme-inkstone:choice')}`,
)
verify('legacy dark keeps the layer', legacyDark.theme.layers.size === 1, `${legacyDark.theme.layers.size} layer(s)`)

const disabledBoot = mount({ storage: { 'dsh-theme-cinnabar:enabled': 'false' } })
verify(
  'disabled startup leaves no active stylesheet, palette or curtain',
  disabledBoot.document.styles[0]?.disabled === true && disabledBoot.theme.layers.size === 0 && veils(disabledBoot).length === 0,
  'stylesheet disabled after attachment',
)
const legacyOff = mount({ storage: { 'dsh-theme-inkstone:choice': 'original' } })
verify(
  'legacy "原主题" stays off',
  legacyOff.localStorage.getItem('dsh-theme-cinnabar:enabled') === 'false' && legacyOff.theme.layers.size === 0 && legacyOff.document.styles[0].disabled === true,
  `layers=${legacyOff.theme.layers.size}`,
)

const legacySwitch = mount({ storage: { 'dsh-theme-inkstone:enabled': 'false' } })
verify(
  "old package's switch is carried over",
  legacySwitch.localStorage.getItem('dsh-theme-cinnabar:enabled') === 'false'
    && legacySwitch.localStorage.getItem('dsh-theme-inkstone:enabled') === null
    && legacySwitch.theme.layers.size === 0,
  `layers=${legacySwitch.theme.layers.size}`,
)

// --------------------------------------------------------------------------
// 6. Teardown
// --------------------------------------------------------------------------

for (const cleanup of fresh.effects) if (typeof cleanup === 'function') cleanup()
verify('unmount retracts the layer', fresh.theme.layers.size === 0, `${fresh.theme.layers.size} layer(s)`)
verify('unmount removes the stylesheet', freshStyle.removed === true, `removed=${freshStyle.removed}`)
const attrCleanMount = mount({ storage: { 'dsh-theme-cinnabar:accent': 'indigo', 'dsh-theme-cinnabar:glass': 'crystal', 'dsh-theme-cinnabar:paper': 'false', 'dsh-theme-cinnabar:round': 'false' } })
for (const cleanup of attrCleanMount.effects) if (typeof cleanup === 'function') cleanup()
verify(
  'unmount clears body layer attributes',
  !attrCleanMount.document.body.hasAttribute('data-cinnabar-accent')
    && !attrCleanMount.document.body.hasAttribute('data-cinnabar-glass')
    && !attrCleanMount.document.body.hasAttribute('data-cinnabar-paper')
    && !attrCleanMount.document.body.hasAttribute('data-cinnabar-round'),
  'all data-cinnabar-* attributes cleared',
)

const withVeil = mount()
const withVeilVeil = veils(withVeil)[0]
const withVeilMark = marks(withVeil)[0]
for (const cleanup of withVeil.effects) if (typeof cleanup === 'function') cleanup()
verify(
  'unmount takes the curtain down',
  withVeilVeil !== undefined
    && withVeilMark !== undefined
    && veils(withVeil).length === 0
    && marks(withVeil).length === 0
    && withVeilVeil.removed === true
    && withVeilMark.removed === true,
  `${veils(withVeil).length} veil(s), ${marks(withVeil).length} mark(s) left`,
)
const setThemeAfter = Object.getOwnPropertyDescriptor(fresh.theme, 'setTheme')
verify('theme switch patch is removed on unmount', setThemeAfter?.value === fresh.setThemeBefore?.value, setThemeAfter === undefined ? 'no own method' : 'restored')
verify('unmount clears the crossfade flag', fresh.document.body.attributes.has('data-dsh-theme-fade') === false, `flag=${fresh.document.body.attributes.has('data-dsh-theme-fade')}`)

// --------------------------------------------------------------------------
// 7. P1: direct sessionStatus, plugin config page, locale, quiet scrollbar
// --------------------------------------------------------------------------

const collectText = (node) => {
  if (typeof node === 'string') return [node]
  if (Array.isArray(node)) return node.flatMap(collectText)
  if (node === null || typeof node !== 'object') return []
  return collectText(node.props?.children ?? [])
}

verify(
  'does not register hidden sidebar footer slot',
  !fresh.registrations.has('sidebar.footer.action'),
  fresh.registrations.has('sidebar.footer.action') ? 'legacy bridge still registered' : 'no hidden bridge',
)

const bundleConfig = fresh.registrations.get('plugins.bundle.config')
verify(
  'registers plugin bundle config page',
  bundleConfig !== undefined && bundleConfig.declaration.key === 'dsh-theme-cinnabar',
  bundleConfig?.declaration.key ?? 'none',
)

const summaryText = bundleConfig?.component({ view: 'summary' })
verify(
  'plugin config summary view returns localized summary',
  typeof summaryText === 'string' && summaryText.length > 0,
  String(summaryText ?? ''),
)

const cfgMount = mount()
const cfgEntry = cfgMount.registrations.get('plugins.bundle.config')
const cfgEl = cfgEntry?.component({ view: 'page' })
const cfgTree = typeof cfgEl?.type === 'function' ? cfgEl.type(cfgEl.props) : cfgEl
const cfgIndigo = find(cfgTree, (node) => node.props?.['aria-label'] === '点缀色：靛青')
cfgIndigo?.props?.onClick()
verify(
  'plugin config page view shares theme state',
  cfgMount.localStorage.getItem('dsh-theme-cinnabar:accent') === 'indigo'
    && cfgMount.theme.layers.get('dsh-theme-cinnabar')?.tokens['--dsw-alias-state-business-primary']?.light === expectedIndigo,
  `accent=${cfgMount.localStorage.getItem('dsh-theme-cinnabar:accent')}`,
)

const makeSessionRow = (id) => {
  const row = createNode('div')
  row.setAttribute('data-row-key', `session:${id}`)
  return row
}
const mockRows = ['run', 'wait', 'unread', 'fail', 'both'].map(makeSessionRow)
const statusMap = new Map([
  ['run', { running: true, completionUnread: false, completionFailed: false }],
  ['wait', { running: false, pendingInteraction: { kind: 'approval' }, completionUnread: false, completionFailed: false }],
  ['unread', { running: false, completionUnread: true, completionFailed: false }],
  ['fail', { running: false, completionUnread: true, completionFailed: true }],
  ['both', { running: true, completionUnread: true, completionFailed: true }],
])
const mockStatusService = {
  getSnapshot: () => statusMap,
  subscribe: () => () => {},
}
const withStatus = mount({ rows: mockRows, sessionStatus: mockStatusService })
const [rRun, rWait, rUnread, rFail, rBoth] = mockRows
verify(
  'sessionStatus service marks running, pending, unread, and failed rows',
  rRun.getAttribute('data-cinnabar-live') === 'running'
    && rWait.getAttribute('data-cinnabar-pending') === 'approval'
    && rUnread.getAttribute('data-cinnabar-completion') === 'unread'
    && rFail.getAttribute('data-cinnabar-completion') === 'failed',
  `run=${rRun.getAttribute('data-cinnabar-live')} wait=${rWait.getAttribute('data-cinnabar-pending')} unread=${rUnread.getAttribute('data-cinnabar-completion')} fail=${rFail.getAttribute('data-cinnabar-completion')}`,
)
verify(
  'running and pending outrank completion reminders',
  rBoth.getAttribute('data-cinnabar-live') === 'running' && !rBoth.hasAttribute('data-cinnabar-completion'),
  `both live=${rBoth.getAttribute('data-cinnabar-live')} completion=${rBoth.getAttribute('data-cinnabar-completion')}`,
)
for (const cleanup of withStatus.effects) if (typeof cleanup === 'function') cleanup()
verify(
  'unmount clears session status row attributes',
  mockRows.every((row) => !row.hasAttribute('data-cinnabar-live') && !row.hasAttribute('data-cinnabar-pending') && !row.hasAttribute('data-cinnabar-completion')),
  'all status attributes cleared',
)

const createMockLocale = (initial) => {
  let lang = initial
  const dicts = new Map()
  return {
    get active() { return lang },
    setActive(next) { lang = next },
    register(ns, messages) {
      dicts.set(ns, messages)
      return () => dicts.delete(ns)
    },
    bind(ns) {
      return (key, params) => {
        const dict = dicts.get(ns)?.[lang] ?? dicts.get(ns)?.en ?? {}
        let text = dict[key] ?? key
        if (params) {
          text = String(text).replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(params, k) ? String(params[k]) : m))
        }
        return text
      }
    },
  }
}
const mockLocale = createMockLocale('en')
const enMount = mount({ locale: mockLocale })
const enText = collectText(enMount.registration.component(rowProps(enMount)))
verify(
  'locale service renders English UI when active locale is en',
  enText.includes('Cinnabar · Theme') && enText.includes('Accent') && enText.includes('Layers') && enText.includes('Paper Grain'),
  enText.filter((s) => ['Cinnabar · Theme', 'Accent', 'Layers', 'Paper Grain'].includes(s)).join(', '),
)
mockLocale.setActive('zh')
enMount.ctx.emitLocale()
const zhText = collectText(enMount.registration.component(rowProps(enMount)))
verify(
  'locale/change live-updates settings row copy',
  zhText.includes('朱砂 · 主题') && zhText.includes('点缀色') && zhText.includes('纸纹'),
  zhText.filter((s) => ['朱砂 · 主题', '点缀色', '纸纹'].includes(s)).join(', '),
)
mockLocale.setActive('ja')
enMount.ctx.emitLocale()
const jaText = collectText(enMount.registration.component(rowProps(enMount)))
verify(
  'locale service renders Japanese UI when active locale is ja',
  jaText.includes('朱砂 · テーマ') && jaText.includes('アクセント') && jaText.includes('紙墨ベース') && jaText.includes('状態スタンプ'),
  jaText.filter((s) => ['朱砂 · テーマ', 'アクセント', '紙墨ベース', '状態スタンプ'].includes(s)).join(', '),
)

// Stamp style toggle (Hanzi vs Latin ERR/CUT)
const stampMount = mount()
press(stampMount, (node) => node.props?.['aria-label'] === '状态印章：缩印（ERR/CUT）')
const latinOk = stampMount.document.body.getAttribute('data-cinnabar-stamp') === 'latin'
  && stampMount.localStorage.getItem('dsh-theme-cinnabar:stamp') === 'latin'
press(stampMount, (node) => node.props?.['aria-label'] === '状态印章：汉字印（误/断）')
const hanziRestored = !stampMount.document.body.hasAttribute('data-cinnabar-stamp')
  && stampMount.localStorage.getItem('dsh-theme-cinnabar:stamp') === 'hanzi'
verify(
  'switching stamp style toggles attribute and persists choice',
  latinOk && hanziRestored,
  `latinOk=${latinOk} hanziRestored=${hanziRestored}`,
)

const latinBoot = mount({ storage: { 'dsh-theme-cinnabar:stamp': 'latin' } })
const latinOnBoot = latinBoot.document.body.getAttribute('data-cinnabar-stamp') === 'latin'
for (const cleanup of latinBoot.effects) if (typeof cleanup === 'function') cleanup()
verify(
  'unmount clears stamp style attribute',
  latinOnBoot && !latinBoot.document.body.hasAttribute('data-cinnabar-stamp'),
  `boot=${latinOnBoot} cleared=${!latinBoot.document.body.hasAttribute('data-cinnabar-stamp')}`,
)

// BYO OKLCH accent solver across all 36 hue angles (0°..350°) & recipe round-trip
const byoMount = mount()
const byoProps = rowProps(byoMount)
const hueFailures = []
const hueColors = new Set()
for (let hue = 0; hue < 360; hue += 10) {
  byoProps.setCustomHue(hue)
  const layer = [...byoMount.theme.layers.values()][0]
  hueColors.add(layer.tokens['--dsw-alias-link'].light)
  for (const mode of ['light', 'dark']) {
    byoMount.theme.adopt(mode)
    if (mode === 'dark') byoMount.document.body.setAttribute('data-ds-dark-theme', '')
    else byoMount.document.body.removeAttribute('data-ds-dark-theme')
    const bg = parseColor(layer.tokens['--dsw-alias-bg-base'][mode])
    const link = parseColor(layer.tokens['--dsw-alias-link'][mode])
    const sel = parseColor(byoMount.document.body.style.getPropertyValue('--cinnabar-selection'))
    const selText = parseColor(byoMount.document.body.style.getPropertyValue('--cinnabar-selection-text'))
    const accLink = parseColor(byoMount.document.body.style.getPropertyValue('--cinnabar-access-link'))
    const linkRatio = contrast(link, bg)
    const selRatio = contrast(selText, sel)
    const accRatio = contrast(accLink, bg)
    if (linkRatio < 4.5 || selRatio < 4.5 || accRatio < 7.0) {
      hueFailures.push(`${hue}°/${mode}(link=${linkRatio.toFixed(2)},sel=${selRatio.toFixed(2)},acc=${accRatio.toFixed(2)})`)
    }
  }
}
verify(
  'BYO OKLCH solver passes contrast floors across all 36 hue angles (0°..350°)',
  hueFailures.length === 0 && hueColors.size === 36,
  hueColors.size + ' distinct hues, ' + (hueFailures.length === 0 ? '72/72 light+dark hue checks >= 4.5/7.0' : hueFailures.slice(0, 4).join(', ')),
)

const customVarSet = byoMount.document.body.style.getPropertyValue('--cinnabar-selection').length > 0
  && byoMount.localStorage.getItem('dsh-theme-cinnabar:custom-hue') === '350'
byoProps.setAccent('cinnabar')
const customVarClearedOnPreset = byoMount.document.body.style.getPropertyValue('--cinnabar-selection') === ''
byoProps.setCustomHue(200)
const customVarBeforeUnmount = byoMount.document.body.style.getPropertyValue('--cinnabar-selection').length > 0
for (const cleanup of byoMount.effects) if (typeof cleanup === 'function') cleanup()
verify(
  'custom accent persists hue, sets inline vars, and cleans up on preset switch and unmount',
  customVarSet && customVarClearedOnPreset && customVarBeforeUnmount && byoMount.document.body.style.getPropertyValue('--cinnabar-selection') === '',
  `set=${customVarSet} presetCleared=${customVarClearedOnPreset} unmountCleared=${byoMount.document.body.style.getPropertyValue('--cinnabar-selection') === ''}`,
)

const recSrc = mount()
const recSrcProps = rowProps(recSrc)
recSrcProps.setCustomHue(145)
recSrcProps.setSurface('light', 'sujian')
recSrcProps.setSurface('dark', 'obsidian')
recSrcProps.setLayer('glass', 'crystal')
recSrcProps.setStamp('latin')
const exported = recSrcProps.exportRecipe()
const recDst = mount()
const recDstProps = rowProps(recDst)
const importedOk = recDstProps.importRecipe(exported)
verify(
  'exportRecipe and importRecipe round-trip full configuration cleanly',
  importedOk?.ok === true
    && recDst.localStorage.getItem('dsh-theme-cinnabar:accent') === 'custom'
    && recDst.localStorage.getItem('dsh-theme-cinnabar:custom-hue') === '145'
    && recDst.localStorage.getItem('dsh-theme-cinnabar:surface-light') === 'sujian'
    && recDst.localStorage.getItem('dsh-theme-cinnabar:surface-dark') === 'obsidian'
    && recDst.localStorage.getItem('dsh-theme-cinnabar:stamp') === 'latin'
    && recDst.document.body.getAttribute('data-cinnabar-glass') === 'crystal',
  `ok=${importedOk?.ok}`,
)

recDstProps.importRecipe(JSON.stringify({ v: 1, perScheme: true, accent: 'pine', layers: { glass: 'off' } }))
const recipeBefore = recDstProps.exportRecipe()
const unsupported = recDstProps.importRecipe('{"v":2,"accent":"ink"}')
const savedScheme = JSON.parse(recDst.localStorage.getItem('dsh-theme-cinnabar:scheme-prefs'))
verify(
  'partial v1 import updates active scheme and refuses unknown versions',
  savedScheme?.light?.accent === 'pine' && savedScheme.light.glass === 'off'
    && !unsupported.ok && recDstProps.exportRecipe() === recipeBefore,
  'saved active accent and glass without altering missing fields',
)
const badRes = recDstProps.importRecipe('{not valid json')
verify(
  'importRecipe rejects malformed JSON safely without mutating state',
  badRes?.ok === false && recDst.localStorage.getItem('dsh-theme-cinnabar:custom-hue') === '145',
  `ok=${badRes?.ok} hue=${recDst.localStorage.getItem('dsh-theme-cinnabar:custom-hue')}`,
)

verify(
  'quiet sidebar scrollbar opt-out ships in stylesheet',
  freshStyle.textContent.includes(':not([data-sidebar-scrollbar-quiet])::-webkit-scrollbar-thumb:hover'),
  'quiet sidebar keeps host fade transition',
)

// Optional DSH shortcuts service registration & cleanup
const shortcutCommands = new Map()
const mockShortcuts = {
  register(cmd) {
    shortcutCommands.set(cmd.id, cmd)
    return () => {
      if (shortcutCommands.get(cmd.id) === cmd) shortcutCommands.delete(cmd.id)
    }
  },
}
const scMount = mount({ shortcuts: mockShortcuts })
const scIds = [...shortcutCommands.keys()].sort()
verify(
  'shortcuts service registers four cinnabar commands with no default key collisions',
  scIds.join(',') === 'cinnabar.cycleAccent,cinnabar.cycleGlass,cinnabar.toggle,cinnabar.toggleRound'
    && [...shortcutCommands.values()].every((cmd) => Object.keys(cmd.defaults ?? {}).length === 0),
  scIds.join(', '),
)
shortcutCommands.get('cinnabar.cycleAccent')?.resolve()?.run?.()
shortcutCommands.get('cinnabar.cycleGlass')?.resolve()?.run?.()
const scEffectsOk = scMount.document.body.getAttribute('data-cinnabar-accent') === 'indigo'
  && scMount.document.body.getAttribute('data-cinnabar-glass') === 'crystal'
for (const cleanup of scMount.effects) if (typeof cleanup === 'function') cleanup()
verify(
  'shortcut commands toggle state and unregister cleanly on unmount',
  scEffectsOk && shortcutCommands.size === 0,
  `effectsOk=${scEffectsOk} remaining=${shortcutCommands.size}`,
)

// Round-frame closing & empty-slot markers (replaces sibling :has() in CSS)
const makeTurn = (attrs = {}, hasBubble = false, emptySlot = false) => {
  const el = createNode('div')
  el.setAttribute('data-chat-turn', '1')
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  if (emptySlot) {
    const slot = createNode('div')
    slot.setAttribute('data-slot', 'conversation.chat.node')
    el.appendChild(slot)
  } else {
    const body = createNode('div')
    body.textContent = 'x'
    el.appendChild(body)
  }
  el.querySelector = (sel) => (sel === '[data-message-bubble]' && hasBubble ? {} : null)
  return el
}
const mockFlow = createNode('div')
mockFlow.setAttribute('data-slot', 'conversation.chat.flow')
const tQ1 = makeTurn({}, true)
const tA1 = makeTurn({})
const tHidden = makeTurn({ 'data-turn-process-hidden': '' })
const tEmptySlot = makeTurn({}, false, true)
const tQ2 = makeTurn({}, true)
const tA2 = makeTurn({})
for (const child of [tQ1, tA1, tHidden, tEmptySlot, tQ2, tA2]) mockFlow.appendChild(child)
const roundMount = mount({ flow: mockFlow })
verify(
  'round frames mark closing rows and empty slot rows',
  !tQ1.hasAttribute('data-cinnabar-round-end')
    && tA1.hasAttribute('data-cinnabar-round-end')
    && tEmptySlot.hasAttribute('data-cinnabar-round-empty')
    && !tHidden.hasAttribute('data-cinnabar-round-end')
    && !tQ2.hasAttribute('data-cinnabar-round-end')
    && tA2.hasAttribute('data-cinnabar-round-end'),
  `end=[${[tQ1, tA1, tHidden, tEmptySlot, tQ2, tA2].map((e) => (e.hasAttribute('data-cinnabar-round-end') ? 1 : 0)).join(',')}] empty=${tEmptySlot.hasAttribute('data-cinnabar-round-empty')}`,
)
for (const cleanup of roundMount.effects) if (typeof cleanup === 'function') cleanup()
verify(
  'unmount clears round-frame row attributes',
  [tQ1, tA1, tHidden, tEmptySlot, tQ2, tA2].every((e) => !e.hasAttribute('data-cinnabar-round-end') && !e.hasAttribute('data-cinnabar-round-empty')),
  'all round-frame attributes cleared',
)

// --------------------------------------------------------------------------
// The documented smoke count has to match what actually ran — same reason as
// the check count in check.mjs: a number repeated in prose rots silently.
// --------------------------------------------------------------------------

const DEV_DOC = join(ROOT, 'docs', 'development.md')
const SMOKE_MARKER = /<!--\s*smoke-count:\s*(\d+)\s*-->/
const documented = existsSync(DEV_DOC) ? SMOKE_MARKER.exec(readFileSync(DEV_DOC, 'utf8')) : null
// The marker describes the total this run prints, which includes this row.
const totalSmoke = results.length + 1
const documentedOk = documented !== null && Number(documented[1]) === totalSmoke
results.push({
  ok: documentedOk,
  name: 'documented smoke count matches this run',
  detail:
    documented === null
      ? 'docs/development.md has no <!-- smoke-count: N --> marker'
      : documentedOk
        ? `${totalSmoke} checks`
        : `docs say ${documented[1]}, this run ran ${totalSmoke} — update the marker`,
})

// --------------------------------------------------------------------------
// Report
// --------------------------------------------------------------------------

let failed = 0
for (const { ok, name, detail } of results) {
  if (!ok) failed++
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`)
}
console.log(`\n${results.length - failed}/${results.length} runtime checks passed`)
if (failed > 0) process.exitCode = 1
