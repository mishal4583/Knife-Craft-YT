# Real cooking: pictures for Codex, most important first (2026-12-24)

For `REAL-COOKING-PLAN-V2-2026-12-24.md`. Codex is close to its weekly limit, so this list is in strict order: **make them from the top and stop whenever the limit comes.**
Nothing here blocks the build: the three-dish try-out (`?cook=1`, `2`, `3`) already runs on art the game owns. Each picture below only replaces something weaker.

> **Status, 2026-12-24 night:** `pans-sheet`, `veg-sheet`, `strips-sheet` and `veg2-sheet` are delivered and in the game. The six kitchens are drawn by script (see "The six kitchens").
> **The developer approved the stove for ALL levels, so the next pictures are "Order 2" below, sheets 5 to 13, from the top.** Every dish already works without them: until a sheet
> is there, `scripts/make-cook-food-art.py` makes that food from pictures the game owns (recoloured pieces, painted ingredients). Each new sheet replaces those by itself.

## Already in the game: do NOT generate these

| Needed | Where it comes from now |
|---|---|
| Grill with glowing coals, single gas burner, wok, plate, steel trays | festival kit (`Festival competition assets/00_shared`) |
| Steak, raw to burnt; **chicken, raw to burnt**; veggie patty, raw to burnt | burger festival (`01_burger_festival/food`) |
| Stockpot, bakery oven, noodle boiler, rice cooker, deep fryer, fry basket | festival kit (for plan steps 4 and 5) |
| Oil, soy sauce, salt | Sauce Station products |
| Kitchen backdrops, upright and landscape | Sauce Station's painted kitchen |
| Steam, smoke, flames, hand, bell, stars | festival kit and toon kit |
| Finished dishes | `public/dishes/` |

## The style line (paste it in front of every prompt)

> Polished 2D cartoon game art for a warm cooking game: thick clean dark-brown outlines, rich saturated colours, soft painted highlights, light from the upper left. Transparent background. No text, no letters, no logo, no watermark, no sparkles, no people, no hands, no shadow on the ground. Attached: `public/cook/grill.webp` and `public/cook/wok.webp`; match their line weight, shine and camera angle exactly.

## Order 1: the prototype (3 images)

### 1. Pans sheet (the most important one)
**Why first:** the "pan" in the try-out is a copper saucepan, because the game owns no frying pan, and 24 dishes use it.
**Save as** `Cook Assets/pans-sheet.png`, 2048 × 2048, transparent.

> [style line] A 2 by 2 sheet of four EMPTY pieces of cookware, each centred in its own quarter with clear space around it, nothing touching. All seen from the same three-quarter angle from slightly above, so the round opening is a wide ellipse and most of the inside base is visible. Top left: a black cast-iron frying pan, wide and shallow, low sides, wooden handle pointing right and slightly up. Top right: a wide copper-bottomed steel cooking pot with two short side handles, deeper, inside clearly visible. Bottom left: a flat dark oven baking tray with a low rim. Bottom right: a round lid with a knob, sized for the pot. No food, no steam, no stove, no fire.

**Good if:** the frying pan's inside base is at least half as wide as the whole picture, handle included; all four are empty.

### 2. Loose vegetables sheet
**Why second:** the carrot, pepper, garlic and ginger pieces in the wok are drawn by script. They are the plainest thing on the screen, and they are on it the longest.
**Save as** `Cook Assets/veg-sheet.png`, 2048 × 2048, transparent.

> [style line] A sheet of single cut vegetable pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another. Columns 1 and 2: carrot batons, two different angles. Columns 3 and 4: bell pepper strips, one red and one green, gently curved. Columns 5 and 6: thin garlic slices, two shapes. Columns 7 and 8: ginger matchsticks, two angles. The SAME pieces repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw, bright and fresh. Row 2: half cooked, softer, a light oil shine. Row 3: perfectly cooked, golden-brown edges, glossy. Row 4: burnt, dark brown to black, dry.

**Good if:** each column keeps its shape from top to bottom (the game fades one row into the next), and rows 3 and 4 are clearly different at thumbnail size.

### 3. Steak strips sheet
**Why third:** the strips are cut from the festival's whole steak and look a little blocky.
**Save as** `Cook Assets/strips-sheet.png`, 2048 × 2048, transparent.

> [style line] A sheet of single meat strips on an exact 4 column by 4 row grid, one strip in the middle of each cell, nothing touching. Columns 1 and 2: beef steak strips, finger length, two different angles. Columns 3 and 4: chicken breast strips, two different angles. The SAME strips repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw. Row 2: half cooked, edges changing colour. Row 3: perfectly seared, golden-brown, juicy shine. Row 4: burnt, almost black, dry.

**STOP HERE for the prototype.** Play it on a phone before spending more.

## What has come, and what is still needed (2026-12-24, evening)

