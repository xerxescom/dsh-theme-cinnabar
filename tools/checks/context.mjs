// 一次 run 的输入与结果收集器。所有节共享这一份，谁也不再自己读文件。
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readBaseline } from '../baseline.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

/** `tools/` —— tokens.json / report.json / preview.json 都放在这一层。 */
export const TOOLS = join(HERE, '..')
export const ROOT = join(TOOLS, '..')

/** @type {{ ok: boolean, name: string, detail: string }[]} */
export const checks = []
export const check = (name, ok, detail) => checks.push({ name, ok, detail })

export const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
export const data = JSON.parse(readFileSync(join(TOOLS, 'tokens.json'), 'utf8'))
export const report = JSON.parse(readFileSync(join(TOOLS, 'report.json'), 'utf8'))
export const clientSource = readFileSync(join(ROOT, 'lib', 'client.js'), 'utf8')
export const hostSource = readFileSync(join(ROOT, 'lib', 'index.js'), 'utf8')
export const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')

export const tokens = data.tokens

/** The installed DSH this run describes. Read once: every contract check needs it. */
export const baseline = readBaseline()

/** Explicit CI mode allows verifying against a pinned npm UI bundle instead of desktop app.asar. */
export const baselineMode = process.argv.includes('--baseline-mode=npm-ci') ? 'npm-ci' : 'default'
