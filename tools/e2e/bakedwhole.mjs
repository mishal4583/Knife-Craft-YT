/**
 * BAKED WHOLE, SLICED AFTER (2027-01-01; game/cooking/stationDishes.ts `carve`): a whole real service with the Beef Wellington and the Salmon en Croûte.
 *  B1 the service is played from the first order to Level Complete
 *  B2 each baked pastry comes back to the cutting board, is sliced there, and its plate is finished after that
 *  B3 no page errors
 * Pictures: tools/e2e/out/baked-<dish>-<size>-<n>.png
 * Run: KC_YOUTUBE_STANDIN=1 KC_LEVEL=89 KC_SIZE=390x844 node tools/e2e/bakedwhole.mjs
 */
import fs from "node:fs";
import {
  boot,
  INSPECTOR_AWAY,
  launch,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
  seedSave,
  shot,
  sleep,
  UPGRADES_AWAY,
} from "./harness.mjs";
import { bannerSeen, driveService, watchBanner } from "./servicedrive.mjs";

const n = Number(process.env.KC_LEVEL ?? 89);
const [w, h] = (process.env.KC_SIZE ?? "390x844").split("x").map(Number);
const source = (f) => fs.readFileSync(new URL(`../../src/game/${f}`, import.meta.url), "utf8");
const FOOD = [
  ...source("definitions.ts")
    .split("export const INGREDIENTS")[1]
    .matchAll(/^ {4}id: "([a-z]+)"/gm),
].map((m) => m[1]);
const SUPPLIES = [...source("business/businessSupplies.ts").matchAll(/\bid: "([a-z0-9-]+)"/g)].map(
  (m) => m[1],
);
let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const save = seedSave({
  credits: 90_000,
  business: {
    ...MOVED_IN_BUSINESS,
    ...REQUIRED_PLAYS_DONE,
    ...ROUTINE_DONE_DAY_1,
    inspector: INSPECTOR_AWAY,
    requiredUpgrades: UPGRADES_AWAY,
    sauceStation: { howto: 1, rounds: 1, doneDay: 1 },
    assistant: PAIGE_QUIET,
    supplies: {
      stock: Object.fromEntries(SUPPLIES.map((id) => [id, { units: 9000, costBasis: 400 }])),
    },
    sectionsSeen: ["shop", "inventory", "rack", "business"],
    refrigerator: { refrigeratorId: "professional-refrigerator" },
    staff: {
      hiredRoles: "server cashier line-cook prep-cook cleaner head-chef manager".split(" "),
    },
    restaurantStaff: {
      specialists: ["mexican-chef", "indian-chef", "mediterranean-chef", "asian-chef"],
    },
    inventory: Object.fromEntries(
      FOOD.map((id) => [id, { ingredientId: id, quantity: 120, unitCost: 0, purchaseDay: 1 }]),
    ),
  },
  levelProgress: {
    currentLevelId: `level-${n}`,
    highestUnlockedLevelId: `level-${n}`,
    completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
await watchBanner(page); // (before the page loads)
await boot(page, save);
await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
await sleep(600);

/** What the pastry did: at the station, back on the board, its plate finished. */
const seen = {};
let over = false;
const watch = (async () => {
  let dish = null;
  while (!over) {
    const at = await page
      .evaluate(() => ({
        cook: document.querySelector('[data-testid="cook-game"]')?.dataset.recipe ?? null,
        finish: !!document.querySelector('[data-testid="cook-finish"]'),
        board: !!document.querySelector("[data-game-viewport] canvas"),
        report: !!document.querySelector('[data-testid="knife-report-stats"]'),
      }))
      .catch(() => null);
    if (at?.cook) dish = at.cook;
    if (at && dish && /wellington|croute/.test(dish)) {
      const s = (seen[dish] ??= { cooked: false, board: 0, finished: false });
      if (at.cook && !s.board) s.cooked = true;
      if (at.cook && s.board && at.finish) {
        if (!s.finished) await shot(page, `baked-${dish.slice(5)}-${w}-finish`).catch(() => null);
        s.finished = true;
      }
      if (!at.cook && at.board && !at.report && s.cooked && !s.finished && s.board < 6)
        await shot(page, `baked-${dish.slice(5)}-${w}-${++s.board}`).catch(() => null);
      if (at.report) dish = null;
    }
    await sleep(450);
  }
})();
const r = await driveService(page, {
  maxMs: 540000,
  geom: true,
  log: (x) => process.env.KC_TALK && console.log(`  ${x}`),
});
over = true;
await watch;
check(`B1 level ${n} is played to its end`, r.ok && (await bannerSeen(page)).length > 0, {
  last: r.steps.slice(-3),
  stuck: r.stuck?.slice(0, 5),
});
check(
  "B2 each baked pastry is sliced on the board, then its plate is finished",
  Object.keys(seen).length > 0 &&
    Object.values(seen).every((s) => s.cooked && s.board > 1 && s.finished),
  seen,
);
const errors = logs.filter((l) => /pageerror|Uncaught|TypeError/i.test(l));
check("B3 no page errors", errors.length === 0, errors.slice(0, 4));
await browser.close();
process.exit(failed ? 1 : 0);
