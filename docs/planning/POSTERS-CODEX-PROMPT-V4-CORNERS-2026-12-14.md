# Poster art, V4 (developer 2026-12-14): the corner decoration for the gameplay-window posters

The posters now carry a REAL gameplay screenshot in a gold frame (built from the running game by `tools/e2e/posterShots.mjs`, nothing to draw). Two art jobs remain; both are
optional, because the game draws nothing until the file exists (the manifest decides) and the poster is complete without them.

Attach to both runs: the reference pop-up (the red "Burger Festival" panel with striped awnings and string lights in the lower corners) and this banned list.

BANNED IN EVERY IMAGE: no four-point sparkle stars, no star bursts, no lens flares, no emoji look, no flat clip art, NO text, letters, numbers, logos or watermarks. Light is a soft
round glow, a round bulb or fine dust only.

======================================================================================================
JOB 1: THE CORNER (1 file, `decor-corner.png`)
======================================================================================================
ONE decoration for the LOWER-LEFT corner of a pop-up panel. The game mirrors it for the lower-right, so it must work flipped (no text, nothing asymmetrical in meaning).
- A small red-and-cream striped awning (a quarter of a market-stall roof, scalloped edge, thin gold trim) tucked into the corner, a few round warm string-light bulbs
  hanging from its edge on a thin dark wire, and a little cluster of green leaves with two tiny yellow flowers at its foot.
- Glossy, hand-painted, 3D-rendered like the reference: strong bevels, a warm key light top-left, deep soft shade bottom-right.
- The shapes must hug the corner: the straight edges of the piece lie along the LEFT edge and the BOTTOM edge of the canvas; the awning rises along the left edge, the
  leaves sit on the bottom edge. Nothing in the top-right part of the canvas (it must stay empty so the game's button and words are never covered).
- PNG, 512 x 512, REAL TRANSPARENT background (alpha), no glow, no halo, no ground shadow outside the shapes. Even 4 % margin where the shapes are not cut by the canvas edge.

Build it: put the PNG in `Poster Assets/` as `P20-decor-corner.png`, then add the line `("P20-decor-corner", "decor-corner", (384, 384), 84),` to `SHARED` in
`scripts/make-poster-assets.py` and run `python scripts/make-poster-assets.py --only P20`. The poster draws it at once (`Poster.tsx`, `.kc-poster-corner`).

======================================================================================================
JOB 2: THE EIGHT MINI-GAME MEDALLIONS (optional, already specified)
======================================================================================================
The mini-game heroes (`mg-*.webp`) are still bare objects; the game draws a gold ring round them in code (`img[data-bare]`). For the real thing, run the OPTIONAL list at the
end of Part A of `POSTERS-CODEX-PROMPT-V3-2026-12-14.md` (H01-H08, the same medallion template and file names). Check every file by eye against its name before building: the
earlier batches arrived with the subjects shuffled.
