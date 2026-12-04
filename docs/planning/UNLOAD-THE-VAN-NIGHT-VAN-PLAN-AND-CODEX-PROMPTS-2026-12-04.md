# Unload the Van: the night van (plan and Codex prompts, 2026-12-04)

**Developer's request (this folder, the YouTube build):** "make the unload van exactly like this ... make a plan and give codex prompt for the assets. The background should be beautiful and night like this."

**The two mock-ups** (attach BOTH to every Codex prompt below):
- `docs/planning/reference/unload-the-van-night-mockup-wide-2026-12-04.png` (1672 x 941, landscape)
- `docs/planning/reference/unload-the-van-night-mockup-phone-2026-12-04.png` (portrait, phone; ignore the Playgama bar at the top, it is not part of the art)

The rules, the 91 boards, the seeds and the proofs do NOT change (`crate-dispatch-qa`, `van-proof.mts`). This is a new LOOK, a new frame and a new set of pictures. Nothing about money, ads or Reputation is touched.

## 1. What differs today (measured on screenshots of Level 15, 390 x 844 and 1672 x 941)

| | Today | Target (the mock-ups) |
|---|---|---|
| Scene | A DAY pantry: shelves, jars, plants, brown wood | A NIGHT courtyard: deep blue sky, full moon, string lights, lanterns, cobblestones, a stone house with lit windows, flower boxes, candles |
| The board | A flat dark panel in a wooden frame | The INSIDE OF A VAN seen from behind: grey van body, open rear, warm ceiling lights, wooden floor, tail lights, bumper, tyres |
| Doors (gates) | Small coloured tabs at three edges | Big golden-rimmed PILLS on ALL FOUR sides, chevrons ( << >> ^ v ) either side of a round medallion with the cargo picture; a green tick badge when delivered. Vertical pills purple, horizontal pills brown wood |
| Crates | Flat coloured blocks with a faint skin | Painted WOODEN SLAT crates with corner rivets, the cargo picture repeated once per cell (two oranges in a 2-wide crate), purple painted eggplant crates |
| Immovable block | Grey plate | Riveted steel plate |
| Empty cell | Dark with a faint star | Dark brown with a faint CRATE emblem |
| Portrait HUD | Cramped at the top, boosters on the kitchen counter | Top bar (back, level badge, title sign, pause), Paige + the parchment, the clock / Crates / 3 stars row, the van, then the four boosters on a wooden shelf plate over cobblestones with flowers |
| Landscape HUD | Boosters right, Paige left, kitchen shelves | Same places, but all floating over the night scene (no wooden walls); the van in the middle |

What is ALREADY right and is kept (same pictures, nothing to paint): the title sign, the level badge, the round buttons, the parchment banner, the clock pill, the "Crates" plate, the stars, Paige, the four booster pictures and their count badges, the Slip card with the truck, the dust puff, all cargo pictures (oranges, eggplants and baguettes exist already).

## 2. The code plan, in order (each step ends with its tests)

