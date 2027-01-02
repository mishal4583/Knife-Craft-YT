# KnifeCraft more dishes: 20 new pictures (batch 3 and batch 4)

**For the developer.** Batch 1 and 2 (`BETTER-DISHES-CODEX-PROMPTS-2027-01-01.md`) stay exactly as they are; let Codex finish them first. Then give Codex this file and say:

> Read `docs/planning/MORE-DISHES-CODEX-PROMPTS-2027-01-01.md` and make **Batch 3** now, all 11 pictures in the order given, exactly as written. Generate them with your image tool; do not reply with a plan.

Then the same with **Batch 4** (9 pictures). Batch 3 finishes Levels 1 to 30.

| # | File | What | Size | Background |
|---|---|---|---|---|
| **Batch 3** | | | | |
| 22 | `equipment-3.png` | rolling pin, sushi mat, hot plate, hot pot, sealed pot | 2048 x 2048 | transparent |
| 23 | `fold-1.png` | calzone, Wellington, salmon in pastry being wrapped | 2048 x 1536 | transparent |
| 24 | `roll-1.png` | sushi roll, kimbap, onigiri being shaped | 2048 x 1536 | transparent |
| 25 | `baked-2.png` | three oven dishes in four stages | 2048 x 1536 | transparent |
| 26 | `baked-3.png` | three pastry dishes in four stages | 2048 x 1536 | transparent |
| 27 | `warm-stages.png` | crêpe, arepa, oyakodon, naan in four stages | 2048 x 2048 | transparent |
| 28 | `noodle-stages.png` | three noodles and rice cakes in four stages | 2048 x 2048 | transparent |
| 29 | `fried-4.png` | four fried foods in four stages | 2048 x 1024 | transparent |
| 30 | `basics-3.png` | nine kitchen basics | 2048 x 2048 | transparent |
| 31 | `plates-4.png` | 12 finished dishes | 2048 x 1536 | transparent |
| 32 | `plates-5.png` | 12 finished dishes | 2048 x 1536 | transparent |
| **Batch 4** | | | | |
| 33 | `fold-2.png` | parcel, samosa, empanada being folded | 2048 x 1536 | transparent |
| 34 | `fold-3.png` | spring roll, dumpling, enchilada being rolled | 2048 x 1536 | transparent |
| 35 | `baked-4.png` | three oven dishes in four stages | 2048 x 1536 | transparent |
| 36 | `fried-5.png` | four fried foods in four stages | 2048 x 1024 | transparent |
| 37 | `steamed-and-satay.png` | dumplings and satay skewer in four stages | 1536 x 2048 | transparent |
| 38 | `pounded-2.png` | falafel, fish cakes, carrot soup | 2048 x 2048 | transparent |
| 39 | `basics-4.png` | nine kitchen basics | 2048 x 2048 | transparent |
| 40 | `plates-6.png` | 12 finished dishes | 2048 x 1536 | transparent |
| 41 | `plates-7.png` | 12 finished dishes | 2048 x 1536 | transparent |

---

# RULES FOR CODEX

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in `New Dishes Assets/` with exactly the file names given. Do not touch the pictures already there.
3. **No text, letters, numbers, logos or watermark anywhere.** No hands, no people, no sparkle stars.
4. **Transparent** means real alpha transparency with clean edges: no white halo, no glow, no shadow on the ground, nothing cut off. Never paint a checkerboard.
5. In a grid every thing is centred in its own equal cell with at least 30 px of clear space on every side; nothing touches a neighbour or crosses into another cell.
6. **Stages are the SAME object.** Shape, size, angle and position inside the cell stay the same in every stage; only colour, crust and texture change, unless the text says otherwise. The game fades one stage into the next, so anything that moves will jump.
7. **Style:** exactly the pictures of batch 1. Rich hand-painted food and metal with real texture, warm light from the upper left, no black outline.
8. **Camera:** from the front and a little from above, so a round thing is a wide level ellipse. Everything lies **LEVEL: long things run straight from left to right, never tilted or diagonal.**
9. If you have to stop early, stop after a finished picture and say which ones are missing.

