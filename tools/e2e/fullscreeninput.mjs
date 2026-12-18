// The pointer follows the window when it changes size (developer 2026-12-07: "in full screen the mouse or knife is not working, the knife stays at the same idle position").
// GameShell scales the whole game with CSS; Phaser's pointer scale (`displayScale`) was left at the OLD value after a resize (1.0 instead of 0.667 going from 1280x720 to
// 1920x1080), so every pointer position was read up to 1.5 x too far. Checked on the cutting canvas, which publishes `data-input-scale` (displayScale x, y, base w, h):
//   1 after each window change the pointer scale equals base size / on-screen canvas size (within 0.5 %)
//   2 the knife cuts after the changes (the first order's tomato)
//   3 no console errors
//   4 Endless Prep Rush (its own Phaser game; RULE CHANGE 2026-12-18: was Quick Cut, which ran on the same scene and was removed) fits its viewport in a wide window and keeps the same pointer scale (it came out 1.27 to 1.5 x too wide, found 2026-12-07)
import { launch, startFirstLevel, sleep, boot, seedSave } from "./harness.mjs";
import { geometryFromCanvas } from "./solver.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch({ nameCard: true });
const probe = () =>
  page.evaluate(() => {
    const c = document.querySelector("[data-game-viewport] canvas");
    const r = c.getBoundingClientRect();
    const [dx, dy, bw, bh] = (c.dataset.inputScale ?? "0,0,1,1").split(",").map(Number);
    return {
      dx,
      dy,
      wantX: bw / r.width,
      wantY: bh / r.height,
      rect: [Math.round(r.width), Math.round(r.height)],
    };
  });
const counted = () =>
  page.evaluate(() => (document.body.innerText.match(/(\d+)\/\d+ slice/i) ?? [])[1] ?? null);

await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
await startFirstLevel(page);
await sleep(1200);
const sizes = [
  [1920, 1080],
  [1917, 1076],
  [1280, 720],
  [1917, 916],
  [390, 844],
  [1920, 1080],
];
let allOk = true;
const seen = [];
for (const [w, h] of sizes) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(1300);
  const p = await probe();
  const ok = Math.abs(p.dx - p.wantX) < 0.005 && Math.abs(p.dy - p.wantY) < 0.005;
  allOk &&= ok;
  seen.push({ w, h, ok, ...p });
}
check(
  "1 the pointer scale follows every window change",
  allOk,
  seen.filter((s) => !s.ok),
);

const geom = await geometryFromCanvas(page);
const before = Number(await counted());
for (let i = 0; i < 4; i++) {
  const x = geom.CX - geom.HALF_W + (i * 2 * geom.HALF_W) / 3;
  await page.mouse.move(x, geom.CY - 100);
  await page.mouse.down();
  await page.mouse.move(x, geom.CY + 100, { steps: 8 });
  await page.mouse.up();
  await sleep(250);
}
const after = Number(await counted());
check("2 the knife still cuts after the window changes", after > before, { before, after });
const bad = logs.filter((l) => /error/i.test(l.type ?? l) && !/favicon/.test(String(l.text ?? l)));
check("3 no console errors", bad.length === 0, bad.slice(0, 3));

await boot(
  page,
  seedSave({
    credits: 500,
    levelProgress: {
      currentLevelId: "level-3",
      highestUnlockedLevelId: "level-3",
      completedLevelIds: ["level-1", "level-2"],
    },
    story: { introDone: true, milestoneMask: 127, finaleSeen: false },
  }),
);
// the tile is in the Kitchen's full list: "See all orders" first
await page.evaluate(() =>
  [...document.querySelectorAll("button")]
    .find((b) => /See all orders/.test(b.textContent))
    ?.click(),
);
await page.waitForSelector('[data-testid="prep-rush-tile"]', { timeout: 10000 });
await page.evaluate(() => document.querySelector('[data-testid="prep-rush-tile"]')?.click());
await page.waitForSelector('[data-testid="prep-rush-viewport"] canvas', { timeout: 30000 });
const quick = [];
for (const [w, h] of [
  [430, 900],
  [1917, 916],
  [1920, 1080],
  [1280, 720],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(1500);
  const q = await page.evaluate(() => {
    const v = document.querySelector('[data-testid="prep-rush-viewport"]');
    const c = v.querySelector("canvas");
    const a = c.getBoundingClientRect();
    const b = v.getBoundingClientRect();
    const [dx, , bw] = (c.dataset.inputScale ?? "0,0,1,1").split(",").map(Number);
    return {
      fits: Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2,
      scaleOk: Math.abs(dx - bw / a.width) < 0.005,
      canvas: [Math.round(a.width), Math.round(a.height)],
      viewport: [Math.round(b.width), Math.round(b.height)],
    };
  });
  quick.push({ w, h, ...q });
}
check(
  "4 Prep Rush fits its viewport and keeps the pointer scale at every window",
  quick.every((q) => q.fits && q.scaleOk),
  quick.filter((q) => !(q.fits && q.scaleOk)),
);
await browser.close();
process.exit(results.every((r) => r.ok) ? 0 : 1);
