# Early engagement and the mini-games' ads (developer 2026-11-28)

Built and tested; not committed. Rules in code: `business/requiredPlays.ts`, `earlySurprises.ts`, `ads/gameAds.ts`, `business/firstPlayReward.ts`,
`festival/assist.ts`. This replaces `FIRST-20-LEVELS-CURRENT-CONTENT-2026-11-28.md` for what opens when.

## 1. Levels 1–20

"Must play" = the level named cannot start until the game was played once. Guests change only who orders and what they say. Kitchen events change the
board or the pace. Neither changes score, pay or money.

| Level | What is new besides the food | Must play before it |
|---:|---|---|
| 1 | Story, Paige, first coaching, hiring the Server and Cashier | – |
| 2 | **Stock the shelves** (match three) | Stock the shelves |
| 3 | **Check the delivery**, bread oven, daily gift | Check the delivery |
| 4 | **The Food Critic** visits; cleaning night | – |
| 5 | **Fridge Sort**, your menu, chest | Fridge Sort |
| 6 | **Vegetable Avalanche**; dares, first shopping list | – |
| 7 | **Mystery Guest**; Sauce Station | – |
| 8 | **Grandma's Old Friend**; city ranking and rivals | – |
| 9 | **Fridge Check**; **Giant Ingredient** | Fridge Check |
| 10 | **Burger Festival**; **Rush Hour**; spoiled food; chest | – |
| 11 | Second Floor; **Big Bruno**, the giant eater | Burger Festival (3 stages) |
| 12 | **Car Park**; dine-in and dishwashing | – |
| 13 | Health inspector; Sofia, the regular | Car Park |
| 14 | Julienne, mopping | – |
| 15 | **Unload the Van**; chest | Unload the Van |
| 16 | **Perfect Plating** challenge | – |
| 17 | **Grandma's Challenge** | – |
| 18 | **Dessert Run** (optional) | – |
| 19 | **Rush Hour** | – |
| 20 | Chest, Meat & Fish Night | – |

A kitchen event is blocked on a level that teaches a new cut (1, 2, 3, 4, 8, 11, 14), so those levels use a guest or a game. Planned guests stop at 12:
from Level 13 Sofia is the first guest. Replays have no planned surprise.

## 2. The first round

A must-play with nothing waiting (no delivery, nothing bought) is a practice round. It is called **"Your first round"** and pays the same Hype a real
round pays, once. Hype is kept for the Second Floor. No money.

## 3. Rewarded ads

Rules for all: optional; the button says what it gives; rewarded only when the platform says so; "Try again" always stays and gets easier by itself;
no money, stars, score or Hype from an ad; a daily cap on the phone's date; analytics event `game_ad { spot, status, level }`.

| Placement | When it shows | What it gives | Per day |
|---|---|---|---:|
| `van_time` | The van's clock runs out (once a board) | +45 s, crates stay where they are | 3 |
| `van_pass` | 2nd time-out, only while the van is a must-play | The van counts as done | 1 |
| `car_park_continue` | Three honks (once a lot) | 3 more honks on the same lot | 3 |
| `car_park_pass` | 2nd failure on that visit, only while it is a must-play | The lot counts as done | 1 |
| `festival_boost` | A lost Burger round | Next try: customers wait 50 % longer, rival 30 % slower | 3 |
| `festival_pass` | 2 or more lost rounds, only while the festival is a must-play | That stage counts as won | 3 |

The older `car_park_tow` (one extra tow) stays.

**Free help, without any ad:** the festival gets gentler after each loss; the van gets 25 % more time after each time-out (up to double) while it is a
must-play; the Car Park lights a car that can leave after 4 seconds without a tap.

**Not offered on purpose:** no ad skips the first play of Stock the shelves, Check the delivery, Fridge Sort or Fridge Check: they cannot be failed
(any finished round counts).

## 4. To test on phones

1. A new game, Levels 1 to 12 in one sitting: does each level feel different? Is any must-play annoying rather than fun?
2. Each must-play game on a small phone, upright and sideways: can the taps and drags be done comfortably?
3. Burger Festival, Stage 3: can you win without help? After how many tries?
4. Lose the Car Park and the van on purpose: are the ad buttons clear? (Real ads need a Playgama build; the GitHub test page will probably not offer$
   ads, so the buttons may not appear there. This was not checked.)

## 5. Risks left

- Level 1 is still only cutting (plus Paige and the hires).
- Six must-plays by Level 15 plus Stock the shelves: some players may feel pushed. `feature_unlocked` and the games' own analytics show where players
  stop; compare after release.
- Ads could not be tried on a real platform; the browser tests use a stand-in. Check them in Playgama's QA Tool before release.
