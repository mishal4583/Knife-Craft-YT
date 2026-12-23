import type { GameAdSpot, GameAdsApi } from "@/game/ads/gameAds";
import { GameAdButton } from "./GameAdButton";
import { fitCard } from "../common/useFitScale";
import { ToonDialog, ToonDlgButton } from "../toon/ToonDialog";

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
      className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-black/70 p-4"
      data-testid="timeup-card"
      role="dialog"
      aria-label="Time's up"
    >
      <ToonDialog
        title="Time's up"
        emblem="timer"
        maxWidth={340}
        inline
        ref={fitCard}
        className="kc-fit m-auto"
      >
        <p className="td-note">Take what you sorted, or get {seconds} more seconds.</p>
        <GameAdButton
          ads={ads}
          spot={spot}
          title={`+${seconds} seconds`}
          note="Keep everything where it is"
          onRewarded={onExtend}
        />
        <div className="td-buttons">
          <ToonDlgButton look="green" onClick={onResult} testId="timeup-result">
            See my result
          </ToonDlgButton>
        </div>
      </ToonDialog>
    </div>
  );
}
