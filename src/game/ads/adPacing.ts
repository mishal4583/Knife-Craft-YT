/**
 * AD PACING (developer 2026-12-19, plan docs/planning/INTERSTITIAL-ADS-PLAN-2026-12-19.md, releases A0 to A2): how often and when this build may ASK YouTube for an interstitial.
 *
 * YouTube's certification pages (Monetization 2.2) allow an interstitial only at a natural transition between two different screens, never during play or between two screens of
 * the same content, and publish NO frequency limit; Mediacube advises not before level 4-5. So the pacing is the game's own on this fork (RULE CHANGE: the Playgama rule "the game
 * adds no timer or counter of its own" applied to the Playgama Bridge only, CLAUDE.md YouTube block). Every number is here, in one place, so a retention reading can loosen or tighten one:
 *
 *  - not before `minServices` services are finished (a new player, the pre-roll YouTube already plays at launch, the first-minute hooks);
 *  - not before the session is `minSessionMs` old;
 *  - at least `minGapMs` after the previous interstitial (so a service that also closes the business day asks once);
 *  - `afterRewardedMs` of quiet after a rewarded ad the player chose to watch;
 *  - at most `sessionCap` a session;
 *  - never after a loss (`won === false`).
 *
 * Pure decision plus a little in-memory state (never saved: nothing here is a save field, money or a ledger entry). The clock is read in ONE place, `adNow()`, and handed in.
 */
export const AD_PACING = {
  minServices: 5,
  minSessionMs: 4 * 60_000,
  minGapMs: 4 * 60_000,
  afterRewardedMs: 3 * 60_000,
  sessionCap: 3,
} as const;

export type PacingRefusal = "services" | "session" | "gap" | "afterRewarded" | "cap" | "loss";

export type PacingState = { shown: number; lastShownAt: number | null };

export type PacingInput = {
  now: number;
  sessionStartedAt: number;
  /** Campaign services finished (the restaurant level reached minus one). */
  services: number;
  lastRewardedAt: number | null;
  /** A result: true after a win, false after a loss; null for a level or day that simply ended. */
  won: boolean | null;
};

/** Why a break may NOT ask for an interstitial now, or null when it may. First match wins; the order is the order a player would feel it. */
export function pacingRefusal(state: PacingState, input: PacingInput): PacingRefusal | null {
  if (input.won === false) return "loss";
  if (input.services < AD_PACING.minServices) return "services";
  if (input.now - input.sessionStartedAt < AD_PACING.minSessionMs) return "session";
  if (state.shown >= AD_PACING.sessionCap) return "cap";
  if (state.lastShownAt !== null && input.now - state.lastShownAt < AD_PACING.minGapMs)
    return "gap";
  if (input.lastRewardedAt !== null && input.now - input.lastRewardedAt < AD_PACING.afterRewardedMs)
    return "afterRewarded";
  return null;
}

// ── The session's own memory (in memory only) ────────────────────────────────

const startedAt = Date.now();
let servicesDone = 0;
let rewardedAt: number | null = null;

/** The one place the clock is read. */
export const adNow = (): number => Date.now();
export const adSessionStartedAt = (): number => startedAt;

/** App tells the pacing how many services the player has finished (whenever the save changes). */
export function setAdServicesDone(n: number): void {
  servicesDone = Math.max(0, Math.floor(n));
}
export const adServicesDone = (): number => servicesDone;

/** A rewarded ad the player chose to watch just ended (shown or not): the next interstitial waits `afterRewardedMs`. */
export function noteRewardedAdEnded(): void {
  rewardedAt = adNow();
}
export const lastRewardedAdAt = (): number | null => rewardedAt;
