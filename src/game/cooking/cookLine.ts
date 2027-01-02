/**
 * THE STOVE (real cooking, developer 2026-12-24: "need almost realistic cooking like festivals"; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md).
 * One dish cooked as it is really made: heat the pan, put things in in the right order, flip or toss them, season, plate, send. PURE rules: time and
 * taps in, state and events out. No React, no wallet, no save, no stock, no Math.random. Every food browns by itself, with the festival's phases.
 *
 *  - GRILL: each piece is laid on its own spot. A piece that `turns` has two sides; the side on the heat browns, the other one is what the player sees.
 *  - PAN / WOK: each food goes in as a heap. Left untossed it sticks (`STICK_MS`) and browns too fast until it is tossed.
 *  - POT: boiling water (nothing sticks, and what is tender stays tender for a while) or a curry: base, spice, the main thing, stock, stir.
 *  - FRYER (2027-01-01): a basket in hot oil. Nothing sticks in it; it is lifted out when everything is golden.
 *  - OVEN: a tray under the top heat; it bakes by itself. A PLATE-ONLY dish has no cookware at all: arrange, dress, send.
 *  - Nothing raw is ever served. Burnt food goes in the bin and its tray fills again: it costs time, never stock or money, so a dish can always be finished.
 */
import { finishText, type FinishMove } from "./finishing";

export type WareId = "grill" | "pan" | "wok" | "pot" | "oven" | "fryer";
/** The free kitchen basics: never bought, never run out. Which dish takes which: dishPantry.ts. */
export type BasicId =
  | "oil"
  | "salt"
  | "soy"
  | "water"
  | "stock"
  | "spice"
  | "pepper"
  | "butter"
  | "honey"
  | "sugar"
  | "vinegar"
  | "cream"
  | "coconutmilk"
  | "sesameoil"
  | "sesame"
  | "oyster"
  | "fishsauce"
  | "thyme"
  | "oregano"
  | "mustard"
  | "mayo"
  | "paprika"
  | "cumin"
  | "parmesan"
  | "feta"
  | "batter"
  | "beans"
  | "mint"
  | "yogurt"
  | "chilliflakes"
  | "tahini"
  | "miso"
  | "lemonjuice"
  // for the real dishes of 2027-01-01 (stationDishes.ts and the fryer)
  | "egg"
  | "beatenegg"
  | "dough"
  | "olives"
  | "rice"
  | "pastry"
  | "crumbs"
  | "tortilla"
  | "chips"
  | "milk"
  | "ice"
  | "chocolate"
  | "custard"
  | "meringue"
  | "stickyrice"
  // (the forty-eight further ones)
  | "roll"
  | "eggnoodles"
  | "seaweed"
  | "crepebatter"
  | "rounds"
  | "springwrap"
  | "dumplingwrap"
  | "filo"
  | "sweetsour"
  | "corndough"
  | "chickpeas"
  | "peanut"
  | "ricenoodles"
  | "greencurry"
  | "glassnoodles"
  | "ricecakes"
  | "chillipaste"
  | "curryblock";

export type CookFood = {
  name: string;
  /** Raw to golden, how long it stays golden, how long it is overdone before it is burnt (ms of heat; a side, when it turns). */
  cookMs: number;
  goldenMs: number;
  overMs: number;
  /** It has two sides and is flipped by hand (the grill). */
  turns?: boolean;
};
const fresh = (name: string): CookFood => ({ name, cookMs: 3000, goldenMs: 4000, overMs: 4000 });

/** Garlic, ginger, chilli and onion are the base: quick to turn golden, and they wait there for the rest. */
const FOODS = {
  steak: { name: "Steak", cookMs: 4600, goldenMs: 2500, overMs: 3400, turns: true },
  "steak-strip": { name: "Steak", cookMs: 5200, goldenMs: 8500, overMs: 5000 },
  "steak-cube": { name: "Steak", cookMs: 5400, goldenMs: 8500, overMs: 5000 },
  chicken: { name: "Chicken", cookMs: 4800, goldenMs: 2700, overMs: 3500, turns: true },
  "chicken-strip": { name: "Chicken", cookMs: 5600, goldenMs: 8500, overMs: 5000 },
  "chicken-cube": { name: "Chicken", cookMs: 5800, goldenMs: 8500, overMs: 5000 },
  salmon: { name: "Salmon", cookMs: 5000, goldenMs: 4400, overMs: 4400 },
  "salmon-strip": { name: "Salmon", cookMs: 4600, goldenMs: 5000, overMs: 4400 },
  "salmon-cube": { name: "Salmon", cookMs: 4800, goldenMs: 5000, overMs: 4400 },
  tofu: { name: "Tofu", cookMs: 4600, goldenMs: 4600, overMs: 4600 },
  mushroom: { name: "Mushrooms", cookMs: 5600, goldenMs: 3400, overMs: 3600 },
  carrot: { name: "Carrots", cookMs: 6000, goldenMs: 4600, overMs: 4400 },
  pepper: { name: "Peppers", cookMs: 4400, goldenMs: 2400, overMs: 4600 },
  garlic: { name: "Garlic", cookMs: 2000, goldenMs: 14000, overMs: 6000 },
  ginger: { name: "Ginger", cookMs: 2000, goldenMs: 14000, overMs: 6000 },
  chilli: { name: "Chilli", cookMs: 2000, goldenMs: 14000, overMs: 6000 },
  onion: { name: "Onion", cookMs: 4200, goldenMs: 8000, overMs: 5000 },
  tomato: { name: "Tomato", cookMs: 3600, goldenMs: 5000, overMs: 5000 },
  potato: { name: "Potato", cookMs: 6600, goldenMs: 3800, overMs: 4600 },
  sweetpotato: { name: "Sweet potato", cookMs: 6400, goldenMs: 3800, overMs: 4600 },
  pumpkin: { name: "Pumpkin", cookMs: 6200, goldenMs: 3800, overMs: 4600 },
  turnip: { name: "Turnip", cookMs: 6400, goldenMs: 3800, overMs: 4600 },
  beetroot: { name: "Beetroot", cookMs: 6600, goldenMs: 3800, overMs: 4600 },
  cauliflower: { name: "Cauliflower", cookMs: 5600, goldenMs: 3600, overMs: 4400 },
  broccoli: { name: "Broccoli", cookMs: 4800, goldenMs: 3200, overMs: 4400 },
  cabbage: { name: "Cabbage", cookMs: 4000, goldenMs: 3400, overMs: 4400 },
  spinach: { name: "Spinach", cookMs: 2600, goldenMs: 5000, overMs: 4200 },
  asparagus: { name: "Asparagus", cookMs: 4600, goldenMs: 3200, overMs: 4200 },
  corn: { name: "Corn", cookMs: 5200, goldenMs: 3400, overMs: 4400 },
  eggplant: { name: "Eggplant", cookMs: 5200, goldenMs: 3400, overMs: 4200 },
  peapod: { name: "Pea pods", cookMs: 3800, goldenMs: 3800, overMs: 4400 },
  greenbean: { name: "Green beans", cookMs: 4800, goldenMs: 3200, overMs: 4400 },
  celery: { name: "Celery", cookMs: 4600, goldenMs: 5000, overMs: 4600 },
  artichoke: { name: "Artichoke", cookMs: 5200, goldenMs: 3400, overMs: 4400 },
  zucchini: { name: "Zucchini", cookMs: 4200, goldenMs: 6000, overMs: 4200 },
  coconut: { name: "Coconut", cookMs: 3000, goldenMs: 8000, overMs: 6000 },
  mango: { name: "Mango", cookMs: 4200, goldenMs: 6000, overMs: 5000 },
  // free, and never cut: the kitchen makes them (cookRecipes.ts `FREE_FOOD`)
  tortilla: { name: "Tortilla", cookMs: 2400, goldenMs: 3600, overMs: 3600, turns: true },
  churro: { name: "Churros", cookMs: 5200, goldenMs: 5000, overMs: 4600 },
  // never on the heat: these go on the plate as they are
  springonion: fresh("Spring onion"),
  bread: fresh("Bread"),
  baguette: fresh("Baguette"),
  sashimi: fresh("Salmon"),
  "sashimi-cube": fresh("Salmon"),
  butter: fresh("Butter"),
  basil: fresh("Basil"),
  parsley: fresh("Parsley"),
  cilantro: fresh("Coriander"),
  lemon: fresh("Lemon"),
  lime: fresh("Lime"),
  orange: fresh("Orange"),
  cucumber: fresh("Cucumber"),
  avocado: fresh("Avocado"),
  lettuce: fresh("Lettuce"),
  mozzarella: fresh("Mozzarella"),
  radish: fresh("Radish"),
  fennel: fresh("Fennel"),
  kiwi: fresh("Kiwi"),
  watermelon: fresh("Watermelon"),
  pineapple: fresh("Pineapple"),
  grapes: fresh("Grapes"),
  strawberry: fresh("Strawberry"),
  pear: fresh("Pear"),
  apple: fresh("Apple"),
  pomegranate: fresh("Pomegranate"),
  peach: fresh("Peach"),
  cheddar: fresh("Cheddar"),
} satisfies Record<string, CookFood>;
export type CookFoodId = keyof typeof FOODS;
export const COOK_FOODS: Readonly<Record<CookFoodId, CookFood>> = FOODS;

