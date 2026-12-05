/**
 * THE FIRST-RUN HAND (developer 2026-11-01: "ensure there are proper hand instructions to buy the ingredients, hire
 * them, and then go back to cutting"). One hand at a time, in order, until the first service is done:
 *
 *   1. buy      the food for Level 1 (the Market's first Buy button), paid from the $10.00
 *   2. kitchen  back to the Kitchen (the bottom bar's Kitchen tab)
 *   3. open     "Open for service" (the Kitchen's button)
 *   4. start    the Pre-Service Check's start button; then the cutting itself, which has its own coach
 *
 * The Server and the Cashier are NOT a step here any more (developer 2026-11-07: "hire them when the game needs
 * them, like an idle game"): the Server is offered when the first plate is ready to go out, the Cashier when the
 * first guest has eaten (restaurant/serviceHire.ts, shown inside the service). The opening cash still pays both fees.
 *
 * A step is DONE when its rule stops applying (both are hired, the food is in the fridge), so the hand only ever
 * moves forward and a finished step never returns. A hire the player cannot pay for is skipped (the hand never points
 * at a button that cannot be tapped). Presentation only: nothing is bought or hired here; pure and deterministic.
 */
import type { SaveData } from "../SaveManager";
import { marketPlanFor } from "./marketPlan";
import { YOUTUBE_OPENING } from "../config/youtubeOpening";

export type FirstRunStep = "buy" | "to-market" | "to-kitchen" | "open" | "start";

/** Where the player is: the Market, the Kitchen, the open Pre-Service Check, or anywhere else. */
export type FirstRunWhere = "market" | "kitchen" | "sheet" | "other";

export type FirstRunHand = { step: FirstRunStep; caption: string };

const CAPTIONS: Record<FirstRunStep, string> = {
  buy: "1️⃣ Buy the food for your first order",
  "to-market": "🛒 Market first: buy the food for your first order",
  "to-kitchen": "2️⃣ Done shopping — back to the Kitchen",
  open: "3️⃣ Open for service",
  start: "4️⃣ Start the service, then cut!",
};

/** The same steps for the SECOND service (the YouTube opening, below): the food is for the next order. */
const SECOND_CAPTIONS: Record<FirstRunStep, string> = {
  ...CAPTIONS,
  buy: "1️⃣ Buy the food for your next order",
  "to-market": "🛒 Market: buy the food for your next order",
  start: "4️⃣ Start the service!",
};

/** True until the very first service is finished (a new game only). */
export const isFirstRun = (save: SaveData): boolean =>
  save.levelProgress.completedLevelIds.length === 0 && save.story.introDone;

/**
 * The YouTube opening's SECOND service (developer 2026-12-05: "no further instructions to go to Ingredients, purchase, and so on until the player starts Level 2, like in the
 * Playgama build"). The opening buys only the first order's food, so after the first service the hand leads the same road again: the Market's Ingredients tab, the food of the
 * next order, back to the Kitchen, Open for service, Start. Until the second service is finished.
 */
export const isSecondRun = (save: SaveData): boolean =>
  YOUTUBE_OPENING && save.levelProgress.completedLevelIds.length === 1 && save.story.introDone;

/** The hand leads this save (the first service, or the second of the YouTube opening). */
export const isGuidedRun = (save: SaveData): boolean => isFirstRun(save) || isSecondRun(save);

/** The food the next service still needs: the first run, today's plan has lines to buy; the second, the next order's own food (what its Pre-Service Check waits on). */
const needsFood = (save: SaveData): boolean => {
  const rows = marketPlanFor(save, 1).rows;
  return isFirstRun(save) ? rows.length > 0 : rows.some((r) => r.forNextService);
};

/** The hand to show now, or null (not a guided run, or nothing to point at). */
export function firstRunHand(save: SaveData, where: FirstRunWhere): FirstRunHand | null {
  if (!isGuidedRun(save)) return null;
  const food = needsFood(save);
  let step: FirstRunStep;
  if (food) step = where === "market" ? "buy" : "to-market";
  else if (where === "sheet") step = "start";
  else if (where === "kitchen") step = "open";
  else step = "to-kitchen";
  return { step, caption: (isFirstRun(save) ? CAPTIONS : SECOND_CAPTIONS)[step] };
}
