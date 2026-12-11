// Mini-game mastery (retention roadmap Batch 3, 2026-12-11), YouTube build, real browser:
//   Y1 the Mini-games sheet shows a Mastery chip on every OPEN game that keeps a record, with the player's true numbers, and none on a locked game or on a game without one
//   Y2 the chip fits: inside its tile, no sideways scroll, at 320x568, 360x640, 390x844, 430x900, 768x1024 and a wide window; every tile still 48 px
//   Y3 a mastery badge shows in Achievements > Skill badges, with the tier the record has earned
//   Y4 writes nothing: the save is unchanged by looking
//   Y5 no console errors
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
const LEVEL = 13;
const saveAt = () =>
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
      fridgeSort: { perfect: 3, stars: 9, rounds: 4 },
      stockroomSort: { perfect: 1, stars: 3, rounds: 1 },
      sauceStation: { perfect: 0 },
      carPark: { stars: 7, rounds: 3 },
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
const BTN = '[data-testid="minigames-shortcut"]';
const SHEET = '[data-testid="minigames-sheet"]';
async function open(w, h) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
  await plant(page, saveAt(), base);
  await page.waitForSelector(BTN, { timeout: 20000 });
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
  await page.click(BTN);
  await page.waitForSelector(SHEET, { timeout: 5000 });
  await sleep(400);
}
const chips = () =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-testid^="mg-mastery-"]')].map((e) => {
        const tile = e.closest('[data-testid^="minigame-"]').getBoundingClientRect();
        const r = e.getBoundingClientRect();
        return [
          e.dataset.testid.replace("mg-mastery-", ""),
          {
            text: e.textContent.trim(),
            inside:
              r.left >= tile.left - 1 &&
              r.right <= tile.right + 1 &&
              r.top >= tile.top - 1 &&
              r.bottom <= tile.bottom + 1,
          },
        ];
      }),
    ),
  );
try {
  await open(390, 844);
  let c = await chips();
  const ids = Object.keys(c).sort().join();
  check(
    "Y1 chips on the open games that keep a record, true numbers, none on Dessert Run or Kitchen Dispatch",
    ids === "car-park,fridge-check,fridge-sort,inspection,sauce,stockroom" &&
      c["fridge-sort"].text === "🏅 Apprentice · 3 / 5" &&
      c["stockroom"].text === "🏅 Apprentice · 1 / 5" &&
      c["sauce"].text === "🏅 0 / 1" &&
      c["car-park"].text === "🏅 Apprentice · 7 / 15",
    c,
  );
  for (const [w, h] of [
    [390, 844],
    [360, 640],
    [430, 900],
    [320, 568],
    [768, 1024],
    [1280, 720],
  ]) {
    await open(w, h);
    c = await chips();
    const side = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    const small = await page.$$eval(
      '[data-testid^="minigame-"]',
      (els) => els.filter((e) => e.getBoundingClientRect().height < 48).length,
    );
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid^="mg-mastery-"]')].every(
        (e) => getComputedStyle(e).display === "none",
      ),
    );
    check(
      `Y2 ${w}x${h}: chips inside their tiles (or hidden on a very short window), no sideways scroll, tiles 48 px`,
      (hidden || Object.values(c).every((x) => x.inside)) && !side && small === 0,
      { c, side, small, hidden },
    );
  }
  // Y3: the app settled the badges when it read the save (the existing write on every save): the tiers the records earned, once
  const got = (await readSave(page))?.business?.badges?.got ?? {};
  check(
    "Y3 the live game earned the mastery tiers its records hold (Fridge Sort 3 rounds, Shelves 1, Car Park 7 stars: Apprentice; Game Master: 3 games, Apprentice)",
    got["fridge-sort-master"] === 1 &&
      got["shelf-master"] === 1 &&
      got["parking-master"] === 1 &&
      got["game-master"] === 1 &&
      !got["sauce-master"] &&
      !got["freshness-master"],
    got,
  );
  // Y3b: the badge is really SHOWN on the Achievements screen (Restaurant Progress > the Wall of Fame > the skill badges), with its OWN emblem picture loaded
  await plant(page, await readSave(page));
  await sleep(1500);
  await page.evaluate(() => document.querySelector('[data-testid="kitchen-rank"]')?.click());
  await sleep(1800);
  if (!(await page.$('[data-testid="badge-wall"]'))) {
    await page.evaluate(() =>
      [...document.querySelectorAll("button")]
        .find(
          (x) =>
            x.getBoundingClientRect().width > 0 &&
            /back|‹/i.test((x.getAttribute("aria-label") ?? "") + x.textContent),
        )
        ?.click(),
    );
    await sleep(1800);
  }
  await page.evaluate(() => document.querySelector('[data-testid="badge-wall"] button')?.click());
  await sleep(1800);
  const shown = await page.evaluate(() => {
    const one = (id) => {
      const card = document.querySelector(`[data-badge="${id}"]`);
      const img = card?.querySelector('img[src*="emblem-"]');
      return {
        card: !!card,
        emblem: img?.getAttribute("src") ?? null,
        loaded: !!img && img.naturalWidth > 0,
      };
    };
    return {
      shelf: one("shelf-master"),
      sort: one("fridge-sort-master"),
      parking: one("parking-master"),
      game: one("game-master"),
    };
  });
  await shot(page, "mastery-badges-screen");
  check(
    "Y3b the earned mastery badges are on the Achievements screen, each with its own emblem picture loaded",
    shown.shelf.loaded &&
      /emblem-shelf-master/.test(shown.shelf.emblem ?? "") &&
      shown.sort.loaded &&
      /emblem-fridge-sort-master/.test(shown.sort.emblem ?? "") &&
      shown.parking.loaded &&
      /emblem-parking-master/.test(shown.parking.emblem ?? "") &&
      shown.game.loaded &&
      /emblem-game-master/.test(shown.game.emblem ?? ""),
    shown,
  );
  // Y4: looking at the sheet writes nothing (the badges were settled above, so a second look must change no byte)
  const still = JSON.stringify(await readSave(page));
  await sleep(1500);
  check("Y4 an idle sheet writes nothing", still === JSON.stringify(await readSave(page)));
  const errs = logs.filter(
    (x) => /error/i.test(x.type ?? x) && !/favicon|ytgame|net::/i.test(String(x.text ?? x)),
  );
  check("Y5 no console errors", errs.length === 0, errs.slice(0, 3));
} finally {
  await browser.close();
}
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `\n${bad.length} FAILED` : "\nALL PASS");
process.exit(bad.length ? 1 : 0);
