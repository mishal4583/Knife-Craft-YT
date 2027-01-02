/**
 * HOW A DISH IS COOKED AND SERVED (supplies plan, developer 2026-10-10:
 * "use everything when necessary") — derived from the recipe alone, never
 * stored. One reading shared by the kitchen tools a dish needs
 * (kitchenTools.ts), the tableware it is served on and the takeaway
 * packaging it leaves in.
 *
 *  - `kind`: the cooking clip's reading (recipes/dishKind.ts) — fruit,
 *    salad, curry (pots, soups, sauces), bread, cooked, plated.
 *  - `cooking`: what happens on the stove / in the oven:
 *      oven  — bread, toast, crostini, gratin;
 *      fry   — rings, fajita, hash (a frying pan with oil);
 *      pot   — soups, curries, masalas, chutneys, bases;
 *      saute — sautés, duxelles, persillade, wok / stir-fry plates;
 *      grill — chicken, steak, salmon (seared or grilled);
 *  - `protein`: chicken / steak / salmon (or null);
 *  - `cheese`: mozzarella / cheddar (grated or sliced to order);
 *  - `skewer`: skewers (toothpicks);
 *  - `shared`: boards and plates "for Two" / "for the House";
 *  - `messy`: eaten with fingers or sauce — curries, fried, skewers.
 *
 * Pure; nothing reads RESTAURANT_MODE.
 */
import type { RecipeDefinition } from "../recipes/recipeTypes";
import { dishKindFor, type DishKind } from "../recipes/dishKind";

export type Cooking = "oven" | "fry" | "pot" | "saute" | "grill";

export type DishService = {
  kind: DishKind;
  cooking: readonly Cooking[];
  protein: "chicken" | "steak" | "salmon" | null;
  cheese: boolean;
  skewer: boolean;
  shared: boolean;
  messy: boolean;
};

const OVEN_NAME = /bread|toast|bruschetta|crostini|baguette|gratin|rounds/i;
/**
 * Cold boards served with sliced bread (Transformation Phase F, 2026-10-25): their bread
 * is sliced, not baked, so they need no oven (sheet pans, oven mitts). They stay kind
 * "bread" for the clip, tableware and packaging.
 */
const COLD_BOARD_RECIPE_IDS: ReadonlySet<string> = new Set(["camp-peach-cheddar-board"]);
const FRY_NAME = /fajita|hash/i;
const SAUTE_NAME = /saut|duxelles|persillade|wok|stir/i;
const SKEWER_NAME = /skewer/i;
const SHARED_NAME = /for two|for the house|board|sampler|grand service plate/i;
const CHEESE = new Set(["mozzarella", "cheddar"]);
const PROTEIN = new Set(["chicken", "steak", "salmon"]);

/**
 * The dishes of 2027-01-01 say it themselves: their names are the real ones ("Steak Frites"), and a name does not tell the fryer from the grill. `bread` and the rest of the profile
 * are read as always.
 */
