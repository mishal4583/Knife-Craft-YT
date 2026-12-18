// REQUIRED TOOLS (developer 2026-12-15: "make it mandatory to purchase cutting boards and knives at some certain levels when players have more than enough money").
// restaurant/requiredTools.ts, the Pre-Service Check's RequiredToolCard.
//   A the schedule: ordered, one more tool each time, never more than the Market sells, only after the Market opens them
//   B the gate asks only a RICH player (twice the price plus today's shopping), never before its level, never the classic build, never over a required kitchen
//   C any bought tool counts (the free starter knife and board never do); the cheapest one not owned is offered
//   D a purchase: the Market's own price, one tool, the better one in hand, nothing when poor; one tool at a time
//   E never a dead end: nobody poor is ever asked; a rich player is asked a bounded number of times and then never again
//   F the screens and App are wired (the check blocks START, says what is coming, the ledger gets the Market's own entry)
// Run: npx tsx scripts/required-tools-qa.mts
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  REQUIRED_TOOLS,
  TOOL_COMFORT,
  buyRequiredTool,
  cheapestUnowned,
  paidToolsOwned,
  equipRequiredTool,
  toolEquipNeedFor,
  toolNeedFor,
  toolRequiredIn,
  toolSoonFor,
} from "../src/game/restaurant/requiredTools.ts";
import { KNIFE_CATALOG } from "../src/game/knives/knifeDefinitions.ts";
import { BOARD_CATALOG } from "../src/game/boards/boardDefinitions.ts";
import { servicePlanFor, servicePlanNeedsSheet } from "../src/game/restaurant/preServiceCheck.ts";
import { getLevel } from "../src/game/levels/LevelManager.ts";
import { dollars } from "../src/game/money.ts";
import { freshRestaurantSave } from "./restaurantCampaignSim.mts";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const read = (p: string) => fs.readFileSync(p, "utf8");

/** A restaurant save about to play `level`, with `money` in the till. */
function at(level: number, money = dollars(100_000), patch: Partial<SaveData> = {}): SaveData {
  const s = freshRestaurantSave();
  return {
    ...s,
    credits: money,
    levelProgress: {
      ...s.levelProgress,
      currentLevelId: `level-${level}`,
      highestUnlockedLevelId: `level-${level}`,
      completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
    },
    ...patch,
  };
}
const paid = (cat: { price: number }[]) => cat.filter((t) => t.price > 0).length;
const FIRST = REQUIRED_TOOLS[0]!.level;

console.log("A. The schedule");
{
  assert(
    REQUIRED_TOOLS.every((t, i) => i === 0 || t.level > REQUIRED_TOOLS[i - 1]!.level),
    "A1: the levels only go up",
  );
  for (const kind of ["knife", "board"] as const) {
    const counts = REQUIRED_TOOLS.filter((t) => t.kind === kind).map((t) => t.count);
    assert(
      counts.every((c, i) => c === i + 1) &&
        counts.length <= paid(kind === "knife" ? KNIFE_CATALOG : BOARD_CATALOG),
      `A2: ${kind}s are asked one more at a time, never more than the Market sells`,
      counts,
    );
  }
  const opens = Math.min(
    ...[...KNIFE_CATALOG, ...BOARD_CATALOG].filter((t) => t.price > 0).map((t) => t.unlockLevel),
  );
  assert(
    FIRST >= opens && REQUIRED_TOOLS.at(-1)!.level <= 91,
    `A3: the first one is asked after the Market opens its tools (Level ${opens}), the last inside the campaign`,
    { FIRST, opens },
  );
}

console.log("B. The gate asks only a rich player");
{
  const cheapest = cheapestUnowned(at(FIRST), "board")!;
  assert(
    toolNeedFor(at(FIRST - 1), FIRST - 1) === null &&
      toolNeedFor(at(FIRST), FIRST)?.id === cheapest.id &&
      toolNeedFor(at(FIRST), FIRST)?.kind === "board",
    "B1: nothing before its level; at its level the cheapest board is asked for",
    { cheapest: cheapest.id },
  );
  const rich = cheapest.price * TOOL_COMFORT;
  assert(
    toolNeedFor(at(FIRST, rich - 1), FIRST) === null &&
      toolNeedFor(at(FIRST, rich), FIRST) !== null,
    "B2: asked only with TWICE the price in the till (one cent short: not asked)",
    { rich },
  );
  assert(
    toolNeedFor(at(FIRST, rich + 499), FIRST, 500) === null &&
      toolNeedFor(at(FIRST, rich + 500), FIRST, 500) !== null,
    "B3: today's missing shopping counts too",
  );
  assert(
    toolNeedFor(at(FIRST), FIRST, 0, true) === null,
    "B5: a required kitchen or machine goes first (nothing asked while one is due)",
  );
  // one required purchase a service (`expansion.paidLevel`, the marker the kitchen rule keeps; the browser harness also sets it high to keep every other test clear of the gate)
  const withPaid = (n: number) =>
    at(FIRST, dollars(100_000), {
      business: { ...at(FIRST).business, expansion: { paidLevel: n } },
    });
  assert(
    toolNeedFor(withPaid(FIRST - 1), FIRST) !== null &&
      toolNeedFor(withPaid(FIRST), FIRST) === null &&
      toolNeedFor(withPaid(999), FIRST) === null,
    "B7: a kitchen or machine already built for this service leaves the tool for the next one",
  );
  assert(
    toolNeedFor(at(FIRST, dollars(100_000), { ownedBoardIds: [] }), FIRST) !== null &&
      toolNeedFor(DEFAULT_SAVE, FIRST) === null,
    "B6: only the restaurant build asks",
  );
}

