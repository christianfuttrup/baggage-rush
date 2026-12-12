// Shared test helpers. Everything here goes through the public entry point only.
import { expect } from "vitest";
import {
  tick,
  toggleDiverter,
  type Destination,
  type GameEvent,
  type GameState,
  type RandomSource,
  type Suitcase,
} from "../../src/game/index";

/** Spec, Testing Decisions: positions are compared with a tolerance of 1e-6 (absolute, inclusive). */
export const POSITION_TOLERANCE = 1e-6;

// ---------------------------------------------------------------------------
// Random stubs
// ---------------------------------------------------------------------------

export interface RandomStub {
  readonly random: RandomSource;
  /** How many times `random` has been called so far. */
  readonly calls: number;
}

/**
 * A queued random stub. Returns `values` in order and counts calls.
 * Calling it more often than there are values throws a plain Error, so an
 * extra call can never be mistaken for a RangeError from the game.
 */
export function queuedRandom(values: readonly number[]): RandomStub {
  let calls = 0;
  const random: RandomSource = () => {
    calls += 1;
    if (calls > values.length) {
      throw new Error(`random stub exhausted: call ${calls}, only ${values.length} values queued`);
    }
    return values[calls - 1] as number;
  };
  return {
    random,
    get calls() {
      return calls;
    },
  };
}

/**
 * A value of r that maps to each destination via DESTINATIONS[Math.floor(r * 3)]:
 * floor(0 * 3) = 0 -> CPH, floor(0.5 * 3) = 1 -> LHR, floor(0.9 * 3) = 2 -> AAR.
 */
export const R = { CPH: 0, LHR: 0.5, AAR: 0.9 } as const;

export function rFor(destination: Destination): number {
  switch (destination) {
    case "CPH":
      return R.CPH;
    case "LHR":
      return R.LHR;
    case "AAR":
      return R.AAR;
    default:
      throw new Error(`unknown destination ${String(destination)}`);
  }
}

/** A queued stub whose spawns get these destinations, in order. */
export function randomFor(destinations: readonly Destination[]): RandomStub {
  return queuedRandom(destinations.map((d: Destination) => rFor(d)));
}

/** A queued stub that gives `count` suitcases the same destination. */
export function randomAll(destination: Destination, count: number): RandomStub {
  return queuedRandom(new Array<number>(count).fill(rFor(destination)));
}

/** A stub that must never be called. */
export function noRandom(): RandomStub {
  return queuedRandom([]);
}

