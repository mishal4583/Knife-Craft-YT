/**
 * WHAT EVERY DISH NEEDS AT THE STOVE (real cooking, developer 2026-12-24: "start building for all the levels"; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md).
 * One table says how a dish is cooked (docs/planning/COOKING-METHODS-ANALYSIS-2026-12-24.md); one rule for each way of cooking turns the dish's own cut
 * ingredients into steps in the order a cook would use. Every ingredient that is cut is used once; what the real dish needs besides (fat, seasoning, sauce, a finish) are
 * free kitchen basics that are never bought: dishPantry.ts says which, dish by dish (developer 2026-12-28). A dish that is in no list is not cooked: it is arranged on the plate and dressed.
 */
import { getCampaignRecipe } from "../recipes/campaignRecipes";
import {
  COOK_FOODS,
  type BasicId,
  type BasicWhen,
  type CookFoodId,
  type CookRecipe,
  type CookStep,
  type Liquid,
  type WareId,
} from "./cookLine";
import { PANTRY_IDS, pantryOf } from "./dishPantry";
import { bakedOn, ovenBreadOf } from "./ovenStep";
import { finishMoves } from "./finishing";
import { bakedWhole, isStationDish } from "./stationDishes";
import { NEW_DISH_IDS } from "@/game/recipes/newDishes";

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
    // the real dishes of 2027-01-01 (those that are not here are in stationDishes.ts)
    "steak-frites",
    "carne-asada-tacos",
    "chicken-tacos",
    "chicken-burrito-bowl",
  ],
  pan: [
    "salmon-florentine",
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
    "fusion-salmon-branch",
    "fusion2-pepper-batch-b",
    "onion-prep-chain",
    // cooked in the real dish (2026-12-28; they were laid raw on the plate, boiled or stir-fried in soy sauce)
    "zucchini-garden-plate",
    "italian-garden-plate",
    "onion-two-ways",
    "latin-pepper-batch-a",
    "latin-pepper-batch-b",
    "pepper-fajita-julienne",
    "cauliflower-chop-bowl",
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
    "pot-au-feu",
    "chili-con-carne",
    "tom-kha-gai",
    "massaman",
    "thai-green-curry",
    "japanese-beef-curry",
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
    "carrot-chop-bowl",
    "beetroot-plate",
    "beetroot-pomegranate-plate",
    "spinach-peapod-bowl",
  ],
  // in the deep fryer (RULE CHANGE, developer 2027-01-01, "add any new kind of equipment": the onion rings were fried in a pot of oil)
  fry: [
    "finale-onion-rings-smash",
    "onion-rings-basket",
    "indian-onion-rings-plate",
    "fried-zucchini-sticks",
    "salmon-fish-chips",
    "onion-bhaji",
    "zucchini-tzatziki",
    "churros",
    "sweet-potato-fries",
    "apple-bunuelos",
    "vegetable-tempura",
  ],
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
const GARLIC_LATE = AROMATICS.filter((a) => a !== "garlic");
const ON_THE_GRILL: ReadonlySet<string> = new Set([
  ...["mushroom", "eggplant", "corn", "asparagus", "artichoke", "onion", "pepper"],
]);

