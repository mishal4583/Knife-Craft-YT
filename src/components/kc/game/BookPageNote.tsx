import { InfoTip } from "../common/InfoTip";
import { useEffect } from "react";
import { AudioManager } from "@/game/AudioManager";
import { VARIANT_MEMORIES, memoryFor, type PresentationTier } from "@/game/signatureDishes";
import { VARIANTS, withArticle, type VariantId } from "@/game/specialVariants";
import { TierBadge, TIER_STYLE } from "../signature/TierBadge";
import { dishArtUrl } from "@/game/dishArt";
import { cn } from "@/lib/utils";

/**
 * BOOK_PAGE_NOTE — Phase 4 (A7, developer 2026-10-21): a small recipe-book
 * page on the order's completion card (serve card / Order Complete), ONLY
 * when this dish wrote something new into the family recipe book: its first
 * page (Homemade), a new tier (Chef's Special, Grandma's Signature —
 * signatureDishes.tierMilestone), or a special variant met for the first time
 * this visit. One short memory. It is part of the card, not a stage of its
 * own: no extra tap, nothing to skip, nothing that can hold the order up. It
 * pays nothing and saves nothing: the tier milestones come from the saved
 * best crossing a threshold, which can happen once per recipe, so a replay
 * never shows the same page again.
 */
export function BookPageNote({
  emoji,
  recipeId,
  tier,
  variant,
}: {
  emoji: string;
  recipeId: string;
  tier: PresentationTier | null;
  variant: VariantId | null;
}) {
  useEffect(() => {
    AudioManager.playChime();
  }, []);
  // A service recipe's emoji is its cuisine's flag, which some systems draw as
  // two letters ("IT"): show a plate instead.
  // (the dish's own painted plate where it has one: a book page shows the dish, not one of its vegetables)
  const art = dishArtUrl(recipeId);
  const picture = /\p{Regional_Indicator}/u.test(emoji) ? "🍽️" : emoji;

  return (
    <div
      className="anim-pop toon-well mt-2 flex items-center gap-2.5 px-2.5 py-2 text-left"
      data-testid="book-note"
      data-tier={tier ?? ""}
      data-variant={variant ?? ""}
    >
      <span
        className={cn(
          "relative grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border card-warm text-[24px] leading-none",
          tier ? TIER_STYLE[tier].frame : "border-walnut/15",
        )}
        aria-hidden="true"
      >
        {art ? (
          <img
            src={art}
            alt=""
            draggable={false}
            className="h-10 w-10 object-contain"
            data-testid="book-note-art"
          />
        ) : (
          picture
        )}
        {variant ? (
          <span className="absolute -right-1.5 -top-1.5 text-[15px]">
            {VARIANTS[variant].emoji}
          </span>
        ) : null}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[16px] leading-tight text-[var(--toon-ink)]">
          📖{" "}
          {tier === "homemade" ? "New page!" : tier ? "In the recipe book" : "Special ingredient"}
        </span>
        <span className="flex items-center">
          {tier ? (
            <TierBadge
              tier={tier}
              className="mt-0.5 max-[380px]:!px-2 max-[380px]:!text-[11px] max-[380px]:!tracking-normal"
            />
          ) : null}
          {tier ? (
            <InfoTip label="About this recipe page" className="-my-2">
              {memoryFor(recipeId, tier)}
            </InfoTip>
          ) : null}
        </span>
        {variant ? (
          <span
            className="mt-0.5 block font-script text-[14px] leading-snug text-walnut/90"
            data-testid="book-note-variant"
          >
            Made with {withArticle(VARIANTS[variant].name)} — {VARIANT_MEMORIES[variant]}
          </span>
        ) : null}
      </span>
    </div>
  );
}
