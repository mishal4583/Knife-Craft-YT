// BROWSER TEST: the first-play tours inside the mini-games and the festival round (developer 2026-12-15; plan docs/planning/GAME-TOURS-PLAN-2026-12-15.md).
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/gametours.mjs   (against `npx vite preview --port 4173 --strictPort`)
//   G1  each of the eight mini-games shows its tour over the live board after the poster, the how-to card and any Start card: the real elements are lit
//       (every mark placed), every label and ring is inside the window
//   G2  the game is held while the tour is up (a running clock does not move) and goes on after the tap
//   G3  a tap closes it, Esc closes it (and is never preventDefault-ed), and it does not come back the same visit
//   G4  a game the player has already played has no tour
//   G5  the first festival round shows its tour when the round starts, and not for a later festival
//   G6  at 844x390 and 1280x720 (and 320x568) the tour fits: every label and ring inside the window, no sideways scroll
import { MOVED_IN_BUSINESS, PAIGE_QUIET, launch, seedSave, sleep, plant } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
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
  // (RULE CHANGE 2026-12-18: Dessert Run opens at 14 and its poster shows until 15; this save was at 19)
  "dessert-run": [14, { firstPlays: ["kitchen-dispatch"] }],
  "kitchen-dispatch": [40, {}],
};
const EXPECT = {
  stockroom: 2,
  inspection: 2,
  "fridge-sort": 2,
  "fridge-check": 2,
  sauce: 2,
  "car-park": 2,
  "dessert-run": 2,
  "kitchen-dispatch": 2,
};
// a running clock to read for the "held" check (the others only start on the first move)
const CLOCK = { inspection: "insp-timer", "kitchen-dispatch": "kd-time" };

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

const { browser, page } = await launch({ poster: true, pushPosters: true, coach: true });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 160));
});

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
/** Press the poster's button, then whatever how-to or Start button is in the way, until the tour is up (or give up). */
async function toTour(id, { poster = true } = {}) {
  await page.waitForSelector(q(`minigame-${id}`), { timeout: 8000 });
  // a game that has just opened puts its own poster up over the sheet; a tap on the tile would then only close it
  const upAlready = await page.$(`[data-testid="poster"][data-poster="next-mini-${id}"]`);
  if (!(poster && upAlready)) await page.click(q(`minigame-${id}`));
  if (poster) {
    await page.waitForSelector(q("poster-go"), { timeout: 15000 });
    await sleep(1200);
    await page.click(q("poster-go"));
  }
  for (let k = 0; k < 9; k++) {
    if (await page.$(q("coach"))) return true;
    await page.evaluate(() => {
      const skip = document.querySelector('[data-testid="fc-guide-skip"]');
      if (skip) return skip.click();
      const b = [...document.querySelectorAll("button")].find((x) =>
        /^(Got it|Let.s go!?|Let.s play!?|Start|Okay|OK)$/i.test((x.textContent ?? "").trim()),
      );
      if (b) b.click();
    });
    await sleep(1200);
  }
  return !!(await page.$(q("coach")));
}
const tourGeo = () =>
  page.evaluate(() => {
    const root = document.querySelector('[data-testid="coach"]');
    if (!root) return null;
    const win = root.getBoundingClientRect();
    const inside = (r) =>
      r.left >= win.left - 1 &&
      r.right <= win.right + 1 &&
      r.top >= win.top - 1 &&
      r.bottom <= win.bottom + 1;
    const marks = [...root.querySelectorAll('[data-testid="coach-mark"]')];
    const labels = marks.map((m) => m.querySelector(".kc-coach-label").getBoundingClientRect());
    const dump = marks.map((m, i) => ({
      t: m.querySelector(".kc-coach-label").textContent,
      l: [
        Math.round(labels[i].left),
        Math.round(labels[i].top),
        Math.round(labels[i].right),
        Math.round(labels[i].bottom),
      ],
      side: m.getAttribute("data-side"),
    }));
    // the ring's laid-out box (not its pulsing, scaled one): the lit box plus 7 px of padding, in the overlay's own units
    const rings = marks.map((m) => m.querySelector(".kc-coach-ring"));
    return {
      id: root.getAttribute("data-coach"),
      win: [Math.round(win.width), Math.round(win.height)],
      dump,
      marks: marks.length,
      labelsInside: labels.every(inside),
      ringsInside: rings.every(
        (r) =>
          r.offsetLeft >= -9 &&
          r.offsetTop >= -9 &&
          r.offsetLeft + r.offsetWidth <= root.offsetWidth + 9 &&
          r.offsetTop + r.offsetHeight <= root.offsetHeight + 9,
      ),
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
      tapW: Math.round(
        root.querySelector('[data-testid="coach-next"]').getBoundingClientRect().width,
      ),
    };
  });
