/** The Congratulations card of newly earned skill badges (shown by components/kc/badges/BadgeNews.tsx). Pure. */
import type { Celebration } from "../restaurant/celebrations";
import { TIER_NAMES, badgeById, tierReputation, type EarnedBadge } from "./skillBadges";

export function badgeCelebration(earned: readonly EarnedBadge[]): Celebration | null {
  const known = earned.flatMap((e) => {
    const badge = badgeById(e.id);
    return badge ? [{ badge, tier: e.tier }] : [];
  });
  const first = known[0];
  if (!first) return null;
  const tierName = (k: (typeof known)[number]) =>
    k.badge.hidden ? "hidden badge" : TIER_NAMES[k.tier - 1]!;
  const reputation = known.reduce((t, k) => t + tierReputation(k.badge, k.tier), 0);
  const many = known.length > 1;
  const lines = many
    ? known.slice(0, 2).map((k) => `${k.badge.name} · ${tierName(k)}`)
    : [
        `${first.badge.name} · ${tierName(first)}`,
        first.badge.ask(first.badge.tiers[first.tier - 1]!),
      ];
  if (known.length > 2) lines.push(`and ${known.length - 2} more`);
  if (reputation > 0) lines.push(`+${reputation} reputation`);
  return {
    kind: "badge",
    emoji: "🏅",
    title: many ? `${known.length} new badges!` : "Badge earned!",
    lines,
    portrait: { kind: "badge", id: first.badge.id, tier: first.tier },
    paige: "That one belongs on the wall.",
    pose: "wave",
  };
}
