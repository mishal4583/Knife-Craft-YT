/**
 * THE BREAD DISHES BY HAND (developer 2026-12-30, a picture of the "Into the oven" button), on the built game, from the counter to the stove:
 *  B1 garlic is dropped in and mashed, butter spread, oil poured, cheddar laid on, the tray slid in, each by the player's own move, in the recipe's order
 *  B2 a tap drops the garlic in, lays the cheddar on and slides the tray (RULE CHANGE, developer 2026-12-31: a tap works as well as a drag); spreading and pouring stay in the hand, there it says how; half-spread bread keeps its butter when the spoon is let go
 *  B3 a pull in the golden window takes it out golden
 *  B6 with KC_TAKE=tap: a tap on the golden tray takes it out golden
 *  B4 every thing to take hold of is on the screen, at least 48 px; B5 no errors in the console
 * Run: KC_YOUTUBE_STANDIN=1 KC_DISHES=garlic-bread KC_SIZE=390x844 [KC_TOUCH=1] [KC_PICS=1] [KC_FILM=1] node tools/e2e/ovenhands.mjs
 */
import {
  launch,
  boot,
  seedSave,
  shot,
  clickButton,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
} from "./harness.mjs";
import { ovenHand } from "./hands.mjs";
import { geometryFromCanvas, playToReport } from "./solver.mjs";

const ORDER = {
  "garlic-bread": "garlic mash spread tray pull",
  "baguette-rounds": "oil tray pull",
  "baguette-cheddar-rounds": "oil cheddar cheddar cheddar tray pull",
  "tomato-basil-toast": "tray pull",
};
const ids = (process.env.KC_DISHES ?? "garlic-bread").split(",");
const [w, h] = (process.env.KC_SIZE ?? "390x844").split("x").map(Number);
const touch = !!process.env.KC_TOUCH;
let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const FOOD = "tomato bread garlic basil mozzarella baguette avocado lemon cheddar apple";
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
const oven = () =>
  page.evaluate(() => {
    const o = document.querySelector('[data-testid="oven-step"]');
    if (!o) return null;
    const g = o.querySelector(".ov-grip")?.getBoundingClientRect();
    return {
      ...o.dataset,
      said: o.querySelector('[data-testid="oven-guide"] b')?.textContent,
      result: o.querySelector('[data-testid="oven-result"]')?.textContent,
      // (its middle is on the screen, and there is enough of it for a finger)
      fits:
        !g ||
        (g.width >= 48 &&
          g.height >= 48 &&
          g.top + g.height / 2 < innerHeight &&
          g.left + g.width / 2 < innerWidth &&
          g.left + g.width / 2 > 0),
    };
  });
for (const id of ids) {
  // (the cutting is not what is tested: it is played upright, then the window turns)
  await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
  page.kcTouch = false;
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
  const geom = await geometryFromCanvas(page);
  const cut = await playToReport(page, {
    geom,
    until: () => !!document.querySelector('[data-testid="oven-step"]'),
    maxMs: 90000,
  });
  if (!(await page.$('[data-testid="oven-step"]'))) {
    await shot(page, `ovenhands-${id}-stuck`);
    check(`B0 ${id}: the oven opens after the last cut`, false, (cut.log ?? []).slice(-6));
    continue;
  }
  await page
    .waitForSelector('[data-testid="oven-step"][data-state="tray"]', { timeout: 9000 })
    .catch(() => null);
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(400);
  page.kcTouch = touch;
  await sleep(300);
  // B2: a tap
  const r = await page.$eval(".ov-grip", (e) => {
    const b = e.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  });
  const was = await oven();
  await page.mouse.click(r.x, r.y);
  await sleep(120);
  const tapped = await oven();
  const byTap = /garlic|cheddar|tray/.test(was.grip);
  check(
    `B2 ${id}: a tap ${byTap ? "does it" : "says how"}`,
    byTap
      ? tapped.grip !== was.grip
      : tapped.grip === was.grip && tapped.state === was.state && tapped.said !== was.said,
    [was.grip, tapped.grip, tapped.said],
  );
  const did = byTap ? [was.grip] : [];
  const bad = [];
  let film = !!process.env.KC_FILM;
  const camera = (async () => {
    for (let n = 100; film; n++) {
      await shot(page, `ovenfilm-${id}-${w}-${n}`).catch(() => null);
      await sleep(40);
    }
  })();
  let end = null;
  const until = Date.now() + 40000;
  while (Date.now() < until) {
    const o = await oven();
    if (!o) break;
    if (!o.fits) bad.push(o.grip);
    if (o.result) {
      end = o;
      break;
    }
    if (process.env.KC_PICS && o.grip !== "pull")
      await shot(page, `ovenhands-${id}-${w}-${did.length}`);
    // B6: a tap on the tray, once it is golden
    if (process.env.KC_TAKE === "tap" && o.grip === "pull") {
      if (o.zone === "golden") {
        const b = await page.$eval(".ov-grip", (e) => {
          const r = e.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        });
        await page.mouse.click(b.x, b.y);
        did.push("pull");
      }
      await sleep(40);
      continue;
    }
    const g = await ovenHand(page);
    if (g) did.push(g);
    if (g === "tray" && process.env.KC_PICS) {
      await sleep(1700);
      await shot(page, `ovenhands-${id}-${w}-in`);
    }
    await sleep(g ? 90 : 25);
  }
  film = false;
  await camera;
  if (process.env.KC_PICS) await shot(page, `ovenhands-${id}-${w}-out`);
  check(`B1 ${id}: every step by hand, in the recipe's order`, did.join(" ") === ORDER[id], did);
  check(`B3 ${id}: pulled out golden`, end?.zone === "golden", {
    zone: end?.zone,
    said: end?.result,
  });
  check(`B4 ${id}: what is to be moved is on the screen`, bad.length === 0, bad);
}
const errors = (logs ?? []).filter(
  (l) => /^(error|pageerror)/.test(l) && !/bridge|favicon|ERR_/.test(l),
);
check("B5 no errors in the console", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? `OVEN_HANDS: ${failed} FAILED` : "OVEN_HANDS: ALL PASS");
process.exit(failed ? 1 : 0);
