---
name: draft-skill
description: Turn a repeated task into a portable SKILL.md and place it in the right skills directory after the user accepts. Use when CoachRay drafts a skill or the user asks to save a workflow as a skill.
---

# Draft skill

## title
Draft a skill from a repeated task

## triggers
- keywords: draft skill, save this workflow, repeated prompt, make a skill
- tool patterns: Write to `~/.coachray/drafts/` then copy into `.cursor/skills`, `~/.claude/skills`, or `~/.agents/skills`

## instructions
- Read the latest file in `~/.coachray/drafts/`.
- Ask the user to accept before copying into an agent skills directory.
- Keep SKILL.md portable: `name` and `description` frontmatter only, plus title, triggers, instructions, examples, anti-patterns.
- Do not add Cursor-only or Claude-only frontmatter.

## examples
- prompt: "Turn this repeated lint-fix into a skill"
  expected behavior: Draft SKILL.md, show it, wait for accept, copy to the detected skills dir.
- prompt: "Accept the CoachRay draft"
  expected behavior: Copy the newest draft into the agent's skills folder and say where it landed.

## anti-patterns
- Do not auto-write into skills dirs without explicit accept.
- Do not include secrets or machine-specific paths in the skill body.
- Do not create Cursor `.mdc` rules when a SKILL.md will do.
