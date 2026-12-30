/**
 * COOKED BY HAND (developer 2026-12-30: "ask players to mash it or mix it by themselves ... not just buttons, make all of it manual"), on the built game:
 *  H1 a player who makes the move the instruction shows (drag, pour, shake, stir, flip, tip, toss, garnish) cooks every kind of dish to three stars
 *  H2 a plain tap on food, a bottle, a pan or the plate does nothing but say how it is done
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
import { cookHand } from "./hands.mjs";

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
    await page.mouse.click(r.x, r.y);
    await sleep(150);
    const said = await page.$eval(q("cook-guide"), (e) => e.textContent);
    check(
      "H2 a tap does nothing but say how",
      (await left()) === was && /Drag|Hold|Shake|Rub/.test(said),
      said,
    );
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
  const end = Date.now() + 70_000;
  let last = null;
  while (Date.now() < end) {
    last = await cookHand(page);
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
  const card = await page
    .waitForSelector(q("cook-result"), { timeout: 8000 })
    .then(() => page.$eval(q("cook-result"), (e) => ({ ...e.dataset })))
    .catch(() => null);
  if (!card) await shot(page, `cookhands-${dish}-stuck`);
  check(`${touch ? "H4" : "H1"} dish ${dish}: cooked by hand, three stars`, card?.stars === "3", {
    did: did.join(" "),
    stars: card?.stars,
    ...(card ? {} : await state().catch(() => ({}))),
  });
}
const errors = (logs ?? []).filter(
  (l) => /error/i.test(String(l)) && !/favicon|net::ERR/i.test(String(l)),
);
check("H5 no errors in the console", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? `COOK_HANDS: ${failed} FAILED` : "COOK_HANDS: ALL PASS");
process.exit(failed ? 1 : 0);
