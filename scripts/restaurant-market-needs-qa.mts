/**
 * MARKET NEEDS QA (developer 2026-10-16; restaurant/marketNeeds.ts, the Market's
 * Ingredients and supplies sections, quickRestock.ts).
 *
 *  N  The Market's "needed" list comes only from the game's own checks: the
 *     Pre-Service Check's missing ingredients (buy = its Restock amount), its
 *     supplies and tools, tonight's closing supplies, and the tools coming up
 *     (as "soon"). A stocked service needs nothing today.
 *  O  Needed items are listed first, most urgent first; the rest keep their order.
 *  Q  Quick restock, on every level in lb and kg: each line costs exactly the
 *     Market price + 25 %, and the service is fully stocked afterwards.
 *  U  The Market shows it: highlighted cards with the amount, needed items
 *     first, "Buy everything needed", needed counts on the tabs.
 *  L  Which level (developer 2026-10-17: a Level 10 shopping list opened the
 *     Market with nothing highlighted): the open Pre-Service Check's level,
 *     else the current level, else the furthest unlocked — the first not
 *     played yet. With needed items a section opens on All (none hidden in
 *     another group), its group chips count them, and tools for the next
 *     levels get their own "needed for the next levels" note.
 *
 * Run: npx tsx scripts/restaurant-market-needs-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { LEVELS } from "../src/game/levels/levelDefinitions.ts";
import { servicePlanFor } from "../src/game/restaurant/preServiceCheck.ts";
import { quickRestock, quickRestockPlan } from "../src/game/restaurant/quickRestock.ts";
import { restaurantQuote } from "../src/game/restaurant/restaurantEconomy.ts";
import {
  closingSuppliesFor,
  restaurantSuppliesOf,
} from "../src/game/restaurant/serviceSupplies.ts";
import {
  isUrgent,
  marketNeeds,
  needsFirst,
  planningLevelId,
  type MarketNeed,
} from "../src/game/restaurant/marketNeeds.ts";
import { marketPlanFor } from "../src/game/restaurant/marketPlan.ts";

import { toolNeedFor } from "../src/game/restaurant/requiredTools.ts";

import { freshRestaurantSave } from "./restaurantCampaignSim.mts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(`  ${cond ? "ok " : "FAIL"} ${msg}`);
  if (!cond) {
    failures++;
    if (detail !== undefined) console.log("       ", JSON.stringify(detail));
  }
}
const read = (p: string) => fs.readFileSync(path.join(import.meta.dirname, "..", p), "utf8");
const atLevel = (n: number, measure: "lb" | "kg" = "lb"): SaveData => {
  const s = structuredClone(DEFAULT_SAVE);
  return {
    ...s,
    credits: 10_000_000,
    // Rule changed (developer 2026-11-12, prep batch): a service's own orders buy several times more (45 fridge units at Level 80, the Basic fridge
    // holds 40), so a player from Level 23 on has the Commercial fridge, as the completionist buys it there (restaurant-fridge-pressure-qa).
    business: {
      ...s.business,
      refrigerator: { refrigeratorId: n >= 23 ? "commercial-refrigerator" : "basic-refrigerator" },
    },
    settings: { ...s.settings, measure },
    levelProgress: {
      ...s.levelProgress,
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    },
  };
};

console.log("N. Needs come from the game's own checks");
{
  const problems: string[] = [];
  for (const n of [3, 12, 25, 40, 60, 75, 91]) {
    const save = atLevel(n);
    const plan = servicePlanFor(save, LEVELS[n - 1]!)!;
    const needs = marketNeeds(save);
    // RULE CHANGE (developer 2026-12-26, stockDays.ts): with plenty of money a card asks for three days of food, never less than the service's own; with little money it is
    // still exactly the check's Restock amount.
    const modest = marketNeeds({ ...save, credits: 0 });
    const plan3 = new Map(marketPlanFor(save, 3).rows.map((r) => [r.ingredientId, r.buyUnits]));
    if (plan.check.applies)
      for (const row of plan.check.missingRows) {
        const need = needs.ingredients[row.ingredientId];
        const three = Math.max(row.buyUnits, plan3.get(row.ingredientId) ?? 0);
        if (
          !need ||
          need.when !== "today" ||
          need.buy !== three ||
          modest.ingredients[row.ingredientId]?.buy !== row.buyUnits
        )
          problems.push(
            `L${n} ${row.ingredientId}: ${JSON.stringify(need)} vs buy ${row.buyUnits}`,
          );
      }
    if (plan.supplies.applies)
      for (const row of plan.supplies.rows.filter((r) => r.missing > 0 && !r.guest))
        if (needs.supplies[row.id]?.when !== "today") problems.push(`L${n} supply ${row.id}`);
    if (plan.tools.applies)
      for (const row of plan.tools.rows.filter((r) => r.missing > 0))
        if (needs.supplies[row.id]?.when !== "today") problems.push(`L${n} tool ${row.id}`);
    for (const line of closingSuppliesFor(save, n).filter((l) => l.have < l.need))
      if (!needs.supplies[line.id]) problems.push(`L${n} closing ${line.id}`);
    for (const soon of plan.toolsSoon)
      if (!needs.supplies[soon.id]) problems.push(`L${n} soon ${soon.id}`);
  }
  assert(
    problems.length === 0,
    "N1: every missing ingredient (buy = its Restock amount, or three days of it with plenty of money), supply, tool, closing supply and upcoming tool is listed",
    problems.slice(0, 6),
  );
  // RULE CHANGE (developer 2026-11-29, dailySupplies.ts): tissues are a daily essential. With none they are needed TODAY (they block the
  // opening); with only the last few, they are marked for tonight, before they run out.
  const tissues = marketNeeds(atLevel(40)).supplies.tissues;
  const lastFew = atLevel(40);
  lastFew.business.supplies.stock.tissues = { units: 5, costBasis: 50 };
  const soon = marketNeeds(lastFew).supplies.tissues;
  assert(
    tissues?.when === "today" &&
      tissues.buy === 1 &&
      soon?.when === "tonight" &&
      soon.have === 5 &&
      soon.buy === 1,
    "N2: no tissues → buy 1 pack today; the last few → buy 1 pack, marked for tonight",
    { tissues, soon },
  );
  // Stock the service (quick restock) → nothing left for today's orders.
  const save = atLevel(40);
  const plan = servicePlanFor(save, LEVELS[39]!)!;
  const r = quickRestock(save, plan.check);
  const after = r.ok ? marketNeeds(r.save) : null;
  assert(
    !!after && Object.values(after.ingredients).every((n) => n!.when !== "today"),
    "N3: once the service is stocked, no ingredient is needed for today's orders",
  );
  const done = { ...atLevel(40) };
  done.levelProgress = {
    ...done.levelProgress,
    completedLevelIds: [...done.levelProgress.completedLevelIds, "level-40"],
  };
  const none = marketNeeds(done);
  assert(
    none.levelNumber === null && Object.keys(none.supplies).length === 0,
    "N4: a level already played has nothing to plan",
  );
}

console.log("O. Needed first");
{
  const need = (when: MarketNeed["when"]): MarketNeed => ({
    when,
    why: "",
    need: 1,
    have: 0,
    buy: 1,
  });
  const items = ["a", "b", "c", "d", "e", "f"];
  const map: Record<string, MarketNeed> = {
    b: need("soon"),
    d: need("today"),
    e: need("guests"),
    f: need("tonight"),
  };
  assert(
    needsFirst(items, (i) => map[i]).join("") === "dfebac",
    "O1: today, tonight, menu guests, soon — then everything else in its own order",
  );
}

console.log("Q. Quick restock price and amount (every level, lb and kg)");
{
  let lines = 0;
  const bad: string[] = [];
  for (const measure of ["lb", "kg"] as const)
    for (let n = 3; n <= LEVELS.length; n++) {
      const save = atLevel(n, measure);
      const plan = servicePlanFor(save, LEVELS[n - 1]!);
      if (!plan) continue;
      const q = quickRestockPlan(save, plan.check);
      if (!q) continue;
      for (const l of q.lines) {
        lines++;
        const market = restaurantQuote(save, l.ingredientId, l.marketUnits).totalCost;
        if (l.marketCost !== market || l.cost !== Math.round(market * 1.25))
          bad.push(`${measure} L${n} ${l.ingredientId}: ${l.cost} vs market ${market}`);
      }
      if (plan.check.applies && q.marketCost !== plan.check.missingCost)
        bad.push(
          `${measure} L${n}: quick's market ${q.marketCost} ≠ shown missing ${plan.check.missingCost}`,
        );
      const r = quickRestock(save, plan.check);
      const after = r.ok ? servicePlanFor(r.save, LEVELS[n - 1]!) : null;
      if (!r.ok || (after?.check.applies && !after.check.ready))
        bad.push(`${measure} L${n}: not stocked after`);
    }
  assert(
    lines > 200 && bad.length === 0,
    `Q1: ${lines} lines — each exactly the Market price + 25 %, the same Market total the sheet shows, and the service stocked afterwards`,
    bad.slice(0, 5),
  );
  assert(
    /data-testid="psc-quick-covers"/.test(read("src/components/kc/restaurant/PreServiceCheck.tsx")),
    "Q2: the sheet says Quick restock buys this service's missing ingredients only (not menu guests' stock)",
  );
}

console.log("U. The Market shows it");
{
  const sup = read("src/components/kc/MarketSupplies.tsx");
  const ing = read("src/components/kc/MarketIngredients.tsx");
  const shop = read("src/components/kc/Shop.tsx");
  assert(
    /needsFirst\(/.test(sup) &&
      /packs\[id\] \?\? needs\[id\]\?\.buy \?\? 1/.test(sup) &&
      /<NeedNote/.test(sup) &&
      /Buy everything needed/.test(sup),
    "U1: supplies (Smallwares, Tableware, Takeaway, Cleaning): needed cards highlighted with the amount, first, preset, and Buy everything needed",
  );
  assert(
    /needsFirst\(/.test(ing) &&
      /needs\[id\]\?\.buy/.test(ing) &&
      /<NeedNote/.test(ing) &&
      /label: "Needed"/.test(ing),
    "U2: ingredients: a Needed group first, highlighted with the amount, preset",
  );
  assert(
    /needCount\[item\.id\]/.test(shop),
    "U3: each Market tab shows how many items it needs today",
  );
}

console.log("L. Which level the Market plans for");
{
  const l10 = atLevel(10);
  const tools = marketNeeds(l10, "level-10").supplies;
  assert(
    planningLevelId(l10, "level-10") === "level-10" &&
      tools["frying-pans"]?.when === "today" &&
      tools["storage-containers"]?.when === "soon" &&
      tools["storage-containers"]?.level === 11 &&
      // RULE CHANGE (developer 2026-12-10): no optional guest at L10, so the guest dish that needed the stock pot is not cooked today; nothing asks for one.
      tools["stock-pot"] === undefined &&
      tools["mixing-bowls"]?.when === "today",
    "L1: Level 10's check → the Market highlights today's tools (fry pan, bowls; no stock pot: no guest dish at L10 any more) and the shopping list's (storage containers at L11; 91-level campaign)",
    tools,
  );
  // A save whose current level is already played (or missing) still plans the next one.
  const stale = atLevel(10);
  stale.levelProgress = {
    ...stale.levelProgress,
    currentLevelId: "level-9",
  };
  const none = atLevel(10);
  none.levelProgress = { ...none.levelProgress, currentLevelId: null as unknown as string };
  assert(
    planningLevelId(stale) === "level-10" &&
      planningLevelId(none) === "level-10" &&
      marketNeeds(stale).supplies["storage-containers"]?.when === "soon" &&
      planningLevelId(stale, "level-3") === "level-10",
    "L2: a played or missing current level falls back to the next unplayed one; a played check level is skipped",
    { stale: planningLevelId(stale), none: planningLevelId(none) },
  );
  const sup = read("src/components/kc/MarketSupplies.tsx");
  const ing = read("src/components/kc/MarketIngredients.tsx");
  const app = read("src/App.tsx");
  const router = read("src/ScreensRouter.tsx");
  assert(
    /planLevelId=\{serviceCheckLevelId\}/.test(app) &&
      /planLevelId=\{planLevelId\}/.test(router) &&
      /marketNeeds\(save, planLevelId\)/.test(sup) &&
      /marketNeeds\(save, planLevelId\)/.test(ing),
    "L3: the open Pre-Service Check's level reaches the Market (App → router → Shop → sections)",
  );
  assert(
    /sectionNeeds\.length > 0 \? "All"/.test(sup) &&
      /data-group-needs/.test(sup) &&
      /market-soon-/.test(sup) &&
      /focusId && neededIds\.length === 0/.test(ing),
    "L4: with needed items a section opens on All, its group chips count them, next-level tools get a note",
  );
  assert(
    /data-needs-soon=\{soonCount\[item\.id\]\}/.test(read("src/components/kc/Shop.tsx")),
    "L5: a Market tab with only next-level needs shows them in a gold badge",
  );
  const sup2 = read("src/components/kc/MarketSupplies.tsx");
  assert(
    /const neededSoon = /.test(sup2) &&
      /buyAllNeeded\(neededSoon\)/.test(sup2) &&
      /market-buy-soon-/.test(sup2) &&
      /Also buy the \$\{neededSoon\.length\} needed soon/.test(sup2) &&
      /Buy all \$\{neededSoon\.length\} now/.test(sup2),
    "L6: the cards marked 'needed soon' have their own buy button (developer 2026-11-11: 'Buy everything' left some behind): beside the main one, and alone when nothing is needed right now",
  );
}

console.log("B. The two gallon bottles (developer 2026-12-15)");
{
  // Inventory said "Empty, buy another bottle", but the Market showed no "Needed" label and "Buy everything needed" left them out
  const s0 = atLevel(14);
  const level = LEVELS.find((l) => l.id === "level-14")!;
  const plan = servicePlanFor(s0, level);
  const bottles = plan && plan.supplies.applies ? [plan.supplies.soap, plan.supplies.cleaner] : [];
  const need = marketNeeds(s0).supplies;
  assert(
    bottles.length === 2 &&
      bottles.every((b) => b.status === "empty") &&
      need["dish-soap"]?.when === "today" &&
      need["cleaning-liquid"]?.when === "today" &&
      need["dish-soap"]?.buy === 1 &&
      need["cleaning-liquid"]?.buy === 1,
    "B1: an EMPTY dish soap and cleaning liquid are needed today, one pack each (what the Inventory shows is what the Market says)",
    { bottles: bottles.map((b) => b.status), need: [need["dish-soap"], need["cleaning-liquid"]] },
  );
  // a full open bottle is "ok" and not needed
  const stocked: SaveData = {
    ...s0,
    business: {
      ...s0.business,
      restaurantSupplies: { ...restaurantSuppliesOf(s0), soapPct: 100, cleanerPct: 100 },
    },
  };
  const n2 = marketNeeds(stocked).supplies;
  const p2 = servicePlanFor(stocked, level);
  assert(
    !!p2 &&
      p2.supplies.applies &&
      p2.supplies.soap.status === "ok" &&
      p2.supplies.cleaner.status === "ok" &&
      !n2["dish-soap"] &&
      !n2["cleaning-liquid"],
    "B2: a full open bottle is not needed (no label, not in 'Buy everything needed')",
    { soap: n2["dish-soap"], cleaner: n2["cleaning-liquid"] },
  );
  // before supplies are planned (a classic save or the first levels) nothing is invented
  assert(
    !marketNeeds(atLevel(1)).supplies["dish-soap"],
    "B3: before the service supplies apply, the bottles are not asked for",
  );
}

console.log(
  'R. 2026-12-29: "add urgent mark and add glow for the urgently required … all those items"',
);
{
  // one rule for the red ribbon and for the number on the tab: what the next service, its guests or tonight asks for
  const n = marketNeeds(atLevel(40));
  const all = [...Object.values(n.ingredients), ...Object.values(n.supplies)];
  assert(
    all.some((x) => isUrgent(x)) &&
      all.every((x) => isUrgent(x) === (x!.when !== "soon")) &&
      !isUrgent(undefined),
    "R1: urgent = today, today's guests or tonight; never what only later levels need",
  );
  // bought: the mark goes
  const plan = servicePlanFor(
    atLevel(40),
    LEVELS.find((l) => l.id === "level-40")!,
  )!;
  const stocked = structuredClone(atLevel(40)) as SaveData;
  for (const r of [...plan.check.rows])
    stocked.business.inventory[r.ingredientId] = {
      ...(stocked.business.inventory[r.ingredientId] ?? { averageCostPerUnit: 0, freshness: 100 }),
      quantity: 9999,
    } as never;
  assert(
    plan.check.rows.every((r) => !isUrgent(marketNeeds(stocked).ingredients[r.ingredientId])),
    "R2: with enough in the fridge the mark is gone",
  );
  // the knife, board, machine or Floor Server the service cannot start without
  const own = freshRestaurantSave();
  const rich: SaveData = { ...own, credits: 10_000_000, levelProgress: atLevel(9).levelProgress };
  const tool = toolNeedFor(rich, 9);
  const asked = servicePlanFor(
    rich,
    LEVELS.find((l) => l.id === "level-9")!,
  )?.toolNeed;
  assert(
    !!tool &&
      asked?.id === tool.id &&
      JSON.stringify(marketNeeds(rich).required) ===
        JSON.stringify([{ kind: tool.kind, id: tool.id }]) &&
      marketNeeds(atLevel(5)).required.length === 0,
    "R3: a required board or knife is marked too, exactly when the Pre-Service Check asks for it",
    { tool: tool?.id, asked: asked?.id, required: marketNeeds(rich).required },
  );
  // every section draws it
  const cards = {
    MarketIngredients: /urgent=\{isUrgent\(needs\[id\]\)\}/,
    MarketSupplies: /urgent=\{isUrgent\(needs\[item\.id\]\)\}/,
    MarketSecondFloor: /urgent=\{urgent\.some[\s\S]*urgent=\{role === "server" && urgent\.some/,
    Shop: /urgent=\{required\.some\(\(x\) => x\.id === card\.id\)\}/,
  };
  const without = Object.entries(cards)
    .filter(([f, re]) => !re.test(read(`src/components/kc/${f}.tsx`)))
    .map(([f]) => f);
  assert(!without.length, "R4: every Market section shows the mark", without);
}

console.log(failures ? `\nMARKET NEEDS QA: ${failures} FAILURE(S)` : "\nMARKET NEEDS QA: ALL PASS");
process.exit(failures ? 1 : 0);
