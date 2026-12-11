# Baggage Rush spec

This file mirrors issue christianfuttrup/baggage-rush#2 at the time it was published. If the two disagree, this file wins.

## Problem Statement

Christian is the Development Lead. He wants to rehearse spec-driven development with a guarded coding agent: the lead fixes behaviour in a spec, tests are written from that spec alone, and a separate developer agent implements until those tests pass. The vehicle is a small browser arcade game, Baggage Rush.

For the rehearsal to work, the spec must be precise enough that a test author who has never seen any implementation can write exact, deterministic tests, and a developer agent has no room to invent behaviour. Any gap in the spec becomes either an untestable rule or a silent decision by the agent.

## Solution

Baggage Rush is a single-screen arcade game. Suitcases with destination tags (CPH, LHR, AAR) ride along a main belt. Three diverters sit along the belt, each leading to one gate. The player toggles diverters with keys 1 to 3 or a click so each suitcase leaves the belt at the gate that matches its tag. A wrong gate or a suitcase that reaches the end of the belt costs a life. The belt speeds up every 30 seconds. At zero lives the game stops and shows the score and the highscore.

All game behaviour lives in one pure TypeScript module with a single public entry point. It has no DOM, canvas, timers or ambient randomness. Randomness is injected. Time only advances when the caller passes a delta. The input and render layers only send commands to that module and draw the state it returns.

## User Stories

### Player

1. As a player, I want suitcases to appear at the start of the belt at a steady rhythm, so that I can anticipate the flow.
2. As a player, I want a suitcase on the belt the moment the game starts, so that I am not staring at an empty screen.
3. As a player, I want each suitcase to show its destination code, so that I know which gate it belongs to.
4. As a player, I want each gate labelled with its destination code, so that I can match suitcases to gates at a glance.
5. As a player, I want three diverters, one per destination, so that every destination has exactly one route.
6. As a player, I want to press 1, 2 or 3 to toggle the matching diverter, so that I can play with the keyboard alone.
7. As a player, I want the numpad keys 1 to 3 to work too, so that I can use whichever keys are comfortable.
8. As a player, I want holding a key down to toggle only once, so that a diverter does not flicker.
9. As a player, I want to click near a diverter to toggle it, so that I can play with the mouse.
10. As a player, I want a generous click area around each diverter, so that I do not miss under time pressure.
11. As a player, I want every diverter closed when a game starts, so that there is no hidden open route.
12. As a player, I want to see clearly whether each diverter is open or closed, so that I know where the next suitcase will go.
13. As a player, I want to see each diverter's key number, so that I do not have to memorise the mapping.
14. As a player, I want a suitcase that reaches an open diverter to leave the belt into that diverter's gate, so that my action has an immediate effect.
15. As a player, I want a suitcase that passes a closed diverter to keep going, so that I can route it to a later gate.
16. As a player, I want flipping a diverter after a suitcase has passed it to have no effect on that suitcase, so that outcomes are fair and predictable.
17. As a player, I want 10 points for each suitcase sorted to the correct gate, so that I am rewarded for accuracy.
18. As a player, I want to lose a life when a suitcase goes to the wrong gate, so that mistakes matter.
19. As a player, I want to lose a life when a suitcase reaches the end of the belt, so that leaving all diverters closed is not a safe strategy.
20. As a player, I want correct, wrong and missed suitcases to give visibly different feedback, so that I understand what just happened.
21. As a player, I want to start with 3 lives, so that I can recover from a couple of mistakes.
22. As a player, I want lives, score and highscore on screen at all times, so that I know where I stand.
23. As a player, I want the belt to get faster every 30 seconds, so that the game gets harder the longer I survive.
24. As a player, I want the game to stop the moment my last life is lost, so that nothing happens after I have lost.
25. As a player, I want the belt to freeze on game over, so that I can see the final situation.
26. As a player, I want a game-over overlay with my final score, the highscore and a restart hint, so that I know how I did and how to go again.
27. As a player, I want Space, Enter or a click to restart after game over, so that replaying is instant.
28. As a player, I want my highscore remembered between visits, so that I have something to beat.
29. As a player, I want the game to keep working if my browser blocks storage or holds bad data, so that a storage problem never breaks play.
30. As a player, I want switching back to the tab not to cost me lives in a single jump, so that a background tab does not ruin a run.