In the game: `pans`, `veg`, `veg2`, `strips`, `fish`, `grill-veg`, `pan-veg`, `wok-veg`, `pot-veg`, `soup-surface`. The last six do not hold what their prompts below asked for, so `scripts/make-cook-food-art.py` (`CODEX_COOKED`) names what is really PAINTED on them:

| Sheet | What is on it | Used for |
|---|---|---|
| `fish` | salmon, shrimp (4 wide columns) | salmon, sashimi; no dish has shrimp |
| `grill-veg` | eggplant, corn, asparagus, white onion | all four |
| `pan-veg` | whole mushrooms, zucchini, potato cubes, tomato | all but the mushrooms (the player slices them) |
| `wok-veg` | broccoli, cabbage, snow pea, spring onion sticks | all but the spring onion (the player cuts rings) |
| `pot-veg` | pumpkin, cauliflower, spinach, sweet potato | all; the green rind and the purple skin are recoloured to flesh |
| `soup-surface` | brown broth, tomato, yellow curry, green soup | tomato, curry, oil; cream and water are recoloured; no dish is green |

**Still needed, in this order:** `fresh1` (10), `fresh2` (11), `root-veg` (9), `bowl` (13), then one new sheet, `extra-veg-sheet.png`:

> [style line] A sheet of single cut food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Columns 1 and 2: tofu cubes, two angles. Columns 3 and 4: green bean pieces, finger length, two angles. Columns 5 and 6: round beetroot slices, two angles. Columns 7 and 8: peeled orange mango cubes, two angles. The SAME pieces repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw, bright and fresh. Row 2: half cooked, softer, a light oil shine. Row 3: perfectly cooked, golden-brown edges, glossy. Row 4: burnt, dark brown to black, dry.

## Order 2: food for all the levels (9 images, make them from the top)

All are 2048 x 2048, transparent, saved in `Cook Assets/`. Paste the style line first and attach `Cook Assets/veg-sheet.png` as the reference for line weight, shine and piece size.

### 5. `fish-sheet.png`: salmon (16 dishes), onion (18), tomato (9), potato (8)

> [style line] A sheet of single cut food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Columns 1 and 2: salmon chunks with one skin edge, two angles. Columns 3 and 4: red onion pieces, one curved strip and one ring slice, purple and white. Columns 5 and 6: tomato pieces, one round slice and one wedge. Columns 7 and 8: peeled potato pieces, one cube and one half. The SAME pieces repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw, bright and fresh. Row 2: half cooked, softer, a light oil shine. Row 3: perfectly cooked, golden-brown edges, glossy. Row 4: burnt, dark brown to black, dry.

### 6. `grill-veg-sheet.png`: cabbage (9), spinach (6), asparagus (4), corn (1 or more)

> [style line] A sheet of single cut food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Columns 1 and 2: green cabbage shreds, two curled pieces. Columns 3 and 4: single spinach leaves, one flat and one folded; cooked they wilt and darken. Columns 5 and 6: short asparagus spears, one with the tip, one stem piece. Columns 7 and 8: corn cob rounds, two angles. The SAME pieces repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw, bright and fresh. Row 2: half cooked, softer, a light oil shine. Row 3: perfectly cooked, golden-brown edges, glossy. Row 4: burnt, dark brown to black, dry.

### 7. `wok-veg-sheet.png`: broccoli, cauliflower, snow pea, green bean

> [style line] A sheet of single cut food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Columns 1 and 2: small broccoli florets, two shapes. Columns 3 and 4: small cauliflower florets, two shapes. Columns 5 and 6: whole snow pea pods, two angles. Columns 7 and 8: green bean pieces, finger length, two angles. The SAME pieces repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw, bright and fresh. Row 2: half cooked, softer, a light oil shine. Row 3: perfectly cooked, golden-brown edges, glossy. Row 4: burnt, dark brown to black, dry.

### 8. `pot-veg-sheet.png`: tofu, eggplant, pumpkin, sweet potato

> [style line] A sheet of single cut food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Columns 1 and 2: tofu cubes, two angles. Columns 3 and 4: eggplant pieces, one round slice with purple skin edge and one half-moon. Columns 5 and 6: peeled pumpkin cubes, two angles. Columns 7 and 8: peeled sweet potato cubes, two angles. The SAME pieces repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw, bright and fresh. Row 2: half cooked, softer, a light oil shine. Row 3: perfectly cooked, golden-brown edges, glossy. Row 4: burnt, dark brown to black, dry.

### 9. `root-veg-sheet.png`: turnip, celery, artichoke, chilli

