<div align="center">

# dsh-gemini-pool

**把已有的 Google 账号接进 DSH，变成可调度的 Gemini 模型池**

[English](./README.en.md) · **简体中文**

<a href="https://github.com/qikairo7/dsh-gemini-pool/releases"><img src="https://img.shields.io/github/v/release/qikairo7/dsh-gemini-pool?color=369eff&labelColor=black&logo=github&style=flat-square" alt="release"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/stargazers"><img src="https://img.shields.io/github/stars/qikairo7/dsh-gemini-pool?color=ffcb47&labelColor=black&style=flat-square" alt="stars"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/issues"><img src="https://img.shields.io/github/issues/qikairo7/dsh-gemini-pool?color=ff80eb&labelColor=black&style=flat-square" alt="issues"></a>
<a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-white?labelColor=black&style=flat-square" alt="license"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/commits/master"><img src="https://img.shields.io/github/last-commit/qikairo7/dsh-gemini-pool?color=c4f042&labelColor=black&style=flat-square" alt="last commit"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/actions/workflows/check.yml"><img src="https://img.shields.io/github/actions/workflow/status/qikairo7/dsh-gemini-pool/check.yml?color=7ee787&labelColor=black&label=check&style=flat-square" alt="CI"></a>

[Issues](https://github.com/qikairo7/dsh-gemini-pool/issues) ·
[讨论区](https://github.com/qikairo7/dsh-gemini-pool/discussions) ·
[更新日志](./CHANGELOG.md) ·
[安全策略](./SECURITY.md) ·
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) ·
[上游项目](https://github.com/LiZhenNet/dsh-antigravity)

</div>

---

## ✨ 这是什么

[DeepSeek Harness（DSH）](https://github.com/deepseek-ai/deepseek-harness) 本身无法直连 Gemini。这个插件补上这条通路：通过 Google Antigravity / Cloud Code Assist 通道，把你已有的 Google 账号接进 DSH。不用另买 API key，也不额外计费。

能用哪些模型，取决于 Google 为你的账号返回的 tier 和模型目录。普通 Google 账号也能登录，能不能用、能用哪些，都由这份目录决定；多数普通账号只开放 Gemini 族，Claude 与 GPT-OSS 只在部分账号的目录里出现。模型以登录后的实时目录为准，插件不承诺某个账号一定有某个模型。

Gemini 适合编程场景：能看图，前端与 UI 代码生成质量不错，还能生图做界面素材。这些能力在 DSH 里按账号额度使用，额度规则与 Antigravity 客户端一致。

不止一个 Google 账号？全部加进来组成账号池：按剩余额度做前置加权轮询、429 无感切换、坏账号自动冷却与探活恢复。设置页可下拉查看每个账号的每周 / 5 小时额度，也可展开全部账号卡片对照。

<p align="center">
  <img src="./assets/images/screenshots/settings-1.png" alt="dsh-gemini-pool 设置页" width="78%">
</p>

## 🆚 为什么需要它

不装插件，Google 账号里的 Gemini 只能在 Google 自己的界面里用。装与不装，能做的事不一样：

| | 不装：只能在 Google 界面里用 | 装：接进 DSH |
|---|:---:|:---:|
| Gemini 多模态（看图） | ❌ 编程时用不上 | ✅ 对话里直接丢图 |
| 前端 / UI 代码生成 | ❌ 网页版没有工程上下文 | ✅ 直接读懂你的项目 |
| 生图做界面素材 | ⚠️ 来回切换复制 | ✅ `antigravity_image_generate` 自动出图入库 |
| 多账号额度 | 不支持 | ✅ 前置加权调度，429 无感切换 |
| 额度情况 | ❌ 黑盒 | ✅ 每账号实时额度条 |
| 坏账号 | ❌ 反复撞死号 | ✅ 自动禁用 + 探活复活 |

主模型本身没有视觉能力（纯文本模型）时，贴图会由池内 Gemini 自动转述成文字回喂主模型，默认开启，详见「👁 无视觉主模型的看图旁路」。

> 使用本插件前，请先阅读下方的「⚠️ 封号风险」。

## ⚠️ 封号风险，使用前必读

本插件是非官方第三方工具，通过复用 Antigravity 客户端身份访问 Google 接口。**Google 已官方确认：使用第三方工具访问 Antigravity 资源属于服务条款违规，并已实施过大规模封禁**（见 [gemini-cli 官方公告](https://github.com/google-gemini/gemini-cli/discussions/20632)，2026 年 2 月，付费用户亦被波及）。

**处罚机制**（Google 官方公布）：

- 首次违规 → 邮件通知 + 填表重新认证 → 1~2 天自动解封
- **第二次违规 → 永久封禁**
- 封禁范围：多数报告为 Antigravity / Gemini 通道被封（已购订阅额度一并作废）；**是否连坐整个 Google 账号（Gmail / Drive），Google 被社区两次追问均未正面回答**，请按最坏可能对待
- 执法为抽查式：大量第三方工具用户数月无事，但**没有人能保证下一个不是你**

**降低风险的三条建议**：

1. **用小号**：专门注册一个 Google 账号。不要用绑着重要资产的主力号。
2. **克制用量**：内置的指数退避与冷却机制能降低风险。不要刻意压测额度上限。
3. **做好通道随时失效的准备**：接口属于 Google，政策随时可能收紧。

使用本插件即表示你已理解并自愿接受上述风险。本项目与 Google 无任何关联。

## 💰 和 API 中转站有什么区别

也可以去中转站按 token 付费买 Gemini API，那是另一种取舍：

| | API 中转站 | dsh-gemini-pool |
|---|:---:|:---:|
| **钱** | 按 token 加价，站长赚差价 | 不额外买 token，用账号额度 |
| **模型真假** | ⚠️ 可能被悄悄降级，难察觉 | ✅ 直连官方端点，模型永远是真的 |
| **数据隐私** | ⚠️ 代码/对话/截图全部经过站长服务器 | ✅ 进程内直连 Google，不经过任何中间人 |
| **额度透明** | 只剩一个「站点余额」数字 | 每账号每周 / 5 小时实时进度条 |
| **跑路风险** | 站点跑路降质是常态，余额一夜清零 | 无第三方经手你的钱 |

中转站的真实优势只有一条：封号砸的是站长的号，你的账号干净。分界也简单：怕账号出事、用量小、只是试一下，选中转站；有可用的 Google 账号额度、重隐私、要真模型、长期用，选这里。

## 🚀 快速开始

**环境要求**：DSH `0.2.3-alpha.4`（`engines.dsh` 为 `^0.2.3-alpha.4`），Node.js `^24.22.3 || >=26.13.1`。运行 `dsh --version` 与 `node --version` 查看本机版本；完整范围见「🧩 兼容性与版本」。

不要求 Pro 订阅：普通 Google 账号就能登录。能否使用、能用哪些模型，由 Google 返回的 tier 与模型目录决定，见「🤖 模型族一览」。

**1. 安装插件**

```bash
dsh plugin --profile web add github:qikairo7/dsh-gemini-pool
```

**2. 登录 Google 账号**

打开 DSH 设置 → **Antigravity** → 点击「＋ 添加 Google 账号」完成授权。账号数量不限。

**3. 完成**

模型选择器里勾选要用的模型，开始对话。额度刷新、账号调度全部自动。

用的模型看不了图？也能贴图。图片会由池内 Gemini 自动转述给当前模型（默认开启，见「👁 无视觉主模型的看图旁路」）。

<details>
<summary><kbd>离线安装 / 手动安装</kbd></summary>

```bash
npm run pack:dist
# 包名带 package.json 里的当前版本号，按 dist/ 下实际生成的文件名安装
dsh plugin --profile web add ./dist/dsh-gemini-pool-*.tgz
```

若 DSH 版本不支持 `dsh plugin add`，手动复制包到 `$DSH_HOME/profiles/web/node_modules/`，并在 `cordis.patch.yml` 中添加：

```yaml
- insert:
    - id: dsh-gemini-pool
      name: dsh-gemini-pool
```

</details>

## 🧩 兼容性与版本

| 项目 | 要求 |
|---|---|
| DSH | `0.2.3-alpha.4` 已验证；`engines.dsh` 为 `^0.2.3-alpha.4` |
| Node.js | `^24.22.3 \|\| >=26.13.1`（`engines.node`）。CI 固定跑 `24.22.3` |
| agy（可选） | `>=1.5.19`，只在 `ANTIGRAVITY_BACKEND=agy` 或 `auto` 时使用 |
| 分发方式 | GitHub Release / `dsh plugin add github:...`；不依赖 npm registry |
| 当前版本 | 已发布 `v0.9.3`（见 [Release](https://github.com/qikairo7/dsh-gemini-pool/releases/tag/v0.9.3)）；本次 DSH 升级尚未发布，见 [更新日志](./CHANGELOG.md) 的 Unreleased |

agy 是可选依赖，只有选 `agy` 或 `auto` 模式时才需要，安装与切换见「🔀 运行后端」。

当前验证基线是 DSH `0.2.3-alpha.4`。Node 的范围读作：`^24.22.3` 覆盖 `24.22.3` 到 `24.x`，`25.x` 不在其中，`26.x` 从 `26.13.1` 起。`engines.dsh` 范围外的宿主不在支持范围。

从 `v0.9.x` 升级：先升级 DSH 到 `0.2.3-alpha.4`，重启后打开一次设置页刷新额度。账号的套餐标签改为按 Google 返回的 tier 显示，原来写死的 `PRO` 标签会消失；免费档账号显示 `Free`。

### 近期版本

#### 未发布：DSH 0.2.3-alpha.4 基线与普通账号适配

- devDependencies 中的 6 个 `@deepseek-ai/dsh-*` 包升到 `0.2.3-alpha.4`，`@deepseek-ai/cordis` 改为 `~4.2.0-alpha.3`，`engines.dsh` 收紧为 `^0.2.3-alpha.4`。
- `engines.node` 改为 `^24.22.3 || >=26.13.1`，CI 的 Node 从浮动的 `24` 固定为 `24.22.3`。
- 套餐标签按 tier 映射：`g1-pro-tier` 显示 Google AI Pro，`g1-ultra-tier` 显示 Google AI Ultra，`free-tier` 与 `legacy-tier` 显示 Free。未知 tier 显示 Google 返回的名称或 id，不再默认写 `PRO`。
- 无实时目录时的 fallback 收敛为 Gemini Flash / Flash-Lite 三个模型。
- 新增可选的 agy 后端，见「🔀 运行后端」。

#### v0.9.3：DSH 0.2.2-rc.5 兼容基线

- devDependencies 中的 5 个 `@deepseek-ai/dsh-*` 包升到 `0.2.2-rc.5`，并补上 rc.5 新增的 peer 依赖 `@deepseek-ai/dsh-error`。
- 当前验证版本、兼容性矩阵与视觉旁路说明同步为 `0.2.2-rc.5`。运行时代码未改动。

#### v0.9.2：gemini-4 可见性与 429 文案（#21）

- 默认 hub 版本 `2.9.1` → `3.0.0`：Google 按 User-Agent 里的 hub 版本做模型门限（≥ `2.99.0` 才返回 gemini-4 目录），升级后同账号即可看到 `gemini-4-argon` / `gemini-4-hydrogen`。
- 429 文案区分「额度耗尽」与「短窗限流」：`Resource has been exhausted (e.g. check quota)` 这类短窗限流不再误报为「Quota reached」，并尽量从错误体解析 `retryDelay` 给出重试时间。
- 多账号目录合并时，某账号缺失档位的填充默认值不再遮住另一账号真实存在的档位；错误诊断附带完整 runtime 候选链，消除「matched 与 runtimeModel 不一致」的误读。

#### v0.9.1：协议与调度加固

- `requestId` 改为 `agent-` 前缀；`sessionId` 按首条用户消息哈希为 Antigravity 风格；`User-Agent` 使用 `antigravity/hub/<version>`。
- 账号没有 Code Assist project 时自动走 `onboardUser` 创建。
- 按具体模型的 `remainingFraction` 调度，再回退账号组 5h/weekly。
- 隐藏 `gemini-2.5-pro` / `gemini-2.5-flash-thinking`；无实时目录时使用保守 fallback；被拒绝的 tier 缓存 24 小时。

#### v0.9.0：模型目录与账号池

- 模型目录按账号 `fetchAvailableModels` 实时生成，多账号取并集并做能力路由。
- 按 5h / weekly 额度做前置平滑加权轮询，不再等单账号撞 429。
- Gemini 4 Argon 等新模型按服务端返回自动折叠出现。
- 适配 DSH 0.2.2-rc.1 的图片预算 offload、tier entitlement 与 Cordis 4.1 事件语义。

## 🧱 网络环境（需要代理时）

插件自身不含任何代理代码：所有 Google 请求都是进程内 `fetch`，用宿主装好的全局 HTTP 通路。宿主**只在启动时**从 harness home 的 `.env` 读取 `HTTP_PROXY` / `HTTPS_PROXY` / `ALL_PROXY` / `NO_PROXY`（这几个名字写在其它任何位置的 `.env` 里会被宿主直接拒绝），并据此为插件装好代理。

> ⚠️「浏览器授权成功，但 DSH 里始终没有账号 / 刷新数据报无法获取」最常见的原因就是：代理文件放错了 home。

| 你用的是 | 代理文件写在这里 |
| --- | --- |
| CLI（`dsh ...`） | `~/.dsh/.env` |
| **DSH Desktop** | Windows：`%APPDATA%\dsh-desktop\harness\.env`<br>macOS：`~/Library/Application Support/dsh-desktop/harness/.env` |

**桌面版有自己的 harness home，不是 `~/.dsh`**；只放 `~/.dsh/.env` 在桌面版上不会生效。（顺带：桌面版的 `$DSH_HOME` 就是上表那一格，账号文件在 `<该目录>\storages\antigravity-pool-accounts.json`。）

内容三行即可，端口按自己的代理改：

```bash
HTTP_PROXY=http://127.0.0.1:7897
HTTPS_PROXY=http://127.0.0.1:7897
```

- **写完后必须完全退出并重启 DSH**：代理只在启动时读一次，刷新页面没用。
- 回环地址（设置页 GUI、OAuth 回调用的本地端口）由宿主自动绕过，不需要写 `NO_PROXY`。
- 自检：登录或额度刷新失败时，如果报错里是 `UND_ERR_CONNECT_TIMEOUT` 或 `fetch failed`，基本可以断定这条路没走代理。把 `https://oauth2.googleapis.com/token` 直连与走代理各请求一次即可确认（走通会返回 `400`，因为没带请求体）。
- 不需要、也不建议给插件加代理代码：宿主 Node 里 `import('undici')` 不可用，而进程内 `fetch` 会自动跟随宿主装的代理。

## 🔧 环境变量覆盖

插件的环境变量支持两种前缀：`ANTIGRAVITY_*` 与 `NOAGY_*`（同名时 `ANTIGRAVITY_*` 优先）。写在宿主 harness home 的 `.env` 里即可，改完需重启 DSH。

| 变量 | 默认值 | 作用 |
|---|---|---|
| `ANTIGRAVITY_VERSION` | `3.0.0` | 请求 User-Agent 里的 hub 版本（`antigravity/hub/<version>`）。Google 以 `2.99.0` 为门限决定 `fetchAvailableModels` 是否返回 gemini-4 目录（见 #21 实测矩阵），**没有特殊原因不要降到 2.99.0 以下** |
| `ANTIGRAVITY_USER_AGENT` | `antigravity/hub/<版本> <os>/<arch>` | 整串覆盖 User-Agent（连同版本号） |
| `ANTIGRAVITY_BACKEND` | `direct` | 运行后端：`direct` / `auto` / `agy`，见「🔀 运行后端」 |

## 🔀 运行后端

插件有直连与 agy 两条请求通道，用 `ANTIGRAVITY_BACKEND` 选。默认走直连，不装 agy 也能用；`auto` 按请求自动二选一。

| 取值 | 行为 |
|---|---|
| `direct` | 插件在进程内直连 Google 端点，用现有 OAuth 账号池。默认值 |
| `auto` | 无工具调用时优先用 agy，带工具时回落直连 |
| `agy` | 全部请求交给本机的 Antigravity CLI（`agy`） |

`agy` 需要用本机已安装的 `agy`，版本不低于 `1.5.19`。`direct` 模式完全不受 `agy` 影响：没装 `agy` 时选 `direct` 一切照旧。选了 `agy` 或 `auto` 又没装 `agy`，插件会提示安装或升级 `agy`。

第一版 agy 后端支持文本对话、图片输入、模型列表和 usage 查询。它在隔离临时工作区运行，不读取项目文件，也不支持把 DSH 的工具回传给模型：

- `agy` 模式下请求里带工具，直接返回 `AGY_TOOLS_UNSUPPORTED`。
- `auto` 模式下只有无工具调用的请求走 agy，其余回落直连。

直连仍用现有 OAuth 账号池。agy 后端会为每个账号建一个隔离的 home 目录并写入 agy 的 token 文件，账号之间互不干扰，也不新增运行时依赖。agy 刷新后的 token 会同步回账号池，切回 `direct` 不会丢掉登录。

vendor 的 agy 源码来自 `magpie-community/plugins` 的 `packages/agy-cli`，固定 commit `86298250f10ea6aacd92704399b4b69eac5500d5`，MIT 许可。版权与复制的文件清单见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

排障按这三步：

1. 运行 `agy --version`。命令不存在说明没装；版本低于 `1.5.19` 就先 `agy update`。
2. 报 `AGY_TOOLS_UNSUPPORTED` 说明当前请求带工具。换 `auto` 让它回落直连，或改回 `direct`。
3. 登录或额度异常时先切回 `direct`，用 `/antigravity-doctor` 走原有诊断路径，确认问题出在直连还是 agy 这一层。

## 💧 账号池与调度

三种调度策略，设置页一键切换：

- **智能均衡（推荐）** — 按各账号剩余额度做平滑加权轮询，请求在撞 429 之前就分散到多个账号；额度见底的账号自动降权
- **主备切换** — 固定主账号，额度耗尽自动切备用
- **手动指定** — 锁定单一账号，用于调试或专跑

设置页账号列表支持下拉选择单个账号查看额度、重置时间与在线状态；多账号时默认展示全部卡片。账号的套餐标签按 Google 返回的 tier 显示：`g1-pro-tier` 为 Google AI Pro，`g1-ultra-tier` 为 Google AI Ultra，`free-tier` 与 `legacy-tier` 为 Free；未知 tier 显示返回的名称或 id。模型目录按账号实际返回的 `fetchAvailableModels` 取并集：某账号没有的模型不会出现在选择器里，也不会被调度到该账号。

日常操作走对话命令：

| 命令 | 作用 |
|---|---|
| `/antigravity-login` | 登录 Google 账号 |
| `/antigravity-quota` | 查询各账号额度 |
| `/antigravity-doctor` | 自检诊断（视觉旁路排障见下文） |
| `/antigravity-logout` | 登出并移除账号凭证 |

凭证存储在 `$DSH_HOME/storages/antigravity-pool-accounts.json`（桌面版为 `%APPDATA%\dsh-desktop\harness\storages\...`），包含 access 与 refresh token，请妥善保管。旧版单账号凭证升级时自动迁移，无需重新登录。

## 🧊 冷却与自愈

账号遇到 429 后自动进入指数退避冷却。连续失败达到阈值时，插件禁用该账号并转入后台探活。额度恢复后账号自动回归，全程无需人工干预。

| 参数 | 默认值 | 说明 |
|---|---|---|
| `cooldownMs` | 1 分钟 | 首次冷却时长，之后逐次翻倍 |
| `cooldownMaxMs` | 1 小时 | 冷却时长上限 |
| `disableThreshold` | 5 次 | 连续失败达到即禁用该账号 |
| `probeIntervalMs` | 5 分钟 | 后台探活间隔，恢复即自动启用 |

被禁用的账号在设置页显示红色标签，可点「重新启用」一键恢复。以上参数均可在设置页「冷却与恢复」折叠区调整。

## 👁 无视觉主模型的看图旁路

主模型不支持看图时（如纯文本模型），贴图由池内 Gemini 代看后以文字回喂，分两条路：

- **自动转述（主路径，无感）**：贴图后，插件把发往模型的请求里的图片替换为池内 Gemini 的文字转述。主模型直接读到文字描述，无需任何操作。同一张图只转述一次（进程内缓存）；会话历史里反复出现的图不重复消耗额度。转述附带原始图片哈希。转述失败时自动退回宿主占位路径，不阻塞对话。
- **`antigravity_read_image` 工具（备用路径）**：想对某张图细看时，主模型可显式调用（参数为转述文本里的哈希前缀，也接受工作区内本地路径 / data: URL / http(s) 公网图片链接），实时重新转述。

- **数据流向**：图片会经池内 Google 账号处理，与对话 / 生图同池同额度。
- **默认开启**。关闭方式任选其一：
  - 设置环境变量 `ANTIGRAVITY_VISION_ENABLED=false`
  - 在设置页「视觉旁路」卡片一键关闭
  - 经 `/antigravity/api/config` 在 accounts.json 里配置 `visionEnabled: false`

  开关同时控制贴图准入与自动转述；关闭后，贴图行为恢复宿主原样。`visionModel` 指定代看模型；留空则自动挑选，设置页卡片可直接选择。
- **已知依赖**：自动转述依赖宿主 `agent/pre-step` 事件、贴图准入依赖 `resolveModelInfo` 行为，宿主大版本升级后若贴图行为异常，需重审本节（当前在 DSH 0.2.3-alpha.4 验证）。
- **排障**：贴图后模型仍收到占位文本时，先运行 `/antigravity-doctor`，查看 `visionBridge` / `visionShim` 两行。两行显示 `registered` + `installed` 即为正常。服务端日志里，`[Antigravity Pool Vision]` 前缀的行记录桥的每一步判定（请求进入、模型判定、改写结果或放行原因）。贴图后一条前缀行都没有，说明事件没有到达桥。

## 🤖 模型族一览

设置页勾选即用，已勾选的模型自动置顶，每个模型实时显示池内最高可用额度。

<p align="center">
  <img src="./assets/images/screenshots/settings-2.png" alt="调度策略与模型选择器" width="45%">
  <img src="./assets/images/screenshots/settings-3.png" alt="默认生图配置" width="45%">
</p>

| 模型 | 额度池 |
|---|---|
| Gemini 4 Argon · Gemini 3.8 / 3.7 / 3.6 / 3.5 Flash | Gemini |
| Gemini 3.5 Flash Lite · Gemini 3.1 Flash Lite | Gemini |
| Gemini 3.1 Pro · Gemini 3.1 Flash Image（生图） | Gemini |
| Gemini 3 Flash · Gemini 2.5 Flash | Gemini |
| Claude Opus 4.6 · Claude Sonnet 4.6 · GPT-OSS 120B | Claude & GPT |

以上是服务端曾返回过的模型族，实际可选列表以你的账号实时返回为准：插件只展示 `fetchAvailableModels` 里存在且未 `disabled` 的模型，并按思考档位（low / medium / high）折叠为每个模型族一个条目。多账号启用不同模型时取并集，请求只会调度到确实拥有该模型的账号。

普通 Google 账号通常只拿到 Gemini 族的模型。Claude 与 GPT-OSS 那一行属于另一额度池，只在部分账号的目录里出现，不保证可用。没登录、或实时目录读不出来时，插件用三个 Gemini 模型兜底：`gemini-3-flash`、`gemini-3.1-flash-lite`、`gemini-2.5-flash`。

同一额度池内共享每周与 5 小时额度；额度按 token 成本比例消耗，越重的模型消耗越快。

## 🧭 架构

```mermaid
flowchart LR
  subgraph HOST["DSH 宿主"]
    PRE["agent/pre-step<br/>消息与贴图"]
    LLM["llm/stream<br/>模型请求流"]
    SEL["模型选择器 / 设置页"]
  end
  subgraph PLUGIN["dsh-gemini-pool"]
    CORE["插件主体<br/>命令与 API 路由"]
    CATALOG["模型目录<br/>实时 fetchAvailableModels<br/>族折叠 · 多账号并集"]
    POOL["账号池管理<br/>加权调度 · 冷却 · 探活"]
    VB["视觉旁路桥<br/>图片转文字"]
    TOOLS["工具集<br/>read_image · image_generate"]
  end
  STORE[("凭证存储<br/>antigravity-pool-accounts.json")]
  GOOGLE["Google Antigravity API"]

  SEL --> CORE
  CORE --> CATALOG --> POOL
  PRE --> VB --> POOL
  LLM --> POOL
  TOOLS --> POOL
  POOL --> GOOGLE
  POOL --> STORE
```

请求经宿主进入插件：`agent/pre-step` 的视觉旁路桥先把无视觉模型收到的图片改写为池内 Gemini 的文字转述；模型目录按账号实时 `fetchAvailableModels` 生成并折叠思考档位；账号池按剩余额度做加权调度、处理 429 冷却与探活。默认的 `direct` 后端在进程内直达 Google 官方端点；换成 `agy` 后端时，这一跳改为调用本机 `agy`。

<p align="center">
  <img src="./assets/images/panel.gif" alt="请求流动态演示（动画数字为示意）" width="72%">
</p>

## 🤝 贡献

欢迎 [Issue](https://github.com/qikairo7/dsh-gemini-pool/issues) 与 [PR](https://github.com/qikairo7/dsh-gemini-pool/pulls)，用法与想法也可以到 [讨论区](https://github.com/qikairo7/dsh-gemini-pool/discussions) 交流。提交前请先跑通本地检查：

```bash
npm install    # 安装依赖
npm run check  # 语法检查 + 测试
```

## 📄 许可证与致谢

本项目基于 [MIT License](./LICENSE) 授权。

`vendor/agy-cli/` 下的第三方源码来自 `magpie-community/plugins` 的 `packages/agy-cli`，固定 commit `86298250f10ea6aacd92704399b4b69eac5500d5`，同样为 MIT 许可，版权归 DylanLIiii、gitxm、yce。`vendor/agy-cli/platform.mjs` 的 cmd.exe 转义算法改编自 node-cross-spawn，版权归 2018 Made With MOXY Lda，MIT 许可。

来源、许可与逐文件清单见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)，上游许可全文见 [vendor/agy-cli/LICENSE](./vendor/agy-cli/LICENSE)。

基于 [@LiZhenNet](https://github.com/LiZhenNet) 的 [dsh-antigravity](https://github.com/LiZhenNet/dsh-antigravity) 构建，感谢 [@Lukeknow0](https://github.com/Lukeknow0)、[@miuzel](https://github.com/miuzel)、[@grloper](https://github.com/grloper)、[@sereineele](https://github.com/sereineele) 的社区贡献。
