# Retention roadmap: Batch 0 readiness audit (2026-12-11)

Read-only audit for `RETENTION-ROADMAP-2026-12-10.docx`. Nothing in the game was changed to produce it. Every row says how it was checked.

## Decisions taken (developer 2026-12-11: "commit and push then start the implementation process")

The roadmap's recommended answers D1-D8 were taken as approved, with one standing condition: **D7** (any nested save field needs the developer's approval first). D1 = the Less-cutting work was committed and pushed first. D2 dares open at Level 5; D3 a dare may name an open mini-game; D4 mastery tiers use the badge Reputation rule; D5 new Collection sources grant a named fixed item, the chest stays and shows its next item; D6 the Collection Book is part of the normal YouTube game; D8 wording says "service", never a level number.

## Findings

| # | Finding | Evidence | Consequence |
|---|---|---|---|
| 1 | **Before Level 10 only ONE dare can ever be offered.** Level 5: none. Levels 6-9: Speed Demon only. Level 10: Speed Demon, Zero Waste. Perfect Chef needs 3 plates in the day and No Mercy 5, but a business day at Levels 5-10 holds 2 services of 1 plate each. Clean Freak opens with dine-in (Level 12). | `offerableDares(n)` run for 5-20; `dareOutlookAt`; `dareFits` | The "daily challenge from Level 5" has almost nothing to draw from. Batch 2 must add dares that fit a 2-plate day, not only reopen the six. |
| 2 | Levels 5-10 are 1 plate a service, no guests, 2 services a day. Level 14 and 17 have 2 plates. Guests start at Level 11 (2, trimmed to 1 on some). | `platesInLevel`, `menuGuestsPerService`, `menuGuestsTrimmed` for 1-20 | Confirms the valley: the only activity in 5-10 is cutting one dish, the required mini-games and unlocks. |
| 3 | Unlock events (journey milestone ends): L5 "Your menu", L6 Chicken Introduction, L7 Growing Kitchen, L8 rings cut, L9 House Bruschetta & Eggplant, L10 Refrigerator and freshness (+ Morning Cafe, closing chores). L11 radial cut + longer days + house guests. | `MILESTONES` for 1-20 | The comeback preview has a real next-unlock at every service of 5-20. |
| 4 | Required plays: Stock the shelves, Check the delivery, Fridge Sort (before L5), Fridge Check (before L9), Burger Festival (before L11), Car Park, Unload the Van (crate dispatch). | `REQUIRED_PLAYS` | Fridge Sort mastery can start at Level 5-6, not 7. A dare may name Fridge Sort from Level 5 only after it is played once. |
| 5 | **Mini-game records:** each of Fridge Sort, Stockroom Sort, Fridge Check, Delivery Inspection, Sauce Station, Car Park keeps best score, stars, `perfect` (three-star rounds), `rounds`, a streak. **No time is stored anywhere.** **Dessert Run and Unload the Van store no stars or best:** only `business.playHype` (which of them paid Hype today). | `businessTypes.ts` and each state type | "Personal best time" is out. Dessert Run and the Van cannot have mastery without a new nested field (needs D7 approval). Mastery starts with the six that have records. |
| 6 | The existing pins/magnets/badges per mini-game (Fridge Sort magnet per 3 perfects, shelf badges, Sharp Eye, Saucier, freshness pins). The 19 skill badges contain **no mini-game mastery badge**. | state types; `BADGES` list | Mastery is new, but must be a view over the same `perfect` counts so one achievement is not paid twice. |
| 7 | **`chefRecord.seen` keeps only the last 60 ids (`SEEN_KEPT = 60`).** Chef titles and prestige already write to it. | `chefRecord.ts` lines 119, 215, 357 | Not safe as the once-only memory for story lines or for a festival-champion memento: old ids fall off and the line would show again. Use the Collection's `owned` ids (never trimmed) or a derived state instead. |
| 8 | **`reputation.once` also keeps only the last 600 ids** (`.slice(-MOST_ONCE)`). | `reputation.ts` line 102 | A new once-only award is safe only if its marker will not be forgotten: prefer a derived source (like dares and kitchens) over a new `once` marker. |
| 9 | Dare Reputation is derived from `daresWon` (25 each); one dare per day (`ChallengeState.day`). | `reputation.ts`, `skillChallenges.ts` | New dare kinds add no new Reputation path and the daily cap holds by construction. |
| 10 | The Collection tile (`collection-tile`) shows whenever `YOUTUBE_OPENING` is true, with no level condition. `collectionOf` drops ids it does not know. `nextChestItem` already reports the next chest item. | `Kitchen.tsx` ~1148; `collection.ts` | The Book is already visible from the first Kitchen. Batch 4 is about content and "how to earn" lines, not about when the tile appears. |
| 11 | **`youtubeBridge.ts` has no analytics channel** (0 mentions); `sendAnalyticsEvent` therefore reaches nothing on this build. | grep, 0 matches | Measurement has to come from YouTube's and Mediacube's own reports. Baseline must be recorded from the live build before Batch 1 ships. |
| 12 | Festival champion is derivable from `business.festivals` (all stages cleared). Prize, Hype 20 and Reputation 50 already exist. | `festival/rewards.ts` | The recognition pays nothing extra. |
| 13 | Next-goal sources: `journey.ts`, `servicesToGo.ts` (`servicesLeft`, `opensInText`), `restaurantGuide.ts`. Copy rule: services, never level numbers. | source | Batch 1 is a pure function over these; no save field. |

