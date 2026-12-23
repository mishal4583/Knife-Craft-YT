# Codex prompts for the cartoon kit (developer request 2026-12-23)

Goes with `CARTOON-FIX-AND-VISUAL-HOOKS-PLAN-2026-12-23.md`. Twenty prompts: K0 (anchor) and K1-K6 (the UI kit), T1-T3 (big tile icons), S1-S7 (headers and scenes), C1 (reaction stickers), H1 (how-to gesture icons) and E1 (error and empty-state stickers; both added 2026-12-23 when the last screens were built).

## How to use

1. **Do K0 first and approve it.** It fixes the hand (outline weight, gloss, colours). Attach the approved K0 picture to EVERY later prompt, together with the reference pictures below.
2. **Reference pictures** (already prepared in `Kit Assets/_references/`, not committed):
   - TARGET look, attach to every prompt: `DO-1-result-card-lot-is-clear.png`, `DO-2-result-card-stage-won.png`, `DO-3-minigames-sheet.png`, `DO-4-market-product-cards.png`, `DO-5-settings-page.png`.
   - What the testers rejected, attach with the line "do NOT look like these": `NOT-1-order-ready-card.png`, `NOT-2-served-card.png`, `NOT-3-pre-service-check.png`, `NOT-4-knife-report.png`, `NOT-5-kitchen-home.png`.
3. **Deliver sheets, not single files.** Where a prompt says "sheet", make ONE picture with the pieces laid out on an even grid: equal cells, at least 48 px empty margin around every piece, nothing touching a cell edge, transparent background, no labels, no numbering, no guide lines. I cut the sheet into files and build the webp (as with `Icon Sheets Assets/`).
4. **Where the files go:** a folder `Kit Assets/` with the file name given in each prompt (the name of the sheet; I name the pieces).
5. **Reject on sight:** any text, letters or numbers inside a picture (the game draws every word and number); emoji-style faces; four-pointed sparkle stars or "twinkle" glints (use soft round bokeh dots or small round shines instead); real brands or logos; a white or near-white large fill; thin hairline outlines; a muddy grey-brown cast.

## The style lock (paste this at the top of EVERY prompt)

```
STYLE LOCK. A chunky mobile-game UI kit in a warm cartoon kitchen world. Every shape has a thick dark-brown outline (#4A2610, about 3 percent of the shape's short side, even all around), a soft glossy 3D look with one clean highlight along the top-left edge, and a thick darker "slab" along the bottom edge (about 6 percent of the height) so pieces look like pressable toys. Rounded corners everywhere. Light comes from the top left; soft warm shadow below and to the right.
Palette: parchment card #F1D9A5 (light edge #F8E8C4, deep well #E3C28A), outline and ink #4A2610, leaf green #4FB52E, gold #FFC83D, orange #F28A2E, red #E5533D, sky blue #3F8FDB, each with a lighter top and a darker bottom shade. Never pure white as a large fill and never grey: parchment and cream stay warm beige.
NO text, letters or numbers in the picture. No emoji faces. No four-pointed sparkle stars or twinkles (use soft round dots or small round shines). No logos, no real brands. Match the attached TARGET pictures exactly in hand, outline weight and gloss; do NOT look like the attached REJECTED pictures (flat, translucent, thin-lined, grey-beige, text-heavy).
Transparent background (PNG, alpha), no ground shadow unless asked.
```

---

## Batch K: the UI kit

### K0. Style anchor (1 picture, approve before everything else)
`k0-anchor.png`, 2048 x 1536.

```
[STYLE LOCK]
One showcase picture of the finished kit on a transparent background, pieces arranged neatly with generous space: a large parchment card (wide, rounded, with a soft inner highlight and a thick bottom slab), a green ribbon title banner with a swallow-tail right end and a small leaf sprig on each side, three glossy buttons (green, gold, orange) each about 640 x 180, a round blue icon button, a small parchment chip with an empty round socket on its left, a row of three big rounded five-point stars (two filled gold, one empty parchment), a shiny gold coin with a raised rim, a stack of five coins, a round blank red-orange ink-stamp seal. Everything blank: no text. This is the reference for the whole game's UI, so make the outline weight, the gloss and the thick bottom slab perfectly consistent across all the pieces.
```

