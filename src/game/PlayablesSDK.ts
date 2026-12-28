/**
 * PLATFORM SDK — Playgama Bridge (v2) edition. The only file allowed to touch
 * `window.bridge`.
 *
 * The Bridge script is loaded from Playgama's CDN in index.html, ahead of the
 * game bundle, and `playgama-bridge-config.json` sits next to index.html. On
 * Playgama (and every platform Bridge supports) it routes these calls to the
 * host's own SDK; anywhere else it runs a mock platform with safe defaults.
 * If the script is missing entirely (unit tests, offline) every function here
 * degrades to a harmless local no-op, so the game never branches on it.
 *
 * Nothing may call the Bridge before `bridge.initialize()` resolves, so every
 * function waits on `platformReady()`; `startPlatform()` (main.tsx) kicks it
 * off at boot.
 */

import { noteRewardedAdEnded } from "./ads/adPacing";
import { BUILD_VERSION } from "./config/buildVersion";

type BridgeStateHandler<T> = (value: T) => void;

type Bridge = {
  initialize: () => Promise<void>;
  EVENT_NAME: {
    PAUSE_STATE_CHANGED: string;
    AUDIO_STATE_CHANGED: string;
    INTERSTITIAL_STATE_CHANGED: string;
    REWARDED_STATE_CHANGED: string;
    /** Bridge 2.x: the cloud store became (un)available, e.g. after a login. Absent on an older Bridge. */
    PLATFORM_STORAGE_AVAILABILITY_CHANGED?: string;
  };
  platform: {
    id?: string;
    language?: string;
    isAudioEnabled: boolean;
    sendMessage: (message: string, options?: Record<string, string>) => unknown;
    on: (event: string, handler: BridgeStateHandler<boolean>) => void;
  };
  /** Absent on an older Bridge. `type` is "not_available" where the platform has none. */
  leaderboards?: {
    type?: string;
    setScore: (id: string, score: number) => unknown;
    /** Only where `type` is "in_game". */
    getEntries?: (id: string) => unknown;
    /** Only where `type` is "native_popup". */
    showNativePopup?: (id: string) => unknown;
  };
  /** Optional: the platform's sign-in (Yandex, Y8 and others need a signed-in player on their leaderboard). */
  player?: {
    isAuthorizationSupported?: boolean;
    isAuthorized?: boolean;
    id?: string | null;
    authorize?: (options?: Record<string, unknown>) => unknown;
  };
  storage: {
    get: (keys: string[]) => Promise<Array<unknown>>;
    set: (keys: string[], values: unknown[]) => Promise<void>;
    on?: (event: string, handler: BridgeStateHandler<boolean>) => void;
  };
  advertisement: {
    isInterstitialSupported: boolean;
    isRewardedSupported: boolean;
    showInterstitial: (placement?: string) => unknown;
    showRewarded: (placement?: string) => unknown;
    on: (event: string, handler: BridgeStateHandler<string>) => void;
    off?: (event: string, handler: BridgeStateHandler<string>) => void;
  };
  /** Bridge 2.3.0+: the game's own analytics events (absent on older Bridges). */
  analytics?: {
    send: (name: string, data?: AnalyticsData) => unknown;
  };
};

/** An analytics event's data: a flat object of strings, numbers and booleans. */
export type AnalyticsData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    bridge?: Bridge;
  }
}

/**
 * Stable placement ids — one per ad SPOT, reused every time (never a
 * per-offer id). Each is listed under `advertisement.*.placements` in
 * public/playgama-bridge-config.json, so revenue can be split by spot.
 */
