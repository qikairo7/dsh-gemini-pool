<div align="center">

# dsh-gemini-pool

**Bring your Google accounts into DSH as a schedulable Gemini model pool**

**English** · [简体中文](./README.md)

<a href="https://github.com/qikairo7/dsh-gemini-pool/releases"><img src="https://img.shields.io/github/v/release/qikairo7/dsh-gemini-pool?color=369eff&labelColor=black&logo=github&style=flat-square" alt="release"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/stargazers"><img src="https://img.shields.io/github/stars/qikairo7/dsh-gemini-pool?color=ffcb47&labelColor=black&style=flat-square" alt="stars"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/issues"><img src="https://img.shields.io/github/issues/qikairo7/dsh-gemini-pool?color=ff80eb&labelColor=black&style=flat-square" alt="issues"></a>
<a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-white?labelColor=black&style=flat-square" alt="license"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/commits/master"><img src="https://img.shields.io/github/last-commit/qikairo7/dsh-gemini-pool?color=c4f042&labelColor=black&style=flat-square" alt="last commit"></a>
<a href="https://github.com/qikairo7/dsh-gemini-pool/actions/workflows/check.yml"><img src="https://img.shields.io/github/actions/workflow/status/qikairo7/dsh-gemini-pool/check.yml?color=7ee787&labelColor=black&label=check&style=flat-square" alt="CI"></a>

