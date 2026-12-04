# Quick Cut, Chests and Cast: ALL art for Codex (YouTube build, 2026-12-04)

Replaces the shorter version of this file. Everything the game needs is listed here, with the exact file names the code will look for.
Today the game shows an emoji or a plain colour for each of these, so nothing breaks while the art is made.
Words and ids: `src/game/collection/cast.ts`, `src/game/collection/collection.ts`. Put the finished pictures in `public/collection/` (and `public/quickcut/` for the small icons).

## Paste this first: the shared style block (applies to every picture)
```
Style: the same hand as the existing KnifeCraft art: warm painted kitchen look, wood and paper, soft brown outline, gentle flat shading with a little painted texture,
warm top-left key light, rich but not noisy colours. Friendly, funny, family-safe. Original characters only: no brand, no film, game or real person, nothing scary.
NO text, letters, numbers, logos or watermarks inside any picture (the game draws every word itself). Transparent background (PNG) unless I say otherwise.
Subject centred with 12-15 % empty margin on every side. Crisp edges, no blur halo, no drop shadow baked in.
```

## 1. Guest cards: 6 characters, each in a portrait and a wide picture (12 files)
Portrait 1024 x 1280, wide 1600 x 900. In the wide picture the same character faces the middle with room to the side. Files: `card-<id>.png` and `card-<id>-wide.png`.

| id | Prompt (after the style block) |
|---|---|
| `sir-slice` | A smiling pizza slice dressed as a tiny knight: small silver helmet, round shield with a plain cross, holding a little kitchen knife like a sword, cheese stretching at the tips. Proud, heroic pose. |
| `toasty` | A cute two-slot toaster with a jealous, sulking face, arms crossed, one slice of toast peeking out like a hand on its hip, a small puff of steam over its head. |
| `judge-onion` | A golden onion wearing a small white judge's wig, holding a wooden gavel, one raised eyebrow, a tiny scroll tucked under one layer. Stern but kind. |
| `captain-carrot` | A carrot in a sailor captain's hat with a little brass spyglass, standing on a wooden crate like a ship's deck, green leaves blowing like a flag. |
| `baron-bagel` | A round sesame bagel with a curled moustache and a monocle, chest out, the hole in the middle like a small window, a tiny top hat. |
| `professor-pickle` | A pickle in round glasses and a tweed bow tie, holding a chalk stick beside a small blackboard with a doodled jar on it (a drawing, no letters). |

Also make ONE shared card frame: `card-frame.png` (1024 x 1280) and `card-frame-wide.png` (1600 x 900): a painted paper-and-wood card border with a transparent middle, gold corner flourishes, a blank ribbon at the bottom for the name. No text. The game puts the character and the name inside it.

## 2. The mystery card (not found yet) (2 files)
`card-locked.png` (1024 x 1280) and `card-locked-wide.png` (1600 x 900): the same frame with a dark brown card back, a soft gold question-mark-shaped keyhole symbol (a shape, not a letter), a faint sparkle. Same size and margin as the real cards so they line up.

## 3. The chest (4 files)
Style block, then: a small wooden recipe-box treasure chest with copper corners, a rounded lid and a cream ribbon bow, friendly and bright.
- `chest-closed.png` 512 x 512, three-quarter view, lid shut.
- `chest-open.png` 512 x 512, same chest and angle, lid open, warm golden light rising out of it, three small sparkles above.
- `chest-glow.png` 512 x 512: only the golden light and sparkles from the open chest on transparent (so the game can fade it in behind the chest).
- `chest-badge.png` 128 x 128: the closed chest as a tiny icon, bold and readable at 48 px, for the "chests waiting" counter.

## 4. Belt themes: 4 preview strips (4 files)
`belt-copper.png`, `belt-mint.png`, `belt-berry.png`, `belt-midnight.png`, each 800 x 200: a painted conveyor belt seen from the side, rounded ends, slats and two end rollers in the theme colour, a soft shine along the top edge. NO ingredients on it. Colours (must match the game):
Copper belt `#7a4a2b`, slats `#a86a3f`; Mint belt `#2d5a4f`, slats `#4f8a79`; Berry belt `#58305e`, slats `#86508e`; Midnight belt `#1d2538`, slats `#39466a`.
Also for each theme a soft page background wash is drawn by the game from these tops/bottoms (do not paint it): copper `#f6dfc0`/`#e9c28f`, mint `#e3f1e4`/`#bfdcc6`, berry `#f1e0f0`/`#d7b5d6`, midnight `#dfe3f0`/`#b3bad4`.

## 5. Juice splashes: 5 swatches (5 files)
`splash-tomato.png`, `splash-lime.png`, `splash-berry.png`, `splash-sun.png`, `splash-rose.png`, each 256 x 256: a painted juice splash with 5-7 droplets flying out, glossy highlight, in the colour: tomato `#d9442b`, lime `#8cc63f`, berry `#8a3fa0`, sun `#f2b632`, rose `#f06fa0`. Transparent background, centred.

## 6. Chaos moment icons (5 files, 256 x 256)
For the little badge beside the "Fruit storm!" style banner (the words are drawn by the game):
- `chaos-storm.png` a tomato, an orange and an onion tumbling in a swirl, motion streaks.
- `chaos-double.png` a conveyor belt with two bold forward chevrons over it.
- `chaos-giant.png` one very large tomato with a tiny knife beside it for scale.
- `chaos-golden.png` a golden shiny tomato with a sparkle on its top-left.
- `golden-sparkle.png` (512 x 512) a soft four-point gold sparkle burst, transparent, to lay over a golden ingredient.

## 7. Small UI icons (6 files)
- `quickcut-tile.png` 128 x 128: crossed kitchen knife and a tomato half, for the Quick Cut tile.
- `collection-tile.png` 128 x 128: an open recipe book with a small star, for the Collection tile.
- `star-full.png` and `star-empty.png` 128 x 128: a plump gold star with a brown outline, and the same star as a faint empty outline (result stars).
- `new-ribbon.png` 256 x 96: a small painted ribbon, blank, for the "New!" tag on a fresh find.
- `book-header.png` 1600 x 360 (wide) and `book-header-portrait.png` 1080 x 420: a painted wood-and-paper banner for the top of the Collection Book, blank in the middle for the title the game draws; recipe cards and little ingredient doodles at the corners (no letters).

## Checklist for Codex (count)
Cards 12 + frame 2 + locked 2 = 16 · Chest 4 · Belts 4 · Splashes 5 · Chaos 5 · UI 7 (tiles 2, stars 2, ribbon 1, headers 2) = **41 pictures**. Send them in this order so the most visible come first: chest, cards, frame, belts, splashes, stars, locked, tiles, chaos, headers, ribbon.

## After the pictures exist (for me)
Convert to webp (cards <= 70 KB, others <= 40 KB, total < 1.5 MB) with a script like `make-badge-assets.py`, put them in `public/collection/`, then:
`CollectionBook.tsx` (cards, locked card, swatches become the splash/belt pictures, header), the chest reveal and "Open a chest" button in `PrepRush.tsx` (chest pictures, `new-ribbon`), the result stars (`star-*`),
the Kitchen tiles in `Kitchen.tsx`, and `PrepRushScene.ts` (chaos icons, `golden-sparkle` over a golden ingredient). Then run `collection-qa`, `quick-cut-qa`, `tools/e2e/collection.mjs`, `contrast.mjs`, `aspectgames.mjs`, `preflight` and check the size report.
