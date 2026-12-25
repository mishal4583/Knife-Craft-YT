/**
 * WHAT EVERY DISH NEEDS AT THE STOVE (real cooking, developer 2026-12-24: "start building for all the levels"; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md).
 * One table says how a dish is cooked (docs/planning/COOKING-METHODS-ANALYSIS-2026-12-24.md); one rule for each way of cooking turns the dish's own cut
 * ingredients into steps in the order a cook would use. Every ingredient that is cut is used once, and nothing else: the rest are free basics that are never
 * bought (oil, salt, soy sauce, spice, stock, water). A dish that is in no list is not cooked: it is arranged on the plate and dressed.
 */
import { getCampaignRecipe } from "../recipes/campaignRecipes";
import {
  COOK_FOODS,
  type CookFoodId,
  type CookRecipe,
  type CookStep,
  type Liquid,
  type WareId,
} from "./cookLine";

export type CookMethod =
  "grill" | "pan" | "wok" | "pot" | "boil" | "fry" | "oven" | "toast" | "cold";

/** Recipe ids without their "camp-". `toast`: the bread bakes in the oven first (ovenStep.ts), then it is topped here. */
const METHODS: Record<Exclude<CookMethod, "cold">, readonly string[]> = {
  grill: [
    "chicken-slice-intro",
    "chicken-cabbage-carrot",
    "eggplant-antipasto",
    "steak-slice-intro",
    "chicken-halve-slice",
    "steak-mushroom-cabbage",
    "steak-slice-dice",
    "steak-carrot-plate",
    "chicken-protein-branch",
    "steak-protein-branch",
    "italian-chicken-artichoke",
    "med-chicken-watermelon",
    "med-lemon-3way-b",
    "latin-steak-corn",
    "latin-chicken-avocado-grapes",
    "korean-grand-service-plate",
    "fusion-carrot-3way-b",
    "fusion-mushroom-batch-b",
    "finale-chicken-grand",
    "finale-steak-salmon-batch-a",
    "finale-garlic-grand-a",
    "finale-garlic-grand-c",
    "ribeye-herb-butter",
    "eggplant-plate",
    "chicken-halve-dice",
    "chicken-garden-plate",
    "italian-chicken-branch",
    "french-steak-turnip",
    "french-steak-branch",
    "latin-chicken-branch",
    "fusion2-steak-branch",
    "finale-chicken-branch-grand",
  ],
  pan: [
    "asparagus-carrot-precision-plate",
    "french-salmon-asparagus",
    "salmon-carrot-plate",
    "mushroom-garlic-saute-prep",
    "mushroom-duxelles-prep",
    "salmon-tofu-spinach",
    "sweetpotato-hash",
    "med-salmon-lemon",
    "med-lemon-3way-a",
    "med-salmon-branch",
    "thai-salmon-coconut",
    "thai-salmon-mango",
    "thai-aromatic-batch-b",
    "fusion-salmon-cabbage",
    "fusion-mushroom-batch-a",
    "fusion-carrot-3way-a",
    "fusion2-salmon-basil",
    "fusion2-garlic-3way-b",
    "finale-steak-salmon-batch-b",
    "finale-garlic-grand-b",
    "asparagus-persillade-cup",
    "turnip-persillade-bowl",
    "salmon-persillade",
    "mushroom-spinach-bowl",
    "aromatic-garlic-smash",
    "pepper-two-ways",
    "korean-garlic-onion-base",
    "indian-onion-batch-b",
    "fusion-salmon-branch",
    "fusion2-pepper-batch-b",
    "onion-prep-chain",
  ],
  wok: [
    // thin-sliced meat, cooked as it was cut (bulgogi and its like)
    "korean-steak-cabbage",
    "korean-steak-julienne-carrot",
    "korean-steak-batch-a",
    "korean-steak-batch-b",
    "korean-chicken-branch",
    "fusion-steak-spinach",
    "fusion2-garlic-3way-c",
    "chicken-carrot-plate",
    "chicken-julienne-cabbage",
    "chicken-julienne-carrot-bowl",
    "chicken-julienne-pepper-cup",
    "pepper-fajita-julienne",
    "tofu-broccoli-bowl",
    "chicken-broccoli-plate",
    "steak-pepper-stirfry",
    "chicken-pepper-stirfry",
    "carrot-pepper-batch",
    "carrot-peapod-batch",
    "cabbage-cauliflower-bowl",
    "eggplant-green-onion-wok-bowl",
    "chicken-dice-batch-a",
    "chicken-dice-batch-b",
    "chicken-dice-batch-c",
    "tofu-cauliflower-bowl",
    "full-wok-plate",
    "thai-chicken-basil",
    "thai-greenbean-pepper",
    "thai-chicken-branch",
    "thai-aromatic-batch-a",
    "korean-chicken-spinach",
    "green-bean-tofu-wok-bowl",
    "fusion2-garlic-3way-a",
    "fusion2-pepper-batch-a",
    "fusion2-chicken-broccoli",
  ],
  pot: [
    "french-onion-base",
    "potato-veloute-base",
    "potato-curry-base",
    "onion-tomato-masala-base",
    "garlic-curry-paste",
    "mango-chutney-base",
    "pumpkin-coconut-curry",
    "pumpkin-curry-dice",
    "indian-tomato-3way-a",
    "indian-tomato-3way-b",
    "spinach-curry",
    "cauliflower-curry",
    "potato-tomato-curry",
    "pea-tomato-curry",
    "eggplant-masala-prep",
    "garden-minestrone-base",
    "pumpkin-garlic-curry",
    "mango-garlic-chutney",
    "indian-steak-curry",
    "indian-chicken-rings",
    "indian-onion-batch-a",
  ],
  boil: [
    "halved-potato-bowl",
    "celery-potato-prep",
    "julienne-trio-potato",
    "herb-butter-vegetable-plate",
    "french-turnip-carrot",
    "french-carrot-batch-a",
    "sweet-potato-strawberry-plate",
    "french-carrot-batch-b",
    "peeled-potato-bowl",
    "indian-potato-branch",
    "cauliflower-chop-bowl",
    "carrot-chop-bowl",
  ],
  fry: ["finale-onion-rings-smash", "onion-rings-basket", "indian-onion-rings-plate"],
  oven: ["potato-onion-gratin-prep"],
  toast: [
    "garlic-bread",
    "tomato-basil-toast",
    "mushroom-bruschetta",
    "bruschetta-trio",
    "avocado-baguette-toast",
    "bruschetta-for-the-house",
    "family-antipasto-for-two",
    "baguette-rounds",
    "baguette-cheddar-rounds",
    "baguette-crostini-prep",
  ],
};
const METHOD_OF: ReadonlyMap<string, CookMethod> = new Map(
  (Object.entries(METHODS) as [CookMethod, readonly string[]][]).flatMap(([m, ids]) =>
    ids.map((id) => [`camp-${id}`, m] as const),
  ),
);
export const cookMethodOf = (id: string): CookMethod => METHOD_OF.get(id) ?? "cold";

