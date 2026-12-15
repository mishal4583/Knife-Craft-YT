# Cutting feel, round 2: more characters, words, effects and sounds (YouTube build, 2026-12-15)

Developer 2026-12-15 (a phone screenshot of the cutting screen, Professor Pickle cheering "A brine-liant cut!" under the word NICE CHOP!): "add more different characters, add more
different words like blade legend etc, add more effects if possible, add better and more sound effects to characters and all. do this to make cutting less boring. for assets give codex prompt".

## 1. What is done now, with no new art (BUILT, UNCOMMITTED)

| Ask | Done | Where |
| --- | --- | --- |
| More different words | The ladder words are 12 / 12 / 14 a tier (were 4 / 4 / 4): CHOP CHOP!, TIMBER!, BLADE DANCER!, BUTTER SMOOTH!, KNIFE MASTER!, CUT LEGEND!, UNSTOPPABLE!, CHEF'S KISS!, WORLD CLASS! and more, with BLADE LEGEND! kept. A perfect cut says one of 6 (PERFECT!, BULLSEYE!, DEAD CENTRE!, SPOT ON!, PIN POINT!, SURGICAL!); a golden cut one of 5 (GOLDEN CUT!, SHINY BLADE!, JACKPOT!, GOLD RUSH!, TREASURE CUT!). | `config/cutFeel.ts` (`CUT_WORDS`, `PERFECT_WORDS`, `GOLDEN_WORDS`), `PreparationScene.popWord` |
| Characters say more | Every one of the 18 characters has THREE lines a mood (the old one plus two new), picked by the cut count, so the same run reads the same. | `collection/castReactions.ts` (`CAST_MORE_LINES`, `castLine`) |
| Guards | `cut-feel-qa` G4b (the new words: capitals, 16 characters at most, no repeats, no dish / order / money / chore word) and H3b (the 108 new lines: 26 characters at most, plain English, nothing that reads as another feature, no repeats). | `scripts/cut-feel-qa.mts` |

Nothing here moves a cut, a grade, pay, Reputation or the save. Calm, juicy and Reduced motion still show none of it.

## 2. What needs new assets (this document)

1. **Twelve new characters** (30 in all), the same sheet pipeline as the second wave (`scripts/make-collection-assets.py`).
2. **A cut-effects sprite pack** (slashes, impacts, juice, trails) so a good cut looks different from an ordinary one.
3. **Sounds**: more and better recordings for the characters and the cuts. Sounds are RECORDED files only (see section 5): Codex cannot paint them, so this part is a shopping list.

Wiring comes AFTER the pictures exist (I look at each, then wire them): `cast.ts`, `castReactions.ts`, `CAST_VOICE_RATE`, `make-collection-assets.py` `WAVE_3`, and the effects in
`PreparationScene.ts`. The plan for each is below, so Codex can name files exactly.

## 3. Twelve new characters (wave 3)

They ARRIVE early on purpose (the first twelve campaign levels have only six faces today, which is where cutting feels most repeated), then spread to Level 45: a newcomer cheers on
every dish of their arrival level, so the player meets them. No new save field (read from the level, as the first 18).

