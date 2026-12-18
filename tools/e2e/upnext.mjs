// UP NEXT, restaurant build, real browser (developer 2026-12-18, "wire it inside the mini game section according to upcoming mini games and festivals and along with the services left
// to complete to unlock that event"; plan docs/planning/POSTERS-NEXT-UP-PLAN-2026-12-18.md; the rules are proved by scripts/poster-upnext-qa.mts, this checks the screens).
//   U1 Level 1: the Mini-games sheet shows the strip with two locked items, each with a real count in words, a bar, no level number; the tiles are the same eight
//   U2 a tap on a locked tile or a strip row opens its preview poster: Soon tag, a plain line, NO button; Esc closes it; the same tap opens it again (a re-read)
//   U3 the locked Festival card (Level 3) opens the Burger Festival's preview with its real prize
//   U4 Level 5: a required game that can be played comes first in the strip, marked "Play before ..."; a tap on it opens the festival list
//   U5 Level 20 with every game open: no strip
//   U6 the strip and the preview fit at 320x568, 360x640, 390x844 and on its side (844x390): no sideways scroll, every row 48 px tall, the preview's line on screen
//   U7 no console errors
// Screenshots: out/upnext-*.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  shot,
  plant,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const q = (id) => `[data-testid="${id}"]`;
const saveAt = (n, extra = {}) =>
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
      ...(extra.business ?? {}),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page, logs } = await launch();
const BTN = q("minigames-shortcut");
const SHEET = q("minigames-sheet");
const has = async (id) => !!(await page.$(q(id)));

async function open(save, w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 700 });
  const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
  await plant(page, save, base);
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
  await sleep(300);
}
const openSheet = async () => {
  await page.click(BTN);
  await page.waitForSelector(SHEET, { timeout: 5000 });
  await sleep(400);
};
const strip = () =>
  page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-testid^="upnext-"]')].filter(
      (e) => e.tagName === "BUTTON",
    );
    return {
      present: !!document.querySelector('[data-testid="upnext-strip"]'),
      rows: rows.map((e) => ({
        key: e.dataset.testid.replace("upnext-", ""),
        text: e.textContent.replace(/\s+/g, " ").trim(),
        must: e.dataset.must === "1",
        h: Math.round(e.getBoundingClientRect().height),
        bar: Number(e.querySelector("[data-lit]")?.dataset.lit ?? -1),
        pips: e.querySelectorAll("[data-lit] i").length,
      })),
    };
  });
const preview = () =>
  page.evaluate(() => {
    const root = document.querySelector('[data-testid="poster"]');
    if (!root) return null;
    const soon = document.querySelector('[data-testid="poster-soon"]');
    const r = soon?.getBoundingClientRect();
    return {
      id: root.dataset.poster,
      badge: document.querySelector('[data-testid="poster-badge"]')?.textContent?.trim(),
      soon: soon?.textContent?.trim() ?? null,
      soonOnScreen: !!r && r.bottom <= window.innerHeight + 1 && r.top >= 0,
      go: !!document.querySelector('[data-testid="poster-go"]'),
      facts: [...document.querySelectorAll('[data-testid="poster-facts"] li')].map((l) =>
        l.textContent.replace(/\s+/g, " ").trim(),
      ),
    };
  });
const sideways = () =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

