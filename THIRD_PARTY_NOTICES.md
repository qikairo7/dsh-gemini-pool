# 第三方声明

本仓（`dsh-gemini-pool`）在 `vendor/agy-cli/` 下复用了一份第三方源码。本文说明来源、许可、版权归属和实际复制的文件。

## agy-cli

| 项目 | 取值 |
|---|---|
| 来源仓库 | `https://github.com/magpie-community/plugins` |
| 来源目录 | `packages/agy-cli` |
| 固定 commit | `86298250f10ea6aacd92704399b4b69eac5500d5` |
| 上游包名 | `@magpie-community/opencode-agy-cli-auth` |
| 上游版本 | `0.1.224` |
| 许可 | MIT |
| 本仓位置 | `vendor/agy-cli/` |

dsh-gemini-pool 复用这份源码，把本机的 Antigravity CLI（`agy`）接到本插件里。文件逐字节来自上述 commit，未做适配改动。

上游版权声明原样保留在 `vendor/agy-cli/LICENSE`：

```
Copyright (c) 2026 DylanLIiii
Copyright (c) 2026 gitxm
Copyright (c) 2026 yce
```

上游的 `NOTICE.md` 一并保留在 `vendor/agy-cli/NOTICE.md`。该文件记录了更早的来源基线：`DylanLIiii/opencode-antigravity-bridge` 和 `gitxm/yce-magpie-agy`，以及各次并入的修复编号。

本仓与 DylanLIiii、gitxm、yce、Magpie、OpenCode 均无隶属关系，也未获其背书。

## 本仓对上游文件的改动与改编

只有一个 vendor 文件被改过：`vendor/agy-cli/README.md` 顶部加了一段来源说明。其余 34 个文件与上游 commit 逐字节一致。

`lib/agy-backend.mjs` 的 `AcpConnection` 改编自上游 `index.mjs` 的同类实现，只把协议错误处理换成关闭连接；该文件其余部分是本仓另写的 DSH 适配层，不属于逐字节复制。

`README.en.md` 未加说明，保持上游原文。

## node-cross-spawn

`vendor/agy-cli/platform.mjs` 的 cmd.exe 转义算法改编自 node-cross-spawn 的 `lib/util/escape.js`。

| 项目 | 取值 |
|---|---|
| 来源 | `https://github.com/moxystudio/node-cross-spawn`（`lib/util/escape.js`） |
| 版权 | Copyright (c) 2018 Made With MOXY Lda |
| 许可 | MIT |

版权行和 MIT 许可正文原样保留在 `vendor/agy-cli/platform.mjs` 第 42 行起的注释里。

## 上游文件头里点名的其他来源

下列来源只在源码注释中声明，没有独立的许可文件随包发布。注释原文未改，保留在对应文件里。

| 文件 | 位置 | 来源 |
|---|---|---|
| `vendor/agy-cli/step-usage.mjs` | 第 10 行 | `lili-luo/dsh-plugin-bundle`（`dsh-llm-antigravity-acp`，MIT）：Protobuf 布局 |
| `vendor/agy-cli/step-usage.mjs` | 第 12 行 | `DylanLIiii/opencode-antigravity-bridge`（MIT）：SQLite 读取 |
| `vendor/agy-cli/tool-schema.mjs` | 第 11 行 | `DylanLIiii/opencode-antigravity-bridge`（MIT）：`$ref`/`allOf`/`const` 展开 |
| `vendor/agy-cli/index.mjs` | 第 290 至 291 行 | `lili-luo/dsh-plugin-bundle`（`dsh-llm-antigravity-acp`，MIT）：措辞观察 |
| `vendor/agy-cli/cloak.mjs` | 第 1 至 13 行 | 同一上游仓库的 `packages/antigravity/index.mjs`（0.1.18 及以前）：system prompt 改写表 |

## 实际复制的文件

共 35 个文件。上游 commit 里的原始大小合计 1,140,816 字节；本目录在磁盘上合计 1,141,570 字节，差额 754 字节是 `README.md` 顶部的来源说明。全部位于 `vendor/agy-cli/`。

| 文件 | 字节 |
|---|---:|
| `account.mjs` | 3,131 |
| `agent-summary.mjs` | 13,513 |
| `agy-version.mjs` | 2,146 |
| `array-items.mjs` | 7,859 |
| `cloak.mjs` | 21,869 |
| `default-agent.mjs` | 6,609 |
| `documents.mjs` | 3,878 |
| `gateway-free.mjs` | 8,021 |
| `history-gc.mjs` | 10,912 |
| `hosted-search.mjs` | 32,815 |
| `image.mjs` | 25,590 |
| `import.mjs` | 4,882 |
| `index.mjs` | 615,836 |
| `install.mjs` | 18,754 |
| `LICENSE` | 1,115 |
| `login.mjs` | 5,345 |
| `mcp-server.mjs` | 10,899 |
| `model-ids.mjs` | 5,483 |
| `NOTICE.md` | 8,480 |
| `oneshot-acp.mjs` | 19,949 |
| `opencode.mjs` | 222 |
| `opencode2.mjs` | 26,221 |
| `package.json` | 1,500 |
| `platform.mjs` | 7,814 |
| `proc.mjs` | 1,875 |
| `re2-pattern.mjs` | 22,825 |
| `README.en.md` | 50,833 |
| `README.md` | 50,748（原 49,994，追加来源说明） |
| `signin.mjs` | 23,254 |
| `spilled.mjs` | 19,892 |
| `step-usage.mjs` | 12,284 |
| `tool-budget.mjs` | 6,872 |
| `tool-gate.mjs` | 5,419 |
| `tool-schema.mjs` | 26,813 |
| `usage.mjs` | 57,912 |

没有复制上游的测试文件和 `test/` 目录：`agy-cli.test.mjs`、`cloak.test.mjs`、`install.test.mjs`、`old-agy.test.mjs` 以及 `test/`。

## 上游标识保持不动

`AGY_BRIDGE_*` 环境变量名、`magpie-agy-bridge/` 状态目录名、`[agy-bridge]` 日志前缀都是上游的兼容标识，本仓不改名。上游的已有状态文件靠这些名字继续生效。

## 许可全文

MIT 许可全文见 `vendor/agy-cli/LICENSE`。原文未改。