console.log("C. Any bought tool counts");
{
  const s = at(FIRST);
  assert(
    paidToolsOwned(s, "board") === 0 && paidToolsOwned(s, "knife") === 0,
    "C1: the free starter knife and board never count",
  );
  const herb = BOARD_CATALOG.find((b) => b.id === "herb")!;
  const own = { ...s, ownedBoardIds: [...s.ownedBoardIds, herb.id] };
  assert(
    toolNeedFor(own, FIRST) === null &&
      toolNeedFor(own, REQUIRED_TOOLS[1]!.level)?.kind === "knife",
    "C2: a player who bought a DIFFERENT board is not asked for the cheapest one",
  );
  // the knife of Level 10 is owned too, so the next unmet entry is the SECOND board
  const both = { ...own, ownedKnifeIds: [...own.ownedKnifeIds, "santoku"] };
  const next = REQUIRED_TOOLS.find((t) => t.kind === "board" && t.count === 2)!;
  const again = toolNeedFor(both, next.level, 0);
  assert(
    again?.kind === "board" &&
      again.id !== herb.id &&
      again.id === cheapestUnowned(both, "board")!.id,
    "C3: the second board is the cheapest one still not owned",
    again?.id,
  );
}

console.log("D. A purchase");
{
  const s = at(FIRST);
  const r = buyRequiredTool(s, FIRST);
  assert(
    r.ok &&
      r.spent === r.need.price &&
      r.save.credits === s.credits - r.need.price &&
      r.save.ownedBoardIds.includes(r.need.id) &&
      r.save.ownedBoardIds.length === s.ownedBoardIds.length + 1,
    "D1: the wallet pays exactly the Market's price and owns that one board",
  );
  assert(
    r.ok && r.equipped && r.save.equippedBoardId === r.need.id,
    "D2: the better board goes in hand",
  );
  // a dearer board already in hand stays in hand: Dark Oak and Santoku are owned, so the SECOND board (the cheapest left) is due
  const second = REQUIRED_TOOLS.find((t) => t.kind === "board" && t.count === 2)!.level;
  const darkoak = {
    ...at(second),
    ownedBoardIds: ["walnut", "darkoak"],
    equippedBoardId: "darkoak",
    ownedKnifeIds: [...s.ownedKnifeIds, "santoku"],
  };
  const keep = buyRequiredTool(darkoak, second);
  assert(
    keep.ok &&
      keep.need.kind === "board" &&
      !keep.equipped &&
      keep.save.equippedBoardId === "darkoak",
    "D3: a dearer board already in hand stays in hand",
    keep.ok ? keep.need.id : keep,
  );
  assert(
    !buyRequiredTool(at(FIRST, dollars(10)), FIRST).ok &&
      !buyRequiredTool(at(FIRST - 1), FIRST - 1).ok,
    "D4: nothing is bought when poor or before its level",
  );
  if (r.ok) {
    const L = REQUIRED_TOOLS[1]!.level;
    const knife = buyRequiredTool({ ...r.save, credits: dollars(100_000) }, L);
    assert(
      knife.ok &&
        knife.need.kind === "knife" &&
        knife.save.ownedKnifeIds.length === s.ownedKnifeIds.length + 1,
      "D5: one tool at a time, then the next one comes (a knife at its own level)",
    );
  }
}