### Lead (Christian)

31. As the lead, I want every rule stated in observable terms through one public API, so that I can judge a PR by its tests and not by its internals.
32. As the lead, I want the build split into small features with their own test files, so that each PR has a clear, reviewable target.
33. As the lead, I want an explicit out-of-scope list, so that I can reject unrequested additions by pointing at the spec.
34. As the lead, I want the game state to contain exactly the listed fields, so that any extra field the agent adds shows up as drift in review.
35. As the lead, I want the input and render requirements written as checklists, so that I can review untested layers against something concrete.

### Test author (Phase 2, possibly a fresh agent session with only this spec)

36. As a test author, I want one import path for everything, so that I can write imports before any code exists.
37. As a test author, I want every export named with its full TypeScript signature, so that my tests typecheck against the stub-first skeleton.
38. As a test author, I want to inject the random source on every call, so that I can force any destination sequence with a queued stub.
39. As a test author, I want the random source called exactly once per spawn, so that queued stubs stay in step.
40. As a test author, I want the mapping from a random value to a destination stated as a formula, so that I can pick stub values that produce a known destination.
41. As a test author, I want the state to be plain data with no functions, so that I can compare whole states with deep equality.
42. As a test author, I want pure functions that never mutate their inputs, so that I can freeze inputs and assert they are unchanged.
43. As a test author, I want exact numeric constants for geometry, timing, speed and scoring, so that I can compute expected values by hand.
44. As a test author, I want time to behave as if simulated in 1 ms steps, so that boundary behaviour is exact and reproducible.
45. As a test author, I want splitting the same total time into different ticks to give the same state, so that I can write one strong property test.
46. As a test author, I want a stated tolerance for positions, so that floating-point noise does not fail correct implementations.
47. As a test author, I want a per-tick list of outcome events, so that I can tell a wrong sort from a miss.
48. As a test author, I want a stable, increasing id on each suitcase, so that I can follow one suitcase across ticks.
49. As a test author, I want invalid inputs to throw a named error type, so that I can assert on it.
50. As a test author, I want the order of events within one instant defined, so that game-over and spawn edge cases have exactly one correct answer.

### Developer agent

51. As the developer agent, I want the spec to settle every ordering and boundary question, so that I never have to guess and later be told I guessed wrong.
52. As the developer agent, I want a stub-first first PR, so that the whole test suite compiles from the start and later PRs turn tests green one file at a time.
53. As the developer agent, I want to be free to implement time stepping however I like, so long as the observable behaviour matches 1 ms steps.

## Implementation Decisions

### Modules

- **Game module.** Pure TypeScript. It owns all rules. It has no DOM, canvas, timers or `Math.random`. It has a **single public entry point at `src/game/index.ts`**. This path is a deliberate exception to "no file paths", because tests import from it before any code exists. Everything behind the entry point is the developer's choice.
- **Input module.** Translates keys and clicks into game commands. Not covered by unit tests.
- **Render module.** Draws the state, runs the frame loop and owns highscore storage. Not covered by unit tests.
- **Wiring.** The app entry passes `Math.random` as the random source. This is the only place ambient randomness is used.

### Public API

These are the exact export names and signatures. The shapes below were settled in the spec interview. They are inlined because prose cannot pin them as precisely.

