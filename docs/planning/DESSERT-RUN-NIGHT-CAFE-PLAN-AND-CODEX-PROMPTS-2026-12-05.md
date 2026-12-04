# Dessert Run: the night cafe (plan and Codex prompts, 2026-12-05)

**Developer's request (this folder, the YouTube build):** "make the Dessert run exactly like this, make a plan and give codex prompt for the assets. The background should be beautiful and night like this. Also I didnt like the cyan type background colours used in most of the levels so just replace it with the colour in the image." Then: "before building the dessert run give me plan and codex prompt for assets".

**The two mock-ups** (attach BOTH to every Codex prompt below):
- `docs/planning/reference/dessert-run-night-mockup-phone-2026-12-05.png` (portrait, 851 x 1847)
- `docs/planning/reference/dessert-run-night-mockup-wide-2026-12-05.png` (landscape, 1672 x 941)

The rules, the 50 desserts, the seeds and the proofs do NOT change (`dessert-run-qa`, `make-dessert-seeds.mts`). This is a new LOOK and new pictures. No money, ads or Reputation is touched.

## 0. Already done today (no art needed): the sand board

The developer's palette is in the game now: board tile `#F3D9B5`, light edge `#FFF0D5`, shadow tile `#DDBB91`, fine grid line `#CDA77C` (`BOARD_SAND` in `dessertGallery.ts`, drawn by `boardSprite` in `dessertRunDraw.ts`).
- EVERY one of the 50 desserts has a sand board. The sky, mint, lilac, pale-blue and aqua boards are gone (the old tones stay in `RUN_PALETTE` only because the dessert pictures and a few waiter colours still read them).
- A BOARD waiter (the one that opens the sand) wears the sand shade that is furthest from that dessert's own colours (four shades: `sand1..sand4`) and carries the plate's fine grid on its lane tile and its "waiting" tag, so it is told apart by pattern as well as colour (a cream or tan dessert such as pie or sachertorte has no clear colour gap to sand).
- A number written on a light tile is dark brown with a light outline (`numberInk`), white on a dark one.
- `dessert-run-qa` B2/B3 changed with the rule (the board is drawn by `boardSprite`; a board waiter's colour gap is 17, it was 30 when the board was cyan), and new checks guard the palette, the grid and "no cyan board". `tools/e2e/dessertrun.mjs` D1-D11 pass.
- The plate PICTURE (`plate.webp`) still has its own pale well behind the cubes; the new plate picture (section 4, picture 3) paints that well in the same sand, so nothing pale-blue is left.

## 1. What differs today (measured on screenshots of Level 18 / 54 / 91 at 390 x 844 and Level 18 at 1672 x 941)

What is ALREADY close and is kept (same pictures, nothing to paint): the four guests (granny, boy in the green cap, bearded man, redhead; `guests.webp`, 3 moods), the blue-and-gold tablecloth tables (`table.webp`), the ivy, lanterns and pink flowers, the cream header pill with the dessert name and chevron, the round buttons' positions in landscape.

| | Today | Target (the mock-ups) |
|---|---|---|
| Scene | A warm day-to-evening cafe: honey wood wall, lanterns, ivy at the sides | A warm NIGHT cafe: a cream marble ARCH with two marble columns and blue-and-gold tile panels, glowing wall lanterns, ivy and pink flowers over the top, candy jars and a flower vase on a marble ledge, a honey wooden floor; landscape adds shelves of cake cloches and a night window with a moon and a curtain |
| The plate | A round blue-ringed plate, pale well | A round GOLD-framed plate: gold rim, a deep-blue tile ring with gold laurel leaves, a fleur-de-lis crest at top and bottom, a SAND well with the fine grid (done in code) |
| The board | Cyan, mint, sky or lilac tiles (done: SAND now) | Sand tiles `#F3D9B5` with the grid `#CDA77C` (done) |
| The middle | A wooden post and a small trolley | A golden CHAIR with the lit waiter standing in front of the aisle |
| Tables | Cloth tables, plain plates | The same tables with a richer blue-and-gold cloth and a small pink flower in a vase between the two plates |
| Lower panel | A dark wooden board with a plain rail | A big GOLD-FRAMED panel, a chef-hat crest at the top middle, curled flourishes, a dark brown inside split in two: the spots on top and the lane grid below |
| The five spots | Five brown dishes | Five gold RINGS with a glow; the middle one lit with the waiter standing on it; small teal numbered badges ("0", "1") on the ring edge |
| Lane tiles | Dark and cream pills, small waiter, white number | Bright glossy PILLS (pink, orange, teal, yellow), a waiter CARRYING a dessert on a tray on the left, a big white number on the right (dark on yellow) |
| Under each column | A plain "+17" | A dark pill with a gold rim, a star and "+20" |
| Round buttons | Back, x2, i, pause on the top bar | Portrait: x2, i and pause as a ROW below the panel; the back button stays top left (round, brown). Landscape: x2, i, pause top right |
| Header | Cream pill, cake emoji | Cream pill with a painted cupcake picture and a chevron; "62/568" in red |
| Corners | Empty floor under the panel | Cake stands, a glass cloche and flowers in the bottom corners |

## 2. The code plan, in order (each step ends with its tests)

1. **Assets script.** `scripts/make-dessert-night-assets.py` reads `Dessert Night Assets/*.png` (local, gitignored) and writes WebP into `public/business/dessertrun/` (the folder the game already loads). New names in `dessertRunArt.ts`; every piece stays OPTIONAL (the plain-shape drawing stays until a picture has loaded). Budget: all new pictures under 1.6 MB.
2. **The room.** `dessertRunDraw.ts` / `dessertRunWide.ts`: draw `night-bg-tall` (9:16 stage) or `night-bg-wide` (landscape) instead of `backdrop`. The old backdrop stays as the fallback.
3. **The plate.** `plate-night` replaces `plate`; the plate's centre, `PLATE.r` and `WELL_R` stay (the well is the same 0.77 of the picture's radius, so the cubes, the guests and every proof are untouched).
4. **The middle.** `stand-chair` (the golden chair) replaces `cart` at `CART`; the lit waiter is still drawn by the game.
5. **Tables and place settings.** `table-night` and `guest-plate-night` replace the two old pictures (same boxes: 480 x 240 and 256 x 128 at the same aspect).
6. **The lower panel.** `panel-tall` / `panel-wide` replace `counter` and the wood rails. The five spots become `ring-spot` / `ring-spot-lit`; the numbers on them become `spot-badge` + a code-drawn number. The lane tiles keep their code-drawn colour (so a lane still takes the waiter's colour) with `lane-gloss` laid over; the waiter in each tile is a new "carrying" crop (picture 12). The "+N" under a column becomes `star-pill` with the star and the number drawn by the game.
7. **The HUD.** Header: `header-pill` (+ `header-cupcake`); buttons: `btn-round-brown` (back) and `btn-round-cream` (x2, i, pause) with the symbol drawn in code. Portrait: buttons as a row under the panel at y 89-93 %. Landscape: top right. These are DOM pieces in `DessertRunGame.tsx`; the 48 px touch rule stays.
8. **Corners and life.** `corner-props-left` and `corner-props-right` (portrait corners and the landscape floor corners). The spot glow and the lantern glow breathe softly in code (still when Reduced motion is on).
9. **Tests.** `dessert-run-qa` (must pass, art guards updated for the new names), `tools/e2e/dessertrun.mjs` D1-D11 (D1's boxes and D6's five phone sizes will move), `aspectgames.mjs`, `aspect.mjs`, `contrast.mjs` (add Dessert Run: the title, the numbers on the bright pills, the "+20" pills and the "Tap me" hint on the new art), the preflight size budget, and a screenshot at 390 x 844 and 1672 x 941 compared to both mock-ups.
10. **Docs.** REFERENCE (Dessert Run: the night cafe), a HANDOFF line, the store screenshots re-taken. The old day pictures that nothing uses are removed (`unused-assets-qa`).
11. **The Playgama folder** (`D:\WORKS\GAMES\Knife Craft`) is NOT touched.

Risks, said now: (a) the pictures are big and busy, so the HUD text always sits on a dark plate or a pill, never straight on the art; (b) the new waiter picture must keep the SAME sheet layout as today's (picture 12 says how), or the running and waiting frames break; (c) a night scene is darker than today's, so the number colours are checked by `contrast.mjs`; (d) the board's sand must still read against the new sand well: the plate's well is painted the same `#F3D9B5`, the cubes' light edge `#FFF0D5` and grid `#CDA77C` give the tiles; (e) `plate-night` must keep its well exactly where the code clips (radius 0.77 of the picture's half-width), measured on the finished picture before the code step.

