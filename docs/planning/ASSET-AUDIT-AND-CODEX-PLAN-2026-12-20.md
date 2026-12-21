# Whole-game asset audit and the Codex generation plan (developer 2026-12-20)

Request: "check the entire game if it needed any assets we have codex plus plan so there are more generation capabilities" (with Codex's own list of what it can make).

## 1. What Codex can do, and what the project allows

| Codex says it can | Use it here? |
|---|---|
| Painted art, sprites with transparent cutouts, expression / pose sets, sprite sheets | YES. The game's whole look. |
| UI art: icons, buttons, panels, badges, frames | YES. |
| Promo art: covers, thumbnails, icons in several shapes; background removal; extend canvas; crop to exact size; PNG / WebP | YES. |
| "Simple synthesized game sound effects" | **NO.** CLAUDE.md §9: audio is RECORDED files only (Playgama 3.3.2); every sound is a licensed recording with a credit line in `docs/AUDIO-CREDITS.md`. A synthesized sound baked into an mp3 breaks that rule. Sounds stay a shopping list of CC0 recordings (what the cutting-feel round did). |
| "Short videos assembled from artwork, frames, clips and audio, MP4 or GIF"; no text-to-video, no realistic voice | Not needed from Codex: the game's own recorder (`tools/e2e/feelclip.mjs`, `ytshots.mjs`) plus ffmpeg (installed) makes the preview video from the real game. |

Deliver art as PNG with transparency where a cutout is asked for; I build the webp, wire it and add the QA.

## 2. What the audit checked and found (2026-12-20)

| Area | Result |
|---|---|
| Emoji used as art | **Essentially no gap.** 319 distinct emoji in the code: 284 have a painting, 5 a line icon, 7 a coloured dot. 23 have neither: 7 are plain text marks (✓ ✕ ✗ ✦ ♂ ♀ ☆, glyphs on purpose) and 16 are rare ones used once or twice, all in data files (`collection/cast.ts` 🥯 🍩 🛹 🍪 🥨 🥟, `castReactions.ts` 🤩 😮, `mementoList.ts` 🏡, hair modifiers in `customerDefinitions.ts`, `skillChallenges.ts`, `iconColors.ts`, `LevelPicker.tsx`). I did not check whether any of those 16 is drawn raw on screen; if one is, it is a one-line mapping to an existing painting, not a new picture. |
| Landscape pictures | No gap found (every screen has its wide picture, `public/landscape-art/true/`, guarded by the layout suites). |
| Poster key art | **Done.** All 23 `Kxx` pictures exist and are built (`public/poster/key-*.webp`). |
| Characters, cut effects, badges, rival chefs | Done (wave 3 characters, 57 cut-fx sprites, rival chef sheets RV-1..5). |
| Sounds | Complete for what the code plays (every sound id maps to a file). Nothing missing. |
| Bundle weight | 99 MiB of 250 MiB allowed. 23 files are over the 512 KiB "SHOULD" line: 15 are the cooking and oven clips (8 mp4 + 7 webm, 16.3 MiB together, the same films shipped in both formats), 3 scripts, 3 music tracks, 2 pictures. Optimisation, not generation: see section 6. |
| **Result cards** | **GAP.** Only Dessert Run (win, jam), Unload the Van (win, fail) and Car Park (fail) have their own painting. Fridge Sort, Stock the shelves, Check the delivery, Fridge Check and Sauce Station reuse Paige for win AND loss, and Car Park's win is Paige. 11 pictures. |
| **Ad buttons** | **GAP (small).** The new offers ("Watch an ad: continue", "double the prize", the festival power-up refill) are a plain gold button with a "▶" glyph; no painted icon. 5 icons. |
| **YouTube store** | **GAP.** No thumbnails (three aspect ratios, no logo, no text: YouTube MUST NOT). No preview video for this build. The kit's shot list still names Quick Cut (removed 2026-12-18). |
| Festival result cards | Zero-asset fix available: a lost stage can show that stage's own rival chef (existing portrait) instead of Paige; a stage win keeps Paige. Not an asset request. |

Not found and not needed: a missing picture for any screen, dish, ingredient, customer or festival.

## 3. Batch R: the result-card heroes (11 pictures, the one real art gap)

Style target: the existing heroes in `public/business/dessertrun/win.webp` and `jam.webp`, `public/business/cratedispatch/win.webp` and `fail.webp` (transparent cutouts, 576 x 432, painted 3D look, the characters from the cast). Attach those four as the STYLE reference, plus the game's medallion `public/poster/mg-<game>.webp` of the same game.

Wiring I do when the files exist: `hero={{ kind: "picture", src }}` in each game's `ResultCard` (a loss picture only when the stars are 0), `result-card-qa` checks the files, no layout change (the card already holds a 4:3 picture).

```
Create the images NOW with your image generation tool. Do not reply with a plan or a summary of this message. Do not edit, create or delete any code or other project file.

Paint 11 hero pictures for the game KnifeCraft's result cards, saved into the folder "Result Hero Assets/" under EXACTLY the file names below. Match the four attached pictures
(dessert-run win and jam, van win and fail) exactly: glossy hand-painted 3D-rendered look, warm key light, rich colour, a friendly cast, one clear moment.

SIZE: 1152 x 864 px, PNG with a TRANSPARENT background (a cutout: no floor, no wall, no scene behind, no shadow plate). The subject group fills about 85 % of the width and 80 % of the
height, centred, with a few pixels of clear margin all round. ONE moment, 3 to 6 big readable shapes.

HONESTY: show only things that exist in that game (listed below). NO text, letters, numbers, logos, watermarks, UI, stars, confetti, sparkles, four-point glints, speech bubbles, emoji
faces or frames. Win pictures are joyful and proud; "near miss" pictures are comic and kind (a sigh, a shrug, a spilled crate), never sad, never scary.

THE 11 PICTURES (file - subject):
fridge-sort-win.png - the cheerful cook beside an open fridge with every crate full and colour-sorted (red fruit, orange roots, green leaves, blue dairy, brown meat), a tidy row; a thumbs up.
fridge-sort-miss.png - the same cook holding a wobbling armful of mixed produce with one tomato rolling away; a comic grin.
stockroom-win.png - a wooden storage cabinet whose compartments each hold THREE identical supplies (a stack of white dinner plates, three folded napkins, three silver ladles, three glass tumblers), all matched and tidy, the cook dusting their hands proudly. The game is a match-three of identical supplies, so matching trios are the point.
stockroom-miss.png - the same cabinet with the compartments half full of MIXED supplies (a plate beside a ladle beside a napkin) and the cook holding an armful of loose plates and ladles, looking at the clock with a comic shrug.
inspection-win.png - the cook holding a brass magnifying glass over a wooden crate of fresh vegetables, ONE wilted bruised vegetable plucked out and held up; a clever smile.
inspection-miss.png - the cook squinting through the magnifying glass at a crate where a wilted vegetable still hides among the fresh ones; a puzzled tilt of the head.
fridge-check-win.png - a cold fridge with three clearly separate piles on a shelf: fresh food to KEEP, food to USE NEXT, and spoiled food going into a bin; the cook labelling a wrapped container with a pen and smiling. Freshness decides the pile, so show wrapped, labelled food and a bin with the wilted items.
fridge-check-miss.png - the cook shivering in the cold fridge holding a wilted, spotted item above the KEEP pile while a fresh item sits in the bin; frost on their hat; a comic oops, never sad.
sauce-win.png - a big cream bowl with a golden sauce swirled to a perfect ribbon, a whisk resting across it, bottles and jars lined behind; the cook tasting from a spoon with delight.
sauce-miss.png - the same bowl with a thin, split, streaky sauce and the cook holding the whisk and tilting their head; a good-natured grimace.
carpark-win.png - the car park lot with the cars driving out in a happy line and the neighbour waving from a window instead of calling a tow truck; a relieved smile.
```

## 4. Batch A: the ad-offer icons (5 icons, small)

Attach `public/icons/play.webp`, `coin.webp`, `hourglass.webp`, `gift.webp` as the STYLE reference (the existing painted icon set, `ICON-PAINTED-ASSETS-CODEX-PROMPTS-2026-11-20.md`).

```
Create the images NOW with your image generation tool. Do not reply with a plan or a summary of this message. Do not edit, create or delete any code or other project file.

Paint 5 small icons for the game KnifeCraft, saved into the folder "Ad Icon Assets/" under EXACTLY these file names, in the SAME painted style as the four attached icons (thick soft
outline, glossy hand-painted look, warm light, one clear shape): 512 x 512 px, PNG, TRANSPARENT background, the icon centred and filling 80 % of the square, readable at 48 px.
NO text, letters, numbers, logos, emoji faces, sparkle stars or frames.

ad-play.png - a round gold button with a bold cream "play" triangle on it, a little film-strip edge at one side (this is the "watch an ad" mark).
ad-continue.png - a curved gold arrow bending forward over a small green play triangle ("carry on").
ad-double.png - two overlapping gold coins, the front one slightly larger, a small plus on a ribbon (NO digits).
ad-power.png - a round purple badge with a glowing gold "+" (no digit), rim like the festival power-up buttons.
ad-time.png - a small hourglass with extra golden sand falling and a little plus; warm amber.
```

## 5. Batch Y: the YouTube store pictures

YouTube rules (certification PDF, Metadata 4): thumbnails in several aspect ratios (1:1, 5:7, 16:9), NO branding or logos in the thumbnail, description or title; no misleading picture (1.3). The exact pixel sizes are on the Developer Portal's upload screen: I could not read them from the public pages (the revision history only says they were updated in August 2023), so read them there, or tell me and I crop to them. Ask Codex for a master at 2048 x 2048 and crop from it.

The store kit's research step (which picture wins taps) has not been done. Three directions to test, the same food hero each time: (1) close food: a knife mid-slice through a tomato, pieces in the air; (2) a character: Sir Slice with a knife and a plate; (3) the whole stall, warm gold against a deep blue-green background. Poster key art `K01-burger.png` is already close to direction 3 and could be extended with no new generation if it is liked.

```
Create the images NOW with your image generation tool. Do not reply with a plan or a summary of this message. Do not edit, create or delete any code or other project file.

Paint 3 store thumbnails for the cooking game KnifeCraft, into the folder "Store Assets/", each a 2048 x 2048 px PNG, opaque, with the ONE focal subject inside the centre 60 % so it can be
cropped to 1:1, 5:7 (portrait) and 16:9 (landscape) without losing it. Match the attached key art (Poster Assets/K01-burger.png): glossy hand-painted 3D look, warm key light, rich colour.
One clear subject, readable at 120 px wide, a warm orange-gold subject against a cool blue-green background, soft round bokeh behind.

BANNED: ANY text, letters, numbers, logos, watermarks, brand names, signs with words, UI, buttons, stars, four-point sparkles, a frame or border, emoji faces, people's faces other than the
attached cast characters, anything that is not in the game.

thumb-a-slice.png - close food: a chef's knife frozen mid-slice through a ripe tomato, two halves and juicy pieces flying, a wooden board, steam and warm light.
thumb-b-character.png - Sir Slice (attached cast sheet "Collection Assets/...") holding a knife and a plated dish with a proud grin, the kitchen glowing behind.
thumb-c-stall.png - the whole food stall at golden hour: a counter heaped with fresh vegetables and a plated dish, string lights as round soft bulbs, a few cheerful customers waiting.
```

Preview video (15 to 20 s): made by me from the real game, not by Codex: `tools/e2e/feelclip.mjs` records the first cut, `ytshots.mjs` the screens, ffmpeg joins them with the game's own sound. The shot list in `docs/youtube/STORE-AND-LAUNCH-KIT-2026-12-04.md` still names Quick Cut and its chest (removed 2026-12-18): I rewrite it as: name card (0-2 s), the first cut (2-7 s), the served plate and coin (7-10 s), a festival round (10-15 s), a mini-game win and the Kitchen (15-20 s). Needs the thumbnails decision first only for the order of the end frame.

## 6. Not built, by decision

- Audio from Codex (rule, section 1). A new sound is needed by nothing today; if one is wanted, I write a CC0 shopping list.
- A painted version of the text marks (✓ ✕ and the like): they are glyphs on purpose.
- Shipping the cooking clips in ONE format (up to about 7-9 MiB less; each clip stays over 512 KiB either way): not worth a regression risk before a real-phone check.

## 7. Order of work

1. R (result heroes, 11): biggest visible gain, every mini-game ends on it. 2. A (ad icons, 5): small, makes the new continue / double offers read as part of the game. 3. Y (thumbnails): needed before submission. 4. Preview video: I make it when the thumbnails exist.
Bring the files back in the named folders and say "integrate"; I build, wire, test and screenshot each.


### Prompt corrections (a second review, pasted 2026-12-20; checked against the rules)

- **Stock the shelves** is a match-three of identical supply products (`business/stockroomSort.ts`: "SETS of three identical products" moved between cubbies), so its pictures now show matched trios of plates, napkins, ladles and tumblers, not "pans, pots, trays".
- **Fridge Check** (`restaurant/fridgeCheck.ts`) is three piles by freshness (Keep / Use next / Bin) and then wrapping and labelling, so its pictures now show those piles, a bin and a labelled container, not a "right bunch of basil".


## Integration status (2026-12-21)

Codex's pictures were found in its cache (`D:\CodexCache\generated_images`, files named `exec-<id>.png`, not in the named folders; the same cache also holds another game's art, which was left alone). Matched by eye to the prompts, built and wired:

