# Codex prompts: proper pictures instead of emoji, and the supply pictures (2026-12-26)

Every page, tab, shop section and mini-game was opened and each emoji-like picture on it was written down, with its size. 34 of them already had a richer painting in the game and are swapped now; every dish in a list is its own painting; the "Next step" card shows the real kitchen, knife, board, fridge or person. **These sheets are only what has no proper picture yet.** This file replaces `PRE-SERVICE-CHECK-CODEX-PROMPTS-2026-12-26.md` (its sheets C1 to C7 are Part 2).

**DELIVERED 2026-12-26, all 15 sheets, and in the game** (`scripts/make-proper-icons.py`). Kept for the next time a picture is needed.

**How to use**
- One picture per prompt. Paste the STYLE LOCK of that part first, then the sheet.
- **Part 1 (I sheets):** attach `Kit Assets/k10-icons/style-good.png` first and `Kit Assets/k10-icons/style-bad.png` second. Save in `Kit Assets/k10-icons/`.
- **Part 2 (C sheets):** attach `Kit Assets/k8-precheck-mockup/precheck.png` and `Kit Assets/k0-anchor.png`. Save in `Kit Assets/k9-supplies/`.
- **Order, most visible first:** I1, C1, I2, I4, I3, I5, I6, C2, C3, C4, C5, C6, I7, then I8 and C7 (optional). Approve I1 before the rest; attach the approved sheet to the next prompts too.
- Tell me when a sheet is there. I cut it and put it in the game; the name in brackets is for me, Codex must not write it.

**Reject on sight:** looks like a phone emoji; any letter, number or logo; two items touching; an item cut by the edge; a white or coloured background; sparkles; everything in one colour.

# PART 1: PICTURES INSTEAD OF EMOJI

## STYLE LOCK for Part 1 (paste at the top of every I prompt)

```
STYLE LOCK. The first attached picture (style-good.png) is the style: match it exactly. The second attached picture (style-bad.png) is what we do NOT want: phone emoji.
Draw painted props from a warm, storybook restaurant game. Each item is a real THING with material you can feel: wood with a little grain, brick, enamel, copper, cloth, paper, bread. Soft painted shading with three or four tones per surface, warm light from the top left, one soft highlight. A clean dark-brown outline (#4A2610), about 2.5 percent of the item's size, a little thinner on inner lines. Seen from slightly above, three-quarter view, with real depth.
Colours are warm and natural (honey wood, terracotta, cream, leaf green, tomato red, copper, a little blue), never neon.
NOT an emoji: no flat symbol, no plastic or jelly gloss, no thick white shine, no plain yellow faces, no rainbow colours, no generic clip art.
Every item must still be clear at 32 pixels: one big readable shape, few small details.
NO text, letters, numbers, logos or brands. No sparkles, stars or glints. No faces on objects. People only where the prompt asks for them.
Transparent background (PNG with alpha). No ground shadow, no glow, no haze.
LAYOUT: one sheet, 2048 x 1536, exactly 4 columns x 3 rows, 12 equal cells of 512 x 512. One item in the middle of each cell, about 410 px at its longest side, at least 45 px of empty space on every side. Nothing crosses a cell edge. No grid lines, no captions. Keep the order given: left to right, top to bottom.
```

## I1. Second Floor machines
`i1-machines.png`: the biggest emoji in the game today, 92 px on the Market cards.

```
[STYLE LOCK]
Twelve items, in this order:
1 a chunky espresso machine, copper and cream, two spouts, a cup filling under one
2 a cold drinks dispenser with three round clear tanks of red, yellow and green juice
3 a small stone pizza oven with a rounded brick arch, a pizza glowing inside
4 a flat-top burger grill with two patties and a finished burger at its side
5 a soft-serve ice cream machine, pink and cream, one cone standing under the nozzle
6 a two-basket deep fryer, one basket lifted, full of golden fries
7 a cream cafe cup on a saucer, latte leaf on top, one curl of steam
8 a tall glass of iced orange drink with a paper straw and a slice of orange
9 a small whole pizza on a round wooden board, one slice pulled out
10 a tall burger held by a wooden pick, on a small wooden board
11 a glass sundae dish with three scoops, red sauce and a wafer
12 golden fries in a small steel bucket lined with paper
```
Cells: 1 `machine-coffee`, 2 `machine-drinks`, 3 `machine-pizza`, 4 `machine-burger`, 5 `machine-icecream`, 6 `machine-fries`, 7 `coffee`, 8 `cup-straw`, 9 `pizza`, 10 `burger`, 11 `ice-cream`, 12 `fries`

