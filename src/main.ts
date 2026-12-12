import { createGame, type GameState } from "./game/index";
import { attachInput } from "./input/index";
import { beltPositionOf, startRenderLoop } from "./render/index";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Canvas #game not found");
}

const random = Math.random;
let state: GameState = createGame(random);
const getState = (): GameState => state;
const setState = (next: GameState): void => {
  state = next;
};

attachInput({
  keyTarget: window,
  clickTarget: canvas,
  beltPositionOf: (event) => beltPositionOf(canvas, event),
  getState,
  setState,
  random,
});
startRenderLoop({ canvas, getState, setState, random });
