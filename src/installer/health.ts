import { spawnSync } from "node:child_process";
import path from "node:path";

export type HealthResult = {
  name: string;
  ok: boolean;
  command: string;
  json: string;
  stdout: string;
  stderr: string;
  status: number | null;
};

export function healthCheckHook(
  nodeBin: string,
  hookJs: string,
  eventName: string,
  mock: Record<string, unknown>
): HealthResult {
  const json = JSON.stringify(mock);
  const command = `${nodeBin} ${hookJs} ${eventName}`;
  const result = spawnSync(nodeBin, [hookJs, eventName], {
    input: json,
    encoding: "utf8",
    timeout: 8000,
    windowsHide: true,
  });
  const stdout = result.stdout ?? "";
  let parsed = false;
  try {
    JSON.parse(stdout.trim().split(/\n/).pop() || "{}");
    parsed = true;
  } catch {
    parsed = false;
  }
  const ok = result.status === 0 && parsed;
  return {
    name: eventName,
    ok,
    command,
    json,
    stdout,
    stderr: result.stderr ?? "",
    status: result.status,
  };
}

export function healthCheckStatusline(nodeBin: string, statuslineJs: string): HealthResult {
  const json = JSON.stringify({
    model: { display_name: "test-model" },
    context_window: { used_percentage: 12 },
  });
  const command = `${nodeBin} ${statuslineJs}`;
  const result = spawnSync(nodeBin, [statuslineJs], {
    input: json,
    encoding: "utf8",
    timeout: 8000,
    windowsHide: true,
  });
  const stdout = (result.stdout ?? "").trim();
  const ok = result.status === 0 && stdout.length > 0;
  return {
    name: "statusline",
    ok,
    command,
    json,
    stdout,
    stderr: result.stderr ?? "",
    status: result.status,
  };
}

export function formatHealthReport(results: HealthResult[]): string {
  const lines = ["CoachRay health-check"];
  for (const r of results) {
    lines.push(`${r.ok ? "GREEN" : "RED"}  ${r.name}`);
    if (!r.ok) {
      lines.push(`  command: ${r.command}`);
      lines.push(`  json: ${r.json}`);
      lines.push(`  status: ${r.status}`);
      lines.push(`  stdout: ${r.stdout.trim()}`);
      lines.push(`  stderr: ${r.stderr.trim()}`);
    }
  }
  return lines.join("\n");
}

export function hookJsPath(runtime: string): string {
  return path.join(runtime, "hook.js");
}

export function statuslineJsPath(runtime: string): string {
  return path.join(runtime, "statusline.js");
}