**Open these first and match them (all in `New Dishes Assets/`):** `equipment-1.png`, `baked-stages.png`, `egg-stages.png`, `pizza-stages.png`, `fried-1.png`, `basics-1.png`, `plates-1.png`. For the plate also `art-source/bugs-1229b/look-plate.png`.

---

# BATCH 3

## 22. `equipment-3.png` (2048 x 2048, transparent, 3 columns x 3 rows)

The same set as `equipment-1.png`: brushed steel, dark iron, warm wood, a little brass. Everything EMPTY.

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a wooden rolling pin, lying level from left to right | a bamboo sushi rolling mat lying flat, seen from above-front, the slats running from left to right | a black cast-iron hot plate, oval, on a wooden board a little larger than it (for sizzling fajitas) |
| Row 2 | a wide, shallow black iron hot pot with two small handles (Japanese sukiyaki pot) | a round-bellied copper pot with a wide opening and two brass handles (Indian biryani pot), no lid | its copper lid alone, domed, with a small brass knob and a thick rope of pale raw dough stuck along its lower edge |
| Row 3 | a deep wire noodle strainer with a long wooden handle pointing to the FRONT | a sheet of cream baking paper, lying flat, slightly curled at the corners | a pastry brush with a wooden handle, lying level, bristles on the LEFT |

## 23. `fold-1.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Something wrapped in dough, step by step. Columns: the dough lying open; the filling on it; half closed; closed and still RAW (pale). The thing stays centred in its cell.
- **Row 1, Calzone:** a round of pizza dough; on its front half crushed tomato, mozzarella slices, sliced mushrooms and chopped basil; the back half folded halfway over; a closed half-moon 430 px wide, its edge twisted shut.
- **Row 2, Beef Wellington:** a rectangle of raw pastry; on it a dark layer of finely cut mushrooms and a whole browned piece of beef, lying from left to right; one side of the pastry folded over; a closed loaf 430 px wide, its top scored with fine lines.
- **Row 3, Salmon en Croûte:** the same pastry; on it chopped spinach and a whole orange salmon fillet, lying from left to right; one side folded over; a closed parcel 430 px wide, its top scored like fish scales.

## 24. `roll-1.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Only the food, no mat.
- **Row 1, Salmon sushi roll:** a dark green seaweed sheet spread with white rice; the same with a line of salmon slices, cucumber sticks and avocado slices from left to right; rolled up, a closed dark green roll 430 px long; the same roll cut into six pieces standing in a row, their colourful cut sides showing.
- **Row 2, Kimbap:** a seaweed sheet with rice and sesame; the same with lines of brown beef strips, carrot sticks, chopped dark green spinach and cucumber sticks; the closed roll, a little thicker, glossy with oil; cut into six pieces.
- **Row 3, Salmon Onigiri:** a loose heap of white rice; the heap with a hollow of cooked pink salmon cubes in the middle; a neat rice triangle with round corners, 300 px wide; the same triangle with a dark seaweed strip round its foot and a few sesame seeds.

## 25. `baked-2.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Columns: raw, half baked, perfect, burnt.
- **Row 1, Calzone:** the closed half-moon of picture 23. Pale; puffed a little; golden with a few dark blisters; black patches.
- **Row 2, Eggplant Parmigiana:** the oval cream dish of `equipment-1.png`, standing level, filled with overlapping round eggplant slices, tomato sauce of small cubes, mozzarella slices and chopped basil. Cheese white and firm; melting; golden and bubbling; brown-black.
- **Row 3, Garden Quiche:** the round iron tart pan of `equipment-1.png` lined with pastry and filled with egg, round zucchini slices, onion half-moons and basil ribbons. Liquid and pale; half set; golden and set; dark brown.

## 26. `baked-3.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Columns: raw, half baked, perfect, burnt.
- **Row 1, Beef Wellington:** the closed loaf of picture 23. Pale; light gold; deep golden and glossy; dark brown-black.
- **Row 2, Salmon en Croûte:** the closed parcel of picture 23. The same four stages.
- **Row 3, Chicken Pot Pie:** a round white ribbed dish, 420 px wide, with a pastry lid pressed down at the edge and a small cross cut in the middle. Pale; puffed a little; golden, with a little cream bubbling through the cut; dark brown.

## 27. `warm-stages.png` (2048 x 2048, transparent, 4 columns x 4 rows, cells of 512 x 512)

