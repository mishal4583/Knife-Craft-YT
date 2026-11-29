/**
 * DAILY SUPPLIES AND WEAR (bug report 2026-11-29: "the tissues, toilet paper, parcel, culinary, dish wash and other things used daily in a restaurant
 * should be restocked within every 3 days, and let players buy stock for at least 3 days, so there are many things to sort"; "let the players buy
 * plates, glasses, cutlery and culinary items, as some of it breaks, scratches or gets old as the levels progress").
 *
 * From the dining room (Level 12), every business day that closes uses up part of the daily supplies:
 *  - ONE PACK LASTS THREE DAYS. A day takes a third of a pack (whole pieces: 4 rolls of 12, or 1 + 1 + 2 bottles of 4), so the smallest purchase
 *    the Market sells (one pack) is three days of stock, and everything has to be bought again within three days;
 *  - the ESSENTIALS (what guests and the team use every day) must not be empty: with none left, the Pre-Service Check asks for them (its usual
 *    way out stays: an ad or supplier credit, so no one is ever stuck);
 *  - the rest (soaps in sealed bottles, wraps and liners, takeaway packing) runs down the same way and is asked for by the checks that already
 *    ask for it.
 *
 * And things WEAR OUT: each night some plates, glasses and cutlery are chipped, cracked or bent and leave the stock, and now and then a pan or a
 * tool is too old to use; more as the levels pass. It is seeded by the restaurant's day number (the same for every player, no dice at runtime).
 *
 * No money moves here and no ledger entry is written: buying again in the Market is what costs. Pure rules; the day-end (restaurantDay.closeDay)
 * applies them, and Closing Time shows them first from the same functions.
 */
import type { SaveData } from "../SaveManager";
import { DINE_IN_FROM_LEVEL } from "../config/earlyLevels";
import { getSupplyItem, type SupplyId } from "../business/businessSupplies";
import { supplyUnits, takeOne } from "../business/BusinessSuppliesManager";
import { makeSeededRand } from "../business/businessDeterministicRandom";
import { remapCampaignThreshold } from "../levels/campaignSelection";
import { restaurantSystem } from "./restaurantProgression";

/** How many business days one pack lasts. */
export const DAILY_STOCK_DAYS = 3;
export const DAILY_FROM_LEVEL = DINE_IN_FROM_LEVEL;

/** The takeaway window's own level (packing is only used from then). */
const parcelFrom = () => restaurantSystem("takeaway").firstLevel;

export type DailySupply = {
  id: SupplyId;
  /** Out of it, the restaurant does not open until it is restocked. */
  essential: boolean;
  fromLevel: () => number;
};

const dining = () => DAILY_FROM_LEVEL;
const essential = (id: SupplyId): DailySupply => ({ id, essential: true, fromLevel: dining });
const stock = (id: SupplyId, fromLevel: () => number = dining): DailySupply => ({
  id,
  essential: false,
  fromLevel,
});

export const DAILY_SUPPLIES: readonly DailySupply[] = [
  essential("paper-napkins"),
  essential("tissues"),
  essential("toilet-paper"),
  essential("paper-towels"),
  essential("hand-soap"),
  essential("sponges-cloths"),
  essential("disinfectant"),
  essential("floor-cleaner"),
  essential("bin-liners"),
  stock("dish-soap"),
  stock("cleaning-liquid"),
  stock("deli-sheets"),
  stock("food-wrap"),
  stock("microwave-containers", parcelFrom),
  stock("foil-containers", parcelFrom),
  stock("thali-containers", parcelFrom),
  stock("kraft-boxes", parcelFrom),
  stock("burger-boxes", parcelFrom),
  stock("paper-bags", parcelFrom),
  stock("carry-bags", parcelFrom),
  stock("cutlery-packs", parcelFrom),
  stock("wet-wipes", parcelFrom),
  stock("tamper-labels", () => remapCampaignThreshold(91)),
  stock("toothpicks", () => remapCampaignThreshold(101)),
];

const BY_ID = new Map(DAILY_SUPPLIES.map((d) => [d.id, d]));

export const dailySupplyOf = (id: SupplyId): DailySupply | undefined => BY_ID.get(id);

