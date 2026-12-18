# Paige talks less (developer 2026-12-18)

Request: "currently paige conversation is too much, try to reduce it slightly and show only important and very important pop ups, and do not remove the essentials."

## What talks today (measured with `scripts/_paige-count.mts`, a rough simulation, one bubble per screen visit)

| Source | Where | Before |
|---|---|---|
| Paige's bubbles (`restaurant/assistant.ts` `ASSISTANT_BEATS`) | Kitchen / map, one per visit | 36 for a player who is short of money, 64 for a player with cash (27 of them the Second Floor reminders) |
| The Restaurant Guide card (`restaurant/restaurantGuide.ts`) | Kitchen, once a level, a put-off step comes back every 10 levels | 53 / 87 cards over the campaign (knife, board, Blacksmith, ranking, helper, cleaner, supplier ... again and again) |
| Praise after a 3-star mini-game round (`miniGamePraise.ts`) | next Kitchen | one for EVERY perfect round |

## Rule: two tiers, nothing else

- **VERY IMPORTANT** (always said, once): the introduction, the first pay, food running short, the routine games the game REQUIRES (check the delivery, Fridge Sort, stock the shelves, the daily sauce, the Fridge Check), the Second Floor's opening, the staff the game needs (Prep Cook, the cuisine's chef), the kitchen upgrade, the finale.
- **IMPORTANT** (said once, never repeated): Cleanliness opens, the Sauce Station's first showing, the Menu opens, the first two Second Floor reminders (at most 3 in the whole game), and Paige's praise for a perfect round only the FIRST time per game in a session (and the 3-in-a-row line).
- Everything else is cut. Each beat now declares its tier, and the guide card pops up only an allow-list of steps; `assistant-qa` fails a beat with no tier.

## Cut

Bubbles: `stock-up`, `ads-optional` (each ad button already says what it gives), `steak-knife`, `fish-board`, the system tips `fridge-freshness` (the Fridge Check tip says it), `dine-in`, `takeaway`, `full-operation`, `established`, `master`, `grand-service`; the six `milestone:*` cheers (the chests of Level 10 and 20 stay); the nine `rival:*` beats (the City Ranking card and the daily dare already name the next rival); the Second Floor reminders `new-machine` and `polish` and any reminder beyond the third.

Guide steps no longer POP UP: `knife:*`, `board:*`, `blacksmith` (optional upgrades; the Pre-Service Check asks for the REQUIRED tools), `prep-cook-cuts` (the `staff:*` card asks for the Prep Cook when the game needs one), `staff-first`, `cleaner`, `supplier`, `floor-machine2` (the required-upgrades check asks for every machine), `rank:*`. They are NOT deleted: Paige's notebook reads the same rules (`guideStepsApplying`) for its goals, so the player still finds them there when they open it. Only the card that pops up over the Kitchen (`guideStepFor`) is filtered (`popsUp`).

## Kept (the essentials)

Guide card: `achievements` (money waiting), `achievements-intro`, `floor-machine`, `floor-server`, `kitchen:*`, `fridge:*`, `staff:*`, `cleaning-supplies`.

Nothing that blocks START, nothing the Pre-Service Check asks for, no required game and no money moves with this change; "Tips: Off", the notebook and "Ask Paige" are untouched. No new save field: the cap on reminders counts the ids already kept in `business.assistant.seen`, and the praise limit is a per-session ref in `App.tsx`.

## Tests

`assistant-qa` (C9, I1, I8-I10, I17, new tier checks), `mini-game-praise-qa`, `restaurant-guide-qa`, `guide-reality-qa`, `rival-chefs-qa` and any suite that read a cut item are updated with RULE CHANGE notes, never weakened silently. New guards: every beat has a tier; the cut ids do not exist; the count over a simulated campaign stays under a ceiling.
