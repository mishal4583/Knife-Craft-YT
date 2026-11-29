/**
 * THE FIRST ROUND'S REWARD (developer 2026-11-28, reported as an issue: the first required round could say "stars and Hype" and then "Extra round:
 * no reward"). A required first play with nothing waiting is a practice round, which the games never paid. Now that first one pays the same Hype a
 * real round pays for its stars, once, and the screens call it "Your first round". Real rounds are paid by their own game, never twice.
 * Hype only (the Second Floor's Rush meter, kept until that floor has a machine): no money, stock or ledger.
 */
import type { SaveData } from "../SaveManager";
import { addHype } from "../restaurant/secondFloor";
import { HYPE_BY_STARS } from "./fridgeSort";
import { pendingRequiredPlays, withRequiredPlayed, type RequiredPlayId } from "./requiredPlays";

/** How a finished round went: its stars, and whether the game treated it as practice (it paid nothing itself). */
export type PlayedRound = { stars: 0 | 1 | 2 | 3; practice: boolean };

/** The result card's line for a first practice round. */
export const firstRoundLine = (stars: 0 | 1 | 2 | 3): string =>
  HYPE_BY_STARS[stars] > 0
    ? `Your first round: ⚡ +${HYPE_BY_STARS[stars]} Hype`
    : "Your first round is done!";

/**
 * The save after a finished round of a required game: remembered as played and, when it was a PRACTICE round of a game the player still had to
 * play (at restaurant level `level`, or before the next one), its Hype. The same save back when there is nothing to remember.
 */
export function withFirstPlay(
  save: SaveData,
  level: number,
  id: RequiredPlayId,
  round?: PlayedRound,
): SaveData {
  // nothing waits on this game (already played, or a save past it): the save is left exactly as it is
  if (!pendingRequiredPlays(save, level + 1).some((r) => r.id === id)) return save;
  const next = withRequiredPlayed(save, id);
  return round?.practice ? addHype(next, HYPE_BY_STARS[round.stars]) : next;
}
