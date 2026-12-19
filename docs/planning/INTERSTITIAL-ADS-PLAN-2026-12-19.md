> **STATUS 2026-12-19: A0, A1 and A2 BUILT with the recommended decisions (D1 yes, D2 proposed numbers, D3 A0 then A1+A2, D4 win + leave only, D5 no per-day cap). A3 and the per-day cap NOT built. D6 (the Mediacube questions) is the developer's to send. See HANDOFF top and REFERENCE "Interstitial pacing".**

# Interstitial ads for the mini-games and the whole game, without annoying the player (research and plan, 2026-12-19)

Status: **PLAN. Nothing in section 7 is built.** Requested by the developer 2026-12-19: "plan for the interstitial ads for mini games and all without annoying the players and check the youtube and media cube rules for it".

Scope: the YouTube Playables build published through Mediacube (this folder). Playgama's own rules do not apply here (CLAUDE.md, YouTube block). Outside figures are vendor or blog claims unless marked.

## 1. Short answer

1. **The rules allow interstitials, but only through YouTube's own ad calls and only at natural transitions.** YouTube does not publish a frequency cap. So the pacing is ours to set, and nothing on this build limits it today.
2. **That is a live risk.** Since 2026-11-19 the game asks for an interstitial at every natural break and leaves the timing to "the Bridge", because Playgama forbade the game's own timers. On YouTube nothing in the SDK pages promises to space them. A new player can be asked for one at the end of the very first service, on top of the pre-roll that YouTube adds at launch and that cannot be turned off.
3. **The mini-games show no interstitial at all today** (only opt-in rewarded offers). That is a good base. The plan adds them carefully: at most one break per visit, only when the player leaves after a win, never on "Try again".
4. **The plan:** one pacing gate (the game's own, on this fork only), a map of which exits may carry a break and which never may, and a test that proves it. Revenue is traded for retention on purpose: short sessions see none.

## 2. What the rules say

### YouTube (official Playables certification pages, read 2026-12-19)

| Topic | Rule (short quotes) | Source |
|---|---|---|
| Whether ads exist | "Game MAY display in-game advertising using YouTube-provided ads functions". "MUST NOT display in-game advertising of any kind using off-platform services." So no third-party ad SDK. | [Monetization 2](https://developers.google.com/youtube/gaming/playables/certification/requirements_monetization) |
| Turning them on | The game must also be configured in the Developer Portal. Pre-roll, interstitial and rewarded are on by default; **pre-roll cannot be turned off**; "Interstitial and rewarded ads only show if your game also uses the Playables SDK ads-related features." A failed monetization review turns ads off until fixed. | [Developer portal guide](https://developers.google.com/youtube/gaming/playables/developer_portal.md.txt), Monetization warning box |
| Where an interstitial may show | "MUST only be shown at natural transition points between two different content screens", e.g. "after completing a level or after a game over". | Monetization 2.2 |
| Where it must not | "MUST NOT be shown unexpectedly, such as between two screens displaying the same content." "MUST NOT be shown during active gameplay or while the user is actively interacting with the game." | Monetization 2.2 |
| Rewarded ads | "strictly opt-in", "MUST NOT launch automatically", "MUST NOT stop or block standard gameplay progress until a rewarded ad is viewed", "always a clear option to continue playing without viewing". | Monetization 2.1 |
| Handling an ad | The game MUST handle mute (`isAudioEnabled`, `onAudioEnabledChange`) and pause (`onPause`, `onResume`) correctly: "MUST pause all execution after onPause is called and MUST resume only when onResume is called"; no Page Visibility API. | Monetization 2, [Integration 5 and 6](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration) |
| The calls | `requestInterstitialAd(): Promise<void>` and `requestRewardedAd(rewardId): Promise<boolean>`. "Makes no guarantees about whether the ad was shown." "Do not use this API to reward players for watching an ad." `rewardId` is a fixed id per reward type, no user data. | [SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk) |
| Content | With monetization on, title, description and imagery must follow YouTube's advertiser-friendly guidelines; content must suit 13+ and must not target kids. | Monetization 4, Trust and Safety 1.2 |
| Enforcement | "Failure to adhere to monetization requirements may result in monetization features being turned off." | Monetization |

**What the pages do not say** (so we cannot rely on it): any frequency cap or cooldown for interstitials; who decides when a requested interstitial really appears; what happens with no ad available or for YouTube Premium viewers; whether YouTube itself pauses the game for an ad (the pause rule is about `onPause`, not about ads); how the pre-roll interacts with `firstFrameReady` / `gameReady`; who is eligible for ads (the portal is "Private Preview", by invitation).

### Mediacube (their own blog; not official YouTube text, written by a publisher)

- Ads run on Google AdSense in pre-roll, interstitial and rewarded formats; Premium viewers do not see them ([monetization post](https://mediacube.io/en/blog/youtube-playables-monetization), 2026-07-02, updated 2026-11-11).
- "avoid putting interstitials in the first levels of a game ... We recommend waiting until level 4-5" (a recommendation, not a rule).
- "YouTube expects games to pause during all ad events"; pause before `requestInterstitialAd()` and always resume, also on error ([build-errors post](https://mediacube.io/en/blog/youtube-playables-errors)).
- "the platform's ad showing rate isn't 100%" ([updates post](https://mediacube.io/en/blog/youtube-playables-updates), 2026-07-23). Revenue sharing runs in "pilot mode with selected publishers". Per-game revenue reports come monthly (the 15th, for the previous full month), and a game must be live a full month to appear.
- No frequency cap, revenue percentage or MC Play terms were found on the public pages. The binding offer text is in MC Play (project memory `mediacube-offer-terms`).

### Ad-industry practice (vendors, so a direction only)

- Google AdMob: interstitials belong at natural transitions such as between levels, shown before the Continue button; more of them "can degrade the user experience" ([help](https://support.google.com/admob/answer/6201350), [guidance](https://blog.google/products/admob/updated-guidance-on-implementing-admob/)).
- Meta Instant Games enforces 30 s between interstitials and warns that is too often; it recommends natural breaks every 1-3 minutes at most ([docs](https://developers.facebook.com/documentation/games/monetize/in-app-ads/interstitial-ads)). CrazyGames: worry about where and when, not how many ([pacing guide](https://docs.crazygames.com/resources/midgame-ads-pacing/)).
- ironSource/Unity: a first ad around Level 3-8 retained better than Level 1; Unity also advises waiting about two weeks in longer-session genres ([guide](https://unity.com/blog/best-practices-for-maximizing-revenue-from-interstitial-ads-in-your-app)). ZiMAD reports +18 % ARPDAU for a day-1 interstitial at a 2.5 % lower day-7 retention ([case](https://unity.com/en/resources/zimad-dig-out)). A Playio post says retention loss shows between day 3 and day 7, so short tests mislead ([post](https://blog.playio.co/interstitial-ads-mobile-games)). **No independent study found; these are vendor numbers.**

## 3. What the game does today (audited)

- One gate, `src/game/ads/interstitialPolicy.ts`: it only stops a repeated transition, an ad already active and a missing API. By design (2026-11-19, a Playgama rule) it counts neither levels nor seconds.
- Three call sites in `App.tsx`: when a campaign level is finished (`afterLevelFinished`, after the replay-bonus offer is declined), when a finished session is left (`onExit`), and when a business day closes (`closeDay`, placement `business_day_end`). All three are player actions at natural breaks.
- `youtubeBridge.ts` hard-codes `isInterstitialSupported: true` and calls `ytgame.ads.requestInterstitialAd()` for every request. No delay, no cap.
- **Mini-games and festivals request no interstitial.** They have 14 rewarded "keep going / helper / pass" spots (`ads/gameAds.ts`), each with a daily cap and a "Try again" that always stays.
- Pause and mute during an ad are handled (`PauseManager`, `AudioManager` follow `isAdActive`); `youtube-bridge-qa` covers the SDK side.
- Last month's data from the old Playgama build (about 100 players, so a direction only): interstitials opened 81 times in 37 of 129 sessions (about 2.2 per session that saw one), 5 failed; rewarded ads opened 15 times for 5 players. There the Bridge spaced them (its 60 s default); **on YouTube nothing does**.

### Findings against the rules

| # | Finding | Rule | Fix |
|---|---|---|---|
| F1 | A first-time player can be asked for an interstitial when Level 1 is finished (about 3 minutes in), after the unavoidable pre-roll. Median session on the old build was 61 s. | Mediacube: not in the first levels; our own first-minute work | gate by services done |
| F2 | No spacing at all: level finish, exit and business-day close can chain within seconds (a service that ends a day asks twice). | "MUST NOT be shown unexpectedly"; AdMob and Meta guidance | interval, session cap, dedupe |
| F3 | A rewarded ad followed immediately by an interstitial is possible (offer closes, player taps Continue). | player trust, not a written rule | a quiet window after any rewarded ad |
| F4 | "Same content" case: leaving a finished level to replay it, or any "Try again", must never carry a break. Today no retry path requests one (verified: only the three sites above), but nothing enforces it for new work. | Monetization 2.2 | one shared mechanism and a QA that checks it |
| F5 | Business-day close and level finish are the same moment for the last service of a day. | F2 | dedupe |
| F6 | Ads may not be enabled at all for this game (portal Private Preview, pilot publishers, monetization review). The code is already safe when a request fails. | Monetization, Portal | confirm with Mediacube before tuning anything |

## 4. Principles ("not annoying")

1. **The player starts every break.** An interstitial fires only from a tap that leaves a result ("Leave", "All levels", "Back to Kitchen", "Next"), never from a timer, never when a card first appears, never while a card's stars or reward are animating.
2. **Never on the same content.** "Try again", "Play it again", "Restart", Pause, Resume and "Next customer" (same service) never carry a break.
3. **Never after a loss.** A failed round gets the keep-going offer and "Try again", not an ad. Wins and finished days only.
4. **Not early.** None in the first session's first services; the first one only from the 5th finished service, and only once this session has run a few minutes (the pre-roll just played).
5. **Spaced, capped, and quieter after a rewarded ad.** A minimum gap, a per-session cap, and a rest period after a rewarded ad (the rewarded viewer has already paid in attention).
6. **One break per visit to a routine.** The delivery routine chains three to five tiny mini-games before each service (check, unpack, shelves, fridge, sauce). It carries NO break itself; the service's end carries the one.
7. **Never in the middle of play** and never during loading, the opening, guide hands, store or pause screens.
8. **Truthful and safe.** Nothing rewards an interstitial; ad buttons say what they give; a failed or empty ad changes nothing.

## 5. The placement map

| Place | Interstitial? | Condition |
|---|---|---|
| Level (service) finished, "Finish Level" / "Back to Kitchen" | **Yes** | gate passes; not the first-ever clear of the opening; not when the rewarded replay offer is shown (existing "never both") |
| Business day closed | **Yes, but only if no break was shown in the last interval** | dedupes F5 |
| Festival: after the last stage (festival complete) and the exit to the list | **Yes** | win only |
| Festival between stages ("Next stage") | **No** | one continuous event |
| Unload the Van, Dessert Run: Leave / All levels after a WIN | **Yes** | gate passes; "Next dispatch" / "Next dessert" is a new board, treat as a leave (allowed) but lowest priority |
| Fridge Sort, Stockroom Sort, Check the delivery, Sauce Station, Fridge Check, Car Park (the routine) | **No** from the game itself | the routine is a chain; the service end carries the break |
| Any loss card ("Time is up", "Jam", "Failed") | **No** | principle 3 |
| "Try again", "Play it again", "Restart" | **Never** | principle 2 |
| Required first play of any mini-game | **No** | first impressions |
| Mini-game how-to cards, Pause, Settings, Market, Menu, cutting, service floor, opening, Paige beats | **No** | principle 7 |
| Welcome-back, daily gift, dares | **No** | they are rewards, not breaks |

Shared mechanism: the 2026-12-19 `ResultCard` gets a per-button kind (`leave` or `retry`). Only `leave` buttons may call `onAdBreak(won)` before their own action; a QA check proves `retry` buttons never do. This puts the rule in one place for all nine games.

## 6. The pacing gate (proposal, one file, all numbers tunable)

New pure module `src/game/ads/adPacing.ts` that `interstitialPolicy.ts` consults before asking YouTube. Inputs: services finished, session start, last interstitial time, last rewarded time, count this session, whether the break is after a win, the place kind. State is in memory only (no save field).

| Rule | Proposed value | Why |
|---|---|---|
| Minimum services finished | 5 | Mediacube "level 4-5"; the old build lost most players before service 3 |
| Minimum play time this session before the first break | 4 minutes | the pre-roll just played; a second ad in minute one is the worst moment |
| Gap between interstitials | 4 minutes of play | Meta says at most every 1-3 minutes is already a limit; we want clearly less |
| Quiet time after a rewarded ad | 3 minutes | trade: a viewer who opted in is left alone |
| Per-session cap | 3 | long sessions are the deep players we want to keep |
| After a loss, after "Try again", on same content | never | principles 2 and 3 |
| Per-day cap | not in v1 | it would need a save field (rule D7); sessions are short, so the session cap bounds the day |

Honest trade-off: with a median session near one minute, most sessions will see **no** interstitial, and revenue comes from the deep sessions (95th percentile 33 minutes) and rewarded ads. Raising revenue later means loosening one constant after a retention reading.

**Rule change to record:** CLAUDE.md §2 says the game keeps no timer or counter of its own for interstitials. That was Playgama's rule and §2 does not apply to this fork, but the file must say so when this is built (a RULE CHANGE, developer decision D1).

## 7. Plan, in order (one change per release)

- **A0, small and first (needs your yes):** F1 only. The gate refuses an interstitial until 5 services are finished and the session is 4 minutes old. A few lines in `interstitialPolicy.ts`, no UI. This removes the worst case now.
- **A1, the pacing module:** `adPacing.ts` with the table above, wired through `maybeShowInterstitial` (the existing 3 sites), new QA `scripts/ad-pacing-qa.mts` (simulated sequences: none before 5 services, spacing, cap, rewarded quiet time, no loss, no retry, business-day dedupe), update `playables-ads-qa` E checks with a RULE CHANGE note.
- **A2, the mini-games and festivals:** `ResultCard` button kinds, `onAdBreak` passed from `ScreensRouter` for the nine games per the map, browser checks with the harness's `ytgame` stand-in counting `requestInterstitialAd` (a win then Leave fires at most one; a loss, Try again and the first play fire none).
- **A3 (optional):** a one-second "Ad break" label before the request, so it never lands unexpectedly; skip if Mediacube's partner manager says it is unnecessary.
- **A4, measure:** plays per day against the baseline (retention is not reported), Mediacube's monthly revenue report on the 15th, and the on-device counters only if you approve the local journal.

## 8. Before building: ask Mediacube (one message, yours to send)

1. Is monetization (pre-roll, interstitial, rewarded) switched on for KnifeCraft, and is the Playables ads API available to this game now?
2. Does YouTube space interstitials itself, and if so by how much? Does `requestInterstitialAd` ever resolve without showing an ad?
3. Do you have a recommended minimum gap and first-interstitial level for Playables? (Your blog says level 4-5.)
4. Which reports can we see per game, and is there a retention or session-length number?
5. Does the MC Play offer for this game carry any ad-frequency or placement condition?

## 9. Decisions for the developer

- **D1.** Restore a pacing gate on this fork (a rule change to §2, which only applied to Playgama)? Recommended: yes.
- **D2.** Are the proposed numbers fine (5 services, 4 minutes, 4-minute gap, 3 minutes after rewarded, 3 a session)? Say which to change.
- **D3.** Start with A0 alone and read it for a week, or go straight to A1 and A2? Recommended: A0 now, then A1 and A2 together.
- **D4.** Mini-games: break after a win only (recommended), or also after finished routine rounds (not recommended)?
- **D5.** A per-day cap needs a small saved field (rule D7); skip it in v1?
- **D6.** Send the Mediacube questions before A1 (recommended), because eligibility (F6) decides whether any of this earns anything.

## 10. Risks

- Revenue: fewer interstitials means less ad income in the short sessions that are most of our players. The point of the plan is that those players are the ones we cannot afford to lose.
- Unknown platform behaviour: YouTube may add its own pacing or refuse requests. The gate never assumes a request shows an ad, and a refusal changes nothing.
- Compliance drift: a new screen that calls the policy directly could break "same content". The shared `ResultCard` kinds and a QA scan of every `maybeShowInterstitial` call site are the guard.
- Ads may be switched off for this game entirely (F6). Then the work costs nothing but earns nothing; ask first.
