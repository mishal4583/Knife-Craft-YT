/**
 * THE FESTIVAL'S HELP (developer 2026-12-24; docs/planning/FESTIVAL-DIFFICULTY-PLAN-2026-12-24.md), on the built game with the stand-in YouTube SDK:
 *  H1 the order card ticks what is on the plate, the plate wears its customer's number and the trays still needed glow
 *  H2 the star saver stops the round before a customer leaves, offers Patience and Freeze, and Patience used there keeps them
 *  H3 with no booster left it offers one ad, which gives Patience and goes on
 *  H4 "Keep cooking" (and Esc) goes on without one; H5 the final rush says so; the cards fit an upright phone, a small one and a landscape one
 *
 * Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/festivalhelp.mjs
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

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const save = seedSave({
  credits: 50_000,
  business: {
    ...MOVED_IN_BUSINESS,
    assistant: PAIGE_QUIET,
    sectionsSeen: ["shop", "inventory", "rack", "business"],
  },
  levelProgress: {
    currentLevelId: "level-20",
    highestUnlockedLevelId: "level-20",
    completedLevelIds: Array.from({ length: 19 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
const q = (id) => `[data-testid="${id}"]`;
const has = async (id) => !!(await page.$(q(id)));
const game = (name) => page.$eval(q("festival-game"), (e, n) => e.dataset[n], name);

async function start(query, w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await plant(page, save, `${base}${query}`);
  await page.waitForSelector(q("fest-start"), { timeout: 30000 });
  await sleep(600);
}
const go = async () => {
  await page.click(q("fest-start"));
  await page.waitForSelector(q("fest-bubble"), { timeout: 20000 });
};
const saver = (ms = 90_000) =>
  page.waitForSelector(q("fest-saver"), { timeout: ms, polling: 100 }).then(
    () => true,
    () => false,
  );
const card = () =>
  page.evaluate(() => {
    const veil = document.querySelector('[data-testid="fest-saver"]');
    const buttons = [...veil.querySelectorAll("button")].map((b) => {
      const r = b.getBoundingClientRect();
      return {
        id: b.dataset.testid,
        w: Math.round(r.width),
        h: Math.round(r.height),
        inside:
          r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1,
      };
    });
    return { buttons, text: veil.textContent.replace(/\s+/g, " ").trim() };
  });
const ids = (c) => c.buttons.map((b) => b.id);
const fits = (c) => c.buttons.every((b) => b.inside);

// H1
await start("?festival=1&stage=3");
check("H1a the start card says the order of the ingredients is free", await has("fest-any-order"));
await go();
await sleep(900);
const glow = () => page.$$eval(".fest-tray[data-needed]", (l) => l.map((e) => e.dataset.testid));
const before = await glow();
await page.click(q("fest-tray-bun"));
await sleep(400);
const after = await glow();
const made = await page.$$eval(`${q("fest-bubble")}[data-seat="0"] [data-made]`, (l) =>
  l.map((e) => e.dataset.item),
);
const number = await page
  .$eval(q("fest-plate-no-0"), (e) => e.textContent.trim())
  .catch(() => null);
await shot(page, "festivalhelp-order");
check(
  "H1 a tapped bun is ticked on the front card, its plate wears number 1, and the bun tray stops glowing while the rest still do",
  before.includes("fest-tray-bun") &&
    !after.includes("fest-tray-bun") &&
    after.length > 0 &&
    made.join() === "bun" &&
    number === "1",
  { before, after, made, number },
);

// H2: a strict stage, nobody served
await start("?festival=5&stage=2");
await go();
check("H2a the round stops by itself before anyone has left", await saver());
const lost = await game("lost");
let c = await card();
await shot(page, "festivalhelp-saver");
const still = await page.evaluate(async () => {
  const w = () => [...document.querySelectorAll(".fest-heart")].map((e) => e.innerHTML).join("");
  const a = w();
  await new Promise((r) => setTimeout(r, 900));
  return a === w();
});
check(
  "H2b it offers Patience, Freeze and Keep cooking, no ad while a booster is left; the customers' hearts stand still behind it",
  lost === "0" &&
    ["fest-saver-patience", "fest-saver-freeze", "fest-saver-close"].every((i) =>
      ids(c).includes(i),
    ) &&
    !ids(c).includes("game-ad-festival_rescue") &&
    fits(c) &&
    still,
  { lost, still, ...c },
);
await page.click(q("fest-saver-patience"));
await sleep(500);
const left = await page.$eval(q("fest-power-count-patience"), (e) => e.textContent.trim());
check(
  "H2c Patience used on the card: the card goes, the charge is spent, nobody left",
  !(await has("fest-saver")) && left !== "1" && (await game("lost")) === "0",
  { left },
);
const second = await saver();
c = second ? await card() : { buttons: [], text: "" };
check(
  "H2d the next time only Freeze is offered",
  second && ids(c).includes("fest-saver-freeze") && !ids(c).includes("fest-saver-patience"),
  ids(c),
);
if (second) await page.click(q("fest-saver-freeze"));

// H3
const third = await saver();
c = third ? await card() : { buttons: [], text: "" };
await shot(page, "festivalhelp-ad");
check(
  "H3a with none left it offers one ad and Keep cooking",
  third &&
    ids(c).includes("game-ad-festival_rescue") &&
    ids(c).includes("fest-saver-close") &&
    fits(c),
  c,
);
if (third) await page.click(q("game-ad-festival_rescue"));
await sleep(1500);
const ads = await page.evaluate(() => window.__yt?.ads ?? []);
check(
  "H3b the ad gives Patience at once and the round goes on, nobody lost",
  !(await has("fest-saver")) &&
    ads.filter((a) => a.startsWith("r:")).length === 1 &&
    (await game("lost")) === "0" &&
    (await game("paused")) === undefined,
  { ads, lost: await game("lost") },
);

// H4 + H5: small and landscape phones, closed by the button and by Esc, then on to the final rush
for (const [w, h, by] of [
  [320, 568, "button"],
  [740, 360, "escape"],
]) {
  await start("?festival=5&stage=2", w, h);
  await go();
  const up = await saver();
  c = up ? await card() : { buttons: [], text: "" };
  await shot(page, `festivalhelp-saver-${w}`);
  if (up && by === "button") await page.click(q("fest-saver-close"));
  if (up && by === "escape") await page.keyboard.press("Escape");
  await sleep(300);
  check(
    `H4 ${w} x ${h}: the card fits and ${by === "button" ? "Keep cooking" : "Esc"} goes on with every booster kept`,
    up &&
      fits(c) &&
      !(await has("fest-saver")) &&
      (await game("paused")) === undefined &&
      (await page.$eval(q("fest-power-count-patience"), (e) => e.textContent.trim())) === "1",
    c,
  );
}
await start("?festival=1&stage=2");
await go();
let rush = null;
for (let t = 0; t < 1500 && !rush && (await game("phase")) === "play"; t++) {
  if (await has("fest-saver-close")) await page.click(q("fest-saver-close")).catch(() => {});
  rush = await page.$eval(q("fest-rush"), (e) => e.textContent).catch(() => null);
  if (!rush) await sleep(100);
}
await sleep(500);
await shot(page, "festivalhelp-rush");
check("H5 the last three customers are announced", /Final rush!/.test(rush ?? ""), rush);

const errors = logs.filter((l) => !/favicon|ERR_FAILED|net::/.test(l));
check("H6 no console errors", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? `\n${failed} FAILED` : "\nFESTIVAL HELP E2E: ALL PASS");
process.exit(failed ? 1 : 0);
