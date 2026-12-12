# Gate 4 (the first minute) and Gate 5 (return reasons): work plan (2026-12-12)

From `10M-PLAYS-MASTER-CHECKLIST-2026-12-12.md`. STATUS 2026-12-12: GATE 4 is BUILT (4.1 sooner loading screen, 4.2 star meter and taster assist, 4.3 next-guest card; NO welcome cosmetic: the developer said "do whatever" and the recommended answer was taken). GATE 5 is still PLAN only. Rules that hold for every item: no money, no ledger entry, no Reputation without its own limit and `reputation-qa` check; a mistake never
blocks and a restart is one tap; short copy (`ui-copy-qa`); Reduced motion respected; no ad needed; no text field; English only; each new nested save field needs the developer's approval first (rule D7); one change per release.
Sizes: S = a few hours, M = about a day, L = several days. Targets are MY proposals from mobile benchmarks, not Playables data.

## What the code says today (checked)
- Quick Cut: 30 s; belt speed 0.20 to 0.30 belt-lengths a second (so an ingredient takes about 5 s to cross); the first ingredient arrives after about 0.7 s, then every 1.1 s down to 0.7 s; stars are by pieces cut: 2 stars at 8, 3 stars at 12 (`QUICK_CUT.STARS_AT`).
- Chaos moments start at 8 s (`QUICK_CHAOS.FIRST_MS`), one every 12 s.
- The taster pays nothing (no Reputation, no chest); its result card says "Open your restaurant".
- On a slow-phone test the shell paints at about 2.9 s and the belt is cuttable at about 4.8-5.0 s.
- The first money in the real game still comes at the first serve (Level 1), minutes later.

## GATE 4: the first minute
Time budget I am designing to (from page open): 0-3 s loading and shell; 3-5 s belt appears; **by 10 s a first cut with a visible reward; by 15 s a second visible reward; by 45 s a reason to go on.**

### 4.1 Load under 5 s on the slow-phone test (M)
- The taster does not show the Kitchen, but the loading screen still waits for the Kitchen's backdrop and Paige's picture (`first` list in App's load). For a fresh save use an EMPTY list, so the shell shows sooner. (S)
- Measure again with `loadtime.mjs`; the belt number is the gate (5 s).
- If still over: start `loadPrepRush()` at the very start of `main.tsx` for everyone (returning players pay about 1.2 MB early, then every later cut is instant; decide by the number). (S)
- Last resort (L, not planned): a smaller Phaser build. Also ask Mediacube whether their host serves Brotli.
- Tests: `loadtime.mjs` gate; `youtube.mjs` (gameReady once); `quick-cut-proper-qa` W.

### 4.2 A first reward by about 10 s and a second by 15 s (M)
- **Star meter in the HUD** (Quick Cut only): three star slots that light as pieces are cut, so progress is visible from the first cut. Star 1 lights at the FIRST cut (a pop, a chime from the existing recordings, a haptic tick), star 2 at the taster's lower mark.
- **Taster assist** (`QUICK_TASTER` in `prepRush.ts`, used only when `frontDoor`): 2 stars at 4 pieces, 3 stars at 8; ingredients 20 % larger for the first 10 s; belt at the slow start speed for the first 10 s; no chaos before 10 s. After the taster the normal numbers (8 / 12) apply. This is difficulty only, never a hidden rule (the "instructions are never a difficulty" rule stays).
- **Proof by simulation:** a browser test of a clumsy player (taps only, never a clean swipe, one tap every 400 ms) must reach 2 stars in the taster; a competent player reaches 3. (`frontdoor.mjs`)
- QA: thresholds are read from one table; the taster table never applies outside the taster; no money or Reputation in either.

### 4.3 A hook by about 45 s (M) and the bridge to the restaurant
- The taster's result card shows what is next, not just "Open your restaurant": the first guest's dish picture and one line ("A guest is waiting for {dish}"). Source: the Level 1 order's existing dish art; no new art.
- **Decision for you:** a welcome cosmetic (one named fixed Collection splash, D5) given when the player leaves the taster. It breaks today's "the taster pays nothing" rule on purpose, so it is only built if you say yes; the cosmetic touches no money and no Reputation.
- Tests: `frontdoor.mjs` (card shows the dish and the one button; nothing paid unless you approve the cosmetic).

### 4.4 Reading the result (needs Gate 3)
60-second survival and median first session cannot be read without the platform's numbers or the optional on-device journal; until then they come from the five-player watch.
Targets: 70 % or more still playing at 60 s; median first session over 3 min.

## GATE 5: return reasons

### 5.1 The streak where the player lives (S)
- A small chip in the Kitchen's top row (`kitchen-top-row`): "🔥 N" when the streak is 1 or more; tapping it opens Quick Cut's daily challenge. Hidden for a player who has never played Quick Cut. Short copy; checked by `ui-copy-qa`, `layout-fit-qa`, `aspect.mjs`.
- Source: `quickInfoOf` (already built). No new save field.

### 5.2 A "tomorrow" line at the end of a session (M)
- One pure function `tomorrowLine(save, now)` that picks ONE thing, in this order: tomorrow's daily challenge (if today's was played), the next unlock from `comebackPreview` / `servicesToGo`, the daily gift. No new save field.
- Shown on: the Quick Cut result card (last line) and the closing card of a game day. NOT added to the Level Complete card (its size and 2.6-4.2 s timer stay as they are; `stories.mjs` guards its fit).
- Tests: a QA table of inputs to line (like `quickTileLine`), a browser check at 320x568.

