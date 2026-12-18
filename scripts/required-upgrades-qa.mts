// REQUIRED UPGRADES (developer 2026-12-08: kitchens and Second Floor machines are mandatory). restaurant/requiredUpgrades.ts.
//   A the schedule covers every machine and every paid kitchen, each on sale before it is asked for
//   B the gate asks only when it should (level reached, not owned, restaurant build, first play)
//   C a paid purchase: the store's own price and one ledger entry; one required purchase a service
//   D never stuck: short of money it is built now and paid from earnings (no money, no entry); a franchise never asks again
//   E the screens are wired (the check blocks START, says what is coming, the Kitchen and Second Floor count down)
//   F a player who buys nothing optional can pay for every item when it is asked for
//   H (RULE CHANGE 2026-12-18) a Floor Server is required after the 3rd and 5th machine: asked, paid or on credit, then never again
//   G the whole campaign with the gate on: nobody is ever stopped, not even a player with an empty wallet before every level
// Run: npx tsx scripts/required-upgrades-qa.mts
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  REQUIRED_UPGRADES,
  buyRequiredUpgrade,
  neededText,
  ownsUpgrade,
  requiredIn,
  upgradeNeedFor,
  upgradePrice,
  upgradeSoonFor,
  withRequiredCounted,
} from "../src/game/restaurant/requiredUpgrades.ts";
import { purchaseKitchenUpgrade } from "../src/game/kitchen/KitchenUpgradeManager.ts";
import { STATIONS, secondFloorOf, stationDef } from "../src/game/restaurant/secondFloor.ts";
import { KITCHEN_UPGRADE_CATALOG } from "../src/game/kitchen/kitchenUpgradeDefinitions.ts";
import { repayFromEarnings, supplierCreditOf } from "../src/game/restaurant/supplierCredit.ts";
import { servicePlanFor, servicePlanNeedsSheet } from "../src/game/restaurant/preServiceCheck.ts";
import { getLevel } from "../src/game/levels/LevelManager.ts";
import { dollars } from "../src/game/money.ts";
import { run, freshRestaurantSave, $ } from "./restaurantCampaignSim.mts";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};

/** A restaurant save about to play `level`. */
function at(level: number, patch: Partial<SaveData> = {}): SaveData {
  const s = freshRestaurantSave();
  return {
    ...s,
    credits: dollars(100_000),
    levelProgress: {
      ...s.levelProgress,
      currentLevelId: `level-${level}`,
      highestUnlockedLevelId: `level-${level}`,
      completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
    },
    ...patch,
  };
}
/**
 * The level of the first required item, the Growing Kitchen. RULE CHANGE (developer 2026-12-11): it moved from Level 10 to Level 11, because a diligent player who buys nothing
 * optional reached Level 10 with $6,136.80, short of the $6,000 kitchen plus the $500 for food (F1). The tests below read the level from the schedule instead of writing it.
 */
const FIRST = REQUIRED_UPGRADES[0]!.level;
const NOW = 1_800_000_000_000;
const buy = (s: SaveData, level: number, credit = false) =>
  buyRequiredUpgrade(s, level, level, NOW, credit);
/** Owning everything on the schedule below `level`. */
function upTo(level: number): SaveData {
  let s = at(level);
  for (const u of REQUIRED_UPGRADES.filter((x) => x.level < level)) {
    const r = buy({ ...s, business: { ...s.business, expansion: { paidLevel: 0 } } }, u.level);
    if (r.ok) s = { ...r.save, credits: dollars(100_000) };
  }
  return s;
}

