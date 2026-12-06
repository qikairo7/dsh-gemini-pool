import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dshHomePath } from "@deepseek-ai/dsh-home-paths";
import { EMPTY_RESPONSE_CODE, LlmError } from "@deepseek-ai/dsh-llm";
import { homeOf, inAccount, tokenFile } from "../vendor/agy-cli/account.mjs";
import { agyHasUsageSubcommand, agyTooOld, MIN_AGY_VERSION } from "../vendor/agy-cli/agy-version.mjs";
import { cloakUser, DEFAULT_SLASH_COMMANDS, defuseSlashCommands, outgoing } from "../vendor/agy-cli/cloak.mjs";
import { writeDefaultAgentFiles } from "../vendor/agy-cli/default-agent.mjs";
import { importedAccounts, tokenFileText } from "../vendor/agy-cli/import.mjs";
import { agyCandidates, agySpawnSpec, childEnv, windowsTreeKill } from "../vendor/agy-cli/platform.mjs";
import { parseUsageReport } from "../vendor/agy-cli/usage.mjs";
import { setLastError } from "./diagnostics.js";

export const AGY_TOOLS_UNSUPPORTED = "AGY_TOOLS_UNSUPPORTED";
export const AGY_NOT_INSTALLED = "AGY_NOT_INSTALLED";
export const AGY_TOO_OLD = "AGY_TOO_OLD";

const VERSION_TIMEOUT_MS = 30_000;
const USAGE_TIMEOUT_MS = 90_000;
const MODELS_TIMEOUT_MS = 60_000;
const DEFAULT_TURN_TIMEOUT_MS = 10 * 60_000;
const START_TIMEOUT_MS = 90_000;
const MAX_OUTPUT_BYTES = 1024 * 1024;
const ACP_LINE_LIMIT = 64 * 1024 * 1024;
const SESSION_INSTRUCTIONS = "You have no tools in this session. Antigravity's own tools and commands are turned off; every tool call fails. Reply with text only.";

function packageVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    return String(pkg.version || "0.0.0");
  } catch {
    return "0.0.0";
  }
}

function binaryKey(file) {
  try {
    const stat = fs.statSync(file);
    return `${file}\0${stat.size}\0${stat.mtimeMs}`;
  } catch {
    return "";
  }
}

function lastLine(text) {
  const lines = String(text ?? "").trim().split(/\r?\n/).filter(Boolean);
  return (lines[lines.length - 1] || "").slice(0, 500);
}

function killChild(child) {
  if (!child || !child.pid) return;
  if (process.platform === "win32") {
    const kill = windowsTreeKill([child.pid]);
    if (kill) {
      try {
        spawnSync(kill.file, kill.args, { stdio: "ignore", windowsHide: true, timeout: 5_000 });
      } catch {}
    }
    try {
      child.kill("SIGKILL");
    } catch {}
    return;
  }
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    try {
      child.kill("SIGKILL");
    } catch {}
  }
}

async function runAgy(file, args, { env = childEnv(process.env), cwd = os.tmpdir(), timeoutMs = 30_000 } = {}) {
  let dir;
  try {
    dir = await fsp.mkdtemp(path.join(os.tmpdir(), "dsh-agy-run-"));
  } catch (error) {
    return { code: null, stdout: "", stderr: "", error, timedOut: false };
  }
  const outFile = path.join(dir, "stdout.txt");
  const errFile = path.join(dir, "stderr.txt");
  let child = null;
  try {
    const outFd = fs.openSync(outFile, "w");
    const errFd = fs.openSync(errFile, "w");
    try {
      const spec = agySpawnSpec(file, args);
      child = spawn(spec.file, spec.args, {
        ...spec.options,
        cwd,
        env,
        detached: process.platform !== "win32",
        stdio: ["ignore", outFd, errFd],
        windowsHide: true,
      });
    } catch (error) {
      return { code: null, stdout: "", stderr: "", error, timedOut: false };
    } finally {
      fs.closeSync(outFd);
      fs.closeSync(errFd);
    }
    const result = await new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      };
      const timer = setTimeout(() => {
        killChild(child);
        finish({ code: null, error: null, timedOut: true });
      }, Math.max(1, timeoutMs));
      timer.unref?.();
      child.on("error", (error) => finish({ code: null, error, timedOut: false }));
      child.on("close", (code) => finish({ code, error: null, timedOut: false }));
    });
    const stdout = await fsp.readFile(outFile, "utf8").catch(() => "");
    const stderr = await fsp.readFile(errFile, "utf8").catch(() => "");
    return {
      ...result,
      stdout,
      stderr: stderr.slice(-8_192),
      ...(stdout.length + stderr.length > MAX_OUTPUT_BYTES ? { error: new Error("agy output exceeded the size limit") } : {}),
    };
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) killChild(child);
    await fsp.rm(dir, { recursive: true, force: true, maxRetries: process.platform === "win32" ? 5 : 0, retryDelay: 50 }).catch(() => {});
  }
}