// ---------------------------------------------------------------------------
// Purity: deep-freeze inputs and check they are unchanged
// ---------------------------------------------------------------------------

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    Object.freeze(value);
    for (const key of Object.keys(value)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

/** tick with a deep-frozen input, asserting the input is unchanged afterwards. */
export function advance(state: GameState, dtMs: number, random: RandomSource): GameState {
  deepFreeze(state);
  const before: unknown = structuredClone(state);
  const next: GameState = tick(state, dtMs, random);
  expect(state, "tick must not change its input state").toStrictEqual(before);
  return next;
}

/** Cheaper variant for long loops of tiny ticks: freezing alone makes any mutation throw. */
export function advanceFrozen(state: GameState, dtMs: number, random: RandomSource): GameState {
  return tick(deepFreeze(state), dtMs, random);
}

/** Apply a list of tick durations in order. */
export function advanceBy(state: GameState, splits: readonly number[], random: RandomSource): GameState {
  let current = state;
  for (const dt of splits) current = advanceFrozen(current, dt, random);
  return current;
}

/** toggleDiverter with a deep-frozen input, asserting the input is unchanged afterwards. */
export function toggle(state: GameState, index: number): GameState {
  deepFreeze(state);
  const before: unknown = structuredClone(state);
  const next: GameState = toggleDiverter(state, index);
  expect(state, "toggleDiverter must not change its input state").toStrictEqual(before);
  return next;
}

/** Assert that tick throws RangeError and leaves its (frozen) input unchanged. */
export function expectTickRangeError(state: GameState, dtMs: number, random: RandomSource): void {
  deepFreeze(state);
  const before: unknown = structuredClone(state);
  expect(() => tick(state, dtMs, random)).toThrow(RangeError);
  expect(state, "tick must not change its input state, even when it throws").toStrictEqual(before);
}

// ---------------------------------------------------------------------------
// Building values
// ---------------------------------------------------------------------------

export function bag(id: number, destination: Destination, position: number): Suitcase {
  return { id, destination, position };
}

export function correct(suitcaseId: number, gate: number): GameEvent {
  return { suitcaseId, outcome: "correct", gate };
}

export function wrong(suitcaseId: number, gate: number): GameEvent {
  return { suitcaseId, outcome: "wrong", gate };
}

/** A miss has no `gate` key at all. */
export function missed(suitcaseId: number): GameEvent {
  return { suitcaseId, outcome: "missed" };
}

type StateFields = Pick<GameState, "elapsedMs" | "speed" | "suitcases"> & Partial<GameState>;

/**
 * Build a GameState by hand. Defaults: all diverters closed, 3 lives, score 0,
 * playing, no events. Callers must keep it consistent with the spec: integer
 * elapsedMs, speed = 100 + 20 * floor(elapsedMs / 30000), ids no higher than
 * floor(elapsedMs / 2000), suitcases in ascending id order, positions in [0, 1000).
 */
export function makeState(fields: StateFields): GameState {
  return {
    diverters: [false, false, false],
    lives: 3,
    score: 0,
    status: "playing",
    events: [],
    ...fields,
  };
}

/** The ids on the belt, in array order. */
export function ids(state: GameState): number[] {
  return state.suitcases.map((s: Suitcase) => s.id);
}

/** The same state with `events` replaced. */
export function withEvents(state: GameState, events: readonly GameEvent[]): GameState {
  return { ...state, events };
}

// ---------------------------------------------------------------------------
// Whole-state comparison
// ---------------------------------------------------------------------------

const STATE_KEYS = ["diverters", "elapsedMs", "events", "lives", "score", "speed", "status", "suitcases"];
const SUITCASE_KEYS = ["destination", "id", "position"];

export function expectPosition(actual: number, expected: number, label = "position"): void {
  expect(typeof actual, `${label} must be a number`).toBe("number");
  expect(
    Math.abs(actual - expected),
    `${label}: got ${actual}, expected ${expected} within ${POSITION_TOLERANCE}`,
  ).toBeLessThanOrEqual(POSITION_TOLERANCE);
}

function withoutPositions(state: GameState): Record<string, unknown> {
  return {
    ...state,
    suitcases: state.suitcases.map((s: Suitcase) => ({
      keys: Object.keys(s).sort(),
      id: s.id,
      destination: s.destination,
    })),
  };
}

/**
 * Whole-state equality: exactly the listed fields, every field strictly equal
 * (so an `undefined` gate is not the same as an absent one), except suitcase
 * positions, which match within 1e-6. Suitcases are compared in array order
 * (ascending id, as the lead settled).
 */
export function expectState(actual: GameState, expected: GameState): void {
  expect(Object.keys(actual).sort(), "GameState must have exactly the listed fields").toEqual(STATE_KEYS);
  expect(withoutPositions(actual)).toStrictEqual(withoutPositions({ ...expected }));
  for (const s of actual.suitcases) {
    expect(Object.keys(s).sort(), `suitcase ${s.id} must have exactly id, destination, position`).toEqual(
      SUITCASE_KEYS,
    );
  }
  expected.suitcases.forEach((s: Suitcase, i: number) => {
    const got: Suitcase | undefined = actual.suitcases[i];
    expectPosition(got === undefined ? Number.NaN : got.position, s.position, `suitcase ${s.id}`);
  });
}

/** Tick-splitting comparison: everything equal except `events`, positions within 1e-6. */
export function expectSameExceptEvents(actual: GameState, expected: GameState): void {
  expectState(withEvents(actual, []), withEvents(expected, []));
}

// ---------------------------------------------------------------------------
// Deterministic split generator for property tests (no Math.random)
// ---------------------------------------------------------------------------

/** mulberry32: a small seeded PRNG, used only to choose tick splits. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Split `total` ms into non-negative integer ticks of at most `maxPiece` ms, zeros included. */
export function randomSplits(total: number, seed: number, maxPiece: number): number[] {
  const next = seeded(seed);
  const splits: number[] = [];
  let left = total;
  while (left > 0) {
    const piece = Math.min(left, Math.floor(next() * (maxPiece + 1)));
    splits.push(piece);
    left -= piece;
  }
  splits.push(0);
  return splits;
}

/** Split `total` ms into equal chunks of `chunk` ms plus a remainder. */
export function chunkSplits(total: number, chunk: number): number[] {
  const splits: number[] = [];
  let left = total;
  while (left > 0) {
    const piece = Math.min(left, chunk);
    splits.push(piece);
    left -= piece;
  }
  return splits;
}
