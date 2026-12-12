export type Destination = "CPH" | "LHR" | "AAR";
export type Outcome = "correct" | "wrong" | "missed";
export type RandomSource = () => number;

export interface Suitcase {
  readonly id: number;
  readonly destination: Destination;
  readonly position: number;
}

export interface GameEvent {
  readonly suitcaseId: number;
  readonly outcome: Outcome;
  readonly gate?: number;
}

export interface GameState {
  readonly suitcases: readonly Suitcase[];
  readonly diverters: readonly [boolean, boolean, boolean];
  readonly lives: number;
  readonly score: number;
  readonly elapsedMs: number;
  readonly speed: number;
  readonly status: "playing" | "over";
  readonly events: readonly GameEvent[];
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

function speedAt(elapsedMs: number): number {
  return START_SPEED + SPEED_STEP * Math.floor(elapsedMs / SPEED_STEP_INTERVAL_MS);
}

function assertValidDt(dtMs: number): void {
  if (!Number.isInteger(dtMs) || dtMs < 0) {
    throw new RangeError(`dtMs must be a non-negative integer, got ${String(dtMs)}`);
  }
}

function spawnAt(elapsedMs: number, random: RandomSource): Suitcase {
  return { id: elapsedMs / SPAWN_INTERVAL_MS, destination: drawDestination(random), position: 0 };
}

export function tick(state: GameState, dtMs: number, random: RandomSource): GameState {
  assertValidDt(dtMs);

  let suitcases: Suitcase[] = [...state.suitcases];
  let elapsedMs = state.elapsedMs;

  for (let step = 0; step < dtMs; step += 1) {
    const distance = speedAt(elapsedMs) / 1000;
    suitcases = suitcases.map((suitcase) => ({ ...suitcase, position: suitcase.position + distance }));
    elapsedMs += 1;
    if (elapsedMs % SPAWN_INTERVAL_MS === 0) {
      suitcases.push(spawnAt(elapsedMs, random));
    }
  }

  return {
    ...state,
    suitcases,
    elapsedMs,
    speed: speedAt(elapsedMs),
    events: [],
  };
}

export function toggleDiverter(state: GameState, index: number): GameState {
  if (index !== 0 && index !== 1 && index !== 2) {
    return state;
  }
  const [first, second, third] = state.diverters;
  const flipped: [boolean, boolean, boolean] = [first, second, third];
  flipped[index] = !flipped[index];
  return { ...state, diverters: flipped };
}

export function nextHighscore(previous: number, score: number): number {
  void previous;
  void score;
  throw new Error("not implemented");
}
