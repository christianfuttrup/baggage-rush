// Public entry point of the game module (SPEC.md, "Public API").
// Feature 1 (API skeleton): types and constants are final; functions are stubs.

export type Destination = "CPH" | "LHR" | "AAR";
export type Outcome = "correct" | "wrong" | "missed";
export type RandomSource = () => number; // must return a value in [0, 1)

export interface Suitcase {
  readonly id: number; // 0, 1, 2, ... in spawn order
  readonly destination: Destination;
  readonly position: number; // belt units, 0 at spawn
}

export interface GameEvent {
  readonly suitcaseId: number;
  readonly outcome: Outcome;
  readonly gate?: number; // diverter/gate index 0..2; absent (not undefined) on 'missed'
}

export interface GameState {
  readonly suitcases: readonly Suitcase[];
  readonly diverters: readonly [boolean, boolean, boolean]; // true = open
  readonly lives: number;
  readonly score: number;
  readonly elapsedMs: number; // play time, always an integer
  readonly speed: number; // current belt speed, units per second
  readonly status: "playing" | "over";
  readonly events: readonly GameEvent[]; // outcomes from the most recent tick only
}

export const BELT_LENGTH = 1000;
export const DIVERTER_POSITIONS = [250, 500, 750] as const;
export const DESTINATIONS = ["CPH", "LHR", "AAR"] as const satisfies readonly Destination[];
export const SPAWN_INTERVAL_MS = 2000;
export const START_SPEED = 100;
export const SPEED_STEP = 20;
export const SPEED_STEP_INTERVAL_MS = 30000;
export const START_LIVES = 3;
export const POINTS_PER_SORT = 10;

/**
 * R1: one call to `random` picks a destination via DESTINATIONS[Math.floor(r * 3)].
 * A value outside [0, 1), NaN included, throws RangeError.
 */
function drawDestination(random: RandomSource): Destination {
  const r = random();
  if (!(r >= 0 && r < 1)) {
    throw new RangeError(`random must return a value in [0, 1), got ${String(r)}`);
  }
  const destination = DESTINATIONS[Math.floor(r * DESTINATIONS.length)];
  if (destination === undefined) {
    throw new RangeError(`random value ${String(r)} maps to no destination`);
  }
  return destination;
}

export function createGame(random: RandomSource): GameState {
  return {
    suitcases: [{ id: 0, destination: drawDestination(random), position: 0 }],
    diverters: [false, false, false],
    lives: START_LIVES,
    score: 0,
    elapsedMs: 0,
    speed: START_SPEED,
    status: "playing",
    events: [],
  };
}

export function tick(state: GameState, dtMs: number, random: RandomSource): GameState {
  void state;
  void dtMs;
  void random;
  throw new Error("not implemented");
}

export function toggleDiverter(state: GameState, index: number): GameState {
  void state;
  void index;
  throw new Error("not implemented");
}

export function nextHighscore(previous: number, score: number): number {
  void previous;
  void score;
  throw new Error("not implemented");
}
