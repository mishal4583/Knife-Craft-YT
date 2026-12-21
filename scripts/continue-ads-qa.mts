/**
 * "WATCH AN AD TO CONTINUE" IN THE MINI-GAMES AND FESTIVALS (developer 2026-12-20; docs/planning/GAME-ADS-AUDIT-2026-12-19.md, section 5).
 *  A  keepGoingDue: after EVERY failed try, except a required game's first (CLAUDE.md §10: no ad for the first play of a required game)
 *  B  a festival power-up bought back with an ad adds exactly one charge, and only to the power asked for
 *  C  wiring: the van counts its time-outs whether required or not; Car Park knows when it is required; Dessert Run's offer is named "continue";
 *     the festival refills a power once per round, never in the coached round nor on the required festival's first try
 *
 *   npx tsx scripts/continue-ads-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { GAME_AD_CAP, PASS_AFTER_TRIES, keepGoingDue } from "../src/game/ads/gameAds.ts";
import { POWER_CHARGES, addPowerCharge, startState } from "../src/game/festival/kitchen.ts";
import type { RoundConfig } from "../src/game/festival/types.ts";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown): void {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

console.log("A. When a keep-going offer shows");
{
  assert(
    [0, 1, 2, 3, 4, 5].map((n) => keepGoingDue(n)).join() === "false,true,true,true,true,true",
    "a normal game: after every failed try",
  );
  assert(
    [0, 1, 2, 3, 4].map((n) => keepGoingDue(n, true)).join() === "false,false,true,true,true" &&
      PASS_AFTER_TRIES === 2,
    "a required first play: none on its first failed try, then every one",
  );
}

console.log("B. A power-up bought back");
{
  const round = {
    kitchen: { cookers: [], plates: 1 },
    orders: [],
  } as unknown as RoundConfig;
  const s = startState(round);
  const p = addPowerCharge(s, "freeze");
  assert(p.powers.freeze === POWER_CHARGES.freeze + 1, "one more charge of the power asked for");
  assert(
    p.powers.patience === s.powers.patience && p.powers.instant === s.powers.instant,
    "the others do not move",
  );
  assert(s.powers.freeze === POWER_CHARGES.freeze, "the old state is untouched (pure)");
  assert(GAME_AD_CAP.festival_power === 6, "six a day");
}

console.log("C. Wiring");
{
  const van = read("src/components/kc/inventory/KitchenDispatchGame.tsx");
  assert(
    /timeoutsRef\.current \+= 1/.test(van) &&
      /keepGoingDue\(timeoutsRef\.current, required\)/.test(van),
    "the van counts every time-out for its +45 s offer (a non-required van used to count none, so it never offered it)",
  );
  const park = read("src/components/kc/inventory/CarParkGame.tsx");
  assert(
    /keepGoingDue\(fails, isRequiredNow\(save, playerLevel \+ 1, "car-park"\)\)/.test(park),
    "Car Park: from the first failure unless the lot is still the required first play",
  );
  const dr = read("src/components/kc/inventory/DessertRunGame.tsx");
  assert(
    /keepGoingDue\(jamsRef\.current, required\)/.test(dr) && /title="continue"/.test(dr),
    "Dessert Run: the jam's offer is called 'continue' and shows from the first jam unless required",
  );
  const fest = read("src/components/kc/festival/FestivalGame.tsx");
  assert(
    /keepGoingDue\(losses, event\.id === REQUIRED_FESTIVAL\.id\)/.test(fest),
    "festivals: 'try again with help' after every loss, the required festival from its second",
  );
  assert(
    /ads\.offer\("festival_power"\)/.test(fest) &&
      /!coach/.test(fest) &&
      /event\.id !== REQUIRED_FESTIVAL\.id \|\| losses > 0/.test(fest) &&
      /refilledRef\.current\.has\(id\)/.test(fest) &&
      /refilledRef\.current = new Set\(\)/.test(fest),
    "festival power-ups: refill once per power a round, reset at each start, not coached, not the required festival's first try",
  );
  assert(
    /addPowerCharge\(stateRef\.current, id\)/.test(fest),
    "the ad's gift is one charge through the pure helper",
  );
}

if (failures > 0) {
  console.log(`\nCONTINUE-ADS-QA: ${failures} FAILED`);
  process.exit(1);
}
console.log("\nCONTINUE-ADS-QA: ALL PASS");