### 5.3 The early valley, services 5-10 (M)
- **Option A (cheapest, recommended):** let a dare name Quick Cut ("Get 2 stars in Quick Cut"). The dare system already exists from Level 5 (D2, D3), pays Reputation from `daresWon` with its own daily limit, and one dare a day; a Quick Cut dare gives the valley a daily reason with no new screen. Needs `task-gating-qa` (words) and `skill-challenges` checks.
- **Option B:** a second Paige beat (like `quick-cut-offer`) at Level 5-6: "Today's challenge is open", at most one beat a day, with Later. More copy, more tests.
- Recommendation: A first; B only if the numbers say the valley is still empty.

### 5.4 One earned rest day a week (M; NEEDS YOUR APPROVAL: a bigger `business.quickCut`)
- Rule: playing on 3 different days in a week earns one rest day (held up to 1); a missed day uses it by itself and the streak holds; with none, the streak restarts at 1 and nothing else is lost. Cosmetic only; never bought, never an ad.
- Needs the last seven run days stored (`days: string[]`) and a `rest` count in `quickCut` (nested, optional). `withQuickRun` stays the only writer; QA: S-series cases for a missed day with and without a rest day, an old save, a clock that goes backwards.
- If you say no: nothing is built; the streak simply restarts.

### 5.5 A weekly theme (L for the full version; M for the cheap one; DECISION on art cost)
- **Cheap version (no new art):** a week key (device week) picks one of six themes in rotation (for example Soup, Citrus, Garden, Sweet, Spice, Street). The theme re-weights Quick Cut's ingredient mix (reusing the four existing kinds), puts one existing belt theme on, and names a three-item SET from the 22 Collection items already drawn; finishing the week's three daily challenges completes the set (a given item, like a memento). Collection Book shows "2 of 3".
- **Full version:** new art per week (a belt, a splash, a card). The art cost is yours; I would only plan its content after you see the cheap version's numbers.
- State: the week's progress needs a small nested field (approval, D7). Guards: `collection-qa`, `quick-cut-proper-qa` (week key, rotation, no repeat of a theme twice in a row), a browser test.

### 5.6 Reading the result
Targets: day-1 return 30 %, day-7 10 %, day-30 3 % (median about 22 / 4 / 0.7; top 10 % about 40 / 12 / 4 for mobile). If the platform cannot report them, use the watch and the journal and say so.

## Release order (one change each, 14 days read between them)
| Release | Content | Why this order |
|---|---|---|
| R1 | The front door, daily challenge, streak, tile line (built, not shipped) | The base; also sets the baseline for everything after |
| R2 | Gate 4: load fix, star meter, taster assist, the next-guest card | The biggest lever, and cheap to read (first-session length) |
| R3 | 5.1 streak chip + 5.2 tomorrow line | Next-day return |
| R4 | 5.3 valley dare (Option A) | Early drop-off |
| R5 | 5.4 rest day (if approved) | Only after the streak itself shows an effect |
| R6 | 5.5 weekly theme (cheap version) | Week-scale return; most content |
Roll back the last release if plays per day fall against the previous baseline (decision table in the master checklist).

## What I need from you
1. Welcome cosmetic at the end of the taster: yes or no (4.3).
2. Taster assist numbers (2 stars at 4 pieces, 3 at 8): fine, or different.
3. Quick Cut as a dare target (5.3 A): yes or no.
4. Rest day (5.4): yes or no (needs the nested field).
5. Weekly theme (5.5): cheap version first: yes or no.
6. The Gate 1 items still stand first: the phone test, the test tool run, and approval of `business.quickCut`.
