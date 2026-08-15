import { claudePaths, codexPaths, cursorPaths, exists } from "../core/paths";

export type DetectedAgent = {
  name: "cursor" | "claude" | "codex";
  label: string;
  installed: boolean;
  skipReason?: string;
};

export function detectAgents(): DetectedAgent[] {
  const cursorInstalled = exists(cursorPaths.root());
  const claudeInstalled = exists(claudePaths.settings());
  const codexInstalled = exists(codexPaths.root());

  return [
    {
      name: "cursor",
      label: "Cursor",
      installed: cursorInstalled,
      skipReason: cursorInstalled
        ? undefined
        : "Agent Cursor not installed — skipping",
    },
    {
      name: "claude",
      label: "Claude Code",
      installed: claudeInstalled,
      skipReason: claudeInstalled
        ? undefined
        : "Agent Claude Code not installed — skipping",
    },
    {
      name: "codex",
      label: "Codex",
      installed: codexInstalled,
      skipReason: codexInstalled
        ? undefined
        : "Agent Codex not installed — skipping",
    },
  ];
}
