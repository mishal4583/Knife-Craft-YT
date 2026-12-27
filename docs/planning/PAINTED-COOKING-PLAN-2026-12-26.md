# Painted cooking: six real kitchens at the stove (plan, 2026-12-26)

Developer: "Make the cooking in the campaign levels properly designed with proper assets, referring to the kitchen in the map and the kitchen cutting area; 6 designed cooking areas for the 6 upgraded
kitchens ... the made dish should match the served food assets ... do not make the assets too much cartoonish like right now." Concept picture: `Cook Assets/painted/reference/concept.png` (a copper pot on a steel and gold hob).

**Status: BUILT 2026-12-27 (all six kitchens at once, all 29 pictures came together).** It replaces the cartoon kitchens and flat food of 2026-12-24 (RULE CHANGE of "festival look at the stove", REFERENCE "The stove").

## 1. What is wrong today

| Seen | Why |
|---|---|
| The stove looks like another game than the kitchen the player just cut in | The six `k1`-`k6` stoves are drawn by script: thick outlines, flat colours, small clip-art shelves |
| The food looks like plastic | Codex painted it well; `cook_art.toon()` then removes the texture and makes it 16 % more saturated and brighter |
| The plate does not look like the dish that is served | The plate is a pile of loose pieces on a gold-rimmed plate; the served dish is a painting on a white plate with a blue rim |

## 2. The look to match

Taken from the pictures already in the game (`landscape-art/true/kitchen-01..06`, `map-*`): cream plaster, **sage-green panelling**, dark oak shelves, copper pans on a rail, clay pots with herbs, an arched
window with warm sun from the LEFT, a black range with brass knobs; on the map a steel hood and hanging lamps. Soft painted light, real materials, **no black outline**.

## 3. The six cooking areas

The same corner of the same restaurant, a little richer each time, as in the cutting area. The numbers are the level whose service requires the kitchen.

| | Kitchen (level) | Wall | Counter | Hob | Cookware and bell |
|---|---|---|---|---|---|
| 1 | Humble (1) | bare plaster, sage panel, one shelf, three copper pans, two herb pots | worn oak | small black iron hob, iron knobs | thin steel pot, plain iron pan, tin trays, small brass bell |
| 2 | Growing (11) | two shelves of jars, more tools, more herbs | clean oak | black enamel hob, brass knobs | steel pot with copper base, steel trays |
| 3 | Established (20) | ivy, open recipe book, knives, dried wreath | thick butcher's block | brushed steel hob, brass knobs | copper pot, black pan with brass rivets |
| 4 | Neighborhood Café (36) | plates on the rack, first hanging lamp, cream tiles behind the hob | walnut with a brass edge | steel hob with a brass line | polished copper, brass handles |
| 5 | Flourishing Café (52) | two lamps, flowers, pass-through to the warm dining room | dark green-grey stone | steel and brass, small chef's-hat plate | copper and brass, polished steel trays |
| 6 | Grand (70) | carved wooden hood, stone arch, full copper rail, candle-warm light | black marble with gold veins | **the concept picture**: steel and gold, crest plate, gold knobs | copper with gold handles, gold bell on a leather base |

## 4. The dish that is made IS the dish that is served

1. The empty plate is the served plate: white, thin blue rim (not the concept's gold rim, because all 221 served dishes have the blue one).
2. Food is tipped from the pan in its own painted pieces. When the last piece lands, a puff of steam passes and **the dish's own painting (`public/dishes/<id>`) stands on the plate**: the same picture the guest gets.
3. Dishes whose meat is cut after cooking (45) show the painting after the last cut. Cold plates and toasts (87 of 221) do the same after their last ingredient.
4. A script prepares the paintings for the counter, the originals stay: taken again from the 2048 px sheets at about 480 px (today 320), **52 of 221 plates stand tilted and are turned level**, and the pale shadow
   painted under each plate is replaced by a real one (on a dark counter it shows as a white edge).

## 5. Food in the pan

- The ten Codex food sheets are used **as painted** (no `toon()`), with the dark line round them thinned.
- **The piece in the pan has the shape the player cut** (found 2026-12-27 by reading every recipe): today garlic is always slices although 23 dishes mince and 6 smash it, ginger is sticks although 16 mince it,
  onion is rings although 13 chop it, tomato is slices although 10 dice it. `cookRecipes.ts` picks the food's look from the recipe's cut; rules and timing do not change.
- Seven new sheets for cooked food (missing foods, missing cuts, pumpkin and sweet potato without their skin) and two for fresh food, which is nearly all stand-ins today.
- The raw to burnt stages, timing, stars, meat rules and pay do not change.

## 6. How it is built

- Each kitchen gets one painted **station picture** (wide) and one (upright): wall, counter and a hob with an EMPTY top. Burners, pots, trays, bottles, bell, plate and cloth are separate pieces the game places,
  so one pan stands in the middle, a grill and a pan stand side by side, and every window from 9:32 to 32:9 works.
- `stoveLayout.ts` takes its lines (back of the counter, front of the hob, front counter) from the picture; `stoveDraw.ts` draws the new pieces and the plate change; the rules in `cookLine.ts` are not touched.
- Live touches, none under Reduced motion: burner flame, steam, a warm light on the pot, the window light.
- Only the player's own kitchen is downloaded (about 0.6 MB); the old `k1`-`k6` pictures go out in the same change.
- Guards: `cook-line-qa` (art part gets the new rules: no `toon` pass, each kitchen complete, the finished plate is the dish's file), `cookline.mjs` (seven windows), `cooklevel.mjs`, `cookmeat.mjs`, design audit.

## 7. Order of work

1. **Codex makes batch 1** (5 pictures: Humble only). I build Humble completely with it: station, cookware, food as painted, the served dish on the plate.
2. **You play Level 1 to 10 on a phone and say if this is the look.** Nothing else is generated before that.
3. Codex makes batch 2 (food, 9 pictures), then batch 3 (the other five kitchens, 15 pictures), one kitchen at a time if the limit is short: a kitchen that has not come keeps the nearest finished one.
4. All tests, screenshots of the six kitchens, your yes, then commit.

# The assets: 29 pictures

The one list, with every prompt: `PAINTED-COOKING-CODEX-PROMPTS-2026-12-27.md` (Batch 1: 5, Batch 2: 9, Batch 3: 15). Pictures go in `Cook Assets/painted/`.
Not needed: served dishes, steam, smoke, hand, stars, and what is right on the ten old food sheets. The rest of the game misses nothing (every earlier prompt file compared with the files on disk, 2026-12-27).
