import { nextHighscore, tick, type GameState, type RandomSource } from "../game/index";
import { FLASH_MS, LAYOUT, drawFrame, flashFor, xToBelt, type Flash } from "./draw";
import { loadHighscore, saveHighscore } from "./highscore";

export const MAX_FRAME_MS = 100;

export interface RenderBindings {
  readonly canvas: HTMLCanvasElement;
  readonly getState: () => GameState;
  readonly setState: (state: GameState) => void;
  readonly random: RandomSource;
}

export function frameDelta(previous: number, now: number): number {
  return Math.min(MAX_FRAME_MS, Math.max(0, Math.round(now - previous)));
}

export function beltPositionOf(canvas: HTMLCanvasElement, event: MouseEvent): number {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
  return xToBelt(x);
}

interface LoopState {
  readonly highscore: number;
  readonly flashes: readonly Flash[];
  readonly previousTime: number | undefined;
}

function prepareContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    throw new Error("2D context not available");
  }
  canvas.width = LAYOUT.width;
  canvas.height = LAYOUT.height;
  return ctx;
}

function liveFlashes(flashes: readonly Flash[], events: GameState["events"], now: number): Flash[] {
  return [
    ...flashes.filter((flash) => now - flash.startedAt < FLASH_MS),
    ...events.map((event) => flashFor(event.outcome, event.gate, now)),
  ];
}

function recordGameOver(highscore: number, before: GameState, after: GameState): number {
  if (before.status === "over" || after.status === "playing") {
    return highscore;
  }
  const next = nextHighscore(highscore, after.score);
  saveHighscore(next);
  return next;
}

function advance(bindings: RenderBindings, loop: LoopState, now: number): LoopState {
  if (loop.previousTime === undefined) {
    return { ...loop, previousTime: now };
  }
  const before = bindings.getState();
  const after = tick(before, frameDelta(loop.previousTime, now), bindings.random);
  bindings.setState(after);
  return {
    highscore: recordGameOver(loop.highscore, before, after),
    flashes: liveFlashes(loop.flashes, after.events, now),
    previousTime: now,
  };
}

export function startRenderLoop(bindings: RenderBindings): () => void {
  const ctx = prepareContext(bindings.canvas);
  let loop: LoopState = { highscore: loadHighscore(), flashes: [], previousTime: undefined };
  let frameRequest = 0;
  const frame = (now: number): void => {
    loop = advance(bindings, loop, now);
    drawFrame(ctx, { state: bindings.getState(), highscore: loop.highscore, flashes: loop.flashes, now });
    frameRequest = requestAnimationFrame(frame);
  };
  frameRequest = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(frameRequest);
}
