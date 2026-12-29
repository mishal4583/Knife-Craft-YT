# KnifeCraft cooking steps: the painted marks (3 pictures)

**For the developer.** The step strip and the recipe card are already in the game and work with the art we have. These three pictures replace the parts the game still draws by itself (the red arrows) or borrows from other cards. Give Codex this whole file, attach `art-source/cook-steps/reference-strip.jpg` and `art-source/cook-steps/reference-card.jpg` (your two pictures), and say:

> Read `docs/planning/COOK-STEPS-CODEX-PROMPTS-2026-12-28.md` and make all three pictures now, in the order given, exactly as written. Generate them with your image tool; do not reply with a plan.

If Codex runs out, the first one matters most. When they are in `Cook Steps Assets/`, say "assets are generated".

| # | File | What | Size | Background |
|---|---|---|---|---|
| 1 | `arrows.png` | six red arrows in a 3 x 2 grid | 1536 x 1024 | transparent |
| 2 | `signs.png` | six small kitchen signs in a 3 x 2 grid | 1536 x 1024 | transparent |
| 3 | `card.png` | the recipe card's four loose pieces in a 2 x 2 grid | 1536 x 1024 | transparent |

Not needed, the game has them and uses the player's own: pots, pans, grill, plate, bell, all foods, bottles and bowls. All words and numbers are written by the game.

---

# RULES FOR CODEX

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in a new folder `Cook Steps Assets/` with exactly the file names given.
3. **Style:** open the two reference pictures first and match them: warm, polished, hand-painted casual-game art, soft light from the top left, rounded friendly shapes, a thin dark-brown edge. Not flat, not a photograph, not an emoji.
4. **They are shown very small, 30 to 70 px.** Bold simple shapes, strong contrast, no fine detail.
5. **No text, letters, numbers, logos or watermark anywhere**, also none on the ribbon, the badge or the book.
6. Real alpha transparency with clean edges. No white halo, no glow round the shape, no shadow on the ground, nothing cut off. Never paint a checkerboard. If you cannot make transparency, use one flat pure magenta (#FF00FF) background.
7. Each thing is centred in its own equal cell of the grid with at least 30 px of clear space on every side; nothing touches a neighbour or crosses into another cell.
8. No sparkle stars, no floating sparks, no hands, no people.
9. If you have to stop early, stop after a finished picture and say which ones are missing.

## 1. `arrows.png` (1536 x 1024, transparent, 3 columns x 2 rows, each cell 512 x 512)

Six arrows of one family: glossy tomato red (#E23B22) with a lighter red top light, a thick cream outline (#FFF6DC) and a thin dark-brown edge outside it. Thick rounded body, big clear arrowhead.

- **Top left, INTO THE PAN:** a short arc that starts at the left, rises a little and bends down to the right; the head points straight down. As in the reference strip, from the food into the pot.
- **Top middle, FLIP:** one arrow that goes up and over in a half circle from left to right, like turning a steak; the head points down on the right.
- **Top right, SHAKE:** one wide, gently curved arrow with a head at BOTH ends, left and right.
- **Bottom left, STIR:** one arrow running almost all the way round in a flat oval, seen a little from above, like a spoon going round in a pot.
- **Bottom middle, OUT OF THE PAN:** an arc that rises steeply from the bottom left and bends over to the right; the head points right and slightly down.
- **Bottom right, THROW AWAY:** the same arc as OUT OF THE PAN, but dark burnt brown-grey (#5A4238) instead of red, same cream outline.

## 2. `signs.png` (1536 x 1024, transparent, 3 columns x 2 rows, each cell 512 x 512)

- **Top left, WAIT:** a round golden kitchen timer with a cream face, a green quarter showing the time gone and one dark hand; no numbers.
- **Top middle, BOILING:** a cluster of seven round, clear blue-white bubbles of different sizes with two soft curls of white steam above them.
- **Top right, FLAME:** a low, wide blue gas flame of seven tongues in a row, light blue at the heart, a hint of orange at the tips.
- **Bottom left, SIZZLE:** two soft cream-white steam curls rising side by side, with a thin brown edge so that they can be seen on a cream card.
- **Bottom middle, GOLDEN:** a round toast-golden badge with a big white tick in it, thin dark-brown edge.
- **Bottom right, BURNT:** a small puff of dark grey smoke with one orange flame at its foot.

## 3. `card.png` (1536 x 1024, transparent, 2 columns x 2 rows, each cell 768 x 512)

- **Top left, THE RIBBON:** a wide red ribbon banner (#C22A1E with darker folded tails left and right and a thin golden rim), its middle flat, straight and empty for words, about 700 px wide and 210 px high. As in the reference card, without the hat and without letters.
- **Top right, THE NUMBER BADGE:** a round empty badge, 380 px wide: rich brown wood in the middle with a thick golden rim. Empty: the game writes the number.
- **Bottom left, THE COOKBOOK:** an open recipe book seen a little from above, 420 px wide: brown leather cover, cream pages with a small painted tomato on the left page and a small painted pot on the right page, a red bookmark ribbon. No writing, not even wavy lines.
- **Bottom right, THE LEAVES:** a sprig of three fresh green leaves pointing left, 360 px wide, to sit on the end of the strip and on the card's corners.
