import { useEffect, useRef, useState } from "react";
import type { SaveData } from "@/game/SaveManager";
import { completedCampaignLevels, rankChange, cityRanking } from "@/game/restaurant/cityRanking";
import { adReputationLeft, extraReputation, REPUTATION } from "@/game/restaurant/reputation";
import { celebrationFor, type Celebration } from "@/game/restaurant/celebrations";
import { rivalChefOf, chefSays } from "@/game/restaurant/rivalChefs";

const TOAST_MS = 2600;

/**
 * The news of City Reputation (developer 2026-11-29), in ONE place for every source:
 *  - a small "+N reputation" pill whenever the save gains some (a game, a festival, a dare, an ad, the gift...);
 *  - a climb in the city that did NOT come from finishing a level (that one has its own card) gets the same Congratulations card, at the next
 *    calm moment;
 *  - tells the stylesheet whether a rewarded ad still counts today, so every ad button can say what it also gives (`[data-ad-rep]`).
 */
export function ReputationNews({
  save,
  calm,
  onClimb,
}: {
  save: SaveData;
  /** Nothing else is on the screen: a card may open. */
  calm: boolean;
  onClimb: (card: Celebration) => void;
}) {
  const seen = useRef<SaveData | null>(null);
  const climbFrom = useRef<SaveData | null>(null);
  const [gained, setGained] = useState({ points: 0, key: 0 });
  const [, setTick] = useState(0);

  useEffect(() => {
    const before = seen.current;
    seen.current = save;
    if (!before || before === save) return;
    const more = extraReputation(save) - extraReputation(before);
    if (more > 0) setGained((g) => ({ points: more, key: g.key + 1 }));
    if (
      completedCampaignLevels(save) === completedCampaignLevels(before) &&
      cityRanking(save).rank < cityRanking(before).rank
    ) {
      climbFrom.current ??= before;
      setTick((n) => n + 1);
    }
  }, [save]);

  useEffect(() => {
    if (!gained.points) return;
    const t = window.setTimeout(() => setGained((g) => ({ ...g, points: 0 })), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [gained.key, gained.points]);

  useEffect(() => {
    if (!calm || !climbFrom.current) return;
    const rise = rankChange(climbFrom.current, save);
    climbFrom.current = null;
    if (!rise) return;
    const last = rise.passed[rise.passed.length - 1];
    const chef = last ? rivalChefOf(last.id) : undefined;
    const card = celebrationFor({
      rank: {
        from: rise.from,
        to: rise.to,
        passed: rise.passed.map((r) => `${r.emoji} ${r.name}`).join(", "),
        ...(chef ? { rival: chefSays(chef, "beaten") } : {}),
        ...(last ? { rivalId: last.id } : {}),
      },
      popularity: null,
      spotlessStreak: 0,
    });
    if (card) onClimb(card);
  });

  useEffect(() => {
    document.documentElement.dataset["adReputation"] =
      adReputationLeft(save, new Date()) > 0 ? "on" : "off";
    document.documentElement.style.setProperty("--ad-reputation", `"+${REPUTATION.AD} reputation"`);
  }, [save]);

  if (!gained.points) return null;
  return (
    <div
      key={gained.key}
      role="status"
      data-testid="reputation-toast"
      className="pointer-events-none fixed left-1/2 top-2 z-[80] flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-gold/70 bg-walnut-dark/95 px-3 py-1.5 font-ui text-[13px] font-extrabold text-gold shadow-lift"
    >
      <img src={`${import.meta.env.BASE_URL}icons/star.webp`} alt="" className="h-5 w-5" />+
      {gained.points} reputation
    </div>
  );
}
