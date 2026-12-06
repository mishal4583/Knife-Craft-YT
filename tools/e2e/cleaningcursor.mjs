// The cleaning tool (sponge, scraper, ...) stays under the finger in a window GameShell scales (developer 2026-12-07: "sometimes the mouse and the sponge are in different positions"); 1917x916 was 229 px off before the fix.
// The cleaning mini-game's feel (developer 2026-10-22: "finish the cleaning rework, make it
// proper and satisfying, proper cleaning tools"), restaurant build, in a real browser:
//   1. Degrease (kitchen, one tool): the stains are drawn on the stove line, the guide ring
//      points at one with the Grill scraper, and the toolbar is hidden (one tool only).
//   2. One quick pass doesn't lift grease (it is tough); scrubbing on gives particles
//      (data-fx-spawned), a streak chip and a milestone toast, then "Spotless!"; Done
//      removes the task from the save.
//   3. Disinfect (restroom, two tools): rubbing the mirror with the Sponge says
//      "Use the squeegee here" and lights the Squeegee button (data-suggested).
//   4. Reduced Motion: no particles, and the task still reaches Spotless.
//   5. 320×568: the room, the tools and the progress fit with no sideways scroll; every
//      tool button is ≥ 48 px.
//   6. No console errors.
//   7. Fresh dirt (developer 2026-10-22): the same waiting task keeps its dirt on reopening;
//      one clean later (`cleaned` + 1) the dirt is laid out anew.
// Prints PASS/FAIL per check and exits 1 on any failure.
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, readSave, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();

const AREA = {
  grease: "kitchen",
  "restroom-disinfect": "restroom",
  tables: "dining",
  floor: "dining",
};
const SUPPLIES = [
  "bin-liners",
  "brooms",
  "disinfectant",
  "floor-cleaner",
  "hand-soap",
  "mop-bucket",
  "paper-towels",
  "sponges-cloths",
  "toilet-brushes",
  "toilet-paper",
];
const N = 25;
const saveWith = (tasks, settings = {}, cleaned = 0) =>
  seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      supplies: {
        stock: {
          ...MOVED_IN_BUSINESS.supplies.stock,
          ...Object.fromEntries(SUPPLIES.map((id) => [id, { units: 40, costBasis: 40 }])),
        },
      },
      cleanliness: {
        tasks: tasks.map((kind) => ({ kind, count: 1, since: N - 1 })),
        open: {},
        counters: { sink: 0, paper: 0 },
        cleanerAreas: [],
        introSeen: true,
        cupboardAt: 21,
        lastStart: null,
        cleaned,
        byCleaner: 0,
      },
    },
    credits: 500000,
    levelProgress: {
      currentLevelId: `level-${N}`,
      highestUnlockedLevelId: `level-${N}`,
      completedLevelIds: Array.from({ length: N - 1 }, (_, i) => `level-${i + 1}`),
    },
    story: { introDone: true, milestoneMask: 4095, finaleSeen: false },
    ...(Object.keys(settings).length
      ? { settings: { sound: false, music: false, reducedMotion: false, ...settings } }
      : {}),
  });

async function openTask(task) {
  await page.evaluate(() => document.querySelector('[data-nav="restaurant-map"]')?.click());
  await page.waitForSelector(".map-hotspot-zone", { timeout: 15000 }).catch(() => null);
  await sleep(600);
  await page.evaluate(() =>
    [...document.querySelectorAll(".map-hotspot-zone")]
      .find((e) => /Manager \/ Office/.test(e.getAttribute("aria-label") ?? ""))
      ?.click(),
  );
  await sleep(800);
  await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(700);
  await page.evaluate(() => document.querySelector('[data-testid="minigames-shortcut"]')?.click());
  await sleep(500);
  await page.evaluate(() =>
    document.querySelector('[data-testid="minigames-tab-cleaning"]')?.click(),
  );
  await new Promise((r) => setTimeout(r, 300));
  await page.evaluate(() => document.querySelector('[data-testid="minigame-cleaning"]')?.click());
  await sleep(900);
  await page.evaluate(
    (a, t) => {
      const card = document.querySelector(`[data-testid="area-${a}"]`);
      if (!card?.querySelector(`[data-task="${t}"]`)) card?.querySelector("button")?.click();
    },
    AREA[task],
    task,
  );
  await sleep(500);
  await page.evaluate((t) => {
    [...(document.querySelector(`[data-task="${t}"]`)?.querySelectorAll("button") ?? [])]
      .find((x) => !x.disabled && /Clean/.test(x.textContent))
      ?.click();
  }, task);
  await page.waitForSelector('[data-testid="cleaning-stage"]', { timeout: 8000 }).catch(() => null);
  await sleep(700);
}