1. **Assets script.** `scripts/make-van-night-assets.py` reads `Van Night Assets/*.png` (local, gitignored) and writes WebP into `public/business/cratedispatch/` (the same folder the game already loads from; the old day pictures stay until step 6). New `KdArtName`s in `kitchenDispatchArt.ts`; every piece stays OPTIONAL (a plain shape is drawn until a picture has loaded). Budget: all new pictures under 1.5 MB.
2. **The van and the scene.** `kitchenDispatchDraw.ts`: draw the night backdrop (a tall one for the 9:16 stage, a wide one for landscape), then the van picture, then the board INSIDE the van's interior rectangle. The interior rectangle is a constant measured from the art (`VAN_INTERIOR`, fractions of the van picture). Boards of 5 x 5 up to 8 x 8 are fitted into it (cells shrink, never the van). The rules count cells, never pixels, so nothing in the rules moves.
3. **The doors.** Gates drawn as 3-slice capsules (`gate-capsule-wood`, `gate-capsule-purple`) stretched to the gate's span, on any side (vertical ones rotated), with two chevrons drawn in code either side of a `gate-medallion` that holds the cargo picture; a `gate-check` badge when delivered. The gate-to-crate colour rule (a crate fits the door of its own cargo) is unchanged and the medallion picture is the cue ("slide each crate to the door with the same picture").
4. **The crates and cells.** The six crate skins and the steel plate are swapped for the wooden-slat set (same 320 px nine-slice, same 80 px corners, so `SKIN_SIZE` and `SKIN_SLICE` stay); the cargo picture is repeated once per cell as today. Empty cells use `cell-empty` (a crate emblem instead of the star).
5. **The HUD.** Portrait: top bar, Paige + parchment, then the clock / Crates / stars row, the van, and the boosters on `booster-shelf`. Landscape: the existing left and right columns, floating over the night (no wooden walls). Positions as fractions of the mock-ups (section 3).
6. **Life and polish.** The two ceiling lights breathe softly (a radial glow in code, still when Reduced motion is on), a tick pops on the medallion when a crate is delivered, lantern/candle flicker is NOT animated (the backdrop is a still picture). Remove the old day pictures that nothing uses (`unused-assets-qa`).
7. **Tests.** `crate-dispatch-qa` (unchanged, must pass), `van-proof.mts`, `kitchendispatch.mjs` K1-K15 (K12's drag geometry and K9's five phone sizes will need the new boxes), `aspectgames.mjs`, `contrast.mjs` (add the van screen: the parchment, the clock, "Crates 6", the booster labels on night art), `collection-qa`-style art guard for the new files, `preflight`, a full-size screenshot compared to both mock-ups at 390 x 844, 430 x 932 and 1672 x 941.
8. **Docs.** REFERENCE (Unload the Van: the night van), HANDOFF line, a checklist line. The store screenshots are re-taken.
9. **The Playgama folder** (`D:\WORKS\GAMES\Knife Craft`) is NOT touched. If you want the same look there, say so and the finished pictures and draw code are ported by hand.

Risks, said now: (a) a very full 8 x 8 board in the van's interior is small on a 320 px phone; the cells stay at least 36 px by letting the van's interior fill more of the screen on small windows, and the 48 px touch rule is kept for every button (not for crate cells, which are dragged); (b) the night scene is busy, so the middle behind the van is kept calm and the HUD text always sits on a dark plate or the parchment; (c) the draw code is the biggest piece (about two days); the art is the long pole.

## 3. Layout, as fractions of the mock-ups (what the code is built to)

**Landscape (1672 x 941):** top bar y 0-17 %: back (x 2-8 %), level badge (9-15 %), title sign (x 10-31 %, y 3-27 % hanging lower), Pause (x 93-98 %). Left column x 0-30 %: Paige (x 0-13 %, y 20-56 %), the parchment (x 11-30 %, y 31-47 %), the clock bar (x 5-27 %, y 46-58 %), the "Crates" plate (x 10-25 %, y 59-67 %), three stars (x 11-23 %, y 67-73 %), the info "i" (x 12-14 %, y 76-82 %) and the Slip card (x 15-24 %, y 74-91 %). Right column x 86-95 %: Freeze, Rocket, Hammer (y 22-70 %), Undo (y 72-87 %). The van x 30-80 %, y 2-95 % (about 0.96 wide per tall).
**Inside the van (both layouts), as a share of the van picture:** gate band top y 8-16 %, left gates x 4-15 %, right gates x 85-96 %, bottom gate band y 80-91 %, the cell area x 16-83 %, y 18-77 %. These are first measurements; they are re-measured on the finished van picture and fixed as `VAN_INTERIOR`.
**Portrait (390 x 844 logical, the phone mock-up):** top bar y 0-12 %; Paige + parchment y 12-26 % (Paige x 2-20 %, parchment x 22-72 %); the "i" and the Slip card at the right (x 75-95 %, y 17-30 %); the clock / Crates / stars row y 28-32 %; the van y 33-76 % (full width, edge to edge); the booster shelf y 80-92 % (four boosters, labels on cream plates); flowers in the bottom corners. A wide-but-short window uses the landscape layout (existing `fitLayout`, aspect 1.3 and up).

## 4. The pictures Codex must make (16)

Name the files EXACTLY as listed (the script looks for them). Transparent PNG unless "opaque". Everything is art only: **no text, letters, numbers, logos or watermarks anywhere** (the game draws every word). Output them in this order (most visible first).

