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

/** The slices on the tray (public/cook/slice-<name>.webp): of the bread that was cut, and for garlic bread with the garlic butter on, as it is really baked. */
export type OvenBread = "bread" | "baguette" | "garlic";
export const ovenBreadOf = (recipeId: string): OvenBread =>
  buttersFirst(recipeId)
    ? "garlic"
    : BAGUETTE_TRAY_RECIPES.includes(recipeId)
      ? "baguette"
      : "bread";
/** Garlic bread is buttered before it is baked: the player spreads the garlic butter on the slices in the oven's mouth. */
export const buttersFirst = (recipeId: string): boolean => recipeId === "camp-garlic-bread";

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
 * refused by a browser or to drift. The golden window is VERY thin (8 % of the bake, about half a second): the small challenge is to tap "Take it out" at the perfect
 * moment. Still presentation only: no grade, score or pay depends on it.
 */
export const OVEN = {
  /** The slices going into the oven. */
  PLACE_MS: 1500,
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