## I2. Achievements and blacksmith
`i2-achievements.png`: 59 px on the achievement cards.

```
[STYLE LOCK]
Twelve items, in this order:
1 a round brass kitchen timer with three short speed lines behind it (this means FAST)
2 a heart-shaped cookie with glossy red icing and a cream piped edge
3 a red enamel pot with its lid tilted, orange stew inside, one curl of steam
4 a perfectly clean white plate being wiped by a folded blue cloth (this means CLEAN and NEW)
5 a yellow and green kitchen sponge with thick white foam on one corner
6 a wooden wash bowl full of soap foam, three big bubbles above it
7 a brass restaurant doorbell on a small wooden plaque with a red ribbon (this means ATTRACTS GUESTS)
8 a small round conveyor belt loop carrying three plates (this means ENDLESS)
9 a wooden crate of vegetable peelings with a green sprout growing out (this means NO WASTE)
10 an open wooden caddy with a whisk, a ladle, a brush and a cloth inside
11 a chef's knife lying across a grey whetstone (this means SHARPNESS)
12 a knife handle wrapped in brown leather with a small white feather tied to it (this means LIGHT HANDLING)
```
Cells: 1 `lightning`, 2 `heart`, 3 `stew-pot`, 4 `sparkles`, 5 `sponge`, 6 `bubbles`, 7 `magnet`, 8 `infinity`, 9 `recycle`, 10 `toolbox`, 11 `dagger`, 12 `feather`

## I3. Paper, money and the day
`i3-papers-money-day.png`: seen in the Business, Staff, Market and Inventory screens.

```
[STYLE LOCK]
Twelve items, in this order:
1 a long curled paper receipt on a small steel tray, blank lines only
2 a rolled contract tied with a red ribbon and a wax seal, blank
3 a thick brown leather account book with a brass corner and a pencil on top
4 a small wooden pantry shelf with jars, tins and a basket (this means STOCK THE SHELVES)
5 a leather bill folder, open, with a blank gold card in it
6 an open hand putting three green banknotes on a small tray (this means PAYING)
7 a restaurant window with open shutters and a warm yellow sun rising behind it (this means MORNING)
8 a hanging copper kitchen lamp, glowing warm yellow (this means IDEA)
9 a small round wooden sign on a stand, with a plain brass bell drawn on it, no letter
10 a cream paper note pinned to a cork square with a red pin, blank
11 a small wooden signpost with one arrow board pointing right, blank (this means NEXT)
12 a dark bottle of grape juice and a filled glass on a small tray
```
Cells: 1 `receipt`, 2 `scroll`, 3 `ledger`, 4 `file-cabinet`, 5 `credit-card`, 6 `money-flying`, 7 `sunrise`, 8 `bulb`, 9 `info`, 10 `pushpin`, 11 `soon`, 12 `wine`

## I4. People and moods
`i4-people.png`: guests, staff and guest moods; round heads and shoulders exactly like the three people of `style-good.png`.

```
[STYLE LOCK]
Twelve items, in this order:
1 a couple of guests, head and shoulders, close together, one with curly dark hair, one with a grey beard
2 one guest, head and shoulders, with a green scarf
3 a waiter with a black bow tie and apron, holding up a small tray
4 a repair worker with a flat cap and brown overalls, holding a wrench
5 a kind old cook with grey hair in a bun, round glasses and a red apron
6 a server in a cream shirt, waving hello with one hand
7 two hands shaking, one in a white chef's sleeve, one in a brown jacket sleeve
8 a guest at a small table raising one hand to call the waiter
9 a guest with a napkin tucked in, eyes closed, a big happy smile
10 the same guest with the napkin, disappointed, mouth turned down
11 the same guest with the napkin, worried, looking at an empty plate
12 the same guest with the napkin, teeth clenched, one drop of sweat
```
Cells: 1 `two-people`, 2 `one-person`, 3 `waiter`, 4 `mechanic`, 5 `grandma`, 6 `wave`, 7 `handshake`, 8 `hand-up`, 9 `happy`, 10 `frown`, 11 `worried`, 12 `grimace`

