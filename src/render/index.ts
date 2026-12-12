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

export function startRenderLoop(bindings: RenderBindings): () => void {
  const { canvas, getState, setState, random } = bindings;
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    throw new Error("2D context not available");
  }
  canvas.width = LAYOUT.width;
  canvas.height = LAYOUT.height;

  let highscore = loadHighscore();
  let flashes: Flash[] = [];
  let previousTime: number | undefined;
  let frameRequest = 0;

  const frame = (now: number): void => {
    if (previousTime !== undefined) {
      const before = getState();
      const after = tick(before, frameDelta(previousTime, now), random);
      setState(after);
      flashes = [
        ...flashes.filter((flash) => now - flash.startedAt < FLASH_MS),
        ...after.events.map((event) => flashFor(event.outcome, event.gate, now)),
      ];
      if (before.status === "playing" && after.status === "over") {
        highscore = nextHighscore(highscore, after.score);
        saveHighscore(highscore);
      }
    }
    previousTime = now;
    drawFrame(ctx, { state: getState(), highscore, flashes, now });
    frameRequest = requestAnimationFrame(frame);
  };

  frameRequest = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(frameRequest);
}
