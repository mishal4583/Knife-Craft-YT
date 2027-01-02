/**
 * THE PLAYER'S OWN HANDS (RULE CHANGE, developer 2026-12-30: "ask players to mash it or mix it by themselves ... not just buttons, make all of it manual"). Food is dragged,
 * bottles are held over the pan, jars are shaken, pans are shaken and tipped, pots are stirred, meat is flipped with a swipe, butter is mashed and spread, the tray is slid in
 * and pulled out. This file says which gesture belongs to which step and how much of it is enough; the views (CookGame.tsx, OvenStep.tsx) read the finger. Pure: it changes
 * no rule of cookLine.ts, so stars, pay and stock are what they were.
 *
 * TAP, THEN TAP (RULE CHANGE, developer 2026-12-31: "instead of only just dragging the ingredients to the plate, add tap select and drop on the plate"): every drag has a second
 * way: a tap picks the thing up, a tap on the plate or the pan puts it there. A pan that is not ready is shaken by a tap, meat is flipped by one. A key press does the step at once.
 */
import type { BasicId, CookStep } from "./cookLine";
import { RUBBED } from "./cookLine";

/** drop: carried over and let go. pour: held over it while it runs out. shake: shaken over it. rub: rubbed to and fro. */
export type StepHand = "drop" | "pour" | "shake" | "rub";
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
/**
 * Taken with a spoon: the bowl stays on the worktop and only the spoon goes to the pan (RULE CHANGE, developer 2026-12-31: "when putting dont move the entire bowl just the
 * spoon with spices in it"). Bottles, jugs and the batter are poured as before; thyme is a sprig.
 */
const SPOONED: ReadonlySet<BasicId> = new Set([
  "salt",
  "pepper",
  "spice",
  "sugar",
  "sesame",
  "oregano",
  "paprika",
  "cumin",
  "parmesan",
  "feta",
  "chilliflakes",
  "mayo",
  "miso",
  "mustard",
  "tahini",
  "yogurt",
  ...(["peanut", "greencurry", "chillipaste", "sweetsour"] as const),
]);
export const isSpooned = (id: BasicId): boolean => SPOONED.has(id);
const DROPPED: ReadonlySet<BasicId> = new Set([
  ...(["butter", "beans", "mint", "egg", "dough", "olives", "rice", "pastry", "crumbs"] as const),
  ...(["tortilla", "chips", "ice", "meringue", "stickyrice"] as const),
  ...(["roll", "eggnoodles", "seaweed", "rounds", "springwrap", "dumplingwrap", "filo"] as const),
  ...(["corndough", "chickpeas", "ricenoodles", "glassnoodles", "ricecakes"] as const),
  "curryblock",
]);

export const basicHand = (id: BasicId): StepHand =>
  DROPPED.has(id) ? "drop" : SHAKEN.has(id) ? "shake" : "pour";
export function stepHand(step: CookStep): StepHand {
  if (step.kind === "basic") return basicHand(step.id);
  // (smashed garlic in a salsa is no toast: it is dropped in like the rest)
  return step.kind === "fresh" && step.warm && step.look === RUBBED ? "rub" : "drop";
}

export const HAND = {
  /** While a hand is busy the food browns at this rate: a gesture takes longer than a tap did, and must not cost a star. */
  HEAT_RATE: 0.5,
  /** A bottle held over the pan is done after this long. */
  POUR_MS: 750,
  /** A spoon held still still trickles, slower than it shakes. */
  TRICKLE_MS: 2200,
  /** How far a spoon is shaken, in px of the 540-wide screen; and never faster than this, so that what falls is seen (developer 2026-12-31: "it goes too fast"). */
  SHAKE_PX: 260,
  SHAKE_MS: 1600,
  /** At this part of a pour or a shake it counts; the rest is only the hand finishing its move. */
  COUNTS_AT: 0.4,
  /** How far garlic is rubbed: in widths of the plate. */
  RUB: 1.5,
  /** How far a pan is shaken, and a pot stirred, for one toss: in widths of the pan. */
  TOSS: 0.55,
  /** The shortest time between two tosses. */
  TOSS_GAP_MS: 420,
  /** How far a swipe goes that flips a piece, and one that clears a burnt piece away. */
  FLIP_PX: 26,
  BIN_PX: 56,
  /** Less than this is a tap: it picks the thing up. */
  TAP_PX: 9,
  /** How far the tray is pulled before it is out of the oven, and the longest a pull may take to count from its first touch. */
  PULL_PX: 44,
  PULL_MS: 700,
} as const;

/**
 * The painted hand shows how it is done only here (RULE CHANGE, developer 2026-12-31: "dont show hand instruction every time and every steps, let the players read the top
 * instructions and then do it themselves after level 2"). The words at the top and the glow on the next thing stay at every level.
 */
export const HAND_SHOWN_TO_LEVEL = 2;
export const handShownAt = (level: number): boolean => level <= HAND_SHOWN_TO_LEVEL;

/** What is said when a bottle or a jar is let go over the pan before it is done. */
export const HAND_HINT: Readonly<Record<StepHand, string>> = {
  drop: "Drag it over and let go",
  pour: "Hold it over and let it pour",
  shake: "Shake it over the food",
  rub: "Rub it on the toast",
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
