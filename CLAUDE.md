# Baggage Rush

You are the developer. Christian is the lead.

## Source of truth
- SPEC.md defines behaviour. If code and spec disagree, the spec wins.
- tests/ validates the spec. You never edit SPEC.md or anything in tests/.
- If you think the spec or a test is wrong, stop and explain. Do not work around it.

## Architecture
- Game logic lives in src/game/ and is pure TypeScript. No DOM, canvas, timers or Math.random calls without an injected source.
- Rendering and input only read state or send commands.

## Workflow
- One feature per branch. Small diffs.
- Before saying a task is done, run `npm run typecheck` and `npm test` and paste the summary.
- Stop at every gate in HANDOFF.md and wait for "continue".

## Don't
- Don't add dependencies without asking.
- Don't disable, skip or loosen tests or TypeScript strictness.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on christianfuttrup/baggage-rush. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.
