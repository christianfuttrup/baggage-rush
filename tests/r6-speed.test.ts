// R6 Speed ramp: speed = 100 + 20 * floor(elapsedMs / 30000), no cap.
// Reachable runs use all-CPH suitcases with diverter 0 open, so every suitcase sorts at 250
// and no life is lost. Spawn k happens at 2000 * k.
//   Speed 100 (0.1 per ms):  reaches 250 after 2500 ms.
//   Speed 120 (0.12 per ms): reaches 250 after 250 / 0.12 = 2083.3 ms.
//   Speed 140 (0.14 per ms): reaches 250 after 250 / 0.14 = 1785.7 ms.
import { describe, expect, it } from "vitest";
import { createGame, type GameEvent, type GameState } from "../src/game/index";
import {
  advance,
  bag,
  correct,
  expectState,
  ids,
  makeState,
  randomAll,
  randomFor,
  toggle,
} from "./support/helpers";

const sortingGame = (count: number) => {
  const stub = randomAll("CPH", count);
  return { stub, start: toggle(createGame(stub.random), 0) };
};

const corrects = (from: number, to: number): GameEvent[] =>
  Array.from({ length: to - from + 1 }, (_: unknown, i: number) => correct(from + i, 0));

describe("R6 speed steps at exactly 30 000 ms", () => {
  it("is 100 at 29 999 and 120 at 30 000", () => {
    const { stub, start } = sortingGame(40);
    const at29999 = advance(start, 29_999, stub.random);
    // Spawns 0..28 000: ids 0..14 (15 calls). id 13 (26 000) sorted at 28 500; id 14 (28 000) at 199.9.
    expect(stub.calls).toBe(15);
    expectState(
      at29999,
      makeState({
        elapsedMs: 29_999,
        speed: 100,
        diverters: [true, false, false],
        score: 140,
        suitcases: [bag(14, "CPH", 199.9)],
        events: corrects(0, 13),
      }),
    );

    const at30000 = advance(at29999, 1, stub.random);
    // The step 29 999 -> 30 000 still moves at speed(29 999) = 100: id 14 to 200. id 15 spawns at 30 000.
    expect(stub.calls).toBe(16);
    expectState(
      at30000,
      makeState({
        elapsedMs: 30_000,
        speed: 120,
        diverters: [true, false, false],
        score: 140,
        suitcases: [bag(14, "CPH", 200), bag(15, "CPH", 0)],
        events: [],
      }),
    );
  });

  it("a tick across 30 000 uses the old speed up to the boundary and the new speed after it", () => {
    const { stub, start } = sortingGame(40);
    const at29990 = advance(start, 29_990, stub.random);
    // id 14 at 1990 * 0.1 = 199.
    expectState(
      at29990,
      makeState({
        elapsedMs: 29_990,
        speed: 100,
        diverters: [true, false, false],
        score: 140,
        suitcases: [bag(14, "CPH", 199)],
        events: corrects(0, 13),
      }),
    );
    const at30010 = advance(at29990, 20, stub.random);
    // id 14: 199 + 10 * 0.1 + 10 * 0.12 = 201.2. id 15 (spawned 30 000): 10 * 0.12 = 1.2.
    expectState(
      at30010,
      makeState({
        elapsedMs: 30_010,
        speed: 120,
        diverters: [true, false, false],
        score: 140,
        suitcases: [bag(14, "CPH", 201.2), bag(15, "CPH", 1.2)],
        events: [],
      }),
    );
  });

  it("is 120 at 59 999 and 140 at 60 000", () => {
    const { stub, start } = sortingGame(40);
    const at59999 = advance(start, 59_999, stub.random);
    expect(at59999.speed).toBe(120);
    const at60000 = advance(at59999, 1, stub.random);
    // id 29 (58 000) at 2000 * 0.12 = 240, not yet at 250. id 30 spawns at 60 000.
    // ids 0..28 sorted (id 28, spawned 56 000, at about 58 083): score 290. 31 calls.
    expect(stub.calls).toBe(31);
    expectState(
      at60000,
      makeState({
        elapsedMs: 60_000,
        speed: 140,
        diverters: [true, false, false],
        score: 290,
        suitcases: [bag(29, "CPH", 240), bag(30, "CPH", 0)],
        events: [],
      }),
    );
  });
});

describe("R6 the spawn interval stays 2000 ms whatever the speed", () => {
  it("one spawn per 2000 ms through 65 000 ms", () => {
    // Spawns at 0, 2000, ..., 64 000: 33 calls, ids 0..32.
    // id 32 (64 000) at 1000 * 0.14 = 140. id 31 (62 000) sorted at about 63 786.
    // Score: ids 0..31 = 320.
    const { stub, start } = sortingGame(40);
    const state = advance(start, 65_000, stub.random);
    expect(stub.calls).toBe(33);
    expectState(
      state,
      makeState({
        elapsedMs: 65_000,
        speed: 140,
        diverters: [true, false, false],
        score: 320,
        suitcases: [bag(32, "CPH", 140)],
        events: corrects(0, 31),
      }),
    );
  });

  it("spawns at 32 000 and 34 000 at speed 120, and not between", () => {
    const { stub, start } = sortingGame(40);
    let s = advance(start, 31_999, stub.random);
    expect(stub.calls).toBe(16);
    s = advance(s, 1, stub.random);
    expect(stub.calls).toBe(17);
    expect(ids(s)).toContain(16);
    s = advance(s, 1999, stub.random);
    expect(stub.calls).toBe(17);
    s = advance(s, 1, stub.random);
    expect(stub.calls).toBe(18);
    expect(ids(s)).toContain(17);
  });
});

describe("R6 no speed cap (hand-built states)", () => {
  it("speed 2080 at 2 999 998, 2100 at 3 000 000, positions moved at the speed of each step", () => {
    // speed(2 999 998) = 100 + 20 * 99 = 2080 (2.08 per step); speed(3 000 000) = 100 + 20 * 100 = 2100.
    // Ids so far: floor(2999998 / 2000) = 1499.
    const stub = randomFor(["AAR"]);
    const start: GameState = makeState({ elapsedMs: 2_999_998, speed: 2080, suitcases: [bag(1499, "CPH", 100)] });
    // Two steps at 2.08: 104.16. Then 3 000 000 is a spawn moment: id 1500 at 0.
    const at3m = advance(start, 2, stub.random);
    expect(stub.calls).toBe(1);
    expectState(
      at3m,
      makeState({ elapsedMs: 3_000_000, speed: 2100, suitcases: [bag(1499, "CPH", 104.16), bag(1500, "AAR", 0)] }),
    );
    // One step at 2.1.
    expectState(
      advance(at3m, 1, stub.random),
      makeState({
        elapsedMs: 3_000_001,
        speed: 2100,
        suitcases: [bag(1499, "CPH", 106.26), bag(1500, "AAR", 2.1)],
      }),
    );
  });

  it("keeps rising: speed at 300 000 000 is 100 + 20 * 10 000 = 200 100", () => {
    // Hand-built empty belt one step before. Ids so far: floor(299999999 / 2000) = 149 999.
    // speed(299 999 999) = 100 + 20 * 9999 = 200 080. 300 000 000 is a spawn moment: id 150 000.
    const stub = randomFor(["LHR"]);
    const start: GameState = makeState({ elapsedMs: 299_999_999, speed: 200_080, suitcases: [] });
    expectState(
      advance(start, 1, stub.random),
      makeState({ elapsedMs: 300_000_000, speed: 200_100, suitcases: [bag(150_000, "LHR", 0)] }),
    );
  });
});
