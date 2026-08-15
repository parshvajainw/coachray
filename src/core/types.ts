export type MonitorAction = "block" | "ask" | "nudge" | "draft" | "allow";

export type AgentName = "cursor" | "claude" | "codex";

export type TaskClass = "nit" | "format" | "rename" | "feature" | "unknown";

export interface LedgerEvent {
  ts: string;
  agent?: AgentName | string;
  event: string;
  sessionId?: string;
  promptHash?: string;
  model?: string;
  effort?: string;
  filesChanged?: number;
  linesChanged?: number;
  taskClass?: TaskClass | string;
  tool?: string;
  target?: string;
  contextUsedPct?: number;
  fileRead?: string;
  command?: string;
  secretHit?: boolean;
}

export interface Finding {
  monitorId: string;
  action: MonitorAction;
  message: string;
}

export interface HookDecision {
  permission?: "allow" | "ask" | "deny";
  user_message?: string;
  agent_message?: string;
  additional_context?: string;
  followup_message?: string;
  findings: Finding[];
}

export interface MonitorSpec {
  id: string;
  action: MonitorAction;
  trigger: string;
  thresholds: Record<string, unknown>;
  example_jsonl: string;
  expected_action: MonitorAction;
}

export const COACHRAY_MARKER = "coachray/runtime";
