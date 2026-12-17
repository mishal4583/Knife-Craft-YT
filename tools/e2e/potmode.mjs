// Quick Cut, the POT version (developer 2026-12-16; src/game/config/potMode.ts, scenes/PrepRushScene.ts). Needs KC_YOUTUBE_STANDIN=1 and the default build; the pot is
// ON by default since 2026-12-17 (developer: the live page still showed the plate); the plain version is `?quickCut&pot=0` (or a VITE_YT_POT=0 build).
//   P1  `?quickCut&pot` opens the run, swiping the belt cuts (score goes up) and the run is not failed by missing;
//   P2  it fits and runs at 320x568, 390x844, 430x900, 360x800, 768x1024 and the wide 890x500 and 1280x720 (no sideways scroll, no page errors);
//   P3  the pot is painted where it should be: a copper pixel under the middle of the belt (and not on the plain `?quickCut&pot=0`, which keeps the plate);
//   P4  the whole run (30 s) ends on the "Nice cutting!" card, as before;
//   P6  the painted pieces (public/quick-cut-pot) all arrive after the start (every file answers 200) and the plain `?quickCut&pot=0` asks for none of them.
// Screenshots: out/potmode-<w>x<h>-<n>.png (look at them: the pot, the broth, the stars, the bucket, the steam).
import fs from "node:fs";
import { launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const save = seedSave({
  credits: 500,
  levelProgress: {
    currentLevelId: "level-3",
    highestUnlockedLevelId: "level-3",
    completedLevelIds: ["level-1", "level-2"],
  },
  story: { introDone: true, milestoneMask: 127, finaleSeen: false },
});
const box = () =>
  page.evaluate(() => {
    const r = document.querySelector('[data-testid="prep-rush-viewport"]').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
const hud = () =>
  page.evaluate(() => ({
    on: !!document.querySelector('[data-testid="quick-cut"]'),
    score: Number(
      (document.querySelector('[data-testid="rush-score"]')?.textContent ?? "").replace(/\D/g, ""),
    ),
    scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
async function stroke(x0, y0, x1, y1, steps = 8) {
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
    await sleep(12);
  }
  await page.mouse.up();
}
const swipe = async (fx) => {
  const b = await box();
  const x = b.x + b.w * fx;
  const y = b.y + b.h * 0.42;
  await stroke(x, y - b.h * 0.14, x, y + b.h * 0.14);
};
/** The scene marks its canvas `data-pot` (1 = the pot version) when a run starts (the canvas cannot be read back: it is WebGL). */
const potFlag = () =>
  page.evaluate(
    () => document.querySelector('[data-testid="prep-rush-viewport"] canvas')?.dataset.pot ?? null,
  );

await page.setViewport({ width: 430, height: 900 });
await boot(page, save);
const origin = new URL(page.url()).origin;

// P3 first, on the plain address: the plate version has no pot
await page.goto(`${origin}/?quickCut&pot=0`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(1500);
const plain = await potFlag();
await shot(page, "potmode-plain-430x900");

await page.goto(`${origin}/?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(1500);
const potted = await potFlag();
check(
  "P3 `?quickCut` runs the pot version (the canvas says so) and `?quickCut&pot=0` keeps the plate",
  potted === "1" && plain === "0",
  { potted, plain },
);
await shot(page, "potmode-430x900-0");

// P1: swipe across the belt
for (let i = 0; i < 24; i++) {
  await swipe(0.25 + (i % 5) * 0.12);
  await sleep(150);
}
const h1 = await hud();
await shot(page, "potmode-430x900-1");
for (let i = 0; i < 12; i++) {
  await swipe(0.3 + (i % 4) * 0.13);
  await sleep(250);
}
await shot(page, "potmode-430x900-2");
check("P1 swiping across the belt cuts the foods (score goes up)", h1.on && h1.score > 0, h1);

// P2: sizes
const sizes = [
  [320, 568],
  [360, 800],
  [390, 844],
  [768, 1024],
  [890, 500],
  [1280, 720],
];
const bad = [];
for (const [w, h] of sizes) {
  await page.setViewport({ width: w, height: h });
  await page.goto(`${origin}/?quickCut`, { waitUntil: "networkidle0" });
  await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
  await sleep(1200);
  for (let i = 0; i < 10; i++) {
    await swipe(0.3 + (i % 4) * 0.13);
    await sleep(200);
  }
  await sleep(600);
  const s = await hud();
  await shot(page, `potmode-${w}x${h}-1`);
  if (!s.on || s.scroll > 0) bad.push({ w, h, ...s });
}
check("P2 it runs and fits at every size (no sideways scroll)", bad.length === 0, bad);

// P4: a whole run ends on the result card
await page.setViewport({ width: 430, height: 900 });
await page.goto(`${origin}/?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
for (let i = 0; i < 40; i++) {
  await swipe(0.3 + (i % 5) * 0.1);
  await sleep(220);
}
await page.waitForSelector('[data-testid="rush-results"]', { timeout: 40000 });
await sleep(500);
await shot(page, "potmode-results");
const res = await page.evaluate(() =>
  document.querySelector('[data-testid="rush-results"]').innerText.replace(/\s+/g, " "),
);
check("P4 the run ends on the 'Nice cutting!' card as before", /Nice cutting!/.test(res), res);

// P6: the painted pieces arrive (in the background, after the start) and only for the pot version
const wanted = fs
  .readdirSync(new URL("../../public/quick-cut-pot/", import.meta.url))
  .filter((f) => f.endsWith(".webp"))
  .map((f) => f.slice(0, -5))
  // RULE CHANGE (developer 2026-12-17, load audit): only the backdrop this window needs is fetched (an upright window: not the wide kitchen), and the pieces are asked for when
  // Quick Cut's screen opens, before the first touch (potMode.ts `warmPotArt`); the other backdrop is fetched only if the window turns (PrepRushScene `ensureBackdrop`).
  .filter((n) => n !== "backdrop-wide");
const got = new Map();
page.on("response", (r) => {
  const m = r.url().match(/quick-cut-pot\/([\w-]+)\.webp/);
  if (m) got.set(m[1], r.status());
});
await page.goto(`${origin}/?quickCut&pot=0`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(2500);
const plainAsked = got.size;
await page.goto(`${origin}/?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(4000);
// 200, or 304 when the browser already holds the file from an earlier load of this run: asked for and not failed
const missing = wanted.filter((n) => !(got.get(n) < 400));
check(
  "P6 all the painted pieces are fetched (no failure) for the pot, none for the plain Quick Cut",
  plainAsked === 0 && wanted.length > 20 && missing.length === 0 && !got.has("backdrop-wide"),
  { plainAsked, wanted: wanted.length, missing, wideAsked: got.has("backdrop-wide") },
);

const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("P5 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
