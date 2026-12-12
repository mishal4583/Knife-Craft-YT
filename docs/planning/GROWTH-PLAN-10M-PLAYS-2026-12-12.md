# Growth plan: from 74/100 to 100/100 and a path to 10 million plays (2026-12-12)

Status: PLAN, nothing here is built yet. Written from the repo, the QA record, the one live data source (the Playgama build's telemetry, 30 days to 2026-12-12)
and web research. Every outside figure below is a publisher or tracker claim unless marked otherwise; none comes from YouTube itself.

## 0. Honest limits first
- **100/100 and 20/20 are targets, not promises.** The scores were my own judgement of the repo (no play session). Three of the five areas can only be raised
  with data nobody has yet (retention, first-minute clarity, market fit).
- **10 million plays cannot be guaranteed by quality.** YouTube publishes no ranking rule; the only public facts are trackers and publisher posts. What the game
  controls is: how fast a stranger understands it, how many sessions a returning player makes, and how often it is updated.
- **Rough size of the goal (illustration only):** 10 M plays in 90 days is about 111,000 plays a day. Mediacube's post names the best new game of a period at
  about 394,000 plays a day (self-reported, and the same post has an implausible "one billion" figure, so treat its numbers loosely). If a player makes about 3 plays
  over the period, 10 M plays means about 3.3 M different players.
- **Playgama build telemetry (NOT the YouTube build):** 90 users, 113 sessions in 30 days; median session 64 s, average 324 s, 95th percentile 31 min;
  71 users started a level, 58 finished one. Tiny sample, no organic distribution; it says nothing about reach.

## 1. What the research says
| Finding | Source | What it means here |
|---|---|---|
| Top new Playables are understood in under 10 seconds; one-finger mechanics dominate (publisher claim) | Mediacube blog "youtube playables game mechanics" | Our biggest gap is the first minute, not content |
| YouTube highlights big mobile publishers (SayGames, Supercent, Voodoo, Playgama, CrazyLabs, ...); no public ranking rule | mobilegamer.biz; playablesradar.com (tracker) | Placement is partly editorial: work through Mediacube, not around it |
| Five Playgama games passed 5.5 M plays in 7 days; none is a cooking game | Playgama blog | 10 M is reachable on the platform, but with simple games; a sim is a harder case |
| Catalogue 788 to 1,477 titles in two months (Mediacube), about 2,925 on one tracker | Mediacube; playablesradar.com | Discovery is crowded and getting more so |
| Mobile D1 median about 22 %, top 10 % about 40 %; D7 about 4 % median, 12 % top; D30 about 0.7 % / 4 % (GameAnalytics summary) | GameAnalytics via gamedevreports | Our targets below sit between median and top tier |
| Core gameplay in 60 s, "aha" in 90 s, no account or long tutorial first | gamegrowthadvisor, playio blogs | Matches the Quick Cut front-door idea |
| Cooking Fever: about 43.6 % D1, 13.4 % D7, 5 % D30 (undated community sheet, unverified); retention helped by daily bonuses, collection profile and a community event | community spreadsheet; App Store changelog | The genre CAN hold players; daily and event loops matter |
| Cooking Diary: guilds, home visits, friend gifts, team events (social is its retention engine) | gamerefinery blog | We have no social loop; platform rules limit what we may add |
| Restaurant Story about 35 M Android installs (tracker estimate) | appgoblin.info | A restaurant sim can be huge, but over a decade with live ops |

Not found: YouTube's own ranking criteria, any cooking or restaurant Playable's play count, any browser-specific first-60-second drop-off figure.

## 2. Plan by score area (what 20/20 means and how to get there)

### A. First-minute clarity (11/20 -> 20/20). THE biggest lever.
20/20 = a stranger understands what to do and gets a reward within 15 s, a hook within 45 s, and 70 %+ of new players are still playing at 60 s.
1. (YOURS) Quick Cut real-phone test; it is the best 10-second hook and the checklist is blocked on it (checklist 3.5).
2. Decide whether Quick Cut becomes the FIRST screen for new players (cut, combo, reward) and the restaurant story follows after it. Needs your decision: it
   changes the opening you set on 2026-12-04.
3. First reward by about 15 s (checklist 2.4 "partly": today the first money comes at the serve). A cosmetic reveal from the Collection is allowed (no money).
4. (YOURS) Watch five new players on a phone and write down where they stop (checklist 1.4).
5. Measure: median first-session length and the share still playing at 60 s (ask Mediacube for it, section D).
Target: median first session over 3 minutes; 60 s survival 70 %+ (my targets, drawn from the benchmark pages above).

### B. Retention design (14/20 -> 20/20)
20/20 = D1 30 %+, D7 10 %+, D30 3 %+ (my targets; between the median and top-10 % rows above) and every retention feature proven by a number.
1. Ask Mediacube which reports they give (D1/D7 return, level funnel, session length). Without this nothing below can be proven.
2. Per release compare the same numbers before and after (the roadmap's Batch 6, not yet done).
3. Fill the real gaps: a seasonal event every 2-4 weeks (a limited dish theme and its dares; cosmetic reward), a visible daily streak, a "come back tomorrow"
   preview that names a concrete reward (the comeback preview exists, check it shows on the first return).
4. Social without breaking the platform rules: only what the SDK and the Privacy rules allow (no text input, no personal data). Check what YouTube allows
   (leaderboard, sharing) before designing anything; do not assume.

### C. Depth and content (17/20 -> 20/20)
20/20 = something new to see every week for a month, not just a long first campaign.
1. A content cadence: a bundle every 2-4 weeks (checklist 9.6): one chapter or event + thumbnail + store text together (YouTube reviews each change).
2. An endless or daily mode for players who finish the campaign (check what Endless already offers before building).
3. More Quick Cut variety (chaos moments, new cosmetic chests) because it is the short-session product.

### D. Fit and market position (14/20 -> 20/20)
20/20 = the listing sells the game in two seconds and Mediacube pushes it.
1. (YOURS) Thumbnails without logos or text; research first, prompts after (checklist 9.1).
2. Store text, 15-20 s preview, screenshots of the new opening and Quick Cut (9.2; the kit is in `docs/youtube/STORE-AND-LAUNCH-KIT-2026-12-04.md`).
3. Accessibility tags after the manual pass (9.3). Mediacube's offer text read in MC Play.
4. Ask Mediacube: how do new games get surfaced, can they feature a game, what plays per day does a new title need in its first days.
5. A short vertical video of the cutting (Shorts-style) posted by you, linking to the game, if the platform rules allow it: cutting is the most watchable thing
   we have.

### E. Engineering and polish (18/20 -> 20/20)
20/20 = proven on a real low-end phone and no known-bad test.
1. (YOURS) Real-phone check and YouTube's test tool after every fix.
2. Rewrite `restaurantfirstlevels.mjs` and `restaurantgrandmasfridge.mjs` for this fork's opening (today only documented as stale), and find the cause of the
   `chefrecords.mjs` 390x844 flake. Only worth doing if you want the browser proof as well as the QA suites.
3. Low-end-phone frame rate and memory check (desktop numbers exist: heap 21 MB; a phone is still a hand check).

## 3. Order of work
1. Your side, this week: Quick Cut phone test, YouTube test tool run, five-player watch, thumbnails research, ask Mediacube the three questions (reports,
   featuring, early plays per day).
2. My side once the phone test answers: the new first minute (A2-A3), then a retention bundle (B3), each with QA and browser tests.
3. Launch small. After each release compare the same numbers (B2). Do not add the next feature until the last one's numbers are read.
4. Decision gates after launch (my proposal): if 60 s survival is under 50 %, fix the first minute again before anything else; if D1 is under 20 %, fix
   the return hooks; only then spend effort on content cadence and promotion.

## 4. Risks to 10 M
1. Discovery is not ours to control (crowded catalogue, partly editorial placement).
2. A deep sim is the opposite of the "ten-second" profile the top new games share.
3. No analytics in the YouTube build: we depend on Mediacube's reports.
4. Required mini-games and a long economy may read as friction to a casual stranger (a design choice we keep; watch the numbers).
5. English only, so some large markets are out of reach by design.
6. Each change needs YouTube's review, so a slow update cycle limits how fast we can react to numbers.
7. Retention benchmarks come from mobile apps; a Playable may behave differently. Treat all targets as directional.

## 5. Sources
- Mediacube: https://mediacube.io/en/blog/youtube-playables-game-mechanics and https://mediacube.io/en/blog/four-mediacube-games-in-top-10
- Playgama: https://playgama.com/blog/main/5-5m-plays-in-7-days-five-playgama-games-that-took-off-on-youtube-playables/
- Trade and trackers: https://mobilegamer.biz/youtube-has-quietly-rolled-out-playables-across-europe/ , https://playablesradar.com/
- Retention benchmarks: https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game , https://gamegrowthadvisor.com/blog/2026-03-17-mobile-game-retention-strategies-2026/ , https://blog.playio.co/d1-d7-d30-retention-benchmarks-2026
- Cooking-game social and events: https://www.gamerefinery.com/why-add-social-elements-to-your-mobile-game/ , https://appgoblin.info/apps/com.teamlava.restaurantstory
