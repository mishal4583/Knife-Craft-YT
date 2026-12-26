// BROWSER TEST: the PICTURE GUIDES (RULE CHANGE, developer 2026-12-26: three pictures and "Tap to play" instead of text cards, the pointing tour and ⓘ essays).
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/gameguides.mjs   (against `npx vite preview --port 4173 --strictPort`)
//   G1  each game opens its guide by itself after the poster: 3 pictures, every caption, number and picture inside the window, nothing overlapping, at 390x844,
//       320x568, 844x390, 1520x760 and 768x1024, no broken picture
//   G2  the game is held while the guide is up (its clock does not move) and goes on after the tap
//   G3  one tap (two where there is a second page) starts the game, the ? button opens the same guide again, Esc closes it (never preventDefault-ed)
//   G4  a game already won does not open its guide by itself, and its ? button still does
//   G5  the first festival round opens it when the round starts, holds the round without a "Paused" card, and the pause card has "How to play"
//   G6  dishwashing opens it on the first wash (Fridge Check's wrap round: fridgecheck.mjs T17)
//   ONLY=<id,id> runs some; pictures go to tools/e2e/out/guide-<id>-<size>.png
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  ROUTINE_DONE_DAY_1,
  OUT,
  launch,
  seedSave,
  sleep,
  plant,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const q = (id) => `[data-testid="${id}"]`;
const only = (process.env.ONLY || "").split(",").filter(Boolean);
const wanted = (id) => !only.length || only.includes(id);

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
/** Each game's guide, its ? button and (for the held check) a clock that runs without a move. */
const GUIDE = {
  stockroom: ["stock-guide", "stock-help"],
  inspection: ["insp-guide", "insp-help"],
  "fridge-sort": ["sort-guide", "sort-help"],
  "fridge-check": ["fc-guide", "fc-help"],
  sauce: ["sauce-guide", "sauce-howto"],
  "car-park": ["carpark-howto", "carpark-help"],
  "dessert-run": ["dr-guide", "dr-help"],
  "kitchen-dispatch": ["kd-guide", "kd-help", "kd-time"],
};
const SIZES = [
  [390, 844],
  [320, 568],
  [844, 390],
  [1520, 760],
  [768, 1024],
];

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

const { browser, page } = await launch({
  poster: true,
  pushPosters: true,
  coach: true,
  guides: true,
});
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
  // (it is due only while "Stock the shelves" was never played, and comes late on a slow start: wait for it, or it takes the tap meant for the card)
  await sleep(1200);
  await page
    .waitForSelector(q("coach-next"), { timeout: extra?.stockroomSort ? 6000 : 1500 })
    .catch(() => null);
  for (let i = 0; i < 4 && (await page.$(q("coach-next"))); i++) {
    await page.click(q("coach-next")).catch(() => null);
    await sleep(500);
  }
}
async function enter(id, { poster = true } = {}) {
  // on a slow start the game's own poster comes up before the sheet was opened (2026-12-26): then its button is the way in, and there is no card to wait for
  const own = `[data-testid="poster"][data-poster="next-mini-${id}"]`;
  await page.waitForSelector(`${q(`minigame-${id}`)}, ${own}`, { timeout: 8000 });
  const upAlready = await page.$(own);
  if (!(poster && upAlready)) await page.click(q(`minigame-${id}`));
  if (poster) {
    await page.waitForSelector(q("poster-go"), { timeout: 15000 });
    await sleep(900);
    await page.click(q("poster-go"));
  }
}
const geo = (testid) =>
  page.evaluate((t) => {
    const root = document.querySelector(`[data-testid="${t}"]`);
    if (!root) return null;
    const win = root.getBoundingClientRect();
    const box = (e) => e.getBoundingClientRect();
    const inside = (r) =>
      r.left >= win.left - 1 &&
      r.right <= win.right + 1 &&
      r.top >= win.top - 1 &&
      r.bottom <= win.bottom + 1;
    const hit = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
    const scenes = [...root.querySelectorAll(".kc-gg-scene")].map(box);
    const caps = [...root.querySelectorAll(".kc-gg-cap")].map(box);
    const words = [...root.querySelectorAll(".kc-gg-title, .kc-gg-goal, .kc-gg-continue")].map(box);
    const more = root.querySelector('[data-testid="guide-more"]');
    const parts = more ? [...more.querySelectorAll("section, li, h3, p")].map(box) : [];
    const all = [...scenes, ...caps, ...words];
    let overlap = 0;
    all.forEach((a, i) => all.forEach((b, j) => j > i && hit(a, b) && overlap++));
    if (more) parts.forEach((a) => words.forEach((b) => hit(a, b) && overlap++));
    return {
      steps: scenes.length,
      covers: Math.abs(win.width - innerWidth) < 2 && Math.abs(win.height - innerHeight) < 2,
      inside: [...all, ...parts].every(inside),
      overlap,
      broken: [...root.querySelectorAll("img")]
        .filter((i) => !i.complete || !i.naturalWidth)
        .map((i) => i.src.split("/").slice(-2).join("/")),
      smallest: Math.round(
        Math.min(
          ...[...root.querySelectorAll(".kc-gg-cap, .kc-gg-goal")].map(
            (e) => (parseFloat(getComputedStyle(e).fontSize) * win.width) / root.offsetWidth,
          ),
        ),
      ),
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
      tap: root.querySelector(".kc-gg-continue")?.textContent,
      pages: Number(root.dataset.pages),
    };
  }, testid);
