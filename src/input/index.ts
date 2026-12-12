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

export function attachInput(bindings: InputBindings): () => void {
  const { keyTarget, clickTarget, beltPositionOf, getState, setState, random } = bindings;

  const restart = (): void => setState(createGame(random));

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) {
      return;
    }
    const state = getState();
    if (state.status === "over") {
      if (RESTART_KEYS.has(event.code)) {
        event.preventDefault();
        restart();
      }
      return;
    }
    const index = diverterForKey(event.code);
    if (index !== undefined) {
      event.preventDefault();
      setState(toggleDiverter(state, index));
    }
  };

  const onClick = (event: MouseEvent): void => {
    const state = getState();
    if (state.status === "over") {
      restart();
      return;
    }
    const index = diverterNear(beltPositionOf(event));
    if (index !== undefined) {
      setState(toggleDiverter(state, index));
    }
  };

  keyTarget.addEventListener("keydown", onKeyDown);
  clickTarget.addEventListener("click", onClick);
  return () => {
    keyTarget.removeEventListener("keydown", onKeyDown);
    clickTarget.removeEventListener("click", onClick);
  };
}
