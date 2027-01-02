/**
 * REAL COOKING IN THE LEVELS (developer 2026-12-24: "start building for all the levels"): the stove opened by a real level, after the last cut, where the cooking films were.
 *  K1 each level: cut, cooked by the instruction, then the Knife Report; the cooking stars are shown only when something was cooked
 *  K2 the bread dishes bake in the oven first, then are topped at the stove
 *  K3 nothing is paid and no stock moves while cooking; the order pays once, when it is served
 *  K4 the Pause button stops the food; Resume goes on
 *  K5 "Prepare Again" cuts AND cooks the same plate again, with new cooking stars (RULE CHANGE, developer 2026-12-27; it used to be cut only)
 *  K6 a level finished before offers Skip, the first play does not
 *  K9 the crew (part `crew`): a hired Line Cook and Head Chef stand at the stove and say what they do; nobody without them
 *  K7 landscape; K8 no errors
 * Run: KC_YOUTUBE_STANDIN=1 KC_LEVELS=2,3 KC_COOK_PARTS=pause,retry,replay,wide,crew node tools/e2e/cooklevel.mjs   (parts can run side by side)
 */
import fs from "node:fs";
import {
  launch,
  boot,
  seedSave,
  sweepCash,
  readSave,
  clickButton,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
} from "./harness.mjs";
import { serviceSave } from "./servicedrive.mjs";
import { cookTap, geometryFromCanvas, playToReport } from "./solver.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const levels = (process.env.KC_LEVELS ?? "2,3,5,6,8,10").split(",").map(Number).filter(Boolean);
const parts = (process.env.KC_COOK_PARTS ?? "pause,retry,replay,wide,crew").split(",");
const FOOD =
  "tomato cucumber potato carrot bread garlic basil mozzarella mushroom baguette chicken zucchini onion eggplant steak salmon pepper lemon beetroot orange cabbage corn lime avocado asparagus".split(
    " ",
  );
