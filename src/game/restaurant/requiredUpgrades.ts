/**
 * REQUIRED UPGRADES (developer 2026-12-08: "it is still not mandatory to purchase machines second floor and also it is not mandatory upgrade kitchen
 * levels ... it should be mandatory"). Plan: docs/planning/REQUIRED-UPGRADES-PLAN-2026-12-08.md.
 *
 *  - One fixed schedule: before the first play of `level`, the item must be owned. The Pre-Service Check shows it and START waits.
 *  - Never a dead end (there is no repeatable income in the campaign): a wallet short of the price, or of the price and today's shopping, may build
 *    NOW and pay from the next earnings (supplierCredit.ts: no money moves, no ledger entry). No ad is ever needed.
 *  - One required purchase a service (`business.expansion.paidLevel`), so a save far behind catches up one at a time.
 *  - A franchise branch resets the machines; they are never asked for again.
 *
 * Only the restaurant build asks (`isRestaurantSave`). The purchases themselves are the Kitchen Upgrades' and the Second Floor's own. Pure.
 */
import type { SaveData } from "../SaveManager";
import { findKitchenUpgrade } from "../kitchen/kitchenUpgradeDefinitions";
import { purchaseKitchenUpgrade } from "../kitchen/KitchenUpgradeManager";
import { SHORT } from "./floorGoal";
import { takeOnCredit } from "./supplierCredit";
import { isRestaurantSave, kitchenTierBenefit, kitchenTierPrice } from "./restaurantInvestments";
import {
  buyStation,
  hireFloorStaff,
  machinePrice,
  secondFloorOf,
  staffPrice,
  stationDef,
  type StationId,
} from "./secondFloor";

export type RequiredUpgrade =
  | { kind: "kitchen"; id: string; level: number }
  | { kind: "machine"; id: StationId; level: number }
  /** A Floor Server: `count` is how many the floor must have hired (the first two machines are self-serve; each server runs two more). */
  | { kind: "server"; id: "server-1" | "server-2"; level: number; count: 1 | 2 };

/** In the order they are asked for. `level` is the first service that cannot start without the item. */
export const REQUIRED_UPGRADES: readonly RequiredUpgrade[] = [
  { kind: "kitchen", id: "growing-kitchen", level: 11 },
  { kind: "machine", id: "coffee", level: 12 },
  { kind: "machine", id: "drinks", level: 14 },
  { kind: "machine", id: "pizza", level: 17 },
  // RULE CHANGE (developer 2026-12-18, "the game asks to purchase machines way before ... but it is not asking to hire staffs required"): the third
  // machine (Pizza) is the first that is not self-serve, so a Floor Server is required the service after it, and the second server after the fifth
  // machine (Ice Cream, L25). One required purchase a service, so each comes the service AFTER its machine.
  { kind: "server", id: "server-1", level: 18, count: 1 },
  { kind: "kitchen", id: "established-kitchen", level: 20 },
  { kind: "machine", id: "burger", level: 22 },
  { kind: "machine", id: "iceCream", level: 25 },
  { kind: "server", id: "server-2", level: 26, count: 2 },
  { kind: "machine", id: "hotFood", level: 29 },
  { kind: "kitchen", id: "neighborhood-cafe", level: 36 },
  { kind: "kitchen", id: "flourishing-cafe", level: 52 },
  { kind: "kitchen", id: "grand-kitchen", level: 70 },
];

/** The check says what is coming this many services ahead. */
export const REQUIRED_NOTICE_SERVICES = 3;

export function ownsUpgrade(save: SaveData, u: RequiredUpgrade): boolean {
  if (u.kind === "kitchen") return save.ownedKitchenUpgradeIds.includes(u.id);
  const floor = secondFloorOf(save);
  if (u.kind === "server") return (floor.branch ?? 0) > 0 || (floor.servers ?? 0) >= u.count;
  return (floor.branch ?? 0) > 0 || !!floor.stations[u.id];
}

export function upgradeName(u: RequiredUpgrade): string {
  if (u.kind === "server") return "Floor Server";
  return u.kind === "kitchen" ? (findKitchenUpgrade(u.id)?.name ?? u.id) : `${SHORT[u.id]} machine`;
}

export function upgradePrice(save: SaveData, u: RequiredUpgrade): number {
  if (u.kind === "server") {
    const floor = secondFloorOf(save);
    return staffPrice("server", floor.servers ?? 0, floor.branch);
  }
  if (u.kind === "machine") return machinePrice(stationDef(u.id), secondFloorOf(save).branch);
  const def = findKitchenUpgrade(u.id);
  return def ? kitchenTierPrice(def, save) : 0;
}

/** The one line that says what the item gives. */
export function upgradeGives(u: RequiredUpgrade): string {
  if (u.kind === "server") return "Runs the pickup counter for 2 more machines, for good";
  if (u.kind === "machine") return "Earns money upstairs while you cook";
  return kitchenTierBenefit(u.id) ?? "A bigger, better kitchen";
}

/** The last service that already had its one required purchase (kitchen or machine). Read by requiredTools.ts too: one required purchase a service. */
export const paidLevelOf = (save: SaveData): number => {
  const n = save.business.expansion?.paidLevel;
  return typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
};

export type UpgradeNeed = {
  upgrade: RequiredUpgrade;
  name: string;
  price: number;
  gives: string;
  /** The wallet covers the price. */
  canPay: boolean;
  shortBy: number;
  /** "Pay from your next earnings" is on offer: the wallet cannot take the price AND today's shopping. */
  onCredit: boolean;
  /** What today's missing food, supplies and tools cost (what `onCredit` counted). */
  todayCost: number;
};

