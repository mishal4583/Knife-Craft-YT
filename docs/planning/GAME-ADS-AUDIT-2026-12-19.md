# Rewarded ads and "continue" options in the mini-games and festivals: audit and plan (developer 2026-12-19)

Request: "check for rewarded ad or game over continue watch ad and other ad options for mini games and festivals and make a good plan and implement".
The earlier plans (`EARLY-ENGAGEMENT-AND-GAME-ADS-PLAN-2026-11-28.md`, `GAME-ADS-AND-HELPERS-PLAN-2026-12-17.md`) already built the loss side. This audit re-checks it against YouTube's rules and finds what is left.

## 1. Audit (code read 2026-12-19, `ads/gameAds.ts`, 14 spots before this change)

| Game | Can the player lose / run out? | Rewarded options today |
|---|---|---|
| Festivals (15) | a round is lost | start-card helper (`festival_helper`), "try again with help" after a loss (`festival_boost`, every festival), pass (`festival_pass`, the required festival only) |
| Unload the Van | the clock | +45 s, the board stays (`van_time`), pass after 2 tries (required) |
| Car Park | three honks | 3 more honks, lot stays (`car_park_continue`), pass (required) |
| Fridge Sort / Stock the shelves / Check the delivery | the clock | "Time's up: +15 seconds" (`*_time`) |
| Dessert Run | a jam | send two waiters back (`dessert_run_help`), pass (required) |
| Cutting board | no loss | retry with the cut guide (`cut_guide`) |
| Second Floor | none | free polish (`floor_polish`) |
| Sauce Station, Fridge Check | no loss | none on purpose (one sauce a level; free play) |
| Any result WIN card | n/a | **none** (the gap) |

Every loss-side offer already follows YouTube Monetization 2.1 (opt-in button that says what it gives, never automatic, never needed: "Try again" always stays, passes only for a required game) and Playgama-era 2.2.4 (a keep-going offer from the second failed try, then every other one).

## 2. Findings

- F1: the loss side is complete. A true "revive in the same festival round" would need new mechanics (a round ends when every guest is served or has left, there is no clock to extend), and "try again with help" already gives the help; building a revive is not worth the risk.
- F2: the WIN side had no offer at all, and a won festival stage is the one moment that pays real money (a prize of $100 to $950, once a stage, ever). That is where a player feels a reward and is happiest to watch.
- F3: the van and Dessert Run wins pay Reputation only; every rewarded ad already gives +10 Reputation, so a "double Reputation" button would only add a second reputation source (own limit + `reputation-qa`) for little. Not built.

## 3. Built (developer 2026-12-19)

**`festival_double` (3 a day cap)**: on the win card of a round that just paid a stage's prize for the first time, "Watch an ad: double the prize, +$X more" adds that prize once more as ONE `rewarded-ad` ledger entry (description `knifecraft-festival-double-<festival>-<stage>`, so the ledger itself refuses a second one). Not on a loss, a replay of a paid stage (it pays no prize, so the card has no offer), or an ad's pass. The only mini-game ad that moves money, a documented exception to "no money" in `gameAds.ts`. At most +$18,000 over the whole game, all optional. Guard: `festival-double-qa`; `early-engagement-qa` E1 lists it as an app-only spot.

## 4b. Follow-up (developer 2026-12-20)

The developer meant something different by "ads in the mini-games": not Reputation, but the real help, as in a festival's power-up bar (Patience, Cook now, Freeze) and a "watch ad to continue" on the Dessert Run jam card. See section 5.

## 4. Not built, and why

- A festival "revive" (F1). Van / Dessert Run win bonuses (F3). Anything in the Sauce Station or Fridge Check (no loss, by design). Anything on a required game's first play (CLAUDE.md §10).
- Not run in a real browser: a festival WIN card with the offer (a winning round must be played; the rules and wiring are proven by `festival-double-qa`).

## 5. Continue and boosters, game by game (developer 2026-12-20, built)

Rule change first: the recovery ("continue") offer showed only from the second failed try and then every other one (Playgama 2.2.4). YouTube asks only that a rewarded ad be opt-in and never needed, so on this build `keepGoingDue(fails, required)` is now true after EVERY failed try, except a required game's first one (CLAUDE.md §10: no ad for the first play of a required game).

| Game | What the ad gives | State |
|---|---|---|
| Dessert Run | "Watch an ad: continue": two waiters go back, the jam clears, the plate stays (`dessert_run_help`) | now from the FIRST jam (was 2nd, 4th, ...) |
| Unload the Van | "+45 seconds", the crates stay (`van_time`) | now after every time-out; a non-required van never offered it at all (its loss counter only counted a required van's, and it also eases the clock, so a separate counter `timeoutsRef` was added) |
| Car Park | "3 more honks", the lot stays (`car_park_continue`) | now from the first failure unless the lot is a required first play |
| Festival | a used-up power-up bought back: one more Patience, Cook now or Freeze (`festival_power`, once per power a round, 6 a day), on the power's own button ("Watch ad" and a play badge); "try again with help" after every loss | NEW; not in the coached round nor on the required festival's first try |
| Fridge Sort, Stock the shelves, Check the delivery | "+15 seconds" at time-up | unchanged (already every round) |
| Cutting board | cut guide | unchanged |
| Sauce Station, Fridge Check | none | no loss to continue from; unchanged |

Guards: `continue-ads-qa` (new), `tools/e2e/continueads.mjs` (new: a real Dessert Run jam offers "continue" and the round plays on; a used-up festival power-up shows "Watch ad" and gives one charge, once).
