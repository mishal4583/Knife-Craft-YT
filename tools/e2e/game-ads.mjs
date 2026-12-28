// The early surprises and the mini-games' rewarded ads (developer 2026-11-28; game/earlySurprises.ts, game/ads/gameAds.ts), restaurant build, real
// browser, with a stand-in ad platform. Every game is really lost: no state is forced.
//   S1 Level 2 asks for Stock the shelves only when a delivery of supplies waits on the crate (RULE CHANGE developer 2026-12-05); with nothing bought it does not
//   S2 Level 4: the Food Critic is the first guest      S3 Level 6: the Regular is the first guest, no loose vegetables (the avalanche was removed 2026-12-12)
//   C1 Car Park: after three honks, "3 more honks"; an ad closed early gives nothing; rewarded keeps the same lot with three hearts
//   C2 …after the second failure the pass is offered and counts the lot as done; no money moves
//   V1 Unload the Van: time runs out; "+45 seconds" keeps the crates      V2 …the second time-out offers the pass, which finishes the van
//   F1 Burger Festival: a lost round offers help, and (second loss) a pass that wins the stage with no stars
//   Z  every ad asked for its own placement; no console errors
// Screenshots: out/gameads-*.png. Prints PASS/FAIL per check and exits 1 on any failure. About six minutes (the clocks are real).
import {
  plant,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  INSPECTOR_AWAY,
  launch,
  seedSave,
  readSave,
  sleep,
  boot,
  openShortcut,
  shot,
  SAVE_KEY,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const STOCK = Object.fromEntries(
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
const BEFORE = [
  ["stockroom", 2],
  ["inspection", 3],
  ["fridge-sort", 5],
  // (RULE CHANGE 2026-12-18: every mini-game is required before Level 15; the festival is its own record, below)
  ["sauce", 8],
  ["fridge-check", 9],
  ["car-park", 13],
  ["kitchen-dispatch", 14],
];
const saveAt = (n, business = {}) =>
  seedSave({
    credits: 900_000,
    business: {
      ...MOVED_IN_BUSINESS,
      inventory: STOCK,
      assistant: PAIGE_QUIET,
      healthInspector: INSPECTOR_AWAY,
      staff: { hiredRoles: ["server", "cashier"] },
      firstPlays: BEFORE.filter(([, before]) => before < n).map(([id]) => id),
      carPark: { howto: true },
      ...(n >= 6
        ? {
            festivals: {
              v: 1,
              record: { burger: { plays: 3, wins: 3, best: 900, stars: 2, cleared: 3, wonAt: 5 } },
            },
          }
        : {}),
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

const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
// a stand-in rewarded ad: it reports "rewarded" unless window.__adSkip (closed early)
await page.evaluateOnNewDocument(() => {
  window.__rewarded = [];
  let real;
  Object.defineProperty(window, "bridge", {
    configurable: true,
    get: () => real,
    set(b) {
      real = b;
      const init = b.initialize.bind(b);
      b.initialize = (...args) =>
        init(...args).then((r) => {
          const adv = b.advertisement;
          const handlers = {};
          Object.defineProperty(adv, "isRewardedSupported", {
            get: () => true,
            configurable: true,
          });
          adv.on = (e, cb) => (handlers[e] ??= []).push(cb);
          adv.off = (e, cb) => (handlers[e] = (handlers[e] ?? []).filter((x) => x !== cb));
          adv.showRewarded = (placement) => {
            window.__rewarded.push(placement);
            const states = window.__adSkip
              ? ["opened", "closed"]
              : ["opened", "rewarded", "closed"];
            states.forEach((s, i) =>
              setTimeout(
                () =>
                  (handlers[b.EVENT_NAME.REWARDED_STATE_CHANGED] ?? [])
                    .slice()
                    .forEach((h) => h(s)),
                80 * (i + 1),
              ),
            );
          };
          return r;
        });
    },
  });
});
const asked = [];
const collect = async () => asked.push(...(await page.evaluate(() => window.__rewarded.splice(0))));
const has = (sel) => page.evaluate((s) => !!document.querySelector(s), sel);
const body = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
const tap = async (sel, wait = 900) => {
  const ok = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }, sel);
  await sleep(wait);
  return ok;
};
const tapText = async (re, wait = 900) => {
  const ok = await page.evaluate((src) => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      new RegExp(src).test(x.textContent.trim()),
    );
    b?.click();
    return !!b;
  }, re.source);
  await sleep(wait);
  return ok;
};
const waitFor = async (sel, ms) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await has(sel)) return true;
    await sleep(500);
  }
  return false;
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const openAt = async (query, save) => {
  // (the harness's own way: writing through the page could be lost when the stand-in platform had not loaded yet, and the round then ran on an empty save)
  await plant(page, save, `${base}${query}`);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(1200);
};
const openForService = async () => {
  await openShortcut(page, "kitchen");
  await sleep(1200);
  await tapText(/^Open for service$/, 1500);
};

