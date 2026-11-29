# Codex art prompt: Sauce Station (the mock-up) and the Dare popup

> **DELIVERED and in the game (2026-11-29).** D07 was not delivered and is **not needed**: the game's own sponge icon stands for it. Do not run this prompt again.

For bug report 2026-11-29, items 3 and 7. **Art only: Codex does not change any code.** The new layouts are already built and playable with the
current art; these pictures replace the stand-ins.

Copy everything below the line into Codex.

---

You are painting game art for **KnifeCraft**, a cozy cooking game. Match the style of the existing art in `public/business/sauce/` and
`public/portraits/rivals/`: warm hand-painted storybook look, soft golden light from the upper left, rounded friendly shapes, rich wood and copper,
no outlines, no photo realism.

**Rules for every picture**
- Real PNG transparency (an alpha channel) wherever "transparent" is asked. Never paint a grey-and-white checkerboard to look like transparency: the
  build script rejects those.
- No text, letters, numbers, logos or watermarks anywhere in any picture (the game draws all words itself).
- Exact pixel sizes and file names as listed. One picture per file.
- Do not edit, move or delete any other file, and do not write any code.

## A. Sauce Station: save into `Sauce Station Assets/v2/`

1. `S01-pot-copper.png`, **900 × 520, transparent.** An empty, wide, shallow **copper sauce pot with TWO brass handles** (one on the left, one on the
   right), seen from the front and a little above, so the round inside is clearly visible as a wide ellipse with its warm copper floor. The pot is
   centred and level, its flat base near the bottom edge (about 30 px of empty margin below it). The handles reach close to the left and right edges.
   **No shadow** under it (the game draws the shadow), nothing inside it, no spoon.
2. `S02-spoon-napkin.png`, **640 × 420, transparent.** A **red-and-white checked napkin**, loosely folded, lying flat on a table (seen from the same
   angle as a table top, slightly from above), with a **wooden spoon** resting across it. No table in the picture, only a very soft contact shadow.
3. `S03-kitchen-wall.png`, **1080 × 1920, opaque.** An upright kitchen background, **gently blurred** (so game panels on top stay readable): a warm
   plaster wall, a window with soft daylight on the right, a few hanging green vines at the right edge, a potted plant at the left edge. Keep the
   middle calm and low in detail. **No table, no counter, no pot** (the table is a separate picture).
4. `S04-table.png`, **1080 × 700, opaque.** A **wooden table top seen slightly from above**, warm polished planks, with the table's **back edge
   exactly along the top row of the picture**. The flat top fills the upper 430 px; below it the table's front edge and a simple wooden front panel.
   Left and right sides run off the picture (the table is wider than the screen). Nothing on the table. The area around the middle must look flat, so
   a pot placed there sits naturally.
5. Four shelf-tab icons, each **256 × 256, transparent**, one object, centred, filling about 85 %:
   - `S05-tab-main.png`: a ripe red tomato with its green stalk.
   - `S06-tab-bases.png`: a small ceramic bowl of golden cream with a wooden pestle in it.
   - `S07-tab-condiments.png`: a glass bottle of golden olive oil with a cork.
   - `S08-tab-others.png`: a small glass spice jar with a wooden lid.
6. `S09-shelf-wood.png`, **1080 × 360, transparent.** **One** wooden pantry shelf **row**: a darker wooden back panel and a front **ledge** along the
   bottom (about 60 px tall), seen straight on. The left and right ends must be plain, so the middle can be stretched sideways without showing.

## B. The Dare popup: save into `Dare Popup Assets/`

The chef in the popup is the game's own painted portrait of the rival who dares you, so **no chef pictures are needed**.

1. `D01-ribbon.png`, **1200 × 440, transparent.** A **red ribbon banner** with a golden edge and folded tails, a small white **chef's hat** sitting on
   top of its middle, and a sprig of **green leaves** tucked at each end. The flat middle of the banner stays **completely empty** (the game writes
   the words there on two lines); it must be at least 700 px wide and 200 px tall.
2. `D02-spoons-crossed.png`, **256 × 256, transparent.** Two small wooden **spatulas crossed**, warm orange-brown.
3. Five dare pictures, each **512 × 512, transparent**, one object group centred with a few small golden sparkles:
   - `D03-prop-no-mercy.png`: a neat **stack of five clean white plates**.
   - `D04-prop-perfect-chef.png`: a shining **gold medal** with a star, on a red ribbon.
   - `D05-prop-speed-demon.png`: a red **kitchen stopwatch** with small motion lines.
   - `D06-prop-zero-waste.png`: a small **basket of very fresh vegetables** with a few green leaves.
   - `D07-prop-clean-freak.png`: a yellow **sponge** and a spray bottle with soap bubbles.

When done, list every file you made with its pixel size, and say which ones have real transparency.
