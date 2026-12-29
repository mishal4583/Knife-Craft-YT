# KnifeCraft bugs and issues, 29 December: all pictures in one go (14 files)

**For the developer.** Give Codex this whole file, attach every picture from `art-source/bugs-1229/` and say:

> Read `docs/planning/BUGS-CODEX-PROMPTS-2026-12-29.md` and make all 14 pictures now, in the order given, exactly as written. Generate them with your image tool; do not reply with a plan.

If Codex runs out, pictures 1 to 7 matter most. When the files are in `Bug Fix Assets/`, say "assets are generated".

| # | File | For issue | What | Size | Background |
|---|---|---|---|---|---|
| 1 | `bread-stages.png` | 1, 3 | bread and baguette slices, four stages of toasting | 2048 x 2048 | transparent |
| 2 | `garlic-bread-stages.png` | 1, 2 | garlic-butter slices, four stages of baking | 2048 x 1024 | transparent |
| 3 | `loaves.png` | 1, 3 | the whole country loaf and the whole baguette | 1536 x 1024 | transparent |
| 4 | `oven-wide.png` | 1 | the open oven with an empty tray, wide | 1600 x 900 | full picture |
| 5 | `oven-tall.png` | 1 | the same oven, upright | 1080 x 1920 | full picture |
| 6 | `chicken-stages.png` | 7 | one chicken breast, raw to burnt | 2048 x 1536 | transparent |
| 7 | `liquids.png` | 4 | oil, butter and water in a pan | 1536 x 1024 | pure black |
| 8 | `cooked-meat.png` | 7 | grilled steak and pan-fried salmon | 1024 x 1536 | transparent |
| 9 | `closing-night.png` | 8 (closing) | the restaurant at night, very wide | 2048 x 1024 | full picture |
| 10 | `tree-bed.png` | 6 (tree) | the stone flower bed the tree stands in | 1536 x 1024 | transparent |
| 11 | `dishes-1.png` | 2 | six dishes, first levels | 1536 x 1024 | transparent |
| 12 | `dishes-2.png` | 2 | six dishes | 1536 x 1024 | transparent |
| 13 | `dishes-3.png` | 2 | six dishes | 1536 x 1024 | transparent |
| 14 | `dishes-4.png` | 2 | six dishes | 1536 x 1024 | transparent |

No picture is needed for issue 5 (screen size) or the first issue 6 (pictures loading late): both are code.

---