## I5. Kitchen goods
`i5-kitchen-goods.png`: sauces, cleaning and table needs in small rows.

```
[STYLE LOCK]
Twelve items, in this order:
1 a deep blue mixing bowl full of red sauce with a wooden spoon standing in it
2 a glass sauce bottle with a cork, orange sauce, a blank cream label
3 a glass preserving jar with a wire clip lid, yellow pickles inside
4 a small glass milk bottle with a blue foil cap, beside a filled glass
5 a small wooden bowl heaped with white salt, a tiny wooden scoop in it
6 one wooden spoon and one steel spoon, crossed
7 a glass jug pouring water into a short glass
8 a paper towel roll standing on a wooden holder
9 a pair of red quilted oven mitts
10 one big clear blue drop of water above a small splash ring (this means WATER)
11 a steel mop bucket with soapy water and a mop leaning in it
12 a small sanitizer spray bottle next to a pack of blank paper test strips
```
Cells: 1 `bowl-spoon`, 2 `bottle`, 3 `jar`, 4 `milk`, 5 `salt`, 6 `spoon`, 7 `pouring`, 8 `paper-roll`, 9 `gloves`, 10 `droplet`, 11 `bucket`, 12 `test-tube`

## I6. Meals of the day and rooms
`i6-meals-rooms.png`: the day plan and the restaurant's rooms.

```
[STYLE LOCK]
Twelve items, in this order:
1 BREAKFAST: two slices of toast with butter and a boiled egg on a plate
2 BRUNCH: a pan with two fried eggs and tomatoes
3 LUNCH: a wooden lunch tray with rice, vegetables and chicken in three parts
4 AFTERNOON TEA: a flowered teapot with a cup and one small cake
5 DINNER: a filled dinner plate with a candle behind it, a fork and a knife
6 a basket with two croissants on a red checked cloth
7 a brass counter bell on a round wooden base
8 the front door of a restaurant, green wood, small window with a warm light, blank hanging sign
9 an orange small car, three-quarter view, parked beside a small striped barrier
10 a kitchen corner being built: brick wall half done, a ladder and a paint bucket
11 a clean white toilet with a small plant beside it
12 a white wash basin with a round mirror and a towel
```
Cells: 1 `toast`, 2 `egg`, 3 `bento`, 4 `teapot`, 5 `plate-cutlery`, 6 `croissant`, 7 `service-bell`, 8 `door`, 9 `car`, 10 `construction`, 11 `toilet`, 12 `restroom`

## I7. Buttons and signs
`i7-signs.png`: simple symbols; make them chunky carved and painted WOOD or enamel pieces, not glossy plastic.

```
[STYLE LOCK]
Twelve items, in this order:
1 a thick green painted wooden arrow pointing up
2 a thick orange painted wooden arrow pointing down
3 a thick golden wooden arrow curving back to the left
4 two thick green wooden arrows chasing each other in a circle
5 a thick golden wooden triangle pointing right
6 two thick golden wooden bars
7 a round red enamel sign with one cream bar across
8 a covered silver dish on a cream plate with a red ribbon around it (this means NOT FOUND YET)
9 a brass magnifying glass with a wooden handle over a tomato
10 a brass magnifying glass with a wooden handle over a small blue fridge door
11 a small retro television with a wooden case and a golden play triangle on its screen (this means WATCH AN AD)
12 a film clapperboard with a wooden frame and orange and cream stripes, blank
```
Cells: 1 `arrow-up`, 2 `arrow-down`, 3 `undo`, 4 `repeat`, 5 `play`, 6 `pause`, 7 `no-entry`, 8 `question-white`, 9 `magnifier-right`, 10 `magnifier-left`, 11 `tv`, 12 `clapper`

