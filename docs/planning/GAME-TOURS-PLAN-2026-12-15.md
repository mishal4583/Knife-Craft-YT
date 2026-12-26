# First-play tours inside the mini-games and the festival round (2026-12-15)

> **Replaced (developer 2026-12-26):** the tours and the text how-to cards are now one picture guide a game; see REFERENCE "Picture guides".

Developer, 2026-12-15, with a screenshot of another game's tutorial (the screen dimmed, a few real things left bright, a short white label and a curved
gold arrow for each, "Tap to Continue"): "did we add proper game play instructions for minigames and festivals? If not plan for it properly and add them;
if assets are needed give codex prompt."

## What there was before

| Screen | Before |
|---|---|
| Mini-games sheet, festival list | the pointing overlay (`CoachMarks`, 2026-12-14): yes |
| Stock the shelves, Fridge Sort, Check the delivery, Fridge Check, Sauce Station, Car Park | a first-time TEXT how-to card (Fridge Check an illustrated tour) |
| Unload the Van | a how-to card only while it is a required play |
| Dessert Run | nothing but a small "Tap me" hand |
| Festival round | a hand and a line for the first two orders of the first festival, no overview |
| Inside any game | NO overlay that points at the real board |

So the answer was: partly. Every game said what to do in words; none pointed at the thing.

## What was built

One **tour** per game, the same overlay as the reference, drawn over the LIVE board on the player's first play: the real elements stay bright, each has a short
label and an arrow, one tap goes on. It reuses `CoachMarks`; a tour never draws a copy of the game.

- `game/poster/tourData.ts`: the nine tours (eight mini-games and the festival round), at most three marks each, labels 40 characters or fewer, plain English.
  `tourDue(save, id)`: due while the player is still new to the game, read from what the game already saves (the same rule as its poster); the festival tour
  until any festival was entered. A mark may light only a `part` of its element (a canvas is one element; `partWide` for a wide window).
- `components/kc/poster/tourBus.ts`: offers a tour, once per game per visit (session memory, no save field, rule D7). While it is up the game is held through
  `PauseManager` (the games already stop their clocks for it); only a pause the tour took is lifted by it.
- `TourHost.tsx` (mounted once in App, last) draws it; if its chunk fails it steps aside and lifts the pause. `useGameTour(id, ready, due)` is the one line each
  game adds.
- `CoachMarks`: lit boxes are clipped to the window; the label side never writes over a short element and keeps clear of the bottom 100 px; "Tap to
  Continue" moves to the top when a lit element reaches the bottom; the overlay sits above every game screen (z-index 130).

## Decisions

1. **The how-to cards stay** (CLAUDE.md section 10: every game opens with one). The tour comes AFTER the card (and after a "Start" card), never instead of it,
   and costs one tap. Dessert Run and the festival round, which had no card, get the tour as their first-time instruction. If the developer finds poster, card
   and tour too long in a row, dropping the automatic card for a game is a one-line change (`guide` starts false) and a rule change to be made by them.
2. **Marks per game** (what a beginner has to touch, in order): Stock the shelves: the shelf, Undo. Check the delivery: the crate, the magnifier. Fridge Sort:
   the shelves, the basket. Fridge Check: the card, the three piles. Sauce Station: the step ladder, the pantry. Car Park: the lot, the patience hearts. Dessert
   Run: the waiters' lanes, the dessert name. Unload the Van: the clock, the van. Festival: the food trays, the plates, the rival's score. Clocks are not marked
   in the sort games (the label would sit on the clock or collide with "Tap to Continue"; the how-to card says it).
3. **No game-name header** over the overlay (the reference shows the game's logo): the game screens have full top bars, so it collided with labels. Dropped.
4. **No new assets are needed.** The arrows and rings are drawn in code (the look the developer approved on the sheet and the festival list) and every picture
   a tour needs is the game's own board. Nothing to give Codex. (A painted gold arrow set could replace the drawn ones later; it is a polish, not a need.)

## Guards

`game-tour-qa` T1-T7 (every game has a tour of 1-3 marks, labels plain and 40 characters or fewer, every mark points at a `data-testid` the game's source
really draws, one `useGameTour` per game, due rules, PauseManager, the how-to card untouched and the tour offered after it); `tools/e2e/gametours.mjs` G1-G7
(all eight mini-games and the festival show it with every mark placed, the clock is held and runs again, Esc closes it, a played game shows none, 320x568 to
1280x720). The test harness taps a coach overlay by itself unless `launch({ coach: true })`.