| Id | Name | Arrives | Hype | Wow | Wince | Card line | Absurd order |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `noodle-ninja` | Noodle Ninja | 2 | Swift and silent! | Ninja-credible! | Cover blown! | Slurp softly, slice swiftly. | A bowl made in secret |
| `super-pepper` | Super Pepper | 3 | Up, up and chop! | Super-sonic slicing! | My cape got caught! | Never fear, I'm here! | A rescue stew |
| `surfer-pineapple` | Surfer Pineapple | 5 | Totally tubular! | Hang ten, chef! | Wipeout! | Catch the next wave. | A smoothie by the sea |
| `granny-ginger` | Granny Ginger | 6 | Fresh from the oven, dear! | Catch me if you can! | Oh, my crumbly bits! | Milk and cookies, dear? | A tea party for ten |
| `coach-pretzel` | Coach Pretzel | 8 | Great hustle, team! | That's a new record! | Shake it off, champ! | Twist and shout! | A snack for the big game |
| `ballerina-pear` | Ballerina Pear | 12 | Graceful, darling! | A perfect pirouette! | I lost my balance! | Elegance in every slice. | A dessert in three acts |
| `dumpling-dragon` | Dumpling Dragon | 16 | Roar of approval! | Spectacular steam! | My tail got tangled! | Steamed and ready! | A feast of tiny pillows |
| `doctor-eggplant` | Doctor Eggplant | 21 | Splendid results! | Eureka! It works! | A lab mishap! | I have a theory. | A very scientific soup |
| `opera-olive` | Opera Olive | 26 | Bravo, bravissimo! | Encore, my dear! | Oh, the drama! | Every meal is a show! | A dinner with an orchestra |
| `lumberjack-leek` | Lumberjack Leek | 31 | Timber! Nice work! | Mighty fine chopping! | Splinters! | Cut it like you mean it. | A stack of tall pancakes |
| `frosty-cone` | Frosty Cone | 38 | Cool as ice! | Brain freeze! Wow! | I'm melting! | Stay cool, chef. | A sundae for the sun |
| `pharaoh-pumpkin` | Pharaoh Pumpkin | 45 | A treasure of a cut! | Wonders of the world! | A sandy mishap! | I rule this kitchen. | A pie for a pyramid |

All lines are 26 characters or fewer and follow `cut-feel-qa` H2 / H3. All original: no brand, film, game, meme or real person; nothing scary.

### Codex prompt: characters (paste as ONE message)

Before pasting, **attach three pictures as the style reference**: `Collection Assets/card-captain-carrot.png`, `public/collection/react-captain-carrot-hype.webp` and one finished
second-wave sheet (for example `Collection Assets/sheet-wizard-broccoli.png`, so the new ones match the newest hand).

```
Create the images NOW with your image generation tool. Do not reply with a plan or a summary of this message. Do not edit, create or delete any code or other project file.

Make 12 character sheets for the game KnifeCraft, one image per character, saved into the folder "Collection Assets/" with the file names given below.

STYLE (every picture): exactly the same hand as the attached reference pictures: a cheerful food character with big glossy eyes, soft brown outline, gentle painted shading, warm
top-left light, rich but not noisy colours. Friendly, funny, family-safe. Original characters only: no brand, film, game, meme or real person; nothing scary. Each character must read at
a glance by SILHOUETTE and by ONE dominant colour, and no two of the twelve may share a dominant colour with a character in the attached references.
NO text, letters, numbers, logos or watermarks anywhere. No drop shadow, no ground, no background scenery.

SHEET LAYOUT (every image): square, 2048 x 2048 if possible, split into four equal quarters with wide empty gaps; nothing crosses from one quarter into another and every drawing keeps
at least 8 % empty margin inside its quarter.
 - Top left: FULL BODY of the character, standing, in their signature pose.
 - Top right: HEAD AND SHOULDERS, cheering: huge open grin, sparkling eyes, both arms thrown up, a few little stars.
 - Bottom left: HEAD AND SHOULDERS, amazed: eyes and mouth round and wide open, eyebrows high, hands on cheeks.
 - Bottom right: HEAD AND SHOULDERS, cringing: eyes squeezed shut, teeth gritted in a wobbly grimace, one hand half over the face, one sweat drop.
The same character, costume, colours and proportions in all four quarters. In the three close-ups the face is large and complete, fills most of the quarter and sits in its upper half,
and any prop stays small and never covers the face.

BACKGROUND: a real transparent alpha channel. If you cannot make real transparency, use one perfectly flat pure blue (#0000FF) background and use no pure blue in the character.
Never paint a checkerboard.

THE CHARACTERS:
1. sheet-noodle-ninja.png: a steaming nest of golden ramen noodles in a black ninja hood with only the eyes and brow showing, a red scarf with two tails, a pair of wooden chopsticks crossed on the back like swords. Calm, quick.
2. sheet-super-pepper.png: a glossy yellow bell pepper with a blue domed mask, a flowing red cape, a white star-shaped badge on the chest (no letters), fists on hips. Proud, a little silly.
3. sheet-surfer-pineapple.png: a golden pineapple with a spiky green crown worn like wild hair, round sunglasses, an orange board shorts look, a small wooden cutting board used as a surfboard. Relaxed.
4. sheet-granny-ginger.png: a smiling gingerbread cookie with white icing eyebrows, round granny glasses, a white icing apron outline, a tiny rolling pin. Warm and fussy.
5. sheet-coach-pretzel.png: a big golden-brown pretzel with a whistle on a cord, a red cap, a sweatband, a clipboard shaped like a cracker. Loud, encouraging.
6. sheet-ballerina-pear.png: a green-yellow pear with a pink tutu, a small hair bun on its stalk, pink ballet ribbons on its wrists, standing on tiptoe. Elegant.
7. sheet-dumpling-dragon.png: a plump white steamed dumpling with pleated top, a little green dragon hood with two tiny horns and a curly tail, a puff of steam. Cute, not fierce.
8. sheet-doctor-eggplant.png: a glossy purple eggplant with a white lab coat, big round goggles on its forehead, a small glowing green flask. Excitable.
9. sheet-opera-olive.png: a green olive with a red pimento hat shaped like a small crown, a long pink feather boa, a hand held to the chest as if singing. Dramatic.
10. sheet-lumberjack-leek.png: a tall green-and-white leek in a red-and-black plaid shirt, a knitted orange beanie, a big wooden spoon held like an axe. Gentle giant.
11. sheet-frosty-cone.png: a three-scoop ice-cream cone (strawberry, vanilla, mint) with a blue knitted scarf and a cherry on top, tiny drips. Chilled out.
12. sheet-pharaoh-pumpkin.png: an orange pumpkin with a gold-and-blue striped headdress and a small gold collar, a golden spoon held like a sceptre. Grand and friendly.

When done, list the 12 files with their pixel sizes and say whether the background is real alpha or flat blue.
```

