/**
 * DAILY SUPPLIES AND WEAR QA (bug report 2026-11-29: daily-use things are restocked within 3 days, the smallest purchase covers 3 days, there is
 * plenty to sort, and plates, glasses, cutlery and kitchen things break or get old as the levels pass). restaurant/dailySupplies.ts, with the real
 * functions.
 *
 *  A. The rule: one pack (the smallest purchase) is exactly three days, from any day; nothing before the dining room; takeaway packing from the
 *     takeaway window.
 *  B. The day-end: three closings use up one pack; no money, no ledger; Closing Time showed what happened.
 *  C. The opening: an essential that has run out blocks; one pack makes it ready; with no money the ad still covers it (nobody is stuck); running
 *     low is asked for in the Market first.
 *  D. Wear: seeded by the day, more as the levels pass, only what is owned, never below zero, nothing left in the sink that no longer exists.
 *  E. Restocking fills the stockroom crate: enough for a full six-row board.
 *  F. No randomness, no wallet and no ledger in the rule file.
 *
 * Run: npx tsx scripts/daily-supplies-qa.mts
 */
const memoryStore = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => memoryStore.get(k) ?? null,
  setItem: (k: string, v: string) => void memoryStore.set(k, v),
  removeItem: (k: string) => void memoryStore.delete(k),
  clear: () => memoryStore.clear(),
  key: () => null,
  length: 0,
} as Storage;

import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  DAILY_STOCK_DAYS,
  DAILY_SUPPLIES,
  applyNightlySupplies,
  dailyUnitsFor,
  dailyUseTonight,
  daysOfStock,
  essentialsOut,
  isDailyAt,
  kitchenWearChance,
  tablewareWornPerDay,
  wearTonight,
} from "../src/game/restaurant/dailySupplies.ts";
import {
  getSupplyItem,
  supplyPackPrice,
  type SupplyId,
} from "../src/game/business/businessSupplies.ts";
import { purchaseSupply } from "../src/game/business/BusinessSuppliesManager.ts";
import { serviceSuppliesCheck } from "../src/game/restaurant/serviceSupplies.ts";
import {
  closeDay,
  closingPreview,
  recordService,
  restaurantDayOf,
} from "../src/game/restaurant/restaurantDay.ts";
import {
  servicesForDayAt,
  restaurantSystem,
} from "../src/game/restaurant/restaurantProgression.ts";
import { coverWithAd } from "../src/game/restaurant/serviceCover.ts";
import { marketNeeds } from "../src/game/restaurant/marketNeeds.ts";
import { addToSupplyCrate, setsWaiting, roundFor } from "../src/game/business/stockroomSort.ts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  if (cond) console.log(`  ok  ${msg}`);
  else {
    failures++;
    console.log(`  FAIL ${msg}`, detail === undefined ? "" : JSON.stringify(detail));
  }
}

function saveAt(n: number, credits = 500_000): SaveData {
  return {
    ...structuredClone(DEFAULT_SAVE),
    credits,
    levelProgress: {
      ...structuredClone(DEFAULT_SAVE.levelProgress),
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    },
  };
}
function stocked(save: SaveData, lines: Partial<Record<SupplyId, number>>): SaveData {
  const stock = { ...save.business.supplies.stock };
  for (const [id, units] of Object.entries(lines))
    stock[id as SupplyId] = { units: units!, costBasis: units! * 10 };
  return {
    ...save,
    business: { ...save.business, supplies: { ...save.business.supplies, stock } },
  };
}
const units = (s: SaveData, id: SupplyId) => s.business.supplies.stock[id]?.units ?? 0;
const ESSENTIAL = DAILY_SUPPLIES.filter((d) => d.essential).map((d) => d.id);
const onePack = (ids: readonly SupplyId[]) =>
  Object.fromEntries(ids.map((id) => [id, getSupplyItem(id)!.packSize])) as Partial<
    Record<SupplyId, number>
  >;
/** One whole day at `level`: its services, then the close. */
const playDay = (s: SaveData, level: number) => {
  let next = s;
  for (let i = 0; i < servicesForDayAt(level).length; i++) next = recordService(next, level);
  return closeDay(next, level);
};

