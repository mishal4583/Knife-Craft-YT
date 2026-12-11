/**
 * COLLECTION MEMENTOS, the rules (retention roadmap Batch 4, developer 2026-12-11; the list is mementoList.ts).
 *
 * A memento is DERIVED from what the save already says: a skill-badge tier earned (`business.badges.got`) or services finished (`completedLevelIds`). `settleMementos`
 * gives every memento whose source is reached and that is not owned yet, once (an id added to `business.collection.owned`; nothing else is written), so it is
 * idempotent, order-stable, and an old save is given what it already earned the first time it is read. A tier kept by the badge is kept here. No money, no ledger entry,
 * no Reputation (that comes from the badge itself, once), no chest, no random pick. Pure: no clock.
 */
import type { SaveData } from "../SaveManager";
import { badgeById, badgesOf } from "../progression/skillBadges";
import { collectionOf, castReachOf } from "./collection";
import { FESTIVAL_EVENTS, FESTIVAL_FIRST_LEVEL } from "../festival/events";
import { isChampion } from "../festival/champion";
import { MEMENTOS, type Memento } from "./mementoList";

/** Whether the memento's source has been reached. */
export function reached(save: SaveData, m: Memento): boolean {
  const s = m.source;
  if ("services" in s) return save.levelProgress.completedLevelIds.length >= s.services;
  if ("champion" in s) return isChampion(save, s.champion);
  return (badgesOf(save).got[s.badge] ?? 0) >= s.tier;
}

/** The mementos this save owns, in the order they were given. */
export const mementosOwned = (save: SaveData): Memento[] => {
  const owned = collectionOf(save).owned;
  return owned.flatMap((id) => MEMENTOS.filter((m) => m.id === id));
};

/**
 * The mementos the Book shows: every one for a journey step, and a mastery one only once that game is open at the player's level (a locked game is not
 * spoiled), or already owned.
 */
export function visibleMementos(save: SaveData): Memento[] {
  const reach = castReachOf(save);
  const owned = new Set(collectionOf(save).owned);
  return MEMENTOS.filter((m) => {
    if (owned.has(m.id) || "services" in m.source) return true;
    // the Burger Festival's memento shows once the festival is open; the World Championship's stays a surprise until it is earned
    if ("champion" in m.source)
      return m.source.champion === "burger" && reach >= FESTIVAL_FIRST_LEVEL;
    const badge = badgeById(m.source.badge);
    return !!badge && badge.opensAt <= Math.max(1, reach);
  });
}

/** One short line saying how to earn it ("Finish 25 services", "3-star rounds…" from the badge's own ask). */
export function howToEarn(m: Memento): string {
  const s = m.source;
  if ("services" in s) return `Finish ${s.services} services`;
  if ("champion" in s) {
    const name = FESTIVAL_EVENTS.find((e) => e.id === s.champion)?.name ?? "the festival";
    return `Win all 3 stages of the ${name}`;
  }
  const badge = badgeById(s.badge);
  const target = badge?.tiers[s.tier - 1];
  return badge && target !== undefined ? badge.ask(target) : "Earn the badge";
}

/** Gives every memento that is reached and not owned yet. The same save object when there is nothing new (nothing is written). */
export function settleMementos(save: SaveData): SaveData {
  const c = collectionOf(save);
  const fresh = MEMENTOS.filter((m) => !c.owned.includes(m.id) && reached(save, m));
  if (fresh.length === 0) return save;
  return {
    ...save,
    business: {
      ...save.business,
      collection: { ...c, owned: [...c.owned, ...fresh.map((m) => m.id)] },
    },
  };
}
