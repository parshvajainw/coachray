#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { processHookEvent } from "./engine";
import { coachrayHome, runtimeDir } from "./core/paths";

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    process.stdin.on("data", (c) => chunks.push(Buffer.from(c)));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    setTimeout(() => resolve(Buffer.concat(chunks).toString("utf8")), 2000);
  });
}

function repoRootFromRuntime(): string {
  const marker = path.join(runtimeDir(), "REPO_ROOT");
  if (fs.existsSync(marker)) return fs.readFileSync(marker, "utf8").trim();
  return coachrayHome();
}

async function main(): Promise<void> {
  const eventName = process.argv[2] || "unknown";
  const rawText = (await readStdin()).trim() || "{}";
  let raw: Record<string, unknown> = {};
  try {
    raw = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    process.stdout.write(`${JSON.stringify({ permission: "allow" })}\n`);
    process.exit(0);
    return;
  }

  const monitorsDir = path.join(repoRootFromRuntime(), "catalog", "monitors");
  const { decision } = processHookEvent({ eventName, raw, monitorsDir });

  const out: Record<string, unknown> = {};
  if (decision.permission) out.permission = decision.permission;
  if (decision.user_message) out.user_message = decision.user_message;
  if (decision.agent_message) out.agent_message = decision.agent_message;
  if (decision.additional_context) out.additional_context = decision.additional_context;
  if (decision.followup_message) out.followup_message = decision.followup_message;

  process.stdout.write(`${JSON.stringify(out)}\n`);
  if (decision.permission === "deny") process.exit(2);
  process.exit(0);
}

main().catch(() => {
  process.stdout.write(`${JSON.stringify({ permission: "allow" })}\n`);
  process.exit(0);
});