// S1 (RULE CHANGE, developer 2026-12-05, "the game is asking to sort the shelves without even purchasing anything"): Stock the shelves is asked for only while a
// delivery of supplies waits on the crate; with nothing bought it is not asked for and no practice shelf is forced on the player. (Was: always asked, with a practice board.)
const stepsOfSheet = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="service-gate"] [data-testid^="flow-step-"]')].map(
      (e) => e.textContent.replace(/\s+/g, " ").trim(),
    ),
  );
await boot(page, saveAt(2));
await openForService();
const emptySteps = await stepsOfSheet();
await shot(page, "gameads-1-nothing-bought");
check(
  "S1a Level 2 with nothing bought does not ask for Stock the shelves",
  !emptySteps.some((t) => /Stock the shelves/.test(t)),
  { emptySteps },
);
await boot(page, saveAt(2, { stockroomSort: { crate: [{ id: "tongs", sets: 2 }], seed: 1 } }));
await openForService();
const sheetSteps = await stepsOfSheet();
await tap('[data-testid="gate-go"]', 2200);
const practice = await page.evaluate(
  () => document.querySelector("[data-practice]")?.dataset.practice ?? null,
);
const shelfText = await body();
await shot(page, "gameads-1-shelves");
check(
  "S1b Level 2 with a delivery waiting asks for Stock the shelves and opens the delivery's own board (not a practice one)",
  sheetSteps.length === 1 &&
    /Stock the shelves/.test(sheetSteps[0]) &&
    /Must play/.test(sheetSteps[0]) &&
    practice !== "1" &&
    !/Nothing to stock/i.test(shelfText),
  { sheetSteps, practice },
);

// S2 + S3: the first order's card
let orderCard = "";
const firstOrderCard = async (level) => {
  orderCard = "";
  await boot(page, saveAt(level));
  await openForService();
  for (let i = 0; i < 6 && !(await has('[data-testid="specials-card"]')); i++) {
    await tapText(/(Open restaurant|Start service|Open the doors)$/, 700);
    if (await has('[data-testid="order-card-start"]')) {
      for (
        let k = 0;
        k < 20 &&
        !/order/i.test(
          (await page.evaluate(
            () => document.querySelector('[data-testid="order-card-heading"]')?.textContent,
          )) ?? "",
        );
        k++
      )
        await sleep(500);
      orderCard = await page.evaluate(() =>
        document
          .querySelector('[data-testid="order-card"]')
          .textContent.replace(/\s+/g, " ")
          .trim(),
      );
      await shot(page, `gameads-2-level${level}-order`);
      await tap('[data-testid="order-card-start"]', 900);
    }
  }
  const seen = await waitFor('[data-testid="specials-card"]', 6000);
  const card = seen
    ? await page.evaluate(() => {
        const c = document.querySelector('[data-testid="specials-card"]');
        return {
          chaos: c.dataset.chaos,
          customer: c.dataset.customer,
          text: c.textContent.replace(/\s+/g, " ").trim(),
        };
      })
    : null;
  await shot(page, `gameads-2-level${level}`);
  return card;
};
const four = await firstOrderCard(4);
const orderCardAt4 = orderCard;
check(
  "S2 Level 4: the Food Critic is the first guest, named on the order card with their own line",
  four?.customer === "food-critic" &&
    /Food Critic's order/.test(orderCardAt4) &&
    /judging the cuts/.test(orderCardAt4),
  { four, orderCardAt4 },
);
const six = await firstOrderCard(6);
const sixText = await body();
check(
  // RULE CHANGE (developer 2026-12-12): the Vegetable Avalanche was removed ("players may get confused"); Level 6 now brings the Regular instead.
  "S3 Level 6: the Regular is the first guest, named on the order card with their own line, and no loose vegetables fall",
  six?.customer === "impatient-regular" &&
    /Regular's order/.test(orderCard) &&
    /quick/i.test(orderCard) &&
    !/Vegetable Avalanche|clear the board/i.test(sixText),
  { six, orderCard },
);

