/**
 * OVEN STEP — Transformation Phase C (developer 2026-10-25): the first
 * interactive cooking step, prototyped on one oven recipe (Phase D: six bread
 * dishes). After the cut the tray goes
 * into the oven, the bread browns, and the player takes it out.
 *
 * PRESENTATION ONLY (by decision — no approval to change the economy or the
 * grade): the doneness the player lands on picks a line ("Golden and crisp!")
 * and nothing else. The dish's score, grade, pay, tip and stock are the ones
 * the cut already produced; this module never reads or writes them. There is
 * no failure: left alone, the tray comes out by itself, burnt (words only).
 *
 * Pure: time in, doneness out. The view (OvenStep.tsx) drives the clock.
 */

/**
 * The recipes that use the oven step (every order of them: campaign, menu guest, Business).
 * Phase D (developer 2026-10-25): the five bread dishes that bake as slices on the tray.
 * Phase E (developer 2026-10-25): the four baguette dishes, on a baguette tray
 * (`ovenBreadOf`). The gratin and the cold Peach & Cheddar Board never use it
 * (dishService still tags the board "oven" through its baguette).
 */
export const OVEN_STEP_RECIPES: readonly string[] = [
  "camp-garlic-bread", // L5
  "camp-tomato-basil-toast", // L6
  "camp-mushroom-bruschetta", // L7
  "camp-bruschetta-for-the-house", // L12
  "camp-family-antipasto-for-two", // L15
  "camp-bruschetta-trio", // L17
  // Phase E: baguette dishes (🥖 on the tray).
  "camp-avocado-baguette-toast", // L47
  "camp-baguette-rounds",
  "camp-baguette-cheddar-rounds",
  "camp-baguette-crostini-prep",
];

/** The oven recipes that bake slices of a baguette (Phase E); every other oven recipe bakes slices of the country loaf. */
export const BAGUETTE_TRAY_RECIPES: readonly string[] = [
  "camp-avocado-baguette-toast",
  "camp-baguette-rounds",
  "camp-baguette-cheddar-rounds",
  "camp-baguette-crostini-prep",
];

/**
 * BEFORE THE OVEN (RULE CHANGE, developer 2026-12-29: "fix the bread logic ... check the proper recipe and preparation and fix all the bread dishes"). The loaf comes from
 * the baker ready baked; it is sliced, and its slices go into the oven a second time. What the real recipe puts on them first is done here, by the player, on the tray on the
 * kitchen counter (never inside the hot oven, as it was):
 *  - garlic bread: the garlic is mashed into soft butter, the butter is spread, then it bakes;
 *  - crostini (baguette rounds): olive oil first, so that they turn crisp; with cheddar, the cheese goes on too and melts;
 *  - bruschetta and toast: nothing. They are toasted plain; garlic, topping and oil come on the warm toast (cookRecipes.ts).
 */
export type TrayStep = "mash" | "spread" | "oil" | "cheddar";
const BEFORE_BAKING: Readonly<Record<string, readonly TrayStep[]>> = {
  "camp-garlic-bread": ["mash", "spread"],
  "camp-baguette-rounds": ["oil"],
  "camp-baguette-crostini-prep": ["oil"],
  "camp-baguette-cheddar-rounds": ["oil", "cheddar"],
};
const NOTHING: readonly TrayStep[] = [];
export const beforeBaking = (recipeId: string): readonly TrayStep[] =>
  BEFORE_BAKING[recipeId] ?? NOTHING;
/** What was cut for the dish and is baked on the bread, so it is not put on again at the stove. */
export const bakedOn = (recipeId: string): readonly string[] =>
  beforeBaking(recipeId).flatMap((s) => (s === "mash" ? ["garlic"] : s === "cheddar" ? [s] : []));

export const TRAY_TEXT: Readonly<Record<TrayStep, string>> = {
  mash: "Mash the garlic into the butter",
  spread: "Spread the garlic butter",
  oil: "Olive oil on the slices",
  cheddar: "Lay the cheddar on",
};

/** The slices on the tray (public/cook/slice-<name>.webp): of the bread that was cut, with the garlic butter or the cheddar on when they are baked with it. */
export type OvenBread = "bread" | "baguette" | "garlic" | "cheddar";
export const ovenBreadOf = (recipeId: string): OvenBread =>
  beforeBaking(recipeId).includes("spread")
    ? "garlic"
    : beforeBaking(recipeId).includes("cheddar")
      ? "cheddar"
      : BAGUETTE_TRAY_RECIPES.includes(recipeId)
        ? "baguette"
        : "bread";
