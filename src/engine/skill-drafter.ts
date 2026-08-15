import fs from "node:fs";
import path from "node:path";
import { draftsDir, ensureDir } from "../core/paths";
import type { LedgerEvent } from "../core/types";

export function draftSkillFromRepeat(event: LedgerEvent): string {
  const dir = draftsDir();
  ensureDir(dir);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(dir, `repeat-${stamp}.md`);
  const body = `---
name: drafted-repeat-task
description: Auto-drafted by CoachRay from a repeated prompt shape. Review, rename, and accept into your skills dir.
---

# Drafted repeat task

## title
Repeated task (review me)

## triggers
- Repeated prompt hash: \`${event.promptHash ?? "unknown"}\`
- Event: ${event.event}

## instructions
- Encode the repeated workflow as a reusable skill.
- Keep steps short. Point at repo conventions instead of restating them.
- After accepting, delete this draft.

## examples
- prompt: (redacted / hashed)
- expected behavior: follow this skill instead of re-explaining the task

## anti-patterns
- Do not paste secrets into the skill.
- Do not keep the generic name after accepting.
`;
  fs.writeFileSync(file, body, "utf8");
  return file;
}