const good = (g, steps = 3) =>
  !!g &&
  g.steps === steps &&
  g.covers &&
  g.inside &&
  !g.overlap &&
  !g.broken.length &&
  !g.sideways &&
  (steps === 0 || g.smallest >= 12);

/** The guide's pictures have all arrived (a slow computer: up to 8 s; a wrong name never arrives and is reported as broken). */
const loaded = (testid) =>
  page
    .waitForFunction(
      (t) =>
        [...document.querySelectorAll(`[data-testid="${t}"] img`)].every(
          (i) => i.complete && i.naturalWidth,
        ),
      { timeout: 8000 },
      testid,
    )
    .catch(() => null);

/** Every page at every size, with its picture; leaves the last page closed. */
async function sweep(id, testid) {
  const bad = [];
  let pages = 1;
  await loaded(testid);
  for (let p = 1; p <= pages; p++) {
    if (p > 1) await loaded(testid);
    for (const [w, h] of SIZES) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: w < 500 ? 2 : 1 });
      // (the scenes loop every 3.6 s: the picture is taken where the hand is on its piece)
      await sleep(550);
      await page.evaluate(() =>
        document.getAnimations().forEach((a) => {
          if ((a.animationName || "").startsWith("kc-gg-")) {
            a.pause();
            a.currentTime = /step|gg-in$/.test(a.animationName) ? 5000 : 1330;
          }
        }),
      );
      await sleep(60);
      const g = await geo(testid);
      pages = g?.pages ?? 1;
      await page.screenshot({
        path: `${OUT}out/guide-${id}${p > 1 ? "-page2" : ""}-${w}x${h}.png`,
      });
      await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
      // a second page is marks or shelf lives; the shelves' one is one more picture (the row that waits), Dessert Run's is three
      if (!good(g, p === 1 || id === "dessert-run" ? 3 : id === "stockroom" ? 1 : 0))
        bad.push({ id, p, size: `${w}x${h}`, g });
    }
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await sleep(300);
    await page.click(q(p < pages ? `${testid}-next` : `${testid}-ok`));
    await sleep(500);
  }
  if (await page.$(q(testid))) bad.push({ id, why: "the last tap did not close it" });
  return bad;
}
const text = (t) =>
  page.evaluate(
    (x) => document.querySelector(`[data-testid="${x}"]`)?.textContent?.replace(/\s+/g, " ").trim(),
    t,
  );

