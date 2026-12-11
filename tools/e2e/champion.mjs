// Festival champion recognition (retention roadmap Batch 5, 2026-12-11), YouTube build, real browser (needs KC_YOUTUBE_STANDIN=1):
//   H1 a save that truly won all 3 stages of the Burger Festival is given the champion memento and the Congratulations card opens once at a calm Kitchen
//   H2 the card names the festival and says a memento joined the Collection; closing it and going on does not bring it back (a reload does not either)
//   H3 the Collection Book shows the memento as earned
//   H4 a save whose three stages were only PASSED by ads (cleared = 3, nothing paid) gets no memento and no card
//   H5 no money moved; no console errors
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  plant,
  readSave,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const LEVEL = 12;
const saveWith = (festivals) =>
  seedSave({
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
      festivals,
    },
    levelProgress: {
      currentLevelId: `level-${LEVEL}`,
      highestUnlockedLevelId: `level-${LEVEL}`,
      completedLevelIds: Array.from({ length: LEVEL - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
const TRUE_WINS = {
  v: 1,
  record: { burger: { plays: 3, wins: 3, best: 600, stars: 2, cleared: 3, paid: 7 } },
};
const AD_PASSES = {
  v: 1,
  record: { burger: { plays: 3, wins: 3, best: 0, stars: 0, cleared: 3 } },
};
const { browser, page, logs } = await launch();
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
async function start(save) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await plant(page, save, base);
  await page.waitForSelector('[data-testid="minigames-shortcut"]', { timeout: 30000 });
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 30000 },
  );
}
const dismissGuide = async () => {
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
};
try {
  const seeded = saveWith(TRUE_WINS);
  await start(seeded);
  await dismissGuide();
  await page.waitForSelector('[data-celebration="champion"]', { timeout: 25000 }).catch(() => {});
  const card = await page.evaluate(() => {
    const e = document.querySelector('[data-celebration="champion"]');
    return e ? e.textContent.replace(/\s+/g, " ").trim() : null;
  });
  const saved = await readSave(page);
  check(
    "H1 the champion memento is given and the card opens at a calm Kitchen",
    !!card && (saved?.business?.collection?.owned ?? []).includes("memento-champion-burger"),
    { card, owned: saved?.business?.collection?.owned },
  );
  check(
    "H2 the card names the festival and the memento",
    /Burger Festival/.test(card ?? "") &&
      /memento/i.test(card ?? "") &&
      /Festival champion/.test(card ?? ""),
    card,
  );
  // H2c the card fits at every size: inside the window, the memento picture loaded, no sideways scroll
  const fits = [];
  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [430, 900],
    [768, 1024],
    [1280, 720],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await sleep(700);
    fits.push({
      w,
      h,
      ...(await page.evaluate(() => {
        const c = document.querySelector('[data-celebration="champion"]');
        const r = c?.getBoundingClientRect();
        const img = c?.querySelector("img");
        return {
          inside:
            !!r &&
            r.left >= 0 &&
            r.right <= innerWidth + 1 &&
            r.top >= -1 &&
            r.bottom <= innerHeight + 1,
          picture: !!img && img.naturalWidth > 0,
          side: document.documentElement.scrollWidth > innerWidth + 1,
        };
      })),
    });
  }
  check(
    "H2c the champion card fits at 320x568, 360x640, 430x900, 768x1024, 1280x720, 844x390 and 390x844: inside the window, picture loaded, no sideways scroll",
    fits.every((f) => f.inside && f.picture && !f.side),
    fits.filter((f) => !(f.inside && f.picture && !f.side)),
  );
  // close it (its own button), go on, and reload: it must not come back
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('[data-testid="celebration"] button')].at(-1);
    b?.click();
  });
  await sleep(1500);
  const again = await page.$('[data-celebration="champion"]');
  await start(await readSave(page));
  await dismissGuide();
  await sleep(3500);
  const afterReload = await page.$('[data-celebration="champion"]');
  check("H2b closed, and not shown again after a reload", !again && !afterReload, {
    again: !!again,
    afterReload: !!afterReload,
  });
  // the Book
  await page.click('[data-testid="minigames-shortcut"]');
  await page.waitForSelector('[data-testid="minigames-tab-collection"]', { timeout: 8000 });
  await sleep(300);
  await page.click('[data-testid="minigames-tab-collection"]');
  await page.waitForSelector('[data-testid="collection-mementos"]', { timeout: 10000 });
  const book = await page
    .$eval('[data-testid="memento-memento-champion-burger"]', (e) => ({
      owned: e.dataset.owned,
      text: e.textContent.replace(/\s+/g, " ").trim(),
    }))
    .catch(() => null);
  check(
    "H3 the Book shows it earned",
    book?.owned === "1" && /Burger Festival Champion/.test(book.text),
    book,
  );
  const end = await readSave(page);
  check(
    "H5a no money moved",
    end.credits === seeded.credits * 100 &&
      (end.economyLedger?.length ?? 0) === (seeded.economyLedger?.length ?? 0),
    { credits: end.credits },
  );

  // ad passes only
  await start(saveWith(AD_PASSES));
  await dismissGuide();
  await sleep(4500);
  const passed = await readSave(page);
  check(
    "H4 three ad passes: no memento, no card",
    !(passed?.business?.collection?.owned ?? []).includes("memento-champion-burger") &&
      !(await page.$('[data-celebration="champion"]')),
    passed?.business?.collection?.owned,
  );
  const errs = logs.filter(
    (x) => /error/i.test(x.type ?? x) && !/favicon|ytgame|net::/i.test(String(x.text ?? x)),
  );
  check("H5b no console errors", errs.length === 0, errs.slice(0, 3));
} finally {
  await browser.close();
}
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `\n${bad.length} FAILED` : "\nALL PASS");
process.exit(bad.length ? 1 : 0);
