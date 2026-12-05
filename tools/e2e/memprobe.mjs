// A long-session memory probe (YouTube Stability: peak JavaScript heap under 512 MB, MUST). Opens a deep save, walks every bottom-nav screen and the mini-game
// sheet twice, starts the Phaser cutting (a fresh first level) and reads Chrome's JS heap after each step. Prints the peak; exits 1 over 512 MB.
// A desktop Chrome heap is NOT a phone: it shows the game's own use, and a low-end iPhone still has to be tried by hand.
import {
  launch,
  boot,
  seedSave,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  sleep,
  openShortcut,
  startFirstLevel,
  freshPlayer,
} from "./harness.mjs";

const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const heap = async () => Math.round((await page.metrics()).JSHeapUsedSize / 1048576);
const marks = [];
let peak = 0;
const mark = async (label) => {
  const mb = await heap();
  peak = Math.max(peak, mb);
  marks.push(`${label} ${mb} MB`);
};
const n = 60;
await boot(
  page,
  seedSave({
    business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
    credits: 500_000,
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    },
    story: { introDone: true, milestoneMask: 4095, finaleSeen: false },
  }),
);
await sleep(2500);
await mark("kitchen");
for (let round = 0; round < 2; round++) {
  for (const id of ["market", "restaurant-map", "kitchen"]) {
    await page.evaluate((i) => document.querySelector(`[data-nav="${i}"]`)?.click(), id);
    await sleep(1600);
    await mark(`${id}#${round + 1}`);
  }
  for (const id of ["minigames", "orders"]) {
    await openShortcut(page, id).catch(() => null);
    await sleep(1200);
    await mark(`${id}#${round + 1}`);
    await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
    await sleep(800);
  }
}
await freshPlayer(page).catch(() => null);
await startFirstLevel(page).catch(() => null);
await sleep(3000);
await mark("fresh cutting");
console.log(marks.join(" | "));
const errors = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l));
console.log(`PEAK ${peak} MB (limit 512 MB); console errors ${errors.length}`);
await browser.close();
process.exit(peak < 512 && errors.length === 0 ? 0 : 1);