### The shared style block (paste before EVERY prompt)
```
Match the two attached mock-ups of "Unload the Van" exactly in style: a rich, glossy, hand-painted mobile-game look, warm golden lighting against a deep blue
night, thick soft outlines, glossy highlights, gold and copper rims, painted wood and stone textures. Friendly and cosy, family-safe, original: no brand, no
film or game character, no real person, nothing scary. NO text, letters, numbers, logos or watermarks inside any picture. Crisp clean edges on every transparent
picture: no blur halo, no baked drop shadow, no background colour leaking into the edge. Keep the exact size I give and keep the important subject away from the edges.
```

### 1. `van-night-bg-wide.png`: 1920 x 1080, OPAQUE (landscape scene)
```
The night courtyard behind the van, exactly in the mood of the landscape mock-up, WITHOUT the van, WITHOUT any characters and WITHOUT any interface.
A deep blue starry night sky; a bright full moon in the upper right with a soft glow; strings of warm bulb lights hanging across the top from left to right
among green leaves and small pink-and-white flowers; an old stone wall with a glowing hanging lantern on the left; on the right a warm stone house with arched
windows lit gold, a terracotta-tiled eave, a striped red-and-cream awning and window boxes full of pink flowers; ivy climbing the left and right edges;
grey cobblestones in the lower half catching warm golden light; in the lower left a wooden planter with flowers and glowing candles in glass jars.
IMPORTANT: the middle third (about x 30 % to 80 %) must stay calm and fairly dark-blue/cobblestone, with no bright objects, because the van is placed there.
Size 1920 x 1080, opaque, no text.
```

### 2. `van-night-bg-tall.png`: 1080 x 1920, OPAQUE (portrait scene)
```
The same night courtyard as the wide scene, as an upright picture for a phone, WITHOUT the van, characters or interface. Moon at the top right, strings of bulb
lights and leaves across the top, an old stone wall with a lit lantern at the upper left, the lit stone house with the arched window and flower box at the right
edge, grey golden-lit cobblestones in the lower half, big pink flowers and a few glowing candles in the bottom corners. The area from y 18 % to 78 % in the
middle must stay calm (soft dark blue and cobblestone) because the van and the interface sit there. 1080 x 1920, opaque, no text.
```

### 3. `van-rear.png`: 1600 x 1700, transparent (the van, seen from behind, doors open)
```
The REAR of a cute grey-silver delivery van seen straight from behind with both rear doors swung open to the sides, exactly like the van in the mock-ups: a curved
grey roof with two red tail lights at the top, a rounded body, the open rear showing the INSIDE: warm wooden side walls, a warm wooden ceiling with TWO glowing
oval ceiling lights near the top corners, and a warm wooden floor at the bottom. At the bottom: a chrome bumper, a red-orange tail-light pair, two black tyres
with grey hubs. The van's body is painted in soft silver-grey with white highlights and thick dark outlines.
VERY IMPORTANT: the big middle of the interior (the area from about x 16 % to 84 % and y 17 % to 78 % of the picture) is a PLAIN, EVENLY LIT, DARK walnut-brown
wood floor with NO objects, NO crates and NO pattern, because the game draws the puzzle there. Around it keep a clear band of wooden wall and floor (about 4 % to 16 %
on the left and right, 8 % to 16 % at the top, 79 % to 92 % at the bottom) with nothing on it, for the game's doors. Size 1600 x 1700, transparent outside the van.
```

### 4. `gate-capsule-wood.png`: 720 x 180, transparent (horizontal door pill, brown)
```
A horizontal capsule-shaped door plate for a game board: a long rounded pill (fully round ends) with a thick polished GOLD rim, a warm brown wooden inner panel with
a soft vertical gradient, a glossy highlight along the top edge, subtle wood grain. The centre third is the same brown (no pattern), because a round medallion and two
arrow marks are drawn on top by the game. Perfectly symmetrical left to right so it can be stretched in the middle. 720 x 180, transparent, no text, no arrows.
```