# RULES FOR CODEX

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in a new folder `Bug Fix Assets/` with exactly the file names given.
3. **Style:** look at `look-grilled-chicken.png` and `look-dishes.png` first and match them: rich, realistic, hand-painted food with real texture (crumb, crust, fibres, fine char), warm light from the top left. Not flat, not cartoon, not a photograph, no black outline.
4. **No text, letters, numbers, logos or watermark anywhere.**
5. Where the table says transparent: real alpha transparency with clean edges, no white halo, no glow, no shadow on the ground, nothing cut off. Never paint a checkerboard. If you cannot make transparency, use one flat pure magenta (#FF00FF) background.
6. In a grid every thing is centred in its own equal cell with at least 30 px of clear space on every side; nothing touches a neighbour or crosses into another cell.
7. **Stages are the SAME object.** In a stage picture the shape, size, angle, holes and position inside the cell stay the same in every stage; only the colour, crust and texture change. The game fades one stage into the next, so anything that moves will jump.
8. No sparkle stars, no hands, no people.
9. If you have to stop early, stop after a finished picture and say which ones are missing.

## 1. `bread-stages.png` (2048 x 2048, transparent, 4 columns x 4 rows, cells of 512 x 512)

Loose slices lying flat, seen from the front and a little above (about 45 degrees), like the bread in `look-dishes.png`: we see the whole cut face and a low edge of crust in front.

**Columns:**
1. a slice of rustic Italian country loaf: a long OVAL with rounded ends, about 420 px wide and 230 px high in the picture, 2 cm thick, open airy crumb, thin crust all round, turned slightly to the left;
2. another slice of the same loaf, with other holes, turned slightly to the right;
3. a slice of baguette cut on the slant: a smaller, narrower oval, about 330 px wide, thick crackly crust, turned slightly to the left;
4. another slice of the same baguette, turned slightly to the right.

Never square sandwich toast and never a round bun.

**Rows, the same four slices in each:**
1. JUST CUT: soft cream-white crumb, pale golden crust, no browning at all;
2. HALF TOASTED: light straw-yellow face, first pale brown on the ridges and round the rim;
3. GOLDEN: even golden-brown, crisp ridges, slightly darker rim, matt and dry, appetising;
4. BURNT: dark brown to black in patches, the crust charred, still clearly the same slice.

## 2. `garlic-bread-stages.png` (2048 x 1024, transparent, 4 columns x 2 rows, cells of 512 x 512)

The two country-loaf slices of picture 1 (same shape, size and angle; one slice a row), spread with soft garlic butter: small bits of minced garlic and finely chopped parsley all over the face.

**Columns:** 1. READY FOR THE OVEN: pale bread, soft pale-yellow butter lying on it; 2. MELTING: the butter is melting into the crumb, glossy, the rim turning light brown; 3. GOLDEN: butter soaked in and bubbling, golden-brown edges, garlic lightly golden, parsley still green; 4. BURNT: dark brown and black patches, black garlic bits, dull parsley.

## 3. `loaves.png` (1536 x 1024, transparent, 1 column x 2 rows, cells of 1536 x 512)

Two whole loaves lying across the picture, seen from DIRECTLY ABOVE, as they lie on a cutting board. Their outline must fill the outline in the attached shape pictures as closely as you can: same length to height, same ends.

- **Top, the country loaf** (outline: `shape-loaf.png`): 900 px long. A real rustic country loaf: deep golden-brown crackled crust, a light dusting of flour, three slanting cuts in the top opened in the oven to a paler, rougher crust. Both ends rounded.
- **Bottom, the baguette** (outline: `shape-baguette.png`): 1300 px long. Golden-brown shiny crust with five long slanting cuts, rounded ends.

## 4. `oven-wide.png` (1600 x 900, full picture)

We look straight into an open restaurant oven, from the front and a little above. The oven opening fills most of the picture: dark steel walls with a warm orange glow from a heating element at the top and bottom, wire rack rails left and right, a hint of the warm wooden kitchen round the frame (terracotta, brass, green plants, out of the way at the far left and right). In the oven stands ONE wide, EMPTY dark baking tray, seen from the same angle as the bread of picture 1 (about 45 degrees): its flat inside runs from x = 300 to x = 1300 and from y = 420 to y = 720. Nothing on the tray: the game lays the slices there. No flames, no bread, no door in front, no gloves. The top right corner (x above 1150, y below 260) stays calm and dark for the game's panel.

## 5. `oven-tall.png` (1080 x 1920, full picture)

The same oven, same light, same tray, composed upright: the oven opening from y = 480 to y = 1350, the empty tray's flat inside from x = 130 to x = 950 and from y = 900 to y = 1200. Above it the hood and a warm kitchen wall, calm and darker (the title goes there); below it the oven's steel front and a wooden counter, calm (the meter and the button go there).

## 6. `chicken-stages.png` (2048 x 1536, transparent, 2 columns x 2 rows, cells of 1024 x 768)

ONE boneless chicken breast, seen from directly above, 900 px long, thick rounded end on the left, tapering to the right. Its outline is the outline in `shape-chicken.png`, the same in all four cells.

- **Top left, RAW:** moist pale pink flesh, fine fibres running along the breast, soft shine, a little white sinew.
- **Top right, HALF COOKED:** white and opaque with a pink middle, first light golden patches, faint grill marks.
- **Bottom left, GRILLED:** exactly the look of `look-grilled-chicken.png`: juicy golden-white meat with visible fibres, caramelised brown spots, pepper specks and five dark slanting grill marks with soft uneven edges that follow the curve of the meat.
- **Bottom right, BURNT:** the same grill marks, the meat dark brown to black and dry.

## 7. `liquids.png` (1536 x 1024, 3 columns x 2 rows, cells of 512 x 512, on PURE BLACK #000000)

Six surfaces of liquid, each a round of 440 px seen from DIRECTLY ABOVE. The game lays them over its own pan with the "screen" method: **black is invisible, bright is light on the liquid.** So paint only the light: soft highlights, thin bright edges of ripples and bubbles, a warm tint. No pan, no dark outline round the round; the light fades softly to black at the rim. See `now-oil-in-wok.png` for what is wrong today: a hard-edged, opaque, boiling yellow puddle.

- **Top left, A SPOON OF COLD OIL:** a thin clear film of olive oil: two or three wide soft highlights, a faint golden tint, a soft irregular edge. No bubbles.
- **Top middle, THE SAME OIL, HOT:** the film ripples and shimmers: many fine wavy golden lines of light, five or six tiny bubbles near the rim.
- **Top right, FOAMING BUTTER:** pale yellow melted butter with small white foam in loose rings.
- **Bottom left, DEEP FRYING OIL, STILL:** a deep clear golden surface, one broad window-shaped highlight.
- **Bottom middle, DEEP FRYING OIL, FRYING:** the same with many small lively bubbles in clusters.
- **Bottom right, SIMMERING WATER:** clear water, cool white highlights, gentle ripples, a few round bubbles. No grey, no gold.

## 8. `cooked-meat.png` (1024 x 1536, transparent, 1 column x 2 rows, cells of 1024 x 768)

Seen from directly above, 860 px long, each filling the outline of its shape picture; same painting and light as the grilled chicken.

- **Top, GRILLED RIBEYE STEAK** (outline: `shape-steak.png`): deep brown seared crust, golden melted fat along the lower edge, five dark slanting grill marks, coarse pepper, a slight juicy shine.
- **Bottom, PAN-FRIED SALMON FILLET** (outline: `shape-salmon.png`): warm pink-orange, golden-brown crisp patches, pale lines between the flakes just opening, a little pepper. No grill marks.

## 9. `closing-night.png` (2048 x 1024, full picture)

The restaurant of `look-closing.jpg` (the same building, awning, lamps, tables and terrace, same painting style) **late at night, closed**. Deep blue starry sky with a big soft moon and a thin cloud, a dark lake with moonlight on it and a few tiny village lights. The two lanterns and a string of warm bulbs over the terrace glow and light the paving; only ONE window still shows a low warm light, the others are dark blue. The chairs are turned upside down on the table, the awning is half rolled in, the door is shut with its little sign hanging (blank). Quiet, cosy, end of the day; no sunset, no orange sky.

**The game shows only the middle band of this picture:** the whole building from roof edge to doorstep, the lanterns, the moon and the table must lie between y = 190 and y = 830. Above it only sky, below it only paving. Building right of the middle, terrace, lake and moon on the left, spread over the whole width. All signs and the blackboard blank.

## 10. `tree-bed.png` (1536 x 1024, transparent, 1 column x 2 rows, cells of 1536 x 512)

The Kalpaka tree now floats on the courtyard like a sticker (see `now-tree-phone.png` and `now-tree-desktop.png`). These two pieces plant it in the ground. Same high viewing angle, warm evening light, colours and paving stones as the courtyard in those two pictures.

- **Top, THE BED:** a wide oval flower bed let into the paving, 1300 px wide and 440 px high: a low ring of worn courtyard stones, half sunk, some paving stones leaning on it; inside it dark earth with moss and short grass, the middle 500 px bare earth where the roots go. Its outer edge is uneven and ends in single loose paving stones, so it melts into the courtyard. No tree.
- **Bottom, THE FRONT:** a loose low row of plants for in front of the roots, 1200 px wide and at most 260 px high: grass tufts, small ferns, pink and white flowers, two mossy stones, with gaps between them. Flat along the bottom, uneven on top.

## 11 to 14. The dishes (four pictures of 1536 x 1024, transparent, 3 columns x 2 rows, cells of 512 x 512)

Finished dishes as a good restaurant serves them. **Plate, angle, size and painting exactly as in `look-dishes.png`:** the same white oval plate with a thin blue line near the rim, 450 px wide and level (not tilted), seen from the front and above. Only the food named is on the plate, cooked and cut as described. **Never a whole raw vegetable, a garlic bulb or a loose raw clove as decoration.** All bread is the golden oval country slice of picture 1, unless it says baguette.

### 11. `dishes-1.png`
1. **Garlic bread:** two overlapping oval slices baked golden with garlic butter and chopped parsley (picture 2, GOLDEN). Nothing else.
2. **Onion rings:** a generous pile of golden battered rings, paprika on them, a small white dish of fresh diced-tomato salsa beside them.
3. **Bruschetta caprese, two slices:** toasted slices, diced tomato, torn mozzarella, basil leaves, a few drops of oil.
4. **Bruschetta trio, three slices:** three toasted slices with diced tomato, basil and olive oil. No cheese.
5. **Grilled eggplant antipasto:** overlapping round slices with grill marks, slivers of golden garlic, oregano, small basil leaves, olive oil. No tomato.
6. **Tomato and garlic relish:** a glossy mound of finely diced ripe tomato with tiny bits of garlic mixed all through it, olive oil pooling round it. No separate heap of garlic.

### 12. `dishes-2.png`
1. **Greek lemon salmon:** one pan-fried salmon fillet with oregano and a golden crust, three lemon slices, lemony oil. No tomato, no olives, no onion.
2. **Steak and corn:** sliced grilled steak, pink inside, beside buttered charred corn kernels with paprika. No peppers.
3. **Avocado and corn salad:** a fan of avocado, corn kernels, crumbled white feta, a lime wedge. No peppers.
4. **Salmon two ways:** half a pan-fried fillet cut in slices, and beside it pan-fried golden salmon cubes; lemon butter, a lemon wedge. All cooked, nothing raw.
5. **Garlic butter steak bites:** seared brown steak cubes, glossy with garlic butter and soy, pepper. No leaves, no cabbage.
6. **Nine-kitchen salad:** a tossed salad of diced tomato, thin carrot sticks, onion rings, peeled orange segments, torn basil and a light dressing. Everything cut.

### 13. `dishes-3.png`
1. **Apple and cheddar plate:** a fan of red-skinned apple slices, neat slices and cubes of cheddar, a little honey and a spoon of grainy mustard.
2. **Onion rings with fried garlic:** golden battered rings with crisp golden garlic flakes and pepper over them.
3. **Steak with turnips:** sliced pink steak, golden-roasted turnip wedges, melted garlic butter with thyme.
4. **Garlic paste:** a small white bowl on the plate with creamy pale garlic paste, a swirl on top and olive oil in it.
5. **Garden salad:** tomato pieces, cucumber slices and carrot ribbons tossed in vinaigrette. No lettuce.
6. **Onion bhaji:** crisp dark-golden Indian spiced onion rings and tangled fritters, a pinch of spice. Dry and crunchy, no sauce.

### 14. `dishes-4.png`
1. **Avocado baguette toast:** three toasted baguette slices with sliced avocado, lemon, chilli flakes, a little oil.
2. **Pomegranate and parsley salad:** a mound of pomegranate seeds tossed with chopped parsley and oil. No whole or halved fruit.
3. **Salmon with sesame cabbage:** a soy-glazed pan-fried salmon fillet in thick slices on shredded cooked cabbage, sesame seeds. Nothing raw.
4. **Steak with glazed carrots:** sliced pink steak beside shiny honey-glazed carrot sticks with thyme. No whole carrots, no green tops.
5. **Salmon with glazed carrots:** a pan-fried salmon fillet beside the same glazed carrot sticks.
6. **Ribeye with parsley butter:** a sliced grilled ribeye with a round of parsley-garlic butter melting on it.