```ts
type Destination = 'CPH' | 'LHR' | 'AAR';
type Outcome = 'correct' | 'wrong' | 'missed';
type RandomSource = () => number; // must return a value in [0, 1)

interface Suitcase {
  readonly id: number;            // 0, 1, 2, ... in spawn order
  readonly destination: Destination;
  readonly position: number;      // belt units, 0 at spawn
}

interface GameEvent {
  readonly suitcaseId: number;
  readonly outcome: Outcome;
  readonly gate?: number;         // diverter/gate index 0..2; ABSENT (not undefined) on 'missed'
}

interface GameState {
  readonly suitcases: readonly Suitcase[];
  readonly diverters: readonly [boolean, boolean, boolean]; // true = open
  readonly lives: number;
  readonly score: number;
  readonly elapsedMs: number;     // play time, always an integer
  readonly speed: number;         // current belt speed, units per second
  readonly status: 'playing' | 'over';
  readonly events: readonly GameEvent[]; // outcomes from the most recent tick only
}

// Constants
BELT_LENGTH = 1000
DIVERTER_POSITIONS = [250, 500, 750]
DESTINATIONS = ['CPH', 'LHR', 'AAR']
SPAWN_INTERVAL_MS = 2000
START_SPEED = 100
SPEED_STEP = 20
SPEED_STEP_INTERVAL_MS = 30000
START_LIVES = 3
POINTS_PER_SORT = 10

// Functions
createGame(random: RandomSource): GameState
tick(state: GameState, dtMs: number, random: RandomSource): GameState
toggleDiverter(state: GameState, index: number): GameState
nextHighscore(previous: number, score: number): number
```

- `GameState` has **exactly** these fields and no others. Internal bookkeeping must be derived: the number of spawns so far, the next id and the next spawn time all follow from `elapsedMs`.
- All functions are **pure**. They never mutate their inputs. They return a new state.
- `exactOptionalPropertyTypes` is on, so `gate` is omitted on a miss and is never set to `undefined`.

### Geometry

- The belt is one-dimensional, from 0 (spawn point) to 1000 (`BELT_LENGTH`).
- Diverter `i` sits at `DIVERTER_POSITIONS[i]` (250, 500, 750) and leads to gate `i`, whose destination is `DESTINATIONS[i]`. So 250 is CPH, 500 is LHR and 750 is AAR.
- A suitcase is a point. It has no length.

### R1 Spawning

- `createGame` returns a state that already holds suitcase 0 at position 0. Creating it calls `random` once.
- After that, a suitcase spawns at position 0 every time `elapsedMs` reaches a multiple of 2000 (2000, 4000, ...).
- The destination is `DESTINATIONS[Math.floor(r * 3)]`, where `r` is one call to `random`. `random` is called **exactly once per spawn** and at no other time.
- If `random` returns a value outside `[0, 1)` (including `NaN`), the call that consumed it throws `RangeError`.
- If one tick covers several spawn moments, every due suitcase spawns, in order. Each one then moves for the rest of the tick after its own spawn moment.
- Ids are 0, 1, 2, ... in spawn order and are never reused.

### R2 Movement and time

- The game behaves **as if time is simulated in 1 ms steps**. `tick(state, dtMs, random)` is equivalent to `dtMs` consecutive steps of 1 ms. This defines behaviour, not implementation. Batching quiet stretches is allowed if the results match within the position tolerance.
- One step, from `elapsedMs = e` to `e + 1`, in this order:
  1. Every suitcase moves forward by `speed(e) / 1000` units.
  2. `elapsedMs` becomes `e + 1`, and `speed` becomes `speed(e + 1)`.
  3. **Outcomes** are resolved (R3, R4), processing suitcases from highest position to lowest. If lives reach 0, the game ends immediately (R5) and the rest of this step and tick do not happen.
  4. **Spawn**: if `e + 1` is a multiple of 2000, one suitcase spawns (R1).
- So at the same instant, outcomes come before a spawn. After game over in step 3 there is no spawn and no `random` call.
- `dtMs` must be a non-negative integer. Anything else (negative, fractional, `NaN`, `Infinity`) throws `RangeError`. This check happens on every call, whatever the status.
- `tick(state, 0, random)` is a no-op apart from emptying `events`.
- There is no clamp on `dtMs` inside the game module. A very large `dtMs` is simulated faithfully.
- **Tick-splitting invariance:** for any way of splitting a total duration into ticks, the resulting state is the same, except for `events`, which only hold the last tick's outcomes. All fields match exactly, except `position`, which matches within 1e-6.