## 3. Layout, as fractions of the mock-ups (what the code is built to)

**Portrait (851 x 1847, the phone mock-up; the game's stage is 540 x 960):**
- Back button x 4-14 %, y 2-7 %. Header pill x 17-83 %, y 2-7 %.
- Arch and plate: the plate's middle x 50 %, y 21 %; the gold rim is 62 % of the width. The arch (cream marble, two columns) runs y 8-36 %, tile panels top left and top right, lanterns at x 11 % and 89 %, y 12-20 %.
- Candy jars x 7-23 %, y 26-34 %; flower vase x 77-94 %, y 27-33 %; the marble ledge y 33-37 %.
- Guests y 34-43 %, tables y 40-47 % (left table x 3-41 %, right table x 59-97 %); the golden chair x 44-56 %, y 35-47 %, the lit waiter on it.
- The panel x 2-98 %, y 46-86 %: the chef-hat crest y 46-49 %; the spots band y 51-61 % (rings at x 15.5 %, 32.5 %, 49.5 %, 67 %, 84 %; the badges at the 3rd and 4th rings' lower right); the lane grid y 63-81 % (three columns of three tiles); the star pills y 81-84 %.
- Round buttons y 89-93 %, x 35 %, 50 %, 65 %.
- Bottom corner props: left x 0-19 %, y 86-100 %; right x 75-100 %, y 86-100 %.

**Landscape (1672 x 941):**
- Back x 2-7 %, y 2-12 %. Header pill x 9-42 %, y 1-11 %. Buttons x 80-97 %, y 2-11 %.
- The plate's middle x 27 %, y 45 %; its gold rim is 35 % of the width (63 % of the height). The arch fills x 8-48 %, y 12-75 %; lanterns at x 5 % and 46 %.
- Guests and tables x 3-52 %, y 70-92 %, the golden chair x 24-30 %, y 72-92 %.
- Shelves of cake cloches top, x 52-80 %, y 0-18 %; the night window with a moon and a curtain x 87-98 %, y 12-40 %.
- The panel x 49-95 %, y 18-84 %: crest y 15-20 %; spots y 30-41 %; lane grid y 46-75 %; star pills y 76-81 %.
- Floor corner props bottom left (flowers) and bottom right (cakes).
- Keep the middle of the picture behind the plate and the right half behind the panel CALM: the game draws its panel over it.

## 4. The pictures Codex must make (18)

Name the files EXACTLY as listed (the script looks for them). Transparent PNG unless "opaque". Everything is art only: **no text, letters, numbers, logos or watermarks anywhere** (the game draws every word and every number). Output them in this order (most visible first).

### The shared style block (paste before EVERY prompt)
```
Match the two attached mock-ups of "Dessert Run" exactly in style: a rich, glossy, hand-painted mobile-game look, warm golden lamp light in a cosy night cafe,
thick soft outlines, glossy highlights, gold and copper rims, cream marble, painted wood, blue-and-gold Portuguese tile pattern. Friendly and cosy, family-safe,
original: no brand, no film or game character, no real person, nothing scary. NO text, letters, numbers, logos or watermarks inside any picture. Crisp clean
edges on every transparent picture: no blur halo, no baked drop shadow, no background colour leaking into the edge. Keep the exact size I give and keep the
important subject away from the edges.
```

### 1. `night-bg-tall.png`: 1080 x 1920, OPAQUE (portrait room)
```
The cafe wall and floor behind everything in the PHONE mock-up, WITHOUT the plate, WITHOUT any people, tables, panel, buttons or interface.
Top: a tall cream marble ARCH (rounded top, soft gold inner rim) with a marble column on each side, a blue-and-gold tile panel in the upper left and upper right
corners, glowing brass wall lanterns at the left and right of the arch, ivy with pink flowers hanging over the top edge and down both sides.
Behind where the plate will go (a circle about 62 % of the width, centred 50 % across and 21 % down) the wall is calm cream marble with a faint warm glow.
A marble ledge across at 33-37 % height with two glass candy jars full of coloured sweets at the left and a pink flower vase at the right, a tiny shelf of
dessert jars at the far right edge. Below the ledge: a warm honey wooden plank floor that stays calm and fairly dark and plain from 48 % down to 100 % (the game
draws a panel over it). Bottom corners are left empty (props are separate pictures). Warm night mood: golden lamp light, soft glow, a little bokeh.
```

### 2. `night-bg-wide.png`: 1920 x 1080, OPAQUE (landscape room)
```
The same cafe as the picture before, as the LANDSCAPE mock-up shows it, WITHOUT the plate, people, tables, panel or interface.
Left half: the cream marble arch with two columns and blue-and-gold tile panels, glowing lanterns at x 5 % and 46 %, ivy and pink flowers over the top and the left
edge, candy jars and a flower vase on a marble ledge at the bottom of the arch. Behind the plate position (a circle about 63 % of the height, centred 27 % across,
45 % down) keep the wall calm and cream.
Right half: calm honey wood wall (the game draws a big panel over x 49-95 %, y 18-84 %), at the top a golden shelf with glass cake cloches and desserts (x 52-80 %),
and at the right edge a night window with a moon, an arched frame, a deep pink curtain and a lantern (x 87-98 %).
A honey wooden floor with a low dark skirting along the bottom. Bottom corners empty. Warm night mood.
```

### 3. `plate-night.png`: 1400 x 1400, transparent outside the plate (the round plate)
```
The round plate in the middle of both mock-ups, seen straight on, a perfect circle filling the picture to a 4 % margin. From the outside in: a thin gold rim with
tiny jewel dots; a deep-blue tile ring with gold laurel leaves and gold dots; a thin gold inner rim; a fleur-de-lis crest in gold at the very top and another at the very
bottom (both sit on the blue ring); then the WELL: a perfectly flat, plain SAND colour #F3D9B5, NO grid, NO pattern, NO shading, NO picture (the game draws the tiles and the
dessert on it). The well's radius is exactly 77 % of the picture's half-width (a 1078 px circle across), concentric with the plate. A soft glossy highlight on the gold rim only.
```

### 4. `stand-chair.png`: 384 x 512, transparent (the golden chair)
```
The golden chair in the middle of the mock-ups, seen from the front: a tall rounded arched back with gold filigree, a deep-cream cushion, carved gold legs with
curled feet, a small round gold step where a waiter stands. EMPTY (no person). A soft warm glow behind the back.
```

### 5. `table-night.png`: 960 x 480, transparent (one table for two)
```
One cafe table for two seen from the front, exactly the size and angle of the tables in the mock-ups: a white cloth with a deep-blue scalloped border covered in gold
fleur-de-lis and dots, wooden carved legs, a little pink-flower vase in the middle. NO plates and NO guests (they are separate pictures). The cloth hangs to 70 % of the
picture's height, the legs below. Keep the top edge of the table straight so guests can sit behind it.
```

### 6. `guest-plate-night.png`: 512 x 256, transparent
```
One empty round dinner plate seen from slightly above, white with a deep-blue tile ring and a gold rim, matching the plates on the tables in the mock-ups. Centred.
```

### 7. `panel-tall.png`: 1080 x 1150, transparent outside the frame (portrait lower panel)
```
The big gold-framed lower panel in the PHONE mock-up: a thick glossy gold frame with curled flourishes at the top left and top right, a small cream CHEF HAT crest in a
gold shield at the top middle, a rounded bottom. The inside is a deep warm brown, split in two by a thin gold divider with a small gold diamond at each end: the top part
(about 28 % of the height) is the spots band, the bottom part (about 72 %) the lane grid. Both insides are plain dark brown with a very soft lighter glow, NO rings,
NO tiles, NO people, NO numbers. Small gold feet at the two bottom corners.
```

### 8. `panel-wide.png`: 1500 x 1250, transparent outside the frame (landscape lower panel)
```
The same gold-framed panel as the landscape mock-up shows it (x 49-95 %, y 18-84 %): the same frame, the chef-hat crest at the top middle, the divider, the plain dark
brown inside, split with the top part about 33 % of the height. NO rings, NO tiles, NO people, NO numbers.
```

### 9. `ring-spot.png`: 384 x 288, transparent (an empty waiting spot)
```
One empty gold RING seen from slightly above, as the five rings in the mock-ups: a thick polished gold ring with a fine engraved line, a darker warm brown disc inside
with a soft orange glow, a small reflection on the front edge. Centred.
```

### 10. `ring-spot-lit.png`: 384 x 288, transparent (the lit spot)
```
The same ring, lit: the inside glows warm gold-yellow, a bright rim light, a few small sparkles around it, a low round gold stand in the middle where a waiter stands (EMPTY,
no person). Same size and position as the empty ring.
```

### 11. `spot-badge.png` and `star-pill.png`
```
`spot-badge.png` 160 x 160: a small round teal badge with a cream rim and a gold outer ring, glossy, completely EMPTY (the game draws the number).
`star-pill.png` 480 x 150: a horizontal dark-brown pill with a thin gold rim and a soft inner glow, rounded ends, EMPTY (the game draws the star and "+20" in it).
```

### 12. `waiter-night-stand.png` and `waiter-night-run.png`: the waiter sheets
```
The waiter in the mock-ups: a young man with neat dark-brown hair, a white shirt with rolled sleeves, a grey waistcoat, a dark apron, a gold tie, friendly face. The SAME
character in every frame; his waistcoat and apron are WHITE-GREY and neutral (the game tints them to the lane's colour, so keep them as flat light grey with soft shading,
no colour). Flat transparent background.
`waiter-night-stand.png` 768 x 192: FOUR frames in a row, each 192 x 192 (frame 1 stands front-facing, hands by his sides, frame 2 the same with a small blink, frame 3 the
same with a small smile, frame 4 holds an EMPTY silver tray at the chest). Feet at 90 % of the frame's height, his head about 28 % of the frame.
`waiter-night-run.png` 768 x 384: TWO rows of four 192 x 192 frames. Row 1: he walks to the right with the tray empty (four steps of a walk cycle). Row 2: the same walk,
carrying a small dessert (a little iced cake with a cherry) on the tray at chest height. Feet at the same 90 % line in every frame. Keep the hat, hair and tie in
their natural colours; only the waistcoat and apron are neutral.
```

### 13. `lane-gloss.png`: 720 x 140, transparent (the shine on a lane tile)
```
A horizontal glossy overlay for a rounded pill: white, mostly transparent; a soft bright band along the top 35 % fading downward, a thin bright edge line along the top, a
faint darker rim along the bottom 12 %. NO colour (the game puts it over any colour). Rounded corners 30 px radius, edge to edge.
```

### 14. `header-pill.png` and `header-cupcake.png`
```
`header-pill.png` 1100 x 200: the cream rounded header pill at the top of the mock-ups: cream paper, a thin gold rim and a soft shadow-free edge, a small round gold
chevron button at the right end, EMPTY (the game draws the words). The left end has room for an icon.
`header-cupcake.png` 192 x 192: a cupcake with pink frosting and a cherry, glossy, matching the header icon in the mock-up, on a transparent background.
```

### 15. `btn-round-brown.png` and `btn-round-cream.png`
```
`btn-round-brown.png` 256 x 256: a round dark-brown button with a gold rim and a soft inner shine, EMPTY (the back arrow is drawn by the game).
`btn-round-cream.png` 256 x 256: a round cream button with a thick gold rim and a soft inner shine, EMPTY (the x2, i and pause are drawn by the game).
```

### 16. `corner-props-left.png`: 640 x 640, transparent
```
The bottom-left corner of the PHONE mock-up: a glass cloche on a gold stand over a berry cream cake, a few pink flowers with green leaves in front. Sits in the bottom left
corner of the picture, everything else empty.
```

### 17. `corner-props-right.png`: 640 x 640, transparent
```
The bottom-right corner of the mock-up: two cake stands with cupcakes topped with cream and berries, a pink-flower sprig. Sits in the bottom right corner of the picture.
```

### 18. `night-window-wide.png`: 512 x 720, transparent
```
Optional extra for the landscape picture: the arched night window at the right of the landscape mock-up: a dark-blue sky with a pale moon and a few stars, a gold arched
frame, a deep-pink curtain tied at the side, one small glowing lantern in front. (If picture 2 already holds it, skip this one and tell me.)
```

**Checklist for Codex:** 2 backgrounds + plate + chair + table + guest plate + 2 panels + 2 spot pictures + badge + star pill + 2 waiter sheets + lane gloss + header pill + cupcake + 2 buttons + 2 corner props (+ the optional window) = **18 pictures**. The guests (`guests.webp`), the dessert pictures and the sparkle are NOT remade.

## 5. After the pictures exist (for me)

Put the PNGs in `Dessert Night Assets/`, run `scripts/make-dessert-night-assets.py`, measure the plate's well on `plate-night.png` and the panel's inside boxes on both panel pictures, then do steps 2-10 of section 2. Ask the developer to look at the first screenshot against the mock-ups before the HUD pass.
