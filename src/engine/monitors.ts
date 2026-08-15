import fs from "node:fs";
import path from "node:path";
import { parseYaml } from "../core/yaml";
import type { Finding, LedgerEvent, MonitorAction, MonitorSpec } from "../core/types";
import { readRecentEvents } from "../core/ledger";

export function loadMonitorSpecs(dir: string): MonitorSpec[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".yaml") || f.endsWith(".yml"))
    .map((f) => {
      const raw = parseYaml(fs.readFileSync(path.join(dir, f), "utf8")) as Record<
        string,
        unknown
      >;
      return {
        id: String(raw.id),
        action: raw.action as MonitorAction,
        trigger: String(raw.trigger ?? ""),
        thresholds: (raw.thresholds ?? {}) as Record<string, unknown>,
        example_jsonl: String(raw.example_jsonl ?? ""),
        expected_action: raw.expected_action as MonitorAction,
      };
    });
}

function asStringList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") return [v];
  return [];
}

function asNumber(v: unknown, fallback: number): number {
  return typeof v === "number" ? v : fallback;
}

function modelIsHeavy(model: string | undefined, heavy: string[]): boolean {
  if (!model) return false;
  const m = model.toLowerCase();
  return heavy.some((h) => m.includes(h.toLowerCase()));
}

function effortIsHigh(effort: string | undefined, high: string[]): boolean {
  if (!effort) return false;
  const e = effort.toLowerCase();
  return high.some((h) => e.includes(h.toLowerCase()));
}

export function evaluateMonitor(
  spec: MonitorSpec,
  event: LedgerEvent,
  history: LedgerEvent[]
): Finding | null {
  const t = spec.thresholds;
  switch (spec.id) {
    case "model-roi": {
      const nit =
        event.taskClass === "nit" ||
        event.taskClass === "format" ||
        event.taskClass === "rename";
      const tiny =
        (event.filesChanged ?? 99) <= asNumber(t.maxFilesChanged, 2) &&
        (event.linesChanged ?? 999) <= asNumber(t.maxLinesChanged, 30);
      if (
        modelIsHeavy(event.model, asStringList(t.heavyModels)) &&
        effortIsHigh(event.effort, asStringList(t.highEffort)) &&
        tiny &&
        (nit || event.taskClass === "unknown" || !event.taskClass)
      ) {
        return {
          monitorId: spec.id,
          action: spec.action,
          message:
            "Heavy model/effort on a tiny change. Switch to a cheaper model for nits.",
        };
      }
      return null;
    }
    case "repeat-prompt": {
      if (!event.promptHash) return null;
      const windowDays = asNumber(t.windowDays, 7);
      const cutoff = Date.now() - windowDays * 86400000;
      const count =
        1 +
        history.filter(
          (e) =>
            e.promptHash === event.promptHash &&
            Date.parse(e.ts) >= cutoff &&
            e.ts !== event.ts
        ).length;
      if (count >= asNumber(t.minRepeats, 3)) {
        return {
          monitorId: spec.id,
          action: spec.action,
          message: `Same prompt shape seen ${count} times. Draft a skill instead of re-prompting.`,
        };
      }
      return null;
    }
    case "secret-leak": {
      const envHit = Boolean(event.fileRead && /(^|[\\/])\.env(\.|$)/i.test(event.fileRead));
      if (event.secretHit || envHit) {
        const action: MonitorAction =
          event.secretHit && spec.action === "block" ? "block" : spec.action;
        return {
          monitorId: spec.id,
          action: envHit && !event.secretHit ? "ask" : action,
          message: envHit
            ? "This looks like a .env read. Confirm before exposing secrets."
            : "Secret-looking value in prompt or command. Do not continue with raw credentials.",
        };
      }
      return null;
    }
    case "waste-loop": {
      if (!event.tool || !event.target) return null;
      const session = event.sessionId;
      const same = history.filter(
        (e) =>
          e.tool === event.tool &&
          e.target === event.target &&
          (!session || e.sessionId === session)
      );
      if (same.length + 1 >= asNumber(t.minRepeats, 3)) {
        return {
          monitorId: spec.id,
          action: spec.action,
          message: "Same tool+target repeated in this session. Stop and re-plan.",
        };
      }
      return null;
    }
    case "context-bloat": {
      const pct = event.contextUsedPct ?? 0;
      if (pct > asNumber(t.maxUsedPct, 80)) {
        return {
          monitorId: spec.id,
          action: spec.action,
          message: `Context window at ${pct}%. Compact or split the task.`,
        };
      }
      return null;
    }
    default:
      return null;
  }
}

export function runMonitors(
  specs: MonitorSpec[],
  event: LedgerEvent,
  history?: LedgerEvent[]
): Finding[] {
  const hist = history ?? readRecentEvents(7);
  return specs
    .map((spec) => evaluateMonitor(spec, event, hist))
    .filter((f): f is Finding => Boolean(f));
}
