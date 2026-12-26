import { dishArtUrl } from "@/game/dishArt";
import { cn } from "@/lib/utils";

/**
 * A dish drawn as its own painting (`public/dishes/<recipe id>.webp`), never as an emoji (developer 2026-12-26: "use proper assets"). It fills the slot
 * it stands in; a dish with no painting yet falls back to its icon.
 */
export function DishPic({
  recipeId,
  emoji,
  className,
}: {
  recipeId: string;
  emoji: string;
  className?: string;
}) {
  const url = dishArtUrl(recipeId);
  if (!url) return <span className={className}>{emoji}</span>;
  return (
    <img
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      decoding="async"
      data-dish-pic={recipeId}
      className={cn("h-full w-full select-none object-contain", className)}
    />
  );
}
