# KnifeCraft visual fixes: 5 new pictures for Codex

**For the developer.** Most of the faults in the new dishes were fixed without new drawings (the pictures were laid flat, set straight and put on the right place). These five really need a picture. Give Codex this file and say:

> Read `docs/planning/VISUAL-FIX-CODEX-PROMPTS-2027-01-01.md` and make all 5 pictures now, in the order given, exactly as written. Generate them with your image tool; do not reply with a plan.

| # | File | What it is for | Size | Background |
|---|---|---|---|---|
| 1 | `mixing-bowl.png` | every dish that is marinated or mixed (Anticuchos, Souvlaki, Tikka, Fajitas, Satay, Okonomiyaki, batters): now a white baking dish | 1536 x 1024 | transparent |
| 2 | `pizza-oven-wide.png` | the pizza oven on a wide screen: its floor is seen too flat, a pizza does not fit on it | 1600 x 900 | full picture |
| 3 | `puff-pastry-lid.png` | the pastry on the Tarte Tatin and in the quiche tin while it bakes | 2048 x 1536 | transparent |
| 4 | `open-roll.png` | the opened roll of the Bánh Mì and the Cheesesteak | 1536 x 1024 | transparent |
| 5 | `plate-chicken-souvlaki.png` | the served Chicken Souvlaki: the player threads chicken AND peppers, the plate shows only chicken | 1536 x 1024 | transparent |

# RULES FOR CODEX

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in a new folder `Visual Fix Assets/` with exactly the file names given.
3. No text, letters, numbers, logos or watermark. No hands, no people, no sparkle stars.
4. **Transparent** means real alpha transparency with clean edges: no white halo, no glow, no shadow on the ground, nothing cut off at the edge of the picture. Never paint a checkerboard.
5. **Style:** rich hand-painted food and kitchen things with real texture, warm light from the upper left, no black outline. The same painter as the pictures named below.
6. **Camera, the most important rule:** a cook looking down at a worktop, from the front and about 40 degrees above. A round thing is a **level, wide oval, about 0.55 to 0.6 times as high as it is wide**. Everything stands straight and level: nothing turned, nothing tilted, nothing seen from straight above, nothing seen from the side.
7. Open these first and match their style and their camera: `public/cook/eq-dish.webp`, `public/cook/eq-hotpot.webp`, `public/cook/eq-tartpan.webp`, `public/cook/room-pizza-tall.webp`.

---

## 1. `mixing-bowl.png` (1536 x 1024, transparent)

One big EMPTY kitchen mixing bowl for marinating meat, centred, as large as fits with 40 px of clear space on every side.

- Cream stoneware, a thick round rim, one thin blue line under the rim outside, a small flat foot it stands on. **No handles, no spout, no lid.**
- Wide and not very deep: about 2.1 times as wide as the whole bowl is high.
- We look INTO it: the opening is a wide level oval, about 0.5 times as high as it is wide, and the smooth round bottom inside is clearly seen, a little darker than the wall, with a soft shine at its left.
- Nothing in it, nothing beside it.

## 2. `pizza-oven-wide.png` (1600 x 900, full picture, no transparency)

The same brick pizza oven as `public/cook/room-pizza-tall.webp`, for a wide screen, seen from CLOSE and from higher up, so that a whole pizza can lie on its floor.

- The mouth of the oven fills the picture: a low, wide brick arch whose inner opening goes from x = 170 to x = 1430, its top at y = 110.
- **The stone floor is large and seen from above:** its back edge at y = 430 (from x = 300 to x = 1300), its front edge at y = 800 (from x = 170 to x = 1430). Pale, warm, slightly floury stone slabs. **The floor is completely empty.**
- At the back left, in the corner behind y = 480 and left of x = 480, two burning logs with a warm fire and a few embers. Their orange light falls over the floor.
- The dark brick vault behind, warm and glowing, no window, no chimney.
- Below y = 800 a brushed steel edge, then a strip of wooden worktop to the bottom of the picture.
- No pizza, no peel, no tools.

## 3. `puff-pastry-lid.png` (2048 x 1536, transparent, 2 columns x 2 rows)

One round sheet of puff pastry, rolled out and laid over a pan, in four stages. **Each cell is 1024 x 768. The sheet is the same level oval in every cell (about 860 px wide and 400 px high, in the middle of its cell); only its colour and its crust change.** Its edge is tucked down a little, all the way round, and it has five short knife cuts in the middle for the steam.

| | Left | Right |
|---|---|---|
| Top | raw: pale cream, soft, a dusting of flour | half baked: puffed up a little, pale gold, thin layers begin to show at the edge |
| Bottom | done: puffed, deep golden and crisp, browner on the bumps, many thin flaky layers at the edge, a little caramel bubbling out at the rim | burnt: dark brown to black on the bumps, still the same shape |

## 4. `open-roll.png` (1536 x 1024, transparent)

One long crusty white roll (a small baguette), cut open along its side and opened like a book, EMPTY, lying on a worktop.

- It lies level from left to right, about 1300 px long.
- The lower half lies in front with its white crumb up; the upper half is hinged behind it and leans back a little, its white crumb turned to us.
- A real bread: golden brown crust with a little flour, soft airy white crumb with small holes, crust seen all round each half.
- No filling, no board, no plate.

## 5. `plate-chicken-souvlaki.png` (1536 x 1024, transparent)

The same served plate as `public/cook/dish/camp-chicken-souvlaki.webp` (open it first: the same white oval plate with its thin blue line, the same camera, the same lemon wedges, parsley and small bowl of yogurt), with ONE change:

- Each of the three skewers carries grilled chicken cubes AND pieces of red and green pepper, in turn: chicken, red pepper, chicken, green pepper, chicken, red pepper, chicken. The pepper pieces are square, a little charred at the edges, and as wide as the chicken.
- The whole plate is in the picture, nothing cut off, about 60 px of clear space on every side.
