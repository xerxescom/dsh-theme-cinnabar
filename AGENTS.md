# 项目约定（给在本仓库工作的 agent）

主机级约定见 `~/.dsh/AGENTS.md`；这里是本仓库特有的，冲突时以本文件为准。

## 客户端代码改哪里

- **改 `src/client.js`，不要手改 `lib/client.js`。** 后者是构建产物：`tools/build-client.mjs`
  把 `src/client.js` 里的占位符换成 `tokens.json` 和各生成器产出的值，再写出来。手改会在下一次
  `npm run verify` 时被整份覆盖，而且检查会红得莫名其妙。
- **别直接改 `tools/tokens.json` / `tools/report.json`**——同样是产物，由 `tools/palette.mjs`
  从宿主基线求解后写出。要改颜色改 `palette.mjs`，要改某一层材质改对应生成器
  （`glass.mjs`、`prose.mjs`、`running.mjs` …）。理由与门禁见 [docs/development.md](docs/development.md)。

## 改完怎么算完

1. 跑 `npm run verify`：卫生 → 调色 → 构建 → 预览 → 产物检查 → 冒烟，必须全绿。
   条数由脚本自己核对，别在这里抄数字。
2. **重启桌面客户端**才生效：bundle 只在启动时读一次；本机这个桌面构建上 client HMR 实测不触发。
3. 验收只对着桌面端（`desktop` profile）。浏览器里的 Web GUI 是另一个 profile，没装本主题，
   在那里看永远是原生外观——不要用它判断"改了没生效"。

## 安装形态：软链，别重装

桌面端 profile 通过软链指向本仓库（`~/.dsh/profiles/desktop/node_modules/dsh-theme-cinnabar`
→ 本目录），所以改动立即在 profile 里可见，缺的只是一次重启。

**不要跑 `pnpm install`，也不要 `dsh plugin --profile desktop add`。** 前者会重建整个
`node_modules`（几十个插件，失败客户端就起不来），后者被 Electron 独占直接拒绝。装/卸插件只
改清单 + 建软链，步骤见 [docs/install.md](docs/install.md)。

## 确认生效

控制台一行：

```js
getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base')
```

`#faf7f2`（浅）/ `#23201c`（深）才是生效；`#fff` / `#151517` 是没生效。

要逐项核对真实 DOM（token、玻璃、阅读面、侧栏竖条），先带 `--remote-debugging-port=9222`
重启客户端，再 `node tools/live-check.mjs`；没有调试端口时它以退出码 2 结束，那是"没连上"，
不是仓库的问题。**带调试端口重启会中断用户当前会话，动手前先问。**