export const AD_PLACEMENT = {
  /** Interstitial after a finished level / session (level finish, Back to Kitchen, Next Level). */
  levelCompleted: "level_completed",
  /** Interstitial after closing a Business day. */
  businessDayEnd: "business_day_end",
  /** Rewarded: the Replay Bonus. */
  replayBonus: "replay_bonus",
  /** Rewarded: a free Rush Restock for a blocked Business order. */
  rushRestock: "rush_restock",
  /** Rewarded: the restaurant's Pre-Service Check — the missing ingredients, free. */
  serviceStock: "service_stock",
  /** Rewarded: the restaurant's Pre-Service Check — the missing supplies, free. */
  serviceSupplies: "service_supplies",
  /** Rewarded: the restaurant's Pre-Service Check — the missing kitchen tools, free. */
  serviceTools: "service_tools",
  /** Rewarded: Restaurant → Cleanliness — a Cleaner for today (developer 2026-10-17). */
  dayCleaner: "day_cleaner",
  /** Rewarded: the cash floating over the Kitchen / map (ads/adBonuses.ts, developer 2026-10-18). */
  floatingCash: "floating_cash",
  /** Rewarded: Level Complete — +50% of a first clear's reward. */
  levelBonus: "level_bonus",
  /** Rewarded: a purchase a little out of reach — the missing dollars. */
  shortfallTopUp: "shortfall_topup",
  /** Rewarded: Second Floor — collect ×2. */
  floorDouble: "floor_double",
  /** Rewarded: the daily welcome gift, doubled. */
  dailyGift: "daily_gift",
  /** Rewarded: back after a while — a few hours of earnings, only for the ad. */
  welcomeBack: "welcome_back",
  /** Rewarded: Level Complete — the Second Floor's surge of guests (Flood), the bigger part for the ad. */
  flood: "flood",
  /** Rewarded: the Second Floor's Golden Guest — three times the burst. */
  goldenGuest: "golden_guest",
  /** Rewarded: the Second Floor's "skip ahead" — two hours of earnings. */
  skipAhead: "skip_ahead",
  /** Rewarded: the Second Floor's Rush Hour — what ten minutes at x3 would add, paid now. */
  rushHour: "rush_hour",
  /** Rewarded: the Sauce Station's "3 more rounds today" (developer 2026-11-10); no money, one offer a day. */
  sauceRounds: "sauce_rounds",
  /** Rewarded: the delivery routine's "skip this step" (developer 2026-11-11): never needed, a daily cap, no money. */
  skipStep: "skip_step",
  /** Rewarded: the Pre-Service Check's bigger fridge at 25 % off (developer 2026-11-13): never needed, once a day, one "rewarded-ad" entry. */
  fridgeDiscount: "fridge_discount",
  /** Rewarded: one optional second Car Park tow per business day. */
  carParkTow: "car_park_tow",
  /** Rewarded, in the games that can be lost (developer 2026-11-28, ads/gameAds.ts): optional, never needed, a daily cap each, no money. */
  festivalBoost: "festival_boost",
  festivalPass: "festival_pass",
  carParkContinue: "car_park_continue",
  carParkPass: "car_park_pass",
  vanTime: "van_time",
  vanPass: "van_pass",
  /** Rewarded (developer 2026-12-18): Dessert Run is a required game; after two jams a pass counts the first plate as done. Optional, once a day, no money. */
  dessertRunPass: "dessert_run_pass",
  /** Rewarded (developer 2026-12-17): "Time's up: +15 seconds" in Fridge Sort, Stock the shelves and Check the delivery; optional, a daily cap, no money. */
  fridgeSortTime: "fridge_sort_time",
  stockroomTime: "stockroom_time",
  inspectionTime: "inspection_time",
  /** Rewarded (developer 2026-12-17, batch 2): a festival round's helper, Dessert Run's jam help, the cutting board's cut guide, the Second Floor's free polish. */
  festivalHelper: "festival_helper",
  dessertRunHelp: "dessert_run_help",
  cutGuide: "cut_guide",
  floorPolish: "floor_polish",
  /** Rewarded (developer 2026-12-19): a festival stage's prize paid again, once, on the card of the round that just earned it. The one mini-game ad that pays money (one "rewarded-ad" entry). */
  festivalDouble: "festival_double",
  /** Rewarded (developer 2026-12-20): a festival power-up (Patience, Cook now, Freeze) that is used up, one more charge for an ad. Optional, no money. */
  festivalPower: "festival_power",
  festivalRescue: "festival_rescue",
} as const;
export type InterstitialPlacement =
  typeof AD_PLACEMENT.levelCompleted | typeof AD_PLACEMENT.businessDayEnd;