/**
 * What the service at `level` cannot start without, or null. `todayCost` is what today's missing food, supplies and tools cost: a player must not be
 * left unable to cook by the purchase.
 */
export function upgradeNeedFor(save: SaveData, level: number, todayCost = 0): UpgradeNeed | null {
  if (!isRestaurantSave(save) || paidLevelOf(save) >= level) return null;
  const upgrade = REQUIRED_UPGRADES.find((u) => u.level <= level && !ownsUpgrade(save, u));
  if (!upgrade) return null;
  const price = upgradePrice(save, upgrade);
  return {
    upgrade,
    name: upgradeName(upgrade),
    price,
    gives: upgradeGives(upgrade),
    canPay: save.credits >= price,
    shortBy: Math.max(0, price - save.credits),
    onCredit: save.credits < price + Math.max(0, todayCost),
    todayCost: Math.max(0, todayCost),
  };
}

export type UpgradeSoon = { name: string; price: number; inServices: number };

/** The next required item and how many services are left before it is needed (null when it is due now, far off, or everything is bought). */
export function upgradeSoonFor(save: SaveData, level: number): UpgradeSoon | null {
  if (!isRestaurantSave(save)) return null;
  const u = REQUIRED_UPGRADES.find((x) => !ownsUpgrade(save, x));
  if (!u) return null;
  const inServices = u.level - level;
  if (inServices <= 0 || inServices > REQUIRED_NOTICE_SERVICES) return null;
  return { name: upgradeName(u), price: upgradePrice(save, u), inServices };
}

/** Services left before this item is needed (0 = needed now); null when it is owned or not on the schedule. */
export function requiredIn(
  save: SaveData,
  kind: RequiredUpgrade["kind"],
  id: string,
  level: number,
): number | null {
  if (!isRestaurantSave(save)) return null;
  const u = REQUIRED_UPGRADES.find((x) => x.kind === kind && x.id === id);
  if (!u || ownsUpgrade(save, u)) return null;
  return Math.max(0, u.level - level);
}

/** "Needed now" / "Needed in 1 service" / "Needed in 4 services". */
export const neededText = (inServices: number): string =>
  inServices <= 0 ? "Needed now" : `Needed in ${inServices} service${inServices === 1 ? "" : "s"}`;

/**
 * A kitchen or machine bought on its OWN screen counts as the service's one required purchase when it is the very item the service at `level` was
 * asking for. Without this a save that is far behind, which buys it upstairs instead of on the check, is asked for the next one at once.
 */
export function withRequiredCounted(before: SaveData, after: SaveData, level: number): SaveData {
  const need = upgradeNeedFor(before, level);
  if (!need || !ownsUpgrade(after, need.upgrade)) return after;
  return { ...after, business: { ...after.business, expansion: { paidLevel: level } } };
}

export type RequiredBuyResult =
  | {
      ok: true;
      save: SaveData;
      need: UpgradeNeed;
      /** A kitchen paid from the wallet: App records its one "kitchen-investment-purchase" entry (the one site that does). 0 otherwise. */
      kitchenPaid: number;
    }
  | { ok: false; reason: "noNeed" | "insufficientFunds" | "failed" };

/**
 * Buys the item the service at `level` needs, in ONE new save (or nothing changes), through the Kitchen Upgrades' / the Second Floor's own
 * purchase. Paid: the wallet is debited (a machine writes its entry itself; a kitchen's is written by App from `kitchenPaid`). On credit: the item
 * now, the price owed, no money and no entry. `reached` is the player's level for the stores' own locks; `now` the clock for the floor.
 */
export function buyRequiredUpgrade(
  save: SaveData,
  level: number,
  reached: number,
  now: number,
  onCredit: boolean,
  todayCost = 0,
): RequiredBuyResult {
  const need = upgradeNeedFor(save, level, todayCost);
  if (!need) return { ok: false, reason: "noNeed" };
  if (onCredit && !need.onCredit) return { ok: false, reason: "failed" };
  const u = need.upgrade;
  let next: SaveData;
  let kitchenPaid = 0;
  if (u.kind === "kitchen") {
    // On credit the supplier's money passes straight through the till: in, spent on the kitchen, and owed (the wallet ends where it was).
    const lent = onCredit ? { ...save, credits: save.credits + need.price } : save;
    const r = purchaseKitchenUpgrade(lent, u.id);
    if (!r.ok) return { ok: false, reason: r.reason === "insufficientFunds" ? r.reason : "failed" };
    next = onCredit ? takeOnCredit(r.save, r.price) : r.save;
    kitchenPaid = onCredit ? 0 : r.price;
  } else if (u.kind === "server") {
    const r = hireFloorStaff(save, "server", now, { onCredit });
    if (!r.ok) return { ok: false, reason: r.reason === "insufficientFunds" ? r.reason : "failed" };
    next = r.save;
  } else {
    const r = buyStation(save, u.id, Math.max(reached, level), now, { onCredit });
    if (!r.ok) return { ok: false, reason: r.reason === "insufficientFunds" ? r.reason : "failed" };
    next = r.save;
  }
  return {
    ok: true,
    need,
    kitchenPaid,
    save: { ...next, business: { ...next.business, expansion: { paidLevel: level } } },
  };
}
