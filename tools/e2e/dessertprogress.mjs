// DESSERT RUN PROGRESS (developer 2026-12-19: "I already finished this level and started the ice cream level ... restarted the game and when I clicked dessert run it still continues
// with the already finished level and the next ice cream level is locked"), restaurant build, real browser: business/dessertProgress.ts, DessertRunGame.tsx. Opened with ?dessertRun=18
// (the 4th dessert of the list, Molten Cake; the 5th is Ice Cream, the 6th Sachertorte).
//   DP1 nothing won yet: Dessert Run opens on Molten Cake and Ice Cream is locked in the picker (as before)
//   DP2 Molten Cake won (business.dessertCleared 4, then a reload): it opens on Ice Cream, Ice Cream is open in the picker and Sachertorte is still locked
//   DP3 the farthest one counts: 5 won opens on Sachertorte, and the earlier desserts stay open
//   DP4 no console errors
import { MOVED_IN_BUSINESS, PAIGE_QUIET, launch, seedSave, sleep, SAVE_KEY } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const saveAt = (n, cleared) => {
  const s = seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      ...(cleared ? { dessertCleared: cleared } : {}),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
  return s;
};
const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const GAME = '[data-testid="dessert-run-game"]';
async function open(level, cleared) {
  const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
  await page.goto(`${base}?dessertRun=${level}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.bridge, { timeout: 20000 });
  // (the page just loaded may still be writing the save it found: let it settle, or its write lands over the one planted below)
  await sleep(2500);
  await page.evaluate(
    async (s, key) => {
      localStorage.clear();
      await window.bridge.storage.set([key], [JSON.stringify(s)]);
    },
    saveAt(level, cleared),
    SAVE_KEY,
  );
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(GAME, { timeout: 20000 });
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(500);
}
const name = () => page.$eval('[data-testid="dr-dessert"]', (e) => e.textContent.trim());
const picker = async () => {
  await page.evaluate(() => document.querySelector('[data-testid="dr-choose"]')?.click());
  await sleep(500);
  return page.evaluate(() => {
    const tiles = [...document.querySelectorAll('[data-testid^="dr-picker-tile-"]')];
    return tiles.map((t) => ({
      label: t.getAttribute("aria-label") ?? "",
      locked: /locked/.test(t.getAttribute("aria-label") ?? ""),
    }));
  });
};
const tile = (tiles, re) => tiles.find((t) => re.test(t.label));

await open(18, 0);
const a = await name();
const ta = await picker();
check(
  "DP1 nothing won: opens on Molten Cake, Ice Cream locked",
  /Molten/i.test(a) && tile(ta, /^5\./)?.locked === true && tile(ta, /Molten/i)?.locked === false,
  { a, ice: tile(ta, /^5\./), molten: tile(ta, /Molten/i) },
);
await open(18, 4);
const b = await name();
const tb = await picker();
check(
  "DP2 Molten Cake won: opens on Ice Cream, Ice Cream open, Sachertorte still locked",
  /Ice Cream/i.test(b) && tile(tb, /^5\./)?.locked === false && tile(tb, /^6\./)?.locked === true,
  { b, ice: tile(tb, /^5\./), sach: tile(tb, /^6\./) },
);
await open(18, 5);
const c = await name();
const tc = await picker();
check(
  "DP3 Ice Cream won: opens on Sachertorte; the earlier desserts stay open",
  /Sachertorte/i.test(c) &&
    tile(tc, /Sachertorte/i)?.locked === false &&
    tile(tc, /Molten/i)?.locked === false &&
    tile(tc, /Ice Cream/i)?.locked === false,
  { c },
);
// DP5 a REAL win is kept: play a round until it is won, the save holds the dessert's place, and after a reload Dessert Run opens on the next one
const attr = (n) => page.$eval(GAME, (e, k) => e.dataset[k], n);
const laneClick = async (lane, lanes) => {
  const box = await (await page.$('[data-testid="dr-canvas"]')).boundingBox();
  const w = (540 - 32 - 8 * (lanes - 1)) / lanes;
  const sx = 16 + lane * (w + 8) + w / 2;
  await page.mouse.click(box.x + (sx / 540) * box.width, box.y + (805 / 960) * box.height);
};
let kept = null;
for (let tries = 0; tries < 8 && !kept; tries++) {
  const level = 14 + tries;
  await open(level, 0);
  const first = await name();
  for (
    let i = 0;
    i < 3 && (await page.$eval('[data-testid="dr-speed"]', (e) => e.textContent.trim())) !== "×4";
    i++
  )
    await page.click('[data-testid="dr-speed"]');
  const t0 = Date.now();
  let phase = "play";
  while (Date.now() - t0 < 100_000 && phase === "play") {
    for (let l = 0; l < 3; l++) await laneClick(l, 3);
    await sleep(120);
    phase = await attr("phase");
  }
  if (phase !== "won") continue;
  await sleep(1500);
  const saved = await page.evaluate(
    async (key) => JSON.parse((await window.bridge.storage.get([key]))[0]),
    SAVE_KEY,
  );
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(GAME, { timeout: 20000 });
  await sleep(1500);
  kept = { level, first, cleared: saved.business?.dessertCleared, after: await name() };
}
check(
  "DP5 a real win is saved (business.dessertCleared) and after a reload Dessert Run opens on a different, later dessert",
  !!kept && kept.cleared >= 1 && kept.after !== kept.first,
  kept,
);
const errors = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l));
check("DP4 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