Each lies alone, no pan. Columns: raw, half done, perfect, burnt.
- **Row 1, a crêpe,** a thin flat ellipse 440 x 270 px: wet pale batter; set and pale; golden lace pattern; dark brown.
- **Row 2, a corn arepa,** a thick round cake 260 px wide: pale yellow dough; light crust; golden with brown grill spots; black spots.
- **Row 3, Oyakodon,** an ellipse 420 x 240 px: chicken cubes and onion half-moons in liquid yellow egg; half set; just set, soft and glossy; brown edge and dry.
- **Row 4, Garlic Naan,** a long teardrop of flatbread 440 px wide, lying level: pale dough; puffing up; golden with dark blisters, minced garlic and melted butter; black.

## 28. `noodle-stages.png` (2048 x 2048, transparent, 4 columns x 4 rows, cells of 512 x 512)

Only the food, a loose heap in the shape of a wide ellipse 430 x 230 px. No pan, no bowl.
- **Row 1, egg noodles,** yellow, medium thick: a dry bundle; loosened and pale; glossy golden-brown; dark, burnt ends.
- **Row 2, glass noodles:** dry and white; soft and see-through; glossy, light brown from soy sauce; dark, burnt ends.
- **Row 3, flat rice noodles:** dry and white; soft and white; glossy, orange-brown; dark, burnt ends.
- **Row 4, rice cakes** (Korean: smooth white cylinders 90 px long): plain and white; in a thin red sauce; in a thick shiny red sauce; the sauce dark and dry.

## 29. `fried-4.png` (2048 x 1024, transparent, 8 columns x 4 rows, like `fried-1.png`)

Each food has two columns: two different pieces of it, the same two in all four rows. Row 1 raw, row 2 half fried and pale, row 3 perfect and golden, row 4 burnt.
- Columns 1-2: a potato croquette, a short thick cylinder in breadcrumbs
- Columns 3-4: a samosa, a plump triangle of smooth pastry
- Columns 5-6: a spring roll, a smooth slim cylinder with closed ends
- Columns 7-8: a falafel, a round ball with a rough, green-flecked surface (row 3: brown and crisp)

## 30. `basics-3.png` (2048 x 2048, transparent, 3 columns x 3 rows, like `basics-1.png`)

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | two long soft bread rolls in a cloth, one cut open along its side | a wooden tray with three nests of dry yellow egg noodles | a small stack of dark green seaweed sheets |
| Row 2 | a glass jug of thin pale crêpe batter with a ladle in it | a small stack of round raw pastry discs, dusted with flour | a small stack of square, thin, white spring roll wrappers |
| Row 3 | a small stack of small round dumpling wrappers, dusted with flour | a loose roll of paper-thin raw pastry sheets | a small bowl of shiny orange-red sweet and sour sauce |

## 31. `plates-4.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

**The plate is always the same as in `plates-1.png`:** a white oval plate with a thin blue line in the rim, LEVEL, 460 px wide, centred. No cloth, no shadow under it. Where the text names a small dish or a bowl, it stands ON this plate.

**The food must be exactly what the player has just cut and cooked:** only the foods named, in exactly the cut named (cubes are cubes, sticks are thin sticks). Nothing else. The garnish at the end lies small on top and is the only one. A generous portion, the rim stays clean.

Left to right, top to bottom:

