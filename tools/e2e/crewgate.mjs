// THE CREW IS ASKED FOR (developer 2026-12-31: "these chefs and other staffs doesn't have any role and they are not mandatory to hire at some point"):
//   G1 Level 14: the check does not ask for a cook, and the Staff page says "Needed in 1 service" on the Line Cook with a plain job line
//   G2 Level 15 without a Line Cook: the check names the person, START does not start and leads to hiring
//   G3 that button opens the Staff page on the Line Cook, "Needed now"; the hire takes the fee once, with one ledger entry
//   G4 back on the check the Line Cook is no longer asked for
//   G5 no console errors
// Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/crewgate.mjs
import {
  MOVED_IN_BUSINESS,
  ROUTINE_DONE_DAY_1,
  REQUIRED_PLAYS_DONE,
  PAIGE_QUIET,
  launch,
  boot,
  seedSave,
  sleep,
  readSave,
  clickButton,
  openShortcut,
  shot,
} from "./harness.mjs";

let failed = false;
const check = (id, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
  if (!ok) failed = true;
};
const FOOD =
  "tomato cucumber potato carrot bread garlic basil mozzarella mushroom baguette chicken zucchini onion eggplant steak salmon lettuce cheddar".split(
    " ",
  );
const saveAt = (n) =>
  seedSave({
    version: 3,
    credits: 2_000_000,
    business: {
      ...MOVED_IN_BUSINESS,
      ...ROUTINE_DONE_DAY_1,
      ...REQUIRED_PLAYS_DONE,
      assistant: PAIGE_QUIET,
      staff: { hiredRoles: ["server", "cashier"] },
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      inventory: Object.fromEntries(
        FOOD.map((id) => [id, { ingredientId: id, quantity: 9, unitCost: 0, purchaseDay: 1 }]),
      ),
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
const openCheck = async () => {
  await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(1200);
  await clickButton(page, /^Open for service$/).catch(() => null);
  await sleep(2200);
};
const asked = () =>
  page.evaluate(() => ({
    open: !!document.querySelector('[data-testid="pre-service-check"]'),
    note: document.querySelector('[data-testid="psc-staff-needed"]')?.textContent ?? "",
    row: document.querySelector('[data-psc-staff="line-cook"]')?.textContent ?? "",
  }));
const cook = () =>
  page.evaluate(() => {
    const c = document.querySelector('[data-staff-role="line-cook"]');
    const r = c?.getBoundingClientRect();
    return {
      text: c?.textContent ?? "",
      needed: c?.getAttribute("data-staff-needed") ?? null,
      seen: !!r && r.top < innerHeight && r.bottom > 0,
    };
  });

try {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await boot(page, saveAt(14));
  await openCheck();
  const at14 = await asked();
  await boot(page, saveAt(14));
  await openShortcut(page, "business");
  await sleep(800);
  await clickButton(page, /Staff$/);
  await sleep(900);
  const card = await cook();
  check(
    "G1 Level 14: not asked for yet; the Staff page says when and what for",
    at14.open &&
      at14.note === "" &&
      /Food cooks faster/.test(card.text) &&
      /Needed in 1 service\b/.test(card.text),
    { at14, card },
  );

  await boot(page, saveAt(15));
  const before = await readSave(page);
  await openCheck();
  const at15 = await asked();
  await shot(page, "crewgate-check");
  const start = await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .map((b) => b.textContent.trim())
      .find((t) => /^Hire .*Line Cook/.test(t)),
  );
  check(
    "G2 Level 15: the check asks for the Line Cook and START waits",
    at15.open && /Line Cook/.test(at15.note) && !!start,
    {
      at15,
      start,
    },
  );

  await clickButton(page, /^Hire .*Line Cook/);
  await sleep(1500);
  const now = await cook();
  await shot(page, "crewgate-staff");
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-staff-role="line-cook"] button')]
      .find((b) => /Hire/.test(b.textContent))
      ?.click(),
  );
  await sleep(1000);
  const after = await readSave(page);
  const added = after.economyLedger.slice(before.economyLedger.length);
  check(
    "G3 the Staff page opens on the Line Cook, marked Needed now; the hire takes $136 once",
    now.needed === "true" &&
      now.seen &&
      after.business.staff.hiredRoles.includes("line-cook") &&
      added.filter((e) => e.category === "staff-purchase").length === 1 &&
      before.credits - after.credits === 13_600,
    { now, added, spent: before.credits - after.credits },
  );

  await openCheck();
  const done = await asked();
  check(
    "G4 then the check no longer asks for anybody",
    done.open && done.note === "" && /On staff/.test(done.row),
    done,
  );
} catch (e) {
  await shot(page, "crewgate-error").catch(() => null);
  check("G0 ran to the end", false, String(e).slice(0, 200));
}
const errors = (logs ?? []).filter(
  (l) => /^(error|pageerror)/.test(l) && !/bridge|favicon|ERR_/.test(l),
);
check("G5 no console errors", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? "CREW GATE: FAILED" : "CREW GATE: ALL PASS");
process.exit(failed ? 1 : 0);
