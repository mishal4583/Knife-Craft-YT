import type { SaveData } from "@/game/SaveManager";
import { WALL_SIZE, badgeById, badgesOf, wallOf } from "@/game/progression/skillBadges";
import { BadgeArt } from "./BadgeArt";
import { badgeUrl } from "./badgeUrl";

/**
 * Where the badges hang on the painted board, as a share of its width, by how many are pinned: ALWAYS centred as a group and evenly spaced (developer 2026-12-15, "pin the
 * badges properly in the board and make it centred and arranged": they sat low on the board with the gaps to its corner leaves uneven, and one or two badges stood to the
 * left). The row is centred on the board's face, not on its edge ornaments.
 */
const SPREAD: Record<number, readonly number[]> = {
  1: [50],
  2: [34, 66],
  3: [21, 50, 79],
};
/** The height of the badges' centre line, a share of the board's height (the face between the top ornament and the bottom frame). */
const ROW_Y = 50;

/**
 * The Wall of Fame (developer 2026-11-29): the painted board with up to three badges, on Restaurant Progress: the best three held until the player
 * chooses their own (developer 2026-12-07). Pinning and taking down is done on the badge itself (Achievements, Skill Badges tab).
 */
export function BadgeWall({ save, onOpenBadges }: { save: SaveData; onOpenBadges: () => void }) {
  const state = badgesOf(save);
  const pinned = wallOf(state).flatMap((id) => {
    const badge = badgeById(id);
    return badge && (state.got[id] ?? 0) > 0 ? [{ badge, tier: state.got[id]! }] : [];
  });
  const held = Object.values(state.got).filter((t) => t > 0).length;
  return (
    <section data-testid="badge-wall" aria-label="Wall of Fame">
      <button type="button" onClick={onOpenBadges} className="press block w-full text-left">
        <span className="block text-center font-ui text-[12px] font-extrabold uppercase tracking-[0.14em] text-copper">
          Wall of Fame
        </span>
        <span className="relative mx-auto mt-1 block aspect-[760/360] w-full max-w-[560px]">
          <img src={badgeUrl("wall")} alt="" draggable={false} className="h-full w-full" />
          {pinned.slice(0, WALL_SIZE).map((entry, i, all) => (
            <span
              key={entry.badge.id}
              data-wall-badge={entry.badge.id}
              className="absolute w-[24%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_5px_4px_rgba(30,12,2,0.55)]"
              style={{ left: `${SPREAD[all.length]![i]}%`, top: `${ROW_Y}%` }}
            >
              <BadgeArt badge={entry.badge} tier={entry.tier} />
              {/* the brass pin that holds it to the board, over the badge's own hanging ring */}
              <i
                aria-hidden="true"
                data-wall-pin=""
                className="pointer-events-none absolute left-1/2 top-[3%] h-[9%] w-[9%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_34%_30%,#fff1b0,#e0a823_48%,#7a4b08)] shadow-[0_2px_2px_rgba(30,12,2,0.6)]"
              />
            </span>
          ))}
        </span>
        <span className="mt-0.5 block text-center font-hand text-[15px] leading-snug text-walnut/70">
          {pinned.length > 0
            ? pinned.map((p) => p.badge.name).join(" · ")
            : held > 0
              ? "Tap to pin up to three badges."
              : "Earn a skill badge to hang it here."}
        </span>
      </button>
    </section>
  );
}
