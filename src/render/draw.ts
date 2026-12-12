import {
  BELT_LENGTH,
  DESTINATIONS,
  DIVERTER_POSITIONS,
  START_LIVES,
  type Destination,
  type GameState,
  type Outcome,
} from "../game/index";

export const LAYOUT = {
  width: 960,
  height: 540,
  beltLeft: 80,
  beltRight: 880,
  beltTop: 170,
  beltBottom: 220,
  gateTop: 380,
  gateHeight: 60,
  gateWidth: 110,
  suitcaseWidth: 56,
  suitcaseHeight: 30,
} as const;

const COLORS = {
  background: "#1d1f24",
  belt: "#3a3d45",
  beltEdge: "#565a66",
  chute: "#2a2c33",
  text: "#eeeeee",
  muted: "#9aa0ac",
  open: "#4ade80",
  closed: "#6b7080",
  overlay: "rgba(10, 11, 14, 0.82)",
} as const;

const DESTINATION_COLORS: Readonly<Record<Destination, string>> = {
  CPH: "#3b82f6",
  LHR: "#a855f7",
  AAR: "#14b8a6",
};

const OUTCOME_STYLE: Readonly<Record<Outcome, { readonly text: string; readonly color: string }>> = {
  correct: { text: "+10", color: "#4ade80" },
  wrong: { text: "WRONG", color: "#f87171" },
  missed: { text: "MISSED", color: "#fb923c" },
};

const FONT = "system-ui, sans-serif";
const beltScale = (LAYOUT.beltRight - LAYOUT.beltLeft) / BELT_LENGTH;
const beltMiddle = (LAYOUT.beltTop + LAYOUT.beltBottom) / 2;

export function beltToX(position: number): number {
  return LAYOUT.beltLeft + position * beltScale;
}

export function xToBelt(x: number): number {
  return (x - LAYOUT.beltLeft) / beltScale;
}

export interface Flash {
  readonly outcome: Outcome;
  readonly x: number;
  readonly y: number;
  readonly startedAt: number;
}

export const FLASH_MS = 700;

export function flashFor(outcome: Outcome, gate: number | undefined, now: number): Flash {
  if (gate === undefined) {
    return { outcome, x: LAYOUT.beltRight, y: LAYOUT.beltTop - 30, startedAt: now };
  }
  return { outcome, x: beltToX(DIVERTER_POSITIONS[gate] ?? 0), y: LAYOUT.gateTop - 14, startedAt: now };
}

