// Collection mementos (retention roadmap Batch 4, 2026-12-11), YouTube build, real browser (needs KC_YOUTUBE_STANDIN=1):
//   K1 a Level 8 player whose records hold Fridge Sort 5 three-star rounds is GIVEN the Apprentice and Sous Chef mementos by the live game (saved as owned ids)
//   K2 the Book shows a Mementos section: the earned ones named, the unearned as a silhouette with a plain "how to earn" line, and NOTHING of a game still locked (Fridge Check, Car Park, Game Master)
//   K3 the count line is true ("N of M mementos"); the chest count line is unchanged
//   K4 no money moved: wallet and ledger exactly as seeded; no chest was added
//   K5 at 320x568, 360x640, 390x844, 430x900, 768x1024, 1280x720 and a phone held sideways (844x390) the section fits: no sideways scroll, nothing cut off to the right
//   K6 no console errors
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  plant,
  readSave,
  shot,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const LEVEL = 8;
const seeded = seedSave({
  credits: 50_000,
  business: {
    ...MOVED_IN_BUSINESS,
    assistant: PAIGE_QUIET,
    sectionsSeen: [
      "shop",
      "inventory",
      "rack",
      "business",
      "staff",
      "equipment",
      "second-floor",
      "restaurant",
      "menu",
      "progress",
    ],
    fridgeSort: { perfect: 5, stars: 15, rounds: 6 },
    collection: {
      v: 1,
      owned: ["splash-lime"],
      chests: 0,
      opened: 1,
      earnedDay: 0,
      cutDay: 0,
      equipped: {},
    },
  },
  levelProgress: {
    currentLevelId: `level-${LEVEL}`,
    highestUnlockedLevelId: `level-${LEVEL}`,
    completedLevelIds: Array.from({ length: LEVEL - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
const TILE = '[data-testid="minigames-shortcut"]';
let tabRect = null;
async function openBook(w, h) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
  await plant(page, seeded, base);
  await page.waitForSelector(TILE, { timeout: 20000 });
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(500);
  for (let i = 0; i < 6; i++) {
    const gone = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="guide-card"]');
      if (!card) return true;
      [...card.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (gone) break;
    await sleep(600);
  }
  // the way in for the normal game: Mini-games sheet > the Collection tab (no fake path through Quick Cut or "See all orders")
  await page.click(TILE);
  await page.waitForSelector('[data-testid="minigames-tab-collection"]', { timeout: 5000 });
  await sleep(300);
  tabRect = await page.$eval('[data-testid="minigames-tab-collection"]', (e) => {
    const r = e.getBoundingClientRect();
    const bar = document.querySelector('[data-testid="minigames-tabs"]').getBoundingClientRect();
    return {
      w: Math.round(r.width),
      h: Math.round(r.height),
      inBar: r.left >= bar.left - 1 && r.right <= bar.right + 1,
    };
  });
  await page.click('[data-testid="minigames-tab-collection"]');
  await page.waitForSelector('[data-testid="collection-mementos"]', { timeout: 10000 });
  await sleep(400);
}
try {
  await openBook(390, 844);
  const saved = await readSave(page);
  const owned = saved?.business?.collection?.owned ?? [];
  check(
    "K1 the live game gave the Apprentice and Sous Chef mementos, kept the old item, nothing more",
    owned.join() === "splash-lime,memento-fridge-sort-master-1,memento-fridge-sort-master-2",
    owned,
  );
  const view = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-testid^="memento-memento-"]')].map((e) => ({
      id: e.dataset.testid.replace("memento-", ""),
      owned: e.dataset.owned === "1",
      text: e.textContent.replace(/\s+/g, " ").trim(),
    }));
    return {
      cards,
      count: document
        .querySelector('[data-testid="collection-mementos-count"]')
        ?.textContent.trim(),
      chestCount: document.querySelector('[data-testid="collection-count"]')?.textContent.trim(),
    };
  });
  const got = view.cards.filter((c) => c.owned);
  const lockedGame = view.cards.some((c) =>
    /fridge-check|parking|game-master|freshness/.test(c.id),
  );
  check(
    "K2 earned ones named, unearned as a silhouette with how-to-earn, nothing of a locked game",
    got.length === 2 &&
      got.every((c) => /Fridge Sort Master/.test(c.text) && /Earned/.test(c.text)) &&
      view.cards
        .filter((c) => !c.owned)
        .every(
          (c) => /Not earned yet/.test(c.text) && /(: |Finish \d+ services|Win all)/.test(c.text),
        ) &&
      !lockedGame &&
      view.cards.some((c) => /Finish 10 services/.test(c.text)),
    view.cards.map((c) => `${c.owned ? "+" : "-"}${c.id}`),
  );
  check(
    "K3 the counts are true",
    view.count === `2 of ${view.cards.length} mementos` &&
      /^1 of \d+ found$/.test(view.chestCount ?? ""),
    { count: view.count, chest: view.chestCount },
  );
  check(
    "K4 no money moved, no chest added",
    // (the harness seeds old-style credits, migrated x100 into USD cents on load)
    saved.credits === seeded.credits * 100 &&
      (saved.economyLedger?.length ?? 0) === (seeded.economyLedger?.length ?? 0) &&
      saved.business.collection.chests === 0 &&
      saved.business.collection.opened === 1,
    { credits: saved.credits, chests: saved.business.collection.chests },
  );
  for (const [w, h] of [
    [390, 844],
    [360, 640],
    [430, 900],
    [320, 568],
    [768, 1024],
    [1280, 720],
    [844, 390],
  ]) {
    await openBook(w, h);
    const r = await page.evaluate(() => {
      const sec = document.querySelector('[data-testid="collection-mementos"]');
      const book = document.querySelector('[data-testid="collection-book"]');
      const s = sec.getBoundingClientRect();
      const cut = [...sec.querySelectorAll('[data-testid^="memento-memento-"]')].filter(
        (e) => e.getBoundingClientRect().right > innerWidth + 1,
      ).length;
      return {
        side:
          document.documentElement.scrollWidth > innerWidth + 1 ||
          book.scrollWidth > book.clientWidth + 1,
        right: Math.round(s.right),
        w: innerWidth,
        cut,
      };
    });
    await page.evaluate(() =>
      document.querySelector('[data-testid="collection-mementos"]')?.scrollIntoView(),
    );
    await sleep(300);
    await shot(page, `mementos-${w}x${h}`);
    check(
      `K5 ${w}x${h}: the section fits, no sideways scroll`,
      !r.side && r.cut === 0 && r.right <= r.w + 1,
      r,
    );
  }
  const errs = logs.filter(
    (x) => /error/i.test(x.type ?? x) && !/favicon|ytgame|net::/i.test(String(x.text ?? x)),
  );
  check("K6 no console errors", errs.length === 0, errs.slice(0, 3));
} finally {
  await browser.close();
}
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `\n${bad.length} FAILED` : "\nALL PASS");
process.exit(bad.length ? 1 : 0);
