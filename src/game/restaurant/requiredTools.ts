/**
 * REQUIRED TOOLS (developer 2026-12-15: "make it mandatory to purchase cutting boards and knives at some certain levels when players have more than enough money").
 * A sibling of `requiredUpgrades.ts` (kitchens and machines), with the one difference the developer named: it asks ONLY a player who is clearly rich.
 *
 *  - One fixed schedule: from the service `level` on, the player must own at least `count` bought (paid) boards, or knives. Any bought one counts, so a player who
 *    chose a different knife in the Market is never asked for the cheapest again; the Pre-Service Check offers the cheapest one not owned.
 *  - "More than enough money": the check asks only when the wallet covers TWICE the tool's price plus today's missing shopping (`TOOL_COMFORT`). A player who is not
 *    that rich is never asked: no supplier credit, no ad, no soft-lock, and the Market and Paige's "You can afford" tips are as they were.
 *  - A required kitchen or machine (`requiredUpgrades.ts`) comes first: the two never fight over the same money.
 *  - It is the Market's own purchase (`buyKnife` / `buyBoard`), written to the ledger by App as the same `knife-purchase` / `board-purchase` entry. The new tool is
 *    equipped only when it is better (dearer) than the one in hand: a required tool that nobody uses would be a wasted purchase. Nothing is saved: the need is
 *    read from the owned lists, the wallet and the level (no new save field).
 *
 * Only the restaurant build asks (`isRestaurantSave`). Pure.
 */
import type { SaveData } from "../SaveManager";
import { KNIFE_CATALOG, findKnife } from "../knives/knifeDefinitions";
import { BOARD_CATALOG, findBoard } from "../boards/boardDefinitions";
import { buyKnife, equipKnife, isKnifeLevelUnlocked, isKnifeOwned } from "../knives/KnifeManager";
import { buyBoard, equipBoard, isLevelUnlocked, isOwned } from "../boards/BoardManager";
import { isRestaurantSave } from "./restaurantInvestments";
import { paidLevelOf } from "./requiredUpgrades";

export type ToolKind = "knife" | "board";

/** From `level` on, the player must own at least `count` BOUGHT tools of this kind (the free starter knife and board never count). */
export type RequiredTool = { kind: ToolKind; level: number; count: number };

/**
 * In the order they come. A board first (a cheaper, easier first buy), then a knife, then one of each every 8 to 16 services, so the seven paid knives and boards of the
 * Market are all owned by the end of the campaign by a player who stays rich. Prices run from $300 to $2,200 (knifeDefinitions, boardDefinitions).
 */
export const REQUIRED_TOOLS: readonly RequiredTool[] = [
  { kind: "board", level: 8, count: 1 },
  { kind: "knife", level: 10, count: 1 },
  { kind: "board", level: 16, count: 2 },
  { kind: "knife", level: 20, count: 2 },
  { kind: "board", level: 26, count: 3 },
  { kind: "knife", level: 32, count: 3 },
  { kind: "board", level: 38, count: 4 },
  { kind: "knife", level: 45, count: 4 },
  { kind: "board", level: 52, count: 5 },
  { kind: "knife", level: 60, count: 5 },
  { kind: "board", level: 68, count: 6 },
  { kind: "knife", level: 76, count: 6 },
  { kind: "board", level: 84, count: 7 },
  { kind: "knife", level: 88, count: 7 },
];

/** "More than enough": the wallet must cover this many times the tool's price, on top of today's missing shopping. */
export const TOOL_COMFORT = 2;
/** The check says what is coming this many services ahead (like the kitchens'). */
export const TOOL_NOTICE_SERVICES = 3;

type Tool = { id: string; name: string; price: number };

const catalog = (kind: ToolKind): Tool[] =>
  (kind === "knife" ? KNIFE_CATALOG : BOARD_CATALOG)
    .filter((t) => t.price > 0)
    .map((t) => ({ id: t.id, name: t.name, price: t.price }));
const ownsTool = (save: SaveData, kind: ToolKind, id: string): boolean =>
  kind === "knife" ? isKnifeOwned(save, id) : isOwned(id, save);
