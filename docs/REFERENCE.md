# KNIFECRAFT — DETAILED REFERENCE

Moved out of `CLAUDE.md` on 2026-10-09 (developer: keep CLAUDE.md lean, lose
nothing). This is the full, detailed text the rules in `CLAUDE.md` point to:
every QA suite's scope and numbers, the economy history and figures, the
story / cooking clip / coaching / knife details. Read the section you need
when a task touches it; `CLAUDE.md` keeps the rules. Section numbers match
`CLAUDE.md`.

---

## Restaurant Map integration (isolated review branch, 2026-10-12)

The in-game map is the always-available Restaurant destination in the bottom
navigation. The existing Restaurant management destination is labeled
Business. The map uses existing `ScreenId` routes and existing room unlocks;
it does not add or alter campaign progression. `src/components/kc/restaurantMap/`
contains the React map, normalized hotspot configuration, and map-only types.
The six compressed illustrations live in `public/restaurant-map/` and are
selected from `SaveData.equippedKitchenUpgradeId`; the refrigerator overlay
reflects the existing refrigerator tier. Restaurant name edits are kept in
browser local storage by the map component so this integration does not
change save data.

The five bottom destinations are Kitchen, Inventory, Market, Business, and
Restaurant (map). Progress remains reachable from the Kitchen home and the
Business overview. Map hotspots route to existing screens: Inventory,
Refrigerator, Staff, Kitchen, Market equipment, Market cleaning/packaging
supplies, Business management, Business service, Business cleanliness, and
Business menu. The map is available from the start; each room retains its
existing level lock. A contextual Map button returns from mapped destinations;
it is omitted during cutting gameplay.

This branch is an isolated local review. Follow its root `AGENTS.md`: leave
all changes uncommitted, do not run tests/build/server, and do not publish or
deploy. Older instructions elsewhere in this reference that direct work to
`main` do not apply to this explicitly scoped task.

---

## 0. READ FIRST

This repository (`D:\WORKS\GAMES\Playgama\KnifeCraft`) is now the **primary
KnifeCraft codebase**. The game ships through **Playgama**, which distributes
it to its own catalog and to partner platforms (CrazyGames, Yandex, MSN,
GameDistribution, YouTube Playables, TikTok, …). We do **not** deploy
directly to YouTube Playables any more.

**THE DEVELOPER SETS THE RULES (developer decision 2026-10-08).** The game
belongs to the developer; their instruction overrides anything in this file,
and this file is updated to match whenever they change a rule.

- The repository is GitHub **`mishal4583/Knife-Craft`, branch `main`**.
- Every change the developer asks for is committed and pushed **directly to
  `main`** (no branch, no pull request), after the gates below pass.
- Every push to `main` deploys **GitHub Pages**
  (`.github/workflows/deploy.yml`: `npm ci` → `npm run build` → Pages). That
  is the live test site; check the workflow run after each push.
- **The Unified Restaurant is ON in every build** (`RESTAURANT_MODE`, §5):
  Pages and Playgama zips play the restaurant. The classic game is only a
  `VITE_RESTAURANT_MODE=0` build.

The old YouTube Playables codebase's history is included here (branch `main`
starts from its last commit `1af591f`; the ref `youtube-original/main`
points to it).

Before starting work, read:

- `docs/HANDOFF.md` — where the project stands, what was done in the previous
  sessions, the Playgama cabinet state, open issues and next steps.
- `docs/playgama/` — Playgama requirements and Bridge SDK docs.
- `docs/ECONOMY_V3_MASTER_SPEC.md` / `docs/ECONOMY_V3_EXECUTION_PROTOCOL.md`
  only when a task touches the economy.

This is an existing production game. Do not rewrite the architecture, do not
create a second engine, and do not duplicate existing systems.

---

## 1. PROJECT

- React 19 + Vite + TypeScript + Tailwind v4, Phaser 3.90 for the cutting
  gameplay (lazy-loaded `Preparation` chunk).
- Portrait-first (9:16 logical 540×960). Since 2026-11-16 an upright phone (window < 640 px wide, aspect ≤ 3:4) is given the WHOLE viewport by `GameShell` (no bars on tall 9:20 phones; safe-area padding for the notch); **since 2026-11-19 EVERY window is filled edge to edge** (Playgama 1.6.1 / 1.6.8, YouTube Playables Design 1): `fitLayout` (`kc/game/layoutMode.ts`, pure) lays the UI out at a logical size and `GameShell` scales it to the window with one uniform CSS scale: an upright phone at its own size; aspect >= 1.3 the LANDSCAPE layout (`land:` variants, `<html data-orient="landscape">`) at most 720 tall; anything else the portrait layout at most 768 wide and at least 600 tall. No 9:16 frame, no bezel, no side tagline. Phaser measures its parent's layout box (`GameBridge`, not the scaled one). **EXCEPTION (developer 2026-11-19, "areas that can't be converted to landscape because there are no landscape assets: back to the original size"):** a screen that has only a portrait painting puts `<PortraitOnly />` (`kc/game/PortraitOnly.tsx`, counter in `portraitOnlyStore.ts`) and `GameShell` asks `fitLayout(w, h, portraitOnly)`: in a window that is not a phone it is the centred 9:16 box (`Fit.frame`, `data-game-frame="framed"`, dark bars, same element so nothing remounts, `contain: layout paint` so `fixed` overlays stay inside); a phone (upright or on its side) is unchanged. Tagged: Dessert Run, Unload the Van, Car Park, Sauce Station, Fridge Check, Fridge Sort, Check the delivery, Stock the shelves and the dishwashing sink (`WashUpSink`). NOT tagged (landscape art or no art): Kitchen, Market, Business, Inventory, the cleaning rooms, the cutting scene, the restaurant map. The service floor is back to its blurred crop (`FloorSides` deleted). `StageSides` stays for tall phones. The tagged screens paint their Codex landscape room behind the stage (`<PortraitOnly art={...}/>`, `game/landscapeArt.ts`, `public/landscape-art/`, built by `scripts/make-landscape-assets.py`; `landscape-art-qa`). Original prompts: `docs/planning/LANDSCAPE-BACKDROPS-CODEX-PROMPTS-2026-11-19.md` (untag a game when its picture is wired). The list screens are one centred column in landscape (`--kc-col` 1040 px in `styles.css`; `data-kc-wide` opts a full-bleed screen out). Suites: `layout-fit-qa` F, `full-screen-qa` F5 / F6, `tools/e2e/portraitonly.mjs`, `tools/e2e/widelayout.mjs`. The "turn your phone" card is for a PHONE on its side only (`useTurnUpright`). Suites: `scripts/layout-fit-qa.mts`, `scripts/full-screen-qa.mts`, `tools/e2e/fullscreen.mjs`, `tools/e2e/landscape.mjs`, `tools/e2e/phoneaudit.mjs --sizes=WxH,...`.
- 91 campaign levels (13 chapters; the campaign plan of 2026-11-07, below), Market (knives, boards, suppliers,
  ingredients, Blacksmith, supplies), Restaurant Progress, Business Mode
  (Economy V3), opening story + milestones + finale.

### The 91-level campaign (developer 2026-11-07)

- **Plan and data:** docs/planning/CAMPAIGN-V2-PLAN-2026-11-07.md (every level, its dishes, the rules, the decisions), CAMPAIGN-V2-REMOVED-AND-MERGED-2026-11-07.md (what happened to each of the 148 levels and the 9 dishes left without a level) and CAMPAIGN-LEVELS-INGREDIENTS-2026-11-07.md (the 148-level list). The data is `src/game/levels/campaignPlan.ts` (chapters > levels with `recipes`, `mode` single / party / batch, `orders`, `from` = previous-campaign level numbers, `steps`, `subtitle`, `description`); `scripts/campaign-v2-plan.mts` validates it (`--write`, `--detail`, `--tables`; `--emit` regenerates the data file, so after the first emit edit the data file).
- **Three numberings:** old 250 (knife, board, chef, staff, café, menu and system thresholds are authored in it), previous 148 (`CAMPAIGN_148_SOURCE_LEVEL_NUMBERS`, `CAMPAIGN_148_TO_NEW`) and new 91. `remapCampaignThreshold` = progress (monotone), `remapCampaignContent` = where the content now is, `remapCampaignOrdered` = progress kept in the old number order (price ladders).
- **First uses:** chicken 6, steak 15, salmon 16; techniques slice 1, peel/halve 2, smash 3, dice/chop 4, rings 8, radial 11, julienne 14, rockMince/chiffonade 24 (`CAMPAIGN_150_TECHNIQUE_FIRST_USE_LEVEL`, `..._INGREDIENT_FIRST_USE_LEVEL`).
- **Pay:** see §7. **Saves:** `campaignVersion` 4, `campaignMigration.ts` (v3 > v4 as in HANDOFF).
- **Rules the plan keeps (checked by the script):** a new ingredient or cut at least every 4 levels to Level 50 and every 7 after; no more than 2 new cuts in a level; 3-6 ingredients and at most 8 prep steps per dish; the last 13 levels are mastery.
- One wallet in **USD cents** (`SaveData.credits`), every movement in
  `SaveData.economyLedger`.

---

## 2. PLATFORM: PLAYGAMA BRIDGE (v2)

- The Bridge script is loaded from Playgama's CDN in `index.html`
  (`https://bridge.playgama.com/v2/stable/playgama-bridge.js`) before the
  game bundle. `public/playgama-bridge-config.json` sits next to
  `index.html` (interstitial/rewarded placement fallbacks, 60 s minimum
  between interstitials).
- `src/game/PlayablesSDK.ts` is the **only** file that touches
  `window.bridge`. Everything else calls its exports (`platformReady`,
  `startPlatform`, `gameReady`, pause/audio hooks, `loadCloudSave` /
  `saveCloudSave`, `requestInterstitialAd`, `requestRewardedAd`, …).
  The export names are kept from the YouTube build on purpose — callers did
  not change.
- `bridge.initialize()` must resolve before any other Bridge call
  (`platformReady()` awaits it). `game_ready` is sent once, when Level 1's
  scene is ready or the Kitchen mounts.
- Saves go through **Bridge storage** (key `knifecraft_save`), never
  `localStorage` directly (plain localStorage is only the fallback when no
  Bridge exists). Outside Playgama the Bridge runs a local "mock" platform
  whose storage is backed by localStorage.
- Ads (Playgama monetization guide + Bridge docs): interstitials only at
  natural breaks through `src/game/ads/interstitialPolicy.ts` — every natural
  break asks the Bridge, which decides when an ad shows (since 2026-11-19 the
  game has no level counter and no cooldown of its own: Playgama Bridge Required
  step 7); the config keeps the platform's default delay. Rewarded = the Replay Bonus
  (`src/game/ads/replayBonus.ts`), Business Rush Restock and the
  Pre-Service Check covers (missing stock / supplies, from L10 —
  `restaurant/serviceCover.ts`), granted only when Bridge reports the
  `rewarded` state. One placement per ad spot (`AD_PLACEMENT`, listed in
  the config): `level_completed`, `business_day_end`, `replay_bonus`,
  `rush_restock`, `service_stock`, `service_supplies`, `service_tools`,
  `day_cleaner`, and the six ad bonuses below (`floating_cash`, `level_bonus`,
  `shortfall_topup`, `floor_double`, `daily_gift`, and since 2026-10-31 `welcome_back`). Locally the mock platform
  reports ads as unsupported.
- Level messages: `level_started` / `level_completed` (App play sessions
  and Business orders) and `level_paused` / `level_resumed` (in-game pause
  menu), with `{ world, level }` (world = `chapter-N`, `todays-special`,
  `endless` or `business`). No `level_failed`: the game has no fail state.
- The Bridge SDK is required for every build. **Never publish a build in
  which Playgama did not detect the SDK.**
- Language: English only (the game reads `platform.language` and stays EN).
- Analytics (2026-10-18; Bridge `analytics.send`, 2.3.0+; Playgama telemetry
  guide 1.1): `sendAnalyticsEvent(name, data)` in `PlayablesSDK.ts` is the one
  way in; a Bridge without analytics is a silent no-op. Only events the game
  alone knows (Bridge already records `game_ready`, the level messages, ads,
  sessions and playtime). Every event carries `game_version`
  (`src/game/config/buildVersion.ts` `BUILD_VERSION`). The events:
  - `progression_started` / `progression_completed` / `progression_abandoned`
    with `{ world, step_index, duration_sec }`, sent beside the level
    messages (the platform's own level events carry no level, so these show
    WHERE players stop);
  - `intro_completed` `{ skipped }`;
  - `performance_sample` (`src/game/telemetry/performanceSample.ts`): on the
    cutting board, one aggregated sample per ~30 s of play (FPS average and
    p10, frame-time p50/p95/p99/max, frames over 50–1000 ms). Paused time
    (PauseManager) and frame gaps over 2 s (a hidden page) are excluded; no
    Page Visibility API. A window with under 5 s of play is dropped.
  - Names are stable snake_case with no digits; the changing values ride in
    the data; no personal data, text, URLs or ids. No external analytics.
  - Read them with the cabinet's telemetry tools (§3).
- A new player's Level 1 (under the intro) opens its play session when the
  intro closes, so it sends `level_started` / `level_completed` like every
  other level (before 2026-10-18 it sent neither).
- Ad bonuses (developer 2026-10-18, `src/game/ads/adBonuses.ts`): six optional
  rewarded-ad cash offers, each with its own placement, from Level 3, all through
  one sheet (`kc/ads/AdBonusSheet.tsx`: what it gives, 📺 Watch, No thanks; a tap
  in its first 600 ms is ignored):
  1. **Floating cash** (`floating_cash`, `kc/ads/FloatingCash.tsx`): a bag over the
     Kitchen's shelves, 60 s into the session then every 3 min, gone after 15 s;
     only when nothing else is on screen. 10% of the level's pay, $5–$50, 6 a day.
  2. **Level bonus** (`level_bonus`): after a first clear's Level Complete card,
     +50% of its reward (≤ $250), 3 a day. The interstitial comes first: the bonus
     is offered only at a break where the interstitial policy didn't show one
     (fix 2026-10-18: offered first, a declined bonus had cost every break its
     interstitial, since the cap counts claims).
  3. **Short by** (`shortfall_topup`, `kc/ads/ShortfallOffer.tsx`): under a "Not
     enough money" line (knives, boards, blacksmith, kitchen upgrades, Second
     Floor machines and team, kitchen helpers, ingredients, supplies) when the gap
     is ≤ 25% of the price and ≤ $150: the missing dollars, 2 a day. The player
     then buys it themselves.
  4. **Second Floor ×2** (`floor_double`): at the Pickup Counter, for $50+ waiting:
     collect, then the same again (extra ≤ $250), 2 a day.
  5. **Daily gift** (`daily_gift`): the first calm Kitchen or map of the day opens
     it once (from Level 3): Take the gift (10% of the level's pay, $20–$60; one
     `daily-reward` entry, works without ads) or 📺 take it twice; Later keeps it.
  6. **Welcome back** (`welcome_back`, developer 2026-10-31): back after 30+ minutes away (measured once, at
     launch, from the newest ledger entry), the first calm Kitchen or map offers a few hours of earnings,
     **only for the ad** (no free part, no doubling): the time away up to 3 h, 15% of the level's pay for the
     full 3 h, $10–$90, once a day. It follows the daily gift (gift first, then this). Sheet: "Welcome back
     +$X · 3 h · Earned while you were away". Never offered to a new game or without an ad platform.
     Offline income with no ad is NOT wanted (decision D5): the restaurant does not earn while closed.
  - Money: one `rewarded-ad` ledger entry per bonus (description
    `knifecraft-adbonus-<kind>-<uuid>`); today's count per kind is read from those
    entries, so the caps survive reloads and ledger trims. The Replay Bonus counts
    only its own entries. Screens offer bonuses through `kc/ads/adBonusApi.ts`
    (context; without a provider nothing shows).
- Leaderboards: `sendScore` sends the Reputation where the platform has one; the player reaches it through `PlayerLeaderboard.tsx` (Restaurant Progress; popup button /
  in-game list / nothing, by Bridge `leaderboards.type`, 2026-12-04). The cabinet has NO leaderboard and the form says `leaderboards: false` (the developer's choice to change).

---

## 3. PLAYGAMA DEPLOYMENT (MCP)

The Playgama Developer Cabinet MCP server is `playgama-developer-cabinet`
(`https://developer.playgama.com/api/mcp`, add with
`claude mcp add --transport http playgama-developer-cabinet https://developer.playgama.com/api/mcp`,
then authenticate via `/mcp`). Never ask for the developer's password.

- Game: **KnifeCraft**, applicationId `cmuiim0sh1qcalc0hiuw6xwlp`.
- Always start with `get_launch_steps` and re-read it after each step.
- New build: `npm run build` → zip `dist/` (index.html at the zip root,
  forward-slash paths) → `start_archive_upload` (name archives with the
  version, e.g. `knifecraft-playgama-1.0.1`) → PUT → `confirm_archive_upload`
  → poll `get_archive_status` until processing is DONE and `state` is
  resolved. On PROBLEM or NOT_CHECKED tell the developer `state.message`
  verbatim. `bridgeSdk` must be FOUND.
- `publish_sandbox` (public immediately, no moderation) and
  `start_sandbox_traffic` (spends budget) — **always ask the developer
  first.** Hand out links from the tool answers; never build URLs.
- QA Tool links: always request them with `get_archive_qa_tool_link`
  (never build them). Moderation submission is done by a human in the
  cabinet after certification in the QA Tool.
- Telemetry: `get_game_telemetry_analytics` (overview) first, then one
  event (`get_game_telemetry_event_analytics`) or a trend
  (`…_timeseries`); at most once a day, never in a loop. Under 30 sessions
  a conclusion is not reliable yet.
- Covers live in `playgama/covers/` (`source/` originals,
  `upload/` exact-size files: square 800×800, portrait 1080×1920,
  landscape 1920×1080).

---

## 4. BUILD, PREFLIGHT, RELEASE

```
npm ci                      # first time
npm run dev                 # dev server
npm run build               # -> dist/ (the restaurant game — RESTAURANT_MODE on)
VITE_RESTAURANT_MODE=0 npx vite build --outDir <dir>   # classic game (classic browser tests)
npm run preflight           # local platform checks (Bridge script/config, sizes, no orientation lock, safe names)
npx vite preview            # serve dist/ on http://localhost:4173 for browser tests
```

Release zip: zip the **contents** of `dist/` (index.html at the root, no
spaces in names) into `releases/KnifeCraft-Playgama-v<version>.zip`
(`releases/` is gitignored). Verify the zip lists `index.html` at the root
and `playgama-bridge-config.json` beside it before uploading. The
`<version>` is `BUILD_VERSION` (`src/game/config/buildVersion.ts`, sent as
`game_version` with every analytics event): raise it before building a new
release.

---

## 5. QA

### Suite index (moved from CLAUDE.md 2026-10-15)

QA suites: `npx tsx scripts/<name>.mts` (each one's full scope and
figures: `docs/REFERENCE.md` §5). Browser tests: `tools/e2e/` (headless
Chrome, `puppeteer-core`, see `tools/e2e/README.md`; `npm install` there
once). Restaurant browser tests run on the normal build, classic ones on a
`VITE_RESTAURANT_MODE=0` build.

- The Festival Fast Food Competition (2026-11-27): `festival-rules-qa` (the 15 events, the Burger menu per pace, the counter's rules, score, stars, power-ups, purity, the 10 Burger stages), `festival-rival-qa` (the ramp; a simulated player wins every pace at 0.8 s a tap, the first 8 / 5 / 3 at 1.2 / 1.6 / 2.2 s; the rival fixed and fair; ~15 s), `festival-save-qa` (`business.festivals`, the unlock schedule, every box 48 px at every pace, the art, the wiring, Dessert Run untouched); browser: `npx tsx tools/e2e/festival.mjs` (run with tsx: it plays with the game's own bot).
- Prep Cook at the board and Auto service: `prep-cook-auto-qa` (browser: `prepcook.mjs`); his pay by the hour
  (no fee, full shift wage at each closing): `staff-hire-qa` H8/W1, `restaurant-half-wages-qa` H1–H3.
- Table cash (lies on the tables, piles up, drawn on the dining room and the map, collected in one tap, needed before the
  closing chores): `pending-cash-qa`, `table-cash-qa`, `party-served-together-qa` C; browser: `tablecash.mjs`,
  `cashflow.mjs`, `cashreload.mjs`, `sharedprep.mjs`.
- Phase 3 / 4 (2026-10-31): `early-upgrade-payback-qa` (ladders, reach, measured payback; slow, runs the economy
  simulation twice); browser `reveal.mjs` (the reveal follows the saved purchase), `prepcook.mjs` (Prep Cook, who cut it, Auto).
- Phase 2, customers on a clock: `service-flow-qa` (pace, schedule, queue, patience, the clock rule, sync, door,
  Auto), `order-pool-qa` (guests order from stock), `dish-heat-qa` (popular dishes cost more); browser:
  `queue.mjs` (slow, ~5 min), `dishheat.mjs`.
- The service loop (Phase 1): `service-loop-qa` (next service, Kitchen button, no level copy, unlock wording;
  browser: `openservice.mjs`).
- Restaurant: `restaurant-unlocks-qa`, `restaurant-stock-qa`,
  `restaurant-menu-qa`, `restaurant-day-qa`, `restaurant-guests-qa`,
  `restaurant-supplies-qa`, `restaurant-progression-qa`,
  `restaurant-migration-qa`, `restaurant-campaign-sim-qa`,
  `restaurant-economy-pass-qa`, `restaurant-endless-qa`,
  `restaurant-backoffice-qa`, `restaurant-endgame-qa`,
  `restaurant-fridge-pressure-qa`, `restaurant-final-economy-qa`,
  `restaurant-measures-qa`, `restaurant-city-ranking-qa`,
  `restaurant-first-levels-qa`, `restaurant-grandmas-fridge-qa`,
  `restaurant-level-goals-qa`, `restaurant-service-cover-qa`,
  `restaurant-tools-qa`, `restaurant-tableware-qa`,
  `restaurant-takeaway-qa`, `restaurant-service-report-qa`,
  `restaurant-cleanliness-qa`, `cleaning-dirt-qa` (browser: `cleaningfeel.mjs`),
  `dish-washing-qa` (browser: `dishwashing.mjs`), `npc-sprites-qa` (browser: `npcpeople.mjs`),
  `restaurant-day-clock-qa`,
  `restaurant-shift-chores-qa`, `restaurant-deliveries-qa`,
  `restaurant-par-audit-qa`, `restaurant-half-wages-qa`, `restaurant-second-floor-qa`,
  `restaurant-floor-life-qa`, `restaurant-menu-order-qa`, `restaurant-market-needs-qa` (browser: also
  `marketneeds.mjs`, `restaurantstafflife.mjs`,
  `restaurantmenu.mjs`, `marketsecondfloor.mjs`)
  `achievement-rewards-qa` (browser:
  `tools/e2e/restaurant*.mjs`).
- Campaign / UX: `story-intro-qa`, `story-pause-qa`, `story-legacy-qa`, `audio-qa`, `layout-fit-qa`, `emoji-icons-qa` (browser: `tools/e2e/emojiicons.mjs`),
  `campaign-paid-orders-qa`, `level-ux-qa`, `coaching-qa`,
  `knife-stroke-qa`, `cut-rules-qa`, `lazy-load-qa`, `unused-assets-qa`,
  `playables-ads-qa`, `playgama-telemetry-qa`, `ad-bonuses-qa`.
- Economy: `economy-v2-final-qa`, `economy-v2-qa`,
  `economy-v2-settlement-ledger-qa` (frozen baseline; some use `git diff`,
  run in this repo), `economy-v25-qa`, `economy-final-qa`.
- Business / Inventory: `business-history-qa`, `business-supplies-qa`,
  `fridge-view-qa`, `inventory-screen-qa`, `inventory-market-qa`,
  `business-ux-qa`, plus the other `business-*-qa.mts`,
  `campaign-integrity-qa`, `restaurant-progress-qa`,
  `progression-preview-qa`, `usd-currency-qa`, `phase7-2-smoke-test`.
- Cutting / campaign systems: `blacksmith-qa`, `ingredient-realism-qa`,
  `julienne-fix-qa`, `level-system-v2-qa`, `multi-instance-preparation-qa`,
  `new-ingredients-integration-qa`, `overhang-regression-qa`,
  `plating-system-qa`, `shared-destination-plating-qa`, `prep-softlock-qa`,
  the `economy-v2-*` equipment / payout / sharpness / staff / supplier
  suites.
- Business systems: `perishability-qa`, `popularity-demand-qa`,
  `refrigerator-storage-qa`, `supplier-contracts-qa`,
  `supplier-events-qa`.
- Every suite at once: `for f in scripts/*-qa.mts; do npx tsx $f; done`.

Focused suites (`npx tsx scripts/<name>.mts`):

- `staff-hire-qa` + `tools/e2e/paidstaff.mjs` — EARLY GAME PHASE 4 (developer 2026-10-26: "I need
  everything to be unlocked at or before level 5" and "don't make any staff hire for free, let
  them pay for it"):
  - **Everything for sale by Level 5** (`config/earlyUnlocks.ts` `EARLY_UNLOCK_CAP` = 5,
    `earlyUnlock`): knives, boards, kitchen tiers, kitchen helpers, every staff role and
    specialist chef (`STAFF_HIRE_FROM`, `specialistOpensAt`), the Second Floor and all six
    stations (`SECOND_FLOOR_OPENS_AT` / `STATIONS_OPEN_AT`), every map room (the Dining Area
    was L31; the Restroom follows its Cleanliness tab, `CLEANING_FROM_LEVEL` 10) and the
    Progress section (`TAB_OPENS_AT.rack`, was L10). Prices and order unchanged. A pre-V2.5
    save's kitchen-tier grant keeps its old levels (`LEGACY_KITCHEN_GRANT_LEVEL`). A level's
    own knife/board "Unlocks" hint shows only while true (`liveUnlockReward`).
  - **Not moved:** the campaign's teaching stages (fridge, dine-in, staff requirements,
    cuisines, takeaway …, `RESTAURANT_SYSTEMS`), cleaning (L10), the tools requirement (L10),
    the menu dishes (by the cuts taught) and Endless (after L150).
  - **Paid hires** (`staffRequirements.ts` `hireRestaurantStaff`, `staffHireFee`): every role
    and specialist chef pays `HIRE_FEE_DAYS` (3) days of its full wage once, in whole dollars
    — Prep Cook $120, Line Cook $136, Head Chef $210, Server $113, Cleaner $84, Manager $180,
    each specialist $136 — with one "staff-purchase" entry; all-or-nothing; letting go refunds
    nothing; hiring again pays again. Wages unchanged (none before L29, half to L55, full
    from L56). A hire the next service REQUIRES that the wallet can't cover goes on supplier
    credit (owed, repaid from the next earnings), so a required hire never soft-locks. The
    classic Business Mode hire is unchanged (free).

- `story-intro-qa` — intro pacing, Skip story, story save semantics.
- `emoji-icons-qa` — emoji drawn as icons (Playgama 4.3.2, 2026-11-19): the map `lib/emojiIcons.ts` (real icons only, no wrong picture), the conversion `lib/emoji-jsx/convert.ts`, the build's JSX runtime and the loop guard (the icon's hidden text is made with `createElement`), coverage >= 85 %. Browser: `emojiicons.mjs` (icons drawn, sized to their text, inside the window, no raw mapped emoji left, five window sizes).
- `layout-fit-qa` — `fitLayout`: every window shape filled with one uniform scale, bounds, phones untouched, the mode from the aspect ratio, total for 1..8000 px.
- `audio-qa` — the sound (W3), recorded files since 2026-11-19: the sixteen named effects, the shared
  gate (platform audio, pause, ad, Sound off), music only after a
  gesture and with Music on, one recorded loop, nothing synthesized (Y1), wiring.
- `music-qa` — the audio files: list and folder agree, real mp3s, bounded sizes, every source credited as CC0 (`docs/AUDIO-CREDITS.md`), the loading music.
- `story-legacy-qa` — the story for Levels 121–250 and THE LAST PAGE (§9):
  the approved text, a fresh 0 → 250 run (every beat once, in order), the
  catch-up rule (saves at 120/145/150/170/200/249), once-only after
  dismissal / reload / replay, saves already at 250, story-only changes, the
  App wiring.
- `campaign-paid-orders-qa` — a multi-order level (or batch group) saves
  each order it pays (`levelProgress.paidOrders`, `levels/paidOrders.ts`):
  a retry carries on from there, a level never pays more orders than it
  requires, completing it clears the entry, old saves load unchanged.
  Browser: `tools/e2e/paidorders.mjs` (Level 30: serve 1 of 2, leave,
  retry → 2 settlements, not 3).
- `restaurant-unlocks-qa` — Unified Restaurant foundations
  (`docs/RESTAURANT_INTEGRATION_AUDIT.md`): the ONE build switch
  `src/game/config/restaurantMode.ts` `RESTAURANT_MODE` (ON in every build
  since 2026-10-08, off only with `VITE_RESTAURANT_MODE=0` and in tsx QA
  scripts; no other restaurant flag; restaurant modules never read it), the system table
  `restaurant/restaurantProgression.ts` (developer teaching sequence
  2026-10-05: cooking fundamentals + the day L1, menu L11, ingredient stock
  L15, fridge L21, dine-in L31, staff L41, cuisines L51, takeaway L71,
  bigger restaurant L91, full management L121, established L161, master
  L201, Grand Service L241), and stock needs for every recipe
  (`restaurant/recipeRequirements.ts`, the rule Business dishes use too).
- `restaurant-stock-qa` — Unified Restaurant phases 3–4 (switch ON
  paths, tested as pure functions): rolled service tickets
  (`restaurant/serviceTickets.ts`, seeded per level, saved in
  `levelProgress.tickets`, dropped on completion, served in order by
  `createTicketedServiceSession`); campaign orders take their recipe's real
  stock from `business.inventory` on serve from Level 15
  (`restaurant/campaignStock.ts`), exactly once, never expired, never on a
  replay, with no money or ledger change (order pay unchanged — Economy
  TODO P0); the Pre-Service Check (`restaurant/preServiceCheck.ts`,
  `kc/restaurant/*`): need / usable / whole units at the Market's own
  price, wallet and fridge verdicts, Restock → the Market preset to that
  ingredient and quantity; when the wallet can't cover it (from L10) a
  rewarded ad or supplier credit (`restaurant-service-cover-qa`; was
  Grandma's pantry until 2026-10-10). Browser: `tools/e2e/restaurantstock.mjs`
  against the normal build (the restaurant is on by default; the browser
  tests marked "restaurant test build" below run on it, the classic ones on
  a `VITE_RESTAURANT_MODE=0` build).
- `restaurant-menu-qa` — the menu (`restaurant/restaurantProgression.ts`
  MENU_CURVE / MENU_UNLOCKS + `restaurantMenu.ts`), the developer's curve of
  2026-10-05: no menu in the L1–10 fundamentals; 4 dishes at L11, 6/8/10/12/
  15/18/21/25/29/33/36/39/42/45/48 at L15/20/25/31/41/51/61/71/81/91/101/
  111/121/141/161. At every point the menu has min(target, what the rules
  allow) and never runs ahead; it misses only at L20/25/31 (techniques) and
  L91/101/111 (meat L101, ribeye L106, fish L109) — no dish is invented.
  Each specialist cuisine opens with its campaign chapter (Indian 51,
  Mediterranean 71, Mexican 81 (since 2026-10-17 a cuisine opens no later
  than the campaign's first dish of it: Mexican and its chef at new L16, the
  Beetroot & Orange Plate; announced at L11), Japanese 101, Chinese 121, Thai 141,
  Korean 161; one Asian Chef for the four Asian chapters) and its first
  dishes arrive as soon as they legally can; every unlock says why
  (`MENU_UNLOCKS.why`, shown by `restaurant/restaurantNews.ts` with the
  L11 chain Menu → Customer Order → Inventory → Preparation → Service →
  Revenue); active menu (runs itself before L51, never empty, locked never
  orderable); level/recipe/dish data untouched.
  150-level re-plan (2026-10-17, `restaurantProgression.ts` MENU_UNLOCKS):
  the developer's dishes, in their scheduled order, are seated so that at
  every curve point (11:6 13:8 17:10 21:12 29:15 35:18 42:21 46:25 49:29
  56:33 59:36 68:39 76:42 88:45 101:48) the menu holds exactly min(target,
  dishes the rules allow) and never runs ahead between points. The rules
  (`dishLegalLevel`): every cut taught (first campaign cook), the cuisine
  open, chicken / steak / salmon from their introductions (L59 / L63 /
  L66), the ribeye with its butcher block (L63). Short points: L13 and
  L56–68. Moves from the plain remap: the Avocado & Corn and Beet & Orange
  salads to L17 (Mexican opens L16), the Carne Asada to L63 (steak), the
  Zucchini & Fennel Salad L21, and ten dishes one point later to make room.
  The suite numbers above are the 250-level ones; `restaurant-menu-qa`
  checks the 150-level ones.
  Early game phase 2 (developer 2026-10-25): `BUSINESS_MENU_FIRST_LEVEL` = 5
  (was 11) — the menu system, the Business tab, the map's office and service
  counter, and 1 menu guest per service open at L5 (the source curve's old L11
  point, which the floor of 11 had delayed). Curve points 5:4 9:6 13:8 …;
  Garlic Bread at L5 (chop is taught at L6), Caprese Salad, Mushroom
  Bruschetta and Garden Salad at L6, the skewers and tomato bruschetta at L9 —
  the same six dishes as the old L11 opening. From L11 the dishes, guests,
  systems and day are unchanged; their order moves (Garlic Bread first), so a
  seeded guest may order another dish at 28 of L11–150. Grandma's L5 tip
  points at the menu. `early-menu-qa` (old saves, no retroactive guests,
  the L5–10 dishes' cuts and stock, the baseline from L11);
  `tools/e2e/earlymenu.mjs` (L4 locked, L5 Menu at 320 / 390, a Garlic Bread
  guest pays once, Finish Level once).
- `restaurant-day-qa` — the restaurant day clock (`restaurant/restaurantDay.ts`):
  services per day (`DAY_SCHEDULE`, developer 2026-10-10): Lunch + Dinner to
  L20, + Breakfast from L21 (3), + Afternoon Tea from L51 (4), + Brunch from
  L101 (5), + Late Supper from L161 (6); opening card; services = first
  completions; Closing Time before the next level (chores, the day's count);
  before L21 only the day number moves, from L21 the freshness clock and
  spoilage, from L91 End Business Day exactly; old saves default to Day 1.
  Browser: `tools/e2e/restaurantday.mjs` (restaurant test build).
  The game map is `docs/GAME_MAP.md`.
- `restaurant-guide-qa` — the Restaurant Guide (`restaurant/restaurantGuide.ts`, `GuideCard.tsx`):
  pacing, done-means-gone, Later / 10-level reminders, `business.guideSeen` through the real
  SaveManager, wiring. See HANDOFF 2026-10-29.
- `tap-cut-qa` — the cutting speed and tap magnet (developer 2026-11-08): a tap cut is 320 ms at 1.0, every knife is 0.9 or faster
  and the basic knife 0.85, a slice and a chop are 8 cuts, `magnetToSlot` (tapping one spot gives a perfect even run); Chop and
  Halve are left alone. Browser: none (the feel is the player's).
- `early-engagement-qa` something besides cutting at every level 2-12, the planned surprises, Stock the shelves at L2, the first round's Hype, the six mini-game ad offers (e2e `game-ads.mjs`, about six minutes)
- `required-plays-qa` the games a player must play (2026-11-28): the six levels, the gate, what counts, old saves, no ad or Prep Cook, boards and decks at the earlier levels, the Burger Festival's safety net (e2e `required-plays.mjs`)
- `poster-qa` the posters (2026-12-13): fifteen festival posters and eight mini-game posters with short, honest, save-read facts, due once with no save field, read-only (no dice, clock or money), the manifest equals `public/poster`, its own lazy chunk, Esc without preventDefault, scoped classes, stable analytics names
- `festival-menus-qa` all fifteen festival menus (2026-11-28): every food has a place and a picture or a look, every customer can be served, the stages, 48 px at every size, the pizza oven's rules
- `paige-checklist-qa` Paige's notebook (2026-11-28): the maxed-kitchen bug, truth at every level, a day's ticks, no tick without proof, the save, the wiring
- `bug-batch-qa` — the 11 items of "Bugs and Issues KnifeCraft.docx" (2026-11-08): the restroom picture stays still, Paige's popup,
  `celebrations.ts`, `floorGuide.ts` (the first machine), the 2nd Floor button, NPC size and seating, names, `afterServe.ts` (no
  "Next Customer" for 20 levels). Browser: `tools/e2e/bugbatch.mjs`. See HANDOFF 2026-11-08.
- `early-levels-qa` — the first-20-levels schedule (`config/earlyLevels.ts`, developer 2026-11-08):
  where each system, mini-game and chore opens, the dishes with something new, "Unpack the
  delivery", Paige's Second Floor offer (needs the first machine + $300), "Closed for tonight",
  cleaned-is-cleaned, the L15 / L16 tips, specialist chefs waiting for their chapter. Browser:
  `tools/e2e/earlylevels.mjs`. See HANDOFF 2026-11-08.
- `night-sync-qa` — cleaning and the night chores from L4 (L5 before 2026-11-01, then L3); the night covers the day's
  leftovers (`CLOSING_COVERS`), no morning restroom check, half tips after an undone-cleaning
  start (`tipHygieneShare`). See HANDOFF 2026-10-29.
- `closing-chores-qa` — the night chores are Cleanliness tasks
  (`restaurant/closingChores.ts`; developer 2026-10-23: "let the player do
  everything unless he hires a cleaner"; 2026-10-24: "why is it not
  connected with the cleanliness section just like opening or normal
  cleaning … add the same night chores also in the same cleanliness
  section"). The closing phase's own tasks (cleanliness.ts — new: wipe the
  boards and counters 🧽, throw out spoiled food 🗑️, wrap the fridge 🥡,
  reset the dining room 🍽️ from dine-in; with degrease, mop, disinfect, the
  condiments, the cutlery and the deep cleans) are given out when the day's
  last service ends, show in Restaurant → Cleanliness under their areas
  (tagged "🌙 Tonight") and on Closing Time (`closingRows`), and are cleaned
  the same way everywhere (`kc/restaurant/CleaningGame.tsx`,
  `useCleaningGame`: the scrubbing ones — the boards, the dining reset,
  degrease, mop, disinfect — in the cleaning game; the rest one tap). The
  Pre-Service Check's opening/lull checklist uses the same game. Closing
  Time adds the dishes (done when the sink is empty — the sink game; no soap
  → they wait for START) and counting the till (the owner's tap,
  `doClosingChore`, `business.restaurantDay.closingDone`). "Close for the
  night" reads "N chores left" until every row is done; a task short of a
  supply says what to buy and never holds the close. A row is ticked only for
  chores actually given out tonight (`choreKeys`). The team does its routine
  tasks when they arrive (`cleanerRound`: the Cleaner the boards, mop,
  degrease, disinfect; the Server the dining reset, condiments, cutlery; the
  Prep Cook the spoiled food and the wrap) and a Cleaner on duty washes the
  sink at closing (`cleanerClosing`) — the owner then only counts. The new
  tasks use no supplies (closeDay still draws the wipe-down's liquid and the
  wrap), so the economy is unchanged. Browser: every closing test does the
  rows with `doClosingChores` (harness: the cleaning game via
  `playCleaningGame`, the sink game, the taps).
- `restaurant-guests-qa` — phase D, orders from the ACTIVE MENU inside
  campaign services (`restaurant/menuGuests.ts`): after a level's own orders
  (unchanged, deterministic) the service can take menu guests (none before
  the menu opens; 1/2/3/4/5 from L11/21/51/121/201, `MENU_GUESTS_SCHEDULE`; 150 levels:
  1/2/4/5/6 from L5/16/35/76/117 since 2026-10-25), optional,
  one at a time ("🍽️ Menu guest n/N: dish · $price" next to Finish Level).
  At EVERY level 11–250 a guest orders only an unlocked, active dish; a dish
  switched off never appears; seeded per level; the count is saved
  (`levelProgress.menuGuests`) so no guest is paid twice; none on replays or
  batch groups; a guest pays the dish's menu price (`businessCustomerPayment`)
  with ONE "business-revenue" entry and uses real stock from L15
  (`App.serveMenuGuestOrder`). The Pre-Service Check lists today's guests
  and their extra stock as OPTIONAL rows (`guestStockFor`; never blocking,
  never opening the sheet; Inventory recommends them as "low") — K1–K4. `business-final-audit-qa` F2 and
  `business-wtp-qa` H2 name the two revenue writers (Business serve, menu
  guest). Browser: `tools/e2e/restaurantguests.mjs` (restaurant test build).
  Walk-ins (early game phase 3, developer 2026-10-25; `walkin-qa`, browser
  `tools/e2e/walkins.mjs`): from L5, after the menu guests, `WALK_IN_RULES.perService`
  (1) walk-in per service within the same team capacity (none at L16–28 with the chef
  alone; never a staff requirement). Same pipeline and count (`levelProgress.menuGuests`
  continues past the guests; no save field), own seed (`n × 7919 + 31`; the guests' picks
  unchanged). `walkInStock`: offered only when its dish fits beside the NEXT level's own
  orders (`reservedTicketsFor`); otherwise "🚶 Walk-in wants … — short of … (kept for your
  next order)", disabled. The Pre-Service Check's optional customer rows list it (🚶) with
  that reserve. Leaving the result finishes the level, so a refused walk-in is not kept for
  later; the next service brings its own.
- `restaurant-supplies-qa` — phase G, consumable supplies in a service
  (`restaurant/serviceSupplies.ts`, every number in `SERVICE_SUPPLY_RULES`):
  nothing before dine-in (L31); every order dine-in until L71, then a seeded
  ~30% takeaway. Dine-in: a clean place setting (plate + fork + knife,
  reusable → washing) and a napkin; takeaway: container + bag
  (`takePackagingForOrder`) + napkin; taken automatically on serve, never on
  a replay, never blocking there. Dish soap / cleaning liquid are gallon
  bottles (`business.restaurantSupplies` = open-bottle %, settings washing;
  sealed bottles = stock): soap per wash-up (after a service and at start),
  cleaning liquid per closing; "~N washes / closings remaining", low at
  ≤ 8 washes / ≤ 3 closings, empty. The
  Pre-Service Check's Supplies section: settings and packaging block,
  napkins and bottles warn; Restock → the Market line; when the wallet
  can't cover what blocks, a rewarded ad (cost 0, no money/ledger) or
  supplier credit (was Grandma's spares until 2026-10-10).
  Menu guests need a clean setting. No money moves when supplies are used.
  Browser: `tools/e2e/restaurantsupplies.mjs` (restaurant test build).
- `restaurant-progression-qa` — the developer's 2026-10-05 brief:
  staff requirements (`restaurant/staffRequirements.ts`, `STAFF_RULES`; RULE CHANGE developer 2026-12-31, see "The crew has jobs":
  Server and Cashier L2, Line Cook L15, Head Chef L24, Manager L28, Prep Cook L30, Cleaner L41, whatever the size of the
  service; the specialist chef of every specialist cuisine on the active menu or in the tickets), announced 5
  levels ahead, shown with the reason in the Pre-Service Check, blocking
  START until hired (since 2026-10-26 a hire pays its fee — `staff-hire-qa`; a
  required hire the wallet can't cover goes on supplier credit, so no soft-lock); each specialist card
  shows its cuisine character (`chefs/chefDefinitions.ts`
  `specialistCharacter`: Chef Amara, Yusuf, Marisol, and Haruto for the
  Asian Chef — name, portrait, intro line behind ⓘ); specialist chefs in the
  optional `business.restaurantStaff`, hired on Restaurant → Staff, paid at
  closing from L91 (one "business-staff-salary" entry each, laid off if the
  wallet can't cover them; wage = the Line Cook's figure, not balanced);
  closing from L91 writes End Business Day's payroll and fine ledger
  entries (it used to move money without them); bulk buying
  (`restaurant/bulkBuying.ts`: presets 1/2/5/10, the cards show 5 and 10 as tiles since 2026-10-22 — developer 2026-10-17,
  sized to real buys: ≤ 2.25 lb an ingredient a service, ≤ 9 lb for 3 days,
  1–2 supply packs; was 5/25/50/100 — tiers 3/5/8 % from 5/10/25,
  lowered from 25/50/100 on 2026-10-17 so the 5 and 10 presets save; the last price layer, consumables only, up to 100
  supply packs, one ledger entry; the classic purchase is unchanged);
  Inventory's ⚠️ NEEDS ATTENTION (`restaurant/restaurantAttention.ts`,
  `RestaurantAttentionPanel`): the next service's missing ingredients and
  supplies with its recommended restock, napkins, dish soap, cleaning
  liquid, fridge and staff, urgent first, read-only, navigation only;
  fridge usage (`restaurant/fridgeUsage.ts`, nearly full at 85 %) in the
  check from L21; no separate Business Day before L250 and the Endless
  Restaurant after (`restaurant/endlessRestaurant.ts`; the Business tab is
  "Restaurant" in the test build). H (developer 2026-10-09, "doesn't show
  which staff to hire"): the check names the missing staff at its top
  (`psc-staff-needed`) and, when only staff is missing, its footer button
  hires them ("Hire Prep Cook & Server →"); Restaurant → Staff opens on the
  Restaurant Team with those roles marked "Needed now" (`kc/staffFocus.ts`),
  and before full operation (L91) every wage reads "Free now · $X/day from
  Lv 91" and the team "$0 a day until Level 91". Browser:
  `tools/e2e/restaurantprogression.mjs` (restaurant test build; 5c).
- `restaurant-migration-qa` — phase M (`restaurant/restaurantMigration.ts`):
  in the restaurant build `SaveManager.load` (and reset / a fresh save)
  moves every save into the unified restaurant ONCE, stamped in the
  optional `business.restaurantMigration`, and writes it back. Nothing is
  lost and no money or ledger moves. A save already past a system gets a
  one-time starter crate at cost 0, only topping up: the next 3 services'
  ingredients (never past the fridge) from L15; place settings for a
  service, napkins to 100, a bottle of dish soap and of cleaning liquid from
  L31; takeaway containers and bags (≥ 10) from L71. A fresh save is only
  stamped. The Pre-Service Check welcomes the player ("Welcome to your
  restaurant") until a service starts. Saves of every era load through the
  real `SaveManager.load`; the release build never migrates. Browser:
  `tools/e2e/restaurantmigration.mjs` (seeds an unstamped save; the other
  restaurant e2e tests seed `MOVED_IN_BUSINESS` so they get no crate).
- `restaurant-campaign-sim-qa` — phase N: the whole campaign, L1 → 250,
  through the real restaurant functions (the Pre-Service Check, buying,
  the pantry before L10, supplier credit from L10 (the sim shows no ads),
  free hiring, the wash-up, every order's stock + supplies +
  settlement, menu guests, completion, closing; every change through a
  mirror of `App.persist`) for three players — diligent, broke ($0 before
  every level) and an old save moving in at L120 — with invariants after
  every level: it could start, credits ≥ 0, opening cash + ledger = cash,
  no negative stock, fridge within capacity. Prints each player's money
  flows. Report: `docs/RESTAURANT_QA_REPORT.md`. Browser:
  `tools/e2e/restaurantwidths.mjs` (every restaurant screen at 320–768 px:
  no sideways scroll, buttons ≥ 48 px).
- `restaurant-economy-pass-qa` — the economy pass (restaurant build only):
  P0 (`restaurant/restaurantEconomy.ts`) — a campaign order pays recipe
  earnings + quality bonus, its food being the real stock bought in the
  Market (no built-in food cost; boosts to the quality bonus kept; the
  release settlement unchanged); measured with the full simulation
  (`scripts/restaurantCampaignSim.mts`), a completionist owns everything at
  L250 with $174,950 after the realistic portions of 2026-10-08 ($168,352
  before them; floor ≥ $150k, preferred $160k–$175k; $121,268 with the
  double charge);
  no soft-lock, cash = ledger. X: item effects on real stock (values
  unchanged): knife/board/helper savings and a dull knife's penalty scale
  the stock an order uses (`stockUseFor`; the Pre-Service Check plans
  exactly what the serve uses, a knife that dulls mid-service never
  blocks), the Campaign Supplier's ±10% sets Market ingredient prices
  (`supplierPriceFactor`, `restaurantQuote`; classic quote unchanged).
  Y: Premium supplier extras (developer 2026-10-06, PROVISIONAL —
  `SUPPLIER_EFFECTS`): its stock starts ageing 1 day later (recorded as
  bought a day on; age clamps at 0) and orders get +2 % of earnings as
  quality bonus; Local and Wholesale have none; the release purchase is
  unchanged.
- `restaurant-endless-qa` — the Endless Restaurant after L250
  (`restaurant/endlessDemand.ts`, `ENDLESS_DEMAND_RULES`): customers =
  min(demand: 8 × popularity × (1 + cookable dishes ÷ 8), a specialist
  dish only with its chef; capacity: chef + roles + specialists), only for a
  migrated restaurant save (classic Business demand unchanged); specialists
  paid at End Business Day. Five restaurants × 30 days from the L250
  completionist save through the real Business engine. Before the events
  (plain day): minimum $78/day, medium $135, full menu + thin staff $276,
  fully staffed $452, overstaffed −$262. The connected day (events, Today's
  Special's $50 once a day, stars; E2: $300–$600, E3: < $150): $132, $209,
  $344, $519, −$189; after the final economy pass (Today's Special 15 % of
  the day's revenue ≤ $50, from the new L250 save): $112, $208, $327, $518,
  −$187; with the realistic portions (2026-10-08: food ~10 % of the menu
  price instead of ~30 %) $151, $293, $436, $849, −$95, so the bands are
  now E2 $600–$900 and E3 minimal < $200, overstaffed < $0 (developer's
  call — see docs/HANDOFF.md); E7: events never lower customers, ≤ $50
  bonus and ≤ 3 stars a day. Cash = ledger, never < 0.
- `restaurant-backoffice-qa` — phase 7, one back office (restaurant
  build; `restaurant/restaurantBackOffice.ts`): the ingredient supplier
  (`selectedSupplierId`, Local / Wholesale / Premium) is chosen on
  Restaurant → Suppliers above the contracts, each card priced by the
  Market's own quote, free (no money, no ledger); the Market has no supplier
  tab there and its Ingredients names the supplier with "Change supplier →";
  Equipment shows restaurant development (kitchen tiers: current, built
  x / 5, next) read-only above the fridge, linking to Kitchen Upgrade; Staff
  is one screen in two teams — Kitchen Team (the one-time helpers) then
  Restaurant Team (waged roles + specialist chefs); the back office is
  titled "Restaurant". The
  release build keeps the Campaign Supplier tab and the "Business" title.
  Browser: `tools/e2e/restaurantbackoffice.mjs` (restaurant test build).
- `restaurant-endgame-qa` — the Endless Restaurant's events, standing and
  stars, CONNECTED (2026-10-06; restaurant build, Endless days only):
  `restaurant/restaurantEvents.ts` (Dinner Rush 20 % ×1.3 demand, Large
  Group 15 % +6, Today's Special every day — `RESTAURANT_EVENT_RULES`,
  provisional; deterministic per Business Day) applies only when
  `endlessEventsActive` (a unified-restaurant save past L250):
  `businessCustomersToday` = `demandWithEvents` (never below the plain
  demand, capped by capacity); the featured dish is weighted into the day's
  order pool (`featuredPool` / `endlessFeaturedFor`; 25 % weight, ~17 % of
  orders after the generator's variety rule); serving it is noted
  (`withTodaysSpecialServed`, optional `business.todaysSpecialServedDay`)
  and End Business Day pays 15 % of the day's restaurant revenue capped at
  the EXISTING $50 through the daily claim (`App.payTodaysSpecial`,
  `todaysSpecialBonus`: `hasClaimedToday` → `claimDaily`, one "daily-reward"
  entry, never twice a calendar day).
  Shown by `kc/business/EndlessDayEvents.tsx` on Restaurant → Overview and
  Service only (never during cutting). `restaurant/restaurantStanding.ts`:
  rank = café rank, stage = restaurant stage, Restaurant Complete at L250 →
  Endless, nothing reset — Restaurant Progress' "Restaurant standing" card
  (restaurant build; locked line "Complete all 250 campaign levels to unlock
  Endless Restaurant."). Endless stars 0–3 a day, status only, never money:
  PROFITABLE (the day's profit incl. specialist wages > 0), BUSY (no guest
  turned away: the day's DEMAND before the team's capacity —
  `businessCustomersToday().demand`, read before the day closes — served;
  final economy pass), CLEAN (the day's inspection not FAIL, with orders). Awarded by `App.advanceBusinessDay`
  (`recordEndlessDayStars`), shown on the day summary; lifetime
  `{total, days, bestDay}` in the optional `business.endlessStars` (absent
  = 0; never rolled off), the day's stars on its history record (optional
  `stars`). Browser: `tools/e2e/restaurantendless.mjs` (restaurant test
  build, 320–430 px).
- `restaurant-fridge-pressure-qa` — the fridge study (read-only, over the
  real simulations): the completionist and a diligent player through the
  campaign (L11/31/51/71/91/121/161/181/250) and two Endless restaurants;
  invariants only (no soft-lock, never over capacity but Grandma's goods).
  Findings and the decision in `docs/RESTAURANT_FRIDGE_PRESSURE.md`.
- `restaurant-final-economy-qa` — the FINAL ECONOMY PASS (2026-10-06,
  restaurant saves only — stamped by the restaurant migration; the release
  economy is untouched; `docs/ECONOMY_FINAL.md`): T the completionist (every
  item, all 250 levels, no Endless) ends L250 ≥ $150k — $174,950 Local,
  $175,173 Wholesale, $178,025 Premium with the realistic portions, ¼-lb
  buying and bulky items sold whole (2026-10-08; before: $168,348 /
  $169,027 / $171,582); T2 ≥ $160k with NO upper limit (developer
  2026-10-08: only the floor matters); saver $314,400 ($307,353); S no soft-lock, cash = ledger,
  never < 0, a prudent completionist (keeps $500 after every purchase,
  the next service's needs included) never needs Grandma; V every
  investment returns quality bonus; V3 whole-day stocking outgrows the
  Basic fridge by L250 (peak L91 28.7, L250 47.4 of 140 — bulky produce sold
  whole keeps the fridge in play; developer 2026-10-08, no capacity cuts);
  R the rules (`restaurant/restaurantInvestments.ts`
  `RESTAURANT_INVESTMENT_RULES`: kitchen tiers $16k/$20k/$21k/$24k/$29k =
  $110k with +1.5/3/4/5/7 % restaurant quality on campaign order earnings
  and +1/+1/+2 menu-guest seats from the Café/Flourishing/Grand; equipment
  quality ≤ 5 % by ownership — Blacksmith mastery 2 %, knife roll 1 %, board
  set 1 %, Prep/Kitchen Assistant 0.5 % each; `restaurantQualityBonusPct` =
  supplier + kitchen + equipment on the settlement's quality bonus only;
  `menuGuests.GUEST_CAPACITY_RULES`: guests = min(schedule + seats, chef 2 +
  1 per cook/server/Head Chef/specialist), staff requirements still read the
  schedule; Emergency Service retired 2026-10-10 (a covered service earns
  its full pay; an old save's `levelProgress.emergency` is ignored and
  dropped on completion); whole-day stocking (`preServiceCheck.dayStockFor`, the
  check's "Stock the whole day" card, Restock → the Market at the day's
  quantity); Today's Special 15 % ≤ $50; BUSY = demand); X release saves pay
  the catalog prices; W wiring; O old saves. Simulations:
  `scripts/economy-final-sim.mts` (seven players, checkpoint tables),
  `economy-final-candidates.mts` (the sweep), `economy-final-endless.mts`.
  Browser: `tools/e2e/restauranteconomy.mjs` (restaurant test build,
  320–430 px).
- `restaurant-measures-qa` — the developer's brief of 2026-10-08
  (restaurant build): M realistic portions (`business/ingredientMeasures.ts`
  — every one of the 57 ingredients has `pieceLb` (a tomato 0.3 lb: more
  than 3 to the lb) and a plate `serving`; `recipeRequirements` = one
  serving per PHYSICAL item prepared, `EconomySettlement.ingredientInstancesFor`,
  the cutting scene's chain rule; menu prices unchanged); U units
  (`business/measure.ts`: lb ↔ kg, "loaf"/"bunch", "0.6 lb", "≈ 3 tomatoes",
  the Market's smallest step — ¼ lb / ¼ kg for weighed goods
  (`marketStep`, `stepMarketQuantity` ¼ → 1 → 5; `purchaseIngredient`'s
  optional `step`, classic stays whole units), whole pieces for loaves and
  bunches, and BULKY PRODUCE SOLD WHOLE (`soldWhole`: an item of ≥ 1 lb —
  watermelon, pumpkin, pineapple, cabbage, cauliflower, coconut, lettuce,
  eggplant — one item of `pieceLb` per Market unit in lb or kg); K kilograms (Settings → Weights,
  the optional `settings.measure`, absent = lb, restaurant build only: the
  Market sells whole kg at the per-lb price × 2.20462, 1 kg = 2.205 lb of
  stock, 1.5 kg and a loaf by the kg refused; the Pre-Service Check's
  Restock counts kg; every screen shows the chosen measure through
  `setDisplayMeasure`, which App sets each render); Q Quick Restock
  (`restaurant/quickRestock.ts`: in the Pre-Service Check's "Missing" box,
  the check's Restock amount at the Market's own price for it +
  `RUSH_RESTOCK_FEE` 25 %, so always dearer than the Market (audit fix), the
  extra shown as a warning, all-or-nothing on money and fridge, one
  "inventory-purchase" entry per ingredient via `persistIngredientPurchases`);
  P the Market plan (`restaurant/marketPlan.ts`, `kc/MarketPlanPanel.tsx` at
  the top of Market → Ingredients: Today / 2 days / 3 days of services —
  today's still to come, then the day schedule; after L250 the Endless menu
  demand — tickets after paid orders + menu guests via `orderRequirements`,
  fridge stock first while fresh, nothing planned to spoil, today first,
  never more than the fridge's free space ("no room" for the rest); a Buy
  per line and "Buy all" (`App.purchaseIngredients`, one entry per line));
  A the audit fixes of 2026-10-08: the level's pay on the Kitchen card and
  Order Board (`restaurant/levelPayPreview.ts`: owed orders at `recipePay` +
  completion — "about +$363"), Order Board hints only on the level to play,
  the rank card one line at 320 px, supply restock "1 pack of 12"
  (`packsText`), "🛒 Buy everything in the Market →" (`openMarketPlan`: the
  Market's plan on Today with a hint), optional guest / whole-day sections
  folded, Grandma's first-shopping-trip guide until the first ingredient is
  bought (`restaurant/firstRestock.ts`, derived), the Restaurant Overview
  before L250 = the campaign day (`CampaignDayCard`; no Business Day,
  popularity forecast or "end the day"), Progress without Business
  popularity before L250 and "Kitchen upgrade" vs rank, Settings → Reduced
  motion (`settings.reducedMotion`, `.kc-reduced-motion` on <html>), a
  shorter Market banner on Ingredients with Plan ahead first;
  D the deep check of 2026-10-09: the Market plan puts the NEXT service's
  own orders first (`forNextService`; its fridge room is planned first and
  "Buy all" buys it first, so a tight wallet never spends on later services
  or optional guests instead), today's "no room" lines are told apart
  (`noRoomToday`: "make room or upgrade", not "after today's service");
  Quick Restock dates its stock like a Market purchase (Premium +1 day);
  the bulk tier is chosen by the STOCK bought (`ingredientBulkDiscount`:
  12 kg = 26.5 lb → 3 %, a whole melon counts by its weight; the presets show
  the same tier), so the lb/kg setting never changes the price per pound;
  the shortage cap reads in lb/kg ("Limited to 4.54 kg today"); Reduced
  motion (system or Settings) also calms panel entrances, the looping glows
  and the dust/steam (`.kc-ambient`);
  W wiring, plus the Kitchen's restaurant rank ("Restaurant rank · n/13",
  the café rank, next rank) and Prepare (sage) vs Replay (ghost). Browser:
  `tools/e2e/restaurantmeasures.mjs` (restaurant test build, 320–430 px).
- `restaurant-first-levels-qa` — the FIRST LEVELS, pass 1 (developer
  2026-10-09; `restaurant/firstLevels.ts`, restaurant build, presentation
  only): T the bottom-bar sections open at `TAB_OPENS_AT` (Inventory 3,
  Market 7, Progress 10, Restaurant 11; "opens at" = the highest unlocked
  level, as knives/boards read it; `NavLevelContext` from ScreensRouter feeds
  `BottomNav`); G Grandma's 15 Level Complete lines (`GRANDMA_LINES`,
  verbatim); D before L21 (`dayCeremonyAt` = fridge-freshness live) App's
  `quietDayEnd` runs the same `closeDay` at completion / next start (only the
  day turns; "☀️ Day N begins" on Level Complete) and a new day opens with no
  card (`servicePlanNeedsSheet` ignores `opening`, ServiceCheckLayer hides
  it); M Level 10's milestone (story bit 1) is `MilestoneBanner grand` with
  `firstPurchaseRows()` (catalog knives/boards at L10 + "your first menu at
  Level 11"), tap to dismiss; E Levels 1–15 rewards/order and the L10 knife
  and board prices unchanged; W wiring (Kitchen places + rank card wait for
  their level, the Market before L10 = Knives + Cutting Boards only,
  `FIRST_PURCHASE_LEVEL`). Browser: `tools/e2e/restaurantfirstlevels.mjs`.
  (restaurant-first-levels-qa) First-levels additions (2026-10-09): L `lockedScreenHint` / `App.go` refuse
  every screen of a closed section (shop-_, inventory-_, business-*, rack);
  `GRANDMA_TIPS` (Kitchen card, Levels 1–15, button only to an open section);
  `isTabNew` (NEW for a section's first two levels); W5 wiring. P Grandma's
  pointer (developer 2026-10-10, "a hand points towards the Market and says
  this is the Market"): `sectionToPoint(reached, business.sectionsSeen)` =
  the earliest section that is NEW and not seen; on the Kitchen only, with
  nothing else on screen (App's `navGuide` → `NavGuideContext` →
  `BottomNav`): the screen above the bar dims, Grandma's card
  (`SECTION_POINTER` title + line, Later / Show me →) and a bouncing 👇
  over the tab (`.kc-point-hand`, still under reduced motion); opening the
  section (any link, through `App.go`) or Later records it once in
  `business.sectionsSeen` (optional field; no money/stock). Since
  2026-10-10 every open section not seen yet, through Level 15
  (`POINTER_THROUGH_LEVEL`; was: only while NEW), one at a time; the hand
  is `common/PointerHand.tsx` (inline-SVG white glove tapping, with a
  ripple — `.kc-tap-hand`/`.kc-tap-ripple`), tilted so the tab's name
  shows; the Restaurant card reads "🍽️ Your Restaurant Business". Browser:
  `restaurantfirstlevels.mjs` 8a/8b/8c.
- MilestoneBanner (every Level Complete / milestone card): ✕ (48 px),
  auto-close (default 2.0 s; Level Complete with earnings 2.6 s, with
  Grandma's line 3.0 s, the Level 10 card 5 s); since 2026-10-10 a tap /
  click outside the card or any key closes it (after
  `OUTSIDE_TAP_GRACE_MS` 350 ms; the tap still goes through), and so does
  moving to another page (`page={screen}`). e2e `restaurantsupplies` 3d,
  `restaurantguests` 4c.
- `restaurant-tableware-qa` — TABLEWARE BY DISH (supplies plan Phase B,
  developer 2026-10-10). `serviceSupplies.coverPiecesFor(recipe, level,
cover)`: soups/curries a soup bowl + spoon; fruit a dessert plate + fork
  (cups a teaspoon); bread a side plate + knife; salads plate + fork; the
  rest plate, fork, knife (a steak knife for steak from L106); shared
  boards an extra side plate; every guest a water glass; from L121 a seeded
  25 % a highball glass (the bar), from L161 coffee/tea (cup & saucer) with
  every dessert and a seeded 30 %; messy dishes 2 napkins. All 17
  front-of-house items are used. Tables (`tablesFor`: 2 guests a table, max
  6, orders + menu guests): menu stand, 2 salt & pepper shakers, napkin
  holder from L31, water jug from L46 — durable, blocking. State
  `restaurantSupplies.dirty` per piece (an older save's `washing` =
  plates/forks/knives), `washedTotal`, `brokenTotal`; `washUp` washes every
  piece, soap = max(5 %, 0.25 % a piece) (`soapForPieces`), and breaks a
  seeded ~1 in 60 plates/glasses and 1 in 120 cutlery (they leave the
  stock; Level Complete says "🍽️ … broke in the wash-up"). The check:
  the orders' pieces block; the menu guests' pieces are optional rows
  (`guest`, never blocking or opening the sheet); `takeOrderSupplies(save,
service, {recipe, levelNumber, index})`; the guest gate
  `cleanSettingFor` (cover 100 + guests served). Inventory's "For service"
  explains it. The migration crate tops up a moving save's tableware by
  dish. Browser: `tools/e2e/restaurantsupplies.mjs`.
- `restaurant-deliveries-qa` — STANDING ORDERS & DELIVERIES (a real
  restaurant's day, plan F3, developer 2026-10-11; answer: standing orders +
  the Market). `restaurant/deliveries.ts`, state `business.deliveries`
  (clamped by `deliveriesOf`). From L21 two standing orders, switched on in
  Restaurant → Suppliers (`StandingOrdersCard`): FRESH (protein, herbs,
  dairy, bakery, fruit, vegetables) on every even restaurant day, for the
  next 2 days; WEEKLY (slow goods for 7 days + a week of cleaning supplies
  and a case of dish soap / cleaning liquid when a week's worth isn't in)
  on each week's first day. The order is worked out at closing from the
  Market plan (`marketPlanFor` — usable stock only, fridge room) and arrives
  with the morning: `afterNight` (Closing Time's close, the sim) places
  "day-kind" once and delivers each pending id once (`delivered` guard —
  a reload or a second tap changes nothing). Each line is an ordinary
  Market purchase (App.buyOn's price: bulk tier, supplier, freshness,
  lb/kg; supplies via `purchaseSupply`) with one ledger entry; a line the
  wallet or fridge can't take is skipped and listed. Closing Time shows
  tonight's order (`TonightsOrder`), the opening card what arrived
  (`MorningDeliveries`). The Market stays for instant buys; Inventory stays
  read-only. The sim's diligent player runs both orders (its prudent one
  keeps its $500 reserve: `afterNight(…, keep)`). Completionist $185,318.
  Browser: `tools/e2e/restaurantdeliveries.mjs`.
- `restaurant-half-wages-qa` — ECONOMY F2 + F3 (developer 2026-10-12): from
  L41 until full operation each hired waged role is paid half its daily wage
  at closing (`staffRequirements.payHalfWages`, one `business-staff-salary`
  entry per role; skipped that day when the wallet can't cover it, staff
  stay); +1 menu guest per service from L51 (4 / 5 / 6 at 51 / 121 / 201).
  Completionist $185,172 → $187,057; the Staff screen says "half pay".
  150-level numbers (re-baselined 2026-10-17): half wages from L29 (the
  Prep Cook; `HALF_WAGES_FROM` had stayed at the raw 41) to L55, full
  operation L56; menu guests 1 / 2 / 4 / 5 / 6 from L5 (L11 until 2026-10-25) / 16 / 35 / 76 / 117. The Staff screen's "½ pay from Lv … · full pay from Lv …" reads the
  constants (it said Lv 41 / 91).
  With it, the tables' pieces (`serviceSuppliesCheck`): only the orders' own
  tables block START; the extra tables the menu guests need are a
  non-blocking "for menu guests" warning (menu guests are optional) — so an
  existing L51+ save never gets stuck on the extra guest's table
  (`restaurant-tableware-qa` T1, e2e `restaurantmigration` 4).
- `restaurant-par-audit-qa` — PAR AUDIT & DEEP CLEANS (a real restaurant's
  day, plan F4, developer 2026-10-11; answer: the "month" is 14 days).
  `restaurant/parAudit.ts`: from L31, every `AUDIT_EVERY` = 14 restaurant
  days (Day 14, 28 …) the opening card (`ParAuditCard`) counts the
  tableware against its par — ceil(2.5 × seats) of each place-setting piece
  (and glasses, and any other piece the menu has made part of the kit),
  the table accessories per table — and the kitchen tools against the
  menu's own tool check (`toolsCheck`). Counted from what is OWNED (broken
  pieces have already left the stock). What's short is listed with Buy →
  that exact Market line (packs preset); read-only, no save writes, no
  money. Deep cleans (`cleanliness.ts`, rule field `deep`): EXTRA closing
  tasks only on their days — `deep-kitchen` (descale the dish machine,
  boil out the fryer) and `deep-restroom` (tiles and grout) on the week's
  last day (every `DEEP_CLEAN_EVERY` = 7), `deep-dining` (walk-in shelves,
  upholstery) on the audit day — never replacing a daily chore. Their own
  task kinds, so the day's `day:phase:services` key adds them once and
  `cleanTask` uses their (bigger) supplies once; the Cleaner does them in
  their areas; left undone they stay open like any closing chore. The
  Kitchen day strip marks "📋 Par audit" and "🧽 Deep clean tonight".
  Completionist $185,172 (the deep cleans' supplies; was $185,318).
  Browser: `tools/e2e/restaurantparaudit.mjs`.
- `restaurant-shift-chores-qa` — SHIFT CHORES (a real restaurant's day,
  plan F2, developer 2026-10-11). From L21 each phase brings its chores as
  Cleanliness tasks (`TASK_RULES` entries with `phase`, `fromLevel`,
  `staff`): opening — set up the stations (sanitizer), the morning restroom
  check, lay the tables (L31+); the lull after each service that isn't the
  day's last — fresh sanitizer bucket, sweep the line, refresh the restroom;
  closing after the last — degrease the hot equipment, mop all the floors,
  disinfect the restroom, top up the condiments and polish the cutlery
  (L31+). `choresAfterService` (App.completeCampaignLevel, the sim) and
  `choresAfterClose` (Closing Time's close, the quiet close, the sim) add a
  batch ONCE per key "day:phase:services" (`cleanliness.choreKeys`) — a
  reload or a repeated opening never adds it again. Each chore uses its
  supplies once (`cleanTask`); no "Do all" button (removed, developer
  2026-10-17; the `phase-all` action stays for tests and the sim).
  The team does its own (`cleanerRound`): the Cleaner the cleaning in their
  areas, the Server (dining-room chores), the Prep Cook (stations, sanitizer
  bucket). The Pre-Service Check opens for the opening / lull chores
  (`plan.chores`, `ShiftChecklist`), Closing Time lists closing's; a chore
  still open when the next service starts breaks spotless (the existing
  snapshot). Never blocks; no money. Browser: `tools/e2e/restaurantshift.mjs`.
- `restaurant-day-clock-qa` — THE DAY CLOCK (developer 2026-10-11: a real
  restaurant's day). `restaurant/dayClock.ts` (read-only, from
  `restaurantDay` + `servicesForDayAt`): the phase — opening (the day not
  open yet), lull (between services), closing (last service done) — the
  next service (k/n), the weekday (Day 1 = Monday, 7-day weeks) and the
  light: the next service's time of day (Breakfast dawn, Brunch morning,
  Lunch midday, Afternoon Tea afternoon, Dinner evening, Late Supper late),
  night at closing. The Kitchen (restaurant build) shows the day strip
  ("Day 12 · Fri · ☀️ Lunch next (2/3)", `data-testid="day-strip"`) above
  Today's Order and an opacity-only light tint over the kitchen art
  (`data-day-light`); Closing Time has a night sky. Browser:
  `tools/e2e/restaurantdayclock.mjs`.
- `restaurant-cleanliness-qa` — CLEANLINESS & MAINTENANCE (developer
  2026-10-10; restaurant build). Restaurant → 🧹 Cleanliness tab
  (`business-cleanliness`, `BusinessCleanliness.tsx`). Cleaning starts with
  Level 3's service, Day 2 (`CLEANING_FROM_LEVEL` = 3 in `config/cleaningStart.ts`, developer 2026-11-01; was 5, 10, 21): tasks, the cupboard, the spotless streak; the tab shows in the
  Restaurant section, open from Level 5 (11 until 2026-10-25). Kitchen / Dining Area / Restroom
  cards (meter, spots with ✓/!, View details → each task's Clean button and
  "Buy …" for what it lacks), Today's cleanliness (Ready for service /
  Clean everything I can), Cleaning staff (the existing Cleaner — On duty,
  area chips, wage from the catalog, Hire/Manage → Staff), Recent history
  (spotless streak → +1 %, inspection), the supplies strip (uses left, low,
  - → the exact Market line) and tools; a 4-step intro once.
    Screen order (developer 2026-10-17, "any mock or any section repeated —
    sort it"): Today's cleanliness first (a chip per area → that area's
    tasks, and Clean everything), the three area cards, the Wash-up (pieces
    in the sink, washed and broken from `serviceSupplies`, and the sink game —
    see "The sink" below), Cleaning staff,
    supplies, Recent history. Removed as mocks: "Practice room cleaning"
    (preview-only rooms), "Customer dishwashing" and "Chef's tools wash-up"
    (a scrubbing mini-game on a fixed list that never touched the save).
    `DishwashingPrototype.tsx` and its sink art were removed on 2026-10-17
    (the wash-up ran by itself after each service, so the scrub game had
    nothing real to wash); the developer brought dishwashing back on
    2026-10-23 as the real sink game (below). Browser: `tools/e2e/restaurantcleanliness.mjs`
    (8 checks; it now opens the tab through the map's Manager / Office and
    uses the 150-level numbering).
    **The sink** (developer 2026-10-23, "add the dish washing back and
    integrate it properly"; the developer chose "sink after service"):
    - A service's dishes WAIT in the sink (`restaurantSupplies.dirty`):
      App and the sim no longer wash right after a service.
    - By hand: the sink game `restaurant/WashUpSink.tsx` (the prototype's
      sink art, `public/dishwashing/premium-sink.webp`, and scrubbing, fed
      the real `sinkLines`), one kind at a time ("Dinner plates ×4"). Each
      kind scrubbed clean is the cleanliness action `{ kind: "wash", ids }`
      → `handWash`: dish soap by the piece (`soapPerPiece`, no machine
      minimum), nothing breaks, no money, no ledger; saved per kind, so
      closing half-way keeps it. No soap → the sink says so at once and
      offers 🛒 Dish soap (Market → that line).
    - Not washed: the automatic `washUp` at the next service's START washes
      what's left (one wash-up's soap, the seeded chance a piece breaks) —
      never needed to progress, no soft-lock.
    - Spotless (`serviceReport`): pieces still dirty when a service STARTED
      (`cleanliness.lastStart.dirty`, no soap for the START wash-up) spoil
      it; the service's own dishes in the sink at close don't.
    - Realistic dirt and the satisfying feel (developer 2026-10-23: "consider
      the cleaning an important feature … make the dirt in the utensils more
      realistic"): `restaurant/dishDirt.ts` is the pure dirt model — each
      piece collects its own kinds (plate: sauce, baked-on crust, grease
      streak, crumbs, smear; bowl: tide-mark ring; glass: water spots and lip
      marks; jug: scale; shakers: grime…), 3–6 stains seeded by
      `dishSeed(washedTotal, id)` (fresh dirt every wash, all on the piece),
      painted with the rooms' `paintStain` and scrubbed with the rooms' feel
      engine (`cleaningDirt` wear and toughness, `CleaningFx` suds and
      sparkles, wet scrub sound, sparkle steps, combo, a buzz). A piece is
      clean at 90%: the last specks cascade off, a shine sweep and a squeak,
      a cheer ("Squeaky clean!"), it slides onto the drying rack and the next
      slides in; the last one plays the spotless chime and a summary (best
      combo, seconds). Big pieces come first (`DISH_ORDER`); thin cutlery is
      zoomed in (`DISH_ZOOM`) so its dirt shows. Reduced motion is honoured.
    - Where: Restaurant → Cleanliness's **Dishwashing card** (right under
      today's status, before the areas; the sink picture, a count and meter,
      a chip per kind, soap · washed · broken behind ⓘ, "🧽 Wash N dishes",
      🛒 Soap with none; shown from dine-in, L31); `SinkWash` rows
      ("🫧 N in the sink · 🧽 Wash ›") on the Pre-Service Check (with the opening chores) and Closing
      Time; Level Complete adds "🫧 N in the sink · 🧽 wash by hand, nothing
      breaks" (`sinkNoticeLines`).
    - Every piece, slowly (developer 2026-11-07): the sink holds one entry per piece the orders used
      (tableware per guest by their dish; NEW pots, pans, sheet pans and utensils per cooked order via
      `restaurant/kitchenDirt.ts`, read from the Pre-Service Check's `TOOL_RULES`; the table's shakers and
      jug). `WashUpSink` washes each on its own: scrub (`DISH_TOUGH` 1.8, `DISH_SCRUB_RATE` 0.12), then rinse
      the suds (`DISH_RINSE_*`), then rack; each is one `{ kind: "wash", ids, each: 1 }`. Starts at the
      dine-in stage. HANDOFF has the details; QA `dish-washing-qa` N.
    - Economy: the sim's player never washes by hand, so its numbers barely
      move (completionist Local $132,088 → $132,066: soap and breakage one
      service later); hand washing only saves the odd broken piece.
      QA `dish-washing-qa`; browser `dishwashing.mjs`.
      A Cleaner for today (developer 2026-10-17, in place of "Clean everything
      I can"): with no Cleaner hired, the status card offers "Today · $X" (the
      Cleaner's day wage, `dayCleanerPrice` = the catalog salary; all-or-nothing
      `debitWallet`, ONE `staff-purchase` (Staff Hire) ledger entry "Cleaner ·
      one day" — End Business Day stays the one payroll site) or "🎬 Free with an ad" (rewarded placement `day_cleaner`, granted
      only on `rewarded`, no money, no ledger). `hireDayCleaner` stores the day
      in `cleanliness.dayCleanerDay` and runs the Cleaner's round at once;
      `cleanerOnDuty` (hired, or `dayCleanerToday`) drives the round after each
      service, the restroom job on the map, the map's Cleaner and tonight's
      inspection (`businessInspection` reads the day inline). Spills, and tasks
      short of supplies, stay the player's. Once a day; not with a Cleaner
      hired; the next day they're gone. QA `restaurant-cleanliness-qa` D1–D7;
      e2e `restaurantcleanliness.mjs` 4 (paid) and 9 (ad).
      Mechanics (`restaurant/cleanliness.ts`, state `business.cleanliness`,
      clamped by `cleanlinessOf`): no clock — each first completion adds the
      service's tasks after the report (`tasksAfterService`: equipment, bins,
      grease for fry/sauté/grill dishes; dining floor, tables from dine-in,
      seeded spills from messy dishes ~35 %; toilet, restroom floor, hand-soap
      refill every 6 customers, paper every 8; one task per kind with a count ≤
      9), then the Cleaner's round (`cleanerRound`: routine tasks of the
      assigned areas, never spills; no new wage). `cleanTask` uses each
      supply once from an opened unit (`USES_PER_UNIT`: floor cleaner 30,
      sanitizer 20, hand soap 17, cloth 25; cleaning lifetime "used"), tools
      must be owned; missing → stays open, names the need. Spotless
      (`hygiene.isSpotless`): also no task open when the service started
      (`snapshotServiceStart` in App.beginLevel) — hygiene is recorded from
      L21 (soap / cleaning liquid count from L31); the streak and +1 % rule
      unchanged. The inspector (L91+) warns "N cleaning tasks left undone"
      without a Cleaner (existing fines). Grandma's cleaning cupboard once at
      L10 (`giveGrandmasCupboard`, cost 0, no ledger; older saves on their next
      level). Catalog: section `cleaning` (restaurant only —
      `RESTAURANT_SUPPLY_SECTION_ORDER`; the classic order keeps 3): floor
      cleaner, sanitizer, hand soap, toilet paper, hand towels, cloths, bin
      liners (consumables, `supply-packaging-purchase`) and mop & bucket,
      broom & dustpan, toilet brush (durable). Never blocks START; no money
      moves except Market purchases. Pre-Service Check: a non-blocking
      "🧹 N cleaning tasks left" row; Level Complete: the Cleaner's line and
      what's waiting. Browser: `tools/e2e/restaurantcleanliness.mjs`.
- `cleaning-dirt-qa` — THE CLEANING MINI-GAME (developer 2026-10-21/22: "make it
  proper and satisfying, proper cleaning tools"). Tapping Clean on an interactive
  task (`INTERACTIVE_CLEANING_TASKS`, `BusinessCleanliness.tsx`) opens
  `AreaCleaningPrototype.tsx` on the room's art for the kitchen tier. Pure, seeded
  dirt (`restaurant/cleaningDirt.ts`): real stain kinds (sauce, smear, coffee ring,
  crust, grease streaks, crumbs, scuffs, footprints, puddle, limescale, water spots,
  grime) placed only on the tier's surfaces (`KITCHEN_GEO` line / islands / floor,
  `DINING_TABLES` tops and the floor between them, `RESTROOM_GEO` bowls / sinks /
  mirror / floor, measured from `public/cleanliness/interactive/`). Each stain has a
  tool (`toolForTask`; Disinfect: Squeegee on the mirror, Sponge on the sinks) and a
  toughness (`TOUGHNESS`: a crumb goes in one firm stroke, grease needs three).
  Fresh dirt every clean (developer 2026-10-22, "don't put the dirt in the same
  position and intensity"): `makeStains(…, variant)` with `cleaningVariant(cleaned,
since, task)` from the save (new after each clean, steady while the task waits; no
  save field) moves the stains, varies their number ±20 % and gives each a
  `strength` (paint 70–100 %, toughness ×0.75–1.25). The dining floor's dirt goes on
  the open walkways (`DINING_WALK`, off every rug `diningRug`), where it shows.
  Painting `cleaning/dirtArt.ts`, particles `cleaning/cleaningFx.ts` (none under
  Reduced Motion), sounds `AudioManager.playScrub / playSparkle / playSpotless`
  (Sound setting). Tools: `cleaning/toolLook.ts` names + emoji (🧽 🧹),
  `cleaning/CleaningToolIcon.tsx` draws the spray bottle & cloth, string mop, grill
  scraper, toilet brush and squeegee (🧴 is a lotion bottle, 🪣 a bucket). Feel: a guide ring on a stain (again after 3.5 s idle), the wrong tool
  says "Use the X here" and lights the right button, streak chip, 25/50/75 % cheers,
  "🫧 N stains left"; at `CLEAN_THRESHOLD` 0.9 the rest wipes away, then "Spotless!"
  (time, best streak) and Done → `onComplete` (the task's existing clean: supplies
  once, no money, no ledger, no save field). Layout: header, the room
  (contain-fit 540×960), tools and progress below. QA D/V/B/Z/T/K/S/A/R; browser
  `tools/e2e/cleaningfeel.mjs` (10 checks, incl. Reduced Motion, 320×568 and fresh dirt).
- `restaurant-service-report-qa` — THE RESTAURANT'S NUMBERS (supplies plan
  Phase D, developer 2026-10-10: "they should feel proud"). The supplies
  keep running totals (`restaurantSupplies.coversTotal / takeawayTotal /
packedTotal`, with `washedTotal / brokenTotal`); after each first
  completion's wash-up App calls `serviceReport.closeServiceReport(save,
level, noSoap)`: the report is the difference since the last one
  (`business.restaurantRecord.at`), plus hygiene from dine-in (L31): soap
  at the wash-up, nothing left dirty, cleaning liquid not empty =
  SPOTLESS. Spotless services build a streak (`streak`, `bestStreak`,
  `spotless`); a lapse resets it. Level Complete: "🍽️ N guests served ·
  🥡 N takeaway (N pieces packed) · 🧼 N washed" and "✨ Spotless service ·
  N in a row" or "🧽 Not spotless: …". A streak of 3
  (`SPOTLESS_QUALITY_STREAK`) adds 1 % (`SPOTLESS_QUALITY_PCT`) to the
  restaurant's quality share (`restaurantQualityBonusPct`). The inspector
  (`businessInspection` Kitchen Cleanliness, L91+ day ends) reads the last
  service's hygiene (`restaurant/hygiene.ts` `hygieneIssue`, no runtime
  imports): a lapse is a WARNING unless a Cleaner is on staff (a repeated
  warning is fined as before); Business Mode saves have no record and are
  unchanged. Restaurant Progress: "🏪 Your restaurant in numbers"
  (`data-testid="restaurant-numbers"`, read-only). No money, no ledger.
  The sim mirrors it (best streak in its log). Browser:
  `tools/e2e/restaurantreport.mjs`, `restaurantsupplies.mjs` 3c.
- `restaurant-takeaway-qa` — TAKEAWAY BY DISH + CLOSING SUPPLIES (supplies
  plan Phase C, developer 2026-10-10). Curries travel (developer
  2026-10-17, K1): `orderServiceFor(level, index, recipe)` makes a curry
  (a thali-tray dish) a takeaway at `curryTakeawayShare` (60%) instead of
  `takeawayShare` (30%), on the same seeded roll; every other order is
  unchanged. `serviceSupplies.takeawayPiecesFor
(recipe, level)`: curries and combo / mezze plates (shared, "mezze",
  "trio", 4+ ingredients) a 3-compartment tray; pots, soups, bases, salsas
  a microwavable tub; fried food a burger clamshell; grilled / sautéed a
  foil tray; bread deli wrap; the rest a kraft box; heavy orders (pot,
  grill, shared) a carry bag, the rest a paper bag; extras a cutlery kit
  (not bread / skewers), a wet wipe (messy), a tamper label from L91.
  `dineInExtrasFor`: fried food and bread on a deli-sheet liner, grilled /
  sautéed meat and fish with a toothpick from L101. `takeOrderSupplies`
  with a cover takes exactly those (packaging lifetime "used"; none in
  stock = still served). The check: each takeaway dish's container and bag
  block ("· takeaway"), the extras and dine-in liners / toothpicks warn
  (without recipes the old generic container / bag rows). Closing
  (`closingSuppliesFor` / `closingSupplies`, called by `closeDay` after the
  wipe-down; shown on Closing Time, `data-closing-supply`): a tissue cube
  from L31 and a sheet of deli wrap per ingredient line left in the fridge
  from L21 (new chore "Wrap and label what's left in the fridge") — short =
  a warning, no money. All 17 packaging / hygiene items are used. The
  migration crate packs each takeaway dish's own container and bag (≥
  KIT_PACKAGING) and extras. Sim: the diligent player keeps tissues and
  wrap. Browser: `tools/e2e/restauranttakeaway.mjs`.
- `restaurant-tools-qa` — KITCHEN TOOLS (supplies plan Phase A, developer
  2026-10-10: "ask the player to buy some important tools when the game
  starts and the rest when necessary"). `restaurant/dishService.ts`
  (`dishServiceFor(recipe)`: kind + cooking oven / fry / pot / saute /
  grill, protein, cheese, skewer, shared, messy — derived, cached) and
  `restaurant/kitchenTools.ts`: `TOOL_RULES` gives all 18 culinary
  smallwares a job — peelers (peeled dishes), mixing bowls & measuring cups
  (salads, fruit, pots) from L10 (Grandma's old set, `giveGrandmasTools`,
  once at cost 0, `business.grandmasTools`); sheet pans + oven mitts (oven,
  L11); frying pans, tongs (fried / grilled), skimmers (fried) L16; stock
  pot + ladles (pots) L17; storage containers + thermometers (every
  service) L21; saucepans L32, whisks L33 (pots, salads); sauté pans +
  spatulas L36; graters (cheese, gratin) L44; kitchen scales (meat / fish)
  L101. Peelers and the three pans are per cook from L41 (`cooksOnLine`:
  chef + prep / line cooks + Head Chef + specialists, max 4). Needed for
  today's tickets AND the active menu (`serviceRecipes`). `toolsCheck` →
  the plan's `tools` (every missing tool blocks START; the sheet's top
  says "🍳 Today's dishes need: …", rows say why, Buy → the Market's
  Culinary card preselected with its packs — `openMarketSupplies(…,
packs)`); `toolsSoon` (5 levels ahead, "🔜 Coming up"); Level 10's
  `firstShoppingList` card (the tools L11–20 need; never blocks L10). Cover
  part `"tools"` (ad placement `service_tools`, or supplier credit). Grandma's
  L10 tip opens the Market; the L10 milestone card lists the tools. Browser:
  `tools/e2e/restauranttools.mjs`.
- `restaurant-service-cover-qa` — COVERING A SHORT SERVICE (developer
  2026-10-10: "don't use Grandma lending anywhere — use watch ad; don't
  miss any monetization opportunity"; with no ad a small loan).
  `restaurant/serviceCover.ts`: `coverFor(plan, part)` only from L10
  (`FIRST_PURCHASE_LEVEL`) and only when that part (`"stock"` /
  `"supplies"`) is short AND unaffordable (a player who can pay buys it);
  `coverWithAd` = exactly the missing goods at cost 0 (no money, no ledger,
  no penalty — the Rush Restock ad rule); `coverWithCredit` = the Market's
  whole units / packs at the Market price (real cost basis), owed.
  `restaurant/supplierCredit.ts`: optional `business.supplierCredit {owed,
taken, repaid}`; taking on credit moves no money (no entry);
  `repayFromEarnings(save, earned)` = min(owed, earned, wallet), one
  `"supplier-credit-repayment"` entry (an expense, "Supplier Credit
  Repaid"), run at a first completion from the level's orders + reward
  (Level Complete row "💳 Supplier credit repaid"). App
  `coverServiceWithAd(part)` (placements `service_stock` /
  `service_supplies`; granted only on `rewarded`; save re-read after the
  ad) and `coverServiceWithCredit(part)`; UI `CoverActions.tsx` (ad only
  when `rewardedAdsAvailable()`, credit when not or after a failed ad),
  the check's owed line, Restaurant → Suppliers "💳 Supplier credit" card.
  Before L10 the pantry stays (nothing can be bought). Grandma's spares and
  Emergency Service are gone. Browser: `tools/e2e/restaurantcover.mjs`
  (stubbed rewarded ads: declined → credit offered; rewarded → free; no
  ads → credit, repaid at Level Complete; 320 px).
- `restaurant-level-goals-qa` — LEVEL GOALS, first levels pass 3 (developer
  2026-10-09; `restaurant/levelGoals.ts` + the light `levelChecklist.ts`
  used by the lazy Preparation chunk; restaurant build, Levels 1–15,
  presentation only): G the goal from the dish's real steps (one step: what
  its cut is judged on — "Even slices"; several: "Clean, even cuts"; a dish
  of peel/smash only — L7, L9 — "Finish …", because the engine gives an
  all-peel/smash dish a fixed 90); S stars = the engine's own grade
  (`CutEvaluator.qualityFor`) on the save's existing
  `recipeProgress[recipe].best`: ★ Honest ≥70, ★★ Clean ≥85, ★★★ Masterful
  ≥95; no save field, no money, ungraded dishes none (the developer's
  decision supersedes Law 4 "no stars" for Levels 1–15); C the customer line
  = the recipe's authored `customerDialogue` (≤ 64 chars); K the checklist =
  the dish's real steps ticked by Preparation's active step (the scene's
  STEP_STARTED), ≤ 3 steps all shown, longer dishes "✓ n done · current ·
  next · +n more", none for one step; the chef's note is hidden while a
  checklist shows (room for the board at 320 px); I from Level 9 the Order
  Board row's "What's in this dish?" lists the dish's `orderRequirements`
  with the fridge's usable amount (a pool level lists its possible dishes),
  read-only; D Grandma's 15 Level Complete lines are Pass 1's (no new ones);
  Level Complete adds "⭐ Best prep: ★★☆ Clean". Browser:
  `tools/e2e/restaurantlevelgoals.mjs`.
- `restaurant-grandmas-fridge-qa` — GRANDMA'S FRIDGE, first levels pass 2
  (developer 2026-10-09; `restaurant/grandmasFridge.ts`, levels in
  `firstLevels.ts`: LEFTOVERS_AT 3, STOCK_USED_FROM 4, RUNNING_LOW_AT 12,
  TOP_UP_AT 13, PREVIEW_AT 14, `earlyStockAt` = 4–14): L the leftovers
  (`giveGrandmasLeftovers`, once, `business.grandmasFridge {atLevel, lines}`;
  Levels 4–12's first-play needs, a pool's bigger recipe, × (1 + full
  sharpness penalty), rounded up to 0.05; cost 0, no money/ledger; older
  saves only the levels left; clamped to the fridge's free room); C Levels
  4–14's own orders take exactly `orderRequirements`, once per serve
  (`consumeCampaignOrderStock(…, kind)`: "guest" uses none before L15);
  since 2026-10-09 (developer: "without these ingredients in stock I still
  can cut and serve it") a short fridge refuses the serve like L15+:
  `serviceStockCheck(…, { ownOrders: true })` applies from L4, the sheet
  opens and START waits; before the Market sells ingredients (L10,
  `FIRST_PURCHASE_LEVEL`) the check shows no Restock/prices and offers
  Grandma's pantry (`pantryForMissing(…, canBuy = false)`, free), from L10
  the normal Buy / Quick restock, and when unaffordable an ad or supplier
  credit; R/T/P
  `grandmasFridgeNoteFor` (low: L12–14 · top-up: L13–14, missing = need −
  usable ≥ 0, `marketUnitsCovering`, `restaurantQuote` · preview: L14–15 +
  spare stock), on the Pre-Service sheet (`servicePlanNeedsSheet`; the note
  itself never blocks START; "Buy" opens the Market at the exact step with the back
  pill); S only first plays of 12–14 with the leftovers; E rewards, a whole
  run moves no money, Pass 1 unlocks; I (review) the Inventory reads the
  restaurant's menu at its level (`inventoryMenuOf`; the selectors'
  optional `MenuInEffect`, default = the Business menu): none before L11,
  the real 4 dishes at L11; F (review) the L15 hand-over card
  (`isFirstStockService`, `ServicePlan.firstStockService`) with food in the
  fridge or nothing missing, never after a stock level is done. Browser:
  `tools/e2e/restaurantgrandmasfridge.mjs`.
- `restaurant-city-ranking-qa` — the CITY RANKING (developer 2026-10-09:
  "add some mock restaurants and implement a ranking — gradually progress to
  the top 1 restaurant after completing the campaign";
  `restaurant/cityRanking.ts`, restaurant build): 49 made-up rivals + the
  player = 50 restaurants; reputation = completed campaign levels × 40
  (+5 per Endless star after L250); each rival is passed by completing one
  level (`passedAtLevel`, a curve: early ones every 2–3 levels, later ones
  every ~6–7, never more than 8 without one), #2 at L249 and #1 exactly at
  L250. Derived from the save, nothing stored, no money. The Kitchen's
  top-left card shows "City ranking · #n of 50" + the next rival
  (`CityRankBadge`); Restaurant Progress leads with it (`kc/CityRanking.tsx`:
  `CityRankHero` + the `CityLeaderboard` guide — top 3, the rows around you,
  "Show all 50"; the café stage is the standing card's "Kitchen title"); a
  first completion that passes a rival adds "🏆 City ranking #48 → #47 ·
  Passed …" to the Level Complete banner (`rankChange`). The classic build
  keeps its café rank card. Browser: `tools/e2e/restaurantmeasures.mjs`
  1a/1b.
- `level-ux-qa` — the Level 1–10 UX pass (presentation only): Level
  Complete waits for a story banner (Level 10's milestone) and lists Order
  payout + Completion reward + Earned this level (`levels/levelEarnings.ts`,
  read from the ledger the serves wrote; null rather than a wrong total when
  trimmed); peel progress "N% peeled" from a read-only `PEEL_PROGRESS`
  event (the scene's existing coverage count; peel unchanged); the Order
  Board lights no bottom-bar section; knife/board previews say "in the
  Market"; the Knife Report's line follows the grade (`game/qualityCopy.ts`),
  "Prepare Again"; no "Step 1 of 1", the step line sits on the HUD card.
  Browser: `tools/e2e/levelux.mjs`.
- `business-history-qa` — the 30-day restaurant history
  (`business/businessDayHistory.ts`): first day, several days, 30 kept, the
  31st drops the oldest, save/load, an old save without history (empty, no
  money/ledger change), End Business Day identical with or without it,
  specialist wages added to that day (restaurant build), malformed data
  cleaned, one writer. Browser: `tools/e2e/history.mjs`.
- `lazy-load-qa` — the Restaurant screens (back office, Restaurant Service,
  Inventory + fridge) are ONE lazy chunk (`kc/restaurantScreens.ts`) with an
  "Opening the restaurant…" state; nothing imports them statically; the
  built `index.html` never loads it. Browser: `tools/e2e/lazyload.mjs`
  (both builds).
- `unused-assets-qa` — every tracked `src/assets` file is referenced (or a
  documented original: `src/assets/shop/`); `kitchen$f` and `tomato.webp`
  stay removed.
- Browser `tools/e2e/fridgepager.mjs` — the phone fridge, one compartment at
  a time (320–430 px, both steel models, touch and mouse; all pages = the
  wide view's data).
- `story-pause-qa` — the finale and milestone banners stop their timers
  (and animations, and finale taps) while paused, resuming with the time
  left (`PausableCountdown` on a fake clock); the finale's "BACK TO THE
  KITCHEN" ends on Kitchen home. Browser: `tools/e2e/finale.mjs` (a real
  Bridge pause mid-finale).
- Browser `tools/e2e/resize.mjs` — a resize or rotation (320 ↔ 768 ↔ 430
  px) never restarts the game: `GameShell` keeps ONE wrapper and changes
  only its style (swapping the tree remounted everything).
- `playables-ads-qa` — Bridge ads (interstitial policy, rewarded Replay Bonus).
- `iphone-fixes-qa` — the iPhone playtest fixes (2026-11-06): Inventory's "low" follows the Market's Today plan, the Market's scroll repair, the painted Cleaner, a failed Hire shown on screen, nothing filtering the cleaning room; browser: `iphonefixes.mjs`.
- `idle-qa` — the idle economy's readable side (phase 5, 2026-10-31): the Pace (a closed day's figures from the ledger, per
  shift hour, net = gross − costs), the Second Floor's fill and clock rules, the badge-only floor achievements, the wiring.
- `guest-demand-qa` — Phase 8A/8B (2026-11-01): demand that scales with capacity (`restaurant/guestDemand.ts`): the old timetable is the
  floor at every level, nothing changes before dine-in, the pull (reputation 60/75, a 10-dish menu, the Lunch/Dinner rush, a spotless last
  service) is capped at 4, served = min(wanted, team capacity), the queue has the planned length; hurried guests (1 in 4, patience ×0.7).
- `service-quality-qa` — Phase 8C/8D: the star report (`restaurant/serviceQuality.ts`: dishes / waits / clean), the last 7 kept in
  `restaurantDay.serviceResults`, the ±1 popularity nudge, never money, the closing-card lines, the App wiring, the Pace card's numbers
  (`guestReport.ts`). Browser: `tools/e2e/guests.mjs`.
- `dining-floor-qa` — Phase 9 (2026-11-01): the fridge tiers (40 / 100 / 240), the takeaway tag and the solo takeaway seat, the waiter's walk
  (`serviceFloor.ts`), `wipeTable` and the closing tables task, hourly cleaners (`cleanliness.ts`), the dining side panel's offers
  (`diningHire.ts`) and the Server from Level 3, the wiring. Browser: `tools/e2e/dining.mjs`.
  Phase 10 (2026-11-01) updated it: the Server and Cashier hired in the first shop with the opening cash
  (`config/startingTeam.ts`, $236.00), hourly cleaners on the map (`MapCleanerHire`), table care from the first customer, the
  Cashier's counter. Browser: `tools/e2e/cashroom.mjs` (cash piles, Served card room).
- `phase11-qa` — Phase 11 (2026-11-01/02): Grandma's pointer timing, the Business hub from Level 1, the cash spot beside the party
  (`cashSpotBeside`, every stage/table/size), swipe collect, no Collect cash button, the dirty-table gate on Next Customer, the table scrub
  game, cleaning from Day 2 (`CLEANING_FROM_LEVEL` = 3 in `config/cleaningStart.ts`; the first morning's restroom check). Browser:
  `tools/e2e/day2.mjs` (plays Day 1 and Day 2 for real), `cashroom.mjs`, `dining.mjs`.
- `guide-reality-qa` — every promise the guide makes is true by the game's own rules: Levels 1-80 x 5 wallets, knives/boards by the
  Market's own verdicts, staff by `staffHireFrom`, kitchen tiers, 2nd floor, cleaning, suppliers; "You can afford" only about what can be
  bought; a locked tab carries no attention count. A mutation check (the old price-only rule) fails it.
- `first-run-guide-qa` — the first-run hand (`restaurant/firstRunGuide.ts`, derived from the save only): hire, buy, back to the
  Kitchen, Open for service, Start service; skips an unaffordable hire; gone after the first service. Browser:
  `tools/e2e/firstrun.mjs`.
- `ad-bonuses-qa` — the six ad bonuses (§2, incl. welcome back): amounts, one entry per claim,
  caps per kind and day (apart from the Replay Bonus's), the free daily gift,
  ledger-trim survival, placements, and the economy bound (an every-offer
  player at 10 levels a day: +$19.5k, 14.8% of the $132k target; ≤ 20% allowed).
- `playgama-telemetry-qa` — the analytics events (§2): the progression
  funnel once per level, the event contract, `performance_sample`'s fields
  and values, only PlayablesSDK touches the Bridge, one version source.
- `economy-v2-final-qa`, `economy-v2-qa`, `economy-v2-settlement-ledger-qa`
  — Economy V2 frozen baseline (some checks use `git diff`, so run them in
  this git repo).
- `economy-v25-qa` (+ `economy-v25-simulation`) — V2.5 final-wealth target,
  wallet safety, milestone/Family Legacy once-only, recurring caps, $0
  recovery, 365-day Business runs.
- `economy-final-qa` — the final rebalance + save migration: reward scaling
  (A), affordability (B), no negative money (C), kitchen migration (D),
  milestone migration (E), migration idempotence (F), Level 250 (G),
  Endless unlock (H), Progress/historical accounting (I, J) and the
  four-profile simulation table (K: Normal, Completionist, Aggressive
  Spender, Existing Save).
- `knife-stroke-qa` — the knife as in the developer's POV photos: on the
  cut line, held from the right hand (vertical: tip up; horizontal: tip
  left, handle right), seen from above stood on its edge; tap lands +
  short slice, cut at the end of the stroke within 0.35 s; swipe moves
  with the finger along the drag (push/pull), steady near the tie; tap,
  swipe, drawing and ghost all use it.
- `cut-rules-qa` — the developer's cutting rules (`docs/KNIFE_RULES.md`)
  for every cutting step of all 250 levels + Endless: cut lines across the
  food (vertical, Level 1 style; horizontal only for julienne, Dice's cross
  cuts or a tall food), right-to-left order, knife poised on the last cut
  between cuts and laid down at step end, cards teach right to left.
- `coaching-qa` — beginner coaching: every technique has a how-to card,
  each technique is taught only in the level that introduces it (since
  2026-10-10 Levels 1–5 too: L1 slice, L3 chop, L5 peel + halve; L2/L4
  nothing — developer: "don't let the same instructions repeat"), the stuck rule (back only with no progress),
  first play only (no replay/Today's Special/Endless/Service/Business),
  the one-line hint only to Level 10, and the ghost never touches
  cut/peel/score state.
- `business-supplies-qa` — Business Supplies (§7, master spec §25): the
  catalog (50 sourced lines, ×0.65, no prep knives/boards, not
  ingredients), the purchase with ONE ledger entry (equipment vs
  packaging), atomic failures, packaging use per order → COGS, the P&L
  cash identity with ingredient analytics food-only, savings never money,
  saves/migration (real `SaveManager.load`), Campaign independence and
  wiring. Browser: `tools/e2e/supplies.mjs` (375×642).
- `fridge-view-qa` — the physical fridge on the Inventory screen (ids,
  zones, production tiers, aggregate freshness, attention, unknown ids,
  navigation-only actions, handle never takes a tap, 48 px targets).
- `inventory-screen-qa` — the Inventory section: 5-item bottom bar, no
  Business Inventory/Supplies tab or `business-inventory` route, the
  Ingredients | Supplies switch (N), supplies coverage/low/all 52 lines/
  read-only (U), all 57
  ingredients with the save's quantity/cost/freshness and fridge (A), the
  one status rule (S), Needs Attention (T), sorting (O), read-only +
  navigation (R), existing saves through the real `SaveManager.load` (C).
  Browser: `tools/e2e/inventory.mjs` (320–1024 px).
- `inventory-market-qa` — the Market/Inventory split (checks 1–16: no buy
  controls in Business, purchase maths, fridge, low stock, expiry,
  purchasing/consumption analytics, supplier modifiers, contracts, funds,
  fridge full, 57 ingredients, 48 dishes, Business-only recipe, old saves).
- `phase1-cutting-qa` — PHASE 1 CUTTING FEEL (developer 2026-10-21; §10
  "Cutting feel, combo and New Best"): A combo config; B the combo is the
  scene's own step count, emitted on CUT_COMPLETED, never a UI copy; C
  reset on STEP_STARTED, each milestone once, toast non-interactive; D the
  board drag (axis + speed, Reduced Motion off); E the sounds (Sound
  setting respected, Perfect sharper, completion chime once); F
  `bestVerdict` honesty (first / equal / worse / invalid never celebrate,
  real %), the before/after digits only on a genuine new best,
  `formatScorePair` never prints an equal pair; G the replay latch, no
  money near the combo, no save field; H the settle tilt never reads the
  cut's angle, is proportional, pivots on the centroid (checked on
  numbers), Reduced Motion off; I the Knife Report's stats grid can
  shrink and tightens under a 390 px game (static guard for
  `tools/e2e/knifereport.mjs`).
- `knife-feel-qa` — the knife's feel (developer 2026-10-24; §10 "The
  knife's feel"): tiers by combo (Fever ≥ 2), each moment's effects and
  buzz, the scene wiring (every committed cut, juice, the last cut's ring,
  the knife's own transform, a cool blade per ingredient, Reduced Motion),
  presentation only.
- `phase2-qa` — PHASE 2 (developer 2026-10-21; §10 "Cleaning cloth, money
  vacuum…", §7 "Customer tips"): A debris bounded, deterministic, per
  ingredient, in the margins, only from real actions; juicy cuts spill juice
  at the cut (2026-10-24); the cloth takes the board's pointer before any cut,
  wipes over several strokes, hides the next ingredient until it's done, is
  offered only at an order's start, has no Skip (2026-10-24), recovers lost pointers,
  ends cleanly, touches no save or wallet;
  B the cash adds up exactly (whole cents, tip in gold), bounded, never
  credits/records/saves, each piece once, the wallet = credits − counter, the
  Serve latch, the tray owns its pointer, auto-collect session-only; C tips:
  never on a replay, below Masterful, off-schedule or for no pay; 10% in whole
  dollars ≥ $5; no RNG; 1 in 3 of the REAL campaign within 2σ; worst case ≤ 5%
  of campaign income; credited in the same save as its own entry on both
  first-payment paths; D no save-schema change, exactly two new ledger
  writes. Browser: `tools/e2e/phase2.mjs`.
- `phase6-qa` — PHASE 6 (developer 2026-10-21; §10 "Kitchen Moment cards"):
  A the four moments from existing signals only (Perfect Slice in a Clean ×5+
  run; a real special variant or a new Grandma's Signature; bestVerdict's
  genuine best; a special customer's real Serve reaction), honest facts,
  nothing for an ordinary dish; B once per (run, kind), a new key per attempt,
  detection in one place (the scene's RECIPE_COMPLETED) and the customer
  moment behind the Serve latch; C the card on its own 1080×1350 canvas,
  feature-detected Share, Save as a PNG download, cancel is not an error,
  object URLs revoked, nothing opens by itself; E no storage, no network, no
  money, no save change. Browser: `tools/e2e/phase6.mjs`.
- `phase5-qa` — PHASE 5 (developer 2026-10-21; §10 "Restoration reveals and
  the daily gift streak", §7 "Gift streak rewards"): A kitchen tiers, prices
  and purchase rules byte-for-byte HEAD's, every tier in one of four
  restoration stages, major vs short reveals, each tier's real changes and
  the family's kept things, the reveal opened only after a saved purchase,
  skip / cleanup / Reduced Motion, no money in the restoration layer; B the
  gift streak from the ledger alone (Day 1–7, a missed day restarts, the day
  after Day 7 starts a new week), $100 / $300 paid once inside the gift's own
  save, the gift itself unchanged, the ledger keeping 9 days of gift records
  through a busy week, the Kitchen card only opening the existing sheet and
  re-reading the day on resume; E no save field, no new App ledger write, no
  storage, Today's Special untouched. Browser: `tools/e2e/phase5.mjs`.
- `phase4-qa` — PHASE 4 (developer 2026-10-21; §10 "Signature dishes,
  special customers and the order-completion sequence"): A the tiers sit on
  the Knife Report's own Clean/Masterful thresholds, a page's best is the max
  of its recipes, a milestone only when the saved best crosses a tier (once
  per recipe, never on a worse or equal replay), memories fixed per page,
  this visit's extras memory-only, no score digits in the book, "Prepared"
  kept; B five customers with their own names/faces, the cadence (2nd
  eligible order, then every 5th) and rotation, one decision per order id,
  eligibility, reactions that follow the real grade (cheer only for
  Masterful), the Regular's par, the Mystery reveal, presentation only — the
  money is the normal settlement; C one advance per stage (Continue, Serve,
  Next Customer), the staged serve card, every Knife Report field kept; E no
  save-schema change, no new ledger write, nothing persisted. Browser:
  `tools/e2e/phase4.mjs`.
- `phase3-qa` — PHASE 3 (developer 2026-10-21; §10 "Fever Mode, Prep Rush,
  Kitchen Chaos and special variants"): A Fever lights on the existing ×10
  milestone, once an order, on the scene clock, ends at plating / new order /
  restart, never touches grading, Reduced Motion; B Prep Rush's difficulty
  steps and caps, seeded sequence, scoring, end rule, clean-cut and stroke
  geometry, session best, isolation from save/money/storage, a bounded belt
  scoring each item once, teardown and pause safety, its own lazy chunk; C the
  Director's cadence (after 3, then every 4th eligible order), fixed rotation,
  determinism, eligibility (no taught technique, no Levels 1–10, never with
  the scraper), the six events' scene/UI hooks, the dev-only test hook, the
  report's words (never money), real-campaign coverage; D the variants'
  cadence (every 3rd order with a base ingredient), real ingredients only,
  their looks and where they are painted; E no save-schema change, no new
  ingredient id, no new ledger write, nothing persisted. Browser:
  `tools/e2e/phase3.mjs`.
- **Chef Pride suites** (developer 2026-11-23 and the audit remediation, Batches 1-5, 2026-11-24; §10 "Chef Pride"). Each exits 0 or 1;
  judge by the process exit code, not by grepping the text:
  - `chef-record-qa` A the record's defaults, clamps and the single `business.chefRecord` place (no new top-level save field); B a plate (perfect cuts, longest
    combo, runs, the fastest fair plate); C a service; D news only on a STRICT earlier mark; E near-miss in words; F purity (no wallet, ledger, clock, random,
    bridge, no population claim); G wiring (the Knife Report, the service tiles, one save write); I `bestPlateOf` is derived from `recipeProgress` (no
    `bestPlate` field).
  - `chef-titles-qa` A-C the six identities and the tier maths; D announcing once; E the badge-only achievements (reward 0); F the Speed counter that is kept but
    no longer read; G purity; H wiring (the Kitchen chip shows from 600 px tall); I the five conditions at their exact boundaries (second requirements: Precision
    plates of 95+, Cleanliness best streak, Customer Favourite lifetime tips, Restaurateur's top tier needs 30 Endless stars; Speed reads `fastestMs`, tiers
    60 / 40 / 25 / 15 s, strict to the millisecond); J where each input comes from and the InfoTips.
  - `rival-chefs-qa` A-E the 49 rivals and their chefs, playful copy, Paige's rival beats, the celebration card; F wiring (the Kitchen's rival line shows from 700 px tall); H respect lines (the last 12 rivals hand-written, every other rival a deterministic cuisine / district template) and I Paige's Later (stored in the
    existing `business.guideSeen`, back at the next level, "Got it" is for good).
  - `skill-challenges-qa` the five optional dares, the daily pick, opt-in, nothing paid. `city-league-qa` the local weekly league (no demotion, seeded rivals).
    `restaurant-prestige-qa` the five prestige tiers. `chef-cards-qa` the four shareable cards (tap only, hidden on YouTube).
  - `shift-recognition-qa` (Batch 2) the Level Complete shift card tells only what happened: tiers on the grade ladder, waste READ from the fridge (never a
    claimed zero where freshness is not tracked), batch and Business services. `run-clock-qa` (Batch 3) a plate's time starts at the first touch, excludes
    pauses, never negative, a retry starts fresh.
  - `chef-pride-analytics-qa` every Chef Pride event is in the code AND in `docs/planning/CHEF-PRIDE-MEASUREMENT-2026-11-23.md`; section F (Batch 5): each is
    sent only after the save that holds it.
  - Browser (restaurant build, `npm run build && npx vite preview`, then `node tools/e2e/<name>.mjs`): `chefrecords`, `dares`, `rivals`, `titles`,
    `prestige`, `league`, `chefcards`, `shiftcard`, `shiftreal` (Batch 2; scenario F needs a committed-HEAD build on port 4174, see its header), `batch3real`,
    `batch4real` (the five identities, respect lines, Paige's Later, the breakpoints, with real plates and services), `kitchenfit`, `businessplate`, `oldsave` (an old save and missed days),
    `harness-cleanup` (the harness's profile cleanup, no game needed).
  - **Known failures and their status** (2026-11-24): see "Known test failures" at the end of §10 "Chef Pride".
- `campaign-integrity-qa`, `restaurant-progress-qa`, `business-ux-qa`,
  `progression-preview-qa`, `usd-currency-qa`, `phase7-2-smoke-test`,
  plus the other `scripts/*-qa.mts` / `business-*-qa.mts` suites.

Gates for any change: TypeScript (`npx tsc --noEmit -p .`), ESLint on
`src scripts tools` (0 errors; 6 pre-existing warnings in `src/components/ui`),
Prettier, build, preflight, the relevant QA, and a browser check.

Browser tests: `tools/e2e/` (headless Chrome via `puppeteer-core`; see
`tools/e2e/README.md`). Run `npm install` inside `tools/e2e` once.

Known pre-existing failures (document, do not "fix" by weakening) — found
2026-10-21 and confirmed identical on an unmodified `HEAD` build (A/B:
changes reverted, rebuilt, re-run):

- `tools/e2e/coach.mjs`: 5b ("Level 4's new halve step teaches itself"),
  8a ("a touch that made no progress hides it…"), then a
  `TimeoutError` at `coach.mjs:344` that ends the run.
- `tools/e2e/economyv25.mjs`: 2f ("no 'richest' / '#1' claim") and 4a–4e
  (the Kitchen Upgrade build flow and the Level 60 Endless lock).
- `tools/e2e/adsflow.mjs`: all pass.
  (`playables-ads-qa` B12/B13 depended on the calendar date; the test now
  pins `Date.now` to its `NOW` for section B — the cap is unchanged.)

---

### Saves are durable (developer 2026-12-02, bug report from Playgama)

The report: "Hire Paige" came again, the Server and Cashier were "needed" again on Day 11, three days of food were bought twice: progress came back as an OLDER state. Persistence in the game
itself was proved sound (`tools/e2e/persistence.mjs`: Paige, the two hires and a purchase all survive a reload). Bridge 2.5.0 (1 December 2026) changed storage (cloud writes are throttled, pending
changes kept locally, after a login the cloud wins), and the game ignored a failed `set` and let one failed `initialize()` send a session to plain localStorage. So (`SaveManager.ts`,
`PlayablesSDK.ts`):

- `platformReady()` tries Bridge start three times; a failure is remembered for 20 s only, never for good (`INIT_TIMING`).
- A write is tried again three times (0.4 / 1.2 / 3 s); if all fail it is said ONCE (`save_write_failed`: `reason` = quota / timeout / network / other, `bytes`; no message, no save content) and
  tried again every 5 s up to 12 times, always with the NEWEST state. The caller's promise still rejects; App only keeps it from being an unhandled rejection.
- A moment after every write (1.5 s), when the game comes back to the foreground and when the platform says its storage changed, the stored save is READ BACK (`verifyNow`). Older or missing:
  written again (`save_repaired`, `found`: empty / older, at most 2 times for one state; `save_repair_failed` if it never holds). Further ALONG in storage (more levels, then more restaurant days: another
  device or a login): never overwritten by a repair, only said (`save_storage_ahead`).
- A session that had to load from localStorage because Bridge never started is a LOCAL FORK: it never writes to the cloud and never reads it (it would replace the real save with an older one).
- Tests: `save-durability-qa` (A-H: retry, background retry, a dropped write, a login putting an older save back, a save further along, init retry, the local fork, a load round trip),
  `save-safety-qa`, `tools/e2e/persistence.mjs`; `playables-ads-qa` F1 counts the two new (init-only) timers.
- NOT solved by the game, only reported: two devices or a guest and a logged-in account writing different saves (last writer wins; `save_storage_ahead` shows it). A real fix needs a choice screen.

### Unload the Van: the first play, the win card and the hint (developer 2026-12-03, player report)

- A required van (`required` prop = `isRequiredNow(save, level + 1, "kitchen-dispatch")`) opens with a how-to card (`kd-guide`, `kd-guide-ok`; five short lines under the 14-word copy rule); the clock waits behind it (`pausedRef`); the (i) keeps the long text.
- The win that the restaurant was waiting for (`requiredRef` read BEFORE `onPlayed` moves the save) shows `kd-first-win` ("Level N is ready...") and a primary `kd-done` button; "Next dispatch" is only another board of the same level. A later win at the frontier (`playLevel === openUpTo`, not the last van level) shows `kd-more-levels`.
- Van levels past the player's own open only as the restaurant reaches them (`openUpTo = max(level, 15)`); winning never opens the next van level by itself.
- The idle hint: after `HINT_IDLE_MS` (9 s) with no move, the first crate for which `canExit(board, brick)` pulses (reusing the Rocket pulse) and its door gets a white ring (`KdView.hintId`, `drawGate(..., glow)`); a notice says so; any move clears it. Free, never a wrong move (boards are built backwards).
- Tests: `crate-dispatch-qa` Y1 (every board of every level has such a crate), Y2, Y3; `tools/e2e/vanfirst.mjs` V1-V6 (real drags); `ui-copy-qa` W1.

### A mini-game opens only when it is open (developer 2026-12-03, player screenshot)

- `App.go()` looks every screen up in `MINI_GAMES` (`business/miniGames.ts`); a game whose `open(save, level)` is false is refused with a lock notice ("🔒 Fridge Sort opens in 2 services"), whatever pointed at it (`routeGo` and `leaveTo` end in `go`; the URL preview hooks set the screen directly on purpose).
- A button that sends the player to a game asks that game's own question, never "is something waiting?": `unpackOffered(save, level)` for Fridge Sort (open + a crate + no basket unchecked). The delivery routine's steps only exist for open games (or a required practice round of an open game).
- Fridge Sort's and Stock the shelves' empty screens say "not open yet" (closed) or "tidy" (open, nothing waiting).
- Levels: the delivery check opens at 3, the crate waits from then, Fridge Sort opens at 5 (`FRIDGE_SORT_FIRST_LEVEL`); at Levels 3-4 food simply waits.
- Tests: `mini-game-routes-qa` (A routine steps at every level, B `unpackOffered`, C the `go()` guard, D the card and empty screens, E the shelf), `tools/e2e/fridgeroute.mjs`. A NEW mini-game or a new "go to X" button goes in `MINI_GAMES` with its `open` rule and asks X's own question.

### A dare won is told and its reward named (developer 2026-12-03, player report)

- A won dare pays Reputation (`REPUTATION.DARE` = 25, derived from `chefRecord.daresWon`) and a step on the "dares won" badge ladder (`DARE_TITLES`, badge only). No money.
- Its own card: `dareCelebration` (`restaurant/celebrations.ts`, kind `dare`, `data-celebration="dare"`). App keeps `dareCards` (titles not yet told): `persist` queues a plate dare, `noteDareWin` a service or day dare. The card is derived at render from the live save (`daresWon`, the next ladder tier) and shown only when no other card is up, no level notice or story, and the screen is not a plate; closing shows the next.
- The Knife Report's dare line and the Kitchen's "Dare won!" row add "+25 Reputation".
- Tests: `dare-reward-qa` (A the reward is real, B the card, C queue and display, D report and row), `tools/e2e/dares.mjs` 5a2 and 5c (a real plate wins, the card shows).

### A dare is only offered when the player's day holds it, and the level-over card tells it (RULE CHANGE, developer 2026-12-10)

- Why: the day's dare was drawn from everything unlocked, so "Cut 5 dishes in a row" could be offered on a day of three plates, or Kitchen Chaos on a day with fewer than three surprise orders: a dare the player could never see completed.
- `restaurant/dareOutlook.ts` (pure, a function of the level alone): the BUSINESS DAY the player is in (days tile the campaign by `servicesForDayAt`), from the level they play next to the day's last service. It counts the plates the player cuts (an order is a plate; a batch group is one shared board; menu guests never count), the surprise plates (levels above `CHAOS.MIN_LEVEL`), the services left and the closing.
- `dareFits` / `offerableDares` / `pickDare` (`skillChallenges.ts`): No Mercy needs 5 plates, Perfect Chef 3, Speed Demon 1 (every dish has 6+ cuts), Kitchen Chaos 3 surprise plates, Clean Freak a service, Zero Waste the day's closing. Every level from 6 to 91 keeps at least one offer. A dare already TAKEN is kept (`dareToday` reads the stored state), whatever the later days hold.
- LEVEL-OVER CARD: `completeCampaignLevel` builds `dareNotes` for the Level Complete card, FIRST among its notes and independent of the shift card: "⚔️ Dare won: <title> · +25 Reputation", or "⚔ Dare: <title> · 2 of 5 ..." while it is under way (the shift card carries the under-way line when it exists). A win is no longer inside the shift news, and a win in a replay (which has no level card) is not carried to the next level's card. The dare's own card (`dareCelebration`) still follows the level card and any title or rank card.
- Known edge: after the last level is finished the outlook still counts the last day (a finished campaign can only replay; a service or day dare cannot win there).
- Tests: `skill-challenges-qa` M (days tile the campaign, every level has an offer, every pick fits, each dare's rule, a taken dare is kept, the level card wiring; B4 now expects the plate dares THAT DAY can finish), `tools/e2e/daredayend.mjs` (a real plate wins at Level 6: the level card's first note, then the title card, then the dare card).

## 6. EXISTING CORE ARCHITECTURE — PRESERVE AND REUSE

React app, Phaser 3, `GameBridge`, `PreparationScene`, `events.ts`,
`SaveManager`, Ingredient registry, Recipe system (`campaignRecipes.ts`),
`RecipeComponent`, `OrganizationManager`, `PreparedOutput`,
`RecipeValidator`, `OrderGenerator`, `CustomerOrderManager`,
`ServiceManager`, `EconomySettlement`, `EconomyLedger`, equipment / staff /
supplier / campaign systems, `StoryManager` + `StoryOverlay`, existing UI
primitives (`src/components/kc/common/primitives.tsx`, `Meters.tsx`) and
routing (`ScreensRouter.tsx`, `ScreenId`).

Single sources of truth: ingredient quantities = Business Inventory;
ingredient definitions = Ingredient Registry; recipes = Recipe System;
wallet = `SaveData.credits`; money movements = `EconomyLedger`;
preparation = PreparationScene; events = `events.ts`; platform =
`PlayablesSDK.ts`; persistence = `SaveManager`. Do not duplicate any of them.

---

### The delivery routine, the difficulty ramp and Paige's popup (developer 2026-11-11)

- **Stock up for three days** (developer 2026-12-26; rules `restaurant/stockDays.ts`, `restaurant/supplyDay.ts`):
  - `stockUpDays(save)` = 3, 2 or 1: the most days whose food costs at most half the wallet (`STOCK_UP_COMFORT` 2); 1 in the guided first two services. At 3 the Market's plan has no choice of days, `marketNeeds` presets the cards to the three-day amounts, the Pre-Service Check opens the plan ("Stock up for 3 days") and hides the whole-day list and Quick restock.
  - `foodDelivery` / `supplyDelivery` give a purchase its `rest` (= `stockUpDays`) and `days` (what is really in stock, for the Hype). `addToCrate` / `addToSupplyCrate` store `day`, `restUntil`, `days`; while a game rests and nothing waits, a purchase makes no delivery. Purchases of the same day join it. One round or board (any stars) puts it all away; a board with nothing stocked is tried again.
  - Food day (`isFoodDay`): `suppliesSoldToday` is null (all) or the set still sold: `marketNeeds` other than "soon", `restaurantAttention`, low cleaning gauges, open cleaning jobs, the par audit. App's `purchaseSupply` answers `foodDay` for the rest. Supplies bought that day are usable at once; their shelf waits (`shelvesWaitForTomorrow`), except a player's first one.
  - On a supplies day a player with money sees every daily supply under 3 days as "soon", so one trip covers the rest.
  - After the last level nothing rests (the days stand still): `foodDelivery` is undefined.
  - Three days need 52 units at Level 9, 95 at 13, 202 at 40, over 240 at 70 (fridges 40 / 100 / 240); what does not fit is topped up daily without a game.
- **Routine** (`business/deliveryFlow.ts`): 1 check the delivery (Delivery Inspection, Level 3) -> 2 Fridge Sort (Level 4; the crate waits from Level 3) -> 3 stock the
  shelves (Level 6) -> 4 Fridge Check (the closing chores, Level 10) -> 5 Make today's sauce (Sauce Station, from `SAUCE_REQUIRED_FROM` = 10). A waiting step holds the next
  service (`serviceGate`). A Prep Cook does a step (button inside each game, no reward); a rewarded ad skips one (`skip_step`, `SKIPS_PER_DAY` = 3, `business.stepSkips`,
  `App.skipRoutineStep`, granted only on `rewarded`, same effect as the Prep Cook, no money, no ledger).
- **Ramp** (`business/difficultyRamp.ts`): `rampOf(tiers, level, pick)` moves a tier number smoothly to the next tier's value; equal to the tier's own on its first level.
  Used by Fridge Sort (`difficultyAt`), Stockroom Sort (`tierAt`), Delivery Inspection (the crate's items and defects), Fridge Check (`checkTierAt`).
- **Fridge Check deck** (`restaurant/fridgeCheck.ts`): three piles in every tier; each tier has `minCards`, `minBin`, `minUse`; a quiet fridge is topped up with seeded TRAINING
  cards (`training: true`, never real stock). `isSortOpen` / `isWrapOpen` / `isPracticeOpen` are true once freshness is live (Level 10).
- **Paige's popup:** `AssistantHost.tsx` (a cutout on the left, one CSS speech bubble to the right, a PAIGE nameplate, the Next arrow), `PaigeArt.tsx` (`PaigeCutout`: `cutout-<pose>.webp`
  first, then `pose-<pose>.webp`, then an emoji; `PaigeNameplate`: `nameplate.webp` or CSS). Art prompts: docs/planning/PAIGE-CUTOUT-CODEX-PROMPTS-2026-11-11.md.
- **Peeling** is the old method again (the blade goes straight to the finger; `PEEL.STROKE_WIDTH_FRAC` 0.34, `COMPLETION_THRESHOLD` 0.8).
- Tests: `delivery-flow-qa`, `difficulty-ramp-qa`, `fridge-check-qa`, `fridge-sort-qa`, `assistant-qa`, `audio-qa` (X1-X3), e2e `deliveryflow.mjs`, `paige.mjs`.

### The prep batch and the tougher mini-games (developer 2026-11-12, player reviews)

- **Batch** (`restaurant/prepBatch.ts`, plan docs/planning/MINIGAME-TOUGHNESS-AND-PURCHASES-PLAN-2026-11-12.md): `PREP_BATCH_TIERS` 3 / 4 / 5 / 6 / 7 / 8 at Levels 3 / 8 / 14 / 23 / 40 / 70 (smooth, 1 below Level 3 or with no level);
  `batchedQuantity(serving, level)` = min(serving x batch, max(serving, `rowCapAt(level)`)), cap 4 until Level 22 and 6 after. `campaignStock.orderRequirements(save, recipe, which, level?)` is the ONE rule the Pre-Service Check
  (`serviceStockCheck`), the serve (`consumeCampaignOrderStock`), `marketPlan.addNeeds` and `levelGoals.dishIngredientsFor` read. A recipe copy marked `asPlate` (menu guests, walk-ins, the order pool's guest dishes) is one plate.
- **Numbers by game:** `fridgeSort.DIFFICULTY` (12 / 15 / 18 / 20 / 22 pieces, 4 / 6 / 7 / 9 / 10 shelves, clock x1.5 / 1.25 / 1.12 / 1.08 / 1.05), `piecesCapAt` (6 at Level 3 to 12 at Level 44, `MAX_PIECES_HARD` 12 for saved counts),
  `deliveryInspection.INSPECTION_TIERS` (items 12-24, bad ones 3-8, 70-55 s), `stockroomSort.TIERS` (a plain shelf of 4 / 6 / 9 / 12 / 12 sets and a RUN of 8 / 12 / 18 / 22 / 20 with the rest hidden behind the cubbies, since 2026-12-10 with 6 / 8 / 10 / 12 / 12 cubbies; was 4 / 6 / 8 / 10 / 12 from 2026-11-13 and 10 / 10 / 11 / 12 / 12 from 2026-11-29; at most `MAX_CUBBIES` 12 = six rows, one deep cubby from Level 44 and two from 74, `setsFor` 1 / 2 / 3 / 4 from 1 / 2 / 4 / 7 packs, `MAX_SETS_PER_LINE` 4),
  `fridgeCheck.checkTiers` (9 / 12 / 14 / 16 / 18 cards at most, 8 / 10 / 12 / 14 / 16 at least, Bin 2-5, Use next 2-4, wrap shelf 5-9), `sauceStation.SAUCE_TIERS` (65 / 62 / 58 / 54 s, tolerance x1.3 / x1.1 / 1 / 1).
- **Stars:** `STAR_AT` is [0.5, 0.74, 0.92]; `fridge-sort-qa` H4b proves one wrong drop costs the third star at every size.
- Tests: `prep-batch-qa` (A-G), `fridge-sort-qa`, `stockroom-sort-qa`, `fridge-check-qa`, `difficulty-ramp-qa`, `restaurant-stock-qa`, `walkin-qa`, `restaurant-final-economy-qa`, `restaurant-fridge-pressure-qa`, `mini-game-praise-qa`, `car-park-qa`, e2e `carpark.mjs`, `fridgesort.mjs`, `deliveryinspection.mjs`, `fridgecheck.mjs`.
- **Corrections of the deep check (2026-11-12, same day):**
  - `restaurant/purchaseParts.ts`: `purchaseParts(save, id, units)` splits an amount into purchases within today's Temporary Shortage limit (10 units; whole items by whole items, a quarter pound / kilogram step otherwise; `[units]` on a day with no limit), `partsCost` is what those purchases cost. Used by `App.purchaseIngredients` ("Buy all": a line is all or nothing, one ledger entry a purchase), `MarketPlanPanel.buy`, `deliveries.deliverLine`, `marketPlan` row prices and `serviceStockCheck.missingCost`. The ingredient card and `purchaseIngredient` itself still refuse more than 10 at once.
  - `fridgeSort.MAX_BASKETS_WAITING` = 1 since 2026-12-26 ("Stock up for three days"); it was 3: `addToCrate` trims a waiting delivery to three baskets of the level's size (`trimToBaskets`: the biggest ingredient loses a piece at a time; when all are single, the last one bought leaves); `basketsFor` (the Market hint) is capped too. The food is in the fridge either way: the basket is only the game.
  - `prepBatch.atLevel(recipe, level)` / `ownLevelOf`: a recipe copy batched at its own level whatever level the check is for; `menuGuests.reservedTicketsFor` marks the next level's tickets with it (a walk-in's reserve).
  - `serviceCover.fridgeStuckFor(save, check)` and `ServicePlan.fridgeStuck`: the missing stock does not fit and no bigger fridge is affordable (or exists): `coverFor(plan, "stock")` then offers the ad / supplier credit although the wallet covers the food; the Pre-Service Check shows it under "Fridge full" (`psc-fridge-cover`).
  - Tests: `prep-batch-qa` H1-H7, `fridge-sort-qa` M2 / M2b / M3 / M4, `restaurant-deliveries-qa` S1, `restaurant-service-cover-qa` X1-X4, e2e `shortagebuy.mjs` (restaurant build). `restaurantCampaignSim` has `noFridgeUpgrade` (a study option).
  - **The bigger fridge before the kitchen is stuck (developer 2026-11-13):** `restaurant/fridgeUpgradeNeed.ts`. `fridgeNeedFor(save, level, check, now)` -> `FridgeNeed | null` on `ServicePlan.fridgeNeed`: "full" (the check's `storageNeeded > storageFree`) or "soon" (the shelf projected `FRIDGE_LOOKAHEAD_LEVELS` = 2 services ahead; each coming service buys what it lacks in whole Market units). `required` (blocks START, opens the sheet) when the wallet covers the next fridge up (for "soon": plus today's `missingCost`); `adDiscount` = `fridgeAdDiscount(price)` (25 %, whole dollars) when the wallet is short by no more than that and today's ad is unused (`FRIDGE_AD_DAILY_CAP` 1, counted from "rewarded-ad" entries described `knifecraft-fridge-discount-<uuid>`). `buyNeededFridge(save, need, rewardId | null)` writes the ledger entries (the discount first, then "refrigerator-purchase" at the full price), all or nothing. Placement `AD_PLACEMENT.fridgeDiscount` = `fridge_discount`. App: `buyNeededFridgeNow`, `buyNeededFridgeWithAd`. Tests: `fridge-need-qa`.
  - **Paige's praise for a perfect mini-game round (developer 2026-11-14):** `restaurant/miniGamePraise.ts` (`praiseLine`, `praiseBeat`, `PRAISE_LINES` 4 per game for `fridge-sort` / `stockroom` / `inspection` / `sauce` / `fridge-check`, `PRAISE_STREAK_LINES`, ids `praise:<game>:<n>`); App `notePraise` after each real round's finish; held in `paigePraise` and offered ahead of her tips ONLY on `screen === "kitchen"`; not saved to her tips or the notebook; needs her hired with tips on. Tests: `mini-game-praise-qa`, e2e `fridgecheck.mjs` T20.
  - **Car Park (developer 2026-11-15):** `business/carPark.ts` (`generateLot`, `solve`, `canLeave`, `leave`, `towVehicle`, `starsFor`, `finishCarPark`, `autoCarPark`, tiers from Level 15, never the Prep Cook since 2026-12-27), `components/kc/inventory/CarParkGame.tsx`, `FlowStepId` "carpark" (the last routine step), state `business.carPark`, ad placement `car_park_tow` (`ads/carParkTowAd.ts`, `AD_PLACEMENT.carParkTow`, once a business day, no ledger entry; an unused tow stays in `business.carPark.towHeld` until it tows a car, `spendCarParkAdTow`, developer 2026-11-28; browser test `carparktow.mjs`), analytics `car_park_started / finished / failed / skipped / auto / tow_ad`, art `public/business/carpark/` built by `scripts/make-car-park-assets.py` from the gitignored `Car Park Assets/`. Plans: `docs/planning/CAR-PARK-MINIGAME-PLAN-2026-11-15.md`, `CAR-PARK-CODEX-PROMPTS-2026-11-15.md`. Tests: `car-park-qa`, e2e `carpark.mjs`.
  - **Car Park redesign (developer 2026-12-27, "add more different type of vehicles, not only cars"; plan `docs/planning/CAR-PARK-REDESIGN-PLAN-2026-12-27.md`):**
    - _Vehicles:_ `business/carParkVehicles.ts` `CAR_PARK_KINDS`, 39 kinds in four true sizes (7 bikes of ONE cell, 16 cars of 2, 8 vans of 3, 8 long ones of 4). `CarParkVehicle.kind` replaced `color`; the picture is `public/business/carpark/v-<kind>.webp`, front up. A new vehicle = one row there and one picture.
    - _Lots:_ `generateLotFor` and every tier number (vehicles, free ones, chain) are unchanged; only `lengths` got the 1 (and vans from the first lot). `generateLot` deals the kinds: the seed picks one of five themes (`CAR_PARK_THEMES`, the name in the header; themes only make some kinds likelier), then the emergency, the neighbour's one or two (silver car, white car, builder's van), then the guests'.
    - _Emergency vehicle_ (police car, ambulance or fire engine, from `CAR_PARK_EMERGENCY_LEVEL` 22, about two lots in three): `lot.emergency = { id, within }`; it must be among the first `within` to leave, which is what is really in its way (`mustLeaveFirst`) + 2 + itself. In time: a lost heart comes back, or a golden heart takes the next honk. Late: nothing happens. Only this vehicle ever has a blue light.
    - _Screen_ (`CarParkGame.tsx`, `CarPark.css`, all `.cpk-`): a blocked vehicle rolls to the one in its way (`nearestBlocker`), which lights up; a tow is lifted off over the others by a hook; bays, arrows and shadows are drawn by the game; the lot lies on its side (`turnedLot`, view only) whenever that makes the cells bigger; the win card waits up to 0.7 s for the last vehicle. Reduced motion: no movement, no blinking light.
    - _Art:_ `scripts/make-car-park-assets.py` (sheets in `Car Park Assets/v2/`): four sheets were painted stretched tall and are brought back to true shape; the streets lose their kerb and get smaller corners. It also writes `landscape-art/true/game-car-park.webp`.
    - _Sounds:_ `carDrive`, `carScoot`, `carHeavy`, `carBump`, `carTow`, `carSiren`. _Guards:_ `car-park-qa` A, F; `carpark.mjs` P13-P16.
  - **Dessert Run (was Plating Belt; developer 2026-11-16, PREVIEW, not in the routine yet):** `business/dessertRun.ts` (`makeDeck`, `makeRun`, `tapLane`, `stepRun`, `isJammed`, `reachableCells`, `playDeckOrder`, `runDeckProblem`, `starsForPeakWaiting`; four tiers from Level 18), `dessertGallery.ts` (the 50 desserts of the level list, `DESSERT_LADDER`; each is the developer's reference picture cut by `scripts/make-dessert-art.py` into `public/business/dessertrun/desserts/<id>.webp` and the generated `dessertLadderArt.ts`; `dessertRunDraw.ts` `drawMosaic` shows each cube's own square of the picture, full and in its waiter's colour; the deck opens on the board; waiters walk only the rim and opened cubes (`walkTo`); HANDOFF has the rules), `dessertRunContent.ts`, `dessertSeeds.ts` (300 proven plates), `components/kc/inventory/DessertRunGame.tsx` + `dessertRunDraw.ts` + `dessertRunArt.ts` (`?dessertRun=<level>`), art `public/business/dessertrun/` built by `scripts/make-dessert-run-assets.py` from the gitignored `Dessert Run Assets/`. Details and numbers: HANDOFF, plan `docs/planning/DESSERT-RUN-PLAN-2026-11-16.md`. Tests: `dessert-run-qa`, e2e `dessertrun.mjs`.
  - **Dessert Run's night cafe (developer 2026-12-05):** the look only; pictures from `scripts/make-dessert-night-assets.py` (source `Dessert Night Assets/`, gitignored; prompts `docs/planning/DESSERT-RUN-CODEX-ASSET-PROMPTS-ONLY-2026-12-05.md`, plan `DESSERT-RUN-NIGHT-CAFE-PLAN-AND-CODEX-PROMPTS-2026-12-05.md`). Art names in `dessertRunArt.ts` (every one optional); `PANEL`, `RING_*`, `CHAIR_*`, `TRAY_*`, `TILE_CROP` in `dessertRunDraw.ts`. The waiter sheet layout is unchanged (192 px frames; run sheet: row 0 cols 2-3 walking empty, row 1 cols 0-1 the same, the game draws the cube); the vest is the magenta key. Guard: `dessert-run-qa` M.
  - **Kitchen Dispatch (developer 2026-11-17, rebuilt the same day as a drag-to-the-gate puzzle, PREVIEW and the Mini-games sheet):** `business/crateDispatch.ts` (board built backwards so it can always be won: `crateBoardFor`, `solveBoard`, `exitSteps`; `dragBrick`, `finishDrag`, `undoRound`, boosters `freezeRound`, `rocketBrick`, `hammerWall`), `components/kc/inventory/KitchenDispatchGame.tsx` + `kitchenDispatchDraw.ts` (bricks, dark blocks and gates drawn in code) + `kitchenDispatchArt.ts` (`?kitchenDispatch=<level>`), art `public/business/cratedispatch/` built by `scripts/make-crate-dispatch-assets.py` from the gitignored `Crate Dispatch/`. Since 2026-11-27: the CARGO (`business/crateCargo.ts`, 140 items in 11 door colours; wishes from `restaurant/vanWishes.ts`; `DeliverySlip.tsx`; orders change pictures only, never the board) and TRAPPED CRATES from L23 (`trapCrates`, `crateProofFor`; `docs/planning/UNLOAD-THE-VAN-CARGO-PLAN-2026-11-27.md`). Cargo art: `scripts/make-van-cargo-assets.py` from the gitignored `Van Cargo Assets/` (crate skins by `crateSkinOf`, 9-sliced `SKIN_SIZE`/`SKIN_SLICE`, laid with hard-light over the door colour; `tag-*` door badges; `slip.webp` clipboard, paper box `SLIP_PAPER`). Details, assumptions and open questions: HANDOFF. Tests: `crate-dispatch-qa`, e2e `kitchendispatch.mjs` (+ `van-proof.mts`).
  - **The Kitchen's Mini-games sheet (developer 2026-11-17):** `business/miniGames.ts` (`MINI_GAMES`, `miniGameViews(save, level)` -> locked / ready / resting, `isMiniGameScreen`, `freePlayFirstLevel`; every unlock level read from the game's own constant), `components/kc/MiniGamesSheet.tsx` (opened by the Kitchen's 🎮 button `minigames-shortcut`; tiles `minigame-<id>`; since 2026-11-28 the fair-stall look of the developer's mock-up, in the sheet's earlier size (developer 2026-11-28, 'reduce the size of the minigames page to the older small page': a bottom sheet inside the Kitchen, not portalled, 560 px wide upright, at most 780 x 520 layout px and 92 % of the height on its side): tabs Mini-games / Cleaning, cards in unlock order, `FestivalCard` panel; art in `minigamesArt.ts` (`MG_ART`, `STRETCH`; every piece has a CSS fallback) built by `scripts/make-minigame-assets.py` from the gitignored `Mini-games Sheet Assets/v2/`; do not use CSS border-image for its stretched pieces (hairline seams when scaled)), `ScreensRouter.tsx` `leaveTo` (a game started from the Kitchen leaves back to it), `App.go` holds Kitchen Dispatch below Level 18 and Dessert Run below Level 20 (developer 2026-11-18). No money, stock, ledger, random or clock. Details: HANDOFF. Tests: `mini-games-qa`, e2e `minigames.mjs`.
  - **Mini-game clocks wait for the platform's pause (2026-11-27 deep check):** every timed game (Fridge Sort, Stock the shelves, Check the delivery, Fridge Check, Sauce Station, Unload the Van, Dessert Run, the oven) reads `usePaused()` (`story/usePausableTimeout.ts`) or `PauseManager.isPaused()` in its clock; a NEW timed game must too (Playgama: "pause gameplay, timers and audio"; the Bridge also sends the pause when the player switches away). Rewarded-ad day stamps must use the same day the check reads (`playDayOf` for mini-games: `calendar.businessDay` runs behind it from Level 10). Tests: `mini-games-qa` G1, `car-park-qa` E1-E6, e2e `minigamepause.mjs` (real Bridge pause via `platform._platformBridge._setPauseState`).
  - **The health inspector's visit (developer 2026-11-13):** `restaurant/healthInspector.ts`, plan `docs/planning/HEALTH-INSPECTOR-PLAN-2026-11-13.md`. `HEALTH_INSPECTOR_FROM_LEVEL` 13; `inspectorRows(save)` (cleaning tasks without phase chores: 1-2 warning, `CLEANING_FAIL_TASKS` 3 fail; expired food: fail; fridge at `FRIDGE_OVERFULL_SHARE` 95 %: warning; dish soap / cleaning liquid: warning); `gradeFor`; `inspectorAt(save, level, n)` -> "due" | "done" | null on `ServicePlan.inspector` ("due" blocks START); `runInspectorVisit` applies Grade A Hype (`gradeAHype`: 20 / 30 / 40) or the Grade C fine (`gradeCFine`: 5 % of `paidLevelReward`, whole dollars, one "inspection-fine" entry described `health-inspector:level-N`, only when affordable) and sets `nextLevel` (`VISIT_GAP` A 6 / B 4 / C 2). State `business.healthInspector` through `healthInspectorOf`. The Level 91 day-end inspection (`businessInspection.ts`) is unchanged. Tests: `health-inspector-qa`, e2e `precheckvisits.mjs`.
  - **Big-delivery bonus (2026-11-13):** `BIG_DELIVERY_HYPE_PER_BASKET` 10 (was 5), cap 20: the full bonus with three baskets or boards. RULE CHANGE 2026-12-26: `BIG_DELIVERY_HYPE_PER_DAY`, counted in days of food bought together (2 days +10, 3 days +20).

### Market needs: what today needs, highlighted (developer 2026-10-16)

- `restaurant/marketNeeds.ts` (read-only, from the game's own checks): for the current level's
  service — the Pre-Service Check's missing ingredients (buy = its Restock amount), its
  supplies and kitchen tools, tonight's closing supplies (tissues, deli wrap), the open cleaning
  jobs' supplies, the menu guests' extra stock, and the tools coming up ("soon").
- Every Market section (Ingredients, Smallwares, Tableware, Takeaway, Cleaning): needed cards are
  highlighted ("📌 Needed today · buy 2 packs · Need 28, have 0 · why"), listed first (today,
  tonight, menu guests, soon; the rest keep their order) and preset to the amount; supplies
  sections have "Buy everything needed"; Ingredients has a "Needed for today" group first;
  each tab shows its count. Restock › links (Daily Check) preset the packs.
- Quick restock (checked on every level, lb and kg): each line is exactly the Market price
  - 25 %; it covers the service's own orders only, which the sheet now says.
- **Which level (developer 2026-10-17):** a Level 10 shopping list opened the
  Market with nothing highlighted. `marketNeeds(save, levelId)` now plans for
  the open Pre-Service Check's level (App's `serviceCheckLevelId` → router →
  Shop → sections), else the current level, else the furthest unlocked — the
  first not played yet (`planningLevelId`). Before, it only read
  `currentLevelId` and showed nothing when that level was already played.
- With needed items a section opens on **All** (a tapped Buy no longer filters
  to one group and hides the rest); group chips carry a count; tools for the
  next levels get a "🔜 N items needed for the next levels" note; a Market tab
  with only next-level needs shows a gold badge. Ingredients open on All too
  (its "Needed for today" group first).
- Tests: `restaurant-market-needs-qa` (L1–L5); e2e `tools/e2e/marketneeds.mjs`,
  `tools/e2e/marketneedslevel.mjs` (the Level 10 flow; fails on the old build).

### Restaurant menu order, switch and price tip (developer 2026-10-16)

- Business → Menu lists dishes in the order the 150-level campaign brings them
  (`restaurantMenu.inCampaignOrder`): the level a dish joins the menu, then the level its
  recipe is first cooked, then the catalog. Turning a dish off never moves it.
- On / off is a toggle switch (`role="switch"`, `aria-checked`).
- From popularity 60 a tip suggests raising prices by (popularity − 50) ÷ 2.5 % over the
  suggested price (+4 % at 60, +12 % at 80, +20 % at 100). Guests already pay
  × (0.9 + 0.3 × popularity/100) of the menu price.
- **Menu price cap** (developer 2026-10-16, "so menu prices can't be exploited"): a dish
  sells for at most 1.5 × its suggested price (`businessMenu.menuPriceCap`,
  `MENU_PRICE_CAP_MULTIPLIER`), the point where classic Business Mode already calls a menu
  overpriced (`pricingDelta` −3).
  - `setMenuPrice` saves a higher price AT the cap (`capped: true`); 0 and the cap itself
    stay allowed.
  - `menuPriceFor` (the one price resolver, also behind `businessDishPrice`) reads a saved
    price above the cap (an old save) as the cap, so payment, margin and popularity never
    see more.
  - A menu guest pays at most cap × 1.2 (popularity 100). The + button stops at the cap and
    the card shows "max $X" / "max price"; a capped tap says so.
  - Tests changed to the new rule: `business-wtp-qa` B/C/D/E/I/O, `business-menu-qa` D2,
    `business-pnl-qa` G and `business-service-qa` N used prices above the cap (e.g. 2000¢
    on the 900¢ salad, cap 1350¢); they now use in-cap prices with the same intent and
    exact expected values. A price still has no demand effect in the restaurant.
- Tests: `restaurant-menu-order-qa` (C: the cap on all 48 menu dishes, old saves, UI);
  e2e `tools/e2e/restaurantmenu.mjs` (5: + stops at the max price).

### The Second Floor — automated food hall (developer 2026-10-16)

- **Code:**
  - `src/game/restaurant/secondFloor.ts` (logic);
  - `src/components/kc/restaurantMap/SecondFloorView.tsx` (map, same CSS as the first
    floor);
  - art `public/restaurant-map/second-floor.webp` (source `art-source/second-floor-food-hall.png`).
- **Unlock** (early game phase 4, developer 2026-10-26: everything by Level 5 — the floor and
  every station now open at **Level 5**; the text below is the 2026-10-16 design). Since the
  release candidate (2026-10-26) a station's map panel shows the shortfall ("$400.00 · need
  $X more") and, when no Floor Server would run it, "Earns once a Floor Server runs it":
  players can **visit the floor from Level 10**
  (`SECOND_FLOOR_OPENS_AT`). The first-floor map shows "⬆ 2nd floor"
  (`data-testid="upstairs"`), or "🔒 2nd floor · Lv 10" before then. **Every station goes
  on sale at Level 60** (`STATIONS_OPEN_AT`) and stays locked until it is bought, like the
  first floor: the pill reads "🔒 Lv.60" before L60, then "🔒 $price". No staff can be hired
  before a station is owned (`noStations`). The test switch (`npm run dev` or `?floor2`)
  opens only the floor, never a station.
- **Economy plan** (developer 2026-10-16; `scripts/second-floor-economy-sim.mts`, QA section P).
  Prices follow payback in staffed earning hours: buying ≈ 40 h, Lv 2 ≈ 100 h, Lv 3 ≈ 200 h,
  each later station 15 % slower. Fast start, slow finish: the floor matters during the
  campaign but doesn't flood money after it. All on sale from L60:

  | Station   | Buy    | Lv 2   | Lv 3   | $/h at Lv 1 / 2 / 3 | Payback (h) buy / Lv2 / Lv3 |
  | --------- | ------ | ------ | ------ | ------------------- | --------------------------- |
  | Coffee    | $400   | $600   | $1,000 | 10 / 16 / 21        | 40 / 100 / 200              |
  | Drinks    | $550   | $800   | $1,400 | 12 / 19 / 25        | 46 / 114 / 233              |
  | Pizza     | $750   | $1,150 | $2,100 | 14 / 23 / 31        | 54 / 128 / 263              |
  | Burger    | $1,000 | $1,450 | $2,600 | 17 / 27 / 36        | 59 / 145 / 289              |
  | Ice Cream | $1,300 | $1,750 | $3,200 | 20 / 31 / 41        | 65 / 159 / 320              |
  | Hot Food  | $1,550 | $2,300 | $3,850 | 22 / 35 / 46        | 70 / 177 / 350              |
  - Storage 8 / 9 / 10 h (Lv 1/2/3): checking in twice a day pays.
  - Floor Server $400 (max 3, runs 2 stations), Floor Cleaner $300 (max 2, per 3 stations).
  - Whole floor $29,550; $200/h fully upgraded. First machine + server $800.
  - Sim (reinvesting its own takings from L60): complete on day 23.5 with 2 check-ins a day
    (day 47 with 1, day 17 with 4); $12.6k earned by day 18 (a 5-levels-a-day player's
    campaign end); then about $4k a day.

- **Market · Second Floor** (`kc/MarketSecondFloor.tsx`, Shop category `second-floor`,
  restaurant build): the six machines (buy, payback), their upgrades and the Floor Team, through
  the same `App.secondFloorAction` as the floor's panel (one debit, one ledger entry each). The
  Pickup Counter's "Machines, upgrades & team in the Market" opens it (`openMarketSecondFloor`).
  Collect stays on the floor. e2e `tools/e2e/marketsecondfloor.mjs`.
- **Money:**
  - real time (`Date.now()`); min(cap, rate × hours);
  - a clock set back earns 0;
  - the Pickup Counter's **Collect** pays everything with ONE `automation-income` ledger
    entry and restarts every clock;
  - buying and upgrading are all-or-nothing (`debitWallet`), one `automation-purchase` entry
    each;
  - an upgrade first banks the income already earned.
- **Floor staff** (developer 2026-10-16): permanent, one-time hires, no wages (`FLOOR_STAFF`).
  - **Floor Server** $400 (max 3): runs 2 stations; an unstaffed station earns $0 and shows
    "Needs a server".
  - **Floor Cleaner** $300 (max 2): keeps 3 stations' tables clear; each missing cleaner costs
    25 % of the takings.
  - Hiring and buying a station both bank what the floor already earned first, so staffing
    never changes past hours.
  - One `automation-purchase` entry per hire.
- **Floor life** (developer 2026-10-16), the idle-game animation:
  - logic `src/game/restaurant/floorLife.ts` (pure, seeded, no money or save): `floorCast(floor)`
    builds the cast from the **working** stations (owned and run by a Floor Server);
    `timeline(stops)` turns a route into keyframe percentages; spots in `FLOOR_SPOTS`
    (map percent, measured on the art);
  - **servers** (one per 2 working stations, never more than hired) walk machine → Pickup
    Counter with that station's food; **guests** (2 per working station, at most 10, a seat
    each) come in the door, pick up at the counter, sit and eat, then leave; **cleaners** (as
    hired) wipe the tables with a 🧽; a "+$" pops at the counter while the floor earns;
  - an empty or unstaffed floor is quiet;
  - `FLOOR_LIFE_ALWAYS_PREVIEW` (false; was on for the developer's testing) plays the full
    preview without buying anything;
  - **testing preview:** only with that flag (`FLOOR_LIFE_PREVIEW`: every station working, 3
    servers, 2 cleaners); only the drawing changes, never the save, the locks or the money;
  - view `components/kc/restaurantMap/FloorLife.tsx`: inline CSS keyframes, transform and
    opacity only, no library; aria-hidden, `pointer-events: none`; hidden by the game's Reduced
    Motion setting, like the first floor's guests. Since 2026-11-07 the people are PAINTED
    (see "Painted people" below); the old SVG puppet (`restaurantMap/GuestPoses.tsx`) is the
    fallback when a sheet fails to load.
  - **Painted people** (NPC realism, developer 2026-11-07; HANDOFF has the details):
    `restaurant/peopleLooks.ts` (35 looks: first-floor staff, the 12 regulars, 8 generic guests,
    4 floor servers and 4 floor cleaners; gender, age, size, pace; seeded `pickLooks`,
    `guestLookFor`), sheets `public/people/<id>/{a,b,bust}.webp` from `scripts/make-npc-assets.py`
    (source `NPC Assets/`, local only), `FloorLife.tsx` `MapCast` (pose stack switched by
    keyframes: facing, carrying, seated, work poses; z-index follows y), `restaurant/guestLife.ts`
    (the first floor's 7 guests: a food blogger, a businessman and an affluent diner, a family of four; routes per art stage from `restaurant/guestWalk.ts`: table centres per artwork,
    A* around every cloth and chair, own chair reached through its own table; nine more customer looks since 2026-11-08), `GuestPoses` `look` / `face` (the dining room), `CustomerBust`
    (the regulars' faces on the order cards). Tests: `npc-sprites-qa`, `guest-walk-qa`; e2e `npcpeople.mjs`.
  - **The street door, the waiter's dish** (developer 2026-11-26; HANDOFF has the details): the door's open gap is measured per plan (`guestWalk.ts` `DOOR_GAP_TALL` / `DOOR_GAP_WIDE`, about 4 to 6 %); guests use `doorLanes` inside it, in and out, through a vertical gate; `floorLife.ts` `facingOf` decides sideways only for a clearly sideways walk; the first floor's Server walks an A* route around the tables; the Second Floor's Servers follow the corridors; `restaurant/mapDishes.ts` gives each "pick" stop a `dish` token (a `dish:<recipe id>` from the active menu, `mapDishIds`, or a station's emoji) and `FloorLife.tsx` draws that dish's painted plate on the tray in the carrying poses (CSS `.floor-dish`) and in the guest's bubble. Tests: `npc-door-dish-qa`; e2e `npcwalk.mjs`.
  - Tests: `restaurant-floor-life-qa`; e2e `restaurantsecondfloor.mjs` check 3c.
- **First-floor staff life** (developer 2026-10-16): `restaurant/staffLife.ts` +
  `restaurantMap/StaffLife.tsx`, drawn by the shared `MapCast` (FloorLife.tsx).
  - **Who:** the **Old Chef** (from the intro) is always at the range. Each of the six real
    roles (`BusinessStaffRole`) shows only when hired AND it has work: Line Cook, Prep Cook,
    Head Chef, Manager (seated at the desk) when hired; the Server when hired and the dining
    room is open, with the service counter's cashier at its computer (the game has no cashier
    role). No toilet-cleaner role: the Cleaner does the restroom.
  - **The Cleaner really cleans:** they are in the restroom only when hired, assigned the
    restroom, and a routine restroom job they can do is open (`cleanerRestroomJob`, with its
    tools and supplies). They stand at the fixture with the job's icon for `CLEANING_SECONDS`,
    then App `cleanerCleans` runs `cleanTask(…, "cleaner")` (real supplies, counted in
    `byCleaner`); with nothing left they go.
  - **Six maps:** one artwork per kitchen stage (`kitchenMapArtStage`); `STAGE_SPOTS` holds the
    measured spots per stage (range, aisles, counter computer, two tables, office chair); the
    restroom (`RESTROOM_STOPS`) is the same on all six.
  - `FLOOR_LIFE_ALWAYS_PREVIEW` (false since the developer's testing ended) plays the full
    preview on both floors; the `?floor2` switch no longer adds people.
  - Tests: floor-life QA sections F/G/H; e2e `tools/e2e/restaurantstafflife.mjs`.
- **Economy:** extra on top of the campaign economy (developer decision); not counted in the
  $100k–$150k completionist target.
- **Save:** `SaveData.business.secondFloor = { stations: { [id]: { level, lastCollectAt } } }`,
  optional; absent = nothing owned.
- **Tests:** `restaurant-second-floor-qa` (catalog, accrual / cap / clock, buy / upgrade,
  collect once, saves); e2e `tools/e2e/restaurantsecondfloor.mjs` (L9 locked, L10 visit with every station
  locked, L60 all on sale, buy,
  +2 h collect once, reload, Downstairs, widths 320 / 390 / 768).

## 7. ECONOMY RULES

### Starting wallet $0 (developer 2026-10-26)

A new save opens with **$0** (`DEFAULT_SAVE.credits`; was $1,240): the player earns everything
from Level 1 (≈ $200 after L1). No ledger entry (it is the opening cash, as before). Old saves
keep their wallet (a loaded save always carries `credits`). Nothing early needs money the
first level hasn't paid; a short service is covered as before (rewarded ad or supplier
credit). Restaurant L150: completionist $130,478 (−$2,438 vs phase 4), saver $266,442
(−$1,240), prudent $131,426; the prudent $350 floor holds from when its $500 reserve is first
earned (`minCashAfterReserve`). Classic sims: −$1,240 to −$1,260. The frozen campaign figure
(Net $101,005) is unchanged.

### Gift streak rewards (developer 2026-10-21)

New money, approved: taking the free daily gift on consecutive days builds a
7-day streak (`daily/giftStreak.ts`). The gift that is the week's **Day 3**
also pays a fixed **$100**; **Day 7** pays a fixed **$300** (5× the largest
daily gift). Each is one "daily-reward" ledger entry
(`knifecraft-gift-streak-day<3|7>-<day>`) written in the SAME save as that
day's gift (`takeDailyGift`), and never twice: the gift can only be taken
once a day and the reward only when no entry for that day exists. The day
after Day 7 starts a new week; a missed day starts a new streak at Day 1 —
nothing is charged or taken back. At most $400 a week; the daily gift
($20–$60), order pay, tips and the Replay Bonus are unchanged. The ledger
now keeps gift and streak entries 9 days (was 36 h for the gift) — they are
the streak's only record; no save field.

### Customer tips (developer 2026-10-21)

A tip is real money on top of the frozen campaign economy, like the ad bonuses:
the frozen baseline is for a player who never earns one. The rule
(`economy/customerTips.ts`), with no random numbers anywhere:

- only a campaign order paid for the FIRST time — the settlement's own
  `isReplay` / `mayPayOrder` gate, so a replay can never tip and no order tips
  twice; an order that paid nothing never tips;
- only a Masterful dish (95+: CutEvaluator's grade of the very score the
  settlement used);
- only the 1-in-3 orders picked by a fixed hash of level + recipe + the order's
  place in the level (FNV-1a with murmur3's finalizer — plain FNV-1a picked
  40.5% of the real campaign, outside chance for one in three);
- 10% of that order's own pay, in whole dollars, at least $5.

App credits it in the SAME save as the order's settlement, as its own
`customer-tip` ledger entry (an income category, "Customer Tip"); the settlement
and its `campaign-settlement` entry are unchanged. Over the real 150-level
campaign 71 of 242 paid orders can tip, tips run $12–$68, and if EVERY order
were Masterful they would add $2,151 (1.79%) to campaign income —
`phase2-qa` C9 keeps it at or under 5%.

### Ad bonus money (developer 2026-10-18)

The six ad bonuses (§2) are extra, on top of the campaign economy, like the
Replay Bonus: the frozen baseline and the $100k–$150k completionist target are
for a player who watches nothing (that player gets only the free daily gift,
about $460 over the campaign). A player who takes every offer every day at 10
levels a day ends about $19.5k (14.8%) richer; `ad-bonuses-qa` F1 keeps it
≤ 20%.

### Economy for the 150-level campaign (developer 2026-10-16)

- **Level rewards:** `paidLevelReward` → `curatedLevelReward`,
  `round(50 + 3.1 × (n − 1))` dollars by the new level number; L2 practice $0;
  L150 keeps its stored $5,000. First clears total $46,585 (was $46,318, with a
  zig-zag from the old 250-level bands).
- **Achievements** (`progression/achievements.ts`, shown by
  `kc/Achievements.tsx`): `achievementsFor(save)` = every `MILESTONES` entry
  (same id, same reward) + reward ladders with `ach-<key>-<target>` ids:
  recipes 10/25/50/100/150/all ($200 / $500 / $1.5k / $3k / $5k / $8k), knives
  3/all ($300 / $4k), boards 3/all ($300 / $3k), kitchen stages 2/4 ($2k / $5k),
  services 25/50/100/150 ($500 / $1.5k / $4k / $6k), spotless 1/10/25/50/100
  ($100 / $600 / $1k / $2.5k / $5k), spotless streak 3/7/25/50/100 ($150 / $300 /
  $1k / $2.5k / $5k), pieces washed 100/500/1000/2000 ($500 / $1.5k / $3k / $5k),
  dine-in guests 100/250/500 ($1k / $2.5k / $5k), restaurant days 10/20
  ($1k / $2.5k), daily streak 3/7 ($300 / $700), Endless stars 100 ($10k, after
  the campaign).
- **Collect:** `collectAchievement(save, id)` — reached and unclaimed → credit +
  ONE `milestone-reward` ledger entry (description = the id) + id pushed to
  `economy.claimedMilestoneIds`; otherwise `unknown` / `notReached` / `claimed` /
  `automatic`. `collectAllAchievements` is used by the sim. The App grants only
  the Family Legacy by itself (`grantEarnedMilestoneRewards(save, legacyOnly)`);
  it announces each newly collectable reward once. The Kitchen rank badge, the
  Progress entry and the nav badge show the money waiting. Old saves: anything
  already paid or waived by the V2.5 migration stays claimed.
- **Measured (sim, `economy-final-sim` / `restaurant-final-economy-qa`):**
  completionist Local $132,466, Wholesale $132,664, Premium $133,854 (150/150,
  supplier credit 4 uses, $138 in total); prudent ($500 reserve) $132,473, lowest
  $432 after L10, no credit; never collects $7,662 (150/150, no soft-lock). The
  Second Floor is extra on top and not simulated.
- **Still pinned to the 250-level game** (fail until re-baselined): see HANDOFF.

### Economy V2 is frozen (with the approved V2.5 completion-reward change)

Locked Campaign baseline (enforced by `economy-v2-final-qa`):

- (91 levels, re-recorded 2026-11-25 after the coconut and mango audit (six more paid Peel steps): Revenue 51,740 · Completion Rewards 243,953 · COGS 11,373 · Quality 1,048 · Net 285,368; after the technique-realism audit (four dishes cut a fresh second piece): 51,345 / 243,953 / 11,373 / 1,040 / 284,965; 2026-11-08 (the first-20-levels dishes): 51,275 / 243,953 / 11,317 / 1,040 / 284,951; 2026-11-07: 51,560 / 243,953 / 11,337 / 1,047 / 285,223; the 148-level figures were 69,925 / 245,138 / 16,604 / 1,415 / 299,874; the 150-level figures were) Revenue 69,110 · Completion Rewards 46,585 · COGS 16,092 ·
  Quality Bonus 1,402 · Honest Chef Net 101,005 — the 150-level campaign,
  recorded 2026-10-17 (developer's approval of the re-baseline). The
  250-level figures were 165,140 / 77,581 / 37,620 / 3,315 / 208,416.

(Completion Rewards were 330,691 and the net 461,526 before Economy V2.5;
that one line changed by the approved rebalance below. Nothing else moved.)
Any unexplained change is a regression. Investigate; never just update the
expected values.

### Economy V2.5 — Final Wealth (approved rebalance)

Goal: a completionist finishes Level 250 owning everything with
$100k–$150k left (simulated: **$111,405** with occasional Business days;
$109,534 campaign-only). `scripts/economy-v25-simulation.mts`,
`scripts/economy-v25-qa.mts` and `scripts/economy-final-qa.mts` prove it
with the real functions.

- **Level rewards** — `levels/levelRewards.ts` `paidLevelReward(level)` is
  the ONE rule for what a level pays (stored `reward.coins` untouched):
  100% L1–20, 90% 21–40, 75% 41–60, 60% 61–80, 50% 81–100, 40% 101–120,
  30% 121–160, 20% 161–200, 15% 201–249, 100% L250. Payout, Kitchen/Journal/
  Preparation displays, Progress, Endless and the Replay Bonus all use it.
- **Restaurant Development** — kitchen tiers are bought, in order, once
  their level is reached: Growing $20k (L21), Established $25k (L41),
  Neighborhood Café $25k (L51), Flourishing $30k (L71), Grand $35k (L91)
  = $135k (`KitchenUpgradeManager.purchaseKitchenUpgrade`, ledger
  `kitchen-investment-purchase`, Kitchen Upgrade screen). Save version 3:
  older saves keep every tier their level had earned
  (`migrateKitchenDevelopment`).
- **Milestone rewards** — the 22 Progress milestones each pay once
  (`progression/milestoneRewards.ts`, $38,200) and Level 250 pays the
  **Final Reward (Family Legacy) $50,000**, unscaled. "Completed" is
  derived from the save; "claimed" is `SaveData.economy.claimedMilestoneIds`
  (plus the never-trimmed `milestone-reward` / `family-legacy` ledger
  entries). Only reached AND unclaimed milestones pay, on every `persist`
  and on load.
- **Economy migration** — `SaveData.economy` (`economy/economyState.ts`,
  `version` = ECONOMY_VERSION 1). A save without it predates V2.5 and is
  migrated ONCE in `SaveManager.load` (`progression/economyMigration.ts`,
  written back immediately; idempotent): balance, items, kitchens and
  Business untouched; milestones it had already reached are claimed
  WITHOUT payment (`waivedMilestoneIds` — no retroactive ~$85k windfall);
  lifetime totals are reconstructed from what the save records.
- **Historical accounting** — `economy.lifetime` is the exact running
  total of every ledger category (updated by `appendLedgerEntry`, never
  trimmed). Progress's "Level rewards earned" / "Invested in your
  restaurant" / milestone figures read it — never today's rates. An old
  save's level rewards = the stored rewards it was paid in full; its free
  kitchens count $0. The reward-curve chart is the one current-rate
  figure and is labelled so.
- **Endless Service** — unlocks after Level 250 (`isEndlessUnlocked`);
  pays each service level's `paidLevelReward`, capped $600/day.
- **Business scale** — inspection fines $55 / $105 (Chicago schedule ÷5);
  staff paid for a 2-hour service shift (cleaner 1.5 h). Ingredient prices
  are per ingredient (`business/businessPricing.ts`, ~65% of 2026 U.S.
  retail, e.g. potato $0.60/lb, tomato $1.00, salmon $6.50, ribeye $9.50);
  menu prices follow at 30% food cost of the Economy V3 per-component basis
  (`businessMenu.menuPriceBasis`, unchanged). Since 2026-10-08 a plate uses
  REALISTIC PORTIONS (`business/ingredientMeasures.ts`: one serving per
  physical item prepared — a 0.3 lb tomato, 0.025 lb of garlic, a quarter
  loaf; peel → halve → slice of one onion is one onion), so the real food
  cost (`recipeCostBasis`, what the P&L sees) is ~10 % of the menu price.
  A no-staff Business nets ~$70/day (before the realistic portions);
  hiring staff is currently a net cost (their popularity/discount effects
  earn less than their wages).
- **Business menu = 48 dishes**, and every one of the 57 ingredients is used
  by at least one (enforced by `business-dish-catalog-qa` A4). 13 were added
  for that: 7 on existing "A" recipes, 5 on "B" campaign recipes re-graded
  to "A" as genuine dishes (beet & orange, sweet potato hash, peach &
  cheddar board, kiwi & watermelon, strawberry & grape), and **Ribeye with
  Herb Butter** on the one Business-only recipe
  (`BUSINESS_ONLY_RECIPES` in `campaignRecipes.ts`, found by
  `getCampaignRecipe`; kept out of `CAMPAIGN_RECIPES`, so the campaign stays
  frozen at 221 recipes with no butter). New "Dessert" category.
- **Market = purchase, Inventory = stock control, Business = performance.**
  Five bottom-bar sections: Kitchen · Market · Inventory · Business ·
  Progress (`NAV` in `Kitchen.tsx`).
  - **Market → Ingredients** (`MarketIngredients.tsx`) is the ONLY place
    Business stock is bought: all 57 in category groups, today's supplier
    event, contract and Prep Cook pricing through `purchaseQuote`
    (BusinessInventoryManager — the SAME verdict `purchaseIngredient`
    makes, on top of `todaysUnitCost`). Each card shows the wallet effect
    before the tap — "$1,332 → $1,327", from 25 units "You'll have $X
    remaining", "Not enough money — need $X more.", or "Not enough fridge
    space. You have N units of fridge space left."
  - **Inventory** (bottom bar, screen id `inventory`,
    `kc/inventory/InventoryScreen.tsx`) answers "what do I have?" — EVERY
    kind of stock — and has NO purchase controls. A switch at the top picks
    **🥕 Ingredients** (food in the fridge, below) or **🍽️ Supplies**
    (`InventorySupplies.tsx`, screen id `inventory-supplies` opens on it).
    The Ingredients view, in order:
    - header + wallet, "Fridge: <model> · used / capacity";
    - summary cards: Total Stock (units, stock value), Running Low
      (`lowStockItems`), Expiring Soon (`expiringSoon`), Ready to Cook
      (`menuReadiness`, x / 48);
    - Needs Attention, grouped most urgent first (Expired · Spoils tonight ·
      Running low · Low for today's menu · Expiring soon), first group open,
      3 rows each + "View all", every row with Restock →;
    - the physical fridge (below);
    - Ready to Cook + Most needed ingredients;
    - All Inventory: filters (All + the 7 Market groups), sort (Status —
      needs attention first — Quantity, Freshness, Value, Name), compact
      cards (qty, average cost, value, freshness, today's menu need,
      status, Restock →);
    - Stock analytics (stock value, stocked x/57, fridge usage, waste);
    - links: Restock in Market → (`openMarketIngredients` →
      `shop-ingredients`, optionally preselecting the ingredient), Upgrade
      Refrigerator → (Business → Equipment), View Business Performance →
      (Business → Overview).
    - Tapping a crate or card opens a detail sheet above the bottom bar: in
      stock, freshness, days remaining, average cost, stock value, today's
      requirement and what's left after today's service (only for menu
      ingredients, from `menuDemand.perDay`), used by.
  - The view model is `business/inventoryView.ts` (`InventoryItemView`,
    `InventorySummaryView`, attention groups, `sortInventory`) over
    `fridgeView.ts` + `inventoryAnalytics.ts`. Statuses come from ONE rule,
    `business/inventoryStatus.ts` (expired › spoils tonight › critical ›
    expiring › low › healthy), with no threshold of its own: days left from
    perishability (≤ `EXPIRING_SOON_DAYS` = expiring), low =
    `lowStockItems`, critical = low that can't cover one average order
    (`dishesLeft < 1`). Each status shows a marker AND a word.
  - The Supplies view: summary cards (Supplies on hand x/52 lines, Stock
    value at cost basis, Running low, Takeaway orders covered =
    `packagingOrdersCovered`, the smaller of containers and bags on hand);
    Needs Attention kept short (one "Packaging covers N of today's M
    orders" alert, then only packaging lines you stock that `isLowSupply`
    flags, 3 + View all); Smallwares · Tableware (cutlery, crockery,
    glassware) · Takeaway (parcels: containers, boxes, bags) with group
    filters and the stock list (Low / In stock / Owned / None, marker +
    word); "Restock … in the Market →" (`openMarketSupplies`).
  - **Business** (6 tabs: Overview · Equipment · Staff · Suppliers · Menu ·
    Operations) answers "how is my restaurant performing?". ALL staff lives
    in Business → Staff: the waged team (6 roles) and the **Kitchen
    helpers** (`KitchenHelpers.tsx` — Prep Assistant $3,000 L20, Quality
    Chef $6,000 L45, Kitchen Assistant $4,000 L65; one-time, no wages;
    same `App.buyStaff` → `StaffManager.buyStaff`, one "staff-purchase"
    ledger entry). The Market has no Staff tab (developer request);
    `business-ux-qa` S9, `progression-preview-qa` A4, e2e `staff.mjs`. Overview adds
    "Today at a glance" (orders, revenue per dish, margin — from today's
    P&L and `ordersServed`); Operations holds Best-selling dishes
    (`dishSales`, from "business-revenue" ledger entries), Supply
    purchasing (per section: spent, Market orders, saved vs retail;
    packaging used by orders), Ingredient purchasing (`purchasingStats`)
    and Ingredients used (`ingredientConsumption`) — moved from the old
    Business → Inventory and Business → Supplies tabs, which no longer
    exist (no `business-inventory` / `business-supplies` routes; inventory
    alerts open `inventory`). The last completed day's full P&L is
    `lastDailyPnL`; the latest 30 completed days are kept in the optional
    `business.finance.history` (`business/businessDayHistory.ts`, written
    only by `closeBusinessDay` from the day's own DailyPnL + orders served;
    a save without it has an empty history) and listed on Operations ("Last
    30 days"). There are no weekly/monthly roll-ups beyond that.
  - The daily accumulator's `inventoryPurchases` counts purchases (one per
    "inventory-purchase" ledger entry; old saves migrate it as 0).
- **HARD RULE — Inventory is read-only.** The Inventory screen (the
  physical fridge included) is a read-only representation of the player's
  actual saved inventory. It must never keep its own stock, prices, money,
  freshness or any other economy state (only view selections: filter,
  sort, the open item); every figure comes from the existing save/economy
  systems (`business.inventory`, perishability, pricing,
  `RefrigeratorManager`, the ledger). Market is the ONLY place ingredients
  are bought; Business → Equipment is the ONLY place fridge upgrades and
  repairs happen. Flow: Market buys → Inventory observes → Menu consumes →
  Business analyzes → Equipment improves capacity/operation. Guarded by
  `business-ux-qa` S8, `inventory-market-qa` 1, `fridge-view-qa` H1/I1 and
  `inventory-screen-qa` R1–R4.
  - The ONE exception: **Throw Out Expired** (`business/discardExpired.ts`,
    a two-step confirm under Needs Attention). It runs End Business Day's
    own sweep early: only expired entries go, valued with the same
    multipliers, recorded as waste (spoilage totals + the day's
    `discardedQuantity` / `discardedValue`, which End Business Day adds to
    its sweep for the inspection and the P&L waste line). No credits move,
    no ledger entry. Guarded by `inventory-screen-qa` D1–D5 and e2e
    `inventory.mjs` 7b.
- **Physical fridge** (refrigerator UI handoff, a UI integration — not
  V3-17) on the Inventory screen: `kc/inventory/fridge/PhysicalFridge.tsx`
  - `.css`, fed by the read-only adapter `business/fridgeView.ts`. An open
    reach-in: Dairy & Tofu on the top shelf, Vegetables in the middle, Meat,
    Fish & Bread low, Fruit and Greens & Herbs crisper drawers, Butter and
    Aromatics in the door (production has no eggs, sauces or oils, so no egg
    tray or sauce rack). One crate per ingredient (quantity, aggregate
    freshness from the weighted `purchaseDay`, days left); production tiers
    (Basic 40 / Commercial 80 / Professional 140, prices from
    `refrigeratorDefinitions`), drawn after the developer's design
    references (refrigerator handoff `design-assets/`, CSS only — the 3 MB
    mockups carry sample numbers and are not shipped): **Basic** a vintage
    cream-enamel single-door with its door open on the right; **Commercial**
    a stainless two-door reach-in (two compartments, both doors open: Butter
    left, Aromatics right); **Professional** three compartments (Dairy +
    Meat/Fish/Bread · Vegetables · Greens + Fruit drawer). Food sits in
    wooden crates (1–3 pieces shown by quantity) with cream tags, zone names
    on wooden signs, glass shelves and crisper drawers. Every shelf and drawer
    holds at least two crates per row (developer: arrange two to a row rather
    than make the fridge taller): steel compartments are 214 px, Basic crates
    shrink to 64 px on narrow phones (set on `.kcf-unit` — a container query
    can't style its own container), and drawers sit side by side only while
    each still fits two crates, otherwise they stack full width
    (`fridge.mjs` check 9). Its header shows the
    model, used / capacity, units available and the cooling line, a status
    from the real condition ("Refrigerated" / "Needs service" / "Broken"),
    never a temperature (the game does not simulate degrees, so no °F/°C may
    appear), and "Upgrade / Service / Repair Refrigerator →" (Business →
    Equipment, `business-refrigerator`, which owns `purchaseRefrigerator`
    and maintenance). The fridge is display only: a tap calls `onSelect`
    (the Inventory screen's detail sheet). The Basic always fits its frame.
    On a phone (below the 768 px breakpoint) a steel model wider than its
    frame shows ONE door or compartment at a time (task #14): "‹ name n / N
    ›", 48 px buttons, a sideways swipe or mouse drag (never opening an
    item), page dots, opening on the first compartment; vertical scroll
    still works. On a tablet/desktop the wide steel models pan sideways
    inside the frame ("›" cue + "Swipe to see every door →", touch and mouse
    drag) without blocking vertical scroll. A "Show the whole fridge" / "One
    door at a time" toggle switches wherever it doesn't fit. Same crates,
    data and actions in both views (`fridgepager.mjs`).
    The door handle is decorative (`pointer-events: none`, in the door's own
    18 px edge). Business → Equipment's cards use the same small drawings
    (`FridgeMini`) and show the capacity gain (▲ +40). Unknown inventory ids
    are listed, never dropped. `HANDOFF_INGREDIENT_ID_MAP` maps the
    handoff's 57 ids.
    QA: `fridge-view-qa`, `inventory-screen-qa`, `tools/e2e/fridge.mjs`,
    `tools/e2e/inventory.mjs`.
- **Recurring caps** — Replay Bonus 20% of the paid reward, $10–$200,
  3/day; Endless $600/day; Today's Special $50/day.
- **Wallet invariant** — `economy/wallet.ts`: credits are whole cents and
  never < 0. Every expense is all-or-nothing (`debitWallet` or the
  manager's own balance guard); App `persist` and `SaveManager.save`
  refuse a wallet that breaks the invariant. No debt, no bankruptcy.

### Economy V3 (Business Mode)

All V3 phases (V3-1 … V3-16) shipped in the release candidate. V3 lives in
`SaveData.business` (`BusinessState`) — extend it; never add another
top-level save field, save file, wallet, ledger, registry, engine or event
bus. Campaign must never require any Business system (inventory,
refrigerator, perishability, pricing, contracts, supplier events, salaries,
equipment condition, inspections, fines, operating costs).

### Business Supplies (separately authorized extension — not V3-17)

Master spec §25. V3's phase sequence stays closed; this is its own scope
with its own gates.

- **Catalog** — `business/businessSupplies.ts`: 52 lines.
  - Culinary smallwares 18, tableware 17, takeaway packaging & hygiene 17
    (dish soap and cleaning liquid added by Unified Restaurant phase G, in
    "Securing & hygiene"; their prices are from WebstaurantStore's listing
    on 2026-10-04 — re-check them in the economy pass). A bottle line is
    "low" only with no bottle in stock.
  - Every retail pack price comes from a WebstaurantStore product page
    (retrieved 2026-10-02, recorded per line and in §25).
  - Game price = round(retail × 0.65), the ingredient rule.
  - No prep knives or cutting boards (they stay in Knives / Cutting
    Boards). Never ingredients, never in the fridge.
- **Data** — `SaveData.business.supplies` = `{ stock: { id: { units,
costBasis } }, lifetime per section }`.
  - New and old saves start empty (no prototype opening stock).
  - `migrateBusinessSuppliesState` in `SaveManager.load`.
- **Purchase** — Market only (`MarketSupplies.tsx` → App `purchaseSupply`
  → `BusinessSuppliesManager.purchaseSupply`).
  - All-or-nothing: known id, 1–99 whole packs, funds.
  - Then exactly ONE ledger entry and one persist.
  - Smallwares and tableware: `supply-equipment-purchase`, capital
    (`capitalExpenditure`), never used up.
  - Packaging: `supply-packaging-purchase`, a stock asset with its own
    `packagingPurchaseCost` accumulator/lifetime line. Ingredient
    purchasing analytics stay food-only.
- **Packaging use** — every served Business order uses one container and
  one carry bag (priority lists, first in stock), inside
  `serveBusinessOrder`.
  - Their cost basis is added to that order's COGS.
  - None in stock: none used, never blocking.
- **Inventory → Supplies** (`kc/inventory/InventorySupplies.tsx`, screen
  `inventory-supplies`) is monitoring only:
  - on hand, stock value (cost basis), running low, takeaway orders
    covered;
  - low packaging (below today's customers) and packaging coverage;
  - the stock list;
  - "Restock … in the Market →" (`openMarketSupplies` → `shop-supplies`).
  - Spending (spent, saved vs retail, used by orders) is on Business →
    Operations ("Supply purchasing").
- **Saved vs retail** = retail value − paid: a display metric, never money.

### Safety, determinism, ledger, migration

- Never allow credits < 0, inventory < 0, storage capacity < 0, negative
  menu price / equipment condition / popularity. No debt, no permanent
  bankruptcy, no economic soft-lock.
- Business Mode is deterministic: no uncontrolled `Math.random()` for
  prices, supplier events, spoilage, popularity, demand, inspections,
  failures or money — use the seeded generator.
- Every real wallet movement has exactly one ledger entry; failed
  transactions create none. Opening cash + signed ledger = closing cash.
- Preserve old saves (no `business` field, older V3 shapes, legacy
  settings keys). Never discard known fields; use the nested migration
  pattern in `SaveManager`.

---

## 8. NEVER CHEAT THE TESTS

Never delete a failing test, weaken an assertion, change expected values to
make a test pass, skip a regression suite without documenting why, suppress
or hide console errors, bypass the ledger / SaveManager / wallet /
PlayablesSDK, create fake success states, or claim a browser test or
simulation that did not happen. Pre-existing stale tests are documented,
not silently removed.

---

## 9. STORY SYSTEM (current state)

- Opening intro = the painted cinematic: `src/game/story/introCinematic.ts`
  (data: 7 scenes 1/2/3A/3B/3C/4/5, 13.6 s incl. a 0.8 s push into the
  tomato that fades into the already-running Level 1) played by
  `src/components/kc/story/CinematicIntro.tsx` (one rAF clock, taps step
  one line/scene, 250 ms tap guard, pause-aware, reduced-motion fallback).
- **SKIP ›** (top-right, 48 px, after 1 s) is the only early exit.
  Finishing and skipping share one completion path
  (`CinematicIntro.finish` → `App.completeIntro`) that sets only
  `story.introDone = true`, once. `StoryOverlay` still plays the finale.
- **Story pause** — the finale's beat timers and the milestone banners'
  dismiss timer count unpaused time only (`usePausableTimeout` over
  `game/story/pausableCountdown.ts`, following `PauseManager`); while
  paused their CSS animations freeze (`kc-story-paused`) and finale taps are
  ignored. The finale's last button, "BACK TO THE KITCHEN", ends on the
  Kitchen home screen (`App.finishFinale`; developer decision #21). Every
  path that plays the finale has already paid and saved the level.
- Milestones at 10/20/45/70/110/120 and the Level-100 finale are unchanged.
  **Story for Levels 121–250** (developer 2026-10-11, text approved
  verbatim): milestones at 140 "A NAME IN TOWN", 165 "THE NEXT GENERATION",
  190 "ONE OF THE BEST", 220 "THE OLD RECIPE BOOK" (mask bits
  128/256/512/1024), and at 250 **THE LAST PAGE** — `LEGACY`, a 4-beat
  `StoryOverlay` sequence like the finale (existing `keys` / `dining` art),
  gated on mask bit 2048; it retires the old one-line 250 "CAMPAIGN
  COMPLETE" banner (bit 64, marked with it). Order at 250: THE LAST PAGE →
  the Level Complete card → the Family Legacy $50,000 banner, once each; no
  interstitial or Replay Bonus behind it (`afterLevelFinished`), Closing
  Time held while it plays. Its flag is saved before it shows
  (`applyStoryFlush`), so a dismissal, reload or replay never repeats it.
  A save that finished 250 before it existed plays it once on the next load
  (`legacyPendingOnLoad`; no money or ledger change). **Catch-up**
  (`StoryManager.CATCHUP_WINDOW` = 10): a milestone more than 10 completed
  levels behind is marked seen silently; at most one banner per completion
  (the newest in the window); the finale and THE LAST PAGE are never
  skipped. The story never names "Grandma" ("they"), never reuses the
  finale's frozen lines. `SaveData.story = { introDone, milestoneMask,
finaleSeen }` — no new fields. QA `story-legacy-qa`; browser
  `tools/e2e/legacy.mjs` (classic, finishing the 250th level) and
  `restaurantlegacy.mjs` (restaurant, the on-load path).
- **First load (W2, developer 2026-10-12):** a new player's intro runs alone
  — Level 1 is not mounted under it (no hidden Phaser scene); its kitchen
  picture (`KitchenPlate`, the same `kitchen-bg.jpg` framing Preparation
  draws) lies underneath, so the outro dissolves into it, and is the
  gameplay Suspense fallback while the engine loads. The Preparation chunk is
  fetched 1.2 s into the intro (`INTRO_PRELOAD_DELAY_MS`); `game_ready` is
  sent on the intro's first frame (still once). Measured (local, slow-phone
  emulation 1.6 Mbps / 4× CPU): game_ready 6.3 s → 0.63 s. Not done: moving
  the campaign data (levels, recipes) out of the startup chunk — 27 modules
  import it synchronously, several build catalogs at load; a separate,
  approved refactor. Guards: `lazy-load-qa` L4/L5, e2e `firstload.mjs`.
- **Sound (W3):** `AudioManager` has an effects bus and a music bus; named
  synthesized effects (`playSfx`: tap, coin, till, bell, plate, delivery,
  lightsOff, squeak, levelComplete, story) from existing hooks (KButton,
  ledger growth in App, Preparation mount, MorningDeliveries, Closing Time,
  cleanliness actions, story events); a seeded kitchen-jazz loop
  (`setMusicMood`: kitchen, cutting = ducked, night = Closing Time, off =
  intro / finale / THE LAST PAGE), never before a user gesture, one loop,
  silent while paused (the platform's pause covers a hidden page — preflight
  forbids our own Page Visibility use), during an ad or with platform audio
  off. Settings: Sound and Music toggles (the existing `settings.music` key).
  **Sound since 2026-11-19 (Playgama 3.3.2):** the sound is RECORDED, CC0 audio (`public/audio`, `scripts/fetch-audio-sources.py` + `scripts/make-audio-assets.py`,
  `src/game/audio/audioFiles.ts`, credits in `docs/AUDIO-CREDITS.md`); `AudioManager` only plays files (a tonal recording is a voice played at the note wanted by its
  playback rate; the cuts are real knife recordings, darkened by a low-pass for the wet ingredients). Music: four recorded loops, one per mood (loading / kitchen /
  cutting / night / off), crossfaded; loading music while the save loads, from the first tap or at once when the page already had one. The generated score
  (`music/relaxComposer.ts`, 2026-11-08) and every oscillator are gone. Tests: `music-qa`, `audio-qa`; e2e `music.mjs`.

- **Delivery Inspection (2026-11-08):** `business/deliveryInspection.ts` + `inventory/DeliveryInspectionGame.tsx`: find the NOT FRESH ingredients in the waiting delivery's crate (tap = flag, drag = look behind, magnifier from tier 3, 4 s off for a wrong flag). One round per basket, at most 5 a day; a hired Prep Cook has a "does it" button in the game (no reward). Hype + Sharp Eye pins only (no money, no stock, no ledger). State `business.deliveryInspection`. Art in `public/business/inspection/` (`scripts/make-inspection-assets.py`). Tests: `delivery-inspection-qa`; e2e `deliveryinspection.mjs`.
- **Sauce Station (2026-11-09):** `business/sauceStation.ts` + `sauceColor.ts` + `components/kc/sauce/*`: from Level 7 (was 23 until 2026-11-10), 3 rounds a day; pour pantry items to match a target colour and thickness, blend by circling the whisk in the green zone (a dressing poured too fast splits), then bottle the batch (hold to pour, release at the fill line). Hype + Saucier pins + the 24-bottle Sauce Shelf only (no money, no stock, no ledger); a hired Prep Cook has a "does it" button (no reward). State `business.sauceStation` (mastered bitmask, best, stars, perfect, rounds, streak, day, today, howto). Art in `public/business/sauce/` (`scripts/make-sauce-assets.py`, which also writes `sauceSheets.ts`). Tests: `sauce-station-qa`; e2e `saucestation.mjs`. Details: HANDOFF and `docs/planning/SAUCE-STATION-MINIGAME-PLAN-2026-11-08.md`.
- **Story polish (W4):** the outro dissolves into Level 1's kitchen (above);
  beats may declare `fx` (dust / spark / coins) — CSS particles, off under
  reduced motion (THE LAST PAGE uses dust and spark; the finale is
  untouched); dialogue portraits 88 px; card text ≥ 11–12 px; light lines on
  the dark "decline" tint; milestone banners sit below the screen headers
  (`top-[13%]`) and wait for the Level Complete card (the finale and THE
  LAST PAGE still come first).
- Intro screenshots: `playgama/screenshots/intro/`.
- **Cooking clip: REMOVED (developer 2026-12-24).** The six chef films, their wide versions and `CookingClip.tsx` / `FilmBackdrop.tsx` are gone (in git history up to `62f723c`); after
  every preparation the player cooks the dish at the stove (see "The stove"). `recipes/dishKind.ts` stays: `dishService.ts` reads it. The plating and the chef taking the plate can still be
  fast-forwarded by a tap only from 1.2 s after the last action (`PLATING_SKIP_GUARD_MS`; browser `tools/e2e/platingskip.mjs`), and a skipped plating plays no plate chimes.

- **Beginner coaching** (`src/game/coaching.ts`) — a ghost demonstration
  on the board plus a how-to card. PreparationScene draws it
  (`scenes/coachGhost.ts`, its own Graphics layer at depth 29) exactly where
  the next tap would really cut, using the same axis, slot and position rules
  as `resolveTapCut`:
  - cutting: the line glows, then a 3 s loop shows both ways to cut, each
    labelled by the fingertip. **SWIPE**: the fingertip draws along the
    line while a see-through copy of the equipped knife (the same
    `scenes/knifeProfile.ts` silhouette as the real knife) brings its
    knife along the line, held from the right hand and seen from above,
    with the middle of the edge on the fingertip, exactly like the real
    swipe. **TAP**: the
    fingertip taps with a ripple and the knife makes the real tap stroke
    (`tapStrokePose`, below);
  - Peel: a fingertip sweeps across the skin that's left (the peel grid row
    with the most skin);
  - Smash: a press with a ripple;
  - Rings: a tap plus the next ring glowing.
    The scene emits `EVT.COACH` → GameBridge `COACH` → Preparation shows
    `COACH_TEXT[technique]` (title, how, why; on cutting steps also
    `CUT_WAYS`: TAP / SWIPE rows with the same labels). The card is `pointer-events-none`.
  - **Only for beginners, only when needed:**
    - It runs only in a campaign level played for the FIRST time. App
      passes `coachLevelId` only then, so there's none on a replay, Today's
      Special, Endless, Restaurant Service or Business.
    - Only TAUGHT steps get it: each technique in the one level that
      introduces it (slice 1, chop 3, peel + halve 5, dice 6, smash 9,
      rings 16, julienne 21, radial 23, rock-mince 34, chiffonade 35).
    - On such a step it plays 0.7 s after the step starts and hides on the
      first touch. It returns after 4 s idle only while the player has
      made NO progress on that step (stuck). After a cut or some peel it
      stays away.
    - Untaught steps never show it.
    - The plain one-line gesture hint shows only in Levels 1–10 on a first
      play (`showsBeginnerHint`).
  - It reads cut and peel state only and never commits, consumes a guide
    slot or affects scoring (`coaching-qa` F).
  - No save state: coaching is derived from the level.

- **Knives (look and size)** — every knife is drawn from ONE geometry and
  painter, `src/game/scenes/knifeProfile.ts`:
  - `knifeProfile`: blade outline, cutting edge and spine; a metal
    bolster; a tapered handle with its top in line with the spine, a palm
    swell and a rounded butt; rivets.
  - `paintKnife`: shadow, wood handle with grain and rivets, steel with a
    grind bevel, sheen, honed edge and spine. It uses fills only: Phaser's
    WebGL stroke breaks lines this thin into dots (an edge that looked
    serrated), so outlines and edge lines are filled bands.
  - Blade shape: a straight spine that curves smoothly down to the point;
    an edge that is flat from the heel and then sweeps up (the belly
    starts at `bellyControlXFrac`); a full bolster with a finger guard.
    - Chef / Damascus / Obsidian / paring: the point sits near the spine.
    - Santoku: sheepsfoot, the point at edge level.
    - Nakiri, cleaver: a square front (`tipRiseFrac` 0.5).
  - It is used by the in-game knife (PreparationScene.drawKnife), the
    coaching ghost and the Market icon (`KnifeGlyph`, the same shapes as
    SVG).
  - Proportions follow the real knives (`knifeDefinitions.ts`, in 1/540 of
    the scene width): the chef's blade is about 1/5 as tall as it is long,
    with the handle a little over half the blade, and a negative
    `tipRiseFrac` lifts the point toward the spine.
  - Every knife is drawn `KNIFE_DRAW_SCALE` (1.2×) that size (developer:
    "a little longer and bigger"). Blade, height, handle and the handle's
    thickness limits all scale together. It affects drawing only, never
    the cut geometry.
  - The resting knife lies flat, centred under the ingredient: on the board
    below it, or on the counter in front of the board when there's no
    room — never across the food.
  - **Cutting motion** (`knifeProfile.ts`). The reference is the
    developer's point-of-view photos of a cook slicing a tomato.
    - **Held from the right hand** (`knifeTipDir`): the knife always lies
      along the cut and the handle comes from the cook's right hand, at
      the lower right. The tip points away from that hand.
      - Vertical cut: tip up, handle down.
      - Horizontal cut: tip left, handle right.
      - A "\" diagonal: tip upper left.
    - **Seen from above** (`topViewProfile`, `CUT_SQUASH` 0.32): while it
      cuts, the knife stands on its edge. The blade is foreshortened, so
      you see the spine and a sliver of the face, never the flat side; the
      handle stays round. At rest it lies flat (full profile). A leftward
      tip is drawn mirrored (`poseForTipDir`), never upside down. When the
      knife has to face the other way, dirSign eases through 0, so it
      turns over in the hand.
    - **Tap** (`tapStrokePose`): the knife snaps onto the line, with no
      per-cut tilt. The point `TAP_CONTACT_FRAC` (0.22) along its edge sits
      at the line's middle over the food, so the blade covers the food and
      the handle doesn't hang down the board. The knife waits poised in
      the same place between cuts. It lands and makes one short back-and-forth slice along the
      line (8% of the blade). The cut is committed at the end of the
      stroke: 285 ms (slice) / 150 ms (chop) after the tap, using the
      existing TAP_KNIFE / CHOP_KNIFE timings. Then it lifts (Chop to its
      hover pose, Slice back to rest, lying flat).
    - **Swipe**: the knife moves with the finger, the middle of its edge
      under it, lying along the drag line with the same right-hand grip.
      - Right to left is a push cut, tip leading; left to right is a pull
        cut. A vertical drag gives a vertical knife, tip up.
      - It turns continuously with the drag's line; hysteresis near the
        tie stops it flipping.
    - The pivot (local origin) is the heel of the edge by the bolster.
    - The coaching ghost uses the same functions.
    - Rejected earlier variants, gone:
      - the knife drawn flat (side-on) while cutting;
      - a tip-leading "pointer" swipe that put the handle away from the
        cook;
      - a diagonal "rocking" stroke;
      - the knife across or along steep cuts.
    - `scripts/knife-stroke-qa.mts` checks all of this, plus the wiring.
  - **Cut plan** (`src/game/cutPlan.ts`; the rules and their sources are
    in `docs/KNIFE_RULES.md`).
    - Direction (`primaryCutAxis`): cut lines run ACROSS the food, i.e.
      vertical lines like Level 1's tomato. Horizontal lines only for
      julienne's lengthwise strips (`cutsLengthwise`), Dice's cross cuts
      (after its vertical slices) and a food taller than 1.35 × its width.
      An ingredient's `axisOverride` still wins. `technique.axis` is no
      longer consulted.
    - Order (`nextCutIndex` / `nextOpenPosition`): right to left, the claw
      hand stepping back. Horizontal sets start nearest the cook. The
      coaching ghost and the cards teach it. A tap still cuts where it lands.
    - Between cuts the knife stays poised on the last cut, stood on its
      edge (`runTapCut`'s stepDone, `poiseKnifeOn` after a swipe). It is
      laid down when the step ends (`layKnifeDown` in `beginStep`).
    - `scripts/cut-rules-qa.mts` checks every level.

---

## 10. UI

### Phone landscape (developer 2026-10-22)

"Optimize the game for mobile landscape layout; there are landscape images … integrate."

- **When:** `isPhoneLandscape(w, h)` (`kc/game/layoutMode.ts`): aspect ≥ 1.3 and height
  < 640. A phone on its side. Tablets and desktop windows keep the framed 9:16 portrait
  game; portrait is unchanged (every landscape style is behind `land:` / `[data-orient]`).
- **Shell:** `GameShell` fills the whole screen (safe-area insets left/right), sets
  `<html data-orient="landscape">` (the Tailwind `land:` variant, `styles.css`) and a
  `LayoutContext` (`useLandscape()`). Below `LAND_MIN_H` (320) the UI is laid out at
  320 and scaled, like `MIN_LAYOUT_W` in portrait. One wrapper at every size: turning
  the phone never remounts the game.
- **Navigation:** `BottomNav` becomes a 76 px rail on the left (`--kc-rail`); siblings
  start after it (`styles.css`); the `pb-24` room for the bar and the map's 72 px are
  dropped; the scroll cue, lock hint and Grandma's section pointer sit beside the rail.
- **Screens:** Kitchen home: HUD in one row, the order card at the bottom (max 640 px),
  shortcuts at the right; Market: shorter banner, categories in one row of 6; Business:
  tabs in one row; Inventory / Business banners shorter. Sheets and result cards
  (`Modal`, Pre-Service Check, Closing Time, Knife Report, Order Complete, Service Order
  Complete) are centred, at most 560–680 px wide, scrolling inside.
- **Landscape art** (`public/landscape-art/`, `LANDSCAPE_ART_CLAUDE.md`,
  `game/landscapeArt.ts`): the restaurant painting behind the Restaurant map and the
  Second Floor (`LandscapeBackdrop`, dimmed); the cleaning rooms (below). Loaded only in
  landscape.
- **Cutting:** the Phaser canvas stays portrait (`PreparationScene` sizes the food by the
  width): `.kc-prep [data-game-viewport]` is 0.912 × the height wide and 120 % tall
  (empty top and bottom cropped), right of the order card; the how-to / guide cards
  (`kc-prep-side`) sit under the order card, off the board; the HUD strip passes touches
  through. Phaser reads the canvas box, so cuts land exactly. (2026-12-24: the
  stove has its own landscape layout.)
- **Prep Rush:** `PrepRushScene` sizes the food, belt and bins by `min(width, height)`
  (portrait: the width, as before).
- **Cleaning:** a job opens on its 16:9 painting when that painting shows it
  (`landscapeCleaningSupports`: the toilets of the last three tiers are behind stall
  doors, so those toilet jobs keep the portrait room). `LAND_GEO` (`cleaningDirt.ts`):
  per tier the measured surfaces in a 960×540 scene; `makeStains(…, orient)` /
  `stainMarks(…, orient)`; portrait dirt unchanged. Chosen once per cleaning, so turning
  the phone keeps the dirt and progress. The title, tools and progress sit in a 232 px
  column right of the room.
- **Tests:** `tools/e2e/landscape.mjs` (8 checks at 568×320 … 932×430, the map art, the
  cut, the cleaning, rotation mid-level), `cleaning-dirt-qa` L; `solver.mjs`
  `geometryFromCanvas` aims from the canvas's own box.

### Glance copy (developer 2026-10-23)

"Players won't read big sentences … show the full sentences only if very important, if not
make it short or show the issues with emojis." Builds on the 2026-10-16 short-copy rule
(`ui-copy-qa`, InfoTips).

- **Data copy gets a glance line**; the full sentence stays as data, behind an ⓘ (or a
  `title` / screen-reader text):
  - `BusinessAlert.glance` (`businessAlerts.ts`), e.g. "🗑️ 🍞 🥖 · use today" and
    "⏳ 🧊 🔧 🧹 🛡️ · 5 checks · 💸 $55 if again tomorrow". Operations shows
    title + glance + ⓘ(detail), and the business notice banner shows the glance.
  - `CategoryInspectionResult.glance` (`businessInspection.ts`, `hygieneGlance`): the
    inspection card shows "2 / 7 checks", a row of seven check icons (✓ / !), the failing
    checks as icon · name · glance · ⓘ(reason), and the passed ones as chips
    (`INSPECTION_CATEGORY_ICON`).
  - `AttentionRow.glance` (`restaurantAttention.ts`): "🐟 Salmon Fillet · 0 / 0.4 lb";
    the row's full `text` is kept for screen readers.
  - `restaurantNewsAt().comingUp[].short` ("🌍 Korean · 👨‍🍳 Asian Chef");
    `supplierEventGlance` ("📈 +10% prices · 📦 max 5").
- **Lists become chips or counts:**
  - the Pre-Service Check's staff and tools to buy are chips (`NameChips`);
  - the ready tools are "✓ N tools ready ▸" (`<details>`);
  - the Hire buttons name at most two roles;
  - a menu dish's ingredients show as emoji + amount;
  - the "New on the menu" dishes are chips; the Market plan's "later, no room" list is
    emoji (name on hover).
- **Have / need is "📦 have / need"** everywhere: the Market need note (ingredients and
  supplies; menu guests' rows add "optional ·"), the Pre-Service Check's ingredient and
  supply rows ("📦 0 lb / 0.5 lb (≈ 1 breast)", "📦 0 / 1 · 1 pack of 12").
- **Icons: proper assets, not emoji** (developer 2026-12-26): a screen that draws an icon by name asks `iconPicture(name)`, one that writes an emoji gets `paintedFor`; both look in `RICHER_PAINTINGS` first. A picture of a SUBJECT is the subject itself (`GuideHero`, `DishPic`, `SupplyIcon`, `StaffPortrait`), never an icon in its place. The 2026-12-26 sheets are cut by `scripts/make-proper-icons.py`; run it after `make-icon-assets.py` or `make-market-assets.py`, which write the older pictures of the same names.
- **Pre-Service Check rows** (developer 2026-12-26, their mock-up `Kit Assets/k8-precheck-mockup/`): `restaurant/CheckRow.tsx` (`CheckRow`, `RestockButton`, `CheckHeading`) and `preServiceCheck.css` (every class `psc-`) draw every ingredient, tool, supply and bottle row. The bar says have / need; on a list narrower than 520 px it stands under the name and the small "have / need" is for screen readers only, so a number is never shown twice. A bottle with sealed spares counts bottles, not the open one's percent. Order: needed to start, only low, ready (`supplyRank`). Art: `scripts/make-proper-icons.py` -> `public/toon/psc-plank|cart|box.webp`; the kitchen strip is always the wide picture (`ToonScene wide`). Test: `tools/e2e/precheckcard.mjs` (`KC_SIZES`, `KC_CASES`).
- **Pre-Service Check glance layout** (`restaurant/PreServiceCheck.tsx`): day / level and
  title are compact; tickets use small dish cards; missing ingredients stay visible with a
  direct Restock action, while ready amounts are folded under one stock-details toggle.
  Menu-guest extras start folded as optional, and tools, supplies, cleaning, staff and fridge
  checks retain their existing actions and blocking rules. All stock, costs and status values
  still come from the existing game checks.
- **One row look for every list** (2026-10-23, "optimize the looks of pre service check"):
  ingredients, kitchen tools, service supplies and the soap / cleaning bottles
  (`SupplyBottle compact`) are the same tinted card rows: icon plate, short name, a
  "📦 have / need" line with the size split off the name ("Fine mesh skimmers" ·
  "📏 5 in"), and a compact action (a tool's two-line "Buy · $13.61" / "1 pack of 6").
  The staff list is portrait tiles (`business/staffPortraits.ts`), two a row when the
  sheet is ≥ 300 px wide (container query), one below. "Tools to buy" and "Coming up"
  are chips, at most six with "+N more". The ingredient button's word "Restock" is
  screen-reader text beside the 🛒. The menu guests' ⓘ sits beside its toggle, not inside
  it (a button can't hold a button). Button labels (developer, 613d3a4): "🔥 Start
  service", "🚪 Open restaurant", "🛒 Restock to start", "👥 Hire staff to start".
- **Short number lines:** a menu card's "⭐ 50 · ×1.05 · 92.6% kept" (the sentence in its
  `title`); staff wages "🆓 Free until Lv N · ½ pay to Lv M · then $X/day".
- `ShopLine` flows its icons inline with the text, so an icon never wraps onto its own line.

### Image size budget (developer 2026-10-23)

"Make sure all the images in the full game are of low size." Every bundled image was
re-encoded (same file names, formats and aspect ratios, so no code changes): 126 images
20.5 MB → 10.6 MB (dist images 20.0 → 10.4 MB, dist 29 → 19 MB). Rules for new art:

- full-screen paintings (cleaning rooms, landscape sections, kitchen skins, banners): long
  side ≤ 1440 px (1.5× the 960 frame), WebP quality ~72;
- the restaurant maps keep their size (the map zooms), WebP ~78;
- the story intro keeps its native 941 × 1672 (`story-intro-qa` A23), WebP ~76;
- staff portraits ≤ 320 px (shown ≤ 150 px), WebP ~78; thumbnails / clip posters as they are;
- a file is only replaced when it gets ≥ 10% smaller.
  The largest image is now ~245 KB; the videos (six clips, ~4.5 MB) are unchanged.

### Inventory in pictures (developer 2026-10-23)

"Make the need attention with emojis or photos of what items need to be restocked … optimize
the inventory fully with less texts and numbers but with full pictures and emojis (do not
remove anything important)."

- `kc/inventory/ItemTile.tsx`: `ItemPic` (the item's emoji on a warm round plate, toned
  urgent / low / ok / none, with a corner badge), `AmountChip`, `ItemTile` (one ≥ 48 px
  button: picture, short name, amount, "Restock ›"). The game has no per-item art; the
  pictures are the Market cards' emoji.
- **⚠️ NEEDS ATTENTION** (`RestaurantAttentionPanel`): a 3-column grid of tiles (⛔ urgent /
  🟠 low badge, "0 / 0.3 lb", "Hire ›" / "Fridge ›"), 6 before View all, ⛔ N · 🟠 N in the
  header. `AttentionRow` gained `icon`, `name` (supplies without their size) and `amount`;
  the full sentence stays as the tile's label and screen-reader text.
- **Ingredients:** the Ingredients / Supplies tabs are the stockroom pictures (the separate
  stock-art banner is gone); the fridge pill has a fill bar; the summary is four icon tiles
  (💰 stock value · ⚠️ running low · ⏳ expire soon · 🍽️ dishes ready, sentences in the
  title); the ingredient Needs Attention groups are tiles (🗑️ Expired · 🌙 Tonight · ⏳ Nd ·
  have / need) with 🛒 Restock; All Inventory is a 2-column picture grid (status pill,
  amount, freshness bar + ⏳ Nd, 🍽️ today's need, 🛒 Restock). Price and value moved to the
  card's label and the details sheet, which shows the same plate.
- **Supplies:** icon stat tiles; "👤 🍽️ 🍴 🥛 per guest · 🫧 each service"; the alerts are
  tiles (packaging coverage + 3 lines, View all); every supply is a 3-column tile (picture,
  short name, units, bar, status), its group and price in the title.
- **Descriptions behind ⓘ:** fridges, kitchen upgrades, achievements, the ordered dish.
  Kitchen upgrade benefits read "⭐ +7% earnings · 🪑 +2 guest seats" (built in
  `KitchenUpgrades.tsx`; `kitchenTierBenefit` is unchanged).
- **Guard:** `tools/e2e/longcopy.mjs` crawls every screen at Levels 25 / 70 / 100 and fails
  on a visible line over 12 words (ⓘ bubbles and screen-reader text excluded).

### Staff portraits and roster cards (developer 2026-10-23)

- `BusinessStaff.tsx` presents the six waged roles as portrait cards with their actual
  wage, effect, status and hire / let-go action. The summary still uses the authoritative
  `dailyPayroll`; `STAFF_RULES`, `staffFocus`, unlock conditions, and save state are unchanged.
- The four cuisine specialists use matching portraits and retain their existing unlock,
  cuisine, free-hire and wage rules. Needed roles remain highlighted from the Pre-Service Check.
- Portraits are visual only in `public/business/staff-portraits/`: `prep-cook.webp`,
  `line-cook.webp`, `head-chef.webp` (an older male chef), `server.webp`, `cleaner.webp`,
  `manager.webp`, plus `specialist-{mexican,indian,mediterranean,asian}.webp`.
- The six-role roster and specialist chefs use a two-column card grid. On narrow screens,
  each portrait sits above the role details; wider screens place it beside them. Cards retain
  clear role/effect/pay lines, visible hired / needed states, and 48 px hire controls.
- Kitchen helpers use the same two-column portrait-card treatment, reusing the matching
  staff portraits. Their one-time purchase prices, unlocks and effects are unchanged.
- **One card kit, laid out by the card's own width** (`business/StaffCard.tsx`, developer
  2026-10-23 "fix the card like in the image"): `StaffCard` (crew, kitchen helpers) and
  `StaffRow` (specialist chefs) use container queries, never window media queries — the
  game is a fixed 540 frame, so the old `min-[700px]` rule squeezed cards on desktop and
  the name, HIRED pill and ⓘ overlapped. A card ≥ 200 px wide puts the portrait left
  (44%) and the HIRED pill, name + ⓘ, effect and pay ("🪙 $35.00/day now" over
  "$70.00/day from Lv 56") right; narrower, the portrait is on top with the pill on it.
  The Hire / Let go button spans the bottom. A specialist row puts its button on the
  right from 380 px, below it otherwise; a single cuisine isn't repeated under the title.

### Market shop cards (developer 2026-10-21, redesigned 2026-10-22)

"Make the ingredient shop card exactly like this … improve all the shop cards."

- One card kit, `components/kc/market/ShopCard.tsx` (+ `.shop-card*` / `.shop-stage*`
  in `styles.css`), used by every Market card: Ingredients, the four supply sections,
  Knives, Cutting Boards, the Second Floor machines and floor team, and the Blacksmith
  upgrades (those have no picture, so they are not `product-card`s).
- **Look:** a wooden frame with brass rivets; the name on a hanging cream plank with
  ropes and leaves; the picture (`common/ShopItemArt.tsx`), a warm market stall with lamp
  light: ingredients pile in a produce crate with a checked cloth and a chalkboard by
  their group ("Fresh Produce", "Baked Today" …), everything else stands on the counter;
  the dark green stock / owned pill (`StockPill`) top right; a parchment body.
- **Body:** the price on a coin pill (`PricePill`), the details lines (`ShopLine`:
  "1 kg ≈ 7 tomatoes", "🕒 7 days · 🍽 11 dishes", a supply's pack size), the wooden
  − / + stepper (`WoodStepper`, 48 px buttons), the bulk sizes as crate tiles
  (`BulkPresets`: 5 and 10 with their discount; 1 / 2 are on the stepper), the green
  leaf Buy button (`BuyButton`: go / short / done / wood), the wallet before → after
  (`WalletLine`). Every number is still the card's own quote.
- **Sizes:** two cards a row on a phone (a narrow card drops the basket and trend icons,
  `@container`), one a row under 360 px, three in phone landscape. Pictures 128 px
  (108 px under 360 px), the item ≥ 56 px.
- Browser: `tools/e2e/shopart.mjs`.

### The service floor: the customer's walk — Transformation Phase B (developer 2026-10-25)

- **What the player sees** (restaurant build, every service order: campaign tickets,
  menu guests, batch views, Business / Endless orders). The order opens on the dining
  room, cropped from the built stage's map painting (`kitchenMapArt.ts`). Then:
  - the customer walks in through the front door and sits;
  - their real dish shows in a bubble;
  - "🔪 Start cooking", or a tap anywhere, opens the cutting board.
- **After Serve:** the plate travels from the pass to their table, and their face follows
  the dish's real grade (`REACTION_FACE`). Then the existing serve card shows, with its cash.
- **Next Customer / a menu guest** advance at once. The customer who left walks out from
  the other table during the next arrival. Finish Level goes straight to Level Complete.
- **Files:** `game/restaurant/serviceFloor.ts` (pure) and `kc/game/ServiceFloor.tsx` +
  `serviceFloor.css`. Preparation's `floor` prop is given by App in the restaurant build only.
  - `serviceFloor.ts` holds the seats, walks and pass per stage, measured on each painting
    (door x 50 / y ≈ 81, front-row chairs), and the timings.
  - Seats alternate per order (`seatForOrder`). The leaving customer is kept in session
    memory (`noteDeparting` / `takeDeparting`, stale after 30 s).
- **Presentation only:**
  - it never serves, pays, advances or saves;
  - Serve calls the existing `service.onServe` once, and the plate shows only for a real serve;
  - no save field; the Business Day still runs only after Level 150 (`businessDayAllowed`).
- **Reduced Motion:** no walking, the end state at once. Any tap skips ahead, once.
- **Cooking:** (since 2026-12-24 the player cooks every dish, see "The stove"; the older
  proposal is (proposal in `docs/reports/TRANSFORMATION-PHASEB-2026-10-25.md`).
- **Tests:** QA `service-floor-qa`; browser `tools/e2e/servicefloor.mjs` (F1–F8) and
  `servicefloorstages.mjs` (all six stages at 320/390/768, plus Reduced Motion). The shared
  e2e solver and phase4's `startOrder` tap through the arrival.

### The interactive oven — Transformation Phase C (developer 2026-10-25)

- **Recipes:** `game/cooking/ovenStep.ts` (`OVEN_STEP_RECIPES`) lists them, covering every
  order of each: campaign, menu guest, Business. Garlic Bread (L5); Phase D added Tomato
  Basil Toast (L6), Mushroom Bruschetta (L7), Bruschetta for the House (L12), Family
  Antipasto for Two (L15) and Bruschetta Trio (L17); Phase E the four baguette dishes:
  Avocado Baguette Toast (L47), Baguette Rounds, Baguette & Cheddar Rounds and Baguette
  Crostini Prep (these three are on no level today). Not in the oven: the Potato & Onion
  Gratin Prep and the Peach & Cheddar Board.
- (The lines below are the first version of 2026-10-25; today: "Bread, as the real recipe does it".)
- **The tray:** `trayItemFor(recipeId)` gives 🥖 for `BAGUETTE_TRAY_RECIPES`, 🍞 for every
  other recipe; Preparation passes it to `OvenStep` (`tray`), which draws it three times.
- **Where:** Preparation shows `OvenStep` in the cooking film's place, when App gives
  `ovenCooking` (the restaurant build). It hands over to the Knife Report exactly as the film does.
- **The bake:** the tray slides in (600 ms), then the bread bakes for 5.2 s. Doneness 0–1
  reads pale, then the golden window (0.55–0.80), then toasty.
  - "🧤 Take it out" ends it once.
  - Left alone, the tray comes out at toasty. There is no failure.
  - A line follows (_Golden and crisp!_ …) for 1.1 s.
- **Presentation only:** the score, grade, pay, tip and stock come from the cut.
- **Robustness:** an interrupted bake clears its timers. Reduced Motion drops the slide
  and glow and keeps the same bake.
- **Tests:** QA `oven-step-qa`; browser `tools/e2e/ovenstep.mjs` (O1–O6, Garlic Bread) and
  `tools/e2e/ovenrecipes.mjs` (R1–R7, the five Phase D dishes) and
  `tools/e2e/ovenbaguette.mjs` (B1–B6, the four baguette dishes; development server only, as
  it cooks each in Level 6's place in memory). The shared solver takes the tray out in the
  golden window.

### The Kitchen's next-upgrade strip — Transformation Phase C (developer 2026-10-25)

- **Where:** in the Kitchen's top-left column (restaurant build), under the rank and the
  daily gift.
- **What:** the first kitchen tier not yet built (`nextKitchenUpgrade`): its name, its
  existing price (`kitchenTierPrice`) and a bar of credits ÷ price, capped at 100 %.
  Beside the price: "🔒 Lv N", "N%" or "✓ Ready".
- **Tap:** opens Kitchen Upgrades; the strip itself buys nothing.
- **Hidden** when every tier is built.
- **Tests:** QA `next-kitchen-strip-qa`; browser `tools/e2e/kitchenstrip.mjs` (K1–K5).

### Kitchen Moment cards — Phase 6 (developer 2026-10-21)

- **Moments** (`game/kitchenMoments.ts`), from signals the game already has:
  **Perfect Cut** — a Perfect Slice (the scene's own detection: a swipe within
  12 px of an ideal division) on an ingredient that reached Clean ×5;
  **Special Dish** — made with a special variant that order really had, or
  just raised to Grandma's Signature; **New Personal Best** — `bestVerdict`'s
  "best" (a real improvement on the saved best; never a first plate or a tie);
  **Customer Moment** — a special customer's reaction at Serve (their own
  line, the Mystery Guest's reveal). An ordinary dish earns none. Detected once
  when the scene reports the finished recipe (the customer one on the real
  Serve), kept in memory per run and kind — a re-render adds nothing, Prepare
  Again is a new run, a reload forgets them. No save field.
- **Offer** (`kc/moments/MomentChip.tsx`): a small "📸" chip in the corner of
  the order's completion screen (serve card / Order Complete) — never during
  cutting, never over the Knife Report; it opens nothing by itself; ✕ puts it
  away. Declining changes nothing.
- **Card & preview** (`momentCard.ts`, `MomentPreview.tsx`): a 1080×1350 PNG
  drawn on its own canvas in the game's look (the kitchen painting, cream
  paper, gold frame, Fraunces/Nunito/Caveat — same-origin, so exportable): the
  KNIFECRAFT wordmark, the kind, the dish/variant/customer picture, the
  heading, a badge and one or two real facts. The preview IS that image; arrows
  between a dish's moments. **Save image** downloads it
  (`knifecraft-<kind>-<dish>.png`). **Share** appears only where the browser
  can share an image file (`navigator.canShare({ files })`); a cancelled share
  is silent, a refused one points to Save. Nothing is ever posted, uploaded or
  tracked; no money, rewards or progress for sharing.
- QA: `phase6-qa` (§5). Browser: `tools/e2e/phase6.mjs`.

### Restoration reveals and the daily gift streak — Phase 5 (developer 2026-10-21)

- **Restoration** (`game/kitchen/restoration.ts`): the six existing kitchen
  tiers — each already painted as its own Kitchen skin and map art — fall
  into four restoration stages: Humble → **Inherited Kitchen**, Growing →
  **Cleaning & Repair**, Established + Neighborhood Café → **Improved
  Kitchen**, Flourishing Café + Grand → **Restored Family Restaurant**. Each
  tier lists what its painting changed (lighting, equipment, workstation,
  furniture); every painting keeps the family's arched window, long wooden
  worktop, green cupboards and copper pans. No tier, price or rule changed.
  The cutting screen behind the board shows the built tier's painting too
  (App → Preparation `kitchenArt`); the Humble Kitchen keeps the original
  cutting-screen art (the same room, same framing).
- **Reveal** (`kc/RestorationReveal.tsx`): opened by App only after a
  successful, saved build (`buildKitchenUpgrade`), one at a time. The old
  kitchen shows, then the new one wipes across it (0.7 s + 1.4 s for a new
  stage, 0.35 s + 0.8 s within one); Skip jumps to the finished picture with
  what changed and what stayed; Continue closes. Reduced Motion: the result at
  once. The Kitchen behind already shows the new tier (it reads the save), so
  skipping or leaving changes nothing; nothing is saved about the reveal.
- **Daily gift card** (`kc/DailyGiftCard.tsx`, under the rank on the Kitchen,
  from Level 3): today's gift ready with its amount, or "✓ Taken today"; the
  week's seven days with Day 3 ($) and Day 7 (★) marked; the reward ahead. A
  tap opens the SAME gift sheet as before (now saying "Gift streak · Day N of
  7" and any reward today), so there is still one place a gift is taken. The
  card re-reads the device-local day every 30 s and when the page comes back,
  so it turns over at midnight. After a missed day: "Welcome back! A new
  streak starts today." Today's Special keeps its own streak, untouched.
- QA: `phase5-qa` (§5). Browser: `tools/e2e/phase5.mjs`.

### Signature dishes, special customers and the order-completion sequence — Phase 4 (developer 2026-10-21)

Presentation only: no new save field, no money, no new order or customer engine.

- **Signature Dish Collection** (`game/signatureDishes.ts`, `kc/Recipes.tsx`,
  `kc/signature/TierBadge.tsx`): the Recipe Book (Order Board → 📖) is the
  collection. Each page's tier comes from `recipeProgress[recipeId].best` —
  the existing, persisted max Knife Report score (max over the recipes a
  level can serve): **Homemade** once prepared, **Chef's Special** at 85+
  (the Clean grade), **Grandma's Signature** at 95+ (Masterful). A summary
  strip counts pages per tier; each row's stamp says its tier (Homemade is
  "Prepared"); a page shows its dish in a tier frame with the tier's ribbon,
  the ladder with how to reach each tier, the best plate as a grade word, one
  family memory per tier reached, and "This visit (not saved)" — the longest
  run and any special variant used, kept for the page session only (developer
  decision 2026-10-21: no save field for them). **Deliberate override (developer, Phase 4 brief):**
  the cookbook's old "no graded rating" rule (Law 4) gives way to the three
  tier words; score digits are still never shown in the book.
- **Book page** (`kc/game/BookPageNote.tsx`): when the dish writes something
  new — its first plate, a new tier (the saved best crossing 85 / 95 — once
  per recipe, ever) or a variant met for the first time this visit — a small
  page with one memory rides on the serve card (before Serve) or the Order
  Complete card. It is part of that card, not a stage: no extra tap (an
  earlier draft as its own step added a tap after every new level and broke
  the existing flows). Business orders keep no recipe record, so never one.
- **Special customers** (`game/customers/personalities.ts`): the Food Critic,
  the Regular, the Mystery Guest, Grandma's Old Friend and Big Bruno. Over
  ordinary service orders from campaign Level 4 (any Business order), never
  while a technique is taught: the 2nd eligible order of the page session,
  then every 5th, in that rotation; decided once per order id and cached.
  They change only who the player sees — the order card's name, an arrival
  card, the serve card (the Mystery Guest a silhouette until Serve, then
  revealed; Bruno drawn big) — and what they say at Serve, from the dish's
  real grade (cheer only for Masterful, nod for Clean). The Regular's par is
  8 s + 1.5 s per cut of unpaused prep: past it he checks his watch once and
  says "Finally!" — cosmetic, never a penalty. The order, its customer id,
  pay, tip and ledger entry are the normal ones. Grandma's Old Friend is a new
  narrative touch (a friend of the grandmother, unnamed); no new story beat.
- **Order completion** (`Preparation.tsx`, `ServiceOrderComplete.tsx`):
  plating → cooking film → Knife Report → serve card (with any book page); after
  Serve the customer's reaction, the pay, the tip and the cash appear a beat
  apart (0 / 0.18 / 0.36 / 0.52 s, opacity only, none with Reduced Motion);
  the plate's tier rides on the card's first line. Continue, Serve and Next
  Customer / Finish Level each advance exactly once per screen (Next used to
  advance the campaign queue twice on a double tap). The card tightens on
  screens up to 640 px tall so it fits 320×568 with any customer line.
- QA: `phase4-qa` (§5). Browser: `tools/e2e/phase4.mjs` (restaurant dev
  server; `window.__kcSpecials.customer(id)` in development builds only).

### Fever Mode, Prep Rush, Kitchen Chaos and special variants — Phase 3 (developer 2026-10-21)

Presentation and play only: nothing here pays, unlocks, records or saves
anything (no save field, no ledger entry, no stock, no progress).

- **Fever Mode** (`game/fever.ts`): the existing Clean ×10 milestone lights it,
  once per order (Prepare Again may light it again). 6 s on the scene clock, so
  a pause holds it; it ends early at plating or a restart. While on: a warm
  knife glow and trail, stronger flecks, board drag and piece separation, a
  slight pitch lift, warm screen edges (`kc-fever-vignette`, leaves the
  board's middle clear), a countdown bar along the top that pauses with the
  game, 🔥 on the combo chip, start and end sounds, "What a run!" at the end.
  No score change. Reduced Motion: no breathing edges, no flecks/drag boost.
- **Endless Prep Rush** (`game/prepRush.ts`, `scenes/PrepRushScene.ts`,
  `PrepRushBridge.ts`, `kc/prepRush/PrepRush.tsx`; screen `prep-rush`, a tile
  on the order board): its own small Phaser game, lazily loaded. Ingredients
  ride a conveyor; a swipe across one cuts it (through the middle = clean, +5),
  a tap cuts too (never clean); every 5 in a row +10; one falling off the end
  is a miss and resets the run. A fixed seed (the same sequence every run);
  speed and spacing step up every 10 s to a cap; at most 6 on the belt; 60 s
  or 5 misses. Results show prepared / clean / missed / best run and this
  session's best (memory only). Replay, Pause (Resume / Restart / Back), Back
  to Orders; leaving stops the run, un-pauses and tears the game down.
- **Kitchen Chaos Director** (`game/kitchenChaos.ts`): after 3 eligible orders,
  then every 4th, an order gets a twist in a fixed rotation — Giant
  Ingredient (the first ingredient ×1.35, clamped to the board), [the Vegetable
  Avalanche was REMOVED 2026-12-12, developer: "players may get confused"], Rush
  Hour (plating, the hand-off and the cooking film run 1.6× / 1.5×),
  Grandma's Challenge (reach Clean ×8 on one ingredient; a live chip), Perfect
  Plating (the plating judge reads the Knife Report's Evenness: 90+ is the
  stamp — there is no separate plating interaction to judge) and Kitchen
  Inspection (restaurant build: a friendly visit whose verdict at the report
  is the live `inspectBusiness` result — no fine, no state). Eligible = not
  Levels 1–10 and no technique being taught (`coaching.ts`); an event that
  can't happen on the order (Grandma needs a step of 8+ cuts, Inspection a
  restaurant, Giant a cutting first step) passes to the next; a due event
  waits one order when the cleaning cloth is offered. Decided once per order
  in the scene (a restart keeps it), announced on a card; the Knife Report
  acknowledges it (`specialsReport.ts`).
- **Special variants** (`game/specialVariants.ts`): every 3rd eligible order
  that contains a tomato, cucumber, carrot, onion or pepper gets that
  ingredient as a Golden Tomato, Giant Cucumber (×1.3), Rainbow Carrot,
  Frosted Onion or Grandma's Heirloom Pepper — the same ingredient (id,
  cuts, grading, stock) painted differently: its skin pixels are re-hued on
  the ingredient's own texture (stems and leaves keep their colour) plus a few
  marks, so the pieces and the plate carry it; coloured flecks on each cut;
  "✨ Made with a Golden Tomato" on the report.
- Counters are this browser session's only. Development builds expose
  `window.__kcSpecials.chaos(id)` / `.variant(id)` for the browser tests;
  production builds inline it away.
- QA: `phase3-qa` (§5). Browser: `tools/e2e/phase3.mjs`.

### Cleaning cloth, money vacuum and the serve celebration — Phase 2 (developer 2026-10-21)

All presentation except the tip (§7 "Customer tips"); no save field.

- **Cutting debris** (`game/boardDebris.ts`; realistic since 2026-10-24,
  developer: "make the ingredient leftover while cutting more realistic …
  for juicy ingredients make it juicy … let it spill while cutting"): each
  real action leaves a little mess in the ingredient's own look — diced cubes
  with a lit top and shaded sides, teardrop seeds, curled peel, herb leaves,
  crumbs, irregular chunks (`LOOKS`, by ingredient, else by category): 1 per
  cut or ring, 2 per smash, 3 per finished peel, in the board's far and near
  margins, at most 40. **Juice:** a juicy ingredient (`JUICE`: its colour and
  how much it spills — tomato, watermelon, citrus, pineapple, beetroot, steak
  …) spills at the cut itself: a pool that runs out from under the food and a
  few droplets (at most `MAX_WET` 24 wet pieces). Juice never brings the cloth
  sooner (CLEAN_AT counts solid pieces). Painted with Canvas 2D
  (`textures/boardMess.ts`) into ONE CanvasTexture image at depth 1 (above the
  board, under guides, food and knife): the pools' bodies merge in one wet
  layer laid on at the juice's own transparency with a soft darker edge, then
  their sheen and pulp, the drops and the scraps with contact shadows. A
  session list, never saved: it outlives one order on purpose, since each
  order remounts the scene.
- **Random, per ingredient** (2026-10-24, developer: "make the stains random,
  like cutting different tomatoes different stains … optimise the stains for
  all ingredients"): a fresh seed per session (the platform's crypto source,
  else the clock — never Math.random; tests fix it with
  `resetDebrisForTests(seed)`), and every fresh ingredient its own batch
  (`newIngredientBatch`: juiciness 0.65–1.35 ×, tone) — so each tomato
  spills differently: pool sizes, a second pool sometimes, 0–4 drops, now and
  then a squirt (a line of drops), every piece's shade, size, place and turn
  its own. Every ingredient has its own leftovers (`LOOKS` covers all 54:
  broccoli florets, corn kernels, cheddar crumbs, salmon skin…) and every
  fruit, the watery and starchy veg, dairy and the meats spill their own
  liquid (`JUICE`; bread and dry veg don't).
- **The cleaning cloth** (2026-10-24, developer: "instead of that tool use a
  realistic cloth and do not show the next ingredient before cleaning the
  cutting board … make the cleaning a little slow and satisfying"; was the
  bench scraper): at the START of an order (or Prepare Again) with 30+ solid
  pieces — about every 2–3 orders — never mid-dish. A folded kitchen towel
  (cotton weave, red stripes, a folded-over flap; `paintCloth`) rests on the
  board's near corner; the next ingredient and its guides wait OFF the board.
  While it is out the board's pointer is the cloth's (a tap or swipe can never
  cut): it follows the finger with a little lag, leans into its motion and
  presses flat; each frame's travel rubs the pieces under it
  (`wipeDebris`: reach `CLOTH_RU`/`CLOTH_RV`, `WIPE_RATE`, each kind's
  `WIPE_TOUGHNESS` — a juice pool takes a few passes, a seed one). Solids are
  dragged a little before it picks them up; juice smears along the stroke and
  fades. Each piece gone rings a rising sparkle note (a streak), a sparkle and
  a short buzz; the wet scrub sound follows the motion; the cloth picks up a
  faint stain. The card shows "🧽 Wipe it with the cloth" and a five-segment
  bar (`cleanProgress`, sent as `EVT.CLEANUP` "progress"). At `CLEAN_DONE`
  (every piece gone AND every patch of the film wiped — developer 2026-10-24:
  "make the user wipe the board each and every corner, don't make it too
  easy") the cloth lifts off to the side, a polish glint, a squeak, sparkles
  and the spotless chime — then the ingredient is set down (a short drop and
  settle, a plate tap). **The film:** when the cloth comes out a film of grime
  (`startWipe`; `FILM_COLS` × `FILM_ROWS` patches, each `FILM_BASE` ± random,
  more under the mess, in a dull version of the juice's colour) covers the
  whole board, drawn as a soft smudge per patch still dirty; the cloth must
  pass over every patch, corners and edges included. Progress is half the
  pieces, half the film, and only reaches 100% when both are done; after a
  pause a soft ring pulses over the dirtiest spot left (`dirtiestPatch`). One
  sweep is nowhere near; a whole board takes many strokes (`phase2-qa` A15:
  10–40) and rubbing only the middle never finishes (A15c). A rub still going
  when the board comes clean never becomes a cut (`clothGestureLeft`). No Skip
  (developer 2026-10-24: "remove the skip button"): the cloth needs no
  supplies and every patch can be reached, so the board is always wiped —
  never a soft-lock. Lost pointers are let go; Reduced Motion makes the end
  instant; the coach waits.
- **Money vacuum** (`game/cashBurst.ts`, `kc/game/CashVacuum.tsx`): after
  Serve, the payment (and any tip, in gold) lands on the serve card as 4–14
  bills and coins whose cents add up to it exactly. Swipe across them — one
  broad pass picks up everything it passes near — and each flies to the wallet
  with a cha-ching. The money was credited when Serve was tapped; the wallet
  pill shows `credits − cash still on the counter`, so it rolls up to the real
  balance and lands on it exactly (also if the player just moves on). Each
  piece is collected once; the auto-collect toggle (session only, always on
  with Reduced Motion) uses the same path.
- **Serve celebration** (`ServiceOrderComplete.tsx`): Serve is latched to one
  call per screen (a double tap cannot pay twice); the till sound plays on the
  payment; the customer reacts to the dish's own grade — a cheer and
  "👏 Exceptional!" for Masterful, a nod for Clean; a tip shows as
  "💸 Generous tip! +$X" under the order pay. At 320×568 the card fits
  without scrolling (a tip on a two-line dish name may scroll, never clip).
- QA: `phase2-qa` (§5). Browser: `tools/e2e/phase2.mjs`. The e2e solver
  wipes the board (`wipeBoard`) when the cloth is offered, and takes an opt-in
  `aim` / `steady`.

### The knife's feel — glint, heat, juice, ring (developer 2026-10-24)

"Add effects to the knife while cutting so the cutting is satisfying and the
player gets dopamine from it." Presentation only (`game/knifeFeel.ts` says
when, `scenes/knifeFx.ts` draws, on the knife's own transform; the knife's
pose is untouched — docs/KNIFE_RULES.md). It builds with the run, so the
blade gets more alive the better the player cuts:

Matched to the developer's reference board (2026-10-24, "make the effects
like this": motion trail, impact, slice through, juice beads, combo build,
combo high, perfect / last slice):

| When                                       | What                                                                                                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| the knife moving                           | a soft motion trail — swooshes of the edge behind it (gold from ×10)                                                                                                      |
| every cut — impact                         | 16–25 juice teardrops and 4–7 seeds burst from the cut and arc onto the board, with a wet mist (dry food throws flecks of itself)                                         |
| every cut — slice through                  | a bright glint with a flare runs heel → tip (the spine catches it too); the edge's afterimage stays in the cut; the edge always carries a thin line of light; a 5 ms buzz |
| juicy ingredient (`JUICE`)                 | juice beads (teardrops) stick to the blade, slide down leaving a wet streak, and dry                                                                                      |
| combo ×5 (`bladeTier` 1)                   | the blade warms: a warm aura over the steel, a glowing edge                                                                                                               |
| combo ×10 (tier 2; Fever is at least this) | a gold edge with bloom and embers rising off it                                                                                                                           |
| combo ×15 (tier 3)                         | pulsing white-gold, more embers, sparks off the tip                                                                                                                       |
| combo milestones                           | a brighter glint and a lens-flare star at the tip; 14 ms buzz                                                                                                             |
| Perfect Slice                              | the whole blade flashes white; a big star; 18 ms buzz                                                                                                                     |
| the step's last cut                        | a flash, a double glint, the steel's "shing" (`AudioManager.playBladeRing`, under the "prepped" chord), a big star, the juice flicked off; 24 ms buzz                     |

A fresh ingredient starts cool and dry. Reduced Motion keeps only the edge's
colour and a short flash. QA: `knife-feel-qa`.

### Cutting feel, combo and New Best — Phase 1 (developer 2026-10-21)

Two parts of this deliberately override older rules on the developer's
instruction. Do not "restore" either without asking them.

- **Combo** (`COMBO`, `definitions.ts`): the cuts landed on the current
  ingredient step, owned by `PreparationScene` and sent on
  `CutCompletedPayload.combo` — the UI never counts on its own. Reset by
  STEP_STARTED and by restart. No break rule (only valid, guide-snapped
  cuts are ever committed, so there is no miss to break on). Awards
  nothing. A meter on the order card from ×2; a "Clean ×N!" toast once per
  milestone (5 / 10 / 15 / 20), below the board, `pointer-events-none`;
  the cut sound's pitch rises to ×1.12.
- **Feel**: the board gives along the blade's travel as well as down
  (`CUT_DRAG`, `boardNudge(axis, velocity)`); a Perfect Slice sounds
  sharper (×1.06); `AudioManager.playComboMilestone` and
  `playIngredientComplete` (once, on the cut that finishes an ingredient).
  Reduced Motion turns off the drag and the tilt.
- **Settle tilt — overrides the reference's "no rotation" rule.** Each
  piece leans up to `PIECE_SETTLE.TILT_RAD` (≈2.6°) about its own centroid,
  in proportion to its offset across the silhouette's half-width. It never
  reads the cut's angle, which is what caused the original crossing
  pieces. Full reasoning: the `PIECE_SETTLE` doc.
- **Knife Report "New Best!" — overrides Law 4 for this one line.** On a
  genuine improvement over `recipeProgress[recipe].best`
  (`game/bestVerdict.ts`): "✦ New Best!", "Best 72 → 85" and "Cleaner than
  your best +N%". Nothing for an equal or worse run; a first plate says
  "your first plate of this dish". The headline stays the qualityLabel and
  OrderComplete keeps Law 4. No save field, no money.
- **Replay**: "Prepare Again" is latched until the scene's STEP_STARTED, so
  a double tap can neither start nor credit two runs.
- **Knife Report on narrow screens** (fixed alongside Phase 1): the stats
  grid used to overflow the card at every game width up to ~460 px (its
  `1fr` column could not shrink below the Rhythm line's text), pushing the
  ideal-vs-yours diagram off the card and clipping "100" to "10" at 320
  px. Now `minmax(0, 1fr)`; under a 390 px-wide GAME the card, gaps and
  value column tighten (`@container` on the report + `@min-[390px]:`, the
  project's first container query — the game is a contain-fit frame, so
  a short wide window gives a narrow game); from 390 px it is the original.
- QA: `phase1-cutting-qa` (§5). Browser: `tools/e2e/knifereport.mjs`.

### Finding things: Achievements and the scroll cue (developer 2026-10-18)

- **Achievements** (`kc/Achievements.tsx`): the rewards ready to collect
  sit together at the top in "🎁 Ready to collect · n" (gold cards with a
  red "!" and their Collect; "Collect all · $X" when there are two or more —
  one `collectAchievement` each, one ledger entry each). The header's
  "$X waiting to collect" is a button that scrolls there. Below, filter
  chips All · In progress · Earned (≥ 48 px); each group lists in-progress
  ones first (closest first), then not started, then the earned ones; a
  ready one is never repeated there. The Kitchen's ranking card opens
  Achievements itself while money waits (`collectableTotal > 0`),
  Progress otherwise. e2e `achievements.mjs` 6–7.
- **Scroll cue** (`kc/common/ScrollCue.tsx`, mounted in `BottomNav`): the
  screens hide their scrollbars, so the screen's tallest vertical scroll
  area gets "▾ More" while there is more below (a tap scrolls most of a
  screen) and "▴ Top" at the end once well down; nothing when it fits;
  hidden under a lock hint or Grandma's pointer. Every screen with the
  bottom bar has it.
- **Level Complete with no reward:** a restaurant first completion always
  shows the card (Level 2's practice pays $0: "✓ Practice complete", with
  Grandma's line, the opened sections and the new day).

### Restaurant name (developer 2026-10-17)

`restaurant/restaurantName.ts`: `settings.restaurantName` (optional; absent
= not asked yet). App shows `RestaurantNameCard` once the intro is done and
holds Level 1 under it (restaurant build); "Open the doors →" saves the
typed name, cleaned (single spaces, trimmed, ≤ 24 characters), "Keep …"
saves the default "Your Restaurant". Settings → Restaurant name
(`RestaurantNameField`) and the map's nameboard change the same saved name
(the nameboard used to keep it in plain localStorage — that key is now
only read once, as the card's starting text). Progress and the City
Ranking show it. Display only: no money, ledger or progress reads it.

Use the existing KnifeCraft UI primitives and visual identity (warm
painted kitchens, wood/paper, Fraunces / Nunito / Caveat bundled locally).
Touch targets ≥ 48 px. Test at 320×568, 360×640, 390×844, 430×900,
768×1024. Do not add animation libraries or large assets; prefer CSS
transform/opacity. No external fonts, video or network requests at runtime
(only the Bridge CDN script); no bundled video since 2026-12-29 (§9).
Text sizes (developer 2026-10-08 "a little more size", then 2026-10-09
"a little too much — optimize, don't decrease too much"): the React UI's
small text sits about halfway between the original and the first bump,
~6–8 % above the original (descriptions and secondary lines 12–14.5 px,
badges 11 px, nothing below 8.5 px; Caveat lines +1 px, 13–17 px); new UI
uses these sizes.

### Short, game-style copy and the ⓘ InfoTip (developer 2026-10-16)

"Concise the big sentences … convey it with emojis … small points … if long
sentences are necessary add a small 'i' information symbol and only when it is
clicked let the information display; make the UI proper according to a game."

- **Primitives** (`kc/common/InfoTip.tsx`):
  - `InfoTip`: a 22 px ⓘ coin with a 48 px touch area. It opens a paper
    bubble with the longer text. One bubble is open at a time; a tap outside,
    Escape or resizing closes it; it follows a scroll and closes once its ⓘ is off screen. The bubble is portalled to
    `<body>` and drawn at the GameShell's scale, so a clipped card or a scaled
    frame never cuts it. Never put one inside a `<button>`.
  - `StatChip`: icon + short value ("⏱ $10/h", "↩ ~40 h").
  - `Points`: one icon + a few words per line.
- **The rule:** visible copy is a few words, icons and numbers. A longer
  explanation goes inside an `InfoTip`. Data copy (knife, board, station,
  staff and helper descriptions; why a role or tool is needed; forge details)
  is shown only behind ⓘ.
- **Swept (2026-10-16):** the Market (cards, Blacksmith, supplies,
  ingredients, Plan ahead, Second Floor), the Pre-Service Check, Daily Check,
  Closing Time, deliveries, supplier credit, the ingredient supplier, the par
  audit, every Business tab, Inventory, Restaurant Progress, the Journal, the
  Kitchen, the Second Floor view, the served card, the Replay Bonus sheet and
  the Level Complete notices. The story's narration is unchanged (frozen).
- **Guard:** `scripts/ui-copy-qa.mts` fails on any visible string over 14
  words outside an `InfoTip` (screen-reader text, the story and the cleaning
  mini-game are allowed), and checks the InfoTip's touch area and behaviour.
- Tests that pinned the old sentences now pin the short copy (the
  developer's rule change): `inventory-market-qa` 12c,
  `business-order-frequency-qa` U/U3, `restaurant-progress-qa` G22, e2e
  `restaurantendless.mjs` 1a/1c and `rushrestock.mjs`.

---

### Chef Pride: recognition, rivals, titles, dares, prestige, league and cards (developer 2026-11-23, audit remediation Batches 1-5, 2026-11-24)

Plan: `docs/planning/CHEF-PRIDE-PLAN-2026-11-23.md`. Measurement: `docs/planning/CHEF-PRIDE-MEASUREMENT-2026-11-23.md`. Audit: `docs/planning/CHEF-PRIDE-AUDIT-2026-11-23.html`.
Everything here is presentation and badges: **no money, no ad, no payout** (`reward: 0` achievements, nothing in the wallet or the ledger). Status: built and tested,
UNCOMMITTED at the time of writing; no Chef Pride build has reached players, so nothing about its effect on players is known.

**Features (what, where, tap, hidden):**

| Feature                           | Rule file (pure)                                                                                                   | Surface                                                                                                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Personal records, near-miss words | `restaurant/chefRecord.ts` (`chefRecordOf`, `recordRun`, `recordService`, `recordNews`, `nearMiss`, `bestPlateOf`) | Knife Report lines ("★ Longest combo yet: 12", "A hair from Masterful"): only on a STRICT earlier mark, never digits for the near-miss                                                                 |
| A plate's real time               | `restaurant/runClock.ts`                                                                                           | starts at the first touch of the board, excludes pauses, a retry starts a new clock, the Prep Cook's plates count none                                                                                 |
| Shift recognition                 | `restaurant/shiftRecognition.ts`                                                                                   | Level Complete shift card (`MilestoneBanner`): tier on the grade ladder, orders, accuracy, perfects, waste READ from the fridge (not tracked = nothing claimed); campaign, batch and Business services |
| Six chef identities               | `progression/chefTitles.ts`                                                                                        | Progress → City: title card with ⓘ; Kitchen chip (from 600 px tall); badge-only achievements `ach-chef-<identity>-<target>`                                                                            |
| 49 rival chefs                    | `restaurant/rivalChefs.ts`                                                                                         | Progress → City (rival line, respect line at rank ≤ 10 from Level 8); Kitchen rival line (from 700 px tall); celebration card; Paige's rival message                                                   |
| Optional daily dares              | `restaurant/skillChallenges.ts`                                                                                    | Kitchen's Next Customer details: "Take the dare" / "Not today"; from Level 5 (was 6 until 2026-12-11); a badge step, never money                                                                       |
| Restaurant Prestige               | `restaurant/restaurantPrestige.ts`                                                                                 | five tiers, Progress → City card with ⓘ                                                                                                                                                                |
| Weekly City League                | `restaurant/cityLeague.ts`                                                                                         | local, against nine seeded city rivals; no demotion; Progress → City card with ⓘ; a result card on the first visit after the week ends                                                                 |
| Shareable chef cards              | `components/kc/moments/*`, `kitchenMoments.ts`                                                                     | title, prestige, league promotion, rival passed; only by tapping Share / Save image; hidden on YouTube                                                                                                 |

**The five identity conditions** (`chefTitles.ts`; tiers are earned in order, each tier needs its main number AND, where listed, its second requirement; the
numbers are drafts to tune once players exist):

| Identity           | Main number                                                                   | Second requirement per tier                       |
| ------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------- |
| Precision          | perfect cuts 25 / 100 / 300 / 800                                             | Masterful (95+) plates 3 / 10 / 30 / 100          |
| Speed              | the fastest fair plate under 60 / 40 / 25 / 15 s (strict, to the millisecond) | none; a quick-clean counter alone gives nothing   |
| Cleanliness        | spotless services 5 / 20 / 60 / 150                                           | best streak of spotless services 2 / 5 / 10 / 20  |
| Customer Favourite | popularity 65 / 80 / 92 / 100                                                 | lifetime customer tips $25 / $100 / $400 / $1,200 |
| Restaurateur       | places climbed in the city ranking 25 / 40 / 47 / 49 (49 = #1)                | the top tier also needs 30 lifetime Endless stars |

Organizer is the sixth identity: Fridge Sort crates finished with three stars, 5 / 20 / 60 / 150 (unchanged by the audit). The Speed time is measured by `runClock.ts`; Speed no longer reads the older `quickClean` counter (it is still saved).

**Rival respect:** the last 12 rivals have hand-written respect lines; every other rival gets a deterministic cuisine / district template (`templateLine`), so
no rival is ever blank. Today the rival just behind a top-ten player is always one of the 12, so the template path is a safety net, not something a player
sees yet. **Paige's Later:** a rival message offers "Go there", "Got it" and "Later". Later hides it for this level and does not count it as given; it is
written as `later:<id>@<level>` in the EXISTING `business.guideSeen` list (cap 60) and the message returns next level. Got it gives it for good.

**Layout thresholds:** the Kitchen title chip shows from 600 px of window height (it sits inline, so it costs no height); the Kitchen rival line stays at 700 px
(at 600 it made the rank card 14 px taller and brought back the Batch 1 overlap of the Daily Gift and the open Next Customer details at 360x640).

**Save data:** ONE optional field, `business.chefRecord` (read by `chefRecordOf`, every number clamped; absent in an old save = defaults). It holds plates,
perfect cuts, best perfects, best combo, masterful, the Clean / Masterful runs, `fastestMs`, `quickClean`, the service accuracy marks, today's dare, dares
won, the league state and `seen` (short markers so each announcement shows once). `bestPlate` is NOT a field: `bestPlateOf(save)` reads the best of
`recipeProgress`. Nothing else was added to the save (Paige's Later reuses `guideSeen`). Old saves keep working (`chef-record-qa` A, `save-safety-qa`).

**Analytics:** only through `sendAnalyticsEvent`; the list and the delivery rules (each event only after the save that holds it, once, never from a preview)
are in the measurement document and guarded by `chef-pride-analytics-qa`. The instrumentation exists; nothing has been measured on players.

**Money:** none of this moves money. A record, a title, a dare, a prestige tier, a league result or a card pays nothing, so the frozen economy baselines are
unchanged (`economy-v2-campaign-simulation`, `restaurant-final-economy-qa`, `achievement-rewards-qa`). The single earning path is still the existing wallet and
ledger. League and prestige give no competitive advantage a player can buy.

**Known limitations:**

- Titles earned under the pre-Batch 4 rules are not carried over (the rules got stricter); no Chef Pride build had shipped.
- Speed times, streaks, tips and the 30 stars are drafts. A Prep Cook plate gives no perfects and no fastest time (honest, not a bug).
- League points are earned from Level 10; a week is Monday to Sunday of the device's calendar (a clock change moves the week).
- The league and the rivals are local and seeded: they are "the city's restaurants", never other players, and the UI says so.
- "Later" has no analytics event of its own.
- The separate Prep Cook Auto persistence bug (Auto served each order from an older copy of the game state: paid as a score-0 plate and lost the plate's record) was FIXED on 2026-11-24, see `docs/planning/PREP-COOK-AUTO-FIX-2026-11-24.md` and the Prep Cook Auto entry below. It was never part of Chef Pride.

**How to run it:** `npx tsx scripts/<suite>.mts` (list in §5 "Chef Pride suites"), then `npm run build && npx vite preview` and `node tools/e2e/<test>.mjs`.
`node tools/e2e/clean-profiles.mjs` removes Chrome profile folders left by a test that was killed (the harness removes its own on close and on exit; see its README).

### Restaurant Progress, painted and trimmed (developer 2026-11-25)

"Make the restaurant progress page exactly like this in the document" (`Restaurant Progress UI design.docx`, nine concept pictures, copied to `docs/planning/reference/restaurant-progress/`), then "optimize the page, there are multiple rankings and other things, check if they are actually required". Plan: `docs/planning/RESTAURANT-PROGRESS-REDESIGN-PLAN-2026-11-25.md`; Codex prompts for the pictures: `RESTAURANT-PROGRESS-CODEX-PROMPTS-2026-11-25.md`.

- **The kit** (`src/components/kc/progress/ProgressKit.tsx`, CSS `pg-card` / `pg-ribbon` / `pg-pill` / `pg-you` in `styles.css`): `ProgressCard` (a paper card with a gold ribbon heading, or a plain card with a small-caps label), `GlossBar`, `ValuePill`, `IconRow`, `StatTile`, `RankMedal`, `StatusMark`, `SubRibbon`, `ChefFace`, and `Art` / `PIcon` (a painted picture, else today's emoji / icon). Cards lay themselves out by their OWN width (container queries, `@min-[720px]:` = the wide mock-up layout), so one card set serves a wide window, a phone and in between.
- **The pictures** (`src/game/progressArt.ts`, `progressArtFiles.ts`, `scripts/progress-sheets.json`): named `<sheet>/<slug>` (10 Codex sheets, ~120 pictures). A picture is drawn only when its file is in `PROGRESS_ART_FILES` (generated by `scripts/make-progress-assets.py` from the Codex sheets in `Restaurant Progress Assets/`) and has not failed to load; otherwise the page shows today's icon. The script cuts each picture by its SHAPE (the Codex pictures fill their cell and cross its edge; the goal vignettes are cut by cell), trims it, writes a WebP with alpha (icons 128 px, medals 192, storefronts 320, goals 400, knives 360, boards 256, pieces 320, wide 560) and rewrites `progressArtFiles.ts`. Delivered 2026-11-25: 120 pictures, 1.3 MB (budget 2 MB, 90 KB each), loaded lazily as the page scrolls.
- **The page** (`RestaurantProgress.tsx`, `CityRanking.tsx`): restaurant build, in order: Achievements entry, City Ranking hero, Chef Title, Prestige (a strip of five part tiles), League, City Guide, Standing (storefront of the kitchen stage with the restaurant's name, Kitchen title / Stage / Next stage / Endless Restaurant), Numbers (six tiles), Next Goal (with a vignette), Campaign (levels, Chapters and Recipes bars, the journey track), Earnings (one card with the "Total Level Rewards" plaque and the chart), Journey, Knives (+ Knife Mastery), Cutting Boards (all 8), Milestones.
- **Removed from the restaurant build** (the page said it twice or wrongly): the "city benchmark" ranking (seven made-up restaurants that disagreed with the 50-restaurant guide) and its shield, the Popularity card (a tile of the prestige strip), the plain summary list, the "Restaurant Complete" row (the same rule as "Endless Restaurant"), "Remaining wealth" (= Current cash) and the plain campaign bar. Milestones shows the next six first, "Show all" opens the table. The classic build (`VITE_RESTAURANT_MODE=0`) keeps its old cards.
- **Tests:** `restaurant-progress-redesign-qa` (new), `tools/e2e/progressredesign.mjs` (new, eight window sizes, no sideways scroll, buttons >= 44 px, the removed cards gone, the Milestones toggle). Updated with RULE CHANGE notes: `restaurant-progress-qa` E3, `restaurant-measures-qa` A5, `restaurant-endgame-qa` W3, `restaurantendless.mjs` 3 and 4a (the removed row; the locked save is now Level 70 of 91), `economyv25.mjs` 2d (still stale for the 150-level numbering).
- **Left to do:** the side-by-side tuning against the nine mock-up pictures on a real phone and a wide window; the Market and the Blacksmith still draw their knives and boards in code (the painted ones are used on this page only).

### Business pages, painted (developer 2026-11-25)

"Make the Business UI pages exactly like this in the document" (`Business UI design.docx`, 11 concept pictures, copied to `docs/planning/reference/business-ui/`). Plan: `docs/planning/BUSINESS-UI-REDESIGN-PLAN-2026-11-25.md`; Codex prompts: `docs/planning/BUSINESS-UI-CODEX-PROMPTS-2026-11-25.md`. The document's two notes: each kitchen card prints its own description; the Menu uses the game's own dish pictures.

- **The kit:** the Restaurant Progress kit (`kc/progress/ProgressKit.tsx`: `ProgressCard`, `RibbonHeading`, `ValuePill`, `GlossBar`, `Art`, `PIcon`) plus `kc/business/BizKit.tsx` (`GoldButton`, `IconTile`, `OneWalletFooter`, `BIZ_ART`). `ProgressCard` / `RibbonHeading` take `dark` for the walnut ribbon with a leaf sprig (Menu, Operations); CSS `bz-ribbon-dark`, `bz-hot` (the gold-tinted "this one" row), `bz-thead` (the brown table head) in `styles.css`.
- **The pictures** (`src/game/businessArt.ts`, `businessArtFiles.ts`, `scripts/business-sheets.json`): named `<sheet>/<slug>`, written `biz:<sheet>/<slug>` on a page (the shared `Art` / `PIcon` route the prefix); 9 Codex sheets, 79 pictures, `public/business/art/`. The same cutter as the Progress art: `python scripts/make-progress-assets.py --business [--skip=<sheet>,...]` (reads `Business UI Assets/RB-<sheet>.png`, cuts by shape, WebP, budget 2 MB / 90 KB each). A missing picture shows today's emoji or drawing; `scripts/business-ui-redesign-qa.mts` B5 forbids a blank icon slot.
- **Pages:** Overview (`PaceCard.tsx`: three Earned / Costs / Net tiles with a last-day and an average pill, the guests row, the Second Floor row; `RankCard` with the rank medal (`restaurantProgress(save).rank.tier`, 0 to 4); `OneRestaurantNote` four tiles; `OneWalletFooter` on every restaurant tab). Equipment (`BusinessRefrigerator.tsx`: painted banner with the title written on its blank plaque, "Your refrigerator" with Space and Condition meter rows, three refrigerator cards with the current one on a sunburst, the knives card). Upgrades (`KitchenUpgrades.tsx`: the selected kitchen with tagline, description and benefit; every kitchen card prints its own description under its wood name ribbon). Suppliers (`IngredientSupplier.tsx`, `Deliveries.tsx` standing orders, `BusinessSuppliers.tsx` conditions and three contract cards; the "Possible supplier events" list is behind the info tip of Today's supplier conditions). Menu (`BusinessMenu.tsx`: heading plaque, category chips with painted icons, a dish card with the dish's own plate from `public/dishes` on a wood frame, the price between two laurel branches, the green On switch, three money tiles; the narrow layout stacks). Operations (`BusinessDashboard.tsx` What needs attention with a picture per alert, Today's service with the wood "Open Service" button and the end-of-day rows; `BusinessInspections.tsx` seven painted checks with status badges; `BusinessFinance.tsx` two columns wide; `BusinessHistory.tsx` a table with date pages; `BusinessAnalytics.tsx` best sellers with their plates, purchasing tiles, supplies rows).
- **Not in the document and unchanged:** the Staff tab, the tab strip, the header, the Cleanliness and Inspection detail screens. The Suppliers, Menu and Operations photo banners are no longer used (Equipment keeps `equipment-banner.webp` as the fallback of its painted scene; `staff-banner.webp` is the Staff tab's).
- **Tests:** `scripts/business-ui-redesign-qa.mts` (new), `tools/e2e/businessredesign.mjs` (new: six tabs at eight window sizes, no sideways scroll, buttons >= 44 px, the cards, the descriptions, the dish photos). Updated with RULE CHANGE notes: `business-ux-qa` S5 (the Menu's On/Off switch is 96 px wide and its chips carry an icon, both still 48 px tall), `tools/e2e/restaurantbackoffice.mjs` 4 (a kitchen tile's text now carries its description, the state is the last words), `tools/e2e/widelayout.mjs` W3 (Suppliers, Menu and Operations have no photo banner any more).
- **Card backgrounds** (developer 2026-11-25, like the Overview's "Your restaurant today"): a blurred photo behind the City ranking hero (`CityRanking.tsx`) and the Opening briefing card (`DailyMaintenance.tsx`, `data-testid="opening-briefing"`): `CardBackdrop` in `ProgressKit.tsx` (a 40 % walnut veil, a left-to-right shade on wide cards) over `public/business/bg/{ranking,briefing}-{wide,tall}.webp` (from `Business UI Assets/RB-bg-*.png`, 1200 px, about 10 KB each; the tall picture below 560 px of card, the wide one from there). A failed picture hides the backdrop and the card keeps its wood. The briefing's second button is `cream` (the ghost one was muddy on the photo) and its count pill has a dark backing. QA: `business-ui-redesign-qa` G.
- **Art status:** all 9 sheets delivered and cut (79 pictures, 701 KB); `RB-icons-b` and `RB-decor-c` were regenerated after a wrong first delivery (the first `icons-b` was the Restaurant Progress set). **Left to do:** tune against the 11 pictures on a real phone.

### The first Dinner Rush (developer 2026-11-26)

- **What:** the first-20-levels plan's row 18, "first Dinner Rush: a surge of guests, a bonus for serving them all". The developer chose the opt-in version: **Hype and a badge, no money, no timer**. The evening service ALREADY pulls an extra guest (`guestDemand.ts`: the "hour" part of the pull, +1 on a Lunch or Dinner, from the level dine-in opens), so no guest, queue, arrival or stock rule is added; the rush is the announced, counted and rewarded moment on top of the service's own guests (`serviceGuestPlan`).
- **When** (`restaurant/dinnerRush.ts` `dinnerRushFor(save, n, firstPlay)`): only a first play, from Level 18, when `serviceNameAt` says the service is the Dinner, with at least 2 guests, and while `chefRecord.rushes` is 0. A later Dinner is a rush too if none was cleared. The meal comes from the day's schedule (`servicesForDayAt`: from Level 18 a day is Breakfast, Lunch, Dinner), so which level is the first Dinner depends on where the day opened.
- **What the player sees:** the Kitchen's Next Customer details ("Dinner Rush: serve all N guests · +30 Hype and a badge", an ⓘ explains it, a 🔥 on "View Details" while it is closed); the guest button on the served card reads "🔥 Rush n/N: dish · price"; the card at the end.
- **Cleared** (`rushCleared`): the saved count of handled guests reached all of them AND nobody walked out. A guest who walks out is counted as handled in `levelProgress.menuGuests` (so the next guest is offered), so the walk-outs are asked from the live door queue (`doorView(door).walkedOut`); with no door queue (a reload in the middle of the service) it is never cleared. Finish Level is always there and a service that is not cleared loses nothing: the rush stays for the next Dinner.
- **Reward:** `addHype(withRushCleared(save), 30)` in `completeCampaignLevel` beside the milestone chest: the Second Floor's Hype (the chests give 15 to 40), one `chefRecord.rushes` count (a counter like `daresWon`, because the `seen` list keeps only 60 markers and could drop one), the badge-only achievement `ach-dinner-rush-1` "Rush Hour Hero" (reward 0), a Congratulations card (`Celebration.kind = "rush"`, merged with a chest or a ranking card) and the `dinner_rush_cleared` event. NEVER money, stock or the ledger.
- **The chest ad was NOT built, by decision** (developer 2026-11-26, "do whatever is best"): the four milestone chests (Levels 5, 10, 15, 20) open once each in a lifetime, all in the first 20 levels where ad fatigue costs retention most, and doubling 15 to 40 Hype is a weak reason to watch an ad. A rewarded placement still needs the developer's explicit yes (CLAUDE.md section 2).
- **Tests:** `dinner-rush-qa` (which meal, replay / early / lone-table guards, cleared rules, no money / ledger / stock moved, once only, the badge, the wiring), `tools/e2e/dinnerrush.mjs` (the Kitchen card at 390, 320 and wide, and no rush at Breakfast). Playing and clearing a rush through the page is NOT browser-tested. RULE CHANGE: `oven-step-qa` E2's allow-list gained `regularGuest.ts`, `branchLook.ts` and `dinnerRush.ts`.

### The Kitchen's life: steam, lamps, a beam of sun, glints and a slow push-in (developer 2026-11-26)

- **What and why:** the developer's Gemini clip of the Grand kitchen (a slow camera push-in; steam curling off the copper pot; warm lamps; sun through the arched window; a star glint on the copper) was turned into a live layer for ALL SIX kitchen stages, tall (the phone's 1080 x 1920 skins) and wide (the 1920 x 1080 paintings). It is NOT the video: CLAUDE.md allows no other bundled video and no large assets, so it is CSS animation over the existing painting.
- **Slow zooms in Firefox** (developer 2026-12-29, "shivering a little in mozilla firefox"): Firefox rounds everything under a plain `scale()` to whole pixels, each piece at its own moment, so a zoom of 4.5 % in 30 s jumped by 0.6 px and sometimes backwards. Inside `@supports (-moz-appearance: none)` the same keyframes (`ka-push`, `kc-poster-pan`, `kc-breathe`) use `perspective(1000px) translateZ(1000 - 1000 / scale)`: the same size, never rounded (0.03 px measured). A new zoom or bob slower than about 5 s needs the same block. Guards `kitchen-ambient-qa` D6, `tools/e2e/firefoxzoom.mjs`.
- **Where:** `game/kitchen/kitchenAmbient.ts` (pure data: per stage and layout the `pots` (steam rises from the rim), `lamps` (glow width `r`, only where the painting has a lamp: Stage 4 and up), the `window`, the `glints` (copper pans) and the push-in `origin`; all in percent of the picture, drawn onto the real pictures and checked by eye) and `coverRect` (`object-fit: cover` as a rectangle); `KitchenBackground ambient` (puts the picture and the layer in ONE `.ka-stage` the size of the painting's cover box, measured with `useBoxSize`, so a point stays on the same pixel of the painting in any window; the game's own scaling of its logical layout is why the test compares the stage to its container, not the window); `KitchenAmbient.tsx` + `kitchenAmbient.css` (steam = three puffs per pot with a bright core and a cool shadow rim so they read on light walls; lamps breathe; a skewing beam with 6-7 dust motes; glints rotate and fade every 6.4 s; the stage scales 1 to 1.045 over 30 s). Index-based spreads, never `Math.random`.
- **Light:** only `transform` and `opacity` are keyframed, a few dozen small gradient elements, no filter or blur, no image, no canvas, no request. **Reduced motion:** the app's `kc-reduced-motion` class (Settings) and `prefers-reduced-motion` hide the layer and stop the push-in.
- **Only the Kitchen home** passes `ambient`; the upgrade previews (`KitchenUpgrades`) and the journey thumbnails stay still.
- **Tests:** `kitchen-ambient-qa` (the anchor data, `coverRect` in every window shape, only transform / opacity animated, nothing loaded, the wiring), `tools/e2e/kitchenambient.mjs` (each stage in a phone and a wide window: drawn, moving, on the painting, reduced motion off). RULE CHANGE: `phase5-qa` A12 allows the `ambient` flag.
- **Steam v1.1 (2026-11-26, history; replaced by v3 further on):** four curling plumes per pot (the outer `.ka-steam` rises and drifts, the inner `.ka-steam-body` sways and widens on its own beat), a low haze (`.ka-haze`) and a burner glow (`.ka-burner`) under each pot. The painted-wisp path is wired and OFF: `KITCHEN_STEAM_SPRITES = 0`; raise it to the number of `public/kitchen-fx/steam-N.webp` files (Codex sheet FX-1) and the plumes become those pictures (6 since 2026-11-26). **Steam v2, out of the lids (developer 2026-11-27):** `pots` are measured LIDS (`AmbientPot`: x, y = the line the lid sits on, top, w, base, open); (**v3, the same day: the wisps are replaced** by a simulated steam film like the developer's reference: `steamPlume` + `STEAM_PLUME`, `public/kitchen-fx/plume.webp` made by `scripts/make-steam-plume.py` (10 x 6 frames, seamless 7.5 s loop, the lid line at 0.91 and the lid 0.56 of a frame wide); `.ka-plume` lays it on the pot's rim and its two `.ka-film` layers step frames and cross-fade (`plus-lighter`). To change its look, edit the script, rerun it, and keep `STEAM_PLUME` and the CSS timings equal (`kitchen-ambient-qa` D8/D9).) `ambientAlignX/Y` keep an upright phone's painting to the right and a sideways phone's to the bottom; upright phones 761-960 px tall have a compact button column (Kitchen.tsx). To move a pot, re-measure its lid on the painting. **Plan for the other screens:** `docs/planning/SCREEN-ANIMATION-PLAN-2026-11-26.md`; **art prompts:** `docs/planning/ANIMATION-FX-CODEX-PROMPTS-2026-11-26.md` (replaces the old Part 6 steam prompt).

### Second Floor leftovers: the floor streak, the branch looks, the wide fridge chip, Paige's thought cloud (developer 2026-11-25)

- **The floor streak** (`restaurant/secondFloor.ts`, state `business.secondFloor.streak = { days, last }`, `last` a device-local day key from `dailyKeyFor`): a collect that pays something counts for today (`floorStreakAfter`: the same day changes nothing, the next day adds one, a gap starts again at 1, a saved day LATER than today, i.e. a clock set back, changes nothing). From day 2 every collect that day pays `floorStreakPct(days)` more: +2 % a day to +12 % on day 7 and after (`FLOOR_STREAK`), rounded down to whole cents (`floorStreakBonus`). The bonus is added to `floor.bonus` before banking, so it is paid in the SAME one `automation-income` ledger entry (opening + ledger = closing holds). Opening a branch keeps the streak. Old saves have none. It is NOT the daily-gift streak (`daily/giftStreak.ts`): that one stays as it was. The Pickup Counter panel shows it under the Collect button (`data-testid="floor-streak"`), and the button's amount includes the bonus.
- **The branch looks** (`restaurant/branchLook.ts`): `BRANCH_LOOKS[branch]` (Original, Copper, Garden, Harbour, Royal, Golden) is a CSS colour filter put on the Second Floor picture and on its edge fill (`MapEdgeFill` `filter`), plus an accent and a name; `BranchBadge` (SecondFloorView) shows the painted emblem `progress/branches/branch-<n>.webp` (Codex sheet `BR-1`, cut by `scripts/make-chef-assets.py`, optional) or a coloured numbered plaque.
- **The wide map's fridge tier:** `wide-fridge-chip` on the Refrigerator room (the tall plan draws the SVG `FridgeMapOverlay`).
- **Paige's thought cloud:** `AssistantHost` sets `data-thought` on her bubble while the pose is "think"; `assistant.css` rounds it and replaces the pointed tail with two small circles. M01 (her identity sheet) is only the reference Codex works from, never a game picture.
- **Tests:** `floor-streak-qa` (the rules, a real collect and its ledger entry, the guards, the branch looks, the wiring); `restaurant-second-floor-qa` is unchanged and passes.

### Painted rival chefs, prestige emblems and the health inspector; the regular guest; the Top-N card (developer 2026-11-25)

- **The art** (Codex sheets, prompts in `docs/planning/REMAINING-ART-CODEX-PROMPTS-2026-11-25.md`): 49 rival chef busts (`RV-1..5`), 5 prestige emblems (`PR-1`), the inspector in 4 poses (`HI-1`). `scripts/make-chef-assets.py` (map: `scripts/chef-art-sheets.json`, rival ids in the city-ranking order) cuts them into `public/portraits/rivals/<rival-id>.webp` (256 x 320), `public/progress/prestige/tier-0..4.webp` and `public/portraits/inspector/{arrival,pleased,neutral,disappointed}.webp`; 58 pictures, 12-30 KB each. Source folders (`Rival Chef Assets/`, `Prestige Assets/`, `Inspector Assets/`) are not part of the build.
- **Where they show** (`game/chefArt.ts` paths, `kc/common/PaintedPortrait.tsx` draws: lazy, decorative, the old emoji / icon is the fallback when a file cannot load): `ChefFace` (ProgressKit) shows a rival's own chef on the City Ranking rows, the dare and respect lines and the league table (the player and unknown ids keep the five generic busts); the prestige card shows the tier's emblem (the small painted icon is its fallback); the celebration card shows the passed rival's chef (rank) or the tier's emblem (prestige) (`Celebration.portrait`); the Pre-Service Check's inspector card shows his arrival at the door and then his reaction to the grade (A pleased, B neutral, C disappointed).
- **The regular guest** (`restaurant/regularGuest.ts`, first-20-levels plan row 13): from Level 13 Sofia (roster id `priya`) is the first guest of every FIRST play of a level (not a replay, not a retry that already served a plate): her face, a greeting that remembers the visit (the first is "First time here...", then they cycle) and "Sofia's order · ⭐ regular" on the order card (a lone guest). The visit number is the level number, so there is NO SAVE FIELD; the swap is made on the `ServiceSession` after it is built (`withRegularGuest`, applied in `buildCampaignServiceSession`), so the dish, the pay, the stock and the random sequence are untouched, and the order after hers is never Sofia too. Level 13's complete card adds "Sofia liked it and will be back".
- **The Top-N card** (`restaurant/celebrations.ts` `topMilestone`, plan row 19): a climb that crosses Top 40, 25, 10, 5 or #1 retitles the rank card ("You're in the Top 40!") and adds "Next: Top 25"; tied to the rank, not a level (rank is a function of completed levels: Top 40 is reached after Level 11 in the 91-level campaign, not 19 as the old plan said).
- **Already built, not rebuilt:** the daily streak (`daily/giftStreak.ts`, 7 days, Day 3 $100 and Day 7 $300, on the Kitchen's gift card).
- **Not built (needs the developer):** the first Dinner Rush (L18), a chest ad (a rewarded placement needs a yes).
- **Tests:** `chef-art-qa` (the files, the id order, the path helpers, the celebration portrait, the wiring), `regular-guest-qa` (the regular, the no-ops, purity, the Top-N lines), `tools/e2e/chefart.mjs` (faces and emblem decoded at 390 / 1815 / 320 px; the inspector arrival and reaction), `tools/e2e/regularguest.mjs` (Level 14 Sofia, Level 12 ordinary, the card fits at 320 and wide, Level 13's line).

### The Kalpaka tree (developer 2026-12-28)

"Can you add this decorative Kalpaka tree somewhere in the game" (their picture `art-source/kalpaka-tree/reference.png`; the plan approved with the Codex prompt).

- **Planted, in a round bed on the paving** (RULE CHANGE, developer 2026-12-31: "it feels like the tree is on top of the flower section, move the tree a little towards the empty space in front and optimize the tree's base round"; before that a ragged stone bed that ran under the flower boxes): the pot is cut away and the tree stands in one round kerb of 26 even stones with a front of its own (`kerb_bed()` in `scripts/make-kalpaka-art.py`: `tree-bed.webp`, the stone's grain, grass and flowers from the painted bed).
- **Where:** beside the entrance on every kitchen's Restaurant map: left of the door upright, right of it on the wide plan. ONE table, `kalpakaPlace(wide, stage)` in `game/restaurant/kalpaka.ts` (% of the map picture): the bed lies on bare paving, in front of the wall's flower boxes and behind the planters at the front edge; two upright maps (flourishing, grand) have a lantern further in, so the tree stands further back there. `kalpaka-qa` D holds the paving of all twelve pictures. `restaurantMap/KalpakaTree.tsx`, `kalpaka.css` (`kalp-`).
- **Beside "2nd Floor":** in a 4:3 window the button moves down onto the paving under the map (`upstairs.css`), in a small one to the bottom row left of the zoom buttons, so it never lies over the tree.
- **Lamps:** thirteen, one a chapter, lit when that chapter is finished (`game/restaurant/kalpaka.ts` `kalpakaState`, derived from `levelProgress`: nothing saved). A new restaurant has none lit.
- **A tap** opens it on its sunset terrace (upright and wide pictures): the title, the lamps lit and the services to the next one. Esc or the X closes.
- **Decoration only:** no money, prize, Reputation, ad or wish to pay for. It is a sacred tree to many players; keep it so (`kalpaka-qa` B1).
- **Art:** `scripts/make-kalpaka-art.py` from `Kalpaka Tree Assets/` (Codex, `KALPAKA-TREE-CODEX-PROMPTS-2026-12-28.md`) into `public/kalpaka/`. The lamps, tassels and falling flowers are separate pictures placed in % on the tree; nothing moves under Reduced motion.
- Guards: `kalpaka-qa`, `tools/e2e/kalpaka.mjs`, design audit `KC_PART=kalpaka`.

### Bread, as the real recipe does it (developer 2026-12-29)

The loaf is the baker's, ready baked; the oven is its SECOND time. All eleven dishes were checked against published recipes (America's Test Kitchen, Tastefully Grace, Love and Lemons, Food52 and others).

| Dishes                                                       | On the counter, before the oven             | In the oven                   | After                                                                                                                |
| ------------------------------------------------------------ | ------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Garlic Bread                                                 | mash the garlic into soft butter, spread it | bakes again until golden      | salt                                                                                                                 |
| Baguette Rounds, Baguette Crostini Prep                      | olive oil                                   | toasts                        | (tomato), salt, oregano                                                                                              |
| Baguette & Cheddar Rounds                                    | olive oil, the cheddar                      | bakes until the cheddar melts | apple, honey, pepper                                                                                                 |
| Bruschetta Trio, Bruschetta for the House                    | nothing                                     | toasts plain                  | garlic on the WARM toast (smashed cloves are rubbed on and leave nothing), then tomato, mozzarella, basil, oil, salt |
| Tomato Basil Toast, Avocado Baguette Toast, Family Antipasto | nothing                                     | toasts plain                  | topping, then oil and seasoning                                                                                      |
| Mushroom Bruschetta                                          | nothing                                     | toasts plain                  | mushrooms fried with garlic, thyme and butter                                                                        |
| Peach & Cheddar Board                                        | nothing                                     | never                         | fresh baguette, not toasted                                                                                          |

- **Rules:** `ovenStep.ts` `beforeBaking` (the steps on the tray), `bakedOn` (what was cut and is baked on, so the stove does not ask for it again), `TRAY_TEXT`, `BAKE_TEXT`; `cookLine.ts` `warm` (garlic before any topping: a hint, never a block).
- **View:** `OvenStep.tsx` `CounterScene` (state `tray`): the player's own kitchen counter, one button a step, "Step 1 of 3" in the header, then "Into the oven". Toast that needs nothing goes straight in, as before. Under Reduced motion nothing is carried about.
- **Art:** `scripts/make-bread-prep-art.py`, made from the game's own paintings (tray, crock and spoon, melting cheddar in four stages).
- **Words:** the board's card says "Baked loaf" (`levelChecklist.ts` `boardName`); the Market keeps "Bread".
- No cut, grade, pay, stock or ledger changed. Guards: `oven-step-qa` G1-G7, `cook-line-qa` R1 / K9 / K10, `ovenrecipes.mjs` R6, `ovenstep.mjs`.

### The nine bugs of 2026-12-29 (developer's Word document; plan and causes `docs/planning/BUGS-PLAN-2026-12-29.md`)

- **Bread:** no oven film. `OvenStep.tsx` + `oven.css` draw a painted oven (`room-oven-{wide,tall}`) and the dish's own slices (`slice-{bread,baguette,garlic}`: as cut, half, golden, burnt). `scripts/make-bread-art.py`. The loaves on the board are paintings in the board's own outline (`textures/boardPhotos.ts`). Tests `ovenstep`, `ovenwide`, `ovenrecipes`, `ovenbaguette`.
- **Dishes:** 24 paintings redone after their real recipes (`scripts/dish-sheets.json` sheets `dishes-1..4`; the later sheet wins).
- **Oil and water:** oil is a pool of clear gold in the DEPTH of the pan (developer 2026-12-29: "not just floating around"): the pans are seen at a slant, so the lowest place (`stoveLayout.ts` `floor`, measured on the painted bottoms) lies low in the opening and the front rim hides its near edge; food stands in it (`stoveLiquid.ts` `drawFilm`, `windowLight`; the painted light of `scripts/make-liquid-art.py` only plays on it). Frying oil is the same gold, calm until hot. `cook-line-qa` L5, L6; `tools/e2e/stoveoil.mjs`.
- **Under Safari's floating bar:** `src/lib/underBar.ts`, only in a browser tab on an iPhone or iPad, never inside YouTube: the screen's picture runs on under the bar, every button stays above it. `tools/e2e/underbar.mjs` (simulated; a real iPhone is the proof).
- **Everything together:** `common/sceneCurtain.ts` + `ScreenReveal.tsx`: a picture of 42 % of the window or more that is still on its way hangs one curtain (8 s at most, small pictures 2.5 s more); taps go through. It was a wait of 1.1 s that knew nothing of rooms opened inside a screen. `tools/e2e/scenefirst.mjs` holds every picture back 1.9 s on every page, cleaning room, the sink, the stove and all nine games and looks at every frame (`KC_CONTROL=1` = without the curtain: it must fail).
- **Grilled meat:** `public/board/cooked-*.webp`, bent into the board's outline by `scripts/make-cooked-meat-art.py` from `scripts/meat-outlines.json` (exported from the game's shape code); laid `source-atop` in `cookedMeat.ts`. The same breast lies on the grill. `cook-line-qa` M7, `cookmeat.mjs`. Cuts, grades and pay read none of it.
- **Closing time:** one broad night picture for every window with the restaurant's name on its sign (`py -3 scripts/make-toon-art.py closing`). `tools/e2e/closingnight.mjs`.

### The ten issues of 2026-12-29 (developer's second Word document; plan and causes `docs/planning/BUGS-PLAN-2-2026-12-29.md`)

- **Finishing the plate** (RULE CHANGE, developer 2026-12-31: "the toss animation is very stupid and unrealistic, either make it as a single button toss and garnish and make it directly convert to final dish"; from 2026-12-29 it was a toss with a spoon going round, then a garnish that fell): once all the food is on the plate the trays make room for ONE button (`cook-finish`), and only then the bell lights. `game/cooking/finishing.ts` = the move (toss, stir, arrange, skewer), its words, and each dish's garnish as its painting shows it (seven paintings have none, so their button says only "Toss"); `cookLine.ts` `finishDue`, `actFinish`; `stoveDraw.ts` `drawMade`, `FINISH_MS` (0.42 s, a fade and a small bounce into the finished painting). It cannot fail and changes no star, pay or stock. A dish whose meat is cut after cooking comes back to the counter after that cut (`finishingRecipe`, `Preparation.tsx` "finishing"), then the Knife Report. The 215 half-finished paintings (`public/cook/dish/bare/`), `make-dish-bare.py` and `dish-garnish.json` were removed (2.7 MB less to ship; they are in Git before 2026-12-31). `cook-line-qa` V, `cookmeat.mjs`, `cookline.mjs`; pictures: `KC_FINISH=1 node tools/e2e/cookshots.mjs`.
- **Every cut has its picture:** `CUT_LOOKS` + `lastCuts` (`cookRecipes.ts`): the stove shows the player's own cut (chopped, diced, sliced, julienned ...), `cook-line-qa` N. 150 of the 222 paintings were painted again from their cuts (`scripts/dish-sheets.json` sheets `plates-01..13`); dish by dish: `docs/planning/DISH-MATCH-AUDIT-2026-12-29.md`.
- **The room's other guests** (wide dining room): `ambientDiners.ts` `ambientVisits`: each orders (bubble), eats (plate), is done (empty plate) and goes, over three orders of the kitchen; somebody else takes the chair. They pay nothing. `service-floor-qa` F2, F3; `tools/e2e/roomguests.mjs`.
- **Wiping:** every stain is its own small picture, the sponge moves once a frame, the bar five times a second, and the screen underneath is not painted (`data-covers` / `data-covered`, `styles.css`). The sponge is always in the hand: it goes along with a mouse before and after a rub and lies where a finger lifted it; glints are soft and round, no stars; the wide side column shows the tool large. `tools/e2e/wipesmooth.mjs` measures it in Firefox (`KC_BROWSER=chrome` for Chrome).
- **Burning soon:** the festival's `warn` event (`festival/kitchen.ts` `burnsSoon`): a recorded kitchen timer beeps when food is past its best and faster just before it burns, with a flame on that pan. `festivaltimer.mjs`.
- **The Kitchen's cards and side bar** (developer 2026-12-30, one mock-up): `scripts/make-hud-art.py` cuts frames and ornaments from our own painted boards into `public/hud/`; `kc/hudArt.tsx` hands them to `styles.css` ("HUD FRAMES") as whole addresses. City Ranking and the next kitchen = carved board, Daily Gift = cream card with its days on a string (coins on day 3, star on day 7), the side bar = a floating wooden panel over the room (`data-under-rail`: the room runs on behind it). Looks only. The upright phone keeps its bottom bar. Guards `tools/e2e/kitchenhud.mjs`, `kitchenfit.mjs`, `fullscreen.mjs`.
- **Sauce shelf:** its own room; the cabinet STANDS ON THE FLOOR (developer 2026-12-30: it hung before the window): `SauceShelf.tsx` places and sizes the room so its floor (`ROOM.floor`, a share of the picture) begins at 96.5 % of the cabinet's height at every window shape, with a contact shadow; the upright room is composed by `standing_room()` in `scripts/make-bugs2-art.py` (plain wall, ivy, the wide room's panels and floor); guard `saucestation.mjs` S9c, 11 sizes; **Done** goes back to where the player came from, "Make a sauce" shows only when one can be made now. `sauce-station-qa`, `saucestation.mjs`.
- **URGENT in the Market:** `marketNeeds.ts` `isUrgent` is the one rule (next service, its guests, tonight's close; also a required knife, board, machine or Floor Server): red ribbon and gold glow on every tab until enough is bought. `marketurgent.mjs`.
- **"Take it out"** is on the screen only when it works, and no button of the oven is ever disabled; the touch counts at the time the finger came down. `ovenstep.mjs` O9. Cheddar slices are painted to the crust (`scripts/make-bread-prep-art.py`).
- **Page rooms:** the Market, Business, Daily Maintenance, Inventory and Achievements stand in cartoon rooms (`landscapeArt.ts`).

### Silent when off screen, and friendly to the player's own music (developer 2026-12-28)

"The game audio is playing after tab switching and browser minimizing" and "the game audio should not interrupt or pause the yt music".

- **The output is let go, not turned down** (`AudioManager.syncOutput`, `outputWanted`): a platform or player pause, an ad, YouTube's mute, or Sound and Music both off fades the music (0.4 s) and then SUSPENDS the AudioContext; effects still sounding are cut. Allowed again: resumed at once. No tap, focus or pageshow wakes it during a pause (those two listeners are gone: Integration 6 bans the Page Visibility API "or similar web APIs").
- **Phaser has no sound system** (`audio: { noAudio: true }` in both bridges): it opened a second, unused AudioContext on every level that nothing stopped.
- **The player's music goes on:** iPhone `navigator.audioSession.type = "ambient"` (it was "playback", an exclusive type that pauses every other player). The iPhone's silent switch now mutes the game too (YouTube: "MUST respect system audio setting and mute button"). On Android Web Audio asks for no audio focus, so it mixes; an `<audio>` element or a film with sound WOULD take it, so neither is allowed (`audio-qa` N6). What the YouTube app itself does with a video in its own player when a Playable opens is YouTube's and cannot be set by a game.
- **The GitHub test page** has no YouTube to send `onPause`, so its build alone (`VITE_WEB_TEST_PAGE=1` in `deploy.yml`, `src/game/webTestPage.ts`) sends the same pause when its page is hidden. A normal `npm run build` has none of it and the preflight fails an upload that does.
- Guards: `audio-qa` N1-N9, preflight, `tools/e2e/audiofocus.mjs` (the real tab switch, the minimised window, the stand-in's onPause).

### Technique realism and the cutting-board cloth's sound (developer 2026-11-25)

Reported from play: the cutting-board cloth had a "cutting type" sound under the wiping; the Sliced & Diced Steak level showed one steak that was only diced; Rock Mince "only requires slicing". Audit of all 221 campaign recipes (every step, instruction and level description checked against the engine) and the fixes:

- **Wipe sound.** `wash-wipe.mp3` was built from the pumpkin-peeling friction recordings plus a cloth. `scripts/make-audio-assets.py` now builds it from the two cloth recordings only (`cloth-heavy`, `cloth`; three shifted copies for a steady bed, same loudness). Only that one file changed; `audio-qa` passes. The soapy sponge and the other washing beds still use the friction recordings.
- **Rock Mince is a real mince** (`definitions.ts` `TECHNIQUES.rockMince`): a fine GRID cut both ways (5 x 5 = 10 cuts; Dice is 3 x 3 = 6), no longer 12 parallel taps that played exactly like Slice. Used only on garlic and ginger. Its how-to card teaches both ways.
- **A dish never takes ONE piece through two different portion cuts** (slice then dice, dice then chop): the second cut is a FRESH piece (`chainBreak`). Fixed: Sliced & Diced Steak (slice one steak, dice a fresh one), Onion Two Ways (a fresh onion with its own Peel step), Potato, Two Ways (a fresh peeled potato), Bruschetta Trio (a fresh tomato). A cut after a peel or a halve is the normal chain and is unchanged; the "Two Cuts / Two Ways" branch dishes already did this. Each fresh piece is counted in the stock and food-cost rules (`ingredientInstancesFor`).
- **Economy.** The frozen campaign baseline moves: revenue 51,275 -> 51,345 (the added Peel step is one more step's pay), COGS 11,317 -> 11,373, net 284,951 -> 284,965; completion pay and quality bonuses unchanged; the classic completionist $190,015.07 -> $190,031.77. Every suite that pins the baseline was updated with a RULE CHANGE note (CLAUDE.md section 7 too).
- **Checked and fine:** every recipe step uses a technique its ingredient allows; every level description names only ingredients the level cooks; the step text matches the steps (apart from the Peel the game inserts for foods that must be peeled).
- **Not changed (a question for the developer):** `chop` on onion, potato, carrot and garlic is still parallel strokes like Slice (jittered, "never precise"); only the cluster foods (basil, parsley and so on) chop as a cross-cut. A cross-cut Chop would be the same kind of fix as Rock Mince but touches the early levels.
- **Tests:** `technique-realism-qa` (new), `tools/e2e/techniquerealism.mjs` (real play: the mince is 10 cuts, the steak is sliced then a fresh one diced).
- **Coconut and mango are peeled first** (developer 2026-11-25, with a screenshot of Salmon & Coconut: "how can coconut be chopped without peeling the shell"). The coconut was `peelDecoupled` (the v2 level document had made it Halve-then-Chop), so the knife went through the husk. It is now peel-first like onion, pineapple and watermelon: `peelDecoupled` is removed from `INGREDIENTS.coconut`, and the three coconut dishes (Coconut Prep, Pumpkin & Coconut Curry, Salmon & Coconut) carry a Peel step and say "Peel the coconut" (`withRequiredPeelSteps` would insert one for any other source anyway). The same audit found the mango peeled in three dishes and diced with its skin on in three others (Mango Onion Relish, Pineapple & Mango Fresh Cup, Mango & Pineapple Fresh Cup): those now peel it too. The plan's step snapshots (`campaignPlan.ts`) and the Level 89 text follow. Judged fine and left: avocado, peach, orange / lemon / lime wedges, pomegranate (halved in its rind), corn, artichoke, cucumber, fennel and pea pod. **Economy:** revenue 51,345 -> 51,740, quality 1,040 -> 1,048, net 284,965 -> 285,368; COGS and completion pay unchanged (a Peel step is paid, it adds no ingredient); the classic completionist $190,031.77 -> $190,437.77; the V2.5 figures $189,186 / $187,774 / $187,532 -> $189,592 / $188,180 / $187,938; the six dishes' suggested menu prices rise (the menu price basis counts every component, as it always has for peeled foods): the 48-dish sum 82293 -> 82960. **Tests:** `technique-realism-qa` G1-G4 (the coconut is peel-first, every peel-first food is peeled in the recipe, mango / kiwi / beetroot / sweet potato are always peeled), `tools/e2e/coconutpeel.mjs` (a real Level 71 service: the coconut's steps run peel, halve, chop).

### The margins of the wide maps (developer 2026-11-24)

The six Kitchen maps and the Second Floor are 16:9 pictures (1920 x 1080) shown whole, nothing cropped. A window that is not 16:9 has margins (beside the picture in a wider window, above and below in a taller one). They used to be a thin MIRRORED strip of the picture's edge repeated outward, which showed as a kaleidoscope and copied pieces of the wall ("the both sides of the restaurant map are not filled in properly, why is the garden extended"). They are now the map's own garden, painted once:

- `scripts/make-map-margins.py` (deterministic, fixed seed) makes four small pictures per map in `public/landscape-art/true/margins/<map>-{left,right,top,bottom}.webp` (left and right 360 x 1080, top and bottom 2640 x 220 with the corners; 28 files, about 1.5 MB, each map loads only its own four, about 250 KB). It is patch-quilting TEXTURE SYNTHESIS from the picture's own outdoor material only (leaves, flowers, cobbles found in the side strips, the hedge row above and the courtyard row below; a patch with any wall, wood, lamp light or room in it is dropped), keeps a thin hedge-and-flower border next to the building and cobbles beyond it, and never changes the map picture. Re-run it after a map picture changes.
- `MapEdgeFill` (`restaurantMap/MapEdgeFill.tsx`) draws them around the stage (`landscapeMapMarginArt`, `MAP_MARGIN` in `landscapeArt.ts`); the map picture is drawn last. Wider than the painted margin (beyond about 2.4:1) the margin picture repeats mirrored. If any of the four pictures cannot load, the old mirrored strips fill the margins (never a bar). `data-fill="garden"` or `"mirrored"` on the canvas says which.
- The look is generated, not painted by hand: a cobbled courtyard with a hedge border. A wider Codex-painted picture (about 21:9) per map would still be the best art; this fill is what a window wider or taller than 16:9 gets until then.
- Tests: `landscape-art-qa` section E, `tools/e2e/mapmargins.mjs` (all six maps wide and tall, the fallback, the Second Floor), `widelayout.mjs`, `landscape.mjs`.

### Prep Cook Auto: serve from the latest state (developer 2026-11-24)

Auto (the hired Prep Cook, Level 30 and up) used to serve each order from an older render's copy of the game state, so it priced the order as a score-0 plate (about 8% less pay and no tip) and wrote a save without the plate's record (recipe progress, chef record, shift tally). Fixed in ONE place, `ServiceOrderComplete.tsx`: the Auto serve timer calls the latest `handleServe` through a ref (`serveNowRef`), as a tap on Serve would one moment later. No formula, wallet, ledger, save-field, ad or Playgama change; manual serving is untouched. Evidence, root cause, before/after numbers and the limits: `docs/planning/PREP-COOK-AUTO-FIX-2026-11-24.md`; the before-fix results are kept in `docs/planning/PREP-COOK-AUTO-BEFORE-FIX-2026-11-24.txt`. Tests: `prep-cook-auto-qa` A4 (rule change), A9 and A10; browser `tools/e2e/autoservice.mjs` (S1 to S8: manual against Auto, two orders, Stop Auto, reloads, an interrupted service, repeated Serve taps, a dare) and `shiftreal` E2.

**Known test failures and their status (audit Batch 5, 2026-11-24).** Each was run on the current build AND on a checkout of committed HEAD (`fe6ebbe`, built and served
on port 4174). None was a gameplay defect; every one is a test or harness problem, and none was "fixed" by deleting or weakening an assertion.

| Test                                                                                                          | Reproduced                                   | On committed HEAD | Cause                                                                                                                                                                                                                                                                                                                                                                                       | Status                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oven-step-qa` E2                                                                                             | yes, exit 1                                  | yes, exit 1       | The test lists the restaurant files an approved phase may add; six files committed since were not listed: `ambientDiners.ts`, `staffLifeWide.ts`, `cleaningDirt.ts` (wide dining-room scenery), `quickRestock.ts` (clears expired lots first, `d4dbda8`), `cityLeague.ts`, `restaurantPrestige.ts` (Chef Pride). Each was read for money, save, random and ranking code first. A test issue | FIXED: those six, plus `runClock.ts` and `shiftRecognition.ts`, are listed with a RULE CHANGE note. Exit 0                                                                                            |
| `tools/e2e/knifereport.mjs`                                                                                   | yes, `TimeoutError` after 30 s               | yes               | Written for a brand-new player who lands on the cutting board after the intro. Since the developer's 2026-10-30 rule ("nothing is given free") that player lands in the Kitchen and must buy the first food, so the board never came. A test issue                                                                                                                                          | FIXED: the setup is now a seeded player with the food, as in `chefrecords.mjs`. All 26 layout checks (six screen sizes, the longest content) are unchanged and PASS on the current and the HEAD build |
| `tools/e2e/kitchenstrip.mjs` K1                                                                               | yes                                          | yes               | Expected "$16,000.00" and "Lv 5"; the restaurant's Growing Kitchen costs $6,000 since 2026-11-02 and the lock badge counts services ("2 services"). A stale test                                                                                                                                                                                                                            | FIXED: expectation updated to the current rules with a RULE CHANGE note (same intent: the strip names the Growing Kitchen with its real price, locked until its level)                                |
| `tools/e2e/chefrecords.mjs` (intermittent)                                                                    | yes: 5 of 9 runs, 1 of 8, and 4 of 6 on HEAD | yes               | The solver aims at fixed 430x900 points. At 390x844 they sit 26 px right and 28 px low of the ingredient (measured from the canvas), so the last slice sometimes missed: `STUCK at Strawberry\|11\|12\|slice`. The cutting game is fine (with the real canvas position the same plate completes every time). A solver geometry defect                                                       | FIXED: the test aims from the real canvas at every size (`geometryFromCanvas`; identical at 430x900). Assertions unchanged. 25 of 25 runs pass on the current build                                   |
| Harness: Chrome profile folders piled up (618 once) and slowed the dev server until `shiftcard.mjs` timed out | yes                                          | yes               | `launch()` never removed its profile folder                                                                                                                                                                                                                                                                                                                                                 | FIXED: per-launch folder removed on close and on exit; `clean-profiles.mjs`; `harness-cleanup.mjs` self-test                                                                                          |

**Still open (not caused by Chef Pride, not changed here):**

- (The Prep Cook Auto persistence bug listed here earlier is fixed: `docs/planning/PREP-COOK-AUTO-FIX-2026-11-24.md`; `prepcook.mjs` and `tablecash.mjs` still fail on their stale setup and need migrating, see the table above.)
- Release verification (2026-11-24): the twelve tests below were diagnosed one by one. NONE is a gameplay defect found so far; each is a stale expectation or setup. `guide` G1: since
  2026-11-08 the guide points upstairs only with the first machine's price plus $300 in the till, and the knife step comes first, so the old $20 seed cannot reach it. `restaurantday` 1: a
  Pre-Service Check card now opens at Level 5. `restaurantshift`, `sharedprep`, `tablecash`, `prepcook`, `adsflow`: they click "Prepare" (replaced by "Open for service" on 2026-10-30) and
  their seeds lack what the Pre-Service Check now needs (a hired Server and Cashier, supplies, stock) and the delivery routine's "Before you open" gate (2026-11-11); pre-completing the
  gate alone did not make them pass. `freshwatch` 3: the Daily Check now also draws tiles for ingredients today needs but the fridge lacks, which have no meter. `inventory`: 1a counts
  Paige's buttons in the bottom bar, 2a the Commercial fridge holds 100 units (not 80), 2b the menu has 8 dishes (not 48), 6c the Overview's headings changed. `restaurantsecondfloor` 1:
  the lock label reads "2nd Floor in N services". `restaurantmenu` 2: the seed used `campaignVersion: 2`; with `4` the test PASSES (5 checks). `earlylevels` E1: Paige's copy no longer
  names Fridge Sort. Proposed disposition: migrate their seeds and navigation to `serviceSave` / `driveService`; do not weaken an assertion.
- The same twelve fail with EXACTLY the same checks on committed HEAD and on this tree (run 2026-11-24, same failing set each): `guide` (1), `restaurantday` (1),
  `restaurantshift` (3), `sharedprep` (1), `freshwatch` (1), `inventory` (4), `restaurantsecondfloor` (1), `restaurantmenu` (1), `prepcook` (8), `tablecash` (3), `adsflow`
  (2), `earlylevels` (1). They were written for earlier numbering, prices or the $0 start (see CLAUDE.md section 5, "Stale browser tests") and were NOT investigated or
  changed here; deferred. The same sweep passed `paige`, `restaurantlegacy`, `achievements`, `storyaudit`, `knifereport`, `kitchenstrip`, `kitchenfit`, `businessplate`,
  `oldsave`, and every Chef Pride test.
- `car-park-qa` A65t is a wall-clock check (a lot builds in under 800 ms); it failed twice while three test sweeps loaded the machine and passes (exit 0) on a quiet one,
  on this tree and on HEAD. Car Park code is untouched. Run it alone.
- Run in the release verification (restaurant build, plus dev servers on :8080 and a classic one on :8081), one at a time: `phase2` exit 1 and `phase3` section A exit 1 (stale: a
  brand-new player no longer lands on the cutting board, the same cause as `knifereport`); `phase3` with `ONLY=BCDZ` 26 pass, 1 fail (C10, Grandma's Challenge chip, not investigated);
  `phase4` and `phase6` exit 1 (time out in `startOrder`, stale entry flow; `phase4` passed 7 checks first); `phase5` 20 pass, 1 fail (R10, the cutting art, which needs the same entry
  flow); `coach` exit 1 (stale new-player wait, line 212); `economyv25` exit 1 (8 fails: the 150-level numbers and the old $20,000 kitchen price, mostly the failures already listed
  above); `adbonuses` timed out after 420 s with 2 pass, 1 fail (3a); `pgbridge` exits 0 but prints 2 FAILs (the new-player landing and the text "Today's Order"; see the Bridge result below
  and note its exit code does not follow its FAIL lines); `pganalytics` exit 1 (3 of 5 checks need the stale new-player landing).
- `harness-cleanup` now has 10 scenarios (normal close, failed test, throw, exit with the browser open, launch failure, three sequential runs, two parallel Node processes, decoys, the sweeper).
- Do not run the browser sweep and the QA sweep at the same time: the load makes timing-based checks fail falsely.

### The Festival Fast Food Competition (developer 2026-11-27)

- **What:** a restaurant-versus-rival cooking mini-game in 15 events (Royal Cooking style: tap to cook, tap a finished dish to serve). Plan, decisions and the asset audit: `docs/planning/FESTIVAL-COMPETITION-PHASE0-2026-11-27.md`; Codex prompt: `docs/planning/FESTIVAL-CODEX-PROMPT-2026-11-27.md`. Built so far: Phase 1 (framework), the Burger round with the Codex kit, the concept stall and 10 Burger stages. Stall art prompt: `docs/planning/FESTIVAL-STALL-CODEX-PROMPT-2026-11-27.md`.
- **Rules** (`src/game/festival/`, pure: no random, clock, money or save writes outside `state.ts`'s pure helpers): `events.ts` (15 events, each hosted by one of the 49 rivals; `round` set only for built ones; rival lines), `tiers.ts` (the ramp per event number: customers 5-20, 2-4 at once, cooking x1.0-0.68, spoil windows, grill spots, plates, rival share 0.52-0.68), `burger.ts` (menu by pace; Event 1's five scripted customers; at most 3 toppings), `kitchen.ts` (the one engine every festival uses: trays, cookers with ready / overcooked / burnt, smart topping placement, serving the longest-waiting exact match, bin, patience, combos, score, stars, 3 once-a-round powers; `tick` takes the elapsed ms), `bot.ts` (a simulated player: the rival's target, the fairness proof and the first-play coach), `rival.ts` (fixed before the round: a share of a 550 ms bot's score on the same customers, no rubber-banding), `schedule.ts` (unlocks), `state.ts` (`business.festivals`: record per event, `campaignDoneAtOrder`).
- **Stages** (RULE CHANGE, developer 2026-11-28; ten before): every festival has `FESTIVAL_STAGES` = 3, each against its own rival (`FestivalEvent.rivals`, 45 distinct rivals, city rank order; a built event also has three `lines` and, optionally, `menu`: how far down its menu each stage's kitchen goes, Burger 1/5/10). A stage's pace is `paceOfStage` = `stagePace(event, stage)` (tiers.ts: customers 5 + (event-1) + 3 per stage; at-once and burners/plates tables; timing from the 15-row table) with the menu applied. A win clears its stage (`FestivalRecord.cleared`, `stageToPlay`); the start card steps back to earlier stages, never past the open one; only an open stage counts. **Unlock** (`schedule.ts`; RULE CHANGE developer 2026-12-13, "make the festivals every 5 levels, start at level 5, then 10, 15": was Level 10 and 10 services): the first at Level 5 (`FESTIVAL_FIRST_LEVEL`; it is still ASKED FOR before Level 11, `FESTIVAL_REQUIRED_BEFORE`, so the required-games order is unchanged); each other one once the one before has `cleared >= 3` and `FESTIVAL_WAIT_SERVICES` = 5 more services have been played (`servicesOf`: campaign levels completed, then Endless Restaurant orders from `campaignDoneAtOrder`), counted from `wonAt`; once played, a festival stays open. Preview: `?festival=1&stage=2`, or `&pace=1-15` for a row of the table. A new festival's own kitchen must be added to the fairness proof (`festival-rival-qa` E).
- **Unlocks:** events 1-9 at Levels 10-90 (shown as "in N services"); 10-15 after the campaign by lifetime menu orders: 4, then 4 / 4 / 4 / 4 / 5 after the one before was FIRST PLAYED. The first Endless Restaurant order records the start (`serveActiveBusinessOrder` → `withFestivalBaseline`).
- **Screen** (`components/kc/festival/`, lazy restaurant chunk, ScreenId `festival`): `FestivalSelect`, `FestivalGame` (DOM on a stage from `festivalLayout.ts`: upright 540 x 960-1200, wide 960 x 540; `PauseManager`; dt capped at 100 ms), `FestivalFood.tsx` (burgers, meat, baskets and drink machines from the kit, so plates and bubbles match exactly), `FestivalStall.tsx` (`StallBack` behind the customers: lights, beam, garlands, lamps; `StallSides` in front of them: the two posts, marquee and chalkboard; `StallCounter` in front: planks, ledge, shelf rail, power-up rack, plate stand, props, and on a wide phone's margin the cloth, boxes and planter). Developer 2026-11-28: customers walk in from the window's nearer side and off the same way (`fest-walk-in` / `fest-walk-out`, `--walk` set per seat from the window's margin; cosmetic, no rule changes); in landscape the power-ups' rack is a frame in the top bar beside Pause (C4) and a plate stand (`PlateStand`, drawn from the plate picture until `plate_stand.png` is painted) stands where they were, `festival.css`. The stall is decoration only (no pointer events); `festival-save-qa` C3 keeps it off every station, order and button. The wide boxes follow the concept's proportions (stage x = (concept px - 145) x 0.626). Entry: the full-width card in the Mini-games sheet (`mg-festival`). Preview: `?festival=1`, `&stage=1-3`, `&pace=1-15`.
- **Early engagement and mini-game ads** (developer 2026-11-28; plan `docs/planning/EARLY-ENGAGEMENT-AND-GAME-ADS-PLAN-2026-11-28.md`, which has the level table and the ad table): `earlySurprises.ts` (one planned kitchen event or special customer on a level's first order, first play only; events never while teaching), `business/firstPlayReward.ts`, `ads/gameAds.ts` + `kc/ads/GameAdButton.tsx` (state `business.gameAds`: the device's day and a count per spot; app function `watchGameAd`). Stock the shelves opens at L2 (`STOCKROOM_FROM_LEVEL`; its board sizes still ramp from L6, so L2-5 play the first size) and is the first required game (`practiceShelf`). `FlowStep.practice` marks a required step with nothing really waiting: Paige's delivery, shelf and sauce tips skip it.
- **Required games** (developer 2026-11-28; rules `business/requiredPlays.ts`): list and levels in `REQUIRED_PLAYS`. **RULE CHANGE (developer 2026-12-18, "every mini game introduced before level 15 and played before 15 itself, the Burger Festival mandatory at level 6"; plan `docs/planning/MINIGAMES-BEFORE-L15-PLAN-2026-12-18.md`):** the list is now stockroom<2, inspection<3, fridge-sort<5, **festival<6** (opens 5), **sauce<8** (new; opens 7; done by a finished round), fridge-check<9, car-park<13 (opens 12), **kitchen-dispatch<14** (the van opens 13, was 15), **dessert-run<15** (new; Dessert Run opens 14, was 18; done by a won plate; `dessert_run_pass` after two jams, once a day, no stars/Hype/money). Dessert Run's header name wraps below 400 px (Mango Mousse, Croquembouche, Grand Dessert and Berry Mousse were cut at 360/390). Every mini-game is open by Level 14 and played before the first play of Level 15. State: `business.firstPlays` (ids only; the games' own round counters also count, the festival is its record's `cleared`). `deliveryFlow.flowSteps` marks the step `required` or adds it (`fridge-trial`, `festival`, `van`), so the "Before you open" sheet, the Inventory card and Paige's list all show it; the sheet hides the ad skip and the Prep Cook, and the app refuses both. With nothing waiting, Fridge Sort deals a practice crate (`practiceRound`, never saved) and the Delivery Check and Fridge Check play an extra round. Safety: `festival/assist.ts` (Burger only, each lost round: patience and food time +30 %, rival -15 %, five steps; a tap every 4 s completes it), Unload the Van +25 % time after each time-out while required (up to double), Car Park unchanged (three honks, "Try again"). Unlocks now: check L3, Fridge Sort L5, Fridge Check game L9, Festival L10, Car Park L12, Van L15, Dessert Run L18 (the new earlier levels of the Car Park and Van play their first tier's board). This replaces the older level numbers in the entries below.
- **All fifteen festivals** (developer 2026-11-28, 'design for all the levels and build'; this replaces 'only Burger is built / Coming soon' above): `game/festival/menus.ts` holds the fifteen menus (ONE kitchen shape: base, 3 mains, 5 toppings, 2 sauces, side, 3 drinks; names, hot / second station words, stacking order, `always` groups for pizza and pasta, `stages` = how far each stage goes: Burger 1/5/10, others 3/6/10); `menu.ts` is the shared generator (roles `ROLES`, `JOINS`, `POINTS`; `menuKitchen` / `menuOrders` / `menuRound`; `burger.ts` is now its Burger names: every Burger round is byte-for-byte what it was); rival lines `lines.ts` (Burger's in events.ts); `FoodId` is a string. The layouts keep the Burger's food ids as the NAMES OF THE PLACES (`placeOf` / `foodAt`). **Pizza oven** (`CookerDef.bake`, `Slot.dish`): mains go on raw; tapping a wanted finished pizza moves the whole plate into the oven; `openDishes` counts a baking pizza as made; ready = tap to serve; burnt = tap to clear. **Art:** painted Burger pictures where a food has them, every other food DRAWN (`foodLooks.ts` shape + colours, `foodShapes.tsx`, `DrawnFood.tsx`: pans, plate layers, chips, cooking states, baskets, cups, cookware, the brick oven). To paint: `docs/planning/FESTIVAL-ALL-ART-CODEX-PROMPTS-2026-11-28.md` (519 pictures, 14 festivals; `scripts/make-festival-art-prompts.mts`). Design of all 45 levels: `docs/planning/FESTIVAL-ALL-LEVELS-DESIGN-2026-11-28.md` (`scripts/make-festival-design.mts`). A NEW food needs: a menu entry, a look or all its pictures (`festival-menus-qa` B). Tests: `festival-menus-qa`, `festival-rival-qa` E5 (all 45 on their own menus), e2e `festival-menus.mjs`.
- **Landscape, sorted** (developer 2026-11-28, a picture of the whole screen; it replaces the landscape arrangement described above: the bottom row of pans, the cups, cloth and corner boxes are gone): `wideLayout(counts, width)` measures every box on that picture (1819 x 865); the stage is `wideWidth` wide (960 to 1136 units, the window's shape). Left: drinks / fryers and bin / the Sauce Station rack (ketchup and mustard are its bottles, no name pill; mayo only stands there); middle: grill over the 2 x 2 plates; right: the wooden pantry, pans 3 x 3 (bun patty chicken / veggie cheese lettuce / tomato onion pickles), fries, plate stand and table things under them. EVERY food, drink and plate has ONE place at every stage (`PANS`, `SAUCES`, `WIDE_PLACES`; `Counts.trayItems` gives `trays` its order); what a stage has not got is a `lockedSlots` picture with a lock and `stageWithFood` / `stageWithPlates` (events.ts), never tappable. A NEW festival food needs a place in `PANS` or `SAUCES`. Upright layout unchanged. **Plates** (developer 2026-11-28, 'place the plates properly in the square', both layouts): the board's picture has a raised rim and a thick front edge; `BOARD_SURFACE` is its flat middle. `layout.plates` stay the tap boxes, `layout.plateFaces` (and a locked plate's `face`) say where each plate is drawn (`facesOn`: two rows, two columns on the surface; `DISH_IN_FACE` matches `.fest-dish`); the drawn plate and burger take the pointer (`.fest-face`), so a tap on a lower burger that rises past its box still picks it. The landscape board ends 3 units above the stage's foot. Tests: `festival-save-qa` C1 / C3 / C4 (C4 RULE CHANGE), C5-C7; `festival.mjs` F11 RULE CHANGE, F14, F15.
- **Art:** `scripts/make-festival-assets.py` cuts the gitignored `Festival competition assets/` into `public/festival/` (116 files, ~1.8 MB with the Codex Burger kit and the stall props, 2026-11-27; the ingredient pans are brought to one shape, `one_shape`, stretch ≤ 1.35; every name in `festivalArt.ts` ALL_ART, which `festival-save-qa` D1-D2 matches to the files). Burger layers stack by their centres (`LAYERS` height / thick; `BurgerStack` `spread` holds an unfinished burger apart); meat states share one crop and fade into each other; the upright backdrop's painted counter edge (0.445 of its height) is placed on the layout's counter (`tallBackdrop`); the grill's four painted rings are measured in `festivalLayout.ts` (RINGS). `scripts/make-festival-manifest.py` rebuilds the art folder's manifest after each Codex delivery. Rivals use `portraits/rivals/<id>.webp`. Customers are only the four mood sets (the plain portraits are different people).
- **Painted art** (developer 2026-11-29): the same script also cuts every food whose pictures are all in from `gameplay/<festival>/` (`gameplay_fix/` wins) and all fourteen backgrounds into
  `public/festival/food` and `places`, and writes `components/kc/festival/paintedArt.ts` (generated; never edit by hand). A food missing from a list keeps its drawn picture in that
  place only (`festival-menus-qa` B1 / B1b). Mislabelled files are mapped (`SWAPS`, guarded by SHA-1) and unusable ones have a stand-in (`STAND_INS`; a new file replaces it); the art
  folder is never edited. A round fetches only its own festival's pictures (`roundArt`; `festival-save-qa` D3: 2048 KB a festival, 10 MB in all). Where food rests on each painted
  plate or bowl: `layerSizes.ts` `PAINTED_BASES` (the Burger's stacking is unchanged). Upright backgrounds are the festival's scenery above the Burger painting's counter. Pizza and
  Bakery use the painted oven, whose shelves set their own places and taps (`festivalLayout.ts` `ovenOn`). A fried side's counter picture is its raw basket.
  **Look-alikes** (developer 2026-11-29, the art quota nearly used up): `festivalArt.ts` `BORROWED` lends a painted food's pictures to 28 foods of
  festivals 12-15 until their own are cut (wagyu = steak, golden fries = fries...); no menu shows two foods with one picture (`festival-menus-qa`
  B1d). The two pictures delivered with writing are retouched by the script (`STAND_INS`: the lychee cup is the milk cup tinted pink, the BBQ
  board's lettered tab is cut off). The last 47 pictures arrived the same day: every food of all fifteen festivals now has a picture in every place, its own or a look-alike's
  (`festival-menus-qa` B1b). **The line** (developer 2026-11-29): customers are drawn in the order they came (`kitchen.ts` `queueOf`), numbered, the first marked green; in from the
  right, up the line, out to the left. Each order writes its main in the word on its pan (`festivalFoodParts.ts` `mainOf`). Presentation only: `takerFor` already served the longest
  waiting. `festival-menus-qa` G1-G3, `festival.mjs` F12, F16. Off the bun, a burger layer is drawn at a plate layer's width (`layerSizes.ts` `layerScale`, B1e), so nothing hangs over
  a thali or a plate. Only the Tawa and Pan cookware are still drawn (they were never asked for).
- **Never:** money, ledger entries, stock, ads or analytics (until the developer has played it on a phone); a level number in unlock text.

- **Big upright order cards (developer 2026-12-17, a phone screenshot and a reference picture: "the ingredients required are not properly visible and hard to see even in big phones ... make it big like this ... verify in all screen size and all festivals"; BUILT, committed and pushed):** `festivalLayout.ts` `ORDER_CARD` (RULE CHANGE of the 2026-12-17 card): the upright card is 224 tall on the shortest stage (960 units; was 164) and up to 238 wide with two guests (was 172); the first 26 units of extra height on a taller phone go to the card (`tallMaxGrow` 86 = 60 + 26), then the room between the top bar and the cards (up to 60 more). The workstation gives the height back: the drink row is 82 tall, the grill/board 180 (`RING_SPLIT` 0.47, the oven's split 0.545, so every tap box stays 81+ units = 48 px on a 320 px phone: `festival-save-qa` C1), the counter stands 62 units under the cards. Inside the card nothing is a fixed size any more: `tallPlan` (FestivalGame.tsx) searches the dish picture's height (30-62), the name's size (13.5 down to 9) and the picture's size (60 down to 16), packs the cells (each as wide as its own name, never narrower than its picture, a two-word name wraps first on an upright card) and keeps the combination whose rows fit the panel, valuing the picture twice as much as the name; the result is set on the card as `--dh --dw --sw --pic --pich --nf --cf` and per-cell widths, and `festival.css` "UPRIGHT, BIG" draws them (the count is a dark pill on the picture's corner; a card under 150 wide, four guests across, is `data-narrow`: thinner border and padding). Landscape cards are unchanged. Guards: `tools/e2e/festbig.mjs` (all 15 festivals at 320x568, 360x640, 390x844, 430x932, 412x915, 768x1024, 1280x720, 844x390 and 740x360: cells big - picture 26+ units, name 9+ -, whole, inside the card and off the hearts, no sideways scroll, cards below the top bar; screenshots `out/festbig-<event>-<w>x<h>.png`), `festival-save-qa`, `festbubble.mjs`. Open: with four guests across (a 130-wide card) the names are about 7.5-9.7 px on a 390 px phone, the limit the stage's width allows.

### Paige's notebook is a checklist (developer 2026-11-28)

- **What:** `components/kc/assistant/PaigeNotebook.tsx` + `notebook.css` (portalled to `[data-game-content]`; on a phone on its side, under 461 px tall, the two lists stand side by side and Tips and Close share the bottom row). It replaced the list of given tips and "Show again" (`notebookEntries` and the host's `replay` are gone). PAINTED (same day): `assistant/notebookArt.ts` (`NB_ART`, `NB_SLICE9` / `NB_SLICE3` in file pixels) + `NotebookSlices.tsx` (`Slice9` / `Slice3`; no CSS border-image) over `public/business/notebook/` (19 WebP, 223 KB), built by `scripts/make-notebook-assets.py` from the gitignored-by-habit art folder `Paige Notebook Assets/` (prompt `docs/planning/NOTEBOOK-CODEX-PROMPT-2026-11-28.md`). It is painted only when ALL pieces have arrived (else the plain CSS look); `AskPaigeButton` warms them. The file loader is shared with the Mini-games screen (`components/kc/artProbe.ts`).
- **Rules** (`restaurant/paigeTasks.ts`, pure): a job is an id (`step:<routine step>`, `restock`, `clean`, a goal such as `kitchen:<tier>`, `serve`). `openTaskIds` = the waiting "Before you open" steps, food for the next service, cleaning that can be done now, then `GOALS_SHOWN` = 3 goals from the Restaurant Guide's rules that the player can do NOW (`goalFrom`; `GOALS_FIRST` order: staff, supplies, fridge, achievements, Second Floor, kitchen, then the guide's own order). `taskDone` is proof in the save, never "it stopped being offered". `taskById` writes the words from the id, so no text is saved. "Serve your next guests" is always last and never ticked.
- **A day:** `trackPaigeTasks` (the app's `persist`, and at load) writes today's open ids into `business.assistant.list = { day: playDayOf, ids }` (cap `TASK_IDS_KEPT` 40). Recently Completed = listed today, done and not open (newest first, `DONE_SHOWN` 6). A closed service starts a new list, so yesterday's ticks go.
- **A new job kind** needs all three: its open rule, its `taskDone` proof and its words in `taskById`; `paige-checklist-qa` B1 sweeps every level for a job that is both to do and done.
- **What Paige says is true:** a tip that tells the player to do or buy something asks the save (`SYSTEM_TIPS.still`: Prep Cook not hired, Indian Chef not hired, a kitchen tier left, not yet No. 1; steak / fish tips only while a better knife / board is on sale; the shelves tip only while a crate waits). Keep this for every new tip (`assistant-qa` I14-I18).
- **Tests:** `paige-checklist-qa` (G = the painted pieces), `assistant-qa`; browser `paige.mjs` (P4, P10, P11, P12).

## 11. REPOSITORY LAYOUT (additions for Playgama)

```
playgama/covers/source/        original cover art (Poster, Icon, Landscape, portrait crop)
playgama/covers/upload/        exact-size files uploaded to the Playgama form
playgama/screenshots/intro/    the 14 intro screens + Level 1 after the intro
docs/HANDOFF.md                project status and history for new sessions
docs/playgama/                 Playgama requirements + Bridge SDK docs (reference)
tools/e2e/                     headless-Chrome checks (Bridge-aware harness)
releases/                      built zips (gitignored)
public/playgama-bridge-config.json
```

Reference-only folders carried from the original repo (not part of the
build): `Knifecraft vegetables/`, `Knifecraft Phase 1 review/`, `Shop UI/`,
`knifecraft_kitchen_webp/`, `Market.png`, `*.docx`, `*.md` audits.
`.github/workflows/deploy.yml` deploys GitHub Pages on every push to `main`
(the live test site, §0).

- **First 20 levels, round 2 (2026-11-10):** `restaurant/levelTeasers.ts` (a "Next: ..." line on the last plate of Levels 1-20), `config/featureUnlocks.ts` (one `feature_unlocked` analytics event per opening, once per first completion), `restaurant/milestoneChests.ts` (Hype chests at Levels 5 / 10 / 15 / 20; never money), Sauce Station at Level 7 (first round = Lemon Dressing), Delivery Inspection at Level 9. Suites: `level-teaser-qa`, `milestone-chest-qa`. Plan: docs/planning/FIRST-20-LEVELS-ENGAGEMENT-PLAN-2026-11-10.md.

## Bug report 2026-11-29 (eight fixes)

1. **Kitchen steam** (`game/kitchen/steamFilm.ts`, `KitchenAmbient.tsx`): each pot's steam is one canvas painted by one rAF loop (two neighbouring film frames crossfaded
   in one paint). The old CSS stepping and crossfade ran on different threads and drifted apart on phones. Tests: `kitchen-ambient-qa`, `kitchenambient.mjs`, `steamsmooth.mjs`.
2. **Dining room** (`serviceFloor.css`): upright, the painting continues sharp to every edge (no blurred backdrop, no fade). `full-screen-qa` F3, `servicefloorstages.mjs`.
3. **Sauce Station**: ONE sauce per level (`sauceStation.ts` `SAUCES_PER_LEVEL`, saved `bottledLevel` / `bottledDay`; a 0-star batch can be made again; a new business day also
   brings one, so the day's duty never sticks). `SAUCE_AD_ROUNDS = 0` hides the ad everywhere (the placement stays declared). No 'Play again'. Layout: four tabs (the first is the
   whole shelf) over a three-row wooden shelf, the pot on a table (`public/business/sauce/table.webp`, cut from the backdrop by `make-sauce-assets.py`) with its shadow; on upright
   phones up to 720 px tall the tabs step aside and the shelf is five to a row. Art to come: the Codex prompt of 2026-11-29. `sauce-station-qa` (A6-A8, K, M4, M5c-f, R8, U),
   `saucestation.mjs` (S1b, S9b, S10, S15-S18).
4. **Stock the shelves**: the cabinet grows with the level, 6 / 8 / 10 / 12 cubbies (a small delivery is dealt with other kitchen goods); the clock tightens level by level (`stockroomSort.ts`); a new
   constructive solver (a full board deals in a few ms). `difficulty-ramp-qa` B3 now checks the clock.
5. **Daily supplies and wear** (`restaurant/dailySupplies.ts`, from Level 12): each business day uses a third of a pack, so one pack is 3 days. Essentials that are OUT block the
   Pre-Service Check (the usual ad / supplier-credit cover applies). Each night 1 / 2 / 3 pieces of tableware (Level 12 / 31 / 61) wear out, and one kitchen item with a 30 % to 80 %
   chance, seeded by the day. Closing Time lists both with Market buttons; Market cards say the days left; the old-save starter kit gives one day of any missing essential. No money
   or ledger entry (buying is the cost). Final-economy sim: completionist $298,383 (was $300,751); frozen campaign figures unchanged. `daily-supplies-qa`, `dailysupplies.mjs`.
6. **Bread oven 'Take it out'** (`OvenStep.tsx`): answers on touch-down, never moves under the finger, 64 px tall with a touch area 10 px past it. `ovenstep.mjs` O7.
7. **Dare popup** (`DarePopup.tsx`; since the phone report of 2026-11-29 always a painted chef, from Level 5 (was 6 until 2026-12-11), and no dare says "plate": `task-gating-qa`): once a day (`chefRecord.darePopupDay`) on a calm Kitchen home, after the daily gift and Paige's guide; the rival chef's own portrait;
   Take the dare / Not today / close (close keeps the dare under View Details). Painted ribbon, crossed spatulas and dare pictures:
   `public/dare` (`scripts/make-dare-assets.py`); Clean Freak uses the game's sponge icon. Test saves put it away (`harness.mjs` `seedSave`). `skill-challenges-qa` I8, I20-I22, `darepopup.mjs`.
8. **Order screen back button** (`ServiceFloor.tsx` `floor-leave`): the same way out as the pause menu's. `floorleave.mjs`.

## City Reputation and festival pay (developer 2026-11-29)

- **Reputation** (`restaurant/reputation.ts`; nested `business.reputation`). Sources and limits: `REPUTATION` (the (i) on the ranking card lists them, `REPUTATION_WAYS`).
  Derived from the save: dares won, bought kitchens, floor branches. Awarded once: level service stars (App, first completion, not when the Prep Cook cut a plate of it), mini-game
  three stars (App `notePraise`; Dessert Run / Van through `playHype.ts`), festival stages and festivals (`festival/rewards.ts`), Grade A (`healthInspector.ts`), ads (App `watchRewarded`),
  daily gift (`takeDailyGift`).
- **Ranking** (`cityRanking.ts`): rivals at `typicalReputationAt(passedAtLevel)` minus 10-20 (`typicalExtraAt`: 0 to L3, +10 a level to L9, +24 after). `needsCampaign`: #1 waits
  for Level 91. `toPass`. `withLegacyReputation` (SaveManager, once, for a stored save without the record). To retune pace change `typicalExtraAt` and run `reputation-qa` section C.
- **News** (`components/kc/ReputationNews.tsx`): "+N reputation" pill; a climb not caused by a level gets the Congratulations card at a calm moment; sets `data-ad-reputation`.
- **Festival pay** (`festival/rewards.ts`; `record.paid` is a bit per stage): result card line `fest-reward`, stage card `fest-prize`.
- **Kitchen Chaos dare** (`skillChallenges.ts`, from L11): while taken, every eligible order gets the next surprise (`ChaosContext.dare`); only surprise orders count.
- **Music volume** (`Journal.tsx` `MusicVolume`; `settings.musicVolume`; `AudioManager.setUserMusicVolume`). No overall mute button (YouTube).
- **Leaderboard:** `PlayablesSDK.sendScore`; access by `leaderboardMode()` / `showLeaderboardPopup()` / `loadLeaderboardEntries()`, rows by `leaderboardEntries.ts` (rank, clean name, score; no photo or id), card `PlayerLeaderboard.tsx` (own row marked; "Sign in to join the board" on in_game boards where the platform has a sign-in and the player has none, only from a tap; scores wait for the platform start and a refused send is retried 3 times, `flushScore`); tests `leaderboard-qa`, `tools/e2e/leaderboard.mjs`. Playgama's own list (Bridge SaaS, `saas` config) is still not built: it needs the leaderboard created in the console, the public token in a `saas` block, an
  in-game list with a nickname filter (Playgama 4.1.12) and no photos.
- **Tests:** `reputation-qa`, `festival-rewards-qa`, plus RULE CHANGE notes in `restaurant-city-ranking-qa`, `restaurant-prestige-qa`, `rival-chefs-qa`, `skill-challenges-qa`,
  `task-gating-qa`, `festival-save-qa`, `festival-rules-qa`, `ad-bonuses-qa`, `playables-ads-qa`, `early-engagement-qa`, `audio-qa`, `startCashGuard.mts`, e2e `game-ads.mjs`.

## Skill badges (developer 2026-11-29)

Wall of Fame (2026-12-07): read it through `wallOf` (never `pins` alone): the player's own pins once they have changed it (`chosen`), otherwise `bestBadges`. Pinning while it is automatic replaces the least fine badge.

- **Rules** `progression/skillBadges.ts` (pure): `BADGES` (19, six groups, tiers, `opensAt`, asks), `settleBadges` (called in App `persist`: new tiers and their Reputation in the same
  write; the first reading of an older save earns without cards and leaves `welcome`), `withBadgeEvent` (the counts nothing else keeps), `badgeViews`, `togglePin`. Save: nested
  `business.badges`, absent = not read yet (no default, so it can be told from a read one).
- **Events** (App): dish (`noteRunStats` via persist; `RunStats.perfectRun`), fridge-sort and stockroom (`outcome.badge`), timed-win (delivery check, Unload the Van), clean
  (`cleanlinessAction`; a washing says the pile's size), service (`completeCampaignLevel`, first completion), prep-cook-job.
- **Screens** `components/kc/badges/`: `BadgeArt` (frame + emblem layers, ribbon), `BadgesPanel`, `BadgeWall` (hook positions on the wall art), `BadgeNews` (card / message), `badgesTab`.
  `game/progression/badgeCards.ts` builds the card (`Celebration.portrait.kind = "badge"`).
- **Art** `python scripts/make-badge-assets.py` (source `Skill Badge Assets/`, local only). Frames and emblems keep their whole canvas: that is what aligns them.
- **Plan and prompt:** `docs/planning/SKILL-BADGES-PLAN-2026-11-29.md`, `SKILL-BADGES-CODEX-PROMPT-2026-11-29.md`. **Tests:** `skill-badges-qa`.

## YouTube fork: certification rules added 2026-12-04

Source: `zabava-playables-docs.pdf` (Downloads). Status line: HANDOFF top.

- **Name (Privacy 4.2):** `RESTAURANT_NAME_CHOICES` (12 names, `game/restaurant/restaurantName.ts`) picked in `RestaurantNameField` (card and Settings); `withRestaurantName` refuses anything else but keeps a name an older save already holds; the map's nameboard is display only. YouTube's live pages were read again on 2026-12-28: no page allows or forbids free text for a shop's name, and 4.2 forbids prompting for "the names ... of users", so nothing is typed.
- **The name card (RULE CHANGE, developer 2026-12-28, their mock-up `art-source/name-card/mock-up.png`):** a new game names itself at its first load (`withGameName`, `settings.restaurantNameByGame`) and `nameOfferDue` is true from two finished services until the player answers (either button, or Settings); a save with its own name is never asked, an old one with none is. App shows it on a quiet Kitchen (`homeQuiet`) before every other card (`homeCalm` waits for it), and the roll-on to the next service waits too. Looks: `RestaurantNameCard.tsx`, `nameCard.css` (`rnc-`), upright and wide, larger on tablets and desktops; the name is live text on the painted sign (`signLines`, `signSize`). Pictures `public/toon/name-*.webp` by `scripts/make-name-card-art.py`: Codex's own since 2026-12-28, from `Name Card Assets/` (without that folder the script cuts them out of the mock-up) (prompts `docs/planning/NAME-CARD-CODEX-PROMPTS-2026-12-28.md`). Guards: `restaurant-name-qa` G, W; `tools/e2e/restaurantname.mjs`, `namecardflow.mjs` (Level 2 played for real).
- **Esc (Design 2):** `components/kc/common/useEscapeClose.ts`, a stack, one layer per press, never `preventDefault`. A new dismissible dialog calls `useEscapeClose(close)`; a forced one does not. Guard: `youtube-ux-qa` E, `tools/e2e/escape.mjs`.
- **Haptics (Design 2):** `game/haptics.ts` `buzz(ms)` is the only `navigator.vibrate` caller; Settings "Vibration" = `settings.haptics` (absent = on); Reduced motion also silences it. Guard: `youtube-ux-qa` H.
- **Mute (Audio 5):** no overall mute button; Sound / Music toggles and the music volume are granular controls (allowed); `AudioManager` gates every sound on the platform's audio state. Guard: `youtube-ux-qa` M, `audio-qa`.
- **Aspect ratios (Design 1):** `fitLayout` covers 9:32 to 32:9; `tools/e2e/aspect.mjs` (Kitchen, Market, Restaurant map, Business at 12 sizes) and `aspectgames.mjs` (cutting board, four mini-games). Puppeteer `setViewport` reloads the page when `hasTouch` changes: keep it constant inside one run.
- **Accessibility tags:** `docs/youtube/ACCESSIBILITY-TAGS.md` (what may and may not be ticked, and why).

### YouTube fork: the short opening and SDK health (2026-12-04)

`game/config/youtubeOpening.ts` (`YOUTUBE_OPENING`; `VITE_YT_OPENING=0` builds the longer opening; off outside Vite). A brand-new save (`needsRestaurantName` and no level done): no intro (`isFreshSave && !(RESTAURANT_MODE && YOUTUBE_OPENING)` in App's load); RULE CHANGE (developer 2026-12-28) there is no naming card first: the load gives the restaurant a name and
sets `openingPhase`; the cutting board sends `gameReady`, the loading screen waits for the cutting engine (`loadPreparation`) and the opening challenge's time starts when it is gone (`booted`). The phases: "buy" -> `purchaseIngredients(marketPlanFor(save, 1).rows)` (the Market's "Buy all", one `inventory-purchase` entry per line) -> "start" -> `onSelectLevel(Level 1)` with `openingSkipCheckRef` (no Pre-Service Check sheet).
RULE CHANGE (developer 2026-12-05): the first service passes the `hire` prompts like every service (`serviceHirePrompts`): the Server's card when the plate is ready, the Cashier's when the guest has eaten, both paid from the opening cash ($236 = $10 food + two $113 fees). The opening buys ONLY the first order's food (`marketPlanFor(save, 1)` rows with `forNextService`), so Level 2's food is the player's own purchase: after Level 1 the first-run hand (`firstRunGuide.ts` `isSecondRun`, YouTube opening, one level done) leads Market > Ingredients > Buy > Kitchen > Open for service > Start Service, until Level 2 is finished. "Stock the shelves" (`requiredPlays.ts`) is required only while a delivery of supplies waits on the crate (`setsWaiting`); Paige's `stock-up` tip suggests buying plates and cutlery after Level 1. The service floor shows the waiter's plate as the dish's own picture in his hands (`sf-carry--down|up|r|l`, shown by the walk's direction keyframes). Guards: `tools/e2e/ytopening.mjs` (17 checks, the whole first session), `youtube-ux-qa` O3/O5/O7-O9, `required-plays-qa` B1/B1b.
Money: unchanged (same purchases, same $236.00 opening cash, same ledger rules). Tests: `youtube-ux-qa` O1-O6; browser `ytopening.mjs`; `harness.startFirstLevel` takes either opening.
`youtubeBridge.ts` also reports `window` `error` -> `ytgame.health.logError()` and `unhandledrejection` -> `logWarning()` (best-effort, at most `HEALTH_REPORT_CAP` = 20 a session; skipped when the SDK has no `health`). Guard: `youtube-bridge-qa` E.

### YouTube fork: Quick Cut REMOVED (developer 2026-12-18)

"Remove the quick cut from the entire game and all these collection shits. Keep these two [Mementos, Guest cards] if these doesnt have anything to do with the stupid quick cut."

Gone: the Quick Cut mode and its pot version, the front-door taster (`YOUTUBE_FRONT_DOOR`), `game/quickCut/`, `config/potMode.ts`, `public/quick-cut-pot/`, chaos moments, the `quick_cut_extra` ad, the 3-star Reputation source, the day streak and its poster, Paige's offer, the Kitchen tile; and the collection's juice splashes, belt themes, blade trails and cut-sound packs with their art and recordings. Endless Prep Rush is back to its plain form (`git checkout d28330a^` of its five files, plus `fitScaleToLayout`). Guest cards and mementos stay. Old saves load unchanged: `business.quickCut` and removed cosmetic ids are never read. The earlier design is in git history (`4c05871`) and `docs/planning/QUICK-CUT-*.md`.

### YouTube fork: cut feel levels and the feel lab (2026-12-06)

The normal cutting has four feel levels (`config/cutFeel.ts`): 0 calm, 1 juicy (as before the plan), 2 spicy (default), 3 unhinged. Presentation only: no cut, grade, pay, Reputation, ledger or save field reads it. `feelAtLeast(n)` gates each later effect; calm is read by `PreparationScene.reducedMotion()` as Reduced motion. `?feel=0..3` (or a name) starts at a level; the level lives in memory.
The lab (`game/feelLab.ts`, `?feelHud` only): a 48 px chip opens a panel on the cutting screen that switches the level live and shows fps, p95 frame ms, cuts, perfect %, cuts a minute, best combo and the heap per level; `window.__feel.report()` returns the rows. Guards: `cut-feel-qa` (levels, memory, presentation-only source scan, scene wiring, report), browser `feellab.mjs` (6). Plan: `docs/planning/CUTTING-FEEL-BRAINROT-PLAN-2026-12-06.md`.
Step 1 (the juicier cut): `CUT_JUICE` in the same file is the one table of what spicy (default) and unhinged add: part, hop, a quiet combo-hit layer and perfect thunk, longer hit-stop, and a slow beat plus flash on the dish's last cut. Looks and sounds only; neutral at calm, juicy and under Reduced motion. Guards: `cut-feel-qa` F, `feellab.mjs` F6.
Step 2 (the ladder, `escalationTier`, `ESCALATION_AT` 4 / 7 / 10, `CUT_WORDS`, `ESCALATION_COLORS`, `PreparationScene.updateEscalation` / `popWord`, `AudioManager.setMusicSwell`): the board's edge glow, the cutting-music swell and a milestone word per tier; off at calm, juicy, Reduced motion and from plating on. Guard: `cut-feel-qa` G.
Step 3 (the cast, `collection/castReactions.ts`, `PreparationScene.chooseCast` / `castReact`): a character's card peeks in the bottom-left with a short line on a tier-up (hype), the top tier (wow) and the avalanche (wince); spicy and up only. Guard: `cut-feel-qa` H.
Step 4 (the golden cut, `isGoldenCut`, `PreparationScene.maybeGoldenCut`): one seeded golden cut in about half the steps from spicy (gold burst, chime, word, cast wow); presentation only. Guard: `cut-feel-qa` I.
Step 5 (collect it): a Masterful dish earns a chest once a game day (`withCutChestEarned`, `business.collection.cutDay`) and the chest holds a guest card. The blade trails of this step went on 2026-12-18.
Cut feel audio: six CC0 voice recordings (`voice-*`, `feelAudioFiles.ts`, `scripts/make-feel-audio.py`): each cast character speaks its reaction at its own pitch (`CAST_VOICE_RATE`). The cut-sound packs went on 2026-12-18.

Cut feel round 2 (developer 2026-12-15, "add more different characters, words, effects ... to make cutting less boring"): THIRTY characters (wave 3 = twelve more, appended to `CAST`, arriving at Levels 2, 3, 5, 6, 8, 12, 16, 21, 26, 31, 38, 45; sheets in `Collection Assets/sheet-<id>.png` built by `scripts/make-collection-assets.py` `WAVE_3` into `card-<id>`, `card-<id>-wide`, `react-<id>-hype|wow|wince`), the Collection has 46 items and its art stays under 7 MB. Each mood has three lines (`CAST_REACTIONS` plus `CAST_MORE_LINES`, `castLine(who, mood, cutCount)`), the ladder has 12 / 12 / 14 words a tier and perfect / golden cuts have their own lists (`config/cutFeel.ts`). EFFECT SPRITES: 57 transparent frames (18 effects) from `FX Assets/cut-fx/` -> `public/cut-fx/*.webp` (`scripts/make-cut-fx-assets.py`, a 10 px edge fade); the list and frame counts are `config/cutSpriteList.ts` (`CUT_SPRITES`, `juiceSetFor`), the player is `scenes/cutSprites.ts` (`CutSprites.play(set, x, y, opts)`: frames in order, growing, fading in the last third; fetched on first use, never waited for; at most 10 alive); `PreparationScene` calls it only through `cutFx()` (off for `CUT_JUICE.SPRITES` 0, Reduced motion, a plated dish): `cutSpriteFx` per cut, `tierSpriteFx` per ladder tier, `perfectSeam`, `maybeGoldenCut`, `finishPulse`, `startFever`, `castReact`. No random (the cut count picks the angle and side). Guards: `cut-feel-qa` N, `collection-qa` K / C / O / A. Sounds still to come: `docs/planning/CODEX-PROMPTS-REMAINING-ASSETS-2026-12-15.md` part B.
Step 6 (clips): `tools/e2e/feelclip.mjs [portrait|wide] [level]` and `docs/youtube/FEEL-CLIPS-GUIDE-2026-12-06.md`; tooling only, nothing in the game.

**Promo videos (2027-01-01, `tools/e2e/promo/`; tooling only):** `camera.mjs` films the running game in headless Chrome with its clocks slowed down, so every game frame is caught at 1080 x 1920 or 1920 x 1080, and logs each sound the game plays with its time; `shoot.mjs <scene>` plays the scenes; `videos.py` holds the cut lists and `edit.py <video> [--draft]` cuts them (Python with cv2 and PIL, ffmpeg). Every sound in a film is the game's own file put back at the logged time. Menus, bars and hints are hidden by CSS for the film only (`CLEAN`, `ROOM`, `STALL`); `camera.mjs` marks every step and the cut lists read those marks (`mark()`, `cuts()`), so a scene can be filmed again without new times. Raw clips: `D:\Cache\Temp\knifecraft-promo`. Plan: `docs/planning/PROMO-VIDEOS-PLAN-2027-01-01.md`. New scenes (third trailer): `station:<dish>:<kitchen>:<from>:<to>` films any dish between two steps of its strip, `wash`, `clean:<task>`, `shelves`; the way to a scene runs at full speed and only the scene in slow motion (`cam.slower`), and `KC_HAND_SLOW` (1 in every test) lets `hands.mjs` wait as much longer. Transitions in `edit.py`: cut, whip, hit, `sweep` (an edge of light) and `iris` (a circle).

### YouTube fork: the cutting stage (2026-12-07)

**RULE CHANGE (developer 2026-12-12, from the developer's picture of a Blade Legend fennel board): the x10 tier is no longer purple "Neon Night" (theme removed, three themes left).** It keeps the food's own colour for the swirls and sprigs and adds `LEGEND` (`cutThemes.ts`: a warm gold-orange edge `0xff9d1c`, a pale gold inner line, a warm brown board tint), with the leaf sprigs back (`STAGE_LOOKS[3].leaves`); the blade trail takes the gold too. Guard `cut-feel-qa` M2-M5. The picture's ribbon, chef's hat and laurel wreaths are NOT built (rule M4b: plain lettering).

`config/cutThemes.ts` (three themes, which ingredient gets which, what each tier shows) and `scenes/cutStage.ts` (canvas-painted tint, edge light, swirls, sparkles, sprigs, ribbon, hat). It replaced the ladder's soft halo and its gold-orange-pink colours. The scene emits `EVT.RIBBON` so the HUD's cut dashes fade under a ribbon. Looks only; off at calm, juicy and Reduced motion. Spec: `docs/planning/CUTTING-STAGE-THEMES-PLAN-2026-12-07.md`. Guard `cut-feel-qa` G, J, M.

### YouTube fork: the Collection (2026-12-04; cards and mementos only since 2026-12-18)

`game/collection/collection.ts` + `cast.ts`; `business.collection` (optional, nested: `owned`, `chests`, `opened`, `cutDay`). A Masterful dish in the normal cutting earns one chest a game day (stash of 3); a chest gives a new guest card (seeded, never a repeat, only guests who have arrived). No money, stock, Reputation or ad. Art: `scripts/make-collection-assets.py` reads `Collection Assets/*.png` (gitignored) into `public/collection/`. Guards: `collection-qa`, `mementos-qa`, `tools/e2e/collection.mjs`, `contrast.mjs`.

**The cast, 18 guests (developer 2026-12-07).** `collection/cast.ts` holds them, each with `arrives` (the first six 1; then 4, 7, 10, 14, 18, 23, 28, 34, 41, 49, 58, 68). "Reach" = the highest campaign level unlocked (`castReachOf`), passed to the cutting as `look.reach`. `castTrio(seed, reach)` picks one guest a mood from those arrived (seeded hash of the dish's ingredients and the reach); on a guest's arrival level they take `hype`. The scene fetches only those three heads, and chooses only once the order has arrived (`castReach` 0 until then). Chests: `canTurnUp` keeps a card out until its guest has arrived. The scene publishes the head's box in `canvas.dataset.castBox` for `tools/e2e/castpeek.mjs` (the camera's cutting zoom must be allowed for). Art per new guest: one 2048 square sheet (full body, hype, wow, wince) in `Collection Assets/`, cut by `scripts/make-collection-assets.py` (also removes the pure blue left in enclosed gaps).

## YouTube fork: stylesheets, the Cleaner and the sauce (2026-12-07)

- **Stylesheets are global once loaded.** A component stylesheet's rule must be scoped to its own screen when it names a class another screen draws (`css-scope-qa`). A guest test measures the drawn picture with every ancestor's opacity, never only its box.
- **The Cleaner** (`cleanliness.ts cleanerRound`): the Server and the Prep Cook do their own chores; a Cleaner on duty does everything else in their areas (spills too) and washes the sink by hand (kitchen area, dish soap). `teamNeeds` names what stops them; the Pre-Service Check shows it with Buy. This replaces "spills stay the player's" and "washes only at closing" wherever older text says so.
- **Sauce remake** (`sauceStation.ts remakeOf` / `finishRemake`): still one sauce a level; the same sauce may be made again while it has under three stars and pays only the improvement (state `bottledSauce`, `bottledStars`). Oil: `oilSafe` mirrors `splits`; the screen asks for non-oil items first, tags the oil "whisk" when unsafe, and holding it never repeats into a split.

## Paige talks less: two tiers (developer 2026-12-18)

**Rule:** Paige's bubbles and the guide card show only what the player needs. `AssistantBeat.tier` is `"very"` (carry on: the introduction, first pay, food short, the required routine games, the Second Floor's opening, the staff / cuisine chef / kitchen tips, the finale) or `"important"` (a feature opens: Cleanliness, the Sauce Station, the Menu, the first two machine reminders, a mini-game praise). `assistant-qa` C10 fails a beat with no tier, C11 pins the essentials, C12 pins what is cut, C13 caps a whole campaign at 14 bubbles for a player short of money (it was 36).

**Cut:** the ads-are-optional, steak-knife, fish-board and stock-up bubbles; the system tips for fridge freshness, dine-in, takeaway, full operation, established, master and grand service; the milestone cheers (30 to 80); the rival-chef beats; the `new-machine` and `polish` Second Floor reminders, and any reminder after `FLOOR_NUDGE_MAX` (3). The rival chefs still speak on the City Ranking card, Progress, the dare popup and the passed-rival celebration.

**Guide card:** `restaurantGuide.ts` `GUIDE_CARD_STEPS` / `popsUp` decide what pops up over the Kitchen. `guideStepsApplying` is NOT filtered: Paige's notebook (paigeTasks.ts) reads it for its goals, so the optional steps are still there when the player opens the notebook.

**Praise:** `miniGamePraise.ts` `praiseDue(game, streak, praised)`: the first perfect round of each game in a session, then every third in a row. `App.tsx` keeps the praised games in `praiseRun.current.games` (nothing saved).

Plan: `docs/planning/PAIGE-LESS-TALK-PLAN-2026-12-18.md`.

## Required Floor Servers and equip step (developer 2026-12-18)

`REQUIRED_UPGRADES` has `{kind:"server", id:"server-1"|"server-2", level, count}`: server 1 at L18 ($1,200, `staffPrice`), server 2 at L26 ($6,000); owned when `floor.servers >= count` (or a branch is built). One required purchase a service, so each comes the service after its machine (L17 Pizza, L25 Ice Cream). `buyRequiredUpgrade` hires through `hireFloorStaff`, which takes `{onCredit}` (no money, no ledger entry, the price owed). `requiredTools.ts` `toolEquipNeedFor` / `equipRequiredTool`: the check asks to equip the dearest owned bought knife or board when the free starter is still in hand (only after the schedule has asked for that kind); free, no ledger. Guards: `required-upgrades-qa` H, `required-tools-qa` G.

## Required upgrades (2026-12-08)

Schedule and rules: `docs/planning/REQUIRED-UPGRADES-PLAN-2026-12-08.md`. Wiring:

| Step                            | Where                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Schedule, "is it due", purchase | `restaurant/requiredUpgrades.ts` (`REQUIRED_UPGRADES`, `upgradeNeedFor`, `upgradeSoonFor`, `buyRequiredUpgrade`)                            |
| The check's data                | `restaurant/preServiceCheck.ts servicePlanFor` (`upgradeNeed`, `upgradeSoon`); `servicePlanNeedsSheet` opens the sheet                      |
| The block and the card          | `PreServiceCheck.tsx` (`canStart` includes `!upgradeNeed`), `RequiredUpgradeCard.tsx`, passed by `ServiceCheckLayer.tsx`                    |
| Buying                          | `App.buyRequiredNow` on the latest save; a kitchen's ledger entry through `App.withKitchenEntry` (its one site)                             |
| Pay later                       | kitchen: lent, spent, `takeOnCredit`; machine: `buyStation(..., { onCredit: true })`; repaid by `supplierCredit.repayFromEarnings`          |
| Save                            | `business.expansion.paidLevel` (one required purchase a service); ownership is the stores' own                                              |
| Bought on its own screen        | `withRequiredCounted` (App `countedAsRequired`: Kitchen Upgrades and the Second Floor) counts the asked-for item as that service's purchase |
| Countdown                       | `Kitchen.tsx` next-upgrade strip, `SecondFloorView.tsx` card and pill, the check's `psc-upgrade-soon` line                                  |
| Analytics                       | `required_upgrade_shown`, `required_upgrade_bought` (`item`, `level`, `credit`)                                                             |

To move or add a requirement, edit `REQUIRED_UPGRADES` only and run `required-upgrades-qa` (A and F).

### Required knives and cutting boards (RULE CHANGE, developer 2026-12-15: "make it mandatory to purchase cutting boards and knives at some certain levels when players have more than enough money")

The same Pre-Service Check gate as the kitchens, but ONLY for a rich player: `restaurant/requiredTools.ts` `REQUIRED_TOOLS` (board L8, knife L10, board L16, knife L20 ... knife L88: one more tool each time, never more than the Market sells). It asks when the wallet holds `TOOL_COMFORT` (2) x the tool's price plus today's missing shopping; nobody poorer is ever asked, there is no supplier credit and no ad. A required kitchen or machine goes first, and one required purchase a service (`business.expansion.paidLevel`, read through `paidLevelOf`; the browser harness sets it high so other tests are not stopped). The tool is the Market's own price (`buyKnife` / `buyBoard`, ledger `knife-purchase` / `board-purchase`, one entry) and is equipped only if dearer than the one held. Card: `RequiredToolCard.tsx` (`psc-tool-need`, button `psc-tool-buy`), a `psc-tool-soon` line says what is coming; analytics `required_tool_shown`, `required_tool_bought`. `servicePlanFor` carries `toolNeed` / `toolSoon`; App `buyRequiredToolNow`. No new save field. Guards: `required-tools-qa` (A-F, B7), `tools/e2e/requiredtools.mjs` (T1-T6); the campaign simulator buys what is asked (`restaurantCampaignSim.mts`), the baseline did not move.

### Supplies: the two gallon bottles are "needed" (developer 2026-12-15)

Dish soap and Cleaning liquid are daily supplies but not `essential`, so an EMPTY bottle showed no "Needed" label and "Buy everything needed" left it out while Inventory said "Empty, buy another bottle". `marketNeeds` now reads the same `bottleView` verdict as Inventory: empty = needed today, low = soon. Guards: `restaurant-market-needs-qa` B1-B3, `tools/e2e/marketneeds.mjs` 4b.

### Unload the Van: doors, ramp and level sheet (developer 2026-12-15)

- **Door colour:** every way-out door is the painted violet pill recoloured to the colour of the crates that fit it (`inventory/doorTint.ts`, `kitchenDispatchDraw.ts tintedPill`; only the violet body changes, gold rim, gloss and chevrons are kept; one canvas per colour). The wood pill is no longer drawn. Guard `van-door-colour-qa`.
- **Ramp:** two tiers were added to `CRATE_TIERS` (Level 15: 4-5 crates, two waves, the gentler required first play; Level 21: a fourth door), so Levels 15-27 climb instead of one flat 5 x 5 board; trapped crates still start at Level 23 (`FIRST_TRAPPED_LEVEL`). `crate-dispatch-qa` A1/A9/A10 start at Level 15 and prove every board.
- **Level sheet:** "You are on Level N · board" with a key, a `Playing` chip on the level being played, a `Newest` chip on the newest open one, locked levels say what opens them (`LevelPicker` `now`, tile `tag`); the pause and result cards name the level (`kd-card-level`). Guard `kitchendispatch.mjs` K17.

### Dare-won card and Wall of Fame (developer 2026-12-15)

The dare-won celebration is ONE card (chef, ribbon, three rows, Paige's line and the "Keep going" button inside it, no separate Paige stage; `DareWonCard`, `CelebrationCard`; guard `dares.mjs` 5d). The Wall of Fame badges hang as a centred, evenly spaced row (1, 2 or 3 badges) on the board's middle, each with a brass pin (`BadgeWall.tsx` `SPREAD`; guard `badgewall.mjs` W4).
The header comment in `kitchenUpgradeDefinitions.ts` still says a tier "never gates play": that is out of date (`phase5-qa` A1 freezes the file, comments included).

## Dining room seating (2026-12-08)

- **The chairs are paintings**, so where a guest sits is measured, not computed: `restaurant/diningSeats.ts` holds, for each of the 6 wide rooms
  (`landscape-art/true/dining-0N.webp`) and 6 upright maps, each party table's four chairs (facing, x, and the line the chair back or table edge
  draws across the sitter) and the table top for the plates. `restaurant/ambientDiners.ts` holds each other diner's own chair.
- **A seated guest** is clipped along that line (`seatedFit`, `GuestPoses` `Seated`). Facing us and in profile it is the sheet's sitting cell
  from behind it is a standing frame. A child is raised so their head shows.
- **The nine guests of 2026-11-08** had furniture painted into their sheet, so their sitting, eating, drinking and delighted cells come from
  `NPC Assets/<id>-seat.png` (2026-12-09, prompt `docs/planning/CAST-SEATED-POSES-PASTE-INTO-CODEX.txt`). `scripts/make-npc-assets.py` handles
  what arrived wrong: the two women's files are under each other's names, `international-tourist-m`'s profile is mirrored, and the white edge
  of `family-mother`'s sheet A is peeled off.
- **Low sitting pictures** (Tobias showed only hair): `SEATED_HEAD` holds where each guest's head starts, `seatedLift` raises the low ones. A
  new guest look needs its two numbers there.
- **A repainted room must be measured again** (nothing detects chairs). Check by screenshot with a party of four.
- Walkers switch facing with `step-end` (four facing layers cross-faded into a see-through figure). Seated members are drawn farthest first.
- Wide order card: on the side away from the party's table. Upright order bubble: lifted above the guest behind the speaker.
- **Burger Festival order cards (fix 2026-12-12, developer: "the ingredients are not properly visible due to the hearts"):** the low landscape card (78 units) held the burger, its toppings under it and the hearts in more room than it had, so toppings and sides sat on the hearts. Landscape cards are now 90 units tall (faces 4 lower; a card covers under 25 % of a face), the toppings stand beside the burger, and a card with sides puts the toppings under the burger and the sides in a column on the right; the upright card with sides puts the sides to the right of the burger. The hearts always have their own row. Guard `tools/e2e/festbubble.mjs` (no picture on the hearts or outside its card, 390x844 / 1280x720 / 844x390, orders with up to three toppings and sides), `festival.mjs` F16.
- **Restaurant map and Second Floor:** other paintings, same file (`mapSeat`, `floorSeat`). Walkers keep their routes; while they sit, their
  figure is drawn on the painted chair (`FloorLife.tsx` `.floor-seated`, sized in percent of the picture). A map table's chair that is not
  measured is never used as a seat, so each plan must offer at least seven reachable ones.
- Guard: `dining-seats-qa`.
- **Vegetable Avalanche: REMOVED (developer 2026-12-12, "remove that loose vegetables from the game, players may get confused").** Gone from the scene, `kitchenChaos.ts` (rotation now 5 events), `events.ts`, `GameBridge`, `specialsReport` and the cutting screen; Level 6's planned surprise is now the Regular (`earlySurprises.ts`, a guest, so it may visit a teaching level). The cast's "wince" mood has no trigger any more (its lines and sounds stay). Guard `phase3-qa` C14 (it is gone everywhere).

## Stock the shelves cabinet (2026-12-09)

**Bigger shelf, more rows (developer 2026-12-15, bug document):** the cabinet's tiers (`TIERS` in `game/business/stockroomSort.ts`) are 8 / 10 / 12 / 12 / 12 compartments, so a phone shows 4 / 5 / 6 / 6 / 6 rows, always two across (a third column would shrink a piece below 48 px; six rows is what a 390 x 844 phone holds at 54 px). A plain shelf holds 6 / 9 / 10 / 12 / 12 sets and a run 12 / 16 / 18 / 22 / 20; goods stand hidden behind a cubby from Level 19 (`depth` 0 / 1 / 1 / 1 / 2) and slide forward as it empties. Clock and hints unchanged. Guards: `stockroom-sort-qa` A4-A6, `stockroomsort.mjs` T2 / T14 / T14b.

- **Art** (`scripts/make-shelf-assets.py` from `Shelf Assets/`): an upright room (`business/stockroom/backdrop.webp`), a wide room
  (`landscape-art/true/game-stockroom.webp`) and five cabinet parts: `cubby` (tiled edge to edge, its half dividers make the uprights),
  `unit-top`, `unit-plinth`, `unit-post` (mirrored; only its shaft stretches) and `unit-sign` (blank: the game writes the name).
- **Shape** (`StockroomSortGame.tsx` `unitShape`): one picture set serves every column count. An upright phone has two across (a third would
  leave pieces under a finger's width); a wide window takes `wideColumnChoices(cubbies)` (6 = 3 x 2, 8 = 4 x 2, 10 = 5 x 2, 12 = 4 x 3, never an
  empty place), the shape with the BIGGEST compartments inside the wall box below (so few columns and many rows: a TALL shelf), or, among the
  shapes within 8 % of that, the one with more columns; never under `MIN_CUBBY_W` (150 px) when one is wider. At 1280 x 720 that is 2 x 3, 2 x 4,
  2 x 5, 3 x 4, 3 x 4 at Levels 6 / 19 / 31 / 44 / 74.
- **THE WALL BOX** (RULE CHANGE, developer 2026-12-10: "the shelf is on top of the wall and windows ... there is space for it to be tall";
  `wallBox`, `WALL_W`, `WALL_TOP`, `hudCol`): `game-stockroom.webp` is bare wall only from 26 % to 75 % of its width, between the rack and
  chalkboard and the lantern and window, and from 10 % of its height down to the floor. The cabinet is centred on the picture (the grid is
  1fr / auto / 1fr), is at most 47 % of the PICTURE's width (the picture is `cover`, centred, bottom-anchored, so the window's shape does not move
  the wall) and starts under the beams; the HUD column keeps 200-290 px (28 % of the window) beside it, so a near-square window narrows the
  cabinet. A repainted wide room needs `WALL_W`, `WALL_TOP` and `FLOOR_WIDE` measured again. The earlier rule (cabinet = the window minus a
  300-480 px HUD strip) laid it over the window and the rack: do not bring it back.
- **Floor** (`FLOOR_WIDE` 0.12, `FLOOR_TALL` 0.11): the cabinet's feet, as a share of the room picture's height from its bottom edge. A
  repainted room must be measured again. A short phone stands the bare compartments at the very bottom.
- The hint glow is drawn inside a compartment (they touch, so an outer shadow would hide under the neighbour).
- **The cabinet grows (RULE CHANGE, developer 2026-12-10: "increase the number of rows and columns and reduce the time available"; it was
  twelve cubbies at every level since 2026-11-29):** each tier has `cubbies` 6 / 8 / 10 / 12 / 12 (tiers from Level 6 / 19 / 31 / 44 / 74), so a board
  holds 4 / 6 / 9 / 12 / 12 sets (cubbies - free - locked + hidden rows) and a phone shows 3 / 4 / 5 / 6 / 6 rows; the clock factor is
  x2 / 1.6 / 1.3 / 1 / 0.9 and keeps shrinking to x0.8 at Level 91 (was 1.1 / 1 / 0.9). The whole clock cannot fall while the boards grow
  (about 51 / 53 / 63 / 65 / 59 s at the tiers' first levels, 52 s at 91); what falls is the time given per move of the proven solution,
  6.9 / 4.8 / 3.4 / 2.4 / 2.1 s (1.9 s at Level 91). No new art.
- **The shelf refills from behind (RULE CHANGE, developer 2026-12-10: "instead of completing multiple shelves when more ingredients are purchased let the
  disappeared or sorted items bring the unsorted items from behind"; before it a delivery longer than `maxSets` was another BOARD with its own clock and stars):**
  a delivery is ONE run of up to `Tier.runSets` sets (8 / 12 / 18 / 22 / 20: twice the filled cubbies, `cubbies - spare - locks`). The sets that do not fit the
  front rows stand HIDDEN behind the cubbies, one row of three each (`hiddenRows` in `deal` and `dealBackwards`: the tier's own `depth`, or `n - filled cubbies`,
  never more than one to a cubby), and a row slides forward when the cubby's front is empty, whether it was stocked or emptied by hand (`slide`, `MoveEvents.slid`;
  a slid row that is three alike pops at once, a chain). Only a delivery longer than a run, or a look-alike (`packSets`), waits for the next run; `chain` and the
  big-delivery Hype count runs. A smaller delivery is the plain shelf of `maxSets`, filled out with kitchen goods (`fillShelf`) as before; the FIRST board a player
  ever plays and the practice shelf (`roundFor(..., plain)`, `capFor`) stay plain, so a beginner meets hidden goods later. The screen draws the waiting row as dark
  shapes peeking above the front goods (no strip under the shelf, as asked), the rising of the new row (`sortRise`, reduced motion: none) and one how-to line
  that appears on a board that has hidden goods ("Goods in the dark behind a cubby slide forward when it is empty": a hidden row is never an unexplained rule). Every
  board from a plain shelf to a full run is proven solvable (`dealBoard`; 0 plain fallbacks in the tests; a run is 29 / 44 / 69 / 81 / 81 moves at most, clock 134 /
  153 / 186 / 166 / 149 s). Old: 9 sets at Level 20 were 2 boards, now one run. Guards: `stockroom-sort-qa` A4 / A4b / B10b / F7 / K1-K9, `stockroomsort.mjs` T14 / T14b.
- Guards: `stockroom-sort-qa` A4 / A4b / A4c / E1c / B10-B12 / C9 / F7, `tools/e2e/stockroomwide.mjs` (floor line, wide and upright, the name), `stockroomsort.mjs`.

## Less cutting: later guests, one plate, merged parties (2026-12-10)

Developer: "felt too much cutting to reach level 10 ... reduce optional guests and merge the possible orders ... dont reduce cut counts". Three levers, nothing about a dish's own cuts changed.

- **Optional guests from Level 11.** `OPTIONAL_GUESTS_FROM_LEVEL` (`restaurantProgression.ts`) clamps the menu-guest schedule; `WALK_IN_RULES.fromLevel` uses it. The menu and the Business tab still open at Level 5. With the 2-guest schedule from L11 the starting kitchen's two seats are full, so a walk-in needs one hire (`walkInsFor`).
- **One own plate at Levels 4, 5, 7, 8, 9, 10** (`campaignPlan.ts` `orders: 1`; the pool of two dishes stays).
- **Merged parties** (`shareCommon: true` in the plan, `shareCommonPrep` on the level): Levels 13, 18, 19, 20, 25, 26, 27, 28, 30 are a batch group whose dishes share a prep. `createBatchGroupSession(..., shareCommon)` shares identical (ingredient, technique, state) components, not only the recipe's `batchable` flags (those drive the staff and knife COGS bonuses and were left alone). `batchSkipSteps(group, orderId)` returns the steps of a plate still to cut whose WHOLE chain (the run of one ingredient's steps without a fresh piece) an earlier plate already made; `Preparation` drops them (`service.skipSteps`) and never to an empty list. A plate that is READY / SERVED / PAID / COMPLETED skips nothing. Each dish is still an order and paid; the order the table is cut in does not matter (every order ends READY, never more cuts than alone).
- **Left as parties:** 14, 17, 23, 24, 29 (nothing shared, or the engine saved 0 cuts).
- **Cuts, same method, old to new:** merged levels 13: 61 to 47, 18: 41 to 35, 19: 42 to 36, 20: 65 to 49, 25: 41 to 24, 26: 34 to 26, 27: 55 to 38, 28: 45 to 38, 30: 67 to 56.
- **Economy:** fewer plates are paid at L4-10, so the baseline is re-recorded (CLAUDE.md section 7). Open: `required-upgrades-qa` F1 and `restaurant-final-economy-qa` V4 (HANDOFF).
- **Guards:** `party-merge-qa`, `tools/e2e/partymerge.mjs`.
- **Slight guest trim (developer 2026-12-10):** `GUEST_TRIM` (`restaurantProgression.ts`: chance 0.3, seed) makes about 3 levels in 10 with a schedule of 2+ guests serve one fewer optional guest (never below one); `guestDemand.ts` takes it off after the team capacity and `walkInsFor` does not hand the freed seat to a walk-in. 19 of 81 guest levels. Guard: `party-merge-qa` A2, `guest-demand-qa` D1 / D9.

- **RULE CHANGE (developer 2026-12-16, "remove total walk ins and menu guests from 11-20 completely and reduce the total number of it from 20-91"):** `OPTIONAL_GUESTS_FROM_LEVEL` 11 to 21 (Levels 11-20 are a level's own plates only). The menu-guest schedule (`SOURCE_MENU_GUESTS_SCHEDULE`) is about a third lighter: 1 / 3 / 4 from L21 / L31 / L75 (was 2 / 4 / 5 / 6 from L11 / L31 / L55 / L75; the L55 step was a no-change step and is left out). The walk-in stays one a service from L21. Only non-batch levels have optional guests (L21, 22, 25-28, 30 are batch tables), so at L21-30 only L23, 24 and 29 do. Chosen from "one fewer / a third fewer / half"; the developer took "a third fewer". Guests above the schedule (reputation pull, kitchen seats) are unchanged. Guards moved with it: `party-merge-qa` A, `walkin-qa`, `early-menu-qa`, `restaurant-guests-qa`, `restaurant-half-wages-qa`, `guest-demand-qa`, `dinner-rush-qa`, `prep-batch-qa` G2, `staff-hire-qa` C1, `restaurant-final-economy-qa` R6; `docs/planning/LEVEL-DISPOSITION-2026-10-31.md` regenerated (`scripts/level-disposition.mts`).

## Comeback preview (developer 2026-12-11, retention roadmap Batch 1)

`restaurant/comebackPreview.ts`: `comebackPreview(save)` returns ONE true next goal or null. Unlock: the journey's current milestone (every milestone is one service, so always "after the next service"), with "(+N more)" for what opens with it. Badge: on every second service (the level of the next service is even) the badge nearest its next tier replaces it, only when it is at least half of the target (`BADGE_NEAR_SHARE`), not finished, not locked, not secret. Pure: no save field, no money, no timer, no random. Wording is services, never a level number. Shown in the Level Complete card's notes (`App.tsx`, after `fridgeNotes`) and as `data-testid="comeback-preview"` under the Kitchen's order card (hidden when the window is under 700 px high). Guards: `comeback-preview-qa`, `tools/e2e/comebackpreview.mjs`.

## Daily Kitchen Challenge from Level 5 (developer 2026-12-11, retention roadmap Batch 2)

RULE CHANGE: `DARES_FROM_LEVEL` 6 to 5. Audit finding (`docs/planning/RETENTION-AUDIT-2026-12-11.md`): before Level 10 a business day is two one-plate services, so only Speed Demon could be offered (none at Level 5). Three dares that fit such a day were added to the six: **Clean Cut** (one dish "Clean" or better), **Masterful Touch** (one dish "Masterful"), **Two in a Row** (two "Clean" dishes in a row). They read the same plate facts as the old plate dares (`plateProgress`), the Prep Cook's plate moves none, the win is the one existing dare path (`daresWon`, 25 Reputation, one dare a day), no money, no Hype, no new save field. Their pictures reuse existing props (`darePictures.ts`). Guards: `skill-challenges-qa` N1-N8 (N1 is the completability test over Levels 5-91; N2 holds at least three offerable dares at every level from 5), `task-gating-qa` A1.

Not built (needs a design choice): a mini-game dare (D3). No mini-game is guaranteed to have a round to play on a given day (Fridge Sort needs a waiting crate), so such a dare could not be proven completable by `dareFits`. Options: tie it to a game that is always playable that day, or let `dareFits` read the day's real stock.

## Mini-game mastery (developer 2026-12-11, retention roadmap Batch 3)

`progression/miniGameMastery.ts` reads, per game, the count the game already saves: `perfect` (rewarded rounds finished with three stars) of `stockroomSort`, `deliveryInspection`, `fridgeSort`, `sauceStation`, `fridgeCheck`; Car Park's total `stars` (its own `perfect` is the current three-star streak and resets). Tiers 1 / 5 / 15 (Car Park 3 / 15 / 45) are Apprentice, Sous Chef, Master Chef. `skillBadges.ts` turns them into seven badges (`MASTERY_BADGES`: Shelf Master, Delivery Master, Fridge Sort Master, Sauce Master, Freshness Master, Parking Master, Game Master); each opens at its game's first level (`firstLevel`, pinned to the game's constant by `mini-game-mastery-qa` A2), the Game Master at Level 12 (all six open). A tier pays badge Reputation once and is kept; no money, stock or ledger entry; the Prep Cook's put-away never finishes a round so it counts for nothing. The Mini-games sheet shows `masteryShort` on open games. Not covered: Dessert Run and Unload the Van (no stars saved), any "best time" (no time saved). Existing pins and magnets are unchanged (they are cosmetic and every 3 rounds); mastery is the named, rewarded ladder over the same counts.

## Collection mementos (developer 2026-12-11, retention roadmap Batch 4)

`collection/mementoList.ts` is pure data (no imports; `collection.ts` reads it so `collectionOf` keeps the ids); `collection/mementos.ts` holds the rules. A memento has ONE source: a skill-badge tier (`{ badge, tier }`, read from `badgesOf(save).got`) or services finished (`{ services }`, `completedLevelIds.length`). `settleMementos(save)` adds the ids of every reached, unowned memento to `business.collection.owned` and returns the SAME save when nothing is new, so it is idempotent, stable-ordered and retroactive for an old save. No chest, no random pick, no equip, no money, no ledger, no Reputation (the badge pays its own, once). `COLLECTION_ITEMS` (the 34 chest items) is unchanged: `missingItems`, `openableChests` and `withChestOpened` never see a memento, and the next chest's seed counts chest items only. The Book counts the two apart ("N of 34 found", "N of M mementos"). `visibleMementos` hides a mastery memento until its game is open at the player's level (`badge.opensAt`), so a Level 5 player sees Stock the Shelves, Check the Delivery and Fridge Sort only. Entry: the Mini-games sheet's Collection tab (`minigames-tab-collection`); before 2026-12-11 the Book was reachable only through Kitchen > View Details > See all orders. Pictures (2026-12-11): `public/collection/memento-<id>.webp` from `Collection Assets/mementos/` (`scripts/make-collection-assets.py`), drawn through `collection/art.ts mementoArt`; the seven mastery badges wear their own emblems (`public/badges/emblem-*-master.webp`, `scripts/make-badge-assets.py`, sources `Skill Badge Assets/E20`-`E26`). `icon` is only the data's fallback.

## Festival champion and customer stories (developer 2026-12-11, retention roadmap Batch 5)

**Champion** (`festival/champion.ts`): `isChampion(save, eventId)` is true when every stage's prize is marked paid in `business.festivals.record[id].paid`. That is the only mark a TRUE win leaves (`applyFestivalResult`); an ad's pass goes through `recordFestivalRound` and writes `cleared` but no prize mark, so a pass is never a champion, and a stage passed and later won for real counts then. Replays cannot change it. Two mementos (`memento-champion-burger`, `memento-champion-championship`) are given by `settleMementos` (source `{ champion: eventId }`); the Burger one is listed in the Book from the festival's first level, the World Championship's only once earned. The card: `collection/mementoCards.ts` + `components/kc/collection/MementoNews.tsx`, wired in App (YouTube build), shown at the next calm Kitchen moment when a champion memento is newly owned. No prize, Hype or Reputation is added (they were paid when the stages were won).

**Customer stories** (`restaurant/customerStories.ts`): `STORY_LINES` (the level and what Sofia did), `customerStoryNote(level)`, added to the Level Complete card notes in App next to `regularIntroNote`, only on a first completion. Sofia is the first guest of every level played for the first time from Level 13 (`regularGuest.ts`), her visit is the level number minus 12, so "her 8th visit" at Level 20 is true. No state is stored; no new guest; no money word. To add a line: a level after 13, a short sentence that is true of that visit, and a row in `champion-stories-qa` D. Browser proof: `tools/e2e/stories.mjs` (Level 16 only; see its header for the seed a Level 16 save needs). The Level Complete card (`story/MilestoneBanner.tsx`) is capped to the space under the header and scrolls inside itself, so a long card fits 320x568.

## Dessert Run progress and Paige's dare card (developer 2026-12-19)

`business.dessertCleared` (optional, no money) keeps the farthest dessert of the 50 the player WON (`business/dessertProgress.ts`; `freePlayWon` writes it, `DessertRunGame` reads it): Dessert Run opens on `dessertFrontier` = max(the player's own level's dessert, cleared + 1) and that dessert is unlocked in the picker. Paige's Notebook shows `Today's Dare` (`PaigeNotebook.tsx` `DareCard`) from the same `dareToday` the Kitchen reads, and answers through `handleDare`.

## Festival difficulty and help (RULE CHANGE developer 2026-12-24; plan `docs/planning/FESTIVAL-DIFFICULTY-PLAN-2026-12-24.md`)

- **Pace** (`festival/tiers.ts`): patience is `WAIT_S[festival][stage]`, the arrival gap `arriveMsOf` (8 s falling to about 3.3 s); neither comes from `PACES` any more. Waiting at once 2/2/3 (F1), 2/3/3 (F2-4),
  3/3/3 (F5-12), 3/3/4 (F13-15). `lostAllowedOf(event, stage)`: 1 in F1-4 and in every third stage, 2 in the finals of F13-15, else 0. Tune only with `festival-human-qa` (human-like players in `scripts/festival-human.ts`).
- **Free help after a loss** (`festival/assist.ts`): every festival, up to 2 steps, for the losses of the open stage only (`record.lostHere`, back to none when it is won); the Burger Festival keeps its own (5 steps, all its losses). The start card says so.
- **Order help** (`kitchen.ts` `buildingFor`, `missingFrom`; the simulated player uses the same rule): what is on the plate is ticked on its order card, the plate wears the customer's number, the trays still needed glow
  (not in the coached round). A tap on the chosen plate when nobody can use it takes a topping off.
- **Star saver** (`festival/rescue.ts`, `StarSaver` in `FestivalGame.tsx`; ad `festival_rescue`): see Part E of the plan. **Final rush:** the last 3 customers of a round of 8 or more, combo steps count double.
- Guards: `festival-human-qa` (`<part> <parts>` to split it), `festival-rescue-qa`, `festival-rival-qa` G, `tools/e2e/festivalhelp.mjs`.

## Festival stars (RULE CHANGE developer 2026-12-19: easier in early festivals, harder step by step)

Stars (`festival/kitchen.ts` `resultOf`): 0 a loss; 1 a win; 2 a win with accuracy (perfect / cooked) at or above `pace.accuracyGoal`; 3 that too with at most `pace.lostAllowed` customers gone. `tiers.ts` sets both per festival and stage: `accuracyGoalOf` = 55 % + 4 per festival + 3 per stage up to 90 % (festival 10 on), `lostAllowedOf` = 1 for festivals 1 to 4, else 0; the timing relief (`gentle`, customers' gap +40 %, patience, food life and the perfect window) fades by festival 9 (`GENTLE_FESTIVALS`). The rival, customer counts, stations and pay do not move. Guard: `festival-rival-qa` G.

## Posters (developer 2026-12-13, "design some posters like this for mini games and other things"; festival + mini-game posters BUILT, art 27 of 47)

Plan `docs/planning/POSTERS-PLAN-2026-12-13.md`, Codex prompts `docs/planning/POSTERS-CODEX-PROMPT-2026-12-13.md` (all 47 files) and `...-BATCH-2-3-2026-12-13.md` (the rest of the shared pieces + the mini-game heroes). A poster is a PRESENTATION layer over data that exists: it reads the save, never writes it, moves no money, has no dice and no save field of its own (rule D7).

- **Data** (`game/poster/posterData.ts`, pure): `PosterData` = id, tint (red / purple / green / blue), kicker, title, ONE line, hero (a file name and the emoji drawn when it is missing), up to three facts (a fact may carry a segmented bar `{ on, of }`), the button. Every line is 1 to 48 characters. Bars and prizes are real numbers only (plan 4b).
  - `festivalPoster(save, event)`: "Stage N of 3" with the stages won lit, the first rival, the stage's real prize while unpaid. Due (`festivalPosterDue`) for a festival never played (no record).
  - `miniGamePoster(save, id, level)`: the game's name, one plain line of what to do, and its Mastery tier bar (tier of 3) and count (`progression/miniGameMastery.ts`) plus the card's own "what is waiting" line; Dessert Run and Unload the Van have no Mastery and say "Free play: try it any time". Due (`miniGamePosterDue`) while the game is new, read from the record each game already keeps (`requiredPlayDone` for Stock the shelves, Check the delivery, Fridge Sort, Fridge Check, Car Park, Unload the Van; the Sauce Station's `rounds`); Dessert Run keeps none, so it counts as new only on the first two levels it is open.
- **Component** (`components/kc/poster/`): `Poster.tsx` (a `role="dialog"`, a 56 px button, a 48 px X, Esc through `useEscapeClose`, never `preventDefault`), `poster.css` (every class `kc-poster-*`; a painted piece, set inline only when the manifest lists it, REPLACES the plain CSS look of its element; the light layers are `position: fixed` so a turning edge cannot make a sideways scroll; a short wide window puts the hero beside the words), `lazyPoster.ts` (its own chunk, ~2.4 kB JS + 4.5 kB CSS, never in the first load), `posterArt.ts` + `posterManifest.ts` (a painted piece is used ONLY when the manifest lists it: no probe, so no 404).
- **Where**: `FestivalScreen.tsx` (a festival's first Play in a visit) and `MiniGamesSheet.tsx` (a never-played game's card, in front of the game's own how-to card). Each keeps a module `posterSeen` Set: session memory, nothing saved. The button goes on to the start card / the game; the X and Esc step back (the sheet stays). The poster is rendered beside the sheet's backdrop, not inside it (a tap in it would bubble to the backdrop's close). Not before the taster, not on a preview link.
- **Analytics**: `poster_shown`, `poster_cta`, `poster_closed`, each `{ id }` only.
- **Pictures** (27 built, 757 kB, each 60 kB or less): `scripts/make-poster-assets.py` turns `Poster Assets/*.png` (local, gitignored) into `public/poster/*.webp` (crops to solid paint, needs real transparency, 60 kB aim, 90 kB QA limit) and rewrites the manifest; a file not there yet is skipped (`--only P,H01`). Built: panel-frame, the four plates, hero-medal, both buttons, close, dots, bar-frame, three segments, both arrows, rays, sparkles and the eight `mg-<id>` mini-game heroes. USED by the poster today: the plate (by tint), medal, green button, close, rays, sparkles, the lit segment gem and the mini-game / festival hero. Built but NOT used yet (kept for coach marks and page dots): panel-frame, gold button, dots, bar-frame, yellow / off segments, the two arrows. Heroes still to draw: `fest-<festival id>` (F01-F15, so the festival posters show the food emoji) and `ev-*` (E01-E05).
- **Guards**: `poster-qa` (A-F: copy lengths, honest facts, due once, read-only, manifest = folder, wiring, the eight mini-game posters), `tools/e2e/posters.mjs` (P1-P12: shown, 7 sizes, Esc, button, X, lazy chunk, only listed pieces requested, mini-game poster over the sheet), the harness presses the poster's button by default (`launch({ poster: true })` leaves it up), `css-scope-qa`, `ui-copy-qa`.
- **Load time** (2026-12-14): the posters add no first-load request. `loadtime.mjs` read 5.0-5.3 s on this machine that day, and a clean build of the last commit read 5.2-5.5 s in the same hour, so the slowdown was the machine (it read 2.0-2.8 s earlier); recheck on a quiet machine before a release.
- **Redesign to the reference pop-up (developer 2026-12-14, "the posters are shit ... compare and fix")**: measured against a reference event pop-up (a dimmed screen, ONE big thin-gold-framed panel with a lattice and a hot centre glow, a brand ribbon over a big gold-gradient title with no plate round it, one LARGE hero with no ring, a fading dark band of stat rows with slim glossy bars, a short line, one glossy green button). `poster.css`/`Poster.tsx` now do that: the panel is a gold frame (`#ffd42d`) over a CSS lattice, a hot radial glow (`--p-hot` per tint) and a vignette; the title is a gold gradient with a dark outline and a warm glow; the hero is 34 vh (at most 264 px) floating over a halo; bars are CSS pills (green, lime, gold) and the painted gems are no longer used; the button is 58 px (66 painted). The plate is now only the small brand ribbon holding the kicker; `hero-medal` is no longer used. The panel is complete with no painted file. `poster-qa` E9 now says "56 px or more" (the rule, 48 px targets, is unchanged). Next art: the central icons, a heavier "hero emblem" (`docs/planning/POSTERS-CODEX-PROMPT-HEROES-V2-2026-12-14.md`).
- **Round 3 (developer 2026-12-14: "position the items properly", "dont use stupid emojis in center", "remove this ai logo type design")**: (1) LAYOUT: the hero sits in a `.kc-poster-stage` (flex-grown between the title rule and the facts), pinned centre both ways by `inset: 0` + auto margins (container query units gave a 0 px hero in Chrome, so they are not used); `poster-qa`/`posters.mjs` P2 now measures that ribbon, title, hero, line and button are within 3 px of the panel's middle line (sideways: the header pair) and the hero is in the middle of its stage. (2) NO EMOJI: a poster's hero is a painted picture or there is no poster (`posterHeroReady`; the festival and mini-game callers check it), so the 15 festival posters appear only when their F files are built; `PosterData.hero` has no emoji; two small festival spots (list tile, start-card title) use `FestivalMark`: the painted hero when built, the old emoji until then. About 30 other game files still use emoji as icons (not touched, awaiting the developer). (3) NO SPARKLE STAR: the painted `sparkles` piece is retired (file, manifest, script) and banned from every Codex prompt; the texture is soft round bokeh, dust, an SVG film grain (inline, no request) and a gold sheen; the four panel backgrounds `T01-T04` (opaque `panel-<tint>.webp`) replace the CSS lattice when built. (4) HOOKS (`docs/planning/POSTERS-HOOKS-PLAN-2026-12-14.md`): a "New" corner tag, a goal line in real money ("Win all 3 stages: $500.00 in prizes", shrinking as stages are won), the rival chef's real painted face, lit bar segments that fill in one by one, a haptic tick (`game/haptics.ts`), a hero pop, a panel sheen and a button shine; all stop under reduced motion; no fake timer or scarcity (`poster-qa` H1-H9). Art: `docs/planning/POSTERS-CODEX-PROMPT-V3-2026-12-14.md`.
- **Gameplay window (developer 2026-12-14, "add a screenshot of the actual game play ... a much more premium version"; "build it full")**: a poster shows a REAL screenshot of the game it announces in a gold-framed 2:1 window under the hero (`PosterData.shot`, `public/poster/shot-fest-<id>.webp` for the 15 festivals, `shot-mg-<id>.webp` for the 8 mini-games, the Festival-opens poster reuses `shot-fest-burger`). Taken from the running game by `tools/e2e/posterShots.mjs` (festivals: the THIRD stage's board, nothing locked; mini-games: their real board with the how-to card out of the way) into `D:/Cache/posterShots`, then `python scripts/make-poster-shots.py` crops to 2:1 (a festival frame loses its score bar, which names the third stage's rival), shrinks to 720x360 webp (about 65 KB each, 1.4 MB in all, lazy) and rewrites the manifest. Nothing is drawn or composed in code (`poster-qa` N7); re-run both whenever the game's art changes. The poster is drawn WITH the window only when its picture is in the manifest (`data-shot` on the card), else it is the plain one; the Quick Cut streak poster keeps its painted flame (the cutting board is plain). Layout with a window: title between gold laurels, the hero as a medallion on a red ribbon overlapping the window, the three facts as one strip of cells, the line, the button; a short sideways window drops the window. Premium look for every poster: deeper wine tints, a double gold frame, a warm light behind the medallion. The eight mini-game heroes are now Codex's gold-framed MEDALLIONS (H01-H08 rebuilt 2026-12-14, each 50-60 KB; the code-drawn ring `img[data-bare]` that stood in for them is gone), and the two lower corners show the painted awning with string lights and leaves (`decor-corner`, P20, 308x480, 28 KB; one piece, the right side mirrored in CSS, drawn only when it is in the manifest; brief `POSTERS-CODEX-PROMPT-V4-CORNERS-2026-12-14.md`). **Painted key art (developer 2026-12-14: "some screenshots do not look good ... give it to Codex ... in a proper hookable way")**: the real screenshots are busy (a grid of small trays, HUD, timers), so they are now the FALLBACK and Codex's REFERENCE frames (`Poster Assets/Gameplay References/K01-K23-<name>-REF.png`, copied from `D:/Cache/posterShots`). Brief: `docs/planning/POSTERS-CODEX-PROMPT-V5-GAMEPLAY-ART-2026-12-14.md` (23 painted 2:1 scenes, one focal subject and one action each, honest to the real game, no UI or text; research: key art gets about two seconds, one focal point, must reflect the real game). `python scripts/make-poster-assets.py --only K` turns `Poster Assets/K01-<festival id>.png` .. `K15`, `K16-<mini-game id>.png` .. `K23` into OPAQUE 800x400 `key-fest-<id>.webp` / `key-mg-<id>.webp` (85 KB or less); `Poster.tsx` shows `key-<name>` when it is in the manifest, else the `shot-<name>` screenshot, else no window, so the set can arrive in parts. The unlock poster follows the Burger Festival's picture. **Wide windows** (developer 2026-12-15): from aspect 1.3 a poster with a picture is a two-column grid (the 2:1 picture on the left; medallion, title, facts strip, line and button stacked on the right, centred on that column); a window 560 px high or less drops the medallion and tightens, one 420 px or less also drops the little ribbon, so the button never needs a scroll (320 px high is the smallest tested). A poster with no picture (the Quick Cut streak) keeps the plain layouts. Guards: `poster-qa` O1-O3, `posters.mjs` P19 (1280x720, 844x390, 568x320, 1024x600, 1920x1080, 915x412). **Wide windows** (developer 2026-12-15): from aspect 1.3 a poster with a picture is a two-column grid (the 2:1 picture on the left; medallion, title, facts strip, line and button stacked on the right, centred on that column); a window 560 px high or less drops the medallion and tightens, one 420 px or less also drops the little ribbon, so the button never needs a scroll (320 px high is the smallest tested). A poster with no picture (the Quick Cut streak) keeps the plain layouts. Guards: `poster-qa` O1-O3, `posters.mjs` P19 (1280x720, 844x390, 568x320, 1024x600, 1920x1080, 915x412). NOT done by design: no painted Quick Cut picture (its board is plain; the streak poster keeps its flame). Pilot first (K01, K10, K21), check every file by eye against its name. Guard: `poster-qa` N11 (names, ids, 2:1 webp, size); N7's "never drawn in code" now covers the real screenshots only, the key art is painted by Codex, never composed in code. Guards:
- **Integration (developer 2026-12-14, "do research and implement the best"; plan `docs/planning/POSTERS-INTEGRATION-PLAN-2026-12-14.md` section 0)**: ONE place shows a poster. `game/poster/posterGate.ts` (pure session rules: one at a time, once a session per id, a "tap" poster is allowed at once, a "push" poster needs calm, a 45 s quiet start, at most 3 a session, 90 s apart, dropped and never queued), `components/kc/poster/posterBus.ts` (`offerPoster`, `warmPoster`: idle fetch of a due hero), `PosterHost.tsx` (mounted last in App; a guard lets the player's action go on if a poster cannot load; it also publishes App's `pushCalm` and offers the unlock poster). A screen calls `offerPoster({ data, kind, onGo })`; the festival list and the Mini-games sheet offer "tap" posters. Pushed posters: (1) the Quick Cut STREAK poster (`quickCutPoster`, milestones 2/3/5/7/10/14/21/30/50/100, only the first run of a day, a moment after the result, the week bar 1-7, `ev-streak`); (2) the FESTIVAL-OPENS poster (`unlockPoster`, Level 5 to 8, until a festival is entered, on a calm Kitchen with no guide step, Dare popup, Paige tip or Grandma's pointer, `ev-unlock`). NO champion poster: the memento system's Congratulations card already celebrates a champion (guard `poster-qa` K). `homeCalm` includes `!posterOpen`, so the guide, Dare popup, Paige and daily gift wait while a poster is up. Every poster event carries `placement`. The festival list also has a tutorial overlay (`festivalListCoach`). Browser tests hold pushed posters back by default (`launch({ pushPosters: true })` allows them; `KC_NAV_TIMEOUT` lengthens a cold page load on a slow machine). Guards: `poster-qa` I-M, `posters.mjs` P15-P17, `coachmarks.mjs` C9-C10.
- **Art integrated (developer 2026-12-14)**: `Poster Assets/` F01-F15 (festival heroes, `fest-<id>.webp`), E01-E05 (`ev-*.webp`, not displayed yet: the Quick Cut streak poster on the result card, E02, is decided and waits to be built), T01-T04 (opaque 640x960 panels, `panel-<tint>.webp`, used by `Poster.tsx` through `data-painted`, replacing the CSS lattice and bokeh) and H01-H08 (mini-game heroes) are built by `python scripts/make-poster-assets.py` (about 5 minutes; output is buffered, the log appears at the end). Always LOOK at the files before building: Codex numbered some wrongly, so the folder names were corrected to the pictures. The festival poster shows only because its hero is built (`posterHeroReady`); a missing F file silently removes that festival's poster.
- **Tutorial overlay (CoachMarks, developer 2026-12-14, reference: the live screen dimmed, real elements left bright, a white label and a curved gold arrow each, "Tap to Continue")**: `components/kc/poster/CoachMarks.tsx` + `coach.css` (classes `kc-coach-*`, its own lazy chunk). It points at REAL elements by `[data-testid]` selector (never a drawn copy), reads their rects every frame and converts them through its own box (the game window is laid out at a logical size and scaled by GameShell), keeps a label off other bright elements (below, above, left, right, else inside with a dark pill), a tap or Esc ends it (`useEscapeClose`, no preventDefault), a missing target is skipped (none at all: it closes itself). It reads nothing from the save and writes nothing. First use: the Mini-games sheet (`miniGamesCoach` in `posterData.ts`: due until "Stock the shelves" is played, so no save field; once a visit, `coachSeen`). Analytics `coach_shown` / `coach_done`. Guards: `poster-qa` G, `tools/e2e/coachmarks.mjs` (C1-C8; not `coach.mjs`, the older cutting coach); the harness taps it away by default (`launch({ coach: true })` leaves it up).
- **Picture guides (developer 2026-12-26; replaces the tours below and every text how-to card)**: words, goals and due rules in `game/howto/gameGuides.ts` (`GAME_GUIDES`, `guideDue`); the overlay is `kc/howto/GameGuide.tsx` + `howto.css` (`kc-gg-*`, `position: fixed`, sizes in cqw / cqh of the window: a zig-zag upright, one row from aspect 1.3); the pictures are `guideScenes.tsx` (100 x 68 units, pieces `P`, `Hand`, `Word` from `GuideParts.tsx`, one shared 3.6 s loop) and `festival/FestivalGuideScenes.tsx` (each festival's own food; a baked dish shows build, bake, serve). Extra pieces: `public/howto/` from `scripts/make-howto-art.py`.
  - **When it opens by itself:** Stock the shelves, Fridge Sort: until a first round is finished. Delivery Inspection: at each new tier. Fridge Check: once for Sort, once for Wrap. Sauce, Car Park: once. Unload the Van, Dessert Run: every time until the first win. Festival: when the very first round starts. Dishwashing: once a visit until 40 pieces were washed. The ? button opens it any time.
  - **Second page:** Inspection (bad marks and harmless marks of the tier), Fridge Check (how long each food lasts, read from `shelfLifeForIngredient`), Stock the shelves (the waiting row, only on a board that has one).
  - **The game waits:** each game's own `guide` flag stops its clock; the festival is held through `PauseManager`.
  - Guards: `game-guide-qa` U1-U7, `tools/e2e/gameguides.mjs` (five sizes, pictures in `tools/e2e/out/guide-*.png`). Browser tests: the harness taps guides away unless `launch({ guides: true })`; `passGuide(page, testid)`.
- **Dessert Run's instructions (developer 2026-12-26, testers asked how to play; no rule, plate, star or time changed)**: `business/dessertCoach.ts` only reads the round: `coachLine` (the one line on the board, `dr-coach`, every level: start, number, tap, covered, wait, full, stuck, none, last; 40 characters at most, `■` is drawn as the colour's block), `coachLane` (the front waiter the hand points at: the one who can finish the whole number now and stands first in the order the plate was dealt in, or -1 = wait) and `frontOpen` (tick or cross). `kc/inventory/dessertRunTeach.ts` draws the hand, the lit blocks and the marks on both boards, only while `guideDue(save, "dessert-run")` was true when the round was dealt; the hand leads 3 taps (`TEACH_TAPS`) and returns after 5 idle seconds (`TEACH_IDLE_S`). The line replaced the "All five spots are busy" pill. The guide's second page is `RunRules` (guideScenes.tsx), its pictures `public/howto/pie-*.webp`, `waiter-sand|yellow|brown.webp` (`scripts/make-howto-art.py`). Tests: `dessert-coach-qa` (following the hand wins with three stars), `dessertrun.mjs` D12 (`KC_PART=line|play|sizes|wide|picker` runs one part).
- **(Replaced 2026-12-26 by the picture guides above) First-play tours inside the games (developer 2026-12-15, `docs/planning/GAME-TOURS-PLAN-2026-12-15.md`)**: the pointing overlay (`CoachMarks`) inside each mini-game and the first festival round, over the live board, AFTER the how-to card (the card stays: CLAUDE.md section 10). `game/poster/tourData.ts` holds the nine tours (1 to 3 marks, labels 40 characters or fewer; a mark may light a `part` of a canvas, `partWide` in a wide window); `tourDue` reads what the game already saves (the poster's rule), the festival tour until any festival was entered; `tourBus.ts` shows one at most once per game per visit (session memory, no save field) and holds the game through `PauseManager` (only a pause it took is lifted); `TourHost` is mounted once in App after `PosterHost`; a game adds `useGameTour(id, ready, due)`, with `ready` true once its how-to card and any Start card are gone. `FestivalGame` keeps its own Paused card away while a tour is up (`useTourOpen`). No new assets: arrows and rings are drawn in code. Guards: `game-tour-qa` T1-T7, `tools/e2e/gametours.mjs` G1-G7 (it needs `launch({ coach: true })`, since the harness taps coach overlays itself).
- **Unload the Van: two clears a level (developer 2026-12-15)**: `business/vanClears.ts` (`VAN_MAX_CLEARS = 2`, `vanClearsOf`, `vanLevelFinished`, `withVanClear`), stored in `business.vanClears` (optional, level as text -> clears; no money). `App.freePlayWon(game, stars, msLeft, level)` adds the clear for `kitchen-dispatch` only; `KitchenDispatchGame` passes `levelRef.current` with its win and reads `vanClearsOf(save, playLevel)`: `blocked = finished && phase === "play"` holds the clock behind the `kd-level-finished` card (Choose a level / Leave the van); the win card's `kd-finished` note, no `kd-next`, `kd-restart` hidden once finished; picker tiles say "Finished" and tag "Done ✓". Guards: `van-clears-qa`, `tools/e2e/vanclears.mjs`.
- **Reputation bar (developer 2026-12-16)**: `restaurant/reputationBar.ts` `reputationBar(cityRanking)` -> `{state, fraction, have, goal, toGo, nextName, label, chip, chipShort, line}`; `goal` = `next.reputation + 1` (the only thing that raises the rank), `close` when `toGo <= max(10, 10 % of the gap)`, `campaign` (the best rival, levels unfinished, points enough: full gold bar, no chip, "Finish all 91 levels to take #1"), `top` (#1). `common/ReputationBar.tsx` draws it on the Kitchen card (`CityRankBadge`, `kitchen-rank`) and the Progress hero (`CityRankHero`); test ids `reputation-bar` (`data-state`, `data-have`, `data-goal`), `reputation-label`, `rank-up-chip` / `rank-up-chip-short`, `kitchen-rank-info`, `kitchen-rank-line`. Under 700 px of height the Kitchen card is the short form and its (i) column is hidden. Guards: `reputation-bar-qa`, `tools/e2e/reputationbar.mjs`. Look: `kc-rank-plate`, `PlateHeading`, `RivalPill` (`common/ReputationBar.tsx`); see HANDOFF.
- The Quick Cut streak poster was built and then removed with Quick Cut (2026-12-18).

## Up next, previews and the poster after a service (developer 2026-12-18; BUILT; plan `docs/planning/POSTERS-NEXT-UP-PLAN-2026-12-18.md`)

No separate poster section: the Mini-games sheet is the events hub. `game/poster/upNext.ts` is pure (reads the save, writes nothing, no clock): `upNext(save, level)` lists at most `UP_NEXT_MAX` (2) items for the strip (`UpNextStrip` in `MiniGamesSheet.tsx`, `data-testid="upnext-strip"`, rows `upnext-<key>`, bar `data-lit`): required games that can be played now come first ("Play before this service" / "Play before the next service", from `pendingRequiredPlays(save, level + 1)` and an open `miniGameViews` entry), then locked games and festivals by services left (`servicesLeft`, `opensInText`) with a bar of the services played since the last opening (1 to 6 segments; a later festival's bar is its 5-service wait, or "Win <festival> first" once the festival before it has been started). A tap on a required row plays it as its tile does; a tap on a locked row, a locked tile or the locked Festival card opens a PREVIEW poster (`previewMiniGame`, `previewFestival`: id `preview-<poster id>`, placement `preview`, kicker "Coming soon", gold "Soon" tag, first fact = the wait with its bar, `PosterData.soon` = the plain line drawn where the button would be; the X and Esc close it; offered with kind `peek`, which the gate allows on every tap). `nextUpPoster(save, level)` feeds the Kitchen's existing pushed-poster slot (App `unlockData`, before `unlockPoster`): id `next-<poster id>`, placement `next-up`; (1) a required game before this service: kicker "Before your next service", tag "Must play", button "Play now" to `PosterData.target` (the game's screen or "festival"); (2) a game whose first level is this one and never played: "Now open"; (3) the next festival for the couple of services after its wait ended; else none; never for Level 1. No level numbers anywhere (service-loop-qa U1). Guards: `poster-upnext-qa`, `tools/e2e/upnext.mjs`.

## Loading and warming (developer 2026-12-17, load audit)

Players on a phone line saw pictures pop in after a screen opened (Dessert Run held its screen 760 ms, Kitchen Dispatch 1 s, the festival played on a bare stage for seconds). The fix is to ask
for a screen's files before the screen: **never at boot** (the loading screen stays as light as before), **only when the player shows intent or the app is idle**.

- **Audit:** `tools/e2e/loadaudit.mjs [--only=<route>]` (6 Mbps / 60 ms, empty cache, `KC_AUDIT_MBPS`, `KC_AUDIT_RTT`, `KC_AUDIT_DWELL`): per tap it prints files, KB, tail, late files, ScreenReveal hold, and writes
  `tools/e2e/out/loadaudit-<route>.json`. `scripts/make-warm-manifest.py` builds `src/game/warmManifest.ts` (COMMON_ART, MAP_ART, GAME_ART) from it; re-run both when a screen's art changes. `warm-manifest-qa` keeps every path real.
- **When each is fetched:** a mini-game's board on its card's tap (`warmGameArt`, MiniGamesSheet), quietly for the first two new games when the sheet opens; the common icons, the Restaurant map's people and dish plates, the upgraded stockroom banners and the
  Restaurant screens' code when the app is idle (`whenIdle` in App, `preloadArt.ts`, `restaurantChunk.ts`); a festival's art when the list opens, again on Play (`festivalPreload.ts`; its Start card shows "Loading... N%" and begins the round the moment the art is here, 20 s at most);
  Quick Cut's painted pot when its screen opens or beside the new player's taster code (`warmPotArt`), only the backdrop the window needs. All of it goes through `warmPictures` (low priority, decoded) unless a tap asked for it; `window.__kcNoWarm` switches it off for browser tests.
- Presentation only: nothing here touches the save, the wallet, the ledger or the platform.

**Second pass, whole game (developer 2026-12-17):** routes `boot-new`, `boot-returning`, `hub`, `market`, `map`, `level1` in `tools/e2e/loadaudit.mjs`. The loading screen's four pictures are `loading="lazy"` (only the visible layout fetches); `warmBootFonts()` starts the fonts with the code; `ZONE_ART` (generated) + the player's Cleaning rooms (`cleanlinessRoomImageUrl` per area, in `sectionPictures`) + every ingredient picture are fetched when idle; a player with no level finished gets all background warming 15 s later (`App.tsx`, `preloadPeopleSheets(15000)`); sound effects are warmed at LOW fetch priority; `navigator.connection.saveData` turns the low-priority picture warming off. Limits: `warm-manifest-qa` E (idle lists < 1800 KB together).

**Rewarded "keep going" and helpers, batch 1 (developer 2026-12-17):** `ads/gameAds.ts` gains `fridge_sort_time`, `stockroom_time`, `inspection_time` (cap 3 a day each, `SORT_EXTRA_SECONDS` = 15) shown by `kc/ads/TimeUpCard.tsx` when a timed sort game's clock reaches zero (a real, not-first round, once a round; "See my result" always there; the ad gives time only). The festival "try again with help" (`festival_boost`) is every festival's (`festivalLosses(save, eventId)`), the PASS only the required festival's. Plan and the proposed next batch: `docs/planning/GAME-ADS-AND-HELPERS-PLAN-2026-12-17.md`. Guards: `early-engagement-qa` E1b / E1c, `tools/e2e/sortads.mjs`.

**Rewarded helpers, batch 2 (developer 2026-12-17):** `ads/gameAds.ts` gains `festival_helper` (3 a day; the stage start card, `FestivalGame` `onHelp` / `helped`), `dessert_run_help` (3; `dessertRun.ts` `canSendWaitersBack` / `sendWaitersBack`, the jam overlay), `cut_guide` (3; the Knife Report's `extra` slot, `Preparation` `restartRun`, `GameBridge.setCoach`, `CMD.SET_COACH`) and `floor_polish` (2; `secondFloor.ts` `freePolish`, applied through `withPassedByAd(save, spot, stage, target)`, the button in `SecondFloorView`). `GameAdsApi.watch(spot, stage?, target?)`. None gives money, stars or score; none on a required first play. Guards: `game-ads-batch2-qa`, `dessert-run-qa` D4b, `tools/e2e/helperads.mjs`.

## The result card (developer 2026-12-19)

One card ends every mini-game round and festival stage (`components/kc/common/ResultCard.tsx`, `resultCard.css`, all classes `rc-`). A game gives it words, numbers, buttons and its own test ids; the card only dresses them. Props: `testId` (the veil's), `data` (extra `data-*`), `tone` ("win" / "fail": green or orange ribbon), `emblem` (poster medallion name), `hero` (`picture` / `paige` pose / none), `title`, `sub` (the pill), `stars` (0-3, or null for none), `stats` (icon + text, or label + text; the bar's id is `statsTestId`), `reward` (+ `rewardTestId`), `notes` (each behind an ⓘ), `extra` (the rewarded-ad buttons and small pictures), `primary` (green), `actions` (full-width cream), `row` (two small cream buttons). It sits in a veil over the game's stage, always fitted whole (`FitInBox`; the picture is dropped when the card must shrink a lot), laid out in two columns from aspect 1.3. Copy rules still apply: no level number in new text (the van's own "Level N" pill is the exception it always had), a dare never says "plate", longer text goes behind an ⓘ. Guard: `scripts/result-card-qa.mts` (A the card's rules, B every game uses it and keeps its test ids, C no game draws its own, D the medallions exist). A new mini-game ends its round with this card.

## Player hooks, release H1: the opening challenge (developer 2026-12-19)

Plan and research: `docs/planning/PLAYER-HOOKS-EGO-PLAN-2026-12-19.md` (H2 and H3 are not built). Two lines of copy over data the game already has, in `restaurant/openingHook.ts` (pure: no save field, money, clock or random):

- **`openingBet(save)`**: a brand-new restaurant meets the chef of the next rival to pass (`cityRanking(save).next`, so Corner Toast Co.'s Chef Bea). `components/kc/OpeningBetBanner.tsx` shows the picked name ("<Name> opens today."), the one fixed ask "Can you put it on the map?" and the rival's own `dare` line over Level 1's first order for 5.5 s (`OPENING_BET_MS`). z-[66] (above the service floor, `z-[65]`); the wrapper takes no taps, the card is tap-to-close. Started by App's YouTube-opening effect only (`setOpeningBetOn(true)` after `onSelectLevel`), never on a replay, never on another build path.
- **`rivalTease(save, service)`**: on the Level Complete notes of services 1 to 7 (`RIVAL_TEASE_THROUGH = RANKING_NEWS_FROM_LEVEL - 1`), one line "Next to beat: Chef <first> of <restaurant>. “<dare>”" for the NEXT rival. No rank number (developer 2026-11-11: no "50 -> 48" at the first serve; the rank stays news from service 8).
- Copy rules: only the existing QA'd rival lines, services never a level number, no "plate", no percentage claim, no emoji, at most 100 characters per line. One wording, no variants, so a change in plays can be read against it (plan section 7).
- Guards: `scripts/opening-hook-qa.mts`; browser `tools/e2e/ytopening.mjs` checks 2b (the card is really visible and on top of the dining room, wrapper `pointer-events: none`) and 4c (the Level Complete line, caught by a page observer because the card is on screen only a few seconds).
- Measured (plan section 3): the service-2 "Stock the shelves" gate that bounced players in the old Playgama build is already avoided by the YouTube opening (`ytopening.mjs` 6d and 6e pass); no change made there.

## Interstitial pacing and the mini-games' ad break (developer 2026-12-19)

Plan and the rules read from YouTube's pages and the Mediacube blog: `docs/planning/INTERSTITIAL-ADS-PLAN-2026-12-19.md`. Built: releases A0 to A2.

- **`ads/adPacing.ts`** (pure rule, one clock read `adNow()`, in-memory state only): `AD_PACING` = 5 finished services, a 4-minute-old session, 4 minutes between interstitials, 3 minutes of quiet after a rewarded ad, 3 a session; never after a loss. `interstitialPolicy.ts` keeps its old checks (a transition is handled once, no other ad, an ads API) and then asks the pacing. App feeds the finished-service count (`setAdServicesDone`, from the save it holds at each break and from an effect); `PlayablesSDK.requestRewardedAd` notes the end of a watched rewarded ad (`noteRewardedAdEnded`).
- **The three old breaks stay** (a finished level, leaving a finished session, a closed business day), now paced. A level that also closes the day asks once.
- **The mini-games (`ads/adBreaks.ts`):** `ResultCard` takes `adGame` and marks buttons `leaves: true`. Only a leave after a WIN runs `requestGameLeaveBreak`. Carried by Unload the Van (not its required first win), Dessert Run (not while its first plate is required) and a finished festival that is not the required first one. Never a retry, never "Next dispatch / Next dessert / Next rival", never the delivery routine's small games (Fridge Sort, Stock the shelves, Check the delivery, Sauce Station, Fridge Check, Car Park): the service's end carries the one break.
- **Why on this build only:** YouTube Monetization 2.2 (interstitials at natural transitions between two different screens, never between two screens of the same content, never during play), the SDK ("makes no guarantees about whether the ad was shown"), no stated frequency limit, Mediacube's "wait until level 4-5". The Playgama build keeps Playgama's rule (the Bridge spaces the ads).
- **Guards:** `scripts/ad-pacing-qa.mts`; `playables-ads-qa` E and E2 (RULE CHANGE notes); browser `tools/e2e/adbreak.mjs (the van) and ytopening 4d`.
- **Not built:** a per-day cap (needs a saved field, rule D7), a pre-ad label, anything on the routine games. Ad monetization is on for every Playable (developer 2026-12-19); tune the numbers from the portal's retention and session figures (YouTube gives monthly revenue per game, not daily).

## Rewarded ads in the mini-games and festivals: audit and the win-side offer (developer 2026-12-19)

Audit and decisions: `docs/planning/GAME-ADS-AUDIT-2026-12-19.md`. The loss side (festival helper / boost / pass, van time / pass, Car Park continue / pass, the three sort games' +15 s, Dessert Run help / pass, cut guide, free polish) was already complete. New: **`festival_double`** (`ads/gameAds.ts`, 3 a day): `FestivalDoubleOffer` on the festival win card, only when that round paid a prize (`reward.prize > 0`); `festivalDoubleAmount` (the stage's prize again, only for a paid and not yet doubled stage) and `withPassedByAd` (one `rewarded-ad` ledger entry, description `festivalDoubleId`). Placement `AD_PLACEMENT.festivalDouble`. Guard `scripts/festival-double-qa.mts`; `early-engagement-qa` E1 lists it app-only.

## Continue ads and festival power-up refills (developer 2026-12-20)

`ads/gameAds.ts` `keepGoingDue(fails, required = false)` is true after every failed try (a required game: from the second), replacing the Playgama-era "second, then every other" rule on this build. Dessert Run's jam offer is titled "continue"; the van counts every time-out (`timeoutsRef`); Car Park asks `isRequiredNow`. Festival: `festival_power` (6 a day), `addPowerCharge` (`festival/kitchen.ts`), `FestivalGame` `refillOpen` / `refill`: a used-up power button shows "Watch ad" and a play badge, one refill per power a round, reset at each start, not coached, not the required festival's first try. Table in `docs/planning/GAME-ADS-AUDIT-2026-12-19.md` section 5. Guards `continue-ads-qa`, `tools/e2e/continueads.mjs`.

## Van levels all open, poster previews, paring knife, board slab (developer 2026-12-21)

- **Unload the Van: no level is locked** (RULE CHANGE, "dont lock the levels of unload the van, let the players play from level 13 to level 91 in service 13 itself"): every van level 13 to 91 is open the day the van opens (`KitchenDispatchGame.tsx`, the old `openUpTo = max(level, 13)` is gone; section 1512 above is superseded). The level sheet says "Every level is open", tags the player's own level "Your level" (was "Newest"), and a level cleared twice says "Choose a level you have not finished yet." There is no "more levels open" note and no lock text. Ads on the van are unchanged: an interstitial only on a won card's "All levels" / "Leave" (`ads/adBreaks.ts`, A1), "+45 seconds" after a time-out on any van (not the required first play), "finish the van" only after two failed tries of the required one. Tests: `van-clears-qa` V4, `crate-dispatch-qa`, `result-card-qa`, `tools/e2e/vanclears.mjs`, `kitchendispatch.mjs` K13 / K17.
- **Poster previews** (`game/poster/upNext.ts`, `Poster.tsx`, `poster.css`): a locked festival or mini-game card shows a flat dark plaque with a lock and "Unlocks in N services" (or "Unlocks 5 services after you win it" while the festival before it is not won); it is never a button. An open one has the green "Play now" button (was "Let's go!" / "Let's play!").
- **Paring knife enlarged** (`knives/knifeDefinitions.ts`: 142 / 33 / 98 of 540, was 104 / 22 / 80): it was drawn at 60 % of the chef's length. New `scripts/knife-size-qa.mts` holds every knife to 75 to 125 % of the chef's length, 60 % to 2.1x its blade height, a handle of 0.4 to 0.8 of the blade and at least 11 px seen from above.
- **Board slab** (`scripts/make-board-slab-fix.py`, `check-board-slab.py`, `board-art-qa` D1): the painted boards' front slab was a flat plate 33 px wider than the face's rounded lower corners with square ends. It is rebuilt as the face outline swept down by the slab's thickness (29 rows), the wedge beside the corners filled with the wall's own colour, for all eight boards and their 512 versions, from `Boards Assets/*.png` (not committed). `tools/e2e/boardedge.mjs [board] [knife] [wide|portrait]` takes the close-ups.

## Signature glow: one colour of light per board and knife, premium by price (developer 2026-12-21)

- RULE CHANGE (developer 2026-12-21, after the first particle version, "these effects are too much ... I just meant the glowing yellow lights on the cutting board, with unique colors"): the particle effects (chips, leaves, bubbles, rings) were REMOVED. What remains is the cutting stage's own glowing edge (`cutStage.ts`), now in the equipped BOARD's colour instead of the food's.
- Data `game/config/signatureFx.ts`: `BOARD_GLOWS` (edge `glow`, line `core`, board tint `shade`, second line `accent`), `KNIFE_GLOWS` (`mote`, `accent`), `signatureTier(price)`, `PREMIUM`. Plan and colour table: `docs/planning/SIGNATURE-EFFECTS-PLAN-2026-12-21.md`.
- Board colours: Walnut Amber Gold (the stage's old gold), Maple Red, Herb Fresh Green, Marble Pearl Silver, Dark Oak Deep Amethyst, Copper Deep Emerald, Butcher's Block Garnet, Seafood Slate Deep Sapphire (RULE: the premium boards, tier 2 and 3, are DEEP jewel colours with an antique-gold second line and gold glints; developer 2026-12-21, "for the premium ones use premium dark colours"). The leaf sprigs follow the board's light (painted in its accent and glow colours).
- Knife colours (the two sweeping swirls round the food, pale accent to deep mote, the light motes drifting over the board, and a tier 2 or 3 knife's afterimage): Chef's Warm White, Santoku Sky Blue, Nakiri Jade, Paring Rose, Bread Deep Amber, Cleaver Deep Ember, Damascus Deep Indigo Steel, Obsidian Plum and Garnet (the premium knives are deep too).
- Premium follows the price (cents): tier 1 under $800, tier 2 from $800, tier 3 from $1,800. A tier 2 board adds a fine second line inside the edge and one slow glint gliding round it; tier 3 two glints. A tier 2 knife's motes are two-toned; tier 3 larger and slower.
- Still the cut-feel ladder's tiers (x4 / x7 / x10 clean cuts, `ESCALATION_AT`); off at the calm feel level and under Reduced motion. Looks only: no save, money, grade or stat. No four-pointed stars.
- Lab: `?stageTier=0..3` (`feelLab.ts` `feelStageTier`) holds the stage at a tier so the light can be seen without ten clean cuts; looks only, null in normal play. Guard `scripts/signature-fx-qa.mts`; pictures `tools/e2e/signaturefx.mjs` (-> `out/sigfx-<board|knife>-<id>-{1,2,3}.png`).

## Income card: the ad-bonus sheet like the Second Floor Income mock-up (developer 2026-12-21)

`components/kc/ads/AdBonusSheet.tsx` is the one sheet of every ad bonus; it is dressed as a gold-framed cream card (`adBonusSheet.css`, every class `ab-`): a picture over a green ribbon, the red round close button (`public/poster/close.webp`), the amount in a gold pill, a green main button, a gold ad button (still `📺 Watch ...`, still `data-ad-rep`), a cream Later / No thanks. The welcome-back card is the mock-up itself: ribbon "Second Floor Income" (when the floor holds money), the moon, "Welcome back!", the free total (floor + tables; the ad's extra only on its own button), coins on the left and the money sack on the right (`incomeArt.ts`: painted pieces in `public/business/incomecard/` listed in `INCOME_ART_FILES`, small icons from `public/icons` until then). It sits in `FitInBox`, closes with Esc through `useEscapeClose` and with the X, neither while an ad is on screen. Presentation only. Plan and the Codex prompt for the three painted pieces: `docs/planning/INCOME-CARD-PLAN-2026-12-21.md`. Guards: `income-card-qa`, `tools/e2e/incomecard.mjs`, `welcomeback.mjs`, `adbonuses.mjs`.

**The Daily Gift card and the Added card** (developer 2026-12-29, two mock-ups in `art-source/gift-cards/`, "design these two cards exactly like this"): the same sheet puts its words, buttons and test ids into `GiftCard.tsx` (`giftCard.css`, every class `gf-`) for the daily gift and for every "Added" card; the other offers keep the income card. The 13 painted pieces `public/toon/gift-*.webp` are cut out of the mock-ups by `scripts/make-gift-card-art.py`, with the words painted out of the ribbon. `giftCardArt.ts` lists what each card draws: App fetches it as soon as a gift is due and the card shows once everything is in (900 ms at most). In a wide window the gift has its money on the left and its buttons on the right, and leaves in place of the red cloths. The streak panel has a third part only on a day with a reward. The four-pointed lights round the present are the mock-up's own; they stand still. A new piece goes in `PIECES`. Guards: `income-card-qa` D, `tools/e2e/giftcards.mjs`.

## The new stations (developer 2027-01-01, "add much better real world recipes with cooking or any other interesting kind of activity ... or add any new kind of equipment")

Ninety-three real dishes took the place of the weak cut-and-serve ones (45 of `docs/planning/BETTER-DISHES-PLAN-2027-01-01.md`, 48 of `NO-REPEATED-DISHES-PLAN-2027-01-01.md`). Twenty-two are cooked
at the stove (the fryer is a new cookware there, `wares: ["fryer"]`; six are pot dishes); seventy-one are made at other stations of the same kitchen.

- **Rules** `game/cooking/stationLine.ts` (pure, no money, save, stock or dice); **dishes** `stationDishes.ts` and `stationDishesMore.ts` (a list of moves: `add`, `work`, `heat`, `flame`, `out`; the helpers in `stationMoves.ts`); **drawing**
  `kc/cooking/stationDraw.ts` + `stationArt.ts` (stages of each picture); **screen** `StationGame.tsx`, opened by `CookStep` when `cookRecipe` is null and `stationDish` is not.
- **Equipment and where it first comes** (`equipment.ts`): pizza oven 4, fryer 8, kitchen torch 16, charcoal skewers 17, iron hotpot 22, mortar 41, blender 42, steamer 50, baking paper 59, hot stone bowl 78, bamboo mat 79, paella pan 87, copper pot with its sealed lid 88 (the fajitas' hot iron plate, 41, is no new move). The
  painted hand shows the moves there once more (`bringsEquipment`), nowhere else after Level 2.
- **Folding and rolling** (calzone, wellington, croûte, parcel, samosa, empanada, spring roll, dumpling, enchilada, sushi, kimbap): a body whose picture changes with the work (`from`/`to` its stages, `CHANGES_SHAPE`);
  one is made by hand on the board, the whole tray of them goes into the oil, the steamer or the dish. What waits meanwhile lies in a little tray beside the station (`leave`, `bring`).
- **Baked whole, sliced after** (`carve`, `bakedWhole`): the Beef Wellington and the Salmon en Croûte are not finished at the station: the bell calls them to the cutting board, where the baked whole is
  sliced (`events.ts` `cooked: "wellington" | "croute"`, pictures `public/board/cooked-*.webp`), and the one button comes after.
- **On the plate**: rice, noodles, an open roll or tortillas lie under what is tipped on them (`plate.under`), cabbage under the fish that comes after it, a sizzling plate, stone bowl or hotpot is served whole.
- **Everything stands where it would stand** (developer 2027-01-01: "the pan is not properly kept on the flames ... oil is not properly spread ... the pizza is not properly placed inside the oven"): each piece of equipment has its rim (`mouth`), its heap (`bed`) and its flat bottom (`floor`) measured on its picture (`SHAPE` in `stationDraw.ts`). Oil and butter run over the whole flat bottom; what fills a pan or a bowl reaches from wall to wall at its own height (`FILLS`, `bodyBox().flat`). Each thing throws its own shadow (`castShadow`, the picture itself, soft), not an oval under it. The stone bowl is heated on the flame, without its wooden board; the bamboo steamer sits down IN the wok over simmering water, its foot behind the wok's front wall; skewers lie across the bars of the kitchen's own charcoal grill, one behind the other; a tarte tatin is made in one iron pan from the caramel to the oven (`ironpan`); what stands in an oven stands on a line on its floor (`ROOM.foot`), and a pizza is flatter there than on the peel. Upright, what was made before waits on the worktop beside the plate, never over the hob. Art (`make-new-dishes-art.py`, "everything lies as the camera sees it"): what was painted from straight above is laid flat (`lay_flat`), the food of four turned baking dishes and of the quiche is set into the straight dish it was filled in (`into`), the peel lies with its handle to the right. Guard `station-cook-qa` P3-P8. A shadow is as flat as its thing is drawn, and grains still falling when a dish is carried off do not fall in front of it at the next place. `?cook=camp-<dish>` opens any cooked dish. Five pictures still to come from Codex: `docs/planning/VISUAL-FIX-CODEX-PROMPTS-2027-01-01.md`. Sources: bamboo steamer in a wok [Williams-Sonoma](https://www.williams-sonoma.com/recipe/tip/healthful-cooking-in-a-bamboo-steamer.html); stone bowl on the stove, oil over its bottom [Kimchimari](https://kimchimari.com/dolsot-bibimbap-stone-pot-rice/); nigiri about 15 g of rice under a longer slice [Sushi University](https://sushiuniversity.jp/sushiblog/?p=7447); flame under the whole flat pan, rice spread evenly [Saveur](https://www.saveur.com/article/Techniques/The-Principles-of-Paella). In the oven the salt and the herbs lie only on the food (`grainsOn`); in a wide window a waiting tray stands on the worktop left of the hob, never on a burner; lids and the clock stay under the instruction strip (`handiLid`, `dialOver`; P9-P11).
- **Stars** as at the stove: each side on the heat lifted in time; burnt food only costs time and a star. Nothing raw can be taken off. By hand, with two taps, or with a key. The torch never reaches less than a fingertip (`flameReach`): on a low window the salmon is 40 px high. A place is golden after 0.62 s under it and too dark only after 3 s (`FLAME.DARK_MS`), so a hand that goes on to the next pale place never darkens it (`station-cook-qa` G3c). The equipment is cut whole from its sheet (`whole()` in `make-new-dishes-art.py`): some of it was painted a little over the grid's line, and a cut on the line took off a handle or a foot. Ten steps and more: the strip's dots are narrower on a wide window, so the words keep two lines. **Fridge:** more different foods lie on the shelf, so a player who also stocks up for every optional guest is asked for the Professional fridge at service 53 ($4,800; about $143,000 in the till); the own orders of any one service need at most 36 units (`restaurant-final-economy-qa` V3).
- **The wider rule of the fryer**: fried food is salted on the plate, never in the oil (`dishPantry.ts`).
- **Sizes** (`placeOf`): on every window the mouth of each piece is at least 88 px (the blender's jug 56), under the strip, and a steamer or a paella pan stands over its flame; in a low
  window the steamer and its wok get smaller together and the dial goes beside it. `station-cook-qa` P. A whole fillet lies on top of the greens it was cooked with (`drawPlate`).
- **Pictures**: Codex batches 1 to 4 in `New Dishes Assets/`, cut by `scripts/make-new-dishes-art.py`, then always `make-new-dishes-extra.py` (also makes the breaded cutlet, the scrambled egg,
  the mash, the pie dish, the green and the carrot soup and the slices of the two pastries out of painted ones) and `fix-new-plates.py` (wipes what does not belong inside a plate).
- **Real recipes looked up** (2027-01-01): tarte tatin (pbs.org, americastestkitchen.com), tam taeng (thaifoodparadise.com), dolsot bibimbap (kimchimari.com), okonomiyaki and nigiri (recipetineats
  Japan), paella (spanishsabores.com), anticuchos (barbecuebible.com), souffle (kingarthurbaking.com), steamed salmon (madewithlau.com), tikka (saveur.com), onion bhaji (vegrecipesofindia.com),
  shakshuka (pbs.org, food-guide.canada.ca), watermelon and kiwi agua fresca (cherryonmysundae.com), pineapple fried rice (hungryinthailand.com; egg is optional there), souvlaki
  (americastestkitchen.com), salmon florentine (averiecooks.com), mango sticky rice (omnivorescookbook.com). The flame on the pavlova's peaks is the game's own touch: no pavlova recipe has it.
  The 48 of batches 3 and 4: calzone, naan, yakisoba, oyakodon (kingarthurbaking.com, indianhealthyrecipes.com, justonecookbook.com), parmigiana (thepetitecook.com), sukiyaki (japan.recipetineats.com),
  wellington, lomo saltado, stroganoff, bánh mì, baja tacos (foodnetwork.com), samosa, falafel, spanakopita, green curry, spring rolls (recipetineats.com), pad thai and fish cakes (hot-thai-kitchen.com), biryani and
  pot-au-feu (sbs.com.au), tteokbokki, kimchi stew and fried chicken (maangchi.com), enchiladas (rickbayless.com), empanadas and arepas (laylita.com), satay (onceuponachef.com), japchae (kimchimari.com), pot pie
  (natashaskitchen.com), papillote (jessicagavin.com), ramen (justonecookbook.com), dumplings (thewoksoflife.com). Checked after they were built: massaman (recipetineats.com),
  Crécy (pardonyourfrench.com; the old French soup is thickened with rice, the potato is its home variant), Japanese curry and katsu (justonecookbook.com; the game leaves out the flour before the egg, there is no
  flour picture), onigiri (japan.recipetineats.com), crêpes (jessicagavin.com), quiche (americastestkitchen.com), fajitas (onceuponachef.com), sweet and sour (takestwoeggs.com), tom kha (eatingthaifood.com; the game
  has ginger, not galangal), sushi (greatbritishchefs.com), chili (recipetineats.com; cubes of beef are the Texas way), croûte (deliciousmagazine.co.uk), cheesesteak (natashaskitchen.com).
- **Guards**: `station-cook-qa`, `cook-line-qa`, browser `tools/e2e/stations.mjs` (`KC_DISHES=camp-...`, `KC_HOW=hand|taps|keys`, `KC_SHOTS=1`, `KC_LOST=1`: every picture fails once, as on a weak connection, and is asked for again, `stoveDraw.ts` `PICTURE_TRIES`) and `tools/e2e/bakedwhole.mjs` (a whole service with the two pastries that are sliced on the board).

### No dish twice, guests and names

- **Campaign** (`levels/campaignPlan.ts`, note "Better dishes"): no dish more than twice, none twice in Levels 1 to 30, no two in one service that look alike. Six dishes come back, at least five services
  later. Guard `dish-repeat-qa`, which also keeps one meat from being raw in one dish and cooked whole in another of a table that shares its cuts.
- **Guests** (`restaurant/guestVariety.ts`): a menu guest or walk-in never orders the service's own dish or one that looks like it (`looksAlike`, `SAME_TO_THE_EYE`), none twice in a service, none
  again in the next three services; the least ordered dish comes first. The forecast uses the same list. RULE CHANGE: a popular dish no longer comes more often because of its popularity.
- **Names** (`recipes/dishNames.ts`): a dish is called what it is ("Carottes Rapees"), never after a cutting exercise. Recipe ids never change.
- **How a dish is served** is still read from its words (`restaurant/dishService.ts`: bowls, pots, takeaway boxes, grease). A renamed dish keeps its old words for that (`kitchenName`,
  `kitchenNameOf`), and the 93 new dishes say it themselves (`COOKED_ON`); a new dish needs its line there when its cuts do not tell (fryer, oven, pan).
- **Menu**: fifteen guests' menu dishes became real cooked ones with new ids (`businessDishCatalog.ts`), and every ingredient is still on a menu. An old save's removed id is ignored.
- **Economy**: the campaign baseline was re-recorded once (CLAUDE.md section 7).

## The stove: real cooking (developer 2026-12-24; plan `docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md`, steps 1-5)

Every dish of the game is cooked or plated by the player after the last cut, where the films were. It never changes the knife grade, the pay or the stock, and a dish is always finished.

- **In a level** (`Preparation.tsx`, `cooking` = off / ready / baking / cooking): a bread dish bakes in `OvenStep` first, then `CookStep.tsx` opens the stove; then the Knife Report, with a "Cooking" stars chip only when something was cooked (a cold plate has none). The door clock waits (`onOtherWork`). "Prepare Again" cuts AND cooks the plate again (oven and stove), with new cooking stars (RULE CHANGE, developer 2026-12-27; until then it was cut only). A level finished before has a Skip button. Dishes made by the Prep Cook or auto service open no stove. The stars are not saved (plan step 6).
- **Recipes** `game/cooking/cookRecipes.ts`: one `METHODS` table (grill, pan, wok, pot, boil, fry, oven, toast; the rest is cold) and one build rule a method turn a campaign recipe's cut ingredients into at most 8 steps (`cookRecipe(id)`, memoised). A new dish needs a method there and its foods in `COOK_FOODS` / `FOODS`; `cook-line-qa` R fails until its pictures exist.
- **The real pantry** (developer 2026-12-28; audit `docs/planning/REAL-DISHES-AUDIT-2026-12-28.md`): `game/cooking/dishPantry.ts` has one line for each of the 222 dishes: the real dish it is (shown when it is served; `~` = the kitchen's own) and the free basics of each pan, "before the food | while it cooks | when everything is in", then `plate:`. `cookRecipes.ts` `build` puts them between what is cut; `BASICS` (`cookLine.ts`) holds their names and guide lines, `BASIC_LOOK` (`stoveDraw.ts`) how they pour or sprinkle and what stays to be seen. 33 basics, never bought, no price or stock; none has a Market ingredient's name. At most 8 steps. Pictures `public/cook/basic-*.webp` from `scripts/make-cook-pantry.py`, cut from Codex's `Cook Assets/painted/pantry-1..3.png` (`PANTRY-CODEX-PROMPTS-2026-12-28.md`). Onion fried in batter has its own picture (`onion-battered`, `battered-sheet.png`): it lies plain in its tray until the batter is on it (`trayPictureOf`, F2b). Guards `cook-line-qa` T1-T8. With whole fillets and in a persillade, garlic goes in late (`GARLIC_LATE`).
- **Liquids** (developer 2026-12-27, "fix the oil, water and everything in the pot properly"; `components/kc/cooking/stoveLiquid.ts`, looks only): a pot's liquid is the pot's own round lower down (`surfaceOf`), clipped by the mouth, so it touches the wall and the front rim hides its near edge (before, a smaller oval floated in the middle). Cold liquid is calm; the painted boil and the bubbles come in with the heat. Food floats in it (`afloat`, `sink`). What is poured into a pan, wok or oven tray is a film on the bottom (`floor` in `stoveLayout.ts`, `FILMS`, `filmOf`: oil, melted butter, soy … run together); cream, coconut milk and yogurt swirl into a sauce (`drawSwirl`), and a cream soup is stock until its cream goes in. A new poured basic needs a line in `FILMS` (`cook-line-qa` L).
- **Meat cut before or after the stove** (developer 2026-12-25: "if real world recipe have cut meat before cooking then use that ... if uncut meat use that and after cooking only cut it"): `carvedMeats(id)` in `cookRecipes.ts` = the chicken, steak or salmon of every `grill` dish and of every `pan` dish except `PIECES_IN_THE_PAN`. For those `carveSteps` puts the meat's cutting steps last and `Preparation.tsx` marks them `cooked`; `PreparationScene` stops before the first of them (`waitForStove`, `STOVE_WAIT`), the stove opens, and `bridge.meatCooked` goes on with the meat painted cooked (`textures/cookedMeat.ts`: crust, grill marks, cooked inside). The stove is not cutting time (the plate's clock stops), the grade is the same blend of the same cuts, and "Prepare Again" opens the stove again before the meat is cut (developer 2026-12-27). A dish that is only cooked meat opens the stove before its first cut. Every other meat dish shows strips (`-strip`: sliced or julienned) or cubes (`-cube`: diced) at the stove, `sashimi` / `sashimi-cube` when raw. Methods changed to fit: thin-sliced Korean steak and chicken, Steak & Spinach, Garlic Steak Cup and Chicken & Carrot are stir-fried; Chicken, Cabbage & Carrot is grilled; Salmon & Mango is pan-fried with fresh mango.
- **Rules** `game/cooking/cookLine.ts` (pure: `act` / `tick` / `guideOf` / `resultOf`). Food goes raw -> golden -> over -> burnt. Grill pieces are flipped once and taken off; a pan or wok needs oil, warms for `HOT_MS`, and food left untossed for `STICK_MS` sticks. Water, stock and frying oil fill the pot; a sauce simmers `SIMMER_MS`. While everything is golden but a basic is still missing the flame is low (`LOW_RATE`). Toast is laid first (`base`), a cold plate is dressed last. Raw food cools the pan: what is golden browns at `COOL_RATE` until everything is cooked. Burnt food is binned and its tray refills (time only). Three stars = golden 0.93 or more, nothing burnt, stuck at most once.
- **Screen** `components/kc/cooking/`: `CookGame.tsx` (buttons, sounds, clock; stops with `PauseManager`; shown once its pictures are in), `stoveLayout.ts` (where everything stands, upright / small / landscape), `stoveDraw.ts` (the canvas), `CookStep.tsx` (in a level), `CookScreen.tsx` (the try-out, `?cook=1..17`), `cook.css` (`ck-`).
- **The numbered steps** (developer 2026-12-28, two mock-ups): the strip on top is the main guide, the recipe card is optional. Why: in the CHI 2012 study of 45,000 players (Andersen et al.) help given at the moment it is needed beat an up-front manual in the complex game (40 % more levels, 16 % more play time) and changed nothing in the simple ones, while a help button alone did harm in one game; so the card never opens by itself. `game/cooking/cookSteps.ts` (pure): `recipeSteps` lets a perfect cook follow `guideOf` once and writes down what they do (each thing on the counter, one step for each pan, the bell), so list, count and guide cannot disagree; `stepNow` never moves for a flip, a stir or a wait. `stepPic.ts` + `StepPicture.tsx` build each picture from the kitchen's own cookware and the step's own food, `RecipeCard.tsx` is the card (the clock stops while it is open). Guards `cook-line-qa` Y1-Y3, `tools/e2e/cooksteps.mjs`.
- **Six painted kitchens** (RULE CHANGE, developer 2026-12-26: "should match the kitchen and restaurant current assets according to the six kitchens", "not too much cartoonish"; plan `PAINTED-COOKING-PLAN-2026-12-26.md`; replaces the drawn cartoon ones of 2026-12-24): the player cooks in the restaurant's own kitchen, `kitchenOf(kitchenSkin)` = 1-6. Looks only: no rule, time or pay reads it. Each is one painted room, `k<n>-wide` (2200 x 1188) and `k<n>-tall` (1080 x 2340), with an empty hob and counter. All twelve have the same lines (`LINES` in the script = `STATION` in `stoveLayout.ts`: the hob's far edge, near edge, the counter); `drawRoom` stretches the four bands between the lines of the window, the wall never, so every window is filled. On it stand the kitchen's own `burner`, `grill`, `pot`, `pan`, `wok`, `tray`, `bell` and `cloth` (same box in every kitchen, so `ART` has one opening for all six). At most one spare burner a side in kitchens 1-3 and two in 4-6. Only the player's kitchen, in the shape of the window, is loaded. Preview: `?cook=3&kitchen=6`.
- **The hob stands on the worktop** (developer 2026-12-28, "the stove is not properly sitting on the table"): Codex' wide rooms showed it hanging in front of cupboard doors with a second counter before it. `on_the_table()` in `make-cook-kitchens.py` takes the cupboards away: the worktop of the upright picture (kitchen 5: its own green stone, `quilt()`) runs from the wall to the front, with the hob, its feet and its shadow on it. Every pan stands on its burner with the grate showing round the foot, the flame burns inside the grate, spare burners are never tiny, the cloth and the plate lie whole on the worktop, the bell beside the cloth (`cook-line-qa` N4, N5). A new wide room needs its hob measured in `HOB` and `NOSE`.
- **The worktop is a counter, not a floor** (developer 2026-12-30: "the wooden table or slab currently looks like wooden floor and everything is kept on the floor"): long planks from wall to wall with no edge read as floorboards. `make-cook-kitchens.py` now lays one slab of stone (`stone()`: the black marble's painted veins in four lighter colours, honey, warm grey, cream, pale; kitchen 5 green stone and 6 black marble as before) round everything that stands on it (`AROUND`, `restone()`), in the light the painted wood had, and ends it in a thick front edge with the kitchen's own green cabinets under it (`under_the_top()`). A fourth line, `front` (`LINES`, `STATION`, `layout.line.front`), is that edge; wide rooms are 2200 x 1188. Trays, bell, plate and cloth all stand behind it, the cabinets are never stretched, and a short window shows less of them. The oven step's counter (`oven.css` `.ov-counter`) uses the same rooms. Guards `cook-line-qa` N3, N4, N5.
- **The grill replaces the stove** (developer 2026-12-28, "when grill is needed remove the stove from the background and place the grill in place of the stove"): a dish with the `grill` (or the `oven`) is cooked in the same room without its hob (`k<n>-bare-wide`, `k<n>-bare-tall`, painted by `bare_wide()` / `bare_tall()`), the grill standing on the worktop (`onTable`, `standing()` in `stoveLayout.ts`). A dish that needs a pan too has a small one-burner hob of the same make beside it (`k<n>-solo`, `layout.solo`). Only the room a dish uses is loaded. Guards `cook-line-qa` N4, N6.
- **The dish that is made is the dish that is served** (same request): when everything is on the plate (`guideOf` points at the bell) `finishDish` turns it, in a breath of steam (none for a cold dish or under Reduced motion), into `public/cook/dish/<recipe id>.webp`: the served painting with its plate laid level and to one size (`DISH`), so it lies exactly on the empty plate. A dish whose meat is carved after the stove keeps its pieces and shows its painting after the last cut.
- **Food has the shape it was cut into:** a step's `look` (`CUT_LOOKS` in `cookRecipes.ts`: minced or smashed garlic, chopped onion, diced tomato ...) names its picture, `pictureOf(step)`. Looks only: names, times and stages stay the food's.
- **Art** -> `public/cook/`, any order: `make-cook-kitchens.py` (rooms, cookware, bottles, plate, liquids, flame), `make-cook-food-art.py` (every food in its cuts and stages, the heaps in the trays, steam, smoke), `make-cook-dishes.py` (the 221 finished dishes from the dish sheets). Sources, not committed: `Cook Assets/`, `Cook Assets/painted/`, `Dish Sheets Assets/`. Food is used as Codex painted it (no `toon()`), the dark outline of the sheets of 2026-12-24 is taken off. A new food needs a line in `FOODS` and the same cell in `HEAPS` (`stoveDraw.ts`). Prompts: `PAINTED-COOKING-CODEX-PROMPTS-2026-12-27.md`.
- **Guards** `tools/e2e/cookmeat.mjs` (real levels: whole, then cut; cut, then cooked), `cook-line-qa` (all 222 dishes: contents, pictures, no raw meat, meat M1-M5, always finishable, star bands for simulated newcomers, average and skilled players), `tools/e2e/cooklevel.mjs` (real levels), `tools/e2e/cookline.mjs` (the try-out, seven window sizes), `cookshots.mjs` (pictures only). Every browser test that plays a level cooks through `solver.mjs` `cookTap`.

### Every level played, and what it found (2027-01-02)

- **Test:** `tools/e2e/everylevel.mjs` plays real levels from "Open for service" to the Level Complete card (plan: `scripts/level-plan.mts`). It checks that every dish is cooked and served (E2), that
  no picture is missing (E3), that the level pays (E4) and that no note lies on a name, an instruction, a face or a button (E5). `KC_FAST=3` runs the page's clock three times faster.
- **The dining room's notes** ("1 plate ready", "3 waiting", a guest who left) are one stack, `floor-notes` in `Preparation.tsx`: at the stove on the left under the instruction card, while cutting on the
  right under the pause button, on a result card in the left corner. Under 380 px wide they are a picture, a number and a bar. They used to lie on each other, on the dish's name and on the pause button.
- **Guests' lines** come from `DISH_SAYS` (`recipes/dishNames.ts`) and speak of the real dish; level texts use no cutting-exercise words (`dish-repeat-qa` W1, W2).
- **A cut piece never blinks:** the halves are there the moment the whole one goes (`PreparationScene.applyCut`); a peeled food covers the half-peeled one before that goes.
- **Knife Report:** in a wide window the grade stands beside its line and the cooking stars, so the card fits whole. The tip about the next order stands under the order card, never over the food.
- **A shared table always cooks every plate:** when the other guests' dishes had made every cut of a plate (Level 67 always, Levels 25 and 26 in one order), it was READY before its turn and went
  straight to "Serve", never cooked, with a score of 0. `batchSkipSteps` now leaves the last food to cut and a plate is READY only after its own turn (`party-merge-qa` D3).
- **No two guests of one service share a name** (`randomCustomer` `taken`), so a tip never says "Noah and Noah's orders" or names the guest being served.
- **The crew at the stove** says what each person does once since the game was opened (the words stand over the cookware); a tap on the faces says it again (`StoveCrew.tsx`).
- **Wiping the board on a 320 px phone:** the order card lay over the board's far edge, so the last scraps could not be seen and the wiping never ended. While the cloth is out the card is two lines and
  lets strokes through (`GameHUD` `cleaning`; `phase2-qa` A14b). The cloth is no longer bright pink at the start (a colour over 255, A14c).
- **Tips are one line:** "Chloé wants ginger too: same cut next." / "Also for Oscar: one cut, 2 plates." The board says "Spring Onion", as the recipe line and the stove do (`boardName`).
- **A Wellington's and a salmon en croute's slices** have their tray picture (`cook-line-qa` V5 now reads the dishes baked at other stations too).
- **Short phones (320x568), last round:** a special guest's message stands on the counter, not on the order card; the Knife Report's "steady pace" wraps and is never cut (`phase1-cutting-qa` I4 now checks that); the Served card's two buttons stand side by side, so the pay is never under them.
- **Five pictures painted again (2027-01-02, `Visual Fix Assets/`, `scripts/make-new-dishes-art.py`):** what is marinated or mixed is in the kitchen's own bowl (stand `bowl`; the baking dish is only for what goes into the oven in it, `station-cook-qa` P12; the souvlaki is seasoned there too, then threaded on the board); the Tarte Tatin's pastry lid browns in four painted stages (`pastrylid`; the plain sheet `pastry` lines the quiche's tin); the wide pizza oven is seen from higher up, so a whole pizza lies on its floor; the roll of the Banh Mi and the Cheesesteak is cut open like a book and all its filling lies along the lower half (`inRoll`); the souvlaki's plate has its peppers.

### The pause card (developer 2027-01-01)

"Design the pause card for the whole game, including for all minigames" (their mock-up, `art-source/pause-card/mockup.png`). There were four designs; now there is ONE: `toon/PauseCard.tsx`
(`PauseCard`, `PauseButton`, `PauseRow`; every class `pz-`), with its own dark, blurred veil over the whole window.

- **Used by** Preparation (cutting, oven, stove), the festivals, Endless Prep Rush, and all eight mini-games. It is always mounted and gets `open`, so its pictures are loaded before the first pause.
- **Art** `public/toon/pause-*.webp`, cut out of the mock-up by `scripts/make-pause-card-art.py`: plaque with the hat (its word painted out), pot, books, the frame (nine slices), the corner leaf.
  The icons are drawn (SVG), one per meaning: resume, restart, home (leave), skip, help, levels.
- **Buttons:** Resume first and the only green one, the others cream; the Prep Cook's button keeps its orange. `many` (more than three buttons) sets them two and two in a window on its side.
- **Sizes** hang on `--pz-k`, one px of the mock-up: upright phone, 320 px, upright tablet, on its side. In a short window it shrinks (`fitCard`; `--fit-reserve` is the hat's room, a plain number).
- **Found on the way:** Unload the Van and Dessert Run, begun upright and then turned on their side, stayed a narrow 9:16 column; `GameShell` now lets the stage go in a wide window (`full-screen-qa` F5b).
- **Guards** `phone-layout-qa` A2 / A2b (every game uses it, none draws its own), `tools/e2e/pausecard.mjs` (KC_PART=a|b|c: ten games, six sizes: whole, drawn, on top, tappable).

### The spoon, the toss and the handle (RULE CHANGE, developer 2026-12-31)

"When salt and other spices are dropping it goes too fast and not even visible properly and when putting dont move the entire bowl just the spoon with spices in it"; "when
tossing the oil is sticking out of the pan"; "the pan handle should be on the chefs palms".

- **Spoon** (`hands.ts` `isSpooned`: salt, pepper, spice, sugar, sesame, oregano, paprika, cumin, chilli flakes, parmesan, feta, mayo, miso, mustard, tahini, yogurt): the hand takes
  `spoon-of-<id>.webp` over `spoon.webp` (full fades to empty with `--part`), the tray shows `bare-<id>.webp` while the spoon is out; thyme goes as one sprig. `stoveDraw.ts` `SPOON`,
  `spoonBowl`, `spoonSize`: the finger holds the handle, the bowl is up to its left, so what falls is never under the finger. After two taps the spoon comes by itself (`SPOON_MS` 2.1 s).
- **Grains** (`strew`): each falls from the spoon to its own place in the food (`FALL_MS` 0.62-0.8 s) with a dark edge, so white salt is seen on pale food; then they lie there
  (`drawAdded`), and salt and sugar melt after 3.2 s in a hot pan. A shake takes about a second however fast the hand is (`HAND.SHAKE_MS`).
- **Toss:** the clip of the pan's opening was off during a toss, so the pool lay over the front rim. Oil and sauce are clipped always; food may be seen above the opening, never through
  the front. The pan tilts round its handle (`WareBox.grip`), and the pool runs to the far side and back.
- **Handle:** `scripts/make-cook-hand-art.py` turns the painted handle to the front right (the corner it leaves is the pan's other side, mirrored); the wok has the same long handle and
  keeps its small loop on the far side; the pot keeps its two ears (it is stirred, not tossed). `stoveLayout.ts` `foot` is where a vessel stands: the picture ends lower, at the handle.
  The script reads `Cook Assets/painted/cookware-<n>.png` and `Cook Assets/basics-before-spoon/`.

### Cooking by hand (RULE CHANGE, developer 2026-12-30)

"Ask players to mash it or mix it by themselves and ask the players to spread it themselves, not just buttons, make all of it manual." Replaces the tapped trays, "Mash it in", "Into the oven" and "Take it out". The rules (`cookLine.ts` `act` / `tick`), stars, pay and stock are what they were; only how the player makes a step changed. The bell is still tapped.

- **Which move** `game/cooking/hands.ts` (pure): `stepHand(step)` = drop (food, butter, beans, mint), pour (bottles), shake (jars), rub (garlic on toast). Every distance and time is in `HAND`; how much of a slice must be buttered in `SPREAD` / `covered`. A new basic is poured unless it is listed as shaken or dropped (`cook-line-qa` B2).
- **Or two taps** (RULE CHANGE, developer 2026-12-31: "instead of only just dragging the ingredients to the plate, add tap select and drop on the plate"): a tap picks a tray up (`ck-picked`), the place it goes is ringed and the strip says "Now tap the plate" / "the pan"; the next tap there puts it down (`cook-put`), a tap on the tray again puts it back. A tap on a ready pan or on the plate tips it out, on a pan that sticks shakes it, on grilled meat flips it or takes it off. This is also what WCAG 2.5.7 asks (nothing works only by dragging). At the bread counter a tap drops the garlic, lays the cheddar on and moves the tray; mashing, spreading and pouring oil stay in the hand, there a tap says how.
- **The painted hand** (RULE CHANGE, same day: "dont show hand instruction every time and every steps ... after level 2 or something"): `handShownAt(level)`: Levels 1 and 2, the first time through. After that the numbered strip says it.
- **All together, not in a ball** (RULE CHANGE, developer 2026-12-31: "that to together, but not every piece stick together like a ball, few pieces can stick together"; from 2026-12-30 a tray took three goes): `portionsOf` is one for every tray of cut food. `plateSpots.ts` = where each piece lies (pure, seeded by the dish): little groups of one to three pieces round middles that are spread evenly over the plate (the golden angle, each food round the plate by itself), then every two groups that landed on each other slide apart (`REST`), what fell together stays together (`TOUCH`). `cook-line-qa` B7-B9 measure it for every tray of every dish.
- **Reading the finger** `common/holdPointer.ts` (window listeners, so a finger that leaves the thing is not lost). `CookGame.tsx`: what is held hangs over the finger (`cook-held`), the place it goes is ringed (`.ck-aim`); let go beside it and it goes back. Pan and wok are shaken, a pot stirred, a done pan tipped onto the plate, a grill piece flipped with a swipe and carried to the plate, burnt food swiped away.
- **Bread** `OvenStep.tsx`: garlic dragged into the butter, mashed with the spoon, spread over each slice (the butter is seen only where the spoon was, `spreadMask`), oil held over each slice, cheddar laid on each, the tray pushed up into the oven and pulled down out of it. The bread is as done as it was when the tray was TOUCHED, if the pull is one quick move (`PULL_MS`). `OVEN.PLACE_MS` is 450 (was 1500): the player has slid it in already.
- **Fair:** while a hand is busy food browns at `HAND.HEAT_RATE`; nothing asked can fail.
- **Keys and switches:** a click without a pointer (`detail === 0`: Enter, Space, a switch, `el.click()` in a test) does the whole step at once.
- **Tests:** `tools/e2e/hands.mjs` (`cookHand`, `ovenHand`: the real moves, mouse or `KC_TOUCH=1`), `cookhands.mjs`, `ovenhands.mjs`, `cook-line-qa` B. `solver.mjs` `cookTap` presses keys.

## The crew has jobs (RULE CHANGE, developer 2026-12-31)

"In the game these chefs and other staffs doesn't have any role and they are not mandatory to hire at some point." Before: after the Server and the Cashier nobody was asked for until Level 30, some (Line Cook, Head Chef, Manager) only when the service was big enough, and most of them only moved a hidden popularity number.

- **When** `restaurant/staffRequirements.ts` `STAFF_RULES` (game levels, no remap, no size conditions): Server and Cashier 2, Line Cook 15 (was 33), Head Chef 24 (55), Manager 28 (68), Prep Cook 30, Cleaner 41, the specialists with their cuisines (31, 38, 40, 47). One new person a service, never in a service that already asks for a kitchen, machine, knife or board. The fee ($136, $210, $180) goes on supplier credit when the wallet is short, as before. The Cleaner stays late because until then one is hired by the job (`helperHire.ts`). `requiredFromLevel(id)` feeds the Staff page's "Needed in 3 services".
- **At the stove** `game/cooking/crew.ts` (pure): `kitchenCrewOf(save)` = who works there, `crewFor(team, cuisine)` = who stands at this dish, `helpOf` -> `tick(..., help)` in `cookLine.ts`: Line Cook = raw food browns 1.35 times as fast; Head Chef = golden food browns 1.45 times slower; the dish's own specialist = nothing goes past overdone. Time only: never the knife grade, pay or stock, and a dish never needs them. `StoveCrew.tsx`: their faces under the strip; for 3 seconds, and at a tap, what each does. Try-out: `?cook=6&crew=line-cook,head-chef,indian-chef`.
- **Upstairs** the Manager: every counter holds one hour more (`secondFloor.ts` `holdHours`, `MANAGER_EXTRA_HOURS`; read from the staff each time, never trusted from the save). His 10 % off wages only counts from full operation (L41), so alone it was no job.
- **Staff page** `BusinessStaff.tsx`: the crew in the order they are asked for, each with one plain job line.
- **Money:** the campaign baseline did not move; `required-upgrades-qa` F (a player who buys nothing optional can pay for everything asked) and `restaurant-final-economy-qa` hold with the earlier hires.
- **Tests:** `cook-line-qa` C, `restaurant-progression-qa` S1-S3b, `restaurant-second-floor-qa` M, `cooklevel.mjs` K9. `paidstaff.mjs` is stale (it hires the Prep Cook at L5 for $120 and expects the floor at L5: rules changed 2026-10-30, 10-31, 11-08).

## Before You Open card (developer 2026-12-26, one mock-up)

- **Files** `business/RoutineCard.tsx` + `routineCard.css` (`rt-`): the frame, ribbon, hero line and rows; `DeliveryRoutine.tsx`: the Kitchen's sheet (`ServiceGateSheet`), the Inventory's card
  (`DeliveryRoutineCard`), the words (`gateCopy`) and the helpers. The frame and the gold-rimmed button are the card dress (`toon/cardDress.css`).
- **Art** `public/toon/gate-{ribbon,clipboard,laurel,crate,close}.webp`, cut out of the mock-up by `scripts/make-gate-card-art.py` (source `Kit Assets/k11-gate-mockup/`); each row and the green button show the
  game's Mini-games picture (`STEP_ART`). A new step needs its picture there.
- **Words:** only a waiting delivery step (check, sort, shelves) lets the card speak of a delivery; otherwise "Play this first", "Finish these first" or "One thing first" with the next game's picture. The ad button names the step by its number.
- **Layout** follows the number of steps (`data-count`): one wide row; two columns from 520 px (an odd last row in the middle); three on a sideways phone, where four games or more also take the picture's place. A card taller than the window scrolls.
- **Guards** `tools/e2e/gatecard.mjs` (one, two, five and six games and a required one, four windows), `deliveryflow.mjs`, `required-plays.mjs`, `cartoon-kit-qa` G5, `reputation-qa` D6.

## Card dress (developer 2026-12-25, two mock-ups: Served and Needed)

- **Pictures** `public/toon/dress-*.webp` (ribbons green / orange / gold without words, hat, sprig, laurel, shine, till), cut by `scripts/make-card-dress-art.py`
  from `Kit Assets/k7-card-mockups/` (not committed). The words on a ribbon are drawn by the game.
- **Kit** `components/kc/toon/CardDress.tsx` + `cardDress.css` (`cd-`): `DressRibbon` (tone, stars, shine), `DressLaurel`, `DressShine`; classes `cd-frame`
  (`--cd-w` ribbon width, `--cd-font`), `cd-close`, `cd-rim`, `cd-btn-pic`, `cd-corner`.
- **Served / Order Ready** `ServiceOrderComplete.tsx` + `servedCard.css` (`sv-`): the frame holds the ribbon, hat and X; only the card inside scrolls, so they never
  scroll away. The buttons stay at the foot, everything else scrolls above them, the settlement breakdown last. The dish is left out on short windows so the pay stays in view.
  The wallet and the "on the table" chip are for screen readers only while the room above shows the cash.
- **Fit in a wide window:** `useFitScale` takes the card's own `--fit-reserve` (room for the hat above it) when the stylesheet sets one.
- **Needed** `ServiceHireSheet.tsx` + `hireCard.css` (`hc-`).
- **Guards** `dish-art-qa` E, `phase4-qa` C6, `card-fit-qa`, `service-hire-qa`, `tools/e2e/servicecards.mjs`, `servedfit.mjs`.

## The cream look (developer 2026-12-25, "Bugs and Issues KnifeCraft.docx")

RULE CHANGE: "use the previous beige and white or off white type colour in the entire game, not just beige". The all-beige recolour of 2026-12-23 is reversed.

- **Tokens** (`styles.css`): `--color-cream` (the page), `--color-ivory`, `--toon-paper` #fffaf0 (top of a card), `--toon-card` #fdebcb (its foot), `--toon-well`, `--toon-outline` #a0682f (caramel, a 2 px
  edge), `--toon-slab` #cf9d62, `--toon-ink` #4a2610 (every dark word; a text stroke uses the ink, never the outline). Green buttons are deep green with cream words (`toon-btn` default).
- **Pages in a wide window:** `LandscapeBackdrop wash="page"` puts the section's painted room beside the reading column and `.kc-page-sheet` (off-white, gold edge) behind it, from 1200 x 520; a smaller
  landscape window gets the cream wash over the whole picture; portrait has no picture.
- **Kitchen cards:** `kc-gift` (gift picture, green "Taken today", seven coins, gold glow when it can be taken), `kc-next-kitchen`, `kc-order` + `kc-order-tag`, `kc-collect`, and `kc-plate-tag` (the City
  ranking heading as a plaque on the top edge from 1000 x 700). On a phone the bar says the amount only ("to collect" is read out), and the dish medallion shows from 480 px wide.
- **Mini-games sheet:** up to 1180 x 780 in a wide window (was 780 x 520); tile rows at least 206 px (portrait), 168 px (sideways phone), 214 px (wide); every tile keeps the mastery line's height, so ribbons and
  pills line up; the Cooking test cards come after the games. **Plan ahead** (`MarketPlanPanel`): plaque heading, food pictures without a box, green chosen day and green "Buy all", orange "Buy".
- Guards: `cartoon-kit-qa` B, C4 (contrast of every button face, read from the code), E1 (no flat beige back in a component), F4. Pictures for the eye: `tools/e2e/lookshots.mjs`.

**Design audit (developer 2026-12-25, "deep check for bugs and issues and make sure these are not repeated"):** `tools/e2e/designaudit.mjs` opens every page, tab, mini-game and the sheet and
measures what a player would complain about: pale words (WCAG AA against the pixels really painted behind them), words cut off, running out of their card, under something else or on top of each
other, cards without a gap, uneven rows, flat beige, broken pictures and console errors. Run it at 1520x760, 844x390, 390x844 and 320x568 (`KC_SIZE`, `LV`, `KC_PART=pages|games1|games2|sheet`,
`--only=<page>`, `--shots`) after any change to a screen, at most two browsers at a time (four ran a 16 GB computer out of memory). It found and fixed: pale small words in 93 files (**words use `text-walnut/90`, `text-caramel`,
`text-brick`, `text-moss`; copper, tomato and sage are for shapes only**), the phone Kitchen plate that cut the chef title and the rival's dare, the Menu price tag at 320 px, supplier rows whose
button lay over the words, the "Day 1" pill on a long heading, achievement money outside its card at 320 px, and the wide "More" pill that hid words (now a round arrow). Static half: `cartoon-kit-qa` G. Found by eye with it: "Before you open" (`ServiceGateSheet`) lost its title, its X and both buttons outside a sideways phone and could not scroll, and its ribbon lay over its first line; the Stock the shelves timer slid under the Back button there. OFFSCREEN now reports any card that runs out of the window with no way to scroll.

## Helpers inside the games, and the lit shelf (developer 2026-12-27)

- **Request:** "after level 15 add a prep cook hire button for all the minigames and cleaner for cleaning"; "when clicked or dragging an ingredient let the corresponding fridge shelf highlight where to drop it".
- **From Level 16** (`HELPER_BUTTONS_FROM`). Rules `restaurant/helperHire.ts` (`cookJobOffer`, `payCookJob`, `cleanerOffer`), buttons `kc/common/HelperHire.tsx` (`CookHelp`, `CleanerHelp`, `HelperReadyCard`); routine jobs are paid in App's `prepCookDoesStep`, the van and Dessert Run in `gameByCook`, the Cleaner is hired by App's own `hireStaff` through `helperContext.ts`.
- **Prep Cook, by the job** (RULE CHANGE, developer 2026-12-27, "pay 40 per work, in order to do another work he has to be hired again"): orange "Hire a Prep Cook · $40", "Does this job for you · no stars". One tap pays $40 (`COOK_JOB_FEE`, one `staff-purchase` entry, all or nothing), the job is done and he is gone. The same price when a Prep Cook is on the team: that one is still hired from Level 30, is paid daily and cuts the orders. In Fridge Sort, Stock the shelves, Check the delivery, Sauce Station, Unload the Van, Dessert Run and on the "Before you open" sheet (next step). **Never in the festivals or the Car Park** (developer 2026-12-27; he used to clear the Car Park from Level 30). The van and Dessert Run open on a card for it (Start or the Prep Cook; the clock waits). Hidden on a first required play and when nothing waits (extra round, finished van level, dessert already won).
- **What his work gives** (`business/cookedGames.ts`): the step is done, the van's level counts one clear, the next dessert opens. No stars, prize, Hype or Reputation; a paid job counts for his own badge (Prep Cook Extraordinaire, no Reputation).
- **Cleaner** (one hiring fee, one `staff-purchase` entry, then paid daily): the cleaning games, the sink and the Fridge Check. Cleans at once when hired. Hidden when hired or when the wallet cannot pay the fee.
- **Lit shelf** (`FridgeSortGame.tsx` `litTarget`, `.fs-lit` in `styles.css`): at every level the picked or dragged piece's own shelf glows green (still under Reduced motion), is scrolled into sight and does not slide away while the piece is over it. `Difficulty.hint` now only chooses the pictures on empty shelves.
- Guards: `helper-hire-qa`, `fridge-sort-qa` J1, `cook-line-qa` P1, `tools/e2e/helperhire.mjs`. The harness presses the opening card's Start in every other browser test (`helperCard: true` leaves it).