// ONLY=early runs just S1-S3 (the games below take about six minutes of real clocks)
if (process.env.ONLY === "early") {
  await browser.close();
  process.exit(results.some((r) => !r.ok) ? 1 : 0);
}

// C1 + C2: the Car Park
await openAt("?carPark=12", saveAt(12));
await page.waitForSelector('[data-testid="car-park-game"] section button', { timeout: 20000 });
const lot = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="car-park-game"] section button')].map((b) =>
      /can move/.test(b.getAttribute("aria-label")),
    ),
  );
const hearts = () =>
  page.evaluate(
    () =>
      document
        .querySelector('[aria-label$="patience hearts left"]')
        ?.getAttribute("aria-label")
        .match(/\d+/)?.[0],
  );
const honkOut = async () => {
  for (let i = 0; i < 3; i++) {
    const blocked = (await lot()).findIndex((movable) => !movable);
    await page.evaluate(
      (k) => document.querySelectorAll('[data-testid="car-park-game"] section button')[k].click(),
      blocked,
    );
    await sleep(450);
  }
  await sleep(700);
};
const cars = (await lot()).length;
const money = (s) => JSON.stringify([s.credits, s.economyLedger.length, s.business.inventory]);
const carBefore = await readSave(page);
// RULE CHANGE (developer 2026-11-29, Playgama 2.2.4 "never after every failure"): the keep-going offer shows from the SECOND failed try, then
// every other one. The first failure offers nothing.
await honkOut();
check(
  "C0 the first failure offers no ad: only the game's own 'Try again'",
  !(await has('[data-testid="game-ad-car_park_continue"]')) &&
    !(await has('[data-testid="game-ad-car_park_pass"]')) &&
    /tow truck/i.test(await body()),
);
await tapText(/^Try (the same lot )?again/, 700);
await honkOut();
const offer1 = {
  more: await has('[data-testid="game-ad-car_park_continue"]'),
  pass: await has('[data-testid="game-ad-car_park_pass"]'),
  text: await body(),
};
await shot(page, "gameads-3-carpark-failed");
await page.evaluate(() => (window.__adSkip = true));
await tap('[data-testid="game-ad-car_park_continue"]', 1500);
const skipped = {
  still: /tow truck/i.test(await body()),
  said: /No ad right now/.test(await body()),
};
await page.evaluate(() => (window.__adSkip = false));
await tap('[data-testid="game-ad-car_park_continue"]', 1500);
const resumed = {
  hearts: await hearts(),
  cars: (await lot()).length,
  gone: !/tow truck/i.test(await body()),
};
check(
  "C1 on the second failure '3 more honks' says what it gives; closed early it gives nothing; rewarded keeps the same lot with three hearts",
  offer1.more &&
    offer1.pass &&
    /Keep this lot as it is now/.test(offer1.text) &&
    skipped.still &&
    skipped.said &&
    resumed.gone &&
    resumed.hearts === "3" &&
    resumed.cars === cars,
  { more: offer1.more, pass: offer1.pass, skipped, resumed, cars },
);
await honkOut();
const offer2 = {
  more: await has('[data-testid="game-ad-car_park_continue"]'),
  pass: await has('[data-testid="game-ad-car_park_pass"]'),
};
await shot(page, "gameads-4-carpark-pass");
await tap('[data-testid="game-ad-car_park_pass"]', 1800);
const carAfter = await readSave(page);
check(
  "C2 on the third failure only the pass is offered, and it counts the lot as done; no money moves",
  !offer2.more &&
    offer2.pass &&
    /Lot cleared/.test(await body()) &&
    carAfter.business.firstPlays.includes("car-park") &&
    money(carAfter) === money(carBefore),
  { offer2, firstPlays: carAfter.business.firstPlays },
);
await collect();

// V1 + V2: the van (its clock is real)
await openAt("?kitchenDispatch=13", saveAt(13));
await page.waitForSelector('[data-testid="kitchen-dispatch-game"]', { timeout: 20000 });
if (await has('[data-testid="kd-slip-close"]')) await tap('[data-testid="kd-slip-close"]');
// (the first play opens with the how-to card; the clock starts after it)
await tapText(/^Got it/, 600);
const crates = () =>
  page.evaluate(
    () => document.querySelector('[data-testid="kitchen-dispatch-game"]').dataset.crates,
  );
