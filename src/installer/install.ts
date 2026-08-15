import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { backupFile, restoreFile, latestBackupDir } from "./backup";
import { detectAgents, type DetectedAgent } from "./detect";
import { copyDir, quoteCmd, readJson, repoRoot, writeJson } from "./fsutil";
import {
  formatHealthReport,
  healthCheckHook,
  healthCheckStatusline,
  type HealthResult,
} from "./health";
import {
  isCoachRayCommand,
  mergeClaudeSettings,
  mergeCodexMarketplace,
  mergeCursorCliConfig,
  mergeCursorHooks,
  unifiedDiff,
} from "./merge";
import {
  claudePaths,
  coachrayHome,
  codexPaths,
  cursorPaths,
  ensureDir,
  runtimeDir,
} from "../core/paths";
import { buildReport } from "../engine/report";

export type InstallMode = "install" | "dry-run" | "uninstall" | "repair";

function nodeBin(): string {
  return process.execPath;
}

function hookCmd(event: string): string {
  return quoteCmd(nodeBin(), path.join(runtimeDir(), "hook.js"), event);
}

function statuslineCmd(): string {
  return quoteCmd(nodeBin(), path.join(runtimeDir(), "statusline.js"));
}

function print(msg: string): void {
  process.stdout.write(`${msg}\n`);
}

function installRuntime(root: string): void {
  const runtime = runtimeDir();
  ensureDir(runtime);
  const dist = path.join(root, "dist");
  copyDir(dist, runtime);
  copyDir(path.join(root, "catalog"), path.join(coachrayHome(), "catalog"));
  fs.writeFileSync(path.join(runtime, "REPO_ROOT"), coachrayHome(), "utf8");
}

function copySkillsTo(destSkills: string, root: string): void {
  const src = path.join(root, "catalog", "skills");
  if (!fs.existsSync(src)) return;
  ensureDir(destSkills);
  copyDir(src, destSkills);
}

function applyOrDiff(
  mode: InstallMode,
  file: string,
  next: Record<string, unknown>
): string | undefined {
  const before = fs.existsSync(file)
    ? fs.readFileSync(file, "utf8")
    : "";
  const after = `${JSON.stringify(next, null, 2)}\n`;
  if (mode === "dry-run") {
    return unifiedDiff(file, before, after);
  }
  writeJson(file, next);
  return undefined;
}

function installCursor(mode: InstallMode, root: string): string[] {
  const diffs: string[] = [];
  const pluginDest = path.join(cursorPaths.pluginsLocal(), "coachray");
  if (mode !== "dry-run") {
    backupFile("cursor", cursorPaths.hooks());
    backupFile("cursor", cursorPaths.cliConfig());
    ensureDir(cursorPaths.pluginsLocal());
    copyDir(path.join(root, "plugins", "cursor"), pluginDest);
    copySkillsTo(path.join(pluginDest, "skills"), root);
  }

  const hooksPath = cursorPaths.hooks();
  const mergedHooks = mergeCursorHooks(readJson(hooksPath), hookCmd);
  const d1 = applyOrDiff(mode, hooksPath, mergedHooks);
  if (d1) diffs.push(d1);

  const cliPath = cursorPaths.cliConfig();
  const existingCli = readJson(cliPath);
  const prevStatus = (existingCli.statusLine as { command?: string } | undefined)?.command;
  if (mode !== "dry-run" && prevStatus && !isCoachRayCommand(prevStatus)) {
    ensureDir(coachrayHome());
    fs.writeFileSync(path.join(coachrayHome(), "statusline-wrap.txt"), prevStatus, "utf8");
  }
  const mergedCli = mergeCursorCliConfig(existingCli, statuslineCmd());
  const d2 = applyOrDiff(mode, cliPath, mergedCli);
  if (d2) diffs.push(d2);

  return diffs;
}

function installClaude(mode: InstallMode, root: string): string[] {
  const diffs: string[] = [];
  const settings = claudePaths.settings();
  if (mode !== "dry-run") {
    backupFile("claude", settings);
    const dest = path.join(claudePaths.root(), "plugins", "coachray");
    copyDir(path.join(root, "plugins", "claude"), dest);
    copySkillsTo(path.join(dest, "skills"), root);
    copySkillsTo(path.join(claudePaths.root(), "skills"), root);
  }
  const merged = mergeClaudeSettings(readJson(settings), hookCmd, statuslineCmd());
  const d = applyOrDiff(mode, settings, merged);
  if (d) diffs.push(d);
  return diffs;
}

