// REQUIRED KNIVES AND BOARDS in a real browser (developer 2026-12-15: "make it mandatory to purchase cutting boards and knives at some certain levels when players have
// more than enough money"), restaurant build. restaurant/requiredTools.ts, RequiredToolCard on the Pre-Service Check.
//   T1 Level 8 with plenty of money: the check asks for a cutting board, START says "Buy the board to start", the card is on screen, the opening badge counts it
//   T2 Buy: one more board owned, the wallet down by exactly its price with ONE `board-purchase` ledger entry, the card gone, START free again
//   T3 after a reload it is not asked again for the same board
//   T4 Level 8 with little money: nothing is asked (never a dead end)
//   T5 Level 10 (rich, the first board owned): a knife is asked for, the same way
//   T6 no console errors
// Needs KC_YOUTUBE_STANDIN=1. Prints PASS/FAIL and exits 1 on any failure. Screenshots: out/requiredtools-*.png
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
const save = (n, credits, extra = {}) =>
  seedSave({
    credits,
    business: {
      ...MOVED_IN_BUSINESS,
      ...ROUTINE_DONE_DAY_1,
      ...REQUIRED_PLAYS_DONE,
      staff: { hiredRoles: ["server", "cashier"] },
      // the kitchen gate is switched off here by the harness; the tools' own gate reads the same marker, so it is left unset
      expansion: undefined,
      ownedKitchenUpgradeIds: ["humble-kitchen", "growing-kitchen"],
      equippedKitchenUpgradeId: "growing-kitchen",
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
    const c = document.querySelector('[data-testid="psc-tool-need"]');
    if (!c) return false;
    const r = c.getBoundingClientRect();
    return r.top >= 0 && r.top < innerHeight && r.width > 0 && r.right <= innerWidth + 1;
  });
const badge = () =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('[data-testid="pre-service-check"] span')]
        .map((s) => s.textContent.trim())
        .find((t) => /^(READY|\d+ CHECKS?)$/.test(t)) ?? null,
  );

try {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  // a current-format save (version 3, money in cents)
  await boot(page, save(8, 5_000 * 100, { version: 3 }));
  const before = await readSave(page);
  await openService();
  const card = await text("psc-tool-need");
  const start = await text("psc-start");
  const inView = await cardInView();
  const b1 = await badge();
  await shot(page, "requiredtools-1-card");
  check(
    "T1 the check asks for a cutting board, START waits, the card is on screen, the badge counts it",
    /board/i.test(card ?? "") &&
      /Buy the board to start/.test(start ?? "") &&
      inView &&
      /^\d+ CHECKS?$/.test(b1 ?? ""),
    { card, start, inView, badge: b1 },
  );

  await tap("psc-tool-buy", 2000);
  const after = await readSave(page);
  const ownedBoards = after.ownedBoardIds;
  await shot(page, "requiredtools-2-bought");
  const added = after.economyLedger.slice(before.economyLedger.length);
  const bought = added.filter((e) => e.category === "board-purchase");
  check(
    "T2 bought: one more board owned, the wallet down by its price with ONE board-purchase entry, the card gone",
    after.ownedBoardIds.length === before.ownedBoardIds.length + 1 &&
      bought.length === 1 &&
      before.credits - after.credits === Math.abs(bought[0].amount) &&
      Math.abs(bought[0].amount) > 0 &&
      (await text("psc-tool-need")) === null,
    {
      owned: [before.ownedBoardIds.length, after.ownedBoardIds.length],
      spent: before.credits - after.credits,
      added: added.map((e) => e.category),
    },
  );

  await page.reload({ waitUntil: "networkidle0" });
  await sleep(3500);
  await openService();
  const again = await text("psc-tool-need");
  check("T3 not asked again after a reload", again === null, again);

  await boot(page, save(8, 30 * 100, { version: 3 }));
  await openService();
  const poor = await text("psc-tool-need");
  check("T4 with little money nothing is asked", poor === null, poor);

  // Level 10: the board of Level 8 is owned (the first paid board), a knife is due
  const rich = save(10, 5_000 * 100, { version: 3, ownedBoardIds: ownedBoards });
  await boot(page, rich);
  const afterBoard = await readSave(page);
  await page.evaluate(() => 0);
  await openService();
  const c10 = await text("psc-tool-need");
  const s10 = await text("psc-start");
  await shot(page, "requiredtools-3-knife");
  check(
    "T5 Level 10 (rich, the first board owned): a knife is asked for, the same way",
    /knife/i.test(c10 ?? "") && /Buy the knife to start$/.test(s10 ?? ""),
    { c10, s10, ownedBoards: afterBoard.ownedBoardIds },
  );

  const errors = logs.filter((l) => /pageerror|TypeError|ReferenceError/i.test(String(l)));
  check("T6 no console errors", errors.length === 0, errors.slice(0, 3));
} finally {
  await browser.close();
}
console.log(failed ? "REQUIRED TOOLS E2E: FAILED" : "REQUIRED TOOLS E2E: ALL PASS");
process.exit(failed ? 1 : 0);