const EVERY_FOOD = [
  ...fs
    .readFileSync("src/game/levels/campaignSelection.ts", "utf8")
    .split("CAMPAIGN_150_INGREDIENT_FIRST_USE_LEVEL")[1]
    .split("};")[0]
    .matchAll(/^ {2}([a-z]+):/gm),
].map((m) => m[1]);
/** Their first dish bakes in the oven first. */
// (RULE CHANGE, developer 2027-01-01: Level 4 is the Pizza Margherita, made at the pizza oven, and the first table of Level 9 orders the grilled eggplant)
const BAKED = new Set([3, 5]);
const saveAt = (n, done = n - 1) =>
  seedSave({
    credits: 90_000,
    business: {
      ...MOVED_IN_BUSINESS,
      ...REQUIRED_PLAYS_DONE,
      ...ROUTINE_DONE_DAY_1,
      sauceStation: { howto: 1, rounds: 1, doneDay: 1 },
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      staff: { hiredRoles: ["server", "cashier"] },
      inventory: Object.fromEntries(
        FOOD.map((id) => [id, { ingredientId: id, quantity: 9, unitCost: 0, purchaseDay: 1 }]),
      ),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${Math.max(n, done + 1)}`,
      completedLevelIds: Array.from({ length: done }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
/** From Level 12 on a service needs its crew, its supplies and its purchases: a save that has them all (serviceSave). */
const lateSaveAt = (n) =>
  serviceSave({
    level: n,
    quantity: 60,
    ingredients: EVERY_FOOD,
    seedSave,
    MOVED_IN_BUSINESS: { ...MOVED_IN_BUSINESS, ...REQUIRED_PLAYS_DONE },
    business: {
      staff: {
        hiredRoles: [
          "server",
          "cashier",
          ...(n >= 15 ? ["line-cook"] : []),
          ...(n >= 24 ? ["head-chef"] : []),
          ...(n >= 28 ? ["manager"] : []),
          ...(n >= 30 ? ["prep-cook"] : []),
          ...(n >= 41 ? ["cleaner"] : []),
        ],
      },
      refrigerator: { refrigeratorId: "commercial-refrigerator" },
      expansion: { paidLevel: n },
    },
  });
const { browser, page, logs } = await launch();
const q = (id) => `[data-testid="${id}"]`;
const has = (id) => page.evaluate((s) => !!document.querySelector(s), q(id));

async function startLevel(save, w = 390, h = 844, replay = false) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, save);
  await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(600);
  if (replay) {
    await clickButton(page, /^See all orders/);
    await sleep(800);
    await page.evaluate(() =>
      [...document.querySelectorAll('[data-level-row="level-2"] button')]
        .find((b) => /Replay/.test(b.textContent))
        ?.click(),
    );
    await sleep(900);
  }
  for (let i = 0; i < 8; i++) {
    if (await page.$("[data-game-viewport] canvas")) break;
    await clickButton(page, /^(?:Open for service|Play again|Replay)$/).catch(() => null);
    await sleep(500);
    await clickButton(
      page,
      /^(?:OPEN THE RESTAURANT|🚪 Open restaurant|START SERVICE|🔥 Start service)$/i,
    ).catch(() => null);
    await sleep(900);
  }
  return !!(await page.$("[data-game-viewport] canvas"));
}
/** Cuts (aiming from the canvas itself: the solver's own points are for a 430 x 900 window), bakes and cooks. */
const play = async (o) => playToReport(page, { geom: await geometryFromCanvas(page), ...o });
const stoveUp = () => !!document.querySelector('[data-testid="cook-step"]');
const report = () =>
  page.evaluate(() => ({
    up: !!document.querySelector('[data-testid="knife-report-stats"]'),
    stars: document.querySelector('[data-testid="knife-report-cooking"]')?.dataset.stars ?? null,
  }));
const money = (s) => [
  s.credits,
  s.economyLedger.length,
  Object.values(s.business.inventory ?? {}).reduce((n, x) => n + (x.quantity ?? 0), 0),
];

for (const n of levels) {
  const ready = await startLevel(n < 12 ? saveAt(n) : lateSaveAt(n));
  if (!ready) {
    await shot(page, `cooklevel-${n}-nostart`);
    check(`K1 level ${n} starts`, false);
    continue;
  }
  const cut = await play({ until: stoveUp, maxMs: 120000 });
  if (!cut.stopped) {
    await shot(page, `cooklevel-${n}-nostove`);
    check(`K1 level ${n}: the stove opens after the last cut`, false, cut.log.slice(-4));
    continue;
  }
  if (BAKED.has(n)) check(`K2 level ${n}: baked in the oven first`, cut.log.includes("oven"));
  const before = money(await readSave(page));
  check(`K6 level ${n}: no Skip on the first play`, !(await has("cook-skip")));
  if (n < 15)
    check(`K9 level ${n}: nobody at the stove who was not hired`, !(await has("cook-crew")));
  await page.waitForSelector(`${q("cook-game")}[data-ready="1"]`, { timeout: 8000 });
  await sleep(300);
  await shot(page, `cooklevel-${n}-stove`);
  // a level may open with any dish of its pool: cookware on the stove means it is cooked, none means a cold plate
  // (Level 42 is a blended drink: made at a station, but nothing in it meets any heat)
  const cold =
    n === 42 ||
    (await page.evaluate(
      () => document.querySelector('[data-testid="cook-step"]')?.dataset.wares === "",
    ));
  const rest = await play({ maxMs: 90000 });
  await sleep(700);
  const r = await report();
  await shot(page, `cooklevel-${n}-report`);
  check(
    `K1 level ${n}: cooked, then the Knife Report ${cold ? "without" : "with three"} cooking stars`,
    rest.ok && r.up && r.stars === (cold ? null : "3"),
    { ...r, log: rest.log.slice(-3) },
  );
  const after = money(await readSave(page));
  check(`K3 level ${n}: cooking moved no money and no stock`, `${before}` === `${after}`, {
    before,
    after,
  });
}

if (parts.includes("pause")) {
  await startLevel(saveAt(6));
  await play({ until: stoveUp, maxMs: 120000 });
  const phase = () =>
    page.$$eval('[data-testid^="cook-item-"]', (l) => l.map((e) => e.dataset.phase).join());
  for (let i = 0; i < 40 && !(await phase()); i++) {
    await cookTap(page);
    await sleep(250);
  }
  await page.click(q("cook-pause"));
  await sleep(500);
  await shot(page, "cooklevel-paused");
  const held = await phase();
  await sleep(7000);
  check("K4 the Pause button stops the food", held === "raw" && (await phase()) === "raw", held);
  await clickButton(page, /Resume|Continue/);
  await sleep(6500);
  check(
    "K4 and it goes on after Resume",
    !!(await phase()) && (await phase()) !== "raw",
    await phase(),
  );
}
if (parts.includes("retry")) {
  await startLevel(saveAt(2));
  await play({ maxMs: 150000 });
  await sleep(500);
  const one = await report();
  await clickButton(page, /^Prepare Again$/);
  await sleep(1500);
  const again = await play({ maxMs: 120000 });
  await sleep(500);
  const two = await report();
  check(
    "K5 Prepare Again: cut again and cooked again, with its own cooking stars",
    one.up && two.up && again.ok && again.log.includes("cook") && !!one.stars && !!two.stars,
    { one, two, log: again.log.slice(-4) },
  );
  await clickButton(page, /^Continue$/);
  await sleep(1500);
  const before = (await readSave(page)).economyLedger.length;
  await clickButton(page, /^Serve to /);
  await sleep(2500);
  await sweepCash(page);
  await sleep(800);
  const added = (await readSave(page)).economyLedger.slice(before).map((e) => e.category);
  check("K3 the dish is served and paid as before", added.length >= 1, added);
}
if (parts.includes("replay")) {
  // replays live on the Order Board
  const ok = await startLevel(saveAt(6), 390, 844, true);
  const cut = ok ? await play({ until: stoveUp, maxMs: 120000 }) : { log: ["no start"] };
  await sleep(500);
  await shot(page, "cooklevel-replay");
  const skip = await page.evaluate(() => {
    const r = document.querySelector('[data-testid="cook-skip"]')?.getBoundingClientRect();
    return r ? [Math.round(r.width), Math.round(r.height)] : null;
  });
  check(
    "K6 a level finished before offers Skip, big enough",
    !!skip && skip.every((v) => v >= 47),
    {
      skip,
      log: cut.log.slice(-3),
    },
  );
  if (skip) await page.click(q("cook-skip"));
  await sleep(1000);
  const r = await report();
  check("K6 Skip goes to the Knife Report, no stars", r.up && r.stars === null, r);
}
if (parts.includes("wide")) {
  await startLevel(saveAt(6), 844, 390);
  const cut = await play({ until: stoveUp, maxMs: 120000 });
  await sleep(1200);
  await shot(page, "cooklevel-wide-stove");
  const rest = await play({ maxMs: 90000 });
  await sleep(500);
  await shot(page, "cooklevel-wide-report");
  check(
    "K7 landscape: cut, cooked, reported",
    cut.stopped && rest.ok && (await report()).stars === "3",
  );
}
if (parts.includes("crew")) {
  const save = saveAt(6);
  save.business.staff.hiredRoles.push("line-cook", "head-chef");
  await startLevel(save);
  await play({ until: stoveUp, maxMs: 120000 });
  await sleep(700);
  const crew = () =>
    page.evaluate(() => {
      const c = document.querySelector('[data-testid="cook-crew"]');
      const b = c?.querySelector("button")?.getBoundingClientRect();
      const g = document.querySelector('[data-testid="cook-guide"]').getBoundingClientRect();
      return {
        who: [...(c?.querySelectorAll("[data-crew]") ?? [])].map((e) => e.dataset.crew).join(),
        says: c?.querySelector(".ck-crew-says")?.textContent ?? "",
        size: b ? [Math.round(b.width), Math.round(b.height)] : [],
        clear: !!b && b.top >= g.bottom && b.right <= innerWidth,
      };
    });
  const first = await crew();
  await shot(page, "cooklevel-crew");
  await sleep(3500);
  const later = await crew();
  await page.click(`${q("cook-crew")} button`);
  await sleep(200);
  const again = await crew();
  check(
    "K9 the hired Line Cook and Head Chef stand at the stove, say what they do, are quiet after a moment, and say it again on a tap",
    first.who === "line-cook,head-chef" &&
      /faster/.test(first.says) &&
      /golden longer/.test(first.says) &&
      later.says === "" &&
      /faster/.test(again.says) &&
      first.clear &&
      first.size.every((v) => v >= 48),
    [first, later.says, again.says],
  );
  check("K9 the dish is cooked as ever", (await play({ maxMs: 90000 })).ok);
}
const errors = (logs ?? []).filter(
  (l) => /error/i.test(String(l)) && !/favicon|net::ERR/i.test(String(l)),
);
check("K8 no errors in the console", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? `COOK_LEVEL: ${failed} FAILED` : "COOK_LEVEL: ALL PASS");
process.exit(failed ? 1 : 0);
