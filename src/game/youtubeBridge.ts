/**
 * YOUTUBE PLAYABLES ADAPTER (the YouTube / Mediacube build only; developer 2026-12-04).
 *
 * This build is published on YouTube Playables, which has its own SDK (`ytgame`, loaded from
 * https://www.youtube.com/game_api/v1 in index.html) and no Playgama Bridge. Instead of rewriting the game's platform layer (`PlayablesSDK.ts`:
 * its save retries, ad state machine and score retries are tested by many QA suites), this file presents `ytgame` to it as the small Bridge surface
 * it already speaks. `PlayablesSDK.ts` stays the only file that uses `window.bridge`; this file is the only one that touches `ytgame`.
 *
 * What maps to what (YouTube Playables certification, Integration requirements 1-6):
 *   firstFrameReady()          called as soon as this is installed (the loading splash is already painted by index.html)
 *   gameReady()                the game's `game_ready` message (it is sent only once the first screen is interactive)
 *   saveData / loadData        Bridge storage get / set. ONE string holds every key as a JSON object; loadData finishes before any saveData;
 *                              the string stays under 3 MiB (the optional backup key is dropped first when it would not fit)
 *   isAudioEnabled / on...     Bridge audio state (the game's audio follows YouTube's mute; no in-game mute is added)
 *   onPause / onResume         Bridge pause state (the game stops everything while paused; no Page Visibility API)
 *   ads.requestInterstitialAd  Bridge interstitial, ads.requestRewardedAd(placement) Bridge rewarded (the placement is a fixed id, never user data)
 *   engagement.sendScore       Bridge leaderboard `native` (YouTube draws it; the game only sends the best score)
 *   system.getLanguage         the platform language (the game's text stays English; English is required)
 *   health.logError / Warning  an uncaught error / an unhandled promise rejection is reported to YouTube (no text, no ids; at most 20 a session)
 *
 * Outside the Playables environment (a browser tab, a test) `ytgame` is absent or reports `IN_PLAYABLES_ENV` false: nothing is installed and the game
 * plays on plain localStorage, as before.
 */

type YtGame = {
  IN_PLAYABLES_ENV?: boolean;
  game: {
    firstFrameReady: () => void;
    gameReady: () => void;
    loadData: () => Promise<string>;
    saveData: (data: string) => Promise<void>;
  };
  system: {
    isAudioEnabled: () => boolean;
    onAudioEnabledChange: (cb: (enabled: boolean) => void) => unknown;
    onPause: (cb: () => void) => unknown;
    onResume: (cb: () => void) => unknown;
    getLanguage: () => Promise<string>;
  };
  ads: {
    requestInterstitialAd: () => Promise<void>;
    requestRewardedAd: (rewardId: string) => Promise<boolean>;
  };
  engagement: {
    sendScore: (score: { value: number }) => Promise<void>;
  };
  /** Best-effort and rate-limited by YouTube; older SDKs may not have it. */
  health?: {
    logError: () => void;
    logWarning: () => void;
  };
};

/** YouTube accepts at most 3 MiB per save string; a margin is kept for the JSON wrapper. */
export const YT_SAVE_LIMIT_BYTES = 3 * 1024 * 1024 - 16 * 1024;

const EVENT = {
  PAUSE_STATE_CHANGED: "pause_state_changed",
  AUDIO_STATE_CHANGED: "audio_state_changed",
  INTERSTITIAL_STATE_CHANGED: "interstitial_state_changed",
  REWARDED_STATE_CHANGED: "rewarded_state_changed",
} as const;

const byteLength = (s: string): number =>
  typeof TextEncoder !== "undefined" ? new TextEncoder().encode(s).length : s.length * 2;

/** Parses what loadData returned: "" (a new player) or anything that is not a JSON object means an empty store. */
export function parseStore(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "string" || raw === "") return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** The string to hand to saveData: every key as one JSON object, the backup key dropped when the whole would not fit. */
export function serializeStore(store: Record<string, unknown>): string {
  let text = JSON.stringify(store);
  if (byteLength(text) <= YT_SAVE_LIMIT_BYTES) return text;
  const lean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(store)) if (!key.endsWith("_backup")) lean[key] = value;
  text = JSON.stringify(lean);
  return text;
}