/** `add`: what the guide says when it goes into the pan ("…" becomes "in the pan"); `dress`: when it goes on the finished plate. */
type Basic = { name: string; add: string; dress: string };
export const BASICS: Readonly<Record<BasicId, Basic>> = {
  oil: { name: "Oil", add: "Pour oil …", dress: "A drizzle of oil over it" },
  salt: { name: "Salt", add: "A pinch of salt …", dress: "A pinch of salt over it" },
  soy: { name: "Soy sauce", add: "Add the soy sauce", dress: "A little soy sauce over it" },
  water: { name: "Water", add: "Fill the pot with water", dress: "" },
  stock: { name: "Stock", add: "Pour in the stock", dress: "" },
  spice: { name: "Spice", add: "A spoon of spice …", dress: "A pinch of spice over it" },
  // (butter that is bought and cut is an ingredient; this is the cook's own)
  butter: { name: "Pan butter", add: "Melt some butter …", dress: "A little butter on top" },
  pepper: { name: "Black pepper", add: "Black pepper …", dress: "Black pepper over it" },
  honey: { name: "Honey", add: "Glaze it with honey", dress: "A little honey over it" },
  sugar: { name: "Sugar", add: "A pinch of sugar …", dress: "A pinch of sugar over it" },
  vinegar: { name: "Vinegar", add: "A splash of vinegar", dress: "A splash of vinegar over it" },
  cream: { name: "Cream", add: "Pour in the cream", dress: "" },
  coconutmilk: { name: "Coconut milk", add: "Pour in the coconut milk", dress: "" },
  sesameoil: {
    name: "Sesame oil",
    add: "A few drops of sesame oil",
    dress: "A few drops of sesame oil",
  },
  sesame: { name: "Sesame", add: "Sesame seeds …", dress: "Sesame seeds on top" },
  oyster: { name: "Oyster sauce", add: "Add the oyster sauce", dress: "" },
  fishsauce: {
    name: "Fish sauce",
    add: "Add the fish sauce",
    dress: "A little fish sauce over it",
  },
  thyme: { name: "Thyme", add: "A little thyme …", dress: "Thyme on top" },
  oregano: { name: "Oregano", add: "A pinch of oregano …", dress: "A pinch of oregano over it" },
  mustard: { name: "Mustard", add: "A spoon of mustard …", dress: "A spoon of mustard with it" },
  mayo: { name: "Mayonnaise", add: "", dress: "A spoon of mayonnaise" },
  paprika: { name: "Paprika", add: "A pinch of paprika …", dress: "A pinch of paprika over it" },
  cumin: { name: "Cumin", add: "A pinch of cumin …", dress: "A pinch of cumin over it" },
  parmesan: { name: "Parmesan", add: "Parmesan on top", dress: "Parmesan on top" },
  feta: { name: "Feta", add: "", dress: "Feta on top" },
  batter: { name: "Batter", add: "Dip the rings in the batter", dress: "" },
  beans: {
    name: "White beans",
    add: "Tip in the white beans",
    dress: "A spoon of beans beside it",
  },
  mint: { name: "Mint", add: "", dress: "Mint on top" },
  yogurt: { name: "Yogurt", add: "Stir in the yogurt", dress: "A spoon of yogurt" },
  chilliflakes: {
    name: "Chilli flakes",
    add: "Chilli flakes …",
    dress: "Chilli flakes over it",
  },
  tahini: { name: "Tahini", add: "", dress: "A drizzle of tahini" },
  miso: { name: "Miso", add: "Stir in the miso", dress: "" },
  lemonjuice: { name: "Lemon juice", add: "", dress: "A squeeze of lemon juice" },
  egg: { name: "Eggs", add: "Crack an egg …", dress: "" },
  beatenegg: { name: "Beaten eggs", add: "Pour in the beaten eggs", dress: "" },
  dough: { name: "Dough", add: "", dress: "" },
  olives: { name: "Olives", add: "Add the olives", dress: "Olives on top" },
  rice: { name: "Rice", add: "Add the rice", dress: "A scoop of rice beside it" },
  pastry: { name: "Pastry", add: "", dress: "" },
  crumbs: { name: "Breadcrumbs", add: "", dress: "" },
  tortilla: { name: "Tortilla", add: "", dress: "" },
  chips: { name: "Tortilla chips", add: "", dress: "Tortilla chips round it" },
  milk: { name: "Milk", add: "Pour in the milk", dress: "" },
  ice: { name: "Ice", add: "", dress: "" },
  chocolate: { name: "Chocolate", add: "", dress: "Warm chocolate to dip in" },
  custard: { name: "Custard", add: "", dress: "" },
  meringue: { name: "Meringue", add: "", dress: "" },
  stickyrice: { name: "Sticky rice", add: "", dress: "" },
  roll: { name: "Long roll", add: "", dress: "" },
  eggnoodles: { name: "Noodles", add: "Add the noodles", dress: "" },
  seaweed: { name: "Seaweed", add: "", dress: "" },
  crepebatter: { name: "Crêpe batter", add: "Pour in the batter", dress: "" },
  rounds: { name: "Pastry rounds", add: "", dress: "" },
  springwrap: { name: "Thin wrappers", add: "", dress: "" },
  dumplingwrap: { name: "Wrappers", add: "", dress: "" },
  filo: { name: "Filo sheets", add: "", dress: "" },
  sweetsour: { name: "Sweet & sour", add: "Add the sweet and sour sauce", dress: "" },
  corndough: { name: "Corn dough", add: "", dress: "" },
  chickpeas: { name: "Chickpeas", add: "Add the chickpeas", dress: "" },
  peanut: {
    name: "Peanut sauce",
    add: "Stir in the peanut sauce",
    dress: "A spoon of peanut sauce",
  },
  ricenoodles: { name: "Noodles", add: "Add the rice noodles", dress: "" },
  greencurry: { name: "Green curry", add: "Fry the green curry paste", dress: "" },
  glassnoodles: { name: "Noodles", add: "Add the glass noodles", dress: "" },
  ricecakes: { name: "Rice cakes", add: "Add the rice cakes", dress: "" },
  chillipaste: { name: "Chilli paste", add: "Stir in the chilli paste", dress: "" },
  curryblock: { name: "Curry block", add: "Drop in the curry block", dress: "" },
};
/** Poured in, they are what the food simmers in (oil and sauces are not). */
const SIMMERS: ReadonlySet<BasicId> = new Set(["stock", "cream", "coconutmilk", "vinegar"]);

