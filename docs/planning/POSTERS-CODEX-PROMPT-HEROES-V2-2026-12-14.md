# Poster central icons, V2 (developer 2026-12-14: "for the central icon design something better of quality and standards")

Paste everything between the two lines into Codex. Attach the reference image (the red "Mythic Striker" pop-up) so it can match its finish. This replaces the
hero part of `POSTERS-CODEX-PROMPT-2026-12-13.md` (F01-F15, E01-E05). It also offers a V2 of the eight mini-game heroes (H01-H08) so the whole set matches.

What the reference's central icon does that the old medal did not (measured from the image):
1. It is ONE ornate object, not a picture inside a plain ring: a thick gold rim with rivets, a red enamel ring, carved scroll arms that BREAK the round
   silhouette, and a centre piece that is raised, with a real bevel and a small gem. It reads as a collectible.
2. It is large: about 36 % of the panel's width, alone in the light.
3. High contrast: a bright gold and a saturated colour against a dark enamel, a hot rim light on the top left, a deep shade on the bottom right.
4. The colours are saturated and warm. No grey, no pale pastel, no flat fill.

---------------------------------------------------------------------------------------------------

Create ONE game-ready HERO EMBLEM per file below, for the centre of a mobile game pop-up poster. Match the finish of the attached reference image
(a glossy, hand-painted, 3D-rendered look: polished gold, enamel, jewels, strong bevels). Casual premium mobile-game quality, not clip art, not flat.

THE EMBLEM TEMPLATE (identical for every file; only the enamel colour and the subject change):
- A round medallion, seen straight on, about 88 % of the canvas. A thick polished-gold rim (warm gold #ffd42d lit, #b9791f in shade) with eight small
  round gold rivets and a thin bright inner edge.
- Inside the rim, a ring of deep glossy enamel in the TINT colour named per file, with a faint engraved scroll pattern in it. Inside that, a dark
  centre well (near black brown) in which the subject stands.
- Four small carved gold scroll-and-leaf ornaments at the top, bottom, left and right that stand OUT past the round rim, so the silhouette is not a plain
  circle. One small cut gem (the tint colour, faceted, with a white sparkle) set in the bottom ornament.
- THE SUBJECT is a 3D, richly painted, appetising object in the centre well, large (about 62 % of the medallion), and it BREAKS the frame: its top may
  rise over the inner edge of the rim, with a soft shadow on the dark well under it. Add steam, a drip, or a highlight where it fits the food.
- Lighting: one warm key light from the top left, a hot white rim light on the upper-left edges of the gold and of the subject, a deep soft shade
  bottom right. Strong specular highlights on the gold and the enamel. Saturated, warm, premium colours; never grey or washed out.

TECHNICAL (follow exactly):
- PNG, 1024 x 1024, REAL TRANSPARENT background (alpha). The corners and everything outside the emblem are fully transparent. No background colour,
  no glow, no halo, no ground shadow, no cast shadow outside the emblem (the game adds the glow and the shadow).
- The emblem is centred with an even margin of about 6 % on every side; nothing is cut off.
- NO text, letters, numbers, logos or watermarks anywhere.
- The frame (rim, rivets, scrolls, gem position) is THE SAME in every file, so the set looks like one collection. Only the enamel colour and the subject
  change.

TINTS (enamel colour and gem colour):
- RED: ruby enamel #9c1218, gem ruby.
- GREEN: emerald enamel #0f6b34, gem emerald.
- PURPLE: amethyst enamel #4a1a96, gem amethyst.
- BLUE: sapphire enamel #123f9e, gem sapphire.

FILES (festivals; the tint follows the festival's number: 1 red, 2 green, 3 purple, 4 blue, then the same four again):
- F01-burger.png        RED     a tall burger with melted cheese, lettuce and tomato, a paper boat of fries tucked beside it
- F02-pizza.png         GREEN   a whole pizza with one slice lifted, basil, melted cheese strings
- F03-sandwich.png      PURPLE  a stacked club sandwich cut in two, with picks and a flag
- F04-breakfast.png     BLUE    a stack of pancakes with syrup and a berry, a fried egg and a small coffee cup
- F05-street-food.png   RED     two loaded tacos and a paper cone of skewers
- F06-asian.png         GREEN   a steaming noodle bowl with chopsticks and a dumpling
- F07-healthy.png       PURPLE  a colourful salad bowl with avocado, tomato and seeds
- F08-bbq.png           BLUE    glazed ribs and a corn cob on a board with a small flame
- F09-pasta.png         RED     a swirl of spaghetti with tomato sauce and basil on a round plate
- F10-seafood.png       GREEN   a platter with shrimp, a lemon wedge and a small crab
- F11-bakery.png        PURPLE  a golden croissant, a loaf of bread and a cinnamon roll
- F12-indian.png        BLUE    a copper bowl of curry with naan and a small bowl of rice
- F13-mexican.png       RED     a burrito cut open, a bowl of guacamole and tortilla chips
- F14-gourmet.png       GREEN   an elegant plated dish under a half-lifted silver cloche with a flower garnish
- F15-championship.png  PURPLE  a big golden trophy with laurel leaves and a small chef hat on top (here the subject is the trophy; the rim stays the same)

FILES (events; same template):
- E01-daily-cut.png     BLUE    a chef knife slicing a tomato in two, a small stopwatch beside it
- E02-streak.png        RED     a friendly orange flame on a wooden board with a few tiny sparks
- E03-unlock.png        PURPLE  a gift box with a gold ribbon, the lid just opening, soft sparkles
- E04-champion.png      GREEN   a gold medal on a red ribbon in front of a small laurel wreath
- E05-new-guest.png     BLUE    a cream parchment envelope with a red wax seal (no writing)

OPTIONAL SECOND BATCH (only after the first set looks right): the same template for the eight mini-games, so the whole poster set matches. Same subjects as
H01-H08 today (replace the old files):
- H01-inspection.png    GREEN   a delivery basket with a magnifying glass and a green check mark on the basket
- H02-fridge-sort.png   PURPLE  an open fridge with neat coloured shelves
- H03-sauce-station.png BLUE    a copper saucepan with a whisk and three sauce bottles (red, green, gold)
- H04-stock-shelves.png RED     a wooden shelf with flour sacks, jars and tins
- H05-fridge-check.png  RED     a lettuce head with a magnifying glass and a small thermometer
- H06-car-park.png      GREEN   a small red delivery van on a parking square with two orange cones
- H07-dessert-run.png   BLUE    a strawberry cake slice on a small conveyor with two macarons
- H08-van-unload.png    PURPLE  a cream delivery van with its back open and crates of vegetables

FINAL CHECK before you return each image: transparent corners, no text, nothing cut off, the rim and scrolls identical to the other files, the subject
bright and appetising, the colours saturated, a strong top-left rim light.

---------------------------------------------------------------------------------------------------

After they arrive: put them in `Poster Assets/` under these names, run `python scripts/make-poster-assets.py` (it crops to the paint, checks for real
transparency and shrinks each to 60 KB or less; the names map is already in the script for F01-F15 and E01-E05), rebuild, run `npx tsx scripts/poster-qa.mts` and
`node tools/e2e/posters.mjs`, then look at the screenshots. If the optional H batch is used, the file names H01-H08 are the same, so the script replaces the old
`mg-*` pictures with no code change.
