// R3 Diverters.
// At speed 100 (0.1 per ms) a suitcase spawned at time s reaches diverter 0 (250) at s + 2500,
// diverter 1 (500) at s + 5000, diverter 2 (750) at s + 7500 and the end (1000) at s + 10 000.
// Per the spec, reachable crossings are checked 2 ms before and 2 ms after those moments.
// Hand-built states put a suitcase 0.05 before a diverter, so the crossing falls in the
// middle of the next step and can be asserted at that exact step.
import { describe, expect, it } from "vitest";
import { createGame, type GameState } from "../src/game/index";
import {
  advance,
  bag,
  correct,
  expectState,
  makeState,
  missed,
  noRandom,
  queuedRandom,
  R,
  randomAll,
  randomFor,
  toggle,
  wrong,
} from "./support/helpers";

describe("R3 toggleDiverter", () => {
  const start = () => createGame(queuedRandom([R.CPH]).random);

  it("all diverters are closed at game start", () => {
    expect(start().diverters).toEqual([false, false, false]);
  });

  it.each([
    [0, [true, false, false]],
    [1, [false, true, false]],
    [2, [false, false, true]],
  ] as const)("toggling %s opens only that diverter and changes nothing else", (index, diverters) => {
    const s = start();
    expectState(toggle(s, index), { ...s, diverters });
  });

  it("toggling the same diverter twice closes it again", () => {
    const s = start();
    expectState(toggle(toggle(s, 1), 1), s);
  });

  it("toggles combine", () => {
    const s = toggle(toggle(toggle(start(), 2), 0), 2);
    expect(s.diverters).toEqual([true, false, false]);
  });

  it.each([-1, 3, 4, 100, 1.5, -0.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "index %s returns an equal state",
    (index) => {
      const s = toggle(start(), 1);
      expectState(toggle(s, index), s);
    },
  );

  it("does not change events, valid index or not", () => {
    // Hand-built: the previous tick produced events.
    const s: GameState = makeState({
      elapsedMs: 10_000,
      speed: 100,
      lives: 2,
      score: 10,
      suitcases: [bag(5, "CPH", 0)],
      events: [correct(3, 0), missed(0)],
    });
    expectState(toggle(s, 2), { ...s, diverters: [false, false, true] });
    expectState(toggle(s, 7), s);
  });
});

describe("R3 an open diverter takes the suitcase (reachable)", () => {
  it("diverter 0: CPH suitcase leaves at 250, checked at 2498 and 2502", () => {
    const stub = randomAll("CPH", 2);
    const open = toggle(createGame(stub.random), 0);
    const before = advance(open, 2498, stub.random);
    // id 0 at 249.8, id 1 (spawned 2000) at 49.8.
    expectState(
      before,
      makeState({
        elapsedMs: 2498,
        speed: 100,
        diverters: [true, false, false],
        suitcases: [bag(0, "CPH", 249.8), bag(1, "CPH", 49.8)],
      }),
    );
    const after = advance(before, 4, stub.random);
    expectState(
      after,
      makeState({
        elapsedMs: 2502,
        speed: 100,
        diverters: [true, false, false],
        score: 10,
        suitcases: [bag(1, "CPH", 50.2)],
        events: [correct(0, 0)],
      }),
    );
    expect(stub.calls).toBe(2);
  });

  it("diverter 1: LHR suitcase passes closed diverter 0 and leaves at 500, checked at 4998 and 5002", () => {
    const stub = randomAll("LHR", 3);
    const open = toggle(createGame(stub.random), 1);
    const before = advance(open, 4998, stub.random);
    // id 1 (2000) crossed 250 closed at 4500 and is at 299.8; id 2 (4000) at 99.8.
    expect(before.suitcases).toHaveLength(3);
    expect(before.events).toStrictEqual([]);
    const after = advance(before, 4, stub.random);
    expectState(
      after,
      makeState({
        elapsedMs: 5002,
        speed: 100,
        diverters: [false, true, false],
        score: 10,
        suitcases: [bag(1, "LHR", 300.2), bag(2, "LHR", 100.2)],
        events: [correct(0, 1)],
      }),
    );
  });

  it("diverter 2: AAR suitcase leaves at 750, checked at 7498 and 7502", () => {
    const stub = randomAll("AAR", 4);
    const open = toggle(createGame(stub.random), 2);
    const before = advance(open, 7498, stub.random);
    expect(before.suitcases.length).toBe(4);
    expect(before.events).toStrictEqual([]);
    const after = advance(before, 4, stub.random);
    // id 1 (2000): 550.2, id 2 (4000): 350.2, id 3 (6000): 150.2
    expectState(
      after,
      makeState({
        elapsedMs: 7502,
        speed: 100,
        diverters: [false, false, true],
        score: 10,
        suitcases: [bag(1, "AAR", 550.2), bag(2, "AAR", 350.2), bag(3, "AAR", 150.2)],
        events: [correct(0, 2)],
      }),
    );
  });

  it("the first open diverter the suitcase reaches wins, even if a later one is open too", () => {
    const stub = randomFor(["LHR", "CPH"]);
    const open = toggle(toggle(createGame(stub.random), 0), 1);
    const after = advance(open, 2502, stub.random);
    expect(after.events).toStrictEqual([wrong(0, 0)]);
    expect(after.lives).toBe(2);
  });
});

describe("R3 a closed diverter lets the suitcase pass", () => {
  it("suitcase 0 is still on the belt just past 250 with diverter 0 closed", () => {
    const stub = randomAll("CPH", 2);
    const after = advance(createGame(stub.random), 2502, stub.random);
    expectState(
      after,
      makeState({ elapsedMs: 2502, speed: 100, suitcases: [bag(0, "CPH", 250.2), bag(1, "CPH", 50.2)] }),
    );
  });

  it("opening a diverter after the suitcase has passed it has no effect on that suitcase", () => {
    const stub = randomAll("CPH", 6);
    // id 0 passes closed diverter 0 at 2500.
    const passed = advance(createGame(stub.random), 2502, stub.random);
    const opened = toggle(passed, 0);
    const mid = advance(opened, 2496, stub.random);
    // At 4998: id 0 at 499.8, still on the belt. id 1 (2000) reached the now-open diverter 0
    // at 4500 and was sorted. id 2 (4000) at 99.8.
    expectState(
      mid,
      makeState({
        elapsedMs: 4998,
        speed: 100,
        diverters: [true, false, false],
        score: 10,
        suitcases: [bag(0, "CPH", 499.8), bag(2, "CPH", 99.8)],
        events: [correct(1, 0)],
      }),
    );
    // On to 10 002: id 2 sorts at 6500, id 3 (6000) at 8500, id 0 passes 500 and 750
    // (closed) and misses at 10 000. id 4 (8000) at 200.2, id 5 (10 000) at 0.2.
    const end = advance(mid, 5004, stub.random);
    expect(stub.calls).toBe(6);
    expectState(
      end,
      makeState({
        elapsedMs: 10_002,
        speed: 100,
        diverters: [true, false, false],
        lives: 2,
        score: 30,
        suitcases: [bag(4, "CPH", 200.2), bag(5, "CPH", 0.2)],
        events: [correct(2, 0), correct(3, 0), missed(0)],
      }),
    );
  });

  it("opening then closing a diverter before the suitcase arrives lets it pass", () => {
    const stub = randomAll("CPH", 2);
    let s = advance(createGame(stub.random), 1000, stub.random);
    s = toggle(s, 0);
    s = advance(s, 1000, stub.random);
    s = toggle(s, 0);
    s = advance(s, 502, stub.random);
    expect(s.events).toStrictEqual([]);
    expect(s.suitcases.length).toBe(2);
    expect(s.score).toBe(0);
  });

  it("opening a diverter shortly before the suitcase arrives takes it", () => {
    const stub = randomAll("CPH", 2);
    let s = advance(createGame(stub.random), 2400, stub.random);
    s = toggle(s, 0);
    s = advance(s, 102, stub.random);
    expect(s.events).toStrictEqual([correct(0, 0)]);
  });
});

describe("R3 crossing rule prev < P <= next (hand-built states)", () => {
  // elapsedMs 2600: ids so far 0 and 1, speed 100, no spawn at 2601.
  it("a suitcase 0.05 before an open diverter crosses it in the next step", () => {
    const s: GameState = makeState({
      elapsedMs: 2600,
      speed: 100,
      diverters: [true, false, false],
      suitcases: [bag(1, "CPH", 249.95)],
    });
    expectState(
      advance(s, 1, noRandom().random),
      makeState({
        elapsedMs: 2601,
        speed: 100,
        diverters: [true, false, false],
        score: 10,
        suitcases: [],
        events: [correct(1, 0)],
      }),
    );
  });

  it("a suitcase exactly at an open diverter's position does not cross it (prev < P is false)", () => {
    const s: GameState = makeState({
      elapsedMs: 2600,
      speed: 100,
      diverters: [true, false, false],
      suitcases: [bag(1, "CPH", 250)],
    });
    expectState(
      advance(s, 1, noRandom().random),
      makeState({
        elapsedMs: 2601,
        speed: 100,
        diverters: [true, false, false],
        suitcases: [bag(1, "CPH", 250.1)],
      }),
    );
  });
});

describe("R3 several diverters crossed in one step, evaluated in belt order (hand-built states)", () => {
  // elapsedMs 375 000 001: speed = 100 + 20 * floor(375000001 / 30000) = 100 + 20 * 12500 = 250 100,
  // so one step moves 250.1 units. Ids so far: floor(375000001 / 2000) = 187 500, so 187 500 is valid.
  // 375 000 002 is not a multiple of 2000, so no spawn.
  const E = 375_000_001;
  const V = 250_100;
  const one = (position: number, diverters: readonly [boolean, boolean, boolean]): GameState =>
    makeState({ elapsedMs: E, speed: V, diverters, suitcases: [bag(187_500, "LHR", position)] });
  const after = (fields: Partial<GameState>): GameState =>
    makeState({ elapsedMs: E + 1, speed: V, suitcases: [], ...fields });

  it("249.95 -> 500.05 crosses 250 (closed) and 500 (open): gate 1", () => {
    const d = [false, true, true] as const;
    expectState(advance(one(249.95, d), 1, noRandom().random), after({ diverters: d, score: 10, events: [correct(187_500, 1)] }));
  });

  it("249.95 -> 500.05 crosses 250 (open) and 500 (open): the first, gate 0, wins", () => {
    const d = [true, true, false] as const;
    expectState(
      advance(one(249.95, d), 1, noRandom().random),
      after({ diverters: d, lives: 2, events: [wrong(187_500, 0)] }),
    );
  });

  it("499.95 -> 750.05 crosses 500 (closed) and 750 (open): gate 2", () => {
    const d = [true, false, true] as const;
    expectState(
      advance(one(499.95, d), 1, noRandom().random),
      after({ diverters: d, lives: 2, events: [wrong(187_500, 2)] }),
    );
  });

  it("749.95 -> 1000.05 crosses 750 (open) and reaches 1000: it leaves at gate 2, not missed", () => {
    const d = [false, false, true] as const;
    expectState(
      advance(one(749.95, d), 1, noRandom().random),
      after({ diverters: d, lives: 2, events: [wrong(187_500, 2)] }),
    );
  });

  it("749.95 -> 1000.05 crosses 750 (closed) and reaches 1000: missed", () => {
    const d = [true, true, false] as const;
    expectState(
      advance(one(749.95, d), 1, noRandom().random),
      after({ diverters: d, lives: 2, events: [missed(187_500)] }),
    );
  });

  it("three diverters in one step: 249.95 -> 750.05 at speed 500 100, the first open one wins", () => {
    // elapsedMs 750 000 001: speed = 100 + 20 * 25 000 = 500 100, one step = 500.1 units.
    // Ids so far: floor(750000001 / 2000) = 375 000.
    const d = [false, true, true] as const;
    const s: GameState = makeState({
      elapsedMs: 750_000_001,
      speed: 500_100,
      diverters: d,
      suitcases: [bag(375_000, "LHR", 249.95)],
    });
    expectState(
      advance(s, 1, noRandom().random),
      makeState({
        elapsedMs: 750_000_002,
        speed: 500_100,
        diverters: d,
        score: 10,
        suitcases: [],
        events: [correct(375_000, 1)],
      }),
    );
  });
});
