// CARD SWEEP at 890 x 500 and other short wide frames (developer 2026-12-16, "sweep the other cards at 890x500"): for each of the eight mini-games the cards a player meets
// before the game starts (the poster, the how-to card with each of its pages, the Start card) are opened at each size and MEASURED, not assumed: which element scrolls (a
// visible scroll container with vertical overflow, which hides content now that no scrollbar is drawn), which visible button is cut off by the window, whether the page
// scrolls sideways. Prints one line per game, size and step, and writes out/cardsweep-<game>-<w>x<h>-<step>.png. The exit code is 1 when anything scrolls or is cut off.
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/cardsweep.mjs [890x500 844x390 ...] [--game=<id>]   (against `npx vite preview --port 4173 --strictPort`)
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  shot,
  plant,
} from "./harness.mjs";

const q = (id) => `[data-testid="${id}"]`;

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
const SEED = {
  stockroom: [
    22,
    {
      stockroomSort: {
        crate: [
          { id: "tongs", sets: 2 },
          { id: "frying-pans", sets: 2 },
          { id: "sheet-pans", sets: 2 },
        ],
        seed: 1,
      },
    },
  ],
  inspection: [22, { ...DELIVERY, deliveryInspection: { seed: 1, inspected: 0 } }],
  "fridge-sort": [22, { ...DELIVERY, deliveryInspection: { seed: 1, inspected: 99, howto: 1 } }],
  "fridge-check": [30, { inventory: STOCK }],
  sauce: [30, {}],
  "car-park": [40, {}],
  "dessert-run": [19, {}],
  "kitchen-dispatch": [40, {}],
};
const saveAt = (n, extra) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      ...(extra ?? {}),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const only = process.argv.find((s) => s.startsWith("--game="))?.slice(7);
const arg = process.argv
  .slice(2)
  .filter((s) => /^\d+x\d+$/.test(s))
  .map((s) => s.split("x").map(Number));
const SIZES = arg.length ? arg : [[890, 500]];
const { browser, page } = await launch({ poster: true, pushPosters: true, coach: true });
async function fresh(n, extra, w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await plant(page, saveAt(n, extra), base);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(500);
  await page.waitForSelector(q("minigames-shortcut"), { timeout: 15000 });
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const c = document.querySelector('[data-testid="guide-card"]');
      if (!c) return true;
      [...c.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(900);
  }
  await sleep(700);
  await page.click(q("minigames-shortcut"));
  // the sheet's own tutorial overlay (a different one) may be up: this test is about the tours inside the games
  await sleep(1200);
  if (await page.$(q("coach"))) {
    await page.click(q("coach-next"));
    await sleep(500);
  }
}

const probe = () =>
  page.evaluate(() => {
    const vis = (e) => {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
    };
    // lists that belong to the Mini-games sheet itself are not part of a game's cards
    const scrollers = [...document.querySelectorAll("*")]
      .filter(
        (e) =>
          /(auto|scroll)/.test(getComputedStyle(e).overflowY) &&
          e.scrollHeight > e.clientHeight + 1 &&
          e.scrollHeight - e.clientHeight >= 8 && // (a horizontal strip with a few px of vertical slack is not a scrolling card)
          vis(e) &&
          !e.closest("[data-fit-scroll]") && // the intended floor mode: a card too short-windowed to shrink further scrolls its body, buttons in view
          !e.closest('[data-testid="minigames-sheet"]'),
      )
      .map((e) => ({
        id: e.getAttribute("data-testid") || "",
        cls: String(e.className).replace(/\s+/g, " ").slice(0, 60),
        over: e.scrollHeight - e.clientHeight,
        h: e.clientHeight,
      }));
    const cut = [...document.querySelectorAll("button")]
      .filter(vis)
      .map((b) => ({ b, r: b.getBoundingClientRect() }))
      .filter(
        ({ b, r }) =>
          !b.closest('[data-testid="minigames-sheet"]') &&
          (r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1),
      )
      .map(({ b, r }) => ({
        t: b.textContent.trim().slice(0, 22) || b.getAttribute("aria-label") || "(icon)",
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
      }));
    const dlg = [
      ...document.querySelectorAll(
        '[role="dialog"], [data-testid="poster-go"], [data-testid="coach"]',
      ),
    ].find(vis);
    const title = (
      document.querySelector('[data-testid="guide-card"], [role="dialog"]')?.innerText ?? ""
    )
      .replace(/\s+/g, " ")
      .slice(0, 38);
    return {
      scrollers,
      cut,
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
      coach: !!document.querySelector('[data-testid="coach"]'),
      poster: !!document.querySelector('[data-testid="poster-go"]'),
      sheet: !!document.querySelector('[data-testid="minigames-sheet"]'),
      title,
      dlg: !!dlg,
      floor: document.querySelectorAll("[data-fit-scroll]").length,
    };
  });
const rows = [];
const record = async (id, w, h, step) => {
  const m = await probe();
  await shot(page, `cardsweep-${id}-${w}x${h}-${step}`);
  rows.push({ id, w, h, step, ...m });
};
for (const [w, h] of SIZES) {
  for (const id of Object.keys(SEED)) {
    if (only && id !== only) continue;
    try {
      const [level, extra] = SEED[id];
      await fresh(level, extra, w, h);
      await page.waitForSelector(q(`minigame-${id}`), { timeout: 8000 });
      await page.click(q(`minigame-${id}`));
      let step = 0;
      try {
        await page.waitForSelector(q("poster-go"), { timeout: 12000 });
        await sleep(1300);
        await record(id, w, h, `${step++}-poster`);
        await page.click(q("poster-go"));
      } catch {
        // no poster for this game
      }
      for (let k = 0; k < 9; k++) {
        await sleep(1300);
        if (await page.$(q("coach"))) {
          await record(id, w, h, `${step++}-tour`);
          break;
        }
        await record(id, w, h, `${step++}-card`);
        await page.evaluate(() => {
          const skip = document.querySelector('[data-testid="fc-guide-skip"]');
          const next = [...document.querySelectorAll("button")].find((x) =>
            /^(Next|Got it|Let.s go!?|Let.s play!?|Start|Okay|OK)$/i.test(
              (x.textContent ?? "").trim(),
            ),
          );
          (next ?? skip)?.click();
        });
      }
    } catch (e) {
      rows.push({ id, w, h, step: "error", error: String(e).slice(0, 100) });
    }
  }
}
let flagged = 0;
for (const r of rows) {
  if (r.error) {
    flagged++;
    console.log(`ERR   ${r.id} ${r.w}x${r.h}: ${r.error}`);
    continue;
  }
  const bad = r.scrollers.length || r.cut.length || r.sideways;
  if (bad) flagged++;
  console.log(
    `${bad ? "FLAG " : "ok   "} ${r.id.padEnd(16)} ${r.w}x${r.h} ${String(r.step).padEnd(10)} "${r.title}"${r.scrollers.length ? ` SCROLLS ${JSON.stringify(r.scrollers)}` : ""}${r.cut.length ? ` CUT ${JSON.stringify(r.cut)}` : ""}${r.sideways ? " SIDEWAYS" : ""}${r.floor ? ` (floor-mode cards: ${r.floor})` : ""}`,
  );
}
console.log(`\n${flagged ? flagged + " FLAGGED" : "ALL CLEAR"} of ${rows.length} card views`);
await browser.close();
process.exit(flagged ? 1 : 0);