/** Never on the heat, whatever the dish. */
const FRESH: ReadonlySet<string> = new Set([
  ...["springonion", "basil", "parsley", "cilantro", "butter", "mozzarella", "cheddar"],
  ...["cucumber", "avocado", "lettuce", "radish", "fennel", "lemon", "lime", "orange", "kiwi"],
  ...["watermelon", "pineapple", "grapes", "strawberry", "pear", "apple", "pomegranate", "peach"],
]);
const HERBS: ReadonlySet<string> = new Set([
  ...["springonion", "basil", "parsley", "cilantro", "chilli", "garlic", "ginger", "lemon", "lime"],
]);
const BREADS: ReadonlySet<string> = new Set(["bread", "baguette"]);
/** Goes in first and flavours the oil. */
const AROMATICS = ["onion", "garlic", "ginger", "chilli"];
const ON_THE_GRILL: ReadonlySet<string> = new Set([
  ...["mushroom", "eggplant", "corn", "asparagus", "artichoke", "onion", "pepper"],
]);

const isFood = (id: string): id is CookFoodId => id in COOK_FOODS;

/**
 * MEAT, CUT BEFORE OR AFTER (developer 2026-12-25: "chicken, beef and salmon are cut before cooking and while cooking it is not cut"). As the real dish is made:
 *  - CARVED: a grilled breast, a steak and a pan-fried salmon fillet are cooked WHOLE and cut afterwards. The player cuts everything else, cooks, then cuts the
 *    cooked meat (carveSteps; Preparation.tsx; the board shows it cooked);
 *  - CUT FIRST: stir-fries, curries and the pans below take the meat as it was cut: strips for a slice or a julienne, cubes for a dice.
 */
