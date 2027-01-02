/**
 * DISH_REPEAT_QA (developer 2027-01-01: "do not let a dish repeated more than twice ... do not let a dish repeat in the first 30 levels more than once"; game/levels/campaignPlan.ts,
 * game/restaurant/guestVariety.ts; docs/planning/NO-REPEATED-DISHES-PLAN-2027-01-01.md).
 *   R  the campaign: twice at most, once in Levels 1 to 30, real names;   M  the menu: real dishes, no piece of equipment before the campaign brings it;
 *   G  the guests: never the service's own dish or one like it, none twice in a service, none again within three services.
 */
import { LEVELS } from "../src/game/levels/levelDefinitions.ts";
import { recipeIdsOfLevel } from "../src/game/levels/levelMastery.ts";
import { CAMPAIGN_RECIPES, getCampaignRecipe } from "../src/game/recipes/campaignRecipes.ts";
import { DISH_NAMES } from "../src/game/recipes/dishNames.ts";
import {
  BUSINESS_DISH_CATALOG,
  getBusinessDish,
} from "../src/game/business/businessDishCatalog.ts";
import {
  MENU_UNLOCKS,
  menuGuestsPerService,
} from "../src/game/restaurant/restaurantProgression.ts";
import { guestOrders, looksAlike, notOfTheService } from "../src/game/restaurant/guestVariety.ts";
import { activeMenuRecipes } from "../src/game/restaurant/restaurantMenu.ts";
import { carvedMeats } from "../src/game/cooking/cookRecipes.ts";
import { equipmentFirstLevel, equipmentOf } from "../src/game/cooking/equipment.ts";

