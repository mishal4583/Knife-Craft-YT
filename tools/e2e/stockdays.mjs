// Stock up for three days, sort it once (developer 2026-12-26; restaurant/stockDays.ts, supplyDay.ts), a Level 13 save with plenty of money, driven through the real Market:
//   1. before food comes the supplies are on sale;
//   2. the plan is the three-day list only (no 1 / 2 / 3 day choice), and "Buy all" is one delivery;
//   3. that day the supplies say "Tomorrow" (what is needed today is still sold), at four window sizes with nothing cut off or sideways;
//   4. the Fridge Sort is one round; food bought later that day or the next day brings no other round;
//   5. the next day the supplies are on sale again;
//   6. a player with little money keeps the choice of days;
//   7. on the food day the first shopping list (Level 6) names its tools with "Tomorrow", and Inventory's Restock tile opens a counter that sells (bugs found 2026-12-26).
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  INSPECTOR_AWAY,
  MOVED_IN_BUSINESS,
  REQUIRED_PLAYS_DONE,
  UPGRADES_AWAY,
  boot,
  launch,
  openShortcut,
  readSave,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, ok ? "" : JSON.stringify(detail));
};
// (a seeded wallet is in dollars: the game turns it into cents when it loads the save)
const at13 = (credits, business = {}) =>
  seedSave({
    credits,
    business: {
      ...MOVED_IN_BUSINESS,
      ...REQUIRED_PLAYS_DONE,
      healthInspector: INSPECTOR_AWAY,
      requiredUpgrades: UPGRADES_AWAY,
      refrigerator: { refrigeratorId: "commercial-refrigerator", condition: 100 },
      inventory: {},
      stockroomSort: { rounds: 3 },
      fridgeSort: { rounds: 3 },
      ...business,
    },
    levelProgress: {
      currentLevelId: "level-13",
      highestUnlockedLevelId: "level-13",
      completedLevelIds: Array.from({ length: 12 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

/** Dollars at Level 6: today's food is $10.50 and three days $26.66, so this pays for today (and the quick restock), but not twice for three days. */
const MODEST = 30;

const { browser, page, logs } = await launch();
const openMarket = async () => {
  await page.evaluate(() => document.querySelector('[data-nav="shop"]')?.click());
  await page.waitForSelector('nav[aria-label="Shop categories"]', { timeout: 20000 });
  await sleep(500);
};
const tab = async (id) => {
  await page.evaluate((c) => document.querySelector(`[data-category="${c}"]`)?.click(), id);
  await sleep(600);
};
const supplyTabs = () =>
  page.$$eval("[data-category]", (bs) =>
    bs
      .map((b) => b.getAttribute("data-category"))
      .filter((c) => ["culinary", "service", "packaging", "cleaning"].includes(c)),
  );
const counters = () =>
  page.evaluate(() => {
    const cards = [...document.querySelectorAll("[data-supply]")];
    return {
      foodDay: !!document.querySelector('[data-testid^="market-food-day-"]'),
      cards: cards.length,
      tomorrow: cards.filter((c) => c.querySelector('[data-testid="supply-tomorrow"]')).length,
      neededClosed: cards
        .filter(
          (c) =>
            ["today", "tonight", "guests"].includes(c.getAttribute("data-needed") ?? "") &&
            c.querySelector('[data-testid="supply-tomorrow"]'),
        )
        .map((c) => c.getAttribute("data-supply")),
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
const plan = () =>
  page.evaluate(() => {
    const p = document.querySelector('[data-testid="market-plan"]');
    return {
      stockUp: p?.querySelector('[data-testid="market-plan-stock-up"]')?.textContent ?? "",
      choice: !!p?.querySelector('[role="radiogroup"]'),
      buyAll: [...(p?.querySelectorAll("button") ?? [])]
        .map((b) => b.textContent?.trim() ?? "")
        .find((t) => /Buy all|Buy everything|Stock/i.test(t)),
    };
  });

try {
  await boot(page, at13(50_000));
  await openMarket();
  const tabs = await supplyTabs();
  await tab(tabs[0]);
  const morning = await counters();
  check(
    "1 before any food comes the supplies are on sale",
    tabs.length > 0 && morning.cards > 0 && !morning.foodDay && morning.tomorrow === 0,
    { tabs, morning },
  );

  await tab("ingredients");
  const p = await plan();
  await shot(page, "stockdays-plan-390");
  check(
    "2 with plenty of money the plan is the three-day list, with no choice of days",
    /3 days in one go/.test(p.stockUp) && !p.choice && !!p.buyAll,
    p,
  );
  await page.evaluate(() => {
    const el = document.querySelector('[data-testid="market-plan"]');
    [...el.querySelectorAll("button")]
      .find((b) => /Buy all|Buy everything|Stock/i.test(b.textContent ?? ""))
      ?.click();
  });
  await sleep(1200);
  const s1 = await readSave(page);
  const f1 = s1.business.fridgeSort;
  check(
    "3 one tap buys it all: one delivery for three days",
    f1.crate?.length > 3 && f1.days === 3 && f1.restUntil - f1.day === 3 && s1.credits < 5_000_000,
    { credits: s1.credits, f1 },
  );

  let worst = null;
  let closed = 0;
  for (const c of tabs) {
    await tab(c);
    const now = await counters();
    closed += now.tomorrow;
    if (!worst && (!now.foodDay || now.neededClosed.length > 0)) worst = { c, now };
  }
  check(
    "4 that day the supplies wait for tomorrow, and nothing needed today is closed",
    !worst && closed > 0,
    { worst, closed },
  );
  const fits = [];
  await tab(tabs[0]);
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1520, 760],
  ]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await sleep(700);
    const m = await page.evaluate(() => {
      const label = document.querySelector('[data-testid="supply-tomorrow"]');
      label?.scrollIntoView({ block: "center" });
      const r = label?.getBoundingClientRect();
      const panel = document.querySelector('[data-testid^="market-food-day-"]');
      return {
        sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
        cut: label ? label.scrollWidth > label.clientWidth + 1 : true,
        inside: r ? r.left >= 0 && r.right <= window.innerWidth + 1 : false,
        panelCut: panel ? panel.scrollWidth > panel.clientWidth + 1 : true,
      };
    });
    await shot(page, `stockdays-tomorrow-${w}`);
    await page.evaluate(() =>
      document
        .querySelector('[data-testid^="market-food-day-"]')
        ?.scrollIntoView({ block: "center" }),
    );
    await sleep(200);
    await shot(page, `stockdays-foodday-${w}`);
    fits.push({ w, ...m });
  }
  check(
    "5 the closed supplies fit at 320, 390, 844 and 1520 wide",
    fits.every((f) => !f.sideways && !f.cut && f.inside && !f.panelCut),
    fits,
  );
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });

  // the delivery sorted (as the game leaves it), then one more purchase the same day and the next day
  const sorted = structuredClone(s1);
  delete sorted.business.fridgeSort.crate;
  delete sorted.business.fridgeSort.counts;
  delete sorted.business.fridgeSort.days;
  const buyOne = async (day) => {
    const next = structuredClone(sorted);
    next.business.calendar = { ...next.business.calendar, businessDay: day };
    next.business.restaurantDay = { ...(next.business.restaurantDay ?? {}), day };
    await boot(page, next);
    await openMarket();
    await tab("ingredients");
    const before = (await readSave(page)).credits;
    await page.evaluate(() => {
      const card = document.querySelector('[data-ingredient="tomato"], [data-ingredient]');
      [...card.querySelectorAll("button")].find((b) => /^Buy/.test(b.textContent ?? ""))?.click();
    });
    await sleep(900);
    const after = await readSave(page);
    return { paid: after.credits < before, crate: after.business.fridgeSort?.crate?.length ?? 0 };
  };
  const day = f1.day;
  const same = await buyOne(day);
  const nextDay = await buyOne(day + 1);
  await tab(tabs[0]);
  const open = await counters();
  check(
    "6 after sorting, more food that day or the next goes straight into the fridge: no other round",
    same.paid && nextDay.paid && same.crate === 0 && nextDay.crate === 0,
    { same, nextDay },
  );
  check(
    "7 the next day the supplies are on sale again",
    !open.foodDay && open.tomorrow === 0,
    open,
  );
  const again = await buyOne(day + 3);
  check(
    "8 three days later the next delivery is sorted again",
    again.paid && again.crate > 0,
    again,
  );

  await boot(page, at13(30));
  await openMarket();
  await tab("ingredients");
  const poor = await plan();
  check(
    "9 a player with $30 keeps the choice of one, two or three days",
    !poor.stockUp && poor.choice,
    { credits: (await readSave(page)).credits, poor },
  );
  // the food day at Level 6: the first shopping list is read now, bought tomorrow
  const six = at13(50_000, {
    fridgeSort: { rounds: 3, day: 40, restUntil: 43 },
    calendar: { businessDay: 40 },
    restaurantDay: { day: 40 },
    supplies: { stock: { "burger-boxes": { units: 2, costBasis: 100 } } },
  });
  six.levelProgress = {
    ...six.levelProgress,
    currentLevelId: "level-6",
    highestUnlockedLevelId: "level-6",
    completedLevelIds: ["level-1", "level-2", "level-3", "level-4", "level-5"],
  };
  await boot(page, six);
  await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(600);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => /Open for service$/.test((b.textContent ?? "").trim()))
      ?.click(),
  );
  await page.waitForSelector('[data-testid="psc-shopping-list"]', { timeout: 20000 });
  const list = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="psc-shopping-list"]');
    el.scrollIntoView({ block: "center" });
    return {
      tools: el.querySelectorAll("[data-shopping-tool]").length,
      tomorrow: el.querySelectorAll('[data-testid="shopping-tool-tomorrow"]').length,
      buys: [...el.querySelectorAll("button")].filter((b) => /^Buy/.test(b.textContent ?? ""))
        .length,
      // a tool the same sheet asks for now must have its Buy button
      stillNeeded: [...document.querySelectorAll('[data-testid="psc-tools"] li')]
        .map((li) => (li.textContent ?? "").trim())
        .filter((t) =>
          [...el.querySelectorAll("[data-shopping-tool]")].some(
            (x) =>
              x.querySelector('[data-testid="shopping-tool-tomorrow"]') &&
              t.includes((x.querySelector("p span")?.textContent ?? "-").split(" · ")[0]),
          ),
        ),
      allYours: /Every tool coming up is yours/.test(el.textContent ?? ""),
    };
  });
  await sleep(300);
  await shot(page, "stockdays-shopping-390");
  check(
    '9b the first shopping list names its tools on the food day: Buy on what is needed now, "Tomorrow" on the rest',
    list.tomorrow > 0 &&
      list.buys > 0 &&
      list.tomorrow + list.buys === list.tools &&
      list.stillNeeded.length === 0 &&
      !list.allYours,
    list,
  );
  await boot(page, six);
  await openShortcut(page, "inventory");
  await sleep(900);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => /^\S*\s*Supplies/.test((b.textContent ?? "").trim()))
      ?.click(),
  );
  await page.waitForSelector("[data-supply-attention] button", { timeout: 20000 });
  const tile = await page.evaluate(() => {
    const li = document.querySelector('[data-supply-attention="burger-boxes"]');
    li?.querySelector("button")?.click();
    return !!li;
  });
  await sleep(1200);
  const sells = await page.evaluate(() => {
    const card = document.querySelector('[data-supply="burger-boxes"]');
    return {
      card: !!card,
      closed: !!card?.querySelector('[data-testid="supply-tomorrow"]'),
      buy: [...(card?.querySelectorAll("button") ?? [])].some((b) =>
        /^Buy/.test(b.textContent ?? ""),
      ),
    };
  });
  check(
    "9c Inventory's Restock tile opens a counter that sells it on the food day",
    tile && sells.card && !sells.closed && sells.buy,
    { tile, sells },
  );
  // the Pre-Service Check of a player with plenty of money and of one who can pay for today only
  const sheetOf = async (credits) => {
    // (Level 6: from Level 7 on the day's sauce and car park come before the check)
    const save = structuredClone(six);
    save.credits = credits;
    save.business.fridgeSort = { rounds: 3 };
    await boot(page, save);
    await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
    await sleep(600);
    await page.evaluate(() =>
      [...document.querySelectorAll("button")]
        .find((b) => /Open for service$/.test((b.textContent ?? "").trim()))
        ?.click(),
    );
    await page.waitForSelector('[data-testid="psc-summary"]', { timeout: 20000 });
    const m = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="psc-summary"]');
      el.scrollIntoView({ block: "center" });
      return {
        text: (el.textContent ?? "").replace(/\s+/g, " "),
        quick: !!document.querySelector('[data-testid="psc-quick-restock"]'),
      };
    });
    await sleep(300);
    await shot(page, `stockdays-check-${credits}`);
    await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid="psc-summary"] button')]
        .find((b) => /Stock up for|Buy everything/.test(b.textContent ?? ""))
        ?.click(),
    );
    await sleep(1200);
    return { ...m, plan: await plan() };
  };
  const richSheet = await sheetOf(50_000);
  const modest = await sheetOf(MODEST);
  check(
    '9d the check says "Stock up for 3 days" to a player with plenty, and it opens the three-day list',
    /Stock up for 3 days/.test(richSheet.text) &&
      !richSheet.quick &&
      /3 days in one go/.test(richSheet.plan.stockUp) &&
      !richSheet.plan.choice,
    richSheet,
  );
  check(
    '9e a player who can pay for today only still gets "Buy everything in the Market", the quick restock and the choice of days',
    /Buy everything in the Market/.test(modest.text) &&
      modest.quick &&
      modest.plan.choice &&
      !modest.plan.stockUp,
    modest,
  );
  const bad = logs.filter(
    (l) => !/favicon|bridge|playgama|Failed to load resource.*(404|net::)/i.test(l),
  );
  check("10 no console errors", bad.length === 0, bad.slice(0, 4));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r).length;
console.log(failed === 0 ? "ALL PASS" : `${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
