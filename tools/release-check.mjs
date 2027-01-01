// 从 npm pack --json 读取清单。标准输出只写当前版本的 GitHub Release 正文。
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const pkg = JSON.parse(read('package.json'))
const report = JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/, ''))
// npm 版本不同，输出可能为数组或以包名为键的对象。
const [pack, extra] = Object.values(report)
assert(pack && !extra && pack.name === pkg.name && pack.version === pkg.version, '打包结果与 package.json 不一致')
const paths = new Set(pack.files.map(file => file.path))
const screenshots = JSON.parse(read('screenshots.json'))
assert(Array.isArray(screenshots) && screenshots.length && new Set(screenshots).size === screenshots.length, '截图清单为空或有重复项')
const required = [
  'package.json', 'lib/client.js', 'lib/index.js', pkg.dsh.bundle.patch.replace(/^\.\//, ''),
  'locale/zh.json', 'locale/en.json', 'locale/ja.json', 'assets/icon.json', pkg.icon,
  'README.md', 'README.en.md', 'CHANGELOG.md', 'LICENSE', 'NOTICE',
  'screenshots.json', 'preview.png', ...screenshots,
]
for (const path of required) assert(paths.has(path), '包内缺少 ' + path)
const allowed = new Set(required)
for (const path of paths) assert(allowed.has(path), '请核对包内新增文件 ' + path)
for (const name of ['README.md', 'README.en.md']) {
  const text = read(name)
  for (const path of screenshots) {
    assert(/^assets\/screenshots\/[\w-]+\.png$/.test(path), '截图路径无效 ' + path)
    assert(text.includes('](' + path + ')'), name + ' 缺少 ' + path)
  }
}

// 只在二级标题处截断，保留所有小节、空行和列表。
const [, current] = read('CHANGELOG.md').split(/^##[ \t]+/m)
const [version, ...lines] = (current ?? '').split(/\r?\n/)
// 普通分支检查允许开发中的条目，发布工作流始终要求精确版本。
if (!(process.argv.includes('--allow-unreleased') && version.trim() === '未发布')) {
  assert.equal(version.trim(), pkg.version, 'CHANGELOG 顶部版本与 package.json 不一致')
}
const notes = lines.join('\n').trim()
assert(notes, '当前版本缺少变更说明')
console.error(pkg.name + '@' + pkg.version + ' · ' + paths.size + ' 个文件 · ' + screenshots.length + ' 张展示图')
console.log(notes)
