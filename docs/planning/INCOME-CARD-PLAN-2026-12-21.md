# Income card (Second Floor Income / ad bonuses), 2026-12-21

Developer's request: "make the second floor income card like this" (their mock-up: a cream card in a gold frame, a glowing little house over a green ribbon
"Second Floor Income", a red close button, the moon, "WELCOME BACK!", the amount in a gold pill between a pile of coins and a money sack, a line of text,
a green "Collect Second Floor - $X" button and a cream "Later").

## What was built (code, all in)

`src/components/kc/ads/AdBonusSheet.tsx` (+ `adBonusSheet.css`, all classes `ab-`, + `incomeArt.ts`) is the ONE sheet of every ad bonus, so the new frame applies to
welcome back, daily gift, found cash, level bonus, shortfall, Second Floor x2, flood, VIP guest, skip ahead and rush hour, plus the "added" card. Presentation only:
every amount, button word, test id, arming delay (600 ms) and rule is the old sheet's.

| Part | Welcome back (the mock-up) | Other kinds |
|---|---|---|
| Top picture | the house (painted piece when it exists, else the house icon) on a soft glow | the kind's own icon (gift, trophy, cart, ...) |
| Ribbon | "Second Floor Income" when the floor holds money, else "Welcome back" | the kind's title (Daily gift, Found cash, ...) |
| Under it | the moon, "WELCOME BACK!" between two gold rules | nothing |
| Amount pill | the FREE money waiting (floor + tables); the ad's extra is only on its own button | the amount |
| Sides | coins pile left, money sack right | none |
| Line | "Your second floor has earned income while you were away!" | the old line |
| Buttons | green "Collect Second Floor - $X" (+ tables), gold ad button, cream "Later" | green Take / Watch, cream No thanks |
| Close | the game's red round X (48 px), Esc through `useEscapeClose`; neither works while an ad is on screen | same |

It sits in `FitInBox` (never cut off; below a 0.8 shrink it drops the picture, moon and sides). Guard: `scripts/income-card-qa.mts`; browser shots: `tools/e2e/incomecard.mjs`
(`tools/e2e/out/income-*.png`).

## Art: what is still stand-in, and the Codex prompts

The mock-up's painted pieces do not exist in the game yet. Until they do, the card shows small icons from `public/icons` (house, coin x3, money sack), which
read as clip-art next to the mock-up's lighting. Three transparent WebP pieces, each ~2x the on-screen size so they stay sharp on a phone:

| File (`public/business/incomecard/`) | Size | Shown at |
|---|---|---|
| `house.webp` | about 360 x 300 | 150 x 118 on top of the ribbon |
| `coins.webp` | about 320 x 280 | 74 x 84 on the card's left |
| `bag.webp` | about 320 x 280 | 74 x 84 on the card's right |

To switch one on: drop the file in `public/business/incomecard/` AND add its name to `INCOME_ART_FILES` in `incomeArt.ts` (`income-card-qa` C1 checks every
name has its file). Convert the PNG with the project's usual WebP step (quality ~88, alpha kept). The house shows only on the welcome-back card; the other kinds keep their icon.

### Codex prompt (one image with three pieces, then cut apart; or three separate images)

> Create three separate game-UI illustrations for a cozy cooking game, painted in the same warm, soft, slightly glossy hand-painted style as a mobile casual game
> (like Cooking Diary / Cookie Run UI art): rich warm colour, soft rim lighting, gentle outlines, no text, no letters, no numbers, NO sparkle stars, NO four-pointed
> twinkles, no characters. Each piece on a fully TRANSPARENT background (or a flat pure #00ff00 background that can be removed cleanly), nothing cropped, generous
> empty margin, a soft drop shadow under each piece only.
>
> 1. **house**: a small charming two-storey wooden bistro house with a terracotta-red tiled roof, a chimney, warm lit arched windows with white frames, a tiny
>    flower-box balcony with a few green leaves at the front. Three-quarter view, slightly from above. A soft golden glow behind and around it (baked in, subtle).
>    About 360 x 300.
> 2. **coins**: a neat pile of shiny gold coins (a tall stack on the left plus two or three loose coins leaning against it, one coin standing on edge), each coin
>    plain with a raised rim and a simple embossed crown or leaf mark (NO star), sitting on a folded red-and-white gingham picnic cloth with a worn wooden board
>    edge underneath; a tuft of fresh green basil/mint leaves behind the pile on the left. About 320 x 280.
> 3. **bag**: a plump burlap/canvas money sack tied at the neck with a rope, a small cream-and-gold chef's hat (toque) sitting on top as if the sack wears it, a white
>    chef's-hat badge printed on the sack's belly, a small stack of gold coins spilled at its foot on the right, a few green leaves at the back right; sitting on a
>    matching gingham cloth corner. About 320 x 280.
>
> Keep the gold identical across coins and bag (warm yellow-gold with orange shading and a pale-yellow highlight), the greens identical (fresh leaf green), the
> reds identical (tomato red gingham). Same light direction (top-left) in all three.

## Rules kept

No emoji hero, no sparkle star or four-pointed twinkle (the mock-up's moon has small stars: left out), text >= 12.5 px, touch targets >= 48 px, scoped CSS,
no sound, reduced motion stops the entrance and the glow's turn. The ad button keeps its 📺 words (browser tests tap them) and its Reputation line.

## Open

- Paint and add the three pieces above (the card is complete without them).
- Retest on a real phone and in YouTube's test tool.
