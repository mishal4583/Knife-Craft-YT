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
      <div className="grid flex-1 grid-cols-4 gap-1.5">
        {COOK_TEST_LEVELS.map((n) => {
          const id = getLevel(`level-${n}`)?.recipeId;
          const art = dishArtUrl(id);
          const name = getCampaignRecipe(id ?? "")?.name ?? "";
          return (
            <button
              key={n}
              type="button"
              data-testid={`cook-test-${n}`}
              aria-label={`Test level ${n}, ${name}`}
              onClick={() => onPlay(`cook-test-${n}`)}
              className="toon-btn press flex rounded-[14px] min-h-[96px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-1.5"
            >
              {art ? (
                <img
                  src={art}
                  alt=""
                  draggable={false}
                  className="h-[52px] w-full object-contain"
                />
              ) : null}
              <span className="whitespace-nowrap font-display text-[14px] leading-tight">
                Level {n}
              </span>
              <span className="line-clamp-2 text-center font-ui text-[11px] font-bold leading-[1.1]">
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