export interface View {
  readonly state: GameState;
  readonly highscore: number;
  readonly flashes: readonly Flash[];
  readonly now: number;
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "center",
): void {
  ctx.fillStyle = color;
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function drawHud(ctx: CanvasRenderingContext2D, state: GameState, highscore: number): void {
  text(ctx, `Lives ${"♥".repeat(state.lives)}${"·".repeat(Math.max(0, START_LIVES - state.lives))}`, 40, 40, 24, COLORS.text, "left");
  text(ctx, `Score ${state.score}`, LAYOUT.width / 2, 40, 24, COLORS.text);
  text(ctx, `Highscore ${highscore}`, LAYOUT.width - 40, 40, 24, COLORS.text, "right");
  text(ctx, `Speed ${state.speed}`, LAYOUT.width / 2, 72, 16, COLORS.muted);
}

function drawBelt(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = COLORS.belt;
  ctx.fillRect(LAYOUT.beltLeft, LAYOUT.beltTop, LAYOUT.beltRight - LAYOUT.beltLeft, LAYOUT.beltBottom - LAYOUT.beltTop);
  ctx.fillStyle = COLORS.beltEdge;
  ctx.fillRect(LAYOUT.beltLeft, LAYOUT.beltTop - 3, LAYOUT.beltRight - LAYOUT.beltLeft, 3);
  ctx.fillRect(LAYOUT.beltLeft, LAYOUT.beltBottom, LAYOUT.beltRight - LAYOUT.beltLeft, 3);
  ctx.fillStyle = OUTCOME_STYLE.missed.color;
  ctx.fillRect(LAYOUT.beltRight, LAYOUT.beltTop - 10, 6, LAYOUT.beltBottom - LAYOUT.beltTop + 20);
  text(ctx, "END", LAYOUT.beltRight + 3, LAYOUT.beltBottom + 26, 14, COLORS.muted);
}

function drawChute(ctx: CanvasRenderingContext2D, x: number): void {
  ctx.fillStyle = COLORS.chute;
  ctx.fillRect(x - 24, LAYOUT.beltBottom + 3, 48, LAYOUT.gateTop - LAYOUT.beltBottom - 3);
}

function drawPaddle(ctx: CanvasRenderingContext2D, x: number, open: boolean): void {
  ctx.strokeStyle = open ? COLORS.open : COLORS.closed;
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (open) {
    ctx.moveTo(x - 30, LAYOUT.beltTop + 4);
    ctx.lineTo(x + 6, LAYOUT.beltBottom + 40);
  } else {
    ctx.moveTo(x - 30, LAYOUT.beltBottom + 8);
    ctx.lineTo(x + 30, LAYOUT.beltBottom + 8);
  }
  ctx.stroke();
}

function drawKeyLabel(ctx: CanvasRenderingContext2D, x: number, index: number, open: boolean): void {
  const color = open ? COLORS.open : COLORS.closed;
  ctx.fillStyle = color;
  ctx.fillRect(x - 18, LAYOUT.beltTop - 62, 36, 36);
  text(ctx, String(index + 1), x, LAYOUT.beltTop - 44, 22, COLORS.background);
  text(ctx, open ? "OPEN" : "CLOSED", x, LAYOUT.beltTop - 14, 12, color);
}

function drawGate(ctx: CanvasRenderingContext2D, x: number, index: number): void {
  const destination = DESTINATIONS[index] ?? "CPH";
  ctx.fillStyle = DESTINATION_COLORS[destination];
  ctx.fillRect(x - LAYOUT.gateWidth / 2, LAYOUT.gateTop, LAYOUT.gateWidth, LAYOUT.gateHeight);
  text(ctx, destination, x, LAYOUT.gateTop + LAYOUT.gateHeight / 2, 26, COLORS.text);
  text(ctx, `Gate ${index + 1}`, x, LAYOUT.gateTop + LAYOUT.gateHeight + 18, 14, COLORS.muted);
}

function drawGatesAndDiverters(ctx: CanvasRenderingContext2D, diverters: GameState["diverters"]): void {
  DIVERTER_POSITIONS.forEach((position, index) => {
    const x = beltToX(position);
    const open = diverters[index] === true;
    drawChute(ctx, x);
    drawPaddle(ctx, x, open);
    drawKeyLabel(ctx, x, index, open);
    drawGate(ctx, x, index);
  });
}

function drawSuitcases(ctx: CanvasRenderingContext2D, suitcases: GameState["suitcases"]): void {
  for (const suitcase of suitcases) {
    const x = beltToX(Math.min(suitcase.position, BELT_LENGTH));
    ctx.fillStyle = DESTINATION_COLORS[suitcase.destination];
    ctx.fillRect(x - LAYOUT.suitcaseWidth / 2, beltMiddle - LAYOUT.suitcaseHeight / 2, LAYOUT.suitcaseWidth, LAYOUT.suitcaseHeight);
    ctx.fillStyle = COLORS.text;
    ctx.fillRect(x - 8, beltMiddle - LAYOUT.suitcaseHeight / 2 - 5, 16, 5);
    text(ctx, suitcase.destination, x, beltMiddle + 1, 15, COLORS.text);
  }
}

function drawFlashes(ctx: CanvasRenderingContext2D, flashes: readonly Flash[], now: number): void {
  for (const flash of flashes) {
    const progress = Math.min(1, (now - flash.startedAt) / FLASH_MS);
    const style = OUTCOME_STYLE[flash.outcome];
    ctx.globalAlpha = 1 - progress;
    text(ctx, style.text, flash.x, flash.y - progress * 24, 22, style.color);
  }
  ctx.globalAlpha = 1;
}

function drawGameOver(ctx: CanvasRenderingContext2D, state: GameState, highscore: number): void {
  ctx.fillStyle = COLORS.overlay;
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  const middle = LAYOUT.width / 2;
  text(ctx, "Game over", middle, 190, 56, COLORS.text);
  text(ctx, `Score ${state.score}`, middle, 260, 30, COLORS.text);
  text(ctx, `Highscore ${highscore}`, middle, 302, 24, COLORS.muted);
  text(ctx, "Press Space or Enter, or click, to play again", middle, 370, 20, COLORS.open);
}

export function drawFrame(ctx: CanvasRenderingContext2D, view: View): void {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  drawHud(ctx, view.state, view.highscore);
  drawBelt(ctx);
  drawGatesAndDiverters(ctx, view.state.diverters);
  drawSuitcases(ctx, view.state.suitcases);
  drawFlashes(ctx, view.flashes, view.now);
  if (view.state.status === "over") {
    drawGameOver(ctx, view.state, view.highscore);
  }
}