## 4. Cut effects sprite pack (a different look for a good cut)

Today the cutting screen has crumbs, sparks, the golden cut's ring and burst, the perfect seam and a confetti finish (`public/fx/`). The new pack gives each tier its own look: the ladder tier,
a perfect cut, a golden cut and the Fever / unhinged level each draw from a different sprite set, so the same sparkle is never on screen for ten cuts in a row.

Each effect is a few FRAMES (individual files, transparent PNG, 256 x 256 unless it says otherwise, the effect centred, 10 % margin, no baked text) saved into `FX Assets/cut-fx/`.
I convert them into `public/fx/` (webp, the same way as the existing frames) and wire them.

| Effect (file prefix, frames) | What it is | Used for |
| --- | --- | --- |
| `slash-white-1..4`, `slash-gold-1..4` | A curved blade-swipe crescent, thin to thick to thin, white with a pale-blue edge; the gold one is warm with tiny sparks. 512 x 256. | Every cut (white), a golden cut (gold) |
| `impact-star-1..4` | A comic impact burst of 8-12 pointed rays with a bright core, yellow and white. No letters. | Ladder tier 1 and 2 words |
| `impact-boom-1..4` | A bigger orange-red burst with a ring of small puffs. | Ladder tier 3 words |
| `ring-shock-1..3` | A thin expanding ring (white, soft glow) that fades as it grows. | A perfect cut, the finish |
| `juice-splat-red-1..3`, `-green-`, `-orange-`, `-yellow-`, `-purple-`, `-white-` | Seven colours of a glossy juice splatter with three droplets flying off, each shape different. | The food's own colour on a cut |
| `speed-lines-1..3` | Five to seven parallel streaks fading at one end. 512 x 256. | A fast run (combo) |
| `lightning-1..3` | A stylised yellow zig-zag bolt with a white core and a soft glow. | Fever |
| `ice-shard-1..3` | Three light-blue crystal shards with white highlights. | The cold blade trail |
| `heart-pop-1..3` | A glossy pink heart with a tiny highlight, slightly different sizes. | A character's cheer |
| `star-pop-1..3` | A rounded gold five-point star with a soft rim light. | Stars and the finish |
| `crown-pop-1..2` | A small gold crown with three jewels. | A 3-star dish |
| `ribbon-sparkle-1..3` | A swirling ribbon of tiny glints that curls and fades. 512 x 256. | The seam of a golden cut |