/** Made by the kitchen, never bought and never cut: they cook with the dish. */
export const FREE_FOOD: Readonly<Record<string, readonly CookFoodId[]>> = {
  "camp-carne-asada-tacos": ["tortilla"],
  "camp-chicken-tacos": ["tortilla"],
  "camp-churros": ["churro"],
};
/** Onion, tomato, garlic and the like that stay raw: a taco's salsa, a tzatziki. */
const SALSA: ReadonlySet<string> = new Set([
  "camp-carne-asada-tacos",
  "camp-chicken-tacos",
  "camp-zucchini-tzatziki",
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
  // (a Wellington, a salmon in pastry: baked whole at the oven station, then sliced; stationDishes.ts)
  const pastry = bakedWhole(recipeId);
  if (pastry) return [pastry.meat];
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
const basics = (ids: readonly BasicId[], on: WareId, when: BasicWhen): CookStep[] =>
  ids.map((id) => ({ kind: "basic", id, on, when }));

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

const warmFirst = (s: CookStep): number => (s.kind === "fresh" && s.warm ? 0 : 1);

/**
 * THE CUT SHOWS IN THE PAN (2026-12-27; RULE CHANGE, developer 2026-12-29, "the carrot is cut in chop but the final dish is not chopped"): a food looks at the stove and on the plate
 * as the player has just cut it. EVERY cut of every food is listed here with its picture (public/cook/<look>.webp); a cut that is not listed fails cook-line-qa N. The key is the last
 * cuts of the food, without the peeling and halving that came before them; "slice+dice" is one food cut two ways. Looks only: names, times and rules stay the food's.
 */
export const CUT_LOOKS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  apple: { julienne: "apple-sticks", radial: "apple", slice: "apple-slice" },
  artichoke: { slice: "artichoke" },
  asparagus: { chop: "asparagus", slice: "asparagus" },
  avocado: { halve: "avocado-half", slice: "avocado" },
  basil: { chiffonade: "basil-ribbons", chop: "basil-chopped" },
  beetroot: { slice: "beetroot" },
  broccoli: { chop: "broccoli" },
  butter: { slice: "butter" },
  cabbage: { chop: "cabbage", slice: "cabbage-shredded" },
  carrot: {
    slice: "carrot-rounds",
    chop: "carrot-chunks",
    dice: "carrot-cubes",
    julienne: "carrot-sticks",
  },
  cauliflower: { chop: "cauliflower" },
  celery: { julienne: "celery" },
  cheddar: { slice: "cheddar" },
  chilli: { slice: "chilli" },
  cilantro: { chop: "cilantro" },
  coconut: { chop: "coconut" },
  corn: { slice: "corn" },
  cucumber: { slice: "cucumber", julienne: "cucumber-sticks" },
  eggplant: { slice: "eggplant", dice: "eggplant-cubes" },
  fennel: { slice: "fennel" },
  garlic: { chop: "garlic-minced", rockMince: "garlic-minced", smash: "garlic-smashed" },
  ginger: { julienne: "ginger", rockMince: "ginger-minced" },
  grapes: { slice: "grapes" },
  greenbean: { chop: "greenbean" },
  kiwi: { slice: "kiwi" },
  lemon: { radial: "lemon" },
  lettuce: { chiffonade: "lettuce", chop: "lettuce-chopped" },
  lime: { radial: "lime" },
  mango: { dice: "mango", slice: "mango-slice" },
  mozzarella: { slice: "mozzarella" },
  mushroom: { slice: "mushroom" },
  onion: {
    rings: "onion",
    slice: "onion-sliced",
    chop: "onion-chopped",
    dice: "onion-chopped",
    "slice+dice": "onion-two",
  },
  orange: { radial: "orange" },
  parsley: { chiffonade: "parsley-ribbons", chop: "parsley" },
  peach: { slice: "peach" },
  peapod: { slice: "peapod" },
  pear: { julienne: "pear-sticks", slice: "pear" },
  pepper: { julienne: "pepper", dice: "pepper-diced", "julienne+dice": "pepper-two" },
  pineapple: { dice: "pineapple" },
  pomegranate: { halve: "pomegranate" },
  potato: {
    peel: "potato-peeled",
    halve: "potato-half",
    dice: "potato",
    chop: "potato",
    "dice+chop": "potato",
    julienne: "potato-sticks",
  },
  pumpkin: { dice: "pumpkin" },
  radish: { slice: "radish", julienne: "radish-sticks" },
  spinach: { chop: "spinach", chiffonade: "spinach-ribbons" },
  springonion: { slice: "springonion" },
  strawberry: { slice: "strawberry" },
  sweetpotato: { dice: "sweetpotato", julienne: "sweetpotato-sticks", slice: "sweetpotato-slice" },
  tofu: { dice: "tofu" },
  tomato: { slice: "tomato", dice: "tomato-diced", "dice+slice": "tomato-two" },
  turnip: { dice: "turnip", halve: "turnip-half" },
  watermelon: { dice: "watermelon" },
  zucchini: { slice: "zucchini", julienne: "zucchini-sticks" },
};
/** How a dish's food was cut in the end: "chop", or "slice+dice" when it was cut two ways. */
export function lastCuts(recipeId: string, food: string): string {
  const all = [
    ...new Set(
      (getCampaignRecipe(recipeId)?.components ?? [])
        .filter((c) => c.ingredientId === food)
        .map((c) => c.technique as string),
    ),
  ];
  const cut = all.filter((c) => c !== "peel");
  const last = cut.filter((c) => c !== "halve");
  return (last.length ? last : cut.length ? cut : all).join("+");
}
/** What goes into the batter before it is fried (public/cook/<look>-battered.webp). */
const BATTERED: ReadonlySet<string> = new Set([
  ...["onion", "onion-sliced", "zucchini", "zucchini-sticks", "salmon-strip", "apple-slice"],
  ...["sweetpotato-slice", "broccoli", "carrot-sticks"],
]);
function asCut(recipeId: string, step: CookStep): CookStep {
  if (step.kind === "basic" || (step.kind === "fresh" && step.base)) return step;
  let look = CUT_LOOKS[step.food]?.[lastCuts(recipeId, step.food)];
  if (step.kind === "food" && step.on === "fryer") {
    const plain = look ?? step.food;
    if (BATTERED.has(plain) && pantryOf(recipeId).on.fryer?.[0].includes("batter"))
      look = `${plain}-battered`;
  }
  // (rings in lemon or a masala dressing: red onion, as their paintings show)
  if (look === "onion" && RED_ONION.has(recipeId)) look = "onion-pink";
  // (leaves that never see the heat stay crisp)
  if (look === "spinach-ribbons" && step.kind === "fresh") look = "spinach-ribbons-raw";
  return look && look !== step.food ? { ...step, look } : step;
}

function build(id: string, name: string, cut: readonly string[]): CookRecipe {
  const method = cookMethodOf(id);
  const look = lookOf(id);
  const carve = carvedMeats(id);
  const pantry = pantryOf(id);
  const first = (w: WareId) => basics(pantry.on[w]?.[0] ?? [], w, "first");
  const season = (w: WareId) => basics(pantry.on[w]?.[1] ?? [], w, "season");
  const last = (w: WareId) => basics(pantry.on[w]?.[2] ?? [], w, "last");
  const dressing: CookStep[] = pantry.plate.map((b) => ({ kind: "basic", id: b, on: "plate" }));
  const bread = cut.filter((i) => BREADS.has(i));
  // the slices as they came out of the oven (ovenStep.ts), or as they were cut on a cold board, which is not toasted
  const baked = method === "toast" ? ovenBreadOf(id) : null;
  const base: CookStep[] = bread.map((b) => ({
    kind: "fresh",
    food: look(b),
    base: true,
    look: `slice-${baked ?? "fresh"}`,
    name:
      baked === "garlic"
        ? "Garlic bread"
        : baked === "cheddar"
          ? "Cheddar toast"
          : baked
            ? "Toast"
            : "Bread",
  }));
  // (the garlic of garlic bread is in its butter, the cheddar of the crostini has melted on them: both were baked with the bread, ovenStep.ts)
  const food = cut.filter((i) => !BREADS.has(i) && !(baked && bakedOn(id).includes(i)));
  // (a mango beside a pan-fried fillet is a salsa, not a stew)
  const raw = (i: string) => SALSA.has(id) && ["onion", "tomato", "garlic", "chilli"].includes(i);
  const isCool = (i: string) =>
    (FRESH.has(i) && !(method === "fry" && i === "apple")) ||
    raw(i) ||
    (method === "pan" && i === "mango");
  const cool = food.filter(isCool);
  const hot = food.filter((i) => !isCool(i));
  const made = (
    wares: readonly WareId[],
    steps: readonly CookStep[],
    more: { liquid?: Liquid; bowl?: true } = {},
  ): CookRecipe => ({
    id,
    name,
    ...(pantry.real ? { real: pantry.real } : {}),
    wares,
    steps: [...steps, ...dressing].map((s) => asCut(id, s)),
    ...more,
    ...(carve.length
      ? { carve }
      : {
          finish: finishMoves(id, {
            bread: base.length > 0,
            bowl: more.bowl === true,
            carved: false,
          }),
        }),
  });

  switch (method) {
    case "grill": {
      const meat = hot.filter((i) => COOK_FOODS[look(i)].turns);
      const beside = hot.filter((i) => !meat.includes(i) && ON_THE_GRILL.has(i));
      const others = hot.filter((i) => !meat.includes(i) && !beside.includes(i));
      // grilled vegetables alone need no second pan for a little garlic: it goes on raw, as in an antipasto
      const pan = meat.length ? others : [];
      const uncooked = meat.length ? [] : others;
      // (steak frites: the chips go into the fryer, the steak on the grill)
      const second: WareId = pantry.on.fryer ? "fryer" : "pan";
      const pieces = (i: string) =>
        meat.includes("tortilla")
          ? 2
          : meat.length > 1
            ? 1
            : i === "steak" && !pan.length && beside.length < 2 && beside.length + 3 <= 4
              ? 3
              : 2;
      return made(pan.length ? ["grill", second] : ["grill"], [
        ...(pan.length ? first(second) : []),
        ...meat.filter((i) => i !== "tortilla").map((i) => put(look(i), "grill", pieces(i))),
        ...(meat.length ? season("grill") : []),
        // (the tortillas warm beside it once the meat is seasoned)
        ...meat.filter((i) => i === "tortilla").map((i) => put(look(i), "grill", pieces(i))),
        ...beside.map((i) => put(look(i), "grill", meat.length ? 1 : 2)),
        ...(meat.length ? [] : season("grill")),
        ...inOrder(pan, second, look, pan.length > 1 ? GARLIC_LATE : AROMATICS),
        ...(pan.length ? [...season(second), ...last(second)] : []),
        ...freshSteps([...cool, ...uncooked], look),
      ]);
    }
    case "pan":
      return made(
        ["pan"],
        [
          ...first("pan"),
          // (with a whole fillet, or in a persillade, the garlic would burn: it goes in near the end)
          ...inOrder(
            hot,
            "pan",
            look,
            carve.length || cut.includes("parsley") ? GARLIC_LATE : AROMATICS,
          ),
          ...season("pan"),
          ...last("pan"),
          ...freshSteps(cool, look),
        ],
      );
    case "wok":
      return made(
        ["wok"],
        [
          ...first("wok"),
          ...inOrder(hot, "wok", look),
          ...season("wok"),
          ...last("wok"),
          ...freshSteps(cool, look),
        ],
      );
    case "pot": {
      const early = [...AROMATICS, "celery"];
      const foods = inOrder(hot, "pot", look, early);
      const bases = hot.filter((i) => early.includes(i)).length || 1;
      const spiced =
        pantry.on.pot?.[1].includes("spice") || pantry.on.pot?.[2].includes("curryblock");
      return made(
        ["pot"],
        [
          ...first("pot"),
          ...foods.slice(0, bases),
          ...season("pot"),
          ...foods.slice(bases),
          ...last("pot"),
          ...freshSteps(cool, look),
        ],
        {
          liquid: hot.includes("tomato")
            ? "tomato"
            : pantry.on.pot?.[1].includes("greencurry")
              ? "green"
              : spiced
                ? "curry"
                : pantry.on.pot?.[2].includes("cream")
                  ? "cream"
                  : "broth",
          bowl: true,
        },
      );
    }
    case "boil":
      return made(
        ["pot"],
        [
          ...first("pot"),
          ...season("pot"),
          ...inOrder(hot, "pot", look, []),
          ...freshSteps(cool, look),
        ],
        { liquid: "water" },
      );
    case "fry": {
      const fried = hot.filter((i) => i !== "tomato");
      // what takes longest goes in first, and the rest when it has had its head start: the chips before the fish
      const time = (i: string) => COOK_FOODS[look(i)].cookMs;
      const basket = [...fried].sort((a, b) => time(b) - time(a));
      return made(
        ["fryer"],
        [
          ...first("fryer"),
          ...basket.map((i, n): CookStep => {
            const before = basket[n - 1];
            return before
              ? {
                  ...put(look(i), "fryer"),
                  after: {
                    food: look(before),
                    ms: Math.max(900, Math.round((time(before) - time(i)) * 0.8)),
                  },
                }
              : put(look(i), "fryer");
          }),
          ...season("fryer"),
          ...freshSteps([...cool, ...hot.filter((i) => i === "tomato")], look),
        ],
        { liquid: "oil" },
      );
    }
    case "oven":
      return made(
        ["oven"],
        [
          ...inOrder(hot, "oven", look, []),
          ...season("oven"),
          ...last("oven"),
          ...freshSteps(cool, look),
        ],
      );
    case "toast": {
      // only the mushrooms are cooked, with the garlic; tomato and basil go on fresh
      const fried = hot.includes("mushroom") ? hot : [];
      return made(fried.length ? ["pan"] : [], [
        ...base,
        ...(fried.length
          ? [...first("pan"), ...inOrder(fried, "pan", look), ...season("pan"), ...last("pan")]
          : []),
        // (a bruschetta: the garlic goes on the toast while it is warm, under the tomato; RULE CHANGE, developer 2026-12-29: it lay on top of the tomato)
        ...freshSteps([...(fried.length ? [] : hot), ...cool], look)
          .map((s): CookStep =>
            s.kind === "fresh" && s.food === "garlic" ? { ...s, warm: true } : s,
          )
          .sort((a, b) => warmFirst(a) - warmFirst(b)),
      ]);
    }
    case "cold":
      return made([], [...base, ...freshSteps(food, look)]);
  }
}

const RED_ONION: ReadonlySet<string> = new Set([
  "camp-pickled-onion-rings",
  "camp-indian-onion-batch-a",
  "camp-indian-onion-batch-b",
]);
const made = new Map<string, CookRecipe>();
/** How this dish is cooked, or null for a dish the kitchen does not know. */
export function cookRecipe(id: string): CookRecipe | null {
  const known = made.get(id);
  if (known) return known;
  // (made at another station: stationDishes.ts)
  if (isStationDish(id)) return null;
  const recipe = getCampaignRecipe(id);
  if (!recipe) return null;
  const cut = [
    ...new Set([
      ...recipe.components.map((c) => c.ingredientId as string),
      ...(FREE_FOOD[id] ?? []),
    ]),
  ];
  const one = build(id, recipe.name, cut);
  made.set(id, one);
  return one;
}

const finishing = new Map<string, CookRecipe | null>();
/**
 * The plate of a dish whose meat was cooked whole and has now been cut (developer 2026-12-29): everything lies on it, the meat in the pieces it was cut into, and
 * the player arranges and garnishes it. Null for every other dish: those are finished at the stove.
 */
export function finishingRecipe(id: string): CookRecipe | null {
  if (finishing.has(id)) return finishing.get(id)!;
  const pastry = bakedWhole(id);
  if (pastry) {
    const slices: CookRecipe = {
      id,
      name: getCampaignRecipe(id)?.name ?? "",
      wares: [],
      plated: true,
      finish: finishMoves(id, { bread: false, bowl: false, carved: true }),
      steps: [{ ...put(`${pastry.meat}-strip`, "oven"), look: `${pastry.as}-slice` }],
    };
    finishing.set(id, slices);
    return slices;
  }
  const cooked = cookRecipe(id);
  const cuts = getCampaignRecipe(id)?.components ?? [];
  const one: CookRecipe | null = !cooked?.carve
    ? null
    : {
        id,
        name: cooked.name,
        ...(cooked.real ? { real: cooked.real } : {}),
        wares: [],
        plated: true,
        finish: finishMoves(id, { bread: false, bowl: false, carved: true }),
        steps: cooked.steps.flatMap((s): CookStep[] => {
          // (what was sprinkled in the pan is in the food by now)
          if (s.kind === "basic") return s.on === "plate" ? [s] : [];
          if (s.kind !== "food" || !cooked.carve!.includes(s.food)) return [s];
          const mine = cuts.filter((c) => c.ingredientId === s.food).map((c) => c.technique);
          // (halved and then cut further: what is left is the last cut)
          const last = mine.filter((c) => c !== "halve" || mine.length === 1);
          const ways = new Set(last.map((c) => (c === "dice" ? "cube" : "strip")));
          return [...ways].map((way) => ({
            kind: "food",
            food: known(`${s.food}-${way}`),
            on: s.on,
            count: 1,
            // (a slice off the cooked meat shows its inside)
            ...(way === "strip" ? { look: `${s.food}-slice` } : {}),
          }));
        }),
      };
  finishing.set(id, one);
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

/** Every dish of the preview: the stove's examples, those of 2027-01-01, then all the others that are cooked (so each can be looked at by its name). */
export const PREVIEW_DISHES: readonly string[] = [
  ...new Set([...COOK_PREVIEW, ...NEW_DISH_IDS.map((id) => `camp-${id}`), ...PANTRY_IDS]),
];
/** ?cook=1 …, or ?cook=camp-pizza-margherita: which dish the developer's preview link opens. */
export function cookPreviewIndex(): number {
  const named = PREVIEW_DISHES.indexOf(
    /[?&]cook=(camp-[a-z0-9-]+)/.exec(location.search)?.[1] ?? "",
  );
  if (named >= 0) return named;
  const n = Number(/[?&]cook=(\d+)/.exec(location.search)?.[1] ?? 1);
  return Math.min(PREVIEW_DISHES.length, Math.max(1, n || 1)) - 1;
}

/** ?cook=6&kitchen=4: the preview in one of the six kitchens (1-6; the first without it). */
export function cookPreviewKitchen(): number {
  return Math.min(6, Math.max(1, Number(/[?&]kitchen=(\d+)/.exec(location.search)?.[1]) || 1));
}
/** ?crew=line-cook,head-chef,indian-chef: who helps at the stove of the try-out (crew.ts). */
export function cookPreviewCrew(): string[] {
  if (typeof window === "undefined") return [];
  return new URLSearchParams(window.location.search).get("crew")?.split(",") ?? [];
}