const clockText = (testid) =>
  page.evaluate(
    (t) => document.querySelector(`[data-testid="${t}"]`)?.textContent?.replace(/\s+/g, " ").trim(),
    testid,
  );

// G1-G3 each mini-game
const bad = [];
let heldOk = [];
for (const id of Object.keys(SEED)) {
  try {
    await fresh(SEED[id][0], SEED[id][1]);
    const up = await toTour(id);
    await sleep(500);
    const geo = up ? await tourGeo() : null;
    if (
      !up ||
      !geo ||
      geo.id !== `tour-${id}` ||
      geo.marks !== EXPECT[id] ||
      !geo.labelsInside ||
      !geo.ringsInside ||
      geo.sideways
    ) {
      bad.push({ id, up, geo });
      continue;
    }
    if (CLOCK[id]) {
      const a = await clockText(CLOCK[id]);
      await sleep(2300);
      const b = await clockText(CLOCK[id]);
      await page.click(q("coach-next"));
      await sleep(300);
      const c = await clockText(CLOCK[id]);
      await sleep(2300);
      const d = await clockText(CLOCK[id]);
      heldOk.push({ id, held: a === b, runs: c !== d, a, b, c, d });
    } else await page.click(q("coach-next"));
    await sleep(500);
    if (await page.$(q("coach"))) bad.push({ id, why: "a tap did not close it" });
  } catch (e) {
    bad.push({ id, error: String(e).slice(0, 140) });
  }
}
check(
  "G1 each of the eight mini-games shows its tour over the live board, every mark placed, every label and ring inside the window",
  bad.length === 0,
  bad,
);
check(
  "G2 the game is held while the tour is up (a running clock does not move) and runs again after the tap",
  heldOk.length === 2 && heldOk.every((h) => h.held && h.runs),
  heldOk,
);

// G3 Esc closes it and is not prevented; the same visit never shows it again
{
  await fresh(...SEED.stockroom);
  await page.evaluate(() => {
    window.__escPrevented = [];
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") window.__escPrevented.push(e.defaultPrevented);
    });
  });
  const up = await toTour("stockroom");
  await sleep(500);
  await page.keyboard.press("Escape");
  await sleep(500);
  const closed = !(await page.$(q("coach")));
  const prevented = await page.evaluate(() => window.__escPrevented ?? []);
  // leave and open it again, in the same visit: the poster and the how-to come back (the game is still new), the tour does not
  await page.click(q("stock-pause")).catch(() => {});
  await sleep(800);
  let again = false;
  try {
    const up2 = await toTour("stockroom");
    again = up2;
  } catch {
    again = false;
  }
  check(
    "G3 Esc closes the tour (never preventDefault), and the same visit does not show it a second time",
    up && closed && prevented.every((p) => p === false) && !again,
    { up, closed, prevented, again },
  );
}

