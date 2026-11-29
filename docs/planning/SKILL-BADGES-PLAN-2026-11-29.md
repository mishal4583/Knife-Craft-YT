# Skill Badges: plan (2026-11-29)

**BUILT 2026-11-29 (uncommitted), except sharing a badge card.** Decisions taken as advised: no perks, +5 / +10 / +15 Reputation, chef-title lists left as
they are. Dishwasher's Nightmare asks 20 pieces (an estimate). Source: the developer's badge list and reference picture "Skill Badges" (19 badges in 6 groups).

## 1. How it fits the game

- **One system, not a second one:** a pure `progression/skillBadges.ts` that reads the save, shown as a **Badges** tab in Progress -> Achievements.
  Where a record already exists it is read; only the missing counters are new (nested `business.badges`, no new top-level field).
- **Tiers:** Apprentice (bronze) -> Sous Chef (silver) -> Master Chef (gold). Hidden badges have one level (gold) and show "???" until earned.
- **Chef titles overlap:** the game already has six title ladders (precision, speed, organizer, cleanliness, customer favourite, restaurateur) that
  count some of the same things. Recommended: badges become the list the player sees; a title stays only as the name under the chef's name.
- **Never ask for what is locked** (CLAUDE.md): a badge whose feature is not open shows what opens it, in the game's own words; no "plate" wording.
- **The Prep Cook's work counts for no skill badge** (the developer's Reputation rule).

## 2. The 19 badges

Numbers are starting values, to be tuned. "Saved" = the game already keeps it. "New" = a small counter to add.

| Badge | What earns it (Apprentice / Sous Chef / Master Chef) | Data |
|---|---|---|
| **Cutting & Prep** | | |
| Blade Runner | "Perfect" cuts in a row: 5 / 10 / 15 (check each is reachable) | New: longest Perfect streak (every cut already says if it was Perfect). NOT `bestCombo`: that only counts the cuts made on one ingredient, good or not |
| Speed Slicer | Dishes cut in under 30 s at "Clean" or better: 1 / 10 / 30 | Saved (`quickClean`) |
| Prep Pro | Dishes graded "Masterful": 5 / 25 / 100 | Saved (`masterful`) |
| **Cleaning & Hygiene** | | |
| Spotless | Levels finished spotless: 1 / 10 / 30 | Saved (`restaurantRecord.spotless`) |
| Health Inspector's Favorite | Grade A visits in a row: 2 / 3 / 5 | Saved streak; New: best streak |
| **Sorting & Organization** | | |
| Mise en Place | Fridge Sort rounds with no wrong drop: 1 / 10 / 30 | New counter (the round records every drop) |
| Inventory Master | Stock the shelves finished with half the clock left: 1 / 5 / 20 | New counter |
| **Rush Hour & Multi-Tasking** | | |
| Flow State | Game days with all three: a dish cut "Clean"+, a sorting game won, a cleaning job done: 1 / 5 / 15 | New |
| Cool Under Pressure | Services with guests waiting at the door, nobody walking out and every dish "Clean"+: 1 / 10 / 30 | New |
| The Closer | A day's LAST service finished with nobody walking out: 1 / 5 / 15 | New |
| **Fun & Quirky (hidden)** | | |
| Five-Second Rule | Win a timed mini-game with 5 seconds or less left | New |
| Oops, All Onions! | In one Fridge Sort round, drop the same food on three different wrong places | New (needs each drop's target) |
| Dishwasher's Nightmare | Wash a very large dirty pile in one visit to the sink (the size is measured in the build so it is reachable) | New |
| **Owner & Kitchen Mastery** | | |
| Prep Cook Extraordinaire | Routine jobs the Prep Cook has done: 10 / 50 / 150. A manager's badge: **no Reputation** | New |
| Busy Owner | Services run: 25 / 75 / 200 | Saved (`restaurantRecord.services`) |
| Kitchen Optimizer | Kitchens and Second Floor branches bought: 1 / 3 / 6 | Saved |
| Profit Booster | Restaurant earnings in all: $10k / $100k / $500k | Saved lifetime totals (check the exact source in the build) |
| Service Streak | Four-star (or better) services in a row: 3 / 10 / 20 | New (only the last 7 reports are kept) |
| Kitchen Mogul | City ranking: top 25 / top 10 / #1 | Saved (derived) |

### Changed from the idea, and why

| Idea | Why it cannot be as written | Here |
|---|---|---|
| Cutting "rhythm" | cutting is not timed to a rhythm | Perfect cuts in a row |
| 100 % cleanliness, 5 days | no daily percentage; the inspector visits now and then | Grade A visits in a row |
| Flow State: switch games 10 times without a timer expiring | the games never run at the same time | all three kinds of work in one day |
| The Closer: the last 3 seconds of the shift | there is no shift timer | the day's last service with no walk-outs |
| Five-Second Rule: use dropped food | nothing can be dropped (and it teaches dirty cooking) | a win with 5 s or less left (the "5s" art still fits) |
| Rush Hour event | Rush Hour is the Second Floor's speed boost, nothing to survive | a busy door queue |

## 3. Rewards and perks

- **No gameplay perks.** A faster knife or a bigger "Perfect" zone would change scores, so grades, dares, other badges, Reputation and the
  leaderboard would stop meaning the same for everyone. This is the one part of the idea the plan advises against.
- **Instead:** Reputation once per tier, +5 / +10 / +15 (hidden: +10; Prep Cook: none) - at most about 480; a Wall of Fame; a share card.
  No money (achievements already pay money). Check the pace with `reputation-qa` and adjust `typicalExtraAt` if needed.

## 4. Screens

- **Badges tab:** six groups as in the reference; each badge = tier frame + emblem + ribbon with the NAME DRAWN BY THE GAME; progress bar to the next
  tier; locked = grey with what opens it; hidden = "???". Three across on a 360 px phone, six on a wide screen.
- **Earned:** the existing Congratulations card with the badge, at a calm moment (never mid-game).
- **Wall of Fame:** the player pins up to three; they hang on Restaurant Progress and show on the chef card. "On the apron" is left out of v1.

## 5. Build order

1. Rules + counters + `skill-badges-qa` (every badge reachable; Prep Cook counts for none; old saves get what their records already show).
2. Badges tab with plain placeholder shields. Play it, tune the numbers.
3. The art (the Codex kit), the earned card, the Wall of Fame, the share card.
Old saves: saved records count at once (without a burst of pop-ups: one summary card); new counters start at zero.
Save size: a few numbers per badge. Analytics: `badge_earned {id, tier}`.

## 6. Decisions for the developer

1. Perks: none, as advised?
2. Badges replace the visible chef-title ladders?
3. Reputation +5 / +10 / +15?
4. Release first, then badges (advised: the version on Playgama is old), or badges first?
