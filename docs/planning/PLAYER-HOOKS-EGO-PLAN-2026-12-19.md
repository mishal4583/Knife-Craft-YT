# Player hooks that speak to the ego: opening and anti-quit plan (research and plan, 2026-12-19)

Status: **PLAN. Nothing in section 6 is built.** Requested by the developer 2026-12-19: "egoistic hooks like: let's try if you can handle the business and can you make the restaurant popular, in the beginning to gain retention and also after some time to stop players from quitting. Analyse the project, do web searches, a proper research and plan."

It builds on the Chef Pride plan (`CHEF-PRIDE-PLAN-2026-11-23.md`, which already holds the guardrails), the retention audit and design (`RETENTION-AUDIT-2026-12-11.md`, `RETENTION-DESIGN-20-PLAN-2026-12-12.md`) and the posters hooks. Outside figures are vendor or blog claims unless marked.

## 1. Short answer

The game already has most of the ego machinery: personal records, near-miss words, chef titles, a named rival chef for each of 49 restaurants, a city rank, dares, a weekly league, prestige and mementos. **It speaks too late and too softly.**

- A new player's first words are "Name your restaurant / Pick the sign above the door". It is friendly and carries no challenge.
- The city rank is counted from the first service but shown as news only from service 8 (`RANKING_NEWS_FROM_LEVEL = 8`). Dares open at 5, the weekly league at 10. Seven services pass with no stake for the player's pride.
- The old Playgama build's own telemetry (section 3) says almost nobody gets that far. The ego features did fire for the few who did (`title_earned` reached 30 users) but the rival hook reached 2.

So the plan is not "build more ego systems". It is: **move one challenge to the first minute, make the early services feel like proofs against a named person, and put honest, never-guilt-tripping hooks at the moments a player is about to stop.** All of it is copy and presentation over data the game already has; it moves no money.

## 2. What exists (reuse, do not rebuild)

| Piece | Where | Opens | Note |
|---|---|---|---|
| Personal records, near-miss words ("a hair from Masterful") | `restaurant/chefRecord.ts` | from the first plate | words, never digits (Law 4) |
| Chef titles (six identities, 4 tiers) | `progression/chefTitles.ts` | `CHEF_TITLES_FROM_LEVEL = 3` | `title_earned` fired for 30 users in 30 days |
| 49 rival chefs with `dare` / `beaten` / `respect` lines | `restaurant/rivalChefs.ts` | news from service 8 | lines are drafts, QA `rival-chefs-qa` (≤70 chars, no insults, no population claims) |
| City rank and Reputation, "next rival" gap bar | `cityRanking.ts`, `reputation.ts`, `reputationBar.ts` | counted from 1, news from 8 | rivals sit at the typical player's totals, #1 only after all 91 services |
| Rival in festivals (a bot the player can beat) | `festival/rival.ts` | Burger Festival, required at 6 | no rubber-banding, fair by construction |
| Dares (daily optional), prestige, local weekly league | `skillChallenges.ts`, `restaurantPrestige.ts`, `cityLeague.ts` | 5, 5, 10 | league is local, no demotion |
| Comeback preview (one true next goal), level-end teaser, welcome-back, daily gift | `comebackPreview.ts`, `levelTeasers.ts`, `adBonuses.ts` | from 1 | welcome-back pays only for an ad |
| Result card with a notes slot | `kc/common/ResultCard.tsx` | all mini-games | new 2026-12-19, can carry a rival line |
| Paige beats incl. `rivalBeats` | `restaurant/assistant.ts` | featured rivals only | no-nag rules, "Later", tips off |

Stale note: `RETENTION-DESIGN-20-PLAN` Phase B/C lean on Quick Cut's streak and daily challenge. **Quick Cut was removed on 2026-12-18**, so those items are void. The "tomorrow line" idea (B2) survives.

## 3. Evidence from the game's own data (Playgama build, 2026-11-19 to 2026-12-18)

Source: Playgama telemetry for the Knife Craft application, read 2026-12-19. **Small sample (102 users, 129 sessions) and the OLD build with the story intro and the longer opening, not this YouTube build.** Read as a direction, not a measurement.

