// "WATCH AN AD TO CONTINUE" (developer 2026-12-20; scripts/continue-ads-qa.mts, docs/planning/GAME-ADS-AUDIT-2026-12-19.md section 5), restaurant build, the stand-in ytgame
// answers every rewarded request with true and records it in window.__yt.ads.
//   C1 Dessert Run, a jam on the FIRST try of a plate that is not a required play: the card offers "continue" at once; taking it asks for its own placement, the
//      round plays on (no jam card), and nothing about the plate resets
//   C2 a festival round (not the required one, not coached): a power-up used up shows "Watch ad"; taking it asks for its own placement and gives ONE more charge;
//      a second refill of the same power in the same round is not offered
//   C3 no console errors
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/continueads.mjs
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  shot,
  SAVE_KEY,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const saveAt = (n) =>
  seedSave({
    credits: 50_000,
    business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page, logs } = await launch();
const errors = [];
page.on("pageerror", (e) => {
  errors.push(String(e).slice(0, 160));
  console.log("PAGEERROR", String(e).slice(0, 300));
});
const GAME = '[data-testid="dessert-run-game"]';

async function open(level, w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
  await page.goto(`${base}?dessertRun=${level}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.bridge, { timeout: 20000 });
  await page.evaluate(
    async (s, key) => {
      localStorage.clear();
      await window.bridge.storage.set([key], [JSON.stringify(s)]);
    },
    saveAt(level),
    SAVE_KEY,
  );
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(GAME, { timeout: 20000 });
  // The Playgama loading overlay covers the screen for the first moments; taps before it goes miss.
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    {
      timeout: 20000,
    },
  );
  await sleep(300);
}
const attr = (name) => page.$eval(GAME, (e, n) => e.dataset[n], name);
const text = (id) => page.$eval(`[data-testid="${id}"]`, (e) => e.textContent);
const served = async () => Number((await text("dr-count")).split("/")[0]);
async function laneClick(lane, lanes = 3) {
  const box = await (await page.$('[data-testid="dr-canvas"]')).boundingBox();
  const w = (540 - 32 - 8 * (lanes - 1)) / lanes;
  const sx = 16 + lane * (w + 8) + w / 2;
  await page.mouse.click(box.x + (sx / 540) * box.width, box.y + (805 / 960) * box.height);
}
/** Careless play: tap every lane over and over until a result card shows or the time is up. */
async function carelessUntilResult(lanes, ms = 120_000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if ((await attr("phase")) !== "play") return attr("phase");
    for (let l = 0; l < lanes; l++) {
      // a jam can land between two taps: the next tap would hit the card's Leave, so look before every one
      if ((await attr("phase")) !== "play") break;
      await laneClick(l, lanes);
    }
    await sleep(120);
  }
  return "timeout";
}
async function setSpeed(times) {
  for (let i = 0; i < 3 && (await text("dr-speed")).trim() !== `×${times}`; i++)
    await page.click('[data-testid="dr-speed"]');
}

const q = (id) => `[data-testid="${id}"]`;
const askedAds = () => page.evaluate(() => window.__yt?.ads ?? []);

// C1: Dessert Run at Level 91 (five lanes, jams under careless play); Dessert Run's first plate is a required play only before Level 15, so Level 91 is free play
await open(91);
await setSpeed(4);
let jammed = false;
for (let t = 0; t < 8 && !jammed; t++) {
  const phase = await carelessUntilResult(5);
  if (phase === "jam") jammed = true;
  else if (phase === "won") {
    await page.click(q("dr-next"));
    await sleep(400);
  } else break;
}
const offered = jammed && (await page.$(q("game-ad-dessert_run_help"))) !== null;
const jamsBefore = jammed ? await attr("phase") : null;
let afterPhase = null;
let asked = [];
if (offered) {
  await shot(page, "continueads-1-jam");
  await page.click(q("game-ad-dessert_run_help"));
  await sleep(1500);
  asked = await askedAds();
  afterPhase = await attr("phase");
}
check(
  "C1 a jam on the first try offers 'continue'; taking it asks for its own placement and the round plays on",
  jammed &&
    offered &&
    asked.some((a) => String(a).includes("dessert_run_help")) &&
    afterPhase === "play",
  { jammed, offered, jamsBefore, afterPhase, asked },
);

// C2: festival power-ups
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const fSave = seedSave({
  credits: 2_000_000,
  business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
  levelProgress: {
    currentLevelId: "level-14",
    highestUnlockedLevelId: "level-14",
    completedLevelIds: Array.from({ length: 13 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
await page.goto(`${base}?festival=2&stage=1`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.bridge, { timeout: 20000 });
await page.evaluate(
  async (s, key) => {
    localStorage.clear();
    await window.bridge.storage.set([key], [JSON.stringify(s)]);
  },
  fSave,
  SAVE_KEY,
);
await page.reload({ waitUntil: "networkidle0" });
await page.waitForSelector(q("fest-start"), { timeout: 20000 });
await page.waitForFunction(
  () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
  { timeout: 20000 },
);
await sleep(1500);
await page.click(q("fest-start"));
const count = (id) =>
  page.$eval(q(`fest-power-count-${id}`), (e) => e.textContent.trim()).catch(() => null);
// customers arrive after about half a second; a power that finds nobody waiting hints and keeps its charge
let spent = false;
for (let i = 0; i < 40 && !spent; i++) {
  await sleep(500);
  await page.click(q("fest-power-patience")).catch(() => null);
  spent = (await count("patience")) !== "1";
}
const label = await page
  .$eval(q("fest-power-patience"), (e) => e.textContent.replace(/\s+/g, " ").trim())
  .catch(() => null);
const countShown = await count("patience");
await shot(page, "continueads-2-power-used");
const offeredPower = spent && countShown === "▶" && /Watch ad/.test(label ?? "");
let afterCount = null;
let askedPower = [];
if (offeredPower) {
  await page.click(q("fest-power-patience"));
  await sleep(1500);
  askedPower = await askedAds();
  afterCount = await count("patience");
}
const again = await page
  .$eval(q("fest-power-count-patience"), (e) => e.textContent.trim())
  .catch(() => null);
// use the bought charge: the offer must not come back for this power this round
await page.click(q("fest-power-patience")).catch(() => null);
await sleep(600);
const secondOffer = await count("patience");
check(
  "C2 a used-up power-up shows 'Watch ad'; taking it asks for its own placement and gives one more charge; no second refill that round",
  spent &&
    offeredPower &&
    askedPower.some((a) => String(a).includes("festival_power")) &&
    afterCount === "1" &&
    secondOffer !== "▶",
  { spent, label, countShown, afterCount, again, secondOffer, askedPower },
);
check("C3 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `FAILED ${bad.length}` : "CONTINUEADS: ALL PASS");
process.exit(bad.length ? 1 : 0);
