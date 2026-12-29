/**
 * MEAT CUT BEFORE OR AFTER THE STOVE (developer 2026-12-25: "chicken, beef and salmon are cut before cooking and while cooking it is not cut"), in real levels.
 *  M1 a carved dish: the stove opens in the middle of the cutting, then the board comes back with the cooked meat and its own step, then the Knife Report
 *  M2 a dish cut first: the stove opens once, after the last cut
 *  M3 "Prepare Again" of a carved dish: the stove opens again, then the meat is cut (RULE CHANGE, developer 2026-12-27); no money and no stock moves; no errors
 * Pictures: tools/e2e/out/cookmeat-<level>-<size>-{stove,cooked,cut,plate}.png
 * Run: KC_YOUTUBE_STANDIN=1 KC_LEVELS=6,15 KC_SIZE=390x844 node tools/e2e/cookmeat.mjs
 */
import {
  launch,
  boot,
  seedSave,
  readSave,
  clickButton,
  shot,
  sleep,
  INSPECTOR_AWAY,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
  UPGRADES_AWAY,
} from "./harness.mjs";
import fs from "node:fs";
import { geometryFromCanvas, playToReport } from "./solver.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const levels = (process.env.KC_LEVELS ?? "6,15,21").split(",").map(Number);
const [w, h] = (process.env.KC_SIZE ?? "390x844").split("x").map(Number);
const source = (f) => fs.readFileSync(new URL(`../../src/game/${f}`, import.meta.url), "utf8");
const FOOD = [
  ...source("definitions.ts")
    .split("export const INGREDIENTS")[1]
    .matchAll(/^ {4}id: "([a-z]+)"/gm),
].map((m) => m[1]);
/** Everything a service needs, so the check before opening lets the level start. */
const SUPPLIES = [...source("business/businessSupplies.ts").matchAll(/\bid: "([a-z0-9-]+)"/g)].map(
  (m) => m[1],
);
const saveAt = (n) =>
  seedSave({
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
const stove = () => page.evaluate(() => !!document.querySelector('[data-testid="cook-step"]'));
const up = () =>
  page.evaluate(() => !!document.querySelector('[data-testid="knife-report-stats"]'));
const money = (s) => [
  s.credits,
  s.economyLedger.length,
  Object.values(s.business.inventory ?? {}).reduce((n, x) => n + (x.quantity ?? 0), 0),
];
const play = async (o) => playToReport(page, { geom: await geometryFromCanvas(page), ...o });
/** The last touches still to do on the finishing plate ("arrange,garnish"), or null when it is not there. */
const finishing = async () => {
  await page
    .waitForSelector('[data-testid="cook-game"][data-ready="1"]', { timeout: 6000 })
    .catch(() => null);
  await sleep(300);
  return page.evaluate(
    () =>
      [...document.querySelectorAll('[data-testid^="cook-touch-"][data-done="0"]')]
        .map((e) => e.dataset.testid.replace("cook-touch-", ""))
        .join() || null,
  );
};
const stoveUp = () => !!document.querySelector('[data-testid="cook-step"]');
const stoveGone = () => !document.querySelector('[data-testid="cook-step"]');

for (const n of levels) {
  await boot(page, saveAt(n));
  await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(600);
  for (let i = 0; i < 8 && !(await page.$("[data-game-viewport] canvas")); i++) {
    await clickButton(page, /^(?:Open for service|Play again|Replay)$/).catch(() => null);
    await sleep(500);
    await clickButton(
      page,
      /^(?:OPEN THE RESTAURANT|🚪 Open restaurant|START SERVICE|🔥 Start service)$/i,
    ).catch(() => null);
    await sleep(900);
  }
  const pic = (x) => shot(page, `cookmeat-${n}-${w}-${x}`);
  if (!(await page.$("[data-game-viewport] canvas"))) {
    await pic("nostart");
    check(`level ${n} starts`, false);
    continue;
  }
  const first = await play({ until: stoveUp, maxMs: 90000 });
  if (!first.stopped) {
    await pic("nostove");
    check(`level ${n}: the stove opens`, false, first.log.slice(-4));
    continue;
  }
  const before = money(await readSave(page));
  await page.waitForSelector('[data-testid="cook-game"][data-ready="1"]', { timeout: 20000 });
  const dish = await page.evaluate(
    () => document.querySelector('[data-testid="cook-game"]').dataset.recipe,
  );
  await sleep(300);
  await pic("stove");
  await play({
    until: () =>
      document.querySelectorAll('[data-testid="cook-game"]:not([data-plate="0"])').length > 0,
    maxMs: 60000,
  });
  await sleep(900);
  await pic("hot");
  await play({ until: stoveGone, maxMs: 60000 });
  await sleep(700);
  if (await up()) {
    check(`M2 level ${n} ${dish}: cut first, cooked in pieces, then the report`, true);
  } else {
    await pic("cooked");
    let cuts = 0;
    for (; cuts < 40 && !(await up()); cuts++) {
      await play({ maxMs: 1500 });
      if (cuts === 0) await pic("cut");
      if (cuts === 1) await pic("plate");
      if (await stove()) break;
    }
    // RULE CHANGE (developer 2026-12-29): the cut meat goes back on its plate, which is arranged and garnished before the bell
    const last = await finishing();
    if (last) await pic("finish");
    await play({ until: stoveGone, maxMs: 30000 });
    await sleep(900);
    check(
      `M1 level ${n} ${dish}: cooked whole, then cut, then the plate finished, then the report`,
      (await up()) && last === "arrange,garnish",
      { cuts, last },
    );
    if (n === levels[0]) {
      await pic("report");
      await clickButton(page, /^(?:Prepare Again|↻ Prepare Again|Retry|Try again)/i);
      await sleep(900);
      // One unbroken run (a run cut into short parts starts its peel strokes over and never reaches the rim); it stops when the stove opens: it must.
      const r = await play({ maxMs: 90000, until: stoveUp });
      const again = !!r.stopped;
      await play({ until: stoveGone, maxMs: 60000 });
      await sleep(700);
      const early = await up();
      if (!early) await play({ maxMs: 60000, until: stoveUp });
      const last2 = await finishing();
      await play({ until: stoveGone, maxMs: 30000 });
      await sleep(900);
      if (!(await up())) await pic("again");
      check(
        `M3 level ${n}: cooked again, then cut, then the report`,
        (await up()) && again && !early && !!last2,
        { again, early, last2 },
      );
    }
  }
  const after = money(await readSave(page));
  check(`M3 level ${n}: no money and no stock moved`, `${before}` === `${after}`, {
    before,
    after,
  });
}
const bad = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/.test(l));
check("M3 no errors", bad.length === 0, bad.slice(0, 4));
await browser.close();
console.log(failed ? `\nCOOK_MEAT: ${failed} FAILED` : "\nCOOK_MEAT: ALL PASS");
process.exit(failed ? 1 : 0);
