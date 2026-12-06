# Cut feel: art for Codex (YouTube build, 2026-12-06)

**STATUS: ALL MADE AND WIRED (2026-12-06).** Faces, heads and icons are in `public/collection/` as webp. Note for any redo: the heads came with a baked checkerboard instead of transparency (cut out by script); ask for a real alpha channel.

Everything below is OPTIONAL: the game already works with an emoji or a plain colour for each of these, so nothing breaks while the art is made. Words and ids: `src/game/collection/`,
`src/game/config/cutFeel.ts`. Put the finished pictures in `public/collection/` (names exactly as written). When they exist, tell me and I wire them (the code for 1 and 2 is NOT written
yet, because it needs the real pictures to place them; the icons in 3 only need a one-line change in the Collection Book).
Priority: **1 (the ingredient's face) first**, 3 second, 2 last.

## Paste this first: the shared style block (applies to every picture)

```
Style: the same hand as the existing KnifeCraft art: warm painted kitchen look, wood and paper, soft brown outline, gentle flat shading with a little painted texture,
warm top-left key light, rich but not noisy colours. Friendly, funny, family-safe. Original characters only: no brand, no film, game or real person, nothing scary.
NO text, letters, numbers, logos or watermarks inside any picture (the game draws every word itself). Transparent background (PNG) unless I say otherwise.
Subject centred with 12-15 % empty margin on every side. Crisp edges, no blur halo, no drop shadow baked in.
```

## 1. The ingredient's face: 6 expression overlays (6 files) (plan Step 3, the "optional cartoon face that squeaks")

A FACE ONLY, with no head and no body: two eyes and a mouth (and a little cheek or brow where the expression needs it) that the game lays on top of any food on the board (a red tomato, a
green cucumber, a pale onion, a brown mushroom), so the colours must read on all of them: white eyes with a big dark pupil and a bold dark-brown outline, a dark mouth with a pink tongue,
a soft cream highlight. Same size and eye distance in all six so the game can swap them without the face jumping. 512 x 512, face centred, eyes at about 40 % from the top.
Files: `face-idle.png`, `face-ow.png`, `face-wince.png`, `face-happy.png`, `face-golden.png`, `face-dizzy.png`.

| file          | Prompt (after the style block)                                                                                                    |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `face-idle`   | A calm, slightly curious face: round eyes looking a little to the side, a small relaxed smile.                                    |
| `face-ow`     | A comic "ouch": eyes squeezed into two bold arcs, mouth a wide open oval with the tongue showing, two tiny tear drops flying off. |
| `face-wince`  | A nervous wince: eyes wide with small pupils, a wobbly zig-zag mouth, one drop of sweat.                                          |
| `face-happy`  | A delighted grin: eyes shut in happy arcs, a huge open smile, two pink cheek blushes.                                             |
| `face-golden` | A proud, shining face: sparkling star-shaped highlights in the eyes, a confident smirk, tiny gold sparkles around it.             |
| `face-dizzy`  | A silly dizzy face for the end of the dish: spiral eyes, a wavy loose mouth, a small bump of tongue.                              |

## 2. The cast's reactions: 18 close-up heads (18 files, only if the corner card feels too small)

Today a character peeks in on its own guest card with a line of text and an emoji face. If you want them to really react, one close-up head per mood: `react-<id>-<mood>.png` for the six ids
of `src/game/collection/cast.ts` (`sir-slice`, `toasty`, `judge-onion`, `captain-carrot`, `baron-bagel`, `professor-pickle`) and the three moods `hype`, `wow`, `wince`. 512 x 512, head and
shoulders, the SAME character as their guest card (same costume and colours), looking at the player.

| mood    | Prompt addition (after the style block and the character's own description from `CAST-ART-PROMPTS-2026-12-04.md`) |
| ------- | ----------------------------------------------------------------------------------------------------------------- |
| `hype`  | Cheering: huge open grin, eyes sparkling, both arms thrown up, a few little stars around.                         |
| `wow`   | Amazed: eyes and mouth round and wide open, eyebrows high, hands on the cheeks.                                   |
| `wince` | Cringing: eyes squeezed shut, teeth gritted in a wobbly grimace, one hand half over the face, a sweat drop.       |

## 3. Icons for the Collection Book (7 files)

Square, 128 x 128, bold and readable at 48 px, for the new items (today the book shows the name and, for a trail, a colour bar).

- Cut sounds: `sound-bonk.png` (a small wooden kitchen mallet with a cartoon "impact" burst, no letters), `sound-pop.png` (a glossy soap bubble just bursting into droplets), `sound-crunch.png` (a bitten celery stick with crumbs flying).
- Blade trails: `trail-ember.png` (a knife blade with an orange-red flame streak behind it), `trail-mint.png` (the same blade with a mint-green streak), `trail-ice.png` (light-blue icy streak with a tiny snowflake shape), `trail-rose.png` (pink streak with two small petals). The same blade drawing in all four, only the streak changes.
