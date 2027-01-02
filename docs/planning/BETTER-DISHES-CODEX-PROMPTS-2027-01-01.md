# KnifeCraft better dishes: all pictures (21 files, 2 batches)

**For the developer.** Give Codex this whole file and say:

> Read `docs/planning/BETTER-DISHES-CODEX-PROMPTS-2027-01-01.md` and make **Batch 1** now, all 11 pictures in the order given, exactly as written. Generate them with your image tool; do not reply with a plan.

Then the same with **Batch 2** (10 pictures). When batch 1 is in `New Dishes Assets/`, say "assets are generated": the building starts with it, batch 2 can follow.

| # | File | What | Size | Background |
|---|---|---|---|---|
| **Batch 1** | | | | |
| 1 | `equipment-1.png` | fryer, basket, peel, torch, skewer grill, dishes | 2048 x 2048 | transparent |
| 2 | `pizza-oven-wide.png` | inside of the wood-fired oven | 1600 x 900 | full picture |
| 3 | `pizza-oven-tall.png` | the same, upright | 1080 x 1920 | full picture |
| 4 | `pizza-stages.png` | dough and two pizzas in four stages | 2048 x 1536 | transparent |
| 5 | `baked-stages.png` | four oven dishes in four stages | 2048 x 2048 | transparent |
| 6 | `egg-stages.png` | four egg dishes in four stages | 2048 x 2048 | transparent |
| 7 | `fried-1.png` | four fried foods in four stages | 2048 x 2048 | transparent |
| 8 | `skewers.png` | three skewers in four stages | 2048 x 2048 | transparent |
| 9 | `torch-stages.png` | three flamed dishes in four stages | 2048 x 1536 | transparent |
| 10 | `basics-1.png` | nine kitchen basics | 2048 x 2048 | transparent |
| 11 | `plates-1.png` | 16 finished dishes | 2048 x 2048 | transparent |
| **Batch 2** | | | | |
| 12 | `equipment-2.png` | mortar, blender, steamer, stone bowl | 2048 x 2048 | transparent |
| 13 | `mortar-stages.png` | three things being pounded | 2048 x 2048 | transparent |
| 14 | `blender-stages.png` | two drinks being blended | 1536 x 1024 | transparent |
| 15 | `rice-stages.png` | three kinds of rice in four stages | 2048 x 1536 | transparent |
| 16 | `tortilla-stages.png` | tortilla and quesadilla in four stages | 2048 x 1024 | transparent |
| 17 | `fried-2.png` | four fried foods in four stages | 2048 x 2048 | transparent |
| 18 | `fried-3.png` | four fried foods in four stages | 2048 x 2048 | transparent |
| 19 | `basics-2.png` | nine kitchen basics | 2048 x 2048 | transparent |
| 20 | `plates-2.png` | 16 finished dishes | 2048 x 2048 | transparent |
| 21 | `plates-3.png` | 13 finished dishes | 2048 x 2048 | transparent |

The game already has everything else: pans, pots, wok, grill, the six kitchens, trays, bottles, spices and all other cut foods.

---

