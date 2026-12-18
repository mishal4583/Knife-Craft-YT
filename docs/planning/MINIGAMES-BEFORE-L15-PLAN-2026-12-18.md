# Every mini-game introduced and played before Level 15; the Burger Festival at Level 6 (developer 2026-12-18)

Request: "every mini game to be introduced before level 15 and played before 15 itself, and the Burger Festival played mandatory at level 6 like that. Make a plan and implement it properly."

## How "required" works today (so the plan keeps its meaning)

`business/requiredPlays.ts` `REQUIRED_PLAYS`: a game with `beforeLevel: N` is listed in the "Before you open" routine of Level N and the Pre-Service Check blocks START until the player has played it once (no ad skip, no Prep Cook). A game OPENS at its `firstLevel` and the player is on that level when it opens, so "opens at N, required before N" means it is introduced and required in the same routine; "required before N+1" gives one level to meet it first (Car Park today: opens 12, required before 13).

## Today

| Game | Opens | Required before | Played how |
|---|---|---|---|
| Stock the shelves | 2 | 2 (only with supplies waiting) | a round |
| Check the delivery | 3 | 3 | a round |
| Fridge Sort | 5 | 5 | a round |
| Burger Festival | 5 | **11** | all 3 stages won |
| Sauce Station | 7 | never (daily duty from 10) | - |
| Fridge Check | 9 | 9 | a round |
| Car Park | 12 | 13 | a lot cleared |
| Unload the Van | **15** | **15** | a van emptied |
| Dessert Run | **18** | never | free play |

## The new schedule (one new game a level from Level 5 to 14)

| Level | Game | Opens | Required before |
|---|---|---|---|
| 5 | Fridge Sort | 5 | 5 |
| 6 | **Burger Festival** | 5 | **6** (was 11) |
| 7 -> 8 | **Sauce Station** | 7 | **8** (new: one finished round; the daily duty from 10 is unchanged) |
| 9 | Fridge Check | 9 | 9 |
| 12 -> 13 | Car Park | 12 | 13 |
| 13 -> 14 | **Unload the Van** | **13** (was 15) | **14** |
| 14 -> 15 | **Dessert Run** | **14** (was 18) | **15** (new: one plate WON) |

So every mini-game is open by Level 14 and has been played before the first play of Level 15. The Burger Festival's "mandatory at Level 6" means its routine step ("Win all 3 stages") appears in Level 6's Before-you-open and blocks Level 6's service until it is done (it still OPENS at Level 5, so the player gets Level 5 to meet it).

## Changes

1. **Constants:** `CRATE_FIRST_LEVEL` 15 -> 13, the van's first tier `from` 15 -> 13 (still the gentle first van), `DESSERT_RUN_FIRST_LEVEL` 18 -> 14, `FESTIVAL_REQUIRED_BEFORE` 11 -> 6.
2. **Two new required games** in `REQUIRED_PLAYS` / `RequiredPlayId`: `sauce` (before 8; done when a round has been finished: `sauceStationOf(save).rounds > 0`, or the first-play list) and `dessert-run` (before 15; done by a WON plate, recorded through `requiredGamePlayed`). The van is now required before `CRATE_FIRST_LEVEL + 1` (14) and Dessert Run before `DESSERT_RUN_FIRST_LEVEL + 1` (15).
3. **The routine:** `deliveryFlow.ts` gets the `REQUIRED_STEP` rows for the two new games (the Sauce Station's own "Make today's sauce" step is reused; Dessert Run gets a `dessert` step) and their place in the order.
4. **Dessert Run must stay passable** (production rule for a required game: "every level solvable by construction; a mistake never blocks"): its first plate is the list's first, easy dessert (proved winnable by `dessert-run-qa`), "Try again" is one tap, and after two jams a rewarded pass `dessert_run_pass` (once a day, counts as done, no stars/Hype/money) is offered exactly like `van_pass`.
5. **The screens:** `DessertRunGame` reports a win through `onPlayed` and shows the pass; `ScreensRouter` passes `required` / `onPlayed` as it does for the van.
6. **Nobody is sent back:** a save that already finished Level `beforeLevel` (or later) is never asked (`wasPast`); the new ones only affect players who have not reached those levels yet.
7. **Docs and tests:** CLAUDE.md "Required games" (the list), HANDOFF, REFERENCE, this plan. Tests that hard-code 15 / 18 / 11 (`required-plays-qa`, `mini-games-qa`, `crate-dispatch-qa`, `dessert-run-qa`, `level-teaser-qa`, `poster-qa`, `festival-*`, `car-park-qa`, ...) are updated with RULE CHANGE notes. New guards: every mini-game opens by Level 14 and is required by Level 15 (`required-plays-qa`); the festival is required before 6; the sauce and Dessert Run games can be played to completion; the Dessert Run pass.

## Not changed

Rewards (Hype, Reputation, festival purses), the festival's own gentler-after-a-loss help, the other festivals' unlocks (5 services after the previous one's third win), the games' boards and their difficulty tiers beyond starting earlier (the van's later tiers and the dessert list simply stretch over two and four more levels).

## Risks watched

The festival's cash prizes now arrive about five levels earlier ($500 for the Burger); `restaurant-final-economy-qa` and `required-upgrades-qa` F1 must still pass. Level 12-15 carry one required game each, so the Pre-Service Check's own required purchases (kitchen at L11, machines from L12) are checked for a player who buys nothing optional.
