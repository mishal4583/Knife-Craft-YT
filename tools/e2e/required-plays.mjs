// The games a player must play (developer 2026-11-28; src/game/business/requiredPlays.ts), restaurant build, real browser, real taps.
//   R1 about to play Level 3 with nothing waiting: "Open for service" shows "Play this first" and does not start the service
//   R2 …with no ad skip and no Prep Cook, even with a Prep Cook on the team
//   R3 a round of the delivery check played to the end of its clock counts; Level 3 is then no longer held by it
//   R4 each later one opens its own game from the sheet: Fridge Sort (a practice crate, not the empty screen) L5, Fridge Check L9,
//      the Burger Festival L6, the Sauce Station L8, the Car Park L13, Unload the Van L14, Dessert Run L15
//      (RULE CHANGE developer 2026-12-18, every mini game played before Level 15 and the festival mandatory at Level 6; was L11 / L13 / L15)
//   R5 a save already past them is asked for nothing
//   R6 320 x 568 and 1280 x 720: the sheet fits, no sideways scroll, its buttons at least 48 px
//   R7 no console errors
// Screenshots: out/required-*.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  seedSave,
  readSave,
  sleep,
  openShortcut,
  shot,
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
  ].map((id) => [id, { ingredientId: id, quantity: 20, unitCost: 100, purchaseDay: 1 }]),
);
const ORDER = [
  ["stockroom", 2],
  ["inspection", 3],
  ["fridge-sort", 5],
  ["festival", 6],
  ["sauce", 8],
  ["fridge-check", 9],
  ["car-park", 13],
  ["kitchen-dispatch", 14],
  ["dessert-run", 15],
];
/** A save about to play Level n that has done every required game asked for before n, and nothing else. */
const saveAt = (n, business = {}) => {
  const done = ORDER.filter(([, before]) => before < n).map(([id]) => id);
  return seedSave({
    credits: 900_000,
    business: {
      ...MOVED_IN_BUSINESS,
      inventory: STOCK,
      staff: { hiredRoles: ["server", "cashier", "prep-cook"] },
      firstPlays: done.filter((id) => id !== "festival"),
      ...(done.includes("festival")
        ? {
            festivals: {
              v: 1,
              record: { burger: { plays: 3, wins: 3, best: 9, stars: 3, cleared: 3 } },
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
};
const tap = async (page, sel) => {
  const box = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el || el.disabled) return null;
    el.scrollIntoView({ block: "nearest" });
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, sel);
  if (!box) return false;
  await page.mouse.click(box.x, box.y);
  await sleep(900);
  return true;
};
const has = (page, sel) => page.evaluate((s) => !!document.querySelector(s), sel);
const openForService = async (page) => {
  await openShortcut(page, "kitchen");
  await sleep(1200);
  const clicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      /^Open for service$/.test((x.textContent ?? "").trim()),
    );
    if (b && !b.disabled) {
      b.click();
      return true;
    }
    return false;
  });
  await sleep(1200);
  return clicked;
};
const sheet = (page) =>
  page.evaluate(() => {
    const s = document.querySelector('[data-testid="service-gate"]');
    if (!s) return null;
    const dialog = s.querySelector('[role="dialog"]').getBoundingClientRect();
    return {
      // the first line inside the card; the ribbon above it always says "Before you open" (card redrawn 2026-12-24)
      title: s.querySelector('[data-testid="gate-title"]')?.textContent.trim(),
      steps: [...s.querySelectorAll('[data-testid^="flow-step-"]')].map((e) =>
        e.dataset.testid.replace("flow-step-", ""),
      ),
      note: !!s.querySelector('[data-testid="gate-required"]'),
      mustPlay: [...s.querySelectorAll('[data-testid^="flow-step-"]')]
        .filter((e) => /Must play/.test(e.textContent))
        .map((e) => e.dataset.testid.replace("flow-step-", "")),
      skip: !!s.querySelector('[data-testid^="flow-skip-"]'),
      cook: !!s.querySelector(
        '[data-testid="gate-prep-cook"], [data-testid="gate-hire-prep-cook"]',
      ),
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      minH: Math.round(
        Math.min(...[...s.querySelectorAll("button")].map((b) => b.getBoundingClientRect().height)),
      ),
      inside: dialog.top >= -1 && dialog.bottom <= window.innerHeight + 1,
    };
  });

const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });

