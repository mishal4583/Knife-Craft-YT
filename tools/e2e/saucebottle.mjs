// The bottling stage's bottle (developer 2026-12-07: "the bottle is not sitting properly on the table, and while the page loads the bottle loads late"), restaurant build, real browser,
// with every Sauce Station picture slowed by 700 ms:
//   B1 the bottle is the PAINTED one (not the plain stand-in) from the first frame after "Bottle it" (the art is fetched while mixing)
//   B2 in a wide window the bottle's foot is on the steel counter of the picture (between its back and front edges) and above the Pour button, at every window shape
//   B3 upright (390 x 844) the bottle is painted from the first frame too
//   B4 no page errors
//   B5 wide: the bottling kitchen's own picture (game-sauce-station-bottle) was requested BEFORE "Bottle it" was pressed, not at that moment
// Prints PASS/FAIL per check and exits 1 on any failure. Needs KC_YOUTUBE_STANDIN=1.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  seedSave,
  sleep,
  openShortcut,
  shot,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const saveAt = (n, business = {}) =>
  seedSave({
    credits: 500_000,
    business: { ...MOVED_IN_BUSINESS, ...business },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
const tap = async (page, sel) => {
  const ok = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    el.click();
    return true;
  }, sel);
  await sleep(250);
  return ok;
};
const rect = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  }, sel);
const press = async (page, sel, hold = 60) => {
  const r = await rect(page, sel);
  if (!r) return false;
  await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.down();
  await sleep(hold);
  await page.mouse.up();
  await sleep(80);
  return true;
};
const root = (page) =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="sauce-station"]');
    return g
      ? {
          phase: g.dataset.phase,
          sauce: g.dataset.sauce,
          volume: Number(g.dataset.volume),
          blend: Number(g.dataset.blend),
          recipe: g.dataset.recipe,
        }
      : null;
  });
const tool = (page) =>
  page.evaluate(() => {
    const t = document.querySelector('[data-testid="sauce-tool"]');
    if (!t) return null;
    const r = t.getBoundingClientRect();
    const st = getComputedStyle(t).transform;
    let deg = null;
    if (st && st !== "none") {
      const m = st
        .match(/matrix\(([^)]+)\)/)?.[1]
        .split(",")
        .map(Number);
      if (m) deg = (Math.atan2(m[1], m[0]) * 180) / Math.PI;
    }
    return {
      held: t.dataset.held,
      tilt: Number(t.dataset.tilt),
      deg,
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      right: r.right,
    };
  });

const SIZES = [
  [1917, 916],
  [1366, 768],
  [1600, 1000],
  [1280, 720],
  [390, 844],
];
const out = [];
for (const [w, h] of SIZES) {
  const { browser, page, logs } = await launch();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.setRequestInterception(true);
  let artAt = null;
  page.on("request", (rq) => {
    if (/game-sauce-station-bottle/.test(rq.url()) && artAt === null) artAt = Date.now();
    if (/business\/sauce\//.test(rq.url())) setTimeout(() => rq.continue().catch(() => {}), 700);
    else rq.continue().catch(() => {});
  });
  await boot(page, saveAt(7, { sauceStation: { howto: 1 } }));
  await openShortcut(page, "inventory");
  await sleep(1500);
  await tap(page, '[data-testid="sauce-station-chip"]');
  await sleep(1500);
  await tap(page, '[data-testid="sauce-start"]');
  await sleep(500);
  const first = await page.evaluate(
    () =>
      [...document.querySelectorAll('[data-testid^="sauce-pantry-"][data-need]')][0]?.dataset
        .testid,
  );
  for (let i = 0; i < 3; i++) await press(page, `[data-testid="${first}"]`);
  await tap(page, '[data-testid="sauce-auto"]');
  await sleep(2500);
  await page.evaluate(() => document.querySelector('[data-testid="sauce-bottle-it"]')?.click());
  const clickedAt = Date.now();
  await sleep(60);
  const r = await page.evaluate(() => {
    const b = document.querySelector('[data-testid="sauce-bottling"] [data-testid="sauce-bottle"]');
    const br = b?.getBoundingClientRect();
    const btn = document.querySelector('[data-testid="sauce-pour"]')?.getBoundingClientRect();
    return {
      painted: !!b?.querySelector('[data-testid="sauce-bottle-liquid"]'),
      bottom: br ? br.bottom : null,
      top: br ? br.top : null,
      button: btn ? btn.top : null,
      W: innerWidth,
      H: innerHeight,
    };
  });
  await sleep(500);
  const r2 = await page.evaluate(() => {
    const br = document
      .querySelector('[data-testid="sauce-bottling"] [data-testid="sauce-bottle"]')
      ?.getBoundingClientRect();
    return br ? { bottom: br.bottom } : null;
  });
  const s = Math.max(r.W / 1600, r.H / 900),
    oy = r.H - 900 * s;
  const back = oy + 612 * s,
    front = oy + 768 * s;
  out.push({
    w,
    h,
    artEarly: artAt !== null && artAt < clickedAt - 500,
    ...r,
    bottom2: r2?.bottom,
    back: Math.round(back),
    front: Math.round(front),
    errors: logs.filter(
      (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
    ).length,
  });
  await browser.close();
}
console.log(JSON.stringify(out));
check(
  "B1 the painted bottle is there from the first frame (wide)",
  out.filter((o) => o.w > 500).every((o) => o.painted),
  out.filter((o) => o.w > 500 && !o.painted),
);
check(
  "B2 wide: the bottle's foot is on the steel counter and above the Pour button",
  out
    .filter((o) => o.w > 500)
    .every((o) => o.bottom2 >= o.back && o.bottom2 <= o.front && o.bottom2 <= o.button),
  out.filter(
    (o) => o.w > 500 && !(o.bottom2 >= o.back && o.bottom2 <= o.front && o.bottom2 <= o.button),
  ),
);
check(
  "B3 upright: the painted bottle is there from the first frame",
  out.filter((o) => o.w < 500).every((o) => o.painted),
  out.filter((o) => o.w < 500),
);
check(
  "B5 the wide bottling picture is requested before Bottle it is pressed",
  out.filter((o) => o.w > 500).every((o) => o.artEarly),
  out.map((o) => [o.w, o.artEarly]),
);
check(
  "B4 no page errors",
  out.every((o) => o.errors === 0),
  out.map((o) => o.errors),
);
const failed = results.filter((x) => !x.ok);
console.log(failed.length ? `${failed.length} FAILED` : `ALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
