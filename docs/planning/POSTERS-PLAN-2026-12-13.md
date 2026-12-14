# Posters for mini-games, festivals and events (plan, 2026-12-13)

Developer idea (2026-12-13, two reference pictures from another game): "what if we design some posters like this for mini games and other things, make plan".
**This is a PLAN only. Nothing is built. Nothing here is a promise of plays or retention** (an estimate is at the end, with its limits).

## 1. What the two references actually do (layout lessons only)

| Picture                       | Pattern                                                                                                                                                                                                                                | What to take                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Coach overlay on an event hub | The real screen stays visible, dimmed. A logo plate sits on top. Three short lines, each with a curved arrow to the real thing it talks about ("Play and score runs", "Win chests", "Earn pieces"). "Tap to Continue" at the bottom.   | Show the REAL controls with arrows, three lines at most, one tap to go on.             |
| Event poster card             | Full-colour radial burst backdrop, a small logo plate, the event's name in big letters, ONE hero picture in a round medal, three stat bars, one line of copy, ONE big green button ("Let's Go!"), page dots for a carousel, a close X. | One hero, one line, one button, a way out. The backdrop colour tells the event's mood. |

**They are another game's art. We copy the idea, never the pictures, names, logos or wording** (the YouTube build also needs thumbnails without other people's logos). Our posters use our own food, chefs and rivals.

## 2. What we already have (checked in the code, so nothing is duplicated)

- The Mini-games sheet (`MiniGamesSheet.tsx`, registry `game/business/miniGames.ts`): 8 games, each with a `glyph`, a two-colour `tint`, and painted pieces in `public/business/minigames/` (`icon-*`, `card-red`, `card-purple`, `name-ribbon`, `pill-*`, `lock-badge`) loaded through `minigamesArt.ts` (a missing piece falls back to a CSS look).
- Every mini-game already opens with its own how-to card (rule in CLAUDE.md §10; `FridgeCheckHowTo.tsx`, `carPark.howto`, etc.).
- The Burger Festival and the other 14 festivals: a start card (`fest-start`), rival portraits and 9.5 MB of art in `public/festival/` (food, people, places, stall, ui).
- Paige's guide hand and notebook (`assistant/`), the Quick Cut coach hand, the story milestone cards (`story/MilestoneBanner`), the feature-unlock list (`config/featureUnlocks.ts`), the dare popup, the champion card, the Collection Book.
- Cheap helpers: `dailyKeyFor` (the device's local day, so a "ends in 5h 12m" line needs no server), `useEscapeClose`, `fitLayout` (every aspect ratio), `sendAnalyticsEvent`.

So the poster is a **presentation layer over what exists**, not a new system.

## 3. The idea in one sentence

One reusable **`<Poster>`** (a lazy chunk): a tinted burst backdrop, a plate with the name drawn by the game in Fraunces, ONE hero picture, up to three honest facts, ONE button, an X. A second mode, **`<CoachMarks>`**, shows the real screen dimmed with up to three arrows. Both are shown once, never in the way.

## 4. Where posters go (ranked by value for the cost)

| #   | Poster                           | When it shows                                                              | Hero picture (already in the game)                                    | The three facts (must come from real data)                                                                               |
| --- | -------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| P1  | **Festival poster** (15)         | Opening a festival from the select screen; a NEW festival unlocking        | The festival's food + the first rival's portrait (`public/festival/`) | Stage (1 of 3), the rival's name, customers in the round; the stage prize (`festivalPrize`)                              |
| P2  | **Daily Quick Cut poster**       | The Kitchen tile, the first time each device day                           | The Quick Cut belt art                                                | Today's seed is the same for everyone on this device, "ends in Xh Ym" (local midnight), the streak (`business.quickCut`) |
| P3  | **Mini-game intro poster** (8)   | The FIRST open of each game, as page 1 of its existing how-to tour         | The game's `icon-*` picture                                           | What you do (one line), what it trains (links to its skill badge), whether it is required (`requiredPlays`)              |
| P4  | **Unlock poster**                | A feature opens (`FEATURE_UNLOCKS`, Second Floor, Car Park, ...)           | The feature's Kitchen tile art                                        | One line of what it is; no level numbers (rule: unlock copy never names a level, `service-loop-qa` U1)                   |
| P5  | **Champion / badge poster**      | A festival won in all 3 stages, a skill-badge tier                         | The memento or badge art (`public/badges`, `collection`)              | What was won; the memento joined the Collection                                                                          |
| P6  | **Chaos / special guest poster** | Replaces nothing: the existing specials card stays; this only dresses it   | The guest's card picture                                              | None new                                                                                                                 |
| C1  | **Coach marks** (image-1 style)  | First visit to the Mini-games sheet, first festival, first Collection Book | The real screen                                                       | 3 arrows: "Tap a game", "Required ones say so", "Stars fill the Book"                                                    |

Not posters: anything with a price or an ad (no ad button on a poster; the ad spots stay where they are), anything inside the first 60 s of a new player's run (Gate 4: the taster stays untouched).

## 4b. The "stat bars" trap (rule, not decoration)

The reference's Force / Aim / Time bars are item stats. Ours would be **fake** if invented. The only honest bars we have are the ones the game already measures: a mini-game's own **mastery** (`progression/miniGameMastery.ts`, 7 mastery badges) or a festival's **stage count**. So: bars only where a real number exists (P1 stage dots, P3 the player's own mastery tier, P2 the streak); otherwise three plain lines. A mini-game's instructions are never a difficulty (rule 2026-11-17): the poster adds clarity, it hides nothing.

