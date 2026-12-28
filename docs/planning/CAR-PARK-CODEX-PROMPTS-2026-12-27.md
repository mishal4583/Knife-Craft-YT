# KnifeCraft Car Park: new vehicles and streets (8 pictures)

**For the developer.** Give Codex this whole file and say:

> Read `docs/planning/CAR-PARK-CODEX-PROMPTS-2026-12-27.md` and make all eight pictures now, in the order given, exactly as written. Generate them with your image tool; do not reply with a plan.

They are in order of importance: if Codex runs out, the first six are enough. When they are in `Car Park Assets/v2/`, say "assets are generated".

| # | File | What | Size |
|---|---|---|---|
| 1 | `cars.png` | 8 different cars | 2048 x 2048 |
| 2 | `vans.png` | 8 different vans and small trucks | 2048 x 2048 |
| 3 | `big.png` | 8 buses, lorries, a fire engine | 2048 x 2048 |
| 4 | `bikes.png` | 7 scooters, motorbikes and bikes | 2048 x 2048 |
| 5 | `street-wide.png` | the street, landscape | 2560 x 1440 |
| 6 | `street-tall.png` | the street, portrait | 1440 x 2560 |
| 7 | `extras.png` | crane hook, horn, golden heart and more | 2048 x 2048 |
| 8 | `cars-more.png` | 8 more cars (optional) | 2048 x 2048 |

---

# RULES FOR CODEX

1. Create the pictures now. Do not change code or any other project file.
2. Save as PNG in a new folder `Car Park Assets/v2/` with exactly the file names given. Do not overwrite or delete anything in `Car Park Assets/`.
3. **Style:** open `Cook Assets/painted/basics.png` and `Cook Assets/painted/cookware-1.png` first and match them: richly painted, warm, storybook-realistic game art with real materials (painted metal, glass, rubber, wood, canvas) and fine detail. Friendly rounded shapes, full strong colours. NOT flat cartoon: no thick outlines, no cel shading, no plastic toy shine. NOT a photograph.
4. **No text, letters, numbers, logos, brands, licence plate characters or watermark anywhere.** Number plates stay blank. A sign may show only a small painted picture.
5. If you have to stop early, stop after a finished picture and say which ones are missing.

## Rules for every vehicle (pictures 1, 2, 3, 4, 8)