### Codex prompt: effects (paste as ONE message)

```
Create the images NOW with your image generation tool. Do not reply with a plan or a summary of this message. Do not edit, create or delete any code or other project file.

Make a pack of cutting-effect sprites for the game KnifeCraft, each as its own PNG file, saved into the folder "FX Assets/cut-fx/", named exactly as in the table below
(prefix, then "-" and the frame number: slash-white-1.png, slash-white-2.png, ...).

STYLE: bright, glossy, game-ready effect art in the spirit of a polished mobile cooking game: clean shapes, a soft inner glow, a thin darker edge so the sprite reads on a dark wood
board AND on a pale cutting board, warm colours, friendly and fun, never scary or violent. Frames of one effect must look like consecutive moments of the same animation (small to big, then
fading), same colours and same centre. NO text, letters, numbers, logos or watermarks inside any picture. No drop shadows, no backgrounds, no scenery.

SIZE AND BACKGROUND: 256 x 256 pixels unless the table says 512 x 256; the effect centred with a 10 % empty margin; a REAL transparent alpha channel. If you cannot make real
transparency, use one perfectly flat pure blue (#0000FF) background and use no pure blue in any effect (the juice-splat-purple frames must be a clear violet, never blue).

THE EFFECTS (file prefix, number of frames, description):
1. slash-white-1 to slash-white-4 (512 x 256): a curved blade-swipe crescent, thin to thick to thin across the four frames, white with a pale-blue edge.
2. slash-gold-1 to slash-gold-4 (512 x 256): the same crescent in warm gold with tiny sparks.
3. impact-star-1 to impact-star-4: a comic impact burst of 8 to 12 pointed rays with a bright core, yellow and white, growing then fading. No letters.
4. impact-boom-1 to impact-boom-4: a bigger orange-red burst with a ring of small puffs, growing then fading.
5. ring-shock-1 to ring-shock-3: a thin expanding ring, white with a soft glow, fading as it grows.
6. juice-splat-red-1 to -3, juice-splat-green-1 to -3, juice-splat-orange-1 to -3, juice-splat-yellow-1 to -3, juice-splat-purple-1 to -3, juice-splat-white-1 to -3: a glossy juice splatter
   with three droplets flying off, a different shape in each frame, in that colour.
7. speed-lines-1 to speed-lines-3 (512 x 256): five to seven parallel streaks fading at one end.
8. lightning-1 to lightning-3: a stylised yellow zig-zag bolt with a white core and a soft glow.
9. ice-shard-1 to ice-shard-3: three light-blue crystal shards with white highlights.
10. heart-pop-1 to heart-pop-3: a glossy pink heart with a tiny highlight, slightly different sizes.
11. star-pop-1 to star-pop-3: a rounded gold five-point star with a soft rim light.
12. crown-pop-1 to crown-pop-2: a small gold crown with three jewels.
13. ribbon-sparkle-1 to ribbon-sparkle-3 (512 x 256): a swirling ribbon of tiny glints that curls and fades.

When done, list every file with its pixel size and say whether the background is real alpha or flat blue.
```

## 5. Sounds (a shopping list: recordings only)

**The rule (CLAUDE.md section 9, Playgama 3.3.2):** the game plays RECORDED files only, never sound made in code (no oscillator, no generated noise; `audio-qa` Y1). Every new sound is a
LICENSED recording (CC0 or equivalent, free for commercial use, no attribution needed) with its credit line in `docs/AUDIO-CREDITS.md`, cut and levelled by
`scripts/make-audio-assets.py` and listed in `src/game/audio/audioFiles.ts` (generated: never edit by hand). So this part is for whoever can fetch recordings (Codex with a browser, or the
developer). **Do not synthesise audio and do not use an AI voice generator.** If a licence is not clearly CC0 or equivalent, skip the file.

