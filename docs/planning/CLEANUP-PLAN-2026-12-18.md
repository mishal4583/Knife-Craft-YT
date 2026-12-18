# Cleanup plan (developer 2026-12-18: "make plan for fixing these and then start fixing these")

Source: the whole-game audit of 2026-12-18 (nine "needs repair or cleanup" items). Rules that hold: never cheat the tests (a stale test is
updated to the current rule with a RULE CHANGE note, or retired with its reason written down; never weakened to pass); no economy change; gates
after every step (tsc, eslint, prettier on changed files, build, preflight, the suites the step touches, one browser test at a time).

Two corrections to the audit itself, found while planning:
- Item 1 is NOT a rule break. The 8.5 px floor is measured in the game's own units (`festbubble` reads the computed font size inside the scaled
  stage: every card passes). The 7.6 px figure was the ON-SCREEN size on a 390 px phone, where the whole stage is scaled; the old cards were
  smaller on screen (6.1 px). It stays on the list only as a polish step with a stricter, on-screen guard.
- Item 2 was over-counted: most of the 13 files only mention "stale" in comments about fixes already made. The truly stale or flaky are
  `restaurantfirstlevels`, `restaurantgrandmasfridge` (a retired feature), `phase3` (A, C13-C15), `chefrecords` (1-2, flaky), `economyv25`.

## Order (cheapest and safest first)

| # | Item | What I do | Done when |
|---|---|---|---|
| 4 | Doc drift | HANDOFF / REFERENCE: every "NOT committed / UNCOMMITTED" marker becomes the truth (the tree is clean and pushed); a dated note at the top | no stale marker; the doc says what is pushed |
| 5 | Dependencies | `npm audit fix` (no `--force`); check whether the shipped bundle uses `zod`; rebuild and run the gates | audit shows only what cannot be fixed without a breaking change, with the reason |
| 6 | Card queue | one queue for the celebration cards (rank, badge, memento, champion) so none overwrites another | a QA suite proves order and no loss |
| 2 | Stale browser tests | rewrite to the current rule where a small seed change does it; otherwise retire with a written reason (the QA suite that covers the rule is named) | every listed test passes or is retired in writing |
| 3 | `dessert-run-qa` | find why it takes over 10 minutes; make the loop run it (or give it a documented split) | it is part of the full loop |
| 1 | Festival names on screen | try a better name/picture balance on 4-across cards; add an on-screen guard to `festbig` (a floor that is reachable, said in the test) | on-screen minimum raised or the limit written down |
| 7 | Slow-phone load | measure what the first cut waits for on slow 4G; trim only what is safe | first cut time measured before and after |
| 9 | Source art backup | build one archive of the local-only art folders on D with a manifest | the archive exists and is checked; moving it OFF this disk is the developer's step |
| 8 | Large files | NOT done now: no rewrite of a production game's core (CLAUDE.md section 0); proposal only (split pure data files first, with the tests as the safety net) | a written proposal, no code moved |

## Not in this plan (needs the developer)
Phone tests, YouTube test tool, store assets, accessibility tags, Mediacube questions, deleting the four reference screenshot folders.

## Item 8 proposal: the large files (written 2026-12-18, NO code moved; needs the developer's yes)

What the big files are (measured 2026-12-18):
| File | Lines | What it is | Risk of splitting |
|---|---|---|---|
| `levels/levelDefinitions.ts` | 9,845 | ONE array literal of level data (6 exports at the bottom) | low: pure data |
| `recipes/campaignRecipes.ts` | 8,232 | ONE array literal of recipes (3 exports) | low: pure data |
| `levels/campaignPlan.ts` | 3,873 | chapter / level plan data | low |
| `business/dessertLadderArt.ts` | 2,970 | one art table | low |
| `scenes/PreparationScene.ts` | 8,028 | ONE Phaser class, about 160 methods (cutting, peeling, juice, coaching, chaos) | medium |
| `App.tsx` | 6,671 | `App()` is ONE function from line 792 to the end (about 5,900 lines): every screen's state, ads, notices, cards | medium to high |

Recommendation, in this order, one file per change, each change a mechanical move with no behaviour change:
1. `App()`: pull self-contained state and effects out into hooks in their own files, the same way the card queue just became `celebrations.ts` (candidates: notices and cards, rewarded-ad helpers, the first-run guide wiring). Each move is checked by `tsc`, the QA suites that read App's source, and a browser smoke test.
2. The two data files: split by chapter, re-exporting the same names from the old file so no import changes.
3. `PreparationScene`: only after 1 and 2, by feature (peel, juice, coaching), into helper modules it calls.

Cautions found while planning:
- Several QA suites READ source files by path or diff them against `HEAD` (CLAUDE.md section 5: `phase5-qa` A3 and others). A split needs those suites updated with a RULE CHANGE note, never loosened.
- `levelDefinitions.ts` and `campaignRecipes.ts` feed the frozen economy baseline (`economy-v2-campaign-simulation`): after any split its figures must be identical.
- It does not change what a player sees; the gain is smaller diffs, faster editor and tsc, and less risk of one edit touching unrelated code. So it competes with launch work for time: do it only after the YouTube test-tool run, unless a feature keeps colliding in these files.
