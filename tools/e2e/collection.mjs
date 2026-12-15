// Quick Cut's chests and the Collection Book (YouTube build, developer 2026-12-04; src/game/collection/). Needs KC_YOUTUBE_STANDIN=1 and the DEFAULT build:
//   L1 a finished Quick Cut with a chest waiting offers "Open a chest"; opening reveals a NEW item and uses the chest up
//   L2 the Collection button opens the book; it counts what was found and shows the item, and a splash / belt can be worn and taken off
//   L3 nothing moved money: wallet and ledger are exactly as they were
//   L4 the book fits at 320x568 without sideways scroll; no page errors
import { launch, boot, seedSave, readSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
await page.setViewport({ width: 430, height: 900 });
const save = seedSave({
  credits: 500,
  levelProgress: {
    currentLevelId: "level-3",
    highestUnlockedLevelId: "level-3",
    completedLevelIds: ["level-1", "level-2"],
  },
  story: { introDone: true, milestoneMask: 127, finaleSeen: false },
});
save.business.collection = { v: 1, owned: [], chests: 2, opened: 0, earnedDay: 0, equipped: {} };
await boot(page, save);
const before = await readSave(page);

await page.evaluate(() => {
  history.replaceState(null, "", "/?quickCut");
});
await page.reload({ waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await page.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
await sleep(300);
const hasChest = await page.evaluate(
  () => document.querySelector('[data-testid="chest-open"]')?.textContent ?? null,
);
await page.evaluate(() => document.querySelector('[data-testid="chest-open"]')?.click());
await sleep(500);
const reveal = await page.evaluate(
  () =>
    document.querySelector('[data-testid="chest-reveal"]')?.innerText.replace(/\s+/g, " ") ?? null,
);
const mid = await readSave(page);
await shot(page, "collection-reveal");
check(
  "L1 a chest opens on the result card: a new item is revealed and one chest is used",
  !!hasChest &&
    /2/.test(hasChest) &&
    !!reveal &&
    /^new!/i.test(reveal) &&
    mid.business.collection.chests === 1 &&
    mid.business.collection.owned.length === 1,
  { hasChest, reveal, col: mid.business.collection },
);

// L1b the result card (stars, reveal, five buttons) stays inside the window at phone and landscape sizes
for (const [w, h] of [
  [320, 568],
  [360, 640],
  [1920, 540],
  [844, 390],
]) {
  await page.setViewport({ width: w, height: h });
  await sleep(500);
  const r = await page.evaluate(() => {
    const c = document.querySelector('[data-testid="rush-results"]')?.getBoundingClientRect();
    return c
      ? { top: Math.round(c.top), bottom: Math.round(c.bottom), h: window.innerHeight }
      : null;
  });
  check(`L1b the result card fits at ${w}x${h}`, !!r && r.top >= -1 && r.bottom <= r.h + 1, r);
}
await page.setViewport({ width: 430, height: 900 });
await sleep(300);
await page.evaluate(() => document.querySelector('[data-testid="quick-book"]')?.click());
await page.waitForSelector('[data-testid="collection-book"]', { timeout: 10000 });
await sleep(300);
const book = await page.evaluate(() => ({
  count: document.querySelector('[data-testid="collection-count"]')?.textContent,
  owned: [...document.querySelectorAll('[data-owned="1"]')].map((e) =>
    e.getAttribute("data-testid"),
  ),
  items: document.querySelectorAll('[data-testid^="collection-item-"]').length,
}));
check(
  "L2a the book counts what was found and lists all 46 (RULE CHANGE 2026-12-15, wave 3: was 34; 22 until the twelve more guests of 2026-12-07)",
  /^1 of 46/.test(book.count ?? "") && book.owned.length === 1 && book.items === 46,
  book,
);
await shot(page, "collection-book");
// wear / take off a splash or belt if the found item is one (a card cannot be worn)
const found = book.owned[0] ?? "";
if (/splash|belt/.test(found)) {
  const state = () =>
    page.evaluate(
      (id) => document.querySelector(`[data-testid="${id}"]`)?.getAttribute("data-on"),
      found,
    );
  const was = await state();
  await page.evaluate((id) => document.querySelector(`[data-testid="${id}"]`)?.click(), found);
  await sleep(300);
  const now = await state();
  check("L2b tapping a splash or belt toggles wearing it", was === "1" && now === "0", {
    was,
    now,
  });
} else {
  check("L2b (the found item is a card: nothing to wear)", true, found);
}
// L2c (cut feel Step 5): a chest waiting in the book can be opened right there (a chest also comes from a Masterful dish, which never passes Quick Cut's result card)
const chestsBefore = (await readSave(page)).business.collection?.chests ?? 0;
const opened = await page.evaluate(() => {
  const b = document.querySelector('[data-testid="collection-open-chest"]');
  if (!b) return null;
  b.click();
  return true;
});
await sleep(400);
const afterOpen = await page.evaluate(() => ({
  found: document.querySelector('[data-testid="collection-found"]')?.textContent ?? "",
  count: document.querySelector('[data-testid="collection-count"]')?.textContent ?? "",
}));
const chestsAfter = (await readSave(page)).business.collection?.chests ?? 0;
check(
  "L2c a waiting chest opens inside the book and says what was found",
  chestsBefore >= 1
    ? opened === true && /You found: /.test(afterOpen.found) && chestsAfter === chestsBefore - 1
    : opened === null,
  { chestsBefore, chestsAfter, afterOpen },
);
const end = await readSave(page);
check(
  "L3 no money moved: wallet and ledger are exactly as they were",
  end.credits === before.credits &&
    JSON.stringify(end.economyLedger) === JSON.stringify(before.economyLedger),
  { before: before.credits, after: end.credits },
);
await page.setViewport({ width: 320, height: 568 });
await sleep(500);
const fit = await page.evaluate(() => ({
  scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  inner: (() => {
    const b = document.querySelector('[data-testid="collection-book"]');
    return b ? b.scrollWidth - b.clientWidth : -1;
  })(),
}));
check("L4 the book fits at 320 px without sideways scroll", fit.scroll <= 0 && fit.inner <= 0, fit);
const errs = logs.filter(
  (l) =>
    /error/i.test(l.type || l) && !/favicon|Failed to load resource/i.test(String(l.text || l)),
);
check("L5 no console errors", errs.length === 0, errs.slice(0, 3));
await browser.close();
const bad = results.filter((r) => !r.ok).length;
console.log(bad ? `\n${bad} FAILED` : `\nALL ${results.length} PASS`);
process.exit(bad ? 1 : 0);
