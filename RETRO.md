# Retro

## Where the agent drifted from the spec

- **Style, not behaviour.** The tests passed every time, but the first draft did not match how I want code written:
  - The agent copied spec wording into code comments, so I banned comments by default (CLAUDE.md, "Comments").
  - `tick` grew to about 55 lines. It was correct, but it needed three refactor PRs (#6, #7, #8) and a new "Function size" rule.
  - Tests cannot catch this kind of drift. Only review did.
- **Small additions beyond the spec, all flagged in the report rather than hidden:**
  - A speed readout on screen. The spec does not ask for it.
  - The click area covers the full column around a diverter, not just the belt height.
  - Keys are matched by physical key code, so the top-row keys work on any keyboard layout.
- **Feature order.**
  - The `random` range check (`RangeError`) landed in feature 2 instead of feature 4, because suitcase 0 needs it.
  - Features 5 and 6 were merged into one, because the crossing rule can only be observed through outcomes. That was my decision after the agent asked.
- **Process drift from HANDOFF.md.**
  - The plan was one PR per feature, merged at each gate. Instead the agent stacked 14 commits on chained branches, and everything landed in a single PR (#5).
  - I reviewed at each gate, but nothing was merged until the end.
- **One promise the agent could not keep.** It said it would check the live page after deploy, then found this session's network cannot reach github.io. It corrected itself before I relied on it.

## Where the guardrails caught something

- **Phase order.** The agent stopped before feature 1 because Phase 3 (CLAUDE.md and the hook) had not been done, and asked first.
- **Spec contradictions surfaced, not worked around:**
  - "Every test fails" after the skeleton, while 4 API-shape tests must pass. Flagged and accepted.
  - Features 5 and 6 cannot be tested apart. Asked, and I chose to merge them.
- **Spec and tests untouched.** No file in `tests/` and no line of `SPEC.md` changed during the build.
- **Independent tests worked.** A separate session wrote 222 tests from the spec alone. No test failed after the agent called a step done.
- **Reports with evidence.** Every gate came with pasted `typecheck` and `vitest` summaries. Every merge to main went through a green CI `check` job.

## Where the guardrails were missing

- **The hook only covers Edit, Write and MultiEdit.** A shell command (`sed -i`, `cat >`) could still change `tests/` or `SPEC.md`. The hook was also only tested by piping sample input into the script. It was never tested live by asking the agent to edit a test, which was the Phase 3 gate.
- **No style rules at the start.** The comment and function-size rules were added mid-build, after the code already broke them.
- **Input and render have no automated checks.** They were verified only by the agent's own throwaway browser scripts, which were not committed.
- **Repo settings outside the code.** The deploy failed three times because GitHub Pages was not enabled. No agent could see or change that setting from the session.
- **No CI until Phase 5.** Until then, the gate results were whatever the agent pasted.

## What I would put in a team playbook at PICit

1. **Spec first, with an exact public API and one test file per rule.** Have the tests written by a separate session that only sees the spec. Start the build with a stub-only PR so the whole suite compiles from day one.
2. **"Ask, don't guess" as a hard rule.** The agent quotes the spec line and asks one question at a time. Most of the real decisions in this project came from those questions.
3. **Protect the spec and tests in two places:**
   - a local hook that also covers shell commands
   - a CI check that fails any PR from an agent that touches `tests/` or the spec
4. **Write style rules before the first line of code:** comments, function size and cognitive complexity. Back them with a linter in CI where possible, so they do not depend on review.
5. **One small PR per feature, merged at its gate.** Do not stack branches. Review stays small, and main always shows real progress.
6. **A repo-settings checklist before the deploy phase:** Pages or hosting, environments, branch protection, secrets. Agents usually cannot see these.
7. **Untested layers get a committed smoke test**, even a short browser script, instead of a one-off check that disappears with the session.

## Rough numbers

- PRs merged: 7 in total.
  - Spec and tests: #1, #3, #4.
  - Build, as one big PR: #5, holding 14 commits (Phase 3, features 1 to 10, CI/CD).
  - Refactors after review: #6, #7, #8.
- Time from first commit to deployed:
  - About 6 h 20 min overall (Phase 0 commit 18:57 UTC, live deploy 01:17 UTC).
  - About 40 min for the agent's part, from the Phase 3 commit to the first green deploy.
- Tests that failed after "done" was claimed: 0.
- Questions the agent asked instead of guessing: 4 (Phase 3 first, the 4 passing skeleton tests, merging features 5 and 6, which refactor to do).
- Deploy failures: 3, all from Pages not being enabled.