### K1. Cards (1 sheet)
`k1-cards.png`, 2400 x 2400. Pieces: (a) parchment card 1000 x 700; (b) small card 700 x 400; (c) tall card 600 x 900; (d) inset well 900 x 300 in the deeper parchment, with an inner shadow; (e) modal frame 1100 x 900 with four small leaf-and-rivet corner ornaments and a double edge (thick dark outline plus a thin gold inner line); (f) dark-overlay variant of (a): the same card but with a thicker gold rim so it stands out on a dark screen; (g) price-tag card 500 x 260 with a notch and a hole on the left. Every middle part is flat and uniform so the game can stretch it; only the corners carry detail.

```
[STYLE LOCK]
A sheet of seven blank parchment UI panels laid out on an even grid: (a) wide card, (b) small card, (c) tall card, (d) inset well (deeper parchment, inner shadow, no outline weight on top), (e) modal frame with four small leaf-and-rivet corner ornaments and a double edge, (f) the wide card again with a thick gold rim for use on dark screens, (g) a price tag with a notch and a hole on the left. Warm beige parchment fill with a faint paper grain, soft inner highlight at the top edge, thick bottom slab. The middle of every panel is perfectly flat and uniform so it can be stretched; only the corners have detail. Blank, no text.
```

### K2. Ribbons and tags (1 sheet)
`k2-ribbons.png`, 2400 x 1800. Pieces (each 1000 x 200): title ribbon in green, gold, orange, red, blue, brown; plus a cream "tab" ribbon; plus a small corner tag (240 x 120, a folded corner label shape) in red and in gold for "new / sale" marks; plus a round badge disc 200 x 200 in gold and in green.

```
[STYLE LOCK]
A sheet of blank game-UI ribbon banners laid out in a grid: six long title ribbons (green, gold, orange, red, blue, walnut brown) each with a swallow-tail right end, a square left end folded back like a real ribbon, and a darker fold shadow; one cream tab ribbon; two small folded-corner tags (red, gold); two round badge discs (gold, green) with a thick rim. The long middle of every ribbon is perfectly flat and uniform so it can be stretched sideways. Blank, no text, no icons.
```

### K3. Buttons (2 sheets: faces and states)
`k3-buttons.png`, 2400 x 3000. For each of six colours (green, gold, orange, red, blue, cream): NORMAL, PRESSED (sunk: the bottom slab is thin and the face sits 8 px lower, a little darker) and DISABLED (desaturated warm grey-beige, no gloss). Size 720 x 200 each, flat middle for stretching, rounded pill ends. Then in the same sheet: three round icon buttons 192 x 192 (green, gold, cream) in normal state, and two small pill buttons 360 x 120 (green, gold).

```
[STYLE LOCK]
A sheet of blank glossy game buttons on an even grid, one row per colour (green, gold, orange, red, blue, cream) with three states left to right: normal (a glossy lit face with a bright highlight band along the top, a thick darker slab at the bottom), pressed (the face pushed down so the slab is thin, slightly darker, highlight dimmer), disabled (warm grey-beige, flat, no gloss). Plus three round icon buttons and two small pill buttons in normal state. The middle of each wide button is flat and uniform so it can be stretched; the ends are rounded. Blank, no text, no icon on any button.
```

### K4. Chips, pills and bars (1 sheet)
`k4-chips-bars.png`, 2400 x 1800. Pieces: icon chip 360 x 120 (parchment pill with an empty round socket on the left, rim in gold); number pill 280 x 100 (dark-brown pill with a thin gold rim for numbers on parchment); coin pill 360 x 110 (parchment pill with a small gold coin overlapping the left end); star pill (the same with a small star); progress bar frame 1000 x 90 (a dark-brown rounded tube with a glass highlight); four fills for it (green, gold, orange, blue) as 1000 x 70 glossy bars with a round right end; a vertical jar meter frame 260 x 520 (a glass jar with a cork lid, empty) and its fill in gold (liquid with a soft wavy top).

