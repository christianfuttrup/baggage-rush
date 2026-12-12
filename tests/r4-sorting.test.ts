// R4 Sorting: correct, wrong and missed outcomes, removal and events.
// Hand-built states at speed 100 (0.1 per step) put a suitcase 0.05 before a diverter or the
// end, so its outcome falls in the middle of the next step. Reachable moments are checked
// 2 ms either side of the calculated value.
import { describe, expect, it } from "vitest";
import { createGame, type Destination, type GameEvent, type GameState } from "../src/game/index";
import {
  advance,
  bag,
  correct,
  expectState,
  ids,
  makeState,
  missed,
  noRandom,
  randomAll,
  randomFor,
  toggle,
  wrong,
} from "./support/helpers";

describe("R4 every destination at every gate (hand-built states)", () => {
  // elapsedMs 1000: only id 0 exists so far; no spawn at 1001.
  const positions = [250, 500, 750];
  const destinations: Destination[] = ["CPH", "LHR", "AAR"];
  const cases: [number, Destination][] = [];
  for (const gate of [0, 1, 2]) for (const d of destinations) cases.push([gate, d]);

  it.each(cases)("gate %s, destination %s", (gate, destination) => {
    const diverters: [boolean, boolean, boolean] = [gate === 0, gate === 1, gate === 2];
    const start: GameState = makeState({
      elapsedMs: 1000,
      speed: 100,
      diverters,
      suitcases: [bag(0, destination, (positions[gate] as number) - 0.05)],
    });
    const isCorrect = destination === destinations[gate];
    expectState(
      advance(start, 1, noRandom().random),
      makeState({
        elapsedMs: 1001,
        speed: 100,
        diverters,
        lives: isCorrect ? 3 : 2,
        score: isCorrect ? 10 : 0,
        suitcases: [],
        events: [isCorrect ? correct(0, gate) : wrong(0, gate)],
      }),
    );
  });
});

describe("R4 missed", () => {
  it("a suitcase reaching 1000 is removed, costs a life, scores nothing, and its event has no gate key", () => {
    const start: GameState = makeState({
      elapsedMs: 1000,
      speed: 100,
      score: 20,
      suitcases: [bag(0, "AAR", 999.95)],
    });
    const after = advance(start, 1, noRandom().random);
    expectState(
      after,
      makeState({ elapsedMs: 1001, speed: 100, lives: 2, score: 20, suitcases: [], events: [missed(0)] }),
    );
    const event = after.events[0] as GameEvent;
    expect("gate" in event).toBe(false);
  });

  it("reachable: suitcase 0 with all diverters closed misses at 10 000, checked at 9998 and 10 002", () => {
    const stub = randomFor(["CPH", "LHR", "AAR", "CPH", "LHR", "AAR"]);
    const before = advance(createGame(stub.random), 9998, stub.random);
    // Spawns at 2000..8000: ids 1..4 at 799.8, 599.8, 399.8, 199.8; id 0 at 999.8.
    expectState(
      before,
      makeState({
        elapsedMs: 9998,
        speed: 100,
        suitcases: [
          bag(0, "CPH", 999.8),
          bag(1, "LHR", 799.8),
          bag(2, "AAR", 599.8),
          bag(3, "CPH", 399.8),
          bag(4, "LHR", 199.8),
        ],
      }),
    );
    const after = advance(before, 4, stub.random);
    // id 5 spawns at 10 000 and is at 0.2.
    expectState(
      after,
      makeState({
        elapsedMs: 10_002,
        speed: 100,
        lives: 2,
        suitcases: [
          bag(1, "LHR", 800.2),
          bag(2, "AAR", 600.2),
          bag(3, "CPH", 400.2),
          bag(4, "LHR", 200.2),
          bag(5, "AAR", 0.2),
        ],
        events: [missed(0)],
      }),
    );
    expect(stub.calls).toBe(6);
  });
});