export type RewardedPlacement =
  | typeof AD_PLACEMENT.replayBonus
  | typeof AD_PLACEMENT.rushRestock
  | typeof AD_PLACEMENT.serviceStock
  | typeof AD_PLACEMENT.serviceSupplies
  | typeof AD_PLACEMENT.serviceTools
  | typeof AD_PLACEMENT.dayCleaner
  | typeof AD_PLACEMENT.floatingCash
  | typeof AD_PLACEMENT.levelBonus
  | typeof AD_PLACEMENT.shortfallTopUp
  | typeof AD_PLACEMENT.floorDouble
  | typeof AD_PLACEMENT.dailyGift
  | typeof AD_PLACEMENT.welcomeBack
  | typeof AD_PLACEMENT.flood
  | typeof AD_PLACEMENT.goldenGuest
  | typeof AD_PLACEMENT.skipAhead
  | typeof AD_PLACEMENT.rushHour
  | typeof AD_PLACEMENT.sauceRounds
  | typeof AD_PLACEMENT.skipStep
  | typeof AD_PLACEMENT.fridgeDiscount
  | typeof AD_PLACEMENT.carParkTow
  | typeof AD_PLACEMENT.festivalBoost
  | typeof AD_PLACEMENT.festivalPass
  | typeof AD_PLACEMENT.carParkContinue
  | typeof AD_PLACEMENT.carParkPass
  | typeof AD_PLACEMENT.vanTime
  | typeof AD_PLACEMENT.vanPass
  | typeof AD_PLACEMENT.fridgeSortTime
  | typeof AD_PLACEMENT.stockroomTime
  | typeof AD_PLACEMENT.inspectionTime
  | typeof AD_PLACEMENT.festivalHelper
  | typeof AD_PLACEMENT.dessertRunHelp
  | typeof AD_PLACEMENT.dessertRunPass
  | typeof AD_PLACEMENT.cutGuide
  | typeof AD_PLACEMENT.floorPolish
  | typeof AD_PLACEMENT.festivalDouble
  | typeof AD_PLACEMENT.festivalPower
  | typeof AD_PLACEMENT.festivalRescue;
/** The defaults (also the config's placementFallback values). */
export const INTERSTITIAL_PLACEMENT: InterstitialPlacement = AD_PLACEMENT.levelCompleted;
export const REWARDED_PLACEMENT: RewardedPlacement = AD_PLACEMENT.replayBonus;

let readyPromise: Promise<Bridge | null> | null = null;
let bridgeInstance: Bridge | null = null;
let platformLanguage = "en";

/**
 * Bridge initialization is tried up to three times (bug report 2026-12-02: progress, hires and purchases came back as an older state). Before, ONE failed
 * `initialize()` made the whole session "no platform": the game then read and wrote plain localStorage, a different store from the one Bridge uses, so
 * the next session found the other, older copy. After the last try the failure is remembered only briefly (the next call tries again), never for good.
 */
export const INIT_TIMING = { retryMs: [700, 2000] as number[], cooldownMs: 20000 };
let initFailed = false;

/** Starts (once) and awaits Bridge initialization. Resolves null when no Bridge is present or it failed (after its retries). */
export function platformReady(): Promise<Bridge | null> {
  if (readyPromise) return readyPromise;
  const b = typeof window !== "undefined" ? window.bridge : undefined;
  if (!b) {
    readyPromise = Promise.resolve(null);
    return readyPromise;
  }
  const attempt = async (): Promise<Bridge | null> => {
    for (let i = 0; ; i++) {
      try {
        await b.initialize();
        bridgeInstance = b;
        initFailed = false;
        // Required step: read platform.language once after initialization. KnifeCraft
        // ships in English only, so its text stays English for every language.
        platformLanguage = typeof b.platform.language === "string" ? b.platform.language : "en";
        wireLifecycle(b);
        return b;
      } catch {
        if (i >= INIT_TIMING.retryMs.length) return null;
        await new Promise((r) => setTimeout(r, INIT_TIMING.retryMs[i]));
      }
    }
  };
  const pending = attempt().then((result) => {
    if (!result) {
      initFailed = true;
      // not for good: after a short rest the next call tries to start the platform again
      readyPromise = Promise.resolve(null);
      setTimeout(() => {
        if (!bridgeInstance) readyPromise = null;
      }, INIT_TIMING.cooldownMs);
    }
    return result;
  });
  readyPromise = pending;
  return pending;
}

