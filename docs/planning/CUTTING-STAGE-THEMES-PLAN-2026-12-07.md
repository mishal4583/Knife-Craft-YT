# Cutting stage: colours, ingredients and timing (developer 2026-12-07)

The developer sent four pictures (a glowing board with a ribbon) and asked for the cutting effects to look like them, with a plan for which colour
goes with which ingredient and when.

**Status:** built and in the game, drawn by code. **Changed 2026-12-07 (developer):** no ribbon and no chef's hat; the word is plain lettering above the board. The ribbon rows, the hat and the Codex art for them below no longer apply (the leaf sprigs on the board stay).

## The one rule

**Colour says WHAT you are cutting. Decoration says HOW WELL. Purple is the reward for ten in a row.**

## The four looks

| Look | Picture | Edge light | Ribbon | Board tint |
|---|---|---|---|---|
| Garden Gold | green ribbon, gold edge | `#FFC23D` | `#357F49` → `#123A20`, trim `#EAC562` | `#2A1604` |
| Fresh Sage | pale green | `#A9E15F` | `#86AD6A` → `#3B5B2F`, trim `#ECE6AA` | `#18220A` |
| Royal Wine | burgundy with a chef's hat | `#FF9A2E` | `#A42C48` → `#47091C`, trim `#F3C55C` | `#3A0412` |
| Neon Night | blue ribbon, violet edge | `#C44DFF` to `#37C8FF` | `#3B78EE` → `#10286E`, trim `#F3C55C` | `#17042F` |

## Which ingredient gets which

| Look | Ingredients (all 57 are covered) |
|---|---|
| **Royal Wine** (7) | chicken, steak, salmon, eggplant, beetroot, grapes, pomegranate |
| **Fresh Sage** (19) | basil, parsley, cilantro, cucumber, zucchini, broccoli, celery, lettuce, cabbage, spinach, asparagus, green bean, fennel, artichoke, pea pod, spring onion, avocado, kiwi, lime |
| **Garden Gold** (31, everything else) | bread, baguette, cheddar, mozzarella, butter, tofu, garlic, ginger, tomato, carrot, onion, potato, sweet potato, mushroom, pepper, chilli, corn, cauliflower, radish, turnip, pumpkin, strawberry, apple, orange, lemon, pear, peach, pineapple, watermelon, mango, coconut |
| **Neon Night** | no food of its own |

Why: meat and fish read as a main course (wine and the chef's hat), greens and herbs read as fresh, and the warm gold suits everything else.

## When it happens (clean cuts in a row on the current ingredient)

| Cuts | What the player sees |
|---|---|
| 1 to 3 | The normal board. Knife shine and crumbs only |
| **4** | The board darkens a little, its edge lights up, a few twinkles, the ribbon with a word and small bursts of light |
| **7** | Two light swirls round the food, more twinkles, leaf sprigs, a bigger ribbon. Meat and fish add the chef's hat |
| **10** | Neon Night, whatever the food: violet-blue edge and swirls, the blue ribbon, the most light |
| Golden cut | "GOLDEN CUT!" on the gold ribbon, whatever the food |
| Next ingredient | Back to the plain board; the next colour follows the new food |
| Plating | Everything fades away |

Fever (5 in a row, once an order) keeps its own gold trail and banner. It does not turn the board purple: it comes so early that a single steak
would hardly ever have shown its own colour.

## What does not change

- No cut, grade, score, pay, Reputation or save is touched.
- The player's own board is tinted, never replaced. A worn blade trail (Collection) still colours the edge light.
- Settings > Calm cuts, Reduced motion and the "juicy" feel level show none of it. "Unhinged" shows it a little stronger.

## Also changed to match the pictures

- The cream wash painted over every board is lighter, so wood looks like wood.
- The white flash on a dish's last cut is half as strong (it washed the food out).
- Bread, cheese and hard vegetables throw a few angular crumbs.
- The cut-progress dashes fade while a ribbon is up (they ran through the word).

## Code

`src/game/config/cutThemes.ts` (colours, ingredients, timing) and `src/game/scenes/cutStage.ts` (drawing). Guard: `cut-feel-qa` M.
To move an ingredient to another colour, edit `SAGE_FOODS` / `WINE_FOODS` there.

## Optional painted art (Codex prompt)

The ribbons, leaves and hat are drawn by code today: clean, but flatter than the pictures. Paste this into Codex for painted versions:

```
Create 8 game UI art pieces for a cozy cooking game, saved as PNG with a REAL transparent background into the folder "Cutting Stage Assets/".
Style: glossy hand-painted mobile-game art, warm kitchen light, soft bevels, thin dark outline, matching a polished casual cooking game.
Absolutely NO text, letters, numbers, logos or watermarks anywhere. No background, no drop shadow outside the object, no checkerboard.

Ribbons, 1200 x 380 each: a wide, gently arched banner seen straight on, swallow-tail ends folded behind, a gold trim line, a few small gold
sparkle studs. The middle 70% of the width must be a smooth, calm surface (the game writes a word on it). All four have the SAME shape and
size and sit at the same place on the canvas.
1. ribbon-garden.png  deep forest green (#357F49 to #123A20), warm gold trim (#EAC562)
2. ribbon-sage.png    soft sage green (#86AD6A to #3B5B2F), pale cream-gold trim (#ECE6AA)
3. ribbon-wine.png    burgundy wine red (#A42C48 to #47091C), rich gold trim (#F3C55C)
4. ribbon-neon.png    royal blue (#3B78EE to #10286E), gold trim (#F3C55C)

Leaf sprigs, 500 x 860 each: ONE curved sprig for the LEFT side (stem starting bottom right, curving up and slightly inwards), 7 to 9 leaves.
The game mirrors it for the right side.
5. sprig-garden.png   gold laurel leaves mixed with a few green olive leaves
6. sprig-sage.png     fresh green olive leaves with two pale cream leaves
7. sprig-wine.png     all gold laurel leaves

Crest, 480 x 420:
8. chef-hat.png       a plump white chef's hat with a thin gold band, soft shading, seen straight on
```

When the files are there: shrink to WebP (about 40 KB each) into `public/fx/cut/`, and load them in `cutStage.ts` in place of `ribbonKey`,
`sprigKey` and `hatKey`, keeping the painted-by-code versions until they have loaded.
