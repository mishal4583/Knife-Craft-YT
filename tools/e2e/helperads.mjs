// The second batch of rewarded helpers (developer 2026-12-17, docs/planning/GAME-ADS-AND-HELPERS-PLAN-2026-12-17.md), restaurant build, real browser, the harness's
// stand-in ytgame (KC_YOUTUBE_STANDIN=1: requestRewardedAd answers true).
//   H1 a festival that is not the required one: the start card offers "start with a helper"; taking it asks for its own placement and the card says the helper is on
//   H2 the required festival (Burger), no lost round yet: NO offer on its start card (no ad for the first play of a required game)
//   H3 the Second Floor: a machine's panel offers "polish step 1 free"; taking it adds the step and moves no money
// Not driven here (a real cut and a real jam are needed): the cut guide and Dessert Run's jam help, which are proved by source and rules in
// game-ads-batch2-qa and dessert-run-qa D4b.
// Screenshots: out/helperads-*.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  readSave,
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
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const saveAt = (n, business = {}) =>
  seedSave({
    credits: 2_000_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business", "second-floor"],
      ...business,
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const has = async (sel) => (await page.$(sel)) !== null;
const waitFor = (sel, ms) =>
  page.waitForSelector(sel, { timeout: ms }).then(
    () => true,
    () => false,
  );

try {
  // H1: festival 2 (Pizza), stage 1, not the required one
  await plant(page, saveAt(14), `${base}?festival=2&stage=1`);
  const intro = await waitFor(q("fest-intro"), 20000);
  await sleep(800);
  const offered = await has(q("game-ad-festival_helper"));
  await shot(page, "helperads-1-festival-intro");
  let asked = [];
  if (offered) {
    await page.click(q("game-ad-festival_helper"));
    await sleep(1500);
    asked = await page.evaluate(() => window.__yt?.ads ?? []);
  }
  const helped = await waitFor(q("fest-helped"), 5000);
  await shot(page, "helperads-2-festival-helped");
  check(
    "H1 a festival's start card offers a helper; taking it asks for its own placement and turns the helper on",
    intro &&
      offered &&
      helped &&
      asked.some((a) => String(a).includes("festival_helper")) &&
      !(await has(q("game-ad-festival_helper"))),
    { intro, offered, helped, asked },
  );

  // H2: the required festival, nothing lost yet
  await plant(page, saveAt(14), `${base}?festival=1&stage=2`);
  const intro1 = await waitFor(q("fest-intro"), 20000);
  await sleep(800);
  check(
    "H2 the required festival's first try has no helper offer",
    intro1 && !(await has(q("game-ad-festival_helper"))),
    { intro1 },
  );

  // H3: the Second Floor
  const floorSave = saveAt(14, {
    secondFloor: { stations: { coffee: { level: 1, lastCollectAt: Date.now() } } },
    staff: { hiredRoles: ["server", "cashier"] },
  });
  await plant(page, floorSave, base);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(1200);
  await page.evaluate(() => document.querySelector('[data-nav="restaurant-map"]')?.click());
  await sleep(1500);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")].find((b) => /2nd floor/i.test(b.textContent))?.click(),
  );
  await sleep(1500);
  const zones = await page.evaluate(() =>
    [...document.querySelectorAll(".map-hotspot-zone")].map((z) => z.getAttribute("aria-label")),
  );
  await page.evaluate(() =>
    [...document.querySelectorAll(".map-hotspot-zone")]
      .find((z) => /coffee/i.test(z.getAttribute("aria-label") ?? ""))
      ?.click(),
  );
  await sleep(900);
  await shot(page, "helperads-3-floor-panel");
  const before = await readSave(page);
  const polishOffer = await has(q("game-ad-floor_polish"));
  if (polishOffer) {
    await page.click(q("game-ad-floor_polish"));
    await sleep(2000);
  }
  const after = await readSave(page);
  const polishBefore = before.business.secondFloor?.stations?.coffee?.polish ?? 0;
  const polishAfter = after.business.secondFloor?.stations?.coffee?.polish ?? 0;
  await shot(page, "helperads-4-floor-polished");
  check(
    "H3 the Second Floor panel offers a free polish step; taking it adds the step and moves no money",
    polishOffer && polishAfter === polishBefore + 1 && after.credits === before.credits,
    { polishOffer, polishBefore, polishAfter, credits: [before.credits, after.credits], zones },
  );
} catch (e) {
  check("run", false, String(e).slice(0, 300));
}
await browser.close();
const bad = results.filter((r) => !r.ok).length;
console.log(`${results.length - bad}/${results.length} passed`);
process.exit(bad ? 1 : 0);