/** True when a Bridge exists on the page but could not be started (so any save written now would go to a different store). */
export function platformInitFailed(): boolean {
  return initFailed && !bridgeInstance;
}

/** Called once at boot (main.tsx). */
export function startPlatform(): void {
  void platformReady();
}

/** The host platform's language (ISO 639-1). The game's text is English for every value. */
export function getPlatformLanguage(): string {
  return platformLanguage;
}

/** True once the Bridge is initialized (the game then saves through Bridge storage). */
export function hasPlatform(): boolean {
  return bridgeInstance !== null;
}

/** Sends `game_ready` once the game is interactive. Idempotent. */
let gameReadySent = false;
export function gameReady(): void {
  if (gameReadySent) return;
  gameReadySent = true;
  void platformReady().then((b) => {
    try {
      b?.platform.sendMessage("game_ready");
    } catch {
      // a platform that cannot take the message is a silent no-op (never an uncaught error)
    }
  });
}

/* ── Analytics (Bridge analytics.send) ─────────────────────────────────
 * Only events the game alone knows: Bridge already records game_ready, the
 * level messages, ads, sessions and playtime. Names are stable snake_case;
 * the changing values (level, world) ride in the data, never in the name.
 * Every event carries `game_version`. No personal data, text, URLs or ids.
 */
export function sendAnalyticsEvent(name: string, data: AnalyticsData = {}): void {
  void platformReady().then((b) => {
    try {
      const analytics = b?.analytics;
      if (!analytics || typeof analytics.send !== "function") return;
      void Promise.resolve(analytics.send(name, { ...data, game_version: BUILD_VERSION })).catch(
        () => {},
      );
    } catch {
      // A platform without analytics is a silent no-op.
    }
  });
}

/* ── Level lifecycle messages (recommended by the Bridge platform docs) ── */

/**
 * `world` groups levels (a campaign chapter, "todays-special", "endless",
 * "business"); `level` is the level number (or the Business day). Sent as
 * Bridge's `{ world, level }` options, strings as in the docs' example.
 */
export type LevelContext = { world: string; level: string };

/** The level currently being played, or null between levels. */
let openLevel: LevelContext | null = null;
let levelPausedSent = false;
/** When the open level started (ms), for the progression events' duration. */
let openLevelAt = 0;

/**
 * The progression funnel (telemetry guide): which level a player starts,
 * finishes or leaves. The platform's own level messages carry no level, so
 * these say WHERE players stop. `step_index` is the level number (the
 * Business day for "business"); `world` is a small fixed set.
 */
function progressionEvent(
  name: "progression_started" | "progression_completed" | "progression_abandoned",
  ctx: LevelContext,
): void {
  const index = Number(ctx.level);
  const data: AnalyticsData = { world: ctx.world, step_index: Number.isFinite(index) ? index : 0 };
  const duration = Math.max(0, Math.round((Date.now() - openLevelAt) / 1000));
  sendAnalyticsEvent(
    name,
    name === "progression_started" ? data : { ...data, duration_sec: duration },
  );
}

function sendPlatformMessage(message: string, ctx: LevelContext): void {
  void platformReady().then((b) => {
    try {
      void Promise.resolve(b?.platform.sendMessage(message, { ...ctx })).catch(() => {});
    } catch {
      // A platform that can't take the message is a silent no-op.
    }
  });
}

/** `level_started` — the player entered a level (campaign, Today's Special, Endless, a Business order). */
export function levelStarted(ctx: LevelContext): void {
  openLevel = { ...ctx };
  openLevelAt = Date.now();
  levelPausedSent = false;
  sendPlatformMessage("level_started", openLevel);
  progressionEvent("progression_started", openLevel);
}

