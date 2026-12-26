/**
 * STOCK UP FOR THREE DAYS QA (developer 2026-12-26: "instead of multiple stock the shelves and fridge sort sessions, make the players buy for at least 3 days of ingredients
 * and stock it together in a single session, and don't let it come again in 2-3 days, when they have more than enough money. If one day kitchen ingredient is purchased, check
 * and sort it that day, and only at next day let users purchase inventory stock items like cutlery and culinary items"; restaurant/stockDays.ts, supplyDay.ts).
 *   A how many days are bought, by the money in the till
 *   B one session a delivery, then three quiet days
 *   C the food day: supplies wait for tomorrow, but never what is needed now
 *   D the shelves: the day after, one board, the same rest
 *   E weeks of play: how often the sorting games come, rich and poor, and nobody gets stuck
 *   F old and damaged saves, the end of the campaign, and wiring
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { getLevels } from "../src/game/levels/LevelManager.ts";
import { dollars } from "../src/game/money.ts";
import { purchaseIngredient } from "../src/game/business/BusinessInventoryManager.ts";
import {
  ORDER_BAG_PRIORITY,
  ORDER_CONTAINER_PRIORITY,
  isLowSupply,
  packagingOrdersCovered,
  purchaseSupply,
  supplyUnits,
} from "../src/game/business/BusinessSuppliesManager.ts";
import {
  CLEANING_TOOL_IDS,
  SUPPLY_CATALOG,
  getSupplyItem,
  type SupplyId,
} from "../src/game/business/businessSupplies.ts";
import { businessCustomersToday } from "../src/game/business/BusinessServiceManager.ts";
import { isCleanlinessLive } from "../src/game/restaurant/cleanliness.ts";
import {
  addToCrate,
  basketsLeft,
  finishRound,
  fridgeSortOf,
  isResting,
  roundFor,
} from "../src/game/business/fridgeSort.ts";
import {
  addToSupplyCrate,
  finishRound as finishShelf,
  roundFor as shelfRound,
  shelvesWaitForTomorrow,
  stockroomSortOf,
} from "../src/game/business/stockroomSort.ts";
import { flowSteps } from "../src/game/business/deliveryFlow.ts";
import { lbPerMarketUnit, marketStep, measureOf } from "../src/game/business/measure.ts";
import { playDayOf } from "../src/game/business/playDay.ts";
import { daysOfStock } from "../src/game/restaurant/dailySupplies.ts";
import { isGuidedRun } from "../src/game/restaurant/firstRunGuide.ts";
import { marketNeeds } from "../src/game/restaurant/marketNeeds.ts";
import { marketPlanFor } from "../src/game/restaurant/marketPlan.ts";
import { restaurantAttention } from "../src/game/restaurant/restaurantAttention.ts";
import {
  STOCK_UP_DAYS,
  foodDelivery,
  stockUpDays,
  stockUpSupplies,
  stocksUp,
  supplyDelivery,
} from "../src/game/restaurant/stockDays.ts";
import { isFoodDay, isSoldToday, suppliesSoldToday } from "../src/game/restaurant/supplyDay.ts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(`  ${cond ? "ok " : "FAIL"} ${msg}`);
  if (!cond) {
    failures++;
    if (detail !== undefined) console.log("       ", JSON.stringify(detail));
  }
}
const ROOT = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");
const LEVELS = getLevels();

/** A player about to play `level`, with every first play done. */
function at(level: number, credits: number, fridge = "professional-refrigerator"): SaveData {
  const s = structuredClone(DEFAULT_SAVE) as SaveData;
  s.credits = credits;
  s.levelProgress = {
    ...s.levelProgress,
    completedLevelIds: LEVELS.slice(0, level - 1).map((l) => l.id),
    currentLevelId: LEVELS[level - 1]!.id,
    highestUnlockedLevelId: LEVELS[level - 1]!.id,
  } as never;
  s.business = {
    ...s.business,
    refrigerator: { ...s.business.refrigerator, refrigeratorId: fridge as never },
    firstPlays: [
      "stockroom",
      "inspection",
      "fridge-sort",
      "fridge-check",
      "car-park",
      "kitchen-dispatch",
      "sauce",
      "dessert-run",
    ],
    stockroomSort: { rounds: 2 },
    fridgeSort: { rounds: 2 },
  } as never;
  return s;
}
const toDay = (s: SaveData, day: number): SaveData => ({
  ...s,
  business: {
    ...s.business,
    calendar: { ...s.business.calendar, businessDay: day },
    restaurantDay: { ...(s.business.restaurantDay as object), day } as never,
  },
});
/** Buys the Market's own plan for `days`, as App does it (each purchase, then the crate). */
function buyFood(s: SaveData, days: number, level: number): SaveData {
  let cur = s;
  const got: Record<string, number> = {};
  for (const row of marketPlanFor(s, days).rows) {
    const r = purchaseIngredient(
      cur,
      row.ingredientId,
      row.buyUnits,
      0,
      1,
      0,
      lbPerMarketUnit(row.ingredientId, measureOf(cur)),
      marketStep(row.ingredientId),
    );
    if (!r.ok) continue;
    cur = r.save;
    got[row.ingredientId] = row.stock;
  }
  return addToCrate(cur, Object.keys(got), level, got, foodDelivery(cur));
}
function buySupply(s: SaveData, id: SupplyId, level: number, packs = 1): SaveData {
  const r = purchaseSupply(s, id, packs);
  if (!r.ok) throw new Error(`${id}: ${r.reason}`);
  return addToSupplyCrate(r.save, [{ id, packs }], level, supplyDelivery(r.save));
}
const sorted = (s: SaveData, level: number): SaveData =>
  finishRound(s, { stars: 3, score: 1, tokens: roundFor(s, level)!.tokens }).save;

