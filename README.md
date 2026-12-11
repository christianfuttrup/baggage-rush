# Baggage Rush

An arcade game in HTML5 canvas. Suitcases tagged with destinations (CPH, LHR, AAR, ...)
travel along a main belt. Flip diverters with keys 1-3 or a click so each suitcase reaches
its matching gate. A wrong sort costs a life. Speed increases every 30 seconds. The game
ends at zero lives and shows score and highscore.

The game is the vehicle. The process is the deliverable: a spec-first workflow where an
AI coding agent implements against `SPEC.md` and is validated by tests it may not edit.
See `HANDOFF.md` for the plan.

## Stack
- Vite + TypeScript (strict)
- Canvas 2D, no framework or engine
- Vitest
- GitHub Actions and GitHub Pages

## Layout
| Path | Purpose |
| --- | --- |
| `SPEC.md` | Behaviour. Source of truth. Owned by the lead. |
| `tests/` | Vitest tests written from the spec. Owned by the lead. |
| `src/game/` | Pure game logic. No DOM, canvas, timers or unseeded randomness. |
| `src/render/` | Canvas rendering. Reads state only. |
| `src/input/` | Keyboard and mouse. Sends commands only. |
| `src/main.ts` | Wires the three together. |

## Commands
```bash
npm install
npm run dev        # local dev server
npm run typecheck  # tsc --noEmit
npm test           # vitest run
npm run build      # typecheck + production build to dist/
```
