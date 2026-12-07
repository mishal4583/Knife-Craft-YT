import { cardArt, lockedCardArt } from "@/game/collection/art";

/**
 * A guest card as a picture (the painted frame and the character are one image, made by scripts/make-collection-assets.py): the portrait one in
 * an upright window, the wide one in a landscape layout (`landx:`); only the shown one is ever fetched (lazy images that are not displayed do not
 * load). The guest's NAME is drawn here, on the picture's ribbon, because no painted picture carries words. `castId` null = the card back.
 */
export function CardPicture({
  castId,
  name,
  className = "",
}: {
  castId: string | null;
  name?: string;
  className?: string;
}) {
  const src = (wide: boolean) => (castId ? cardArt(castId, wide) : lockedCardArt(wide));
  const label = castId && name ? name : null;
  const long = (label?.length ?? 0) > 15; // "Detective Mushroom" ran past the ribbon's ends
  return (
    <span className={`block [container-type:inline-size] ${className}`} data-testid="card-picture">
      <span className="relative block landx:hidden">
        <img
          src={src(false)}
          alt=""
          loading="lazy"
          decoding="async"
          width={480}
          height={600}
          className="block h-auto w-full"
        />
        {label ? (
          <span
            className={`absolute inset-x-[19%] top-[81.5%] flex h-[8%] items-center justify-center whitespace-nowrap text-center font-display font-black leading-[1.2] text-walnut-dark ${long ? "text-[5cqw]" : "text-[6cqw]"}`}
          >
            <span>{label}</span>
          </span>
        ) : null}
      </span>
      <span className="relative hidden landx:block">
        <img
          src={src(true)}
          alt=""
          loading="lazy"
          decoding="async"
          width={800}
          height={450}
          className="block h-auto w-full"
        />
        {label ? (
          <span
            className={`absolute inset-x-[33%] top-[85.5%] flex h-[9%] items-center justify-center whitespace-nowrap text-center font-display font-black leading-[1.2] text-walnut-dark ${long ? "text-[3cqw]" : "text-[3.7cqw]"}`}
          >
            <span>{label}</span>
          </span>
        ) : null}
      </span>
    </span>
  );
}