1. **Calzone**: the perfect calzone of picture 25, one end cut open: melted mozzarella, tomato and sliced mushrooms inside. Garnish: one small sprig of basil.
2. **Eggplant Parmigiana**: a square portion in clear layers: round eggplant slices, tomato sauce, melted golden mozzarella. Garnish: one small sprig of basil.
3. **Cheesesteak Sandwich**: one long soft roll cut open, filled with thin browned steak slices, soft onion half-moons and melted white cheese. Garnish: a small parsley sprig.
4. **Chicken Katsu**: one golden crumbed chicken breast half cut into five strips that lie together; a heap of finely shredded raw cabbage; one lemon wedge; a little dark sauce over the chicken. No garnish.
5. **Chicken Yakisoba**: a heap of glossy brown egg noodles with thin chicken strips, carrot sticks and shredded cabbage. Garnish: a pinch of sesame seeds.
6. **Oyakodon**: a wide dark bowl of white rice covered with the perfect soft egg of picture 27, chicken cubes and onion half-moons in it. Garnish: a pinch of chopped chives.
7. **Beef Sukiyaki**: a small black iron pot; in it, each in its own corner, thin beef slices, sliced mushrooms, chopped cabbage and onion half-moons, in a clear brown broth. No garnish.
8. **Salmon Onigiri**: three rice triangles of picture 24 in a row, a little pink salmon showing at the top of one; round cucumber slices. Garnish: a pinch of sesame seeds.
9. **Mushroom Crêpes**: two golden crêpes folded into triangles, creamy sliced mushrooms and small onion cubes coming out at the open side. Garnish: a small thyme sprig.
10. **Potato Croquettes**: a pile of seven golden croquettes, one broken open with creamy white potato inside. Garnish: a small parsley sprig.
11. **Pot-au-Feu**: cubes of tender beef, chunky carrot pieces and potato halves in a clear golden broth, a spoon of mustard at the side. Garnish: a small thyme sprig.
12. **Garden Quiche**: the round golden quiche of picture 25, one wedge cut and pulled out a little; zucchini slices, onion and basil ribbons in it. Garnish: one small sprig of basil.

## 32. `plates-5.png` (2048 x 1536, transparent, 4 columns x 3 rows)

The same plate and the same rules as picture 31.

1. **Beef Wellington**: three thick slices lying side by side: golden pastry ring, a dark thin layer of mushrooms, pink beef in the middle. Garnish: a small thyme sprig.
2. **Vegetable Samosas**: four golden samosas, one broken open: small potato cubes and green pea pod pieces inside. Garnish: a small coriander sprig.
3. **Garlic Naan**: three perfect naan of picture 27 overlapping, glossy with butter, minced garlic on them. Garnish: a small coriander sprig.
4. **Sizzling Chicken Fajitas**: a black oval hot plate with grilled chicken slices, thin strips of red and green pepper and onion rings; two folded corn tortillas beside it. Garnish: a small coriander sprig.
5. **Beef Empanadas**: four golden half-moon pastries with a crimped edge, one cut open: small beef cubes, pepper squares and chopped onion inside. Garnish: a small parsley sprig.
6. **Chicken Enchiladas**: three filled, rolled tortillas side by side under red tomato sauce and melted orange cheddar, chicken strips showing at the ends. Garnish: a small coriander sprig.
7. **Baja Fish Tacos**: three open corn tortillas with golden battered salmon strips, finely shredded cabbage, a little white mayonnaise and chopped coriander; lime wedges. No garnish.
8. **Spring Rolls**: a pile of six golden spring rolls, one cut open: shredded cabbage, carrot sticks and mushroom inside. Garnish: a few spring onion rings.
9. **Sweet & Sour Chicken**: golden chicken cubes, squares of red and green pepper and pineapple cubes, all coated in a shiny orange-red sauce. Garnish: a pinch of sesame seeds.
10. **Steamed Dumplings**: six white pleated dumplings, slightly see-through; a small white pot of soy sauce. Garnish: a few spring onion rings.
11. **Salmon en Papillote**: a parcel of cream baking paper torn open: thick salmon slices, short green asparagus pieces and thin fennel slices inside; one lemon wedge. Garnish: a small thyme sprig.
12. **Potage Crécy**: a white bowl of smooth bright orange carrot soup with a swirl of white cream. Garnish: a small thyme sprig.

---

# BATCH 4

## 33. `fold-2.png` (2048 x 1536, transparent, 4 columns x 3 rows, like picture 23)

- **Row 1, Salmon en Papillote:** a sheet of cream baking paper; on it salmon slices, short asparagus pieces, thin fennel slices and a lemon wedge; one side folded over; a closed half-moon paper parcel, 430 px wide, its edge folded in small pleats.
- **Row 2, Samosa:** a half-round of raw pastry; rolled into an open cone; the cone filled with small potato cubes and green pea pod pieces; closed, a plump triangle 260 px wide, still pale.
- **Row 3, Empanada:** a round raw pastry disc; on it small beef cubes, pepper squares and chopped onion; folded halfway over; a closed half-moon 330 px wide with a crimped edge, still pale.