/** In the pan before any food (fat, water, batter), once some food is in (seasoning), or when everything is in (sauce, stock, a glaze). */
export type BasicWhen = "first" | "season" | "last";
export type CookStep =
  /** A free kitchen basic: never bought, never runs out. On the `plate` it is the dressing, last of all. */
  | { kind: "basic"; id: BasicId; on: WareId | "plate"; when?: BasicWhen }
  /** `count` pieces for the grill (one tap each), one heap for a pan or wok. `after`: the guide waits until that food has had this much heat. */
  | {
      kind: "food";
      food: CookFoodId;
      on: WareId;
      count: number;
      after?: { food: CookFoodId; ms: number };
      look?: string;
    }
  /** Goes on the plate as it is, last; a `base` (the slices of bread) goes on it first, before anything else. `name`: what those are (toast only when they were toasted). */
  | {
      kind: "fresh";
      food: CookFoodId;
      base?: true;
      look?: string;
      name?: string;
      /** Garlic for a bruschetta: on the warm toast before any topping (smashed cloves are rubbed on it and leave only their taste). */
      warm?: true;
    };
export const RUBBED = "garlic-smashed";
/**
 * ALL TOGETHER (RULE CHANGE, developer 2026-12-31: "drop on the plate and that too together (but not every piece stick together like a ball)"; it was a few pieces at a time
 * from 2026-12-30): a tray of cut food goes on in ONE go, and its pieces scatter over the plate as they fall (plateSpots.ts). Only what lies on the grill is laid piece by piece.
 */
export const portionsOf = (s: CookStep): number => (s.kind === "food" ? s.count : 1);
export const foodName = (step: Exclude<CookStep, { kind: "basic" }>): string =>
  (step.kind === "fresh" && step.name) || COOK_FOODS[step.food].name;
/** The picture of a step's food as the player cut it (public/cook/<name>.webp): "garlic-minced", or the food's own. Looks only: no rule reads it. */
export const pictureOf = (step: Exclude<CookStep, { kind: "basic" }>): string =>
  step.look ?? step.food;
const DIPPED = /-battered$/;
/** The picture in its tray: food that is fried in batter lies there plain until the batter is on it. */
export const trayPictureOf = (
  step: Exclude<CookStep, { kind: "basic" }>,
  battered: boolean,
): string => (battered ? pictureOf(step) : pictureOf(step).replace(DIPPED, ""));
/** What is in the pot, for the picture. */
export type Liquid = "water" | "broth" | "oil" | "tomato" | "curry" | "green" | "carrot" | "cream";

export type CookRecipe = {
  /** The campaign recipe it cooks. */
  id: string;
  name: string;
  /** The real dish it is made like, when it has a name (dishPantry.ts). */
  real?: string;
  /** None at all: a dish that is only arranged and dressed. */
  wares: readonly WareId[];
  steps: readonly CookStep[];
  liquid?: Liquid;
  /** Served in a bowl, not on a plate. */
  bowl?: true;
  /** Meat that is cooked whole here and cut on the board afterwards (cookRecipes.ts). */
  carve?: readonly string[];
  /** The last touch between the food on the plate and the bell (finishing.ts). None at the stove for a dish whose meat is cut afterwards: they come after that cut. */
  finish?: readonly FinishMove[];
  /** The plate after the meat was cut: everything is cooked and on it already, only the last touches are left (cookRecipes.ts `finishingRecipe`). */
  plated?: true;
};

export type CookPhase = "raw" | "golden" | "over" | "burnt";