## I8. Small extras (last, optional)
`i8-extras.png`: rarely seen or very small.

```
[STYLE LOCK]
Twelve items, in this order:
1 a friendly copper kitchen machine with two dials and a small whisk arm, no face
2 a wooden panel with three round stove knobs, red, yellow and green
3 a small desk globe on a wooden stand with a tiny fork and knife flag
4 an old brown leather camera with a round lens
5 a striped paper cone with paper ribbons flying out
6 a guest walking in with a small suitcase, side view
7 a wide black pan of yellow rice with shrimps and peas
8 a small glass bottle of golden olive oil with a cork, two green olives and a leaf beside it
9 a round steel oven thermometer, blank dial, red needle
10 a pair of round reading glasses lying on an open menu, blank (this means LOOK ONLY)
11 a small map piece with a red marker standing on it
12 a roast chicken leg on a small cream plate with a sprig of parsley
```
Cells: 1 `robot`, 2 `knobs`, 3 `globe`, 4 `camera`, 5 `party-popper`, 6 `walker`, 7 `shallow-pan`, 8 `olive`, 9 `thermometer`, 10 `eyes`, 11 `pin-round`, 12 `drumstick`

# PART 2: SUPPLY PICTURES (Pre-Service Check, Market, Inventory)

## STYLE LOCK for Part 2 (paste at the top of every C prompt)

```
STYLE LOCK. Match the attached mock-up exactly: the bowl, spoon, glass, shakers and napkin box in its list are the style. Cheerful cartoon mobile-game item icons. Every item has a thick, even, dark-brown outline (#4A2610, about 4 percent of the item's size), simple chunky shapes, two or three flat shades per surface, one clean soft highlight at the top left. Light from the top left. Seen from slightly above, three-quarter view.
Clear, different, true colours so that each item is known at 40 pixels: steel is light blue-grey, ceramic is warm cream, glass is pale blue and see-through, wood is honey brown, plastic is bright, paper is kraft brown or cream. Do NOT tint everything bronze or brown.
NOT photo-realistic, no fine texture, no thin lines, no reflections of a room.
NO text, letters, numbers, labels, logos or brands (labels on bottles are blank shapes). No faces. No sparkles, stars or glints. No hands.
Transparent background (PNG with alpha). No ground shadow, no glow, no haze around the items.
LAYOUT: one sheet, 2048 x 1536, exactly 4 columns x 3 rows, 12 equal cells of 512 x 512. One item in the middle of each cell, about 400 px at its longest side, at least 48 px of empty space on every side. Nothing crosses a cell edge. No grid lines, no captions. Keep the order given: left to right, top to bottom.
```

## C1. Tableware (do this one first)
`c1-tableware.png`

```
[STYLE LOCK]
Twelve items, in this order:
1 a large round dinner plate, cream with one blue rim line
2 a smaller side plate, cream with one green rim line
3 a deep soup and pasta bowl, warm cream
4 a small dessert plate, cream with a scalloped edge and one pink rim line
5 a short wide water glass, half full of water
6 a tall slim highball glass, empty
7 a coffee cup on its saucer, cream with an orange band
8 a glass water pitcher with a handle, full of water
9 a pair of salt and pepper shakers, glass with steel caps, one with white salt, one with dark pepper
10 a steel napkin dispenser box with white napkins showing in the front opening
11 a folded cream menu card standing in a small wooden holder, blank
12 a clear food container with a blue snap-on lid
```

## C2. Cutlery and prep
`c2-cutlery-prep.png`