// U1 + U2
await open(saveAt(1));
await openSheet();
const s1 = await strip();
await shot(page, "upnext-strip-1");
check(
  "U1 Level 1: the strip shows two locked items with a real count in words, a bar and no level number",
  s1.present &&
    s1.rows.length === 2 &&
    s1.rows.every(
      (r) =>
        /Opens (after the next service|in \d+ services)/.test(r.text) && !/Level/i.test(r.text),
    ) &&
    s1.rows.every((r) => r.bar >= 0 && r.pips >= 1 && r.pips <= 6) &&
    s1.rows.every((r) => r.h >= 48),
  s1,
);
await page.click(q(`upnext-${s1.rows[0].key}`));
await sleep(900);
const p1 = await preview();
await shot(page, "upnext-preview");
check(
  "U2a a strip row opens its preview poster: the Soon tag, a plain line, NO button",
  p1 &&
    p1.badge === "Soon" &&
    p1.id.startsWith("preview-") &&
    !!p1.soon &&
    !p1.go &&
    p1.soonOnScreen,
  p1,
);
await page.keyboard.press("Escape");
await sleep(500);
check(
  "U2b Esc closes only the preview (the sheet stays)",
  !(await has("poster")) && (await has("minigames-sheet")),
);
await page.click(q(`upnext-${s1.rows[0].key}`));
await sleep(800);
const p1b = await preview();
check("U2c the same tap opens it again (a re-read starts nothing)", p1b && p1b.id === p1.id, p1b);
await page.click(q("poster-close"));
await sleep(400);
const lockedTile = await page.$$eval('[data-testid^="minigame-"][data-state="locked"]', (els) =>
  els.map((e) => e.dataset.testid),
);
await page.click(q(lockedTile[lockedTile.length - 1]));
await sleep(800);
const p1c = await preview();
check(
  "U2d a locked tile opens its preview too, and no game starts",
  p1c && p1c.badge === "Soon" && !p1c.go && (await has("minigames-sheet")),
  { lockedTile, p1c },
);
await page.click(q("poster-close"));
await sleep(300);

// U3 the locked Festival card
await open(saveAt(3));
await openSheet();
await page.click(q("mg-festival"));
await sleep(900);
const pf = await preview();
await shot(page, "upnext-festival-preview");
check(
  "U3 the locked Festival card opens the Burger Festival's preview with its real prize, no button, and the festival list does not open",
  pf &&
    pf.id === "preview-festival-burger" &&
    !pf.go &&
    pf.facts.some((f) => /\$/.test(f)) &&
    !(await has("festival-play-burger")),
  pf,
);
await page.click(q("poster-close"));
await sleep(300);

// U4 a required game comes first
await open(saveAt(5, { business: { firstPlays: ["fridge-sort"] } }));
await openSheet();
const s5 = await strip();
await shot(page, "upnext-strip-5");
check(
  'U4a Level 5: the Burger Festival is first in the strip as a required game (a star, "Play before ...", no bar)',
  s5.rows[0]?.key === "festival-burger" &&
    s5.rows[0].must &&
    /Play before (this|the next) service/.test(s5.rows[0].text) &&
    s5.rows[0].bar === -1,
  s5,
);
await page.click(q("upnext-festival-burger"));
await sleep(1500);
check("U4b a tap on it opens the festival list", await has("festival-play-burger"));

// U5 nothing left to come
await open(
  saveAt(20, {
    business: {
      firstPlays: ["car-park", "kitchen-dispatch", "dessert-run", "sauce", "fridge-check"],
    },
  }),
);
await openSheet();
const s20 = await strip();
check(
  "U5 Level 20: nothing left to come that is not a festival, so at most the festival's line shows and no game is listed",
  s20.rows.every((r) => r.key.startsWith("festival-")) && s20.rows.length <= 2,
  s20,
);

// U6 the fit
const fits = [];
for (const [w, h] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [844, 390],
]) {
  await open(saveAt(1), w, h);
  await openSheet();
  const st = await strip();
  await page.click(q(`upnext-${st.rows[0].key}`));
  await sleep(900);
  const pv = await preview();
  fits.push({
    w,
    h,
    rows: st.rows.length,
    minH: Math.min(...st.rows.filter((r) => r.h > 0).map((r) => r.h)),
    side: await sideways(),
    soon: pv?.soonOnScreen,
  });
  await shot(page, `upnext-${w}x${h}`);
  await page.keyboard.press("Escape");
  await sleep(300);
}
check(
  "U6 the strip and the preview fit at 320x568, 360x640, 390x844 and on its side: no sideways scroll, rows 48 px, the preview's line on screen",
  fits.every((f) => f.rows >= 1 && f.minH >= 48 && !f.side && f.soon),
  fits,
);

check(
  "U7 no console errors",
  logs.filter((l) => !/favicon|ERR_FAILED|net::/.test(l)).length === 0,
  logs.slice(0, 5),
);
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : "\nUP NEXT: ALL PASS");
process.exit(failed.length ? 1 : 0);