const MEAT = ["chicken", "steak", "salmon"] as const;
const isMeat = (id: string) => (MEAT as readonly string[]).includes(id);
/** Pan dishes made with pieces of salmon, not with a fillet. */
const PIECES_IN_THE_PAN: ReadonlySet<string> = new Set([
  "camp-salmon-tofu-spinach",
  "camp-fusion2-garlic-3way-b",
  "camp-fusion2-pepper-batch-b",
]);
/** The meats of a dish that are cooked whole and cut afterwards. */
export function carvedMeats(recipeId: string): readonly string[] {
  const method = cookMethodOf(recipeId);
  const whole = method === "grill" || (method === "pan" && !PIECES_IN_THE_PAN.has(recipeId));
  if (!whole) return [];
  const used = getCampaignRecipe(recipeId)?.components.map((c) => c.ingredientId as string) ?? [];
  return MEAT.filter((m) => used.includes(m));
}

type Cut = { ingredient: string; chainBreak?: boolean };
/** The cutting steps in the order they are really done: the meat that is carved comes last, after the stove. Every step stays, each ingredient's own steps together. */
export function carveSteps<T extends Cut>(recipeId: string, steps: readonly T[]): T[] {
  const carved = carvedMeats(recipeId);
  if (!steps.some((s) => carved.includes(s.ingredient))) return [...steps];
  // a run: one piece of food and everything that is done to it
  const runs: T[][] = [];
  steps.forEach((s, i) => {
    if (i === 0 || s.chainBreak || s.ingredient !== steps[i - 1]!.ingredient) runs.push([s]);
    else runs.at(-1)!.push(s);
  });
  const later = (r: T[]) => carved.includes(r[0]!.ingredient);
  const out: T[] = [];
  for (const run of [...runs.filter((r) => !later(r)), ...runs.filter(later)]) {
    // two runs of one food that now lie side by side are still two pieces of it
    const again = out.at(-1)?.ingredient === run[0]!.ingredient;
    out.push(...run.map((s, i) => (i === 0 && again ? { ...s, chainBreak: true } : s)));
  }
  return out;
}

/** How each cut ingredient looks at the stove: the food's own picture, or the meat's as it was cut. */
type Look = (id: string) => CookFoodId;
const known = (food: string): CookFoodId => {
  if (!isFood(food)) throw new Error(`the stove does not know ${food}`);
  return food;
};
function lookOf(recipeId: string): Look {
  const carved = carvedMeats(recipeId);
  const cuts = getCampaignRecipe(recipeId)?.components ?? [];
  const diced = (id: string) => {
    const mine = cuts.filter((c) => c.ingredientId === id);
    return mine.length > 0 && mine.every((c) => c.technique === "dice");
  };
  const raw = cookMethodOf(recipeId) === "cold";
  return (id) => {
    if (!isMeat(id) || carved.includes(id)) return known(id);
    if (raw) return diced(id) ? "sashimi-cube" : "sashimi";
    return known(`${id}-${diced(id) ? "cube" : "strip"}`);
  };
}
const put = (food: CookFoodId, on: WareId, count = 1): Extract<CookStep, { kind: "food" }> => ({
  kind: "food",
  food,
  on,
  count,
});
const basic = (id: "oil" | "salt" | "soy" | "water" | "stock" | "spice", on: WareId): CookStep => ({
  kind: "basic",
  id,
  on,
});

/**
 * Foods for one pan in the order they go in: the base first, then what cooks longest. Each waits (`after`) until the one before has had its head start, so that
 * everything turns golden together.
 */