## 5. Build plan (small steps, each with tests, gates and a browser check)

| Step | What                                                                                                                                                                                   | Where                                                                      | Notes                                                                                                                                            |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0    | **Developer decisions** (section 8)                                                                                                                                                    |                                                                            | Before any code                                                                                                                                  |
| 1    | The `<Poster>` primitive + `<PosterBackdrop>` (CSS burst tinted by `MiniGameEntry.tint`, no bitmap per poster) + `posterData.ts` (pure data: id, title, line, three facts, tint, hero) | `components/kc/poster/`, `game/poster/`                                    | Lazy chunk (like `lazyPrepRush.ts`), so the 1.8-3.3 s load gate is untouched (re-run `loadtime.mjs`)                                             |
| 2    | Pilot P1 on the Burger Festival + P2 on Quick Cut                                                                                                                                      | `festival/`, `Kitchen.tsx`                                                 | Smallest scope that shows whether it feels good; developer checks it on a real phone BEFORE step 3 (rule 2026-11-14: no polish before play-feel) |
| 3    | P3 for the 8 mini-games as page 1 of each how-to                                                                                                                                       | each `*Game.tsx`                                                           | Reuse each game's existing "seen" flag (see 6)                                                                                                   |
| 4    | P4 unlock + P5 champion/badge                                                                                                                                                          | `featureUnlocks.ts`, `champion.ts`                                         | Replaces toasts, never adds a second card                                                                                                        |
| 5    | C1 coach marks (arrows to real elements by `data-testid`, re-measured on resize)                                                                                                       | `poster/CoachMarks.tsx`                                                    | 3 arrows max, one tap to go on, skippable                                                                                                        |
| 6    | Hero art upgrade (optional): Codex prompt written, `POSTERS-CODEX-PROMPT-2026-12-13.md` (19 shared pieces + 8 mini-game, 15 festival and 5 event heroes = 47 files), built by a script into WebP                                                                                  | `docs/planning/POSTERS-CODEX-PROMPT-*.md`, `scripts/make-poster-assets.py` | Only if the pilot proves its worth; budget below                                                                                                 |
| 7    | Docs: REFERENCE section, HANDOFF line, CLAUDE.md only if a rule changes                                                                                                                |                                                                            |                                                                                                                                                  |

## 6. Rules it must keep (so it cannot break the build or the certification)

