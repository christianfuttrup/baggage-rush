// R5 Lives and game over.
// Hand-built states at speed 100 (0.1 per step) place a suitcase 0.05 before a diverter or
// the end, so its outcome falls in the middle of the next step and the exact step is safe to assert.
// Reachable game overs are checked with the spec's margin: the exact millisecond may be one
// step either side of the calculated moment.
import { describe, expect, it } from "vitest";
import { createGame, type GameState } from "../src/game/index";
import {
  advance,
  advanceBy,
  bag,
  correct,
  expectPosition,
  expectState,
  expectTickRangeError,
  ids,
  makeState,
  missed,
  noRandom,
  queuedRandom,
  R,
  randomFor,
  randomSplits,
  toggle,
  withEvents,
  wrong,
} from "./support/helpers";

describe("R5 starting lives", () => {
  it("a game starts with 3 lives", () => {
    expect(createGame(queuedRandom([R.CPH]).random).lives).toBe(3);
  });
});

describe("R5 game over stops at the exact step (hand-built states)", () => {
  it("the last life lost ends the game at once; the rest of the tick does not happen", () => {
    const start: GameState = makeState({
      elapsedMs: 1000,
      speed: 100,
      lives: 1,
      score: 40,
      suitcases: [bag(0, "CPH", 999.95)],
    });
    // Step 1000 -> 1001: 999.95 + 0.1 = 1000.05, missed, lives 0. elapsedMs stays 1001, not 1010.
    expectState(
      advance(start, 10, noRandom().random),
      makeState({
        elapsedMs: 1001,
        speed: 100,
        lives: 0,
        score: 40,
        status: "over",
        suitcases: [],
        events: [missed(0)],
      }),
    );
  });

  it("game over and a spawn at the same instant: no spawn and no random call", () => {
    // Step 1999 -> 2000 ends the game; 2000 is a spawn moment, but outcomes come first.
    const start: GameState = makeState({ elapsedMs: 1999, speed: 100, lives: 1, suitcases: [bag(0, "LHR", 999.95)] });
    const stub = noRandom();
    expectState(
      advance(start, 5, stub.random),
      makeState({ elapsedMs: 2000, speed: 100, lives: 0, status: "over", suitcases: [], events: [missed(0)] }),
    );
    expect(stub.calls).toBe(0);
  });

  it("contrast: the same miss with a life to spare is followed by the spawn at 2000", () => {
    const start: GameState = makeState({ elapsedMs: 1999, speed: 100, lives: 2, suitcases: [bag(0, "LHR", 999.95)] });
    const stub = randomFor(["AAR"]);
    // Miss at 2000, id 1 spawns at 2000, then moves 4 steps: 0.4.
    expectState(
      advance(start, 5, stub.random),
      makeState({ elapsedMs: 2004, speed: 100, lives: 1, suitcases: [bag(1, "AAR", 0.4)], events: [missed(0)] }),
    );
    expect(stub.calls).toBe(1);
  });

  it("game over on the step that reaches 30 000: speed is already 120, no spawn", () => {
    // Step 29 999 -> 30 000 moves at speed(29 999) = 100, then speed becomes speed(30 000) = 120,
    // then the miss ends the game before the spawn at 30 000. Ids so far: floor(29999 / 2000) = 14.
    const start: GameState = makeState({ elapsedMs: 29_999, speed: 100, lives: 1, suitcases: [bag(14, "CPH", 999.95)] });
    const stub = noRandom();
    expectState(
      advance(start, 3, stub.random),
      makeState({ elapsedMs: 30_000, speed: 120, lives: 0, status: "over", suitcases: [], events: [missed(14)] }),
    );
    expect(stub.calls).toBe(0);
  });
});