6. **Seen from exactly straight above**, like a map: only roof, bonnet, load. No side doors, no perspective, no tilt. The game turns each picture to drive in four directions, so any tilt looks wrong.
7. **The FRONT points UP** in every piece. Cream headlights at the top end, the windscreen near the top, red tail lights at the bottom end. It must be clear at once which end is the front.
8. **Even light from straight above.** No shadow on the ground, no shadow to one side, no glow round it: the game draws its own shadow.
9. **Keep the front quarter calm** (bonnet or cab roof in one plain colour, no light bar or sign there): the game puts a white arrow on it. (Not for the bikes of picture 4: there the arrow goes elsewhere.)
10. **Each one its own body shape.** Never the same vehicle recoloured or stretched. They must be told apart at thumbnail size (45 pixels wide) by outline, colour and roof.
11. Real alpha transparency. Never paint a checkerboard. If you cannot make transparency, use one flat pure magenta (#FF00FF) background.
12. The grids are exact: one vehicle in the middle of each cell, perfectly upright, wide clear space, nothing touching.

---

## 1. `cars.png`, 2048 x 2048, transparent

**4 columns by 2 rows** (each cell 512 wide, 1024 high). Every car about **430 wide and 900 high**.

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Row 1 | a yellow taxi: black-and-white checker band along both roof edges, a small blank roof sign behind the middle | a short round city car in mint green with a cream folding canvas roof | a long blue family estate car, roof rack behind the front seats with two suitcases and a rolled blanket | a red open convertible: cream leather seats, steering wheel and folded roof seen from above, nobody inside |
| Row 2 | an olive green off-road jeep: square body, spare wheel on the back, black roof bars | an orange pickup, its open wooden bed full of crates of tomatoes, lettuce and carrots | an elegant silver saloon with a dark glass sunroof | a smooth white electric car with one long dark glass roof |

## 2. `vans.png`, 2048 x 2048, transparent

**4 columns by 2 rows** (each cell 512 wide, 1024 high). Every van about **320 wide and 960 high** (three times as long as wide).

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Row 1 | a cream bakery van, on its rear roof a big painted loaf of bread | a pink and white ice cream van, a large model ice cream cone lying on the rear roof, a striped awning edge | a white ambulance with broad green and yellow check bands, a blue light bar behind the cab, a small green heart on the rear roof (NO red cross) | a teal food truck: roof hatch, a round chimney, a red-and-white striped awning folded along one side |
| Row 2 | a cream and orange camper van with a pop-up roof, a surfboard and a rolled awning on top | a small green farm truck, its open wooden bed full of cabbages, pumpkins and sacks | a lilac flower van, its open back full of tulips, roses and sunflowers | a light grey builder's van with two wooden ladders and copper pipes on the roof rack |

## 3. `big.png`, 2048 x 2048, transparent

**4 columns by 2 rows** (each cell 512 wide, 1024 high). Every one about **245 wide and 980 high** (four times as long as wide).

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Row 1 | a red city bus: two roof hatches, an air-conditioning box, a cream stripe along the roof | a golden yellow school bus with a long bonnet, black stripes, a white roof hatch | an open-top tour bus in deep blue: rows of red seats seen from above, nobody inside | a red fire engine: a long silver ladder along the roof, hose reels, a blue light bar behind the cab |
| Row 2 | a removal lorry: orange cab, a long cream box body with a small painted armchair on its roof | a milk tanker: light blue cab, a long shining steel tank with three round lids and a walkway | a hay lorry: dark green cab, a long open bed stacked with golden hay bales tied with rope | a long black limousine with a row of dark glass roof windows and thin chrome lines |

## 4. `bikes.png`, 2048 x 2048, transparent

**4 columns by 2 rows** (each cell 512 wide, 1024 high; **the last cell stays empty**). Every one stands in the middle of its cell, about **400 wide and 440 high** (nearly square), rider included.

All riders are adults in a big round helmet, seen from straight above: helmet, shoulders, hands on the handlebar. The front wheel and headlight point UP.

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Row 1 | a pizza scooter in red and white, a big square red box behind the rider with a small painted pizza slice, white helmet | a cream and sky-blue moped, rider with a yellow helmet and a brown rucksack | a powerful black and chrome motorbike, rider in a brown leather jacket and red helmet | a dark green touring motorbike with two wide side cases, rider with an orange helmet |
| Row 2 | a yellow quad bike with four fat tyres, rider with a blue helmet | a cargo bike with a wide wooden box in FRONT full of bread and vegetables, rider with a green helmet | an ice cream tricycle with a wide white-and-pink cool box in FRONT, rider with a straw hat | EMPTY |

## 5. `street-wide.png`, 2560 x 1440, not transparent

An empty open car park in a street, seen from **exactly straight above** like a game board. Late afternoon, soft warm light.

**The one rule: a vehicle must be able to drive straight off EVERY side of the picture.** So all four sides are open road in the middle of the side. No wall, building, hedge, fence, kerb, tree, lamp, barrier or parked vehicle along any side.

- **The middle** (from 14 % to 86 % of the width, 10 % to 90 % of the height): clean warm grey asphalt, a little lighter than the road, fine grain, very soft worn patches. **Completely empty: no lines, bays, arrows, vehicles, people or leaves.** Not brown.
- **Round it** a slightly darker road running along all four sides to the picture's edge, with a soft dashed cream lane line and one pale zebra crossing in the middle of the left and of the right side.
- **Scenery only in the four corners, each no bigger than 13 % of the width and 20 % of the height:** top left a corner of a café terrace (cobbles, a green-and-cream striped parasol, one round table with coffee cups, flower pots); top right a small round flower bed with a street lamp; bottom left a corner of park with a tree crown and a bench; bottom right a corner of pavement with a bicycle stand and flower boxes.
- Calm and slightly soft, so that colourful vehicles stand out on it.

## 6. `street-tall.png`, 1440 x 2560, not transparent

The SAME place, colours, light and rule as picture 5, for an upright phone.

- The empty asphalt middle: from 8 % to 92 % of the width, 14 % to 86 % of the height.
- The road round it with the dashed cream lane line; a zebra crossing in the middle of the top and of the bottom side.
- The same four corners, each no bigger than 24 % of the width and 13 % of the height.

## 7. `extras.png`, 2048 x 2048, transparent

**Exact 3 x 3 grid**, each piece centred in its cell and filling about 75 % of it, wide clear space.

| | Left | Middle | Right |
|---|---|---|---|
| Row 1 | a crane hook seen from straight above: a yellow-and-black round pulley block with four short straps spread to four sides | a friendly orange tow truck in three-quarter view from the front, its crane arm up, a yellow light on the cab | a red and brass bulb horn in a round cream speech bubble, three short curved sound lines beside it |
| Row 2 | a glossy golden heart with a small shield shape inside | a glossy red heart, same size and shape | the same heart empty: pale grey stone |
| Row 3 | a soft cloud of light grey-brown road dust | a round iron drain cover seen from straight above, simple pattern | three fallen autumn leaves seen from straight above |

No sparkles and no stars on any of them.

## 8. `cars-more.png`, 2048 x 2048, transparent (optional)

The same grid and size as picture 1.

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Row 1 | a dark blue and white police car, blue light bar in the middle of the roof | a 1950s classic car in turquoise and cream with tail fins and much chrome | an orange beach buggy: open roll bars, two seats, fat tyres | a low purple sports car with two broad cream stripes |
| Row 2 | a wedding car in ivory with a white ribbon in a V on the bonnet and a flower garland on the back | a brown vintage car with round wings, a spare wheel and a leather trunk on the back | a pink hatchback with two bicycles lying on its roof rack | a small white golf cart with a cream roof and two golf bags on the back |