const unlocked = (save: SaveData, kind: ToolKind, id: string): boolean =>
  kind === "knife" ? isKnifeLevelUnlocked(save, id) : isLevelUnlocked(id, save);

/** How many BOUGHT tools of this kind the save owns. */
export const paidToolsOwned = (save: SaveData, kind: ToolKind): number =>
  catalog(kind).filter((t) => ownsTool(save, kind, t.id)).length;

/** The cheapest tool of this kind the player does not own yet and the Market has opened, or null. */
export function cheapestUnowned(save: SaveData, kind: ToolKind): Tool | null {
  return (
    catalog(kind)
      .filter((t) => !ownsTool(save, kind, t.id) && unlocked(save, kind, t.id))
      .sort((a, b) => a.price - b.price)[0] ?? null
  );
}

export type ToolNeed = {
  kind: ToolKind;
  id: string;
  name: string;
  price: number;
  /** The one line that says what it gives. */
  gives: string;
  /** The service level the schedule asked for it. */
  level: number;
  /** The wallet after buying it (always at least the price again: that is what "more than enough" means). */
  walletAfter: number;
  /** What today's missing food, supplies and tools cost (counted in the comfort test). */
  todayCost: number;
};

export const toolGives = (kind: ToolKind): string =>
  kind === "knife"
    ? "A better knife cuts cleaner, and cleaner cuts score higher and pay more."
    : "A better board makes every cut easier to land.";

/** The first schedule entry the save has not met by `level`, with the cheapest tool that would meet it; null when nothing is due or the player is not rich enough. */
function dueEntry(save: SaveData, level: number): { entry: RequiredTool; tool: Tool } | null {
  for (const entry of REQUIRED_TOOLS) {
    if (entry.level > level) break;
    if (paidToolsOwned(save, entry.kind) >= entry.count) continue;
    const tool = cheapestUnowned(save, entry.kind);
    // nothing left to buy (or the Market has not opened it): the entry cannot be met, so it never blocks
    if (tool) return { entry, tool };
  }
  return null;
}

/**
 * The knife or board the service at `level` cannot start without, or null. `todayCost` is what today's missing food, supplies and tools cost; `kitchenDue` is true while
 * a required kitchen or machine is still to be bought (it goes first).
 */
export function toolNeedFor(
  save: SaveData,
  level: number,
  todayCost = 0,
  kitchenDue = false,
): ToolNeed | null {
  // one required purchase a service: a kitchen or machine already built for this service (`expansion.paidLevel`) leaves the tool for the next one
  if (!isRestaurantSave(save) || kitchenDue || paidLevelOf(save) >= level) return null;
  const due = dueEntry(save, level);
  if (!due) return null;
  const today = Math.max(0, todayCost);
  // not rich enough: never asked (the developer: only "when players have more than enough money")
  if (save.credits < due.tool.price * TOOL_COMFORT + today) return null;
  return {
    kind: due.entry.kind,
    id: due.tool.id,
    name: due.tool.name,
    price: due.tool.price,
    gives: toolGives(due.entry.kind),
    level: due.entry.level,
    walletAfter: save.credits - due.tool.price,
    todayCost: today,
  };
}

export type ToolSoon = { kind: ToolKind; name: string; price: number; inServices: number };

/** The next required tool and how many services are left before it is needed: only for a player who is rich enough for it, and only within the notice window. */
export function toolSoonFor(save: SaveData, level: number, todayCost = 0): ToolSoon | null {
  if (!isRestaurantSave(save)) return null;
  for (const entry of REQUIRED_TOOLS) {
    if (paidToolsOwned(save, entry.kind) >= entry.count) continue;
    const inServices = entry.level - level;
    if (inServices <= 0 || inServices > TOOL_NOTICE_SERVICES) return null;
    const tool = cheapestUnowned(save, entry.kind);
    if (!tool || save.credits < tool.price * TOOL_COMFORT + Math.max(0, todayCost)) return null;
    return { kind: entry.kind, name: tool.name, price: tool.price, inServices };
  }
  return null;
}