let failed = 0;
const check = (id: string, ok: boolean, detail?: unknown) => {
  if (!ok) failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${id}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const none = (id: string, bad: readonly string[]) => check(id, bad.length === 0, bad.slice(0, 14));

// W (2027-01-02): a dish with a real name is ordered like one, never in the words of the cutting exercise it was ("Chicken julienne, with pepper in the cup")
{
  const live = new Set([
    ...LEVELS.flatMap((l) => [...recipeIdsOfLevel(l)]),
    ...BUSINESS_DISH_CATALOG.map((d) => d.sourceRecipeId),
  ]);
  const said = [...live].map((id) => getCampaignRecipe(id)!);
  none(
    "W1 no guest asks for a cutting exercise, and every line fits its card (64 letters)",
    said
      .filter(
        (r) =>
          r.customerDialogue.length > 64 ||
          /julienne|\bdiced?\b|\bbase\b|\bprep\b|halved|sliced|chopped|minced|smashed|wok-ready|in the (cup|bowl)\b|two ways|medley|the vegetable plate/i.test(
            r.customerDialogue.replace(/table three.*/, ""),
          ),
      )
      .map((r) => `${r.name}: ${r.customerDialogue}`),
  );
  none(
    "W2 no service explains itself in the words of the game's making",
    LEVELS.filter((l) =>
      /geometry|protein|knife feel|aromatic base|→|\bbases?\b/i.test(
        `${l.title} ${l.subtitle} ${l.description}`,
      ),
    ).map((l) => `${l.id}: ${l.title} / ${l.subtitle} / ${l.description}`),
  );
}

// R
const at = new Map<string, number[]>();
LEVELS.forEach((l, i) => {
  for (const r of recipeIdsOfLevel(l)) at.set(r, [...(at.get(r) ?? []), i + 1]);
});
const name = (id: string) => id.replace(/^camp-/, "");
none(
  "R1 no dish comes more than twice",
  [...at].filter(([, v]) => v.length > 2).map(([d, v]) => `${name(d)} ${v}`),
);
none(
  "R2 none comes twice in Levels 1 to 30",
  [...at].filter(([, v]) => v.filter((n) => n <= 30).length > 1).map(([d, v]) => `${name(d)} ${v}`),
);
none(
  "R3 what returns waits at least five services (no exception: the thirteen that waited for their pictures are gone)",
  [...at].filter(([, v]) => v.length > 1 && v[1]! - v[0]! < 5).map(([d, v]) => `${name(d)} ${v}`),
);
none(
  "R4 a party that shares its cuts never has one meat raw in one dish and cooked whole in the other (a grilled steak is no cheesesteak)",
  LEVELS.flatMap((l, i) => {
    if (!l.shareCommonPrep) return [];
    const ds = [...recipeIdsOfLevel(l)].map((id) => getCampaignRecipe(id)!);
    return ["chicken", "steak", "salmon"].flatMap((m) => {
      const cuts = ds.filter((d) => d.components.some((c) => c.ingredientId === m));
      const whole = cuts.filter((d) => carvedMeats(d.id).includes(m));
      const shared = (a: (typeof ds)[number]) =>
        cuts.some(
          (b) =>
            b !== a &&
            carvedMeats(a.id).includes(m) !== carvedMeats(b.id).includes(m) &&
            a.components.some(
              (x) =>
                x.ingredientId === m &&
                b.components.some((y) => y.ingredientId === m && y.technique === x.technique),
            ),
        );
      return whole.some(shared) ? [`${i + 1}: ${m}`] : [];
    });
  }),
);
none(
  "R5 no two dishes of one service look the same",
  LEVELS.flatMap((l, i) => {
    const ds = [...recipeIdsOfLevel(l)].map((id) => getCampaignRecipe(id)!);
    return ds.flatMap((a, k) =>
      ds
        .slice(k + 1)
        .filter((b) => looksAlike(a, b))
        .map((b) => `${i + 1}: ${name(a.id)} / ${name(b.id)}`),
    );
  }),
);
none(
  "R6 every dish of the campaign carries a real name, never a cutting exercise's, and a short one",
  [...at.keys()]
    .map((id) => getCampaignRecipe(id)!.name)
    .filter(
      (n) =>
        /\b(Base|Prep|Cup|Batch|Introduction|Julienne|Chiffonade|Paste|Garnish|Branch|Two Ways|Two Cuts)\b|\(/.test(
          n,
        ) || n.length > 30,
    ),
);
none(
  "R7 no two dishes of the campaign share a name",
  (() => {
    const seen = new Map<string, string[]>();
    for (const id of at.keys()) {
      const n = getCampaignRecipe(id)!.name;
      seen.set(n, [...(seen.get(n) ?? []), name(id)]);
    }
    return [...seen].filter(([, v]) => v.length > 1).map(([n, v]) => `${n}: ${v}`);
  })(),
);
none(
  "R8 every name belongs to a dish of the game",
  Object.keys(DISH_NAMES).filter((id) => !CAMPAIGN_RECIPES.some((r) => r.id === id)),
);
check(
  `R9 (report) ${[...at.values()].reduce((n, v) => n + v.length, 0)} servings, ${at.size} different dishes, ${[...at.values()].filter((v) => v.length > 1).length} of them twice`,
  true,
);

// M
none(
  "M1 a guest never orders what is made with equipment the campaign has not brought yet",
  MENU_UNLOCKS.flatMap((u) =>
    u.dishIds.flatMap((id) =>
      equipmentOf(getBusinessDish(id)!.sourceRecipeId)
        .filter((e) => (equipmentFirstLevel().get(e) ?? 99) > u.level)
        .map((e) => `${id} ${e} at ${u.level}`),
    ),
  ),
);
check(
  "M2 the menu still has 48 dishes, each once",
  BUSINESS_DISH_CATALOG.length === 48 &&
    new Set(BUSINESS_DISH_CATALOG.map((d) => d.sourceRecipeId)).size === 48,
  BUSINESS_DISH_CATALOG.length,
);

// G
{
  const plain = () => 1;
  const activation = { inactiveDishIds: [] } as never;
  const days = LEVELS.map((l) =>
    l.batchGroupRecipeIds?.length || menuGuestsPerService(Number(l.id.slice(6))) <= 0
      ? []
      : guestOrders(activation, l, plain).slice(0, menuGuestsPerService(Number(l.id.slice(6))) + 1),
  );
  const own: string[] = [];
  const twice: string[] = [];
  const soon: string[] = [];
  days.forEach((day, i) => {
    const level = LEVELS[i]!;
    const mine = [...recipeIdsOfLevel(level)].map((id) => getCampaignRecipe(id)!);
    day.forEach((r, k) => {
      if (mine.some((m) => looksAlike(m, r))) own.push(`${i + 1} ${name(r.id)}`);
      if (day.slice(0, k).some((d) => looksAlike(d, r))) twice.push(`${i + 1} ${name(r.id)}`);
      if (
        days
          .slice(Math.max(0, i - 3), i)
          .flat()
          .some((d) => d.id === r.id)
      )
        soon.push(`${i + 1} ${name(r.id)}`);
    });
  });
  check("G0 there are guests to look at", days.flat().length > 60, days.flat().length);
  none("G1 a guest never orders the service's own dish, nor one that looks like it", own);
  none("G2 never the same dish twice in a service, nor two that look alike", twice);
  none("G3 never again in the next three services", soon);
  const count = new Map<string, number>();
  for (const r of days.flat()) count.set(r.id, (count.get(r.id) ?? 0) + 1);
  const many = [...count.values()];
  check(
    `G4 the whole menu goes round: ${count.size} dishes, the most ordered one ${Math.max(...many)} times over the campaign`,
    count.size >= 44 && Math.max(...many) <= 7,
    [...count].sort((a, b) => b[1] - a[1]).slice(0, 5),
  );
  check(
    "G5 the same menu brings the same guests",
    JSON.stringify(guestOrders(activation, LEVELS[69]!, plain).map((r) => r.id)) ===
      JSON.stringify(guestOrders(activation, LEVELS[69]!, plain).map((r) => r.id)),
  );
  const two = activeMenuRecipes(activation, 40).slice(0, 2);
  check(
    "G6 a menu too short for the rules still feeds its guests",
    notOfTheService(
      {
        ...LEVELS[39]!,
        recipePoolIds: two.map((r) => r.id),
        batchGroupRecipeIds: undefined,
      } as never,
      two,
    ).length === 2,
  );
}

console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