## 34. `fold-3.png` (2048 x 1536, transparent, 4 columns x 3 rows, like picture 23)

- **Row 1, Spring roll:** a thin square wrapper, one corner pointing to the front; a line of shredded cabbage, carrot sticks and sliced mushroom on it; half rolled, the two sides folded in; a closed slim roll 330 px long, still pale.
- **Row 2, Dumpling:** a small round wrapper; a spoon of filling in the middle (chicken, chopped cabbage, spring onion); folded to a half-moon; closed with neat pleats along the top, 260 px wide, still pale.
- **Row 3, Enchilada:** a corn tortilla lying open; a line of chicken strips with tomato cubes and chopped onion on it; half rolled; rolled up, lying from left to right, 380 px long.

## 35. `baked-4.png` (2048 x 1536, transparent, 4 columns x 3 rows, cells of 512 x 512)

Columns: raw, half baked, perfect, burnt.
- **Row 1, Spanakopita:** a rectangular dark baking tin, standing level, with a pie of many paper-thin pastry sheets, its top scored into squares. Pale; light gold; golden, crisp and flaky; dark brown.
- **Row 2, Chicken Enchiladas:** the oval cream dish of `equipment-1.png`, standing level, with three rolled tortillas under red tomato sauce and orange cheddar slices. Cheese firm; melting; golden and bubbling; brown-black.
- **Row 3, Salmon en Papillote:** the closed paper parcel of picture 33. Flat and cream; slightly puffed; puffed up, the paper golden at the edge; paper dark brown.

## 36. `fried-5.png` (2048 x 1024, transparent, 8 columns x 4 rows, like picture 29)

- Columns 1-2: an empanada, a half-moon of smooth pastry with a crimped edge
- Columns 3-4: a chicken cube in smooth batter, 100 px (for sweet and sour chicken)
- Columns 5-6: a craggy battered chicken piece, larger, 130 px (Korean fried chicken)
- Columns 7-8: a Thai fish cake, a small flat round cake, pink-orange with green bean pieces in it (row 3: golden brown)

## 37. `steamed-and-satay.png` (1536 x 2048, transparent, 2 columns x 4 rows)

Rows: raw, half done, perfect, overdone.
- **Left column, three pleated dumplings** close together in a row, 560 px wide: white and dusty; soft; glossy and slightly see-through; collapsed and sticky.
- **Right column, one satay skewer,** lying level from left to right, 640 px long, the bare end on the RIGHT: thin chicken slices threaded in waves in a yellow spice coat: raw; half grilled; golden with charred edges; burnt.

## 38. `pounded-2.png` (2048 x 2048, transparent, 3 columns x 3 rows)

Columns: just put in, half done, done.
- **Row 1, Falafel mix:** a level heap, a wide ellipse 480 px wide, like `mortar-stages.png`: whole chickpeas, chopped white onion, minced garlic and chopped parsley; half pounded; a coarse pale-green paste.
- **Row 2, Thai fish cake mix:** the same shape: salmon cubes, short green bean pieces, red chilli rings; half pounded; a sticky orange-pink paste with green pieces in it.
- **Row 3, Potage Crécy:** only the FILLING of the blender jug, the same shape as in `blender-stages.png`: soft orange carrot cubes, potato cubes and chopped onion in golden stock; half blended; smooth and bright orange with a little foam on top.

## 39. `basics-4.png` (2048 x 2048, transparent, 3 columns x 3 rows, like picture 30)

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a wooden bowl of pale yellow corn dough | a small bowl of cooked chickpeas | a small bowl of thick light-brown peanut sauce |
| Row 2 | a bundle of dry, flat white rice noodles tied with string | a small bowl of bright green curry paste | a bundle of dry, thin, see-through glass noodles |
| Row 3 | a small bowl of smooth white cylinder rice cakes | a small dark clay bowl of thick, shiny dark-red chilli paste | three dark brown curry blocks on a small wooden dish |

## 40. `plates-6.png` (2048 x 1536, transparent, 4 columns x 3 rows)

The same plate and the same rules as picture 31.

