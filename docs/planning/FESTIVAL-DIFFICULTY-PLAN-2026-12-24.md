# Festival difficulty plan (developer 2026-12-24) - PLAN ONLY, NOT BUILT

Report from a play test: three stars are very hard in the first Burger Festival (customers come too fast; hard to hold the ingredient list in memory and cook it in the
right order); the second festival is very hard too. Wanted: more patience, every festival and stage planned, "challenging as well as satisfying".

## 1. Why it is still hard after two tunings (2026-12-07, 2026-12-19)

- Both were proved with `festival/bot.ts`, which never reads, never forgets and never taps wrong. People do.
- 2026-12-19 mainly lowered the "cook it perfectly" goal. That is not the bottleneck: a human-like simulation cooks 90 %+ perfectly in every stage. **Customers leave.**
- Patience FALLS (45 s to 37 s) while customers at once RISE (2 to 4). With four waiting, each gets about 9 s of the player's time.
- The order card ticks an ingredient off only when the WHOLE dish is delivered (`needsOf`, `done: w.done`). While building, the player compares plate and card from memory, for up to four cards.
- Nothing says that only the base must come first and the rest can go on in any order, so players try to memorise a sequence.

Simulated players on the real rules (tap / re-read an order / wrong tray): newcomer 0.9 s / 0.9 s / 8 %, average 0.7 / 0.6 / 5 %, skilled 0.5 / 0.3 / 2 %. They are a model, not measured people.
Three-star rate today, 30 rounds a stage, stages 1 / 2 / 3:

| Festival | Newcomer | Average | Skilled |
| --- | --- | --- | --- |
| 1 Burger | 100 / 70 / 23 | 100 / 100 / 77 | 100 / 100 / 100 |
| 2 Pizza | 53 / 43 / 3 | 100 / 97 / 93 | 100 / 100 / 100 |
| 3 Sandwich | 93 / 37 / 0 | 100 / 100 / 57 | 100 / 100 / 100 |
| 4 Breakfast | 87 / 27 / 0 | 100 / 90 / 20 | 100 / 100 / 100 |
| 5 Street | 37 / 0 / 0 | 90 / 47 / 0 | 100 / 100 / 17 |
| 6 Asian | 30 / 3 / 0 | 90 / 20 / 0 | 97 / 97 / 7 |
| 7 Healthy | 10 / 0 / 0 | 73 / 20 / 0 | 100 / 97 / 7 |
| 8 BBQ | 27 / 0 / 0 | 97 / 0 / 0 | 100 / 17 / 3 |
| 9 Pasta | 0 / 0 / 0 | 27 / 0 / 0 | 93 / 0 / 0 |
| 10-15 | 0-7 / 0 / 0 | 0-87 / 0 / 0 | 57-100 / 0-7 / 0 |

From festival 8 an average player also usually LOSES stage 3 outright (0-3 % wins), and only the first festival has the free help after a loss.

## 2. Part A - the card remembers for the player (all 15 festivals)

