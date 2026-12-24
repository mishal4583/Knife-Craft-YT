import { useRef, useState } from "react";
import type { GameAdSpot, GameAdsApi } from "@/game/ads/gameAds";

/** The painted mark on an offer (Codex, developer 2026-12-20, `public/ads/`): what the ad gives, not just "an ad". */
const AD_ICON: Partial<Record<GameAdSpot, "time" | "continue" | "double" | "power">> = {
  fridge_sort_time: "time",
  stockroom_time: "time",
  inspection_time: "time",
  van_time: "time",
  car_park_continue: "continue",
  dessert_run_help: "continue",
  festival_boost: "continue",
  festival_double: "double",
  festival_helper: "power",
  festival_power: "power",
  festival_rescue: "power",
};
const adIconUrl = (spot: GameAdSpot) =>
  `${import.meta.env.BASE_URL}ads/ad-${AD_ICON[spot] ?? "play"}.webp`;

/**
 * One optional rewarded offer inside a mini-game (game/ads/gameAds.ts). The button says what it gives before the ad; it renders nothing when the
 * offer is not open; the reward runs only when the platform said "rewarded". A failed ad says so, and the game's own "Try again" is still there.
 */
export function GameAdButton({
  ads,
  spot,
  title,
  note,
  stage,
  target,
  onRewarded,
}: {
  ads: GameAdsApi;
  spot: GameAdSpot;
  title: string;
  note: string;
  stage?: number;
  /** What the reward is applied to (the Second Floor machine of a free polish). */
  target?: string;
  onRewarded: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // decided as the card opens, so watching (which uses one up) never makes the button vanish under the finger
  const open = useRef(ads.offer(spot)).current;
  if (!open) return null;
  return (
    <div className="mt-2 w-full">
      <button
        type="button"
        disabled={busy}
        data-testid={`game-ad-${spot}`}
        data-ad-rep=""
        className="min-h-12 w-full rounded-2xl border-2 border-[#e0a63c] bg-[linear-gradient(180deg,#fff0bf,#ffd87a)] px-3 py-1.5 font-ui text-walnut-dark shadow-soft disabled:opacity-60"
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          const result = await ads.watch(spot, stage, target);
          setBusy(false);
          if (result === "ok") onRewarded();
          else setFailed(true);
        }}
      >
        <span className="flex items-center gap-2.5 text-left">
          <img
            src={adIconUrl(spot)}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-9 w-9 shrink-0 object-contain"
            data-testid="game-ad-icon"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-black leading-tight">Watch an ad: {title}</span>
            <span className="block text-[12px] font-bold leading-tight text-walnut/75">{note}</span>
          </span>
        </span>
      </button>
      {failed ? (
        <p className="mt-1 font-ui text-[12px] font-bold text-walnut/70">
          No ad right now. You can still try again.
        </p>
      ) : null}
    </div>
  );
}
