// R1 Spawning.
// At START_SPEED 100 a suitcase moves 100 / 1000 = 0.1 units per 1 ms step,
// so a suitcase spawned at time s is at 0.1 * (t - s) at time t (before 30 000 ms).
import { describe, expect, it } from "vitest";
import { createGame, type Destination, type GameState } from "../src/game/index";
import {
  advance,
  bag,
  correct,
  expectState,
  expectTickRangeError,
  ids,
  makeState,
  noRandom,
  queuedRandom,
  R,
  randomAll,
  randomFor,
  toggle,
} from "./support/helpers";

describe("R1 createGame spawns suitcase 0", () => {
  it("holds suitcase 0 at position 0 and calls random once", () => {
    const stub = queuedRandom([R.AAR]);
    const state = createGame(stub.random);
    expect(stub.calls).toBe(1);
    expect(state.suitcases).toStrictEqual([bag(0, "AAR", 0)]);
  });
});

describe("R1 destination = DESTINATIONS[Math.floor(r * 3)]", () => {
  // floor(r * 3): [0, 1/3) -> 0 CPH, [1/3, 2/3) -> 1 LHR, [2/3, 1) -> 2 AAR.
  // In floating point (1/3) * 3 is exactly 1 and (2/3) * 3 is exactly 2.
  // 1 - 2**-53 is the largest double below 1; times 3 it is 2.9999999999999996, floor 2.
  const cases: [number, Destination][] = [
    [0, "CPH"],
    [0.2, "CPH"],
    [0.3333, "CPH"],
    [1 / 3, "LHR"],
    [0.5, "LHR"],
    [0.6666, "LHR"],
    [2 / 3, "AAR"],
    [0.9, "AAR"],
    [1 - 2 ** -53, "AAR"],
  ];

  it.each(cases)("createGame with r = %s gives %s", (r, destination) => {
    const state = createGame(queuedRandom([r]).random);
    expect(state.suitcases).toStrictEqual([bag(0, destination, 0)]);
  });

  it.each(cases)("a spawn during tick with r = %s gives %s", (r, destination) => {
    const stub = queuedRandom([R.CPH, r]);
    const state = advance(createGame(stub.random), 2000, stub.random);
    expect(stub.calls).toBe(2);
    expect(state.suitcases[1]).toStrictEqual(bag(1, destination, 0));
  });
});

