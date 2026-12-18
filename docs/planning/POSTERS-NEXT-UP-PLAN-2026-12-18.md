# Posters: a separate section, or "Up next" inside Mini-games? (developer 2026-12-18)

Ask (with five Carrom Pool screenshots: an Events tab with a rail of event icons, each opening a swipeable poster): "should we also add a separate poster section or just properly wire it inside the mini game section according to upcoming mini games and festivals and along with the services left to complete to unlock that event. Also pop up necessary posters when a serve is done and next we have to do a mini game or festival. Make a plan and also do some web search and research."

Status: BUILT 2026-12-18 (developer: "go with your recommendations and implement it"): steps 1 to 4, with these differences from the text below: no level numbers in any copy (the restaurant counts services: "Play before the next service", "Before your next service"); placements are `preview` and `next-up` (the strip itself sends none); the preview's line is "Keep serving to open it". Guards: `poster-upnext-qa`, `tools/e2e/upnext.mjs`. Not committed. Companion docs: `POSTERS-PLAN-2026-12-13.md`, `POSTERS-INTEGRATION-PLAN-2026-12-14.md` (the gate, the host and the rules), `POSTERS-HOOKS-PLAN-2026-12-14.md`, `MINIGAMES-BEFORE-L15-PLAN-2026-12-18.md` (the new schedule).

## 1. The answer in one paragraph

**No separate poster section.** Wire the posters into the Mini-games sheet, which is already this game's "Events tab": it holds the eight mini-game tiles and the Festival card, and a tap already opens a poster. Two things are missing, and they are what Carrom Pool's screen gives its players: (a) **a visible "what is coming and how far away" for things that are still locked**, and (b) **a poster at the moment a serve ends and the next thing to do is a mini-game or a festival**. Both are small additions to code that exists (`posterData.ts`, `posterGate.ts`, `PosterHost`, `MiniGamesSheet`, the services-left words in `navLevel.ts` and `festival/schedule.ts`). A third nav tab or a new screen would cost a bottom-bar slot (the bar is Kitchen, Market, Restaurant, and each slot is permanent), duplicate the Mini-games sheet's tiles, and add a place the player must remember to visit.

## 2. What Carrom Pool does, and what to copy and not copy

The screenshots show: an Events tab with a **rail of small event badges** on both sides of the main play buttons; each badge shows a timer or a count; tapping one opens **a poster with one picture, one line, one stat block and one big green button**; **dots and arrows** move between posters; an X closes it; a red dot marks something new. (I found no public document of their UI, so this is read from the screenshots only.)

