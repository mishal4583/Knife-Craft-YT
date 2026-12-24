# Real cooking, festival style (plan V2, 2026-12-24)

Developer: "need almost realistic cooking like festivals not just grill tapping or oven stop button". **Steps 1 to 5 are BUILT (2026-12-24), steps 6 and 7 are not.** Replaces the first plan of the same day (one
short gesture a dish). Dish data: `COOKING-METHODS-ANALYSIS-2026-12-24.md`.

## 1. The idea

After the last cut the player walks to **the stove** and cooks the dish as it is really made: heat the pan, put things in **in the right order**, flip or toss, season, keep an eye on
**two things at once**, then plate it up and send it out. The six films go.

A round on the stove, *Steak Pepper Stir-Fry* (Level 48, its real ingredients):
1. The bowls the player has just cut stand on the counter: steak, pepper, carrot, garlic, ginger, spring onion.
2. Tap the oil: the wok heats, the oil shimmers.
3. Garlic and ginger in: they sizzle and turn golden fast (they burn first).
4. Steak in, spread out; swipe to toss when one side is brown.
5. Pepper and carrot in; toss again. Soy sauce.
6. Everything done together: tip the wok onto the plate, spring onion on top, ring the bell.

## 2. What makes it real

| Real cooking | In the game |
|---|---|
| Order matters | Carrot needs longer than spinach. The order card shows the order; put in late, a thing is still pale when the rest is ready |
| Every food has its own time | Each ingredient browns by itself: raw, cooking, golden, overdone, burnt (the festival's phases) |
| Heat | The pan must be hot before food goes in; low / high flame on the pot and the pan from mid-game |
| Turning | Steak, chicken and fish are flipped; a wok is tossed; a pot is stirred |
| Two hands | Steak on the grill **while** the carrots are in the pan (from Level 15) |
| Seasoning | Oil, salt, soy sauce, stock, curry spice: tapped or shaken in when the recipe says so |
| Plating | Food goes to the plate piece by piece, the fresh things (lemon, basil, cucumber) last |

**Free basics:** oil, salt, pepper, soy, stock, spice and rice always stand on the counter. They are never bought and never run out, so nobody is asked for something they do not have.

## 3. The stove

One screen, the same place in every level: the order card on top, **two burners and an oven** in the middle, the cut bowls and the basics below, the plate in front.

| Cookware | Dishes | How it is worked | Example |
|---|---|---|---|
| Grill | 29 | lay on, flip each piece, take off | Sliced Ribeye Plate, Korean steak plates |
| Pan | 24 | oil, lay in, flip or shake, butter, take off | Salmon & Asparagus, garlic mushrooms, onion rings |
| Wok | 26 | very hot, add in order, toss, sauce | Thai Basil Chicken, stir-fries |
| Pot | 22 | fry the base, add, pour stock, stir, simmer | curries, soups; boiled potato and turnip |
| Oven | 6 | lay on the tray, bake, **then top it** | bruschetta: bread baked, then tomato and basil |

That is 107 dishes. 94 of them have two or more ingredients that go on the heat, so there is real work to do; the other 13 have one (often chicken in two cuts or with a fresh side).
The 60 cold dishes (48, and 12 that could go either way) get the **plating** part only: arrange, dress, garnish, send.

## 4. How it grows

| Levels | New | Time at the stove |
|---|---|---|
| 1-2 | Plating only; the Level 2 potato pot runs by itself | about 5 s |
| 3-5 | Oven: bake the bread, then top it | about 12 s |
| 6-14 | Grill: lay on, flip, take off, plate | about 15 s |
| 15-22 | Pan and wok; two cookers at once | about 20 s |
| 23-40 | Pot: base, spice, stock, stir, simmer (the curry levels) | 20 to 25 s |
| 41-70 | Long wok recipes, sauces, tighter golden time | about 25 s |
| 71-91 | Any mix; late game: **two orders on the stove together** | 25 to 30 s |

Times are starting values, to be tuned by playing. The screen always says the next step in plain words, at every level; it gets harder through time, count and heat, never by hiding a step.

## 5. Mistakes and results

- **Overdone** food can still be served. **Burnt** food goes in the bin and the player takes a fresh portion from the same bowl: it costs time, never stock or money. The round can always be finished.
- **1 to 3 cooking stars:** doneness, order and plating. They stand beside the knife grade on the Knife Report.
- The knife grade, the pay and the stock do not change. A **"Chef's tip"** for three cooking stars is worth having now that cooking is real work, but the campaign economy is a frozen
  baseline: it comes as its own step, after the simulation (section 9).

## 6. Pace of the whole game

- 118 of the campaign's 185 orders are cooked dishes, plus about 114 optional guest orders (simulated). At about 25 s each that is roughly 50 minutes more play in the levels and up to as much again with the guests.
- Guests' patience and arrivals **stop while the player is at the stove**, as other kitchen work does today.
- The second plate of the same dish in one service is quicker: the pan is already hot.
- The hired **Prep Cook** and auto service cook by themselves. Later the hired **Line Cook** takes one burner ("I'll watch the carrots").
- Replays of a finished level keep a "Let the cook do it" button.

## 7. How it is built

- `game/cooking/cookData.ts`: 32 ingredients (time on each cookware, how fast they burn, flip or not) and the free basics.
- `game/cooking/cookRecipes.ts`: each dish's steps. Built by rule from its cookware and ingredients (base, long-cooking, protein, quick greens, sauce, fresh finish), with hand-written steps where the rule is
  not good enough. QA reads all 107: every ingredient used once, nothing raw served, every dish finishable.
- `game/cooking/cookLine.ts`: the pure rules, `act` and `tick` like `festival/kitchen.ts`, using the same cooking phases. New, not the festival file itself: a festival has customers, a rival and fixed menus.
- `components/kc/cooking/`: the stove screen, portrait and landscape from the start. Art from the festivals where it fits.
- `Preparation.tsx`: opens the stove where the film starts today. The cut's grade is already final there.
- Pause, ads, Reduced motion and sound rules as in the festivals. No new save field until stars are kept (then one nested optional field).

## 8. Art and sound

- **Already in the game:** steak, salmon and tofu in four states (raw, cooking, cooked, burnt), a wok, a pot, plates and bowls, sauces, smoke, hands, and the sizzle.
- **To paint after the prototype is approved:** chicken in four states; the other heated ingredients as cut piles, raw and cooked (about 28 x 2); the stove in upright and wide; grill and pan; about 8 basics.
  Roughly 75 pictures, with Codex prompts written then.
- **To find (CC0):** pot bubbling, wok toss, a flame lighting, a pour.
- The six films leave when the last cookware is in: 18.4 MB less in the build.

## 9. Order of work

Each step can be released alone; a dish whose cookware is not ready keeps its film.

1. **Prototype, plain or borrowed art, three dishes:** Sliced Ribeye Plate (grill), Steak & Carrot Plate (grill + pan at once), Steak Pepper Stir-Fry (wok). Opened from a test link, not in the
   levels. The developer plays it on a real phone. Nothing is painted before it feels good.
2. **Grill and pan** in the levels (53 dishes).
3. **Wok** (26 dishes).
4. **Pot** (22 dishes).
5. **Oven with toppings, and plating for the cold dishes;** the films are removed.
6. **Chef's tip and saved cooking stars,** after the economy simulation.
7. **Two orders at once** in the late levels, and the Line Cook's help.

**Checks each step:** simulated newcomer, average and skilled players (as in `festival-human-qa`) finish every dish and land in sensible star bands; the campaign economy has not moved;
browser tests on phones, tablet and landscape; film tests change with a RULE CHANGE note when the films go (CLAUDE.md §9 too).

## 10. Risks

- **It could feel like the festivals twice.** Differences: the player cooks what they have just cut, one dish with care instead of a crowd against a rival, and the steps are a real recipe.
- **Too long for people who came to cut.** That is why times start short, and why the prototype is played before the rest is built.
- **Slow phones:** many browning pieces. One picture per pile, at most two cookers, tested on a weak phone in step 1.
- **Work:** much bigger than the first plan. The 107 recipes are the largest part, so they are made by rule and checked by QA.