const lost = () => waitFor('[data-testid="kd-overlay"][data-phase="lost"]', 150_000);
const startCrates = await crates();
// RULE CHANGE (developer 2026-11-29): the first time-out offers nothing; the player tries again.
const out0 = await lost();
check(
  "V0 the first time-out offers no ad",
  out0 &&
    !(await has('[data-testid="game-ad-van_time"]')) &&
    !(await has('[data-testid="game-ad-van_pass"]')),
);
await sleep(700); // (the card takes no tap while it is still coming in: the test read the FIRST loss twice, 2026-12-26)
await tapText(/^Try again/, 900);
const out1 = await lost();
await sleep(700); // (as above: the card takes no tap while it is still coming in)
const van1 = {
  time: await has('[data-testid="game-ad-van_time"]'),
  pass: await has('[data-testid="game-ad-van_pass"]'),
};
await shot(page, "gameads-5-van-lost");
await tap('[data-testid="game-ad-van_time"]', 1500);
const clock = await page.evaluate(() =>
  document.querySelector('[data-testid="kd-time"]')?.textContent.trim(),
);
const kept = (await crates()) === startCrates && !(await has('[data-testid="kd-overlay"]'));
check(
  "V1 time runs out: '+45 seconds' keeps the crates and the game goes on",
  out1 && van1.time && van1.pass && kept && /^00:4[0-5]$/.test(clock ?? ""),
  { out1, van1, clock, kept },
);
const out2 = await lost();
await sleep(700);
const van2 = {
  time: await has('[data-testid="game-ad-van_time"]'),
  pass: await has('[data-testid="game-ad-van_pass"]'),
};
await shot(page, "gameads-6-van-pass");
await tap('[data-testid="game-ad-van_pass"]', 1800);
const vanSave = await readSave(page);
check(
  "V2 the next time-out offers only the pass, which finishes the van (no '+45' twice on one board)",
  out2 &&
    !van2.time &&
    van2.pass &&
    /Van finished/.test(await body()) &&
    vanSave.business.firstPlays.includes("kitchen-dispatch"),
  { out2, van2 },
);
await collect();

// F1: the festival, lost by serving nobody
await openAt(
  "?festival=1&stage=1",
  saveAt(5, {
    festivals: { v: 1, record: { burger: { plays: 1, wins: 0, best: 0, stars: 0, cleared: 0 } } },
  }),
);
await waitFor('[data-testid^="fest"]', 20_000);
await tapText(/^(Start|Let's cook|Ready|Open the stall|Play)/, 800);
// (RULE CHANGE 2026-12-24: the star saver stops an untouched round; "Keep cooking" goes on)
let ended = false;
for (let t = 0; t < 480 && !ended; t++) {
  if (await has('[data-testid="fest-saver-close"]'))
    await page.click('[data-testid="fest-saver-close"]').catch(() => {});
  ended = await waitFor('[data-testid="fest-result"][data-won="false"]', 500);
}
const fest = {
  boost: await has('[data-testid="game-ad-festival_boost"]'),
  pass: await has('[data-testid="game-ad-festival_pass"]'),
  again: await has('[data-testid="fest-again"]'),
};
await shot(page, "gameads-7-festival-lost");
await sleep(700); // (the card takes no tap while it is still coming in)
await tap('[data-testid="game-ad-festival_pass"]', 2500);
const festSave = await readSave(page);
const record = festSave.business.festivals?.record?.burger;
check(
  "F1 a lost round offers help and, after the second loss, a pass: the stage counts as won with no stars; 'Try again' stays",
  ended &&
    fest.boost &&
    fest.pass &&
    fest.again &&
    record?.cleared === 1 &&
    record?.stars === 0 &&
    !(await has('[data-testid="fest-result"]')),
  { ended, fest, record },
);
await collect();

const mine = [
  "car_park_continue",
  "car_park_continue",
  "car_park_pass",
  "van_time",
  "van_pass",
  "festival_pass",
];
check("Z1 every ad asked for its own placement", asked.join() === mine.join(), asked);
const errors = logs.filter((l) => /^(error|pageerror)/.test(l));
check("Z2 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} FAILED` : "\nGAME ADS E2E: ALL PASS");
process.exit(failed ? 1 : 0);
