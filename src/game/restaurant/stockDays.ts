/**
 * STOCK UP FOR THREE DAYS, SORT IT ONCE (developer 2026-12-26: "instead of multiple stock the shelves and fridge sort game sessions, make the players buy for at least 3 days
 * of ingredients and stock it together in a single session, and don't let it come again in 2-3 days, when they have more than enough money. If one day kitchen ingredient is
 * purchased, check and sort it that day, and only at next day let users purchase inventory stock items like cutlery and culinary items").
 *
 *  - A player with money to spare (twice what the food costs) shops for THREE days: the Market's plan, the ingredient cards and the Pre-Service Check all send them to the
 *    three-day list. A player who is short keeps the choice of one, two or three days.
 *  - Whatever was bought is ONE delivery: one check, one Fridge Sort round. Then the game rests as many days as the food was bought for (`addToCrate`): what is bought in
 *    between (a fish that would not have kept, a full fridge) goes straight into the fridge, with no game.
 *  - The day the food is delivered is the FOOD DAY: the supplies counters open again the next day. What today's service, tonight's closing or a warning on the screen asks for
 *    can always be bought (never a dead end: supplyDay.ts); its sorting waits for the next day (`shelvesWaitForTomorrow`).
 *  - After the last level the restaurant's days stand still, so nothing waits for "tomorrow" there.
 *
 * Pure: it reads the save and moves nothing. No money, stock, price or ledger rule changes.
 */
import type { SaveData } from "../SaveManager";
import { MAX_REST_DAYS, type DeliveryDays } from "../business/fridgeSort";
import type { SupplyId } from "../business/businessSupplies";
import { isEndlessUnlocked } from "../daily/EndlessServiceManager";
import { DAILY_SUPPLIES, daysOfStock, isDailyAt } from "./dailySupplies";
import { isGuidedRun } from "./firstRunGuide";
import { marketPlanFor } from "./marketPlan";
import { restaurantLevelOf } from "./restaurantMenu";

/** How many days one shopping trip is for. */
export const STOCK_UP_DAYS = MAX_REST_DAYS;
/** "More than enough money": the wallet holds this many times what the food costs. */
export const STOCK_UP_COMFORT = 2;

/** The days of food the player can comfortably buy now: 3, 2 or 1. The guided first services buy one order's food. */
export function stockUpDays(save: SaveData): number {
  if (isGuidedRun(save)) return 1;
  for (let days = STOCK_UP_DAYS; days > 1; days--)
    if (save.credits >= marketPlanFor(save, days).totalCost * STOCK_UP_COMFORT) return days;
  return 1;
}

/** The player shops for three days (no smaller choice is offered). */
export const stocksUp = (save: SaveData): boolean => stockUpDays(save) === STOCK_UP_DAYS;

/** The days of food in the fridge: 3, 2 or 1 (what did not fit, or would not have kept, is not there). */
function daysOfFood(save: SaveData): number {
  for (let days = STOCK_UP_DAYS; days > 1; days--) {
    const plan = marketPlanFor(save, days);
    if (plan.rows.length === 0 && plan.noRoom.length === 0) return days;
  }
  return 1;
}

/** What a food purchase that left `save` means for Fridge Sort; undefined where the days stand still. */
export const foodDelivery = (save: SaveData): DeliveryDays | undefined =>
  isEndlessUnlocked(save.levelProgress)
    ? undefined
    : { rest: stockUpDays(save), days: daysOfFood(save) };

/** The two gallon bottles have their own gauge and their own "Needed" (serviceSupplies.bottleView): a full open bottle is never asked for. */
const BOTTLES: readonly SupplyId[] = ["dish-soap", "cleaning-liquid"];
/** The supplies used day by day at this level that one trip buys for three days. */
export const stockUpSupplies = (level: number) =>
  DAILY_SUPPLIES.filter((d) => isDailyAt(d.id, level) && !BOTTLES.includes(d.id));

/** The same for a purchase of supplies (Stock the shelves): the days are those of the daily supplies (dailySupplies.ts). */
export function supplyDelivery(save: SaveData): DeliveryDays | undefined {
  if (isEndlessUnlocked(save.levelProgress)) return undefined;
  const level = restaurantLevelOf(save.levelProgress);
  const daily = stockUpSupplies(level);
  const days = daily.length === 0 ? 1 : Math.min(...daily.map((d) => daysOfStock(save, d.id)));
  return { rest: stockUpDays(save), days };
}