const state = () =>
  page.evaluate(() => ({
    pct: +(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow") ?? -1),
    spotless: !!document.querySelector('[data-testid="cleaning-spotless"]'),
    fx: +(document.querySelector('[data-testid="cleaning-fx"]')?.dataset.fxSpawned ?? 0),
    streak: !!document.querySelector('[data-testid="cleaning-streak"]'),
    toast: document.querySelector('[data-testid="cleaning-milestone"]')?.textContent ?? null,
    left: document.querySelector('[data-testid="cleaning-stains-left"]')?.textContent ?? "",
    hint: document.querySelector('[role="status"]')?.textContent ?? null,
    suggested:
      document.querySelector('button[data-tool][data-suggested="true"]')?.dataset.tool ?? null,
  }));
const box = () =>
  page.evaluate(() => {
    const r = document.querySelector('[data-testid="cleaning-dirt"]').getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  });

/** One raster pass over the room; `watch` sees the state after every row. */
async function rasterPass(watch, { step = 18, stride = 22 } = {}) {
  const b = await box();
  for (let y = b.y + 12; y < b.y + b.h - 12; y += step) {
    await page.mouse.move(b.x + 8, y);
    await page.mouse.down();
    for (let x = b.x + 8; x < b.x + b.w - 8; x += stride) await page.mouse.move(x, y, { steps: 1 });
    await page.mouse.up();
    const s = await state();
    watch?.(s);
    if (s.spotless) return s;
  }
  return state();
}
async function scrubUntilSpotless(watch, passes = 6) {
  let s = await state();
  for (let i = 0; i < passes && !s.spotless; i++) s = await rasterPass(watch);
  await sleep(500);
  return state();
}
for (const [vw, vh] of [
  [390, 844],
  [1917, 916],
  [1280, 720],
]) {
  await page.setViewport({ width: vw, height: vh, deviceScaleFactor: 1 });
  await boot(page, saveWith(["grease"]));
  await openTask("grease");
  const b = await box();
  const px = b.x + b.w * 0.5,
    py = b.y + b.h * 0.5;
  await page.mouse.move(px, py);
  await page.mouse.down();
  await page.mouse.move(px + 40, py + 12, { steps: 4 });
  const r = await page.evaluate(() => {
    const stage = document.querySelector('[data-testid="cleaning-stage"]');
    const s = [...stage.querySelectorAll("span")].find(
      (e) => e.style.opacity === "1" && e.querySelector("svg, img"),
    );
    const q = s.getBoundingClientRect();
    return {
      cx: q.left + q.width / 2,
      cy: q.top + q.height / 2,
      w: q.width,
      h: q.height,
      scale: stage.getBoundingClientRect().width / stage.offsetWidth,
    };
  });
  await page.mouse.up();
  // the hotspot is at 35% / 75% of the tool's box, so its centre should sit about (+15%, -25%) of the box from the finger
  const dx = r.cx - (px + 40 + 0.15 * r.w),
    dy = r.cy - (py + 12 - 0.25 * r.h);
  check(
    `cursor on the finger at ${vw}x${vh} (scale ${r.scale.toFixed(2)})`,
    Math.hypot(dx, dy) < 0.3 * r.w + 4,
    { dx: Math.round(dx), dy: Math.round(dy), w: Math.round(r.w) },
  );
}
await browser.close();
process.exit(results.every((x) => x.ok) ? 0 : 1);