// G4 a game already played has no tour
{
  await fresh(40, { firstPlays: ["car-park"] });
  await page.waitForSelector(q("minigame-car-park"), { timeout: 8000 });
  await page.click(q("minigame-car-park"));
  let tour = false;
  for (let k = 0; k < 6; k++) {
    await sleep(1000);
    await page.evaluate(() => {
      const b = [...document.querySelectorAll("button")].find((x) =>
        /^(Let.s go!?|Got it)$/i.test((x.textContent ?? "").trim()),
      );
      if (b) b.click();
    });
    if (await page.$(q("coach"))) tour = true;
  }
  const inGame = !!(await page.$(q("car-park-game")));
  check("G4 a game the player has already played shows no tour", inGame && !tour, { inGame, tour });
}

// G5 the first festival round
{
  await fresh(12);
  await page.waitForSelector(q("mg-festival"), { timeout: 8000 });
  await sleep(1200);
  // the Car Park opens at this level, so its own "now open" poster is up first
  if (await page.$(q("poster-close"))) {
    await page.click(q("poster-close"));
    await sleep(700);
  }
  await page.click(q("mg-festival"));
  await page.waitForSelector(q("festival-play-burger"), { timeout: 15000 });
  // the festival list's own tutorial overlay (a different one) is up on a first visit
  await sleep(1200);
  if (await page.$(q("coach"))) {
    await page.click(q("coach-next"));
    await sleep(500);
  }
  await page.click(q("festival-play-burger"));
  await page.waitForSelector(q("poster-go"), { timeout: 15000 });
  await sleep(1200);
  await page.click(q("poster-go"));
  await page.waitForSelector(q("fest-start"), { timeout: 15000 });
  const before = !!(await page.$(q("coach")));
  await page.click(q("fest-start"));
  let up = false;
  for (let k = 0; k < 10 && !up; k++) {
    await sleep(700);
    up = !!(await page.$(q("coach")));
  }
  const geo = up ? await tourGeo() : null;
  const scoreA = await page.evaluate(
    () => document.querySelector('[data-testid="fest-score"]')?.textContent,
  );
  // the round is held by PauseManager, and the festival's own "Paused" card must stay away (it is the tour holding the round, not the player)
  const veilGone = !(await page.$(q("fest-paused")));
  await sleep(1500);
  if (up) await page.click(q("coach-next"));
  await sleep(500);
  const closed = !(await page.$(q("coach")));
  check(
    "G5 the first festival round shows its tour when the round starts (not before the Start card), its marks are placed and inside the window, and a tap goes on",
    !before &&
      up &&
      closed &&
      !!geo &&
      geo.id === "tour-festival" &&
      geo.marks === 3 &&
      geo.labelsInside &&
      geo.ringsInside &&
      veilGone,
    { before, up, geo, closed, scoreA, veilGone },
  );
}

// G6 sizes
{
  const bad6 = [];
  for (const [w, h] of [
    [844, 390],
    [1280, 720],
    [320, 568],
    [430, 900],
    [768, 1024],
  ]) {
    for (const id of ["stockroom", "kitchen-dispatch", "dessert-run"]) {
      try {
        await fresh(SEED[id][0], SEED[id][1], w, h);
        const up = await toTour(id);
        await sleep(500);
        const geo = up ? await tourGeo() : null;
        if (
          !up ||
          !geo ||
          geo.marks < 1 ||
          !geo.labelsInside ||
          !geo.ringsInside ||
          geo.sideways ||
          geo.tapW < 100
        )
          bad6.push({ size: `${w}x${h}`, id, up, geo });
      } catch (e) {
        bad6.push({ size: `${w}x${h}`, id, error: String(e).slice(0, 120) });
      }
    }
  }
  check(
    "G6 the tour fits at 320x568, 430x900, 768x1024, 844x390 and 1280x720: every label and ring inside the window, no sideways scroll",
    bad6.length === 0,
    bad6,
  );
}

check("G7 no console errors", errors.length === 0, errors.slice(0, 4));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
