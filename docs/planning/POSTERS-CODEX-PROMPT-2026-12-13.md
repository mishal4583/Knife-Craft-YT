# Codex prompt: Poster art (attach the TWO reference pictures: the "coach overlay" and the "event poster")

Plan: `POSTERS-PLAN-2026-12-13.md`. The pictures are another game's screens. **They are for composition and mood only** (a burst of light behind a framed hero, a name plate, a
glossy button, a few small bars, curved yellow arrows). Nothing in them may be copied. Optional: also attach ONE screenshot of KnifeCraft's Mini-games sheet so the style matches.

How the files are used later (not Codex's job): `scripts/make-poster-assets.py` turns them into WebP (60 KB or less each) in `public/poster/`; the game draws every name and number
itself, tints plates by CSS, and falls back to the game's emoji and colours when a picture is missing.

```
You are making game art for KnifeCraft, a cozy cooking and restaurant game. I have attached two reference pictures from a DIFFERENT game:
(1) a dimmed screen with a logo plate, curved yellow arrows and the words "Tap to Continue";
(2) an event poster: a red radial burst of light, a small logo plate, a big hero picture inside a round gold medal, three segmented stat bars,
one short line, one big glossy green button and a round red close button.
Use them ONLY for ideas of composition and mood. Do NOT copy anything from them: no characters, no logos, no names, no carrom pieces, strikers,
cricket gear, gems, chests, no copy of any frame or button shape. Everything must be an ORIGINAL design.

STYLE (match KnifeCraft): warm hand-painted 2D art, rich gold metal with soft bevels, dark walnut-brown wood, cream parchment, gentle light from
the top left, soft shading, crisp clean edges, one consistent outline weight. Cozy and polished. Not flat vector, not 3D render, not photographic.

IMPORTANT: ART ONLY. Do not write any code and do not edit any game file.

RULES FOR EVERY PICTURE
- PNG with REAL transparency (alpha channel). No checkerboard painted into the image, no white or coloured background.
- NO text, letters or numbers anywhere. The game writes every name and number itself. (The cross on the close button is a symbol, not a letter.)
- One object per file, centred, nothing cropped, no stray pixels, at least 24 px of empty margin on every side (except the files that say they are
  full-bleed).
- No drop shadow outside the object (the game adds shadows). No glow baked outside the edge.
- The same light, gold colour, outline weight and level of detail in every file, so they look like one set.
- Details must stay readable when shown 160 px wide: big clear shapes, no tiny clutter.
- Save into the folder "Poster Assets/" with exactly the file names below.

PART A - SHARED POSTER PIECES (make these FIRST)
A1 The poster panel (1024 x 1536): a tall rounded card frame with a thick gold border (about 28 px), a thin dark-red inner line, and an EMPTY
   transparent middle. Straight, plain sides and identical rounded corners so the game can stretch it. Name: P01-panel-frame.png
A2 The name plate (1024 x 320), blank, no text: a glossy rounded banner with a gold rim and small star studs, a clean flat middle at least
   640 x 150 px for a title. Make four colours, same shape and same size:
   P02-plate-red.png, P03-plate-purple.png, P04-plate-green.png, P05-plate-blue.png
A3 The hero medal (1024 x 1024): a round gold ring with a thin red inner ring and a DARK EMPTY disc in the middle (at least 700 px wide) where a
   hero picture will be placed, with four tiny gold studs at the compass points. Name: P06-hero-medal.png
A4 The big button (768 x 256), blank, no text: a glossy rounded rectangle with a gold rim, a soft top highlight and a clean flat middle at least
   560 x 120 px. Make two: P07-button-green.png (go) and P08-button-gold.png (quiet choice)
A5 The close button (192 x 192): a round red button with a gold rim and a white cross symbol. Name: P09-close.png
A6 Page dots (96 x 96 each): P10-dot-on.png (a glowing gold dot) and P11-dot-off.png (a small dull brown dot)
A7 Stat bar pieces: P12-bar-frame.png (768 x 64, an empty dark inset bar with a gold edge), P13-seg-green.png, P14-seg-yellow.png,
   P15-seg-off.png (each 48 x 64, one glossy segment: green, yellow, and a dark empty one, same height as the inset)
A8 Coach arrows (512 x 512): P16-arrow-curve-right.png and P17-arrow-curve-down.png: a thick yellow curved arrow with a darker yellow edge and a
   soft highlight, tip clearly visible, hand-painted like the rest.
A9 Light overlays (both 1536 x 1536, full-bleed, transparent, soft, WHITE/CREAM only so the game can tint them by colour):
   P18-rays.png (radial rays of light from the centre, softer towards the edges) and P19-sparkles.png (a scatter of small four-point stars and
   dots of different sizes, evenly spread, none cut off).

PART B - MINI-GAME HEROES (1024 x 1024, drawn to fill about 80% of the canvas, one hero object or one small tidy group, 3/4 view)
Each is the game's main object, richer than an icon. No text on any label, sign or jar.
- H01-inspection.png     : a wicker basket of fresh produce with a magnifying glass resting on it and a green tick seal
- H02-fridge-sort.png    : a stainless fridge with its door open, shelves of colourful food and one crate being slid in
- H03-sauce-station.png  : a copper saucepan with a whisk, three small sauce bottles and soft steam
- H04-stock-shelves.png  : a wooden shelf with boxed supplies, folded cloths and glass jars in two rows
- H05-fridge-check.png   : a fresh lettuce and a wilting one side by side with a magnifying glass between them and a small thermometer
- H06-car-park.png       : a small red delivery van in a parking bay with two orange cones, seen from a slight angle above
- H07-dessert-run.png    : a strawberry cake slice sliding on a little conveyor with soft motion streaks and two macarons
- H08-van-unload.png     : a delivery van with its back doors open and wooden crates of vegetables

PART C - FESTIVAL HEROES (1024 x 1024, the festival's signature food as one generous platter or stack with a tiny bunting garland above it)
- F01-burger.png        : a tall burger with cheese, lettuce and tomato beside a paper boat of fries
- F02-pizza.png         : a whole pizza with one slice lifted, basil and melted cheese strings
- F03-sandwich.png      : a stacked club sandwich cut in two with picks
- F04-breakfast.png     : pancakes with syrup and a berry, a fried egg and a coffee cup
- F05-street-food.png   : two tacos and a paper cone of skewers
- F06-asian.png         : a steaming noodle bowl with chopsticks and a dumpling
- F07-healthy.png       : a colourful salad bowl with avocado, tomato and seeds
- F08-bbq.png           : ribs and a corn cob on a wooden board with a small flame
- F09-pasta.png         : a swirl of spaghetti with tomato sauce and basil on a round plate
- F10-seafood.png       : a platter with shrimp, a lemon wedge and a small crab
- F11-bakery.png        : a croissant, a loaf of bread and a cinnamon roll on a cloth
- F12-indian.png        : a copper bowl of curry with naan and a small bowl of rice
- F13-mexican.png       : a burrito cut open, a bowl of guacamole and tortilla chips
- F14-gourmet.png       : an elegant plated dish under a half-lifted silver cloche with a flower garnish
- F15-championship.png  : a big golden trophy with laurel leaves and a small chef hat on top

PART D - EVENT HEROES (1024 x 1024)
- E01-daily-cut.png     : a chef knife slicing a tomato in two with a small stopwatch beside it
- E02-streak.png        : a friendly orange flame sitting on a wooden board with a few tiny sparks
- E03-unlock.png        : a gift box with a gold ribbon, the lid just opening with soft sparkles
- E04-champion.png      : a gold medal on a red ribbon in front of a small laurel wreath
- E05-new-guest.png     : a cream parchment envelope with a red wax seal (no writing)

ORDER OF WORK
1. First make P01, P02, P06, P07, P09, P18 and H01 ONLY, then STOP. Show me ONE test picture: a poster built from them at 540 x 960: P18 rays
   tinted warm red behind, P01 panel on top, P02 plate near the top, P06 medal in the middle holding H01, P07 button below, P09 close at the
   top right. No text. Show it large and also at 270 x 480.
2. After I approve, make the rest of Part A, then Part B, then Part C, then Part D.
3. At the end, check every file: correct name and size, real transparency, no text, nothing cropped, the plates identical in shape, the heroes
   all the same size and style. Show one contact sheet of all files and list anything you could not do.
```