/** Builds the Bridge-shaped object over a `ytgame`. Exported so the QA can drive it with a stand-in `ytgame`. */
export function makeYouTubeBridge(yt: YtGame): NonNullable<Window["bridge"]> {
  const listeners = new Map<string, Set<(value: never) => void>>();
  const emit = (event: string, value: unknown): void => {
    listeners.get(event)?.forEach((cb) => {
      try {
        (cb as (v: unknown) => void)(value);
      } catch {
        // one listener's error never stops the others
      }
    });
  };
  const on = (event: string, cb: (value: never) => void): void => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)!.add(cb);
  };
  const off = (event: string, cb: (value: never) => void): void => {
    listeners.get(event)?.delete(cb);
  };

  let store: Record<string, unknown> = {};
  let loaded: Promise<void> | null = null;
  let language = "en";

  const bridge = {
    initialize: async (): Promise<void> => {
      if (!loaded) {
        loaded = (async () => {
          yt.system.onPause(() => emit(EVENT.PAUSE_STATE_CHANGED, true));
          yt.system.onResume(() => emit(EVENT.PAUSE_STATE_CHANGED, false));
          yt.system.onAudioEnabledChange((enabled) => emit(EVENT.AUDIO_STATE_CHANGED, !!enabled));
          try {
            const tag = await yt.system.getLanguage();
            if (typeof tag === "string" && tag.length >= 2)
              language = tag.slice(0, 2).toLowerCase();
          } catch {
            // the language is not needed: the game's text is English
          }
          // loadData MUST finish before any saveData (a save made before it is refused, and would otherwise overwrite the player's progress)
          store = parseStore(await yt.game.loadData());
        })();
      }
      try {
        await loaded;
      } catch (error) {
        loaded = null; // a failed first load is tried again, never treated as an empty save
        throw error;
      }
    },
    EVENT_NAME: EVENT,
    platform: {
      id: "youtube",
      get language() {
        return language;
      },
      get isAudioEnabled() {
        return yt.system.isAudioEnabled();
      },
      sendMessage: (message: string): void => {
        // only `game_ready` has a YouTube call; the level messages are Bridge-only
        if (message === "game_ready") yt.game.gameReady();
      },
      on: (event: string, handler: (value: boolean) => void) => on(event, handler as never),
    },
    leaderboards: {
      type: "native",
      setScore: (_id: string, score: number) => yt.engagement.sendScore({ value: score }),
    },
    storage: {
      get: async (keys: string[]): Promise<unknown[]> => keys.map((key) => store[key] ?? null),
      set: async (keys: string[], values: unknown[]): Promise<void> => {
        const next = { ...store };
        keys.forEach((key, i) => {
          next[key] = values[i];
        });
        await yt.game.saveData(serializeStore(next));
        store = next; // the cache follows only a save that really went through
      },
    },
    advertisement: {
      isInterstitialSupported: true,
      isRewardedSupported: true,
      showInterstitial: (): void => {
        emit(EVENT.INTERSTITIAL_STATE_CHANGED, "loading");
        // The ads API is for paid / partner games, and Premium viewers and some regions get none: a missing function or a refusal is a plain "failed", never an error.
        askYouTube(() => yt.ads.requestInterstitialAd()).then(
          () => {
            emit(EVENT.INTERSTITIAL_STATE_CHANGED, "opened");
            emit(EVENT.INTERSTITIAL_STATE_CHANGED, "closed");
          },
          () => emit(EVENT.INTERSTITIAL_STATE_CHANGED, "failed"),
        );
      },
      showRewarded: (placement?: string): void => {
        emit(EVENT.REWARDED_STATE_CHANGED, "loading");
        askYouTube(() => yt.ads.requestRewardedAd(placement || "reward")).then(
          (earned) => {
            if (earned) emit(EVENT.REWARDED_STATE_CHANGED, "rewarded");
            emit(EVENT.REWARDED_STATE_CHANGED, "closed");
          },
          () => emit(EVENT.REWARDED_STATE_CHANGED, "failed"),
        );
      },
      on: (event: string, handler: (state: string) => void) => on(event, handler as never),
      off: (event: string, handler: (state: string) => void) => off(event, handler as never),
    },
  };
  return bridge as unknown as NonNullable<Window["bridge"]>;
}

/** Runs one SDK call so that a missing function or a synchronous throw becomes a rejected promise (the game then reads it as "no ad"). */
function askYouTube<T>(call: () => Promise<T>): Promise<T> {
  try {
    return call();
  } catch (error) {
    return Promise.reject(error);
  }
}

/** Tells YouTube's game-health log about uncaught errors (the SDK takes no details; it is rate-limited on its side, and capped here too). */
export const HEALTH_REPORT_CAP = 20;
function reportHealth(yt: YtGame): void {
  const health = yt.health;
  if (!health) return;
  let sent = 0;
  const send = (kind: "logError" | "logWarning") => {
    if (sent >= HEALTH_REPORT_CAP) return;
    sent += 1;
    try {
      health[kind]();
    } catch {
      // logging must never become an error of its own
    }
  };
  window.addEventListener("error", () => send("logError"));
  window.addEventListener("unhandledrejection", () => send("logWarning"));
}

/** Inside YouTube Playables (not a plain browser tab). */
export const inPlayables = (): boolean =>
  (window as unknown as { ytgame?: YtGame }).ytgame?.IN_PLAYABLES_ENV === true;

/** Called first thing at boot (main.tsx): installs the adapter inside Playables, does nothing anywhere else. */
export function installYouTubeBridge(): void {
  if (typeof window === "undefined" || window.bridge) return;
  const yt = (window as unknown as { ytgame?: YtGame }).ytgame;
  if (!yt || yt.IN_PLAYABLES_ENV !== true) return;
  window.bridge = makeYouTubeBridge(yt);
  reportHealth(yt);
  try {
    // the loading splash is already on screen (index.html paints it before any script)
    yt.game.firstFrameReady();
  } catch {
    // a platform that cannot take it is a silent no-op
  }
}
