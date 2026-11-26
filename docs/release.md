# 发布清单

发一版之前按顺序走完，任何一步红了就停下来修，不要带着已知的红发布。

## 1. 版本与说明

- [ ] `package.json` 的 `version` 递增（改动配色或行为 → minor，只修文字 → patch）
- [ ] `CHANGELOG.md` 顶部加一节，只写**使用者能感觉到的东西**和**升级会踩的坑**；
      设计推理写进 `docs/design.md`，不占 release note
- [ ] 如果改了调色板：`node tools/palette.mjs` 后确认 `tools/report.json` 的最弱三组仍然过线

## 2. 产物一致性

```sh
npm run verify        # hygiene → palette → build:client → hygiene → preview → render-preview → check → smoke
```

- [ ] 卫生检查全过（`lib/client.js` 能编译、全树 LF）
- [ ] 产物检查全过（条数以实际输出为准，文档里的 `check-count` 标记会替你核对）
- [ ] `tools/preview.json` 与当前 `tokens.json` 哈希一致（`check.mjs` 的 "preview.png is current"）
- [ ] `preview.html` / `preview.png` 都重绘过（`verify` 会自动重绘，别手工改图）

## 3. 真实客户端（桌面端 desktop profile）

浏览器里的 Web GUI 不作为验收对象：它跑的是 `web` profile，没有安装本主题。


```sh
"DeepSeek Harness.exe" --remote-debugging-port=9222
node tools/live-check.mjs
```

- [ ] 探针全过；阅读面那一项需要会话里至少一条引用块，没有就先发一条
- [ ] 手动看一眼：启动入场、输入框玻璃、侧栏运行中竖条、滚动条悬停、菜单背后不透字
- [ ] 跑一次渲染还原，留一对浅/深截图作为这一版的视觉记录：
  `node tools/render-harness.mjs`（需要能起 Chrome；沙箱里会以退出码 2 结束并给出 HTML 路径）

## 4. 安装与升级

- [ ] 按 `docs/install.md` 的三步法装进 `desktop` profile（改清单 + 软链，**不要** `pnpm install`）
- [ ] 装完重启客户端，用 `getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base')`
      确认是 `#faf7f2` / `#23201c`
- [ ] 从上一版升级的机器：确认旧 `localStorage` 开关已迁移、旧包名依赖已替换

## 5. 提交与分发

- [ ] `git status` 干净，`git pull --ff-only` 后再提交
- [ ] 只暂存本次涉及的路径，不用 `git add -A`
- [ ] 提交信息写 UTF-8 文件后用 `git commit -F`（Windows 管道会把中文转成 ANSI）
- [ ] 打 tag：`git tag v<version>`
- [ ] 商标：本包只带 DSH 自己的鲸鱼图形，不要把它带进别的产品；见 [NOTICE](../NOTICE)

## 6. 上架插件市场（可选，逐版判断）

市场里的条目来自 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
的精选列表，**一个条目一个 YAML 文件**；分类固定写 `theme`，主题才会进市场的主题页。

- [ ] `npm publish` 之前先确认包名没被占用、`repository` 指回本仓库（市场的 npm 映射靠它配对）
- [ ] 发完查 registry：`dist-tags.latest` 等于这一版，且 `dist.tarball` 能下载——
      新包首次发布可能只挂一个 `0.0.0-stage` 占位，此时装不上
- [ ] 在**干净 profile** 里按市场的命令装一遍（`dsh plugin --profile <new> add <spec>`），
      不要拿装着几十个插件的 desktop profile 试
- [ ] 条目只写 `url` / `name` / `category` / `description`；`icon` 要 GitHub 托管的位图
      （SVG 不收），截图走仓库根的 `screenshots.json`，不写进条目
- [ ] 描述一句话、句号结尾、能被源码核对（数字与 API 名会被逐条核）
- [ ] 提交后 CI 只看 `dsh.bundle`、仓库年龄、分类与格式；评审会读源码，别让描述跑在实现前面

### npm 发布凭据：2027 年 1 月起要改

实测于 2026-11-26（`dsh-theme-cinnabar@0.16.0` 首发）：

- npm 现在**要求所有发布都带 2FA**，或使用勾了 bypass 2FA 的 granular token。
  账号没开 2FA 时，`--otp` 传任何码都是 `E403`，提示语会误导成"码不对"。
- **bypass-2FA 的 token 不能做治理类操作**——`npm unpublish` 会报
  `Granular access tokens that bypass two-factor authentication may not perform this action`，
  必须现场过一次交互式 2FA。
- 新包首发会先挂一个 `0.0.0-stage` 空壳（340 B、无 `dsh.bundle`），真实版本晚 1–2 分钟才登记；
  这段时间 `dist-tags.latest` 指向占位，装不上属正常。判断看 `versions` 有没有真实版本，
  不要看 `npm publish` 的输出。这个占位**不影响市场收录**：目录索引的 6974 个版本里
  一个 `0.0.0-stage` 都没有，生成器会过滤掉。
- **npm 页面横幅（2026-11-26 抓取）**：绕过 2FA 的 token 正在被限制——账号更改 2026 年 8 月、
  **直接发布 2027 年 1 月**。也就是说这个 bypass-2FA token 再过约两个月就不能用来发布了，
  届时要么每次现场给 6 位码，要么改用 trusted publishing（OIDC，见
  [npm 文档](https://docs.npmjs.com/trusted-publishers)）。
- 单版本删除只有 CLI 有（`npm unpublish <pkg>@<version>`）；网页端只能整包删。