### R3 Diverters

- All diverters are closed at game start.
- `toggleDiverter(state, index)` flips diverter `index` (0-based). Any index other than 0, 1 or 2 returns an equal state. It does not change `events`.
- Toggles happen between ticks, never inside one.
- In a step where a suitcase moves from `prev` to `next`, diverter `i` is crossed if `prev < DIVERTER_POSITIONS[i] <= next`. A crossed diverter is evaluated **once**, with its state at that moment:
  - **Open:** the suitcase leaves the belt into gate `i` (R4) and is not evaluated against later diverters.
  - **Closed:** the suitcase continues. Changing that diverter later has no effect on this suitcase.
- If a suitcase crosses more than one diverter in the same step, they are evaluated in belt order, and the first open one wins.

### R4 Sorting

Every suitcase ends in exactly one of three outcomes, and it is removed from `suitcases` in the step in which its outcome is decided. An event `{ suitcaseId, outcome, gate? }` is appended to `events`.

- **Correct:** the suitcase leaves into gate `i` and its destination is `DESTINATIONS[i]`. The score increases by 10. `gate` is `i`.
- **Wrong:** the suitcase leaves into gate `i` and its destination is not `DESTINATIONS[i]`. The player loses 1 life. The score does not change. `gate` is `i`.
- **Missed:** the suitcase reaches `position >= 1000` without leaving at a gate. The player loses 1 life. The score does not change. `gate` is absent.
- `events` is emptied at the start of every `tick` and then holds that tick's outcomes in processing order.

### R5 Lives and game over

- A game starts with 3 lives.
- When an outcome brings `lives` to 0, `status` becomes `'over'` at once. `elapsedMs` stays at the end of that 1 ms step. The rest of that step (further outcomes and any spawn) and the rest of the tick do not happen.
- `lives` never goes below 0.
- After game over, the state is frozen. `tick` returns an equal state except that `events` is emptied. `toggleDiverter` returns an equal state. The suitcases stay where they were for render to show.
- A restart means calling `createGame` again. There is no reset function.

### R6 Speed ramp

- `speed = 100 + 20 * Math.floor(elapsedMs / 30000)` units per second, with no cap.
- Per R2, a tick that crosses a 30 000 ms boundary uses the old speed up to the boundary and the new speed after it.
- The spawn interval stays fixed at 2000 ms whatever the speed.

### R7 Score and highscore

- Only a correct sort scores, at 10 points each. Speed does not affect points.
- `nextHighscore(previous, score)` returns the larger of the two.
- Storage belongs to the render layer, not the game module. It reads the highscore at start-up and writes it only on game over, using `nextHighscore`. A missing, unparsable or negative stored value counts as 0. If storage is unavailable or throws, play continues normally.

### Input layer

- `1`, `2` and `3`, including the numpad versions, call `toggleDiverter` with 0, 1 and 2.
- Repeated `keydown` events (`event.repeat === true`) are ignored.
- A click within ±50 belt units of a diverter position, across the full belt height, toggles that diverter. The pixel geometry is left to render.
- While `status === 'over'`, Space, Enter or a click calls `createGame(Math.random)`. Input does nothing else while the game is over.
- There is no pause.

### Render layer (required content; the look is the developer's choice)

- The belt, with each suitcase drawn at its position showing its destination code.
- Each gate labelled with its destination code.
- Each diverter showing open or closed clearly, plus its key number (1 to 3).
- Lives, score and highscore always visible.
- Brief, distinct feedback for correct, wrong and missed outcomes, from the current tick's `events`.
- A game-over overlay with the final score, the highscore and the restart hint.
- The frame loop rounds each `dtMs` to an integer and clamps it to at most 100 ms before calling `tick`.
- Highscore storage follows R7.

