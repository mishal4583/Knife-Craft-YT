# KnifeCraft: all pictures for the painted cooking (29 pictures, 3 batches)

**For the developer.** Give Codex this whole file and say which batch:

> Read `docs/planning/PAINTED-COOKING-CODEX-PROMPTS-2026-12-27.md` and do **Batch 1** now, exactly as written. Generate the pictures with your image tool; do not reply with a plan.

Batch 1 first, then look at it in the game. Then Batch 2, then Batch 3. This list covers the cooking of every dish and all six kitchens. The rest of the game needs no new pictures (checked 2026-12-27).
The plan behind it: `PAINTED-COOKING-PLAN-2026-12-26.md`.

| Batch | Pictures | What |
|---|---|---|
| 1 | 5 | The Humble kitchen, its cookware, the bottles and plate, liquids and flame |
| 2 | 9 | Food: every cooked or fresh piece that has no good painting, in the shape the player really cuts |
| 3 | 15 | The other five kitchens: wide, upright, cookware |

---

# RULES FOR CODEX (every batch)

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in `Cook Assets/painted/` with exactly the file names given.
3. One picture per file. If you cannot make the exact size, keep the same SHAPE and use the largest size you can.
4. If you have to stop early, stop after a finished picture and say which ones are missing.
5. **Style, every picture:** richly painted, warm, storybook-realistic game art. Real materials (oak, copper, steel, stone) with fine texture, soft golden light from the upper left, soft shadows, deep natural colours. NOT cartoon: no black or dark outlines, no flat colours, no cel shading, no plastic shine, no neon colours. No text, letters, numbers, logo, watermark, people, hands or sparkles.
6. **Transparent pictures** need a real alpha channel. Never paint a checkerboard. If you cannot make transparency, use one flat pure blue (#0000FF) background.
7. **Look at these first and match them:**
   - `Cook Assets/painted/reference/concept.png`: the camera angle, layout and quality
   - `public/landscape-art/true/kitchen-01.webp` to `kitchen-06.webp`: the six kitchens (room, materials, light)
   - `public/landscape-art/true/map-humble.webp` to `map-grand.webp`: the same kitchens on the restaurant map
   - `public/dishes/camp-chicken-carrot-plate.webp`, `camp-steak-slice-dice.webp`, `camp-potato-tomato-curry.webp`: how the food and the plate are painted

---

# BATCH 1: the Humble kitchen and the shared pieces (5)

## 1. `station-1-wide.png`, 2400 x 1080, not transparent

The cooking area of `kitchen-01.webp`, seen straight from the front and slightly from above, the same camera as `concept.png`.

From top to bottom:
- 0 to 40 % of the height: the back wall
- 40 to 63 %: a counter across the full width, with a wide gas hob set in its middle; this is the hob's flat top
- 63 to 73 %: the hob's front panel with its knobs
- 73 to 100 %: an empty front counter

**The hob's top is completely smooth and EMPTY: no burners, no grates, no pots. The front counter is completely EMPTY. The game adds those itself.** Keep the middle 60 % of the wall calm, because pans and steam stand in front of it. Shelves, plants and tools go left and right, everything important inside the middle 1920 pixels. No food, fire or steam.

The room: bare and honest. Plain cream plaster, a low sage-green wooden panel, one small oak shelf with a stoneware jar and one herb pot, three copper pans on a short rail, an arched window at the far left. Worn oak counters with old knife marks. A small simple black iron hob with plain iron knobs, no decoration.

## 2. `station-1-tall.png`, 1080 x 2340, not transparent

The same cooking area as picture 1 with the same materials, colours and objects, as an upright picture.
- 0 to 34 %: the back wall
- 34 to 54 %: the hob's flat top, over nearly the full width
- 54 to 61 %: its front panel with two knobs
- 61 to 100 %: the empty front counter

Hob top and front counter smooth and EMPTY again. Keep the top 8 % and the bottom 8 % simple: they may be cut off.

## 3. `cookware-1.png`, 2048 x 2048, transparent

Nine separate pieces on an exact 3 x 3 grid, each centred in its cell with wide clear space, nothing touching, no shadow on the ground. The camera of `concept.png`: from the front and slightly above, so every round opening is a wide ellipse and the inside is clearly visible. **Everything EMPTY: no food, no water, no fire.**

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a square black cast-iron gas burner with grate, unlit, seen from the exact middle | the same burner as it stands at the LEFT of a hob, turned slightly to the right | a rectangular countertop charcoal grill with iron bars, unlit |
| Row 2 | a wide cooking pot with two side handles | a frying pan, handle pointing right and slightly up | a deep wok with two small handles |
| Row 3 | a small deep metal tray for ingredients | a service bell | a folded linen cloth lying flat, wide enough for a dinner plate |

Materials: thin plain steel pot, black iron pan and wok with worn wooden handles, tin tray, small brass bell, coarse linen with a red stripe.

## 4. `basics.png`, 2048 x 2048, transparent

The same grid and camera rules as picture 3.

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a glass bottle of golden olive oil with a cork | a wooden bowl of coarse salt with a small wooden scoop | a dark glass bottle of soy sauce with a plain cream label |
| Row 2 | a glass jug of water | a brown carton of stock with a picture of a pot on its label | a small open clay pot of orange curry powder with a spoon |
| Row 3 | an EMPTY white dinner plate with one thin light-blue line near its rim and a fine tan edge, exactly the plate in `camp-chicken-carrot-plate.webp`, as a level ellipse about 3/4 as high as wide | an EMPTY white bowl of the same porcelain | a small steel countertop oven with a glass door, dark and empty inside |

## 5. `liquids-flames.png`, 2048 x 2048, transparent

Nine pieces on an exact 3 x 3 grid, wide clear space, nothing touching.
- Rows 1 and 2: six liquid surfaces, each ONLY a level ellipse about 0.4 times as high as wide, no pot around it: clear boiling water with bubbles; golden clear broth, gently bubbling; hot frying oil with small bubbles; thick tomato sauce; yellow-orange curry sauce; pale cream sauce.
- Row 3: a ring of low blue gas flames as seen under a pan, in three slightly different moments of the same flame.

---

# BATCH 2: the food (9)

All are 2048 x 2048, transparent. Food as in the dishes on `public/dishes/`: appetising, natural, softly lit, no outline. Also open `Cook Assets/strips-sheet.png` for the size of the pieces and how cooking looks from row to row. Each piece is centred in its cell with wide gaps, nothing touching, no plate, no shadow on the ground.

**The shape matters:** it must be the cut that is written, because the player has just cut it that way.

## Seven sheets of food that is cooked

**Exact grid: 8 columns by 4 rows** (`meat-whole-sheet.png`: 4 columns by 4 rows). Each food has two columns next to each other: two different pieces of it. **The SAME pieces stand in all four rows, in the same place, angle and size; only the cooking changes:**
- Row 1: raw and fresh
- Row 2: half cooked, softer, a light oil shine
- Row 3: perfectly cooked, golden edges, juicy and glossy
- Row 4: burnt, dark brown to black, dry

| File | Columns 1-2 | Columns 3-4 | Columns 5-6 | Columns 7-8 |
|---|---|---|---|---|
| `meat-whole-sheet.png` (4 columns) | a whole beef steak, grill marks in row 3 | a whole chicken breast, grill marks in row 3 | | |
| `meat-cubes-sheet.png` | beef cubes | chicken cubes | salmon cubes | thick salmon strips |
| `cuts1-sheet.png` | minced garlic, a small loose heap | minced ginger, a small loose heap | chopped white onion, a few small pieces together | small bell pepper squares, one red, one green |
| `cuts2-sheet.png` | a smashed garlic clove, flattened and cracked | small tomato cubes | thin cabbage shreds, a small loose bundle | chopped spinach, a small loose bundle that wilts and darkens |
| `cuts3-sheet.png` | thin carrot matchsticks, a few together | short asparagus pieces, one with the tip | peeled pumpkin cubes, orange on every side, no rind | peeled sweet potato cubes, orange on every side, no skin |
| `root-veg-sheet.png` | thin celery sticks | white turnip cubes | artichoke heart slices | red chilli rings |
| `extra-veg-sheet.png` | tofu cubes | short green bean pieces | mango cubes | small white coconut pieces |

## Two sheets of food that stays fresh

**Exact grid: 8 columns by 4 rows.** Everything is raw and fresh (no cooking stages). Each food fills two cells next to each other: two different pieces of it. So every row holds four foods.

**`fresh1-sheet.png`**

| | Columns 1-2 | Columns 3-4 | Columns 5-6 | Columns 7-8 |
|---|---|---|---|---|
| Row 1 | cucumber slices | cucumber sticks | lemon wedges | lime wedges |
| Row 2 | orange wedges | avocado slices | basil cut in thin ribbons, a small loose heap | chopped parsley, a small loose heap |
| Row 3 | chopped cilantro, a small loose heap | shredded lettuce, a small loose bundle | mozzarella slices | thin radish sticks, a few together |
| Row 4 | thin fennel slices | kiwi slices | watermelon cubes | pineapple cubes |

**`fresh2-sheet.png`**

| | Columns 1-2 | Columns 3-4 | Columns 5-6 | Columns 7-8 |
|---|---|---|---|---|
| Row 1 | grape slices, one red, one green | strawberry slices | pear slices | apple wedges with red skin |
| Row 2 | half a pomegranate, then a small heap of its seeds | peach slices | cheddar slices | beetroot slices |
| Row 3 | butter slices | golden toasted bread slices | golden toasted baguette slices | raw salmon slices for sashimi |
| Row 4 | small raw salmon cubes for sashimi | plain bread slices | plain baguette slices | round radish slices |

---

# BATCH 3: the other five kitchens (15)

Work one kitchen at a time in the order 2, 3, 4, 5, 6, so every finished kitchen is complete. For each kitchen N:
- `station-N-wide.png`, 2400 x 1080, not transparent
- `station-N-tall.png`, 1080 x 2340, not transparent
- `cookware-N.png`, 2048 x 2048, transparent

**Follow the rules of pictures 1, 2 and 3 of Batch 1 word for word**, with `kitchen-0N.webp` as the room. Open the finished `station-1-wide.png`, `station-1-tall.png` and `cookware-1.png` and keep EXACTLY the same layout, camera, grid, sizes and positions; only materials, decoration and richness change. The hob tops and front counters stay smooth and EMPTY. Each kitchen is clearly a little richer than the one before.

| Kitchen | Room and hob | Cookware |
|---|---|---|
| **2 Growing** | The same kitchen, better kept: two oak shelves with spice jars and stoneware, more copper pans and a ladle, herbs in clay pots. Clean warm oak counters. Black enamel hob with small brass knobs. | Steel pot with a copper base, black pan and wok with oak handles, steel tray, brass bell, linen with red checks |
| **3 Established** | Well loved: ivy round the shelves, an open recipe book on a wooden stand (pictures only, no readable text), a knife rail, a dried herb wreath. Thick butcher's-block counters. Brushed steel hob with brass knobs. | Copper pot with steel inside, black pan and wok with brass rivets, brushed steel tray, brass bell on wood, linen with green checks |
| **4 Neighborhood Café** | A proper café: cream handmade tiles behind the hob, a rack of white plates, one hanging green-and-brass lamp, more herbs. Dark walnut counters with a thin brass edge. Steel hob with a fine brass line and round brass knobs. | Polished copper pot with brass handles, copper-sided pan and wok, polished tray with a rolled edge, brass bell on a walnut base, cream linen with a green border |
| **5 Flourishing Café** | In full bloom: two hanging brass lamps, fresh flowers, full shelves, a glimpse of a warm dining room through an opening. Dark green-grey stone counters. Steel and brass hob, a small brass plate with a chef's hat on its front. | Copper pot with ornate brass handles, copper-sided pan and wok with brass handles, polished tray with a brass rim, brass bell on a green base, white linen with gold stitching |
| **6 Grand** | The finest, very close to `concept.png`: a carved wooden hood, a stone arch, a full rail of polished copper, warm lamps, lush herbs. Black marble counters with fine gold veins. Steel and gold hob, gold knobs, a dark plate with a gold chef's hat and laurels in the middle of its front. | Copper pot with gold handles, copper and gold pan and wok, burner grates with a gold ring, polished tray with a fine gold rim, gold bell on a dark leather base, cream linen with gold and red lines |

---

# CHECK BEFORE YOU FINISH A BATCH (redo any picture that fails)

- Laid beside its `kitchen-0N.webp`, a station looks like the same room.
- Hob tops and front counters are empty, and the four height lines are where they are asked for.
- No black outlines and no cartoon look anywhere.
- Grid pieces do not touch, stand in the right cell, and are the food and the cut that is written.
- In the cooked sheets each column keeps its shape from row 1 to row 4.
- Backgrounds are really transparent (or flat #0000FF).
- At the end, list every file with its size in pixels.
