// The tutorial overlay (CoachMarks), restaurant build, real browser (developer 2026-12-14; reference: the live screen dimmed, real elements left bright, a label and
// a curved arrow each, "Tap to Continue"). Wired to the Mini-games sheet: due until "Stock the shelves" is played, shown once a visit.
// (Not coach.mjs: that is the older cutting coach.)
//   C1 opening the sheet shows it with the real marks (the first playable game, the Festival card): each ring sits on its real element, each label is short
//   C2 it fits: every label and arrow is inside the window at 320x568 to 768x1024 and on its side, and "Tap to Continue" is on screen
//   C3 a tap goes on: the overlay is gone, the sheet is still there, the save is exactly as it was
//   C4 Esc closes only the overlay (the sheet stays) and never calls preventDefault
//   C5 once a visit: reopening the sheet shows no second overlay
//   C6 a player who has played "Stock the shelves" never gets it
//   C9 the festival list's own overlay (2026-12-14, plan POSTERS-INTEGRATION 4.4): a player who has entered no festival gets it on the list, its ring on the first festival's Play button; a tap goes on and the list stays
//   C10 a player who has entered a festival never gets it
//   C7 its own lazy chunk (not requested before it is due), C8 no console errors
// Screenshots: out/coach-*.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  shot,
  SAVE_KEY,
  plant,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const q = (id) => `[data-testid="${id}"]`;
const saveAt = (n, extra = {}) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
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

const { browser, page, logs } = await launch({ coach: true });
const requested = [];
page.on("request", (r) => requested.push(r.url()));
const has = async (id) => !!(await page.$(q(id)));
const stored = () =>
  page.evaluate(async (key) => {
    const [raw] = await window.bridge.storage.get([key]);
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  }, SAVE_KEY);

async function open(save, w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await plant(page, save, `${base}`);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(500);
}
async function openSheet() {
  await page.waitForSelector(q("minigames-shortcut"), { timeout: 15000 });
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="guide-card"]');
      if (!card) return true;
      [...card.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(600);
  }
  await sleep(700);
  await page.click(q("minigames-shortcut"));
  await page.waitForSelector(q("minigames-sheet"), { timeout: 8000 });
  await sleep(900);
}
const coachInfo = () =>
  page.evaluate(() => {
    const root = document.querySelector('[data-testid="coach"]');
    if (!root) return null;
    const box = (r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height });
    const cont = root.querySelector(".kc-coach-continue").getBoundingClientRect();
    return {
      rings: [...root.querySelectorAll(".kc-coach-ring")].map((r) =>
        box(r.getBoundingClientRect()),
      ),
      labels: [...root.querySelectorAll(".kc-coach-label")].map((l) => ({
        text: l.textContent,
        ...box(l.getBoundingClientRect()),
      })),
      arrows: [...root.querySelectorAll(".kc-coach-arrow")].map((a) =>
        box(a.getBoundingClientRect()),
      ),
      cont: box(cont),
      vw: innerWidth,
      vh: innerHeight,
    };
  });

// C1 + C7 (chunk)
await open(saveAt(12));
const chunkBefore = requested.filter((u) => /\/assets\/CoachMarks-[^/]*\.js/.test(u)).length;
await openSheet();
const c1 = await coachInfo();
await shot(page, "coach-sheet");
const fest = await page.evaluate(() => {
  const r = document.querySelector('[data-testid="mg-festival"]')?.getBoundingClientRect();
  return r ? { l: r.left, t: r.top, w: r.width, h: r.height } : null;
});
const ring = c1?.rings[1];
check(
  "C1 opening the sheet shows the overlay with its real marks; the Festival ring sits on the real Festival card and every label is 40 characters or fewer",
  !!c1 &&
    c1.rings.length === 2 &&
    !!fest &&
    Math.abs(ring.l + ring.w / 2 - (fest.l + fest.w / 2)) < 6 &&
    Math.abs(ring.t + ring.h / 2 - (fest.t + fest.h / 2)) < 6 &&
    Math.abs(ring.w - (fest.w + 14)) < 12 &&
    Math.abs(ring.h - (fest.h + 14)) < 12 &&
    c1.labels.every((l) => l.text.length > 0 && l.text.length <= 40),
  { labels: c1?.labels.map((l) => l.text), ring, fest },
);

