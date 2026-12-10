/**
 * WHAT THE PLAYER'S DAY WILL HOLD (RULE CHANGE, developer 2026-12-10: "make sure the dare is related, or has to be done surely by the player on that day:
 * if the dare is something the player won't see that day, it won't be completed"). A dare is only OFFERED when the business day the player is
 * in (from the level they play next to its closing time) really contains what the dare asks for. Before, the day's dare was drawn from everything
 * unlocked: "Cut 5 dishes in a row" could be offered on a day of three plates, and "Kitchen Chaos" on a day with fewer than three surprise orders.
 *
 * Pure, no save, no clock: the outlook is a function of the level alone (the day's shape is fixed by `servicesForDayAt`, the orders by the level's
 * definition), so the offer never flickers between two renders. What counts is only what the PLAYER does:
 *  - a plate is one order the player cuts (a batch group is one shared board, counted once; menu guests are extra and never counted);
 *  - a surprise order is a plate of a level above `CHAOS.MIN_LEVEL` (the gentle opening has none);
 *  - a service is a level played for the first time (the one a spotless-service dare reads);
 *  - the day closes after its last service, so Zero Waste always has its closing.
 */
import { LEVELS } from "../levels/levelDefinitions";
import { ordersRequired } from "../levels/paidOrders";
import { CHAOS } from "../kitchenChaos";
import { servicesForDayAt } from "./restaurantProgression";

export type DayOutlook = {
  /** Plates the player cuts from the next level to the day's last service. */
  plates: number;
  /** Of those, the plates of levels that can have a Kitchen Chaos surprise. */
  chaosPlates: number;
  /** Services (levels played for the first time) left in the day, the next level included. */
  services: number;
  /** The day closes after its last service, within this outlook. */
  closes: boolean;
};

/** Plates the player cuts in one level. */
export function platesInLevel(levelNumber: number): number {
  const level = LEVELS[levelNumber - 1];
  if (!level) return 0;
  return level.batchGroupRecipeIds?.length ? 1 : ordersRequired(level);
}

/** [first, last] level numbers of the business day that holds `levelNumber` (the days run one after another from Level 1). */
export function dayRangeOf(levelNumber: number): [number, number] {
  let start = 1;
  for (;;) {
    const size = Math.max(1, servicesForDayAt(start).length);
    if (levelNumber < start + size) return [start, Math.min(start + size - 1, LEVELS.length)];
    start += size;
  }
}

/** What the day holds from `levelNumber` (the level the player plays next) to its closing. */
export function dareOutlookAt(levelNumber: number): DayOutlook {
  const from = Math.min(LEVELS.length, Math.max(1, levelNumber));
  const [, last] = dayRangeOf(from);
  let plates = 0;
  let chaosPlates = 0;
  let services = 0;
  for (let l = from; l <= last; l++) {
    const n = platesInLevel(l);
    plates += n;
    if (l > CHAOS.MIN_LEVEL) chaosPlates += n;
    services += 1;
  }
  return { plates, chaosPlates, services, closes: services > 0 };
}
