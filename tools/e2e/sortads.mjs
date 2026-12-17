// "Time's up: +15 seconds" in Fridge Sort (developer 2026-12-17; game/ads/gameAds.ts, components/kc/ads/TimeUpCard.tsx), restaurant build, real browser,
// the harness's stand-in ytgame (KC_YOUTUBE_STANDIN=1: requestRewardedAd answers true). The clock is real (about 40 s).
//   T1 a real, not-first round: when the clock reaches zero the round WAITS on the "Time's up" card with the ad button, no result yet
//   T2 the ad asked for its own placement (fridge_sort_time); the card goes, the round plays on with about 15 s
//   T3 once a round: the second time-out ends the round at once (result card, no second offer)
//   (a first-ever round and a practice crate get no offer: that is the guided tutorial round, so it is guarded in early-engagement-qa E1c by source)
// Screenshots: out/sortads-*.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  shot,
  plant,
} from "./harness.mjs";

const q = (id) => `[data-testid="${id}"]`;
const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const CRATE = ["tomato", "carrot", "cheddar", "apple", "salmon", "basil"];
const STOCK = Object.fromEntries(
  [...CRATE, "potato", "onion", "chicken", "lemon"].map((id) => [
    id,
    { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 },
  ]),
);
const saveAt = (rounds) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      inventory: STOCK,
      fridgeSort: {
        crate: CRATE,
        counts: { tomato: 3, carrot: 2, cheddar: 1, apple: 2, salmon: 1, basil: 1 },
        seed: 1,
        rounds,
        howto: 1,
      },
      deliveryInspection: { seed: 1, inspected: 99, howto: 1 },
    },
    levelProgress: {
      currentLevelId: "level-22",
      highestUnlockedLevelId: "level-22",
      completedLevelIds: Array.from({ length: 21 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const { browser, page } = await launch({ poster: true, pushPosters: true, coach: true });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const has = async (sel) => (await page.$(sel)) !== null;
const waitFor = (sel, ms) =>
  page.waitForSelector(sel, { timeout: ms }).then(
    () => true,
    () => false,
  );

async function openGame(rounds) {
  await plant(page, saveAt(rounds), base);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(500);
  await page.waitForSelector(q("minigames-shortcut"), { timeout: 15000 });
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const c = document.querySelector('[data-testid="guide-card"]');
      if (!c) return true;
      [...c.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(900);
  }
  await sleep(700);
  await page.click(q("minigames-shortcut"));
  await sleep(1200);
  if (await has(q("coach"))) {
    await page.click(q("coach-next"));
    await sleep(500);
  }
  await page.waitForSelector(q("minigame-fridge-sort"), { timeout: 8000 });
  await page.click(q("minigame-fridge-sort"));
  if (await waitFor(q("poster-go"), 6000)) {
    await sleep(1300);
    await page.click(q("poster-go"));
  }
  await page.waitForSelector(q("fridge-sort"), { timeout: 15000 });
  await sleep(1200);
  if (await has(q("sort-guide-ok"))) await page.click(q("sort-guide-ok"));
  await sleep(500);
}
/** The first drop starts the clock: tap a piece, then a shelf (a wrong shelf springs back but still starts it). */
async function startClock() {
  await page.click('[data-piece="0"]');
  await sleep(400);
  await page.evaluate(() => {
    const shelf = document.querySelector("[data-target-id]");
    shelf?.scrollIntoView({ block: "center" });
    shelf?.click();
  });
  await sleep(600);
}
const phase = () =>
  page.evaluate(() => document.querySelector('[data-testid="fridge-sort"]')?.dataset.phase ?? null);

try {
  // a real round that is not the first one ever
  await openGame(2);
  await startClock();
  const timeup = await waitFor(q("timeup-card"), 90_000);
  const waiting = timeup && (await phase()) === "timeup" && !(await has(q("sort-result")));
  const adButton = await has(q("game-ad-fridge_sort_time"));
  await shot(page, "sortads-1-timeup");
  check(
    "T1 the clock reaches zero: the round waits on the Time's up card, with the ad",
    waiting && adButton,
    {
      timeup,
      adButton,
      phase: await phase(),
    },
  );
  await page.click(q("game-ad-fridge_sort_time"));
  await sleep(1500);
  const asked = await page.evaluate(() => window.__yt?.ads ?? []);
  const clock = await page.evaluate(
    () =>
      document.querySelector('[data-testid="fridge-sort"]')?.innerText.match(/\b0?0:\d\d\b/)?.[0],
  );
  check(
    "T2 the ad asks for its own placement, the card goes and the round plays on",
    asked.some((a) => String(a).includes("fridge_sort_time")) &&
      !(await has(q("timeup-card"))) &&
      (await phase()) === "playing",
    { asked, clock, phase: await phase() },
  );
  const result = await waitFor(q("sort-result"), 40_000);
  check(
    "T3 once a round: the second time-out ends it at once (no second offer)",
    result && !(await has(q("timeup-card"))),
    {
      result,
    },
  );
  await shot(page, "sortads-2-result");
} catch (e) {
  check("run", false, String(e).slice(0, 300));
}
await browser.close();
const bad = results.filter((r) => !r.ok).length;
console.log(`${results.length - bad}/${results.length} passed`);
process.exit(bad ? 1 : 0);