describe("R1 random values outside [0, 1) throw RangeError", () => {
  const bad = [1, 1.5, -0.1, -1e-12, 2, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

  it.each(bad)("createGame throws RangeError when random returns %s", (r) => {
    expect(() => createGame(queuedRandom([r]).random)).toThrow(RangeError);
  });

  it.each(bad)("tick throws RangeError when the spawn at 2000 gets %s", (r) => {
    const stub = queuedRandom([R.CPH, r]);
    const start = createGame(stub.random);
    expectTickRangeError(start, 2000, stub.random);
    expect(stub.calls).toBe(2);
  });

  it("a tick that reaches no spawn moment does not consume the bad value", () => {
    const stub = queuedRandom([R.CPH, Number.NaN]);
    const start = createGame(stub.random);
    const at1999 = advance(start, 1999, stub.random);
    expect(stub.calls).toBe(1);
    expectTickRangeError(at1999, 1, stub.random);
    expect(stub.calls).toBe(2);
  });
});

describe("R1 spawn timing", () => {
  it("spawns suitcase 1 at exactly elapsedMs 2000, not before", () => {
    const stub = randomFor(["CPH", "LHR"]);
    const at1999 = advance(createGame(stub.random), 1999, stub.random);
    expect(stub.calls).toBe(1);
    // suitcase 0: 1999 * 0.1 = 199.9
    expectState(at1999, makeState({ elapsedMs: 1999, speed: 100, suitcases: [bag(0, "CPH", 199.9)] }));

    const at2000 = advance(at1999, 1, stub.random);
    expect(stub.calls).toBe(2);
    // suitcase 0: 2000 * 0.1 = 200; suitcase 1 spawned at the end of the step, so it has not moved.
    expectState(
      at2000,
      makeState({ elapsedMs: 2000, speed: 100, suitcases: [bag(0, "CPH", 200), bag(1, "LHR", 0)] }),
    );
  });

  it("a single 2000 ms tick gives the same result as 1999 + 1", () => {
    const stub = randomFor(["CPH", "LHR"]);
    const at2000 = advance(createGame(stub.random), 2000, stub.random);
    expect(stub.calls).toBe(2);
    expectState(
      at2000,
      makeState({ elapsedMs: 2000, speed: 100, suitcases: [bag(0, "CPH", 200), bag(1, "LHR", 0)] }),
    );
  });

  it("does not spawn again until the next multiple of 2000", () => {
    const stub = randomFor(["CPH", "LHR", "AAR"]);
    let state = advance(createGame(stub.random), 2000, stub.random);
    state = advance(state, 1, stub.random);
    state = advance(state, 1998, stub.random);
    expect(stub.calls).toBe(2);
    expect(state.elapsedMs).toBe(3999);
    expect(ids(state)).toEqual([0, 1]);
    state = advance(state, 1, stub.random);
    expect(stub.calls).toBe(3);
    expect(ids(state)).toEqual([0, 1, 2]);
  });

  it("random is called exactly once per spawn and at no other time", () => {
    const stub = randomAll("CPH", 6);
    let state = createGame(stub.random);
    // [tick dt, total calls after it]. createGame made call 1; spawns follow at 2000, 4000, 6000, 8000.
    const expectedCalls: [number, number][] = [
      [1, 1], // elapsed 1
      [999, 1], // 1000
      [999, 1], // 1999
      [1, 2], // 2000: spawn
      [0, 2], // 2000: a zero tick spawns nothing
      [1999, 2], // 3999
      [4001, 5], // 8000: spawns at 4000, 6000 and 8000
    ];
    for (const [dt, calls] of expectedCalls) {
      state = advance(state, dt, stub.random);
      expect(stub.calls).toBe(calls);
    }
    expect(state.elapsedMs).toBe(8000);
  });
});

describe("R1 several spawns in one tick", () => {
  it("spawns every due suitcase, in order, each moving for the rest of the tick after its own spawn moment", () => {
    const stub = randomFor(["CPH", "LHR", "AAR", "CPH"]);
    const state = advance(createGame(stub.random), 6500, stub.random);
    expect(stub.calls).toBe(4);
    // All diverters closed, nobody reaches 1000 yet (suitcase 0 would at 10 000).
    // id 0 spawned 0:    6500 * 0.1 = 650
    // id 1 spawned 2000: 4500 * 0.1 = 450
    // id 2 spawned 4000: 2500 * 0.1 = 250 (closed diverter, nothing happens)
    // id 3 spawned 6000:  500 * 0.1 = 50
    expectState(
      state,
      makeState({
        elapsedMs: 6500,
        speed: 100,
        suitcases: [bag(0, "CPH", 650), bag(1, "LHR", 450), bag(2, "AAR", 250), bag(3, "CPH", 50)],
      }),
    );
  });

  it("a suitcase spawned inside a tick moves for the remaining 1 ms", () => {
    const stub = randomFor(["CPH", "LHR", "AAR"]);
    const state = advance(createGame(stub.random), 4001, stub.random);
    // id 0: 400.1, id 1: 2001 * 0.1 = 200.1, id 2: 1 * 0.1 = 0.1
    expectState(
      state,
      makeState({
        elapsedMs: 4001,
        speed: 100,
        suitcases: [bag(0, "CPH", 400.1), bag(1, "LHR", 200.1), bag(2, "AAR", 0.1)],
      }),
    );
  });
});

describe("R1 ids", () => {
  it("are 0, 1, 2, ... in spawn order and never reused after suitcases leave", () => {
    // Diverter 0 open, all CPH: id 0 sorts at 2500, id 1 at 2000 + 2500 = 4500.
    const stub = randomAll("CPH", 4);
    const open = toggle(createGame(stub.random), 0);
    const state = advance(open, 5000, stub.random);
    // Spawns within (0, 5000]: 2000 and 4000, so 1 + 2 = 3 calls.
    expect(stub.calls).toBe(3);
    // id 2 spawned 4000: 1000 * 0.1 = 100.
    expectState(
      state,
      makeState({
        elapsedMs: 5000,
        speed: 100,
        diverters: [true, false, false],
        score: 20,
        suitcases: [bag(2, "CPH", 100)],
        events: [correct(0, 0), correct(1, 0)],
      }),
    );
    // The next spawn, at 6000, gets id 3, not a reused 0 or 1.
    const later = advance(state, 1000, stub.random);
    expect(stub.calls).toBe(4);
    expect(ids(later)).toEqual([2, 3]);
  });

  it("follow from elapsedMs, not from how many suitcases are on the belt", () => {
    // Hand-built: empty belt at elapsedMs 1 999 999. Spawns so far: 0, 2000, ..., 1 998 000,
    // i.e. ids 0..999, so the next id is 1000. speed = 100 + 20 * floor(1999999 / 30000) = 100 + 20 * 66 = 1420.
    const stub = randomFor(["LHR"]);
    const start: GameState = makeState({ elapsedMs: 1_999_999, speed: 1420, suitcases: [] });
    const state = advance(start, 1, stub.random);
    expect(stub.calls).toBe(1);
    // floor(2 000 000 / 30000) = 66, so speed stays 1420.
    expectState(state, makeState({ elapsedMs: 2_000_000, speed: 1420, suitcases: [bag(1000, "LHR", 0)] }));
  });
});

describe("R1 no spawn at time 0 beyond createGame's", () => {
  it("tick(state, 0) right after createGame spawns nothing and calls random no more", () => {
    const stub = queuedRandom([R.CPH]);
    const start = createGame(stub.random);
    const state = advance(start, 0, noRandom().random);
    expect(stub.calls).toBe(1);
    expectState(state, start);
  });
});
