import { COOK_TEST_LEVELS, type CookTestScreen } from "@/game/config/cookTest";
import { dishArtUrl } from "@/game/dishArt";
import { getLevel } from "@/game/levels/LevelManager";
import { getCampaignRecipe } from "@/game/recipes/campaignRecipes";

/** The Mini-games sheet's cooking test (config/cookTest.ts): a dish of each level, open to everybody, for trying the stove. */
export function CookTestSection({ onPlay }: { onPlay: (screen: CookTestScreen) => void }) {
  return (
    <section
      data-testid="cook-test"
      aria-label="Cooking test"
      className="toon-card flex h-full rounded-[20px] flex-col gap-1.5 px-2.5 pb-2.5 pt-2"
    >
      <h3 className="font-display text-[16px] leading-tight text-[var(--toon-ink)]">
        Cooking test
      </h3>
      <div className="grid flex-1 grid-cols-2 min-[520px]:grid-cols-4 gap-1.5">
        {COOK_TEST_LEVELS.map((n) => {
          const id = getLevel(`level-${n}`)?.recipeId;
          const art = dishArtUrl(id);
          const name = getCampaignRecipe(id ?? "")?.name ?? "";
          return (
            <button
              key={n}
              type="button"
              data-testid={`cook-test-${n}`}
              aria-label={`Cooking test ${n}, ${name}`}
              onClick={() => onPlay(`cook-test-${n}`)}
              className="toon-btn press relative flex rounded-[14px] min-h-[96px] land:min-h-[76px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-1.5"
            >
              {art ? (
                <img
                  src={art}
                  alt=""
                  draggable={false}
                  className="h-[52px] w-full land:h-[36px] object-contain"
                />
              ) : null}
              <span className="absolute left-1 top-1 grid h-[22px] min-w-[22px] place-items-center rounded-full border-2 border-[var(--toon-outline)] bg-[var(--toon-card)] font-display text-[12px] leading-none text-[var(--toon-ink)]">
                {n}
              </span>
              <span className="text-center font-ui text-[12px] font-bold leading-[1.1] [-webkit-text-stroke:2px_#164a09] [paint-order:stroke_fill]">
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
