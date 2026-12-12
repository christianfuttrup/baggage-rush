# Draft: SPEC.md changes for the UI round

Status: **accepted by Christian, all seven decisions as proposed. Not yet applied to SPEC.md.** The protect-spec hook blocks agents from editing SPEC.md, so the accepted text is ready as a patch, `docs/spec-drafts/ui-round.patch`, for the lead to apply. In the patch the `[D1]` to `[D7]` markers are removed.

Based on SPEC.md at `main` 7de6dc6 and screenshots of the deployed build (start, playing, game over).

## Decisions you need to make first

Each one is marked **[D1]** to **[D7]** where it appears in the text below. The proposed value is my suggestion, not a decision.

| # | Question | Proposed |
|---|---|---|
| D1 | Minimum size of the destination code on a suitcase, at the 960 x 540 canvas | 22 px text, box at least 72 x 40 px (today about 15 px text, 56 x 30 px box) |
| D2 | Largest gap between the bottom of the belt and the top of the gate boxes | 100 px (today about 160 px) |
| D3 | How long correct, wrong and missed feedback stays visible | 800 ms |
| D4 | Keep the "Speed" readout? It is not in the spec today and the retro lists it as an addition | Keep, and add it to the spec |
| D5 | Add a browser smoke test. It needs `@playwright/test` as a **dev** dependency. "New runtime dependencies" stays out of scope, but this is still a new dependency | Yes, dev dependency only |
| D6 | Who writes the smoke test | The test author, from the spec alone, as in round one |
| D7 | Run the smoke test in CI | Yes, as its own job, uploading the screenshots as an artifact |

## Change 1. Render layer: from "the look is the developer's choice" to a checklist you can review

Replace the whole "Render layer" section.

**Before**

```markdown
### Render layer (required content; the look is the developer's choice)

- The belt, with each suitcase drawn at its position showing its destination code.
- Each gate labelled with its destination code.
- Each diverter showing open or closed clearly, plus its key number (1 to 3).
- Lives, score and highscore always visible.
- Brief, distinct feedback for correct, wrong and missed outcomes, from the current tick's `events`.
- A game-over overlay with the final score, the highscore and the restart hint.
- The frame loop rounds each `dtMs` to an integer and clamps it to at most 100 ms before calling `tick`.
- Highscore storage follows R7.
```

**After**

```markdown
### Render layer

Colours, fonts and shapes are the developer's choice. Everything in this list is required and is checked in review against the smoke-test screenshots. All sizes are at the canvas's own size of 960 x 540 px.

**Content**

- The belt, with each suitcase drawn at its position showing its destination code.
- Each gate labelled with its destination code and its gate number.
- Each diverter showing its key number (1 to 3) and whether it is open or closed.
- Lives, score, highscore and speed always visible while playing. [D4]
- Brief, distinct feedback for correct, wrong and missed outcomes, from the current tick's `events`.
- A game-over overlay with the final score, the highscore and the restart hint.

**Legibility**

- The destination code on a suitcase is at least 22 px tall, and the suitcase is at least 72 x 40 px. [D1]
- A suitcase uses its destination's gate colour and also shows the code as text. Colour is never the only cue.
- Open and closed diverters differ in shape and in a text label, not only in colour.
- Lives are shown as 3 icons, with lost lives drawn as visibly empty icons. At 0 lives all 3 are empty. No other symbol (such as an ellipsis) stands in for a number of lives.

**Layout**

- Every element is fully inside the canvas, with at least 16 px of margin.
- Each gate sits directly below its diverter. The gap between the bottom of the belt and the top of a gate box is at most 100 px. [D2]
- No text overlaps another text or a suitcase, except the game-over overlay described below.

**Feedback**

- Each outcome shows a short text at the place it happened: `+10` for correct and `Wrong` for wrong at that gate, `Missed` for a miss at the end of the belt.
- The three outcomes differ in text and in colour.
- Feedback stays visible for 800 ms of play time after its tick, then disappears. It does not move or fade. [D3]
- Feedback that is still visible when the game ends stays visible on the frozen board under the overlay.

**Game-over overlay**

- The overlay title, final score, highscore and restart hint sit on an opaque panel. No part of the board shows through or behind that text.
- The board stays visible, dimmed, around the panel, so the final situation can still be seen (user story 25).

**Frame loop and storage** (unchanged)

- The frame loop rounds each `dtMs` to an integer and clamps it to at most 100 ms before calling `tick`.
- Highscore storage follows R7.
```

Why each new rule, from the screenshots:

- Suitcase size: the codes are the thing a player reads under time pressure, and today they are the smallest text on screen.
- Lives icons: at 0 lives the current build shows `···`, which reads like a loading indicator.
- Gap to gates: the gate boxes sit about 160 px below the belt, which pushes everything apart without adding information.
- Opaque panel: the "Game over" title is drawn across the belt and partly covers a suitcase.
- Speed: it is already on screen. The spec should either ask for it or forbid it, not leave it as an unlisted extra.
- 800 ms of *play time*, not wall-clock time, so the feedback freezes with the board at game over and never depends on frame rate.

## Change 2. Feature order for the UI round

Add after "Feature order for the build".

```markdown
### Feature order for the UI round (one PR each, merged at its gate)

0. **Smoke test** (test author, before any UI change). See Testing Decisions.
1. **Game-over overlay** on an opaque panel.
2. **Lives** as 3 icons with empty icons for lost lives.
3. **Layout and suitcase size**, including the gap to the gates.
4. **Feedback** text, colours and the 800 ms duration.

Each PR's description includes the smoke-test screenshots before and after.
Branches are not stacked: each PR starts from `main` after the previous one is merged.
```

The last line answers the retro's "one PR per feature, merged at its gate" point.

## Change 3. Testing Decisions: a browser smoke test for the untested layers

Replace the "Modules not unit-tested" bullet.

**Before**

```markdown
- **Modules not unit-tested:** input and render. They are reviewed against the checklists above.
```

**After**

```markdown
- **Modules not unit-tested:** input and render. They are reviewed against the checklists above, using the screenshots from a browser smoke test.
- **Browser smoke test.** One Playwright test in `tests/e2e/smoke.e2e.ts`, written by the test author from this spec alone. It builds the app, opens it in Chromium at 960 x 540 with a device scale factor of 2, and:
  - fails on any page error or console error;
  - saves screenshots at start, while playing with one diverter open, and at game over;
  - checks that keys 1 to 3 change what is drawn, and that Space restarts after game over.
  It does not compare pixels against stored images, because fonts differ between machines. The screenshots are for review, not for assertions.
  It runs with `npm run test:e2e` and in CI as its own job, which uploads the screenshots. [D5, D6, D7]
  The file name ends in `.e2e.ts` so Vitest's `tests/**/*.test.ts` pattern does not pick it up, and it sits under `tests/` so the protection hook covers it.
```

## Change 4. Out of Scope

No item is removed: the UI round stays inside the existing limits. The only change makes the dev dependency explicit. [D5]

**Before**

```markdown
- New runtime dependencies
```

**After**

```markdown
- New runtime dependencies. The only allowed new dev dependency is `@playwright/test`, for the browser smoke test.
```

Kept out on purpose, and worth saying in review if a PR drifts there: animations and easing (feedback does not move or fade), sound, responsive or mobile layout, and any menu beyond the game-over overlay.

## Not part of this draft

The spec fixes from round one (the "file is green" rule, the feature 1 wording, the `Math.random` lines, hand-built states, suitcase order, the 1e-6 tolerance) are separate. Doing them in the same SPEC.md change is reasonable, but keeping them apart keeps this review small.