> [style line] A sheet of single cut food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Columns 1 and 2: peeled turnip pieces, white with a hint of violet, one cube and one slice. Columns 3 and 4: celery slices, pale green crescents. Columns 5 and 6: artichoke heart quarters, two angles. Columns 7 and 8: green chilli rings with seeds, two angles. The SAME pieces repeat in every row in the same place, angle and size; only the cooking changes. Row 1: raw, bright and fresh. Row 2: half cooked, softer, a light oil shine. Row 3: perfectly cooked, golden-brown edges, glossy. Row 4: burnt, dark brown to black, dry.

### 10. `fresh1-sheet.png`: what goes on the plate uncooked, part 1

> [style line] A sheet of single cut fresh food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Everything raw, bright and juicy. Two different pieces of each food, side by side. Row 1: cucumber slices, lemon wedges, lime wedges, orange slices without peel. Row 2: avocado slices, basil leaves, flat parsley sprigs, coriander (cilantro) sprigs. Row 3: lettuce leaves, mozzarella slices, radish slices, fennel slices. Row 4: kiwi slices, watermelon triangles, mango cubes, pineapple chunks.

### 11. `fresh2-sheet.png`: part 2

> [style line] A sheet of single cut fresh food pieces on an exact 8 column by 4 row grid, one piece in the middle of each cell, no piece touching another, wide empty gaps between columns and rows. Everything raw, bright and juicy. Two different pieces of each food, side by side. Row 1: halved purple grapes, halved strawberries, pear slices, red apple slices. Row 2: small clusters of pomegranate seeds, peach slices, cheddar cubes, beetroot slices. Row 3: zucchini slices, white coconut pieces, butter pats, toasted golden bread slices. Row 4: toasted golden baguette rounds, plain bread cubes, black pepper steak slices, pink salmon sashimi slices.

### 12. `soup-surface-sheet.png`: the liquid in the pot

> [style line] A 2 by 2 sheet of four round pools of liquid, each centred in its own quarter with clear space around it, nothing touching. Each is a perfect wide ellipse (twice as wide as high) seen from slightly above, with a few bubbles and a soft light ring, no pot, no bowl, no food, no outline. Top left: clear bubbling water, faint blue-white. Top right: rich red tomato sauce. Bottom left: golden yellow curry with small oil drops. Bottom right: creamy pale soup.

### 13. `bowl-sheet.png`: what the food is served in

> [style line] A 2 by 1 sheet, two EMPTY dishes seen from the same three-quarter angle from slightly above, each centred in its own half with clear space around it. Left: a wide, shallow, cream-coloured ceramic curry bowl with a thin terracotta rim. Right: a cream-coloured oval salad plate with the same terracotta rim. No food, no cutlery.

**Good if:** in sheets 5 to 9 each column keeps its shape from top to bottom, and rows 3 and 4 are clearly different at thumbnail size.

## The six kitchens (optional, 2026-12-24)

Every part is already drawn and in the game. A painted one replaces it when saved as `Cook Assets/kitchens/k<n>-<part>.png` and `py -3 scripts/make-cook-kitchens.py k<n>` is run. The walls gain the most, so make them first, kitchen 6 first. Attach the developer's "Chef's Kitchen" reference picture and the drawn part (`public/cook/k6-wall-wide.webp`), and keep its exact size and shape.

> [style line, but NOT transparent] The back wall of a restaurant kitchen, straight from the front, exactly 1600 x 560, filling the whole picture to every edge. A narrow shelf runs along the very bottom with a few things standing on it; the middle third of the shelf stays empty (a big pan stands in front of it). No stove, no counter, no letters. Kitchen: **[one line below]**

- `k6-wall-wide`: dark marble with thin gold veins, gold-framed windows left and right, copper pans on a gold rail, spice jars, red flowers, a gold trophy, silver domes.
- `k5-wall-wide`: light marble, emerald and gold, two gold-framed windows, copper pans, red flowers, a blender and a rice cooker.
- `k4-wall-wide`: teal and white diamond tiles, copper rail, a window, a blender, a juicer, a small oven.
- `k3-wall-wide`: cream bricks, red shelf, a window with pink flowers, a rice cooker, a toaster.
- `k2-wall-wide`: mint tiles, a window with flowers, a toaster, a crate of vegetables.
- `k1-wall-wide`: plain cream plaster, one small wooden window, an old soup pot, garlic, a crate of vegetables.

The upright phone has its own wall: the same prompts at 900 x 760, saved as `k<n>-wall-tall`.

## When a sheet arrives

Put it in `Cook Assets/` (not committed) and run `py -3 scripts/make-cook-food-art.py`: a sheet that is there is used, one that is missing keeps its stand-in. **Look at the sheet first**: if it holds other foods than its prompt, correct `CODEX_COOKED` / `CODEX_FRESH` in the script. `py -3 scripts/make-cook-food-art.py pumpkin soup-curry` rebuilds only the named pictures. The script cuts it at the empty gaps between the pieces (`cells`), so leave wide gaps.
