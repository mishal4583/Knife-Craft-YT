/**
 * MARKET NEEDS (developer 2026-10-16: "highlight the essentials … needed this
 * much stock … for every section in the shop, and sort by the essential
 * need"). What the next service and tonight need from the Market, item by
 * item, so every Market section can highlight it, say how much to buy and
 * why, list it first, and buy it in one tap.
 *
 * Read-only, and built only from the checks the game already makes (no second
 * source of truth): the Pre-Service Check's plan for the player's current
 * level (`servicePlanFor`: the orders' stock, the menu guests' stock, the
 * service supplies, the kitchen tools and the tools coming up), tonight's
 * closing supplies (`closingSuppliesFor`) and the open cleaning tasks
 * (`taskNeeds`). Amounts are what the Market sells: Market units for
 * ingredients (lb / kg / pieces), packs for supplies.
 */
import { STOCK_UP_DAYS, stocksUp, stockUpSupplies } from "./stockDays";
import { marketPlanFor } from "./marketPlan";
import { fridgeSortOf } from "../business/fridgeSort";
import { playDayOf } from "../business/playDay";
import { eventForDay, maxPurchaseQuantityFor } from "../business/businessSupplierEvents";
import type { SaveData } from "../SaveManager";
import type { IngredientId } from "../definitions";
import { getLevel, isCompleted } from "../levels/LevelManager";
import { getSupplyItem, type SupplyId } from "../business/businessSupplies";
import { supplyUnits } from "../business/BusinessSuppliesManager";
import { servicePlanFor } from "./preServiceCheck";
import { closingSuppliesFor } from "./serviceSupplies";
import { DAILY_SUPPLIES, daysOfStock, isDailyAt } from "./dailySupplies";
import { TASK_RULES, cleanlinessOf, taskNeeds } from "./cleanliness";
import { levelNumber } from "../levels/levelMastery";

/** How urgent a need is, most urgent first. */
export type NeedWhen = "today" | "tonight" | "guests" | "soon";
export const NEED_ORDER: readonly NeedWhen[] = ["today", "tonight", "guests", "soon"];

export type MarketNeed = {
  when: NeedWhen;
  /** What it is for, in a few words ("today's orders", "tonight's closing"…). */
  why: string;
  /** Needed and on hand, in the item's own unit (lb / kg / pieces, or supply units). */
  need: number;
  have: number;
  /** What to buy: Market units for an ingredient, packs for a supply. */
  buy: number;
  /** For "soon": the level that asks for it. */
  level?: number;
};

export type MarketNeeds = {
  /** The level whose service these needs are for (null: nothing to plan). */
  levelNumber: number | null;
  ingredients: Partial<Record<IngredientId, MarketNeed>>;
  supplies: Partial<Record<SupplyId, MarketNeed>>;
  /** What the next service cannot start without that is no food or supply: a knife or board (requiredTools.ts), a machine or Floor Server (requiredUpgrades.ts). */
  required: readonly { kind: "knife" | "board" | "machine" | "server"; id: string }[];
};

/** URGENT (developer 2026-12-29, bug list 2, 7): the next service, its guests or tonight's close asks for it. What only later levels need is not. The Market's red mark and the
 *  numbers on its tabs read this one rule. */
export const isUrgent = (need: MarketNeed | undefined): boolean => !!need && need.when !== "soon";

const EMPTY: MarketNeeds = { levelNumber: null, ingredients: {}, supplies: {}, required: [] };

const packsFor = (id: SupplyId, missingUnits: number) =>
  Math.max(1, Math.ceil(missingUnits / Math.max(1, getSupplyItem(id)?.packSize ?? 1)));

/** Keeps the more urgent need when two sources ask for the same item (the bigger amount wins a tie). */
function put<K extends string>(map: Partial<Record<K, MarketNeed>>, id: K, need: MarketNeed) {
  const old = map[id];
  if (!old) {
    map[id] = need;
    return;
  }
  const a = NEED_ORDER.indexOf(need.when);
  const b = NEED_ORDER.indexOf(old.when);
  if (a < b || (a === b && need.buy > old.buy)) map[id] = need;
}