describe("R5 several outcomes in the game-over step (hand-built states)", () => {
  // elapsedMs 4100: ids 0..2 exist, no spawn at 4101, speed 100.
  it("outcomes after the one that ends the game do not happen; those suitcases stay where they moved", () => {
    // After the move: id 0 at 1000.05 (missed, last life), id 1 at 750.05 past open diverter 2,
    // id 2 at 410.1. Only id 0 is resolved.
    const start: GameState = makeState({
      elapsedMs: 4100,
      speed: 100,
      lives: 1,
      diverters: [false, false, true],
      suitcases: [bag(0, "CPH", 999.95), bag(1, "CPH", 749.95), bag(2, "AAR", 410)],
    });
    expectState(
      advance(start, 1, noRandom().random),
      makeState({
        elapsedMs: 4101,
        speed: 100,
        lives: 0,
        status: "over",
        diverters: [false, false, true],
        suitcases: [bag(1, "CPH", 750.05), bag(2, "AAR", 410.1)],
        events: [missed(0)],
      }),
    );
  });

  it("the highest position is processed first even when its id is higher", () => {
    // id 0 at 749.95 (wrong at gate 2), id 1 at 999.95 (missed). id 1 goes first and ends the game.
    const start: GameState = makeState({
      elapsedMs: 4100,
      speed: 100,
      lives: 1,
      diverters: [false, false, true],
      suitcases: [bag(0, "CPH", 749.95), bag(1, "LHR", 999.95)],
    });
    expectState(
      advance(start, 1, noRandom().random),
      makeState({
        elapsedMs: 4101,
        speed: 100,
        lives: 0,
        status: "over",
        diverters: [false, false, true],
        suitcases: [bag(0, "CPH", 750.05)],
        events: [missed(1)],
      }),
    );
  });

  it("with 2 lives, two life-losing outcomes in one step both happen and lives end at 0, not below", () => {
    const start: GameState = makeState({
      elapsedMs: 4100,
      speed: 100,
      lives: 2,
      diverters: [false, false, true],
      suitcases: [bag(0, "CPH", 999.95), bag(1, "CPH", 749.95), bag(2, "AAR", 410)],
    });
    expectState(
      advance(start, 1, noRandom().random),
      makeState({
        elapsedMs: 4101,
        speed: 100,
        lives: 0,
        status: "over",
        diverters: [false, false, true],
        suitcases: [bag(2, "AAR", 410.1)],
        events: [missed(0), wrong(1, 2)],
      }),
    );
  });

  it("with 1 life, a correct sort processed first still scores before a wrong one ends the game", () => {
    // id 0 at 749.95 AAR -> correct at gate 2; id 1 at 499.95 CPH -> wrong at gate 1.
    const start: GameState = makeState({
      elapsedMs: 4100,
      speed: 100,
      lives: 1,
      score: 30,
      diverters: [false, true, true],
      suitcases: [bag(0, "AAR", 749.95), bag(1, "CPH", 499.95)],
    });
    expectState(
      advance(start, 1, noRandom().random),
      makeState({
        elapsedMs: 4101,
        speed: 100,
        lives: 0,
        score: 40,
        status: "over",
        diverters: [false, true, true],
        suitcases: [],
        events: [correct(0, 2), wrong(1, 1)],
      }),
    );
  });
});

