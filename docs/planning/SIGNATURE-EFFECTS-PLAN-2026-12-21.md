# Signature effects: one unique effect for every cutting board and every knife (developer 2026-12-21)

Request: "add one unique effect to each and every cutting board and knife, let the old effects be there itself but add one more unique one, and when expensive cutting boards and knives are used let the effect also be premium and distinguished; make a proper design and colour plan that suits the cutting board, stylish; if assets are needed give a Codex prompt; then screenshots of every effect."

## 1. What was built

- **Data** `src/game/config/signatureFx.ts`: one `Signature` per board (8) and per knife (8): a name, a one-line motif, a three-colour palette and 2 to 5 "layers" (shape, count, colours, speed, gravity, life, size). **Renderer** `src/game/scenes/signatureFx.ts`: paints the shapes once (white canvases, tinted per piece), moves them every frame, caps them at 150. **Hooks** in `PreparationScene.ts`: made with `KnifeFx`, reset with it, updated every frame, fed on every cut (`onCut(cutPoint, { perfect, last: stepDone, axis })`) with the board and knife the scene holds.
- **The old effects stay untouched** (the blade's glint, juice and tier heat in `knifeFx.ts`, the stage's glowing edge and swirls in `cutStage.ts`, the tomato splash). The only change in `knifeFx.ts` is that a tier 2 or 3 knife's afterimage takes the knife's own colour (`setSignatureColor`).
- **Looks only**: nothing reads a save, money, a cut or a grade (guard `scripts/signature-fx-qa.mts` C1, C2). Reduced motion draws nothing. No sound (recorded audio only). No four-pointed stars (developer 2026-12-19, "it looked like an AI logo"): every shape is a chip, leaf, sheet, drop, bubble, ring, shard, seed, soft glow or a line of light.
- **What each cut draws**: a soft bloom of the item's own colour (so every item is told apart at once), the board's layers and the knife's layers. A perfect cut draws 1.4x, a step's last cut 1.8x.

## 2. Premium follows the price

`signatureTier(price)`: **tier 1** under $800, **tier 2** $800 to $1,799, **tier 3** $1,800 and up. A new board or knife needs no extra rule.

| | tier 1 | tier 2 | tier 3 |
|---|---|---|---|
| pieces per layer | x1 | x1.35 | x1.8 |
| life | x1 | x1.12 | x1.25 |
| impact bloom | 115 px | 140 px | 170 px |
| extra layers (`minTier: 2`) | no | yes | yes |
| halo ring on a step's last cut | no | yes | yes |
| board's own light drifting along its edge while you cut | no | a little | yes |
| knife's afterimage in its own colour | no | yes | yes |

Items by tier (price in the catalog): **tier 1** Walnut ($0), Maple ($300), Herb Garden ($500), Marble ($750), Chef's, Santoku ($350), Nakiri ($700), Paring ($500); **tier 2** Dark Oak ($1,000), Copper ($1,500), Bread ($850), Cleaver ($1,100); **tier 3** Butcher's Block ($1,800), Seafood Slate ($2,000), Damascus ($1,800), Obsidian ($2,200).

## 3. Design and colour plan

Rule: the effect is the board's or the knife's own MATERIAL, in colours taken from it, and it must read on its own board (a pale effect on a pale board gets a dark outline, which the painted pieces have).

### Boards (shape = where the material comes from, colour = the board's own tones)

| Board | Name | Look | Main / accent / light |
|---|---|---|---|
| Walnut | Wood Chips | warm wood curls pop off the cut, amber dust | #E6B27A / #C98A52 / #F2D3A0 |
| Maple | Maple Drift | autumn maple leaves float down, swaying | #D9531E / #E6892A / #F2B84B |
| Herb Garden | Sprout Pop | green sprouts pop up, a puff of pollen | #7FA06D / #4F7A3A / #B7D98A |
| Marble | Vein Light | thin white-blue light runs out like veins, crystal dust, a ring | #F2EDE4 / #BFD6F0 / #FFFFFF |
| Dark Oak | Ember Drift | deep amber embers rise, a wisp of smoke | #FFB45A / #E2701C / #402C17 |
| Copper | Copper Ring | a bright copper ring spreads, hot sparks arc; a second ring at tier 2 | #E0AA5C / #FFD9A0 / #C6813F |
| Butcher's Block | Heavy Thud | chips fly, a ruby shock ring rolls out twice, crimson sparks; ruby light drifts along the edge | #B3262E / #E8594F / #E0B88A |
| Seafood Slate | Tidal Ripple | bubbles rise, water drops fly, a double ripple; aqua light drifts along the edge | #35A7C4 / #7FE0E8 / #E9FFFF |

### Knives (shape = what the blade does, colour = the steel and the food it is made for)