/** Services left before the next unmet tool of this kind is needed (0 = needed now); null when none is scheduled, owned, or the player is not rich enough. For the Market's label. */
export function toolRequiredIn(
  save: SaveData,
  kind: ToolKind,
  id: string,
  level: number,
): number | null {
  if (!isRestaurantSave(save) || ownsTool(save, kind, id)) return null;
  const tool = cheapestUnowned(save, kind);
  if (!tool || tool.id !== id) return null;
  const entry = REQUIRED_TOOLS.find((e) => e.kind === kind && paidToolsOwned(save, kind) < e.count);
  if (!entry || save.credits < tool.price * TOOL_COMFORT) return null;
  return Math.max(0, entry.level - level);
}

export type RequiredToolBuy =
  | {
      ok: true;
      save: SaveData;
      need: ToolNeed;
      /** What the wallet paid (App writes the ONE `knife-purchase` / `board-purchase` ledger entry for it). */
      spent: number;
      /** The new tool was put in hand (it was dearer than the one equipped). */
      equipped: boolean;
    }
  | { ok: false; reason: "noNeed" | "failed" };

/** Buys the tool the service at `level` needs, through the Market's own purchase, in ONE new save (or nothing changes). */
export function buyRequiredTool(
  save: SaveData,
  level: number,
  todayCost = 0,
  kitchenDue = false,
): RequiredToolBuy {
  const need = toolNeedFor(save, level, todayCost, kitchenDue);
  if (!need) return { ok: false, reason: "noNeed" };
  const bought = need.kind === "knife" ? buyKnife(save, need.id) : buyBoard(need.id, save);
  if (!bought.ok) return { ok: false, reason: "failed" };
  let next = bought.save;
  const held =
    need.kind === "knife" ? findKnife(save.equippedKnifeId) : findBoard(save.equippedBoardId);
  const equipped = !held || held.price < need.price;
  if (equipped) {
    const e = need.kind === "knife" ? equipKnife(next, need.id) : equipBoard(need.id, next);
    if (e.ok) next = e.save;
  }
  return { ok: true, save: next, need, spent: save.credits - next.credits, equipped };
}

/**
 * EQUIP (developer 2026-12-18, "the game is asking to purchase cutting boards and knifes but it is not asking to equip it"): once the schedule has asked for a
 * tool of a kind, owning a bought one is not enough: the one in hand must be a bought one, not the free starter. When a bought knife or board is owned (from the
 * Market, say) but the free starter is still in hand, the Pre-Service Check asks the player to equip the dearest one they own. Free, one tap, START waits.
 * A bought tool in hand (any) is never asked to be swapped: the player's own choice stands.
 */
export type ToolEquipNeed = { kind: ToolKind; id: string; name: string };

export function toolEquipNeedFor(save: SaveData, level: number): ToolEquipNeed | null {
  if (!isRestaurantSave(save)) return null;
  for (const kind of ["board", "knife"] as const) {
    const first = REQUIRED_TOOLS.find((e) => e.kind === kind);
    if (!first || first.level > level) continue;
    const held =
      kind === "knife" ? findKnife(save.equippedKnifeId) : findBoard(save.equippedBoardId);
    if (held && held.price > 0) continue;
    const best = catalog(kind)
      .filter((t) => ownsTool(save, kind, t.id))
      .sort((a, b) => b.price - a.price)[0];
    if (best) return { kind, id: best.id, name: best.name };
  }
  return null;
}

export type ToolEquipResult =
  { ok: true; save: SaveData; need: ToolEquipNeed } | { ok: false; reason: "noNeed" | "failed" };

/** Puts the owned tool the service at `level` asks for in hand (no money, no ledger entry). */
export function equipRequiredTool(save: SaveData, level: number): ToolEquipResult {
  const need = toolEquipNeedFor(save, level);
  if (!need) return { ok: false, reason: "noNeed" };
  const e = need.kind === "knife" ? equipKnife(save, need.id) : equipBoard(need.id, save);
  if (!e.ok) return { ok: false, reason: "failed" };
  return { ok: true, save: e.save, need };
}
