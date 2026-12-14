# Posters: where and how to integrate them (developer 2026-12-14)

Ask: "plan for how and where to integrate this posters efficiently."
Companion docs: `POSTERS-PLAN-2026-12-13.md` (the original plan), `POSTERS-HOOKS-PLAN-2026-12-14.md` (why a poster helps and what is refused).
Status of this file: the plan, then the DECISIONS and what was BUILT (section 0). Developer 2026-12-14: "do research and implement the best" (answers to the four questions in section 7 were left to Claude).

## 0. Decisions and what was built (2026-12-14)

| Question / step | Decision | Why |
|---|---|---|
| Shared gate and host first, then Quick Cut? | YES, built: `game/poster/posterGate.ts` (pure), `components/kc/poster/posterBus.ts` (`offerPoster`, `warmPoster`), `PosterHost.tsx` (mounted once, last, in App; a guard lets the player's action go on if a poster cannot load) | removes the per-screen copies; one place for the rules and the analytics |
| Overlay "busy" count in six hosts (4.2 option 1) | NOT needed: App already computes "nothing else is up" (`homeCalm`, its overlay states). `pushCalm` and `!posterOpen` in `homeCalm` do it in one place, so the guide, Dare popup, Paige and daily gift also WAIT while a poster is up | simpler and cannot go stale when an overlay is added |
| C: Quick Cut streak poster | BUILT, but at MILESTONES only (day 2, 3, 5, 7, 10, 14, 21, 30, 50, 100) and on the first run of a day, over the result a moment after it shows; the week bar fills 1-7 | a banner every day would be noise (the event-fatigue finding) |
| D: Champion poster | DROPPED. A festival champion is already celebrated by the Congratulations card the memento system opens on the next calm Kitchen visit, once (`MementoNews`, `championCelebration`). A poster on the result would celebrate the same win twice. `poster-qa` K guards it. The painted `ev-champion` hero waits for that card to be restyled | found while building, by reading the code |
| E: Unlock poster | BUILT for the FESTIVAL only. Question 2: the mini-games already show a poster when tapped (B), the Second Floor is led by the guide hand, the Health Inspector has his own card | covering them would repeat |
| F: New guest | NOT built (the inspector has a card; the critic and mystery guest need a check against their own cards first) | avoid a duplicate |
| Tutorial overlays (question 3) | BUILT: the festival list's first visit ("Tap a festival to meet your rival."). Mini-games sheet existed. NOT built: Second Floor (the guide hand leads it), Collection, Quick Cut result (the streak poster already speaks there) | the research: contextual, only where nothing guides |
| The 8 mini-game heroes in the new medallion style (question 4) | YES, wanted; art needed: `POSTERS-CODEX-PROMPT-V3-2026-12-14.md` Part A, "OPTIONAL" list H01-H08 (the same file names, so they replace the old ones) | consistent look |

Placement analytics: every poster event now carries `placement` (festival, minigame, streak, unlock).
Browser guards: `posters.mjs` P15 (unlock on a calm Kitchen; not after Level 8 or once a festival is entered), P16 (a real run's streak poster), P17 (no second poster the same day), `coachmarks.mjs` for the festival list; `poster-qa` I (gate), J (streak), K (one champion moment), L (unlock), M (wiring). The harness holds pushed posters back by default (`launch({ pushPosters: true })` allows them), so no other test meets a poster it did not ask for.



## 1. What exists today

| Piece | Where | Notes |
|---|---|---|
| Festival poster | `FestivalScreen.tsx`, on Play, a festival never entered | 15 posters, all with art |
| Mini-game poster | `MiniGamesSheet.tsx`, on tapping a game never played | 8 posters, old (V1) art |
| Tutorial overlay | `MiniGamesSheet.tsx` (`CoachMarks`) | first Mini-games visit |
| Painted hero art not yet shown | `ev-daily-cut`, `ev-streak`, `ev-unlock`, `ev-champion`, `ev-new-guest` | built, waiting for a placement |

Cost, measured in the build: the poster chunk is 2.8 KB JS + 12 KB CSS, the overlay chunk 3.9 KB JS + 1.6 KB CSS, both lazy (not fetched before a poster is due). A hero is about 55 KB and is fetched only when its poster opens. 50 pieces / 1.9 MB sit in `public/poster/` but cost nothing until requested.

Weak points of the current wiring (why this plan is more than "add more posters"):
1. **Each screen owns its own copy** of the "seen" set, the Suspense wrapper, the gating and the analytics call (`FestivalScreen` and `MiniGamesSheet` duplicate about 30 lines). A third and fourth placement would copy it again.
2. **Nothing knows about other overlays.** The game already interrupts with the guide card, the Dare popup, the Restoration reveal, the story overlay, ads and the Level Complete card. Two posters, or a poster on top of one of those, is exactly the "event fatigue" the research warns about.
3. **The hero loads when the poster opens**, so on a slow phone the poster can appear before its picture. A due poster's hero can be warmed up a moment earlier.

## 2. Rules every placement must obey (already rules of this game, plus two new ones)

1. A poster is a **presentation layer**: it reads the save, writes nothing, moves no money, has no dice (rule D7: no new save field). "New" is derived from records the game already keeps; "seen" is session memory.
2. **Real numbers only**; no fake timer, no scarcity, no guilt copy (`poster-qa` H6).
3. **Never needed to progress**; one tap out (X, Esc via `useEscapeClose`, never `preventDefault`); targets at least 48 px; reduced motion respected.
4. A poster is shown only when its **painted hero exists** (`posterHeroReady`).
5. NEW: **one poster slot** for the whole game: at most one poster visible, never on top of another overlay, and a session cap (section 4).
6. NEW: **only at a moment the player is already looking at**: a result, an arrival, a choice. Never on a failure, never in the middle of play, never over the first-minute opening (Playables guidance: onboarding as minimal as possible, contextual prompts over opening screens).

## 3. The placement map (where)

Ranked by value for effort. "Due" is always derived from existing data, never a new field.

| # | Moment | Poster | Hero | Due while | Priority | Status |
|---|---|---|---|---|---|---|
| A | Festival list, Play on a new festival | festival name, rival face, real-money goal | `fest-*` | festival never entered | 3 | BUILT |
| B | Mini-games sheet, tap a game never played | game, one line, Mastery fact | `mg-*` | game never played | 3 | BUILT |
| C | **Quick Cut result card** (developer decision 2026-12-14) | "Day 3 streak" or "Today's challenge: your best 1,240", tomorrow's board as the goal | `ev-streak`, `ev-daily-cut` | a run finished today that moved the streak or the daily best; once a day | 1 | PLANNED, art ready |
| D | **Festival champion**: the third stage of a festival won | "Champion!" with the purse really paid (`festival/rewards.ts` numbers) | `ev-champion` | the win event itself (a moment, not a state, so it needs no "seen" record); first champion of each festival | 1 | PLANNED, art ready |
| E | **Unlock**: back in the Kitchen after the level that opened a feature (Festival L5, Second Floor L11, Car Park L12, Inspector L13, the mini-games' first levels) | "New: Burger Festival opens!" with the one thing it gives | `ev-unlock` | the feature is open and not yet entered (`firstPlays` / `requiredPlayDone`); the level just finished is the opening level | 2 | PLANNED, art ready; text version exists (`levelTeasers`, to Level 20) |
| F | **New guest**: the Pre-Service Check of the first level a special guest (food critic, mystery guest, golden guest) arrives | "A guest is coming: Food Critic" | `ev-new-guest` | that level is the current, not yet completed level | 4 | PLANNED, VERIFY FIRST: the Health Inspector already has its own card (`HealthInspectorCard`), so do not duplicate; do the critic and mystery guest only if they have no card |

Not proposed (and why):
- **The start of every session or "welcome back"**: reads as an ad, adds time before play, the research shows retention is lost before gameplay starts.
- **After a failed round**: do not greet a loss with a banner.
- **Shop, Inventory, Settings, Recipes**: no event, nothing to announce.
- **A "come back tomorrow" notification poster**: needs a "last seen" record the game does not keep (rule D7 needs your approval for a new nested field); revisit only if the data shows a return problem.

## 4. How to integrate it efficiently (how)

### 4.1 One host, one gate, one hook (replaces the per-screen copies)

New files, small:
- `src/game/poster/posterGate.ts`, pure logic, no React. `claimPoster(id, now)` returns true when the single slot is free. Defaults (a first proposal, to be tuned from the analytics): one at a time; at most 3 per session; at least 90 s between two; never while a tutorial overlay or another poster is open. `releasePoster(id)` frees it. Session memory only (a module-level `Set` and counters), nothing saved.
- `src/components/kc/poster/PosterHost.tsx`, mounted ONCE in `App` through `lazyPoster`. It owns the Suspense, the `<Poster>`, the analytics (`poster_shown`, `poster_cta`, `poster_closed` with `{ id, placement }`) and the haptics. A screen calls `offerPoster(data, { onGo })` and does nothing else.
- Builders stay in `game/poster/posterData.ts` (pure, one per kind: festival, mini-game, quick-cut-streak, champion, unlock, guest), each with its `…Due` rule next to it. This is what `poster-qa` already checks, so a new kind is one builder, one due rule and one QA block.

What this removes: the duplicated `posterSeen` sets and Suspense blocks in `FestivalScreen` and `MiniGamesSheet` (moved, not rewritten: their gating tests keep passing), and the chance of a placement forgetting the hero gate or the analytics.

### 4.2 Not stacking on other overlays

The gate needs to know "another overlay is open". Two options, recommended first:
1. **A small `overlayBusy` count in the existing overlay hosts** (guide card, Dare popup, Restoration reveal, story overlay, ad, Level Complete): each increments it while open. The gate refuses while it is above zero. About 6 one-line edits plus one QA that lists every overlay and checks it registers.
2. Or fixed rules only (a poster never at a moment those can appear). Cheaper, but fragile: a new overlay breaks it silently.

A poster that loses the gate is simply dropped for this visit (it is due again next visit). It is never queued, so a player is never shown a stack of old news.

### 4.3 Fast and light

- **Warm the hero**: when the trigger screen opens and a poster is due, `warmPoster(file)` fetches its one hero after idle (`requestIdleCallback`, with a `setTimeout` fallback), so the poster appears with its picture. Skipped on the first minute of a new player's session and when the poster is not due. About 55 KB, only for a due poster, never at start-up.
- **Lazy as now**: nothing poster-related loads until a poster is due; the manifest still prevents 404s.
- **No new art per placement**: a "kind" reuses a tint, a hero and the existing pieces. Adding a placement is data, not assets.
- **Measure the cost** with the existing browser test (P3: chunk not requested before a poster is due; only manifest pieces requested).

### 4.4 Tutorial overlay: where it adds and where it only duplicates

The existing guide hand already leads the first Market, Ingredients, Buy, Kitchen, Open for service path, plus Paige's tasks (`restaurantGuide.ts`: floor machine, server, blacksmith, Prep Cook, staff, cleaning supplies, cleaner, supplier, achievements). An overlay on those would duplicate it. Candidates where nothing guides today (VERIFY each against `restaurantGuide.ts` before building):
1. **Festival list, first visit**: "Tap a festival to see your rival."
2. **Second Floor, first visit (L11)**: "Collect your earnings here."
3. **Collection tab, first visit**: "Mementos you earn appear here."
4. **Quick Cut result, first time**: "Come back tomorrow for a new board."
Each is a `CoachMarkData` builder in `posterData.ts` (the pattern of `miniGamesCoach`) with a due rule, shown once per session, and registered with the same gate. Nothing else needed.

## 5. Rollout in order (each step shippable alone, tests with each)

| Step | Work | Tests | Rough size |
|---|---|---|---|
| 1 | `posterGate.ts` + `PosterHost` in `App`; move A and B onto it; add `warmPoster` | `poster-qa` gate section (one at a time, cap, spacing, dropped not queued); `posters.mjs` unchanged and still green | small |
| 2 | `overlayBusy` in the six overlay hosts | a QA listing every overlay and asserting it registers; one browser case (a poster never over the guide card) | small |
| 3 | **C: Quick Cut streak poster** (E02/E01) | `posterData` due rules with a fixed clock (streak 1, 3, a gap, daily best); browser: finish a run and see it once | medium |
| 4 | **D: Champion poster** (E04) | the third stage won shows it once; a loss or a replay shows none; the prize shown equals the ledger entry | small |
| 5 | **E: Unlock poster** (E03) | each opening level from the existing constants; a moved unlock cannot leave a wrong poster (the same idea as `level-teaser-qa`) | medium |
| 6 | **F: New guest** (E05), only after the check in section 3 | as E | small |
| 7 | Tutorial overlays 1-4 above | `coachmarks.mjs` extended per screen | small each |

Every step re-runs the gates (`tsc`, ESLint, prettier, build, preflight), `poster-qa`, `posters.mjs`, `coachmarks.mjs` and the suites of the screen it touches.

## 6. How to know it works (and when to pull a placement)

Per placement, from the events the poster already sends (`poster_shown`, `poster_cta`, `poster_closed` with `{ id }`, plus the new `placement`):
- **Press rate** = `poster_cta` / `poster_shown`.
- **Close rate** = `poster_closed` / `poster_shown`.
- **Follow-through**: the game's own `level_started` or a mini-game start soon after.
- **Retention**: D1 and D7 of players who met a poster compared with the build before.

Pull rule (a proposal, to be agreed): a placement whose press rate stays under about a third for two weeks, or whose close rate is clearly higher than its press rate, is demoted to a small tag on the tile, because then it is only in the way. The numbers are targets to learn from; no public source gives a benchmark.

## 7. Questions for the developer

1. Build order: steps 1-2 (the shared gate and host) first, then C (Quick Cut streak), as recommended?
2. Should the unlock poster (E) also cover the mini-games' first levels, or only Festival, Second Floor, Car Park and the Inspector?
3. Which tutorial overlays (section 4.4, items 1-4) do you want?
4. Do you want the 8 mini-game heroes regenerated in the new medallion style (still the older art)?