const bad = [];
const again = [];
const held = [];
await page.evaluateOnNewDocument(() => {
  window.__esc = [];
  window.addEventListener(
    "keydown",
    (e) => e.key === "Escape" && window.__esc.push(e.defaultPrevented),
  );
});
for (const id of Object.keys(GUIDE).filter(wanted)) {
  const [testid, help, clock] = GUIDE[id];
  try {
    await fresh(...SEED[id]);
    await enter(id);
    await page.waitForSelector(q(testid), { timeout: 15000 });
    await sleep(700);
    if (clock) {
      const a = await text(clock);
      await sleep(2300);
      held.push({ id, held: a === (await text(clock)), a });
    }
    bad.push(...(await sweep(id, testid)));
    if (clock) {
      const a = await text(clock);
      await sleep(2300);
      const b = await text(clock);
      held.push({ id, held: a !== b, a, b });
    }
    // past a Start card, if the game has one, then the ? button
    for (const s of ["insp-start", "sauce-start"]) if (await page.$(q(s))) await page.click(q(s));
    await sleep(500);
    await page.screenshot({ path: `${OUT}out/guide-${id}-game.png` });
    await page.click(q(help));
    await page.waitForSelector(q(testid), { timeout: 4000 });
    await sleep(500);
    await page.keyboard.press("Escape");
    await sleep(400);
    const esc = await page.evaluate(() => window.__esc);
    if ((await page.$(q(testid))) || !esc.length || esc.some(Boolean)) again.push({ id, esc });
  } catch (e) {
    bad.push({ id, error: String(e).slice(0, 160) });
    await page.screenshot({ path: `${OUT}out/guide-${id}-error.png` });
  }
}
if (Object.keys(GUIDE).some(wanted)) {
  check(
    "G1 every game opens its guide by itself: three pictures, all of it inside the window, at five sizes",
    !bad.length,
    bad,
  );
  if (wanted("kitchen-dispatch"))
    check(
      "G2 the van's clock waits behind the guide and runs after the tap",
      held.length === 2 && held.every((h) => h.held),
      held,
    );
  check(
    "G3 the ? button opens the same guide again and Esc closes it (never prevented)",
    !again.length,
    again,
  );
}

// the hardest inspection tier has the most marks on its second page
if (wanted("inspection-hard")) {
  await fresh(80, SEED.inspection[1]);
  await enter("inspection", { poster: false });
  if (await page.waitForSelector(q("poster-go"), { timeout: 2500 }).catch(() => null))
    await page.click(q("poster-go"));
  await page.waitForSelector(q("insp-guide"), { timeout: 15000 });
  await sleep(600);
  const b = await sweep("inspection-hard", "insp-guide");
  check(
    "G1b the hardest inspection tier: both pages fit at five sizes, every mark shown",
    !b.length,
    b,
  );
}

// G6 dishwashing, from the Pre-Service Check
if (wanted("dishwashing")) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  const s = saveAt(40, {
    supplies: {
      stock: {
        ...MOVED_IN_BUSINESS.supplies.stock,
        "dinner-plates": { units: 24, costBasis: 2400 },
        "dish-soap": { units: 2, costBasis: 3000 },
      },
    },
    restaurantSupplies: {
      soapPct: 60,
      cleanerPct: 60,
      washing: 0,
      dirty: { "dinner-plates": 3 },
      washedTotal: 0,
      washedKitchen: 0,
      used: {},
      brokenTotal: 0,
    },
    ...ROUTINE_DONE_DAY_1,
  });
  await plant(page, s, base);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(1500);
  for (let i = 0; i < 6 && !(await page.$(q("sink-wash"))); i++) {
    await page.evaluate(() => {
      const press = (re) =>
        [...document.querySelectorAll("button")]
          .find((b) => re.test(b.textContent.trim()))
          ?.click();
      if (document.querySelector('[data-testid="guide-card"]')) press(/Later/);
      else press(/Open for service$|Prepare$/);
    });
    await sleep(1300);
  }
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="sink-wash"] button')]
      .find((b) => /Wash/.test(b.textContent))
      ?.click(),
  );
  await page.waitForSelector(q("wash-guide"), { timeout: 8000 });
  await sleep(600);
  const b = await sweep("dishwashing", "wash-guide");
  await page.click(q("wash-help"));
  await sleep(400);
  const back = !!(await page.$(q("wash-guide")));
  check("G6 the first wash opens its guide, and the ? button brings it back", !b.length && back, {
    b,
    back,
  });
}