/** The same slices before anything was put on them. */
export const plainBread = (bread: OvenBread): OvenBread =>
  bread === "garlic" ? "bread" : bread === "cheddar" ? "baguette" : bread;
/**
 * EVERY STEP BY HAND (RULE CHANGE, developer 2026-12-30: "ask players to mash it or mix it by themselves and ... spread it themselves, not just buttons"): the garlic is
 * dragged into the butter and mashed with the spoon, the butter is spread over each slice, the oil is held over each, the cheddar laid on each, the tray is slid into the
 * oven and pulled out. How much is enough: hands.ts. What the screen says of the two moves that are no dressing:
 */
export const HAND_TEXT = {
  garlic: "Drop the garlic into the butter",
  tray: "Slide the tray into the oven",
  out: "Pull it out when it is golden",
} as const;
/** What the player waits for at the oven. */
export const BAKE_TEXT: Readonly<Record<OvenBread, string>> = {
  bread: "Toast until golden",
  baguette: "Toast until golden",
  garlic: "Bake again until golden",
  cheddar: "Bake until the cheddar melts",
};
/** How many slices are baked and laid on the plate: as many as the served dish's painting shows (public/dishes/). */
const SLICES: Readonly<Record<string, number>> = {
  "camp-garlic-bread": 2,
  "camp-tomato-basil-toast": 1,
  "camp-mushroom-bruschetta": 1,
  "camp-bruschetta-for-the-house": 2,
  "camp-family-antipasto-for-two": 2,
  "camp-baguette-rounds": 4,
  "camp-peach-cheddar-board": 4,
};
export const sliceCount = (recipeId: string): number => SLICES[recipeId] ?? 3;

export const ovenStepFor = (recipeId: string): boolean => OVEN_STEP_RECIPES.includes(recipeId);

/**
 * RULE CHANGE (developer 2026-12-29, bug document 1: "the bread animation is not properly displayed sometimes ... generating images instead of video"): the oven is a
 * painted room with the player's own slices on its tray (OvenStep.tsx), browning through four paintings by the bake clock below. No film: nothing to load late, to be
 * refused by a browser or to drift. The golden window is VERY thin (8 % of the bake, about half a second): the small challenge is to pull the tray out at the perfect
 * moment. Still presentation only: no grade, score or pay depends on it.
 */
export const OVEN = {
  /** The tray settles in the oven, after the player's own push. */
  PLACE_MS: 450,
  /** From raw to the end of the bake (doneness 0 → 1). */
  BAKE_MS: 6500,
  /** The golden window, in doneness: 0.60-0.68 of 6.5 s = 520 ms. */
  GOLDEN_FROM: 0.6,
  GOLDEN_TO: 0.68,
  /** From here on the bread is burnt. */
  BURNT_FROM: 0.88,
  /** How long the result line stays before the Knife Report. */
  RESULT_MS: 1100,
} as const;

export type Doneness = "pale" | "golden" | "toasty" | "burnt";

/** Doneness 0–1 after `ms` of baking (clamped). */
export function donenessAt(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(1, ms / OVEN.BAKE_MS);
}

export function donenessLabel(d: number): Doneness {
  if (d < OVEN.GOLDEN_FROM) return "pale";
  if (d <= OVEN.GOLDEN_TO) return "golden";
  if (d < OVEN.BURNT_FROM) return "toasty";
  return "burnt";
}

/** The line shown when the tray comes out — words only, no score. */
export const DONENESS_LINE: Readonly<Record<Doneness, string>> = {
  pale: "A touch pale — still tasty.",
  golden: "Golden and crisp!",
  toasty: "Extra toasty!",
  burnt: "Burnt! The cook toasts a fresh one.",
};

/** Which painting of the slice shows this doneness: 0 as cut, 1 half, 2 golden, 3 burnt; in between, one fades into the next. Golden is reached as the window opens. */
export function bakeStage(d: number): number {
  const x = Math.max(0, Math.min(1, d));
  if (x < OVEN.GOLDEN_FROM) return (x / OVEN.GOLDEN_FROM) * 2;
  if (x <= OVEN.GOLDEN_TO) return 2;
  return Math.min(3, 2 + (x - OVEN.GOLDEN_TO) / (OVEN.BURNT_FROM + 0.04 - OVEN.GOLDEN_TO));
}

/** The slices as they reach the plate: just as the player took them out; burnt ones are never served (a fresh golden one takes their place). */
export const servedStage = (d: number): number => (donenessLabel(d) === "burnt" ? 2 : bakeStage(d));
