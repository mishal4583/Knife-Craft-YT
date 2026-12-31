/**
 * COOKED BY HAND (developer 2026-12-30: "ask players to mash it or mix it by themselves ... not just buttons, make all of it manual"), on the built game:
 *  H1 a player who makes the move the instruction shows (drag, pour, shake, stir, flip, tip, toss, garnish) cooks every kind of dish to three stars
 *  H2 a tap picks the food or the bottle up, says where it goes and moves nothing yet; a second tap on it puts it back (RULE CHANGE, developer 2026-12-31; it only said how)
 *  H6 the painted hand shows the moves on the first two dishes of the try-out (Levels 1 and 2 in the game) and never after
 *  KC_TAPS=1: H1 with taps only, the thing and then where it goes
 *  H3 food let go beside the pan goes back to its tray
 *  H4 the same with a real touch on a phone
 *  H5 no errors in the console
 * Run: KC_YOUTUBE_STANDIN=1 KC_COOK=1,2,3 KC_SIZE=390x844 [KC_TOUCH=1] [KC_PICS=1] node tools/e2e/cookhands.mjs
 */
import {
  launch,
  plant,
  seedSave,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
} from "./harness.mjs";
import { cookHand, cookTwoTaps } from "./hands.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const dishes = (process.env.KC_COOK || "1,2,3").split(",").map(Number);
const [w, h] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const touch = !!process.env.KC_TOUCH;
const save = seedSave({
  credits: 50_000,
  business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
  levelProgress: {
    currentLevelId: "level-20",
    highestUnlockedLevelId: "level-20",
    completedLevelIds: Array.from({ length: 19 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
page.kcTouch = touch;
await page.setViewport({
  width: w,
  height: h,
  deviceScaleFactor: 1,
  ...(touch ? { isMobile: true, hasTouch: true } : {}),
});
const q = (id) => `[data-testid="${id}"]`;
const state = () =>
  page.$eval(q("cook-game"), (e) => ({ hot: e.dataset.hot, plate: e.dataset.plate }));
let planted = false;
for (const dish of dishes) {
  const url = `${base}?cook=${dish}`;
  if (planted) await page.goto(url, { waitUntil: "domcontentloaded" });
  else await plant(page, save, url);
  planted = true;
  await page.waitForSelector(`${q("cook-game")}[data-ready="1"]`, { timeout: 30000 });
  await sleep(300);
  if (dish === dishes[0] && !touch) {
    // H2, H3 on the first food or bottle that is due
    const r = await page.$eval(".ck-now", (e) => {
      const b = e.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, id: e.dataset.testid };
    });
    const left = () => page.$eval(q(r.id), (e) => e.dataset.left);
    const was = await left();
    const at = () =>
      page.evaluate(() => ({
        said: document.querySelector('[data-testid="cook-guide"] [role="status"]').textContent,
        put: !!document.querySelector('[data-testid="cook-put"]'),
      }));
    await page.mouse.click(r.x, r.y);
    await sleep(150);
    const up = await at();
    if (process.env.KC_PICS) await shot(page, `cookhands-${dish}-${w}-picked`);
    check(
      "H2 a tap picks it up and says where it goes",
      (await left()) === was && up.put && /^Now tap the /.test(up.said),
      up,
    );
    await page.mouse.click(r.x, r.y);
    await sleep(150);
    const back = await at();
    check("H2b tapped again it is put back", (await left()) === was && !back.put, back);
    await page.mouse.move(r.x, r.y);
    await page.mouse.down();
    await page.mouse.move(r.x - 6, r.y - 12, { steps: 4 });
    const lifted = !!(await page.$(q("cook-held")));
    await page.mouse.move(12, h - 4, { steps: 6 }); // (under the trays, far from any pan or plate)
    await page.mouse.up();
    await sleep(150);
    check(
      "H3 let go beside it, it goes back",
      lifted && (await left()) === was && !(await page.$(q("cook-held"))),
      { lifted },
    );
  }
  const did = [];
  let hands = 0;
  const end = Date.now() + 70_000;
  let last = null;
  while (Date.now() < end) {
    hands += (await page.$(".ck-hand")) ? 1 : 0;
    last = await (process.env.KC_TAPS ? cookTwoTaps : cookHand)(page);
    if (last === "served") break;
    if (last) {
      did.push(last.replace("cook-", ""));
      if (process.env.KC_PICS) {
        await sleep(200);
        await shot(page, `cookhands-${dish}-${w}-${String(did.length).padStart(2, "0")}`);
      }
    }
    await sleep(last ? 60 : 90);
  }
  check(
    `H6 dish ${dish}: the hand ${dish <= 2 ? "shows the moves" : "is not shown"}`,
    dish <= 2 ? hands > 0 : hands === 0,
    hands,
  );
  const card = await page
    .waitForSelector(q("cook-result"), { timeout: 8000 })
    .then(() => page.$eval(q("cook-result"), (e) => ({ ...e.dataset })))
    .catch(() => null);
  if (!card) await shot(page, `cookhands-${dish}-stuck`);
  check(
    `${touch ? "H4" : "H1"} dish ${dish}: cooked ${process.env.KC_TAPS ? "with taps" : "by hand"}, three stars`,
    card?.stars === "3",
    {
      did: did.join(" "),
      stars: card?.stars,
      ...(card ? {} : await state().catch(() => ({}))),
    },
  );
}
const errors = (logs ?? []).filter(
  (l) => /error/i.test(String(l)) && !/favicon|net::ERR/i.test(String(l)),
);
check("H5 no errors in the console", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? `COOK_HANDS: ${failed} FAILED` : "COOK_HANDS: ALL PASS");
process.exit(failed ? 1 : 0);
