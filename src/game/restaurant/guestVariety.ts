/**
 * WHAT THE GUESTS ORDER, WITHOUT REPEATS (developer 2027-01-01: "make a plan for fixing the repeated dish issue"; docs/planning/NO-REPEATED-DISHES-PLAN-2027-01-01.md).
 *
 *  1. a guest never orders a dish of the service itself, nor one that looks the same (`looksAlike`);
 *  2. no dish twice in one service, nor again in the next three services;
 *  3. what was ordered least comes first, so the whole menu goes round before anything returns.
 *
 * A rule gives way only when the menu is too short for it (the last rule first, rule 1 never before the rest): a guest always has something to order.
 * Pure: the same menu and service give the same guests, and the services before are worked out the same way, so nothing is saved. RULE CHANGE (2027-01-01): a popular
 * dish's rise no longer makes the FORECAST rarer (going round does that already); it still weighs when a guest must take another dish (orderPool.ts).
 */
import { LEVELS } from "../levels/levelDefinitions";
import type { LevelDefinition } from "../levels/levelTypes";
import { levelNumber, recipeIdsOfLevel } from "../levels/levelMastery";
import { getCampaignRecipe } from "../recipes/campaignRecipes";
import type { RecipeDefinition } from "../recipes/recipeTypes";
import { generateOrder } from "../service/OrderGenerator";
import { makeSeededRand } from "../business/businessDeterministicRandom";
import type { BusinessMenuActivationState } from "../business/businessMenuActivation";
import { activeMenuRecipes } from "./restaurantMenu";
import { OPTIONAL_GUESTS_FROM_LEVEL, menuGuestsPerService } from "./restaurantProgression";

/** Dishes a player takes for the same one although their foods differ a little. The one list: a new look-alike is added here. */
const SAME_TO_THE_EYE: readonly (readonly string[])[] = [
  ["caprese-plate", "caprese-skewers-batch", "bruschetta-for-the-house", "insalata-tricolore"],
  ["tomato-basil-toast", "baguette-crostini-prep", "bruschetta-trio"],
  ["chicken-dice-batch-a", "fusion2-pepper-batch-a", "chicken-pepper-stirfry"],
  ["thai-chicken-basil", "thai-aromatic-batch-a", "thai-chicken-branch"],
  ["indian-tomato-3way-a", "business-tomato-chicken"],
  ["avocado-baguette-toast", "avocado-plate"],
  ["pumpkin-curry-dice", "pumpkin-coconut-curry"],
  ["french-salmon-asparagus", "finale-garlic-grand-b"],
  ["cucumber-tomato-mezze", "kachumber-salad", "greek-salad"],
  ["pizza-margherita", "pizza-capricciosa"],
  ["fried-zucchini-sticks", "zucchini-tzatziki"],
  ["latin-garden-plate", "latin-avocado-3way-a"],
  ["fusion2-garlic-3way-a", "fusion2-garlic-3way-b"],
];
const foodsOf = (r: RecipeDefinition): string =>
  [...new Set(r.components.map((c) => c.ingredientId))].sort().join("+");
export function looksAlike(a: RecipeDefinition, b: RecipeDefinition): boolean {
  if (a.id === b.id || foodsOf(a) === foodsOf(b)) return true;
  const [x, y] = [a.id.replace(/^camp-/, ""), b.id.replace(/^camp-/, "")];
  return SAME_TO_THE_EYE.some((g) => g.includes(x) && g.includes(y));
}

const ownDishes = (level: LevelDefinition): RecipeDefinition[] =>
  [...recipeIdsOfLevel(level)]
    .map((id) => getCampaignRecipe(id))
    .filter((r): r is RecipeDefinition => !!r);
/** The dishes of `menu` that are none of the service's own. All of them when that leaves nothing. */
export function notOfTheService(
  level: LevelDefinition,
  menu: readonly RecipeDefinition[],
): RecipeDefinition[] {
  const own = ownDishes(level);
  const rest = menu.filter((r) => !own.some((o) => looksAlike(o, r)));
  return rest.length ? rest : [...menu];
}

/** Guests worked out ahead for a service: the timetable's, the walk-in, and the seats the kitchens and the crowd can add. */
const SPARE_GUESTS = 3;
/** A full, popular restaurant seats many more: they get their order too, after those above, and do not make a dish rest. */
const CROWD_GUESTS = 14;
const QUIET_SERVICES = 3;
const remembered = new Map<string, RecipeDefinition[][]>();

/** Who would order what at every service up to `n`, in order of arrival (index = service number). */
function calendar(
  activation: BusinessMenuActivationState,
  n: number,
  weightOf: (r: RecipeDefinition, level: number) => number,
): RecipeDefinition[][] {
  const menus = Array.from({ length: n + 1 }, (_, l) =>
    l >= OPTIONAL_GUESTS_FROM_LEVEL ? activeMenuRecipes(activation, l) : [],
  );
  const key = `${n}|${menus.map((m) => m.map((r) => r.id).join()).join("|")}`;
  const known = remembered.get(key);
  if (known) return known;
  const days: RecipeDefinition[][] = menus.map(() => []);
  const times = new Map<string, number>();
  for (let l = OPTIONAL_GUESTS_FROM_LEVEL; l <= n; l++) {
    const level = LEVELS[l - 1];
    if (!level || level.batchGroupRecipeIds?.length || menuGuestsPerService(l) <= 0) continue;
    const menu = notOfTheService(level, menus[l]!);
    const before = days
      .slice(Math.max(0, l - QUIET_SERVICES), l)
      .flatMap((day, k, last) =>
        day.slice(0, menuGuestsPerService(l - last.length + k) + 1 + SPARE_GUESTS),
      );
    const today: RecipeDefinition[] = [];
    const rand = makeSeededRand(l * 104729 + 17);
    const want = Math.min(menu.length, menuGuestsPerService(l) + 1 + CROWD_GUESTS);
    while (today.length < want) {
      const left = menu.filter((r) => !today.some((t) => t.id === r.id));
      const unlike = left.filter((r) => !today.some((t) => looksAlike(t, r)));
      const fresh = unlike.filter((r) => !before.some((t) => t.id === r.id));
      const choice = fresh.length ? fresh : unlike.length ? unlike : left;
      const least = Math.min(...choice.map((r) => times.get(r.id) ?? 0));
      const pick = generateOrder(
        {
          unlockedRecipes: choice.filter((r) => (times.get(r.id) ?? 0) === least),
          recentRecipeIds: [],
          recentCuisineIds: today.map((r) => r.cuisineId),
          weightOf: (r) => weightOf(r, l),
        },
        rand,
      );
      if (!pick) break;
      today.push(pick);
    }
    // only those the timetable really seats count as ordered
    for (const r of today.slice(0, menuGuestsPerService(l) + 1))
      times.set(r.id, (times.get(r.id) ?? 0) + 1);
    days[l] = today;
  }
  if (remembered.size > 24) remembered.clear();
  remembered.set(key, days);
  return days;
}

/** The dishes the guests of `level` order, first the menu guests, then the walk-in: more than are seated, so the caller takes as many as come. */
export function guestOrders(
  activation: BusinessMenuActivationState,
  level: LevelDefinition,
  weightOf: (r: RecipeDefinition, level: number) => number,
): RecipeDefinition[] {
  const n = levelNumber(level.id);
  return calendar(activation, n, weightOf)[n] ?? [];
}
