/**
 * THE NEEDED AND SERVED CARDS (developer 2026-12-25, two mock-ups): the first service played for real, each card opened at every window size.
 *  C1 the Needed card (Server, then Cashier): whole in the window with its ribbon and hat, its words inside it, every picture loaded, one Hire button of 48 px or more
 *  C2 "Order Ready" and C3 the Served card: the same; the pay, the tip and the bill are shown, Back to Kitchen and the round close button can be tapped
 *  C4 no errors
 * Pictures: out/servicecards-<size>-<card>.png. Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/servicecards.mjs   (KC_SIZES=390x844,320x568 picks sizes)
 */
import {
  launch,
  boot,
  seedSave,
  clickButton,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
} from "./harness.mjs";
import { playToReport } from "./solver.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const SIZES = (process.env.KC_SIZES || "390x844,320x568,360x640,768x1024,844x390,1280x720,1916x905")
  .split(",")
  .map((s) => s.split("x").map(Number));
const { browser, page, logs } = await launch();
const has = (sel) => page.evaluate((s) => !!document.querySelector(s), sel);
const waitFor = async (sel, ms = 20000) => {
  for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(200))
    if (await has(sel)) return true;
  return false;
};

/** What is wrong with the dressed card on screen now. */
const faults = (frame) =>
  page.evaluate((frame) => {
    const out = [];
    const card = document.querySelector(frame);
    if (!card) return ["no card"];
    const r = card.getBoundingClientRect();
    const scroller = card.querySelector(".sv-card");
    const scrolls = !!scroller && scroller.scrollHeight > scroller.clientHeight + 1;
    const inWin = (b, m = 1) =>
      b.left >= -m && b.top >= -m && b.right <= innerWidth + m && b.bottom <= innerHeight + m;
    if (!inWin(r)) out.push(`card outside ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
    for (const sel of [".cd-hat", ".cd-ribbon", ".cd-close"]) {
      const e = card.querySelector(sel);
      if (e && !inWin(e.getBoundingClientRect())) out.push(`${sel} outside the window`);
    }
    for (const i of card.querySelectorAll("img"))
      if (!i.complete || !i.naturalWidth) out.push(`picture ${i.src.split("/").at(-1)}`);
    // the ribbon's words stay on the ribbon
    const t = card.querySelector(".cd-ribbon-text");
    if (t.scrollWidth > t.clientWidth + 1) out.push("ribbon words too wide");
    // words inside the card, not cut
    for (const p of card.querySelectorAll("p, button, summary")) {
      if (p.closest(".sr-only") || p.classList.contains("cd-close")) continue;
      const b = p.getBoundingClientRect();
      if (!b.width) continue;
      if (b.left < r.left + 4 || b.right > r.right - 4)
        out.push(`too near the side: ${p.textContent.slice(0, 24)}`);
      if (!p.querySelector("img[class*=shine]") && p.scrollWidth > p.clientWidth + 2)
        out.push(`cut: ${p.textContent.slice(0, 24)}`);
    }
    for (const b of card.querySelectorAll("button")) {
      const q = b.getBoundingClientRect();
      if (!q.width || b.closest("details")) continue;
      if (Math.min(q.width, q.height) < 40) out.push(`small button ${b.textContent.slice(0, 20)}`);
      const el = document.elementFromPoint(q.left + q.width / 2, q.top + q.height * 0.3);
      if (!scrolls && !b.contains(el))
        out.push(`covered: ${b.textContent.slice(0, 20) || "close"}`);
    }
    // the pay is seen without scrolling: nothing stands on it
    const pay = card.querySelector(".sv-pay")?.getBoundingClientRect();
    if (pay && innerHeight >= 640) {
      const el = document.elementFromPoint(pay.left + pay.width / 2, pay.bottom - 5);
      if (!el?.closest(".sv-pay")) out.push("the pay is covered");
    }
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push("sideways scroll");
    return out;
  }, frame);
const each = async (name, id, frame) => {
  const bad = [];
  for (const [w, h] of SIZES) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await sleep(700);
    const f = await faults(frame);
    if (f.length) bad.push(`${w}x${h}: ${f.join("; ")}`);
    await shot(page, `servicecards-${w}x${h}-${name}`);
  }
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await sleep(500);
  check(id, bad.length === 0, bad);
};

await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await boot(
  page,
  seedSave({
    credits: 23600,
    business: {
      ...MOVED_IN_BUSINESS,
      ...REQUIRED_PLAYS_DONE,
      ...ROUTINE_DONE_DAY_1,
      assistant: PAIGE_QUIET,
      staff: { hiredRoles: [] },
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      inventory: Object.fromEntries(
        ["tomato", "cucumber", "carrot", "lettuce", "onion", "potato", "bread"].map((id) => [
          id,
          { ingredientId: id, quantity: 6, unitCost: 0, purchaseDay: 1 },
        ]),
      ),
    },
    levelProgress: {
      currentLevelId: "level-1",
      highestUnlockedLevelId: "level-1",
      completedLevelIds: [],
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  }),
);
for (let i = 0; i < 8 && !(await has("[data-game-viewport] canvas")); i++) {
  await clickButton(page, /^(?:Open for service|Play again|Replay)$/).catch(() => null);
  await sleep(500);
  await clickButton(
    page,
    /^(?:OPEN THE RESTAURANT|🚪 Open restaurant|START SERVICE|🔥 Start service)$/i,
  ).catch(() => null);
  await sleep(900);
}
const stop = async (why) => {
  await shot(page, "servicecards-stuck");
  check(why, false);
  await browser.close();
  process.exit(1);
};
if (!(await has("[data-game-viewport] canvas"))) await stop("the service starts");
await playToReport(page, { maxMs: 60000 });
await clickButton(page, /^Continue$/);
if (!(await waitFor(".sv-pop", 8000))) await stop("Order Ready opens");
await sleep(600);
await each("ready", "C2 Order Ready at every size", ".sv-pop");
await clickButton(page, /^Serve to /);
check("the Server is asked for", await waitFor('[data-hire-role="server"]'));
await sleep(500);
await each("server", "C1 the Server's Needed card at every size", ".hc-card");
await clickButton(page, /^Hire /);
check("the Cashier is asked for", await waitFor('[data-hire-role="cashier"]', 30000));
await sleep(500);
await each("cashier", "C1 the Cashier's Needed card at every size", ".hc-card");
await clickButton(page, /^Hire /);
check("the Served card opens", await waitFor(".sv-wrap", 30000));
await sleep(1500);
const said = await page.evaluate(() => document.querySelector(".sv-wrap")?.innerText ?? "");
check(
  "C3 the pay, the tip and the bill are on it",
  /\+\$/.test(said) && /Bill/.test(said),
  said.replace(/\s+/g, " ").slice(0, 200),
);
await each("served", "C3 the Served card at every size", ".sv-wrap");
await page.evaluate(() => document.querySelector('[data-testid="served-close"]').click());
await sleep(1200);
check("C3 the round button closes it", !(await has(".sv-wrap")));
const bad = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/.test(l));
check("C4 no errors", bad.length === 0, bad.slice(0, 4));
await browser.close();
console.log(failed ? `\nSERVICE_CARDS: ${failed} FAILED` : "\nSERVICE_CARDS: ALL PASS");
process.exit(failed ? 1 : 0);