/** `level_completed` — the level open since levelStarted was finished. Once per start. */
export function levelCompleted(): void {
  if (!openLevel) return;
  sendPlatformMessage("level_completed", openLevel);
  progressionEvent("progression_completed", openLevel);
  openLevel = null;
  levelPausedSent = false;
}

/** `level_paused` — the player opened the in-game pause menu during a level. */
export function levelPaused(): void {
  if (!openLevel || levelPausedSent) return;
  levelPausedSent = true;
  sendPlatformMessage("level_paused", openLevel);
}

/** `level_resumed` — the player left the pause menu back into the level. */
export function levelResumed(): void {
  if (!openLevel || !levelPausedSent) return;
  levelPausedSent = false;
  sendPlatformMessage("level_resumed", openLevel);
}

/**
 * Leaving a level without finishing it: no platform message (KnifeCraft has
 * no fail state), only the `progression_abandoned` analytics event.
 */
export function levelAbandoned(): void {
  if (openLevel) progressionEvent("progression_abandoned", openLevel);
  openLevel = null;
  levelPausedSent = false;
}

/* ── Pause + audio (required: subscribe to both) ─────────────────────── */

const pauseCallbacks = new Set<() => void>();
const resumeCallbacks = new Set<() => void>();
const audioCallbacks = new Set<(enabled: boolean) => void>();

function wireLifecycle(b: Bridge): void {
  b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, (isPaused) => {
    (isPaused ? pauseCallbacks : resumeCallbacks).forEach((cb) => cb());
  });
  b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, (isEnabled) => {
    audioCallbacks.forEach((cb) => cb(!!isEnabled));
  });
  // Bridge 2.5: after a login the cloud store may answer differently; the save is checked again (SaveManager.verifyNow).
  const storageEvent = b.EVENT_NAME.PLATFORM_STORAGE_AVAILABILITY_CHANGED;
  if (storageEvent) {
    try {
      (b.storage.on ?? b.platform.on).call(
        b.storage.on ? b.storage : b.platform,
        storageEvent,
        () => {
          storageCallbacks.forEach((cb) => cb());
        },
      );
    } catch {
      // an older Bridge without the event: the resume check still covers it
    }
  }
  // The event only fires on later changes — apply the starting state now.
  const enabled = !!b.platform.isAudioEnabled;
  audioCallbacks.forEach((cb) => cb(enabled));
}

const storageCallbacks = new Set<() => void>();
/** Called when the platform says its storage changed (a login, the cloud coming back). */
export function onPlatformStorageChange(cb: () => void): void {
  storageCallbacks.add(cb);
}

export function onPlatformPause(cb: () => void): void {
  pauseCallbacks.add(cb);
}

export function onPlatformResume(cb: () => void): void {
  resumeCallbacks.add(cb);
}

/** A host without a platform SDK (the test page, `webTestPage.ts`) pauses and resumes the game exactly as a platform does. Where there is a platform, only it decides. */
export function hostPause(paused: boolean): void {
  if (typeof window !== "undefined" && window.bridge) return;
  (paused ? pauseCallbacks : resumeCallbacks).forEach((cb) => cb());
}

/** The host platform's id from the Bridge (`youtube`, `playgama`, ...), or "" when there is no Bridge. */
export function platformId(): string {
  return typeof bridgeInstance?.platform.id === "string" ? bridgeInstance.platform.id : "";
}

/** YouTube Playables forbids in-game sharing prompts (certification, Design 6.1), so a share button is hidden there. */
export const sharingAllowed = (): boolean => platformId() !== "youtube";

export function isAudioEnabled(): boolean {
  return bridgeInstance ? !!bridgeInstance.platform.isAudioEnabled : true;
}

export function onAudioEnabledChange(cb: (enabled: boolean) => void): void {
  audioCallbacks.add(cb);
  if (bridgeInstance) cb(!!bridgeInstance.platform.isAudioEnabled);
}

/* ── Storage (required: never localStorage directly) ─────────────────── */

export const SAVE_KEY = "knifecraft_save";