```
[STYLE LOCK]
Twelve items, in this order. The three forks, knives and spoons must be easy to tell apart.
1 a wide steel mixing bowl
2 a square clear storage tub with a green lid
3 a nested set of four measuring cups in four bright colours
4 a flat digital kitchen scale with a blank screen
5 a probe thermometer: a round blank dial on a long thin steel needle
6 a pair of red quilted oven mitts with a cream trim
7 a large dinner fork with four long tines, lying diagonally
8 a smaller, shorter dessert fork with three wide tines and a gold band on the handle, lying diagonally
9 a dinner knife with a rounded blade, all steel, lying diagonally
10 a steak knife with a pointed toothed blade and a wooden handle, lying diagonally
11 a small teaspoon with a narrow oval bowl, lying diagonally
12 a soup spoon with a big round bowl, lying diagonally
```

## C3. Pots and cooking tools
`c3-cooking-tools.png`

```
[STYLE LOCK]
Twelve items, in this order:
1 a tall steel stock pot with two handles and a lid
2 a small saucepan with one long handle and a lid
3 a black fry pan with a wooden handle
4 a wide saute pan with straight sides, one long handle, a small helper handle and a glass lid
5 steel kitchen tongs with red grips, half open
6 a wide steel spatula turner with a wooden handle
7 a deep soup ladle with a hooked handle
8 a balloon whisk with a wooden handle
9 a Y-shaped vegetable peeler with a green handle
10 a four-sided box grater with a black top handle
11 a round fine mesh skimmer with a long handle
12 a flat rectangular sheet pan with a low rim
```

## C4. Takeaway and paper
`c4-takeaway.png`

```
[STYLE LOCK]
Twelve items, in this order:
1 a shiny silver foil food tray with its white card lid leaning beside it
2 a meal tray with three compartments, black, with a clear lid lifted behind it
3 a kraft take-out box with a folded handle top, closed
4 a burger clamshell box, kraft, slightly open and empty
5 a stack of waxed deli wrap paper with a red checked pattern
6 a stack of plain kraft paper sheets, one corner curled
7 a kraft paper bag with two twisted handles
8 a white plastic carry bag with two loop handles and a green stripe
9 a blue cube box of tissues with one tissue pulled up
10 a neat stack of folded cream paper napkins
11 one sealed wet wipe packet, light blue, blank, with zigzag ends
12 a wrapped cutlery kit: a fork, knife and napkin in a clear sleeve
```

## C5. Cleaning
`c5-cleaning.png`

```
[STYLE LOCK]
Twelve items, in this order. The five bottles must differ in shape AND colour. Their labels are blank.
1 a small bundle of toothpicks in clear paper wrap
2 a roll of round orange stickers, two stickers peeling off, blank
3 a rounded dish soap bottle, yellow soap, green cap
4 a slim all-purpose cleaner bottle, blue liquid, white cap
5 a big jug with a side handle, purple liquid, white cap
6 a trigger spray bottle, green liquid, white and red trigger
7 a hand soap bottle with a pump, pink soap
8 a jumbo roll of toilet paper, white with a kraft core
9 a stack of folded paper towels, white with a blue paper band
10 two folded cleaning cloths, one blue, one green
11 a roll of black bin bags, the end hanging loose
12 a yellow mop bucket on small wheels with a wringer and a mop standing in it
```

## C6. Last pieces
`c6-last-pieces.png`

```
[STYLE LOCK]
Only four items this time, in the four cells of the first row. The other eight cells stay empty and transparent.
1 a small lobby broom with a dustpan on a long handle
2 a toilet brush standing in its white caddy
3 a golden shopping cart, seen from the side, exactly like the one on the green button of the mock-up
4 a closed cardboard box with tape on top, exactly like the one beside the words "SERVICE SUPPLIES" in the mock-up
```

## C7. Title plank (optional, sharper than the cut-out)
`c7-title-plank.png`

```
[STYLE LOCK, but ignore its LAYOUT line]
One picture, 2280 x 320, transparent background: the long wooden title plank of the attached mock-up, without its words. A wide dark walnut plank with rounded ends, a thin lighter wood edge and a soft horizontal grain; a sprig of three green leaves over the left end and another over the right end; a white clipboard with three red check marks and three short brown lines standing on the plank just right of the left leaves. The middle of the plank, from the clipboard to the right leaves, is completely empty for the game's own title. No letters.
```