function inOrder(
  ids: readonly string[],
  on: WareId,
  look: Look,
  base: readonly string[] = AROMATICS,
): CookStep[] {
  const cook = (id: string) => COOK_FOODS[look(id)].cookMs;
  const first = base.filter((a) => ids.includes(a));
  const rest = ids.filter((id) => !first.includes(id)).sort((a, b) => cook(b) - cook(a));
  const pieces = rest.filter((id) => look(id) !== id);
  const steps = first.map((id) => put(look(id), on));
  let before = first.at(-1);
  for (const id of [...pieces, ...rest.filter((x) => !pieces.includes(x))]) {
    const step = put(look(id), on);
    if (before) {
      const ms = first.includes(before)
        ? 1500
        : Math.max(1000, Math.round((cook(before) - cook(id)) * 0.6));
      step.after = { food: look(before), ms };
    }
    steps.push(step);
    before = id;
  }
  return steps;
}

const freshSteps = (ids: readonly string[], look: Look): CookStep[] =>
  [...ids.filter((i) => !HERBS.has(i)), ...ids.filter((i) => HERBS.has(i))].map((id) => ({
    kind: "fresh",
    food: look(id),
  }));

function build(id: string, name: string, cut: readonly string[]): CookRecipe {
  const method = cookMethodOf(id);
  const look = lookOf(id);
  const carve = carvedMeats(id);
  const bread = cut.filter((i) => BREADS.has(i));
  const base: CookStep[] = bread.map((b) => ({
    kind: "fresh",
    food: look(b),
    base: true,
  }));
  const food = cut.filter((i) => !BREADS.has(i));
  // (a mango beside a pan-fried fillet is a salsa, not a stew)
  const isCool = (i: string) => FRESH.has(i) || (method === "pan" && i === "mango");
  const cool = food.filter(isCool);
  const hot = food.filter((i) => !isCool(i));
  const made = (
    wares: readonly WareId[],
    steps: readonly CookStep[],
    more: { liquid?: Liquid; bowl?: true } = {},
  ): CookRecipe => ({
    id,
    name,
    wares,
    steps,
    ...more,
    ...(carve.length ? { carve } : {}),
  });

  switch (method) {
    case "grill": {
      const meat = hot.filter((i) => COOK_FOODS[look(i)].turns);
      const beside = hot.filter((i) => !meat.includes(i) && ON_THE_GRILL.has(i));
      const others = hot.filter((i) => !meat.includes(i) && !beside.includes(i));
      // grilled vegetables alone need no second pan for a little garlic: it goes on raw, as in an antipasto
      const pan = meat.length ? others : [];
      const raw = meat.length ? [] : others;
      const pieces = (i: string) =>
        meat.length > 1
          ? 1
          : i === "steak" && !pan.length && beside.length < 2 && beside.length + 3 <= 4
            ? 3
            : 2;
      return made(pan.length ? ["grill", "pan"] : ["grill"], [
        ...(pan.length ? [basic("oil", "pan")] : []),
        ...meat.map((i) => put(look(i), "grill", pieces(i))),
        ...(meat.length ? [basic("salt", "grill")] : []),
        ...beside.map((i) => put(look(i), "grill", meat.length ? 1 : 2)),
        ...inOrder(pan, "pan", look),
        ...freshSteps([...cool, ...raw], look),
      ]);
    }
    case "pan":
      return made(
        ["pan"],
        [
          basic("oil", "pan"),
          ...inOrder(hot, "pan", look),
          basic("salt", "pan"),
          ...freshSteps(cool, look),
        ],
      );
    case "wok":
      return made(
        ["wok"],
        [
          basic("oil", "wok"),
          ...inOrder(hot, "wok", look),
          basic("soy", "wok"),
          ...freshSteps(cool, look),
        ],
      );
    case "pot": {
      const first = [...AROMATICS, "celery"];
      const foods = inOrder(hot, "pot", look, first);
      const bases = hot.filter((i) => first.includes(i)).length;
      const curry = hot.some((i) => i === "ginger" || i === "chilli") || /curry|masala/i.test(name);
      return made(
        ["pot"],
        [
          basic("oil", "pot"),
          ...foods.slice(0, bases),
          ...(bases ? [basic(curry ? "spice" : "salt", "pot")] : []),
          ...foods.slice(bases),
          ...(bases ? [] : [basic("spice", "pot")]),
          basic("stock", "pot"),
          ...freshSteps(cool, look),
        ],
        { liquid: hot.includes("tomato") ? "tomato" : curry ? "curry" : "cream", bowl: true },
      );
    }
    case "boil":
      return made(
        ["pot"],
        [
          basic("water", "pot"),
          basic("salt", "pot"),
          ...inOrder(hot, "pot", look, []),
          ...freshSteps(cool, look),
        ],
        { liquid: "water" },
      );
    case "fry": {
      const fried = hot.filter((i) => i !== "tomato");
      return made(
        ["pot"],
        [
          basic("oil", "pot"),
          ...inOrder(fried, "pot", look, []),
          basic("salt", "pot"),
          ...freshSteps([...cool, ...hot.filter((i) => i === "tomato")], look),
        ],
        { liquid: "oil" },
      );
    }
    case "oven":
      return made(
        ["oven"],
        [...inOrder(hot, "oven", look, []), basic("salt", "oven"), ...freshSteps(cool, look)],
      );
    case "toast": {
      // only the mushrooms are cooked, with the garlic; tomato and basil go on fresh
      const fried = hot.includes("mushroom") ? hot : [];
      return made(fried.length ? ["pan"] : [], [
        ...base,
        ...(fried.length
          ? [basic("oil", "pan"), ...inOrder(fried, "pan", look), basic("salt", "pan")]
          : []),
        ...freshSteps([...(fried.length ? [] : hot), ...cool], look),
        ...(fried.length ? [] : [{ kind: "basic", id: "oil", on: "plate" } as const]),
      ]);
    }
    case "cold": {
      const fruit = food.every((i) => FRUIT.has(i));
      return made(
        [],
        [
          ...base,
          ...freshSteps(food, look),
          ...(fruit
            ? []
            : [
                {
                  kind: "basic",
                  id: food.includes("salmon") ? "soy" : "oil",
                  on: "plate",
                } as const,
              ]),
        ],
      );
    }
  }
}
const FRUIT: ReadonlySet<string> = new Set([
  ...["orange", "lemon", "lime", "kiwi", "watermelon", "pineapple", "grapes", "strawberry"],
  ...["pear", "apple", "pomegranate", "peach", "mango", "coconut", "cheddar"],
]);