```
[STYLE LOCK]
A sheet of blank UI parts on an even grid: a parchment icon chip with an empty round socket on the left, a dark-brown number pill with a thin gold rim, a parchment pill with a gold coin overlapping its left end, a parchment pill with a gold star overlapping its left end, a long dark-brown progress-bar tube with a glass highlight, four glossy fills for it (green, gold, orange, blue) with round right ends, an empty cartoon glass jar with a cork lid for a vertical meter, and a gold liquid fill for the jar with a soft wavy top. Blank, no text, no numbers.
```

### K5. Stars, coins, cash (1 sheet)
`k5-stars-coins.png`, 2400 x 2400. Pieces: big five-point star 300 x 300 in three states (empty parchment with outline; filled gold with a warm highlight; filled gold with a soft glow halo), and a small version of each (120 x 120); gold coin 200 x 200 front, a coin seen on its edge, coin stacks of 3, 6 and 10; a fan of banknotes (green, blank, no numbers, no portraits); a paper cash bundle with a band; a tip jar (glass jar with a few coins); a wallet (brown leather, a coin peeking out); a plate with a cloche (silver dome); a golden chef hat as a small prize.

```
[STYLE LOCK]
A sheet of shiny reward objects on an even grid: a rounded five-point star in three states (empty parchment, filled gold, filled gold with a soft round glow halo) in a large and a small size; a gold coin front view and an edge view with a raised rim; coin stacks of 3, 6 and 10; a fan of three blank green banknotes (no numbers, no portraits, no text); a paper-banded bundle of blank notes; a glass tip jar with a few coins inside; a brown leather wallet with one coin peeking out; a silver cloche dome on a plate; a small golden chef hat. Rounded five-point stars only, NEVER four-pointed twinkles. Glossy and chunky, matching the style lock.
```

### K6. Status tokens, stamps and rarity frames (1 sheet)
`k6-status.png`, 2400 x 2400. Pieces: big tick (green, round, white-free: the tick is cream), big cross (red, round), warning (orange rounded triangle with a cream mark but NO letters: a plain bar and dot), lock (gold padlock), unlock (open padlock), a small bell, a red notification dot with a gloss (80 x 80), a "new" starburst blank (round-edged, NO four-pointed shapes: a scalloped circle); four round blank ink stamps 300 x 300 (gold, green, orange, red; slightly rough rim, ink-pressed look, empty centre for the game to draw a letter); five rarity frames 400 x 400 for dishes, knives and badges: bronze, silver, gold, ruby (red-gold), rainbow (a soft glowing multicoloured rim), each a rounded square frame with an empty middle.

```
[STYLE LOCK]
A sheet of blank status pieces on an even grid: a round green token with a cream tick, a round red token with a cream cross, an orange rounded warning triangle with a plain cream bar and dot (no letters), a gold padlock closed and open, a small gold bell, a glossy red notification dot, a scalloped-circle "new" badge (round scallops, no pointed shapes), four round blank ink-stamp seals (gold, green, orange, red) with a slightly rough ink rim and an EMPTY centre, and five rounded-square item frames with an empty middle: bronze, silver, gold, ruby, and a rainbow frame with a soft glowing multicolour rim. Blank, no text, no letters, no numbers, no four-pointed sparkles.
```

---

## Batch T: big tile icons (3 sheets of 8)

Each icon 256 x 256 on its own square cell with 20 percent margin, centred, in the kit's chunky outlined cartoon style (thick dark-brown outline, one soft highlight, a darker bottom shade), one main colour per icon so they read at 64 px. They sit on a parchment tile, so none has a background disc.

### T1. Routine tiles (Pre-Service Check, Daily Maintenance)
`t1-routine-icons.png`, 2400 x 1200 (4 x 2 grid of 600 x 600 cells).

```
[STYLE LOCK]
A sheet of eight big chunky cartoon icons, each centred in its own cell: (1) a wicker basket of fresh vegetables (ingredients); (2) a smiling chef-hat person bust, side view, with a name-tag blank (staff); (3) an open fridge with shelves, one shelf with a green bottle (fridge); (4) a knife roll with three knives (tools); (5) a row of three order tickets pinned on a rail, blank (tickets); (6) a clipboard with a tick row, blank lines (checklist); (7) a clean spray bottle with a bubble (cleaning); (8) a stack of folded napkins with a plate and fork (tableware). One main colour each, readable at 64 px. No text, no letters.
```