console.log("A. The schedule");
{
  const machines = REQUIRED_UPGRADES.filter((u) => u.kind === "machine");
  const kitchens = REQUIRED_UPGRADES.filter((u) => u.kind === "kitchen");
  assert(
    STATIONS.every((d) => machines.some((u) => u.id === d.id)) &&
      machines.length === STATIONS.length,
    "A1: every Second Floor machine is required",
  );
  assert(
    kitchens.map((u) => u.id).join() ===
      KITCHEN_UPGRADE_CATALOG.filter((k) => k.price > 0)
        .map((k) => k.id)
        .join(),
    "A2: every paid kitchen is required, in the order they are built",
  );
  assert(
    REQUIRED_UPGRADES.every((u, i) => i === 0 || u.level > REQUIRED_UPGRADES[i - 1]!.level),
    "A3: one item per service, in rising order",
  );
  assert(
    REQUIRED_UPGRADES.every((u) =>
      u.kind === "server"
        ? true
        : u.kind === "machine"
          ? u.level > stationDef(u.id).unlockLevel
          : u.level > KITCHEN_UPGRADE_CATALOG.find((k) => k.id === u.id)!.unlockLevel,
    ),
    "A4: each is on sale at least one service before it is asked for (RULE CHANGE 2026-12-18: a Floor Server has no unlock level, so it is checked in A5)",
  );
  // RULE CHANGE (developer 2026-12-18, "the game asks to purchase machines ... but it is not asking to hire staffs required"): a Floor Server is required
  // the service AFTER the machine that is not self-serve (the 3rd machine) and after the 5th machine.
  const servers = REQUIRED_UPGRADES.filter((u) => u.kind === "server");
  const machineLevels = machines.map((u) => u.level);
  assert(
    servers.length === 2 &&
      servers[0]!.level === machineLevels[2]! + 1 &&
      servers[1]!.level === machineLevels[4]! + 1,
    "A5: a Floor Server is required the service after the 3rd and the 5th machine",
  );
}

console.log("B. When it asks");
{
  const first = REQUIRED_UPGRADES[0]!;
  assert(
    upgradeNeedFor(at(first.level - 1), first.level - 1) === null &&
      upgradeNeedFor(at(first.level), first.level)?.upgrade.id === "growing-kitchen",
    "B1: nothing before the first level on the schedule, then the Growing Kitchen",
  );
  const classic = { ...at(40), business: { ...at(40).business } };
  delete (classic.business as { restaurantMigration?: unknown }).restaurantMigration;
  assert(upgradeNeedFor(classic, 40) === null, "B2: the classic build never asks");
  const level = getLevel(`level-${FIRST}`)!;
  const plan = servicePlanFor(at(FIRST), level);
  assert(
    plan?.upgradeNeed?.upgrade.id === "growing-kitchen" && servicePlanNeedsSheet(plan),
    "B3: the Pre-Service Check of the first scheduled level asks, and opens even when everything else is fine",
  );
  assert(
    servicePlanFor(at(FIRST + 1), level) === null,
    "B4: a replay of a finished level is never gated",
  );
  const soon = upgradeSoonFor(at(FIRST - 2), FIRST - 2);
  assert(
    soon?.inServices === 2 &&
      soon.price === dollars(6_000) &&
      upgradeSoonFor(at(FIRST - 5), FIRST - 5) === null &&
      requiredIn(at(FIRST - 5), "kitchen", "growing-kitchen", FIRST - 5) === 5 &&
      neededText(0) === "Needed now" &&
      neededText(1) === "Needed in 1 service",
    "B5: it is announced ahead",
    soon,
  );
}