describe("R4 reachable correct and wrong sorts", () => {
  it("wrong: an LHR suitcase at open diverter 0 costs a life and scores nothing, checked at 2498 and 2502", () => {
    const stub = randomFor(["LHR", "CPH"]);
    const open = toggle(createGame(stub.random), 0);
    const before = advance(open, 2498, stub.random);
    expect(before.lives).toBe(3);
    expect(ids(before)).toEqual([0, 1]);
    const after = advance(before, 4, stub.random);
    expectState(
      after,
      makeState({
        elapsedMs: 2502,
        speed: 100,
        diverters: [true, false, false],
        lives: 2,
        score: 0,
        suitcases: [bag(1, "CPH", 50.2)],
        events: [wrong(0, 0)],
      }),
    );
  });

  it("each suitcase has exactly one outcome: a sorted suitcase produces no further events", () => {
    const stub = randomAll("CPH", 10);
    const open = toggle(createGame(stub.random), 0);
    const sorted = advance(open, 2502, stub.random);
    expect(sorted.events).toStrictEqual([correct(0, 0)]);
    // Later outcomes are only for other suitcases.
    const later = advance(sorted, 12_000, stub.random);
    expect(later.events.filter((e: GameEvent) => e.suitcaseId === 0)).toEqual([]);
  });
});

describe("R4 events", () => {
  it("hold the tick's outcomes in processing order (here, the order they happened)", () => {
    // Diverter 0 open. id 0 CPH correct at 2500, id 1 LHR wrong at 4500.
    const stub = randomFor(["CPH", "LHR", "CPH"]);
    const open = toggle(createGame(stub.random), 0);
    const after = advance(open, 5000, stub.random);
    // id 2 (4000) at 100.
    expectState(
      after,
      makeState({
        elapsedMs: 5000,
        speed: 100,
        diverters: [true, false, false],
        lives: 2,
        score: 10,
        suitcases: [bag(2, "CPH", 100)],
        events: [correct(0, 0), wrong(1, 0)],
      }),
    );
  });

  it("are emptied at the start of every tick", () => {
    const stub = randomFor(["CPH", "CPH"]);
    const open = toggle(createGame(stub.random), 0);
    const withOutcome = advance(open, 2502, stub.random);
    expect(withOutcome.events).toStrictEqual([correct(0, 0)]);
    expect(advance(withOutcome, 1, stub.random).events).toStrictEqual([]);
    expect(advance(withOutcome, 0, stub.random).events).toStrictEqual([]);
  });

  it("several outcomes in one step are processed from highest position to lowest", () => {
    // Hand-built at elapsedMs 4100 (ids 0..2 exist, no spawn at 4101), speed 100.
    // After the move: id 0 at 1000.05 (missed), id 1 at 750.05 crosses open diverter 2 (AAR: correct),
    // id 2 at 500.05 crosses open diverter 1 (CPH: wrong).
    const start: GameState = makeState({
      elapsedMs: 4100,
      speed: 100,
      diverters: [false, true, true],
      suitcases: [bag(0, "CPH", 999.95), bag(1, "AAR", 749.95), bag(2, "CPH", 499.95)],
    });
    expectState(
      advance(start, 1, noRandom().random),
      makeState({
        elapsedMs: 4101,
        speed: 100,
        diverters: [false, true, true],
        lives: 1,
        score: 10,
        suitcases: [],
        events: [missed(0), correct(1, 2), wrong(2, 1)],
      }),
    );
  });

  it("processing order follows position, not id", () => {
    // Hand-built: id 0 is behind id 1. Highest position first, so id 1's event comes first.
    const start: GameState = makeState({
      elapsedMs: 4100,
      speed: 100,
      diverters: [false, false, true],
      suitcases: [bag(0, "AAR", 749.95), bag(1, "LHR", 999.95), bag(2, "CPH", 410)],
    });
    expectState(
      advance(start, 1, noRandom().random),
      makeState({
        elapsedMs: 4101,
        speed: 100,
        diverters: [false, false, true],
        lives: 2,
        score: 10,
        suitcases: [bag(2, "CPH", 410.1)],
        events: [missed(1), correct(0, 2)],
      }),
    );
  });
});