/** A piece or a heap on the heat. */
export type HotItem = {
  id: number;
  step: number;
  food: CookFoodId;
  on: WareId;
  /** Its spot on the grill. */
  spot: number;
  /** Heat taken by each side; a food that does not turn uses the first only. */
  heat: readonly [number, number];
  /** The side on the heat. */
  side: 0 | 1;
};

export type Plated = { step: number; food: CookFoodId; quality: number; fresh: boolean };

export type CookState = {
  now: number;
  /** How warm each pan is (ms towards `HOT_MS`); it warms from the start. */
  warm: Readonly<Record<string, number>>;
  /** Basics already used, by step. */
  used: readonly number[];
  /** How long the stock has been simmering. */
  simmer: number;
  /** How much of each food step is still in its tray. */
  left: Readonly<Record<number, number>>;
  hot: readonly HotItem[];
  /** Ms since each pan was last tossed (or something went in). */
  still: Readonly<Record<string, number>>;
  plate: readonly Plated[];
  nextId: number;
  binned: number;
  /** Times a pan was left until it stuck. */
  stuck: number;
  tosses: number;
  /** How many of the last touches are done (`CookRecipe.finish`). */
  finished: number;
  /** The bell was rung. */
  done: boolean;
};

export type CookAction =
  | { kind: "step"; step: number }
  | { kind: "item"; id: number }
  | { kind: "toss"; ware: WareId }
  | { kind: "plate" }
  /** The next last touch: toss, arrange, garnish. */
  | { kind: "finish" }
  | { kind: "bell" };

export type CookEvent =
  | { type: "basic"; id: BasicId; ware: WareId | "plate"; step: number }
  | { type: "in"; item: HotItem }
  | { type: "golden"; item: HotItem }
  | { type: "over"; item: HotItem }
  | { type: "burnt"; item: HotItem }
  | { type: "flip"; item: HotItem }
  | { type: "toss"; ware: WareId; saved: boolean }
  | { type: "stuck"; ware: WareId }
  | { type: "plated"; items: readonly HotItem[]; ware: WareId }
  | { type: "fresh"; food: CookFoodId; step: number }
  | { type: "binned"; item: HotItem }
  | { type: "hot"; ware: WareId }
  | { type: "finish"; move: FinishMove }
  | { type: "served" }
  | { type: "hint"; text: string };

export type CookMove = { state: CookState; events: readonly CookEvent[] };

/** A cold pan is hot enough after this long; the grill is lit before the player gets there. */
export const HOT_MS = 1400;
/** A pan left alone this long starts to stick. */
export const STICK_MS = 5200;
/** Stuck food browns this much faster until it is tossed. */
export const STICK_RATE = 1.7;
/** Raw food cools the pan: while any of it is still raw, what is already golden browns at this rate (so the garlic waits for the peppers, as in a real wok). */
export const COOL_RATE = 0.5;
/** The crew at the stove (developer 2026-12-31, crew.ts): raw food browns this much faster with a Line Cook, golden food this much slower with a Head Chef. */
export const CREW_QUICK = 1.35;
export const CREW_CALM = 1.45;
export type CookHelp = {
  quick?: boolean;
  calm?: boolean;
  /** The dish's own specialist: nothing burns. */
  noBurn?: boolean;
};
/** Everything is in and golden, but the seasoning or the sauce is not: the cook turns the flame down until it is (a richer dish is never a harder one). */
export const LOW_RATE = 0.4;
/** A sauce simmers at least this long once the stock is in, however soft everything is already. */
export const SIMMER_MS = 2600;
/** What an overdone side is worth. */
export const OVER_QUALITY = 0.5;
/** Spots on the grill. */
export const GRILL_SPOTS = 4;

const isPan = (w: WareId | "plate") => w !== "grill" && w !== "plate";
const WORD: Record<WareId, string> = {
  grill: "grill",
  pan: "pan",
  wok: "wok",
  pot: "pot",
  oven: "tray",
  fryer: "fryer",
};
const TOSS: Partial<Record<WareId, string>> = {
  pan: "Shake the pan!",
  wok: "Toss the wok!",
  pot: "Stir the pot!",
};
const basicAt = (recipe: CookRecipe, ware: WareId, id: BasicId) =>
  recipe.steps.findIndex((s) => s.kind === "basic" && s.id === id && s.on === ware);
/** The pot is for boiling. */
export const boils = (recipe: CookRecipe, ware: WareId) => basicAt(recipe, ware, "water") >= 0;
/** A step that turns the pot into a stew: stock, cream, coconut milk, a chutney's vinegar. (Coconut milk also in a pan.) */
const stews = (s: CookStep): boolean =>
  s.kind === "basic" && SIMMERS.has(s.id) && (s.on === "pot" || s.id === "coconutmilk");
const simmers = (recipe: CookRecipe, ware: WareId) =>
  ware === "pot" && recipe.steps.some((s) => s.kind === "basic" && s.on === "pot" && stews(s));
/** There is water or stock in it now. */
export const isWet = (recipe: CookRecipe, state: CookState, ware: WareId): boolean =>
  state.used.some((i) => {
    const s = recipe.steps[i];
    return s?.kind === "basic" && s.on === ware && (s.id === "water" || stews(s));
  });
/** Food in it has to be kept moving. */
const sticks = (recipe: CookRecipe, ware: WareId) => ware in TOSS && !boils(recipe, ware);
/** The toast is still not on the plate. */
const baseStep = (recipe: CookRecipe, state: CookState) =>
  recipe.steps.findIndex((s, i) => s.kind === "fresh" && !!s.base && (state.left[i] ?? 0) > 0);

export function phaseOf(food: CookFoodId, heat: number): CookPhase {
  const f = COOK_FOODS[food];
  if (heat < f.cookMs) return "raw";
  if (heat < f.cookMs + f.goldenMs) return "golden";
  if (heat < f.cookMs + f.goldenMs + f.overMs) return "over";
  return "burnt";
}

/** The side on the heat. */
export const downPhase = (i: HotItem): CookPhase => phaseOf(i.food, i.heat[i.side]);
/** The side the player sees: of a food that turns, the one facing up. */
export const upHeat = (i: HotItem): number =>
  COOK_FOODS[i.food].turns ? i.heat[i.side === 0 ? 1 : 0] : i.heat[0];

/** Every side it has is cooked. */
export const cookedThrough = (i: HotItem): boolean =>
  phaseOf(i.food, i.heat[0]) !== "raw" &&
  (!COOK_FOODS[i.food].turns || phaseOf(i.food, i.heat[1]) !== "raw");

