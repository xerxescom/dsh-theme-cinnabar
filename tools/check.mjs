/**
 * 产物门禁：只核对磁盘上的产物，不做任何颜色计算（那是 palette.mjs 的活）。
 *
 * 这个文件现在只负责三件事：
 *
 *   1. 按顺序 import 下面这些节，ESM 的求值顺序就是检查顺序；
 *   2. 打印结果，有任何一项红就以退出码 1 结束；
 *   3. 总数由 docs/development.md 的 `check-count` 标记核对——加检查就要改那个标记，
 *      这是刻意留的摩擦。
 *
 * 每一节自查自己的那一层（token 形状、玻璃、阅读面、契约、接线……），共享的输入在
 * `checks/context.mjs`，共享的纯函数在 `checks/util.mjs`。要加检查就在对应节里
 * 调 `check()`，别把新逻辑堆回这个文件。
 */
import { checks } from './checks/context.mjs'
import './checks/01-tokens.mjs'
import './checks/02-contract.mjs'
import './checks/03-report.mjs'
import './checks/04-surface.mjs'
import './checks/05-embedded.mjs'
import './checks/06-loader.mjs'
import './checks/07-glass.mjs'
import './checks/08-prose.mjs'
import './checks/09-identity.mjs'
import './checks/10-stamps.mjs'
import './checks/11-codeblock.mjs'
import './checks/12-toc.mjs'
import './checks/13-hero.mjs'
import './checks/14-paper.mjs'
import './checks/15-finish.mjs'
import './checks/16-access.mjs'
import './checks/17-wiring.mjs'
import './checks/18-contracts.mjs'
import './checks/21-workbench.mjs'
import './checks/19-preview.mjs'

let failed = 0
for (const { ok, name, detail } of checks) {
  if (!ok) failed++
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`)
}
console.log(`\n${checks.length - failed}/${checks.length} checks passed`)
if (failed > 0) process.exitCode = 1