| Batch | Delivered | Integrated | Still to paint |
|---|---|---|---|
| R result heroes (11) | 11 | `public/business/resultheroes/`: fridge-sort-miss, stockroom-win, stockroom-miss, inspection-win, inspection-miss, fridge-check-win, fridge-check-miss, sauce-win (576 x 432 webp, `common/resultHeroes.ts`; where a picture is missing the card keeps Paige) | **fridge-sort-win, sauce-miss, carpark-win** |
| A ad icons (5) | 5 | `public/ads/ad-play, ad-continue, ad-double, ad-power, ad-time.webp` on `GameAdButton` (time / continue / double / power by spot, play for passes) | none |
| Y thumbnails (3) | 3 | cropped to 1:1, 5:7 and 16:9 into `Store Assets/` (not committed, not in the game): thumb-a-slice (tomato), thumb-b-character (Sir Slice), thumb-c-stall. The stall one reads as a rectangle pasted on the background; ask Codex to repaint it as one scene before using it. | none (upload at the portal) |
| Settings (S1 to S8) | 39 pieces | `src/components/kc/settings/art/*.webp` (29, built by `scripts/make-settings-art.py` from `Settings Assets/`): both backdrops, 3 ribbons, card, disc, 7 icons, switch on / off / knob, slider track / fill / thumb, 3 badges, wave and chef ornaments, 3 pills, check, back. Unused spares kept in `Settings Assets/`: laurels x2, leaves, chef-hat icon, three extra pills. | none |

Originals kept in `Result Hero Assets/` and `Ad Icon Assets/` (not committed, like the other art folders). When a missing hero is painted: add the webp, add its name to `RESULT_HERO_FILES`, and the card picks it up (`result-card-qa` E checks the list against the files); a Car Park win needs one more line in `CarParkGame.tsx` (its win card still names Paige directly).
