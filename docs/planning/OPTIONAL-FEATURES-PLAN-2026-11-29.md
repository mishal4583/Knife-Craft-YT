# Plan: festival rewards, leaderboard, Kitchen Chaos dare, music volume, daily streak (2026-11-29)

**APPROVED, BUILDING (developer, 2026-11-29).** Peeling is left as it is.

## DECISIONS (developer, 2026-11-29) - these override anything below that disagrees

1. **Ads GIVE Reputation** ("unless they wont watch ad's"): every rewarded ad watched to the end: +10, at most 5 a day; the button says so.
   **The Prep Cook's work gives NO Reputation** ("if prepcook hiring is possible let the reputation be cut off").
2. **Rival totals go up, and #1 only when the campaign is finished:** #1 is locked until all 91 levels are done, and still needs its points.
3. **Festival prize table: approved** ($18,000).
4. Claude decides: **retry ads** = the keep-going offers (van time, Car Park honks, festival help) from the 2nd failed try, then every other one;
   the PASS offers stay. **Daily gift** = top raised from $60 to $150, and it gives Reputation too (+5 a day, Day 3 +10, Day 7 +25 instead).
5. Dessert Run and Unload the Van pay Hype; the leaderboard sends the Reputation total (Chef Score is dropped).

**Build order and status** (update as each is done):
[x] A retry ads  [x] B Reputation core + new totals  [x] C every Reputation source + ads  [x] D festival Hype/prize, Dessert/Van Hype
[x] E daily gift  [x] F Chaos dare  [x] G music slider  [x] H leaderboard phase A  [x] I emoji without a picture  [~] J docs done; tests: see HANDOFF's testing state (a full final rerun and some browser tests are left)
(New suites: reputation-qa, festival-rewards-qa. Nothing committed.)

## 0. Correction

The report earlier today said there is no daily login streak. **That was wrong** (it searched for the wrong names). The daily gift streak exists since
2026-10-21 (`daily/giftStreak.ts`, `DailyGiftCard.tsx`). See section 6.

## 1. Before any release: two Playgama rules to settle (found while checking the rules)

| Rule (Playgama requirements) | What the game does | Plan |
|---|---|---|
| **2.2.4** a "recover from failure" ad is offered "at most once per attempt, never after every failure" | Van "+45 seconds" and Car Park "3 more honks" are once per attempt, but come back after every failed try until the daily cap of 3 watched. The festival's help ad was not checked. | Offer them from the 2nd failed try, then every other one. Check the festival's the same way. Update `early-engagement-qa`, `playables-ads-qa` and e2e `game-ads.mjs` with a RULE CHANGE. Fewer ad offers: needs the developer's yes. |
| **4.3.2** the interface "does not use emoji in place of icons" | The bottom menu (Kitchen, Market, Restaurant) and other screens use emoji (achievement categories, ad sheet, dares, Kitchen Chaos cards). Size of the job not measured. | Audit by screenshot; replace the ones used as icons with the painted icons in `public/icons/`, main screens first. Add a QA check for the main screens. |

Version 1.4.1 was approved with the game as it was then; whether these rules existed then is unknown.

**CORRECTION (found while building):** the 4.3.2 row above was mostly WRONG. `lib/emoji-jsx` already draws emoji as painted or line icons (3,322 uses),
the bottom menu included. Only 19 had no picture; the visible ones now borrow existing paintings (`paintedIcons.ts`). Not checked: text drawn by
Phaser or on share cards (the layer does not reach canvas).

## 2. Hype today

A meter from 0 to 100 on the Second Floor. **Full Hype starts a free 3-minute Rush Hour: the floor's machines work 3 times as fast.** Hype is not money.
Starting Rush Hour needs at least one machine; Hype earned before that waits in the meter; points over 100 are lost.

| Source | Hype |
|---|---|
| Fridge Sort, Stock the shelves, Check the delivery, Fridge Check, Sauce Station, Car Park | by stars: 5 / 10 / 15 (once a business day for the rewarded round) |
| Big delivery cleared (Fridge Sort, Stock the shelves) | +10 a basket, up to +20 |
| Health inspector Grade A | 20, +10 a streak step, up to 40 |
| Chests after Levels 5 / 10 / 15 / 20 | 15 / 25 / 30 / 40 |
| First Dinner Rush | 30 |
| First clear of a level (with a machine) | 20 + 20 a star |
| Dessert Run, Unload the Van, Festivals | **none found** |