# RULES FOR CODEX

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in a new folder `New Dishes Assets/` with exactly the file names given.
3. **No text, letters, numbers, logos or watermark anywhere.** No hands, no people, no sparkle stars.
4. **Transparent** means real alpha transparency with clean edges: no white halo, no glow, no shadow on the ground, nothing cut off. Never paint a checkerboard. If you cannot make transparency, use one flat pure magenta (#FF00FF) background.
5. In a grid every thing is centred in its own equal cell with at least 30 px of clear space on every side; nothing touches a neighbour or crosses into another cell.
6. **Stages are the SAME object.** Shape, size, angle and position inside the cell stay the same in every stage; only colour, crust and texture change, unless the text says otherwise. The game fades one stage into the next, so anything that moves will jump.
7. **Style:** rich hand-painted food and metal with real texture, warm light from the upper left, no black outline. Not flat, not cartoon, not a photograph.
8. **Camera for everything on the counter:** from the front and a little from above, so a round opening is a wide level ellipse. Never tilted.
9. If you have to stop early, stop after a finished picture and say which ones are missing.

**Open these first and match them:**
- Food and plates: `art-source/bugs-1229b/look-dishes.png`, `look-pieces.png`, `look-plate.png`, `look-bread-stages.png`
- Cookware, size and camera: `public/cook/k3-pan.webp`, `k3-pot.webp`, `k3-grill.webp`, and the kitchen they stand in, `public/cook/k3-wide.webp`
- The oven room: `public/cook/room-oven-wide.webp`, `room-oven-tall.webp`
- Bottles and bowls: `public/cook/basic-honey.webp`, `basic-batter.webp`, `basic-beans.webp`

---

# BATCH 1

## 1. `equipment-1.png` (2048 x 2048, transparent, 3 columns x 3 rows)

One set that suits every kitchen: brushed steel, dark iron, warm wood, a little brass. Everything EMPTY unless it says otherwise.

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a steel countertop deep fryer, wide rectangular opening full of calm golden oil, no basket in it | its wire frying basket, empty, the long handle pointing to the FRONT, sized to fit that opening | a round wooden pizza peel, handle pointing to the FRONT |
| Row 2 | a kitchen torch (small steel gas cylinder with a brass nozzle), nozzle pointing to the upper LEFT, flame off | only the torch flame: a slim blue cone with a soft orange tip, pointing to the upper left | a long narrow charcoal grill for skewers: low iron box, glowing orange coals inside, open on top, NO grate |
| Row 3 | a low wooden sushi board on two feet, empty | a round dark iron tart pan with low sides, empty | an oval cream ceramic baking dish with two small handles, empty |

## 2. `pizza-oven-wide.png` (1600 x 900, full picture)

The inside of a wood-fired pizza oven, seen through its opening, composed exactly like `room-oven-wide.webp`: a frame round the edge, the same strips of kitchen with basil left and right, the big working area in the middle.
- The frame is an arch of warm red bricks. Inside, a low brick dome, dark with soot at the top, glowing orange from the fire.
- A small wood fire with three burning logs at the far LEFT back corner.
- The floor is flat pale oven stone, seen from slightly above, **completely empty**, from 42 % to 82 % of the height and over the middle 70 % of the width. The pizza lies there.

## 3. `pizza-oven-tall.png` (1080 x 1920, full picture)

The same oven upright, composed like `room-oven-tall.webp`. The empty stone floor lies between 45 % and 70 % of the height and is at least 900 px wide.

## 4. `pizza-stages.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Every pizza is a level ellipse 460 px wide and 300 px high, in the same place in its cell. No board, no plate.
- **Row 1, raw dough:** a round ball of dough dusted with flour; the dough half stretched, thick and uneven; the dough fully stretched, 460 x 300, with a raised rim; the same with crushed tomato spread up to the rim.
- **Row 2, Pizza Margherita:** small tomato cubes crushed into a red sauce, round mozzarella slices, chopped basil. Four stages: raw; half baked, cheese just melting; perfect, golden rim with a few dark blisters, melted cheese; burnt, black rim and brown cheese.
- **Row 3, Pizza Capricciosa:** tomato sauce, round mozzarella slices, sliced mushrooms, artichoke heart slices, black olives, basil ribbons. The same four stages.

## 5. `baked-stages.png` (2048 x 2048, transparent, 4 columns x 4 rows, cells of 512 x 512)

Columns: raw, half baked, perfect, burnt.
- **Row 1, Ratatouille:** the oval cream dish of picture 1, filled with thin round slices of tomato, zucchini and eggplant standing in overlapping rings, minced garlic and basil ribbons on top.
- **Row 2, Tarte Tatin in the pan:** the round iron tart pan of picture 1 seen from above-front, covered with a sheet of pastry tucked in at the edge. Pale and flat; slightly puffed; golden, with amber caramel bubbling at the edge; dark brown.
- **Row 3, Chicken Parmigiana:** the same oval dish with two crumbed chicken halves under tomato sauce and mozzarella slices. Cheese white and firm; melting; golden and bubbling; brown-black.
- **Row 4, Cheese Soufflé:** a round white ribbed soufflé dish. Here the height DOES change, the dish itself stays exactly where it is: pale mixture level with the rim; risen 2 cm; risen tall, golden and cracked on top; risen, dark brown.

## 6. `egg-stages.png` (2048 x 2048, transparent, 4 columns x 4 rows, cells of 512 x 512)

Each lies alone, no pan: a level ellipse 440 px wide and 270 px high. Columns: liquid, half set, golden, burnt.
- **Row 1, Zucchini Frittata:** round zucchini slices, small tomato cubes, chopped basil in yellow egg.
- **Row 2, Spinach Omelette, open:** smooth yellow egg with fine spinach ribbons on one half.
- **Row 3, Okonomiyaki:** a thick round pancake of shredded cabbage, carrot matchsticks and spring onion in pale batter.
- **Row 4, Fried egg:** one egg with a whole yolk, 300 px wide. Clear white; white half set; white set with a thin golden lace edge, yolk shiny; brown edge, dull yolk.

## 7. `fried-1.png` (2048 x 2048, transparent, 8 columns x 4 rows, as in `look-pieces.png`)

Each food has two columns: two different pieces of it, the same two in all four rows. Row 1 raw, row 2 half fried and pale, row 3 perfect and golden, row 4 burnt.
- Columns 1-2: a zucchini stick in thin batter
- Columns 3-4: a thick strip of salmon in beer-style batter (row 1: wet pale batter; row 3: crisp and bubbly)
- Columns 5-6: a straight peeled potato stick, 1 cm thick, no skin
- Columns 7-8: half a chicken breast in breadcrumbs

## 8. `skewers.png` (2048 x 2048, transparent, 3 columns x 4 rows)

One wooden skewer in each cell, lying level from left to right, 600 px long, the bare end on the RIGHT. Rows: raw, half grilled, perfect with charred edges, burnt.
- **Column 1, Souvlaki:** chicken cubes and small squares of red and green pepper in turn
- **Column 2, Chicken Tikka:** chicken cubes in an orange-red spiced yogurt coat, a few small pieces of white onion between them
- **Column 3, Anticuchos:** beef cubes with a dark red glaze

## 9. `torch-stages.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Columns: before the flame, lightly coloured, perfect, burnt.
- **Row 1, Flamed Salmon Nigiri:** one piece: a slice of salmon over a small bar of rice. Raw and orange; surface turning pale; glossy, pale pink with golden-brown flame marks; black marks.
- **Row 2, Crème brûlée:** a low round white dish of pale custard with white sugar on top. Dry sugar; melting, pale gold; an even, glassy amber crust; black crust.
- **Row 3, Pavlova nest:** a round white meringue nest with soft peaks and a hollow middle. White; peaks pale gold; peaks golden-brown, the rest white; dark brown.

## 10. `basics-1.png` (2048 x 2048, transparent, 3 columns x 3 rows, like `basic-honey.webp`)

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a small wooden bowl with three whole brown eggs | one egg just cracked: whole yolk and clear white, lying flat, no shell | the two halves of an empty brown eggshell |
| Row 2 | a small glass bowl of beaten yellow egg with a fork | a ball of pizza dough in a floured wooden bowl | a small bowl of black olives |
| Row 3 | a wooden tub of cooked white rice with a flat wooden paddle | a round sheet of raw pastry, rolled out, dusted with flour | a small bowl of golden breadcrumbs |

## 11. `plates-1.png` (2048 x 2048, transparent, 4 columns x 4 rows, cells of 512 x 512)

**The plate is always the same:** `art-source/bugs-1229b/look-plate.png`, a white oval plate with a thin blue line in the rim, LEVEL, 460 px wide, centred. No cloth, no shadow under it. Where the text names a small dish or a glass, it stands ON this plate.

**The food must be exactly what the player has just cut and cooked:** only the foods named, in exactly the cut named (cubes are cubes, sticks are thin sticks). Nothing else. The garnish at the end lies small on top and is the only one. A generous portion, the rim stays clean.

Left to right, top to bottom:

1. **Greek Salad**: round tomato slices; round cucumber slices; black olives; crumbled white feta; oregano and oil. Garnish: a pinch of oregano.
2. **Pizza Margherita**: the perfect pizza of picture 4, row 2, cut into six slices that still lie together. Garnish: one small sprig of basil.
3. **Zucchini Frittata**: the golden frittata of picture 6, one wedge cut and pulled out a little. With fine parmesan. Garnish: one small sprig of basil.
4. **Fried Zucchini Sticks**: a loose pile of golden battered zucchini sticks; lemon wedges. Garnish: a small parsley sprig.
5. **Flamed Salmon Nigiri**: four pieces of the perfect nigiri of picture 9 in a row; cucumber sticks; one lemon wedge; a few sesame seeds. Garnish: a pinch of chopped chives.
6. **Chicken Souvlaki**: three perfect souvlaki skewers of picture 8 side by side; lemon wedges; a spoon of white yogurt. Garnish: a small parsley sprig.
7. **Salmon Fish & Chips**: three strips of salmon in crisp golden batter; a pile of golden potato sticks; one lemon wedge; a small white pot of mayonnaise. Garnish: a small parsley sprig.
8. **Ratatouille**: thin round slices of tomato, zucchini and eggplant in an overlapping ring, baked and glossy, minced garlic and basil ribbons on them. Garnish: a small thyme sprig.
9. **Chicken Provençal**: two browned chicken breast halves in a sauce of small tomato cubes with black olives and basil ribbons. Garnish: a small thyme sprig.
10. **Spinach Omelette**: one omelette folded in half, pale gold, spinach ribbons showing at the open side, fine parmesan. Garnish: a small parsley sprig.
11. **Salmon Florentine**: pan-fried salmon in thick slices lying side by side on creamy spinach ribbons. Garnish: one lemon slice.
12. **Tarte Tatin**: the whole tart turned upside down: a ring of glossy amber caramelised apple wedges on a thin golden pastry. Garnish: a small mint sprig.
13. **Steak Frites**: grilled steak in slices, dark crust, pink inside, a little melting butter and parsley ribbons on it; a pile of golden potato sticks. Garnish: a small parsley sprig.
14. **Onion Bhaji**: five round, craggy, golden-brown onion fritters with onion half-moons showing; a small white pot of yogurt; a few red chilli rings. Garnish: a small coriander sprig.
15. **Chicken Tikka**: three perfect tikka skewers of picture 8 side by side on a little chopped white onion. Garnish: a small coriander sprig.
16. **Kachumber Salad**: small tomato cubes; round cucumber slices; chopped white onion; cumin. Garnish: a small mint sprig.

---

# BATCH 2

## 12. `equipment-2.png` (2048 x 2048, transparent, 3 columns x 3 rows)

Same set and same rules as picture 1. Everything EMPTY.

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a wide stone mortar of dark volcanic rock on three short feet, the hollow clearly visible | its stone pestle alone, standing slanted, thick end at the bottom LEFT | a blender: steel base with one round button (no marks) and a clear glass jug, no lid |
| Row 2 | the blender's lid alone, seen from the same angle | the lower part of a round bamboo steamer, its slatted floor visible | the steamer's woven bamboo lid alone, the same width |
| Row 3 | a black stone bowl on a dark wooden tray (Korean dolsot) | a wide, flat iron paella pan with two small handles | a tall clear drinking glass |

## 13. `mortar-stages.png` (2048 x 2048, transparent, 3 columns x 3 rows)

Only the FOOD, a level heap in the shape of a wide ellipse 480 px wide, as it lies in the mortar of picture 12. No mortar. Columns: just put in, half pounded, done.
- **Row 1, Guacamole:** avocado halves, chopped white onion, red chilli rings; half mashed with big lumps; green and creamy with small lumps, onion and chilli still visible.
- **Row 2, Fire-Roasted Salsa:** charred small tomato cubes, charred chopped onion, smashed garlic, red chilli rings; half crushed; a chunky dark red salsa with black flecks.
- **Row 3, Tam Taeng:** cucumber sticks, carrot sticks, tomato slices, short green bean pieces, red chilli rings; bruised and wet; glossy in a light dressing. This one stays in pieces, never a paste.

## 14. `blender-stages.png` (1536 x 1024, transparent, 3 columns x 2 rows, cells of 512 x 512)

Only the FILLING, in the shape of the inside of the glass jug of picture 12 (a little wider at the top, 260 px wide, 330 px high). No jug. Columns: just put in, half blended, smooth.
- **Row 1, Tropical Batido:** pineapple cubes and mango cubes in white milk with ice; half blended, yellow with lumps; smooth, creamy yellow with a little foam on top.
- **Row 2, Watermelon Agua Fresca:** watermelon cubes and round kiwi slices with ice; half blended; clear pink-red juice with tiny black seeds and a little foam on top.

## 15. `rice-stages.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Only the rice, a level ellipse. No pan, no bowl.
- **Row 1, Paella, 470 x 220 px:** saffron-yellow rice with pepper strips, salmon cubes, small tomato cubes and chopped onion. In golden stock; stock half gone; perfect, dry and glossy with a dark golden crust at the edge; burnt edge.
- **Row 2, Bibimbap rice, 360 x 190 px:** plain white rice. Soft and white; pressed flat; golden crackling edge; burnt edge.
- **Row 3, Fried rice, 420 x 220 px, a loose heap:** white rice with pieces of scrambled egg. Pale; half fried; golden and glossy; dark brown.

## 16. `tortilla-stages.png` (2048 x 1024, transparent, 4 columns x 2 rows, cells of 512 x 512)

Columns: raw, half done, perfect, burnt.
- **Row 1, a corn tortilla,** flat, a level ellipse 380 x 230 px: pale; soft; golden with brown spots; black spots.
- **Row 2, a quesadilla,** a tortilla folded to a half moon 400 px wide, filled with corn, small pepper squares and cheddar: pale with firm cheese; cheese softening; golden and crisp with melted cheese at the edge; dark brown.

## 17. `fried-2.png` (2048 x 2048, transparent, 8 columns x 4 rows, like picture 7)

- Columns 1-2: a round craggy onion fritter, onion half-moons in yellow batter
- Columns 3-4: a round zucchini slice in thin batter
- Columns 5-6: a straight peeled sweet potato stick, orange, no skin
- Columns 7-8: a churro: a straight ridged stick of dough, 200 px long (row 1 pale raw dough)

## 18. `fried-3.png` (2048 x 2048, transparent, 8 columns x 4 rows, like picture 7)

- Columns 1-2: a round sweet potato slice in thin, lacy tempura batter
- Columns 3-4: a small broccoli floret in tempura batter, green showing through
- Columns 5-6: a small loose bundle of carrot matchsticks held together by tempura batter
- Columns 7-8: a round peeled apple slice in thick batter

## 19. `basics-2.png` (2048 x 2048, transparent, 3 columns x 3 rows, like picture 10)

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a stack of corn tortillas in a folded cloth | a small basket of golden triangular tortilla chips | a cloth piping bag full of churro dough, star nozzle pointing DOWN |
| Row 2 | a small glass jug of milk | a small steel bowl of ice cubes | a small white pot of melted dark chocolate |
| Row 3 | a small copper pot of smooth yellow custard | a glass bowl of stiff glossy white meringue with a whisk | a small woven basket of cooked sticky rice |

## 20. `plates-2.png` (2048 x 2048, transparent, 4 columns x 4 rows)

The same plate and the same rules as picture 11.

1. **Shakshuka**: a thick red sauce of small tomato cubes, small red and green pepper squares and chopped onion filling the plate, two eggs with whole yolks set in it, parsley ribbons. Garnish: a small parsley sprig.
2. **Carne Asada Tacos**: three open corn tortillas with grilled steak slices, small tomato cubes, chopped white onion and red chilli rings; lime wedges. Garnish: a small coriander sprig.
3. **Guacamole & Chips**: a small dark stone bowl of green guacamole with onion and red chilli showing; golden tortilla chips round it; one lime wedge. Garnish: a small coriander sprig.
4. **Tropical Batido**: two tall glasses of creamy yellow drink; a few mango cubes beside them; one lime wedge. Garnish: a small mint sprig.
5. **Chicken Tacos, Pineapple Salsa**: three open corn tortillas with grilled chicken slices, pineapple cubes, chopped white onion, red chilli rings and chopped coriander. Garnish: a small coriander sprig.
6. **Corn & Cheese Quesadilla**: a golden quesadilla cut into three wedges, melted cheddar, corn and small pepper squares at the cut edges. Garnish: a small coriander sprig.
7. **Fire-Roasted Salsa**: a small dark stone bowl of the done salsa of picture 13; golden tortilla chips round it; one lime wedge. Garnish: a small coriander sprig.
8. **Egg Fried Rice**: a heap of golden fried rice with scrambled egg, small carrot cubes, green pea pod pieces and spring onion rings. Garnish: a pinch of chopped chives.
9. **Steamed Ginger Salmon**: steamed salmon in thick slices, pale coral, side by side, thin ginger sticks and spring onion rings on top, a little clear soy sauce. Garnish: a small coriander sprig.
10. **Pizza Capricciosa**: the perfect pizza of picture 4, row 3, cut into six slices that still lie together. Garnish: one small sprig of basil.
11. **Chicken Parmigiana**: two golden crumbed chicken halves under red tomato sauce and melted golden mozzarella, basil ribbons. Garnish: one small sprig of basil.
12. **Insalata Tricolore**: round tomato slices, round mozzarella slices and avocado slices overlapping in three neat stripes, basil ribbons, oil. Garnish: one small sprig of basil.
13. **Peach Crème Brûlée**: one low round white dish with an even amber sugar crust, a small crack in it; peach slices beside it. Garnish: a small mint sprig.
14. **Cheese Soufflé**: the perfect soufflé of picture 5 in its white dish. Garnish: a small thyme sprig.
15. **Watermelon Agua Fresca**: two tall glasses of clear pink-red drink; round peeled kiwi slices beside them; one lime wedge. Garnish: a small mint sprig.
16. **Fried Zucchini & Tzatziki**: golden battered round zucchini slices; a small white pot of white tzatziki with cucumber sticks in it; lemon wedges. Garnish: a small dill frond.

## 21. `plates-3.png` (2048 x 2048, transparent, 4 columns x 4 rows, the last three cells stay empty)

The same plate and the same rules as picture 11.

1. **Churros & Strawberries**: six golden ridged churros with sugar; strawberry slices; a small white pot of dark chocolate. Garnish: a small mint sprig.
2. **Sweet Potato Fries**: a big pile of crisp orange sweet potato sticks with paprika; a small white pot of mayonnaise; lime wedges. Garnish: a small coriander sprig.
3. **Anticuchos**: three perfect anticucho skewers of picture 8 side by side; chopped white onion; lime wedges. Garnish: a small coriander sprig.
4. **Chicken Burrito Bowl**: on white rice, in separate heaps: grilled chicken slices, avocado slices, thick round slices of corn on the cob, white beans; one lime wedge. Garnish: a small coriander sprig.
5. **Apple Buñuelos**: six golden battered round apple slices, glossy with honey, sugar and pomegranate seeds on them. Garnish: a small mint sprig.
6. **Tam Taeng**: cucumber sticks, carrot sticks, tomato slices, short green bean pieces and red chilli rings in a light glossy dressing; one lime wedge. Garnish: a small coriander sprig.
7. **Mango Sticky Rice**: a neat dome of white sticky rice with white coconut sauce running over it and a few sesame seeds; mango slices in a fan. Garnish: a small mint sprig.
8. **Pineapple Fried Rice**: a heap of golden-yellow fried rice with scrambled egg, pineapple cubes, red chilli rings and chopped basil. Garnish: one small sprig of basil.
9. **Bibimbap**: on white rice with a golden edge, in separate neat heaps like a colour wheel: carrot sticks, dark green chopped spinach, white radish sticks, spring onion rings; one fried egg with a whole yolk in the middle; chilli flakes. No garnish.
10. **Vegetable Tempura**: crisp pale-gold tempura: round sweet potato slices, broccoli florets and small bundles of carrot sticks; a small white pot of soy sauce. No garnish.
11. **Okonomiyaki**: the golden pancake of picture 6, thin crossing lines of dark brown sauce and white mayonnaise on it, spring onion rings. No garnish.
12. **Salmon Paella**: the perfect paella of picture 15 filling the plate: yellow rice, salmon cubes, thin pepper strips, small tomato cubes; lemon wedges. Garnish: a small parsley sprig.
13. **Kiwi Pavlova**: the perfect meringue nest of picture 9 filled with white cream, round peeled kiwi slices and strawberry slices on top. Garnish: a small mint sprig.
