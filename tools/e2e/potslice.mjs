// Quick Cut, the POT version's slicing (developer 2026-12-17: "the ingredients can be cut multiple times and sliced or diced to different sizes like in Fruit Ninja";
// src/game/quickCut/slice.ts, scenes/PrepRushScene.ts). Needs KC_YOUTUBE_STANDIN=1 and the default build.
//   S1  a cut food leaves pieces in the air (data-pieces on the canvas), and a swipe through them cuts them again (data-reslices goes up);
//   S2  the pieces are bounded (never over 40 alive, even when the player scribbles over the whole board) and all gone when the run ends;
//   S3  no page errors.
// Screenshot: out/potslice-1.png (the cartoon, peeled foods and the pieces in the air).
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
await page.setViewport({ width: 1280, height: 720 });
await boot(page, save);
const origin = new URL(page.url()).origin;
await page.goto(`${origin}/?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(1500);
const box = () =>
  page.evaluate(() => {
    const r = document.querySelector('[data-testid="prep-rush-viewport"]').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
const state = () =>
  page.evaluate(() => {
    const d = document.querySelector('[data-testid="prep-rush-viewport"] canvas')?.dataset ?? {};
    return {
      has: !!document.querySelector('[data-testid="prep-rush-viewport"] canvas'),
      pot: d.pot,
      pieces: Number(d.pieces ?? 0),
      reslices: Number(d.reslices ?? 0),
      piecetex: Number(d.piecetex ?? 0),
      landed: Number(d.landed ?? 0),
      prepared: Number(d.prepared ?? 0),
    };
  });
async function stroke(x0, y0, x1, y1, steps = 8) {
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
    await sleep(10);
  }
  await page.mouse.up();
}
const b = await box();
let maxPieces = 0;
const texMismatch = [];
let shotTaken = false;
let s = await state();
for (let i = 0; i < 40 && s.reslices < 1; i++) {
  // cut at a few places along the belt, then sweep the board both ways while the pieces are in the air
  const x = b.x + b.w * (0.2 + (i % 6) * 0.07);
  await stroke(x, b.y + b.h * 0.3, x + 6, b.y + b.h * 0.62);
  for (let k = 0; k < 4; k++) {
    const y = b.y + b.h * (0.3 + 0.12 * k);
    await stroke(b.x + b.w * 0.2, y, b.x + b.w * 0.95, y + 20);
    const st = await state();
    maxPieces = Math.max(maxPieces, st.pieces);
    if (!shotTaken && st.pieces >= 2) {
      await shot(page, "potslice-1");
      shotTaken = true;
    }
  }
  s = await state();
}
check(
  "S1 a cut food leaves pieces in the air and a swipe through them cuts them again",
  s.pot === "1" && maxPieces >= 2 && s.reslices >= 1,
  { ...s, maxPieces },
);

// S2: scribble over everything for a while; the pieces stay bounded
for (let i = 0; i < 40; i++) {
  await stroke(
    b.x + b.w * 0.15,
    b.y + b.h * (0.2 + (i % 8) * 0.07),
    b.x + b.w * 0.95,
    b.y + b.h * (0.25 + ((i * 3) % 8) * 0.07),
    10,
  );
  const st = await state();
  maxPieces = Math.max(maxPieces, st.pieces);
  if (st.piecetex !== st.pieces) texMismatch.push({ pieces: st.pieces, piecetex: st.piecetex });
}
await sleep(1500);
await shot(page, "potslice-2");
// let the run end (30 s): keep sampling, the last sample taken while the canvas still exists is the scene's final state
let end = await state();
const t0 = Date.now();
while (Date.now() - t0 < 45000) {
  const st = await state();
  if (st.has) end = st;
  if (
    !st.has ||
    /Nice cutting|Play again/i.test(await page.evaluate(() => document.body.innerText))
  )
    break;
  await sleep(250);
}
check(
  "S2 pieces are bounded (40 at most) and none remain after the run",
  maxPieces <= 40 && end.pieces === 0,
  { maxPieces, end },
);
check(
  "S2b every piece has exactly one small texture while it lives (no leak), and none are left after the run",
  texMismatch.length === 0 && end.piecetex === 0,
  { texMismatch: texMismatch.slice(0, 3), end },
);
check(
  "S2c every food that was cut filled the pot exactly once (landed = prepared), even those still in the air when the run ended",
  end.prepared > 0 && end.landed === end.prepared,
  { end },
);
// S4: Reduced motion (no flight): the pot still fills once for every food cut, and no piece stays
await page.goto(`${origin}/?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await page.evaluate(() => document.documentElement.classList.add("kc-reduced-motion"));
await sleep(1200);
const bR = await box();
for (let i = 0; i < 14; i++) {
  const x = bR.x + bR.w * (0.2 + (i % 6) * 0.07);
  await stroke(x, bR.y + bR.h * 0.3, x + 6, bR.y + bR.h * 0.62);
  await sleep(250);
}
await sleep(1500);
const red = await state();
check(
  "S4 Reduced motion: every cut food still fills the pot (landed = prepared) and no piece is left",
  red.prepared > 0 && red.landed === red.prepared && red.pieces === 0 && red.piecetex === 0,
  red,
);

// S5: the plain version (?pot=0) never makes pieces
await page.goto(`${origin}/?quickCut&pot=0`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(1200);
const bP = await box();
for (let i = 0; i < 10; i++) {
  const x = bP.x + bP.w * (0.2 + (i % 6) * 0.07);
  await stroke(x, bP.y + bP.h * 0.3, x + 6, bP.y + bP.h * 0.62);
  await sleep(200);
}
const plain = await state();
check(
  "S5 the plain version makes no pieces",
  plain.pot === "0" && plain.pieces === 0 && plain.piecetex === 0,
  plain,
);

// S6: a portrait phone window: slicing works and fits
await page.setViewport({ width: 390, height: 844 });
await page.goto(`${origin}/?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(1500);
const bM = await box();
let mobileMax = 0;
let mobileRe = 0;
for (let i = 0; i < 16; i++) {
  const x = bM.x + bM.w * (0.2 + (i % 5) * 0.12);
  await stroke(x, bM.y + bM.h * 0.2, x + 4, bM.y + bM.h * 0.55);
  for (let k = 0; k < 3; k++)
    await stroke(
      bM.x + bM.w * 0.1,
      bM.y + bM.h * (0.25 + 0.1 * k),
      bM.x + bM.w * 0.9,
      bM.y + bM.h * (0.3 + 0.1 * k),
    );
  const st = await state();
  mobileMax = Math.max(mobileMax, st.pieces);
  mobileRe = st.reslices;
}
await shot(page, "potslice-3-portrait");
const scroll = await page.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
check(
  "S6 portrait 390x844: pieces fly, can be re-sliced and nothing scrolls sideways",
  mobileMax >= 2 && mobileRe >= 1 && scroll === 0,
  { mobileMax, mobileRe, scroll },
);

const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("S3 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