/** The save string from Bridge storage (null if none yet). Null when there is no Bridge. */
export async function loadCloudSave(): Promise<string | null> {
  const b = await platformReady();
  if (!b) return null;
  const [value] = await b.storage.get([SAVE_KEY]);
  if (value === null || value === undefined) return null;
  return typeof value === "string" ? value : JSON.stringify(value);
}

export async function saveCloudSave(data: string): Promise<void> {
  const b = await platformReady();
  if (!b) return;
  await b.storage.set([SAVE_KEY], [data]);
}

/**
 * A copy of a save the game could not read (a broken migration, a malformed string), kept under its own key so the player's progress is never only
 * overwritten (audit 2026-11-18). Never read by the game: it is for support / a later repair.
 */
export async function saveCloudBackup(data: string): Promise<void> {
  const b = await platformReady();
  if (!b) return;
  await b.storage.set([`${SAVE_KEY}_backup`], [data]);
}

/** The leaderboard's id in playgama-bridge-config.json (the main one: YouTube takes only that). */
export const LEADERBOARD_ID = "reputation";
let sentScore = -1;
let latestScore = 0;
let scoreRetries = 0;
let scoreRetryTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * THE SCORE (developer 2026-11-29): the restaurant's total Reputation, read from the save (YouTube: the score sent must match the saved game).
 * Sent only where the platform has a leaderboard (YouTube and others show it themselves), only when the number changes, and never allowed to get
 * in the game's way. Developer 2026-12-04 (prepared for every platform): a score handed over BEFORE the platform has started is no longer dropped (it waits for
 * `platformReady`, and the newest number wins), and a failed send is tried again up to three times, 15 s, 30 s, 45 s apart, besides the next change.
 */
export function sendScore(value: number): void {
  const score = Math.floor(value);
  if (!(score > 0)) return;
  latestScore = score;
  void platformReady().then(flushScore);
}

function flushScore(): void {
  const boards = bridgeInstance?.leaderboards;
  if (!boards?.type || boards.type === "not_available") return;
  const score = latestScore;
  if (!(score > 0) || score === sentScore) return;
  sentScore = score;
  const failed = () => {
    sentScore = -1;
    if (scoreRetryTimer !== null || scoreRetries >= 3) return;
    scoreRetries += 1;
    scoreRetryTimer = setTimeout(() => {
      scoreRetryTimer = null;
      flushScore();
    }, 15_000 * scoreRetries);
  };
  try {
    void Promise.resolve(boards.setScore(LEADERBOARD_ID, score))
      .then(() => {
        scoreRetries = 0;
      })
      .catch(failed);
  } catch {
    failed();
  }
}

/** Sends the current score again (after the player signs in: a platform board takes scores only from a signed-in player). */
function resendScore(): void {
  sentScore = -1;
  // a signed-out player's sends may have used up the 3 retries; a fresh sign-in earns a fresh set
  scoreRetries = 0;
  if (scoreRetryTimer !== null) {
    clearTimeout(scoreRetryTimer);
    scoreRetryTimer = null;
  }
  flushScore();
}

/**
 * HOW THE PLAYER REACHES THE LEADERBOARD (developer 2026-12-04, a Playgama certification run: the game sent scores but had nothing to press; Bridge leaderboards docs):
 *   "in_game"      the game draws the board itself from `getEntries` (Yandex, Y8, a SaaS board)  -> "in_game"
 *   "native_popup" the platform's own overlay, opened by `showNativePopup`                        -> "popup"
 *   "native"       the platform draws it (YouTube, MSN...): the game only sends the score         -> "none"
 *   "not_available" or an older Bridge: there is no leaderboard, so no button                      -> "none"
 */
export type LeaderboardMode = "none" | "popup" | "in_game";

export function leaderboardMode(): LeaderboardMode {
  const boards = bridgeInstance?.leaderboards;
  if (boards?.type === "native_popup" && typeof boards.showNativePopup === "function")
    return "popup";
  if (boards?.type === "in_game" && typeof boards.getEntries === "function") return "in_game";
  return "none";
}