## Open items that need the developer

- **Dessert Run / Unload the Van mastery** needs a nested field to remember stars (D7). Not built until approved.
- **Baseline numbers** (return rate, session length, share reaching Levels 5, 10 and 20) can only come from the YouTube / Mediacube dashboards; they are not in this repository.
- `required-upgrades-qa` F1 (Level 10 cash) is still open and shapes how the valley is judged.

## What changes in the plan because of the audit

1. **Batch 2** adds dares that fit a one-plate-a-service day (see the Batch 2 design), instead of only lowering `DARES_FROM_LEVEL`.
2. **Batch 3** mastery starts with the six games that keep `perfect` counts.
3. **Batches 4 and 5** use the Collection `owned` list as their once-only memory, not `chefRecord.seen` or `reputation.once`.
4. **Batch 6** relies on platform reports, with the baseline recorded now.

## Metric definitions and what can be measured (written 2026-12-11, Batch 0)

**What the build can report.** On the YouTube build `sendAnalyticsEvent` ends in a silent no-op: the YouTube SDK stand-in (`youtubeBridge.ts`) offers no `analytics` channel, and the game keeps no analytics of its own (project rule). So NO custom event reaches any dashboard here. Measurement comes only from what YouTube Playables and Mediacube (MC Play) report. If their reports lack one of the numbers below, it is recorded as "not available" and not guessed.

| Metric | Definition | Source |
|---|---|---|
| Day-1 return | Share of players first seen on day D who play again on day D+1 | Platform report |
| Day-7 return | Share of players first seen on day D who play again on day D+7 | Platform report |
| Session length | Mean (and median, if given) minutes between a session's start and end | Platform report |
| Reach of Levels 5 / 10 / 20 | Share of new players who have finished that many services | NOT reported by the build or (as far as known) by the platforms: ask Mediacube whether they can give a level funnel; otherwise unavailable |

**Baseline to fill in before the first release of this work** (the developer reads the dashboards; the build is `BUILD_VERSION` 1.7.0 for the Playgama build, the YouTube build number is to be written here):

| Metric | Baseline value | Window / date range | Build |
|---|---|---|---|
| Day-1 return | | | |
| Day-7 return | | | |
| Session length | | | |
| Reach of Level 5 / 10 / 20 | | | |

**One batch per release.** This was the plan, and it was NOT followed: Batches 1 to 5 were built and released together (commit 8f5b373, 2026-12-11). A change in the numbers can therefore only be read for the whole bundle (comeback preview, dares from Level 5, mastery, mementos, champion, story lines), not for one batch. Later work goes back to one batch per release, and Batch 6 compares the bundle to the baseline above.