console.log("A. How many days");
{
  const levels = [5, 9, 13, 24, 40, 70];
  const rich = levels.map((l) => stockUpDays(at(l, dollars(50000))));
  assert(
    rich.every((d) => d === 3),
    "A1: with plenty of money the shopping is for three days",
    rich,
  );
  const poor = levels.map((l) => stockUpDays(at(l, 100)));
  assert(
    poor.every((d) => d === 1),
    "A2: with one dollar it stays one day",
    poor,
  );
  const s = at(9, 0);
  const cost3 = marketPlanFor(s, 3).totalCost;
  assert(
    cost3 > 0 &&
      stockUpDays({ ...s, credits: cost3 * 2 }) === 3 &&
      stockUpDays({ ...s, credits: cost3 * 2 - 1 }) < 3,
    'A3: "more than enough money" is twice what the three days cost',
    cost3,
  );
  const first = structuredClone(DEFAULT_SAVE) as SaveData;
  first.story = { ...first.story, introDone: true };
  assert(
    isGuidedRun(first) && stockUpDays({ ...first, credits: dollars(9999) }) === 1,
    "A4: the guided first services still buy one order's food",
  );
  const r = at(9, dollars(50000));
  const plan3 = new Map(marketPlanFor(r, 3).rows.map((x) => [x.ingredientId, x.buyUnits]));
  const needs = Object.entries(marketNeeds(r).ingredients);
  assert(
    needs.length > 0 && needs.every(([id, n]) => n!.buy >= (plan3.get(id as never) ?? 0)),
    "A5: an ingredient card asks for the three-day amount too",
    needs.map(([id, n]) => [id, n!.buy, plan3.get(id as never)]),
  );
}

console.log("B. One session, then quiet days");
{
  for (const L of [6, 9, 13, 24, 40, 70]) {
    const start = toDay(at(L, dollars(50000)), 20);
    const bought = buyFood(start, 3, L);
    const st = fridgeSortOf(bought);
    const once = basketsLeft(bought, L) === 1 && !!roundFor(bought, L);
    const after = sorted(bought, L);
    const topUp = (s: SaveData) =>
      addToCrate(s, ["salmon", "tomato"], L, { salmon: 2, tomato: 2 }, foodDelivery(s));
    const quiet = [20, 21, 22].every((d) => basketsLeft(topUp(toDay(after, d)), L) === 0);
    const back = basketsLeft(topUp(toDay(after, 23)), L) === 1;
    assert(
      once && st.day === 20 && st.restUntil === 23 && basketsLeft(after, L) === 0 && quiet && back,
      `B1 L${L}: three days of food are one round; no other round that day or the next two; the next stock-up brings one`,
      { st, quiet, back },
    );
  }
  const L = 9;
  const s = toDay(at(L, dollars(50000)), 5);
  const full = buyFood(s, 3, L);
  const one = addToCrate(s, ["tomato"], L, { tomato: 1 }, foodDelivery(s));
  assert(
    fridgeSortOf(full).days === 3 && fridgeSortOf(one).days === 1,
    "B2: the Hype counts the days really bought: all three days, or one tomato",
    [fridgeSortOf(full).days, fridgeSortOf(one).days],
  );
  const joined = buyFood(one, 3, L);
  assert(
    basketsLeft(joined, L) === 1 &&
      fridgeSortOf(joined).days === 3 &&
      fridgeSortOf(joined).crate!.length > 1,
    "B3: food bought one by one on the same day is still one delivery",
  );
  const small = buyFood(toDay(at(13, dollars(50000), "basic-refrigerator"), 5), 3, 13);
  assert(
    fridgeSortOf(small).restUntil === 8 && fridgeSortOf(small).days! < 3,
    "B4: a small fridge holds less than three days: the game still rests three days (the daily top-ups go straight in), the bonus counts what fits",
    fridgeSortOf(small),
  );
  const poorSave = toDay(at(9, 0), 5);
  const poor = { ...poorSave, credits: marketPlanFor(poorSave, 1).totalCost + 5 };
  const p = buyFood(poor, 1, 9);
  assert(
    fridgeSortOf(p).restUntil === 6,
    "B5: a player who can only pay for today sorts today and again with tomorrow's food",
    fridgeSortOf(p),
  );
  const waiting = toDay(full, 6);
  const more = addToCrate(waiting, ["salmon"], L, { salmon: 1 }, foodDelivery(waiting));
  assert(
    fridgeSortOf(more).day === 5 && fridgeSortOf(more).restUntil === 8,
    "B6: a top-up while the delivery still waits joins it and does not start the days again",
    fridgeSortOf(more),
  );
}

