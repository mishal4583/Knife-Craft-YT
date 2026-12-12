# Proper Quick Cut: front door, saved progress, daily challenge (2026-12-12)

Developer decision (2026-12-12, asked and answered): **Quick Cut first.** A brand-new player's first screen is a Quick Cut; the name card and Level 1 follow it.
This changes the opening set on 2026-12-04. Goal behind it: more plays (see `GROWTH-PLAN-10M-PLAYS-2026-12-12.md`). Plays are NOT guaranteed by any of this.

## What exists (checked in the code today)
30 s run, no fail, ghost-less; chaos moments; juice; 3-star Reputation once a game day; one chest a game day; optional `quick_cut_extra` ad; best score kept in MEMORY only
(lost on reload); the SAME ingredient sequence every run (fixed seed); reachable from Paige's offer, the Kitchen tile and `?quickCut`; "Back to the kitchen" is the only exit.

## What is missing for a "play again" loop
1. It is not the first thing a stranger sees (name card first).
2. No coach on the first ingredient.
3. The best score does not survive a reload.
4. Every run is the same sequence: nothing new tomorrow.
5. No reason to come back the next day (no streak, no daily).
6. The result card does not say how close the next star is.

## Build, in order (each step: tests, gates, browser check)
| Step | What | Where | Rules kept |
|---|---|---|---|
| 1 | Saved Quick Cut progress `business.quickCut` (optional nested): best score, best stars, runs, taster done, today's best, streak | `game/quickCut/progress.ts`, `businessTypes.ts`, save-shape tests | no new top-level field; old saves load; no money, no ledger |
| 2 | The daily challenge: a sequence seeded by the device-local day (`dailyKeyFor`), same for the whole day; streak = consecutive days with a run | `prepRush.ts rushSequence(seed)`, scene `start({ seed })`, bridge, `PrepRush.tsx` | seeded generator only (no `Math.random`); a miss never blocks; "Cut again" stays |
| 3 | Result card: saved best, "N points to your next star", daily best, streak line, Daily button | `PrepRush.tsx` | short copy (`ui-copy-qa`) |
| 4 | Front door: a fresh save lands on Quick Cut with a ghost-hand hint on the first ingredient; on the result: "Open your restaurant" (to the name card and Level 1) and "Cut again"; the taster pays nothing and writes no Reputation or chest | `App.tsx` (load, `gameReady`, name card gate), `PrepRush.tsx` `frontDoor`, `config/youtubeOpening.ts` `YOUTUBE_FRONT_DOOR` (`VITE_YT_FRONTDOOR=0` goes back to name-first) | `gameReady` is sent once, when the first screen can be touched; Esc rule untouched; no text field |
| 5 | Tests: `quick-cut-qa` (progress, seeds, streak), `youtube-ux-qa` O (new first screen), `ytopening.mjs` and the fresh-player harness (a front-door path), `quickcut.mjs` (saved best after reload, daily) | scripts, tools/e2e | rule changes are stated in the tests, none weakened |
| 6 | Docs: REFERENCE, HANDOFF, CLAUDE.md YouTube section (RULE CHANGE note), checklist | docs | |

## Not in this build (said plainly)
- No promise of plays: placement is YouTube's and Mediacube's. What this changes is the first ten seconds and the reason to return.
- Social features, leaderboards and sharing: not built (the platform's rules need checking first).
- The phone test of Quick Cut is still the developer's.
- Telemetry: the YouTube build has no analytics channel, so the effect can only be read from Mediacube's reports.
