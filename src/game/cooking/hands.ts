/**
 * THE PLAYER'S OWN HANDS (RULE CHANGE, developer 2026-12-30: "ask players to mash it or mix it by themselves ... not just buttons, make all of it manual"). At the stove and
 * the oven nothing is a button any more: food is dragged, bottles are held over the pan, jars are shaken, pans are shaken and tipped, pots and bowls are stirred, meat is
 * flipped with a swipe, butter is mashed and spread, the tray is slid in and pulled out. This file says which gesture belongs to which step and how much of it is enough; the
 * views (CookGame.tsx, OvenStep.tsx) read the finger. Pure: it changes no rule of cookLine.ts, so stars, pay and stock are what they were. A key press on the same
 * thing (Enter, Space, a switch) still does the step at once, for players who cannot drag.
 */
import type { BasicId, CookStep } from "./cookLine";
import { RUBBED, portionsOf } from "./cookLine";
import { garnishOf, sprinkled, type FinishMove } from "./finishing";

/** drop: carried over and let go. strew: moved round over the plate while a few pieces fall at a time. pour: held over it while it runs out. shake: shaken over it. rub: rubbed to and fro. */
export type StepHand = "drop" | "strew" | "pour" | "shake" | "rub";
const SHAKEN: ReadonlySet<BasicId> = new Set([
  "salt",
  "pepper",
  "spice",
  "sugar",
  "sesame",
  "thyme",
  "oregano",
  "paprika",
  "cumin",
  "parmesan",
  "feta",
  "chilliflakes",
]);
const DROPPED: ReadonlySet<BasicId> = new Set(["butter", "beans", "mint"]);

export function stepHand(step: CookStep): StepHand {
  if (step.kind === "basic")
    return DROPPED.has(step.id) ? "drop" : SHAKEN.has(step.id) ? "shake" : "pour";
  // (smashed garlic in a salsa is no toast: it is dropped in like the rest)
  return step.kind === "fresh" && step.warm && step.look === RUBBED
    ? "rub"
    : step.kind === "fresh" && portionsOf(step) > 1
      ? "strew"
      : "drop";
}

/** mix: round and round. lay: to and fro with the tongs. */
export type TouchHand = "mix" | "lay" | "drop" | "shake";
export function touchHand(recipeId: string, move: FinishMove): TouchHand {
  if (move !== "garnish") return move === "toss" || move === "stir" ? "mix" : "lay";
  const g = garnishOf(recipeId);
  return g && sprinkled(g) ? "shake" : "drop";
}

export const HAND = {
  /** While a hand is busy the food browns at this rate: a gesture takes longer than a tap did, and must not cost a star. */
  HEAT_RATE: 0.5,
  /** A bottle held over the pan is done after this long. */
  POUR_MS: 750,
  /** A jar held still still trickles, much slower than it shakes. */
  TRICKLE_MS: 2600,
  /** How far a jar is shaken, in px of the 540-wide screen. */
  SHAKE_PX: 170,
  /** At this part of a pour or a shake it counts; the rest is only the hand finishing its move. */
  COUNTS_AT: 0.4,
  /** How far garlic is rubbed, the spoon stirs and the tongs lay out: in widths of the plate. */
  RUB: 1.5,
  MIX: 2.8,
  LAY: 1.8,
  /** The next few pieces fall after this much way over the plate, in widths of it. */
  STREW: 0.34,
  /** How far a pan is shaken, and a pot stirred, for one toss: in widths of the pan. */
  TOSS: 0.55,
  /** The shortest time between two tosses. */
  TOSS_GAP_MS: 420,
  /** How far a swipe goes that flips a piece, and one that clears a burnt piece away. */
  FLIP_PX: 26,
  BIN_PX: 56,
  /** Less than this is a tap: the hand shows how it is done. */
  TAP_PX: 9,
  /** How far the tray is pulled before it is out of the oven, and the longest a pull may take to count from its first touch. */
  PULL_PX: 44,
  PULL_MS: 700,
} as const;

/** What is said when something is only tapped. */
export const TAP_HINT: Readonly<Record<StepHand | TouchHand, string>> = {
  drop: "Drag it over and let go",
  strew: "Drag it round over the plate",
  pour: "Hold it over and let it pour",
  shake: "Shake it over the food",
  rub: "Rub it on the toast",
  mix: "Drag the spoon round and round",
  lay: "Drag the tongs over the plate",
};

/**
 * SPREADING (garlic butter, oil): a slice is a small grid of places; where the spoon passes, they are covered. Done when nearly all of it is, so that nobody hunts for the
 * last crumb. Points are parts of the slice (0-1).
 */
const GRID = { cols: 6, rows: 4 } as const;
export const SPREAD = { reach: 0.24, enough: 0.78 } as const;
const PLACES: readonly (readonly [number, number])[] = Array.from(
  { length: GRID.cols * GRID.rows },
  (_, i) =>
    [((i % GRID.cols) + 0.5) / GRID.cols, (Math.floor(i / GRID.cols) + 0.5) / GRID.rows] as const,
).filter(([x, y]) => Math.hypot((x - 0.5) / 0.5, (y - 0.5) / 0.5) <= 0.95);

export type Dab = readonly [number, number];
export const covered = (dabs: readonly Dab[]): number =>
  PLACES.filter(([x, y]) => dabs.some(([a, b]) => Math.hypot(a - x, b - y) <= SPREAD.reach))
    .length / PLACES.length;
