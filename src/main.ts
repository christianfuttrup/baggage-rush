// Entry point. Wires the pure game module (src/game/) to rendering (src/render/)
// and input (src/input/). Placeholder until Phase 4.

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (!canvas) throw new Error("Canvas #game not found");
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("2D context not available");

ctx.fillStyle = "#eee";
ctx.font = "32px system-ui, sans-serif";
ctx.textAlign = "center";
ctx.fillText("Baggage Rush", canvas.width / 2, canvas.height / 2);