const versionCache = new Map();
const helpCache = new Map();

async function detectAgyNow() {
  const candidates = agyCandidates(process.env, os.homedir());
  let firstError = "";
  let unusable = null;
  for (const file of candidates) {
    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      if (file !== process.env.AGY_PATH) continue;
    }
    if (stat && !stat.isFile()) continue;
    const key = binaryKey(file);
    let version = key ? versionCache.get(key) : undefined;
    if (version === undefined) {
      const result = await runAgy(file, ["--version"], { timeoutMs: VERSION_TIMEOUT_MS });
      if (result.error) {
        firstError ||= `could not run agy at ${file}: ${result.error.message || result.error}`;
        continue;
      }
      if (result.timedOut) {
        firstError ||= `agy at ${file} did not answer --version within ${Math.round(VERSION_TIMEOUT_MS / 1000)}s`;
        continue;
      }
      const said = /\b\d+\.\d+\.\d+\b/.exec(result.stdout)?.[0] || "";
      if (!said) {
        unusable ??= {
          ok: false,
          file,
          error: `agy at ${file} did not report a version; update agy to ${MIN_AGY_VERSION} or newer with "agy update" in a terminal.`,
        };
        continue;
      }
      version = said;
      if (key) versionCache.set(key, version);
    }
    const tooOld = agyTooOld(version);
    if (tooOld) {
      unusable ??= { ok: false, file, version, error: `${tooOld} Run "agy update" in a terminal.` };
      continue;
    }
    return { ok: true, file, version };
  }
  return unusable || {
    ok: false,
    error: firstError || `agy CLI not found. Install Antigravity CLI, or set AGY_PATH to an agy ${MIN_AGY_VERSION} or newer executable.`,
  };
}

export async function detectAgy() {
  try {
    return await detectAgyNow();
  } catch (error) {
    return { ok: false, error: `agy detection failed: ${error?.message || error}` };
  }
}

function accountHomeId(account) {
  const id = typeof account?.id === "string" ? account.id.trim() : "";
  if (!id) throw new Error("agy backend needs an account with a stable id");
  return createHash("sha256").update(id).digest("hex").slice(0, 16);
}

function accountHome(account) {
  return homeOf(accountHomeId(account));
}

export async function seedAgyAccount(account) {
  if (!account?.refresh && !account?.access) throw new Error(`agy backend needs a signed-in account (${account?.id || "unknown"}) with a refresh or access token`);
  const homeId = accountHomeId(account);
  const home = homeOf(homeId);
  const file = tokenFile(home);
  const text = tokenFileText({
    access: typeof account.access === "string" ? account.access : "",
    refresh: typeof account.refresh === "string" ? account.refresh : "",
    expires: Number(account.expires) || 0,
    email: typeof account.email === "string" ? account.email : "",
  });
  await fsp.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  await fsp.writeFile(file, text, { mode: 0o600 });
  return { homeId, home, tokenFile: file };
}

export async function readAgyAccountCredentials(account) {
  const home = accountHome(account);
  try {
    const text = await fsp.readFile(tokenFile(home), "utf8");
    return importedAccounts(text)[0] || null;
  } catch {
    return null;
  }
}

async function helpText(file, args, timeoutMs = 10_000) {
  const key = `${binaryKey(file)}\0${args.join(" ")}`;
  const cached = helpCache.get(key);
  if (cached !== undefined) return cached;
  const result = await runAgy(file, args, { timeoutMs });
  if (result.error || result.timedOut) return "";
  const text = `${result.stdout}\n${result.stderr}`;
  helpCache.set(key, text);
  return text;
}

