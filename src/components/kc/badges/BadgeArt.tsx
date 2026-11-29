import { frameFor, type Badge } from "@/game/progression/skillBadges";

import { badgeUrl } from "./badgeUrl";

/**
 * One badge, put together from its painted layers (developer 2026-11-29): the tier's frame (grey while not earned) with the emblem on the shield.
 * The two pictures share one square canvas, so the emblem always sits in the shield's face. The name is written by the game, never painted.
 */
export function BadgeArt({
  badge,
  tier,
  secret = false,
  className = "w-full",
}: {
  badge: Badge;
  tier: number;
  /** A hidden badge not earned yet: a golden question mark instead of its emblem. */
  secret?: boolean;
  className?: string;
}) {
  const earned = tier > 0;
  return (
    <span
      className={`relative block aspect-square ${className}`}
      data-badge-art={badge.id}
      data-tier={tier}
    >
      <img
        src={badgeUrl(frameFor(badge, tier))}
        alt=""
        draggable={false}
        loading="lazy"
        className="absolute inset-0 h-full w-full"
      />
      <img
        src={badgeUrl(`emblem-${secret ? "mystery" : badge.emblem}`)}
        alt=""
        draggable={false}
        loading="lazy"
        className="absolute left-1/2 top-[43%] w-[54%] -translate-x-1/2 -translate-y-1/2"
        style={earned || secret ? undefined : { filter: "grayscale(1)", opacity: 0.55 }}
      />
    </span>
  );
}

/** The name on the painted parchment ribbon (the large views only: smaller badges have the name under them). */
export function BadgeRibbon({ name }: { name: string }) {
  return (
    <span className="relative mx-auto block aspect-[360/69] w-full max-w-[260px]">
      <img src={badgeUrl("ribbon")} alt="" draggable={false} className="h-full w-full" />
      <span className="absolute inset-x-[16%] inset-y-0 flex items-center justify-center text-center font-display text-[13px] font-black leading-[1.05] text-walnut-dark">
        {name}
      </span>
    </span>
  );
}
