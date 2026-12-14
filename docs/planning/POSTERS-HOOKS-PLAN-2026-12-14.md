# Poster hooks: research and plan (developer 2026-12-14)

Ask: "do a proper web research and find out how the posters can increase our retention, like YT Playables or other games' poster attention hooks and brainrot, and implement the posters accordingly."

## 1. What the research found (and what it did not)

The web has plenty of live-ops and short-form-video advice and very little hard data about pop-ups specifically; nothing public gives a Playables first-screen number. So the plan below uses the sound principles and MEASURES the rest.

| Finding | Source | What it means for a poster |
|---|---|---|
| Events, timers and limited windows work as external memory: they bring the player back. Each event needs a clear identity, a visible reward and an end. Stacking events back to back causes fatigue. | [Playio](https://blog.playio.co/liveops-strategy-mobile-games-retention), [Game Design Bites](https://gamedesignbites.substack.com/p/liveops-retention-mobile-games) | One poster = one thing, one reward shown, shown once. Never a queue of posters. |
| Daily rewards and streaks work through loss aversion (missing a day feels like losing something). | [arXiv, Korean mobile games](https://arxiv.org/pdf/2504.10714) | A streak poster (Quick Cut) with the REAL day count. No guilt copy. |
| Goal-gradient: effort rises as the goal gets near; starting with progress already shown ("endowed progress") raises completion. | [Kivetz, Urminsky and Zheng](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration), [Laws of UX](https://lawsofux.com/goal-gradient-effect/index.md) | Show real progress bars and the goal in real money; the bar fills as the poster opens. |
| "Juicy" interfaces: a small input gets an exaggerated sound, motion and light answer. Hyper-casual games are understood in seconds, with no menus. | [Korean design article](https://brunch.co.kr/@bgm/283), [DEV Community](https://dev.to/krishanvijay/what-makes-hyper-casual-games-so-addictive-24me) | Stacked motion at the open (pop, sheen, shine), a haptic tick, one big button. |
| Short-form hooks: motion, high contrast, a curiosity gap that pays off fast, a first-frame text under 15 words. Stacking cues compounds the effect. | [RocketShip](https://www.rocketshiphq.com/ad-hooks-stop-the-scroll/), [CapCut](https://www.capcut.com/create/short-form-video-hooks) | The poster is read in about a second: a bright hero, a glow, a "New" tag, one short goal line. |
| Variable-ratio rewards and near-misses are slot-machine mechanics, flagged as exploitative. | [Game Developer](https://www.gamedeveloper.com/design/exploitative-game-design-beyond-the-f2p-debate) | We do NOT use them. |
| Google's Playables guidance: onboarding as minimal as possible, better as contextual prompts than opening screens; Esc closes dialogs (never `preventDefault`); avoid scrollbars; ads opt-in, never pushed. | [Playables design best practices](https://developers.google.com/youtube/gaming/playables/certification/best_practices_design), [FAQ](https://developers.google.com/youtube/gaming/playables/support/faq) | A poster is skippable in one tap, never needed to progress, shown once a visit. A study of long gaming videos found retention drops until play starts, so time before play is a cost. |

"Brainrot" here means: very fast stimulation, loops, streaks and near-misses. We take the ATTENTION half (motion, contrast, curiosity, juice, goal gradient, streaks on real data) and refuse the EXPLOITATION half.

## 2. Our rules for a hook (all already rules of this game)

1. Every number is real. No fake timer, no fake scarcity, no "only 2 left" (SECOND-FLOOR design: "never a fake timer"; poster plan 4b: never a made-up number). `poster-qa` H6 greps for hurry, countdown and scarcity wording.
2. No dice for money; no variable-ratio reward popup.
3. No new save field (rule D7): "new" is derived from records the game already keeps, "seen" is session memory.
4. Once a visit, one tap out, Esc closes, never needed to progress (YouTube Playables).
5. No guilt or shame copy, no notification promise.
6. Haptics only through `game/haptics.ts` (Settings toggle); everything that moves stops under reduced motion.

## 3. The hooks, and their status

| # | Hook | Built from | Status |
|---|---|---|---|
| H1 | Read in one second: a "New" corner tag, a hot glow, a hero that pops in, one short line | contrast + motion + curiosity | BUILT |
| H2 | Goal in real money: "Win all 3 stages: $500.00 in prizes." shrinking as stages are won | goal gradient | BUILT (festival) |
| H3 | A face to beat: the rival chef's real painted portrait beside "vs Chef Dolly" | competition, a person not a number | BUILT (festival; the 49 portraits exist) |
| H4 | Progress that fills: lit bar segments animate in one by one | goal gradient, anticipation | BUILT |
| H5 | Juice: a haptic tick when it opens and a firmer one on the button, a shine that crosses the button every few seconds, a gold sheen across the panel | stacked cues | BUILT |
| H6 | One tap out: the X, Esc, once a visit | Playables guidance | BUILT |
| H7 | Streak poster on the Quick Cut result card: the real day streak, tomorrow's cut as the next goal | loss aversion, open loop | BUILT (2026-12-14) on the Quick Cut RESULT CARD with the E02 flame art: milestone days only (2, 3, 5, 7, 10, 14, 21, 30, 50, 100), the first run of a day, the real day streak with a week bar, tomorrow's board as the goal, no guilt copy |
| H8 | Celebration posters (unlock, champion, new guest) with the reward shown | reward preview | PLANNED (needs E03-E05 art) |
| H9 | "Next up" teaser after a win: the real next unlock level, from `levelTeasers` | open loop | PLANNED |
| H10 | More tutorial overlays (Market, Kitchen, Business) | contextual prompts, not opening screens | PLANNED (awaiting the developer's list) |
| H11 | A return poster when a festival has been waiting a while | win-back | PLANNED, needs a "last seen" record the game does not keep: needs the developer's approval for a nested field (rule D7) |

REFUSED: a countdown to nothing, "only N left", a chest that pays a random amount, a sad chef, guilt copy.

## 4. How we will know it works

The poster already sends `poster_shown`, `poster_cta` and `poster_closed` with `{ id }`. Read, per poster id:
- button rate = `poster_cta` / `poster_shown` (aim: most players press it; a rate under about half means the poster is in the way);
- close rate = `poster_closed` / `poster_shown`;
- the game's own `level_started` after a poster (did it lead into play).
Two weeks after release compare D1 and D7 retention of the players who met a poster against the earlier build. Public sources give no number to copy, so these are targets to learn from, not promises.

## 5. Art

`docs/planning/POSTERS-CODEX-PROMPT-V3-2026-12-14.md`: the 20 central hero emblems (F01-F15, E01-E05, optionally H01-H08 again), and four painted panel backgrounds (T01-T04) that replace the CSS lattice. The four-point sparkle star (it read as an AI logo) is banned from every prompt.
