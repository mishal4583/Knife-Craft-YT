# Codex prompt: Poster art, BATCH 2 + 3 together (rest of the shared pieces + the seven mini-game heroes)

Continues `POSTERS-CODEX-PROMPT-2026-12-13.md` (the first batch P01, P02, P06, P07, P09, P18, H01 is approved and built into the game; the Burger Festival poster already uses it).
This prompt is SELF-CONTAINED: paste it into the same Codex chat (or a new one) and attach (1) the first batch's files or a screenshot of the Burger Festival poster, so the style matches,
and optionally (2) the two reference pictures. Files go into `Poster Assets/`; afterwards run `python scripts/make-poster-assets.py` (it skips what is not there yet).

```
You are making more game art for KnifeCraft, a cozy cooking and restaurant game. I attach the approved first batch (a basket-with-magnifier hero, a red name plate,
a gold medal ring, a green button, a red close button, light rays). MATCH IT EXACTLY: same gold colour and bevel, same outline weight, same soft light from the top left,
same level of detail. Do NOT redo the approved files.

IMPORTANT: ART ONLY. Do not write any code and do not edit any game file.

RULES FOR EVERY PICTURE
- PNG with REAL transparency (alpha channel). No checkerboard painted in, no white or coloured background.
- NO text, letters or numbers anywhere. (The cross on a close button is a symbol, not a letter.)
- One object per file, centred, nothing cropped, no stray pixels, at least 24 px of empty margin on every side (except the full-bleed overlays).
- No drop shadow outside the object and no glow baked outside the edge (the game adds shadows).
- Big clear shapes: every file must stay readable at 160 px wide.
- Save into the folder "Poster Assets/" with EXACTLY the file names below.

BATCH 2 - the rest of the shared pieces
1.  P03-plate-purple.png, P04-plate-green.png, P05-plate-blue.png  (1024 x 320). The SAME banner as the approved P02-plate-red.png: identical shape, size, ornaments and
    gold rim, only the colour of the banner changes (purple, green, blue). Blank, no text.
2.  P08-button-gold.png  (768 x 256). The SAME shape and size as the approved P07-button-green.png, but a warm golden-amber body (the quiet choice). Blank, no text.
3.  P10-dot-on.png  (96 x 96): a small round glowing gold dot with a soft highlight.
    P11-dot-off.png (96 x 96): a small round dull brown dot, no glow.
4.  Stat bar pieces:
    P12-bar-frame.png (768 x 64): an EMPTY dark inset bar with a thin gold edge and rounded ends, a clean dark middle.
    P13-seg-green.png, P14-seg-yellow.png, P15-seg-off.png (each 48 x 64): ONE glossy rounded-rectangle segment, the same size and shape in all three: green, yellow, and a
    dark empty (switched-off) one. They must fit side by side inside the bar frame.
5.  Coach arrows (512 x 512): P16-arrow-curve-right.png and P17-arrow-curve-down.png: a thick yellow hand-painted curved arrow with a darker yellow edge and a soft highlight,
    the tip clearly visible. P16 curves toward the right, P17 curves downward.
6.  P19-sparkles.png (1536 x 1536, FULL-BLEED, transparent, soft, WHITE/CREAM only so the game can tint it): an even scatter of small four-point stars and tiny dots of different
    sizes, none cut off by the edge, nothing in a heap.

BATCH 3 - mini-game heroes (all 1024 x 1024, the object or one small tidy group filling about 80% of the canvas, 3/4 view, the SAME size and style as the approved
H01-inspection.png; no text on any label, sign, jar or crate)
- H02-fridge-sort.png    : a stainless-steel fridge with its door open, shelves of colourful food (cheese, milk, vegetables, a tray of eggs) and one wooden crate being slid in
- H03-sauce-station.png  : a copper saucepan with a whisk resting in it, three small glass sauce bottles (red, green, golden) in front, and soft steam rising
- H04-stock-shelves.png  : a wooden shelf in two rows holding boxed supplies, folded cream cloths and glass jars of dry goods
- H05-fridge-check.png   : a fresh crisp lettuce and a wilting brown-edged one side by side, a magnifying glass between them and a small thermometer leaning on the shelf
- H06-car-park.png       : a small red delivery van parked in a bay seen from a slight angle above, with two orange traffic cones beside it
- H07-dessert-run.png    : a strawberry cake slice sliding along a little conveyor belt with soft motion streaks behind it and two pastel macarons beside it
- H08-van-unload.png     : a delivery van with its back doors wide open, wooden crates of fresh vegetables stacked at the back and one crate on the ground

THEN STOP. Show me:
(a) ONE contact sheet of every file of this batch on a MID-GREY background, each labelled with its file name outside the picture;
(b) the plates P02 to P05 side by side to prove they are identical in shape;
(c) the seven heroes in a row, to prove they are the same size and style as H01;
(d) a list of anything you could not do or got wrong.
The festival heroes F01 to F15 and the event heroes E01 to E05 come after I approve this batch.
```

After it is made, the files are checked by `scripts/make-poster-assets.py` (real transparency, 60 KB or less) and `scripts/poster-qa.mts` (the manifest equals the folder).
