// Bug report 2026-11-29 (daily supplies and wear), restaurant build, in a real browser.
//   S1 Closing Time lists what wore out and what is running out, with a "Restock in the Market" button (48 px), at phone and wide sizes.
//   S2 the button opens the Market at that supply: its card says "1 pack = 3 days" and how many days are left; buying one pack adds three.
//   S3 the Pre-Service Check stops on an essential that has run out, and says which.
//   S4 no console errors.
// Screenshots: out/daily-*.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  launch,
  boot,
  seedSave,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  INSPECTOR_AWAY,
  openShortcut,
  clickButton,
  sleep,
  readSave,
  shot,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();

const line = (units) => ({ units, costBasis: units * 10 });
const SHELVES = {
  "paper-napkins": line(4000),
  tissues: line(36),
  "toilet-paper": line(4),
  "paper-towels": line(4000),
  "hand-soap": line(4),
  "sponges-cloths": line(10),
  disinfectant: line(12),
  "floor-cleaner": line(4),
  "bin-liners": line(500),
  "dish-soap": line(4),
  "cleaning-liquid": line(4),
  "deli-sheets": line(1000),
  "food-wrap": line(1000),
  "dinner-plates": line(24),
  "dinner-forks": line(24),
  "dinner-knives": line(24),
  "side-plates": line(36),
  "soup-bowls": line(24),
  "soup-spoons": line(24),
  "water-glasses": line(24),
  "menu-stands": line(6),
  "salt-pepper": line(12),
  "napkin-holders": line(6),
  "water-jugs": line(6),
  whisks: line(1),
  "frying-pans": line(2),
  "sheet-pans": line(2),
  tongs: line(2),
};
const base = (level, stock, extra = {}) =>
  seedSave({
    credits: 900_000,
    business: {
      ...MOVED_IN_BUSINESS,
      // every required first play up to Level 13 is done (business/requiredPlays.ts)
      firstPlays: [
        "stockroom",
        "inspection",
        "fridge-sort",
        "fridge-check",
        "festival",
        "car-park",
      ],
      assistant: PAIGE_QUIET,
      healthInspector: INSPECTOR_AWAY,
      staff: { hiredRoles: ["server", "cashier"] },
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      supplies: { ...MOVED_IN_BUSINESS.supplies, stock },
      ...extra,
    },
    levelProgress: {
      currentLevelId: `level-${level}`,
      highestUnlockedLevelId: `level-${level}`,
      completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

// ---------- S1: Closing Time ----------
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await boot(
  page,
  base(20, SHELVES, {
    // day 6 takes the last third of a pack: 4 rolls of 12, so the toilet paper runs out tonight
    restaurantDay: {
      day: 6,
      opened: true,
      servicesDone: 3,
      servicesPlanned: 3,
      closingDue: true,
      openingCredits: 800_000,
      openingLevel: 18,
    },
  }),
);
await sleep(2500);
const closing = () =>
  page.evaluate(() => {
    const c = document.querySelector('[data-testid="closing-time"]');
    const button = c?.querySelector('[data-testid="closing-restock"]')?.getBoundingClientRect();
    return {
      shown: !!c,
      worn: [...(c?.querySelectorAll("[data-worn]") ?? [])].map((n) => n.innerText.trim()),
      daily: c?.querySelector('[data-testid="closing-daily"]')?.innerText.trim() ?? "",
      restockHeight: button ? Math.round(button.height) : 0,
      replace: !!c?.querySelector('[data-testid="closing-replace"]'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
const sizes = {};
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [1280, 720],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(500);
  sizes[w] = await closing();
  await page.evaluate(() =>
    document.querySelector('[data-testid="closing-daily"]')?.scrollIntoView({ block: "center" }),
  );
  await sleep(300);
  await shot(page, `daily-closing-${w}`);
}
check(
  "S1 Closing Time lists what wore out and the toilet paper running out, with a 48 px restock button, no sideways scroll (320/390/1280)",
  Object.values(sizes).every(
    (c) =>
      c.shown &&
      c.worn.length >= 1 &&
      /Running out: .*Toilet paper/.test(c.daily) &&
      c.restockHeight >= 47.5 &&
      c.replace &&
      c.overflow <= 0,
  ),
  sizes,
);

// ---------- S2: the Market ----------
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await sleep(400);
await page.evaluate(() => document.querySelector('[data-testid="closing-restock"]')?.click());
await sleep(1500);
const card = () =>
  page.evaluate(() => {
    const c = document.querySelector('[data-supply="toilet-paper"]');
    return c
      ? {
          days: c.querySelector("[data-daily]")?.getAttribute("data-daily") ?? null,
          text: c.querySelector("[data-daily]")?.innerText.trim() ?? "",
          needed: c.getAttribute("data-needed"),
        }
      : null;
  });
const before = await card();
await shot(page, "daily-market-before");
const money0 = (await readSave(page)).credits;
await page.evaluate(() => {
  const c = document.querySelector('[data-supply="toilet-paper"]');
  [...(c?.querySelectorAll("button") ?? [])]
    .find((b) => /^Buy|Buy ·|\$/.test(b.innerText))
    ?.click();
});
await sleep(1200);
const after = await card();
const saved = await readSave(page);
await shot(page, "daily-market-after");
check(
  "S2 the Market card says 1 pack = 3 days with 1 day left (needed tonight); one pack makes it 4 days",
  before?.days === "1" &&
    /1 pack = 3 days · 1 day in stock/.test(before.text) &&
    before.needed === "tonight" &&
    after?.days === "4" &&
    saved.business.supplies.stock["toilet-paper"].units === 16 &&
    saved.credits < money0,
  { before, after, paid: money0 - saved.credits },
);

// ---------- S3: the Pre-Service Check ----------
const FOOD = Object.fromEntries(
  [
    "tomato",
    "carrot",
    "lettuce",
    "onion",
    "basil",
    "potato",
    "cucumber",
    "garlic",
    "bread",
    "mushroom",
    "mozzarella",
    "baguette",
    "chicken",
    "zucchini",
  ].map((id) => [id, { ingredientId: id, quantity: 20, unitCost: 100, purchaseDay: 1 }]),
);
// (the day is already open, so the morning's delivery list does not come first)
await boot(
  page,
  base(
    13,
    { ...SHELVES, "toilet-paper": line(0) },
    {
      inventory: FOOD,
      // today's sauce and car park are done (business day 6)
      sauceStation: { doneDay: 6 },
      carPark: { doneDay: 6 },
      restaurantDay: {
        day: 6,
        opened: true,
        servicesDone: 1,
        servicesPlanned: 3,
        closingDue: false,
        openingCredits: 800_000,
        openingLevel: 12,
      },
    },
  ),
);
await sleep(1500);
await openShortcut(page, "kitchen");
await sleep(900);
await clickButton(page, /^Open for service$/).catch(() => null);
await sleep(1800);
const sheet = await page.evaluate(() => {
  const s = document.querySelector('[data-testid="pre-service-check"]');
  return {
    shown: !!s,
    says: /Toilet paper/.test(s?.innerText ?? "") && /out of stock/i.test(s?.innerText ?? ""),
    floor: !!document.querySelector('[data-testid="service-floor"]'),
  };
});
await page.evaluate(() => {
  const s = document.querySelector('[data-testid="pre-service-check"]');
  [...(s?.querySelectorAll("*") ?? [])]
    .reverse()
    .find((n) => /Toilet paper/.test(n.textContent) && n.children.length === 0)
    ?.scrollIntoView({ block: "center" });
});
await sleep(400);
await shot(page, "daily-precheck");
check(
  "S3 the Pre-Service Check stops for the toilet paper that ran out",
  sheet.shown && sheet.says && !sheet.floor,
  sheet,
);

const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/bridge|favicon|ERR_/.test(l));
check("S4 no console errors", errors.length === 0, errors.slice(0, 5));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(
  failed.length
    ? `\nDAILY SUPPLIES E2E: ${failed.length} FAILURE(S)`
    : "\nDAILY SUPPLIES E2E: ALL PASS",
);
process.exit(failed.length ? 1 : 0);