/** Opens the platform's own leaderboard overlay; false when it could not (never throws). */
export async function showLeaderboardPopup(): Promise<boolean> {
  const boards = (await platformReady())?.leaderboards;
  if (boards?.type !== "native_popup" || typeof boards.showNativePopup !== "function") return false;
  try {
    await Promise.resolve(boards.showNativePopup(LEADERBOARD_ID));
    return true;
  } catch {
    return false;
  }
}

/** The raw entries of the main leaderboard, or null when the platform could not answer (never throws; the caller shows a retry). */
export async function loadLeaderboardEntries(): Promise<unknown> {
  const boards = (await platformReady())?.leaderboards;
  if (boards?.type !== "in_game" || typeof boards.getEntries !== "function") return null;
  try {
    return await Promise.resolve(boards.getEntries(LEADERBOARD_ID));
  } catch {
    return null;
  }
}

/**
 * SIGN-IN FOR THE BOARD (developer 2026-12-04): on a platform whose board is for signed-in players (Yandex, Y8) an anonymous player cannot get on it. `canSignInForLeaderboard` is true
 * only where the board is drawn by the game (in_game), the platform supports a sign-in and the player is not signed in. The sign-in is started ONLY from the player's own tap
 * (Playgama 1.2.2: never at launch, never forced), a failed or cancelled one changes nothing, and after a success the score is sent again.
 */
export function canSignInForLeaderboard(): boolean {
  const p = bridgeInstance?.player;
  return (
    leaderboardMode() === "in_game" &&
    p?.isAuthorizationSupported === true &&
    p.isAuthorized !== true &&
    typeof p.authorize === "function"
  );
}

export async function signInForLeaderboard(): Promise<boolean> {
  const p = (await platformReady())?.player;
  if (!p || typeof p.authorize !== "function") return false;
  try {
    await Promise.resolve(p.authorize());
  } catch {
    return false;
  }
  resendScore();
  return true;
}

/** The platform's id of this player, only to mark their own row on the board (never stored, never sent anywhere). */
export function leaderboardPlayerId(): string {
  const id = bridgeInstance?.player?.id;
  return typeof id === "string" || typeof id === "number" ? String(id) : "";
}

/* ── Ads ─────────────────────────────────────────────────────────────────
 * Same rules as the YouTube build:
 *  - NO TIMEOUT ON THE REWARD. A reward is earned only when Bridge reports
 *    the rewarded ad's state `rewarded` — never because it closed or time passed.
 *  - One ad at a time (REQUEST LOCK), so a double tap can't open two.
 *  - A SCREEN BLOCK mutes and shields the game while the ad is up; if an ad
 *    never answers it is lifted after AD_UI_RELEASE_MS (never grants anything).
 *  - If an ad never even STARTS (no state change at all within
 *    AD_START_TIMEOUT_MS — e.g. the platform's own interval skipped it), the
 *    request ends as "not shown". Once an ad has started there is no limit.
 * Bridge fires the platform pause/audio events around ads; onAdActiveChange
 * lets PauseManager wake the game if a platform forgets to resume.
 */

export const AD_UI_RELEASE_MS = 120_000;
export const AD_START_TIMEOUT_MS = 30_000;

let adInFlight = false;
let adBlocking = false;
let lastAdSettledAt = 0;
const adActiveListeners = new Set<(active: boolean) => void>();

function setAdBlocking(active: boolean): void {
  if (adBlocking === active) return;
  adBlocking = active;
  if (!active) lastAdSettledAt = Date.now();
  adActiveListeners.forEach((l) => l(active));
}

function beginAd(releaseLockOnTimeout: boolean): { end: () => void } {
  adInFlight = true;
  setAdBlocking(true);
  let ended = false;
  const guard = setTimeout(() => {
    if (ended) return;
    setAdBlocking(false);
    if (releaseLockOnTimeout) adInFlight = false;
  }, AD_UI_RELEASE_MS);
  return {
    end: () => {
      if (ended) return;
      ended = true;
      clearTimeout(guard);
      adInFlight = false;
      setAdBlocking(false);
    },
  };
}

export function isAdActive(): boolean {
  return adBlocking;
}