(Required first practice rounds also pay the star Hype: `firstPlayReward.ts`.)

## 3. Festivals: Hype and prize money

Prize money is **in-game dollars only** (Playgama 2.5.1 forbids real-value prizes). The developer's request overrides the "no rewards before a phone
play" mini-game rule, but a phone play first is still advised (difficulty and amounts).

**Prize (once per stage, ever):** festival k (1-15) has a purse of $500 + $100 x (k-1), split 20 / 30 / 50 % over its three stages.

| Festival | Stage 1 | Stage 2 | Stage 3 | Purse |
|---|---|---|---|---|
| 1 | $100 | $150 | $250 | $500 |
| 5 | $180 | $270 | $450 | $900 |
| 9 | $260 | $390 | $650 | $1,300 |
| 15 | $380 | $570 | $950 | $1,900 |

All fifteen: **$18,000**. The first nine (about what fits inside the 91 levels) $8,100, about 3 % of the campaign's net ($285,368). For scale, one
level pays $1,020 at Level 10 and $2,869 at Level 40. One table of constants, easy to change.

**Hype:** a WON round pays 5 / 10 / 15 by stars; winning a festival's third stage for the first time adds 20. Replays pay Hype once a business day
in total (not per festival), keyed by `playDayOf` (NOT `calendar.businessDay`, which runs behind: the 11-28 Car Park ad bug).

**Rules:** nothing for a lost or left round; an ad PASS pays no prize and no Hype (as it pays no stars today); a win with the help ad or the
Burger easing counts. Result card shows the prize and the Hype; the stage card shows the prize before playing.

**Build:** new pure `festival/rewards.ts`; `business.festivals.record[id].paid` (highest stage paid) and one Hype day, nested, no new top-level field;
the prize and the marker written in the SAME save with ONE ledger entry, new category `festival-prize` (`ledgerTypes.ts`, `EconomyLedger.ts` list and
label, `restaurantProgress.ts` totals). Old saves: `paid` = 0, so a stage pays on its next win (festivals were never on Playgama).
**Tests:** new `festival-rewards-qa` (once only, double call, reload, pass, loss, ledger = cash, deterministic); rerun `festival-*`,
`restaurant-final-economy-qa`, `achievement-rewards-qa`, `economy-v2-campaign-simulation` (unchanged), `ui-copy-qa`, `task-gating-qa`; e2e `festival.mjs`.
**DECIDED (developer, 2026-11-29):** Dessert Run and Unload the Van also pay Hype: the same 5 / 10 / 15 by stars, once a game day each. Festivals
pay Hype and prize money.

## 4. Online leaderboard

**Superseded by section 10:** if City Reputation is built, send the Reputation total instead of Chef Score (one number the player already knows).

**YouTube Playables: allowed.** Google: a game MAY use `sendScore`; if it does, the best score sent MUST match the best score in the save.
YouTube shows it; no list of other players was found in its rules.
**Playgama: not required** unless the publication form declares leaderboards (1.1.3); the form says `false` and none is configured. Once declared it
must work wherever the platform supports it.

| Bridge `leaderboards.type` | Platforms (Bridge docs) | What the game does |
|---|---|---|
| `native` | YouTube, MSN, GameSnacks, Jio, Lagged | send the score only |
| `in_game` | Yandex, Y8; Playgama only with "SaaS leaderboards" | send, and draw our own list |
| `native_popup` | Facebook | send, and a button that opens theirs |
| `not_available` | CrazyGames, GameDistribution, others | show nothing |

