# KNIFECRAFT — PLAYGAMA EDITION — CLAUDE PROJECT INSTRUCTIONS

RULES ONLY; keep this file lean. Details: `docs/REFERENCE.md` (same section
numbers). Status / open items: the top of `docs/HANDOFF.md`. Past work:
`docs/HISTORY.md`. A new feature gets its details in REFERENCE and a short
status line in HANDOFF; this file changes only when a RULE changes.

## YOUTUBE / MEDIACUBE FORK (developer 2026-12-04): READ THIS BEFORE §2, §3, §4

THIS FOLDER (`Knife Craft YT`, branch `youtube-mediacube`) is the **YouTube Playables build, published through Mediacube**. The Playgama build is the
original `D:\WORKS\GAMES\Knife Craft` folder and is kept AS IS: never copy this folder's platform files over it. Mediacube = YouTube Playables only;
Playgama = every other platform with `excludedPlatforms: ["YOUTUBE"]` (only ONE publisher may list the game on YouTube: Google rejects substantially
identical Playables). Remote (developer 2026-12-04): `origin` = `https://github.com/mishal4583/Knife-Craft-YT.git` (public; local branch `youtube-mediacube` is pushed as its `main`). Push only when the developer asks; a push to `main` runs `.github/workflows/deploy.yml` and deploys GitHub Pages (needs Settings > Pages > Source: GitHub Actions). Never push this folder to the Playgama repo `mishal4583/Knife-Craft`.
- **Platform:** `index.html` loads the YouTube SDK (`https://www.youtube.com/game_api/v1`) first; there is NO Playgama Bridge. `src/game/youtubeBridge.ts`
  (the only file that touches `ytgame`) presents `ytgame` to `PlayablesSDK.ts` as the Bridge it already speaks, installed first thing in `main.tsx`;
  outside Playables (no `ytgame`, or `IN_PLAYABLES_ENV` false) nothing is installed and the game plays on localStorage. §2's Playgama-Bridge rules
  (Bridge config, Bridge analytics, Playgama leaderboard, interstitial delay in the Bridge config) do not apply here; `config/playgama-bridge-config.json`
  is kept only because QA suites read it (it is not in `public/`, so it never ships).
- **Rules of this build** are YouTube's certification (docs: Downloads `zabava-playables-docs.pdf`): `npm run preflight` is `scripts/youtube-preflight.mjs`;
  QA `youtube-bridge-qa`; browser `KC_YOUTUBE_STANDIN=1 node tools/e2e/youtube.mjs` (the harness answers the SDK script with a stand-in `ytgame`; every
  OTHER browser test needs `KC_YOUTUBE_STANDIN=1` too, since there is no Bridge CDN script to stub).
