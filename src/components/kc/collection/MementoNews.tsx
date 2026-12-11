import { useEffect, useRef, useState } from "react";
import type { SaveData } from "@/game/SaveManager";
import { collectionOf } from "@/game/collection/collection";
import { championCelebration } from "@/game/collection/mementoCards";
import { MEMENTOS } from "@/game/collection/mementoList";
import type { Celebration } from "@/game/restaurant/celebrations";

/**
 * A moment after the screen is calm, LONGER than BadgeNews' 500 ms (ReputationNews opens its card at once, with no wait). All three call the same `setCelebration` with no queue, so two timers at the same
 * moment would let the last one overwrite the first (a festival win can bring a Reputation climb AND the champion memento together). With this wait the other card opens first, the
 * screen is no longer calm, this timer is cleared and the memento stays in `waiting` until that card is closed (code review 2026-12-11).
 */
const CALM_MS = 1100;

/**
 * The news of a FESTIVAL CHAMPION memento (retention Batch 5): when one is newly in the Collection, the Congratulations card opens at the next calm moment. Only champion
 * mementos get a card: a mastery memento arrives with the badge tier that already has its own card, so there is never a second pop-up for one achievement. What is
 * shown was newly given and a memento is given once, so a card shows once for a festival (a champion of an older save gets it once, when the memento is first given).
 */
export function MementoNews({
  save,
  calm,
  onCard,
}: {
  save: SaveData;
  calm: boolean;
  onCard: (card: Celebration) => void;
}) {
  const seen = useRef<SaveData | null>(null);
  const waiting = useRef<string[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const before = seen.current;
    seen.current = save;
    if (!before || before === save) return;
    const had = new Set(collectionOf(before).owned);
    const fresh = collectionOf(save).owned.filter(
      (id) => !had.has(id) && MEMENTOS.some((m) => m.id === id && "champion" in m.source),
    );
    if (fresh.length === 0) return;
    waiting.current = [...waiting.current, ...fresh];
    setTick((n) => n + 1);
  }, [save]);

  useEffect(() => {
    if (!calm || waiting.current.length === 0) return;
    const t = window.setTimeout(() => {
      const card = championCelebration(waiting.current);
      waiting.current = [];
      if (card) onCard(card);
    }, CALM_MS);
    return () => window.clearTimeout(t);
  }, [calm, tick, onCard]);

  return null;
}
