// POSTER SCREENSHOTS (developer 2026-12-14, "add a screenshot of the actual game play"): takes the pictures shown in the poster's gameplay window from the REAL
// game, never a mock-up, so a poster can only show what the player will really play. One landscape frame per festival (the third stage's board: nothing
// locked, the rival's name is not in the cropped part) and per mini-game, plus Quick Cut. Raw PNGs go to the cache folder (default D:/Cache/posterShots),
// then `python scripts/make-poster-shots.py` crops, shrinks and writes public/poster/shot-<id>.webp and the manifest.
//
//   KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/posterShots.mjs [festival|minigames|quickcut|all] [id,id...]
//
// Re-run it whenever the game's art changes; the posters follow. Prints one line per picture.
import fs from "node:fs";
import path from "node:path";
import { MOVED_IN_BUSINESS, PAIGE_QUIET, launch, seedSave, sleep, plant } from "./harness.mjs";

const OUT_DIR = process.env.KC_SHOTS_DIR || "D:/Cache/posterShots";
fs.mkdirSync(OUT_DIR, { recursive: true });
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const group = process.argv[2] || "all";
const only = process.argv[3] ? new Set(process.argv[3].split(",")) : null;
const q = (id) => `[data-testid="${id}"]`;

const saveAt = (n, extra = {}) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      ...(extra.business ?? {}),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

// every picture has the same shape (about 1.8 : 1) so the poster window never has to guess
const W = 1100;
const H = 610;
const { browser, page, logs } = await launch({ taster: false });
const done = [];

async function open(query, level = 40, w = W, h = H, save = saveAt(level)) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1.5 });
  await plant(page, save, `${base}${query}`);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 60000 },
  );
  await sleep(700);
}
async function take(id) {
  const file = path.join(OUT_DIR, `${id}.png`);
  await page.screenshot({ path: file });
  done.push(id);
  console.log("shot", id, `${(fs.statSync(file).size / 1024) | 0} KB`);
}
const wanted = (id) => !only || only.has(id);

// ---- the 15 festivals: the third stage's board, a few seconds in, guests at the counter
async function festivals() {
  const ids = [
    // the game's own order (FESTIVAL_EVENTS number 1-15). RULE FIX 2026-12-15: this list was in another order, so ten festivals' screenshots
    // showed a different festival's board; `?festival=<n>` is the game's number, so the names must follow it.
    "burger",
    "pizza",
    "sandwich",
    "breakfast",
    "street",
    "asian",
    "healthy",
    "bbq",
    "pasta",
    "seafood",
    "bakery",
    "indian",
    "mexican",
    "gourmet",
    "championship",
  ];
  for (let n = 1; n <= ids.length; n++) {
    const id = ids[n - 1];
    if (!wanted(`festival-${id}`)) continue;
    try {
      await open(`?festival=${n}&stage=3`);
      await page.waitForSelector(q("fest-start"), { timeout: 20000 });
      await page.click(q("fest-start"));
      await page.waitForSelector(q("fest-bubble"), { timeout: 15000 });
      await sleep(5200);
      await take(`festival-${id}`);
    } catch (e) {
      console.log("FAILED", `festival-${id}`, String(e).slice(0, 160));
    }
  }
}

// ---- the eight mini-games, each on its real board with its how-to card out of the way
const CRATE = ["tomato", "carrot", "cheddar", "apple", "salmon", "basil"];
const STOCK = Object.fromEntries(
  [...CRATE, "potato", "onion", "chicken", "lemon"].map((id) => [
    id,
    { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 },
  ]),
);
const DELIVERY = {
  inventory: STOCK,
  fridgeSort: {
    crate: CRATE,
    counts: { tomato: 3, carrot: 2, cheddar: 1, apple: 2, salmon: 1, basil: 1 },
    seed: 1,
  },
};
/** Press whatever how-to or coach button is in the way (never a game button). */
async function dismissHowTo() {
  for (let i = 0; i < 6; i++) {
    const hit = await page.evaluate(() => {
      const skip = document.querySelector('[data-testid="fc-guide-skip"]');
      if (skip) return (skip.click(), true);
      const b = [...document.querySelectorAll("button")].find((x) =>
        /^(Got it|Let.s go!?|Let.s play!?|Start|Okay|OK|Skip|Next|Continue)$/i.test(
          (x.textContent ?? "").trim(),
        ),
      );
      if (b) return (b.click(), true);
      return false;
    });
    if (!hit) break;
    await sleep(700);
  }
}
async function viaSheet(id, level, business) {
  await open("", level, W, H, saveAt(level, { business }));
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const c = document.querySelector('[data-testid="guide-card"]');
      if (!c) return true;
      [...c.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(600);
  }
  await sleep(500);
  await page.click(q("minigames-shortcut"));
  await page.waitForSelector(q("minigames-sheet"), { timeout: 10000 });
  await sleep(700);
  await page.evaluate(() => document.querySelector('[data-testid="coach-next"]')?.click());
  await sleep(300);
  await page.click(q(`minigame-${id}`));
  await sleep(2200);
  await dismissHowTo();
  await sleep(1400);
}
async function miniGames() {
  const jobs = {
    stockroom: () =>
      viaSheet("stockroom", 22, {
        stockroomSort: {
          crate: [
            { id: "tongs", sets: 2 },
            { id: "frying-pans", sets: 2 },
            { id: "sheet-pans", sets: 2 },
          ],
          seed: 1,
        },
      }),
    inspection: () =>
      viaSheet("inspection", 22, {
        ...DELIVERY,
        deliveryInspection: { seed: 1, inspected: 0, howto: 1 },
      }),
    "fridge-sort": () =>
      viaSheet("fridge-sort", 22, {
        ...DELIVERY,
        deliveryInspection: { seed: 1, inspected: 99, howto: 1 },
      }),
    "fridge-check": () => viaSheet("fridge-check", 30, { inventory: STOCK }),
    sauce: () => viaSheet("sauce", 30, {}),
    "car-park": async () => {
      await open("?carPark", 40);
      await sleep(1200);
      await dismissHowTo();
      await sleep(1600);
    },
    "dessert-run": async () => {
      await open("?dessertRun", 40);
      await sleep(1800);
    },
    "kitchen-dispatch": async () => {
      await open("?kitchenDispatch", 14);
      await sleep(1800);
      await dismissHowTo();
      await sleep(1500);
    },
  };
  for (const [id, run] of Object.entries(jobs)) {
    if (!wanted(`mini-${id}`)) continue;
    try {
      await run();
      await take(`mini-${id}`);
    } catch (e) {
      console.log("FAILED", `mini-${id}`, String(e).slice(0, 160));
    }
  }
}

// ---- Quick Cut: a run in progress
async function quickCut() {
  if (!wanted("quickcut")) return;
  try {
    await open("?quickCut", 40, 430, 900);
    await sleep(1500);
    // start it through its own button when the intro card is up
    const start = await page.$(q("rush-start"));
    if (start) await start.click();
    await sleep(7000);
    await take("quickcut");
  } catch (e) {
    console.log("FAILED quickcut", String(e).slice(0, 160));
  }
}

if (group === "all" || group === "festival") await festivals();
if (group === "all" || group === "minigames") await miniGames();
if (group === "quickcut") await quickCut(); // (not part of "all": the cutting board is plain, so the streak poster keeps its painted flame)
await browser.close();
console.log(`\n${done.length} picture(s) in ${OUT_DIR}`);
const bad = logs.filter((l) => !/favicon|ERR_FAILED|net::/.test(l));
if (bad.length) console.log("console:", bad.slice(0, 4));
