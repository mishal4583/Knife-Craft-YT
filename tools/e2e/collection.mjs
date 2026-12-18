// The Collection Book: guest cards and mementos (YouTube build; src/game/collection/). Needs KC_YOUTUBE_STANDIN=1 and the DEFAULT build.
// RULE CHANGE (developer 2026-12-18, Quick Cut and the collection's cosmetics removed): the book is reached from the Kitchen (Mini-games sheet > Collection), no
// longer from a Quick Cut result card, and there is nothing to wear (the old L1b result card and L2b toggle checks went with the feature).
//   L1 a chest waiting in the book opens there: a NEW guest card is revealed and the chest is used up
//   L2 it counts what was found, lists the 30 cards and the mementos, and offers no splash, belt, trail, sound or Quick Cut
//   L3 nothing moved money: wallet and ledger are exactly as they were
//   L4 the book fits at 320x568 without sideways scroll; L5 no page errors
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
save.business.collection = { v: 1, owned: [], chests: 2, opened: 0, cutDay: 0 };
await boot(page, save);
const before = await readSave(page);

await page.waitForSelector('[data-testid="minigames-shortcut"]', { timeout: 20000 });
await page.evaluate(() => document.querySelector('[data-testid="minigames-shortcut"]').click());
await page.waitForSelector('[data-testid="minigames-tab-collection"]', { timeout: 10000 });
await sleep(300);
await page.waitForSelector('[data-testid="minigames-tab-collection"]', { timeout: 20000 });
await page.evaluate(() =>
  document.querySelector('[data-testid="minigames-tab-collection"]').click(),
);
await page.waitForSelector('[data-testid="collection-book"]', { timeout: 10000 });
await sleep(400);
const opened = await page.evaluate(() => {
  const b = document.querySelector('[data-testid="collection-open-chest"]');
  b?.click();
  return b?.textContent ?? null;
});
await sleep(500);
const after = await page.evaluate(() => ({
  found: document.querySelector('[data-testid="collection-found"]')?.textContent ?? "",
  count: document.querySelector('[data-testid="collection-count"]')?.textContent ?? "",
  owned: [...document.querySelectorAll('[data-owned="1"]')].map((e) =>
    e.getAttribute("data-testid"),
  ),
  items: document.querySelectorAll('[data-testid^="collection-item-"]').length,
  mementos: !!document.querySelector('[data-testid="collection-mementos"]'),
  text: document.querySelector('[data-testid="collection-book"]')?.innerText ?? "",
}));
const mid = await readSave(page);
await shot(page, "collection-book");
check(
  "L1 a waiting chest opens inside the book: a new guest card, one chest used",
  !!opened &&
    /You found: /.test(after.found) &&
    mid.business.collection.chests === 1 &&
    mid.business.collection.owned.length === 1,
  { opened, found: after.found, col: mid.business.collection },
);
check(
  "L2 the book counts what was found, lists the 30 cards and the mementos, and has no cosmetics or Quick Cut",
  /^1 of 30/.test(after.count) &&
    after.owned.length === 1 &&
    after.items === 30 &&
    after.mementos &&
    !/splash|belt theme|blade trail|sound pack|quick cut/i.test(after.text),
  { count: after.count, items: after.items, owned: after.owned },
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