console.log("C. Paying");
{
  const s = at(FIRST);
  const r = buy(s, FIRST);
  assert(
    r.ok &&
      r.save.ownedKitchenUpgradeIds.includes("growing-kitchen") &&
      r.save.equippedKitchenUpgradeId === "growing-kitchen" &&
      r.save.credits === s.credits - dollars(6_000) &&
      r.kitchenPaid === dollars(6_000) &&
      r.save.economyLedger.length === s.economyLedger.length &&
      /withKitchenEntry\(result\.save, result\.kitchenPaid/.test(
        fs.readFileSync("src/App.tsx", "utf8"),
      ),
    "C1: a kitchen costs its price, and App writes it at the Kitchen Upgrades' one ledger site",
  );
  const m = upTo(12);
  const r2 = buy({ ...m, business: { ...m.business, expansion: { paidLevel: 0 } } }, 12);
  assert(
    r2.ok &&
      !!secondFloorOf(r2.save).stations.coffee &&
      r2.save.economyLedger.at(-1)!.category === "automation-purchase" &&
      r2.save.economyLedger.length === m.economyLedger.length + 1,
    "C2: a machine is the Second Floor's own purchase",
  );
  const behind = at(40);
  const one = buy(behind, 40);
  assert(
    one.ok &&
      upgradeNeedFor(one.save, 40) === null &&
      upgradeNeedFor(one.save, 41)?.upgrade.id === "coffee",
    "C3: a save far behind is asked for one thing a service",
  );
  assert(upgradeNeedFor(upTo(91), 91) === null, "C4: owning everything, nothing is ever asked");
  const own = purchaseKitchenUpgrade(behind, "growing-kitchen");
  const counted = own.ok ? withRequiredCounted(behind, own.save, 40) : behind;
  const early = purchaseKitchenUpgrade(at(8), "growing-kitchen");
  assert(
    own.ok &&
      upgradeNeedFor(counted, 40) === null &&
      upgradeNeedFor(counted, 41)?.upgrade.id === "coffee" &&
      early.ok &&
      withRequiredCounted(at(8), early.save, 8) === early.save &&
      (fs.readFileSync("src/App.tsx", "utf8").match(/countedAsRequired\(current, /g) ?? [])
        .length === 2,
    "C5: buying the asked-for item on its own screen counts as that service's purchase",
  );
}

console.log("D. Never stuck");
{
  const stuck: string[] = [];
  for (const u of REQUIRED_UPGRADES) {
    const base = upTo(u.level);
    const broke = {
      ...base,
      credits: 0,
      business: { ...base.business, expansion: { paidLevel: 0 } },
    };
    const need = upgradeNeedFor(broke, u.level);
    const paid = buy(broke, u.level);
    const later = buy(broke, u.level, true);
    const owed = later.ok ? supplierCreditOf(later.save).owed : -1;
    if (
      !need ||
      need.canPay ||
      !need.onCredit ||
      paid.ok ||
      !later.ok ||
      !ownsUpgrade(later.save, u) ||
      later.save.credits !== 0 ||
      later.kitchenPaid !== 0 ||
      later.save.economyLedger.length !== broke.economyLedger.length ||
      owed !== upgradePrice(broke, u) + supplierCreditOf(broke).owed
    )
      stuck.push(u.id);
  }
  assert(
    stuck.length === 0,
    "D1: with an empty wallet every item can still be built, to be paid later (no money, no entry)",
    stuck,
  );
  const later = buy(at(FIRST, { credits: 0 }), FIRST, true);
  const earned = later.ok ? { ...later.save, credits: dollars(1_000) } : at(FIRST);
  const repaid = repayFromEarnings(earned, dollars(1_000));
  assert(
    repaid.repaid === dollars(1_000) &&
      repaid.owed === dollars(5_000) &&
      repaid.save.economyLedger.at(-1)!.category === "supplier-credit-repayment",
    "D2: what is owed comes out of the next earnings, one entry each time",
  );
  assert(
    !buy(at(FIRST), FIRST, true).ok && upgradeNeedFor(at(FIRST), FIRST)!.onCredit === false,
    "D3: a player who can afford it and cook is not offered credit",
  );
  const tight = at(FIRST, { credits: dollars(6_100) });
  assert(
    upgradeNeedFor(tight, FIRST, dollars(500))!.onCredit &&
      upgradeNeedFor(tight, FIRST, dollars(500))!.canPay,
    "D4: money for the item but not for today's food too: both ways are offered",
  );
  const franchise = at(40, {
    ownedKitchenUpgradeIds: KITCHEN_UPGRADE_CATALOG.map((k) => k.id),
  });
  franchise.business = {
    ...franchise.business,
    secondFloor: { stations: {}, branch: 1 },
  };
  assert(upgradeNeedFor(franchise, 40) === null, "D5: a franchise branch never asks for machines");
}

console.log("E. The screens");
{
  const read = (p: string) => fs.readFileSync(p, "utf8");
  const psc = read("src/components/kc/restaurant/PreServiceCheck.tsx");
  assert(
    // RULE CHANGE (developer 2026-12-15, required knives and boards): START also waits for a required tool, so `!toolNeed &&` may stand between the two (required-tools-qa). RULE CHANGE (developer 2026-12-18): and for the equip step, `!toolEquip &&`.
    /!upgradeNeed &&\s+(!toolNeed &&\s+)?(!toolEquip &&\s+)?inspector/.test(psc) &&
      /<RequiredUpgradeCard/.test(psc) &&
      /psc-upgrade-soon/.test(psc),
    "E1: START waits for it; the card and the countdown are on the check",
  );
  assert(
    /next-kitchen-due/.test(read("src/components/kc/Kitchen.tsx")) &&
      /floor-required/.test(read("src/components/kc/restaurantMap/SecondFloorView.tsx")),
    "E2: the Kitchen and the Second Floor say when it is needed",
  );
  assert(
    /onBuyUpgrade=\{buyRequiredNow\}/.test(read("src/App.tsx")) &&
      !/watchRewarded|requestRewardedAd/.test(read("src/game/restaurant/requiredUpgrades.ts")),
    "E3: App buys it on the latest save, and no ad is ever needed",
  );
}

console.log("F. Affordable for a player who buys nothing optional");
{
  const wallet: number[] = [];
  run(
    "saver",
    freshRestaurantSave(),
    1,
    { profile: "diligent", onLevel: (n: number, x: SaveData) => (wallet[n] = x.credits) },
    false,
  );
  let spent = 0;
  const rows = REQUIRED_UPGRADES.map((u) => {
    const price = upgradePrice(freshRestaurantSave(), u);
    // what they hold after the service before, less what the earlier items already cost
    const have = wallet[u.level - 1]! - spent;
    spent += price;
    return { item: u.id, level: u.level, price, have };
  });
  console.log(
    rows.map((r) => `    L${r.level} ${r.item}: ${$(r.price)} of ${$(r.have)}`).join("\n"),
  );
  assert(
    rows.every((r) => r.have >= r.price + dollars(500)),
    "F1: every item can be paid in full when asked, with at least $500 left for food",
    rows.filter((r) => r.have < r.price + dollars(500)),
  );
}

console.log("G. The whole campaign with the gate on");
for (const profile of ["diligent", "broke"] as const) {
  const { s, stats } = run(
    profile,
    freshRestaurantSave(),
    1,
    { profile, requiredUpgrades: true },
    false,
  );
  const missing = REQUIRED_UPGRADES.filter((u) => !ownsUpgrade(s, u)).map((u) => u.id);
  assert(
    stats.levels === 91 &&
      stats.blocked.length === 0 &&
      stats.invariant.length === 0 &&
      missing.length === 0,
    `G ${profile}: all 91 levels start and end, every item owned`,
    {
      levels: stats.levels,
      blocked: stats.blocked.slice(0, 3),
      invariant: stats.invariant.slice(0, 3),
      missing,
    },
  );
  console.log(`    ${profile}: ends with ${$(s.credits)}, owes ${$(supplierCreditOf(s).owed)}`);
}

console.log("H. The Floor Server (RULE CHANGE developer 2026-12-18)");
{
  const s1 = REQUIRED_UPGRADES.find((u) => u.kind === "server" && u.id === "server-1")!;
  const before = upTo(s1.level);
  const floorB = secondFloorOf(before);
  assert(
    Object.keys(floorB.stations).length === 3 && (floorB.servers ?? 0) === 0,
    "H1: with the 3rd machine owned and no server, the floor has 3 machines and 0 servers",
  );
  const need = upgradeNeedFor(
    { ...before, business: { ...before.business, expansion: { paidLevel: 0 } } },
    s1.level,
  );
  assert(
    need?.upgrade.kind === "server" && need.name === "Floor Server" && need.price === dollars(1200),
    "H2: the check asks for the first Floor Server at $1,200",
    need,
  );
  const bought = buy(
    { ...before, business: { ...before.business, expansion: { paidLevel: 0 } } },
    s1.level,
  );
  const afterFloor = bought.ok ? secondFloorOf(bought.save) : null;
  assert(
    bought.ok &&
      afterFloor?.servers === 1 &&
      bought.save.credits === before.credits - dollars(1200) &&
      ownsUpgrade(bought.save, s1) &&
      upgradeNeedFor(bought.save, s1.level) === null,
    "H3: paid, the server is hired, the wallet drops by the price and it is not asked again",
  );
  const poor = {
    ...before,
    credits: dollars(10),
    business: { ...before.business, expansion: { paidLevel: 0 } },
  };
  const credit = buy(poor, s1.level, true);
  assert(
    credit.ok &&
      secondFloorOf(credit.save).servers === 1 &&
      credit.save.credits === dollars(10) &&
      supplierCreditOf(credit.save).owed === dollars(1200),
    "H4: short of money it is hired on credit: no money moves, the price is owed",
  );
  const s2 = REQUIRED_UPGRADES.find((u) => u.kind === "server" && u.id === "server-2")!;
  const full = upTo(s2.level + 1);
  assert(
    (secondFloorOf(full).servers ?? 0) === 2 && ownsUpgrade(full, s2),
    "H5: following the schedule the floor ends with both servers",
  );
}

console.log(
  failures ? `\nREQUIRED UPGRADES QA: ${failures} FAILURE(S)` : "\nREQUIRED UPGRADES QA: ALL PASS",
);
process.exit(failures ? 1 : 0);