console.log("A. The rule");
{
  assert(
    DAILY_SUPPLIES.every((d) => !!getSupplyItem(d.id)) &&
      new Set(DAILY_SUPPLIES.map((d) => d.id)).size === DAILY_SUPPLIES.length &&
      [
        "paper-napkins",
        "tissues",
        "toilet-paper",
        "paper-towels",
        "hand-soap",
        "sponges-cloths",
        "disinfectant",
        "floor-cleaner",
        "bin-liners",
      ].every((id) => ESSENTIAL.includes(id as SupplyId)),
    "A1: napkins, tissues, toilet paper, towels, hand soap, sponges, cleaners and bin liners are daily essentials (every line a real Market item)",
  );
  const wrong: string[] = [];
  for (const d of DAILY_SUPPLIES)
    for (let start = 1; start <= 7; start++) {
      const used = [0, 1, 2].reduce((n, k) => n + dailyUnitsFor(d.id, start + k), 0);
      if (used !== getSupplyItem(d.id)!.packSize) wrong.push(`${d.id}@${start}:${used}`);
    }
  assert(
    DAILY_STOCK_DAYS === 3 && wrong.length === 0,
    "A2: any three days in a row use exactly one pack of every daily supply, so the smallest purchase is three days",
    wrong.slice(0, 5),
  );
  const parcel = restaurantSystem("takeaway").firstLevel;
  assert(
    DAILY_SUPPLIES.every((d) => !isDailyAt(d.id, 11)) &&
      ESSENTIAL.every((id) => isDailyAt(id, 12)) &&
      !isDailyAt("burger-boxes", parcel - 1) &&
      isDailyAt("burger-boxes", parcel) &&
      !isDailyAt("dinner-plates", 91),
    `A3: nothing is used up before the dining room (Level 12); takeaway packing from the takeaway window (Level ${parcel}); plates are not a daily supply`,
  );
}

console.log("B. The day-end");
{
  const start = stocked(saveAt(20), onePack([...ESSENTIAL, "dish-soap", "cleaning-liquid"]));
  let s = start;
  let shown = true;
  const left: number[] = [];
  for (let k = 0; k < 3; k++) {
    let due = s;
    for (let i = 0; i < servicesForDayAt(20).length; i++) due = recordService(due, 20);
    const preview = closingPreview(due, 20);
    const after = closeDay(due, 20);
    // every supply, closing's own tissues and wipe-down bottle included (fixed 2026-11-29: "left" ignored what closing itself uses)
    for (const u of preview.used) if (units(after, u.id) !== u.left) shown = false;
    left.push(units(after, "toilet-paper"));
    s = after;
  }
  assert(
    left.join() === "8,4,0" && restaurantDayOf(s).day === restaurantDayOf(start).day + 3,
    "B1: a pack of 12 toilet rolls is 8, 4, then none after three closings",
    left,
  );
  assert(
    ESSENTIAL.every((id) => units(s, id) === 0) && shown,
    "B2: after three days one pack of every essential is used up, exactly as Closing Time said each night",
    ESSENTIAL.map((id) => [id, units(s, id)]),
  );
  assert(
    s.credits === start.credits && s.economyLedger.length === start.economyLedger.length,
    "B3: using supplies up moves no money and writes no ledger entry",
  );
  const before = stocked(saveAt(11), onePack(ESSENTIAL));
  const night = playDay(before, 11);
  assert(
    ESSENTIAL.every((id) => units(night, id) === units(before, id)),
    "B4: before the dining room a day-end uses none of them",
  );
}

console.log("C. The opening");
{
  const bare = saveAt(20);
  const check = serviceSuppliesCheck(bare, 20, ["dine-in"]);
  const blocking = check.applies ? check.rows.filter((r) => r.blocking).map((r) => r.id) : [];
  assert(
    ESSENTIAL.every((id) => blocking.includes(id)) &&
      essentialsOut(bare, 20).length === ESSENTIAL.length &&
      new Set(blocking).size === blocking.length,
    "C1: with the shelves bare every essential blocks, once each",
    blocking,
  );
  let bought = bare;
  for (const id of ESSENTIAL) {
    const r = purchaseSupply(bought, id, 1);
    if (r.ok) bought = r.save;
  }
  const after = serviceSuppliesCheck(bought, 20, ["dine-in"]);
  assert(
    essentialsOut(bought, 20).length === 0 &&
      after.applies &&
      after.rows.every((r) => !r.blocking || !ESSENTIAL.includes(r.id) || r.missing === 0),
    "C2: one pack of each (the smallest purchase) and no essential blocks",
  );
  const poor = saveAt(20, 100);
  const plan = {
    levelNumber: 20,
    check: { applies: false } as const,
    supplies: serviceSuppliesCheck(poor, 20, ["dine-in"]),
  };
  const lent = coverWithAd(poor, plan, "supplies");
  assert(
    !!lent && essentialsOut(lent, 20).length === 0 && lent.credits === 100,
    "C3: with no money for them the ad still covers what blocks, at no cost: nobody is ever stuck",
  );
  const opened = stocked(saveAt(20), { ...onePack(ESSENTIAL), "toilet-paper": 0 });
  opened.business.cleanliness = {
    ...(opened.business.cleanliness as object),
    open: { disinfectant: 5 },
  } as SaveData["business"]["cleanliness"];
  const lastBottle = stocked(opened, { disinfectant: 0 });
  assert(
    essentialsOut(lastBottle, 20).join() === "toilet-paper",
    "C4: what is left in an opened bottle still counts: only the toilet paper is out",
    essentialsOut(lastBottle, 20),
  );
  const lastDay = stocked(saveAt(20), { ...onePack(ESSENTIAL), "toilet-paper": 4 });
  const needs = marketNeeds(lastDay);
  assert(
    daysOfStock(lastDay, "toilet-paper") === 1 &&
      daysOfStock(saveAt(20), "toilet-paper") === 0 &&
      needs.supplies["toilet-paper"]?.when === "tonight" &&
      needs.supplies["toilet-paper"].buy === 1 &&
      !needs.supplies["bin-liners"],
    "C5: on the last day's stock the Market asks for one pack tonight, before it runs out; a full shelf is not asked for",
    needs.supplies["toilet-paper"],
  );
}

