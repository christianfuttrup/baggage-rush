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

interface Move {
  readonly from: number;
  readonly suitcase: Suitcase;
}

function gateTaken(move: Move, diverters: GameState["diverters"]): number {
  return DIVERTER_POSITIONS.findIndex(
    (position, gate) => diverters[gate] === true && move.from < position && position <= move.suitcase.position,
  );
}

function outcomeOf(move: Move, diverters: GameState["diverters"]): GameEvent | undefined {
  const { suitcase } = move;
  const gate = gateTaken(move, diverters);
  if (gate >= 0) {
    const outcome: Outcome = DESTINATIONS[gate] === suitcase.destination ? "correct" : "wrong";
    return { suitcaseId: suitcase.id, outcome, gate };
  }
  if (suitcase.position >= BELT_LENGTH) {
    return { suitcaseId: suitcase.id, outcome: "missed" };
  }
  return undefined;
}

export function tick(state: GameState, dtMs: number, random: RandomSource): GameState {
  assertValidDt(dtMs);
  if (state.status === "over") {
    return { ...state, events: [] };
  }

  let suitcases: Suitcase[] = [...state.suitcases];
  let elapsedMs = state.elapsedMs;
  let lives = state.lives;
  let score = state.score;
  let status: GameState["status"] = "playing";
  const events: GameEvent[] = [];

  for (let step = 0; step < dtMs && status === "playing"; step += 1) {
    const distance = speedAt(elapsedMs) / 1000;
    const moves: Move[] = suitcases.map((suitcase) => ({
      from: suitcase.position,
      suitcase: { ...suitcase, position: suitcase.position + distance },
    }));
    elapsedMs += 1;

    const resolved = new Set<number>();
    const highestFirst = [...moves].sort((a, b) => b.suitcase.position - a.suitcase.position);
    for (const move of highestFirst) {
      const event = outcomeOf(move, state.diverters);
      if (event === undefined) {
        continue;
      }
      resolved.add(event.suitcaseId);
      events.push(event);
      if (event.outcome === "correct") {
        score += POINTS_PER_SORT;
        continue;
      }
      lives = Math.max(0, lives - 1);
      if (lives === 0) {
        status = "over";
        break;
      }
    }
    suitcases = moves.map((move) => move.suitcase).filter((suitcase) => !resolved.has(suitcase.id));

    if (status === "playing" && elapsedMs % SPAWN_INTERVAL_MS === 0) {
      suitcases.push(spawnAt(elapsedMs, random));
    }
  }

  return {
    ...state,
    suitcases,
    lives,
    score,
    elapsedMs,
    speed: speedAt(elapsedMs),
    status,
    events,
  };
}

export function toggleDiverter(state: GameState, index: number): GameState {
  if (state.status === "over" || (index !== 0 && index !== 1 && index !== 2)) {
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