if (wanted("played")) {
  await fresh(40, {
    firstPlays: ["car-park", "kitchen-dispatch", "dessert-run"],
    carPark: { howto: true, bestLevel: 3 },
  });
  await enter("dessert-run", { poster: false });
  await page.waitForSelector(q("dr-help"), { timeout: 15000 });
  await sleep(1500);
  const none = !(await page.$(q("dr-guide")));
  await page.click(q("dr-help"));
  await sleep(500);
  check(
    "G4 a game already won opens no guide by itself; its ? button does",
    none && !!(await page.$(q("dr-guide"))),
    { none },
  );
}

if (wanted("festival")) {
  await fresh(12);
  await page.waitForSelector(q("mg-festival"), { timeout: 8000 }).catch(async (e) => {
    await page.screenshot({ path: `${OUT}out/guide-festival-error.png` });
    throw e;
  });
  await sleep(1200);
  if (await page.$(q("poster-close"))) {
    await page.click(q("poster-close"));
    await sleep(700);
  }
  await page.click(q("mg-festival"));
  await page.waitForSelector(q("festival-play-burger"), { timeout: 15000 });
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
  await sleep(800);
  const before = !!(await page.$(q("fest-guide")));
  await page.click(q("fest-start"));
  await page.waitForSelector(q("fest-guide"), { timeout: 20000 });
  await sleep(500);
  const veil = !!(await page.$(q("fest-paused")));
  const b = await sweep("festival", "fest-guide");
  await sleep(500);
  const runs = !(await page.$(q("fest-paused")));
  await page.click('[aria-label="Pause"]').catch(() => {});
  await sleep(500);
  const pauseHelp = !!(await page.$(q("fest-pause-help")));
  if (pauseHelp) await page.click(q("fest-pause-help"));
  await sleep(500);
  const reopened = !!(await page.$(q("fest-guide")));
  if (reopened) await page.click(q("fest-guide-ok"));
  await sleep(400);
  const stillPaused = !!(await page.$(q("fest-paused")));
  check(
    "G5 the first festival round opens the guide when it starts, holds the round with no Paused card, and Pause has How to play (the player's own pause stays)",
    !before && !veil && !b.length && runs && pauseHelp && reopened && stillPaused,
    { before, veil, b, runs, pauseHelp, reopened, stillPaused },
  );
}

// every other festival shows its own food: asked for from the intro's ? button
if (wanted("festivals")) {
  const b = [];
  for (const [n, id] of [
    [2, "pizza"],
    [6, "asian"],
    [9, "pasta"],
    [11, "bakery"],
  ]) {
    await plant(page, saveAt(91), `${base}?festival=${n}`);
    await page.waitForSelector(q("fest-help"), { timeout: 20000 });
    await sleep(1500);
    if (await page.$(q("fest-guide"))) b.push({ id, why: "opened by itself" });
    await page.click(q("fest-help"));
    await page.waitForSelector(q("fest-guide"), { timeout: 5000 });
    b.push(...(await sweep(`festival-${id}`, "fest-guide")));
  }
  check("G5b other festivals show their own food, from the intro's ? button", !b.length, b);
}

check("G7 no console errors", errors.length === 0, errors.slice(0, 4));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
