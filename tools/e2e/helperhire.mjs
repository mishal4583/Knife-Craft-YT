/**
 * THE HIRE BUTTONS IN THE GAMES AND THE CLEANING (developer 2026-12-27: "after level 15 add a prep cook hire button for all the minigames and cleaner for cleaning").
 *  E1 Level 16: every mini-game but the festival and the Car Park shows "Hire a Prep Cook · $40", whole, on top and 48 px high
 *  E2 one tap: the job is done, $40 is paid in one entry, and he does not join the team (hired again for the next job; RULE CHANGE 2026-12-27)
 *  E3 the festival and the Car Park: no such button
 *  E4 Level 15: no such button anywhere
 *  E5 the cleaning, the sink and the Fridge Check: "Hire a Cleaner", one fee, and the room is cleaned
 *  E6 Fridge Sort: a piece tapped or dragged lights its own shelf, only that one, at a level where it used to stay dark
 *  E7 no errors
 * Run: KC_YOUTUBE_STANDIN=1 KC_SIZE=390x844 [KC_PARTS=cook1,cook2,early,clean,shelf] node tools/e2e/helperhire.mjs   (parts run side by side); pictures out/helper-<width>-*.png
 */
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  boot,
  launch,
  readSave,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

const [W, H] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const PARTS = (process.env.KC_PARTS || "cook1,cook2,early,clean,shelf").split(",");
let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(ok ? "PASS" : "FAIL", name, ok ? "" : JSON.stringify(detail ?? null));
};
const CRATE = ["tomato", "carrot", "lettuce", "apple", "onion", "basil"];
const saveAt = (level, over = {}) =>
  seedSave({
    credits: 90_000,
    business: {
      ...MOVED_IN_BUSINESS,
      ...REQUIRED_PLAYS_DONE,
      assistant: PAIGE_QUIET,
      sectionsSeen: "shop,inventory,rack,business,staff,equipment,second-floor".split(","),
      staff: { hiredRoles: ["server", "cashier"] },
      inventory: Object.fromEntries(
        [...CRATE, "potato"].map((id) => [
          id,
          { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 },
        ]),
      ),
      fridgeSort: {
        crate: CRATE,
        counts: Object.fromEntries(CRATE.map((id) => [id, 1])),
        seed: 1,
        rounds: 3,
      },
      stockroomSort: {
        crate: ["tongs", "ladles", "whisks"].map((id) => ({ id, sets: 1 })),
        seed: 1,
        rounds: 3,
      },
      ...over,
    },
    levelProgress: {
      currentLevelId: `level-${level}`,
      highestUnlockedLevelId: `level-${level}`,
      completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page, logs } = await launch({ helperCard: true });
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, hasTouch: W < 900 });
const press = (sel) =>
  page.evaluate((s) => {
    const b = document.querySelector(s);
    b?.click();
    return !!b;
  }, sel);
/** The button's box, and whether a finger in its middle and near its ends really lands on it. */
const look = (id) =>
  page.evaluate((t) => {
    const b = document.querySelector(`[data-testid="${t}"]`);
    if (!b) return null;
    b.scrollIntoView?.({ block: "nearest" });
    const r = b.getBoundingClientRect();
    const hit = [0.12, 0.5, 0.88].every((f) =>
      b.contains(document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2)),
    );
    return {
      text: b.textContent,
      h: Math.round(r.height),
      inside: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1,
      hit,
      cut: b.scrollWidth > b.clientWidth + 2,
    };
  }, id);
const good = (v) => !!v && v.h >= 48 && v.inside && v.hit && !v.cut;
const guidesAway = async () => {
  for (let i = 0; i < 6; i++) {
    if (!(await press("[data-game-guide] .kc-gg-tap"))) break;
    await sleep(350);
  }
};
async function open(id) {
  await press('[data-nav="kitchen"]');
  await sleep(700);
  await press('[data-testid="minigames-shortcut"]');
  await sleep(700);
  if (!(await press(`[data-testid="${id === "festival" ? "mg-festival" : `minigame-${id}`}"]`)))
    return false;
  await page.waitForFunction(() => !document.querySelector('[data-testid="minigames-sheet"]'), {
    timeout: 20000,
  });
  await sleep(1300);
  if (id === "festival") {
    await press('[data-testid="festival-play-burger"], [data-testid^="festival-play-"]');
    await sleep(1500);
  }
  await guidesAway();
  await sleep(500);
  return true;
}
/** The button's own test id, and what the job leaves behind, and the button's own test id. */
const COOK = {
  "fridge-sort": ["sort-auto", (b) => !b.fridgeSort?.crate?.length],
  stockroom: ["stock-auto", (b) => !b.stockroomSort?.crate?.length],
  inspection: ["insp-auto", (b) => (b.deliveryInspection?.inspected ?? 0) > 0],
  sauce: ["sauce-auto-cook", (b) => (b.sauceStation?.doneDay ?? 0) > 0],
  "kitchen-dispatch": ["kd-cook", (b) => b.vanClears?.["16"] === 1],
  "dessert-run": ["dr-cook", (b) => (b.dessertCleared ?? 0) > 0],
};
const gameSave = (id, level) =>
  saveAt(
    level,
    id === "fridge-sort"
      ? { deliveryInspection: { seed: 1, inspected: 99, howto: 1 } }
      : id === "festival"
        ? { festivals: undefined }
        : {},
  );

