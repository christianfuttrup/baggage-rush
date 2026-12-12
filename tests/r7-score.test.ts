// R7 Score and highscore. Only a correct sort scores, 10 points, whatever the speed.
// Hand-built states put a suitcase 0.05 before a diverter (or the end) at speed 100,
// so its outcome falls in the middle of the next step.
import { describe, expect, it } from "vitest";
import { createGame, nextHighscore, type GameState } from "../src/game/index";
import {
  advance,
  bag,
  correct,
  expectState,
  makeState,
  missed,
  noRandom,
  randomAll,
  randomFor,
  toggle,
  wrong,
} from "./support/helpers";

describe("R7 score", () => {
  it("starts at 0", () => {
    expect(createGame(randomFor(["CPH"]).random).score).toBe(0);
  });

  it("a correct sort adds 10", () => {
    const start: GameState = makeState({
      elapsedMs: 1000,
      speed: 100,
      score: 70,
      diverters: [false, true, false],
      suitcases: [bag(0, "LHR", 499.95)],
    });
    expect(advance(start, 1, noRandom().random).score).toBe(80);
  });

  it("a wrong sort leaves the score unchanged (no penalty)", () => {
    const start: GameState = makeState({
      elapsedMs: 1000,
      speed: 100,
      score: 70,
      diverters: [false, true, false],
      suitcases: [bag(0, "AAR", 499.95)],
    });
    const after = advance(start, 1, noRandom().random);
    expect(after.events).toStrictEqual([wrong(0, 1)]);
    expect(after.score).toBe(70);
  });

  it("a miss leaves the score unchanged (no penalty)", () => {
    const start: GameState = makeState({ elapsedMs: 1000, speed: 100, score: 70, suitcases: [bag(0, "AAR", 999.95)] });
    const after = advance(start, 1, noRandom().random);
    expect(after.events).toStrictEqual([missed(0)]);
    expect(after.score).toBe(70);
  });

  it("speed does not affect points: a correct sort at speed 2080 adds 10", () => {
    // Hand-built at 2 999 999: speed = 100 + 20 * floor(2999999 / 30000) = 100 + 20 * 99 = 2080.
    // One step moves 2.08: 249 -> 251.08 crosses open diverter 0. 3 000 000 is a spawn moment: id 1500.
    // speed(3 000 000) = 100 + 20 * 100 = 2100.
    const stub = randomFor(["CPH"]);
    const start: GameState = makeState({
      elapsedMs: 2_999_999,
      speed: 2080,
      score: 500,
      diverters: [true, false, false],
      suitcases: [bag(1499, "CPH", 249)],
    });
    expectState(
      advance(start, 1, stub.random),
      makeState({
        elapsedMs: 3_000_000,
        speed: 2100,
        score: 510,
        diverters: [true, false, false],
        suitcases: [bag(1500, "CPH", 0)],
        events: [correct(1499, 0)],
      }),
    );
  });

  it("reachable: 3 correct sorts at speed 100 give 30", () => {
    // All CPH, diverter 0 open: ids 0, 1, 2 sort at 2500, 4500, 6500. Checked at 6502.
    const stub = randomAll("CPH", 4);
    const after = advance(toggle(createGame(stub.random), 0), 6502, stub.random);
    expect(after.score).toBe(30);
    expect(after.events).toStrictEqual([correct(0, 0), correct(1, 0), correct(2, 0)]);
  });

  it("reachable: correct sorts at speed 120 still give 10 each", () => {
    // All CPH, diverter 0 open, 30 000 -> 34 000 at speed 120.
    // id 14 (28 000) is at 200 at 30 000 and reaches 250 after 50 / 0.12 = 416.7 ms (about 30 417).
    // id 15 (30 000) reaches 250 after 2083.3 ms (about 32 083). id 16 (32 000) at about 34 083: not yet.
    const stub = randomAll("CPH", 20);
    const at30000 = advance(toggle(createGame(stub.random), 0), 30_000, stub.random);
    expect(at30000.score).toBe(140);
    const at34000 = advance(at30000, 4000, stub.random);
    expect(at34000.events).toStrictEqual([correct(14, 0), correct(15, 0)]);
    expect(at34000.score).toBe(160);
  });
});

describe("R7 nextHighscore returns the larger of previous and score", () => {
  it.each([
    [0, 0, 0],
    [0, 10, 10],
    [10, 0, 10],
    [100, 40, 100],
    [40, 100, 100],
    [70, 70, 70],
    [3000, 2990, 3000],
  ])("nextHighscore(%s, %s) = %s", (previous, score, expected) => {
    expect(nextHighscore(previous, score)).toBe(expected);
  });
});