console.log("D. Wear");
{
  const owned = stocked(saveAt(40), {
    "dinner-plates": 24,
    "dinner-forks": 24,
    "water-glasses": 24,
    whisks: 1,
    "stock-pot": 1,
    "frying-pans": 2,
    brooms: 1,
    "toilet-paper": 12,
  });
  assert(
    wearTonight(owned, 11, 5).length === 0 &&
      [11, 12, 30, 31, 60, 61, 91].map(tablewareWornPerDay).join() === "0,1,1,2,2,3,3" &&
      kitchenWearChance(12) === 0.3 &&
      kitchenWearChance(91) === 0.8,
    "D1: nothing wears before the dining room; then 1, 2 and 3 pieces of tableware a night, and kitchen wear from 30 % to 80 %",
  );
  const days = Array.from({ length: 200 }, (_, i) => i + 1);
  assert(
    days.every(
      (d) =>
        JSON.stringify(wearTonight(owned, 40, d)) === JSON.stringify(wearTonight(owned, 40, d)),
    ) && new Set(days.map((d) => JSON.stringify(wearTonight(owned, 40, d)))).size > 20,
    "D2: the same day always wears the same pieces; different days differ",
  );
  const tableware = ["dinner-plates", "dinner-forks", "water-glasses"];
  const kitNights = (level: number) =>
    days.filter((d) => wearTonight(owned, level, d).some((w) => !tableware.includes(w.id))).length;
  assert(
    days.every((d) => {
      const w = wearTonight(owned, 40, d);
      return (
        w.every((x) => units(owned, x.id) >= x.n && x.why.length > 0 && x.id !== "toilet-paper") &&
        w.filter((x) => tableware.includes(x.id)).reduce((n, x) => n + x.n, 0) === 2
      );
    }),
    "D3: only owned pieces wear (never a daily supply), each with its reason; two pieces of tableware a night at Level 40",
  );
  assert(
    kitNights(12) > 30 && kitNights(91) > kitNights(12) + 50 && kitNights(91) < 200,
    `D4: pans and tools get old now and then, more as the levels pass (${kitNights(12)} nights in 200 at Level 12, ${kitNights(91)} at Level 91)`,
  );
  const one = stocked(saveAt(40), { "dinner-plates": 1, whisks: 1 });
  one.business.restaurantSupplies = {
    ...(one.business.restaurantSupplies as object),
    dirty: { "dinner-plates": 1 },
  } as SaveData["business"]["restaurantSupplies"];
  let s = one;
  for (let d = 1; d <= 60; d++) s = applyNightlySupplies(s, s, 91, d);
  assert(
    Object.values(s.business.supplies.stock).every((v) => (v?.units ?? 0) >= 0) &&
      units(s, "dinner-plates") === 0 &&
      (s.business.restaurantSupplies?.dirty?.["dinner-plates"] ?? 0) === 0 &&
      s.credits === one.credits,
    "D5: stock never goes below zero, and a worn plate no longer waits in the sink",
  );
  let due = owned;
  for (let i = 0; i < servicesForDayAt(40).length; i++) due = recordService(due, 40);
  const preview = closingPreview(due, 40);
  const after = closeDay(due, 40);
  assert(
    preview.worn.length > 0 &&
      preview.worn.every((w) => units(after, w.id) === units(due, w.id) - w.n),
    "D6: what Closing Time lists as worn out is exactly what leaves the shelves",
    preview.worn,
  );
}

console.log("E. Sorting");
{
  let s = saveAt(20);
  const lines = ESSENTIAL.map((id) => ({ id, packs: 1 }));
  s = addToSupplyCrate(s, lines, 20);
  const round = roundFor(s, 20);
  assert(
    setsWaiting(s) === ESSENTIAL.length && ESSENTIAL.length >= 9 && !!round,
    `E1: one restock of the essentials puts ${ESSENTIAL.length} sets on the crate, a full six-row board`,
    setsWaiting(s),
  );
  const cost = ESSENTIAL.reduce((n, id) => n + supplyPackPrice(getSupplyItem(id)!), 0);
  console.log(
    `      (three days of every essential: $${(cost / 100).toFixed(2)} at the Market's price)`,
  );
}

console.log("F. Rules of the file");
{
  const src = fs.readFileSync("src/game/restaurant/dailySupplies.ts", "utf8");
  assert(
    !/Math\.random|Date\.now|new Date|credits|appendLedgerEntry|debitWallet|economyLedger/.test(
      src,
    ),
    "F1: no uncontrolled randomness, no clock, no wallet and no ledger",
  );
  assert(
    dailyUseTonight(saveAt(20), 20, 3).length === 0,
    "F2: an empty shelf uses nothing (nothing is ever owed)",
  );
}

console.log(
  failures === 0 ? "DAILY SUPPLIES QA: ALL PASS" : `DAILY SUPPLIES QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
