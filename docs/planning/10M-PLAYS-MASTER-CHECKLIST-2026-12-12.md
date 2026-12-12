# Everything required to aim at 10 million plays: master checklist (2026-12-12)

One list that gathers `GROWTH-PLAN-10M-PLAYS-2026-12-12.md`, `QUICK-CUT-PROPER-PLAN-2026-12-12.md`, `RETENTION-DESIGN-20-PLAN-2026-12-12.md` and `YOUTUBE-LAUNCH-CHECKLIST-2026-12-04.md`.
**No list can guarantee 10 M plays.** YouTube publishes no ranking rule; what we control is how fast a stranger understands the game, how many return, how often it is updated, and how well it is
presented. Size of the goal (illustration): 10 M plays in 90 days is about 111,000 plays a day, about 3.3 M players if each plays 3 times. Owner: ME = Claude, YOU = developer, MC = Mediacube / YouTube.

## 0. State today (checked)
- Quick Cut front door, saved best, daily challenge, streak, Kitchen tile line: built and browser-tested, NOT committed or pushed; full `*-qa` battery not finished (stopped for low memory after 22 of 236).
- Time to the first touch is slower than the old name card (shell about 2.9 s, belt about 4.8-5.0 s on a slow-phone test; the SHOULD is 5 s).
- No analytics channel on this build; the platform's own reports are thin (plays over 7 / 28 days / all time; age and country; retention curves are "wanted", not confirmed).
- The Playgama build (other folder) had 90 users in 30 days: no organic reach yet, so there is no proof of demand for the game at all.

## 1. Gate 1: make the build shippable (nothing else counts until this is done)
- [ ] ME: finish the full `*-qa` battery in small groups when memory allows; re-run `loadtime.mjs`; fix anything it finds.
- [ ] YOU: decide commit and push of the Quick Cut work (and the three plan documents).
- [ ] YOU: approve or refuse the saved Quick Cut field `business.quickCut` (rule D7); refusing removes the daily challenge and streak.
- [ ] YOU: play Quick Cut on a real phone and say whether it feels good (checklist 3.5: still open since 2026-12-04). If the first 10 seconds do not feel good, nothing below helps.
- [ ] YOU: run the build in YouTube's test tool (McPlay) and Google's test suite (checklist 0.1 and 9.5).
- [ ] ME: shave the load time under 5 s on the slow-phone test (smaller first screen, defer more code), or YOU accept the SHOULD miss.

## 2. Gate 2: the listing (what a stranger sees before playing)
- [ ] YOU: thumbnails without logos or text; research first, then prompts (9.1).
- [ ] YOU + ME: store text, a 15-20 s preview video (cutting is the most watchable thing), screenshots of the new opening and Quick Cut (9.2; the kit is `docs/youtube/STORE-AND-LAUNCH-KIT-2026-12-04.md`).
- [ ] YOU: accessibility tags only as `docs/youtube/ACCESSIBILITY-TAGS.md` allows, after a manual pass (9.3).
- [ ] YOU: read Mediacube's offer text in MC Play; settle the terms (non-exclusive, 80/20 per their email; the binding text is in MC Play).

## 3. Gate 3: measurement (without it nothing can be learned)
- [ ] YOU: ask Mediacube/YouTube exactly which per-game reports exist: day-1 / day-7 / day-30 return, daily and unique players, session length, a level funnel, crash reports, and since when.
- [ ] YOU: record the baseline (plays per day for 28 days and whatever else exists) before the release; fill the audit's baseline table.
- [ ] YOU: a private test with 5-10 real players; watch where they hesitate, and whether they return the next day.
- [ ] ME (needs your approval): an on-device journal read through a developer URL only (days played, session lengths, hooks tapped); never sent anywhere.
- [ ] RULE: one change per release, named and dated, so plays-per-day can be read against the baseline.

## 4. Gate 4: the first minute (biggest lever)
- [ ] Quick Cut first screen with a coach hand: built; needs your phone test.
- [ ] ME: a reward by about 15 s and a hook by about 45 s (checklist 2.4; a cosmetic reveal is allowed, no money).
- [ ] ME: tune the first run so a stranger always gets 2 stars (a miss never blocks).
- [ ] Targets (mine, from mobile benchmarks): 70 %+ still playing at 60 s; median first session over 3 minutes.

## 5. Gate 5: return reasons (retention 13/20 -> 20/20)
- [ ] ME: streak on the Kitchen header (the tile line is built), a "tomorrow" line at the end of a session.
- [ ] YOU decide: one earned rest day a week (yes / no).
- [ ] ME + YOU: a weekly theme (a themed week re-skinning Quick Cut and the dares, Collection set to complete); the cost is art. YOU decide if it is worth it.
- [ ] ME: a Quick Cut card in the early valley (services 5-10).
- [ ] Targets (mine): day-1 return 30 %+, day-7 10 %+, day-30 3 %+ (benchmark median about 22 / 4 / 0.7, top 10 % about 40 / 12 / 4).

## 6. Gate 6: update rhythm and growth (YouTube reviews every change)
- [ ] YOU + ME: a bundle every 2-4 weeks (a chapter or event, thumbnail and store text together; checklist 9.6).
- [ ] YOU: ask Mediacube how a new game gets surfaced and what plays per day a new title needs in its first days; whether they can feature it.
- [ ] YOU: a short vertical video of cutting posted on your own channel, linking the game, if the platform rules allow it.
- [ ] YOU: decide whether more languages are worth it later (English only today by design; it caps some markets).

## 7. Decision rules after launch (my proposal)
| Reading (14 days after a release) | Do |
|---|---|
| Fewer than 50 % still playing at 60 s | Fix the first minute before anything else |
| Day-1 return under 20 % | Fix the next-day hooks (section 5) |
| Day-7 return under 8 % | Fix the week hooks (weekly theme, sets) |
| Plays per day down against the baseline | Roll the release's one change back |
| Plays per day up | Keep, ship the next single change |

## 8. What stays outside anyone's control
YouTube's and Mediacube's placement; a catalogue that went from 788 to 1,477 titles in two months (Mediacube's figure); the fact that the top new Playables are one-finger games understood in under ten seconds while this is a restaurant sim; no push channel to bring players back; no social loop.
Honest range (my judgement, not a calculation): reaching 10 M is possible but unlikely (about 5 to 10 %); the plan raises the odds and, more usefully, makes the result readable so each step can be judged by a number rather than a hope.