function installCodex(mode: InstallMode, root: string): string[] {
  const diffs: string[] = [];
  const pluginDest = path.join(codexPaths.root(), "plugins", "coachray");
  if (mode !== "dry-run") {
    backupFile("codex", codexPaths.marketplace());
    copyDir(path.join(root, "plugins", "codex"), pluginDest);
    copySkillsTo(codexPaths.skills(), root);
  }
  const rel = pluginDest.startsWith(os.homedir())
    ? pluginDest
    : pluginDest;
  const merged = mergeCodexMarketplace(readJson(codexPaths.marketplace()), rel);
  const d = applyOrDiff(mode, codexPaths.marketplace(), merged);
  if (d) diffs.push(d);
  print("Codex custom statusLine is out of scope for V1 — use `coachray report`.");
  return diffs;
}

function uninstallAgent(agent: DetectedAgent): void {
  const dir = latestBackupDir(agent.name);
  if (!dir) {
    print(`No backup for ${agent.label}; nothing to restore.`);
    return;
  }
  if (agent.name === "cursor") {
    const hooksBak = path.join(dir, "hooks.json");
    const cliBak = path.join(dir, "cli-config.json");
    if (fs.existsSync(hooksBak)) restoreFile(hooksBak, cursorPaths.hooks());
    if (fs.existsSync(cliBak)) restoreFile(cliBak, cursorPaths.cliConfig());
  }
  if (agent.name === "claude") {
    const bak = path.join(dir, "settings.json");
    if (fs.existsSync(bak)) restoreFile(bak, claudePaths.settings());
  }
  if (agent.name === "codex") {
    const bak = path.join(dir, "marketplace.json");
    if (fs.existsSync(bak)) restoreFile(bak, codexPaths.marketplace());
  }
  print(`Restored latest backup for ${agent.label} from ${dir}`);
}

function runHealth(): HealthResult[] {
  const hook = path.join(runtimeDir(), "hook.js");
  const status = path.join(runtimeDir(), "statusline.js");
  const node = nodeBin();
  const mock = {
    prompt: "health-check ping",
    model: { id: "test-model", display_name: "test-model" },
    session_id: "health",
  };
  const results = [
    healthCheckHook(node, hook, "beforeSubmitPrompt", mock),
    healthCheckHook(node, hook, "postToolUse", { ...mock, tool: "Read" }),
  ];
  if (fs.existsSync(status)) {
    results.push(healthCheckStatusline(node, status));
  }
  return results;
}

export function run(mode: InstallMode): number {
  const root = repoRoot();
  const agents = detectAgents();

  if (mode === "uninstall") {
    for (const agent of agents) {
      if (!agent.installed) {
        print(agent.skipReason ?? `Agent ${agent.label} not installed — skipping`);
        continue;
      }
      uninstallAgent(agent);
    }
    return 0;
  }

  if (mode !== "dry-run") {
    installRuntime(root);
  }

  const diffs: string[] = [];
  for (const agent of agents) {
    if (!agent.installed) {
      print(agent.skipReason ?? `Agent ${agent.label} not installed — skipping`);
      continue;
    }
    print(`Detected ${agent.label}`);
    if (agent.name === "cursor") diffs.push(...installCursor(mode, root));
    if (agent.name === "claude") diffs.push(...installClaude(mode, root));
    if (agent.name === "codex") diffs.push(...installCodex(mode, root));
  }

  if (mode === "dry-run") {
    print("\n--- dry-run diffs ---");
    print(diffs.join("\n\n") || "(no file changes)");
    return 0;
  }

  const health = runHealth();
  print(formatHealthReport(health));
  if (health.some((h) => !h.ok)) return 1;

  if (mode === "install") {
    print("\nReload Cursor (Developer: Reload Window) if Cursor was installed.");
    print("Codex users: run `coachray report` instead of a custom status line.");
  }
  return 0;
}

export function report(): number {
  print(buildReport(7));
  return 0;
}