/**
 * The level the Market plans for (developer 2026-10-17: a Level 10 shopping
 * list opened the Market with nothing highlighted). First the level whose
 * Pre-Service Check is open (`preferred` — the check's "Back to Level N"),
 * then the current level, then the furthest unlocked one — the first of
 * them not played yet. Null: nothing left to plan.
 */
export function planningLevelId(save: SaveData, preferred?: string | null): string | null {
  const p = save.levelProgress;
  for (const id of [preferred, p.currentLevelId, p.highestUnlockedLevelId])
    if (id && getLevel(id) && !isCompleted(id, p)) return id;
  return null;
}

/** Everything the Market should highlight now (`levelId`: the open Pre-Service Check's level). */
export function marketNeeds(save: SaveData, levelId?: string | null): MarketNeeds {
  const planId = planningLevelId(save, levelId);
  const level = planId ? getLevel(planId) : undefined;
  if (!level) return EMPTY;
  const plan = servicePlanFor(save, level);
  if (!plan) return EMPTY;
  const upgrade = plan.upgradeNeed?.upgrade;
  const out: MarketNeeds = {
    levelNumber: plan.levelNumber,
    ingredients: {},
    supplies: {},
    required: [
      ...(plan.toolNeed ? [{ kind: plan.toolNeed.kind, id: plan.toolNeed.id }] : []),
      // (a kitchen is not sold in the Market)
      ...(upgrade && upgrade.kind !== "kitchen" ? [{ kind: upgrade.kind, id: upgrade.id }] : []),
    ],
  };

  // With money to spare the amounts are three days of food (stockDays.ts): what is short is bought once, not again tomorrow.
  const short =
    (plan.check.applies && plan.check.missingRows.length > 0) || plan.guests.rows.length > 0;
  const stockUp = new Map(
    short && stocksUp(save)
      ? marketPlanFor(save, STOCK_UP_DAYS).rows.map((r) => [r.ingredientId, r.buyUnits])
      : [],
  );
  const cap = maxPurchaseQuantityFor(eventForDay(save.business.calendar.businessDay)) ?? Infinity;
  const amount = (id: IngredientId, units: number) =>
    Math.max(units, Math.min(cap, stockUp.get(id) ?? 0));

  // Ingredients: the service's orders, then the menu guests.
  if (plan.check.applies) {
    for (const row of plan.check.missingRows) {
      if (!(row.buyUnits > 0)) continue;
      put(out.ingredients, row.ingredientId, {
        when: "today",
        why: "today's orders",
        need: row.needed,
        have: row.usable,
        buy: amount(row.ingredientId, row.buyUnits),
      });
    }
  }
  for (const row of plan.guests.rows) {
    if (!(row.buyUnits > 0)) continue;
    put(out.ingredients, row.ingredientId, {
      when: "guests",
      why: "today's menu guests",
      need: row.buyUnits,
      have: 0,
      buy: amount(row.ingredientId, row.buyUnits),
    });
  }

  // Supplies: the service's tableware, napkins and packaging; today's tools.
  if (plan.supplies.applies) {
    for (const row of plan.supplies.rows) {
      if (!(row.missing > 0)) continue;
      put(out.supplies, row.id, {
        when: row.guest ? "guests" : "today",
        why: row.guest ? "today's menu guests" : row.label.toLowerCase(),
        need: row.need,
        have: row.have,
        buy: row.packs || packsFor(row.id, row.missing),
      });
    }
  }
  // The two gallon bottles (developer 2026-12-15: Inventory said "Empty, buy another bottle", but the Market showed no "Needed" label and "Buy everything needed" left
  // them out): an EMPTY bottle is needed today (dirty settings wait for soap, nothing is cleaned without liquid), a LOW one soon. The same verdict the Inventory shows
  // (`bottleView`), so the two screens can never disagree.
  if (plan.supplies.applies) {
    for (const b of [plan.supplies.soap, plan.supplies.cleaner]) {
      if (b.status === "ok") continue;
      const name = (getSupplyItem(b.id)?.name ?? b.id).split("·")[0]!.trim().toLowerCase();
      put(out.supplies, b.id, {
        when: b.status === "empty" ? "today" : "soon",
        why: b.status === "empty" ? `${name} is empty` : `${name} is running low`,
        need: 1,
        have: b.spare,
        buy: 1,
      });
    }
  }
  if (plan.tools.applies) {
    for (const row of plan.tools.rows) {
      if (!(row.missing > 0)) continue;
      put(out.supplies, row.id, {
        when: "today",
        why: row.dishes.length ? `today's ${row.dishes.slice(0, 2).join(", ")}` : row.why,
        need: row.need,
        have: row.have,
        buy: row.packs || packsFor(row.id, row.missing),
      });
    }
  }

  // Daily supplies on their last day (dailySupplies.ts): restock tonight, before they run out.
  for (const d of DAILY_SUPPLIES) {
    if (!d.essential || !isDailyAt(d.id, plan.levelNumber)) continue;
    if (daysOfStock(save, d.id) > 1) continue;
    put(out.supplies, d.id, {
      when: "tonight",
      why: "daily stock runs out",
      need: getSupplyItem(d.id)!.packSize,
      have: supplyUnits(save.business.supplies, d.id),
      buy: 1,
    });
  }

  // …and with money to spare, everything used day by day that would run out before the next stock-up: one delivery for three days (stockDays.ts). Never on the food day,
  // when the counters are closed (supplyDay.ts).
  if (stocksUp(save) && fridgeSortOf(save).day !== playDayOf(save))
    for (const d of stockUpSupplies(plan.levelNumber)) {
      if (daysOfStock(save, d.id) >= STOCK_UP_DAYS) continue;
      put(out.supplies, d.id, {
        when: "soon",
        why: `for the next ${STOCK_UP_DAYS} days`,
        need: getSupplyItem(d.id)!.packSize,
        have: supplyUnits(save.business.supplies, d.id),
        buy: 1,
      });
    }

  // Tonight's closing (tissues, deli wrap) and the open cleaning jobs.
  for (const line of closingSuppliesFor(save, plan.levelNumber)) {
    if (line.have >= line.need) continue;
    put(out.supplies, line.id, {
      when: "tonight",
      why: line.label.toLowerCase(),
      need: line.need,
      have: line.have,
      buy: packsFor(line.id, line.need - line.have),
    });
  }
  for (const task of cleanlinessOf(save).tasks) {
    for (const id of taskNeeds(save, task.kind)) {
      put(out.supplies, id, {
        when: "today",
        why: `cleaning: ${TASK_RULES[task.kind].label.toLowerCase()}`,
        need: 1,
        have: supplyUnits(save.business.supplies, id),
        buy: 1,
      });
    }
  }

  // Tools the next levels will ask for.
  for (const soon of plan.toolsSoon) {
    put(out.supplies, soon.id, {
      when: "soon",
      why: soon.why,
      need: 1,
      have: 0,
      buy: 1,
      level: soon.level,
    });
  }
  return out;
}

/** "Needed today", "For tonight", … — the label a Market card shows. */
export function needLabel(need: MarketNeed): string {
  switch (need.when) {
    case "today":
      return "Needed today";
    case "tonight":
      return "Needed tonight";
    case "guests":
      return "For today's menu guests";
    case "soon":
      return "Needed soon";
  }
}

/** Sorts needed items first, most urgent first; everything else keeps its order. */
export function needsFirst<T>(
  items: readonly T[],
  needOf: (item: T) => MarketNeed | undefined,
): T[] {
  const rank = (item: T) => {
    const n = needOf(item);
    return n ? NEED_ORDER.indexOf(n.when) : NEED_ORDER.length;
  };
  return items
    .map((item, i) => ({ item, i, r: rank(item) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.item);
}

/** The level number of the save's current level (for the "Needed at Level N" copy). */
export const currentLevelNumber = (save: SaveData) =>
  save.levelProgress.currentLevelId ? levelNumber(save.levelProgress.currentLevelId) : null;
