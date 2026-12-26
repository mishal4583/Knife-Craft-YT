/**
 * THE FOOD DAY AND THE SUPPLIES (developer 2026-12-26; the whole rule: stockDays.ts): on the day food is delivered the Market's supplies counters wait for the next day,
 * except for what the game itself asks for now, so nobody is ever stuck. Pure: it reads the save and moves nothing.
 */
import type { SaveData } from "../SaveManager";
import {
  CLEANING_TOOL_IDS,
  SUPPLY_CATALOG,
  getSupplyItem,
  type SupplyId,
} from "../business/businessSupplies";
import { businessCustomersToday } from "../business/BusinessServiceManager";
import {
  ORDER_BAG_PRIORITY,
  ORDER_CONTAINER_PRIORITY,
  isLowSupply,
  packagingOrdersCovered,
  supplyUnits,
} from "../business/BusinessSuppliesManager";
import { fridgeSortOf } from "../business/fridgeSort";
import { playDayOf } from "../business/playDay";
import { isEndlessUnlocked } from "../daily/EndlessServiceManager";
import {
  cleanlinessOf,
  isCleanlinessLive,
  STRIP_SUPPLIES,
  supplyGauge,
  taskNeeds,
} from "./cleanliness";
import { marketNeeds } from "./marketNeeds";
import { parAuditFor } from "./parAudit";
import { restaurantAttention } from "./restaurantAttention";
import { restaurantLevelOf } from "./restaurantMenu";

/** Food was delivered today: the supplies counters open again tomorrow. */
export const isFoodDay = (save: SaveData): boolean =>
  !isEndlessUnlocked(save.levelProgress) && fridgeSortOf(save).day === playDayOf(save);

/**
 * The supplies the Market sells today: null = all of them; on the food day only what the game itself asks for now (the service, tonight's closing, the cleaning jobs, anything a
 * screen warns is running low). `levelId`: the open Pre-Service Check's level.
 */
export function suppliesSoldToday(
  save: SaveData,
  levelId?: string | null,
): ReadonlySet<SupplyId> | null {
  if (!isFoodDay(save)) return null;
  const open = new Set<SupplyId>();
  for (const [id, need] of Object.entries(marketNeeds(save, levelId).supplies))
    if (need && need.when !== "soon") open.add(id as SupplyId);
  for (const row of restaurantAttention(save).rows)
    if (row.action.to === "supply") open.add(row.action.id);
  const level = restaurantLevelOf(save.levelProgress);
  if (isCleanlinessLive(level)) {
    for (const id of [...STRIP_SUPPLIES, "dish-soap", "cleaning-liquid"] as SupplyId[])
      if (supplyGauge(save, id).low) open.add(id);
    for (const task of cleanlinessOf(save).tasks)
      for (const id of taskNeeds(save, task.kind)) open.add(id);
    // (Cleanliness offers a missing cleaning tool with its own "Buy")
    for (const id of CLEANING_TOOL_IDS)
      if (supplyUnits(save.business.supplies, id) === 0) open.add(id);
  }
  // Inventory's "Restock" tiles: what is low against today's customers, and the packaging line that runs out first (bug found 2026-12-26: they led to a closed counter).
  const supplies = save.business.supplies;
  const customers = businessCustomersToday(save).target;
  for (const item of SUPPLY_CATALOG)
    if (supplyUnits(supplies, item.id) > 0 && isLowSupply(supplies, item, customers))
      open.add(item.id);
  const covered = packagingOrdersCovered(supplies);
  if (covered.orders < customers)
    open.add(
      covered.containers <= covered.bags ? ORDER_CONTAINER_PRIORITY[0]! : ORDER_BAG_PRIORITY[0]!,
    );
  // (the audit's card has its own Buy buttons)
  const audit = parAuditFor(save, level);
  if (audit)
    for (const row of [...audit.tableware, ...audit.tools]) if (row.short > 0) open.add(row.id);
  return open;
}

/** Whether `id` can be bought today. */
export function isSoldToday(save: SaveData, id: string, levelId?: string | null): boolean {
  const sold = suppliesSoldToday(save, levelId);
  return !sold || !getSupplyItem(id) || sold.has(id as SupplyId);
}