- **No new save field without the developer's approval (rule D7).** "Seen once" is derived from what exists: the per-game how-to flags (`carPark.howto`, Fridge Check stage seen, a festival's `record`, `quickCut` daily key), else **session memory only** (shows once per visit). A persistent poster-seen list would be a NEW nested field: ask first.
- English only. Short copy: one line of 48 characters or less per fact (`ui-copy-qa` style), longer text behind an ⓘ.
- Touch targets 48 px or more; text 12 px or more (nothing under 8.5 px); no sideways scroll at 320x568, 360x640, 390x844, 430x900, 768x1024 and the landscape sizes (`fitLayout`, aspects 9:32 to 32:9).
- Esc closes through `useEscapeClose` and NEVER calls `preventDefault` (YouTube PDF: MUST NOT). A poster always has an X AND its button; never blocks progress.
- Haptics only through `game/haptics.ts`. Audio: recorded files only (no new sound needed; reuse the existing tap).
- No network, no external fonts, no animation library, CSS transform/opacity only; a poster's hero is an existing picture.
- A stylesheet never styles another screen's class unscoped (`css-scope-qa`); a poster's classes are `kc-poster-*`.
- No `Math.random` (the daily seed is the existing seeded one); no wall-clock inside saved money rules (the countdown is display only).
- Platform rules: no pause on the Page Visibility API, no sessionStorage or cookies (preflight) - "session memory" means a module variable.

## 7. Tests and measures

- `scripts/poster-qa.mts`: every mini-game has a poster; every festival has one; titles and lines within length; no level number in unlock copy; no money words where the dare/task-gating rules forbid them; facts read real data (a stage poster says "Stage 2 of 3" only when it is stage 2); no `Math.random`.
- `tools/e2e/posters.mjs`: shows once; the button starts the game; X and Esc close it; the game's own how-to follows page 1; no console errors; 5 upright sizes plus 844x390 and 1280x720; the poster never covers the first-minute taster.
- Re-run: `loadtime.mjs` (the poster chunk must not be in the first load), `escape.mjs`, `aspect.mjs`, `aspectgames.mjs`, `css-scope-qa`, `ui-copy-qa`, `mini-game-routes-qa`, `required-plays-qa`.
- Analytics (stable snake_case, no personal data, `sendAnalyticsEvent`): `poster_shown {id}`, `poster_cta {id}`, `poster_closed {id}`. Read them in Mediacube's report: compare each mini-game's first-play rate and the how-to completion BEFORE and AFTER the pilot. If a poster lowers the start rate, remove it.

## 8. Decisions for the developer (my recommendation first)

1. **Scope of the first build**: festival poster + Quick Cut daily poster as a pilot (recommended), or all eight mini-games at once.
2. **"Seen once" memory**: derive it from existing flags and session memory (recommended, no save change), or approve ONE new optional nested field `business.posters` (a list of seen ids) so a poster never repeats across days.
3. **Hero art**: use only the pictures we already have for the pilot (recommended), or order new Codex hero art now (about 29 pictures).
4. **Coach marks** on the Mini-games sheet (C1): yes after the pilot (recommended), or never (Paige's hand may be enough).
5. **Do posters replace the existing how-to cards or sit in front of them?** Recommended: in front, as page 1, so the rule "every game opens with its how-to" keeps its tests.

## 9. Size and load budget

- Posters add no bitmap per poster: the burst is CSS; heroes are existing WebP. If new hero art is ordered: 60 KB or less per picture, about 1.7 MB for 29, lazy-loaded with the poster chunk and probed through `artProbe.ts` (a missing picture falls back to the game's emoji glyph and tint, never a blank).
- The poster chunk loads on first need, not at start: the YouTube load gate (5 s; measured shell 1.8-2.5 s, belt 2.9-3.3 s) must stay as it is.

## 10. Risks, said plainly

- **Friction**: each poster is a tap before play. Mitigation: once per game, one tap, skippable, never in the first minute, never twice.
- **Fake polish**: bars or numbers that are not real would break the "mini-game instructions are never a difficulty" and the honesty rules. Mitigation: only real data (section 4b).
- **Feeling**: whether a poster FEELS rewarding is a phone question, not a test question (same rule as the new-mini-game rule of 2026-11-14): the pilot needs the developer's phone before the rest.
- **Expected effect**: unknown. Posters should help a stranger understand a game faster and make the festivals and the daily feel like events; that supports the retention plan (`RETENTION-DESIGN-20-PLAN-2026-12-12.md`, `GATE4-GATE5-PLAN-2026-12-12.md`) but is NOT a guarantee of plays. No number is claimed here; the analytics above decide.