console.log("C. The food day");
{
  let asked = 0;
  const wrong: unknown[] = [];
  for (let L = 3; L <= 91; L++) {
    const s = toDay(at(L, dollars(50000)), 14); // (14: the par audit's day too)
    if (suppliesSoldToday(s) !== null) wrong.push([L, "closed before any food came"]);
    const food = buyFood(s, 3, L);
    const sold = suppliesSoldToday(food);
    if (!sold) {
      wrong.push([L, "open on the food day"]);
      continue;
    }
    for (const [id, n] of Object.entries(marketNeeds(food).supplies))
      if (n!.when !== "soon") {
        asked++;
        if (!sold.has(id as SupplyId)) wrong.push([L, id, "needed but closed"]);
      }
    for (const r of restaurantAttention(food).rows)
      if (r.action.to === "supply" && !sold.has(r.action.id)) wrong.push([L, r.action.id, "asked"]);
    if (suppliesSoldToday(toDay(food, 15)) !== null) wrong.push([L, "still closed the next day"]);
  }
  assert(
    wrong.length === 0 && asked > 50,
    `C1: Levels 3-91: the supplies close when food comes and open the next day; everything a screen asks for now (${asked} times) is still sold`,
    wrong.slice(0, 6),
  );
  const food = buyFood(toDay(at(9, dollars(50000)), 5), 3, 9);
  const closed = (["dinner-plates", "dinner-forks", "tongs", "whisks"] as string[]).filter(
    (id) => getSupplyItem(id) && !isSoldToday(food, id),
  );
  assert(
    isFoodDay(food) && closed.length > 0 && isSoldToday(food, "tomato"),
    "C2: cutlery and kitchen tools that nobody needs today wait for tomorrow; food is never closed",
    closed,
  );
  const topUpDay = toDay(sorted(food, 9), 6);
  const topped = addToCrate(topUpDay, ["salmon"], 9, { salmon: 1 }, foodDelivery(topUpDay));
  assert(
    !isFoodDay(topped),
    "C3: a small top-up on a quiet day does not close the supplies: that is the supplies' day",
  );
  // Every Restock tile of Inventory and every "Buy" of the Cleanliness screen, with shelves from empty to half full.
  const shut: unknown[] = [];
  let tiles = 0;
  for (let L = 3; L <= 91; L += 2)
    for (const share of [0, 0.1, 0.5]) {
      const base = toDay(at(L, dollars(50000)), 14);
      const stock = Object.fromEntries(
        SUPPLY_CATALOG.map((i) => [
          i.id,
          { units: Math.floor(i.packSize * share), costBasis: 100 },
        ]).filter(([, e]) => (e as { units: number }).units > 0),
      );
      const s = {
        ...base,
        business: {
          ...base.business,
          fridgeSort: { rounds: 2, day: 14, restUntil: 17 },
          supplies: { ...base.business.supplies, stock },
        },
      } as unknown as SaveData;
      const sold = suppliesSoldToday(s)!;
      const have = s.business.supplies;
      const customers = businessCustomersToday(s).target;
      const asked: string[] = SUPPLY_CATALOG.filter(
        (i) => supplyUnits(have, i.id) > 0 && isLowSupply(have, i, customers),
      ).map((i) => i.id);
      const c = packagingOrdersCovered(have);
      if (c.orders < customers)
        asked.push(c.containers <= c.bags ? ORDER_CONTAINER_PRIORITY[0]! : ORDER_BAG_PRIORITY[0]!);
      if (isCleanlinessLive(L))
        asked.push(...CLEANING_TOOL_IDS.filter((id) => supplyUnits(have, id) === 0));
      tiles += asked.length;
      for (const id of asked) if (!sold.has(id as SupplyId)) shut.push([L, share, id]);
    }
  assert(
    shut.length === 0 && tiles > 50,
    `C4: no "Restock" or "Buy" button of Inventory or Cleanliness leads to a closed counter (${tiles} asked)`,
    shut.slice(0, 6),
  );
  const sheet = read("src/components/kc/restaurant/PreServiceCheck.tsx");
  assert(
    /foodDay=\{isFoodDay\(save\)\}/.test(
      read("src/components/kc/restaurant/ServiceCheckLayer.tsx"),
    ) &&
      /toolsSoon=\{plan\.toolsSoon\}/.test(
        read("src/components/kc/restaurant/ServiceCheckLayer.tsx"),
      ) &&
      /sold && !sold\.has\(x\.id\)/.test(sheet) &&
      sheet.includes("shopping-tool-tomorrow"),
    'C5: the first shopping list still names its tools on the food day, "Tomorrow" on those the Market does not sell (it said every tool was owned)',
  );
}