### Feature order for the build (one PR each)

1. **API skeleton.** Every type, constant and function signature above is exported from the entry point. Functions throw `Error('not implemented')`. Typecheck passes and every test fails at runtime.
2. **`createGame`.** The initial state, including suitcase 0.
3. **Movement and speed ramp (R2, R6).** `elapsedMs`, positions, the speed formula, the split at speed steps, and `dtMs` validation.
4. **Spawning (R1).** The interval, several spawns per tick, ids, the `random` mapping and validation, and one call per spawn.
5. **Diverters (R3).** `toggleDiverter` and the crossing rule.
6. **Sorting and score (R4, the score part of R7).** The outcomes, `events`, points and removal.
7. **Lives and game over (R5).** Stopping at the exact step, the processing order and the freeze afterwards.
8. **`nextHighscore` (the highscore part of R7).**
9. **Input layer.**
10. **Render layer and wiring**, including highscore storage.

## Testing Decisions

- **One seam.** All automated tests go through the public entry point: `createGame`, `tick`, `toggleDiverter`, `nextHighscore`, and the exported types and constants. No test imports anything else from the game module.
- **What a good test looks like.** It checks observable behaviour only: returned state, thrown errors and calls to the injected `random`. It never checks internal helpers, private fields or how time stepping is done. Expected values are worked out by hand from the constants in this spec.
- **Determinism.** Tests inject a queued `random` stub and check that it is called exactly once per spawn. No test uses real time, timers or `Math.random`.
- **Purity.** Tests deep-freeze their inputs and check that they are unchanged.
- **Whole-state comparison is allowed**, because `GameState` has exactly the listed fields and contains no functions. Positions are compared with a tolerance of 1e-6, for example `toBeCloseTo(x, 6)`.
- **Property tests.** Tick-splitting invariance (different splits of the same duration give the same state apart from `events`), and "after game over, tick changes nothing but `events`".
- **Boundary tests** to include: a spawn at exactly a multiple of 2000, the speed step at exactly 30 000, game over and a spawn at the same instant, several outcomes in one step, and invalid `dtMs` and `random` values. Since `elapsedMs` is an integer, all of these can be exact.
- **Position-based moments need a margin.** Positions build up in floating point, so the exact millisecond at which a suitcase reaches a diverter or 1000 can fall one step either side of the hand-calculated value. For example, 2500 steps of 0.1 may not sum to exactly 250. Tests check crossings and misses at least 2 ms before and after the calculated moment, never at the exact millisecond.
- **One test file per rule**, so each PR in the feature order has a clear target: `r1-spawning`, `r2-movement`, `r3-diverters`, `r4-sorting`, `r5-lives`, `r6-speed`, `r7-score`, plus one for the API shape and `createGame`. A PR is done when its file is green and every earlier file stays green.
- **Modules not unit-tested:** input and render. They are reviewed against the checklists above.
- **Prior art:** none yet. Vitest is configured for `tests/**/*.test.ts` in a Node environment. The test folder is empty, and `passWithNoTests` should be removed once tests exist.

## Out of Scope

- Sound and music
- Particles, animations and easing beyond plain movement
- Mobile and touch support, and responsive layout
- Difficulty settings, and any menus beyond the game-over overlay
- More than 3 diverters, or configurable destinations
- A speed cap, and a spawn interval that changes with speed
- Pause
- Points that scale with speed, and score penalties
- Online leaderboards and accounts
- New runtime dependencies

## Further Notes

- **Process deviation, for the retro:** the plan had the lead write every line of the spec. Instead, the lead settled every decision in a 24-question spec interview and then chose to have Claude write this issue from those decisions. The wording is Claude's. The decisions are the lead's.
- The developer agent reads `SPEC.md`, and the Phase 3 hook protects it. Whether this issue is mirrored into `SPEC.md` is a separate decision for the lead.
- The Phase 2 test author, whether a human or a fresh agent session, should get only this spec and no implementation.
