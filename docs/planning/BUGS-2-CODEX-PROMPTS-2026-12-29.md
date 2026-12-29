# KnifeCraft bug list 2, 29 December: all pictures in one go (36 files)

**For the developer.** Give Codex this whole file, attach every picture from `art-source/bugs-1229b/` and say:

> Read `docs/planning/BUGS-2-CODEX-PROMPTS-2026-12-29.md` and make all 36 pictures now, in the order given, exactly as written. Generate them with your image tool; do not reply with a plan.

If Codex runs out, tell it to go on with the first missing file. The dish sheets come last and are in the order players meet the dishes, so the first ones matter most. When all files are in `Bug Fix 2 Assets/`, say "assets are generated".

| # | File | For issue | What | Size | Background |
|---|---|---|---|---|---|
| 1 | `page-market.png` | 1 | background of the Market page | 1920 x 1080 | full picture |
| 2 | `page-business.png` | 1 | background of the Business (back office) page | 1920 x 1080 | full picture |
| 3 | `page-maintenance.png` | 1 | background of the Daily Maintenance page | 1920 x 1080 | full picture |
| 4 | `page-inventory.png` | 1 | background of the Inventory page | 1920 x 1080 | full picture |
| 5 | `page-equipment.png` | 1 | background of the Kitchen upgrades page | 1920 x 1080 | full picture |
| 6 | `page-menu.png` | 1 | background of the Menu / recipes page | 1920 x 1080 | full picture |
| 7 | `page-kitchen.png` | 1 | background of the Journal and Achievements page | 1920 x 1080 | full picture |
| 8 | `page-restaurant.png` | 1 | background of the Restaurant progress page | 1920 x 1080 | full picture |
| 9 | `page-operations.png` | 1 | background of the Service page | 1920 x 1080 | full picture |
| 10 | `banner-inventory.png` | 1 | stockroom banner on the Inventory page | 1536 x 512 | full picture |
| 11 | `shelf-room-wide.png` | 5 | the room behind the sauce shelf, wide | 1920 x 1080 | full picture |
| 12 | `shelf-room-tall.png` | 5 | the same room, upright | 1080 x 1920 | full picture |
| 13 | `shelf-cabinet-wide.png` | 5 | the empty cabinet, 6 x 4 places | 1536 x 1024 | transparent |
| 14 | `shelf-cabinet-tall.png` | 5 | the empty cabinet, 4 x 6 places | 1024 x 1536 | transparent |
| 15 | `shelf-props.png` | 5 | locked jar and blank sign | 2048 x 1024 | transparent |
| 16 | `cheddar-bread-stages.png` | 9 | cheddar on baguette, four stages of baking | 2048 x 1024 | transparent |
| 17 | `pieces-1.png` | 6, 10 | carrot rounds, chunks, cubes; pea pod pieces | 2048 x 2048 | transparent |
| 18 | `pieces-2.png` | 6, 10 | potato whole and halved, turnip halves, eggplant cubes | 2048 x 2048 | transparent |
| 19 | `pieces-3.png` | 6, 10 | spinach ribbons, turnip cubes, onion half-moons, celery sticks | 2048 x 2048 | transparent |
| 20 | `pieces-fresh.png` | 6, 10 | 16 fresh cut foods | 2048 x 2048 | transparent |
| 21 | `garnish.png` | 10 | seven garnishes and a lemon wedge | 2048 x 1024 | transparent |
| 22 | `finish-tools.png` | 10 | serving spoon and tongs | 1536 x 1024 | transparent |
| 23 | `urgent-ribbon.png` | 7 | blank red ribbon with an exclamation mark | 1536 x 512 | transparent |
| 24 | `plates-01.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 25 | `plates-02.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 26 | `plates-03.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 27 | `plates-04.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 28 | `plates-05.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 29 | `plates-06.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 30 | `plates-07.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 31 | `plates-08.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 32 | `plates-09.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 33 | `plates-10.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 34 | `plates-11.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 35 | `plates-12.png` | 6, 10 | 12 finished dishes | 2048 x 1536 | transparent |
| 36 | `plates-13.png` | 6, 10 | 6 finished dishes | 2048 x 1536 | transparent |

No picture is needed for issues 2, 3, 4 and 8: they are code (and one recorded sound).

---

# RULES FOR CODEX

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in a new folder `Bug Fix 2 Assets/` with exactly the file names given.
3. **No text, letters, numbers, logos or watermark anywhere.** Signs, boards, notes and labels stay blank or carry only the drawing named.
4. Where the table says transparent: real alpha transparency with clean edges, no white halo, no glow, no shadow on the ground, nothing cut off. Never paint a checkerboard. If you cannot make transparency, use one flat pure magenta (#FF00FF) background.
5. In a grid every thing is centred in its own equal cell with at least 30 px of clear space on every side; nothing touches a neighbour or crosses into another cell.
6. **Stages are the SAME object.** In a stage picture the shape, size, angle and position inside the cell stay the same in every stage; only colour, crust and texture change. The game fades one stage into the next, so anything that moves will jump.
7. No sparkle stars, no hands, no people.
8. If you have to stop early, stop after a finished picture and say which ones are missing.

**Two styles, do not mix them:**
- **ROOMS** (page backgrounds, banner, sauce shelf, ribbon): the warm storybook cartoon of the attached `look-page-*.png` and `look-sauce-shelf.png`: clean rounded shapes, soft dark-brown outlines, bright warm light, rich wood, fresh green leaves. Not photo-real.
- **FOOD** (pieces, bread, garnish, plates): the attached `look-dishes.png`: rich hand-painted food with real texture, warm light from the top left, no black outline. Not flat, not cartoon, not a photograph.

# A. Page backgrounds (issue 1)

All 1920 x 1080. The game lays a large cream page over the MIDDLE, so the picture is seen mostly at its sides. Therefore: put everything named below in the LEFT 24 % and the RIGHT 24 % of the picture, complete and not cut by the border; the middle 52 % is only a calm, softly lit continuation of the room with nothing important in it. No page, card, button or menu may be painted. The attached `look-page-*.png` are screenshots with the page on top: copy the look of the painted SIDES, not the interface.

- `page-market.png` (Market): an open-air market street: LEFT a stall with a red and white striped awning, a lit lantern, wooden crates of tomatoes, peppers and greens, a barrel; RIGHT a hanging lantern, a chalkboard with a drawn chef hat (no words), barrels with lemons, pink flowers, a small town with a church tower far behind; leaves hanging from the top corners, blue sky, cobbles.
- `page-business.png` (Business (back office)): a warm wooden back office: LEFT an arched window over a sunny old town, a row of thick books, a steaming cup with a drawn chef hat, a notebook and pen; RIGHT a cork wall with a small bar chart and two pinned notes (drawn lines and ticks, no words), a gold trophy on a shelf, a big plant in a pot.
- `page-maintenance.png` (Daily Maintenance): a cosy storeroom corner: LEFT a tall arched window with a lantern, a potted herb on the sill, a barrel of red apples; RIGHT a cream wall over green panels, a hanging bunch of herbs, a framed drawing of tomatoes, a shelf with jars, an open recipe book on a stand (drawn chef hat, no words), a leafy plant.
- `page-inventory.png` (Inventory): a stockroom of dark wood: LEFT an arched window with sunlight, potted herbs on a counter, a big copper milk can; RIGHT tall shelves with glass jars and copper pots, a lit lantern, a basket of red apples on a counter, hanging vines.
- `page-equipment.png` (Kitchen upgrades): a bright restaurant kitchen: LEFT a steel stove with copper pots and a hood; RIGHT a tall steel fridge, a knife block, hanging pans and a plant.
- `page-menu.png` (Menu / recipes): a serving counter: LEFT two finished plates (a pasta and a salad) and fresh basil; RIGHT an empty chalkboard, a wood oven with a small fire, bottles of oil.
- `page-kitchen.png` (Journal and Achievements): a homely kitchen: LEFT an arched window, a shelf with bowls and a clock without numbers; RIGHT a shelf with trophies and ribbons, a framed drawing of a chef hat, a plant.
- `page-restaurant.png` (Restaurant progress): a dining room: LEFT set tables with white cloths and flowers by an arched window with red curtains; RIGHT a green booth, framed drawings, warm hanging lamps, a plant.
- `page-operations.png` (Service): the pass between kitchen and dining room: LEFT a wooden counter with a brass bell and stacked plates; RIGHT a rail with blank order slips over a warm kitchen, a clock without numbers.

`banner-inventory.png` (1536 x 512): the wide strip at the top of `look-page-inventory.png`, without its words and small icons: jars and copper pots on shelves at the left and right, crates of tomatoes and greens, two lit lanterns, hanging herbs; the middle third darker and empty (the game writes there).

# B. The sauce shelf (issue 5)

Look: `look-sauce-shelf.png`. The room and the cabinet are separate pictures, the game puts them together.

- `shelf-room-wide.png` (1920 x 1080) and `shelf-room-tall.png` (1080 x 1920): the same cosy kitchen WITHOUT the cabinet, bottles, signs or buttons. Wide: LEFT an arched window with a potted herb, two copper pans on the wall, a low counter with oil bottles and a mortar; RIGHT a small chalkboard with a drawn jar, shelves with spice jars, a counter with a basket of tomatoes; cream wall above green panels; the middle 45 % is empty wall. Upright: window and pans at the top, counter with herbs, mortar and tomatoes along the bottom, the middle empty wall.
- `shelf-cabinet-wide.png` (1536 x 1024, transparent): the carved wooden cabinet from the front, perfectly straight, with exactly **6 columns x 4 rows = 24 equal EMPTY arched places**, a small blank brass plate under each, three small warm lamps under the cornice, a few green leaves on the two top corners. All places the same size, evenly spaced, dark inside, nothing in them.
- `shelf-cabinet-tall.png` (1024 x 1536, transparent): the same cabinet with exactly **4 columns x 6 rows = 24 equal EMPTY places**.
- `shelf-props.png` (2048 x 1024, 2 cells side by side): LEFT a small jar under a tied linen cloth with a little brass padlock (a sauce not unlocked yet); RIGHT a wide blank wooden sign with a gold rim, small olive leaves at both ends and a white chef hat on top.

# C. Cheddar on the bread (issue 9)

`cheddar-bread-stages.png` (2048 x 1024, transparent, 4 columns x 2 rows, cells of 512 x 512). The two BAGUETTE slices of the attached `look-bread-stages.png` (its third and fourth column: same shape, size and angle), one slice a row. On each lies one thin slice of cheddar **cut to the size of the bread: it covers the whole crumb and reaches the crust on every side, lying flat and at the same angle as the bread.** Never a small square in the middle.
Columns: 1. READY FOR THE OVEN: pale bread, firm matt cheddar with clean edges; 2. MELTING: edges soft and starting to sink, bread light golden; 3. GOLDEN: fully melted and glossy, small bubbles, drooping a little over the crust, bread golden brown; 4. BURNT: cheese dark brown and blistered, crust black.

# D. Cut food pieces (issues 6 and 10)

Look and layout: `look-pieces.png`. Each sheet is 2048 x 2048, transparent, **8 columns x 4 rows, cells of 256 x 512**, one single piece in each cell, about 190 px wide, seen from the front and a little above. Every food has two columns: the same food in two different pieces or angles.

Sheets 1 to 3, **rows are stages of the same piece:** 1 raw, 2 half cooked (softer, glossier), 3 cooked (golden or soft with light browning), 4 burnt (dark, charred).
- `pieces-1.png`: columns 1-2 a round carrot slice, 1 cm thick; 3-4 a rough bite-size carrot chunk cut at a slant; 5-6 a neat small carrot cube; 7-8 a short slanting piece of green pea pod cut across, two peas showing.
- `pieces-2.png`: columns 1-2 a whole peeled potato, yellow; 3-4 a peeled potato half with the flat cut side showing; 5-6 a peeled white turnip half, no purple skin; 7-8 an eggplant cube with purple skin on one side.
- `pieces-3.png`: columns 1-2 a small loose tangle of fine spinach ribbons; 3-4 a small group of three peeled white turnip cubes, no purple; 5-6 one half-moon slice of white onion; 7-8 a small bundle of thin celery matchsticks.

`pieces-fresh.png`: these foods are never cooked, so **each row holds four different foods**, two columns each:
- row 1: small bundle of peeled apple matchsticks (cream, no skin); slim peeled apple wedge (no skin); small bundle of peeled pear matchsticks; peeled pear slice (no skin)
- row 2: small bundle of zucchini matchsticks (green edge); loose tangle of fine basil ribbons; loose tangle of fine parsley ribbons; loose tangle of fresh raw spinach ribbons
- row 3: small heap of lettuce chopped in bite-size pieces; peeled avocado half, stone out; long mango slice; round peeled kiwi slice
- row 4: narrow lemon wedge; narrow lime wedge; orange wedge with peel; thin square slice of cheddar

# E. Finishing the plate (issue 10)

- `garnish.png` (2048 x 1024, transparent, 4 columns x 2 rows, cells of 512 x 512), small fresh garnishes, each about 380 px: row 1: parsley sprig; basil sprig with three leaves; coriander sprig; mint sprig. Row 2: dill frond; thyme sprig; a loose pinch of chopped chives; lemon wedge.
- `finish-tools.png` (1536 x 1024, transparent, 2 cells side by side): LEFT a wooden serving spoon; RIGHT steel kitchen tongs, closed. Both slanting from the top right to the bottom left, working end at the bottom left, about 640 px long.

# F. The urgent mark (issue 7)

`urgent-ribbon.png` (1536 x 512, transparent): the red ribbon on top of the cards in `look-urgent.png`, WITHOUT the word: a round glossy red medal with a white exclamation mark at the left, and a wide flat red ribbon with folded ends to its right, its face empty (the game writes on it). The exclamation mark is the only sign allowed.

# G. Finished dishes (issues 6 and 10)

Each sheet is 2048 x 1536, transparent, **4 columns x 3 rows, cells of 512 x 512**, read from left to right, top to bottom. The last sheet has fewer dishes; leave its remaining cells empty.

**The plate is always the same:** the attached `look-plate.png`, a white oval plate with a thin blue line in the rim, LEVEL (never tilted), about 460 px wide, centred. No bowl, no glass, no second plate, no cloth, no shadow under it.

**Why these are painted again: the food must be exactly what the player has just cut and cooked.** So for each dish:
- paint ONLY the foods named, in EXACTLY the cut named (cubes are cubes, matchsticks are thin sticks, slices are slices) and with that food clearly showing;
- add nothing that is not named: no other vegetable, no whole leaves, no sauce that is not named;
- the garnish named at the end lies on top in the middle, small, and is the only garnish;
- a generous portion that fills the inside of the plate and leaves the rim clean.

## `plates-01.png`

1. **Potato & Carrot Bowl**: Peeled potato halves (yellow flesh, no skin); round carrot slices. All boiled until soft, glossy with butter or dressing. Garnish: a small thyme sprig.
2. **Simple Garden Salad**: Small tomato cubes (no slices, no wedges); round cucumber slices; short rough bite-size carrot chunks. All fresh and raw. With flecks of mustard dressing. Garnish: a small parsley sprig.
3. **Zucchini Garden Plate**: Round zucchini slices; small neat carrot cubes. The vegetables pan-fried with light browning. With fine shavings of parmesan. Garnish: a small parsley sprig.
4. **Onion Two Ways**: Half-moon slices AND small cubes of white onion; small neat carrot cubes. The vegetables pan-fried with light browning. Garnish: a small parsley sprig.
5. **Bruschetta for the House**: Two slices of toasted country loaf, each with small tomato cubes, torn half slices of fresh mozzarella and chopped basil. Garnish: one small sprig of basil.
6. **Garden Minestrone Base**: Small tomato cubes (no slices, no wedges); short rough bite-size carrot chunks; round zucchini slices; small chopped pieces of white onion. With a clear golden broth filling the plate, small white beans. Garnish: a small parsley sprig.
7. **Italian Garden Plate**: Small tomato cubes (no slices, no wedges); round zucchini slices; chopped basil; whole rings of white onion. The vegetables pan-fried with light browning. With fine shavings of parmesan. Garnish: one small sprig of basil.
8. **Beetroot & Orange Plate**: Round slices of beetroot; orange wedges with peel. The beetroot boiled, the rest fresh. With crumbled white feta. Garnish: a small parsley sprig.
9. **Pepper Onion Plate**: Small squares of red and green pepper (no strips); whole rings of white onion. The vegetables pan-fried with light browning. Garnish: a small coriander sprig.
10. **Pepper Corn Bowl**: Small squares of red and green pepper (no strips); thick round slices of corn on the cob (no loose kernels). The vegetables pan-fried with light browning. With crumbled white feta. Garnish: a small coriander sprig.
11. **Caprese Skewers Batch**: Three wooden skewers lying side by side, threaded in turn with folded round tomato slices, round slices of fresh mozzarella and chopped basil between them; oil and pepper. No whole tomatoes, no balls. Garnish: one small sprig of basil.
12. **Zucchini & Fennel with Lemon**: Zucchini matchsticks; thin fennel slices; lemon wedges (narrow wedges, no round slices). All fresh and raw. With fine shavings of parmesan. Garnish: a small dill frond.

## `plates-02.png`

1. **Kiwi & Watermelon Fresh Plate**: Round peeled kiwi slices; watermelon cubes, no rind. All fresh and raw. With a light honey gloss. Garnish: a small mint sprig.
2. **Sliced & Diced Steak**: Grilled steak cut in slices AND cubes, dark crust, pink inside; small chopped pieces of white onion. Vegetables lightly browned beside the meat. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
3. **Steak, Mushroom & Cabbage**: Grilled steak cut in slices, dark crust, pink inside; sliced mushrooms; cabbage chopped in bite-size leaf pieces. Vegetables lightly browned beside the meat. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
4. **Salmon, Cucumber & Radish**: Raw salmon sashimi in slices; cucumber matchsticks; round radish slices. All fresh and raw. With sesame seeds. Garnish: a pinch of chopped chives.
5. **Salmon & Asparagus**: Pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); asparagus cut in 3 to 4 cm pieces, tips among them, no whole spears; lemon wedges (narrow wedges, no round slices). The vegetables pan-fried with light browning. Garnish: a small parsley sprig.
6. **Salmon & Carrot Plate**: Pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); thin carrot matchsticks, all the same length. The vegetables pan-fried with light browning. With a thin glossy soy glaze, a light honey gloss, sesame seeds. Garnish: a pinch of chopped chives.
7. **Chicken Julienne Cup**: Stir-fried chicken thin strips, lightly browned; small squares of red and green pepper (no strips). All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
8. **Chicken Two Cuts**: Grilled chicken breast cut in slices AND cubes, grill marks on the outside, white inside; small squares of red and green pepper (no strips). Vegetables lightly browned beside the meat. With a thin glossy soy glaze, a light honey gloss, sesame seeds. Garnish: a pinch of chopped chives.
9. **French Onion Base**: French onion soup filling the deep part of the plate: clear brown broth, soft half-moon onion slices, thin celery matchsticks, fine parmesan melting on top. Garnish: a small thyme sprig.
10. **Potato Veloute Base**: A creamy potato soup filling the deep part of the plate: pale cream soup with many soft potato CUBES and small onion pieces clearly showing in it, a little black pepper. Garnish: a small parsley sprig.
11. **Chiffonade Herb Garnish**: Fine basil ribbons; round tomato slices. All fresh and raw. Garnish: one small sprig of basil.
12. **Basil Mozzarella Bowl**: Fine basil ribbons; round slices of fresh mozzarella (no balls). All fresh and raw. Garnish: one small sprig of basil.

## `plates-03.png`

1. **Mushroom Duxelles Prep**: Thin mushroom slices and small onion cubes, fried dark golden brown and glossy with butter, tiny bits of garlic and thyme leaves. Garnish: a small thyme sprig.
2. **Salmon, Tofu & Spinach**: Pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); tofu cubes; fine spinach ribbons. The vegetables pan-fried with light browning. With a thin glossy soy glaze, sesame seeds. Garnish: a pinch of chopped chives.
3. **Celery & Potato Prep**: Potato cubes and thin celery matchsticks, boiled soft, glossy with garlic butter, tiny bits of minced garlic. Garnish: a small parsley sprig.
4. **Potato & Onion Gratin Prep**: Potato and onion gratin: potato CUBES and soft half-moon onion slices in cream, the top golden and bubbling with browned parmesan, cubes clearly showing. Garnish: a small parsley sprig.
5. **Herb Butter Vegetable Plate**: Fine basil ribbons; thin carrot matchsticks, all the same length; potato cubes; one square slice of butter, starting to melt. All boiled until soft, glossy with butter or dressing. Garnish: one small sprig of basil.
6. **Celery & Apple Remoulade Prep**: Thin celery matchsticks; peeled apple matchsticks (cream flesh, no red skin); lemon wedges (narrow wedges, no round slices). All fresh and raw. With a light creamy dressing, flecks of mustard dressing. Garnish: a small parsley sprig.
7. **Radish & Cucumber Namasu**: Thin radish matchsticks, white with pink ends; cucumber matchsticks; fine ginger matchsticks. All fresh and raw. With sesame seeds. Garnish: a pinch of chopped chives.
8. **Asparagus & Carrot Precision Plate**: Asparagus cut in slanting slices, tips among them, no whole spears; thin carrot matchsticks, all the same length. The vegetables pan-fried with light browning. Garnish: a small parsley sprig.
9. **Herb & Garlic Garnish**: Fine basil ribbons; fine parsley ribbons; tiny bits of minced garlic. All fresh and raw. Garnish: one small sprig of basil.
10. **Potato Curry Base**: Potato cubes; small chopped pieces of white onion; small tomato cubes (no slices, no wedges). With a thick spiced sauce. Garnish: a small coriander sprig.
11. **Onion Tomato Masala Base**: Small chopped pieces of white onion; small tomato cubes (no slices, no wedges); small crushed pieces of garlic; tiny bits of minced ginger. With a thick spiced sauce. Garnish: a small coriander sprig.
12. **Mango Onion Relish**: Small chopped pieces of white onion; mango cubes; thin red chilli rings. All fresh and raw. Garnish: a small coriander sprig.

## `plates-04.png`

1. **Pumpkin Curry Dice**: Peeled pumpkin cubes, orange on every side, no skin; small chopped pieces of white onion. With a creamy pale-orange coconut sauce. Garnish: a small coriander sprig.
2. **Pumpkin & Coconut Curry**: Peeled pumpkin cubes, orange on every side, no skin; chunky pieces of white coconut flesh (no shell); tiny bits of minced ginger. With a creamy pale-orange coconut sauce. Garnish: a small coriander sprig.
3. **Spinach & Pea Pod Bowl**: Chopped spinach; pea pods cut across in short slanting pieces with peas showing (no whole or opened pods). All boiled until soft, glossy with butter or dressing. With sesame seeds. Garnish: a pinch of chopped chives.
4. **Aromatic Garlic & Onion Base**: Small crushed pieces of garlic; small chopped pieces of white onion; tiny bits of minced ginger. The vegetables pan-fried with light browning. Garnish: a small coriander sprig.
5. **Tomato Chicken Bowl**: Small tomato cubes (no slices, no wedges); chicken slices cooked in the sauce; tiny bits of minced ginger. With a creamy spiced sauce. Garnish: a small coriander sprig.
6. **Tomato Steak Cup**: Browned beef cubes and tomato cubes in a thick dark spiced sauce, directly on the plate (no bowl). Garnish: a small coriander sprig.
7. **Tomato Onion Plate**: Small tomato cubes (no slices, no wedges); whole rings of white onion. All fresh and raw. Garnish: a small coriander sprig.
8. **Spinach Curry**: Small chopped pieces of white onion; chopped spinach; tiny bits of minced ginger. With a creamy spiced sauce. Garnish: a small coriander sprig.
9. **Cauliflower Curry**: Small chopped pieces of white onion; cauliflower florets; small tomato cubes (no slices, no wedges); tiny bits of minced ginger. With a thick spiced sauce. Garnish: a small coriander sprig.
10. **Cucumber & Tomato Mezze**: Round cucumber slices; small tomato cubes (no slices, no wedges); chopped parsley; small cubes of white onion; lemon wedges (narrow wedges, no round slices). All fresh and raw. Garnish: a small parsley sprig.
11. **Herb & Tomato Base**: Fine parsley ribbons; small tomato cubes (no slices, no wedges); tiny bits of minced garlic; small chopped pieces of white onion. All fresh and raw. Garnish: a small parsley sprig.
12. **Corn & Tomato Salsa**: Thick round slices of corn on the cob (no loose kernels); small tomato cubes (no slices, no wedges); small chopped pieces of white onion; thin red chilli rings; small crushed pieces of garlic. All fresh and raw. Garnish: a small parsley sprig.

## `plates-05.png`

1. **Pepper Fajita Julienne**: Thin strips of red and green pepper; whole rings of white onion. The vegetables pan-fried with light browning. Garnish: a small coriander sprig.
2. **Sweet Potato Hash**: Peeled sweet potato cubes, orange on every side; small squares of red and green pepper (no strips); small chopped pieces of white onion. The vegetables pan-fried with light browning. Garnish: a small coriander sprig.
3. **Latin Garden Plate**: Thick round slices of corn on the cob (no loose kernels); thin strips of red and green pepper; one peeled avocado half, stone out, not sliced; lime wedges. All fresh and raw. Garnish: a small coriander sprig.
4. **Fresh Tomato Salsa**: Small tomato cubes, small chopped pieces of white onion, thin red chilli rings, chopped coriander, small crushed pieces of garlic, two lime wedges at the side. All fresh, directly on the plate (no bowl). Garnish: a small coriander sprig.
5. **Chicken Pepper Stir-Fry Prep**: Stir-fried chicken cubes, lightly browned; small squares of red and green pepper (no strips); thin carrot matchsticks, all the same length; small crushed pieces of garlic; tiny bits of minced ginger; spring onion rings. All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
6. **Carrot & Pea Pod Wok Plate**: Thin carrot matchsticks, all the same length; pea pods cut across in short slanting pieces with peas showing (no whole or opened pods). All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
7. **Carrot & Pepper Wok Plate**: Thin carrot matchsticks, all the same length; small squares of red and green pepper (no strips). All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
8. **Lettuce & Tomato Salad**: Lettuce cut in ribbons; small tomato cubes (no slices, no wedges). All fresh and raw. Garnish: a small parsley sprig.
9. **Eggplant & Green Onion Wok Bowl**: Round eggplant slices; spring onion rings; small crushed pieces of garlic. All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
10. **Chicken Wok Bowl (Pepper)**: Stir-fried chicken cubes, lightly browned; small squares of red and green pepper (no strips). All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
11. **Chicken Wok Bowl (Pea Pod)**: Stir-fried chicken cubes, lightly browned; pea pods cut across in short slanting pieces with peas showing (no whole or opened pods). All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
12. **Chicken Wok Bowl (Cabbage)**: Stir-fried chicken cubes, lightly browned; cabbage chopped in bite-size leaf pieces; whole rings of white onion. All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.

## `plates-06.png`

1. **Full Wok Plate**: Stir-fried chicken slices, lightly browned; stir-fried beef cubes, browned; sliced mushrooms; thin carrot matchsticks, all the same length; spring onion rings. All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
2. **Chicken & Artichoke**: Grilled chicken breast cut in slices, grill marks on the outside, white inside; sliced artichoke hearts; lemon wedges (narrow wedges, no round slices); tiny bits of minced garlic. Vegetables lightly browned beside the meat. Garnish: a small parsley sprig.
3. **Insalata Tricolore**: Round slices of fresh mozzarella (no balls); fine basil ribbons; lettuce cut in ribbons. All fresh and raw. Garnish: one small sprig of basil.
4. **Mozzarella & Lettuce Cup**: Round slices of fresh mozzarella (no balls); lettuce chopped in bite-size pieces, no whole leaves; orange wedges with peel. All fresh and raw. Garnish: one small sprig of basil.
5. **Turnip & Carrot Plate**: Peeled white turnip cubes; thin carrot matchsticks, all the same length. All boiled until soft, glossy with butter or dressing. Garnish: a small parsley sprig.
6. **Peach & Cheddar Board**: Untoasted slices of baguette at the back, peach slices and thin square slices of cheddar in front (no cubes), a thread of honey. Garnish: a small parsley sprig.
7. **Carrot Turnip Plate**: Thin carrot matchsticks, all the same length; peeled white turnip cubes. All boiled until soft, glossy with butter or dressing. Garnish: a small thyme sprig.
8. **Carrot Asparagus Bowl**: Thin carrot matchsticks, all the same length; asparagus cut in 3 to 4 cm pieces, tips among them, no whole spears. All boiled until soft, glossy with butter or dressing. With flecks of mustard dressing. Garnish: a small parsley sprig.
9. **Salmon & Lemon**: Pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); lemon wedges (narrow wedges, no round slices). Garnish: a small parsley sprig.
10. **Lemon Salmon Plate**: Lemon wedges (narrow wedges, no round slices); pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet). Garnish: a small parsley sprig.
11. **Lemon Chicken Bowl**: Lemon wedges (narrow wedges, no round slices); grilled chicken breast cut in slices, grill marks on the outside, white inside. Garnish: a small parsley sprig.
12. **Lemon Cucumber Cup**: Lemon wedges (narrow wedges, no round slices); round cucumber slices; pomegranate seeds. All fresh and raw. With a spoon of white yogurt. Garnish: a small mint sprig.

## `plates-07.png`

1. **Grapes & Strawberry Cup**: Grapes cut in half, red and green, and strawberry slices heaped directly on the plate, a dusting of sugar. All fresh. No glass. Garnish: a small mint sprig.
2. **Steak & Corn**: Grilled steak cut in slices, dark crust, pink inside; thick round slices of corn on the cob (no loose kernels). Vegetables lightly browned beside the meat. Garnish: a small coriander sprig.
3. **Chicken, Avocado & Grapes**: Grilled chicken breast cut in cubes, grill marks on the outside, white inside; long avocado slices, fanned; grapes cut in half, cut side up, red and green; lime wedges. The fruit fresh, beside the chicken. Garnish: a small coriander sprig.
4. **Sweet Potato & Strawberry Plate**: Peeled sweet potato cubes, orange on every side; strawberry slices; lime wedges. The sweet potato boiled, the rest fresh. With crumbled white feta, a light honey gloss. Garnish: a small coriander sprig.
5. **Avocado Corn Plate**: Long avocado slices, fanned; thick round slices of corn on the cob (no loose kernels); lime wedges. All fresh and raw. With crumbled white feta. Garnish: a small coriander sprig.
6. **Avocado Pepper Bowl**: Long avocado slices, fanned; thin strips of red and green pepper; lime wedges. All fresh and raw. With a few chilli flakes. Garnish: a small coriander sprig.
7. **Avocado Grapes Cup**: Long avocado slices, fanned; grapes cut in half, cut side up, red and green; lime wedges. All fresh and raw. Garnish: a small coriander sprig.
8. **Beetroot & Pomegranate Plate**: Round slices of beetroot; pomegranate seeds; fine parsley ribbons. The beetroot boiled, the rest fresh. With crumbled white feta. Garnish: a small parsley sprig.
9. **Pomegranate & Apple Plate**: Pomegranate seeds; slim peeled apple wedges (cream flesh, no red skin); lemon wedges (narrow wedges, no round slices). All fresh and raw. With a light honey gloss. Garnish: a small mint sprig.
10. **Thai Basil Chicken**: Stir-fried chicken slices, lightly browned; chopped basil; tiny bits of minced garlic; small chopped pieces of white onion; thin red chilli rings. All stir-fried together. Garnish: one small sprig of basil.
11. **Salmon & Coconut**: Pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); chunky pieces of white coconut flesh (no shell). With a creamy pale-orange coconut sauce. Garnish: a small coriander sprig.
12. **Cucumber & Pea Pod Salad**: Round cucumber slices; pea pods cut across in short slanting pieces with peas showing (no whole or opened pods); lime wedges; thin red chilli rings; chopped coriander. All fresh and raw. Garnish: a small coriander sprig.

## `plates-08.png`

1. **Mango & Pineapple Fresh Cup**: Mango cubes and pineapple cubes heaped directly on the plate, one lime wedge at the side. All fresh. No glass. Garnish: a small mint sprig.
2. **Salmon & Mango Plate**: Pan-fried salmon cut in thick cubes, golden outside, coral inside, lying side by side (never one whole fillet); long mango slices; lime wedges. With a few chilli flakes. Garnish: a small coriander sprig.
3. **Chicken Two Ways, Thai Style**: Stir-fried chicken slices AND thin strips, lightly browned; chopped basil. All stir-fried together. Garnish: one small sprig of basil.
4. **Basil Garlic Chicken**: Chopped basil; tiny bits of minced garlic; stir-fried chicken slices, lightly browned; thin red chilli rings. All stir-fried together. Garnish: one small sprig of basil.
5. **Basil Garlic Salmon**: Chopped basil; tiny bits of minced garlic; pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet). Garnish: one small sprig of basil.
6. **Basil Garlic Pineapple**: Chopped basil; tiny bits of minced garlic; pineapple cubes. All fresh and raw. With a few chilli flakes. Garnish: one small sprig of basil.
7. **Steak & Cabbage**: Stir-fried beef slices, browned; finely shredded cabbage. All stir-fried together. With a thin glossy soy glaze, sesame seeds. Garnish: a pinch of chopped chives.
8. **Pear & Radish Side**: Peeled pear matchsticks; thin radish matchsticks, white with pink ends; spring onion rings. All fresh and raw. Garnish: a small parsley sprig.
9. **Steak Plate (Cabbage)**: Stir-fried beef slices, browned; finely shredded cabbage; spring onion rings. All stir-fried together. With a thin glossy soy glaze, sesame seeds. Garnish: a pinch of chopped chives.
10. **Korean Grand Service Plate**: Grilled steak cut in slices, dark crust, pink inside; grilled chicken breast cut in cubes, grill marks on the outside, white inside; sliced mushrooms; thin carrot matchsticks, all the same length; peeled pear slices; lemon wedges (narrow wedges, no round slices). Vegetables lightly browned beside the meat. Garnish: a small parsley sprig.
11. **Salmon & Cabbage**: Pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); finely shredded cabbage. The vegetables pan-fried with light browning. With a light miso glaze. Garnish: a pinch of chopped chives.
12. **Mushroom Salmon Plate**: Sliced mushrooms; pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet). The vegetables pan-fried with light browning. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.

## `plates-09.png`

1. **Carrot Salmon Plate**: Thin carrot matchsticks, all the same length; pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet). The vegetables pan-fried with light browning. With a thin glossy soy glaze, a light honey gloss, sesame seeds. Garnish: a pinch of chopped chives.
2. **Carrot Steak Bowl**: Thin carrot matchsticks, all the same length; grilled steak cut in slices, dark crust, pink inside. Vegetables lightly browned beside the meat. With a thin glossy soy glaze, a light honey gloss, sesame seeds. Garnish: a pinch of chopped chives.
3. **Carrot Cabbage Cup**: A crunchy salad of cabbage chopped in bite-size pieces and thin carrot matchsticks, sesame seeds, a thin glossy dressing. No leaf cup. Garnish: a pinch of chopped chives.
4. **Salmon Basil Garlic**: Pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); fine basil ribbons; tiny bits of minced garlic. Garnish: one small sprig of basil.
5. **Green Bean & Tofu Wok Bowl**: Green beans cut in 3 cm pieces; tofu cubes; spring onion rings. All stir-fried together. With a thin glossy soy glaze, a few chilli flakes. Garnish: a pinch of chopped chives.
6. **Garlic Salmon Bowl**: Tiny bits of minced garlic; pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet). With a thin glossy soy glaze, a light honey gloss. Garnish: a pinch of chopped chives.
7. **Garlic Steak Cup**: Tiny bits of minced garlic; stir-fried beef slices, browned. All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
8. **Apple & Cheddar Plate**: Slim peeled apple wedges (cream flesh, no red skin); thin square slices of cheddar (no cubes). All fresh and raw. With flecks of mustard dressing, a light honey gloss. Garnish: a small parsley sprig.
9. **Chicken, the Full Kitchen**: Grilled chicken breast cut in slices AND thin strips AND cubes, grill marks on the outside, white inside; thin carrot matchsticks, all the same length. Vegetables lightly browned beside the meat. With a light honey gloss. Garnish: a small thyme sprig.
10. **Steak, French Two Ways**: Grilled steak cut in slices AND cubes, dark crust, pink inside; sliced mushrooms. Vegetables lightly browned beside the meat. With flecks of mustard dressing. Garnish: a small thyme sprig.
11. **Grand Carrot Bowl (Salmon)**: Thin carrot matchsticks, all the same length; pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet). The vegetables pan-fried with light browning. With a light honey gloss. Garnish: a small parsley sprig.
12. **The Last Service, Table One**: Tiny bits of minced garlic; grilled steak cut in slices, dark crust, pink inside; peeled white turnip cubes. Vegetables lightly browned beside the meat. Garnish: a small thyme sprig.

## `plates-10.png`

1. **The Last Service, Table Two**: Tiny bits of minced garlic; pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet); asparagus cut in 3 to 4 cm pieces, tips among them, no whole spears. The vegetables pan-fried with light browning. Garnish: a small parsley sprig.
2. **The Last Service, Table Three**: Grilled chicken breast cut in slices AND cubes, grill marks on the outside, white inside; fine basil ribbons. With fine shavings of parmesan. Garnish: one small sprig of basil.
3. **Carrot Chop Bowl**: Short rough bite-size carrot chunks. All boiled until soft, glossy with butter or dressing. With a light honey gloss. Garnish: a small parsley sprig.
4. **Onion Prep**: Half-moon slices of onion, slowly fried until soft and deep golden brown, glossy, heaped. Garnish: a small parsley sprig.
5. **Garden Tomato Cup**: Small tomato cubes (no slices, no wedges); round cucumber slices. All fresh and raw. Garnish: a small parsley sprig.
6. **Peeled Potato Bowl**: Whole peeled potatoes. All boiled until soft, glossy with butter or dressing. Garnish: a small parsley sprig.
7. **Smashed Garlic Prep**: A rustic heap of crushed garlic: small rough crushed pieces and a little coarse paste, shining with olive oil, a few salt flakes. No smooth cream, no small bowl. Garnish: a small parsley sprig.
8. **Mozzarella & Tomato Skewers**: Two wooden skewers lying side by side, threaded in turn with folded round tomato slices and round slices of fresh mozzarella; a thread of oil, oregano. No whole tomatoes, no balls. Garnish: one small sprig of basil.
9. **Orange Rose Garnish**: Twelve orange wedges with peel laid in a ring like the petals of a flower, a light honey gloss. Garnish: a small mint sprig.
10. **Family Antipasto for Two**: Two slices of toasted country loaf at the back; in front a heap of small tomato cubes and round slices of fresh mozzarella, a thread of oil and oregano. No whole tomatoes, no balls. Garnish: one small sprig of basil.
11. **Baguette & Cheddar Rounds**: Three slices of toasted baguette, each covered with a melted slice of cheddar that reaches the crust on every side and droops a little over the edge, two slim peeled apple wedges on each (cream flesh, no red skin), a thread of honey, a little pepper. Garnish: a small parsley sprig.
12. **Cauliflower Chop Bowl**: Cauliflower florets. The vegetables pan-fried with light browning. Garnish: a small coriander sprig.

## `plates-11.png`

1. **Coconut Prep**: Chunky pieces of white coconut flesh (no shell). All fresh and raw. Garnish: a small mint sprig.
2. **Potato Tomato Curry**: Small tomato cubes (no slices, no wedges); potato cubes; tiny bits of minced ginger. With a thick spiced sauce. Garnish: a small coriander sprig.
3. **Pea Tomato Curry**: Small tomato cubes (no slices, no wedges); pea pods cut across in short slanting pieces with peas showing (no whole or opened pods); tiny bits of minced ginger. With a creamy spiced sauce. Garnish: a small coriander sprig.
4. **Pumpkin Garlic Curry**: Tiny bits of minced garlic; peeled pumpkin cubes, orange on every side, no skin. With a thick spiced sauce. Garnish: a small coriander sprig.
5. **Mango Garlic Chutney**: Tiny bits of minced garlic; mango cubes; thin red chilli rings. With a thick spiced sauce. Garnish: a small coriander sprig.
6. **Eggplant Mezze Plate**: Round eggplant slices grilled with clear grill marks, laid overlapping, a thin drizzle of pale tahini, chopped parsley and tiny bits of garlic on top. No tomato. Garnish: a small parsley sprig.
7. **Lemon Garnish**: Lemon wedges (narrow wedges, no round slices). All fresh and raw. Garnish: a small mint sprig.
8. **Shared Mezze for Two**: Round cucumber slices; small tomato cubes (no slices, no wedges); chopped parsley. All fresh and raw. Garnish: a small parsley sprig.
9. **Pepper Two Ways**: Thin strips AND small squares of red and green pepper; whole rings of white onion. The vegetables pan-fried with light browning. Garnish: a small parsley sprig.
10. **Halved & Diced Chicken**: Grilled chicken breast cut in cubes, grill marks on the outside, white inside. With a thin glossy soy glaze, a light honey gloss, sesame seeds. Garnish: a pinch of chopped chives.
11. **Chicken Garden Plate**: Grilled chicken breast cut in slices, grill marks on the outside, white inside; round cucumber slices; thin carrot matchsticks, all the same length. The cucumber and carrot fresh, beside the chicken. With a thin glossy soy glaze, a light honey gloss, sesame seeds. Garnish: a pinch of chopped chives.
12. **Salmon & Avocado Plate**: Raw salmon sashimi in cubes; long avocado slices, fanned; lemon wedges (narrow wedges, no round slices). All fresh and raw. With sesame seeds. Garnish: a pinch of chopped chives.

## `plates-12.png`

1. **Thai Basil Garlic Base**: Chopped basil; tiny bits of minced garlic. All fresh and raw. With a few chilli flakes. Garnish: one small sprig of basil.
2. **Korean Garlic Onion Base**: Tiny bits of minced garlic; small chopped pieces of white onion; tiny bits of minced ginger; spring onion rings. The vegetables pan-fried with light browning. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
3. **Chicken, Thin & Fine**: Stir-fried chicken slices AND thin strips, lightly browned. All stir-fried together. With a thin glossy soy glaze, sesame seeds. Garnish: a pinch of chopped chives.
4. **Basil Tomato Plate**: Fine basil ribbons; small tomato cubes (no slices, no wedges). All fresh and raw. Garnish: one small sprig of basil.
5. **Steak & Turnip**: Grilled steak cut in slices, dark crust, pink inside; peeled turnip halves, white, no purple skin. Vegetables lightly browned beside the meat. Garnish: a small thyme sprig.
6. **Asparagus Persillade Cup**: Fine parsley ribbons; tiny bits of minced garlic; asparagus cut in 3 to 4 cm pieces, tips among them, no whole spears. The vegetables pan-fried with light browning. Garnish: a small parsley sprig.
7. **Salmon Persillade**: Fine parsley ribbons; tiny bits of minced garlic; pan-fried salmon cut in thick slices, golden outside, coral inside, lying side by side (never one whole fillet). Garnish: a small parsley sprig.
8. **Turnip Persillade Bowl**: Fine parsley ribbons; tiny bits of minced garlic; peeled white turnip cubes. The vegetables pan-fried with light browning. Garnish: a small parsley sprig.
9. **Onion Rings & Garlic**: Crisp golden-brown battered onion rings, whole rings, spiced batter with tiny bits of garlic, heaped. Garnish: a small coriander sprig.
10. **Steak Curry Bowl**: Browned beef cubes cooked soft; small chopped pieces of white onion; small tomato cubes (no slices, no wedges); tiny bits of minced ginger. With a thick spiced sauce. Garnish: a small coriander sprig.
11. **Chicken with Onion Rings**: Chicken thin strips cooked in the sauce; whole rings of white onion; tiny bits of minced garlic; tiny bits of minced ginger. With a thick spiced sauce, a spoon of white yogurt. Garnish: a small coriander sprig.
12. **Eggplant Masala Prep**: Eggplant cubes, some purple skin on one side; small chopped pieces of white onion; tiny bits of minced ginger; thin red chilli rings. With a thick spiced sauce. Garnish: a small coriander sprig.

## `plates-13.png`

1. **Potato, Two Ways**: Neat potato cubes AND rougher chopped potato chunks. All boiled until soft, glossy with butter or dressing. Garnish: a small coriander sprig.
2. **Cucumber Tomato Plate**: Round cucumber slices; small tomato cubes (no slices, no wedges). All fresh and raw. With crumbled white feta. Garnish: one small sprig of basil.
3. **Cucumber Watermelon Bowl**: Round cucumber slices; watermelon cubes, no rind. All fresh and raw. With crumbled white feta. Garnish: a small mint sprig.
4. **Salmon, Fusion Two Ways**: Pan-fried salmon cut in thick slices AND cubes, golden outside, coral inside, lying side by side (never one whole fillet); finely shredded cabbage. The vegetables pan-fried with light browning. With a thin glossy soy glaze, sesame seeds. Garnish: a pinch of chopped chives.
5. **Pepper Chicken Plate**: Thin strips of red and green pepper; stir-fried chicken cubes, lightly browned; tiny bits of minced ginger. All stir-fried together. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
6. **Steak, Wok Two Ways**: Grilled steak cut in slices AND cubes, dark crust, pink inside; spring onion rings. With a thin glossy soy glaze. Garnish: a pinch of chopped chives.