// C2 sizes
const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [844, 390],
];
const fit = [];
for (const [w, h] of sizes) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(800);
  const c = await coachInfo();
  await shot(page, `coach-${w}x${h}`);
  const inside = (b) => b.l >= -1 && b.r <= c.vw + 1 && b.t >= -1 && b.b <= c.vh + 1;
  fit.push({
    size: `${w}x${h}`,
    ok:
      !!c &&
      c.labels.every(inside) &&
      c.arrows.every((a) => a.l >= -40 && a.r <= c.vw + 40) &&
      c.cont.l >= 0 &&
      c.cont.r <= c.vw &&
      c.cont.b <= c.vh,
    labels: c?.labels.map((l) => [
      Math.round(l.l),
      Math.round(l.r),
      Math.round(l.t),
      Math.round(l.b),
    ]),
  });
}
check(
  "C2 labels and “Tap to Continue” stay inside the window at 320x568 to 768x1024 and on its side",
  fit.every((f) => f.ok),
  fit.filter((f) => !f.ok),
);
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await sleep(600);

// C3 a tap goes on
const before = JSON.stringify(await stored());
await page.click(q("coach-next"));
await sleep(700);
check(
  "C3 a tap closes the overlay; the sheet stays and the save is exactly as it was",
  !(await has("coach")) &&
    (await has("minigames-sheet")) &&
    JSON.stringify(await stored()) === before,
);

// C5 once a visit
await page.click(q("minigames-close"));
await sleep(600);
await page.click(q("minigames-shortcut"));
await page.waitForSelector(q("minigames-sheet"), { timeout: 8000 });
await sleep(900);
check("C5 once a visit: reopening the sheet shows no second overlay", !(await has("coach")));

// C4 Esc (a fresh load, so it is due again)
await open(saveAt(12));
await openSheet();
await page.evaluate(() => {
  window.__escPrevented = [];
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setTimeout(() => window.__escPrevented.push(e.defaultPrevented), 0);
  });
});
const upBefore = await has("coach");
await page.keyboard.press("Escape");
await sleep(600);
const prevented = await page.evaluate(() => window.__escPrevented);
check(
  "C4 Esc closes only the overlay (the sheet stays) and never calls preventDefault",
  upBefore &&
    !(await has("coach")) &&
    (await has("minigames-sheet")) &&
    prevented.length >= 1 &&
    prevented.every((p) => p === false),
  { upBefore, prevented },
);

// C6 already played
await open(saveAt(12, { business: { firstPlays: ["stockroom"] } }));
await openSheet();
check("C6 a player who has played Stock the shelves never gets the overlay", !(await has("coach")));

// C9 / C10 the festival list's overlay (first visit to the list, no festival entered)
await open(saveAt(12, { business: { firstPlays: ["stockroom"] } }));
await openSheet();
await page.click(q("mg-festival"));
await page.waitForSelector(q("festival-play-burger"), { timeout: 15000 });
await page.waitForSelector(q("coach"), { timeout: 8000 }).catch(() => {});
await sleep(900);
const fc = await coachInfo();
const playBtn = await page.evaluate(() => {
  const r = document.querySelector('[data-testid="festival-play-burger"]')?.getBoundingClientRect();
  return r ? { l: r.left, t: r.top, w: r.width, h: r.height } : null;
});
await shot(page, "coach-festivals");
const fr = fc?.rings[0];
const sits =
  !!fr &&
  !!playBtn &&
  fr.l <= playBtn.l + 1 &&
  fr.r >= playBtn.l + playBtn.w - 1 &&
  fr.t <= playBtn.t + 1 &&
  fr.b >= playBtn.t + playBtn.h - 1 &&
  fr.w <= playBtn.w + 40;
await page.click(q("coach-next"));
await sleep(600);
const listStays = await has("festival-play-burger");
const coachGone = !(await has("coach"));
check(
  "C9 the festival list shows its overlay to a player who has entered no festival: the ring sits on the first festival's Play button, the label is short, a tap goes on and the list stays",
  !!fc &&
    fc.rings.length === 1 &&
    sits &&
    fc.labels.every((l) => l.text.length <= 40) &&
    coachGone &&
    listStays,
  {
    fc: fc && { rings: fc.rings, labels: fc.labels.map((l) => l.text) },
    playBtn,
    sits,
    listStays,
    coachGone,
  },
);
await open(
  saveAt(12, {
    business: {
      firstPlays: ["stockroom"],
      festivals: { v: 1, record: { burger: { plays: 1, wins: 0, best: 0, stars: 0, cleared: 0 } } },
    },
  }),
);
await openSheet();
await page.click(q("mg-festival"));
await page.waitForSelector(q("festival-play-burger"), { timeout: 15000 });
await sleep(1500);
check(
  "C10 a player who has entered a festival never gets the list's overlay",
  !(await has("coach")),
);

const chunkAfter = requested.filter((u) => /\/assets\/CoachMarks-[^/]*\.js/.test(u)).length;
check(
  "C7 its own lazy chunk: not requested before it is due, requested once it is",
  chunkBefore === 0 && chunkAfter >= 1,
  { chunkBefore, chunkAfter },
);
check(
  "C8 no console errors",
  logs.filter((l) => !/favicon|ERR_FAILED|net::/.test(l)).length === 0,
  logs.slice(0, 5),
);
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