export function isAdRequestPending(): boolean {
  return adInFlight;
}

export function lastAdSettledTime(): number {
  return lastAdSettledAt;
}

export function onAdActiveChange(cb: (active: boolean) => void): () => void {
  adActiveListeners.add(cb);
  return () => adActiveListeners.delete(cb);
}

export function interstitialAdsAvailable(): boolean {
  return !!bridgeInstance?.advertisement.isInterstitialSupported;
}

export function rewardedAdsAvailable(): boolean {
  return !!bridgeInstance?.advertisement.isRewardedSupported;
}

export type InterstitialResult = "requested" | "unavailable" | "busy" | "failed";

/** Shows an interstitial at a natural break. Never throws, never blocks the caller. */
export async function requestInterstitialAd(
  placement: InterstitialPlacement = INTERSTITIAL_PLACEMENT,
): Promise<InterstitialResult> {
  const b = bridgeInstance;
  if (!b || !b.advertisement.isInterstitialSupported) return "unavailable";
  if (adInFlight) return "busy";
  const ad = beginAd(true);
  const result = await new Promise<InterstitialResult>((resolve) => {
    let started = false;
    let done = false;
    const finish = (r: InterstitialResult) => {
      if (done) return;
      done = true;
      clearTimeout(noStart);
      b.advertisement.off?.(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onState);
      resolve(r);
    };
    const onState = (state: string) => {
      if (state === "loading" || state === "opened") started = true;
      else if (state === "closed") finish("requested");
      else if (state === "failed") finish("failed");
    };
    const noStart = setTimeout(() => {
      if (!started) finish("failed");
    }, AD_START_TIMEOUT_MS);
    b.advertisement.on(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onState);
    try {
      b.advertisement.showInterstitial(placement);
    } catch {
      finish("failed");
    }
  });
  ad.end();
  return result;
}

export type RewardedResult =
  | { status: "rewarded" }
  | { status: "not-rewarded" }
  | { status: "failed" }
  | { status: "busy" }
  | { status: "unavailable" };

/**
 * Shows the rewarded ad and waits — with no limit once it has started — for
 * Bridge's outcome: `rewarded` only when the state `rewarded` was reported
 * before the ad closed. `rewardId` is the game's own transaction id (for the
 * caller's ledger); the platform gets the stable placement of the spot
 * (AD_PLACEMENT), never a per-offer id.
 */
export async function requestRewardedAd(
  rewardId: string,
  placement: RewardedPlacement = REWARDED_PLACEMENT,
): Promise<RewardedResult> {
  void rewardId;
  const b = bridgeInstance;
  if (!b || !b.advertisement.isRewardedSupported) return { status: "unavailable" };
  if (adInFlight) return { status: "busy" };
  const ad = beginAd(false);
  const result = await new Promise<RewardedResult>((resolve) => {
    let started = false;
    let earned = false;
    let done = false;
    const finish = (r: RewardedResult) => {
      if (done) return;
      done = true;
      clearTimeout(noStart);
      b.advertisement.off?.(b.EVENT_NAME.REWARDED_STATE_CHANGED, onState);
      resolve(r);
    };
    const onState = (state: string) => {
      if (state === "loading" || state === "opened") started = true;
      else if (state === "rewarded") {
        started = true;
        earned = true;
      } else if (state === "closed") {
        finish(earned ? { status: "rewarded" } : { status: "not-rewarded" });
      } else if (state === "failed") {
        finish(earned ? { status: "rewarded" } : { status: "failed" });
      }
    };
    const noStart = setTimeout(() => {
      if (!started) finish({ status: "failed" });
    }, AD_START_TIMEOUT_MS);
    b.advertisement.on(b.EVENT_NAME.REWARDED_STATE_CHANGED, onState);
    try {
      b.advertisement.showRewarded(placement);
    } catch {
      finish({ status: "failed" });
    }
  });
  ad.end();
  // A rewarded ad the player chose to watch leaves the next interstitial a quiet spell (ads/adPacing.ts).
  if (result.status === "rewarded" || result.status === "not-rewarded") noteRewardedAdEnded();
  return result;
}