[Issues](https://github.com/qikairo7/dsh-gemini-pool/issues) ·
[Discussions](https://github.com/qikairo7/dsh-gemini-pool/discussions) ·
[Changelog](./CHANGELOG.md) ·
[Security](./SECURITY.md) ·
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) ·
[Upstream](https://github.com/LiZhenNet/dsh-antigravity)

</div>

---

## ✨ What is this

[DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) cannot reach Gemini on its own. This plugin bridges the gap: through the Google Antigravity / Cloud Code Assist channel, it connects the Google accounts you already have to DSH. No extra API key, no separate bill.

Which models you get depends on the tier and the model catalog Google returns for your account. A plain Google account can sign in, but what it can use depends on the tier and catalog Google returns. Most plain accounts only see the Gemini families, and Claude and GPT-OSS appear only in some accounts' catalogs. The live catalog after sign-in is the source of truth, and the plugin does not promise any specific model for any account.

Gemini suits coding work: it reads images, writes decent frontend and UI code, and generates images for interface assets. Inside DSH these abilities run against your account quota, under the same quota rules as the Antigravity client.

Have more than one Google account? Add them all to a pool: proactive weighted round-robin by remaining quota, seamless failover on 429, and failing accounts cool down and recover by themselves. Settings has a dropdown to inspect each account's weekly / 5-hour quota, or show every account card side by side.

<p align="center">
  <img src="./assets/images/screenshots/settings-1.png" alt="dsh-gemini-pool settings page" width="78%">
</p>

## 🆚 Why you need it

Without the plugin, the Gemini models in your Google account are only reachable through Google's own interfaces. Installing it changes that:

| | Without: Google interfaces only | With: inside DSH |
|---|:---:|:---:|
| Gemini multimodal (vision) | ❌ unavailable while coding | ✅ drop images into the chat |
| Frontend / UI codegen | ❌ no project context in web | ✅ reads your actual codebase |
| Image gen for UI assets | ⚠️ manual copy-paste | ✅ `antigravity_image_generate` auto-saves |
| Multi-account quota | n/a | ✅ proactive weighted scheduling, seamless 429 failover |
| Quota visibility | ❌ black box | ✅ live per-account bars |
| Unhealthy accounts | ❌ keep hitting dead ones | ✅ auto-disable + probe + revive |

When the main model itself has no vision (text-only), pasted images are automatically described in text by a Gemini model from the pool and fed back to the main model. On by default, see "👁 Vision bypass for text-only main models".

> Read "⚠️ Account Ban Risk" below before installing.

## ⚠️ Account Ban Risk: Read Before Installing

This is an unofficial third-party tool. It reaches Google endpoints by reusing the Antigravity client identity. **Google has officially confirmed that using third-party tools to access Antigravity resources violates the Terms of Service, and has carried out mass bans** (see the [official gemini-cli announcement](https://github.com/google-gemini/gemini-cli/discussions/20632), Feb 2026, paid subscribers were affected too).

**Enforcement mechanism** (as published by Google):

- First violation → email notice + recertification form → automatic reinstatement in 1–2 days
- **Second violation → permanent ban**
- Scope: most reports involve the Antigravity / Gemini channel being blocked, and paid quota is forfeited with it; **the community has asked Google twice whether a ban also hits the whole Google account (Gmail / Drive), and Google has never answered directly**, so assume the worst
- Enforcement is sampling-based: many third-party users run for months untouched, but **nobody can promise you are not next**

**Three ways to reduce risk**:

1. **Use a throwaway account**: register a separate Google account, never the main one holding your real assets
2. **Keep usage moderate**: the built-in exponential backoff and cooldown help, but do not deliberately push quota limits
3. **Assume the channel can break at any time**: the endpoints belong to Google and policy may tighten

Using this plugin means you understand and accept these risks. This project is not affiliated with Google.

## 💰 How is this different from API relays

You can also pay a relay for Gemini API access by the token. That is a different trade:

| | API relay / reseller | dsh-gemini-pool |
|---|:---:|:---:|
| **Cost** | pay-per-token with a markup | no tokens bought, runs on account quota |
| **Model authenticity** | ⚠️ may be silently downgraded | ✅ direct to official endpoints |
| **Privacy** | ⚠️ your code/chats/images pass through the operator's server | ✅ in-process straight to Google, no middleman |
| **Quota visibility** | a single opaque "site balance" | live weekly / 5h bars per account |
| **Exit risk** | relays vanish or degrade, balance gone overnight | no third party touches your money |

The relay has one real advantage: bans hit the operator's accounts, not yours. The line is simple. Use a relay if account safety comes first, if you use little, or if you are only trying things out. Use this plugin if you have usable Google account quota, care about privacy, want the real models, and plan to stay.

## 🚀 Quick Start

**Requirements**: DSH `0.2.3-alpha.4` (`engines.dsh` is `^0.2.3-alpha.4`) and Node.js `^24.22.3 || >=26.13.1`. Run `dsh --version` and `node --version` to check yours; see "🧩 Compatibility & versions" for the full range.

No Pro subscription is required. A plain Google account can sign in. Whether it can be used, and which models it gets, depend on the tier and catalog Google returns; see "🤖 Model families".

**1. Install the plugin**

```bash
dsh plugin --profile web add github:qikairo7/dsh-gemini-pool
```

**2. Sign in with Google**

Open DSH Settings → **Antigravity** → click "＋ Add Google Account" and authorize. Add as many as you like.

**3. Done**

Tick the models you want in the model selector and start chatting. Quota refresh and scheduling are automatic.

Your model can't see images? Paste anyway. A pool Gemini describes them to it automatically (on by default, see "👁 Vision bypass for text-only main models").

<details>
<summary><kbd>Offline / manual install</kbd></summary>

```bash
npm run pack:dist
# the package name carries the current version from package.json; install the file actually generated under dist/
dsh plugin --profile web add ./dist/dsh-gemini-pool-*.tgz
```

If your DSH does not support `dsh plugin add`, copy the package into `$DSH_HOME/profiles/web/node_modules/` and add to `cordis.patch.yml`:

```yaml
- insert:
    - id: dsh-gemini-pool
      name: dsh-gemini-pool
```

</details>

## 🧩 Compatibility & versions

| Item | Requirement |
|---|---|
| DSH | `^0.2.3-alpha.4` in `engines.dsh`; verified against `0.2.3-alpha.4` |
| Node.js | `^24.22.3 \|\| >=26.13.1` in `engines.node`; CI runs `24.22.3` |
| agy (optional) | `>=1.5.19`, needed only for `ANTIGRAVITY_BACKEND=agy` or `auto` |
| Distribution | GitHub Release / `dsh plugin add github:...`; no npm registry dependency |
| Current version | `v0.9.3` released ([Release](https://github.com/qikairo7/dsh-gemini-pool/releases/tag/v0.9.3)); this DSH upgrade is not released yet, see [changelog](./CHANGELOG.md) under Unreleased |

agy is an optional dependency. You need it only in `agy` or `auto` mode; installation and switching live in "🔀 Runtime backend".

The verified baseline is DSH `0.2.3-alpha.4`. Read the Node range as: `^24.22.3` covers `24.22.3` up to `24.x`, `25.x` is excluded, and `26.x` starts at `26.13.1`. A host outside `engines.dsh` is not supported.

Upgrading from `v0.9.x`: upgrade DSH to `0.2.3-alpha.4`, restart, then open Settings once to refresh quota. Account plan labels now follow the tier Google returns, so the old hard-coded `PRO` tag is gone; a free-tier account shows `Free`.

### Recent versions

#### Unreleased: DSH 0.2.3-alpha.4 baseline and plain-account support

- Bump the six `@deepseek-ai/dsh-*` devDependencies to `0.2.3-alpha.4`, move `@deepseek-ai/cordis` to `~4.2.0-alpha.3`, and tighten `engines.dsh` to `^0.2.3-alpha.4`.
- `engines.node` is now `^24.22.3 || >=26.13.1`, and CI pins Node at `24.22.3` instead of the floating `24`.
- Plan labels map from the tier: `g1-pro-tier` shows Google AI Pro, `g1-ultra-tier` shows Google AI Ultra, and `free-tier` plus `legacy-tier` show Free. An unknown tier shows the name or id Google returns, never a default `PRO`.
- The fallback for a missing live catalog is now three Gemini Flash / Flash-Lite models.
- New optional agy backend, see "🔀 Runtime backend".

#### v0.9.3: DSH 0.2.2-rc.5 baseline

- Bump the five `@deepseek-ai/dsh-*` devDependencies to `0.2.2-rc.5` and add the new peer `@deepseek-ai/dsh-error`.
- Requirements, the compatibility table, and the vision section now name `0.2.2-rc.5` as the verified baseline. Runtime code is unchanged.

#### v0.9.2: gemini-4 visibility and 429 wording (#21)

- Default hub version `2.9.1` → `3.0.0`: Google gates the catalog behind the hub version in the User-Agent (`>= 2.99.0` unlocks the gemini-4 families), so `gemini-4-argon` / `gemini-4-hydrogen` now appear for the same account.
- The 429 message now distinguishes a spent quota from a short-window rate limit: bodies like `Resource has been exhausted (e.g. check quota)` are no longer reported as "Quota reached", and `retryDelay` from the error body is surfaced as the retry time.
- Multi-account catalog merging no longer lets one account's filled-in default effort shadow another account's real variant; request errors carry the full runtime candidate chain, removing the matched-vs-runtimeModel misread.

#### v0.9.1: protocol and scheduling hardening

- `agent-` prefixed `requestId`; first-user-message hashed `sessionId`; `antigravity/hub/<version>` `User-Agent`.
- Accounts without a Code Assist project are created through `onboardUser`.
- Scheduling prefers the exact model's `remainingFraction`, then the account's 5h/weekly group.
- Hide `gemini-2.5-pro` / `gemini-2.5-flash-thinking`; conservative fallback when no live list exists; refused tiers cached for 24 hours.

#### v0.9.0: model catalog and account pool

- Live per-account `fetchAvailableModels` catalog; multi-account union with capability routing.
- Proactive smooth weighted round-robin by 5h / weekly quota instead of waiting for a single account to hit 429.
- Gemini 4 Argon and future families folded from the live list.
- DSH 0.2.2-rc.1 image-budget offload, tier entitlement, and Cordis 4.1 event semantics.

## 🧱 Network environment (behind a proxy)

The plugin contains no proxy code of its own: every Google request is an in-process `fetch` that uses the host's global HTTP path. The host reads `HTTP_PROXY` / `HTTPS_PROXY` / `ALL_PROXY` / `NO_PROXY` **only from the harness home's `.env`, and only once at startup** (the same names in any other `.env` are refused), then installs the proxy for the plugin from there.

> ⚠️ This is the most common cause of "the browser authorized successfully, but DSH never gets the account / refreshing data fails": the proxy file was placed in the wrong home.

| You run | Put the proxy in |
| --- | --- |
| CLI (`dsh ...`) | `~/.dsh/.env` |
| **DSH Desktop** | Windows: `%APPDATA%\dsh-desktop\harness\.env`<br>macOS: `~/Library/Application Support/dsh-desktop/harness/.env` |

**DSH Desktop has its own harness home, not `~/.dsh`**; an `~/.dsh/.env` alone has no effect there. For the same reason, the desktop account file lives at `<that folder>\storages\antigravity-pool-accounts.json`.

Three lines are enough. Change the port to match your proxy:

```bash
HTTP_PROXY=http://127.0.0.1:7897
HTTPS_PROXY=http://127.0.0.1:7897
```

- **Fully quit and restart DSH afterwards**. The proxy is read once at startup, and reloading the page does nothing.
- Loopback (the settings GUI and the OAuth callback's local port) is bypassed by the host automatically; `NO_PROXY` is unnecessary.
- Self-check: if login or quota refresh fails with `UND_ERR_CONNECT_TIMEOUT` or `fetch failed`, this path is almost certainly not proxied. Request `https://oauth2.googleapis.com/token` both directly and through the proxy to confirm (a proxied reach returns `400`, since the request body is missing).
- Do not add proxy code to the plugin: `import('undici')` is unavailable in the host's Node, and an in-process `fetch` follows the host's proxy automatically.

## 🔧 Environment variable overrides

The plugin accepts both `ANTIGRAVITY_*` and `NOAGY_*` prefixes (`ANTIGRAVITY_*` wins on a name clash). Put them in the harness home's `.env` and restart DSH after editing.

| Variable | Default | Effect |
|---|---|---|
| `ANTIGRAVITY_VERSION` | `3.0.0` | Hub version in the request User-Agent (`antigravity/hub/<version>`). Google gates `fetchAvailableModels` at `2.99.0` before the gemini-4 catalog is returned (see the #21 matrix). **Do not lower it below 2.99.0** without a specific reason |
| `ANTIGRAVITY_USER_AGENT` | `antigravity/hub/<version> <os>/<arch>` | Overrides the whole User-Agent string (version included) |
| `ANTIGRAVITY_BACKEND` | `direct` | Runtime backend: `direct`, `auto`, or `agy`. See "🔀 Runtime backend" |

## 🔀 Runtime backend

The plugin has two request paths, direct and agy, selected by `ANTIGRAVITY_BACKEND`. The default is direct, which works without agy; `auto` picks one per request.

| Value | Behavior |
|---|---|
| `direct` | The plugin calls Google endpoints in-process and uses the existing OAuth account pool. This is the default |
| `auto` | Uses agy when the request carries no tools, and falls back to direct when it does |
| `agy` | Sends every request to the local Antigravity CLI (`agy`) |

`agy` mode needs `agy` installed on the machine, version `1.5.19` or newer. `direct` mode is unaffected by agy: with no agy installed, `direct` behaves exactly as before. If you select `agy` or `auto` without a usable agy, the plugin tells you to install or upgrade it.

The first agy backend supports text chat, image input, model listing, and usage queries. It runs in an isolated temporary workspace, cannot read project files, and cannot pass DSH tools to the model:

- In `agy` mode, a request that carries tools returns `AGY_TOOLS_UNSUPPORTED`.
- In `auto` mode, only requests without tool calls use agy; the rest fall back to direct.

Direct mode keeps using the existing OAuth account pool. The agy backend creates an isolated home directory per account and writes that account's agy token file there, so accounts stay separate and no new runtime dependency is added. Refreshed agy tokens sync back to the account pool, so switching back to `direct` keeps you signed in.

The vendored agy source comes from `magpie-community/plugins`, directory `packages/agy-cli`, pinned at commit `86298250f10ea6aacd92704399b4b69eac5500d5`, under MIT. Copyright and the list of copied files are in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

Troubleshooting takes three steps:

1. Run `agy --version`. A missing command means agy is not installed; a version below `1.5.19` needs `agy update` first.
2. `AGY_TOOLS_UNSUPPORTED` means the request carries tools. Switch to `auto` so it falls back to direct, or go back to `direct`.
3. If sign-in or quota looks wrong, switch to `direct` first and run `/antigravity-doctor` on the existing path. That tells you whether the fault is in direct or in the agy layer.

## 💧 Account Pool & Scheduling

Three strategies, one click to switch in Settings:

- **Smart balancing (recommended)**: smooth weighted round-robin by remaining quota, so requests spread before any account hits 429; drained accounts lose weight automatically
- **Primary & backup**: fixed primary account, automatic switch when its quota runs out
- **Manual**: lock to one account for debugging or dedicated runs

The account list has a dropdown to inspect one account's quota, reset time, and status; with several accounts the cards stay visible. Plan labels follow the tier Google returns: `g1-pro-tier` shows Google AI Pro, `g1-ultra-tier` shows Google AI Ultra, and `free-tier` plus `legacy-tier` show Free; an unknown tier shows the name or id Google returns. The model catalog is the union of each account's live `fetchAvailableModels` reply: a model an account does not have is neither offered nor routed to that account.

Day-to-day operations run as chat commands:

| Command | What it does |
|---|---|
| `/antigravity-login` | sign in with a Google account |
| `/antigravity-quota` | show per-account quota |
| `/antigravity-doctor` | run self-diagnostics (vision troubleshooting below) |
| `/antigravity-logout` | sign out and remove stored credentials |

Credentials live at `$DSH_HOME/storages/antigravity-pool-accounts.json` (on DSH Desktop: `%APPDATA%\dsh-desktop\harness\storages\...`), including access and refresh tokens. Keep that file private. Legacy single-account credentials migrate automatically on upgrade, so you do not have to sign in again.

## 🧊 Cooldown & Self-healing

An account that hits 429 enters exponential-backoff cooldown. Repeated failures disable it and hand it to a background probe that revives it once quota recovers. No manual steps.

| Parameter | Default | Description |
|---|---|---|
| `cooldownMs` | 1 min | initial cooldown, doubling on each failure |
| `cooldownMaxMs` | 1 hr | cooldown cap |
| `disableThreshold` | 5 | consecutive failures before disable |
| `probeIntervalMs` | 5 min | background probe interval, auto-revive on success |

Disabled accounts carry a red tag in Settings and a one-click "Re-enable" button. All of these parameters are adjustable in the "Cooldown & Recovery" section.

## 👁 Vision bypass for text-only main models

When the main model cannot see images (e.g. a text-only model), a Gemini model from the pool looks at them and answers in text, through two paths:

- **Automatic description (main path, seamless)**: after a paste, the plugin swaps the image in the outgoing request for a text description generated by a pool Gemini. The main model simply reads it, with no action needed. Each image is described once per process (in-process cache), so images repeated across session history do not burn quota twice; descriptions carry the original image hash, and a failed description falls back to the host's placeholder path without blocking the chat.
- **The `antigravity_read_image` tool (fallback)**: for a closer look at a specific image, the main model can call it explicitly (the argument is the hash prefix from the description; local paths inside the workspace, data: URLs, and public http(s) image URLs are also accepted) for a fresh description.

- **Data flow**: images are processed through Google accounts in the pool, sharing quota with chat and image generation.
- **On by default**. To turn it off (any one of these): set the environment variable `ANTIGRAVITY_VISION_ENABLED=false`; or toggle it off in the Settings · Vision Bypass card; or set `visionEnabled: false` in accounts.json via `/antigravity/api/config`. The switch governs both image admission and automatic description; with it off, pasting behaves exactly as the host does out of the box. `visionModel` picks the describing model. Leave it empty for automatic selection, or pick one in the Settings card.
- **Known dependency**: automatic description relies on the host's `agent/pre-step` event and image admission on `resolveModelInfo`. If pasting images misbehaves after a major host upgrade, revisit this section (verified against DSH 0.2.3-alpha.4).
- **Troubleshooting**: if the model still receives a placeholder after pasting an image, run `/antigravity-doctor` and check the `visionBridge` / `visionShim` lines (`registered` + `installed` is the healthy state). Server log lines prefixed `[Antigravity Pool Vision]` record every bridge decision (request entry, model gate, rewrite result or passthrough reason); zero prefixed lines after a paste means the event never reached the bridge.

## 🤖 Model families

Tick a model in Settings to enable it. Enabled models float to the top, each showing the highest available quota in the pool.

<p align="center">
  <img src="./assets/images/screenshots/settings-2.png" alt="Dispatch strategy and model selector" width="45%">
  <img src="./assets/images/screenshots/settings-3.png" alt="Image generation defaults" width="45%">
</p>

| Model | Quota pool |
|---|---|
| Gemini 4 Argon · Gemini 3.8 / 3.7 / 3.6 / 3.5 Flash | Gemini |
| Gemini 3.5 Flash Lite · Gemini 3.1 Flash Lite | Gemini |
| Gemini 3.1 Pro · Gemini 3.1 Flash Image (image gen) | Gemini |
| Gemini 3 Flash · Gemini 2.5 Flash | Gemini |
| Claude Opus 4.6 · Claude Sonnet 4.6 · GPT-OSS 120B | Claude & GPT |

The list above names model families Antigravity has offered; the real selector is whatever your accounts return. The plugin only offers models present and not `disabled` in `fetchAvailableModels`, folds thinking levels (low / medium / high) into one entry per family, and unions accounts, so a request only goes to an account that actually lists the model.

A plain Google account usually gets only models from the Gemini families above. The Claude and GPT-OSS row is a separate quota pool and appears only in some accounts' catalogs, so treat it as unavailable by default. Before sign-in, or when the live catalog cannot be read, the plugin falls back to three Gemini models: `gemini-3-flash`, `gemini-3.1-flash-lite`, and `gemini-2.5-flash`.

Models in the same pool share the weekly and 5-hour quotas. Quota drains in proportion to token cost, so heavier models run out faster.

## 🧭 Architecture

```mermaid
flowchart LR
  subgraph HOST["DSH host"]
    PRE["agent/pre-step<br/>messages & images"]
    LLM["llm/stream<br/>model requests"]
    SEL["Model selector / Settings"]
  end
  subgraph PLUGIN["dsh-gemini-pool"]
    CORE["Plugin core<br/>commands & API routes"]
    CATALOG["Model catalog<br/>live fetchAvailableModels<br/>family folding · account union"]
    POOL["Pool manager<br/>weighted scheduling · cooldown · probing"]
    VB["Vision bridge<br/>image to text"]
    TOOLS["Tools<br/>read_image · image_generate"]
  end
  STORE[("Credential store<br/>antigravity-pool-accounts.json")]
  GOOGLE["Google Antigravity API"]

  SEL --> CORE
  CORE --> CATALOG --> POOL
  PRE --> VB --> POOL
  LLM --> POOL
  TOOLS --> POOL
  POOL --> GOOGLE
  POOL --> STORE
```

Requests enter the plugin through the host: the `agent/pre-step` vision bridge rewrites images for text-only models into descriptions from a pool Gemini; the catalog builds the offered models from each account's live `fetchAvailableModels` and folds thinking levels; the pool manager picks accounts by remaining-quota weights and handles 429 cooldown and probing. With the default `direct` backend every call goes in-process straight to the official Google endpoints; with the `agy` backend that hop goes to the local `agy` instead.

<p align="center">
  <img src="./assets/images/panel.gif" alt="Live request-flow demo (animated numbers are illustrative)" width="72%">
</p>

## 🤝 Contributing

Issues and PRs are welcome, and so are conversations in [Discussions](https://github.com/qikairo7/dsh-gemini-pool/discussions). Please run the local checks before opening a PR:

```bash
npm install    # install dependencies
npm run check  # syntax checks + tests
```

## 📄 License & Credits

This project is licensed under the [MIT License](./LICENSE).

The third-party source under `vendor/agy-cli/` comes from `magpie-community/plugins`, directory `packages/agy-cli`, pinned at commit `86298250f10ea6aacd92704399b4b69eac5500d5`. It is MIT licensed, with copyright held by DylanLIiii, gitxm, and yce. The cmd.exe escaping algorithm in `vendor/agy-cli/platform.mjs` is adapted from node-cross-spawn, copyright 2018 Made With MOXY Lda, MIT licensed.

Sources, licenses, and the file-by-file list live in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md), with the upstream license text in [vendor/agy-cli/LICENSE](./vendor/agy-cli/LICENSE).

Built on [dsh-antigravity](https://github.com/LiZhenNet/dsh-antigravity) by [@LiZhenNet](https://github.com/LiZhenNet), with community contributions from [@Lukeknow0](https://github.com/Lukeknow0), [@miuzel](https://github.com/miuzel), [@grloper](https://github.com/grloper) and [@sereineele](https://github.com/sereineele).
