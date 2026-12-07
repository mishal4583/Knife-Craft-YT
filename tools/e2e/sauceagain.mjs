// SAUCE: START OVER, MAKE IT AGAIN, AND THE OIL (developer 2026-12-07: "there is no way to restart making sauce. and Im not understanding how olive oil works"). Level 23, the
// Vinaigrette (every other sauce is already on the shelf, so it is the one dealt), upright phone:
//   A1 after one scoop of oil the oil bottle says "whisk"; after the short wait the tag goes, and HOLDING the bottle pours one scoop and waits (it never splits by repeating)
//   A2 "Restart" on the mixing screen empties the bowl
//   A3 following the steps makes it with no split; a finished sauce under three stars offers "Make it again", which opens the same sauce empty
//   A4 no console errors
// Needs KC_YOUTUBE_STANDIN=1.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  seedSave,
  sleep,
  openShortcut,
  shot,
} from "./harness.mjs";

let failed = false;
const check = (id, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
  if (!ok) failed = true;
};
const VINAIGRETTE = 2;
const save = seedSave({
  credits: 50_000,
  business: {
    ...MOVED_IN_BUSINESS,
    sauceStation: { howto: 1, rounds: 5, made: 0xffffff & ~(1 << VINAIGRETTE) },
  },
  levelProgress: {
    currentLevelId: "level-23",
    highestUnlockedLevelId: "level-23",
    completedLevelIds: Array.from({ length: 22 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
await boot(page, save);
await openShortcut(page, "inventory");
await sleep(1200);
const tap = async (id, wait = 300) => {
  await page.evaluate((s) => document.querySelector(`[data-testid="${s}"]`)?.click(), id);
  await sleep(wait);
};
const press = async (id, hold = 40) => {
  const r = await page.evaluate((s) => {
    const b = document.querySelector(`[data-testid="${s}"]`)?.getBoundingClientRect();
    return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
  }, id);
  if (!r) return;
  await page.mouse.move(r.x, r.y);
  await page.mouse.down();
  await sleep(hold);
  await page.mouse.up();
  await sleep(60);
};
const state = () =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="sauce-station"]');
    const q = (id) => document.querySelector(`[data-testid="${id}"]`);
    return {
      phase: g?.dataset.phase,
      sauce: g?.dataset.sauce,
      volume: Number(g?.dataset.volume),
      blend: Number(g?.dataset.blend),
      step: q("sauce-step")?.textContent ?? null,
      note: q("sauce-note")?.textContent ?? null,
      wait: !!q("sauce-oil-wait"),
      again: !!q("sauce-again"),
    };
  });

await tap("sauce-station-chip", 1000);
await tap("sauce-start", 400);
await press("sauce-pantry-olive-oil");
await sleep(150);
const one = await state();
await sleep(2300);
const rested = await state();
await press("sauce-pantry-olive-oil", 1200);
await sleep(100);
const held = await state();
await shot(page, "sauceagain-oil");
check(
  "A1 the oil says to whisk first, and holding it never splits",
  one.sauce === "vinaigrette" &&
    one.wait &&
    !rested.wait &&
    held.volume === 2 &&
    !/split/i.test(`${held.note} ${held.step}`),
  { one, rested, held },
);
await tap("sauce-start-over", 500);
const fresh = await state();
check("A2 Restart empties the bowl", fresh.volume === 0, fresh);

// follow the steps: everything but the oil, whisk, then the oil
await tap("sauce-start", 400);
for (const [id, n] of [
  ["wine-vinegar", 2],
  ["mustard", 1],
  ["honey", 1],
])
  for (let i = 0; i < n; i++) await press(`sauce-pantry-${id}`);
const beforeOil = await state();
await tap("sauce-auto", 3000);
let oil = 0;
let splitSeen = false;
for (let i = 0; i < 40 && oil < 4; i++) {
  const s = await state();
  if (!s.wait) {
    await press("sauce-pantry-olive-oil");
    oil++;
  }
  if (/split/i.test(`${s.note} ${s.step}`)) splitSeen = true;
  await sleep(250);
}
await sleep(3000);
await tap("sauce-bottle-it", 800);
await page.evaluate(() =>
  [...document.querySelectorAll("button")]
    .find((b) => /Skip bottling/.test(b.textContent))
    ?.click(),
);
await sleep(1500);
const done = await state();
await shot(page, "sauceagain-result");
await tap("sauce-again", 800);
const again = await state();
check(
  "A3 the steps never split it, and 'Make it again' opens the same sauce empty",
  /oil|Olive/i.test(beforeOil.step ?? "") &&
    oil === 4 &&
    !splitSeen &&
    done.phase === "done" &&
    done.again &&
    again.phase === "ready" &&
    again.sauce === "vinaigrette" &&
    again.volume === 0,
  { beforeOil: beforeOil.step, oil, splitSeen, done: done.phase, again },
);
const errors = (logs ?? []).filter((l) => /pageerror/i.test(String(l)));
check("A4 no console errors", errors.length === 0, errors);
await browser.close();
console.log(failed ? "FAILED" : "ALL PASS");
process.exit(failed ? 1 : 0);
