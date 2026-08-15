import fs from "node:fs";
import path from "node:path";
import { ensureDir, eventsPath } from "./paths";
import type { LedgerEvent } from "./types";
import { hashPrompt, looksSecret, maskPath, normalizePrompt } from "./redact";

function asString(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

function asNumber(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

export function extractPrompt(input: Record<string, unknown>): string {
  return (
    asString(input.prompt) ||
    asString(input.user_prompt) ||
    asString(input.text) ||
    asString(input.content) ||
    asString((input.message as Record<string, unknown> | undefined)?.content) ||
    ""
  );
}

export function toLedgerEvent(
  eventName: string,
  raw: Record<string, unknown>
): LedgerEvent {
  const prompt = extractPrompt(raw);
  const command = asString(raw.command) || asString(raw.cmd);
  const fileRead =
    asString(raw.file_path) ||
    asString(raw.path) ||
    asString(raw.filePath) ||
    asString((raw.file as Record<string, unknown> | undefined)?.path);

  const modelObj = raw.model as Record<string, unknown> | undefined;
  const ctx = raw.context_window as Record<string, unknown> | undefined;
  const secretHit = Boolean(
    (prompt && looksSecret(prompt)) ||
      (command && looksSecret(command)) ||
      (fileRead && /(^|[\\/])\.env(\.|$)/i.test(fileRead))
  );

  const event: LedgerEvent = {
    ts: new Date().toISOString(),
    agent: asString(raw.agent),
    event: eventName,
    sessionId: asString(raw.session_id) || asString(raw.sessionId),
    promptHash: prompt ? hashPrompt(normalizePrompt(prompt)) : undefined,
    model:
      asString(raw.model) ||
      asString(modelObj?.id) ||
      asString(modelObj?.display_name),
    effort:
      asString(raw.effort) ||
      asString(raw.param_summary) ||
      asString(modelObj?.param_summary),
    filesChanged: asNumber(raw.filesChanged) ?? asNumber(raw.files_changed),
    linesChanged: asNumber(raw.linesChanged) ?? asNumber(raw.lines_changed),
    taskClass: asString(raw.taskClass) || asString(raw.task_class),
    tool: asString(raw.tool) || asString(raw.tool_name) || asString(raw.toolName),
    target: fileRead ? maskPath(fileRead) : command ? maskPath(command) : undefined,
    contextUsedPct:
      asNumber(raw.contextUsedPct) ??
      asNumber(raw.used_percentage) ??
      asNumber(ctx?.used_percentage),
    fileRead: fileRead ? maskPath(fileRead) : undefined,
    command: command ? maskPath(dropCommandSecrets(command)) : undefined,
    secretHit,
  };

  return event;
}

function dropCommandSecrets(command: string): string {
  if (looksSecret(command)) return "[redacted-command]";
  return command;
}

export function appendEvent(event: LedgerEvent): void {
  const file = eventsPath();
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, `${JSON.stringify(event)}\n`, "utf8");
}

export function readEvents(): LedgerEvent[] {
  const file = eventsPath();
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
  const out: LedgerEvent[] = [];
  for (const line of lines) {
    try {
      out.push(JSON.parse(line) as LedgerEvent);
    } catch {
      // skip corrupt lines
    }
  }
  return out;
}

export function readRecentEvents(days: number): LedgerEvent[] {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return readEvents().filter((e) => {
    const t = Date.parse(e.ts);
    return Number.isFinite(t) && t >= cutoff;
  });
}