- **Done for YouTube (2026-12-04, details HANDOFF top):** the restaurant name is PICKED from a list, never typed (Privacy 4.2: no text field anywhere; `restaurant-name-qa` P);
  Esc closes dialogs through `useEscapeClose` and NEVER calls preventDefault (PDF: MUST NOT); haptics go only through `game/haptics.ts` and have a Settings toggle; no overall
  mute button (separate Sound / Music are allowed; the platform's audio state always wins); every aspect ratio 9:32 to 32:9 works through `fitLayout`. Guards: `youtube-ux-qa`,
  `tools/e2e/escape.mjs`, `aspect.mjs`, `aspectgames.mjs`.
- **Opening (developer 2026-12-04, `config/youtubeOpening.ts`):** a new player has no intro: straight into Level 1's cutting (ONLY the first order's food is bought from the opening cash, by the Market's own purchase) -> serve, WITH the Server asked for when the plate is ready and the Cashier when the guest has eaten (RULE CHANGE, developer 2026-12-05) -> Level 1 ends, no other guest -> the guide's hand leads on (Market > Ingredients > Buy > Kitchen > Open for service) into Level 2. "Stock the shelves" is asked for only when supplies were bought (RULE CHANGE 2026-12-05). RULE CHANGE (developer 2026-12-28): no name card first; the game picks a name from the list by itself and asks once, on the Kitchen after the second service, whether to change it (`restaurant/restaurantName.ts` `nameOfferDue`). English only (YouTube MUSTs only English). Guard: `youtube-ux-qa` O, `tools/e2e/ytopening.mjs`, `namecardflow.mjs`; the longer opening is a `VITE_YT_OPENING=0` build.
- **Quick Cut is REMOVED (RULE CHANGE developer 2026-12-18, "remove the quick cut from the entire game and all these collection shits"):** no taster, mode, pot, chaos, `quick_cut_extra` ad, streak or poster; with it the juice splashes, belt themes, blade trails and cut-sound packs. Endless Prep Rush stays (it pays and saves nothing). An old save's `business.quickCut` and removed cosmetic ids are never read and never dropped by force.
- **Interstitial pacing (RULE CHANGE developer 2026-12-19; plan `docs/planning/INTERSTITIAL-ADS-PLAN-2026-12-19.md`, rules from YouTube's Monetization requirements read in `zabava-playables-docs.pdf`):** on THIS build the game paces its own interstitials, because YouTube only "requests an ad to be shown" and publishes no frequency limit (§2's "the game keeps NO timer or counter" was Playgama's Bridge rule and stays only there). One gate, `ads/interstitialPolicy.ts` + `ads/adPacing.ts` (all numbers there): none before 5 finished services or a 4-minute-old session, 4 minutes between ads, 3 quiet minutes after a rewarded ad, 3 a session, never after a loss. An interstitial only at a natural transition between two DIFFERENT screens, started by the player's own tap, never during play and never on a retry (Monetization 2.2); mini-games: only `ResultCard` `leaves` buttons after a WIN, only the van, Dessert Run and a finished festival (never the delivery routine's small games, never a required first play). Guard: `ad-pacing-qa`.
- **Festival "double the prize" (developer 2026-12-19, `ads/gameAds.ts` `festival_double`; audit `docs/planning/GAME-ADS-AUDIT-2026-12-19.md`):** the one mini-game rewarded ad that pays money (an exception to "no money" there): on the win card of a stage whose prize was just paid, the prize again, once a stage, one `rewarded-ad` ledger entry. Never on a loss or an ad's pass. Guard: `festival-double-qa`.
- **Collection (YouTube build; `game/collection/`, cosmetics only, never money):** guest cards (a Masterful dish earns a chest, once a game day, stash of 3) and mementos GIVEN for a skill-badge tier or services finished (`collection/mementos.ts`; no chest, no money, no Reputation), reached from the Mini-games sheet > Collection tab. Guards `collection-qa`, `mementos-qa`, `tools/e2e/collection.mjs`.
- **Cooking test section (developer 2026-12-24, TESTING ONLY, `config/cookTest.ts`):** the Mini-games sheet has four cards that play the dishes of levels 2, 3, 5 and 6 with nothing saved. RULE CHANGE (developer 2026-12-25): it is OFF and left out of every normal build (the preflight fails a build that has it); to try dishes, `VITE_COOK_TEST=1 npx vite build --outDir <dir>`.
- **Still to do for YouTube:** thumbnails without logos, store text, the developer's accessibility-tag choices (`docs/youtube/ACCESSIBILITY-TAGS.md`: tick only what it
  says is safe), Mediacube's offer text read in MC Play, a real check in YouTube's test tool.

## 0. READ FIRST

- The game is the developer's; their instruction overrides this file.
- Repo: GitHub `mishal4583/Knife-Craft`, branch `main`. It ships through
  **Playgama** (CrazyGames, Yandex, MSN, GameDistribution, YouTube Playables,
  TikTok, …), not straight to YouTube.
- **Git and file operations: just do them** (developer 2026-10-29). When the
  developer says pull, push, commit, merge or delete (files, branches,
  stashes), do it directly without asking again. Run the gates (§5) before a
  push. Every push to `main` deploys GitHub Pages
  (`.github/workflows/deploy.yml`); check the run. Deploy / release-config
  changes and the Playgama `publish_sandbox` / `start_sandbox_traffic` (§3)
  still need an explicit yes.
- **The Unified Restaurant is ON in every build** (`RESTAURANT_MODE`,
  `src/game/config/restaurantMode.ts`). The classic game is only a
  `VITE_RESTAURANT_MODE=0` build, used by the classic browser tests.
- Before starting, read HANDOFF's status section, and only the
  REFERENCE / `docs/playgama/` / `docs/ECONOMY_V3_*` sections the task touches.
- This is a production game. Don't rewrite the architecture or duplicate
  systems.
- **Save tokens:**
  - read files by section;
  - run only the suites the change touches (all of them before a release);
  - pipe long test output through `tail` or `grep -E "FAIL|PASS$"`.

## 1. PROJECT

- **Stack:** React 19 + Vite + TypeScript + Tailwind v4; Phaser 3.90 for
  the cutting (the lazy `Preparation` chunk).
- **Screen:** portrait first, logical 540×960. An upright phone (window under 640 px wide, no wider than 3:4) gets the WHOLE screen, no bars
  (developer 2026-11-16; `GameShell` `FILL_MAX_W`). **Every other window is filled edge to edge too, never framed and never with empty or blurred
  bars, and EVERY screen has a real landscape layout on its own wide Codex picture** (developer 2026-11-20: "everything in the game needs to be converted to landscape";
  `public/landscape-art/true/`, `src/game/landscapeArt.ts`). There is no 9:16 box in a wide window any more: the last two (Dessert Run, Unload the Van) have landscape
  boards (`dessertRunWide.ts`, `KD_WIDE`); `<PortraitOnly />` remains only in their upright-window branch. A NEW screen must get its wide picture and layout the same way
  (developer 2026-11-19, Playgama 1.6.1 / 1.6.8, YouTube Playables Design 1): `fitLayout` (`kc/game/layoutMode.ts`) lays the UI out at a logical
  size and `GameShell` scales it to the window; landscape layout from aspect 1.3, portrait below (`layout-fit-qa`).
- **Content:** 91 campaign levels in 13 chapters (148 until the developer's campaign plan of 2026-11-07: fewer, richer levels, chicken
  at Level 6, steak 15, salmon 16; data in `levels/campaignPlan.ts`, numbering in `levels/campaignSelection.ts`), Market, Inventory,
  Restaurant (Economy V3), Achievements, story. The old 221 dishes stay in the library for old saves, and 93 real ones joined them (2027-01-01, `recipes/newDishes.ts`).
- **Money:** one wallet in USD cents (`SaveData.credits`); every movement
  goes in `SaveData.economyLedger`. A new game starts with $10.00 for food PLUS the
  Server's and the Cashier's hiring fees (`config/startingTeam.ts`: $236.00; developer
  2026-11-01), with the Market open at Level 1: nothing is given free (no Grandma
  tools, cupboard or leftovers); the player buys the first order's ingredients with
  their own money (developer 2026-10-30) and hires the two permanently inside the first service, when the game needs
  them: the Server when the first plate is ready, the Cashier when the guest has eaten (developer 2026-11-07;
  `restaurant/serviceHire.ts`); from Level 2 the Pre-Service Check requires both.
- **Reference-only folders** (not in the build): `Knifecraft vegetables/`,
  `Knifecraft Phase 1 review/`, `Shop UI/`, `knifecraft_kitchen_webp/`,
  `Market.png`, `*.docx`, the root `*.md` audits, `art-source/` (source art).
- **Playgama assets:** `playgama/covers/` (`source/`, `upload/`) and
  `playgama/screenshots/`.

## 2. PLATFORM: PLAYGAMA BRIDGE (v2)

- **Loading:** the Bridge script loads from Playgama's CDN in `index.html`,
  before the bundle; `public/playgama-bridge-config.json` sits beside it.
- **One file:** `src/game/PlayablesSDK.ts` is the ONLY file that touches
  `window.bridge`.
  - `bridge.initialize()` resolves before any other call.
  - `game_ready` is sent once.
- **Saves:** through Bridge storage, key `knifecraft_save`. Plain
  localStorage only when there is no Bridge.
  **Durable (developer 2026-12-02; Bridge 2.5 throttles cloud writes and lets the cloud win after a login):** `SaveManager` retries every failed
  write, reads each write back and rewrites an older stored copy (never a stored save that is further along), and Bridge start is retried; a
  session on a local fork never writes to the cloud. Guards: `save-durability-qa`, `persistence.mjs`.
- **Interstitials:** only at natural breaks, via
  `src/game/ads/interstitialPolicy.ts`. The game keeps NO timer or counter
  of its own (Playgama Bridge step 7, developer 2026-11-19): it asks at every
  natural break and the Bridge decides when an ad shows (config: the
  platform's default delay).
- **Rewarded ads:** Replay Bonus, Rush Restock, the Pre-Service Check
  covers, the day's Cleaner (`day_cleaner`, developer 2026-10-17) and the
  six ad bonuses (`ads/adBonuses.ts`, developer 2026-10-18: floating cash,
  level bonus, short by, Second Floor ×2, daily gift; 2026-10-31: welcome back, a few hours of
  earnings after 30+ minutes away, only for the ad; 2026-11-02: Flood after a
  first clear, the Golden Guest ×3, Skip ahead — `restaurant/floorFlood.ts`,
  `goldenGuest.ts`; 2026-11-10: the Sauce Station's "3 more rounds today", `sauce_rounds` (OFF since 2026-11-29, one sauce per level), once a business day, no money so no ledger entry; 2026-11-11: the delivery routine's "skip this step", `skip_step`, 3 a day, done as the Prep Cook does it, no money so no ledger entry; 2026-11-15: the Car Park's second tow, `car_park_tow`, once a business day, no money so no ledger entry; 2026-11-13: the Pre-Service Check's bigger fridge at 25 % off, `fridge_discount`, once a day, the discount is the one `rewarded-ad` entry and the fridge is bought at full price in the same save, `restaurant/fridgeUpgradeNeed.ts`), granted only on the `rewarded` state. One placement per spot (`AD_PLACEMENT`). Each says what
  it gives before the ad, is never needed to progress, has a daily cap, and
  pays with one `rewarded-ad` ledger entry. **The mini-games' offers** (developer 2026-11-28, `ads/gameAds.ts`: `festival_boost`, `festival_pass`,
  `car_park_continue`, `car_park_pass`, `van_time`, `van_pass`) keep a failed game going or, after two failed tries of a required game, pass it; a daily
  cap each, no money (no ledger entry), and "Try again" always stays.
- **Every rewarded ad also gives Reputation** (developer 2026-11-29: "let ads give reputation because unless they wont watch ad's"): all ads go
  through App's `watchRewarded` (the one caller of `requestRewardedAd`); +10, at most 5 a day; the ad button says so (`data-ad-rep`). A recovery
  ("keep going") offer shows from the SECOND failed try, then every other one (`keepGoingDue`; Playgama 2.2.4 "never after every failure"); a
  pass is a level skip and keeps its own rule. **RULE CHANGE on THIS (YouTube) build, developer 2026-12-20, "watch ad to continue in dessert run and all":** the
  recovery offer shows after EVERY failed try (YouTube's Monetization 2.1 asks only that it be opt-in and never needed), except a required game's FIRST failed try (§10); and a
  used-up festival power-up (Patience, Cook now, Freeze) can be bought back with an ad, once per power a round (`festival_power`, 6 a day). **Star saver (developer 2026-12-24):** a festival round pauses when the next customer to leave would cost the third star and offers the boosters left, or one ad for Patience (`festival_rescue`, 3 a day, once a round); "Keep cooking" always stays. Festival pace is tuned with human-like players (`festival-human-qa`), never with the perfect bot alone.
- **Leaderboard:** the score is the restaurant's total Reputation, sent by `sendScore` only where the platform has a leaderboard; one main
  board, id `reputation` (config and `LEADERBOARD_ID`). **The player can always REACH it where the platform has one** (developer 2026-12-04, a Playgama
  Extended Certification run was stuck: scores were sent but nothing could be pressed; `PlayerLeaderboard.tsx` on Restaurant Progress, `leaderboardMode()`):
  `native_popup` -> a button opens the platform's overlay; `in_game` -> the game draws the top players from `getEntries` (names and scores only, no photo,
  nicknames filtered, `leaderboardEntries.ts`); `native` / `not_available` -> NO card and no button. Never a button that does nothing. Guards:
  `leaderboard-qa`, `tools/e2e/leaderboard.mjs`. **Prepared for every platform** (developer 2026-12-04, for the Extended Certification): a score sent before the platform has started waits for it
  (newest wins) and a refused send is retried 3 times (15 / 30 / 45 s); on an `in_game` board where the platform has a sign-in and the player has none, the card offers
  "Sign in to join the board", started ONLY by that tap (never at launch, never needed to play; Playgama 1.2.2) and the score is sent again after it; the player's own
  row is marked (id compared once, never kept). Do not declare leaderboards in the publication form until every supporting platform works.
- **Level messages:** `level_started/completed/paused/resumed` with
  `{ world, level }`; no `level_failed`.
- **Analytics** (2026-10-18): only through `sendAnalyticsEvent`
  (Bridge `analytics.send`); stable snake_case names, values in the data,
  `game_version` = `BUILD_VERSION` (`config/buildVersion.ts`, raised with
  each release zip); no personal data, no external analytics. Never
  duplicate what Bridge already records.
- **Never publish a build in which Playgama did not detect the SDK.**
- English only.

## 3. PLAYGAMA DEPLOYMENT (MCP)

- MCP server `playgama-developer-cabinet` (authenticate via `/mcp`; never
  ask for the password). Game KnifeCraft, applicationId
  `cmuiim0sh1qcalc0hiuw6xwlp`.
- `get_launch_steps` first, and again after each step.
- **Upload:**
  1. zip `dist/` with `index.html` at the root;
  2. `start_archive_upload`, named with the version
     (`knifecraft-playgama-1.0.1`);
  3. PUT the zip;
  4. `confirm_archive_upload`;
  5. poll `get_archive_status` until DONE.
- On PROBLEM / NOT_CHECKED, tell the developer `state.message` word for
  word. `bridgeSdk` must be FOUND.
- `publish_sandbox` / `start_sandbox_traffic`: **always ask first.**
- Use the links the tools return and never build URLs (QA Tool links via
  `get_archive_qa_tool_link`). A human submits moderation.

## 4. BUILD, PREFLIGHT, RELEASE

```
npm ci; npm run dev; npm run build          # dist/ = the restaurant game
VITE_RESTAURANT_MODE=0 npx vite build --outDir <dir>   # classic game
npm run preflight; npx vite preview         # :4173 for browser tests
```

Release zip: the CONTENTS of `dist/` →
`releases/KnifeCraft-Playgama-v<version>.zip` (gitignored), with
`index.html` and `playgama-bridge-config.json` at the zip root.
**Build the zip with Python's `zipfile` (deflate, forward slashes), NEVER PowerShell `Compress-Archive`** (2026-11-19: the same `dist/` zipped with
`Compress-Archive` was refused by Playgama with BRIDGE_NOT_INITIALIZED; zipped with `zipfile` it PASSED, Bridge 2.4.3 FOUND).

## 5. QA AND GATES

**Gates for any change:**
- TypeScript: `npx tsc --noEmit -p .`
- ESLint on `src scripts tools`: 0 errors (6 old warnings in
  `src/components/ui`).
- Prettier on the files you change only.
- Build and preflight.
- The QA suites the change touches, and a browser check.

**Running tests:**
- QA suites: `npx tsx scripts/<name>.mts`. Every suite at once:
  `for f in scripts/*-qa.mts; do npx tsx $f; done`.
- **Which suite covers what:** REFERENCE §5 (the suite index, then each
  suite).
- Browser tests: `tools/e2e/` (headless Chrome, see its README).
  Restaurant tests run on the normal build, classic ones on a
  `VITE_RESTAURANT_MODE=0` build.
- `economy-v2-final-qa` is the frozen baseline; some suites use `git diff`,
  so run them in this repo.
- Known failures: none in the QA suites once the work is committed (`phase5-qa` A3 diffs `restaurantInvestments.ts` against `HEAD`, so it passes only after the 2026-10-30 commit). Stale browser tests (seeds written for the old numbering or the $0 start): `walkins`, `phase2` B2–B6/C1, `restaurantcleanliness` and others not re-run; see HANDOFF.

## 6. ARCHITECTURE — PRESERVE AND REUSE

- **Core systems:**
  - React app, Phaser, `GameBridge`, `PreparationScene`, `events.ts`,
    `SaveManager`;
  - the Ingredient registry and the Recipe system (`campaignRecipes.ts`,
    `RecipeComponent`, `RecipeValidator`), `OrganizationManager`,
    `PreparedOutput`;
  - `OrderGenerator`, `CustomerOrderManager`, `ServiceManager`,
    `EconomySettlement`, `EconomyLedger`;
  - the equipment / staff / supplier / campaign systems;
  - `StoryManager` + `StoryOverlay`;
  - the UI primitives (`kc/common/primitives.tsx`, `Meters.tsx`) and the
    routing (`ScreensRouter.tsx`, `ScreenId`).
- **Single sources of truth, never duplicated:**

  | What | Source |
  |---|---|
  | Ingredient quantities | Business Inventory |
  | Ingredient definitions | Ingredient Registry |
  | Recipes | Recipe System |
  | Wallet | `credits` |
  | Money movements | `EconomyLedger` |
  | Preparation | `PreparationScene` |
  | Events | `events.ts` |
  | Platform | `PlayablesSDK.ts` |
  | Persistence | `SaveManager` |

## 7. ECONOMY RULES (figures: REFERENCE §7)

- **Frozen campaign baseline (91 levels, re-recorded 2027-01-01):** Revenue
  55,670 · Completion 243,953 · COGS 12,288 · Quality 1,123 · Net 288,458
  (`economy-v2-campaign-simulation`). RULE CHANGE (developer 2027-01-01, "add much better real world recipes ... do not let a dish repeated more than twice"): ninety-three real dishes in the line-ups: revenue 50,625 → 55,670, COGS 11,223 → 12,288, quality 1,027 → 1,123, net 284,382 → 288,458; completion pay unchanged; the classic completionist $189,483.77 → $193,646.76. RULE CHANGE (developer 2026-12-10, "reduce optional guests and merge the possible orders"): Levels 4, 5, 7, 8, 9, 10 ask for ONE own plate instead of two, so fewer plates are paid: revenue 51,740 → 50,625, COGS 11,373 → 11,223, quality 1,048 → 1,027, net 285,368 → 284,382; completion pay unchanged; the classic completionist $190,437.77 → $189,483.77 (also: nine parties are one merged table, `REFERENCE` "Less cutting"). RULE CHANGE (developer 2026-12-16): the optional guests (menu guests and the walk-in) now start at Level 21, not 11, and the menu-guest schedule is a third lighter (1 / 3 / 4 from L21 / L31 / L75; was 2 / 4 / 5 / 6); the campaign baseline did not move. Figures before that: Revenue 51,740 · Completion 243,953 · COGS 11,373 · Quality 1,048 · Net 285,368 (2026-11-25). Changes from the earlier figures are all
  explained by the developer: the coconut and mango audit of 2026-11-25 ("how can coconut be chopped without peeling the shell": the three coconut dishes and three mango dishes now PEEL first, six more paid Peel steps: revenue 51,345 → 51,740, quality 1,040 → 1,048, net 284,965 → 285,368; COGS and completion pay unchanged; the classic completionist $190,031.77 → $190,437.77); the technique-realism audit of 2026-11-25 (Sliced & Diced Steak, Onion Two Ways, Potato Two Ways and Bruschetta Trio now cut a FRESH second piece, so each costs one more ingredient, and the fresh onion of Onion Two Ways has its own Peel step, one more step's pay: revenue 51,275 → 51,345, COGS 11,317 → 11,373, net 284,951 → 284,965; completion pay and quality bonuses unchanged; the classic completionist $190,015.07 → $190,031.77); the first-20-levels plan of 2026-11-08 (new dishes at L2, L5,
  L9, L12, L13, L17, L19, L20: revenue 51,560 → 51,275, COGS 11,337 → 11,317, quality
  1,047 → 1,040, net 285,223 → 284,951; the classic completionist $190,329.07 → $190,015.07);
  the campaign plan of 2026-11-07 (148 → 91 levels: revenue
  69,925 → 51,560, COGS 16,604 → 11,337, quality 1,415 → 1,047; the level pay re-tuned
  to the same completion total, 245,138 → 243,953, so the completionist still ends well
  above $150k; the restaurant's Growing Kitchen costs $6,000, developer 2026-11-02, so it is
  reachable within the first dozen levels). The 148-level figures were 69,925 / 245,138 /
  16,604 / 1,415 / 299,874 and the
  250-level figures were 165,140 / 77,581 / 37,620 / 3,315 / 208,416. Pay follows
  each level's `cuisineChapter` (`payChapterOf`). An unexplained change is still
  a regression.
- **Level rewards:** `levels/levelRewards.ts` `paidLevelReward` is the ONE
  rule (`curatedRewardAt`): $50 at Level 1, then the 2026-10-30 curve (+$40 a level to
  "Level 40", then +$6) read at the former-campaign position of the level and scaled ×1.65
  (developer 2026-11-07, 91 levels: L2 $158, L40 $2,869, L90 $3,677); the last level keeps
  its $5,000 finale; no level is a $0 practice level any more.
- **Achievement money** (developer 2026-10-16,
  `progression/achievements.ts`): the old milestones are achievements under
  their own ids, plus new reward tiers. Each pays once, only when the player
  taps Collect in Progress → Achievements (one `milestone-reward` ledger
  entry; claims in `economy.claimedMilestoneIds`). Only the $50,000 Family
  Legacy at the last level (L91) pays by itself.
- **Restaurant target:** the completionist ends the last level with at least $150k
  (developer 2026-10-30; sim ~$299k in the 91-level campaign, ~$351k in the 148-level one, with achievements collected since the
  2026-11-02 kitchen prices $6k / $12k / $18k / $24k / $29k). Check with
  `restaurant-final-economy-qa` and `achievement-rewards-qa` after any
  economy change.
- **Where things happen:**
  - the Market is the ONLY place to buy ingredients and supplies;
  - Business → Equipment is the ONLY place for fridge upgrades and repairs;
  - **Inventory is read-only** (it only shows the saved inventory). The
    one exception is Throw Out Expired (`business/discardExpired.ts`, no
    money, no ledger).
- **Wallet** (`economy/wallet.ts`):
  - whole cents, never < 0; every expense is all-or-nothing;
  - no bankruptcy or soft-lock;
  - Grandma never lends from Level 10. A short service is covered by a
    rewarded ad, or with no ad by supplier credit repaid from the next
    earnings (`restaurant/serviceCover.ts`, `supplierCredit.ts`).
- **Ledger:** exactly ONE entry per real wallet movement, none for a
  failed one; opening cash + signed ledger = closing cash.
- **Business Mode (V3)** lives in `SaveData.business`; extend it. Never add
  another top-level save field, save file, wallet, ledger, registry, engine
  or event bus. The campaign never requires a Business system.
- **Determinism:** no uncontrolled `Math.random()` for money, prices,
  events, spoilage, popularity, demand or inspections; use the seeded
  generator.
- **Saves:** keep old saves working (missing fields, old shapes, legacy
  keys); never drop known fields; migrate with the nested pattern in
  `SaveManager`.
- **Second Floor income** (`restaurant/secondFloor.ts`, rebuilt 2026-11-02) is real
  time (whole customer cycles), capped (4 / 5 / 6 h a counter), and collected with
  one ledger entry. It opens at Level 11 (developer 2026-11-08, was 3; Paige and the guide offer it only with the first machine's price + $300 in the till), and **may exceed the campaign's income**
  (developer 2026-11-02: "let the player be rich, like every idle game"; the old "extra
  on top" and "ads make the player ~20% richer" limits no longer apply to the floor;
  campaign pay is unchanged). Spec: `docs/planning/SECOND-FLOOR-FINAL-SPEC-2026-11-02.md`.
- **Prep batch** (developer 2026-11-12, `restaurant/prepBatch.ts`): from Level 3 a level's own orders use 3x (Level 3) to 8x (Level 70) their plate portion of stock; menu guests and walk-ins stay one plate; the
  check, the serve, the Market plan and the goals read ONE function (`orderRequirements(save, recipe, which, level)`). No pay moves. Details: `docs/planning/MINIGAME-TOUGHNESS-AND-PURCHASES-PLAN-2026-11-12.md`.
- **Health inspector** (developer 2026-11-13, `restaurant/healthInspector.ts`): from Level 13 he visits on the Pre-Service Check (START waits for "Let him in"); he grades the restaurant as it is, with no dice. Grade A pays Hype only; Grade C is a fine of 5 % of the level's pay, one `inspection-fine` entry, nothing when the wallet cannot pay.
- **Bigger fridge** (developer 2026-11-13, `restaurant/fridgeUpgradeNeed.ts`): when the next two services would not fit, the Pre-Service Check requires the next fridge up, but only while the wallet covers it; otherwise the ad discount or the supplier's cover (no soft-lock).
- **Daily supplies and wear** (developer 2026-11-29, `restaurant/dailySupplies.ts`): from Level 12 one pack of a daily supply lasts 3 business days; an
  essential that has run out blocks the Pre-Service Check (ad / supplier-credit cover as usual); tableware and kitchen items wear out, seeded by the day.
- **Stock up for three days, sort once** (RULE CHANGE, developer 2026-12-26, `restaurant/stockDays.ts`, `supplyDay.ts`): a player whose wallet holds twice the cost of three days of food
  is sold the three-day list only; a delivery is ONE check, ONE Fridge Sort round and ONE shelf board, then each game rests 3 days (1 for a player who can pay only for today). The day
  food comes, the Market's supplies wait for the next day, but whatever a screen asks for now is always sold (never a dead end). A new button that sends a player to buy a supply is
  added to `suppliesSoldToday`. Off after the last level (the days stand still). Guards: `stock-days-qa`, `tools/e2e/stockdays.mjs`.
- **One sauce per level** (developer 2026-11-29): the Sauce Station gives one sauce per level (a 0-star batch can be remade; a new day brings one);
  its `sauce_rounds` ad is off (`SAUCE_AD_ROUNDS = 0`). RULE CHANGE (developer 2026-12-07): that one sauce may also be made again while it has under
  three stars, paying only the improvement.
- **Stylesheets stay loaded** (developer 2026-12-07, guests invisible): a component stylesheet never styles another screen's class unscoped
  (`css-scope-qa`).
- **City Reputation** (developer 2026-11-29, `restaurant/reputation.ts`, never called a second "Hype"): 40 a level and 5 an Endless star as
  before, plus happy-guest service stars, three-star mini-games (once a game day each) and festival stages, dares, Grade A inspections, bought
  kitchens and floor branches, rewarded ads and the daily gift. It never falls and moves no money. **The Prep Cook's work gives none** (nor moves a
  dare). The rivals sit at the TYPICAL player's totals (`typicalReputationAt`); **#1 only once all 91 levels are finished** and the points are
  there. An old save keeps its rank (`withLegacyReputation`). A new source goes in `reputation.ts` with its own limit and a `reputation-qa` check.
- **Festival pay** (developer 2026-11-29, `festival/rewards.ts`, the only festival file that pays): once a stage, ever: festival k's purse $500 +
  $100 x (k - 1), split 20 / 30 / 50 %, one `festival-prize` entry; a won round pays Hype (5 / 10 / 15, +20 first champion; replays once a game
  day). Nothing for a loss or an ad's pass. Dessert Run and Unload the Van pay the same star Hype once a game day each (`playHype.ts`).
- **Skill badges** (developer 2026-11-29, `progression/skillBadges.ts`; tab in Achievements, Wall of Fame on Restaurant Progress): 26 badges (19, and from 2026-12-11 seven mini-game mastery badges, `progression/miniGameMastery.ts`).
  NO perk (no scoring, price or cutting file reads a badge) and no money; Reputation once a tier (+5 / +10 / +15, hidden +10). A tier once earned
  is kept. The Prep Cook's work counts for no skill badge (his own badge pays no Reputation). A badge never asks for what is locked (`opensAt`).
  Every save write settles them (App `persist`). Their pictures are layers (`public/badges/`); names are drawn by the game, never painted.
- **Daily gift:** 10 % of the level's pay, $20-$150 (was $60 until 2026-11-29).
- **Menu price cap:** a dish sells for at most 1.5 × its suggested price
  (`menuPriceCap`; old saves read at the cap).
- **Required upgrades** (RULE CHANGE, developer 2026-12-08; `restaurant/requiredUpgrades.ts`, the exception to "the campaign never requires a
  Business system"; RULE CHANGE developer 2026-12-18: the two Floor Servers are required too, at L18 and L26, and a bought knife or board must be equipped, `requiredTools.ts`): every kitchen tier and every Second Floor machine must be owned by its set service (L11 to L70; RULE CHANGE developer 2026-12-11: the Growing Kitchen moved from L10 to L11, a player who buys nothing optional could not keep $500 for food at L10); the Pre-Service Check blocks
  START. One a service; short of money it is built now and paid from earnings (supplier credit); never an ad. Guard: `required-upgrades-qa`
  (F proves a player who buys nothing optional can pay each one), `tools/e2e/requiredupgrades.mjs`.
- **Required crew, each with a job** (RULE CHANGE, developer 2026-12-31, "these chefs and other staffs doesn't have any role and they are not mandatory to hire at some point"; `restaurant/staffRequirements.ts` `STAFF_RULES`): Server and Cashier (2), Line Cook (15), Head Chef (24), Manager (28), Prep Cook (30), Cleaner (41, late on purpose: until then he is hired by the job), and each specialist with the own cuisine.
  From its service on everybody is needed however small the service; one new person a service, never in a service that asks for a purchase (`restaurant-progression-qa` S). Jobs the player sees: at the stove the Line Cook cooks food faster, the Head Chef keeps it golden longer, the dish's own specialist lets nothing burn (`game/cooking/crew.ts`: time only, never grade, pay or stock); the Manager's counters upstairs hold 1 hour more. A new role ships with a job and its line on the Staff page.
- **Never negative:** credits, inventory, capacity, menu price, equipment
  condition, popularity.

## 8. NEVER CHEAT THE TESTS

- **Never:**
  - delete a failing test, weaken an assertion, or change expected values
    to make a test pass;
  - skip a suite without documenting why;
  - hide console errors;
  - bypass the ledger, SaveManager, wallet or PlayablesSDK;
  - fake success, or claim a test or simulation that didn't run.
- When the developer changes a rule, update the tests to the new rule and
  say so in the commit.
- Document stale tests; never remove them silently.

## 9. STORY, CLIPS, COACHING, KNIVES (details: REFERENCE §9)

- **Story save:** `SaveData.story = { introDone, milestoneMask, finaleSeen }`
  — no new fields.
  - The intro's finish and SKIP › share one completion path; the finale's
    last button ends on the Kitchen.
  - The FINALE (frozen copy) plays at L56 (right after the GRAND SERVICE
    milestone, the midpoint); THE LAST PAGE plays at L91 (mask bit 2048).
- **Cooking (RULE CHANGE, developer 2026-12-24):** the six cooking films are gone; after the last cut the player cooks every dish at the stove (`components/kc/cooking/`, rules `game/cooking/`;
  REFERENCE "The stove"). It never changes the knife grade, pay or stock, never blocks (burnt food only costs time), always says the next step, and guests wait meanwhile. A new dish needs a method, its foods and its line in `dishPantry.ts` (`cook-line-qa`).
  **Real recipes (RULE CHANGE, developer 2026-12-28):** every dish is cooked with what the real one has: besides what is cut, the free basics of `game/cooking/dishPantry.ts` (butter, pepper, vinegar, fish sauce, herbs …), never bought, never sold, never moving pay or stock; at most 8 steps.
  **Painted, not cartoon (RULE CHANGE, developer 2026-12-26):** the stove is the painted kitchen of the player's own tier (six), food looks as it was cut, and the full plate becomes the served dish's own painting.
  **Meat (RULE CHANGE, developer 2026-12-25):** as the real recipe does it. Cooked whole (grill, pan-fried salmon): the player cuts everything else, cooks, then cuts the COOKED meat. Cut first (stir-fry, curry, sashimi):
  the stove shows it in the pieces it was cut into. Meat is never whole at the stove after it was cut (`cook-line-qa` M).
  **Finishing and matching (RULE CHANGE, developer 2026-12-31, "make it as a single button toss and garnish and make it directly convert to final dish"; 2026-12-29 it was two moves):** before the bell lights ONE button finishes the plate ("Toss & garnish", or Stir / Arrange / Thread), it cannot fail and
  moves no stars, pay or stock, and the plate turns straight into the finished painting: no spoon going round, no garnish falling by itself. The stove shows every food in the cut the player made and the painting shows those same cuts. A new dish needs its garnish in `finishing.ts`, a picture for each cut and a painting that matches (`cook-line-qa` N, V).
  **By hand or with two taps (RULE CHANGE, developer 2026-12-31, "add tap select and drop"; 2026-12-30 it was by hand only):** drag, pour, shake, stir, flip, tip, mash, spread, slide in, pull out (`game/cooking/hands.ts`; REFERENCE "Cooking by hand"), OR tap the thing and then tap where it goes; only mashing, spreading and pouring oil on bread stay in the hand. A whole tray goes at once and lies scattered,
  a few pieces touching, never one ball. **Spoon and handle (RULE CHANGE, developer 2026-12-31):** salt, spices and pastes go to the pan on a SPOON, the bowl stays on the worktop, and the grains are seen falling and lying on the food (`isSpooned`); the pan's and the wok's long handle comes out at the front, to the chef; oil and sauce never leave the pan's opening, also under a toss (`tools/e2e/spoontoss.mjs`). The painted hand shows the moves in Levels 1 and 2 only, the first time (`handShownAt`), and once more where a new piece of equipment first comes (`equipment.ts`, 2027-01-01); after that the strip's words do. A new step needs its move there (`cook-line-qa` B).
  **Prepare Again (RULE CHANGE, developer 2026-12-27):** cuts AND cooks the plate again, with new cooking stars.
- **Other stations (developer 2027-01-01, `game/cooking/stationDishes.ts`, REFERENCE "The new stations"):** pizza oven, fryer, torch, coals, mortar, blender, steamer, stone bowl, paella pan, iron hotpot, copper pot, hot plate, bamboo mat and baking paper, under the stove's own rules (never grade, pay or stock; never blocks). A new station dish needs its moves there, its garnish, its line in `dishService.ts` and its real recipe looked up (`station-cook-qa`). **Everything stands where it would stand (developer 2027-01-01):** on its flame, on the worktop or on the oven's floor, level and seen from the same height, with its own shadow; oil on the bottom, food from the bottom up (`stationDraw.ts` `SHAPE` `floor`, `FILLS`; P3-P11).
- **No dish twice (RULE CHANGE, developer 2027-01-01, "do not let a dish repeated more than twice ... do not let a dish repeat in the first 30 levels"):** no dish more than twice in the campaign, none twice in Levels 1 to 30, no two that look alike in one service; a guest never orders the service's own dish, nor one served in the last three services (`guestVariety.ts`). A dish carries its real name (`dishNames.ts`), never a cutting exercise's. Guard `dish-repeat-qa`.
- **Clips (RULE CHANGE, developer 2026-12-29, "generating images instead of video and animating images"):** the game has NO bundled video any more. The oven is a painted room with the player's own
  slices browning in four painted stages (`OvenStep.tsx`). A tap can't skip the plating in its first 1.2 s.
- **Bread (developer 2026-12-29):** one shape a bread from the board to the served plate (country loaf or baguette), and a dish says "toast" only when the player toasted it (`cook-line-qa` K9-K11).
  **Order (RULE CHANGE, developer 2026-12-29):** the loaf comes ready baked; slice, dress on the counter's tray if the real recipe does (garlic butter, crostini oil, cheddar), then the oven; garlic goes on a bruschetta's warm toast before the topping (`ovenStep.ts` `beforeBaking`, `oven-step-qa` G).
- **Everything appears together (developer 2026-12-29):** no room, board or backdrop shows its things before its own picture: `common/sceneCurtain.ts` watches the whole page by itself. A screen
  that draws its room on a canvas, or adds its backdrop once loaded, calls `curtainFor(...)`; one with its own waiting picture carries `data-own-wait`. A new screen or game is added to `tools/e2e/scenefirst.mjs`.
- **Coaching** (`src/game/coaching.ts`): only on the first play of a level
  that teaches the technique. It never commits a cut or touches scoring.
- **Knives:** every knife is drawn by `scenes/knifeProfile.ts`. The cut
  rules are in `docs/KNIFE_RULES.md`.
  **Signature glow** (developer 2026-12-21, `config/signatureFx.ts`): the cutting stage's glowing edge is the equipped BOARD's own colour (8 boards, 8 colours) and the knife colours the swirls and the light motes; premium follows the price (tier 3 from $1,800: more glints) and premium items use deep jewel colours with gold accents. Looks only, none under Reduced motion, no four-pointed stars, no particle bursts (the first version was removed as "too much"). A new board or knife needs its colour (`signature-fx-qa`).
- **Audio:** RECORDED files only, never sound made in code (Playgama 3.3.2,
  developer 2026-11-19): `public/audio/*.mp3`, built by
  `scripts/make-audio-assets.py` from CC0 recordings (`docs/AUDIO-CREDITS.md`),
  played by `AudioManager.ts` (no oscillator, no generated noise: `audio-qa`
  Y1); every new sound is a licensed recording with its credit line. **The player's own music is never interrupted, and a paused game lets the audio output go (RULE CHANGE, developer 2026-12-28):**
  Web Audio only, no `<audio>` element, no film with sound, `audioSession` "ambient", Phaser `noAudio` (`audio-qa` N, `tools/e2e/audiofocus.mjs`). No Page
  Visibility API, no Esc key, no sessionStorage or cookies (preflight).

## 10. UI

- Use the existing primitives and look: warm painted kitchens, wood and
  paper, bundled locally. **RULE CHANGE (developer 2026-12-23, testers: "more cartoonish, less text, better fonts, beige not white"; plan
  `docs/planning/CARTOON-FIX-AND-VISUAL-HOOKS-PLAN-2026-12-23.md`):** the toon kit (`kc/toon/`, `toon-card` / `toon-btn` / `toon-row` / `toon-pic` / `toon-seg` in
  `styles.css` and `toon.css`): **off-white to cream cards, never flat beige and never pure white (RULE CHANGE developer 2026-12-25, their mock-ups; `cartoon-kit-qa` B, E)**, a thin caramel edge and a caramel slab under every card, a slab of its own colour under every button; fonts
  = **Lilita One** for headings, buttons, numbers and labels, Nunito for body text, Fraunces only on story pages, Caveat only for story pages and notes
  (`font-script`; the `font-hand` class now renders Nunito); button colour = role: green go, gold reward / collect / ad, orange spend / hire, red blocked,
  blue info, cream the quiet choice (`KButton` faces). A new screen uses the kit and the roles, and puts one picture, one number and one button before any sentence.
- **One pause card** (developer 2027-01-01, their mock-up): every pause in the game is `toon/PauseCard.tsx` (Resume green, the rest cream, an icon on each); a new game never draws its own. Guards `phone-layout-qa` A2, `tools/e2e/pausecard.mjs`.
- **Kit art** (developer 2026-12-23): the Codex kit pictures live in `public/toon/` (built by `scripts/make-toon-art.py` from `Kit Assets/`); a new screen takes them from `toon/Toon.tsx` (`toonArt`, `toonCssUrl` for CSS variables, `ToonScene` headers, `ToonSticker` empty states) or the emoji map (`KIT_PAINTINGS`), never a new emoji. Guard `toon-art-qa`.
- **Card dress** (developer 2026-12-25, their mock-ups): the big service cards (Served, Order Ready, Needed) wear `toon/CardDress.tsx` (arched ribbon, hat, leaves, frame, gold-rimmed button). RULE CHANGE: the Needed card's Hire button is green; hiring stays orange everywhere else. Guard `tools/e2e/servicecards.mjs`.
- Touch targets ≥ 48 px.
- **After any change to a screen run `tools/e2e/designaudit.mjs`** on it at 1520x760, 844x390, 390x844 and 320x568 (developer 2026-12-25): no pale, cut, covered or cramped words, no
  touching or uneven cards. Small words use `text-walnut/90`, `text-caramel`, `text-brick` or `text-moss`, never copper, tomato, sage or a paler brown.
- **A to-do never asks for what the player does not have, nor uses words that read as another feature** (developer 2026-11-29: a dare's "5 Clean
  plates" read as washing up before washing up exists). A dare never says "plate", and a cutting grade is named as a grade. `task-gating-qa` reads
  every to-do of every level; a new to-do source or feature word is added there.
- **A new mini-game** (developer 2026-11-14, `docs/planning/MINIGAME-PRODUCTION-RULES-2026-11-14.md`): the core action with plain art first; no art prompts, rewards or ads until the developer has played it on a real phone and it feels good; every level solvable by construction (QA proves it); a mistake never blocks progress and a restart is one tap (Car Park, 2026-11-15: three honks end the round, "Try again" is the same lot); store text and screenshots updated in the same release.
- **Required games** (developer 2026-11-28, `business/requiredPlays.ts`; RULE CHANGE developer 2026-12-18, "every mini game introduced before level 15 and played before 15 itself, the Burger Festival mandatory at level 6", plan `docs/planning/MINIGAMES-BEFORE-L15-PLAN-2026-12-18.md`): before the first play of Level 2, 3, 5, 6, 8, 9, 13, 14 and 15 the player must have
  played once, in order: Stock the shelves, Check the delivery, Fridge Sort, the Burger Festival (all 3 stages won; opens at 5), the Sauce Station (a finished round; opens at 7),
  Fridge Check (a finished round), Car Park (opens 12), Unload the Van (won; opens 13), Dessert Run (a plate won; opens 14). Every mini-game is open by Level 14 and played before Level 15. A mini-game opens only when open: `App.go()` refuses a closed one (the `MINI_GAMES` registry), and a button asks the game's own question (`unpackOffered`), never "is something waiting" (developer 2026-12-03; `mini-game-routes-qa`). Each opens with its picture guide (the van's first win also says what comes next). No ad or Prep Cook for that first play; a save already past a level is never sent back. This is the developer's exception to "never blocks
  progress", so each stays passable: a clock that ends the round, boards that can always be won, and the festival gets gentler after each loss
  (`festival/assist.ts`).
- **Helpers inside the games** (RULE CHANGE, developer 2026-12-27, `restaurant/helperHire.ts`): from Level 16 every mini-game except the festivals
  and the Car Park offers "Hire a Prep Cook · $40": paid for that ONE job, hired again for the next, never joining the team (his permanent hire stays at Level 30, for the cutting); every cleaning screen
  offers "Hire a Cleaner". His work opens the next step only: no stars, prize, Hype or Reputation, never a required first play. A new mini-game ships with the button (`helper-hire-qa`, `tools/e2e/helperhire.mjs`).
- **Fridge Sort lights the right shelf** for the picked or dragged piece at every level (developer 2026-12-27; `fridge-sort-qa` J1).
- **Picture guides, never essays** (RULE CHANGE, developer 2026-12-26, players could not understand the text cards; `game/howto/gameGuides.ts`, `kc/howto/GameGuide.tsx`): every mini-game, festival and the sink
  explains itself with ONE guide: three pictures from its own art with a moving hand, one short caption each, "Tap to play". It opens by itself until the game was finished once, and always from the ? button; no ⓘ essay,
  no text card and no second overlay in a game. A new mini-game ships with its guide (`game-guide-qa`, `tools/e2e/gameguides.mjs`).
- **Mini-game instructions are never a difficulty** (developer 2026-11-17, third report on the Sauce Station): at EVERY level and tier a mini-game shows WHAT to do next in plain words and what it needs (the Sauce Station lists each ingredient with its count, the step ladder and a "Pour: …" line). A harder tier is time, tolerance, speed, size or count, never a hidden recipe, rule or step. Before changing a mini-game tier, check that a first-time player at the hardest tier still sees what to do; keep a QA assertion for it (`sauce-station-qa` L9, `saucestation.mjs` S3c).
- **Short game copy** (developer 2026-10-16): a few words, icons and numbers
  (`StatChip`, `Points`). Any longer explanation goes behind an ⓘ
  (`InfoTip`, `kc/common/InfoTip.tsx`); `ui-copy-qa` guards it.
- Test at 320×568, 360×640, 390×844, 430×900 and 768×1024, with no
  sideways scroll.
- No animation libraries or large assets (prefer CSS transform/opacity).
- No external fonts, video or network requests at runtime; the only one
  allowed is the Bridge CDN script.
- **Text sizes:**
  - descriptions and secondary lines 12–14.5 px;
  - badges 11 px;
  - nothing below 8.5 px;
  - Caveat lines 13–17 px;
  - headings unchanged.