console.log("D. Stock the shelves");
{
  const L = 13;
  const food = sorted(buyFood(toDay(at(L, dollars(50000)), 5), 3, L), L);
  const urgent = buySupply(food, "mixing-bowls" as SupplyId, L);
  assert(
    shelvesWaitForTomorrow(urgent) &&
      !shelfRound(urgent, L) &&
      !flowSteps(urgent, L).some((x) => x.id === "shelves") &&
      supplyUnits(urgent.business.supplies, "mixing-bowls" as SupplyId) > 0,
    "D1: supplies needed on the food day can be used at once, and their shelf comes the next day",
  );
  const next = toDay(urgent, 6);
  assert(
    !!shelfRound(next, L) && flowSteps(next, L).some((x) => x.id === "shelves"),
    "D2: the next day the shelves are asked for",
  );
  const done = finishShelf(next, {
    stars: 3,
    score: 1,
    stocked: shelfRound(next, L)!.sets,
  }).save;
  const rest = [6, 7].map((d) => shelfRound(buySupply(toDay(done, d), "whisks" as SupplyId, L), L));
  const later = shelfRound(buySupply(toDay(done, 8), "whisks" as SupplyId, L), L);
  assert(
    rest.every((r) => r === null) && later !== null,
    "D3: one board, then no other for the three days the supplies were bought for (counted from the day they came)",
    stockroomSortOf(done),
  );
  const firstEver = {
    ...food,
    business: { ...food.business, stockroomSort: undefined },
  } as unknown as SaveData;
  assert(
    !!shelfRound(buySupply(firstEver, "mixing-bowls" as SupplyId, L), L),
    "D4: a player's very first shelf (a required first play) never waits",
  );
  const quiet = toDay(at(L, dollars(50000)), 5);
  const soon = Object.entries(marketNeeds(quiet).supplies).map(([id]) => id);
  const low = stockUpSupplies(L).filter((d) => daysOfStock(quiet, d.id) < 3);
  assert(
    low.length > 0 && low.every((d) => soon.includes(d.id)),
    "D5: on a supplies day a player with money is shown every daily supply that would not last three days",
    low.map((d) => d.id).filter((id) => !soon.includes(id)),
  );
}

