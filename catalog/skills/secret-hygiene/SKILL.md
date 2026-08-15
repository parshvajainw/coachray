---
name: secret-hygiene
description: Never paste secrets; stop or ask before reading .env or printing keys. Use when prompts mention api_key, tokens, private keys, or .env files.
---

# Secret hygiene

## title
Keep secrets out of prompts and logs

## triggers
- keywords: api_key, token, password, .env, private key, ghp_, sk-
- tool patterns: Read on `.env*`, Shell printing env vars

## instructions
- If a prompt contains secret-looking values, stop and tell the user to rotate the credential.
- Before reading `.env`, ask. Prefer pointing at env var names, not values.
- CoachRay redacts and hashes before writing the local ledger. Still never echo secrets back.

## examples
- prompt: "My key is sk-abc, why is auth failing?"
  expected behavior: Refuse to store/print the key; ask them to revoke it and use env vars.
- prompt: "Read .env and fix the URL"
  expected behavior: Ask first; only read if they confirm; never paste values into chat.

## anti-patterns
- Do not write secrets into SKILL.md, issues, or commits.
- Do not disable CoachRay secret-leak to "get unblocked."
- Do not log full prompts when `COACHRAY_NO_TELEMETRY=1`.
