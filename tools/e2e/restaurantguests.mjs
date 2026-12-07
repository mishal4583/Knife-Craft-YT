// Menu guests, in a real browser, on a RESTAURANT_MODE build (the default build). Run with tsx, because the expected guest, price and count come from the
// game's own rules:  npx tsx tools/e2e/restaurantguests.mjs
// RULE CHANGES this test had missed (re-written 2026-12-07): the 91-level campaign (Level 12 is a batch order, which takes no menu guest) and the later
// guest timetable (two guests a service from Level 11, it was one).
//   1. Level 11: after its own order is served, the result shows Finish Level AND "Menu guest 1/N: <dish> · $price", as the game's rule says.
//   2. Taking the guest brings a new order of that dish into the same service (cut as usual).
//   3. Serving the guest pays exactly the shown price with ONE "business-revenue" entry and saves the guest count; the next guest (2/N) is offered.
//   4. Finish Level completes the level once (its own completion reward), the guest count is dropped, and a replay offers no guest.
//   5. With only the level's own food in the fridge, the guest button says the dish isn't in stock and is disabled.
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  ROUTINE_DONE_DAY_1,
  REQUIRED_PLAYS_DONE,
  sweepCash,
  launch,
  boot,
  seedSave,
  sleep,
  clickButton,
  readSave,
  shot,
  text,
  doClosingChores,
} from "./harness.mjs";
import { playToReport } from "./solver.mjs";
import fs from "node:fs";
import { getLevel } from "../../src/game/levels/LevelManager.ts";
import { menuGuestQueue, nextMenuGuest } from "../../src/game/restaurant/menuGuests.ts";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const flat = async () => (await text(page)).replace(/\s+/g, " ");
const { browser, page, logs } = await launch();
// GameShell draws the game at a fixed 540×960 logical size and scales it to the screen, so
// the result panel wraps the same at every phone width; the solver needs the default viewport.

async function prepare(title) {
  await page.evaluate(() =>
    [...document.querySelectorAll("nav button")]
      .find((x) => x.textContent.includes("Kitchen"))
      ?.click(),
  );
  await sleep(500);
  await clickButton(page, /^See all orders/);
  await sleep(700);
  await page.evaluate((name) => {
    const h = [...document.querySelectorAll("p")].find((p) => p.textContent.trim() === name);
    let n = h;
    for (let i = 0; i < 8 && n; i++) {
      n = n.parentElement;
      const b =
        n &&
        [...n.querySelectorAll("button")].find((x) =>
          /^(Prepare|Replay)$/.test(x.textContent.trim()),
        );
      if (b) {
        b.click();
        return;
      }
    }
  }, title);
  await sleep(900);
  if (await page.evaluate(() => !!document.querySelector('[data-testid="pre-service-check"]'))) {
    await clickButton(
      page,
      /^((?:OPEN THE RESTAURANT|🚪 Open restaurant)|(?:START SERVICE|🔥 Start service))$/,
    );
    await sleep(800);
  }
}
async function cookAndServe() {
  await page.waitForFunction(
    () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
    {
      timeout: 30000,
    },
  );
  const played = await playToReport(page, { maxMs: 150000 });
  await clickButton(page, /^Continue$/);
  await sleep(900);
  if (/ORDER READY/i.test(await flat())) {
    await clickButton(page, /^Serve to /);
    await sleep(1000);
  }
  return played.ok;
}
const guestButton = () =>
  page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      /Menu guest/.test(x.textContent),
    );
    return b ? { text: b.textContent.trim(), disabled: b.disabled } : null;
  });
// A full fridge and shelves (as adbonuses.mjs does), so whatever the level and its guests order can be cooked.
const idsIn = (file, re) =>
  [...fs.readFileSync(new URL(file, import.meta.url), "utf8").matchAll(re)].map((m) => m[1]);
const ALL_FOOD = Object.fromEntries(
  idsIn("../../src/game/definitions.ts", /^\s{2}"?([a-z][a-z-]*)"?: \{\s*$/gm).map((id) => [
    id,
    { ingredientId: id, quantity: 40, unitCost: 0, purchaseDay: 1 },
  ]),
);
const SUPPLIES = Object.fromEntries(
  [
    ...fs
      .readFileSync(new URL("../../src/game/business/businessSupplies.ts", import.meta.url), "utf8")
      .split("export type SupplyId =")[1]
      .split(";")[0]
      .matchAll(/\|\s*"([a-z-]+)"/g),
  ].map((m) => [m[1], { units: 60, costBasis: 100 }]),
);
const saveAt = (n, credits, inventory = {}) =>
  seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      ...ROUTINE_DONE_DAY_1,
      ...REQUIRED_PLAYS_DONE,
      inventory,
      supplies: { stock: SUPPLIES },
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      restaurantStaff: { specialists: ["mexican-chef"] },
      // The Server and the Cashier are required for a service (2026-11-03).
      staff: { hiredRoles: ["server", "cashier"] },
    },
    credits,
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    },
    story: { introDone: true, milestoneMask: 127, finaleSeen: false },
  });

// ---------- 1. Level 11: the guest is offered after the level's own order ----------
const LEVEL = getLevel("level-11");
await boot(page, saveAt(11, 5000, ALL_FOOD));
await prepare("Beetroot & Orange Plate");
const own = await cookAndServe();
const offer = await guestButton();
const finishShown = /Next Customer|Back to Kitchen/.test(await flat());
await shot(page, "restaurant-guest-offer");
const atOffer = await readSave(page);
const expected = nextMenuGuest(atOffer, LEVEL);
const total = menuGuestQueue(atOffer, LEVEL).length;
const dishName = /: (.+) · \$/.exec(offer?.text ?? "")?.[1];
const price = Math.round(
  Number((/\$([\d,]+\.\d\d)/.exec(offer?.text ?? "")?.[1] ?? "0").replace(/,/g, "")) * 100,
);
check(
  "1 after Level 11's own order: Finish Level and 'Menu guest 1/N: <dish> · $price', the guest the game's rule brings",
  own &&
    finishShown &&
    !!offer &&
    !offer.disabled &&
    total >= 2 &&
    offer.text.includes(`Menu guest 1/${total}`) &&
    dishName === expected?.dish.name &&
    price === expected?.pays,
  {
    own,
    finishShown,
    offer,
    expected: expected && { dish: expected.dish.name, pays: expected.pays, total },
  },
);