// R1 + R2
await boot(page, saveAt(3));
const clicked = await openForService(page);
const first = await sheet(page);
await shot(page, "required-1-level3");
check(
  "R1 Level 3 asks for the delivery check (nothing waiting) and does not start",
  clicked && first?.title === "Play this first" && first.steps.join() === "inspect" && first.note,
  { clicked, first },
);
check(
  "R2 no ad skip and no Prep Cook, although one is hired",
  !!first && !first.skip && !first.cook,
  first,
);

// R3: play it to the end of its clock
await tap(page, '[data-testid="gate-go"]');
const opened = await has(page, '[data-testid="delivery-inspection"]');
if (await has(page, '[data-testid="insp-howto-done"]'))
  await tap(page, '[data-testid="insp-howto-done"]');
for (let i = 0; i < 6 && !(await has(page, '[data-testid="insp-start"]')); i++) {
  await page.evaluate(() => {
    const b = [
      ...document.querySelectorAll('[role="dialog"] button, [data-testid^="insp-"] button'),
    ].find((x) => /^(Next|Got it|Start|Let's go|Done)/i.test((x.textContent ?? "").trim()));
    b?.click();
  });
  await sleep(500);
}
const noCook = !(await has(page, '[data-testid="insp-auto"]'));
await tap(page, '[data-testid="insp-start"]');
let saved = await readSave(page);
for (let i = 0; i < 100 && !(saved.business.firstPlays ?? []).includes("inspection"); i++) {
  await sleep(1000);
  saved = await readSave(page);
}
await sleep(2500);
await shot(page, "required-3-played");
check(
  "R3 the round played to its end counts (and the game offered no Prep Cook)",
  opened && noCook && (saved.business.firstPlays ?? []).includes("inspection"),
  { opened, noCook, firstPlays: saved.business.firstPlays },
);
await boot(page, saveAt(3, { firstPlays: ["inspection"] }));
await openForService(page);
check(
  "R3b once played, Level 3 is not held by it",
  !(await has(page, '[data-testid="service-gate"]')),
);

// R4
const GAMES = [
  [5, "unpack", '[data-testid="fridge-sort"]'],
  [6, "festival", '[data-testid^="fest"]'],
  [8, "sauce", '[data-testid^="sauce"], [data-testid^="ss-"]'],
  [9, "fridge-trial", '[data-testid="fridge-check"]'],
  [13, "carpark", '[data-testid^="car-park"], [data-testid^="carpark"]'],
  [14, "van", '[data-testid^="kd-"]'],
  [15, "dessert", '[data-testid^="dr-"]'],
];
for (const [level, step, screen] of GAMES) {
  await boot(page, saveAt(level));
  await openForService(page);
  const seen = await sheet(page);
  const row = seen
    ? await page.evaluate(
        (s) =>
          !document.querySelector(`[data-testid="service-gate"] [data-testid="flow-skip-${s}"]`),
        step,
      )
    : false;
  await tap(page, `[data-testid="service-gate"] [data-testid="flow-step-${step}"]`);
  await sleep(2200);
  const there = await has(page, screen);
  const empty = await has(page, '[data-testid="fridge-sort-empty"]');
  const sortCook = await has(page, '[data-testid="sort-auto"]');
  await shot(page, `required-4-level${level}`);
  check(
    `R4 Level ${level}: the sheet asks for "${step}" and opens its game`,
    !!seen &&
      seen.title === (seen.steps[0] === step ? "Play this first" : "Finish these first") &&
      seen.mustPlay.join() === step &&
      row &&
      there &&
      !empty &&
      !sortCook,
    { seen, there, empty },
  );
}

// R5
await boot(page, saveAt(41, { firstPlays: [], festivals: undefined }));
await openForService(page);
const old = await sheet(page);
check(
  "R5 a Level 41 save that never played them is asked for none of them (only the day's own steps)",
  // RULE CHANGE 2026-12-26 (card redrawn): the sauce and the car park are no delivery, so the card does not call them one ("Finish the delivery first" before)
  !old || (old.title === "Finish these first" && !old.note && old.mustPlay.length === 0),
  old,
);

// R6
for (const [w, h] of [
  [320, 568],
  [1280, 720],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, saveAt(6));
  await openForService(page);
  const small = await sheet(page);
  await shot(page, `required-6-${w}x${h}`);
  check(
    `R6 ${w} x ${h}: the sheet fits, no sideways scroll, buttons at least 48 px`,
    !!small && small.inside && !small.sideways && small.minH >= 48,
    small,
  );
}

const errors = logs.filter((l) => /^(error|pageerror)/.test(l));
check("R7 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} FAILED` : "\nREQUIRED PLAYS E2E: ALL PASS");
process.exit(failed ? 1 : 0);
