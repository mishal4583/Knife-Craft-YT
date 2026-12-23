import { cn } from "@/lib/utils";
import { TIER_INFO, type PresentationTier } from "@/game/signatureDishes";

/**
 * Phase 4 (A3): a dish's presentation tier as a stamp — Homemade (sage),
 * Chef's Special (copper), Grandma's Signature (gold). Words only, never a
 * number (the Recipe Book's own rule).
 */
export const TIER_STYLE: Record<
  PresentationTier,
  { badge: string; frame: string; ribbon: string }
> = {
  homemade: {
    badge: "bg-[#b8e08a] text-[#23440f]",
    frame: "",
    ribbon: "bg-[#7cc24a] text-[#23440f]",
  },
  "chefs-special": {
    badge: "bg-[#ffb347] text-[var(--toon-ink)]",
    frame: "ring-[3px] ring-[#f48f33]/70",
    ribbon: "bg-[linear-gradient(170deg,#ffc47c,#f48f33)] text-[var(--toon-ink)]",
  },
  "grandmas-signature": {
    badge: "bg-[#ffe17a] text-[var(--toon-ink)]",
    frame: "ring-[3px] ring-[#f4b02a]",
    ribbon: "bg-[linear-gradient(170deg,#ffe98f,#f4b02a)] text-[var(--toon-ink)]",
  },
};

export function TierBadge({ tier, className }: { tier: PresentationTier; className?: string }) {
  const info = TIER_INFO[tier];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-[var(--toon-outline)] px-2.5 py-[1px] font-display text-[13px] uppercase tracking-[0.05em] shadow-[0_2px_0_var(--toon-outline)]",
        TIER_STYLE[tier].badge,
        className,
      )}
      data-tier={tier}
    >
      <span aria-hidden="true">{info.icon}</span>
      {info.name}
    </span>
  );
}