export const isBurnt = (i: HotItem): boolean =>
  phaseOf(i.food, i.heat[0]) === "burnt" || phaseOf(i.food, i.heat[1]) === "burnt";

const sideQuality = (food: CookFoodId, heat: number) =>
  phaseOf(food, heat) === "golden" ? 1 : OVER_QUALITY;

export const qualityOf = (i: HotItem): number =>
  COOK_FOODS[i.food].turns
    ? (sideQuality(i.food, i.heat[0]) + sideQuality(i.food, i.heat[1])) / 2
    : sideQuality(i.food, i.heat[0]);

export function startCooking(recipe: CookRecipe): CookState {
  const left: Record<number, number> = {};
  recipe.steps.forEach((s, i) => {
    if (s.kind !== "basic") left[i] = recipe.plated ? 0 : portionsOf(s);
  });
  return {
    now: 0,
    warm: Object.fromEntries(recipe.wares.map((w) => [w, isPan(w) ? 0 : HOT_MS])),
    used: recipe.plated ? recipe.steps.flatMap((s, i) => (s.kind === "basic" ? [i] : [])) : [],
    simmer: 0,
    left,
    hot: [],
    still: Object.fromEntries(recipe.wares.map((w) => [w, 0])),
    plate: recipe.plated
      ? recipe.steps.flatMap((s, step) =>
          s.kind === "basic"
            ? []
            : Array.from({ length: portionsOf(s) }, () => ({
                step,
                food: s.food,
                quality: 1,
                fresh: s.kind === "fresh",
              })),
        )
      : [],
    nextId: 1,
    binned: 0,
    stuck: 0,
    tosses: 0,
    finished: 0,
    done: false,
  };
}

const hint = (state: CookState, text: string): CookMove => ({
  state,
  events: [{ type: "hint", text }],
});
const FIRST: Partial<Record<BasicId, string>> = {
  oil: "Oil first, or it sticks",
  butter: "Butter first, or it sticks",
  water: "Fill the pot with water first",
  batter: "Into the batter first",
};
/** "Lay the toast on the plate" (never "toast" for bread that was not toasted). */
const layBase = (recipe: CookRecipe, at: number): string => {
  const s = recipe.steps[at];
  return `Lay the ${s && s.kind !== "basic" ? foodName(s).toLowerCase() : "bread"} on the plate`;
};
/** The food that is dipped in the batter: the first one that is fried in it. */
export const dippedStep = (recipe: CookRecipe, ware: WareId | "plate"): number =>
  recipe.steps.findIndex((s) => s.kind === "food" && s.on === ware && DIPPED.test(pictureOf(s)));
const dipText = (recipe: CookRecipe, ware: WareId | "plate"): string => {
  const many = recipe.steps.filter(
    (s) => s.kind === "food" && s.on === ware && DIPPED.test(pictureOf(s)),
  );
  const one = many[0];
  return many.length > 1 || one?.kind !== "food"
    ? "Dip the vegetables in the batter"
    : `Dip the ${nameOf(one.food)} in the batter`;
};
const warmText = (s: { food: CookFoodId; look?: string }): string =>
  s.look === RUBBED
    ? "Rub the garlic on the warm toast"
    : `Put the ${nameOf(s.food)} on the warm toast`;
/** The garlic that belongs under the topping and is not on the toast yet. */
const warmStep = (recipe: CookRecipe, state: CookState): CookStep | undefined =>
  recipe.steps.find((s, i) => s.kind === "fresh" && !!s.warm && (state.left[i] ?? 0) > 0);
const heating = (recipe: CookRecipe, w: WareId) =>
  boils(recipe, w)
    ? "the water is not boiling yet"
    : `the ${w === "oven" ? "oven" : w === "fryer" ? "oil" : WORD[w]} is still heating up`;
const nameOf = (f: CookFoodId) => COOK_FOODS[f].name.toLowerCase();

/** Everything that belongs in this pan is in it (or already on the plate), its sauce too. */
export function panComplete(recipe: CookRecipe, state: CookState, ware: WareId): boolean {
  return recipe.steps.every((s, i) =>
    s.kind === "food" && s.on === ware
      ? (state.left[i] ?? 0) === 0
      : s.kind === "basic" && s.on === ware
        ? state.used.includes(i)
        : true,
  );
}

/** The pan that can be tipped onto the plate now. */
export const readyPan = (recipe: CookRecipe, state: CookState): WareId | null =>
  recipe.wares.find((w) => {
    const inside = state.hot.filter((h) => h.on === w);
    return (
      isPan(w) &&
      inside.length > 0 &&
      panComplete(recipe, state, w) &&
      inside.every((h) => cookedThrough(h) && !isBurnt(h)) &&
      (!simmers(recipe, w) || state.simmer >= SIMMER_MS)
    );
  }) ?? null;

/** The last touch that is due (finishing.ts), once all the food is on the plate. */
export const finishDue = (recipe: CookRecipe, state: CookState): FinishMove | null =>
  foodOnPlate(recipe, state) ? (recipe.finish?.[state.finished] ?? null) : null;
/** Everything but the bell is done. */
export const plateComplete = (recipe: CookRecipe, state: CookState): boolean =>
  foodOnPlate(recipe, state) && state.finished >= (recipe.finish?.length ?? 0);

/** All the food and its dressing are on the plate. */
export const foodOnPlate = (recipe: CookRecipe, state: CookState): boolean =>
  state.hot.length === 0 &&
  Object.values(state.left).every((n) => n === 0) &&
  recipe.steps.every((s, i) => s.kind !== "basic" || s.on !== "plate" || state.used.includes(i));

const plated = (i: HotItem): Plated => ({
  step: i.step,
  food: i.food,
  quality: qualityOf(i),
  fresh: false,
});

function toBin(state: CookState, item: HotItem): CookMove {
  return {
    state: {
      ...state,
      hot: state.hot.filter((h) => h.id !== item.id),
      left: { ...state.left, [item.step]: (state.left[item.step] ?? 0) + 1 },
      binned: state.binned + 1,
    },
    events: [{ type: "binned", item }],
  };
}