What exists: 8 `combo-hit-N` notes, 3 `slice`, per-material cuts (`cut-*`), 3 cut packs (`bonk`, `pop`, `crunch`), `perfect-thunk`, `shing`, `whoosh`, `chime`, `chime2`, `bell`, `coin`,
`applause`, and the character voices: only SIX shared recordings (`voice-hype-1..2`, `voice-wow-1..2`, `voice-wince-1..2`), pitched per character (`CAST_VOICE_RATE`). That is why the 18
characters sound alike. The new characters need more voices, not more pitch tricks.

| Need | Files (mono, 44.1 kHz) | Length | Brief |
| --- | --- | --- | --- |
| Character voices, cheer | `voice-hype-3..6` | 0.4 to 0.9 s | Four DIFFERENT non-verbal happy sounds: a bright "yay", a deep "ho ho", a squeaky giggle, a "woo-hoo". Human or cartoon-style; no words, no swearing, family-safe. |
| Character voices, amazed | `voice-wow-3..6` | 0.4 to 0.9 s | A rising "ooooh", a short "whoa", a gasp, a "wow" that is only a vowel sound. |
| Character voices, wince | `voice-wince-3..6` | 0.3 to 0.8 s | A cartoon "uh-oh", a squeaky "eep", a wobbly "oof", a sheepish groan. Funny, never distressing. |
| Word stingers | `word-1`, `word-2`, `word-3` | 0.3 to 0.8 s | Three short stings for the ladder tiers: a light wooden "tok-tok" (tier 1), a bright two-note "ting-ting" (tier 2), a big rising shimmer with a small cymbal (tier 3). |
| Perfect and golden | `perfect-ting`, `golden-jackpot` | 0.4 to 1.2 s | A crisp glassy "ting" (perfect); a coin-cascade "ka-ching" with a bright chime (golden). |
| Slash variants | `slash-1..3` | 0.15 to 0.3 s | Three different thin blade-whoosh swishes (no impact) laid under a fast cut. |
| Impact variants | `impact-1..3` | 0.1 to 0.25 s | A soft wooden thump with a crisp edge; three different, for the burst effects. |
| Fever | `fever-start`, `fever-loop` | 0.8 s, 2 to 4 s loop | A rising whoosh into a short glowing synth-free shimmer (a seamless loop of ringing glass or bells). |
| Character peek | `peek-in`, `peek-out` | 0.15 to 0.3 s | A cheerful pop-in and a soft swish-out for the character sliding in and out. |

Search places that are CC0: OpenGameArt (filter "CC0"), Freesound (filter licence "Creative Commons 0"), Kenney's asset packs (CC0), sonniss.com game-audio packs only where the licence
says royalty-free for games without attribution. Record in `docs/AUDIO-CREDITS.md`: the file, the source page, the author and the licence page, exactly like the existing rows.

### What I wire when the files exist

- `AudioManager.playCastVoice`: from two recordings a mood to six, a different one each time (`1 + nth % 6`), and a little pitch variation per character on top (kept).
- A sting under each ladder word, the perfect and golden words, and the character's peek in and out (each on its own gain, never over the knife's own sound).
- The effects of section 4 in `PreparationScene.ts` by tier (the same `cutJuice` ladder: Calm and Reduced motion show none; Spicy and Unhinged show them).
- `audio-qa` and `cut-feel-qa` updated (RULE CHANGE notes), a phone check by the developer.

## 6. Order of work

1. Characters first (the biggest change to how a dish feels, and the pipeline exists). Look at each sheet, run `make-collection-assets.py` with `WAVE_3`, wire `cast.ts` and the lines above plus two more lines a mood each.
2. Effects second (look at every frame against its name, then wire by tier).
3. Sounds last (they need the search and the licence reading).
