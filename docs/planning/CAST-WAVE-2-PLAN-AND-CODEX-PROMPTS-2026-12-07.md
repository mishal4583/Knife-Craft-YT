# More cast characters: plan and Codex prompts (YouTube build, 2026-12-07)

**Status: BUILT 2026-12-07 (both batches, all 12). Awaiting the developer's phone check.** Developer 2026-12-07: "make plan for adding more different characters like this and give codex prompt".

## 1. Today

Six characters peek in on the cutting screen (Sir Slice, Toasty, Judge Onion, Captain Carrot, Baron Bagel, Professor Pickle). Each has three heads (`hype`, `wow`, `wince`), three
short lines, a voice pitch and a guest card in the Collection Book. Files: `src/game/collection/cast.ts`, `castReactions.ts`; art in `public/collection/`.

## 2. The plan

**12 new characters (18 in all), in two batches of 6.** Batch A first; batch B only after Batch A has been seen on a real phone.

**How they arrive:** the original six from the start, then one newcomer every few campaign levels. A new face is a reason to keep playing, and it needs no new save field (it is read
from the player's level). A newcomer cheers on every dish of their arrival level, so the player really meets them. Their guest card joins the chests only once they have arrived.

| Batch | Id | Name | Arrives at level | Hype | Wow | Wince |
| --- | --- | --- | --- | --- | --- | --- |
| A | `sensei-garlic` | Sensei Garlic | 4 | Swift as the wind! | Hi-ya! Perfect form! | My balance! |
| A | `rockstar-chili` | Rockstar Chili | 7 | Rock that knife! | Encore! Encore! | Wrong note! |
| A | `queen-berry` | Queen Berry | 10 | Royally done! | Crown that cut! | My royal nerves! |
| A | `wizard-broccoli` | Wizard Broccoli | 14 | Abra-ca-chop! | Pure magic! | That spell fizzled! |
| A | `dj-donut` | DJ Donut | 18 | Drop that beat! | Remix! Remix! | Record scratch! |
| A | `auntie-avocado` | Auntie Avocado | 23 | Smashing, dear! | Well, I never! | Oh, my pit! |
| B | `detective-mushroom` | Detective Mushroom | 28 | A fine clue! | Case closed! | Suspicious! |
| B | `cowboy-corn` | Cowboy Corn | 34 | Yee-haw! | Hold your horses! | Whoa there, partner! |
| B | `viking-potato` | Viking Spud | 41 | For glory! | By the great spud! | My longboat! |
| B | `astro-lemon` | Astro Lemon | 49 | We have liftoff! | Out of this world! | Abort! Abort! |
| B | `skater-radish` | Skater Radish | 58 | Radical! | What a kickflip! | Bail! Bail! |
| B | `sleepy-cheese` | Sleepy Cheese | 68 | Mm, very nice. | Now I'm awake! | Five more minutes! |

Card words (`line` / `order`):

| Id | Card line | Absurd order |
| --- | --- | --- |
| `sensei-garlic` | Breathe, then slice. | A very quiet salad |
| `rockstar-chili` | Turn the heat up! | A soup that sings |
| `queen-berry` | We expect sweetness. | A tart for a parade |
| `wizard-broccoli` | I know a stew spell. | A potion, but tasty |
| `dj-donut` | Chop to the rhythm! | A snack on repeat |
| `auntie-avocado` | Have you eaten, dear? | A toast for a giant |
| `detective-mushroom` | I follow the crumbs. | A mystery stew |
| `cowboy-corn` | Howdy, cook! | A feast for the ranch |
| `viking-potato` | A hearty stew, friend! | A pot for fifty sailors |
| `astro-lemon` | Zest for adventure! | A snack for the moon |
| `skater-radish` | Keep it crisp! | A salad on wheels |
| `sleepy-cheese` | Aged and relaxed. | A very slow snack |

All original: no brand, film, game, meme or real person.

## 3. Code steps (after the art arrives)

1. **Fix the peek first. DONE 2026-12-07.** Cause: the camera zooms in 8 % while cutting, which pushed the head off the bottom (67 % showed). Now the whole face shows at every
   size and the combo banner sits right of centre, clear of the character. Guard: `tools/e2e/castpeek.mjs` (5 phone sizes, 2 wide). Not made bigger in wide windows: it would
   cover more of the board.
2. **Load only what a dish uses.** Today every head of every character is fetched (18 files). With 54 that wastes data and memory. Pick three characters per dish (one for each mood),
   load their three heads only.
3. **Add the data:** `cast.ts`, `castReactions.ts` (lines, `CAST_VOICE_RATE`), the arrival level, and `make-collection-assets.py` (cut each sheet into the four pictures).
4. **Tests that change on purpose (RULE CHANGE):** `collection-qa` K1 ("six characters"), `cut-feel-qa` H and the roles checks. Add: every character has all 5 pictures; no
   character appears before their level; chests never give a card that has not arrived.
5. **Size:** about 180 KB a character (about 1.1 MB a batch). Heads load during play, cards only in the Collection Book.

Unchanged: no money, pay, grade or Reputation reads the cast. Calm, juicy and Reduced motion still never show it.

## 4. Codex prompt, Batch A (paste as one message)

Before pasting, **attach two pictures as the style reference**: `Collection Assets/card-captain-carrot.png` and `public/collection/react-captain-carrot-hype.webp`.

```
Create the images NOW with your image generation tool. Do not reply with a plan or a summary of this message. Do not edit, create or delete any code or other project file.

Make 6 character sheets for the game KnifeCraft, one image per character, saved into the folder "Collection Assets/" with the file names given below.

STYLE (every picture): exactly the same hand as the two attached reference pictures of the carrot captain: a cheerful food character with big glossy eyes, soft brown outline, gentle
painted shading, warm top-left light, rich but not noisy colours. Friendly, funny, family-safe. Original characters only: no brand, film, game, meme or real person; nothing scary.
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
1. sheet-sensei-garlic.png: a plump white garlic bulb with purple streaks, a red headband with long tails, a dark brown martial-arts belt, a wooden spoon held like a staff. Calm, wise.
2. sheet-rockstar-chili.png: a glossy red chili pepper with a curly green stem like a punk hairstyle, star-shaped sunglasses pushed up on the forehead, a black studded wristband, a guitar-shaped wooden whisk.
3. sheet-queen-berry.png: a round red strawberry with a small gold crown on its leafy top, a cream ruffled collar, a short purple cape, a lollipop-like wooden sceptre. Regal and sweet.
4. sheet-wizard-broccoli.png: a broccoli with a bushy green head, a tall purple star-patterned wizard hat, a long white beard of tiny cauliflower puffs, a wand made from a cinnamon stick with a small glow.
5. sheet-dj-donut.png: a pink-iced donut with rainbow sprinkles (face on the lower ring, the hole above it), big black-and-orange headphones, a small gold chain with a cherry charm, one hand on a tiny record.
6. sheet-auntie-avocado.png: a halved avocado with the round brown pit as its tummy, half-moon glasses, grey curly hair in a bun, a knitted yellow cardigan, holding a small ladle. Warm and fussy.

When done, list the 6 files with their pixel sizes and say whether the background is real alpha or flat blue.
```

## 5. Codex prompt, Batch B (later)

Use the same message as Batch A (same STYLE, SHEET LAYOUT and BACKGROUND), attach the same two references plus one finished Batch A sheet, and replace THE CHARACTERS with:

```
1. sheet-detective-mushroom.png: a brown chestnut mushroom (plain brown cap, no spots), a tan trench coat, a checked detective cap, a brass magnifying glass. Curious and sharp.
2. sheet-cowboy-corn.png: a yellow corn cob with green husk leaves worn like a waistcoat, a brown cowboy hat, a red neckerchief, a looped rope made of spaghetti.
3. sheet-viking-potato.png: a sturdy brown potato with a bushy orange beard, a round metal helmet with two small rounded horns, a wooden pot lid as a shield, a wooden spoon. Big-hearted, not fierce.
4. sheet-astro-lemon.png: a bright yellow lemon in a white space suit with orange trim, a clear round helmet, a small silver jetpack with a puff of white cloud.
5. sheet-skater-radish.png: a pink-red radish with leafy green hair, a backwards green cap, knee pads, a small wooden chopping board used as a skateboard.
6. sheet-sleepy-cheese.png: a soft yellow cheese wedge with round holes, heavy half-closed eyes (wide awake in the "amazed" picture), a long striped nightcap with a pompom, hugging a tiny pillow.
```