| What | Number | Reading |
|---|---|---|
| Sessions started / unique users | 129 / 102 | about 1.3 sessions per user in a month: most never came back (user ids may reset, so this is an upper bound on the problem, not proof) |
| Reached 30 s / 60 s of play | 107 (83 %) / 84 (65 %) of sessions | a third of sessions are gone inside the first minute of play |
| Finished at least one level | 60 sessions (47 %) | under half of sessions complete the first service |
| Session length | median 61 s, mean 414 s, p95 33 min | two kinds of player: a large "looked and left" group and a small deep group |
| Level completions by index | median 2, p90 12, deepest 18 | half of all completions are services 1-2; only about 10 % are beyond 12 |
| One level took | median 58 s, p90 163 s | services are short, so a hook has to land in a minute |
| Pre-Service gate shown | 116 times to 33 users, median at service 2 | the gate at service 2 is shown about 3.5 times per user who meets it: friction, not ego (see decision D5) |
| Rival passed / dare taken | 4 events (2 users) / 4 events (2 users) | the ego systems are not reached by almost anyone |
| `title_earned`, `badge_earned`, `record_broken` | 43 (30 users), 85 (23 users), 31 (7 users) | recognition does fire where players get to it |

What the data cannot say: why people left, whether they came back on another device, anything about the YouTube build. **The YouTube build has no analytics channel** (`youtubeBridge.ts`), and YouTube/Mediacube reports are thin (Mediacube: one metric per game, plays over 7 / 28 days / all time, until mid-2026, then age and country; retention not confirmed; every source is Mediacube, a commercial partner).

## 4. Research (what supports what, and how strongly)