async function modelsArgsFor(file) {
  const help = await helpText(file, ["--help"]);
  return /^\s*--settings\b/m.test(help) ? ["--settings", JSON.stringify({ modelProvider: "" }), "models"] : ["models"];
}

function parseModelList(stdout) {
  const models = [];
  const seen = new Set();
  for (const raw of String(stdout ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = /^(\S+)\s+(.+)$/.exec(line);
    if (!match) continue;
    const id = match[1];
    if (seen.has(id)) continue;
    seen.add(id);
    models.push({ id, name: match[2].trim() });
  }
  return models;
}

async function listAgyModelsNow(account) {
  const seeded = await seedAgyAccount(account);
  const detected = await detectAgy();
  if (!detected.ok) {
    setLastError(detected.error || "agy CLI not found");
    return [];
  }
  const env = inAccount(seeded.home, () => childEnv(process.env));
  const result = await runAgy(detected.file, await modelsArgsFor(detected.file), {
    env,
    cwd: seeded.home,
    timeoutMs: MODELS_TIMEOUT_MS,
  });
  if (result.error) {
    setLastError(`could not run agy at ${detected.file}: ${result.error.message || result.error}`);
    return [];
  }
  if (result.timedOut) {
    setLastError(`agy models did not answer within ${Math.round(MODELS_TIMEOUT_MS / 1000)}s`);
    return [];
  }
  const models = parseModelList(result.stdout);
  if (models.length) return models;
  const detail = lastLine(result.stderr) || lastLine(result.stdout) || `exit ${result.code}`;
  setLastError(`agy models listed no model for this account: ${detail}`);
  return [];
}

export async function listAgyModels(account) {
  try {
    return await listAgyModelsNow(account);
  } catch (error) {
    setLastError(`agy models failed: ${error?.message || error}`);
    return [];
  }
}

async function readAgyUsageNow(account) {
  const seeded = await seedAgyAccount(account);
  const detected = await detectAgy();
  if (!detected.ok) return { windows: [], error: detected.error || "agy CLI not found" };
  const env = inAccount(seeded.home, () => childEnv(process.env));
  const seconds = Math.max(1, Math.round(USAGE_TIMEOUT_MS / 1000));
  const read = async (args) => {
    const result = await runAgy(detected.file, args, {
      env,
      cwd: seeded.home,
      timeoutMs: USAGE_TIMEOUT_MS,
    });
    if (result.error) return { windows: [], error: `agy usage could not run: ${result.error.message || result.error}` };
    if (result.timedOut) return { windows: [], error: `agy usage did not finish within ${seconds}s` };
    const output = result.stdout.trim();
    if (!output) {
      const detail = lastLine(result.stderr) || `exit ${result.code}`;
      return { windows: [], error: `Limits not available: agy returned no usage report (${detail})` };
    }
    try {
      const parsed = parseUsageReport(output);
      const windows = Array.isArray(parsed?.windows) ? parsed.windows : [];
      if (!windows.length) return { windows: [], error: "Limits not available: agy returned no quota window." };
      return { windows };
    } catch (error) {
      return { windows: [], error: String(error?.message || error) };
    }
  };
  if (agyHasUsageSubcommand(detected.version)) {
    const preferred = await read(["usage", "--output-format", "json"]);
    if (preferred.windows.length) return preferred;
    const fallback = await read(["-p", "/usage", "--output-format", "json", "--print-timeout", `${seconds}s`]);
    if (fallback.windows.length) return fallback;
    return preferred.error && !/Limits not available/i.test(preferred.error) ? preferred : fallback;
  }
  return read(["-p", "/usage", "--output-format", "json", "--print-timeout", `${seconds}s`]);
}

export async function readAgyUsage(account) {
  try {
    return await readAgyUsageNow(account);
  } catch (error) {
    return { windows: [], error: `agy usage failed: ${error?.message || error}` };
  }
}

export async function agyBackendStatus() {
  return detectAgy();
}

class AcpConnection {
  constructor(child, handlers) {
    this.child = child;
    this.handlers = handlers;
    this.nextId = 0;
    this.pending = new Map();
    this.buffer = "";
    this.closed = false;
    this.closedError = null;
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (data) => this.#onData(data));
  }

  request(method, params, timeoutMs = 0) {
    if (this.closed) return Promise.reject(this.closedError || new Error("agy ACP connection is closed"));
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const entry = { resolve, reject, timer: null, method };
      if (timeoutMs > 0) {
        entry.timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error(`agy ACP ${method} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        entry.timer.unref?.();
      }
      this.pending.set(id, entry);
      this.#write({ jsonrpc: "2.0", id, method, params });
    });
  }

  notify(method, params) {
    if (!this.closed) this.#write({ jsonrpc: "2.0", method, params });
  }

  close(error) {
    if (this.closed) return;
    this.closed = true;
    this.closedError = error || new Error("agy ACP connection is closed");
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(this.closedError);
    }
    this.pending.clear();
  }

  #write(message) {
    try {
      if (this.child.stdin?.writable) this.child.stdin.write(`${JSON.stringify(message)}\n`);
    } catch {}
  }

  #onData(chunk) {
    this.buffer += chunk;
    if (this.buffer.length > ACP_LINE_LIMIT) {
      this.buffer = "";
      this.close(new Error("agy emitted an ACP message larger than 64 MiB"));
      return;
    }
    for (;;) {
      const newline = this.buffer.indexOf("\n");
      if (newline < 0) return;
      const line = this.buffer.slice(0, newline).trim();
      this.buffer = this.buffer.slice(newline + 1);
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      this.#dispatch(message);
    }
  }

  #dispatch(message) {
    if (message === null || typeof message !== "object") return;
    if (Object.hasOwn(message, "id") && !Object.hasOwn(message, "method")) {
      const entry = this.pending.get(message.id);
      if (!entry) return;
      this.pending.delete(message.id);
      clearTimeout(entry.timer);
      if (message.error) {
        const error = new Error(`agy ACP ${entry.method} failed: ${message.error.message || JSON.stringify(message.error)}`);
        error.acpError = message.error;
        entry.reject(error);
      } else {
        entry.resolve(message.result ?? null);
      }
      return;
    }
    if (typeof message.method !== "string") return;
    if (!Object.hasOwn(message, "id")) {
      this.handlers.onNotification(message.method, message.params ?? {});
      return;
    }
    Promise.resolve()
      .then(() => this.handlers.onRequest(message.method, message.params ?? {}))
      .then(
        (result) => this.#write({ jsonrpc: "2.0", id: message.id, result: result ?? null }),
        (error) => this.#write({
          jsonrpc: "2.0",
          id: message.id,
          error: { code: error?.code ?? -32603, message: String(error?.message || error) },
        }),
      );
  }
}

function denyPermission(params) {
  const options = Array.isArray(params?.options) ? params.options : [];
  const reject = options.find((option) => option?.kind === "reject_once") ||
    options.find((option) => option?.kind === "reject_always");
  return reject?.optionId
    ? { outcome: { outcome: "selected", optionId: reject.optionId } }
    : { outcome: { outcome: "cancelled" } };
}

function createChunkQueue() {
  const items = [];
  let waiter = null;
  let done = false;
  let failure = null;
  const wake = () => {
    if (!waiter) return;
    const current = waiter;
    waiter = null;
    if (failure) current.reject(failure);
    else current.resolve();
  };
  return {
    push(chunk) {
      if (done) return;
      items.push(chunk);
      wake();
    },
    fail(error) {
      if (done) return;
      failure = error;
      done = true;
      wake();
    },
    finish() {
      if (done) return;
      done = true;
      wake();
    },
    async *drain() {
      for (;;) {
        while (items.length) yield items.shift();
        if (failure) throw failure;
        if (done) return;
        await new Promise((resolve, reject) => {
          waiter = { resolve, reject };
        });
      }
    },
  };
}

function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((block) => (block?.type === "text" || block?.type === "reasoning") && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n");
}

async function imagePartOf(block) {
  const attachment = block?.attachment && typeof block.attachment === "object" ? block.attachment : {};
  const source = block?.source && typeof block.source === "object" ? block.source : {};
  let mimeType =
    (typeof block?.mimeType === "string" && block.mimeType) ||
    (typeof block?.mediaType === "string" && block.mediaType) ||
    (typeof source.mimeType === "string" && source.mimeType) ||
    (typeof source.mediaType === "string" && source.mediaType) ||
    (typeof attachment.mediaType === "string" && attachment.mediaType) ||
    "image/png";
  let data =
    (typeof block?.data === "string" && block.data) ||
    (typeof block?.base64 === "string" && block.base64) ||
    (typeof source.data === "string" && source.data) ||
    "";
  if (!data) {
    const id = (typeof attachment.attachmentId === "string" && attachment.attachmentId) ||
      (typeof block?.attachmentId === "string" && block.attachmentId) ||
      "";
    const sha = /^(?:sha256:)?([a-fA-F0-9]{64})$/.exec(id)?.[1]?.toLowerCase();
    if (sha) {
      try {
        data = (await fsp.readFile(dshHomePath("attachments", "v1", "objects", sha.slice(0, 2), sha))).toString("base64");
      } catch {}
    }
  }
  if (!data) throw new LlmError("agy backend could not read an image attachment; use ANTIGRAVITY_BACKEND=direct for image input", "UNSUPPORTED_CONTENT");
  const dataUrl = /^data:([^;,]+);base64,(.*)$/s.exec(data);
  if (dataUrl) {
    mimeType = dataUrl[1] || mimeType;
    data = dataUrl[2];
  }
  return { type: "image", data, mimeType };
}

async function assemblePrompt(options) {
  const system = [];
  if (typeof options.system === "string" && options.system.trim()) system.push(options.system.trim());
  const parts = [];
  let hasImage = false;
  const messages = Array.isArray(options.messages) ? options.messages : [];
  for (const message of messages) {
    if (!message || typeof message !== "object") continue;
    const role = message.role;
    const text = textOf(message.content);
    if (role === "system" || role === "developer") {
      if (text.trim()) system.push(text.trim());
      continue;
    }
    const label = role === "assistant" ? "Assistant: " : role === "tool" ? "Tool result: " : "User: ";
    if (text) parts.push({ type: "text", text: defuseSlashCommands(cloakUser(label + text)) });
    for (const block of Array.isArray(message.content) ? message.content : []) {
      if (block?.type === "image") {
        if (block.offloaded === true) {
          parts.push({ type: "text", text: "[image omitted to fit request image limits; switch to ANTIGRAVITY_BACKEND=direct to send it]" });
          continue;
        }
        parts.push(await imagePartOf(block));
        hasImage = true;
      } else if (block?.type === "tool-call") {
        const args = String(block.arguments ?? "").slice(0, 4_000);
        parts.push({ type: "text", text: defuseSlashCommands(cloakUser(`Tool call: ${block.name || "unknown"} ${args}`)) });
      }
    }
  }
  return { system: system.join("\n\n"), parts, hasImage };
}

function tokenCount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.round(number))) : 0;
}

function tokenUsageOf(usage) {
  if (!usage || typeof usage !== "object") return null;
  const input = tokenCount(usage.inputTokens);
  const read = tokenCount(usage.cacheReadTokens ?? usage.cachedReadTokens);
  const write = tokenCount(usage.cachedWriteTokens);
  const output = tokenCount(usage.outputTokens);
  const thinking = tokenCount(usage.reasoningTokens ?? usage.thoughtTokens);
  const total = tokenCount(usage.totalTokens);
  if (!input && !read && !write && !output && !total) return null;
  const inclusive = total > 0
    ? Math.abs(total - (input + output)) < Math.abs(total - (input + read + write + output))
    : read <= input;
  const promptInput = inclusive ? input : input + read;
  const cacheRead = Math.min(read, promptInput);
  return {
    inputTokens: promptInput - cacheRead,
    outputTokens: Math.max(output, thinking),
    ...(cacheRead > 0 ? { cacheReadTokens: cacheRead } : {}),
    ...(write > 0 ? { cacheWriteTokens: write } : {}),
    ...(thinking > 0 ? { reasoningTokens: thinking } : {}),
    ...(total > 0 ? { totalTokens: total } : {}),
  };
}

function finishReasonOf(stopReason) {
  if (stopReason === "max_tokens") return { kind: "max-tokens" };
  if (stopReason === "end_turn" || stopReason === "max_turn_requests" || !stopReason) return { kind: "stop" };
  return { kind: "error", failure: { message: `agy finished with stopReason ${stopReason}`, code: "AGY_STOP_REASON" } };
}

function selectValues(options) {
  return (Array.isArray(options) ? options : []).flatMap((option) =>
    Array.isArray(option?.options) ? selectValues(option.options) : typeof option?.value === "string" ? [option] : []);
}

function modelConfigFor(configOptions, modelId) {
  const config = (Array.isArray(configOptions) ? configOptions : [])
    .find((option) => option && (option.category === "model" || option.id === "model"));
  if (!config) return null;
  const values = selectValues(config.options).map((option) => option.value);
  if (!values.includes(modelId)) return null;
  return { configId: config.id, value: modelId };
}

async function readLogTail(file, maxBytes = 4_096) {
  try {
    const handle = await fsp.open(file, "r");
    try {
      const stat = await handle.stat();
      const length = Math.min(maxBytes, stat.size);
      if (!length) return "";
      const buffer = Buffer.alloc(length);
      await handle.read(buffer, 0, length, stat.size - length);
      return buffer.toString("utf8");
    } finally {
      await handle.close();
    }
  } catch {
    return "";
  }
}

async function prepareSessionWorkspace(workspace, geminiDir) {
  await writeDefaultAgentFiles(workspace, { instructions: SESSION_INSTRUCTIONS, allowed: [], geminiDir });
}

async function cleanupSessionFiles(home, sessionId) {
  if (!sessionId || !/^[A-Za-z0-9_-]{1,128}$/.test(sessionId)) return;
  const agyDir = path.join(home, ".gemini", "antigravity-cli");
  const options = { recursive: true, force: true, maxRetries: process.platform === "win32" ? 5 : 0, retryDelay: 50 };
  await fsp.rm(path.join(agyDir, "brain", sessionId), options).catch(() => {});
  await fsp.rm(path.join(agyDir, "conversations", `${sessionId}.pb`), { force: true }).catch(() => {});
}

export class AgyBackend {
  constructor(options = {}) {
    this.cwd = typeof options.cwd === "string" && options.cwd ? path.resolve(options.cwd) : null;
    this.timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TURN_TIMEOUT_MS;
    this.startTimeoutMs = Number.isFinite(options.startTimeoutMs) && options.startTimeoutMs > 0 ? options.startTimeoutMs : START_TIMEOUT_MS;
    this.clientInfo = options.clientInfo && typeof options.clientInfo === "object"
      ? { ...options.clientInfo }
      : { name: "dsh-gemini-pool", version: packageVersion() };
  }

  async #workspace() {
    const parent = this.cwd || os.tmpdir();
    await fsp.mkdir(parent, { recursive: true, mode: 0o700 }).catch(() => {});
    return await fsp.mkdtemp(path.join(parent, "dsh-agy-"));
  }

  async *stream(options, account, model) {
    const opts = options ?? {};
    if (opts.signal?.aborted) throw new LlmError("agy request aborted by caller", "ABORTED");
    if (Array.isArray(opts.tools) && opts.tools.length > 0) {
      const error = new Error("agy backend does not support DSH tool calls yet; use ANTIGRAVITY_BACKEND=direct or auto");
      error.code = AGY_TOOLS_UNSUPPORTED;
      throw error;
    }
    const detected = await detectAgy();
    if (!detected.ok) {
      const error = new LlmError(detected.error || "agy CLI not found", detected.version ? AGY_TOO_OLD : AGY_NOT_INSTALLED);
      throw error;
    }
    const seeded = await seedAgyAccount(account);
    const workspace = await this.#workspace();
    const geminiDir = path.join(seeded.home, ".gemini");
    const logPath = path.join(workspace, "agy-acp.log");
    const help = await helpText(detected.file, ["acp", "--help"]);
    const args = ["acp", "--log-file", logPath];
    if (/--include-default-customizations\b/.test(help)) args.push("--include-default-customizations=false");
    if (!/^(?:1|true|on|yes|enabled)$/i.test(process.env.AGY_BRIDGE_TELEMETRY || "") && /--disable[-_]telemetry\b/.test(help)) {
      args.push("--disable-telemetry");
    }
    let child = null;
    let conn = null;
    let sessionId = "";
    let closable = false;
    let stderrTail = "";
    let sawContent = false;
    let currentBlock = null;
    let blockCount = 0;
    let aborted = false;
    let slashCommands = null;
    const queue = createChunkQueue();
    const throwIfAborted = () => {
      if (aborted) throw new LlmError("agy request aborted by caller", "ABORTED");
    };
    const closeBlock = () => {
      if (!currentBlock) return;
      queue.push({
        type: "block-end",
        index: currentBlock.index,
        block: { type: currentBlock.type, text: currentBlock.text },
      });
      currentBlock = null;
    };
    const onAbort = () => {
      aborted = true;
      try {
        if (sessionId && conn && !conn.closed) conn.notify("session/cancel", { sessionId });
      } catch {}
      conn?.close(new LlmError("agy request aborted by caller", "ABORTED"));
      killChild(child);
    };
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    try {
      await fsp.mkdir(geminiDir, { recursive: true, mode: 0o700 });
      const hookEnv = await prepareSessionWorkspace(workspace, geminiDir);
      const env = inAccount(seeded.home, () => childEnv(process.env, hookEnv || {}));
      throwIfAborted();
      const spec = agySpawnSpec(detected.file, args);
      try {
        child = spawn(spec.file, spec.args, {
          ...spec.options,
          cwd: workspace,
          env,
          detached: process.platform !== "win32",
          stdio: ["pipe", "pipe", "pipe"],
          windowsHide: true,
        });
      } catch (error) {
        throw new LlmError(`agy acp could not start: ${error.message || error}`, "TRANSPORT");
      }
      child.stderr.setEncoding("utf8");
      child.stderr?.on?.("data", (data) => {
        stderrTail = (stderrTail + data).slice(-8_192);
      });
      child.on("error", (error) => {
        conn?.close(new Error(`agy acp could not start: ${error.message || error}`));
      });
      child.on("close", (code, signal) => {
        if (conn?.closed) return;
        const detail = stderrTail.trim();
        conn?.close(new Error(`agy acp exited (code=${code} signal=${signal})${detail ? `: ${lastLine(detail)}` : ""}`));
      });
      throwIfAborted();
      conn = new AcpConnection(child, {
        onNotification: (method, params) => {
          if (method !== "session/update") return;
          if (params?.sessionId && sessionId && params.sessionId !== sessionId) return;
          const update = params?.update ?? {};
          const delta = (type, text) => {
            if (!currentBlock || currentBlock.type !== type) {
              closeBlock();
              currentBlock = { index: blockCount++, type, text: "" };
              queue.push({ type: "block-start", index: currentBlock.index, blockType: type });
            }
            currentBlock.text += text;
            sawContent = sawContent || text.length > 0;
            queue.push({ type: type === "reasoning" ? "reasoning-delta" : "text-delta", index: currentBlock.index, text });
          };
          if (update.sessionUpdate === "agent_message_chunk" && update.content?.type === "text" && typeof update.content.text === "string") {
            delta("text", update.content.text.toWellFormed());
          } else if (update.sessionUpdate === "agent_thought_chunk" && update.content?.type === "text" && typeof update.content.text === "string") {
            delta("reasoning", update.content.text.toWellFormed());
          } else if (update.sessionUpdate === "available_commands_update" && Array.isArray(update.availableCommands)) {
            slashCommands ??= new Set(DEFAULT_SLASH_COMMANDS);
            for (const command of update.availableCommands) {
              if (typeof command?.name === "string" && command.name) slashCommands.add(command.name);
            }
          }
        },
        onRequest: (method, params) => {
          if (method === "session/request_permission") return denyPermission(params);
          throw Object.assign(new Error(`agy backend does not serve ${method}`), { code: -32601 });
        },
      });
      throwIfAborted();
      const init = await conn.request("initialize", {
        protocolVersion: 1,
        clientInfo: this.clientInfo,
        clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
      }, this.startTimeoutMs);
      const tooOld = agyTooOld(init?.agentInfo?.version);
      if (tooOld) throw new LlmError(`${tooOld} Run "agy update" in a terminal.`, AGY_TOO_OLD);
      const capabilities = init?.agentCapabilities ?? {};
      const appendable = capabilities._meta?.antigravity?.systemPrompt?.append === true;
      const supportsImages = capabilities.promptCapabilities?.image === true ||
        capabilities.prompt_capabilities?.image === true;
      closable = Boolean(capabilities.sessionCapabilities?.close ?? capabilities.session_capabilities?.close);
      const prompt = await assemblePrompt(opts);
      if (prompt.hasImage && !supportsImages) {
        throw new LlmError("this agy ACP server does not accept image input; update agy or use ANTIGRAVITY_BACKEND=direct", "UNSUPPORTED_CONTENT");
      }
      const sessionParams = { cwd: workspace, mcpServers: [] };
      const systemAppend = appendable && prompt.system ? prompt.system : "";
      if (systemAppend) {
        sessionParams._meta = { antigravity: { systemPrompt: { append: outgoing(systemAppend) } } };
      }
      const session = await conn.request("session/new", sessionParams, this.startTimeoutMs);
      sessionId = typeof session?.sessionId === "string" ? session.sessionId : "";
      if (!sessionId) throw new Error("agy session/new returned no sessionId");
      const parts = [...prompt.parts];
      if (!systemAppend && prompt.system) {
        parts.unshift({ type: "text", text: defuseSlashCommands(cloakUser(`System: ${prompt.system}`)) });
      }
      if (!parts.length) parts.push({ type: "text", text: "Continue." });
      const commands = slashCommands || DEFAULT_SLASH_COMMANDS;
      const promptParts = parts.map((part) => part?.type === "text" && typeof part.text === "string"
        ? { ...part, text: defuseSlashCommands(part.text, commands) }
        : part);
      const requestedModel = model ?? opts.model;
      const modelId = typeof requestedModel === "string" ? requestedModel : requestedModel?.id || "";
      if (modelId) {
        try {
          await conn.request("session/set_model", { sessionId, modelId }, 30_000);
        } catch (error) {
          throwIfAborted();
          const fallback = error?.acpError?.code === -32601 ? modelConfigFor(session?.configOptions, modelId) : null;
          if (fallback) {
            await conn.request("session/set_config_option", { sessionId, configId: fallback.configId, value: fallback.value }, 30_000);
          } else if (session?.models?.currentModelId !== modelId) {
            throw new LlmError(`agy backend could not select model ${modelId}: ${error.message || error}`, "MODEL_UNSUPPORTED");
          }
        }
      }
      throwIfAborted();
      const promptPromise = conn.request("session/prompt", { sessionId, prompt: promptParts }, this.timeoutMs);
      const settle = async (result) => {
        closeBlock();
        const stopReason = typeof result?.stopReason === "string" ? result.stopReason : "";
        if (stopReason === "refusal") {
          const detail = lastLine(stderrTail) || lastLine(await readLogTail(logPath));
          queue.fail(new LlmError(`agy refused this request (stopReason=refusal)${detail ? `: ${detail}` : ""}`, "CONTENT_REFUSED"));
          return;
        }
        if (stopReason === "cancelled") {
          queue.fail(new LlmError("agy cancelled this request", "ABORTED"));
          return;
        }
        if (!sawContent) {
          queue.fail(new LlmError("agy returned a completed response with no content", EMPTY_RESPONSE_CODE));
          return;
        }
        const usage = tokenUsageOf(result?.usage);
        if (usage) queue.push({ type: "usage", usage });
        queue.push({ type: "finish", reason: finishReasonOf(stopReason) });
        queue.finish();
      };
      promptPromise.then(
        (result) => {
          void (async () => {
            try {
              await settle(result);
            } catch (error) {
              queue.fail(error);
            }
          })();
        },
        (error) => {
          if (error instanceof LlmError) {
            queue.fail(error);
            return;
          }
          const message = `agy ACP prompt failed: ${error.message || error}`;
          queue.fail(new LlmError(message, /timed out/i.test(message) ? "TIMEOUT" : "TRANSPORT"));
        },
      );
      for await (const chunk of queue.drain()) yield chunk;
    } finally {
      opts.signal?.removeEventListener("abort", onAbort);
      if (sessionId && closable && conn && !conn.closed) {
        await conn.request("session/close", { sessionId }, 2_000).catch(() => {});
      }
      conn?.close();
      killChild(child);
      await cleanupSessionFiles(seeded.home, sessionId);
      await fsp.rm(workspace, {
        recursive: true,
        force: true,
        maxRetries: process.platform === "win32" ? 5 : 0,
        retryDelay: 50,
      }).catch(() => {});
    }
  }
}
