import type { PaigePose } from "@/game/restaurant/assistant";
import type { ResultHero } from "./ResultCard";

/**
 * The painted pictures on the mini-games' result cards (Codex, developer 2026-12-20; plan docs/planning/ASSET-AUDIT-AND-CODEX-PLAN-2026-12-20.md batch R).
 * `public/business/resultheroes/<game>-<win|miss>.webp`, 576 x 432 cutouts. A picture not painted yet is simply absent from this list and the card keeps
 * Paige: add its file and its name here together (`result-card-qa` checks that every name has its file).
 */
export const RESULT_HERO_FILES = [
  "fridge-sort-miss",
  "stockroom-win",
  "stockroom-miss",
  "inspection-win",
  "inspection-miss",
  "fridge-check-win",
  "fridge-check-miss",
  "sauce-win",
  "fridge-sort-win",
  "sauce-miss",
  "carpark-win",
] as const;

export type ResultHeroGame =
  "fridge-sort" | "stockroom" | "inspection" | "fridge-check" | "sauce" | "carpark";

/** The game's own picture for a win or a miss, or Paige in the given pose when that picture does not exist yet. */
export function resultHero(game: ResultHeroGame, won: boolean, paige: PaigePose): ResultHero {
  const name = `${game}-${won ? "win" : "miss"}`;
  return (RESULT_HERO_FILES as readonly string[]).includes(name)
    ? {
        kind: "picture",
        src: `${import.meta.env.BASE_URL}business/resultheroes/${name}.webp`,
        testId: "result-hero-picture",
      }
    : { kind: "paige", pose: paige };
}
