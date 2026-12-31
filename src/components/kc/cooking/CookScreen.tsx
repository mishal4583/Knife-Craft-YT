import { useMemo, useState } from "react";
import {
  COOK_PREVIEW,
  cookPreviewKitchen,
  cookPreviewCrew,
  cookPreviewIndex,
  cookRecipe,
} from "@/game/cooking/cookRecipes";
import type { CookResult } from "@/game/cooking/cookLine";
import { AudioManager } from "@/game/AudioManager";
import { ResultCard } from "../common/ResultCard";
import { useEscapeClose } from "../common/useEscapeClose";
import { crewFor } from "@/game/cooking/crew";
import { getCampaignRecipe } from "@/game/recipes/campaignRecipes";
import { CookGame } from "./CookGame";

const BASE = import.meta.env.BASE_URL;
const TITLES = {
  3: "Cooked to perfection!",
  2: "Nicely cooked!",
  1: "Very, very well done!",
} as const;

/**
 * THE STOVE'S TRY-OUT (docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md): one or two dishes for each way of cooking, one after another, opened only by ?cook=1.
 * The levels use the same stove (Preparation.tsx). Here: no money, no stock, no save.
 */
export function CookScreen({
  reducedMotion,
  onExit,
}: {
  reducedMotion: boolean;
  onExit: () => void;
}) {
  const [index, setIndex] = useState(() => cookPreviewIndex());
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<CookResult | null>(null);
  const recipe = cookRecipe(COOK_PREVIEW[index]!)!;
  useEscapeClose(onExit);
  const play = (at: number) => {
    setResult(null);
    setIndex(at);
    setRound((n) => n + 1);
  };
  const game = useMemo(
    () => (
      <CookGame
        key={`${recipe.id}-${round}`}
        recipe={recipe}
        kitchen={cookPreviewKitchen()}
        reducedMotion={reducedMotion}
        showHand={index < 2}
        crew={crewFor(cookPreviewCrew(), getCampaignRecipe(recipe.id)?.cuisineId ?? null)}
        onDone={(r) => {
          AudioManager.playSfx("gameWin");
          setResult(r);
        }}
      />
    ),
    [recipe, round, index, reducedMotion],
  );
  return (
    <div className="ck-screen absolute inset-0" data-testid="cook-screen">
      {game}
      {result ? null : (
        <>
          <button
            type="button"
            className="ck-back toon-btn press"
            data-testid="cook-back"
            aria-label="Leave the stove"
            onClick={onExit}
          >
            ‹
          </button>
          <b className={recipe.name.length > 22 ? "ck-title ck-title-long" : "ck-title"}>
            {recipe.name}
          </b>
        </>
      )}
      {result ? (
        <ResultCard
          testId="cook-result"
          data={{ stars: result.stars }}
          title={TITLES[result.stars]}
          sub={recipe.name}
          stars={result.stars}
          hero={{ kind: "picture", src: `${BASE}dishes/${recipe.id}.webp` }}
          stats={[
            { icon: "target", text: `${Math.round(result.golden * 100)}%`, label: "Golden" },
            { icon: "clock", text: `${Math.round(result.ms / 1000)} s`, label: "Time" },
            { icon: "retry", text: result.binned, label: "Burnt" },
          ]}
          primary={{
            label: "Next dish",
            icon: "play",
            testId: "cook-next",
            onClick: () => play((index + 1) % COOK_PREVIEW.length),
          }}
          row={[
            {
              label: "Cook it again",
              icon: "retry",
              testId: "cook-again",
              onClick: () => play(index),
            },
            { label: "Leave", icon: "exit", testId: "cook-leave", onClick: onExit },
          ]}
        />
      ) : null}
    </div>
  );
}
