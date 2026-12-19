/**
 * INTERSTITIAL_POLICY: the one gate every interstitial request passes through.
 *
 * RULE CHANGE (developer 2026-12-19, YouTube / Mediacube fork; plan docs/planning/INTERSTITIAL-ADS-PLAN-2026-12-19.md): on 2026-11-19 this gate lost its own timers and counters
 * because Playgama's Bridge decides when an ad shows. YouTube's SDK says only "requests an interstitial ad to be shown, makes no guarantees", and its certification pages give no
 * frequency limit, so on THIS build nothing else spaces the ads. The pacing is back, in `adPacing.ts` (5 finished services, a 4-minute-old session, 4 minutes between ads, 3 minutes
 * of quiet after a rewarded ad, 3 a session, never after a loss). The Playgama build keeps its own policy.
 *
 * Called only from explicit player actions at natural break points (never from render or an effect), each with a stable `transitionId` naming that one transition (e.g.
 * "level-finish:level-12:<session>"). It guards against mistakes and against frequency:
 *  - a transitionId is handled at most once, so a re-render, a repeated click or navigating back and forth can't request the same ad twice;
 *  - never while another ad is active, never without the platform's ads API;
 *  - the pacing rules of `adPacing.ts`.
 * State is per session, in memory: nothing is saved. A missing, failed, skipped or unshown ad changes nothing: the caller has already moved on.
 */
import {
  adNow,
  adServicesDone,
  adSessionStartedAt,
  lastRewardedAdAt,
  pacingRefusal,
  type PacingRefusal,
} from "./adPacing";
import {
  INTERSTITIAL_PLACEMENT,
  interstitialAdsAvailable,
  isAdActive,
  requestInterstitialAd,
  type InterstitialPlacement,
} from "../PlayablesSDK";

export type InterstitialPolicyState = {
  /** transitionIds already handled this session. */
  handled: Set<string>;
  /** Interstitials asked for this session, and when the last one was (adPacing.ts). */
  shown: number;
  lastShownAt: number | null;
};

export type InterstitialDecision =
  | { show: true }
  | {
      show: false;
      reason: "duplicate" | "adActive" | "unavailable" | PacingRefusal;
    };

export type InterstitialInput = {
  transitionId: string;
  adActive: boolean;
  available: boolean;
  now: number;
  sessionStartedAt: number;
  services: number;
  lastRewardedAt: number | null;
  /** A result: true after a win, false after a loss; null for a level or day that simply ended. */
  won: boolean | null;
};

/** Pure decision + the state it leaves behind (the caller keeps the state). */
export function decideInterstitial(
  state: InterstitialPolicyState,
  input: InterstitialInput,
): { decision: InterstitialDecision; state: InterstitialPolicyState } {
  if (state.handled.has(input.transitionId)) {
    return { decision: { show: false, reason: "duplicate" }, state };
  }
  const handled = new Set(state.handled).add(input.transitionId);
  const no = (reason: Exclude<InterstitialDecision, { show: true }>["reason"]) => ({
    decision: { show: false as const, reason },
    state: { ...state, handled },
  });
  if (!input.available) return no("unavailable");
  if (input.adActive) return no("adActive");
  const refused = pacingRefusal(state, input);
  if (refused) return no(refused);
  return {
    decision: { show: true },
    state: { handled, shown: state.shown + 1, lastShownAt: input.now },
  };
}

let policyState: InterstitialPolicyState = { handled: new Set(), shown: 0, lastShownAt: null };

/**
 * Records one natural transition and, when the pacing allows it, asks the platform for an interstitial at `placement`; the platform decides whether it really shows.
 * Fire-and-forget: never awaited by navigation, never throws, returns the decision for QA.
 */
export function maybeShowInterstitial(
  transitionId: string,
  placement: InterstitialPlacement = INTERSTITIAL_PLACEMENT,
  /** A result card: true after a win. Never true-by-default: a loss never asks (adPacing.ts). Omit for a level or day that simply ended. */
  won: boolean | null = null,
): InterstitialDecision {
  const { decision, state } = decideInterstitial(policyState, {
    transitionId,
    adActive: isAdActive(),
    available: interstitialAdsAvailable(),
    now: adNow(),
    sessionStartedAt: adSessionStartedAt(),
    services: adServicesDone(),
    lastRewardedAt: lastRewardedAdAt(),
    won,
  });
  policyState = state;
  if (decision.show) void requestInterstitialAd(placement).catch(() => undefined);
  return decision;
}
