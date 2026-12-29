// The festival's kitchen timer (developer 2026-12-29, bug list 2, 4: "add alert sound when the fries or patty is about to burn"), restaurant build.
//   T1 a patty left on the grill: two beeps when it is past its best, four quick ones just before it burns, in that order, and only then it burns
//   T2 the red ring is round that pan only while the fast beeps are due
//   T3 with Sound off nothing beeps, and the ring still shows
//   T4 no console errors
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  plant,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const [w, h] = (process.env.KC_SIZE || "1520x760").split("x").map(Number);
const { browser, page, logs } = await launch();
await page.setViewport({ width: w, height: h });
await page.evaluateOnNewDocument(() => {
  window.__played = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) {
    window.__played.push([+this.buffer.duration.toFixed(2), performance.now()]);
    return start.apply(this, a);
  };
});
const save = (sound) => {
  const s = seedSave({
    credits: 50_000,
    business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
    levelProgress: {
      currentLevelId: "level-12",
      highestUnlockedLevelId: "level-12",
      completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
  s.settings = { ...(s.settings ?? {}), sound, music: false, reducedMotion: false };
  return s;
};
async function burnOne(sound) {
  await plant(page, save(sound), `${base}?festival=1`);
  await page.waitForSelector('[data-testid="fest-start"]', { timeout: 20000 });
  await sleep(600);
  await page.click('[data-testid="fest-start"]');
  await sleep(1500);
  const b = await (await page.$('[data-testid="fest-tray-patty"]')).boundingBox();
  await page.evaluate(() => {
    window.__played.length = 0;
    window.__phases = [];
    const id = setInterval(() => {
      const g = [...document.querySelectorAll('[data-testid^="fest-grill-"]')].find(
        (e) => e.dataset.item,
      );
      const now = `${g?.dataset.phase}${g?.querySelector('[data-testid="fest-alarm"]') ? "!" : ""}`;
      if (window.__phases.at(-1)?.[0] !== now) window.__phases.push([now, performance.now()]);
      if (g?.dataset.phase === "burnt") clearInterval(id);
    }, 20);
  });
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForSelector('[data-testid="fest-alarm"]', { timeout: 30000 });
  await sleep(150);
  if (sound) await shot(page, "festival-timer");
  await page.waitForFunction(() => window.__phases.some(([p]) => p === "burnt"), {
    timeout: 15000,
  });
  return page.evaluate(() => ({ played: window.__played, phases: window.__phases }));
}
const on = await burnOne(true);
const at = (p) => on.phases.find(([x]) => x === p)?.[1] ?? NaN;
// (other sounds of the same length play while it cooks: only what plays once the patty is past its best counts)
const late = on.played.filter(([, t]) => t > at("over") - 400);
const beeps = late.filter(([d]) => Math.abs(d - 0.33) < 0.011);
const quick = late.filter(([d]) => Math.abs(d - 0.44) < 0.011);
check(
  "T1 two beeps past its best, four quick ones just before it burns",
  beeps.length === 1 &&
    quick.length === 1 &&
    Math.abs(beeps[0][1] - at("over")) < 400 &&
    Math.abs(quick[0][1] - at("over!")) < 400 &&
    at("burnt") - quick[0][1] > 400,
  { beeps, quick, phases: on.phases, all: on.played.map((x) => x[0]) },
);
check(
  "T2 the red ring only at the end",
  on.phases.map((x) => x[0]).join() === "cooking,ready,over,over!,burnt" ||
    on.phases.map((x) => x[0]).join() === "undefined,cooking,ready,over,over!,burnt",
  on.phases.map((x) => x[0]),
);
const off = await burnOne(false);
check("T3 silent with Sound off", off.played.length === 0, off.played);
const errors = logs.filter((l) => /pageerror|error:/i.test(l));
check("T4 no console errors", errors.length === 0, errors.slice(0, 4));
await browser.close();
process.exit(failed ? 1 : 0);