**Score: "Chef Score" = the sum of the best score of every dish the player has cut** (`recipeProgress[id].best`). It only goes up, money and ads do
not buy it, replaying a dish better raises it, and it is read from the save (YouTube's rule). First check in the build that no path lowers a best.
A client-side score can be faked by a determined player; that is normal for this kind of game.

**Phase A (small):** `PlayablesSDK.ts` `sendScore` (a no-op today) calls `bridge.leaderboards.setScore("chef_score", n)` when the type is not
`not_available`; config gets `leaderboards: [{ "id": "chef_score", "isMain": true }]` (YouTube takes only the main one). Send after a dish when the
score rose, and once after load. Never block play on it.
**Phase B (Playgama's own list):** needs the leaderboard created in the developer console (Bridge SaaS → Leaderboards) and the public token in the
config's `saas` block for `playgama` and `qa_tool` only. A "World chefs" panel in Progress, clearly apart from the local City ranking; other
players' nicknames filtered (rule 4.1.12), no photos (no external files, 1.2.5); loading, empty and offline states; five screen sizes.
Then set `leaderboards: true` in the form. Creating the leaderboard is an outward change: ask first.
**Tests:** new `leaderboard-qa` (score derivation, never lower, SDK mock for the four types), `preflight`, QA Tool on Playgama.

## 5. Kitchen Chaos dare

The surprise orders exist (`kitchenChaos.ts`: giant ingredient, avalanche, rush hour, Grandma's challenge, plating judge, inspection; from Level 11,
every 4th eligible order). The dare was postponed because nothing counted several orders in a row; the dare system's "in a row" count now does.

**Dare:** "Kitchen Chaos" from Level 11. "Cut 3 surprise orders in a row with a “Clean” grade or better." While accepted, every eligible order gets
the next surprise of the fixed rotation (no dice) without moving the normal counter. A weaker grade on a surprise order restarts the count. An order
that cannot have one (teaching a technique, board due a scrape) neither counts nor breaks the run. Each surprise's own side goal stays optional.
Pays what other dares pay (the dare count and badge steps), no money.
**Build:** `skillChallenges.ts` (new dare; `DarePlate.chaos`), `kitchenChaos.ts` (a `dare` flag in `ChaosContext`), `App.tsx` and `Preparation.tsx`
(pass it in and out), `DarePopup.tsx` (a painted picture the game has). A sixth dare changes which dare some days offer; an accepted one stays.
**Tests:** `skill-challenges-qa`, `task-gating-qa` (list the new dare's need; it must not say "plate"), `phase3-qa`, `early-engagement-qa`, e2e `dares.mjs`.

## 6. Daily login streak: already built

From Level 3 the daily gift pops up on a calm Kitchen visit; a 7-day row on the Kitchen shows the streak; Day 3 pays +$100 and Day 7 +$300; a missed
day starts again at Day 1 and takes nothing back; one ledger entry each, so no double pay; the day is the device's (Bridge server time is not
available on YouTube). The gift is 10 % of the level's pay, between $20 and $60. Built after the 1.4.1 upload, so not live on Playgama.
**Nothing needs building.** Optional, only if wanted: (a) a bigger top (for example $150) so it still matters late; (b) a small extra on the other
days (Day 2 / 5: 10 Hype; no new money); (c) "come back tomorrow: Day N" on the result of the day's last service.
Do not build a second streak system.

## 7. Music volume

**Allowed on YouTube:** it may have separate controls for music and effects; they must obey YouTube's mute (muted stays muted). It says a game
SHOULD NOT show an overall mute button, so add none. A slider as such is not mentioned.
**Playgama:** a mute button is required (3.3.3); a volume slider is not. Settings already has separate Sound and Music switches (`Journal.tsx`).
**Build:** a "Music volume" slider (0-100, default 100) under the Music switch; `settings.musicVolume`, clamped, old saves read 100; `AudioManager`
multiplies the music gain (Web Audio gain, so it should work on iPhone); the platform's mute always wins; save when the finger lifts, not while
dragging; 48 px touch height. **Tests:** `audio-qa` additions, the settings browser test, a real-iPhone listen.

## 8. Order

1. Section 1 (the two release rules).
2. Festival Hype and prizes (3).
3. Kitchen Chaos dare (5).
4. Music volume (7).
5. Leaderboard phase A (4).
6. Release: version, zip, upload, QA Tool (ads, festivals, leaderboard), store text and screenshots; the developer submits.
7. Leaderboard phase B after the release, if wanted.

Each step: tsc, ESLint, Prettier on changed files, build, preflight, its suites and a browser check; commit only when the developer says.

## 9. Decisions for the developer

1. Festival prize table ($18,000 in all): good, bigger or smaller?
2. ~~Hype for Dessert Run and Unload the Van~~ yes (decided).
3. Recovery ads from the 2nd failed try, every other one?
4. Daily gift: leave it, or any of 6 (a)-(c)?
5. Leaderboard: phase A now and B later (recommended), or both before the release?

## 10. City Reputation (the developer's idea, 2026-11-29): more ways to climb the city ranking

**The idea:** a points meter that fills from everything that makes the restaurant better known. Each full bar passes the next rival and a new bar
starts. Each rival needs a set total.

**Today:** the ranking is only finished campaign levels x 40 plus Endless stars x 5. Service quality, replays, mini-games, festivals and dares add
nothing. The bar to the next rival already exists (`cityRankingAt().fraction`), so this adds sources and sets new rival totals; it is not a new ladder.

**Name: "Reputation"** (star), never a second "Hype". Hype fills and is SPENT on Rush Hour; Reputation is never spent and never falls. The guest
report's "Reputation +N" chip is really popularity (`guestDemand.ts`): rename it "Popularity". The star must be a painted icon (rule 4.3.2).

**Points (starting values, to be tuned by simulation):**

| What | Reputation | Limit |
|---|---|---|
| Finish a level | 40 (as today) | first time |
| Happy guests: the service's star report 5 / 4 / 3 stars | 15 / 10 / 5 | that level's first time |
| 3-star mini-game round (six daily ones, Dessert Run, Unload the Van) | 10 | once a game day per game |
| Festival stage won with 3 stars | 30 | once per stage |
| Whole festival finished | 50 | once per festival |
| Dare won | 25 | one dare a day |
| Health inspector Grade A | 20 | each visit that gives one |
| Restaurant upgrade (kitchen stage, new floor branch) | 50 | once each |
| Endless star | 5 (as today) | as today |

Ads never give Reputation directly (an ad pass gives none). Replaying cannot be farmed (each line has its limit). Money moves nowhere.

**Rival totals:** keep the 49 rivals and the shape (early ones quick, late ones slow); raise the totals so that, as TARGETS for a simulation of three
players: a typical player is #1 at about Level 91; one who does everything, earlier (about Level 70-80); one who only finishes levels ends about
top 10 and gets there afterwards with games, festivals, dares and Endless. **This changes the 2026-10-09 rule "finishing the campaign is #1":
the developer decides.** The alternative (levels alone still reach #1) makes the new points matter much less.

**Old saves:** the rank never drops: one starting credit, set once, keeps today's rank under the new totals.

**Screen:** the Kitchen rank card shows "1,240 / 1,300 to pass <rival>"; result cards show "+10 Reputation" beside Hype and money; an (i) lists the
ways to earn; passing a rival keeps today's celebration. `CityRanking.tsx` "Finish all 91 to be the city's best" is rewritten. The story's frozen
copy is untouched.

**Build:** pure `restaurant/reputation.ts`; nested `business.reputation` (total of the new points + the once-only markers), no new top-level field;
one `awardReputation` used by every source; `cityRanking` reads levels + Endless + this. Chef titles, prestige, the rival dares and the league read
`cityRanking`, so they follow it: retune and test them.
**Tests:** new `reputation-qa` (limits, once only, reload, never falls, old save keeps rank, deterministic), a three-player simulation that sets the
totals; `restaurant-city-ranking-qa` RULE CHANGE; chef-titles, prestige, rivals, `ui-copy-qa`, `task-gating-qa`; browser tests of the rank card at
five sizes.

**Leaderboard:** send the Reputation total (read from the save, never falls: meets YouTube's rule).

**New order:** release rule fixes -> festival Hype, prizes, Dessert Run / Van Hype -> City Reputation -> Chaos dare -> music slider -> leaderboard
phase A -> release -> phase B.

## Sources

- Playgama Game Requirements and Bridge docs (leaderboards, SaaS leaderboards, platform), read live on 2026-11-29 through the Playgama tools.
- YouTube Playables integration requirements: https://developers.google.com/youtube/gaming/playables/certification/requirements_integration