function actStep(recipe: CookRecipe, state: CookState, at: number): CookMove {
  const s = recipe.steps[at];
  if (!s) return { state, events: [] };
  if (s.kind === "fresh") {
    if ((state.left[at] ?? 0) <= 0) return { state, events: [] };
    const cooking = recipe.steps.some((x, i) => x.kind === "food" && (state.left[i] ?? 0) > 0);
    const base = baseStep(recipe, state);
    if (!s.base && base >= 0) return hint(state, `${layBase(recipe, base)} first`);
    if (!s.base && (cooking || state.hot.length > 0))
      return hint(state, "Fresh things go on top, last");
    const garlic = s.base || s.warm ? undefined : warmStep(recipe, state);
    if (garlic?.kind === "fresh") return hint(state, `${warmText(garlic)} first`);
    return {
      state: {
        ...state,
        left: { ...state.left, [at]: state.left[at]! - 1 },
        plate: [...state.plate, { step: at, food: s.food, quality: 1, fresh: true }],
      },
      events: [{ type: "fresh", food: s.food, step: at }],
    };
  }
  if (s.kind === "basic") {
    if (state.used.includes(at)) return { state, events: [] };
    if (s.on === "plate") {
      if (state.hot.length || Object.values(state.left).some((n) => n > 0))
        return hint(state, "Dress it last, when everything is on");
    } else if (s.when === "last") {
      const waiting = recipe.steps.some(
        (x, i) => x.kind === "food" && x.on === s.on && (state.left[i] ?? 0) > 0,
      );
      if (waiting)
        return hint(
          state,
          s.id === "stock"
            ? "The stock goes in when everything is in"
            : `The ${BASICS[s.id].name.toLowerCase()} goes in last`,
        );
    } else if (
      s.when === "season" &&
      !state.hot.some((h) => h.on === s.on) &&
      !isWet(recipe, state, s.on)
    )
      return hint(
        state,
        `${boils(recipe, s.on) ? "Water" : "Food"} first, then the ${BASICS[s.id].name.toLowerCase()}`,
      );
    return {
      state: {
        ...state,
        used: [...state.used, at],
        // (stirring it in moves the food, a little)
        still:
          s.on === "plate"
            ? state.still
            : { ...state.still, [s.on]: Math.min(state.still[s.on] ?? 0, STICK_MS * 0.35) },
      },
      events: [{ type: "basic", id: s.id, ware: s.on, step: at }],
    };
  }
  if ((state.left[at] ?? 0) <= 0) return { state, events: [] };
  const before = recipe.steps.find(
    (x, i) => x.kind === "basic" && x.on === s.on && x.when === "first" && !state.used.includes(i),
  );
  if (before?.kind === "basic") return hint(state, FIRST[before.id] ?? "Not yet");
  if ((state.warm[s.on] ?? 0) < HOT_MS) return hint(state, `Wait: ${heating(recipe, s.on)}`);
  const taken = state.hot.filter((h) => h.on === s.on).map((h) => h.spot);
  let spot = 0;
  if (s.on === "grill") {
    spot = [...Array(GRILL_SPOTS).keys()].find((n) => !taken.includes(n)) ?? -1;
    if (spot < 0) return hint(state, "The grill is full");
  }
  const item: HotItem = {
    id: state.nextId,
    step: at,
    food: s.food,
    on: s.on,
    spot,
    heat: [0, 0],
    side: 0,
  };
  return {
    state: {
      ...state,
      nextId: state.nextId + 1,
      left: { ...state.left, [at]: state.left[at]! - 1 },
      hot: [...state.hot, item],
      // (dropping something in moves what is there, a little)
      still: { ...state.still, [s.on]: Math.min(state.still[s.on] ?? 0, STICK_MS * 0.35) },
    },
    events: [{ type: "in", item }],
  };
}

function actItem(recipe: CookRecipe, state: CookState, id: number): CookMove {
  const item = state.hot.find((h) => h.id === id);
  if (!item || item.on !== "grill") return { state, events: [] };
  if (isBurnt(item)) return toBin(state, item);
  const down = downPhase(item);
  const base = baseStep(recipe, state);
  if (cookedThrough(item) && down !== "raw" && base >= 0)
    return hint(state, `${layBase(recipe, base)} first`);
  if (cookedThrough(item) && down !== "raw")
    return {
      state: {
        ...state,
        hot: state.hot.filter((h) => h.id !== id),
        plate: [...state.plate, plated(item)],
      },
      events: [{ type: "plated", items: [item], ware: "grill" }],
    };
  if (down === "raw") return hint(state, "Not golden underneath yet");
  const flipped: HotItem = { ...item, side: item.side === 0 ? 1 : 0 };
  return {
    state: { ...state, hot: state.hot.map((h) => (h.id === id ? flipped : h)) },
    events: [{ type: "flip", item: flipped }],
  };
}

function actToss(state: CookState, ware: WareId): CookMove {
  const inside = state.hot.filter((h) => h.on === ware);
  if (!isPan(ware) || !inside.length) return { state, events: [] };
  const burnt = inside.filter(isBurnt);
  if (burnt.length) {
    let next = state;
    const events: CookEvent[] = [];
    for (const b of burnt) {
      const m = toBin(next, b);
      next = m.state;
      events.push(...m.events);
    }
    // The cook turns the flame down while clearing: what is left goes back to just golden at most, so one burnt thing never starts a chain of them.
    const calm = next.hot.map((h) =>
      h.on === ware
        ? { ...h, heat: [Math.min(h.heat[0], COOK_FOODS[h.food].cookMs), 0] as const }
        : h,
    );
    return { state: { ...next, hot: calm, still: { ...next.still, [ware]: 0 } }, events };
  }
  if (ware === "oven") return hint(state, "It bakes by itself. Watch it turn golden");
  if (ware === "fryer") return hint(state, "It fries by itself. Watch it turn golden");
  const saved = (state.still[ware] ?? 0) >= STICK_MS * 0.55;
  return {
    state: { ...state, still: { ...state.still, [ware]: 0 }, tosses: state.tosses + 1 },
    events: [{ type: "toss", ware, saved }],
  };
}

function actPlate(recipe: CookRecipe, state: CookState): CookMove {
  const ware = readyPan(recipe, state);
  if (!ware) {
    if (finishDue(recipe, state)) return actFinish(recipe, state);
    if (plateComplete(recipe, state)) return act(recipe, state, { kind: "bell" });
    const inPan = state.hot.filter((h) => isPan(h.on));
    const raw = inPan.find((h) => !cookedThrough(h));
    if (raw)
      return hint(state, `The ${nameOf(raw.food)} ${plural(raw.food) ? "are" : "is"} not done yet`);
    if (inPan.some((h) => isWet(recipe, state, h.on))) return hint(state, "Let it simmer a moment");
    if (inPan.length) return hint(state, "Something is still missing in the pan");
    return hint(
      state,
      state.hot.length ? "Flip the food when it is golden" : "Cook the food first",
    );
  }
  const base = baseStep(recipe, state);
  if (base >= 0) return hint(state, `${layBase(recipe, base)} first`);
  const items = state.hot.filter((h) => h.on === ware);
  return {
    state: {
      ...state,
      hot: state.hot.filter((h) => h.on !== ware),
      plate: [...state.plate, ...items.map(plated)],
    },
    events: [{ type: "plated", items, ware }],
  };
}