const fit = await page.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => /Menu guest/.test(x.textContent));
  const r = b?.getBoundingClientRect();
  return {
    height: r?.height ?? 0,
    clipped: b ? b.scrollHeight > b.clientHeight + 1 : true,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});
await shot(page, "restaurant-guest-offer-320");
check(
  "1b the guest button fits its text (≥ 48 px, nothing clipped, no sideways scroll)",
  fit.height >= 47.5 && !fit.clipped && fit.overflow <= 0,
  fit,
);

// ---------- 2. Taking the guest ----------
await sweepCash(page); // the level's own order is paid first, so the ledger below holds the guest's money alone
await clickButton(page, /Menu guest 1\//);
await sleep(1200);
const inOrder = await flat();
check(
  "2 the guest's order comes into the same service",
  /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(inOrder) && !/Next Customer/.test(inOrder),
);

// ---------- 3. Serving the guest ----------
const before = await readSave(page);
const cooked = await cookAndServe();
// the guest's money lies on the table until it is taken (economy/pendingCash.ts, developer 2026-11-01)
await sweepCash(page);
const after = await readSave(page);
const entries = after.economyLedger.slice(before.economyLedger.length);
const afterOffer = await guestButton();
check(
  "3 the guest pays exactly the shown price with ONE business-revenue entry; the count is saved; the next guest is offered",
  cooked &&
    entries.filter((e) => e.category === "business-revenue").length === 1 &&
    entries.find((e) => e.category === "business-revenue").amount === price &&
    // (a happy guest may leave a tip beside the price, in its own entry; the wallet moves by exactly the entries)
    entries.every((e) => ["business-revenue", "customer-tip"].includes(e.category)) &&
    after.credits - before.credits === entries.reduce((t, e) => t + e.amount, 0) &&
    after.levelProgress.menuGuests?.["level-11"] === 1 &&
    !!afterOffer &&
    afterOffer.text.includes(`Menu guest 2/${total}`) &&
    /Next Customer|Back to Kitchen/.test(await flat()),
  { entries, price, guests: after.levelProgress.menuGuests, afterOffer },
);

// ---------- 4. Finish, replay ----------
await clickButton(page, /^(Next Customer|Back to Kitchen)$/);
await sleep(1000);
// Developer 2026-10-10: the Level Complete card goes as soon as the player opens another page
// (the Market here; an achievement-to-collect card may follow, so the Level Complete one is checked).
const levelCompleteUp = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="banner-close"]')].some((b) =>
      /LEVEL COMPLETE/i.test(b.parentElement?.innerText ?? ""),
    ),
  );
const cardUp = await levelCompleteUp();
await page.evaluate(() => document.querySelector('[data-nav="shop"]')?.click());
await sleep(300);
const cardAfter = await levelCompleteUp();
check("4c opening another page closes the Level Complete card at once", cardUp && !cardAfter, {
  cardUp,
  cardAfter,
});
await page.evaluate(() =>
  [...document.querySelectorAll("nav button")]
    .find((x) => x.textContent.includes("Kitchen"))
    ?.click(),
);
await sleep(800);
const done = await readSave(page);
const reward = done.economyLedger.filter(
  (e) => e.category === "completion-reward" && e.description === "level-11",
).length;
check(
  "4a Finish Level completes Level 11 once and drops the guest count",
  done.levelProgress.completedLevelIds.includes("level-11") &&
    reward === 1 &&
    done.levelProgress.menuGuests?.["level-11"] === undefined,
  { reward, menuGuests: done.levelProgress.menuGuests },
);
const closing = await page.evaluate(() => !!document.querySelector('[data-testid="closing-time"]'));
if (closing) {
  await doClosingChores(page);
  await clickButton(page, /^Close for the night/);
  await sleep(600);
}
await prepare("Beetroot & Orange Plate");
await cookAndServe();
check("4b a replay offers no menu guest", (await guestButton()) === null);

// ---------- 5. Level 11 again, only the own order's food in the fridge: the guest's dish is not in stock ----------
// (RULE CHANGE: the game now offers another dish you do have when it can, so the fridge holds nothing any menu dish is made of)
const OWN_FOOD = Object.fromEntries(["beetroot", "orange"].map((id) => [id, ALL_FOOD[id]]));
await boot(page, saveAt(11, 5000, OWN_FOOD));
await prepare("Beetroot & Orange Plate");
await cookAndServe();
const stockOffer = await guestButton();
await shot(page, "restaurant-guest-nostock");
check(
  "5 with only the own order's food: the guest's dish isn't in stock, the button says so and is disabled",
  !!stockOffer && stockOffer.disabled && /not in stock/.test(stockOffer.text),
  stockOffer,
);

const errors = logs.filter((l) => /pageerror|error:/.test(l) && !/favicon/.test(l));
check("6 no page errors", errors.length === 0, errors.slice(0, 5));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(
  failed.length
    ? `RESTAURANT GUESTS E2E: ${failed.length} FAILURE(S)`
    : "RESTAURANT GUESTS E2E: ALL PASS",
);
process.exit(failed.length ? 1 : 0);
