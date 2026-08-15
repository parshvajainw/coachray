---
name: coachray-report
description: Summarize local CoachRay usage, model ROI, repeated prompts, and blocked secrets. Use when the user asks for usage, cost, ROI, or coachray report.
---

# CoachRay report

## title
CoachRay usage report

## triggers
- keywords: usage, tokens, cost, ROI, report, coachray
- tool patterns: none required; read `~/.coachray/events.jsonl` via `coachray report`

## instructions
- Run `coachray report` (or read the local ledger) instead of guessing spend.
- Summarize events by model, heavy-model tiny diffs, repeated prompt shapes, and secret hits.
- Recommend dropping model/effort for nits when the ROI monitor has fired.
- Never print raw prompts or secrets. The ledger only stores hashes.

## examples
- prompt: "How much am I burning on Opus this week?"
  expected behavior: Run the report, quote heavy-tiny count, suggest a cheaper model for nits.
- prompt: "Show my CoachRay stats"
  expected behavior: Print the seven-day summary from `coachray report`.

## anti-patterns
- Do not invent dollar amounts. Hooks do not expose billing.
- Do not dump `events.jsonl` verbatim into chat.
- Do not upload the ledger anywhere.
