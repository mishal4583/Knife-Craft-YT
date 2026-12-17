# Rewarded "keep going" offers and helpers for the festivals and the mini-games (developer 2026-12-17)

Request: "check for the options for adding rewarded ads or continue option in the festivals and all mini games, also getting booster or helpers for
festivals and all other things ... make a good plan and start integrating it".

## 1. What was there (audited 2026-12-17)

`ads/gameAds.ts` already had six spots (festival boost / pass, Car Park continue / pass, Van time / pass) plus Quick Cut's "+10 seconds".

| Game | Can the player run out / lose? | Ad before this plan |
|---|---|---|
| Festivals (15) | yes, a round is lost | boost + pass ONLY on the Burger Festival (the required one); the other 14 had none |
| Car Park | three honks | continue + pass |
| Unload the Van | the clock | time + pass |
| Fridge Sort | the clock; the stars drop | none |
| Stock the shelves | the clock; the stars drop | none |
| Check the delivery | the clock; the stars drop | none |
| Fridge Check | free play, no clock | none (nothing to continue) |
| Dessert Run | no clock, no loss; stars = peak waiting | none (nothing to continue) |
| Sauce Station | no loss; one sauce a level (ad off since 2026-11-29) | none, on purpose |
| Quick Cut | the 30 s / run clock | "+10 seconds" |

## 2. Rules every new offer keeps (the existing ones, `gameAds.ts`)

Optional and never needed; the button says what it gives BEFORE the ad; granted only on `rewarded`; a daily cap per spot (device day); no money, no
ledger entry, no stars / score / Hype from the ad itself (an ad only buys TIME or HELP, the player still earns the result); "Try again" / "See my
result" is always there; never on the required first play of a game ("No ad or Prep Cook for that first play", CLAUDE.md §10); one offer per round
(Playgama 2.2.4: never after every failure). Every watched ad still gives its +10 Reputation through App's `watchRewarded`.

## 3. The plan

**Batch 1 (built 2026-12-17)**
1. **Festival helper on EVERY festival**: after a lost round the "try again with help" offer (customers wait 50 % longer, the rival 30 % slower for
   that one round) is no longer only the Burger Festival's; it shows on all 15 festivals by the same rule (`keepGoingDue` over that festival's own
   lost rounds). The PASS stays the required festival's only (a pass is a level skip).
2. **"Time's up: +15 seconds"** on the three timed sort games (Fridge Sort, Stock the shelves, Check the delivery): when the clock reaches zero, the
   round waits on a small card with the ad button and "See my result" instead of ending at once. Once a round, a daily cap of 3 each, not on a
   practice or first-ever round. New spots `fridge_sort_time`, `stockroom_time`, `inspection_time`.

**Batch 2 (built 2026-12-17, developer: "build these 4"; the Quick Cut booster stays proposed)**
3. **Festival start-card helper** (`festival_helper`, 3 a day): "Watch an ad: start with a helper" on a stage's start card gives that one round the boosted pace (customers wait 50 % longer, the rival 30 % slower); not on the coached first round, not on the required festival's first try.
4. *Quick Cut booster*: a "slow the clock" or "double first cut" pick before a run (daily cap, no Reputation or chest change).
5. **Cutting board, "prepare again with the cut guide"** (`cut_guide`, 3 a day): the cutting has no loss and "Prepare Again" is already free, so the ad buys a HELPER, not a try: on the Knife Report of a plate that was not Masterful (a level not already teaching) the coaching ghost shows where every cut goes for the next run (`CMD.SET_COACH`; it never commits a cut or touches the score).
6. **Dessert Run, "send two waiters back"** (`dessert_run_help`, 3 a day): Dessert Run has no guest patience and no clock, its loss is the JAM, so "calm guests" became a jam help: two blocked waiters go back to the line (with their cubes), freeing two spots; from the second jam, once a round, only while a line still has a waiter to send (`canSendWaitersBack`, `sendWaitersBack`, proved in `dessert-run-qa` D4b).
7. *Fridge Check, Sauce Station*: no offer on purpose (no loss, one sauce a level).
8. **Second Floor, free polish** (`floor_polish`, 2 a day): the floor already has the collect x2, VIP x3, skip-ahead, Rush Hour and Flood ads, so the new booster is the machine's next Polish step (+6 %) for free, chosen by the player on the machine's panel (`freePolish`); no money moves and no new save field (the existing `polish`). Endless has no booster.

## 4. Guards

`early-engagement-qa` (caps, a spot per day), `playables-ads-qa` (every spot is a placement), `tools/e2e/game-ads.mjs` (browser), plus a source check
that the three sort games render the card only on `!practice` and never on the first-ever round.