### T2. Business and shop tiles
`t2-business-icons.png`, 2400 x 1200.

```
[STYLE LOCK]
A sheet of eight big chunky cartoon icons, each centred in its own cell: (1) a delivery van, front three-quarter view; (2) a crate with a lid half open and an apple; (3) a cash drawer open with coins; (4) a small shop with a striped awning; (5) a pair of crossed ladle and whisk; (6) an anvil with a hammer (blacksmith); (7) a stove with a pot and steam (kitchen upgrade); (8) a stair going up with a small arrow (second floor). One main colour each, readable at 64 px. No text, no letters.
```

### T3. Progress and system tiles
`t3-progress-icons.png`, 2400 x 1200.

```
[STYLE LOCK]
A sheet of eight big chunky cartoon icons, each centred in its own cell: (1) a gold trophy cup with two handles; (2) a round gold medal on a ribbon; (3) an open recipe book with a bookmark ribbon, blank pages; (4) a chalkboard on a stand with a wooden frame, blank; (5) a gift box with a bow; (6) a treasure chest closed with a gold lock; (7) a calendar page with a tick, blank; (8) a gear with a small wrench. One main colour each, readable at 64 px. No text, no letters, no numbers.
```

---

## Batch S: headers and scenes

Painted, warm, soft cartoon, the same hand as the existing banners (`public/business/*-banner.webp`, `public/progress`). The centre 60 percent of each picture is quiet and low contrast so the game can put cards on it. No text. No characters unless asked.

### S1. Trophy shelf header (Achievements)
`s1-trophy-header.png` 1600 x 560 (wide strip, opaque) and `s1-trophy-header-tall.png` 1080 x 640.

```
[STYLE LOCK, but opaque painted scene instead of transparent]
A cosy wooden trophy shelf in a warm kitchen-restaurant, three shelves, small gold cups, medals on ribbons, a framed blank certificate, a little potted herb, warm window light from the left, honey wall and walnut wood. The middle of the picture is calm. No text.
```

### S2. Recipe book header
`s2-recipe-header.png` 1600 x 560 and 1080 x 640.

```
[STYLE LOCK, opaque painted scene]
A big open recipe book on a wooden counter, blank cream pages with a bookmark ribbon, a wooden spoon, a few herbs and a pinch bowl beside it, warm light, soft background blur of a kitchen. Calm centre. No text, no writing on the pages.
```

### S3. Chalkboard (Today's Board, Today's Special)
`s3-chalkboard.png` 1400 x 1000, transparent outside the frame.

```
[STYLE LOCK]
A blank kitchen chalkboard in a thick wooden frame, slightly tilted, chalk dust at the bottom edge, a stub of chalk resting on the ledge, a clip on top. The board itself is dark green-black with a soft smudge texture and completely blank. No text.
```

### S4. The pass (Pre-Service Check header)
`s4-pass-header.png` 1600 x 560 and 1080 x 640.

```
[STYLE LOCK, opaque painted scene]
The pass of a restaurant kitchen seen from the dining side: a warm steel counter with a heat lamp, a rail with several blank order tickets clipped on, a bell, a few plated dishes waiting, soft kitchen glow behind. Calm centre. No text.
```

### S5. Closing time scene
`s5-closing-scene.png` 1080 x 1920 and 1920 x 1080.

```
[STYLE LOCK, opaque painted scene]
A small cartoon restaurant storefront at dusk after a good day: lanterns lit, the "closed" sign blank, a deep blue and orange sky, a few stars (round, not four-pointed), the awning, a chalk sandwich board blank, warm light spilling from the window onto the pavement, a tidy empty terrace. Leaves room on the left for a sign the game paints with the restaurant's name, so keep the signboard above the door EMPTY and flat. No people. No text.
```

### S6. Supply room header (Daily Maintenance)
`s6-supply-header.png` 1600 x 560 and 1080 x 640.

