# Handoff: Baggage Rush (spec-first with a guarded coding agent)

## Why this project exists

Christian starts as Development Lead at PICit. The role owns AI-native development across R&D, repository instructions and guardrails for coding agents, spec-driven workflows where AI-generated code is validated independently, CI/CD, automated tests and release quality.

This one-evening project rehearses exactly that workflow on a small HTML5 game. The game is the vehicle. The process is the deliverable.

Roles:

- Christian is the lead. He writes the spec and the tests, reviews PRs and changes direction only through the spec or the instructions.
- The agent is the developer. It implements against the spec and never edits the spec or the tests.

## The game

Baggage Rush is an arcade game. Suitcases with destination tags (for example CPH, LHR, AAR) travel along a main belt. The player flips diverters with keys 1-3 or a click so each suitcase reaches the matching gate. A wrong sort costs a life. Speed increases every 30 seconds. The game ends at zero lives and shows score and highscore.

## Stack

- Vite + TypeScript (strict)
- Canvas 2D, no framework, no game engine
- Vitest for tests
- GitHub Actions for CI, GitHub Pages for deploy

Architecture rule: all game logic lives in a pure TypeScript module (`src/game/`) with no DOM or canvas access. Rendering and input live in `src/render/` and `src/input/` and only read state or send commands. This is what makes the logic testable from the spec.

## Plan (about 3.5 hours)

Each phase ends at a gate. The agent stops at each gate and waits for Christian to say "continue".

### Phase 0. Scaffold (agent, 10 min)

- Vite + TypeScript project, Vitest configured, `npm run typecheck`, `npm test`, `npm run build` all work.
- Empty `SPEC.md` from the template below, `README.md`, `.gitignore`.
- Folder layout: `src/game/`, `src/render/`, `src/input/`, `tests/`.
- **Gate:** Christian checks the scaffold.

### Phase 1. Spec (Christian, 45 min)

Christian writes `SPEC.md`. The agent does nothing in this phase except answer questions if asked.

### Phase 2. Independent validation (Christian, 45 min)

Christian writes Vitest tests in `tests/` from `SPEC.md` before any game logic exists. All tests should fail at the end of this phase.

Optional variant: a separate agent session writes the tests, given only `SPEC.md` and the public API signatures. It must not see any implementation.

### Phase 3. Guardrails (agent + Christian, 30 min)

- Agent writes `CLAUDE.md` with the repo instructions below.
- Agent adds the protection hook below.
- Christian tests the hook by asking the agent to edit a test. The edit must be blocked.
- **Gate:** Christian confirms the hook blocks edits.

### Phase 4. Build (agent, 60 min)

- One feature per branch and PR, in the order the spec lists them.
- Before declaring a feature done, the agent runs typecheck and tests and reports the result.
- If a test looks wrong, the agent stops and says why. It does not work around it.
- **Gate after each PR:** Christian reviews and merges.

### Phase 5. CI/CD (agent, 30 min)

- GitHub Actions workflow on push and PR: install, typecheck, test, build.
- Deploy to GitHub Pages on merge to main.
- **Gate:** green pipeline and a playable link.

### Phase 6. Retro (Christian, 10 min)

Christian fills in `RETRO.md` (template below).

## Repo instructions (content for CLAUDE.md)

````markdown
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
````

## Protection hook

`.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          { "type": "command", "command": "node .claude/hooks/protect-spec.mjs" }
        ]
      }
    ]
  }
}
```

`.claude/hooks/protect-spec.mjs`:

```js
let input = "";
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  const path = (JSON.parse(input).tool_input?.file_path ?? "").replace(/\\/g, "/");
  if (/(^|\/)tests\//.test(path) || /(^|\/)SPEC\.md$/.test(path)) {
    console.error("Blocked: SPEC.md and tests/ are owned by the lead. Explain the problem instead.");
    process.exit(2);
  }
  process.exit(0);
});
```

Enable the hook only after Phase 2, since Christian writes the tests himself.

## SPEC.md template

```markdown
# Baggage Rush spec

## Public API (src/game/)
<!-- e.g. createGame(seed), tick(state, dtMs), setDiverter(state, index, on) -->

## Rules
### R1 Spawning
Given ... When ... Then ...

### R2 Movement

### R3 Diverters

### R4 Sorting (correct and wrong)

### R5 Lives and game over

### R6 Speed ramp

### R7 Score and highscore

## Out of scope
<!-- sound, particles, mobile -->

## Feature order for the build
1. ...
```

Seeds Christian can accept or change:

- Spawning is driven by an injected seed so tests are deterministic.
- Movement uses delta time, not frame count.
- Speed increases every 30 seconds of play time.
- Highscore persists in localStorage (rendering layer, not game logic).

## RETRO.md template

```markdown
# Retro

## Where the agent drifted from the spec

## Where the guardrails caught something

## Where the guardrails were missing

## What I would put in a team playbook at PICit

## Rough numbers
- PRs merged:
- Time from first commit to deployed:
- Tests that failed after "done" was claimed:
```

## Definition of done

- Spec, tests, CLAUDE.md and hook in the repo.
- All tests green in CI.
- Game deployed and playable on GitHub Pages.
- RETRO.md filled in.
