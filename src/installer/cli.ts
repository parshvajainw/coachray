#!/usr/bin/env node
import { report, run, type InstallMode } from "./install";

function usage(): string {
  return `CoachRay — local agent ops for Cursor, Claude Code, and Codex

Usage:
  coachray install [--dry-run]
  coachray uninstall
  coachray repair
  coachray report

Flags:
  --dry-run     Print unified diffs; write nothing
  --uninstall   Restore latest backup per agent
  --repair      Re-merge CoachRay entries and health-check
`;
}

function main(): void {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === "help" || cmd === "--help" || cmd === "-h") {
    process.stdout.write(usage());
    process.exit(0);
  }

  if (cmd === "report") {
    process.exit(report());
  }

  let mode: InstallMode = "install";
  if (cmd === "uninstall" || args.includes("--uninstall")) mode = "uninstall";
  else if (cmd === "repair" || args.includes("--repair")) mode = "repair";
  else if (cmd === "install" && args.includes("--dry-run")) mode = "dry-run";
  else if (cmd === "--dry-run") mode = "dry-run";
  else if (cmd !== "install") {
    process.stderr.write(`Unknown command: ${cmd}\n${usage()}`);
    process.exit(1);
  }

  process.exit(run(mode));
}

main();
