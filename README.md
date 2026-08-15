# CoachRay

Local senior-engineer sidecar for **Cursor**, **Claude Code**, and **Codex**.

The npm package and GitHub repo are **`coachray`**. The product name is **CoachRay**.

CoachRay watches prompts, tools, and model/effort choice on your machine. It scores ROI and security, drafts skills from repeated work, and prints a live status line (Cursor and Claude Code). Nothing is uploaded.

## One-shot install

```bash
npx --yes github:parshvajainw/coachray install
```

Or from a clone:

```bash
npm install
npm run build
node dist/installer/cli.js install
```

Then in Cursor: **Developer: Reload Window**.

### Flags

| Command | What it does |
|---|---|
| `coachray install` | Detect agents, copy plugins, merge hooks, health-check |
| `coachray install --dry-run` | Print unified diffs; write nothing |
| `coachray repair` | Re-merge CoachRay entries and health-check |
| `coachray uninstall` | Restore the latest backup per agent |
| `coachray report` | Session/week summary from the local ledger |

Missing agents print `Agent X not installed — skipping`. Paths are never guessed.

**Codex** has no custom status line in V1. Use `coachray report`.

## What gets installed

- Runtime + catalog → `~/.coachray/` (Windows: `%USERPROFILE%\.coachray\`)
- Cursor plugin → `~/.cursor/plugins/local/coachray/` plus merged `hooks.json` and `cli-config.json` statusLine
- Claude Code → plugin + skills under `~/.claude/`, merged `settings.json` hooks + statusLine
- Codex → skills under `~/.agents/skills/`, marketplace entry, hooks via the plugin (no statusLine)

Existing hooks/settings are **merged**, not overwritten. Timestamped backups live in `~/.coachray/backups/<agent>/`.

## Hooks

Hooks speak **JSON over stdin/stdout**. They can allow, ask, deny, or attach a nudge. Fail-open unless a monitor action is `block` (exit `2`).

## Privacy

Before writing `~/.coachray/events.jsonl`, CoachRay hashes prompts with a local salt, drops secret-looking values, and masks paths. Set `COACHRAY_NO_TELEMETRY=1` to skip non-essential logs. There is no network telemetry.

## Marketplace-shaped repo

This repo is a plugin marketplace: each plugin bundles hooks, skills, and a manifest.

- `.cursor-plugin/marketplace.json`
- `.claude-plugin/marketplace.json`
- `.agents/plugins/marketplace.json`

Cursor and Codex auto-discover `SKILL.md`. Skills are portable Agent Skills (`name` + `description` only in frontmatter).

## Monitors

YAML in `catalog/monitors/` (`model-roi`, `repeat-prompt`, `secret-leak`, `waste-loop`, `context-bloat`). Each spec has trigger, thresholds, example JSONL, and expected action. Tests live in `tests/monitors/`.

## Development

```bash
npm test
node dist/installer/cli.js install --dry-run
```

Requires Node 20+.

## License

MIT
