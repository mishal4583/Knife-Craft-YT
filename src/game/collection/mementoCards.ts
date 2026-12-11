/**
 * The Congratulations card of a FESTIVAL CHAMPION (retention roadmap Batch 5, developer 2026-12-11). Pure presentation: it names the festival and says a memento joined the
 * Collection. It pays and moves nothing (the prize, the Hype and the Reputation of the festival were paid when its stages were won, once). It shows when a champion memento is
 * newly in the Collection (components/kc/collection/MementoNews.tsx), so it can only ever show once for a festival: the memento is given once and never taken away.
 */
import type { Celebration } from "../restaurant/celebrations";
import { FESTIVAL_EVENTS } from "../festival/events";
import { MEMENTOS } from "./mementoList";

export function championCelebration(mementoIds: readonly string[]): Celebration | null {
  const found = mementoIds.flatMap((id) => {
    const m = MEMENTOS.find((x) => x.id === id);
    if (!m || !("champion" in m.source)) return [];
    const event = FESTIVAL_EVENTS.find((e) => e.id === (m.source as { champion: string }).champion);
    return event ? [{ m, event }] : [];
  });
  const first = found[0];
  if (!first) return null;
  const world = first.event.id === "championship";
  return {
    kind: "champion",
    emoji: first.m.icon,
    portrait: { kind: "memento", id: first.m.id },
    title: world ? "World Champion!" : "Festival champion!",
    lines: [
      first.event.name,
      found.length > 1 ? `and ${found.length - 1} more` : "A memento joined your Collection",
    ],
    paige: world ? "The whole world heard of you." : "You won that one the hard way.",
    pose: "wave",
  };
}
