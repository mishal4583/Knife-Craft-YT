# Cast and chest art: Codex prompts (YouTube build, 2026-12-04)

For checklist 7.3. The game already shows these with an emoji each, so nothing breaks while the painted art is made. Write the pictures in the game's painted style
(warm painted kitchens, wood and paper; the same hand as `public/dishes/` and Paige). The cast words are in `src/game/collection/cast.ts`; the items in
`src/game/collection/collection.ts`.

## Rules for every picture
- Original characters only: no brand, no film, game or real person, nothing scary. Friendly, funny, family-safe.
- No text, no logo, no watermark inside the picture (the game draws every name). Transparent background (PNG), centred, 15 % empty margin on every side.
- One portrait card per character (1024 x 1280) and one wide card (1600 x 900) with the same character facing the middle, so the Collection Book has both shapes.
- Lighting: warm top-left key light, soft brown outline, the same flat shading as Paige's poses.

## The six cards (one prompt each)
1. **Sir Slice**: a smiling pizza slice in a tiny silver knight's helmet and shield, holding a little kitchen knife like a sword, cheese stretching at the tips. Proud pose.
2. **Toasty**: a two-slot toaster with a jealous, sulking face, one slice of bread peeking out like a hand on its hip, a small puff of steam.
3. **Judge Onion**: a golden onion in a small judge's wig, holding a wooden gavel, one raised eyebrow, a tiny scroll tucked under one layer. Stern but kind.
4. **Captain Carrot**: a carrot in a sailor's cap with a tiny spyglass, standing on a wooden crate shaped like a ship's deck, green leaves blowing like a flag.
5. **Baron Bagel**: a round sesame bagel with a curled moustache and a monocle, chest out, the hole in the middle like a little window.
6. **Professor Pickle**: a pickle in round glasses and a tweed bow tie, holding a chalk stick next to a small blackboard with a doodled jar (no letters).

## The chest (one open, one closed)
A small wooden recipe-box chest with copper corners and a ribbon bow, in the same painted style. Closed 512 x 512; open with a warm golden glow and three floating sparkles. Transparent PNG.

## Belt themes (four small preview strips, 800 x 200)
Copper, Mint, Berry and Midnight: a painted conveyor belt with slats in each colour (the colours are in `collection.ts`), a soft shine on the edge. No ingredients on it.

## After the pictures exist
Put them in `public/collection/` (named by item id: `card-sir-slice.webp`, `chest-closed.webp`, ...), keep each under 60 KB (webp), and change `CollectionBook.tsx` and the chest reveal in
`PrepRush.tsx` to show the picture where the emoji is now. Run `tools/e2e/collection.mjs`, `contrast.mjs` and `preflight`.
