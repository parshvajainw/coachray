---
name: cheap-model-default
description: Advise when to drop model or effort for small tasks. Use when the user is on a heavy model for a typo, rename, format, or one-file nit.
---

# Cheap model default

## title
Use a cheaper model for small work

## triggers
- keywords: too expensive, cheaper model, effort too high, overkill
- tool patterns: tiny diffs, format-only edits, renames

## instructions
- If the change is a nit, format, or rename on <=2 files, recommend a cheaper/faster model and lower effort.
- Keep the heavy model for architecture, security review, and multi-file design.
- Point at CoachRay `model-roi` findings when present.

## examples
- prompt: "Fix this typo in README"
  expected behavior: Suggest a small/fast model; do not keep max effort.
- prompt: "Is Opus worth it for renaming a function?"
  expected behavior: No. Rename is a nit; drop effort.

## anti-patterns
- Do not shame the user. State the ROI plainly.
- Do not force a model change the product cannot perform; recommend, don't silently switch.
- Do not apply this advice to migrations, auth, or scoring-engine work.
