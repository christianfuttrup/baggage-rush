// API shape: exported constants, types and signatures, and createGame's initial state.
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  BELT_LENGTH,
  DESTINATIONS,
  DIVERTER_POSITIONS,
  POINTS_PER_SORT,
  SPAWN_INTERVAL_MS,
  SPEED_STEP,
  SPEED_STEP_INTERVAL_MS,
  START_LIVES,
  START_SPEED,
  createGame,
  nextHighscore,
  tick,
  toggleDiverter,
  type Destination,
  type GameEvent,
  type GameState,
  type Outcome,
  type RandomSource,
  type Suitcase,
} from "../src/game/index";
import { bag, expectState, makeState, queuedRandom, R } from "./support/helpers";

describe("exported constants", () => {
  it("have the values in the spec", () => {
    expect(BELT_LENGTH).toBe(1000);
    expect(DIVERTER_POSITIONS).toEqual([250, 500, 750]);
    expect(DESTINATIONS).toEqual(["CPH", "LHR", "AAR"]);
    expect(SPAWN_INTERVAL_MS).toBe(2000);
    expect(START_SPEED).toBe(100);
    expect(SPEED_STEP).toBe(20);
    expect(SPEED_STEP_INTERVAL_MS).toBe(30000);
    expect(START_LIVES).toBe(3);
    expect(POINTS_PER_SORT).toBe(10);
  });
});

describe("exported functions", () => {
  it("are all functions", () => {
    expect(typeof createGame).toBe("function");
    expect(typeof tick).toBe("function");
    expect(typeof toggleDiverter).toBe("function");
    expect(typeof nextHighscore).toBe("function");
  });

  it("have the exact signatures in the spec (checked by npm run typecheck)", () => {
    expectTypeOf(createGame).toEqualTypeOf<(random: RandomSource) => GameState>();
    expectTypeOf(tick).toEqualTypeOf<(state: GameState, dtMs: number, random: RandomSource) => GameState>();
    expectTypeOf(toggleDiverter).toEqualTypeOf<(state: GameState, index: number) => GameState>();
    expectTypeOf(nextHighscore).toEqualTypeOf<(previous: number, score: number) => number>();
  });
});

describe("exported types (checked by npm run typecheck)", () => {
  it("match the spec exactly", () => {
    expectTypeOf<Destination>().toEqualTypeOf<"CPH" | "LHR" | "AAR">();
    expectTypeOf<Outcome>().toEqualTypeOf<"correct" | "wrong" | "missed">();
    expectTypeOf<RandomSource>().toEqualTypeOf<() => number>();
    expectTypeOf<Suitcase>().toEqualTypeOf<{
      readonly id: number;
      readonly destination: "CPH" | "LHR" | "AAR";
      readonly position: number;
    }>();
    expectTypeOf<GameEvent>().toEqualTypeOf<{
      readonly suitcaseId: number;
      readonly outcome: "correct" | "wrong" | "missed";
      readonly gate?: number;
    }>();
    expectTypeOf<GameState>().toEqualTypeOf<{
      readonly suitcases: readonly {
        readonly id: number;
        readonly destination: "CPH" | "LHR" | "AAR";
        readonly position: number;
      }[];
      readonly diverters: readonly [boolean, boolean, boolean];
      readonly lives: number;
      readonly score: number;
      readonly elapsedMs: number;
      readonly speed: number;
      readonly status: "playing" | "over";
      readonly events: readonly {
        readonly suitcaseId: number;
        readonly outcome: "correct" | "wrong" | "missed";
        readonly gate?: number;
      }[];
    }>();
  });
});

describe("createGame initial state", () => {
  it("holds suitcase 0 at position 0, all diverters closed, 3 lives, score 0, time 0, speed 100, playing, no events", () => {
    const stub = queuedRandom([R.LHR]);
    const state = createGame(stub.random);
    expectState(
      state,
      makeState({
        suitcases: [bag(0, "LHR", 0)],
        diverters: [false, false, false],
        lives: 3,
        score: 0,
        elapsedMs: 0,
        speed: 100,
        status: "playing",
        events: [],
      }),
    );
  });

  it("calls random exactly once", () => {
    const stub = queuedRandom([R.CPH, R.CPH]);
    createGame(stub.random);
    expect(stub.calls).toBe(1);
  });

  it("has exactly the eight listed fields", () => {
    const state = createGame(queuedRandom([R.CPH]).random);
    expect(Object.keys(state).sort()).toEqual([
      "diverters",
      "elapsedMs",
      "events",
      "lives",
      "score",
      "speed",
      "status",
      "suitcases",
    ]);
    expect(Object.keys(state.suitcases[0] ?? {}).sort()).toEqual(["destination", "id", "position"]);
  });

  it("is plain data: survives a JSON round trip unchanged (no functions, no undefined, no class instances)", () => {
    const state = createGame(queuedRandom([R.AAR]).random);
    expect(JSON.parse(JSON.stringify(state))).toStrictEqual(state);
  });

  it("returns equal states for equal random values (a restart is createGame again)", () => {
    const a = createGame(queuedRandom([R.CPH]).random);
    const b = createGame(queuedRandom([R.CPH]).random);
    expectState(a, b);
  });
});