```
[STYLE LOCK, opaque painted scene]
A tidy restaurant supply room: wire shelves with labelled-but-blank crates, sacks of flour, a stack of tableware, a clipboard hanging on a hook, a small cart, warm lamp light. Calm centre. No text.
```

### S7. Car Park lot repaint
`s7-carpark-lot.png` 1080 x 1920 and 1920 x 1080 (opaque, no cars).

```
[STYLE LOCK, opaque painted scene]
An empty top-down cartoon car park behind a restaurant at golden hour: warm asphalt with soft painted lane lines (blank, no numbers), small planters with herbs at the corners, a barrier gate, a few leaves on the ground, light tree shadows. No cars, no text. The cars are drawn by the game; the lot must be clearly readable for placing them.
```

---

## Batch C: reaction stickers

### C1. Reaction stickers (1 sheet, 8 pieces)
`c1-reactions.png`, 2400 x 1200 (4 x 2 grid, 600 x 600 cells).

```
[STYLE LOCK]
A sheet of eight painted sticker-style reaction icons with a thick white-cream sticker border (warm cream, not pure white) and a soft shadow: (1) a plump red heart with a shine; (2) a gold thumbs-up glove; (3) a steaming dish with a curl of steam and a tiny fork (for "yum"); (4) a chef's-kiss hand shape (fingers and thumb pinched, cartoon glove); (5) a crown; (6) a flame (orange and gold); (7) a round gold medal with a ribbon; (8) a small thought cloud with a dish silhouette. NO faces, NO emoji, NO four-pointed sparkles, no text.
```

---

## Batch H: how-to cards (added 2026-12-23)

### H1. Gesture icons (1 sheet, 8 pieces)
`h1-gestures.png`, 2400 x 1200 (4 x 2 grid, 600 x 600 cells). The mini-game how-to cards show three of these as the steps ("tap, swipe, hold"), so a player reads the card without reading a sentence.

```
[STYLE LOCK]
A sheet of eight chunky cartoon gesture icons, each centred in its own cell, each a cartoon cream-gloved hand (thick outline, rounded, no fingernails detail, no faces) plus one clear motion cue in a single warm colour: (1) a pointing finger tapping with two round ripple rings under the fingertip (tap); (2) a finger sweeping along a curved arrow trail with three soft round dots (swipe); (3) a finger pressing down with a thick ring and a small round progress arc around it (press and hold); (4) a finger dragging a small round token along a dotted line with an arrowhead (drag); (5) a hand moving a whisk in a circle with a looping arrow (stir in circles); (6) a stopwatch with a thick green wedge (time); (7) a car horn button with two curved sound lines (honk); (8) a round target with a small tick (aim). One main colour per icon (green, orange, blue, gold in rotation), readable at 64 px, no background disc. No text, no numbers, no four-pointed sparkles.
```

## Batch E: error and empty states (added 2026-12-23)

### E1. Error and empty-state stickers (1 sheet, 4 pieces)
`e1-states.png`, 2400 x 600 (4 x 1 grid, 600 x 600 cells). For the "game hit a snag" page, an empty Market list, an empty Inventory and a locked row's "come back later".

```
[STYLE LOCK]
A sheet of four painted sticker-style pieces with a thick warm-cream sticker border and a soft shadow, each centred in its own cell: (1) a plate that has slid off a table with a small crack and a tiny round dust puff (oops, a hiccup, funny not scary); (2) an empty woven basket with a single leaf in it (nothing here yet); (3) an empty wooden tray with a folded cloth (all done); (4) a small hourglass with soft round sand grains and a tiny chef hat on top (come back later). NO faces, NO emoji, NO four-pointed sparkles, no text.
```

---

## Notes for integration (mine, not Codex's)

- The file names above become `public/toon/*.webp`; pieces are cut from the sheets with `scripts/make-toon-art.py` (as `make-settings-art.py` did) and wired into the kit components' art slots, which have CSS-only fallbacks, so work never waits for art.
- The Codex-free hooks (silhouettes, locked rows) use existing art; the error page is built in code (inline, so it never depends on a stylesheet) and E1 can dress it later.
- If a batch is delivered in Codex's cache and not the named folder, I match by eye as on 2026-12-21.
