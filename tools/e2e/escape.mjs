// ESC CLOSES DIALOGS (YouTube Playables certification, developer 2026-12-04; src/components/kc/common/useEscapeClose.ts).
//   E1 on the Kitchen with nothing open, Esc does nothing (no error, still the Kitchen)
//   E2 the Mini-games sheet closes with Esc
//   E3 Settings closes with Esc (back to the Kitchen)
//   E5 no console errors and no page errors
// Run from the repo root on the normal build:  KC_YOUTUBE_STANDIN=1 node tools/e2e/escape.mjs
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const save = seedSave({
  credits: 4265.42,
  business: { ...MOVED_IN_BUSINESS },
  levelProgress: {
    currentLevelId: "level-12",
    highestUnlockedLevelId: "level-12",
    completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
const has = (sel) => page.evaluate((s) => !!document.querySelector(s), sel);
try {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
  await boot(page, save);
  await sleep(2000);
  await page.keyboard.press("Escape");
  await sleep(300);
  check("E1 Esc on the bare Kitchen does nothing", await has('[data-testid="minigames-shortcut"]'));

  await page.evaluate(() => document.querySelector('[data-testid="minigames-shortcut"]')?.click());
  await page.waitForSelector('[data-testid="minigames-sheet"]', { timeout: 8000 });
  await page.keyboard.press("Escape");
  await sleep(500);
  check("E2 Esc closes the Mini-games sheet", !(await has('[data-testid="minigames-sheet"]')));

  await page.evaluate(() => document.querySelector('[aria-label="Settings"]')?.click());
  await page.waitForSelector(
    '[data-testid="measure-setting"], [data-testid="restaurant-name-setting"]',
    { timeout: 8000 },
  );
  await page.keyboard.press("Escape");
  await sleep(600);
  check(
    "E3 Esc leaves Settings for the Kitchen",
    !(await has('[data-testid="restaurant-name-setting"]')) &&
      (await has('[data-testid="minigames-shortcut"]')),
  );
  const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/favicon/i.test(l));
  check("E5 no console errors and no page errors", errors.length === 0, errors.slice(0, 4));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? "\nESCAPE E2E: ALL PASS" : `\nESCAPE E2E: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