/** True when `id` is used up day by day at this level. */
export function isDailyAt(id: SupplyId, levelNumber: number): boolean {
  const d = BY_ID.get(id);
  return !!d && levelNumber >= Math.max(DAILY_FROM_LEVEL, d.fromLevel());
}

/** What business day `day` uses of a supply: a third of a pack, in whole pieces, so three days in a row use exactly one pack. */
export function dailyUnitsFor(id: SupplyId, day: number): number {
  const pack = getSupplyItem(id)?.packSize ?? 0;
  const k = (((Math.floor(day) - 1) % DAILY_STOCK_DAYS) + DAILY_STOCK_DAYS) % DAILY_STOCK_DAYS;
  return (
    Math.floor((pack * (k + 1)) / DAILY_STOCK_DAYS) - Math.floor((pack * k) / DAILY_STOCK_DAYS)
  );
}

/** How many more days the stock on the shelf lasts (0 = none left), as the Market shows it. */
export function daysOfStock(save: SaveData, id: SupplyId): number {
  const pack = getSupplyItem(id)?.packSize ?? 0;
  if (pack <= 0) return 0;
  return Math.ceil((supplyUnits(save.business.supplies, id) * DAILY_STOCK_DAYS) / pack);
}

/** Nothing left at all: no piece in stock and nothing in an opened bottle or pack. */
export function isOutOf(save: SaveData, id: SupplyId): boolean {
  const opened = Number(save.business.cleanliness?.open?.[id] ?? 0);
  return supplyUnits(save.business.supplies, id) <= 0 && !(opened > 0);
}

/** The essentials that have run out at this level (what the Pre-Service Check asks for). */
export function essentialsOut(save: SaveData, levelNumber: number): SupplyId[] {
  return DAILY_SUPPLIES.filter(
    (d) => d.essential && isDailyAt(d.id, levelNumber) && isOutOf(save, d.id),
  ).map((d) => d.id);
}

export type DailyUse = { id: SupplyId; name: string; used: number; left: number };

/** What tonight uses up: only what is in stock (nothing is ever owed). */
export function dailyUseTonight(save: SaveData, levelNumber: number, day: number): DailyUse[] {
  const out: DailyUse[] = [];
  for (const d of DAILY_SUPPLIES) {
    if (!isDailyAt(d.id, levelNumber)) continue;
    const have = supplyUnits(save.business.supplies, d.id);
    const used = Math.min(have, dailyUnitsFor(d.id, day));
    if (used > 0) out.push({ id: d.id, name: getSupplyItem(d.id)!.name, used, left: have - used });
  }
  return out;
}

// ── Wear ────────────────────────────────────────────────────────────────

/** Why a piece of each kind is thrown away. */
const WEAR_WORDS: Record<string, readonly [string, string]> = {
  Crockery: ["chipped", "cracked"],
  "Glassware & hollowware": ["chipped", "cracked"],
  Cutlery: ["bent", "scratched"],
  Cookware: ["scratched", "warped"],
  "Prep utensils": ["bent", "worn out"],
  "Bakeware & storage": ["scratched", "cracked"],
  "Measuring & safety": ["worn out", "broken"],
  "Table accessories": ["scratched", "chipped"],
  Tools: ["worn out", "snapped"],
};
const TABLEWARE = ["Crockery", "Glassware & hollowware", "Cutlery"];

/** Plates, glasses and cutlery thrown away each night: 1, then 2, then 3 as the restaurant gets busier. */
export const tablewareWornPerDay = (levelNumber: number): number =>
  levelNumber < DAILY_FROM_LEVEL ? 0 : levelNumber < 31 ? 1 : levelNumber < 61 ? 2 : 3;

/** The chance that tonight one pan, utensil or tool is too old: 30 % at Level 12, rising to 80 % at Level 91. */
export function kitchenWearChance(levelNumber: number): number {
  if (levelNumber < DAILY_FROM_LEVEL) return 0;
  const t = Math.min(1, (levelNumber - DAILY_FROM_LEVEL) / (91 - DAILY_FROM_LEVEL));
  return Math.round((0.3 + 0.5 * t) * 100) / 100;
}