1. **Live ticks.** An ingredient on the plate being built for that customer gets a green tick at once. Plates are matched to customers by one shared rule (the bot's `assignPlates`, moved to `kitchen.ts`).
2. **"Still to add" is bright, the rest fades**; the trays the front customer still needs get a soft glow (always in festivals 1-3, front customer only from 4; never a hidden order).
3. **Plate and customer share a colour / number** (1-4, already on the cards), so it is clear whose dish is on which plate.
4. **Any order works, and the game says so:** "Bun first, then any order" on the how-to and the first round's coach; card cells are listed base, cooked, toppings, sauces.
5. **A wrong ingredient is one tap to undo:** tapping the last part on a plate takes a topping off (today the whole plate goes in the bin and its cooked food counts against the stars).

## 3. Part B - the pace of every stage

Patience is set from how many wait: **seconds per customer x customers at once**, 22 s in festival 1 down to 15 s in festival 15, one second less each stage, never under 40 s.
Arrival gap: 8 s in festival 1 down to about 4 s (today 4.9 to 2.5). Extra seconds for sides and toppings stay. Customer totals, menus, cooking, prizes and the rival's share do not change.

| Festival | At once (now) | At once (new) | Patience s (now) | Patience s (new) |
| --- | --- | --- | --- | --- |
| 1 | 2 / 3 / 3 | 2 / 2 / 3 | 40 / 45 / 45 | 44 / 42 / 60 |
| 2 | 3 / 3 / 3 | 2 / 3 / 3 | 38 / 44 / 44 | 43 / 62 / 59 |
| 3 | 3 / 3 / 3 | 2 / 3 / 3 | 43 / 43 / 43 | 42 / 60 / 57 |
| 4 | 3 / 3 / 3 | 2 / 3 / 3 | 42 / 40 / 40 | 41 / 59 / 56 |
| 5-7 | 3 / 3 / 4 | 3 / 3 / 3 | 41-37 / 50-45 / 50-45 | 60-57 / 57-54 / 54-51 |
| 8-9 | 3 / 4 / 4 | 3 / 3 / 3 | 45-43 / 42-40 / 42-40 | 56-54 / 53-51 / 50-48 |
| 10-11 | 3 / 4 / 4 | 3 / 3 / 4 | 42-41 / 39-38 / 39-38 | 53-51 / 50-48 / 62-60 |
| 12 | 4 / 4 / 4 | 3 / 3 / 4 | 40 / 37 / 37 | 50 / 47 / 58 |
| 13-15 | 4 / 4 / 4 | 3 / 4 / 4 | 39-37 / 37 / 37 | 48-45 / 60-56 / 56-52 |

Third star: one customer may leave in every stage of festivals 1-4 (as now) and in every later stage 3 (new).

Tested, 16 rounds a stage, WITHOUT Part A (three-star rate, stages 1 / 2 / 3):

| Festival | Newcomer | Average | Skilled |
| --- | --- | --- | --- |
| 1 | 100 / 100 / 81 | 100 / 100 / 100 | 100 / 100 / 100 |
| 2 | 100 / 100 / 88 | 100 / 100 / 100 | 100 / 100 / 100 |
| 3 | 100 / 100 / 13 | 100 / 100 / 88 | 100 / 100 / 100 |
| 4 | 100 / 75 / 6 | 100 / 100 / 94 | 100 / 100 / 100 |
| 5 | 94 / 13 / 13 | 100 / 94 / 75 | 100 / 100 / 100 |
| 6 | 88 / 19 / 0 | 100 / 56 / 81 | 100 / 100 / 94 |
| 7 | 69 / 6 / 6 | 100 / 69 / 94 | 100 / 100 / 100 |
| 8 | 75 / 0 / 0 | 94 / 56 / 50 | 100 / 100 / 94 |
| 9 | 13 / 0 / 0 | 75 / 6 / 6 | 88 / 94 / 100 |
| 10 | 38 / 0 / 0 | 81 / 25 / 0 | 100 / 94 / 75 |
| 11 | 44 / 0 / 0 | 88 / 13 / 0 | 100 / 100 / 81 |
| 12 | 31 / 0 / 0 | 69 / 13 / 0 | 100 / 94 / 38 |
| 13 | 44 / 0 / 0 | 81 / 0 / 0 | 100 / 69 / 44 |
| 14 | 19 / 0 / 0 | 63 / 0 / 0 | 100 / 38 / 44 |
| 15 | 13 / 0 / 0 | 69 / 0 / 0 | 100 / 38 / 19 |

Two bumps to smooth while building: festival 9 stages 2-3 drop too sharply, and stage 3 is easier than stage 2 in festivals 6-7. In a tighter setting (2 s less a customer), assuming ticks make
re-reading 40 % quicker, the average player gained up to about 70 points of three stars in the middle festivals. Part A with exactly the numbers above has not been simulated.

**Targets to tune to** (three stars, average / skilled): festivals 1-2 90+ / 100 · 3-4 80+ / 100 · 5-7 60-80 / 95+ · 8-9 45-60 / 90+ · 10-12 25-50 / 75+ · 13-14 15-35 / 55+ · 15 final 10-20 / 40+.
An average player WINS (one star) at least 90 % up to festival 9 and 60 % after it.

## 4. Part C - never stuck

The free help after a loss (30 % more patience a step, rival 15 % lower) works only in the Burger Festival. Give every festival the same, up to 2 steps, stated on the start card ("Customers wait longer"). It ends when the stage is won.

## 5. Part D - challenging and satisfying

- **A round has a shape:** calm first third, busy middle, a "Final rush!" banner for the last three customers with a double combo step. Same average pace, so the difficulty above holds; it must be re-simulated.
- **Close calls feel good:** a customer served on the last heart gets a "Just in time!" cheer and keeps the combo.
- **The result card says what cost the star** ("2 customers left. Serve number 1 first.").
- **Mastery stays:** best score and combo still reward speed, so a skilled player has a reason to return.

## 6. Building order and guards

1. `festival-human-qa` first: the three simulated players and the targets above for all 45 stages, so tuning can no longer be proved with a perfect player only.
2. Part B + Part C (`tiers.ts`, `assist.ts`); 3. Part A (`kitchen.ts`, `FestivalGame.tsx`, `festival.css`); 4. Part D.
5. Real play test of festivals 1 and 2 by the same tester, then adjust.

RULE CHANGES to approve: customers at once falls in some stages, patience no longer falls by the old table, one may leave in later stage 3s, help after a loss in every festival. `festival-rival-qa`, `festival-rules-qa`
and `required-plays-qa` get RULE CHANGE notes. Easier wins mean more players reach the existing prizes; the prizes themselves and "once a stage" do not change. Stars already earned stay.

## 7. Part E - the star saver (developer 2026-12-24: "when players are about to lose the three star, pause the game and show them a hint to use those boosters ... and watch ad to refill")

`game/festival/rescue.ts`. When the NEXT customer to leave would take the third star and their patience is nearly out, the round pauses with one card: who is leaving, and a button for each booster that
keeps them (Patience, Freeze). None left: one ad for a Patience used at once (`festival_rescue`, 3 a day, once a round; the older mid-round refill `festival_power` stays, 6 a day). "Keep cooking", the X and Esc
always go on without one. At most two pauses a round for boosters plus one for the ad, 12 s of play apart. No ad in the coached round or on the Burger Festival's first try.
Not covered: a star at risk from imperfect cooking (in the simulation accuracy is not what costs stars), so Cook now is not offered on this card.

## 8. What was built, and where it differs from the plan above

- Waiting times are a table tuned stage by stage (`tiers.ts` `WAIT_S`), not the formula of Part B; customers at once 4 only in the finals of festivals 13-15; those three finals forgive two.
- The "calm start, busy middle" of Part D was built and removed: every shape tried made a middle round unfair to a slow player (`festival-rival-qa` B4). The final rush and close calls stayed.
- The numbers come from simulated players (`scripts/festival-human.ts`), a model and not measured people: the same tester should replay festivals 1 and 2.
