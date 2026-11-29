import { useEffect, useRef, useState } from "react";
import type { SaveData } from "@/game/SaveManager";
import { badgesOf, type EarnedBadge } from "@/game/progression/skillBadges";
import { badgeCelebration } from "@/game/progression/badgeCards";
import type { Celebration } from "@/game/restaurant/celebrations";

const TOAST_MS = 4200;
/** A moment after the screen is calm, so a card that is just opening (a climb in the city) goes first. */
const CALM_MS = 500;

/**
 * The news of the Skill Badges (developer 2026-11-29): a tier earned gets the Congratulations card at the next calm moment, several at once share
 * one card. A save from before badges is read once (`onFirstRead`) and only says how many it already holds, without a card for each.
 */
export function BadgeNews({
  save,
  calm,
  onFirstRead,
  onWelcomed,
  onCard,
  onEarned,
}: {
  save: SaveData;
  calm: boolean;
  /** Write the save once, so its badges are read (App `persist` does the reading). */
  onFirstRead: () => void;
  /** The "already earned" message is up: forget it in the save. */
  onWelcomed: () => void;
  onCard: (card: Celebration) => void;
  onEarned: (earned: EarnedBadge) => void;
}) {
  const seen = useRef<SaveData | null>(null);
  const waiting = useRef<EarnedBadge[]>([]);
  const [already, setAlready] = useState(0);
  const [tick, setTick] = useState(0);
  const unread = !save.business.badges;

  useEffect(() => {
    if (unread) onFirstRead();
    // once for a save that has never been read
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);

  useEffect(() => {
    const before = seen.current;
    seen.current = save;
    // (a save read for the first time earns without cards: its one message is below)
    if (!before || before === save || !save.business.badges || !before.business.badges) return;
    const now = badgesOf(save).got;
    const had = badgesOf(before).got;
    const fresh = Object.entries(now).flatMap(([id, tier]) =>
      tier > (had[id] ?? 0) ? [{ id, tier }] : [],
    );
    if (fresh.length === 0) return;
    for (const e of fresh) onEarned(e);
    waiting.current = [
      ...waiting.current.filter((w) => !fresh.some((f) => f.id === w.id)),
      ...fresh,
    ];
    setTick((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onEarned only reports
  }, [save]);

  useEffect(() => {
    if (!calm || waiting.current.length === 0) return;
    const t = window.setTimeout(() => {
      const card = badgeCelebration(waiting.current);
      waiting.current = [];
      if (card) onCard(card);
    }, CALM_MS);
    return () => window.clearTimeout(t);
  }, [calm, tick, onCard]);

  // said once, wherever the first reading happened (any write can be the first, even one made while loading), and only on a calm home
  // screen: not behind the loading screen, where nobody would see it
  const welcome = save.business.badges?.welcome ?? 0;
  useEffect(() => {
    if (!welcome || !calm) return;
    setAlready(welcome);
    onWelcomed();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each welcome
  }, [welcome, calm]);

  useEffect(() => {
    if (!already) return;
    const t = window.setTimeout(() => setAlready(0), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [already]);

  if (!already) return null;
  return (
    <div
      role="status"
      data-testid="badges-already"
      className="pointer-events-none fixed left-1/2 top-12 z-[80] w-max max-w-[92vw] -translate-x-1/2 rounded-full border border-gold/70 bg-walnut-dark/95 px-3 py-1.5 text-center font-ui text-[12.5px] font-extrabold text-gold shadow-lift"
    >
      {already} skill {already === 1 ? "badge" : "badges"} already earned · see Achievements
    </div>
  );
}