| Idea | What the sources say | Strength | Use in this plan |
|---|---|---|---|
| Feeling skilled drives future play | [Ryan, Rigby and Przybylski 2006](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf): competence, autonomy and relatedness each predict enjoyment and future play | peer-reviewed | an ego hook must be a **competence** hook: "prove you can", with a fair way to win, never "you are bad" |
| Upward comparison can hurt | [Velez 2018](https://Www.Gwern.net/doc/psychology/2018-velez.pdf): a low leaderboard place lowered perceived competence; [arXiv 2508.12388](https://arxiv.org/pdf/2508.12388): it backfires when it looks unfair or untrustworthy | peer-reviewed / preprint | never show a bare "#50 of 50"; show the NEXT rival, beatable, and keep every claim true |
| Start with progress | [Nunes and Dreze 2006, endowed progress](https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf): people given a head start persist more; [Kivetz et al. 2006](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration): effort rises near a goal | peer-reviewed (loyalty cards, not games) | start the rank bar already moving; show distance to the NEXT thing, not the far top |
| Unfinished business pulls people back | [practitioner write-up](https://nowaste.whatdesigncando.com/the-power-of-the-zeigarnik-effect-in-game-design): cliffhangers and unresolved goals; warns too many open loops frustrate | blog heuristic, no retention numbers | end a service with ONE true open loop, never several |
| A close loss keeps players | [SayGames via PocketGamer.biz](https://www.pocketgamer.biz/how-saygames-uses-player-data-to-balance-difficulty-in-hybrid-puzzle-games/): a "close win" feeling keeps the player from quitting | practitioner claim; no controlled study found | near-miss words already exist; extend to the service end |
| Difficulty spikes cause churn | [Angry Birds Dream Blast study, arXiv 2008.12937](https://arxiv.org/pdf/2008.12937v1) links pass rate to 7-day churn; [GameAnalytics](https://gameanalytics.com/blog/16-reasons-players-leaving-game/) says weak first sessions lose 60-80 % (vendor claim) | one academic study, one vendor | fix friction before adding hooks (D5) |
| The first session has to show a reason to return | [PocketGamer.biz](https://www.pocketgamer.biz/news/77289/pgc-digital-how-to-enhance-the-first-time-user-experience/): include goals and the next challenge; [Apple](https://developer.apple.com/app-store/onboarding-for-games/): show the benefit of returning; [Roblox](https://create.roblox.com/docs/en-us/production/game-design/onboarding): read the player funnel | industry guidance | the Level 1 result card must name one next challenge |
| Competition helps when it is local and fair | [Facebook games retention guide](https://developers.facebook.com/documentation/games/retain/overview): leaderboards and sharing raise return; **not available here** (no sharing on YouTube, no server) | vendor | our rivals are the game's own restaurants, said plainly |
| Streaks | already researched in `RETENTION-DESIGN-20-PLAN` §3: help short-term, can raise later drop-out | mixed | gentle only, and only after the measurement exists |

**Gaps, stated plainly.** I found **no study of "can you handle it?" challenge phrasing or of ego-targeted copy** in casual games, and none that measures near-miss messages. The wording below is a hypothesis built on the competence and comparison findings, not a proven effect. Platform rule check: YouTube Playables certification requires an all-audience (13+) fit, no UI that mimics platform controls, no in-game sharing or external links ([design requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_design)), so the tone stays playful and nothing links out.

## 5. Principles (guardrails inherited, plus three new)

Inherited (Chef Pride, CLAUDE.md): every claim is true of this player's data or of the game's own simulated restaurants, said as such; no population claims ("only 8 % of chefs"); teases about the situation or the rival's kitchen, never the player; no streak punishment, no shame, no nagging (Paige's one-per-visit rule, "Later", tips off); no money, no ad, never blocks progress; short copy, longer text behind an InfoTip; "services", never a level number; a dare never says "plate"; English only; presentation only, so the frozen economy baselines stay green.

New:
1. **A challenge always comes with a fair way to win in the next minute.** The first dare is one the player can beat in the same service. (Upward-comparison risk.)
2. **The voice is one named person, not the game scolding.** A rival chef (recommended) dares; Paige stays the kind helper; neither says "you failed".
3. **Leaving is never punished or guilt-tripped.** Quit-moment hooks only show something true that is waiting. Progress is already saved, and the copy may say so.

## 6. The plan, one change per release

The retention docs set the rule "one change per release" so plays per day can be read against a baseline. With no analytics channel it is the only measurement available, so each release below is ONE bundle with a name and a date.

### Release H1: the first minute (the Challenge Opening)

Goal: the player meets a stake in the first minute, then gets a named target in the first result.

1. **The bet line.** After the name is picked and before the first cut, one line over the cutting scene for about four seconds, with the picked name: *"{Name} is new in town. Can you put it on the map?"* (≤70 chars, no number). Rival chef version as an option: *"Chef {first} says {Name} won't last a week. Prove it."* (before the first cut the rival is Corner Toast Co.) Touch point: `RestaurantNameCard.tsx` (save label stays) plus the Level 1 cutting HUD. It must not delay the first cut (the opening rule: name, then straight into cutting).
2. **A target on the Level 1 result card.** The card's notes slot (`ResultCard` `notes`) gets the NEXT rival's existing `dare` line and the one true next step from `comebackPreview.ts`. No rank number (see D1). Checked with `cityRankingAt`: a new restaurant is #50 and the rival to pass is Corner Toast Co. ("Toast is easy. Come back when yours is perfect."); after the first service it is #49 and the next is Noodle Nook ("My noodles are long. Your patience had better be longer."). The card reads the rival from `cityRanking`, so it is never invented.
3. **Praise as recognition, early.** The first Perfect cut or first Clean plate gets a one-line skill call-out through the existing `chefRecord` news path ("Steady hands, Chef."). Already built for later plates; only the "first time" wording and the early gate change (`CHEF_TITLES_FROM_LEVEL = 3`, so the call-out is a record line before titles open).

Files: `RestaurantNameCard.tsx`, a small pure `restaurant/openingHook.ts` (text from the name and the first rival, deterministic), `ResultCard` notes in the level-complete path, `rivalChefs.ts` (read only). Tests: a new `opening-hook-qa.mts` (length ≤70, name only from the picked list, no digit claims, first rival exists, the result-card rival is the next one after the first service, never says a level number or "plate"), `youtube-ux-qa` O, `tools/e2e/ytopening.mjs` extended (the line appears, the first cut is not delayed, fits at 320×568 to 1280×720).
Success read: plays per day against the baseline; local journal (section 7) "reached service 2" if approved.

### Release H2: the valley services 2-7 become proofs

The retention audit calls services 5-10 "the valley": one dish, no guests, few activities. The hook is to **name what already happens as a proof with a status stake**, without new content:

- Frame the existing set pieces as proofs: the food critic (teaser at service 3 says "a food critic"), the first Burger Festival rival (required at 6), the mystery guest, the Sauce Station's first batch. One line before each: *"The critic is in tonight. Think {Name} can handle it?"*, one line after: *"The critic left. Ask around."* (true wording from the real grade).
- Surface the **next rival** from service 2, not 8, as a small chip on the Kitchen (it already has `CityRankBadge`): "Next: {Chef}'s {Restaurant}". The numeric "50 → 48" news row stays off until 8 (D1).
- A **personal-best ghost**: after the second service, the result card shows "Your best so far: Clean. Beat it?" from `chefRecord`. No clock, no digits beyond a grade word.
- Move `RANKING_NEWS_FROM_LEVEL` only if D1 says yes.

Files: `levelTeasers.ts` (copy), `assistant.ts` / `restaurantGuide.ts` beats (respect the Paige-less-talk tiers: only "important" ones), Kitchen chip, `rivalChefs.ts`. Tests: extend `rival-chefs-qa`, `paige-beats` QA, `task-gating-qa` (no feature word before it opens), browser check on the Kitchen at 320×568.

### Release H3: the anti-quit moments

Catalogue of where a player stops, and the hook for each. Each hook shows only something TRUE and waiting; none interrupts a service in progress.

| Moment | Why they stop | Hook |
|---|---|---|
| A. Service end (the natural stop) | nothing is open | ONE open loop: "{Rival} is one service away" or "{title} needs 2 more perfect cuts" (`comebackPreview`, `reputationBar` "close" state, `CLOSE_POINTS = 10`). Goal gradient. |
| B. A weak result | feels bad, leaves | a near-miss line ("A hair from Masterful") and "Try again" first. Rival voice only after a win. Never a rival jab after a loss. |
| C. A mini-game loss | frustration | the card's note says the rival/best to beat and keeps "Try again" as the main button (done in the result card; add the line). |
| D. The Pre-Service gate | friction, not ego | see D5: fix before adding any hook. |
| E. Leaving mid-service (back / Leave) | boredom, interruption | no guilt. The leave confirmation says "Saved. Your best this service: {grade}." if it exists. Needs a look at `Preparation.tsx` `onLeave` first. |
| F. Return after 30+ minutes | no reason waiting | a welcome line on the Kitchen from the league/rival state: "While you were away, {Rival} kept cooking: you are {n} Reputation ahead." Only from `cityLeague` (the game's own simulated table, said as such). Separate from the ad-paid welcome-back earnings. |
| G. Mid-game plateau (after the required mini-games, about services 15-30) | everything unlocked, income flows | **rematch**: a passed rival returns with a harder festival score line; prestige and league surface as the next proof. Uses `festival/rival.ts` and `restaurantPrestige.ts`. |
| H. After the campaign (91 services) | no next goal | the "city's best" is only passable after all 91, then Endless stars and Legendary titles (`chefTitles` top tiers) carry the status. Out of scope until measured. |

Files: `comebackPreview.ts`, `reputationBar.ts`, `ResultCard` notes in each result path, `Preparation.tsx` leave dialog, `AssistantHost` welcome. Tests: a copy QA over every new line (true-claim rule needs a fixture per line source), `ui-copy-qa`, browser checks per moment.

### Release H4 (only after H1-H3 are read): depth

Weekly rhythm, the gentle streak and the rest day from the retention design stay on hold: they need a measurement first and the Quick Cut parts are void.

## 7. Measurement (the weak point)

- **Platform numbers:** ask Mediacube exactly which per-game reports exist (day-1/7/30 return, session length, a level funnel, since when). Record plays per day for 28 days before H1 ships. (The audit's baseline table is still empty.)
- **One change per release,** named and dated in the release note.
- **Local retention journal** (needs the developer's approval, rule D7: one nested save field): days played, sessions, services reached, which hook was tapped; read only through a developer URL, never sent anywhere. Used on test phones and in the 5-10 person private test.
- **Optional:** the Playgama build (separate folder) has analytics but only about 100 users a month; too few to test wording, so use it only for a sanity check of "did the line fire".
- **Targets are mine, not promises:** the first minute should keep 70 %+ of sessions at 60 s (the old build had 65 %), and the median first session should pass 3 minutes (old build median was 61 s). Day-1 / day-7 targets stay in `10M-PLAYS-MASTER-CHECKLIST`.

## 8. Risks

- **Tone backfires** on a young or sensitive audience (13+ at minimum): keep the dare about the rival's kitchen, test with real people, and keep every line toggleable by editing `rivalChefs.ts`.
- **Upward comparison** (low place): never show a bare rank; show the next rival.
- **Nagging:** every new beat is counted inside Paige's budget (one per visit, gaps, Later, tips off). H2 and H3 add chips and card lines, not new popups.
- **False claims:** "While you were away" uses only the game's own simulated league table and says so (existing League card wording).
- **Opening speed:** the bet line must not delay the first cut (time-to-first-touch is already over the 5 s SHOULD on a slow phone).
- **Developer rule conflict:** 2026-11-11 the developer asked that the first serve NOT show "50 → 48" (see D1).
- **Mini-games stay mandatory** (project memory): no hook makes one optional.

## 9. Decisions needed from the developer

- **D1.** The 2026-11-11 decision hid the city-rank news until service 8. Recommended: keep it hidden, but show the **next rival's name and dare line** from service 1-2 (no rank numbers). Alternative: reopen the rank row earlier (e.g. 3). Your call.
- **D2.** Who dares the player? Recommended: **the first rival chef** (a person to beat). Alternatives: an anonymous city guide, or Paige (not recommended: she is the helper).
- **D3.** Tone strength: playful tease only (recommended) or sharper.
- **D4.** Approve the local retention journal (a nested save field, rule D7)? Without it, H1-H3 can only be judged by plays per day.
- **D5.** The Pre-Service gate was shown 116 times to 33 users, median at service 2, in the old build. Do you want me to check whether the YouTube build still bounces players there before any hook work? (Recommended: yes, it is the cheapest retention win and needs no new copy.)
- **D6.** Release order: H1 first alone (recommended), then H2, then H3.

## 10. Sources

[PocketGamer.biz FTUE](https://www.pocketgamer.biz/news/77289/pgc-digital-how-to-enhance-the-first-time-user-experience/) · [Apple onboarding for games](https://developer.apple.com/app-store/onboarding-for-games/) · [Roblox onboarding](https://create.roblox.com/docs/en-us/production/game-design/onboarding) · [Facebook games retain](https://developers.facebook.com/documentation/games/retain/overview) · [Kivetz, Urminsky, Zheng](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration) · [Nunes and Dreze](https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf) · [Ryan, Rigby, Przybylski 2006](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf) · [Velez 2018](https://Www.Gwern.net/doc/psychology/2018-velez.pdf) · [arXiv 2508.12388](https://arxiv.org/pdf/2508.12388) · [Zeigarnik in game design](https://nowaste.whatdesigncando.com/the-power-of-the-zeigarnik-effect-in-game-design) · [SayGames](https://www.pocketgamer.biz/how-saygames-uses-player-data-to-balance-difficulty-in-hybrid-puzzle-games/) · [Dream Blast churn study](https://arxiv.org/pdf/2008.12937v1) · [GameAnalytics, 16 reasons](https://gameanalytics.com/blog/16-reasons-players-leaving-game/) · [Mediacube, Playables updates](https://mediacube.io/en/blog/youtube-playables-updates) · [YouTube Playables design requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_design)