const made = new Map<string, CookRecipe>();
/** How this dish is cooked, or null for a dish the kitchen does not know. */
export function cookRecipe(id: string): CookRecipe | null {
  const known = made.get(id);
  if (known) return known;
  const recipe = getCampaignRecipe(id);
  if (!recipe) return null;
  const cut = [...new Set(recipe.components.map((c) => c.ingredientId as string))];
  const one = build(id, recipe.name, cut);
  made.set(id, one);
  return one;
}

/** The dishes of the developer's try-out link (?cook=1 …): one or two for each way of cooking. */
export const COOK_PREVIEW: readonly string[] = [
  "camp-steak-slice-intro",
  "camp-steak-carrot-plate",
  "camp-steak-pepper-stirfry",
  "camp-french-salmon-asparagus",
  "camp-halved-potato-bowl",
  "camp-cauliflower-curry",
  "camp-potato-onion-gratin-prep",
  "camp-mushroom-bruschetta",
  "camp-finale-onion-rings-smash",
  "camp-korean-grand-service-plate",
  "camp-garden-tomato-cucumber",
  "camp-french-steak-turnip",
  "camp-chicken-dice-batch-a",
  "camp-med-salmon-lemon",
  "camp-fusion2-pepper-batch-b",
  "camp-korean-steak-cabbage",
  "camp-salmon-avocado-plate",
];

/** ?cook=1 …: which dish the developer's preview link opens. */
export function cookPreviewIndex(): number {
  const n = Number(/[?&]cook=(\d+)/.exec(location.search)?.[1] ?? 1);
  return Math.min(COOK_PREVIEW.length, Math.max(1, n || 1)) - 1;
}

/** ?cook=6&kitchen=4: the preview in one of the six kitchens (1-6; the first without it). */
export function cookPreviewKitchen(): number {
  return Math.min(6, Math.max(1, Number(/[?&]kitchen=(\d+)/.exec(location.search)?.[1]) || 1));
}
