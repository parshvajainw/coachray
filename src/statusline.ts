#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readEvents } from "./core/ledger";
import { latestHints } from "./engine/report";

function readStdinSync(): string {
  try {
    if (process.stdin.isTTY) return "";
    return fs.readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

function runWrapped(payload: string): string {
  const wrapFile = path.join(os.homedir(), ".coachray", "statusline-wrap.txt");
  if (!fs.existsSync(wrapFile)) return "";
  const cmd = fs.readFileSync(wrapFile, "utf8").trim();
  if (!cmd) return "";
  try {
    const result = spawnSync(cmd, {
      input: payload,
      encoding: "utf8",
      timeout: 1500,
      shell: true,
      windowsHide: true,
    });
    return (result.stdout ?? "").trim();
  } catch {
    return "";
  }
}

function main(): void {
  const raw = readStdinSync().trim();
  let payload: Record<string, unknown> = {};
  try {
    if (raw) payload = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  const modelObj = payload.model as Record<string, unknown> | undefined;
  const ctx = payload.context_window as Record<string, unknown> | undefined;
  const model =
    (typeof modelObj?.display_name === "string" && modelObj.display_name) ||
    (typeof modelObj?.id === "string" && modelObj.id) ||
    "model";
  const pctRaw = ctx?.used_percentage;
  const pct = typeof pctRaw === "number" ? Math.round(pctRaw) : 0;

  const events = readEvents();
  const hints = latestHints(events);
  const hintStr = hints.length ? ` | hints: ${hints.join(",")}` : "";
  const repeatsToday = events.filter((e) => {
    if (!e.promptHash) return false;
    return e.ts.slice(0, 10) === new Date().toISOString().slice(0, 10);
  }).length;

  const wrapped = runWrapped(raw);
  const line = `[${model}] ctx ${pct}% | events ${repeatsToday}${hintStr}`;
  process.stdout.write(wrapped ? `${wrapped}\n${line}\n` : `${line}\n`);
}

main();
