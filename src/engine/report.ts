import { readRecentEvents } from "../core/ledger";
import type { LedgerEvent } from "../core/types";

function isHeavy(model?: string): boolean {
  if (!model) return false;
  const m = model.toLowerCase();
  return ["opus", "max", "gpt-5", "o3", "o1"].some((h) => m.includes(h));
}

export function buildReport(days = 7): string {
  const events = readRecentEvents(days);
  const byModel = new Map<string, number>();
  let secrets = 0;
  let heavyTiny = 0;
  const hashes = new Map<string, number>();

  for (const e of events) {
    const model = e.model ?? "unknown";
    byModel.set(model, (byModel.get(model) ?? 0) + 1);
    if (e.secretHit) secrets += 1;
    if (isHeavy(e.model) && (e.filesChanged ?? 99) <= 2) heavyTiny += 1;
    if (e.promptHash) hashes.set(e.promptHash, (hashes.get(e.promptHash) ?? 0) + 1);
  }

  const repeats = [...hashes.values()].filter((n) => n >= 3).length;
  const models = [...byModel.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `  ${k}: ${v}`)
    .join("\n");

  return [
    `CoachRay report (last ${days} days)`,
    `Events: ${events.length}`,
    `Models:\n${models || "  (none)"}`,
    `Heavy-model tiny diffs: ${heavyTiny}`,
    `Repeated prompt shapes (3+): ${repeats}`,
    `Secret-looking hits: ${secrets}`,
    `Hint: switching tiny nits off a heavy model is the usual save.`,
  ].join("\n");
}

export function latestHints(events: LedgerEvent[]): string[] {
  const last = events.slice(-20);
  const hints: string[] = [];
  if (last.some((e) => e.secretHit)) hints.push("secret");
  if (last.some((e) => (e.contextUsedPct ?? 0) > 80)) hints.push("ctx");
  const hashes = new Map<string, number>();
  for (const e of last) {
    if (e.promptHash) hashes.set(e.promptHash, (hashes.get(e.promptHash) ?? 0) + 1);
  }
  if ([...hashes.values()].some((n) => n >= 3)) hints.push("repeat");
  return hints;
}