async function cook(ids) {
  for (const id of ids) {
    await boot(page, gameSave(id, 16));
    await open(id);
    const [button, done] = COOK[id];
    const hire = await look(button);
    await shot(page, `helper-${W}-${id}-hire`);
    check(
      `E1 ${id}: "Hire a Prep Cook · $40" stands in the game`,
      good(hire) && /Hire a Prep Cook · \$40/.test(hire.text) && /Does this job/.test(hire.text),
      hire,
    );
    if (!hire) continue;
    const before = await readSave(page);
    await press(`[data-testid="${button}"]`);
    await sleep(1100);
    const after = await readSave(page);
    await shot(page, `helper-${W}-${id}-done`);
    check(
      `E2 ${id}: done, $40 paid once, nobody joins the team`,
      done(after.business) &&
        after.credits === before.credits - 4000 &&
        after.economyLedger.length === before.economyLedger.length + 1 &&
        !after.business.staff.hiredRoles.includes("prep-cook"),
      { credits: [before.credits, after.credits], roles: after.business.staff.hiredRoles },
    );
  }
}
async function noCook(ids) {
  for (const id of ids) {
    await boot(page, gameSave(id, 16));
    const up = await open(id);
    const any = await page.evaluate(() => !!document.querySelector(".hh-btn"));
    await shot(page, `helper-${W}-${id}-none`);
    check(`E3 ${id}: no Prep Cook here`, up && !any, { up, any });
  }
}
const ALL = Object.keys(COOK);
if (PARTS.includes("cook1")) await cook(ALL.slice(0, 3));
if (PARTS.includes("cook2")) {
  await cook(ALL.slice(3));
  await noCook(["car-park", "festival"]);
}

if (PARTS.includes("early"))
  for (const id of ["fridge-sort", "car-park", "kitchen-dispatch", "dessert-run"]) {
    await boot(page, gameSave(id, 15));
    const up = await open(id);
    const any = await page.evaluate(
      () => !!document.querySelector('.hh-btn, [data-testid="helper-ready"]'),
    );
    check(`E4 ${id}: no hire button at Level 15`, up && !any, { up, any });
  }