const COOKED_ON: Readonly<Record<string, readonly Cooking[]>> = {
  "camp-pizza-margherita": ["oven"],
  "camp-pizza-capricciosa": ["oven"],
  "camp-chicken-parmigiana": ["oven"],
  "camp-ratatouille": ["oven"],
  "camp-cheese-souffle": ["oven"],
  "camp-tarte-tatin": ["oven"],
  "camp-kiwi-pavlova": ["oven"],
  "camp-fried-zucchini-sticks": ["fry"],
  "camp-zucchini-tzatziki": ["fry"],
  "camp-salmon-fish-chips": ["fry"],
  "camp-onion-bhaji": ["fry"],
  "camp-churros": ["fry"],
  "camp-sweet-potato-fries": ["fry"],
  "camp-apple-bunuelos": ["fry"],
  "camp-vegetable-tempura": ["fry"],
  "camp-steak-frites": ["fry", "grill"],
  "camp-zucchini-frittata": ["saute"],
  "camp-shakshuka": ["saute"],
  "camp-salmon-paella": ["saute"],
  "camp-chicken-provencal": ["saute"],
  "camp-spinach-omelette": ["saute"],
  "camp-salmon-florentine": ["saute"],
  "camp-okonomiyaki": ["saute"],
  "camp-egg-fried-rice": ["saute"],
  "camp-pineapple-fried-rice": ["saute"],
  "camp-corn-quesadilla": ["grill"],
  "camp-calzone": ["oven"],
  "camp-eggplant-parmigiana": ["oven"],
  "camp-garden-quiche": ["oven"],
  "camp-beef-wellington": ["oven"],
  "camp-salmon-en-croute": ["oven"],
  "camp-salmon-papillote": ["oven"],
  "camp-chicken-pot-pie": ["oven"],
  "camp-spanakopita": ["oven"],
  "camp-garlic-naan": ["oven"],
  "camp-chicken-enchiladas": ["oven"],
  "camp-chicken-katsu": ["fry"],
  "camp-potato-croquettes": ["fry"],
  "camp-vegetable-samosas": ["fry"],
  "camp-beef-empanadas": ["fry"],
  "camp-baja-fish-tacos": ["fry"],
  "camp-spring-rolls": ["fry"],
  "camp-sweet-sour-chicken": ["fry", "saute"],
  "camp-lomo-saltado": ["fry", "saute"],
  "camp-falafel": ["fry"],
  "camp-thai-fish-cakes": ["fry"],
  "camp-korean-fried-chicken": ["fry", "saute"],
  "camp-chicken-fajitas": ["grill"],
  "camp-chicken-satay": ["grill"],
  "camp-banh-mi": ["grill"],
  "camp-cheesesteak": ["saute"],
  "camp-chicken-yakisoba": ["saute"],
  "camp-oyakodon": ["saute"],
  "camp-salmon-onigiri": ["saute"],
  "camp-mushroom-crepes": ["saute"],
  "camp-chicken-arepas": ["saute"],
  "camp-pad-thai": ["saute"],
  "camp-japchae": ["saute"],
  "camp-kimbap": ["saute"],
  "camp-tteokbokki": ["saute"],
  "camp-chicken-ramen": ["saute"],
  "camp-beef-stroganoff": ["saute"],
  "camp-beef-sukiyaki": ["saute"],
  "camp-pot-au-feu": ["saute"],
  "camp-potage-crecy": ["saute"],
  "camp-chili-con-carne": ["saute"],
  "camp-tom-kha-gai": ["saute"],
  "camp-massaman": ["saute"],
  "camp-thai-green-curry": ["saute"],
  "camp-japanese-beef-curry": ["saute"],
  "camp-chicken-biryani": ["saute"],
  "camp-kimchi-stew": ["saute"],
  "camp-salmon-sushi-rolls": [],
  "camp-steamed-dumplings": [],
  "camp-flamed-salmon-nigiri": [],
  "camp-steamed-ginger-salmon": [],
};

/** The words that say how a dish is cooked and served: a renamed dish keeps its kitchen's own. */
export const kitchenNameOf = (recipe: RecipeDefinition): string =>
  recipe.kitchenName ?? recipe.name;

const cache = new Map<string, DishService>();

/** How `recipe` is cooked and served (derived; cached per recipe id). */
export function dishServiceFor(recipe: RecipeDefinition): DishService {
  const hit = cache.get(recipe.id);
  if (hit) return hit;
  const name = kitchenNameOf(recipe);
  const kind = dishKindFor(recipe.id, name);
  const ids = recipe.components.map((c) => c.ingredientId as string);
  const techniques = recipe.components.map((c) => c.technique as string);
  const protein = (ids.find((id) => PROTEIN.has(id)) ?? null) as DishService["protein"];
  const cooking = new Set<Cooking>();
  const known = COOKED_ON[recipe.id];
  if (!COLD_BOARD_RECIPE_IDS.has(recipe.id) && (kind === "bread" || OVEN_NAME.test(name)))
    cooking.add("oven");
  if (techniques.includes("rings") || FRY_NAME.test(name)) cooking.add("fry");
  if (kind === "curry") cooking.add("pot");
  if (SAUTE_NAME.test(name)) cooking.add("saute");
  if (protein) cooking.add("grill");
  if (known) {
    cooking.clear();
    for (const c of known) cooking.add(c);
  }
  const skewer = SKEWER_NAME.test(name);
  const service: DishService = {
    kind,
    cooking: [...cooking],
    protein,
    cheese: ids.some((id) => CHEESE.has(id)),
    skewer,
    shared: SHARED_NAME.test(name),
    messy: kind === "curry" || cooking.has("fry") || skewer,
  };
  cache.set(recipe.id, service);
  return service;
}