1. **Spanakopita**: two golden squares of flaky pastry, dark green chopped spinach and white feta showing at the sides; one lemon wedge. Garnish: a small dill frond.
2. **Lomo Saltado**: browned steak slices, onion half-moons and tomato slices in a glossy brown sauce, golden potato sticks mixed in. Garnish: a small coriander sprig.
3. **Chicken & Avocado Arepas**: two thick golden corn cakes split open and filled with chicken strips and avocado slices; one lime wedge. Garnish: a small coriander sprig.
4. **Falafel**: seven brown, crisp falafel balls, one broken open and bright green inside, on thin lettuce ribbons; white tahini sauce over them. Garnish: a small parsley sprig.
5. **Chili con Carne**: a dark bowl of thick red chili with small beef cubes, white beans, tomato cubes and red chilli rings. Garnish: a small coriander sprig.
6. **Chicken Satay**: four perfect satay skewers of picture 37 side by side; a small white pot of peanut sauce; round cucumber slices; one lime wedge. No garnish.
7. **Pad Thai**: a heap of orange-brown flat rice noodles with tofu cubes, carrot sticks, pieces of scrambled egg and spring onion rings; one lime wedge. No garnish.
8. **Tom Kha Gai**: a white bowl of creamy white coconut soup with chicken slices, sliced mushrooms and thin ginger slices; one lime wedge. Garnish: a small coriander sprig.
9. **Thai Fish Cakes**: six small flat golden-brown fish cakes with green bean pieces and red chilli rings in them; a small white pot of clear sweet sauce. Garnish: a small coriander sprig.
10. **Massaman Beef Curry**: a dark bowl of rich orange-brown coconut curry with beef cubes, potato halves and onion halves. Garnish: a small coriander sprig.
11. **Thai Green Curry**: a white bowl of pale green coconut curry with chicken slices, eggplant cubes, red chilli rings and chopped basil. Garnish: one small sprig of basil.
12. **Japchae**: a heap of glossy see-through brown noodles with thin beef slices, carrot sticks, dark green chopped spinach and sliced mushrooms. Garnish: a pinch of sesame seeds.

## 41. `plates-7.png` (2048 x 1536, transparent, 4 columns x 3 rows)

The same plate and the same rules as picture 31.

1. **Kimbap**: eight pieces of the kimbap of picture 24 in two rows, cut sides up: beef, carrot, spinach and cucumber in white rice. Garnish: a pinch of sesame seeds.
2. **Tteokbokki**: smooth white rice cakes in thick shiny red sauce with shredded cabbage, round carrot slices and spring onion rings, half a boiled egg on top. No garnish.
3. **Korean Fried Chicken**: a pile of craggy chicken pieces in a sticky dark-red glaze, spring onion rings on them. Garnish: a pinch of sesame seeds.
4. **Kimchi Stew**: a black stone bowl of bubbling red stew with chopped cabbage, white tofu cubes, sliced mushrooms and spring onion rings. No garnish.
5. **Chicken Ramen**: a wide dark bowl of golden broth with yellow noodles; on top, each in its own place, chicken slices, thick round slices of corn on the cob, sliced mushrooms, spring onion rings and half a boiled egg. No garnish.
6. **Salmon Sushi Rolls**: eight pieces of the sushi roll of picture 24 in two rows, cut sides up: salmon, cucumber, avocado; a small white pot of soy sauce. No garnish.
7. **Beef Stroganoff**: beef slices, sliced mushrooms and onion half-moons in a pale creamy sauce on yellow egg noodles. Garnish: a small parsley sprig.
8. **Bánh Mì**: one long crisp roll cut open, filled with grilled chicken slices, carrot sticks, cucumber sticks, chopped coriander and a little white mayonnaise. No garnish.
9. **Japanese Beef Curry**: white rice on one half, thick dark-brown curry with beef cubes, chunky carrot and potato pieces on the other half. No garnish.
10. **Chicken Pot Pie**: the round dish of picture 26, one piece of the golden lid lifted off: creamy chicken cubes, carrot cubes and chopped onion inside. Garnish: a small thyme sprig.
11. **Chicken Biryani**: a heap of white and saffron-yellow rice with browned chicken cubes, golden onion rings and small tomato cubes. Garnish: a small mint sprig.
12. **Salmon en Croûte**: three thick slices lying side by side: golden pastry, a thin layer of dark green spinach, pink salmon in the middle. Garnish: one lemon slice.
