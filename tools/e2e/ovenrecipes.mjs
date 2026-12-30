// THE BREAD DISHES, FROM THE BOARD TO THE PLATE (bug document 1-3, 2026-12-29), restaurant build. Rewritten: the old list used the 250-level campaign's numbers and the oven film.
// Every dish that bakes is played as one order: cut, oven, stove, Knife Report. The bread keeps one shape all the way, and it is called toast only once it was toasted.
//   R1 the board has the painted loaf (country loaf or baguette), not the drawn stand-in
//   R2 the oven bakes slices of that very bread, as many as the served dish has; no video
//   R3 at the stove they lie on the plate first, called by what they are
//   R4 then the Knife Report; no money and no stock moved by the oven or the stove
//   R5 no console errors
// Choose with KC_DISHES (ids without camp-), KC_SIZE=1520x760. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  launch,
  boot,
  seedSave,
  readSave,
  shot,
  clickButton,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
} from "./harness.mjs";
import { ovenHand } from "./hands.mjs";
import { cookTap, geometryFromCanvas, playToReport } from "./solver.mjs";

const DISHES = {
  "garlic-bread": ["garlic", 2, "garlic bread"],
  "tomato-basil-toast": ["bread", 1, "toast"],
  "mushroom-bruschetta": ["bread", 1, "toast"],
  "bruschetta-for-the-house": ["bread", 2, "toast"],
  "bruschetta-trio": ["bread", 3, "toast"],
  "family-antipasto-for-two": ["bread", 2, "toast"],
  "avocado-baguette-toast": ["baguette", 3, "toast"],
  "baguette-rounds": ["baguette", 4, "toast"],
  "baguette-cheddar-rounds": ["cheddar", 3, "cheddar toast"],
  "baguette-crostini-prep": ["baguette", 3, "toast"],
  // (a cold board: its bread is not toasted)
  "peach-cheddar-board": [null, 4, "bread"],
};
// (RULE CHANGE, developer 2026-12-30: every step is made by hand, so each is a move of its own, hands.mjs)
const IN = "Slide the tray into the oven";
const STEPS = {
  ...Object.fromEntries(Object.keys(DISHES).map((d) => [d, [IN]])),
  "garlic-bread": [
    "Drop the garlic into the butter",
    "Mash the garlic into the butter",
    "Spread the garlic butter",
    IN,
  ],
  "baguette-rounds": ["Olive oil on the slices", IN],
  "baguette-crostini-prep": ["Olive oil on the slices", IN],
  "baguette-cheddar-rounds": [
    "Olive oil on the slices",
    ...Array(3).fill("Lay the cheddar on"),
    IN,
  ],
};
const ids = (process.env.KC_DISHES ?? "tomato-basil-toast,baguette-crostini-prep").split(",");
const [w, h] = (process.env.KC_SIZE ?? "390x844").split("x").map(Number);
let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const FOOD =
  "tomato cucumber bread garlic basil mozzarella mushroom baguette avocado lemon peach cheddar apple";
