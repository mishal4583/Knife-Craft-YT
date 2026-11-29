# Codex prompt: Skill Badges art (attach the "Skill Badges" reference picture)

```
You are making game art for KnifeCraft, a cozy cooking and restaurant game. I have attached a reference picture called "Skill Badges".
Match its style exactly: warm painted 2D art, rich gold metal with soft bevels, dark walnut-brown shield backing, cream parchment, laurel
leaves, gentle light from the top left, soft shading, crisp clean edges. It must look hand-painted and polished, not flat vector, not 3D
render, not photographic.

IMPORTANT: ART ONLY. Do not write any code and do not edit any game file.

The reference shows finished badges. I do NOT want finished badges. The game puts each badge together from separate layers, so make each
layer as its own picture.

RULES FOR EVERY PICTURE
- PNG with REAL transparency (alpha channel). No checkerboard painted into the image, no white or coloured background.
- NO text, letters or numbers anywhere, except the "5s" coin in E11. The game writes all names itself.
- One object per file, centred, nothing cropped, no stray pixels, at least 24 px of empty margin on every side.
- No drop shadow outside the object (the game adds shadows).
- The same light, gold colour, outline weight and level of detail in every file, so they look like one set.
- Details must stay readable when the whole badge is shown 96 px wide: big clear shapes, no tiny clutter.
- Save into the folder "Skill Badge Assets/" with exactly the file names below.

PART A - SHARED FRAMES (1024 x 1024). Make these FIRST.
A frame is the shield with its laurel wreath and the small ornament at the top and bottom, exactly like the reference, with an EMPTY dark
walnut shield face in the middle (no emblem, no ribbon, no name).
All frames must have the SAME outline, the SAME size and the SAME position on the canvas, so they can be swapped with no jump.
The shield face must have a clear area at least 560 x 520 px, centred at x=512, y=440, where an emblem will be placed.
- F01-frame-apprentice.png : bronze metal, short laurel, one small star at the bottom
- F02-frame-souschef.png   : silver metal, fuller laurel, two small stars at the bottom
- F03-frame-master.png     : rich gold, full laurel exactly like the reference, three small stars at the bottom
- F04-frame-locked.png     : the same shape in dull unpolished stone-grey, no stars

PART B - THE NAME RIBBON (1024 x 320)
- R01-ribbon.png : the cream parchment ribbon with folded ends and a thin gold edge, as under each badge in the reference. Completely
  blank. Keep a flat, clean middle area at least 620 x 170 px so two lines of text can be written on it.

PART C - EMBLEMS (1024 x 1024 each, drawn to fill about 85% of the canvas)
Only the objects in the middle of each badge: no shield, no frame, no ribbon, no laurel wreath around them (a few small herb leaves that
belong to the objects are fine).
- E01-blade-runner.png        : two chef knives crossed, basil leaves and two tomato slices
- E02-speed-slicer.png        : a stopwatch with a chef knife sweeping past it and warm motion streaks
- E03-prep-pro.png            : a wooden cutting board with neat white cubes and a sprig of herbs
- E04-spotless.png            : a stack of gleaming clean white dishes with golden sparkles
- E05-inspector-favorite.png  : a clipboard with three green ticks and a gold rosette with red ribbon tails
- E06-mise-en-place.png       : a wooden crate with a tomato, a red onion, a yellow pepper and leafy greens
- E07-inventory-master.png    : a wooden pantry shelf with filled glass jars in two rows (no labels with writing)
- E08-flow-state.png          : a golden arrow circling an empty bowl, a spray bottle and a chef knife
- E09-cool-under-pressure.png : a silver serving cloche with gentle steam
- E10-the-closer.png          : a black and white checkered flag with a small pocket watch (clock face with hands only, no numbers)
- E11-five-second-rule.png    : a ripe tomato with a round gold coin that reads "5s"
- E12-oops-all-onions.png     : three red onions piled together, one slightly tumbling
- E13-dishwasher-nightmare.png: a very tall leaning stack of used dishes with soap bubbles
- E14-prepcook-extraordinaire.png : a red apron with a crossed gold spoon and fork emblem on it
- E15-busy-owner.png          : a hanging red sign on a rope with a plain blank face and a small gold bell (NO word on it)
- E16-kitchen-optimizer.png   : a white chef hat above four rising gold bars
- E17-profit-booster.png      : stacks of gold coins with plain faces and a rising gold arrow
- E18-service-streak.png      : a clipboard with green ticks and a gold pen
- E19-kitchen-mogul.png       : a golden crown with red gems
- E00-mystery.png             : a soft golden question-mark-shaped ornament made of curled gold leaf (used for hidden badges)

PART D - GROUP MEDALLIONS (256 x 256, round dark walnut disc with a gold rim, one simple picture inside)
- G01-cutting.png : a chef knife
- G02-cleaning.png: soap bubbles and a sparkle
- G03-sorting.png : a wooden storage box
- G04-rush.png    : a round clock with hands only
- G05-fun.png     : a chef hat
- G06-owner.png   : a small shop front with a striped awning

PART E - ONLY AFTER A-D ARE APPROVED
- W01-wall-of-fame.png (1536 x 768): a warm walnut wooden display board with a carved gold edge and laurel corners, with three evenly spaced
  empty round brass hooks for hanging badges. No text.
- H01-header-ribbon.png (1536 x 384): the dark red-brown header plaque with gold rim and wheat-laurel sides from the top of the reference,
  completely blank (no title, no chef hat).

ORDER OF WORK
1. First make F01, F02, F03, F04, R01 and E01 only, then STOP and show me one test picture: E01 placed inside each frame with the ribbon
   below it, shown large and also at 96 px wide, on a cream background.
2. After I approve, make E00-E19 and G01-G06, then Part E.
3. At the end, check every file: correct name and size, real transparency, no text (except "5s" in E11), nothing cropped, all frames
   aligned. Show one contact sheet of all files and list anything you could not do.
```

## For Claude when the art arrives

31 + 2 pictures. Build with a `scripts/make-badge-assets.py` like the other art scripts (WebP at game size, lazy-loaded with the Badges tab);
the folder stays out of git.