console.log("E. Never a dead end");
{
  // a wallet under twice the price, at every level: never asked (the rule itself says which tool is due)
  let askedPoor = 0;
  let dueLevels = 0;
  for (let n = 1; n <= 91; n++) {
    const due = toolNeedFor(at(n), n);
    if (due) dueLevels++;
    if (due && toolNeedFor(at(n, due.price * TOOL_COMFORT - 1), n)) askedPoor++;
    if (toolNeedFor(at(n, 0), n)) askedPoor++;
  }
  assert(
    askedPoor === 0 && dueLevels > 0,
    "E1: a wallet under twice the price is never asked, at any of the 91 levels (and a rich one is, so this is not vacuous)",
    { askedPoor, dueLevels },
  );
  // a rich player who obeys: bounded, and finally never again
  let s = at(91);
  let bought = 0;
  let spent = 0;
  for (let i = 0; i < 40; i++) {
    const r = buyRequiredTool(s, 91);
    if (!r.ok) break;
    s = { ...r.save, credits: dollars(100_000) };
    bought++;
    spent += r.spent;
  }
  const allPrices =
    KNIFE_CATALOG.filter((k) => k.price > 0).reduce((a, k) => a + k.price, 0) +
    BOARD_CATALOG.filter((b) => b.price > 0).reduce((a, b) => a + b.price, 0);
  assert(
    bought === REQUIRED_TOOLS.length && spent <= allPrices && toolNeedFor(s, 91) === null,
    "E2: a rich player is asked 14 times at most, within the Market's whole price list, then never again",
    { bought, spent, allPrices },
  );
  // walking the campaign in order, as a rich player: one purchase a need, each at or after its level
  let w = at(1);
  const when: number[] = [];
  for (let n = 1; n <= 91; n++) {
    w = { ...w, levelProgress: at(n).levelProgress, credits: dollars(100_000) };
    for (let guard = 0; guard < 4; guard++) {
      const r = buyRequiredTool(w, n);
      if (!r.ok) break;
      w = r.save;
      when.push(n);
    }
  }
  assert(
    when.length === REQUIRED_TOOLS.length && when.every((n, i) => n >= REQUIRED_TOOLS[i]!.level),
    "E3: walked in order, every tool is bought at or after the level the schedule asked for it",
    when,
  );
  const soon = toolSoonFor(at(FIRST - 2), FIRST - 2);
  assert(
    soon?.inServices === 2 &&
      toolSoonFor(at(FIRST - 2, 0), FIRST - 2) === null &&
      toolSoonFor(at(FIRST - 9), FIRST - 9) === null,
    "E4: the countdown shows inside the notice window, only for a rich player",
  );
  const id = cheapestUnowned(at(FIRST), "board")!.id;
  assert(
    toolRequiredIn(at(FIRST - 2), "board", id, FIRST - 2) === 2 &&
      toolRequiredIn(at(FIRST), "board", id, FIRST) === 0 &&
      toolRequiredIn(at(FIRST, 0), "board", id, FIRST) === null,
    "E5: the Market's label counts down (and says nothing to a player who is short)",
  );
}

console.log("F. The screens and App");
{
  const level = getLevel(`level-${FIRST}`);
  const plan = level ? servicePlanFor(at(FIRST), level) : null;
  assert(
    plan?.toolNeed?.kind === "board" && servicePlanNeedsSheet(plan),
    "F1: the service plan carries the need and opens the check's sheet",
  );
  const kitchenFirst = level ? servicePlanFor(at(11), getLevel("level-11")!) : null;
  assert(
    !!kitchenFirst?.upgradeNeed && kitchenFirst.toolNeed === null,
    "F2: with a required kitchen due, the plan asks for the kitchen and not the tool",
  );
  const psc = read("src/components/kc/restaurant/PreServiceCheck.tsx");
  const app = read("src/App.tsx");
  assert(
    /!upgradeNeed &&\s+!toolNeed &&\s+!toolEquip &&\s+inspector/.test(psc) &&
      /<RequiredToolCard/.test(psc) &&
      /psc-tool-soon/.test(psc) &&
      /psc-tool-need/.test(psc),
    "F3: START waits for it; the card and the countdown are on the check (RULE CHANGE 2026-12-18: START also waits for the equip step, `!toolEquip`)",
  );
  assert(
    /plan\.toolNeed/.test(app) &&
      /"knife-purchase" : "board-purchase"/.test(app) &&
      /required_tool_bought/.test(app) &&
      /onBuyRequiredTool=\{buyRequiredToolNow\}/.test(app) &&
      /onBuyRequiredTool/.test(read("src/components/kc/restaurant/ServiceCheckLayer.tsx")),
    "F4: App buys it on the latest save and writes the Market's own ledger entry, one per purchase",
  );
}

console.log("G. Equip (RULE CHANGE developer 2026-12-18: a bought tool must be in hand)");
{
  const board = BOARD_CATALOG.find((b) => b.price > 0)!;
  const owned = at(FIRST, dollars(100_000), {
    ownedBoardIds: [...at(FIRST).ownedBoardIds, board.id],
  });
  const need = toolEquipNeedFor(owned, FIRST);
  assert(
    need?.kind === "board" && need.id === board.id,
    "G1: a bought board is owned but the starter is in hand: the check asks to equip it",
    need,
  );
  assert(
    toolEquipNeedFor(at(FIRST), FIRST) === null && toolEquipNeedFor(owned, FIRST - 1) === null,
    "G2: nothing owned, or the schedule has not asked yet: no equip step",
  );
  const done = equipRequiredTool(owned, FIRST);
  assert(
    done.ok &&
      done.save.equippedBoardId === board.id &&
      done.save.credits === owned.credits &&
      toolEquipNeedFor(done.save, FIRST) === null,
    "G3: equipping is free, puts it in hand and the step is gone",
  );
  const level = getLevel(`level-${FIRST}`);
  const plan = level ? servicePlanFor(owned, level) : null;
  assert(
    !!plan?.toolEquip && servicePlanNeedsSheet(plan),
    "G4: the service plan carries the equip step and opens the sheet",
  );
}

console.log(
  failures === 0 ? "\nREQUIRED TOOLS QA: ALL PASS" : `\nREQUIRED TOOLS QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
