// R2 Movement and time.
// At speed 100 one 1 ms step moves a suitcase 100 / 1000 = 0.1 units.
import { describe, expect, it } from "vitest";
import { createGame, type GameEvent, type GameState } from "../src/game/index";
import {
  advance,
  advanceBy,
  bag,
  chunkSplits,
  correct,
  expectSameExceptEvents,
  expectState,
  expectTickRangeError,
  makeState,
  missed,
  noRandom,
  queuedRandom,
  R,
  randomAll,
  randomFor,
  randomSplits,
  toggle,
  withEvents,
} from "./support/helpers";

describe("R2 movement", () => {
  it("one 1 ms step moves suitcase 0 by speed / 1000 = 0.1 and advances elapsedMs by 1", () => {
    const stub = randomFor(["CPH"]);
    const state = advance(createGame(stub.random), 1, stub.random);
    expect(stub.calls).toBe(1);
    expectState(state, makeState({ elapsedMs: 1, speed: 100, suitcases: [bag(0, "CPH", 0.1)] }));
  });

  it("1234 ms moves suitcase 0 to 123.4", () => {
    const stub = randomFor(["LHR"]);
    const state = advance(createGame(stub.random), 1234, stub.random);
    expectState(state, makeState({ elapsedMs: 1234, speed: 100, suitcases: [bag(0, "LHR", 123.4)] }));
  });

  it("elapsedMs is the integer sum of the ticks", () => {
    const stub = randomAll("CPH", 10);
    let state = createGame(stub.random);
    for (const dt of [3, 0, 250, 1, 1000, 46]) state = advance(state, dt, stub.random);
    expect(state.elapsedMs).toBe(1300);
    expect(Number.isInteger(state.elapsedMs)).toBe(true);
  });

  it("all suitcases move together: positions are 0.1 * (t - spawn time)", () => {
    const stub = randomFor(["CPH", "LHR", "AAR"]);
    const state = advance(createGame(stub.random), 5555, stub.random);
    // id 0: 555.5, id 1 (2000): 355.5, id 2 (4000): 155.5
    expectState(
      state,
      makeState({
        elapsedMs: 5555,
        speed: 100,
        suitcases: [bag(0, "CPH", 555.5), bag(1, "LHR", 355.5), bag(2, "AAR", 155.5)],
      }),
    );
  });
});

