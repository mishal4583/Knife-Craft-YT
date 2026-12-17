import type { GameAdSpot, GameAdsApi } from "@/game/ads/gameAds";
import { GameAdButton } from "./GameAdButton";

/**
 * "Time's up" with an optional rewarded way on (developer 2026-12-17, docs/planning/GAME-ADS-AND-HELPERS-PLAN-2026-12-17.md): the timed sort games stop
 * here when the clock reaches zero, ONLY when the offer is open (not a practice or first-ever round, ads left today). "See my result" is always there
 * and ends the round exactly as a time-out always did. The ad gives time only: the stars still come from what the player sorts.
 */
export function TimeUpCard({
  ads,
  spot,
  seconds,
  onExtend,
  onResult,
}: {
  ads: GameAdsApi;
  spot: GameAdSpot;
  seconds: number;
  /** The platform said "rewarded": the game gives `seconds` more and plays on. */
  onExtend: () => void;
  /** The player took the result as it is. */
  onResult: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-black/70 p-5"
      data-testid="timeup-card"
      role="dialog"
      aria-label="Time's up"
    >
      <div className="w-full max-w-[340px] rounded-3xl border-2 border-[#e0a63c] bg-ivory p-4 text-center shadow-soft">
        <p className="font-display text-[22px] font-extrabold text-walnut-dark">Time's up</p>
        <p className="mt-1 font-ui text-[13px] font-bold text-walnut/75">
          Take what you sorted, or get {seconds} more seconds.
        </p>
        <GameAdButton
          ads={ads}
          spot={spot}
          title={`+${seconds} seconds`}
          note="Keep everything where it is"
          onRewarded={onExtend}
        />
        <button
          type="button"
          onClick={onResult}
          data-testid="timeup-result"
          className="mt-2 min-h-12 w-full rounded-2xl bg-[#557b47] px-3 py-2 font-ui text-[15px] font-black text-white"
        >
          See my result
        </button>
      </div>
    </div>
  );
}