console.log("E. Weeks of play");
{
  /** 30 days, food bought whenever today's is short; returns how often the player had to sort. */
  function month(L: number, credits: number, fridge: string) {
    let s = at(L, credits, fridge);
    let sorts = 0;
    let supplyDays = 0;
    let gapMin = 99;
    let lastSort = -99;
    let shelves = 0;
    let stuck = 0;
    for (let day = 10; day < 40; day++) {
      s = { ...toDay(s, day), credits };
      if (suppliesSoldToday(s) === null) {
        // the morning's counters are open: one supply is bought
        supplyDays++;
        s = buySupply(s, "whisks" as SupplyId, L);
      }
      // the hardest case for the rule: each night the whole fridge is emptied, so food is bought every single day
      if (marketPlanFor(s, 1).rows.length > 0) s = buyFood(s, stockUpDays(s), L);
      if (roundFor(s, L)) {
        sorts++;
        gapMin = Math.min(gapMin, day - lastSort);
        lastSort = day;
        s = sorted(s, L);
      }
      if (shelfRound(s, L)) {
        shelves++;
        s = finishShelf(s, { stars: 3, score: 1, stocked: shelfRound(s, L)!.sets }).save;
      }
      if (flowSteps(s, L).some((x) => x.id === "unpack" || x.id === "shelves")) stuck++;
      s = { ...s, business: { ...s.business, inventory: {} } };
    }
    return { sorts, shelves, supplyDays, gapMin, stuck };
  }
  for (const [L, fridge] of [
    [6, "basic-refrigerator"],
    [13, "basic-refrigerator"],
    [13, "commercial-refrigerator"],
    [40, "professional-refrigerator"],
  ] as const) {
    const r = month(L, dollars(20000), fridge);
    assert(
      r.sorts <= 10 &&
        r.sorts >= 9 &&
        r.gapMin >= 3 &&
        r.shelves <= 10 &&
        r.shelves >= 7 &&
        r.stuck === 0,
      `E1 L${L} ${fridge}: food bought every day of 30 days, yet ${r.sorts} fridge rounds and ${r.shelves} shelf rounds, never two within 3 days (it was one or more a day)`,
      r,
    );
  }
  const poorCost = marketPlanFor(at(9, 0), 1).totalCost;
  const p = month(9, poorCost + dollars(8), "basic-refrigerator");
  assert(
    p.stuck === 0 && p.supplyDays === 30 && p.sorts >= 10,
    "E2: a player who can only pay for one day sorts with each delivery, never gets stuck, and every morning can still buy supplies",
    p,
  );
}

console.log("F. Old saves, damaged saves, the end, wiring");
{
  const L = 13;
  const old = at(L, dollars(50000));
  assert(
    !isFoodDay(old) && suppliesSoldToday(old) === null && basketsLeft(buyFood(old, 3, L), L) === 1,
    "F1: a save from before this rule: nothing is closed, and the next food is a delivery",
  );
  assert(
    !isResting({ restUntil: 900 }, 5) && isResting({ restUntil: 7 }, 5) && !isResting({}, 5),
    "F2: a rest date far in the future (a damaged save) never silences the game",
  );
  const all = {
    ...old,
    levelProgress: {
      ...old.levelProgress,
      ...at(LEVELS.length, 0).levelProgress,
      completedLevelIds: LEVELS.map((l) => l.id),
    },
    business: {
      ...old.business,
      fridgeSort: { rounds: 2, day: playDayOf(old), restUntil: playDayOf(old) + 3 },
    },
  } as unknown as SaveData;
  assert(
    foodDelivery(all) === undefined &&
      supplyDelivery(all) === undefined &&
      !isFoodDay(all) &&
      !shelvesWaitForTomorrow(all) &&
      suppliesSoldToday(all) === null,
    "F3: after the last level, where the days stand still, nothing waits for a tomorrow that never comes",
  );
  const rich = at(L, dollars(50000));
  const before = JSON.stringify([rich.credits, rich.economyLedger, rich.business.inventory]);
  const crate = addToCrate(rich, ["tomato"], L, { tomato: 1 }, foodDelivery(rich));
  assert(
    JSON.stringify([crate.credits, crate.economyLedger, crate.business.inventory]) === before,
    "F4: no money, ledger or stock is touched by these rules",
  );
  const app = read("src/App.tsx");
  assert(
    (app.match(/foodDelivery\(/g) ?? []).length === 2 &&
      /supplyDelivery\(booked\)/.test(app) &&
      /isSoldToday\(current, supplyId/.test(app),
    "F5: App uses them for the Market's food, the night deliveries and the supplies, and refuses a closed counter",
  );
  const market = read("src/components/kc/MarketSupplies.tsx");
  const plan = read("src/components/kc/MarketPlanPanel.tsx");
  const check = read("src/components/kc/restaurant/ServiceCheckLayer.tsx");
  assert(
    /suppliesSoldToday\(/.test(market) &&
      /supply-tomorrow/.test(market) &&
      /stockUp \? null/.test(plan) &&
      /stockUp \? null : dayStockFor/.test(check) &&
      stocksUp(rich) &&
      STOCK_UP_DAYS === 3,
    "F6: the Market shows Tomorrow on closed supplies, and a player with money sees only the three-day list, on the Market and from the Pre-Service Check",
  );
}

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
