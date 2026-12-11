/**
 * COMEBACK PREVIEW (retention roadmap Batch 1, developer 2026-12-11): ONE true next goal, shown on the Level Complete card and as a quiet line on the Kitchen.
 *
 * Presentation only. It reads what the save already knows (the journey's milestones, the skill badges' counts) and writes nothing: no save field, no money, no
 * ledger, no Reputation, no timer. It never invents progress, urgency or a countdown: when nothing true can be said it says nothing.
 *
 * Wording: services, never a level number (nextService.ts; the player never picks a level).
 *
 * Which goal: the next unlock of the journey (every milestone is one service, so it is always "after the next service"). On every second service, when a
 * badge tier is already well on its way (half of the next target or more), the badge is shown instead, so the line is not always the same. Same save, same
 * answer: the alternation reads the level reached, never a clock or a random number.
 */
import type { SaveData } from "../SaveManager";
import { journeyOf } from "./journey";
import { opensInText } from "./servicesToGo";
import { restaurantLevelOf } from "./restaurantMenu";
import { badgeViews, TIER_NAMES } from "../progression/skillBadges";

export type ComebackKind = "unlock" | "badge";

export type Comeback = {
  kind: ComebackKind;
  icon: string;
  /** One short line, ready to show. */
  text: string;
};

/** A badge counts as "on its way" from this share of the next target. */
export const BADGE_NEAR_SHARE = 0.5;

/** The next unlock of the journey: its name, the other things that open with it, and how many services until it is done. */
function unlockPreview(save: SaveData): { text: string; away: number } | null {
  const j = journeyOf(save);
  if (!j.current) return null;
  const m = j.current;
  const more = m.also.length ? ` (+${m.also.length} more)` : "";
  // `servicesLeft` is the services still to FINISH in this milestone; it opens when the last of them is done.
  return {
    text: `Next: ${m.name}${more} · ${opensInText(j.servicesLeft, 0)}`,
    away: j.servicesLeft,
  };
}

/** The badge nearest its next tier (never a locked or secret one, never one not started). */
function badgePreview(save: SaveData): string | null {
  const level = restaurantLevelOf(save.levelProgress);
  let best: { ratio: number; text: string } | null = null;
  for (const v of badgeViews(save, level)) {
    if (v.next === null || v.locked || v.secret || v.value <= 0) continue;
    const ratio = v.value / v.next;
    if (ratio < BADGE_NEAR_SHARE || ratio >= 1) continue;
    const tierName = TIER_NAMES[v.tier] ?? "";
    const progress = v.badge.progress
      ? v.badge.progress(v.value, v.next)
      : `${v.value} / ${v.next}`;
    if (!best || ratio > best.ratio)
      best = { ratio, text: `${v.badge.name}: ${progress} to ${tierName}` };
  }
  return best ? best.text : null;
}

export function comebackPreview(save: SaveData): Comeback | null {
  const unlock = unlockPreview(save);
  // The badge takes the line on every second service (the level of the next service is even), and only when it is really on its way.
  if (restaurantLevelOf(save.levelProgress) % 2 === 0) {
    const badge = badgePreview(save);
    if (badge) return { kind: "badge", icon: "🏅", text: badge };
  }
  return unlock ? { kind: "unlock", icon: "🔜", text: unlock.text } : null;
}