### 5. `gate-capsule-purple.png`: 720 x 180, transparent (door pill, purple)
```
Exactly the same capsule as the brown one (same size, same gold rim, same shape and highlight), but the inner panel is a glossy royal PURPLE with a soft gradient from
magenta-purple at the top to deeper violet at the bottom. 720 x 180, transparent, no text, no arrows.
```

### 6. `gate-medallion.png`: 256 x 256, transparent
```
A round medallion: a thick polished gold ring with an inner thin copper ring, a cream-ivory empty flat disc inside (nothing on it, the game puts a food picture on it),
a soft glossy highlight on the upper left of the ring. 256 x 256, transparent, no text.
```

### 7. `gate-check.png`: 128 x 128, transparent
```
A small round badge for "delivered": a bright green disc with a thin gold rim, a bold white tick mark in the middle, a soft gloss highlight. 128 x 128, transparent, no text.
```

### 8-13. The six crate skins, each 320 x 320, transparent, nine-slice friendly (`skin-produce.png`, `skin-pantry.png`, `skin-cold.png`, `skin-parcel.png`, `skin-cleaning.png`, `skin-tableware.png`)
Use this prompt six times, changing only the line after "The crate is:". The crate fills the whole square (edge to edge, with a clean rounded-rectangle edge) and is painted in a NEUTRAL, light, desaturated pale-wood tone, so the game can tint it any colour; the corners (the outer 80 px) hold the details and the middle stays plain slats, so it can be stretched.
```
A game crate seen straight from the front, filling the square: rounded corners, a thick darker rim, horizontal planks with fine grain and shadow lines, a small metal
rivet in each of the four corners, a soft inner bevel and a glossy highlight along the top edge. Painted in a neutral pale ash-wood tone with a little warm shading so
it can be colour-tinted by the game. The middle (from 80 px in from every edge) is plain planks with NOTHING on it, because a food picture is drawn on top. No text.
The crate is: (produce) a classic open slatted wooden fruit-and-vegetable crate with thin gaps between the slats.
              (pantry)  a sturdy wooden crate with two dark iron straps across and corner brackets.
              (cold)    a wooden crate with pale frosty-blue trim on the rim and a little metal latch, a hint of frost in the corners.
              (parcel)  a cardboard-and-kraft-paper parcel box tied with twine and a small paper corner tape, soft folds.
              (cleaning) a chunky plastic storage crate with vent slots and moulded corner handles, in a neutral pale tone.
              (tableware) a padded wooden crate with straw peeking over the rim in the corners and a rope handle at each side.
```

### 14. `steel-block.png`: 320 x 320, transparent (immovable steel plate)
```
A heavy riveted STEEL plate seen from the front, filling the square: brushed silver-grey metal, thick bevelled rim, a large rivet in each corner and one smaller in
the middle of each long edge, scratches, a glossy highlight along the top, nine-slice friendly (the middle is plain brushed steel). 320 x 320, transparent, no text.
```

### 15. `cell-empty.png`: 160 x 160, transparent (an empty cell of the van floor)
```
One empty floor cell of the puzzle: a dark chocolate-brown rounded square with a soft inner shadow and a thin lighter bevel, and in the middle a FAINT low-contrast
embossed crate emblem (a small isometric box outline, only slightly lighter than the cell, about 40 % of the cell wide). No other detail. 160 x 160, transparent corners, no text.
```

### 16. `booster-shelf.png`: 1100 x 340, transparent (portrait only: the plate under the four boosters)
```
A wide wooden shelf plate seen slightly from above, like in the phone mock-up: warm honey-brown planks with a copper-gold rim, softly rounded ends that taper a little
toward the back, a soft shadow under the front edge is NOT baked in. The top surface is plain wood (four booster buttons and their name plates are placed on it by the game).
1100 x 340, transparent outside the plate, no text.
```

**Checklist for Codex:** 2 backgrounds + 1 van + 4 gate pieces (wood pill, purple pill, medallion, tick) + 6 crate skins + steel + empty cell + shelf = **16 pictures**. Everything else on the mock-ups already exists in the game.

## 5. After the pictures exist (for me)

Put the PNGs in `Van Night Assets/`, run `scripts/make-van-night-assets.py`, measure `VAN_INTERIOR` on the van picture, then do steps 2-8 of section 2. Ask the developer to look at the first screenshot against the mock-ups before the HUD pass.
