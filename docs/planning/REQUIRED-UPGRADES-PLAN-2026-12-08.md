# Required upgrades: kitchens and Second Floor machines (developer 2026-12-08)

Developer: "it is still not mandatory to purchase machines second floor and also it is not mandatory upgrade kitchen levels ... make these important
things to be upgraded and it should be mandatory."

## What other games do (web search, 2026-12-08)

- **Gates paid with money earned by playing.** Homescapes / Gardenscapes tie story progress to a currency earned in the levels. Their reviews show
  the risk: when the currency runs short, players stall.
  [appgamer](https://www.appgamer.com/homescapes/strategy-guide/how-do-you-handle-renovations)
- **Cooking games gate by upgrade cost**, and reviews complain of being stuck on a level until a machine is bought.
  [Cooking Fever](https://apps.apple.com/au/app/id714796093)
- **Hard gates can raise churn**, and spending on the wrong thing can strand a player.
  [applixir](https://www.applixir.com/?p=4207) (a vendor blog), [pixelnitro](https://pixelnitro.com/?p=5896) (a hotel game guide)
- One small team removed required upgrades as "hidden pressure".
  [dev.to](https://dev.to/tatomamo_games/designing-a-stress-free-game-loop-balancing-engagement-vs-pressure-2976)

The sources are thin and mostly indirect. The rules below are our own reading of them.

## Rules of the gate

1. **One fixed schedule.** Before the first play of the service named, that item must be owned.
2. **Bought on the Pre-Service Check** with one tap. START waits for it.
3. **Never a dead end.** A player short of money gets "Build now, pay from your next earnings" (the existing supplier credit). No ad is needed.
4. **Told ahead.** The Kitchen, the Second Floor and the check count down the services left.
5. **One required purchase per service**, so an old save that is far behind catches up gently.
6. **Never asked twice.** A bought item stays bought; a franchise branch (which resets the machines) does not ask for them again.
7. Replays, the classic build and Levels 1-9 are not touched. Pay, prices and the frozen campaign baseline are unchanged.

## Schedule

| Service | Item | Price | On sale from |
|---|---|---|---|
| 11 | Growing Kitchen | $6,000 | 5 |
| 12 | Coffee machine | $500 | 11 |
| 14 | Drinks machine | $1,000 | 12 |
| 17 | Pizza machine | $1,500 | 14 |
| 20 | Established Kitchen | $12,000 | 5 |
| 22 | Burger machine | $2,000 | 16 |
| 25 | Ice Cream machine | $2,500 | 19 |
| 29 | Hot Food machine | $4,000 | 23 |
| 36 | Neighborhood Café | $18,000 | 5 |
| 52 | Flourishing Café | $24,000 | 5 |
| 70 | Grand Kitchen | $29,000 | 5 |

$100,500 in all. A simulated player who buys nothing optional holds about $9,100 at Level 10, $29,900 at Level 20 and $405,000 at the end.

**Moved 2026-12-11 (developer):** the Growing Kitchen was asked for at Level 10. After "Less cutting" (Levels 4-10 ask for one plate) a diligent player holds $6,136.80 there, short of the $6,000 plus $500 for food (`required-upgrades-qa` F1). It is now asked for at Level 11, where that player holds $7,893. The other items and all prices are unchanged.

## Not included

- Machine upgrades (tiers, tables, polish) and franchise branches stay optional.
- No ad discount on a required item (a possible later addition).
