/**
 * Unload the Van: each level can be CLEARED twice, then it is finished until a bigger one opens (developer 2026-12-15, "dont let players repeat levels more than twice ... let
 * them know that this level is finished and in order to play next level complete the next service"). A new board of the same level, or the same board again, used to be
 * free for ever, so a player at Level 17 cleared twenty near-identical vans. A try that runs out of time counts for nothing; an ad's pass is not a clear.
 *
 * Kept in `business.vanClears` (developer approved the field 2026-12-15): the level as text -> clears (1 or 2). Optional; absent = none. It holds no money and moves none.
 */
import type { SaveData } from "../SaveManager";

/** How many times one van level may be cleared. */
export const VAN_MAX_CLEARS = 2;

export const vanClearsOf = (save: SaveData, level: number): number =>
  Math.min(VAN_MAX_CLEARS, Math.max(0, Math.floor(save.business.vanClears?.[String(level)] ?? 0)));

/** The level has been cleared as often as it may be. */
export const vanLevelFinished = (save: SaveData, level: number): boolean =>
  vanClearsOf(save, level) >= VAN_MAX_CLEARS;

/** One more clear of the level (never past the limit; the same save when it is already finished). */
export function withVanClear(save: SaveData, level: number): SaveData {
  const had = vanClearsOf(save, level);
  if (had >= VAN_MAX_CLEARS) return save;
  return {
    ...save,
    business: {
      ...save.business,
      vanClears: { ...(save.business.vanClears ?? {}), [String(level)]: had + 1 },
    },
  };
}