describe("R5 reachable game over", () => {
  it("three wrong sorts at diverter 0 end the game at about 6500; the rest of a huge tick does not happen", () => {
    // All LHR, diverter 0 open: ids 0, 1, 2 are wrong at 2500, 4500, 6500.
    // Spawns before that: 0, 2000, 4000, 6000 (4 calls); none at 8000.
    const lhr = ["LHR", "LHR", "LHR", "LHR", "LHR"] as const;

    const stubBefore = randomFor(lhr);
    const before = advance(toggle(createGame(stubBefore.random), 0), 6498, stubBefore.random);
    expect(stubBefore.calls).toBe(4);
    expect(before.status).toBe("playing");
    expect(before.lives).toBe(1);
    expect(ids(before)).toEqual([2, 3]);

    const stub = randomFor(lhr);
    const over = advance(toggle(createGame(stub.random), 0), 1_000_000, stub.random);
    expect(stub.calls).toBe(4);
    expect(over.status).toBe("over");
    expect(over.lives).toBe(0);
    expect(over.score).toBe(0);
    // Calculated moment 6500; the spec allows one step either side.
    expect(over.elapsedMs).toBeGreaterThanOrEqual(6499);
    expect(over.elapsedMs).toBeLessThanOrEqual(6501);
    expect(over.speed).toBe(100);
    expect(over.events).toStrictEqual([wrong(0, 0), wrong(1, 0), wrong(2, 0)]);
    // id 3 (spawned 6000) stays where it was: 0.1 * (elapsedMs - 6000).
    expect(ids(over)).toEqual([3]);
    expectPosition((over.suitcases[0] ?? bag(-1, "CPH", Number.NaN)).position, 0.1 * (over.elapsedMs - 6000), "id 3");
  });

  it("three misses with all diverters closed: game over at about 14 000, random called once per spawn", () => {
    // ids 0, 1, 2 miss at 10 000, 12 000, 14 000. 14 000 is also a spawn moment; which side of it
    // the third miss lands on may vary by one step, so either outcome is accepted, but it must be
    // consistent: a spawn at 14 000 happens (and calls random) only if the game was still on.
    const stub = queuedRandom(new Array<number>(20).fill(R.AAR));
    const over = advance(createGame(stub.random), 20_000, stub.random);
    expect(over.status).toBe("over");
    expect(over.lives).toBe(0);
    expect(over.events).toStrictEqual([missed(0), missed(1), missed(2)]);
    expect(over.elapsedMs).toBeGreaterThanOrEqual(13_999);
    expect(over.elapsedMs).toBeLessThanOrEqual(14_001);
    const spawnedAt14000 = stub.calls === 8;
    expect([7, 8]).toContain(stub.calls);
    expect(ids(over)).toEqual(spawnedAt14000 ? [3, 4, 5, 6, 7] : [3, 4, 5, 6]);
    if (spawnedAt14000) expect(over.elapsedMs).toBeGreaterThan(14_000);
    else expect(over.elapsedMs).toBeLessThanOrEqual(14_000);
  });
});

describe("R5 the state is frozen after game over (property)", () => {
  const overStates: [string, () => GameState][] = [
    [
      "hand-built game over with suitcases left on the belt",
      () =>
        advance(
          makeState({
            elapsedMs: 4100,
            speed: 100,
            lives: 1,
            diverters: [false, false, true],
            suitcases: [bag(0, "CPH", 999.95), bag(1, "CPH", 749.95), bag(2, "AAR", 410)],
          }),
          1,
          noRandom().random,
        ),
    ],
    [
      "reachable game over after three wrong sorts",
      () => {
        const stub = randomFor(["LHR", "LHR", "LHR", "LHR"]);
        return advance(toggle(createGame(stub.random), 0), 7000, stub.random);
      },
    ],
  ];

  for (const [name, makeOver] of overStates) {
    describe(name, () => {
      it.each([0, 1, 2, 1999, 2000, 2001, 30_000, 10_000_000])(
        "tick(over, %s) returns an equal state with events emptied and never calls random",
        (dt) => {
          const over = makeOver();
          expect(over.status).toBe("over");
          const stub = noRandom();
          expectState(advance(over, dt, stub.random), withEvents(over, []));
          expect(stub.calls).toBe(0);
        },
      );

      it("any sequence of ticks keeps it frozen", () => {
        const over = makeOver();
        for (const seed of [11, 12, 13]) {
          const stub = noRandom();
          const after = advanceBy(over, randomSplits(50_000, seed, 5000), stub.random);
          expectState(after, withEvents(over, []));
          expect(stub.calls).toBe(0);
        }
      });

      it.each([0, 1, 2, -1, 3, 1.5])("toggleDiverter(over, %s) returns an equal state", (index) => {
        const over = makeOver();
        expectState(toggle(over, index), over);
      });

      it("invalid dtMs still throws RangeError", () => {
        const over = makeOver();
        expectTickRangeError(over, -1, noRandom().random);
        expectTickRangeError(over, 0.5, noRandom().random);
      });
    });
  }
});
