import { COACHRAY_MARKER } from "../core/types";

export function unifiedDiff(fromPath: string, before: string, after: string): string {
  const a = before.split(/\r?\n/);
  const b = after.split(/\r?\n/);
  const lines = [`--- ${fromPath}`, `+++ ${fromPath}.proposed`];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    if (a[i] === b[i]) continue;
    if (a[i] != null) lines.push(`-${a[i]}`);
    if (b[i] != null) lines.push(`+${b[i]}`);
  }
  if (lines.length === 2) lines.push(" (no changes)");
  return lines.join("\n");
}

export function isCoachRayCommand(command: unknown): boolean {
  return typeof command === "string" && command.includes(COACHRAY_MARKER);
}

export function mergeCursorHooks(
  existing: Record<string, unknown>,
  hookCommand: (event: string) => string
): Record<string, unknown> {
  const events = [
    "beforeSubmitPrompt",
    "postToolUse",
    "afterFileEdit",
    "beforeReadFile",
    "beforeShellExecution",
    "sessionEnd",
  ];
  const hooks = {
    ...(((existing.hooks as Record<string, unknown>) ?? {}) as Record<string, unknown[]>),
  } as Record<string, unknown[]>;

  for (const event of events) {
    const list = Array.isArray(hooks[event]) ? [...hooks[event]] : [];
    const filtered = list.filter((item) => {
      const cmd = (item as { command?: string }).command;
      return !isCoachRayCommand(cmd);
    });
    filtered.push({ command: hookCommand(event), timeout: 8 });
    hooks[event] = filtered;
  }

  return { ...existing, version: existing.version ?? 1, hooks };
}

export function mergeCursorCliConfig(
  existing: Record<string, unknown>,
  statuslineCommand: string
): Record<string, unknown> {
  const prev = existing.statusLine as { padding?: number; command?: string } | undefined;
  return {
    ...existing,
    statusLine: {
      type: "command",
      command: statuslineCommand,
      padding: prev?.padding ?? 2,
    },
  };
}

export function mergeClaudeSettings(
  existing: Record<string, unknown>,
  hookCommand: (event: string) => string,
  statuslineCommand: string
): Record<string, unknown> {
  const map: Record<string, string> = {
    UserPromptSubmit: "beforeSubmitPrompt",
    PostToolUse: "postToolUse",
    PreToolUse: "preToolUse",
    SessionEnd: "sessionEnd",
  };
  const hooksRoot = {
    ...(((existing.hooks as Record<string, unknown>) ?? {}) as Record<string, unknown[]>),
  } as Record<string, unknown[]>;

  for (const [claudeEvent, internal] of Object.entries(map)) {
    const list = Array.isArray(hooksRoot[claudeEvent]) ? [...hooksRoot[claudeEvent]] : [];
    const filtered = list.filter((item) => {
      const nested = (item as { hooks?: { command?: string }[] }).hooks;
      const cmd = nested?.[0]?.command ?? (item as { command?: string }).command;
      return !isCoachRayCommand(cmd);
    });
    filtered.push({
      hooks: [{ type: "command", command: hookCommand(internal), timeout: 8 }],
    });
    hooksRoot[claudeEvent] = filtered;
  }

  return {
    ...existing,
    hooks: hooksRoot,
    statusLine: {
      type: "command",
      command: statuslineCommand,
    },
  };
}

export function mergeCodexMarketplace(
  existing: Record<string, unknown>,
  pluginPath: string
): Record<string, unknown> {
  const plugins = Array.isArray(existing.plugins) ? [...existing.plugins] : [];
  const filtered = plugins.filter((p) => {
    const name = (p as { name?: string }).name;
    return name !== "coachray";
  });
  filtered.push({
    name: "coachray",
    source: { source: "local", path: pluginPath.replace(/\\/g, "/") },
    description: "CoachRay local agent ops",
  });
  return { ...existing, name: existing.name ?? "local", plugins: filtered };
}