function actFinish(recipe: CookRecipe, state: CookState): CookMove {
  const move = finishDue(recipe, state);
  return move
    ? { state: { ...state, finished: state.finished + 1 }, events: [{ type: "finish", move }] }
    : hint(state, "The food goes on the plate first");
}

const plural = (f: CookFoodId) => f !== "asparagus" && /s$/.test(COOK_FOODS[f].name);

/** One finished move of the player's hand (hands.ts says which gesture or tap makes it), or a key press on its button. */
export function act(recipe: CookRecipe, state: CookState, action: CookAction): CookMove {
  if (state.done) return { state, events: [] };
  switch (action.kind) {
    case "step":
      return actStep(recipe, state, action.step);
    case "item":
      return actItem(recipe, state, action.id);
    case "toss":
      return actToss(state, action.ware);
    case "plate":
      return actPlate(recipe, state);
    case "finish":
      return actFinish(recipe, state);
    case "bell":
      return plateComplete(recipe, state)
        ? { state: { ...state, done: true }, events: [{ type: "served" }] }
        : hint(
            state,
            finishDue(recipe, state)
              ? `${finishText(recipe.id, finishDue(recipe, state)!)} first`
              : "The plate is not finished yet",
          );
  }
}

/** Time passes: pans warm up, food browns, a pan left alone sticks. `help` is the crew at the stove (crew.ts). */
export function tick(
  recipe: CookRecipe,
  state: CookState,
  ms: number,
  help: CookHelp = {},
): CookMove {
  if (state.done || ms <= 0) return { state, events: [] };
  const events: CookEvent[] = [];
  const warm: Record<string, number> = { ...state.warm };
  const still: Record<string, number> = { ...state.still };
  let stuck = state.stuck;
  for (const w of recipe.wares) {
    const was = warm[w] ?? 0;
    // (an empty pot waits for its water)
    if (boils(recipe, w) && !isWet(recipe, state, w)) continue;
    warm[w] = Math.min(HOT_MS, was + ms);
    if (was < HOT_MS && warm[w]! >= HOT_MS) events.push({ type: "hot", ware: w });
    if (!sticks(recipe, w)) continue;
    if (!state.hot.some((h) => h.on === w)) {
      still[w] = 0;
      continue;
    }
    const before = still[w] ?? 0;
    still[w] = before + ms;
    if (before < STICK_MS && still[w]! >= STICK_MS) {
      stuck += 1;
      events.push({ type: "stuck", ware: w });
    }
  }
  const simmer =
    recipe.wares.includes("pot") &&
    simmers(recipe, "pot") &&
    isWet(recipe, state, "pot") &&
    state.hot.length > 0
      ? state.simmer + ms
      : state.simmer;
  const cooled = (w: WareId) =>
    isPan(w) && state.hot.some((h) => h.on === w && downPhase(h) === "raw");
  const waiting = (w: WareId) =>
    isPan(w) &&
    recipe.steps.some((s, i) => s.kind === "basic" && s.on === w && !state.used.includes(i));
  const hot = state.hot.map((h) => {
    const done = downPhase(h) !== "raw";
    const rate =
      (isPan(h.on) && (still[h.on] ?? 0) >= STICK_MS ? STICK_RATE : 1) *
      (done
        ? (cooled(h.on) ? COOL_RATE : waiting(h.on) ? LOW_RATE : 1) / (help.calm ? CREW_CALM : 1)
        : help.quick
          ? CREW_QUICK
          : 1);
    const heat: [number, number] = [h.heat[0], h.heat[1]];
    heat[h.side] += ms * rate;
    if (help.noBurn) {
      // (the specialist takes it off the flame in time: overdone at worst, never burnt)
      const f = COOK_FOODS[h.food];
      heat[h.side] = Math.max(
        h.heat[h.side],
        Math.min(heat[h.side], f.cookMs + f.goldenMs + f.overMs - 1),
      );
    }
    const item: HotItem = { ...h, heat };
    const a = downPhase(h);
    const b = downPhase(item);
    if (a !== b) events.push({ type: b as "golden" | "over" | "burnt", item });
    return item;
  });
  return { state: { ...state, now: state.now + ms, warm, still, stuck, simmer, hot }, events };
}

export type CookResult = {
  stars: 1 | 2 | 3;
  /** 0-1: how golden everything on the plate is. */
  golden: number;
  binned: number;
  stuck: number;
  ms: number;
  /** Something was on the heat (a dish that is only arranged has no stars to show). */
  cooked: boolean;
};

export function resultOf(state: CookState): CookResult {
  const cooked = state.plate.filter((p) => !p.fresh);
  const golden = cooked.length ? cooked.reduce((n, p) => n + p.quality, 0) / cooked.length : 1;
  const slips = state.binned + Math.max(0, state.stuck - 1);
  const stars = golden >= 0.93 && slips === 0 ? 3 : golden >= 0.62 && slips <= 2 ? 2 : 1;
  return {
    stars,
    golden,
    binned: state.binned,
    stuck: state.stuck,
    ms: state.now,
    cooked: cooked.length > 0,
  };
}

/** What to do now, in plain words, and where. Shown at every level: a harder dish is never one that hides its next step. */
export type Guide = {
  text: string;
  target:
    | { kind: "step"; step: number }
    | { kind: "item"; id: number }
    | { kind: "ware"; ware: WareId }
    | { kind: "plate" }
    | { kind: "finish" }
    | { kind: "bell" }
    | { kind: "wait" };
  /** The tap to make (null while there is nothing to do but watch). */
  action: CookAction | null;
  urgent?: boolean;
};