if (PARTS.includes("clean")) {
  const supplies = Object.fromEntries(
    "bin-liners,brooms,disinfectant,floor-cleaner,hand-soap,mop-bucket,paper-towels,sponges-cloths,toilet-brushes,toilet-paper,dish-soap,sanitizer,degreaser"
      .split(",")
      .map((id) => [id, { units: 40, costBasis: 40 }]),
  );
  const dirty = (n) =>
    saveAt(n, {
      supplies: { stock: { ...MOVED_IN_BUSINESS.supplies.stock, ...supplies } },
      cleanliness: {
        tasks: ["grease", "toilet", "tables"].map((kind) => ({ kind, count: 1, since: n - 1 })),
        open: {},
        counters: { sink: 0, paper: 0 },
        cleanerAreas: ["kitchen", "dining", "restroom"],
        introSeen: true,
        cupboardAt: 12,
        lastStart: null,
        cleaned: 0,
        byCleaner: 0,
      },
      restaurantSupplies: {
        soapPct: 60,
        cleanerPct: 60,
        washing: 0,
        dirty: { "dinner-plates": 3 },
        washedTotal: 100,
        washedKitchen: 0,
        used: {},
        brokenTotal: 0,
      },
    });
  const page1 = async (n) => {
    await boot(page, dirty(n));
    await press('[data-nav="kitchen"]');
    await sleep(700);
    await press('[data-testid="minigames-shortcut"]');
    await sleep(600);
    await press('[data-testid="minigames-tab-cleaning"]');
    await sleep(400);
    await press('[data-testid="minigame-cleaning"]');
    await sleep(1000);
  };
  const openTask = async (area, task) => {
    await page.evaluate(
      (a, t) => {
        const card = document.querySelector(`[data-testid="area-${a}"]`);
        if (!card?.querySelector(`[data-task="${t}"]`)) card?.querySelector("button")?.click();
      },
      area,
      task,
    );
    await sleep(500);
    await page.evaluate((t) => {
      [...(document.querySelector(`[data-task="${t}"]`)?.querySelectorAll("button") ?? [])]
        .find((x) => !x.disabled && /Clean/.test(x.textContent))
        ?.click();
    }, task);
    await sleep(1300);
  };
  const ROOMS = [
    ["kitchen", "grease"],
    ["restroom", "toilet"],
    ["sink", ""],
  ];
  for (const [name, task] of ROOMS) {
    await page1(16);
    if (task) await openTask(name, task);
    else {
      await press('[data-testid="sink-wash"] button');
      await sleep(1000);
      await guidesAway();
    }
    const hire = await look("hire-cleaner");
    await shot(page, `helper-${W}-clean-${name}`);
    check(`E5 ${name}: "Hire a Cleaner" stands in the cleaning`, good(hire), hire);
    if (!hire) continue;
    const before = await readSave(page);
    await press('[data-testid="hire-cleaner"]');
    await sleep(1200);
    const after = await readSave(page);
    await shot(page, `helper-${W}-clean-${name}-hired`);
    const left = (after.business.cleanliness?.tasks ?? []).map((t) => t.kind);
    check(
      `E5 ${name}: one fee, on the team, cleaned, the game closes`,
      after.business.staff.hiredRoles.includes("cleaner") &&
        after.credits < before.credits &&
        after.economyLedger.length === before.economyLedger.length + 1 &&
        (task
          ? !left.includes(task)
          : Object.values(after.business.restaurantSupplies?.dirty ?? {}).every((n) => !n)) &&
        !(await page.$('[data-testid="cleaning-stage"], [data-testid="wash-up-sink"]')),
      { credits: [before.credits, after.credits], left },
    );
  }
  // the Fridge Check, opened from the Mini-games sheet
  await boot(page, dirty(16));
  const up = await open("fridge-check");
  const fcHire = await look("hire-cleaner");
  await shot(page, `helper-${W}-fridge-check`);
  // (the button once squeezed the card to 40 px in a wide window)
  const card = await page.evaluate(
    () => document.querySelector('[data-testid="fc-card"]')?.getBoundingClientRect().height ?? 0,
  );
  check(
    'E5 fridge check: "Hire a Cleaner" stands in the game and the card keeps its size',
    up && good(fcHire) && card >= Math.min(120, H * 0.28),
    { up, fcHire, card },
  );
  const was = await readSave(page);
  await press('[data-testid="hire-cleaner"]');
  await sleep(1200);
  const now = await readSave(page);
  check(
    "E5 fridge check: one fee, and on the team",
    now.business.staff.hiredRoles.includes("cleaner") &&
      now.credits < was.credits &&
      now.economyLedger.length === was.economyLedger.length + 1,
    { credits: [was.credits, now.credits], roles: now.business.staff.hiredRoles },
  );
  await page1(15);
  await openTask("kitchen", "grease");
  check(
    "E4 cleaning: no hire button in the game at Level 15",
    !!(await page.$('[data-testid="cleaning-stage"]')) && !(await look("hire-cleaner")),
  );
}

if (PARTS.includes("shelf")) {
  await boot(page, gameSave("fridge-sort", 50));
  await open("fridge-sort");
  const lit = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("[data-target-id][data-lit]")].map((e) => e.dataset.targetId),
    );
  const none = await lit();
  const seen = [];
  for (const id of CRATE) {
    await press(`[data-testid="sort-token-${id}"]`);
    await sleep(250);
    const on = await lit();
    const sight = await page.evaluate(() => {
      const r = document.querySelector("[data-target-id][data-lit]")?.getBoundingClientRect();
      return !!r && r.top >= -2 && r.bottom <= innerHeight + 2;
    });
    seen.push([id, on.join(), sight]);
    if (id === "carrot") await shot(page, `helper-${W}-shelf-tap`);
    await press(`[data-testid="sort-token-${id}"]`);
    await sleep(120);
  }
  check(
    "E6 a tapped piece lights exactly one shelf, in sight; nothing is lit before",
    none.length === 0 && seen.every(([, on, sight]) => on && !on.includes(",") && sight),
    { none, seen },
  );
  const from = await page.evaluate(() => {
    const r = document.querySelector('[data-testid="sort-token-tomato"]').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 12, from.y - 40, { steps: 4 });
  await sleep(250);
  const dragged = await lit();
  await shot(page, `helper-${W}-shelf-drag`);
  const to = await page.evaluate(() => {
    const r = document.querySelector("[data-target-id][data-lit]")?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 + 16 } : null;
  });
  if (to) await page.mouse.move(to.x, to.y, { steps: 8 });
  await sleep(150);
  await page.mouse.up();
  await sleep(500);
  const left = await page.evaluate(
    () => document.querySelector('[data-testid="fridge-sort"]')?.dataset.left,
  );
  check(
    "E6 a dragged piece lights the same shelf, and dropped there it is right",
    dragged.join() === seen[0][1] && left === "5",
    { dragged, seen: seen[0], left },
  );
}

const bad = logs.filter(
  (l) => /error/i.test(l) && !/favicon|Failed to load resource|net::/.test(l),
);
check("E7 no errors", bad.length === 0, bad.slice(0, 4));
await browser.close();
console.log(failed ? `\nHELPER HIRE: ${failed} FAILED` : "\nHELPER HIRE: ALL PASS");
process.exit(failed ? 1 : 0);