export type WornPiece = { id: SupplyId; name: string; n: number; why: string };

/** What wears out tonight, from what the restaurant owns (seeded by the day number). */
export function wearTonight(save: SaveData, levelNumber: number, day: number): WornPiece[] {
  if (levelNumber < DAILY_FROM_LEVEL) return [];
  const rand = makeSeededRand(Math.floor(day) * 99_991 + 7);
  const owned = Object.keys(save.business.supplies.stock)
    .map((key) => getSupplyItem(key))
    .filter((item) => !!item && !BY_ID.has(item.id) && !!WEAR_WORDS[item.group])
    .map((item) => ({ item: item!, units: supplyUnits(save.business.supplies, item!.id) }))
    .filter((o) => o.units > 0)
    .sort((a, b) => a.item.id.localeCompare(b.item.id));
  const taken = new Map<SupplyId, number>();
  const take = (id: SupplyId) => taken.set(id, (taken.get(id) ?? 0) + 1);

  // Tableware: each piece in the cupboard is as likely as any other.
  for (let k = 0; k < tablewareWornPerDay(levelNumber); k++) {
    const pool = owned.filter((o) => TABLEWARE.includes(o.item.group));
    const total = pool.reduce((n, o) => n + o.units - (taken.get(o.item.id) ?? 0), 0);
    if (total <= 0) break;
    let at = Math.floor(rand() * total);
    for (const o of pool) {
      at -= o.units - (taken.get(o.item.id) ?? 0);
      if (at < 0) {
        take(o.item.id);
        break;
      }
    }
  }
  // The kitchen: one line now and then, each line as likely as any other.
  const kit = owned.filter((o) => !TABLEWARE.includes(o.item.group));
  if (kit.length > 0 && rand() < kitchenWearChance(levelNumber))
    take(kit[Math.floor(rand() * kit.length)]!.item.id);

  return [...taken].map(([id, n]) => {
    const item = getSupplyItem(id)!;
    const words = WEAR_WORDS[item.group]!;
    return { id, name: item.name, n, why: words[rand() < 0.5 ? 0 : 1] };
  });
}

/**
 * The night's use and wear taken off the shelves. `planFrom` is the save the night is read from (what Closing Time showed); `save` is the one the
 * day-end has been working on. Consumables count in their section's "used" totals; worn pieces simply leave the stock (as broken ones do).
 */
export function applyNightlySupplies(
  save: SaveData,
  planFrom: SaveData,
  levelNumber: number,
  day: number,
): SaveData {
  const used = dailyUseTonight(planFrom, levelNumber, day);
  const worn = wearTonight(planFrom, levelNumber, day);
  if (used.length === 0 && worn.length === 0) return save;
  let supplies = save.business.supplies;
  for (const line of used) {
    const section = getSupplyItem(line.id)!.section;
    for (let i = 0; i < line.used; i++) {
      const took = takeOne(supplies.stock, line.id);
      if (!took) break;
      const totals = supplies.lifetime[section];
      supplies = {
        stock: took.stock,
        lifetime: {
          ...supplies.lifetime,
          [section]: {
            ...totals,
            unitsUsed: totals.unitsUsed + 1,
            usedCost: totals.usedCost + took.cost,
          },
        },
      };
    }
  }
  for (const piece of worn)
    for (let i = 0; i < piece.n; i++) {
      const took = takeOne(supplies.stock, piece.id);
      if (!took) break;
      supplies = { ...supplies, stock: took.stock };
    }
  // A worn piece that was waiting in the sink is not waiting any more.
  const state = save.business.restaurantSupplies;
  let dirty = state?.dirty;
  if (state && dirty)
    for (const piece of worn) {
      const left = supplyUnits(supplies, piece.id);
      if ((dirty[piece.id] ?? 0) > left) dirty = { ...dirty, [piece.id]: left };
    }
  return {
    ...save,
    business: {
      ...save.business,
      supplies,
      ...(state && dirty !== state.dirty
        ? { restaurantSupplies: { ...state, dirty: dirty! } }
        : {}),
    },
  };
}
