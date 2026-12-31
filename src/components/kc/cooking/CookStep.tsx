import { useMemo } from "react";
import type { CookRecipe, CookResult } from "@/game/cooking/cookLine";
import type { CrewMember } from "@/game/cooking/crew";
import { CookGame } from "./CookGame";

/**
 * THE STOVE IN THE LEVELS (developer 2026-12-24: "start building for all the levels"): after the last cut the player cooks the dish themselves (it took the place
 * of the six cooking films). Nothing here changes the knife grade, the pay or the stock: a dish is always finished, and its cooking stars are shown beside the grade.
 */
export function CookStep({
  recipe,
  name,
  kitchen,
  toast,
  reducedMotion,
  showHand,
  crew,
  onPause,
  onLetCook,
  onDone,
}: {
  recipe: CookRecipe;
  name: string;
  /** The restaurant's kitchen, 1-6. */
  kitchen: number;
  /** How brown the bread came out of the oven. */
  toast?: number;
  reducedMotion: boolean;
  showHand: boolean;
  /** Who of the team helps at the stove (game/cooking/crew.ts). */
  crew: readonly CrewMember[];
  onPause: () => void;
  /** "Let the cook do it": only on a level the player has finished before. */
  onLetCook?: () => void;
  onDone: (result: CookResult) => void;
}) {
  const game = useMemo(
    () => (
      <CookGame
        recipe={recipe}
        name={name}
        kitchen={kitchen}
        {...(toast === undefined ? {} : { toast })}
        reducedMotion={reducedMotion}
        showHand={showHand}
        crew={crew}
        onDone={onDone}
      />
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one dish, one stove: a new callback must not touch what is on the heat
    [recipe, name, kitchen, toast, reducedMotion, showHand, crew],
  );
  return (
    <div
      className="ck-screen absolute inset-0 z-[35]"
      data-testid="cook-step"
      data-wares={recipe.wares.join(" ")}
    >
      {game}
      <button
        type="button"
        className="ck-back toon-btn press"
        data-testid="cook-pause"
        aria-label="Pause"
        onClick={onPause}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <rect x="5" y="4" width="5" height="16" rx="1.6" fill="currentColor" />
          <rect x="14" y="4" width="5" height="16" rx="1.6" fill="currentColor" />
        </svg>
      </button>
      <b className={name.length > 22 ? "ck-title ck-title-long" : "ck-title"}>{name}</b>
      {onLetCook ? (
        <button
          type="button"
          className="ck-back ck-skip toon-btn press"
          data-testid="cook-skip"
          aria-label="Let the cook do it"
          onClick={onLetCook}
        >
          Skip
        </button>
      ) : null}
    </div>
  );
}