export function guideOf(recipe: CookRecipe, state: CookState): Guide {
  const burnt = state.hot.find(isBurnt);
  if (burnt)
    return burnt.on === "grill"
      ? {
          text: "Burnt! Swipe it away",
          target: { kind: "item", id: burnt.id },
          action: { kind: "item", id: burnt.id },
          urgent: true,
        }
      : {
          text: `Burnt! ${burnt.on === "pot" ? "Stir" : "Shake"} the ${burnt.on === "fryer" ? "basket" : WORD[burnt.on]} to clear it`,
          target: { kind: "ware", ware: burnt.on },
          action: { kind: "toss", ware: burnt.on },
          urgent: true,
        };
  const base = baseStep(recipe, state);
  if (base >= 0)
    return {
      text: layBase(recipe, base),
      target: { kind: "step", step: base },
      action: { kind: "step", step: base },
    };
  // what is golden on the grill, the one nearest to burning first
  const grilled = state.hot
    .filter((h) => h.on === "grill" && downPhase(h) !== "raw")
    .sort((a, b) => remaining(a) - remaining(b))[0];
  if (grilled) {
    const off = cookedThrough(grilled);
    return {
      text: off
        ? `Golden! Take the ${nameOf(grilled.food)} off`
        : `Golden underneath. Flip the ${nameOf(grilled.food)}`,
      target: { kind: "item", id: grilled.id },
      action: { kind: "item", id: grilled.id },
      urgent: downPhase(grilled) === "over",
    };
  }
  const tip = readyPan(recipe, state);
  if (tip)
    return {
      text:
        tip === "pot"
          ? boils(recipe, tip)
            ? "All tender! Tip the pot onto the plate"
            : `It's ready! Pour the pot ${recipe.bowl ? "into the bowl" : "onto the plate"}`
          : tip === "fryer"
            ? "All golden! Lift the basket"
            : `All golden! Tip the ${WORD[tip]} onto the plate`,
      target: { kind: "plate" },
      action: { kind: "plate" },
      urgent: state.hot.some((h) => h.on === tip && downPhase(h) === "over"),
    };
  const sticking = recipe.wares.find(
    (w) =>
      sticks(recipe, w) &&
      (state.still[w] ?? 0) >= STICK_MS * 0.55 &&
      state.hot.some((h) => h.on === w && phaseOf(h.food, h.heat[0] * 2) !== "raw"),
  );
  if (sticking)
    return {
      text: TOSS[sticking]!,
      target: { kind: "ware", ware: sticking },
      action: { kind: "toss", ware: sticking },
      urgent: (state.still[sticking] ?? 0) >= STICK_MS,
    };
  let waiting: string | null = null;
  for (let i = 0; i < recipe.steps.length; i++) {
    const s = recipe.steps[i]!;
    const step = {
      target: { kind: "step", step: i } as const,
      action: { kind: "step", step: i } as const,
    };
    if (s.kind === "basic") {
      if (state.used.includes(i)) continue;
      if (s.on === "plate") {
        if (state.hot.length === 0 && Object.values(state.left).every((n) => n === 0))
          return {
            text: BASICS[s.id].dress,
            ...step,
          };
        continue;
      }
      const say = (s.id === "batter" ? dipText(recipe, s.on) : BASICS[s.id].add).replace(
        "…",
        `${s.on === "grill" || s.on === "fryer" ? "on" : s.id === "oil" && s.when === "first" ? "into" : "in"} the ${s.on === "fryer" ? "food" : s.on === "grill" ? (recipe.carve ? "meat" : "food") : WORD[s.on]}`,
      );
      if (s.when === "first") return { text: say, ...step };
      if (s.when === "season") {
        if (state.hot.some((h) => h.on === s.on) || isWet(recipe, state, s.on))
          return { text: say, ...step };
        continue;
      }
      const missing = recipe.steps.some(
        (x, k) => x.kind === "food" && x.on === s.on && (state.left[k] ?? 0) > 0,
      );
      if (!missing) return { text: say, ...step };
      continue;
    }
    if ((state.left[i] ?? 0) <= 0) continue;
    if (s.kind === "fresh") {
      if (
        state.hot.length === 0 &&
        recipe.steps.every((x, k) => x.kind !== "food" || state.left[k] === 0)
      )
        return {
          text: state.plate.length
            ? s.warm
              ? warmText(s)
              : `Put the ${nameOf(s.food)} on top`
            : `Put the ${nameOf(s.food)} on the plate`,
          ...step,
        };
      continue;
    }
    if ((state.warm[s.on] ?? 0) < HOT_MS) {
      waiting ??= boils(recipe, s.on)
        ? "The water is coming to the boil…"
        : `The ${s.on === "oven" ? "oven" : s.on === "fryer" ? "oil" : WORD[s.on]} is heating up…`;
      continue;
    }
    if (s.after) {
      const { food, ms } = s.after;
      const first = state.hot.find((h) => h.food === food && h.on === s.on);
      // (not in yet, or on its way back in after it burnt: its own turn comes first)
      const due = recipe.steps.some(
        (x, k) => x.kind === "food" && x.food === food && x.on === s.on && state.left[k]! > 0,
      );
      if (due) continue;
      if (first && first.heat[0] < ms) {
        waiting ??= `Let the ${nameOf(food)} ${s.on === "fryer" ? "fry" : isWet(recipe, state, s.on) ? "cook" : "sizzle"} first…`;
        continue;
      }
    }
    return {
      text:
        s.on === "grill"
          ? `Lay the ${nameOf(s.food)} on the grill`
          : s.on === "fryer"
            ? `Lower the ${nameOf(s.food)} into the oil`
            : s.on === "oven"
              ? `Lay the ${nameOf(s.food)} on the ${WORD[s.on]}`
              : `Add the ${nameOf(s.food)} to the ${WORD[s.on]}`,
      ...step,
    };
  }
  const last = finishDue(recipe, state);
  if (last)
    return {
      text: finishText(recipe.id, last),
      target: { kind: "finish" },
      action: { kind: "finish" },
    };
  if (plateComplete(recipe, state))
    return {
      text: recipe.carve ? "Ring the bell, then cut the meat" : "Ring the bell!",
      target: { kind: "bell" },
      action: { kind: "bell" },
    };
  return {
    text:
      waiting ??
      (state.hot.some((h) => h.on === "pot") && recipe.liquid !== "oil"
        ? state.simmer > 0
          ? "Let it simmer…"
          : "Let it cook until tender…"
        : "Watch it turn golden…"),
    target: { kind: "wait" },
    action: null,
  };
}

/** Ms until the side on the heat is burnt. */
export function remaining(i: HotItem): number {
  const f = COOK_FOODS[i.food];
  return f.cookMs + f.goldenMs + f.overMs - i.heat[i.side];
}