| Carrom Pool | KnifeCraft |
|---|---|
| Rail of event badges | The Mini-games sheet's tiles and Festival card are the rail. No new rail. |
| Tap a badge: a poster | Already built for open games and festivals (`miniGamePoster`, `festivalPoster`). To add: the same poster for a LOCKED one, in a "preview" form. |
| Timer on each badge ("Ends in 2d 13h") | We must NOT copy a clock: the game's rule is real numbers only and no fake timers, and our events do not expire. The honest equivalent is **services left** ("opens in 2 services"), a real count from the save. |
| Dots and arrows to swipe between posters | Worth copying in one place: the "Up next" poster (section 4) may show the NEXT TWO things as two dots. Not for every game: eight games plus fifteen festivals would be a carousel nobody finishes. |
| Red dot for new | Already there (a star on a waiting tile, the festival's star). |
| Pop-ups on login | Refused: the research below and our own rule (nothing in the first minute, never over a failure). |

## 3. What the research found (and its limits)

Public evidence on this exact question is thin; most of it is industry blogs, so the figures are directional, not proof.

- **Show the next event and what unlocks it.** A game's press release describes a "Locked Event" icon in the main menu that previews the next event and the level needed, so players can plan ([Gamespress](https://www.gamespress.com/en-US/Everything-New-All-in-One-Place)). A Mistplay piece says the same about showing what is needed for the next reward ([Mistplay](https://business.mistplay.com/resources/mistplay-playtime-events-announcement)). Flaregames recommends an events page with progress and **deep links** to the part of the game, and a pop-up when an event starts ([Flaregames](https://medium.com/flaregames-blog/best-practices-for-visualizing-and-communicating-in-game-events-ee53a21dc511)).
- **Visible unfinished progress pulls players back** (goal gradient and the Zeigarnik effect): Asphalt's locked car beside its filling bar, Clash of Clans' visible upgrade bar ([UX Collective](https://uxdesign.cc/why-do-we-stress-over-unfinished-tasks-508554c3ef1e), [Laws of UX: Goal-Gradient](https://lawsofux.com/goal-gradient-effect/index.md), [Laws of UX: Zeigarnik](https://lawsofux.com/zeigarnik-effect/index.md)). Caveat: no controlled data on the size of the effect, and later replications of the original Zeigarnik result are mixed. So: build it small, measure it.
- **Events work as a reason to return; stacking them causes fatigue** ([PocketGamer.biz](https://www.pocketgamer.biz/why-in-game-events-revitalise-your-mobile-game), [InvestGame](https://investgame.net/news/pdf/2025-12-16-liveopsfortheholidayseason/); our own hooks plan already says one poster = one thing).
- **Pop-up timing:** behaviour-triggered pop-ups (after something the player just did) engage better than scheduled ones; frequency causes fatigue; one message and one action per pop-up ([Playable help](https://help.playable.com/en/articles/8037181-best-practices-for-mobile-popup-design), [Ryviu](https://www.ryviu.com/blog/popup-fatigue)). A result moment (a serve just ended) is the behaviour-triggered moment.
- **Google's Playables guidance** (already in our rules): contextual prompts rather than opening screens; Esc closes dialogs; nothing forced.

## 4. The plan

### 4.1 "Up next" strip at the top of the Mini-games sheet (the main answer)

A slim card above the tiles, only while something is still to come. It shows the NEXT thing and how far it is, in services:

- Source (all real, nothing stored): mini-game tiles from `MINI_GAMES[].firstLevel` and the player's level (`restaurantLevelOf`, the same words `opensInText`/`useUnlockText` already produce: "opens in 2 services"); festivals from `festivalStatus()` (`level`, `previous`, `services` with `left`, `open`).
- Examples: "Burger Festival · opens in 1 service"; "Sauce Station · opens in 3 services"; after a festival's third win: "Pizza Festival · 4 services left"; when the next festival waits on a win: "Win stage 3 of the Burger Festival to open the next one".
- A **progress bar** of services done toward the opening (goal gradient), shown only where a real count exists. It fills from the level the player last unlocked something, to the level this one opens.
- A **required** one says so plainly and in order, matching the Pre-Service Check's list: "Play before Level 6: Burger Festival" (`pendingRequiredPlays`, `REQUIRED_STEP`).
- Tapping the strip opens the poster of that item in **preview** form (4.2). It shows at most two items (the next two), as two dots; a third is never listed, so a player is not shown a wall.
- Hidden when nothing is left to come (every game open and no festival waiting).

### 4.2 A locked tile or locked Festival card opens a "preview" poster

Today a locked tile only says "opens in N services" and does nothing when tapped (the Festival card has `cursor-default`). Make the tap open the SAME poster, in a preview form: the painted hero and the real facts of the game (what you do, the prize for a festival, the rival's face), a **gold "Soon" tag instead of "New"**, and the button replaced by a plain line and bar: "Opens in 2 services · Level 7". No "Let's go" while locked, so the button never lies. Art: none new (every game and festival already has `mg-*`, `fest-*`, the gold plate and bars). The gameplay window screenshot is kept: it is the best honest teaser (it can only show what the player will really play).

### 4.3 The post-serve poster: "Next up", when the next thing is a mini-game or a festival

When: the level just ended (the Level Complete / reward moment is over) and the player is back on a calm Kitchen. It reuses the existing "push" kind of the gate (one at a time, never over another overlay, 45 s quiet at the start, 90 s apart, session cap).

One new builder, `nextUpPoster(save, finishedLevel)`, generalising today's `unlockPoster` (Festival only, Levels 5 to 8). It returns ONE poster, by priority:

1. **A required play is next** (before the next level starts, `pendingRequiredPlays(save, finishedLevel + 1)` is not empty): the poster of that game, kicker "Before Level N", button "Play now" which goes straight to the game (a deep link, as Flaregames advises; the Pre-Service Check's own step still guards it). Example after Level 5: "Before Level 6: win the Burger Festival."
2. **Something opens at the next level** (a mini-game's `firstLevel`, the first festival, a later festival whose wait just ended): the poster of that item, kicker "Opens next", button "Take a look".
3. Otherwise nothing: **no poster is better than a poster**. Many levels have none (to be counted exactly in step 1 from the constants; beyond Level 20 only a festival opening).

Rules that stop it becoming noise:
- At most ONE per level end; never when the Paige tip, the daily gift, a story card, the guide hand, a reward notice or an ad is up (the gate and `pushCalm` already wait for them).
- If the player has already played that game, or has already met that poster this session, nothing shows (`…PosterDue` + the gate's seen set).
- Never on a failed round, never at the start of a session (rules already in the gate).
- It replaces, not repeats, the one-line level-end teaser: when a poster will show, the teaser line on the last serve card is not also needed (the text teaser stays for levels with no poster, and `level-teaser-qa` keeps it true to the schedule).
- Always one tap out, Esc closes (`useEscapeClose`), never needed to progress.

### 4.4 What it will say, level by level (from today's schedule)

| Level just finished | Next level | Poster shown |
|---|---|---|
| 1 | 2 | none (the guide hand leads) |
| 2 | 3 | Before Level 3: Check the delivery (required) |
| 4 | 5 | Before Level 5: Fridge Sort (required); the Festival also opens at 5 and is on the Mini-games strip |
| 5 | 6 | Before Level 6: Burger Festival (required) |
| 6 | 7 | Opens next: Sauce Station |
| 7 | 8 | Before Level 8: your first sauce (required) |
| 8 | 9 | Before Level 9: Fridge Check |
| 11 | 12 | Opens next: Car Park |
| 12 | 13 | Before Level 13: Car Park; Unload the Van opens |
| 13 | 14 | Before Level 14: Unload the Van; Dessert Run opens |
| 14 | 15 | Before Level 15: Dessert Run |
| later | | a festival whose wait ended ("Pizza Festival is open") |

(Where two things fall on one level, the required one wins; the other is on the strip.)

### 4.5 Messages in analytics

Add placements `preview` (4.2), `next-up` (4.3) and `strip` (4.1) to `PosterPlacement`; `poster_shown`, `poster_cta`, `poster_closed` carry it already. Judge each by the existing rule: a placement whose press rate stays under about a third for two weeks is demoted to a small tag.

## 5. Rules kept (from the existing posters plans)

Presentation only: reads the save, writes nothing, moves no money, no new save field (rule D7); every number real (services left, prize, rival); no clock, no "only N left", no guilt copy (`poster-qa` H6 greps the wording, so the word "countdown" and its kin stay out of the copy and the source); hero must be painted (no emoji); English only, lines of 48 characters or fewer; 48 px targets; reduced motion respected; a poster never blocks progress.

## 6. Build order (each step ships alone)

| Step | Work | Tests |
|---|---|---|
| 1 | `upNext(save, level)` pure function: the next two items with `services left` and the real bar (mini-games and festivals), reading the same sources as `navLevel`/`festivalStatus`/`requiredPlays` so a moved unlock cannot leave a wrong line | new `poster-qa` section: every item's "services left" equals `firstLevel - level`; a required item shows "Before Level N"; none after Level 14 with no festival waiting; no word from the banned list |
| 2 | The strip on the Mini-games sheet + the locked tile and locked Festival card open the preview poster | `posters.mjs`: a locked tile opens a poster with the Soon tag and no "Let's go"; `coachmarks.mjs` unaffected; fits 320x568 to 768x1024 and on its side |
| 3 | `nextUpPoster` + a trigger on the Kitchen after a level completes (reuse `PosterHost` `unlock` slot, generalised) | `poster-qa`: the table in 4.4 against the constants; `posters.mjs`: finish Level 5, see the Level 6 poster once, not twice, not over Paige or the daily gift |
| 4 | Analytics placements; HANDOFF and REFERENCE lines; `levelTeasers` kept in step | `level-teaser-qa`, `analytics-qa` |

Every step runs the gates (`tsc`, ESLint, prettier, build, preflight) plus `poster-qa`, `posters.mjs`, `mini-games-qa`, `required-plays-qa`, `level-teaser-qa`.

## 7. Risks and what we do not know

- **Stacking:** the Kitchen after a level already carries Level Complete, a reward card, a Paige tip, the daily gift, the guide hand. A poster that loses the gate is dropped (never queued) so it cannot become the fifth card; step 3 must be played by hand at Levels 2 to 8 to judge the crowd, because the early levels are the busiest.
- **No benchmark:** no public source gives a press rate for in-game posters; the thresholds are targets to learn from.
- **The preview form is new UI** on the poster (Soon tag, no button): the smallest change that avoids a lying button, but it needs a real look at 320 px.
- **Required plays at Levels 2 to 8** are already shown by the Pre-Service Check; poster 4.3 (1) only gives the same fact one moment earlier and a direct button. If the playtest feels doubled, drop 4.3 (1) and keep only "opens next" posters.

## 8. Questions for the developer

1. OK to skip a separate poster section and build 4.1 to 4.3 inside the Mini-games sheet and the Kitchen? (Recommended.)
2. After a serve, show the poster on the Kitchen once the level is complete (recommended), or on the last serve card itself, in place of the teaser line?
3. Should a locked tile's tap open a preview poster (recommended), or only the strip?
4. Is "services left" (a real count) the right stand-in for Carrom Pool's timers? A clock is not planned.

Sources: [Gamespress](https://www.gamespress.com/en-US/Everything-New-All-in-One-Place), [Mistplay](https://business.mistplay.com/resources/mistplay-playtime-events-announcement), [Flaregames](https://medium.com/flaregames-blog/best-practices-for-visualizing-and-communicating-in-game-events-ee53a21dc511), [PocketGamer.biz](https://www.pocketgamer.biz/why-in-game-events-revitalise-your-mobile-game), [InvestGame](https://investgame.net/news/pdf/2025-12-16-liveopsfortheholidayseason/), [UX Collective](https://uxdesign.cc/why-do-we-stress-over-unfinished-tasks-508554c3ef1e), [Laws of UX: Goal-Gradient](https://lawsofux.com/goal-gradient-effect/index.md), [Laws of UX: Zeigarnik](https://lawsofux.com/zeigarnik-effect/index.md), [Playable](https://help.playable.com/en/articles/8037181-best-practices-for-mobile-popup-design), [Ryviu](https://www.ryviu.com/blog/popup-fatigue).