const seed = (id) =>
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
        FOOD.split(" ").map((x) => [
          x,
          { ingredientId: x, quantity: 9, unitCost: 0, purchaseDay: 1 },
        ]),
      ),
    },
    levelProgress: {
      currentLevelId: "level-4",
      highestUnlockedLevelId: "level-4",
      completedLevelIds: ["level-1", "level-2", "level-3"],
      campaignVersion: 4,
      tickets: { "level-4": [`camp-${id}`, `camp-${id}`] },
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
const { browser, page, logs } = await launch();
// (the browser forgets what it fetched after 250 files)
await page.evaluateOnNewDocument(() => performance.setResourceTimingBufferSize(5000));
const money = (s) => [
  s.credits,
  s.economyLedger.length,
  Object.values(s.business.inventory ?? {}).reduce((n, x) => n + (x.quantity ?? 0), 0),
];

for (const id of ids) {
  const [bread, slices, called] = DISHES[id];
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, seed(id));
  await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(500);
  for (let i = 0; i < 8 && !(await page.$("[data-game-viewport] canvas")); i++) {
    await clickButton(page, /^Open for service$/).catch(() => null);
    await sleep(500);
    await clickButton(
      page,
      /^(?:OPEN THE RESTAURANT|🚪 Open restaurant|START SERVICE|🔥 Start service)$/i,
    ).catch(() => null);
    await sleep(800);
  }
  await sleep(1500);
  const before = money(await readSave(page));
  const geom = await geometryFromCanvas(page);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => /start cooking/i.test(b.textContent))
      ?.click(),
  );
  await sleep(2600);
  await shot(page, `bread-${id}-1-board`);
  const painted = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((r) => /board\/(bread|baguette)\.webp/.test(r.name) && r.decodedBodySize > 0)
      .map((r) => r.name.split("/").pop()),
  );
  let halfway = false;
  const step = (sel) => playToReport(page, { geom, until: sel, maxMs: 110000 });
  const up = bread
    ? () => !!document.querySelector('[data-testid="oven-step"]')
    : () => !!document.querySelector('[data-testid="cook-step"]');
  const cut = await step(up);
  check(`R1 ${id}: the board has the painted loaf`, cut.stopped && painted.length > 0, painted);
  if (!cut.stopped) {
    await shot(page, `bread-${id}-stuck`);
    continue;
  }
  if (bread) {
    // R6 (2026-12-29, as the real recipe does it): what goes on before the oven, step by step on the counter
    const said = [];
    for (let k = 0; k < STEPS[id].length; k++) {
      await page.waitForSelector(".ov-grip:not([data-grip=none])", { timeout: 9000 });
      said.push(await page.$eval('[data-testid="oven-guide"]', (e) => e.innerText));
      await shot(page, `bread-${id}-1-tray-${k}`);
      await ovenHand(page);
      await sleep(k === STEPS[id].length - 2 ? 1100 : 420);
      if (k < STEPS[id].length - 1) await shot(page, `bread-${id}-1-tray-${k}b`);
    }
    check(
      `R6 ${id}: ${STEPS[id].length > 1 ? "dressed on the counter first" : "goes into the oven plain"}`,
      STEPS[id].every((t, k) => said[k]?.includes(t)) &&
        !(await page.$('[data-testid="oven-next"]')),
      said,
    );
    const seen = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 14000 && !(await page.$('[data-testid="cook-step"]'))) {
      const o = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="oven-step"]');
        if (!el) return null;
        return {
          bread: el.dataset.bread,
          n: el.querySelectorAll('[data-testid="oven-slice"]').length,
          stage: Number(el.dataset.stage),
          state: el.dataset.state,
          video: !!el.querySelector("video"),
        };
      });
      if (o) seen.push(o);
      if (o?.stage === 2 && o.state === "baking") await ovenHand(page);
      if (o?.stage > 1 && !halfway) {
        halfway = true;
        await shot(page, `bread-${id}-2-oven`);
      }
      await sleep(60);
    }
    const last = seen.filter((x) => x.state === "done").pop();
    check(
      `R2 ${id}: ${slices} slice(s) of the ${bread} bake, golden when taken out, no video`,
      last?.bread === bread && last.n === slices && last.stage === 2 && !last.video,
      last,
    );
  }
  await page.waitForSelector('[data-testid="cook-game"][data-ready="1"]', { timeout: 9000 });
  await sleep(300);
  const said = await page.evaluate(
    () => document.querySelector('[data-testid="cook-guide"]')?.textContent ?? "",
  );
  await shot(page, `bread-${id}-3-stove`);
  check(
    `R3 ${id}: "Lay the ${called} on the plate"`,
    said.includes(`Lay the ${called} on the plate`),
    said,
  );
  // the last look at the player's own plate, before the bell
  for (let i = 0; i < 160; i++) {
    const at = await page.evaluate(
      () => document.querySelector('[data-testid="cook-guide"]')?.textContent ?? "",
    );
    if (/bell/i.test(at)) break;
    await cookTap(page);
    await sleep(200);
  }
  await sleep(500);
  await shot(page, `bread-${id}-4-plate`);
  await cookTap(page);
  await sleep(1300);
  await shot(page, `bread-${id}-5-served`);
  const rest = await playToReport(page, { geom, maxMs: 30000 });
  await sleep(400);
  const after = money(await readSave(page));
  check(
    `R4 ${id}: the Knife Report, and nothing paid or used up`,
    rest.ok && `${before}` === `${after}`,
    {
      before,
      after,
    },
  );
}
const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/bridge|favicon|ERR_/.test(l));
check("R5 no console errors", errors.length === 0, errors.slice(0, 5));
await browser.close();
console.log(failed ? `\nBREAD DISHES E2E: ${failed} FAILURE(S)` : "\nBREAD DISHES E2E: ALL PASS");
process.exit(failed ? 1 : 0);
