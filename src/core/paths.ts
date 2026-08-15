import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function homeDir(): string {
  return os.homedir();
}

export function joinHome(...parts: string[]): string {
  return path.join(homeDir(), ...parts);
}

export function coachrayHome(): string {
  return joinHome(".coachray");
}

export function eventsPath(): string {
  return path.join(coachrayHome(), "events.jsonl");
}

export function saltPath(): string {
  return path.join(coachrayHome(), "salt");
}

export function draftsDir(): string {
  return path.join(coachrayHome(), "drafts");
}

export function runtimeDir(): string {
  return path.join(coachrayHome(), "runtime");
}

export function backupsDir(agent: string): string {
  return path.join(coachrayHome(), "backups", agent);
}

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export function exists(p: string): boolean {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

/** Cursor — skip unless ~/.cursor/ exists. */
export const cursorPaths = {
  root: () => joinHome(".cursor"),
  hooks: () => joinHome(".cursor", "hooks.json"),
  cliConfig: () => joinHome(".cursor", "cli-config.json"),
  pluginsLocal: () => joinHome(".cursor", "plugins", "local"),
};

/** Claude Code — skip unless ~/.claude/settings.json exists. */
export const claudePaths = {
  settings: () => joinHome(".claude", "settings.json"),
  root: () => joinHome(".claude"),
};

/** Codex — skip unless ~/.agents/ exists. */
export const codexPaths = {
  root: () => joinHome(".agents"),
  marketplace: () => joinHome(".agents", "plugins", "marketplace.json"),
  skills: () => joinHome(".agents", "skills"),
};

export function telemetryQuiet(): boolean {
  return process.env.COACHRAY_NO_TELEMETRY === "1";
}

export function logInfo(message: string): void {
  if (telemetryQuiet()) return;
  process.stderr.write(`${message}\n`);
}