describe("R2 dtMs validation", () => {
  const bad = [-1, -2000, 0.5, 1.5, 1999.999, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

  it.each(bad)("tick throws RangeError for dtMs = %s while playing, without calling random", (dt) => {
    const start = createGame(queuedRandom([R.CPH]).random);
    const stub = noRandom();
    expectTickRangeError(start, dt, stub.random);
    expect(stub.calls).toBe(0);
  });

  it.each(bad)("tick throws RangeError for dtMs = %s after game over too", (dt) => {
    // Hand-built: last life, suitcase 0 at 999.95 misses in the next step (999.95 + 0.1 = 1000.05).
    const near: GameState = makeState({ elapsedMs: 1000, speed: 100, lives: 1, suitcases: [bag(0, "CPH", 999.95)] });
    const over = advance(near, 1, noRandom().random);
    expect(over.status).toBe("over");
    const stub = noRandom();
    expectTickRangeError(over, dt, stub.random);
    expect(stub.calls).toBe(0);
  });
});

describe("R2 tick(state, 0) is a no-op apart from emptying events", () => {
  it("on a fresh game", () => {
    const start = createGame(queuedRandom([R.AAR]).random);
    const stub = noRandom();
    expectState(advance(start, 0, stub.random), start);
    expect(stub.calls).toBe(0);
  });

  it("on a state whose last tick had events", () => {
    // Hand-built: id 0 just missed in the previous tick, id 1 on the belt.
    const events: GameEvent[] = [missed(0)];
    const start: GameState = makeState({
      elapsedMs: 10_000,
      speed: 100,
      lives: 2,
      suitcases: [bag(1, "LHR", 800), bag(5, "CPH", 0)],
      events,
    });
    const stub = noRandom();
    expectState(advance(start, 0, stub.random), withEvents(start, []));
    expect(stub.calls).toBe(0);
  });

  it("at a spawn instant does not spawn a second time", () => {
    const stub = randomFor(["CPH", "LHR"]);
    const at2000 = advance(createGame(stub.random), 2000, stub.random);
    expect(stub.calls).toBe(2);
    expectState(advance(at2000, 0, stub.random), at2000);
    expect(stub.calls).toBe(2);
  });
});

describe("R2 no clamp on dtMs", () => {
  it("simulates a 600 000 ms tick faithfully", () => {
    // All CPH with diverter 0 open: every suitcase sorts correctly at 250, so no life is lost.
    // Spawns at 2000, 4000, ..., 600 000: 300 calls during the tick, ids 1..300.
    // Speed during [570 000, 600 000) is 100 + 20 * 19 = 480, i.e. 0.48 per ms, so id 299
    // (spawned 598 000) reaches 250 after 250 / 0.48 = 520.8 ms: sorted at about 598 521.
    // id 300 spawns at 600 000 and has not moved. ids 0..299 are sorted: score 300 * 10 = 3000.
    // speed at 600 000 = 100 + 20 * floor(600000 / 30000) = 100 + 20 * 20 = 500.
    const stub = randomAll("CPH", 301);
    const open = toggle(createGame(stub.random), 0);
    const state = advance(open, 600_000, stub.random);
    expect(stub.calls).toBe(301);
    const events: GameEvent[] = Array.from({ length: 300 }, (_: unknown, id: number) => correct(id, 0));
    expectState(
      state,
      makeState({
        elapsedMs: 600_000,
        speed: 500,
        diverters: [true, false, false],
        score: 3000,
        suitcases: [bag(300, "CPH", 0)],
        events,
      }),
    );
  });
});

describe("R2 tick-splitting invariance (property)", () => {
  interface Scenario {
    name: string;
    start: () => GameState;
    randomValues: number[];
    total: number;
    oneMsSplit: boolean;
  }

  // Destination cycle CPH, LHR, AAR, ...
  const cycle = Array.from({ length: 60 }, (_: unknown, i: number) => [R.CPH, R.LHR, R.AAR][i % 3] as number);

  const scenarios: Scenario[] = [
    {
      // All closed: misses at about 10 000, 12 000, 14 000, then frozen.
      name: "all diverters closed, through game over and beyond",
      start: () => createGame(queuedRandom([R.CPH]).random),
      randomValues: cycle,
      total: 20_000,
      oneMsSplit: true,
    },
    {
      // Diverter 1 open: CPH and AAR are wrong at 500, LHR correct. Game over around 11 000.
      name: "diverter 1 open, mixed correct and wrong sorts, through game over",
      start: () => toggle(createGame(queuedRandom([R.CPH]).random), 1),
      randomValues: cycle,
      total: 20_000,
      oneMsSplit: true,
    },
    {
      // All CPH, diverter 0 open: no lives lost, crosses the 30 000 and 60 000 speed steps.
      name: "all sorted at gate 0, across two speed steps",
      start: () => toggle(createGame(queuedRandom([R.CPH]).random), 0),
      randomValues: new Array<number>(60).fill(R.CPH),
      total: 65_000,
      oneMsSplit: false,
    },
    {
      // Hand-built: several outcomes in the first step (see r4), then normal play.
      name: "hand-built state with several outcomes in one step",
      start: () =>
        makeState({
          elapsedMs: 4100,
          speed: 100,
          diverters: [false, true, true],
          suitcases: [bag(0, "CPH", 999.95), bag(1, "AAR", 749.95), bag(2, "LHR", 410)],
        }),
      randomValues: cycle,
      total: 9_000,
      oneMsSplit: true,
    },
  ];

  for (const scenario of scenarios) {
    describe(scenario.name, () => {
      const whole = () => {
        const stub = queuedRandom(scenario.randomValues);
        const state = advance(scenario.start(), scenario.total, stub.random);
        return { state, calls: stub.calls };
      };

      const splitSets: [string, () => number[]][] = [
        ["chunks of 2000 (aligned to spawns)", () => chunkSplits(scenario.total, 2000)],
        ["chunks of 7", () => chunkSplits(scenario.total, 7)],
        ["chunks of 1999", () => chunkSplits(scenario.total, 1999)],
        ["chunks of 30 000 then the rest", () => chunkSplits(scenario.total, 30_000)],
        ["seeded random split A", () => randomSplits(scenario.total, 1, 3000)],
        ["seeded random split B", () => randomSplits(scenario.total, 2, 500)],
        ["seeded random split C", () => randomSplits(scenario.total, 3, 50)],
      ];
      if (scenario.oneMsSplit) {
        splitSets.push(["1 ms ticks", () => new Array<number>(scenario.total).fill(1)]);
      }

      for (const [label, makeSplits] of splitSets) {
        it(`${label} gives the same state as one tick, apart from events`, () => {
          const reference = whole();
          const splits = makeSplits();
          expect(splits.reduce((a: number, b: number) => a + b, 0)).toBe(scenario.total);
          const stub = queuedRandom(scenario.randomValues);
          const state = advanceBy(scenario.start(), splits, stub.random);
          expect(stub.calls).toBe(reference.calls);
          expectSameExceptEvents(state, reference.state);
        });
      }
    });
  }
});
