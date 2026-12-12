import { DIVERTER_POSITIONS, createGame, toggleDiverter, type GameState, type RandomSource } from "../game/index";

export const CLICK_RADIUS = 50;

const DIVERTER_KEYS: Readonly<Record<string, number>> = {
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Numpad1: 0,
  Numpad2: 1,
  Numpad3: 2,
};

const RESTART_KEYS: ReadonlySet<string> = new Set(["Space", "Enter", "NumpadEnter"]);

export interface InputBindings {
  readonly keyTarget: Window;
  readonly clickTarget: HTMLElement;
  readonly beltPositionOf: (event: MouseEvent) => number;
  readonly getState: () => GameState;
  readonly setState: (state: GameState) => void;
  readonly random: RandomSource;
}

export function diverterForKey(code: string): number | undefined {
  return DIVERTER_KEYS[code];
}

export function diverterNear(beltPosition: number): number | undefined {
  const index = DIVERTER_POSITIONS.findIndex((position) => Math.abs(beltPosition - position) <= CLICK_RADIUS);
  return index >= 0 ? index : undefined;
}

type Command = GameState | undefined;

function keyCommand(state: GameState, code: string, random: RandomSource): Command {
  if (state.status === "over") {
    return RESTART_KEYS.has(code) ? createGame(random) : undefined;
  }
  const index = diverterForKey(code);
  return index === undefined ? undefined : toggleDiverter(state, index);
}

function clickCommand(state: GameState, beltPosition: number, random: RandomSource): Command {
  if (state.status === "over") {
    return createGame(random);
  }
  const index = diverterNear(beltPosition);
  return index === undefined ? undefined : toggleDiverter(state, index);
}

function keyHandler({ getState, setState, random }: InputBindings): (event: KeyboardEvent) => void {
  return (event) => {
    const next = event.repeat ? undefined : keyCommand(getState(), event.code, random);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setState(next);
  };
}

function clickHandler({ getState, setState, beltPositionOf, random }: InputBindings): (event: MouseEvent) => void {
  return (event) => {
    const next = clickCommand(getState(), beltPositionOf(event), random);
    if (next !== undefined) {
      setState(next);
    }
  };
}

export function attachInput(bindings: InputBindings): () => void {
  const onKeyDown = keyHandler(bindings);
  const onClick = clickHandler(bindings);
  bindings.keyTarget.addEventListener("keydown", onKeyDown);
  bindings.clickTarget.addEventListener("click", onClick);
  return () => {
    bindings.keyTarget.removeEventListener("keydown", onKeyDown);
    bindings.clickTarget.removeEventListener("click", onClick);
  };
}
