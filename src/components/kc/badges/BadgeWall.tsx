import type { SaveData } from "@/game/SaveManager";
import { WALL_SIZE, badgeById, badgesOf, wallOf } from "@/game/progression/skillBadges";
import { BadgeArt } from "./BadgeArt";
import { badgeUrl } from "./badgeUrl";

/** Where the three hooks are on the painted board, as a share of its width and height. */
const HOOKS: readonly { x: number; y: number }[] = [
  { x: 20.5, y: 46 },
  { x: 50, y: 46 },
  { x: 79.5, y: 46 },
];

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
          {HOOKS.slice(0, WALL_SIZE).map((hook, i) => {
            const entry = pinned[i];
            return entry ? (
              <span
                key={entry.badge.id}
                data-wall-badge={entry.badge.id}
                className="absolute w-[25%] -translate-x-1/2"
                style={{ left: `${hook.x}%`, top: `${hook.y}%` }}
              >
                <BadgeArt badge={entry.badge} tier={entry.tier} />
              </span>
            ) : null;
          })}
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
