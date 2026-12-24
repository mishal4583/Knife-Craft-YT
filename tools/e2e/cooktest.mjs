/**
 * THE COOKING TEST SECTION of the Mini-games sheet (config/cookTest.ts, developer 2026-12-24; TESTING ONLY, goes when the section goes):
 *  T1 the section is in the sheet with a card for each level, for a new restaurant too, on every phone size and in landscape, nothing cut off
 *  T2 each card plays its level's dish: cut, (oven), stove, Knife Report, and back to the Kitchen
 *  T3 the save has not moved: no money, no stock, no progress, no record
 * Run: KC_YOUTUBE_STANDIN=1 KC_LEVELS=2,3 KC_COOK_PARTS=sizes node tools/e2e/cooktest.mjs
 */
import {
  launch,
  boot,
  seedSave,
  readSave,
  clickButton,
  openShortcut,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  REQUIRED_PLAYS_DONE,
} from "./harness.mjs";
import { geometryFromCanvas, playToReport } from "./solver.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const levels = (process.env.KC_LEVELS ?? "2,3,5,6").split(",").map(Number).filter(Boolean);
const parts = (process.env.KC_COOK_PARTS ?? "sizes").split(",");
const save = seedSave({
  business: { ...MOVED_IN_BUSINESS, ...REQUIRED_PLAYS_DONE },
  levelProgress: {
    currentLevelId: "level-2",
    highestUnlockedLevelId: "level-2",
    completedLevelIds: ["level-1"],
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
async function openSheet(w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, save);
  await openShortcut(page, "minigames");
  await page.waitForSelector('[data-testid="cook-test"]', { timeout: 8000 });
  // a new restaurant gets the sheet's tutorial first
  for (let i = 0; i < 6 && (await page.$('[data-testid="coach"]')); i++) {
    await page.click('[data-testid="coach-next"]').catch(() => null);
    await sleep(500);
  }
  await sleep(500);
}
const kept = (s) => {
  const { story: _s, ...rest } = s;
  return JSON.stringify([
    rest.credits,
    rest.economyLedger,
    rest.levelProgress,
    rest.recipeProgress ?? null,
    rest.business.inventory ?? null,
    rest.business.supplies ?? null,
    rest.business.reputation ?? null,
  ]);
};
if (parts.includes("sizes"))
  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [430, 900],
    [768, 1024],
    [844, 390],
  ]) {
    await openSheet(w, h);
    const bad = await page.evaluate(() => {
      const out = [];
      const cards = [...document.querySelectorAll('[data-testid="cook-test"] button')];
      if (cards.length !== 4) out.push(`${cards.length} cards`);
      const box = document.querySelector('[data-testid="cook-test"]').getBoundingClientRect();
      const last = cards.at(-1)?.getBoundingClientRect();
      if (!last || last.bottom > box.bottom) out.push("cards run out of the section");
      cards[0]?.scrollIntoView({ block: "center" });
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        if (r.left < 0 || r.right > innerWidth || r.width < 44 || r.height < 47) out.push("card");
        for (const t of c.querySelectorAll("span"))
          if (
            t.scrollWidth > t.clientWidth + 1 ||
            t.scrollHeight > t.clientHeight + 2 ||
            t.getBoundingClientRect().bottom > r.bottom
          )
            out.push(t.textContent);
      }
      return out;
    });
    // the dish pictures load as the sheet opens: a card without its picture is a fault, not a slow load
    const pictures = await page
      .waitForFunction(
        () =>
          [...document.querySelectorAll('[data-testid="cook-test"] img')].filter(
            (i) => i.complete && i.naturalWidth > 0,
          ).length === 4,
        { timeout: 20000 },
      )
      .then(() => true)
      .catch(() => false);
    if (!pictures) bad.push("a picture is missing");
    await shot(page, `cooktest-${w}x${h}`);
    check(`T1 ${w}x${h}: the section and its four cards fit`, bad.length === 0, bad);
  }
for (const n of levels) {
  await openSheet();
  await shot(page, "cooktest-sheet");
  const before = kept(await readSave(page));
  await page.click(`[data-testid="cook-test-${n}"]`);
  await page.waitForSelector("[data-game-viewport] canvas", { timeout: 20000 });
  await sleep(1500);
  const r = await playToReport(page, { geom: await geometryFromCanvas(page), maxMs: 150000 });
  await sleep(400);
  await shot(page, `cooktest-${n}-report`);
  await clickButton(page, /^Continue$/);
  await sleep(1500);
  await shot(page, `cooktest-${n}-end`);
  const left = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      /kitchen/i.test(x.textContent + (x.getAttribute("aria-label") ?? "")),
    );
    b?.click();
    return b?.textContent ?? null;
  });
  await sleep(1500);
  const home = await page.evaluate(() => !!document.querySelector('[data-nav="kitchen"]'));
  check(
    `T2 level ${n}: cut${[3, 5].includes(n) ? ", baked" : ""}, cooked, reported, back in the Kitchen`,
    r.ok &&
      r.log.includes("cook") &&
      r.log.includes("oven") === [3, 5].includes(n) &&
      !!left &&
      home,
    { log: r.log.slice(-3), left, home },
  );
  check(`T3 level ${n}: nothing in the save moved`, before === kept(await readSave(page)));
}
const errors = (logs ?? []).filter(
  (l) => /error/i.test(String(l)) && !/favicon|net::ERR/i.test(String(l)),
);
check("T4 no errors in the console", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? `COOK_TEST: ${failed} FAILED` : "COOK_TEST: ALL PASS");
process.exit(failed ? 1 : 0);