| Knife | Name | Look | Main / accent / light |
|---|---|---|---|
| Chef's | Clean Seam | a thin white-gold line of light runs along the cut, silver flecks | #C9CFD6 / #FFE9A0 / #FFFFFF |
| Santoku | Cool Draft | thin cool-blue streaks of air lift off the hollow edge | #9BD0F0 / #E6F6FF / #FFFFFF |
| Nakiri | Jade Sheets | thin jade sheets, like perfect vegetable slices, flutter down | #6FCB86 / #A8E6A1 / #D8F8D0 |
| Paring | Cherry Pips | a tight pop of cherry-pink pips and a small ring | #FF6F91 / #FFD1DC / #FFFFFF |
| Bread | Golden Crumbs | golden crumbs and seeds scatter, a warm halo at tier 2 | #E8B65A / #F6DFA0 / #B77B2D |
| Cleaver | Anvil Ring | a shock line runs both ways along the seam, orange sparks, dust | #FFB347 / #FFD9A0 / #D8D2C8 |
| Damascus | Watered Steel | rippled rings of watered steel (silver-blue, gold edge), fold-lines of light | #8FA9C7 / #DDE8F5 / #FFE9A0 |
| Obsidian | Void Glass | glassy violet shards with a crimson edge in a dark glow, violet embers rise | #7A3CFF / #B678FF / #FF4D6D |

Two items never share a name, a palette or a layer recipe (`signature-fx-qa` A3 to A5). Pairing: a board and a knife both draw, so a pairing like Obsidian on Seafood Slate shows violet shards over aqua ripples; the bloom is deliberately soft so the two do not wash each other out.

## 4. Numbers worth knowing

All sizes are in scene px (540 wide); `VISUAL` multiplies size 2.4x, speed 1.6x and spread 2.4x so a recipe written small reads on a phone next to the old effects. At most `MAX_PARTICLES` = 150 pieces live; none lasts more than 3 s; none is bigger than 120 px before `VISUAL` (QA D5). A premium board's edge light spawns 3 to 4 soft pieces a second at most.

## 5. Tests and screenshots

- `scripts/signature-fx-qa.mts`: A every board and knife has one signature and its own look; B tiers follow the price, tier 3 draws more and glows, every tier-3 board has its edge light and no tier-1 board has one; C looks only (no save, money, grade or stat); D reduced motion, particle cap, no star shape, no sound, size and life limits; E wired in the scene with the old effects still there.
- `tools/e2e/signaturefx.mjs` (`KC_SIG=chef,obsidian` to pick): equips each item on a fresh player's first cut (a board with the starter chef's knife, a knife on the starter walnut board), makes two cuts and shoots the board at rest and the cuts: `tools/e2e/out/sigfx-<board|knife>-<id>-{rest,cut1,cut2,cut3}.png` (cut3 is the second cut's effect, the clearest).

## 6. Assets: none needed; optional Codex polish

The effects are drawn in code, so nothing is missing and nothing waits on art. If you want painted particles instead of the drawn shapes (a richer, hand-painted look, the same hand as the rest of the game), order this one sheet. I wire it by swapping the white canvases for the sheet's cells (tinted the same way), so the colours stay in the data.

```
Create the image NOW with your image generation tool. Do not reply with a plan. Do not edit, create or delete any code or project file.

Paint ONE sprite sheet, 2048 x 2048 px PNG, TRANSPARENT background, a 4 x 4 grid of 512 x 512 cells, each cell holding ONE small game-effect particle, centred, filling about 70 % of its cell, in a glossy hand-painted soft-3D cartoon style, warm key light from the top left, a thin darker rim so it reads on both pale and dark boards. Draw every particle in plain WHITE-to-light-grey shading (no colour at all) so the game can tint it; keep the highlights pure white and the shadows a mid grey.

Row 1: (1) a curled wood chip; (2) a pointed maple leaf with a centre vein; (3) a small two-leaf sprout; (4) a faceted crystal sliver.
Row 2: (5) a glowing round ember with a soft halo; (6) a thin elongated hot spark with a tapered tail; (7) a chunky wood chip with a flat cut face; (8) a glossy water drop.
Row 3: (9) a transparent bubble with one white highlight; (10) a thin rounded green-slice sheet; (11) a round berry pip with one highlight; (12) a wheat seed or crumb.
Row 4: (13) a sharp glassy shard with a bright edge line; (14) a rippled wavy ring (watered-steel pattern), thin; (15) a soft smoke puff; (16) a long thin streak of light, tapered at both ends.

BANNED: any text, letters, numbers, logos, watermarks, frames or borders, four-pointed stars or sparkle shapes of any kind, emoji faces, a background of any colour, drop shadows that leave the cell.
```
