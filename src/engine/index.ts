import path from "node:path";
import { loadMonitorSpecs, runMonitors } from "./monitors";
import { draftSkillFromRepeat } from "./skill-drafter";
import { appendEvent, toLedgerEvent } from "../core/ledger";
import type { Finding, HookDecision, LedgerEvent } from "../core/types";

export function catalogMonitorsDir(repoRoot: string): string {
  return path.join(repoRoot, "catalog", "monitors");
}

export function processHookEvent(opts: {
  eventName: string;
  raw: Record<string, unknown>;
  monitorsDir: string;
}): { event: LedgerEvent; decision: HookDecision } {
  const event = toLedgerEvent(opts.eventName, opts.raw);
  appendEvent(event);
  const specs = loadMonitorSpecs(opts.monitorsDir);
  const findings = runMonitors(specs, event);
  for (const f of findings) {
    if (f.action === "draft") {
      draftSkillFromRepeat(event);
    }
  }
  return { event, decision: findingsToDecision(findings) };
}

export function findingsToDecision(findings: Finding[]): HookDecision {
  const block = findings.find((f) => f.action === "block");
  const ask = findings.find((f) => f.action === "ask");
  const nudge = findings.find((f) => f.action === "nudge" || f.action === "draft");
  const message = findings.map((f) => `[${f.monitorId}] ${f.message}`).join(" ");

  if (block) {
    return {
      permission: "deny",
      user_message: message,
      agent_message: message,
      findings,
    };
  }
  if (ask) {
    return {
      permission: "ask",
      user_message: message,
      agent_message: message,
      findings,
    };
  }
  if (nudge) {
    return {
      permission: "allow",
      additional_context: message,
      followup_message: message,
      user_message: message,
      agent_message: message,
      findings,
    };
  }
  return { permission: "allow", findings };
}
