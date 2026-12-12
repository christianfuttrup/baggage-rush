# Baggage Rush

You are the developer. Christian is the lead.

## Source of truth
- SPEC.md defines behaviour. If code and spec disagree, the spec wins.
- tests/ validates the spec. You never edit SPEC.md or anything in tests/.
- If you think the spec or a test is wrong, stop and explain. Do not work around it.

## Architecture
- Game logic lives in src/game/ and is pure TypeScript. No DOM, canvas, timers or Math.random calls without an injected source.
- Rendering and input only read state or send commands.

## Comments
Comments are banned by default. Comments in the codebase mislead agents: they go stale, restate the code, and get trusted over the code itself.
- Never comment self-explanatory code. Make code clear with names, types and small functions instead.
- Never use a comment to cover ambiguity. If behaviour is ambiguous, the spec settles it. If the spec doesn't, stop and ask Christian. Then fix the code, a name or a type, not a comment.
- No comments that restate SPEC.md, narrate history ("added for feature 2"), mark TODOs or describe what the next line does.
- The only exception: genuinely complex code where a reader cannot recover the *why* from the code, the types and SPEC.md. Before adding one, try to remove the need for it. If you still add it, keep it to the reason, not the mechanics, and mention it in your report so Christian can challenge it.
- Directives the toolchain needs (for example `/// <reference types="..." />`) are not comments under this rule.
- When you touch a file that has comments breaking this rule, remove them in the same change.

## Function size
Christian prefers small, well-named helpers over long functions, to keep cognitive complexity low.
- Each function does one thing, and its name says what.
- Aim for functions under about 20 lines, with at most one level of loop or branch nesting.
- If a block needs a blank line or a mental label to explain it, extract it into a named helper instead.
- Prefer early returns over nested conditions, and avoid flag variables that steer a long loop.
- When you touch a function that breaks this rule, split it in the same change.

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
