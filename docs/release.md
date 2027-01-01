# 发布清单

发一版之前按顺序走完，任何一步红了就停下来修，不要带着已知的红发布。

下面第 1–6 节是每一步**为什么**要这么做；真要动手时用本节，命令可以直接粘贴，
`$V` 全程是这一版的版本号。

## 直通版：一次发布的命令序列

### 0. 起点干净

```sh
cd /e/github_own/dsh-theme-inkstone
git status --porcelain             # 必须没有输出
git fetch origin
git log --oneline -1 origin/main   # 记下位置，push 要基于它
```

> 本机 DSH 沙箱下 `.git` 对受限进程不可写，`git add` / `commit` / `tag` 会报
> `index.lock: Permission denied`。这几条需要在带批准的会话里跑。

### 1. 版本与说明

- `package.json` 的 `version`
- 将 `CHANGELOG.md` 顶部的「未发布」改为本次版本号，同步中英文 README 的开发版提示与链接。

```sh
V=$(node -p "require('./package.json').version")
echo "$V"                     # 就是要发的版本
git diff --stat               # 核对版本、文档、生成产物与本次功能改动
```

### 2. 门禁

```sh
npm run verify
```

确认产物检查和运行时冒烟均全部通过。
数字对不上说明 `check-count` / `smoke-count` 标记没跟着改。

### 3. 真机探针（有调试端口时）

```sh
node tools/live-check.mjs
```

退出码 `2` 表示"没连上调试端口"，不是门禁红；带 `--remote-debugging-port=9222`
重启客户端会中断当前会话，动手前先问。

### 4. 打包预检

```sh
set -o pipefail
npm pack --dry-run --ignore-scripts --json | node tools/release-check.mjs
```

脚本核对包名、版本、三语文件、截图与完整文件清单，再输出本版发布说明。确认正文保留全部小节，且没有混入上一版内容。包内应有两份 README、变更记录、`screenshots.json` 及清单引用的全部图片，排除 `tmp/` 和浏览器配置目录。

### 5. 提交与 tag

```sh
git add package.json CHANGELOG.md <本次改动路径>
git commit -F tmp/msg-$V.txt          # UTF-8 文件，别用 -m 传中文
git tag -a "v$V" -m "朱砂 $V"
git log --oneline -1
git tag --points-at HEAD              # 期望看到 v$V
```

### 6. 推送 tag 触发 OIDC 发布（或手动本地 2FA）

优先走 [`.github/workflows/release.yml`](../.github/workflows/release.yml)（npm OIDC Trusted Publishing，无需长期 token）：

```sh
git push origin main
git push origin "v$V"
```

也可以在 GitHub Actions 页面手动触发 `release` 工作流（`dry_run` 默认为 `true`，会检查打包并实测 GitHub OIDC 与 npm 换票，不上传包。换票成功后仍需确认授权包含直接发布）。

若临时需要从本地 CLI 发布（需账号已开启 2FA）：

```sh
npm publish --otp=<6位码>
```

`E403` 且提示语像"码不对"时，通常其实是账号没开 2FA，不是码错了。

### 7. 确认真的登记了

```sh
npm view dsh-theme-cinnabar dist-tags.latest      # 要等于 $V
npm view "dsh-theme-cinnabar@$V" dist.tarball     # 要能取到 URL
```

`latest` 还指着 `0.0.0-stage` 表示真实版本尚未登记，等 1–2 分钟再查；
不要拿 `npm publish` 的输出当成功依据。

### 8. CI 核验

GitHub Actions 的 `verify` 会运行 `node tools/check.mjs --baseline-mode=npm-ci`，
**期望全绿（退出码 0）**。若报任何失配，说明产物或契约与锁定版本不一致。

### 9. 市场条目

按第 6 节逐条过。版本号变了但描述没变时，条目本身不用动，索引会跟着 npm 走。

### 10. 发坏了怎么退

```sh
npm deprecate "dsh-theme-cinnabar@$V" "此版本有问题，请升级到修好的版本"   # 首选，不删包
npm unpublish "dsh-theme-cinnabar@$V"    # 能不能删取决于时间窗与被依赖情况，且要现场过交互式 2FA
git push origin ":refs/tags/v$V" && git tag -d "v$V"
```

`deprecate` 不会让已装的人掉主题，只是提示升级；`unpublish` 会让依赖这一版的
配置直接装不上，只有在发错包名或泄密这种时候才用。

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
- [ ] 运行 `npm run screenshots`，按[展示图清单](development.md#更新展示图)核对浅深对话、设置卡、四套点缀色、启动定格和欢迎页。检查图片没有私人会话、工作区名称或遮挡。

## 4. 安装与升级

- [ ] 按 `docs/install.md` 的三步法装进 `desktop` profile（改清单 + 软链，**不要** `pnpm install`）
- [ ] 装完重启客户端，用 `getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base')`
      按[当前纸墨基底](install.md#本机检查)核对背景色
- [ ] 从上一版升级的机器：确认旧 `localStorage` 开关已迁移、旧包名依赖已替换

## 5. 提交与分发

- [ ] `git status` 干净，`git pull --ff-only origin main` 后再提交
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

### npm 发布凭据与 OIDC Trusted Publishing 验证

实测于 2026-11-26（`dsh-theme-cinnabar@0.16.0` 首发）并结合 2027-01 节点调整：

- npm 限制绕过 2FA 的 granular token 直接发布（2027 年 1 月起生效），仓库已新增
  [`.github/workflows/release.yml`](../.github/workflows/release.yml)，使用 Node 24（内置 npm 11+）
  与 `permissions: id-token: write` 执行 `npm publish --provenance --access public`。
- **一次性配置步骤（在 npmjs.com 网页端操作）**：
  1. 打开包 `dsh-theme-cinnabar` 的 **Settings → Trusted Publisher**；
  2. Provider 选择 **GitHub Actions**；
  3. 填写 Organization/Owner：`xerxescom`，Repository：`dsh-theme-cinnabar`，Workflow filename：`release.yml`；
  4. 环境留空，允许直接发布（Publish）。保存后先运行 `gh workflow run release.yml --ref main -f dry_run=true`，确认「验证 npm Trusted Publisher」成功。
  5. 正式发布时推送对应版本标签。若 npm 返回 PUT 404，先用预演区分换票失败与发布被拒。来源证明签名成功不能证明包授权有效。不要重跑已在 npm 登记的版本。
- 历史踩坑备忘：
  - **bypass-2FA 的 token 不能做治理类操作**——`npm unpublish` 仍须现场过交互式 2FA。
  - 新包首发会先挂一个 `0.0.0-stage` 空壳（340 B、无 `dsh.bundle`），真实版本晚 1–2 分钟才登记；
    这段时间 `dist-tags.latest` 指向占位，装不上属正常。判断看 `versions` 有没有真实版本，
    不要看 `npm publish` 的输出。
  - 单版本删除只有 CLI 有（`npm unpublish <pkg>@<version>`）；网页端只能整包删。
