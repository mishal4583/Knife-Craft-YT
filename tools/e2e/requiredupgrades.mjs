// REQUIRED UPGRADES in a real browser (developer 2026-12-08), restaurant build:
//   U1 the Kitchen's next-upgrade strip says when the tier is needed
//   U2 Level 11 (the Growing Kitchen's level since the 2026-12-11 RULE CHANGE, it was 10) without the Growing Kitchen: the check shows it, START says "Build it to start"
//   U3 Build: the kitchen is owned, the wallet down exactly $6,000 with one ledger entry, and the card is gone
//   U4 after a reload it is not asked again
//   U5 Level 12 with $100: only "Pay later"; the Coffee machine is owned, the wallet unchanged, $500 owed
//   U6 the Second Floor says when the machine is needed (inside the first-machine card, and as a pill once a machine is owned)
//   U7 no console errors
// Needs KC_YOUTUBE_STANDIN=1. Prints PASS/FAIL and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  ROUTINE_DONE_DAY_1,
  REQUIRED_PLAYS_DONE,
  launch,
  boot,
  seedSave,
  sleep,
  readSave,
  clickButton,
  shot,
} from "./harness.mjs";

let failed = false;
const check = (id, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
  if (!ok) failed = true;
};
const save = (n, credits, { business, ...extra } = {}) =>
  seedSave({
    credits,
    business: {
      // the gate is ON here (the harness keeps it away from every other test)
      expansion: undefined,
      ...(business ?? {
        ...MOVED_IN_BUSINESS,
        ...ROUTINE_DONE_DAY_1,
        // (Level 11 asks for the Burger Festival first; this test is about the kitchen, so the one-time plays are already done)
        ...REQUIRED_PLAYS_DONE,
        staff: { hiredRoles: ["server", "cashier"] },
      }),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
    settings: { sound: false, music: false, reducedMotion: false, restaurantName: "Test Kitchen" },
    ...extra,
  });

const { browser, page, logs } = await launch();
const nav = async (id) => {
  await page.evaluate((i) => document.querySelector(`[data-nav="${i}"]`)?.click(), id);
  await sleep(1500);
};
const text = (testid) =>
  page.evaluate(
    (t) => document.querySelector(`[data-testid="${t}"]`)?.textContent?.trim() ?? null,
    testid,
  );
const tap = async (testid, wait = 900) => {
  await page.evaluate((t) => document.querySelector(`[data-testid="${t}"]`)?.click(), testid);
  await sleep(wait);
};
const openService = async () => {
  await nav("kitchen");
  await clickButton(page, /^Open for service$/);
  await sleep(2500);
};
const cardInView = () =>
  page.evaluate(() => {
    const c = document.querySelector('[data-testid="psc-upgrade-need"]');
    if (!c) return false;
    const r = c.getBoundingClientRect();
    return r.top >= 0 && r.top < innerHeight && r.width > 0 && r.right <= innerWidth + 1;
  });

try {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  // (RULE CHANGE 2026-12-11: the Growing Kitchen moved from Level 10 to 11, so "In 2 services" is read from Level 9)
  await boot(page, save(9, 20_000));
  await nav("kitchen");
  const strip = await text("next-kitchen-due");
  await shot(page, "required-1-strip");
  check("U1 the Kitchen counts down", strip === "In 2 services", strip);

  // (a current-format save, version 3, with its money in cents: the harness's old version-1 seed is granted the Growing Kitchen free at its level by the old-save migration)
  await boot(page, save(11, 20_000 * 100, { version: 3 }));
  const before = await readSave(page);
  await openService();
  const card = await text("psc-upgrade-need");
  const start = await text("psc-start");
  const inView = await cardInView();
  await shot(page, "required-2-check");
  const badge = await page.evaluate(
    () =>
      [...document.querySelectorAll('[data-testid="pre-service-check"] span')]
        .map((s) => s.textContent.trim())
        .find((t) => /^(READY|\d+ CHECKS?)$/.test(t)) ?? null,
  );
  check(
    "U2b the opening badge counts it (never READY over a blocked START, and 1 CHECK is singular)",
    /^1 CHECK$|^[2-9] CHECKS$/.test(badge ?? ""),
    badge,
  );
  check(
    "U2 the check asks for the Growing Kitchen and START waits",
    /Growing Kitchen/.test(card ?? "") && /Build it to start/.test(start ?? "") && inView,
    { card, start, inView },
  );

  await tap("psc-upgrade-buy", 2000);
  const after = await readSave(page);
  await shot(page, "required-3-built");
  const added = after.economyLedger.slice(before.economyLedger.length);
  const built = added.filter((e) => e.category === "kitchen-investment-purchase");
  check(
    "U3 built: owned, $6,000 out with one entry, the card gone",
    after.ownedKitchenUpgradeIds.includes("growing-kitchen") &&
      built.length === 1 &&
      Math.abs(built[0].amount) === 600_000 &&
      before.credits - after.credits === 600_000 &&
      (await text("psc-upgrade-need")) === null,
    { spent: before.credits - after.credits, added: added.map((e) => e.category) },
  );

  await page.reload({ waitUntil: "networkidle0" });
  await sleep(3500);
  await openService();
  const again = await text("psc-upgrade-need");
  check("U4 not asked again after a reload", again === null, again);

  await boot(
    page,
    save(12, 100, {
      ownedKitchenUpgradeIds: ["humble-kitchen", "growing-kitchen"],
      equippedKitchenUpgradeId: "growing-kitchen",
    }),
  );
  const b5 = await readSave(page);
  await openService();
  const buyShown = await text("psc-upgrade-buy");
  const credit = await text("psc-upgrade-credit");
  await shot(page, "required-4-short");
  await tap("psc-upgrade-credit", 1500);
  const a5 = await readSave(page);
  check(
    "U5 short of money: pay later builds it, no money moves, $500 owed",
    buyShown === null &&
      /Pay later/.test(credit ?? "") &&
      !!a5.business.secondFloor?.stations?.coffee &&
      a5.credits === b5.credits &&
      a5.business.supplierCredit?.owed === 50_000,
    { buyShown, credit, credits: [b5.credits, a5.credits], owed: a5.business.supplierCredit },
  );

  await boot(
    page,
    save(13, 20_000, {
      ownedKitchenUpgradeIds: ["humble-kitchen", "growing-kitchen"],
      equippedKitchenUpgradeId: "growing-kitchen",
    }),
  );
  await page.setViewport({ width: 1917, height: 893, deviceScaleFactor: 1 });
  await sleep(800);
  await nav("restaurant-map");
  await page.evaluate(() =>
    [...document.querySelectorAll("[aria-label]")]
      .find((e) => e.getAttribute("aria-label") === "Upstairs to the second floor")
      ?.click(),
  );
  await sleep(2000);
  const chip = await text("floor-required");
  await shot(page, "required-5-floor");
  // on screen, and under neither bottom card (the pill takes no clicks, so a point lookup would see through it)
  const chipSeen = () =>
    page.evaluate(() => {
      const c = document.querySelector('[data-testid="floor-required"]');
      if (!c) return false;
      const r = c.getBoundingClientRect();
      const covered = [
        ...document.querySelectorAll(
          '[data-testid="floor-first-machine"], [data-testid="floor-goal"]',
        ),
      ]
        .filter((card) => !card.contains(c))
        .some((card) => {
          const b = card.getBoundingClientRect();
          return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
        });
      return (
        r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && !covered
      );
    });
  const seenFirst = await chipSeen();
  await boot(
    page,
    save(15, 20_000, {
      ownedKitchenUpgradeIds: ["humble-kitchen", "growing-kitchen"],
      equippedKitchenUpgradeId: "growing-kitchen",
      business: {
        ...MOVED_IN_BUSINESS,
        secondFloor: {
          stations: { coffee: { level: 1, lastCollectAt: Date.now(), tables: 1, polish: 0 } },
        },
      },
    }),
  );
  await nav("restaurant-map");
  await page.evaluate(() =>
    [...document.querySelectorAll("[aria-label]")]
      .find((e) => e.getAttribute("aria-label") === "Upstairs to the second floor")
      ?.click(),
  );
  await sleep(2500);
  const pill = await text("floor-required");
  const seenPill = await chipSeen();
  await shot(page, "required-6-floor-pill");
  await page.setViewport({ width: 320, height: 568, deviceScaleFactor: 1 });
  await sleep(1500);
  const seenSmall = await chipSeen();
  await shot(page, "required-7-floor-small");
  check(
    "U6b once a machine is owned, the pill names the next one and nothing covers it",
    seenFirst && /Drinks machine · needed now/.test(pill ?? "") && seenPill && seenSmall,
    { seenFirst, pill, seenPill, seenSmall },
  );
  check("U6 the Second Floor says which machine is needed", /Needed now/.test(chip ?? ""), chip);

  // U8: a save far behind builds the asked-for kitchen on the Kitchen's own screen: that service asks for nothing more
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  // (the version-1 seed is granted the Growing Kitchen by level; with three machines owned the next one asked is the Established Kitchen)
  const station = { level: 1, lastCollectAt: Date.now(), tables: 1, polish: 0 };
  await boot(
    page,
    save(24, 50_000, {
      business: {
        ...MOVED_IN_BUSINESS,
        ...ROUTINE_DONE_DAY_1,
        staff: { hiredRoles: ["server", "cashier"] },
        // RULE CHANGE (developer 2026-12-18): the third machine needs a Floor Server, asked for at Level 18; this save has hired it, so the next item asked is the kitchen
        secondFloor: { servers: 1, stations: { coffee: station, drinks: station, pizza: station } },
      },
    }),
  );
  await openService();
  const before8 = await text("psc-upgrade-need");
  await page.reload({ waitUntil: "networkidle0" });
  await sleep(3500);
  await nav("kitchen");
  await tap("next-kitchen-strip", 2500);
  await clickButton(page, /Build ·/);
  await sleep(2000);
  const built8 = await readSave(page);
  await page.reload({ waitUntil: "networkidle0" });
  await sleep(3500);
  await openService();
  const asked = await text("psc-upgrade-need");
  const sheet = await page.evaluate(
    () => !!document.querySelector('[data-testid="pre-service-check"]'),
  );
  await shot(page, "required-8-own-screen");
  check(
    "U8 built on the Kitchen's own screen, it is that service's one purchase",
    /Established Kitchen/.test(before8 ?? "") &&
      built8.ownedKitchenUpgradeIds.includes("established-kitchen") &&
      built8.business.expansion?.paidLevel === 24 &&
      asked === null,
    {
      before8,
      owned: built8.ownedKitchenUpgradeIds,
      paid: built8.business.expansion,
      asked,
      sheet,
    },
  );

  const errors = (logs ?? []).filter((l) => /pageerror/i.test(String(l)));
  check("U7 no console errors", errors.length === 0, errors.slice(0, 3));
} catch (e) {
  check("run", false, String(e).slice(0, 400));
} finally {
  await browser.close();
}
console.log(failed ? "FAILED" : "ALL PASS");
process.exit(failed ? 1 : 0);
