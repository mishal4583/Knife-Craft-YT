/**
 * EVERYTHING APPEARS TOGETHER (bug document 2026-12-29, issue 6: "the dirt loads first and then after few seconds only the background kitchen image loads ... Verify this is fixed in all the
 * screens"; src/components/kc/common/sceneCurtain.ts).
 *
 * Nothing is fetched ahead, and every picture a screen asks for is held back for `KC_HOLD` ms (1900: longer than the old wait of 1.1 s). At every frame the page is looked at: a room, board or
 * backdrop (at least 42 % of the window) that has not arrived may only be there behind the curtain (or the dining room's own blurred picture).
 *  S1 <screen>: at no frame were its things seen without its picture     S2 <screen>: the curtain is gone once the pictures are in
 *  S3 a picture that never comes does not trap the player (8 s at most)   S4 no errors
 * Run: KC_YOUTUBE_STANDIN=1 KC_PART=pages|games1|games2|clean|work node tools/e2e/scenefirst.mjs    (KC_SIZE=390x844; --shots)    -> tools/e2e/out/scene-*.png
 */
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  boot,
  launch,
  openSection,
  openShortcut,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

const [W, H] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const HOLD = Number(process.env.KC_HOLD || 1900);
const PART = process.env.KC_PART || "clean";
const SHOTS = process.argv.includes("--shots");
let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(detail)}`}`);
  if (!ok) failed++;
};
const CRATE = ["tomato", "carrot", "lettuce", "apple", "onion", "basil"];
const save = seedSave({
  credits: 742_000,
  business: {
    ...MOVED_IN_BUSINESS,
    assistant: PAIGE_QUIET,
    sectionsSeen:
      "shop,inventory,rack,business,staff,equipment,second-floor,restaurant,menu,progress".split(
        ",",
      ),
    inventory: Object.fromEntries(
      CRATE.map((id) => [id, { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 }]),
    ),
    fridgeSort: { crate: CRATE, counts: Object.fromEntries(CRATE.map((id) => [id, 1])), seed: 1 },
    stockroomSort: {
      crate: ["tongs", "ladles", "whisks"].map((id) => ({ id, sets: 1 })),
      seed: 1,
    },
  },
  levelProgress: {
    currentLevelId: "level-60",
    highestUnlockedLevelId: "level-60",
    completedLevelIds: Array.from({ length: 59 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});

const { browser, page, logs } = await launch();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
let hold = 0;
let never = false;
page.kcHold = (r) => {
  if (!hold || r.resourceType() !== "image" || /loading\/logo|^data:/.test(r.url())) return false;
  if (!never) setTimeout(() => r.continue().catch(() => undefined), hold);
  return true;
};
// KC_CONTROL=1: the same without the curtain (the test must then find what the developer saw)
if (process.env.KC_CONTROL)
  await page.evaluateOnNewDocument(() => {
    const append = Element.prototype.append;
    Element.prototype.append = function (...nodes) {
      if (!nodes.some((n) => n?.className === "kc-curtain")) append.apply(this, nodes);
    };
  });
await page.evaluateOnNewDocument((bigShare) => {
  window.__kcNoWarm = true;
  performance.setResourceTimingBufferSize(8000);
  window.__bare = [];
  window.__curtain = 0;
  const big = (el) => {
    const r = el.getBoundingClientRect();
    const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return w > 0 && h > 0 && w * h >= bigShare * innerWidth * innerHeight;
  };
  const shown = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) < 0.02)
        return false;
    }
    return true;
  };
  const look = () => {
    const curtain = document.querySelector('[data-testid="scene-curtain"]:not(.kc-curtain-up)');
    if (curtain) window.__curtain++;
    else if (!document.getElementById("boot-splash"))
      for (const el of document.querySelectorAll(".kc-shell *, body > div *")) {
        const bg = el instanceof HTMLImageElement ? null : getComputedStyle(el).backgroundImage;
        if (bg !== null && !bg.includes("url(")) continue;
        if (!big(el) || el.closest("[data-own-wait]")) continue;
        const url = bg === null ? el.src : /url\("([^"]+)"\)/.exec(bg)?.[1];
        if (!url || url.startsWith("data:")) continue;
        const there =
          bg === null
            ? el.complete
            : performance.getEntriesByName(url).some((e) => e.responseEnd > 0);
        if (!there && shown(el))
          window.__bare.push([url.split("/").slice(-2).join("/"), Math.round(performance.now())]);
      }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}, 0.42);

const press = (sel) =>
  page.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 0);
    el?.click();
    return !!el;
  }, sel);
const word = (re) =>
  page.evaluate((src) => {
    const b = [...document.querySelectorAll("button, [role=tab]")].find(
      (x) => new RegExp(src).test(x.textContent.trim()) && x.getBoundingClientRect().width > 0,
    );
    b?.click();
    return !!b;
  }, re.source);
const home = async () => {
  hold = 0;
  await boot(page, save);
  await sleep(500);
};
/** Opens something with every picture held back, and looks at each frame until all of it is there. */
async function go(name, open) {
  await page.evaluate(() => {
    window.__bare = [];
    window.__curtain = 0;
  });
  hold = HOLD;
  const opened = await open();
  if (opened === false) return check(`S0 ${name} opens`, false);
  await sleep(700);
  if (SHOTS) await shot(page, `scene-${name}-1`);
  // all of it there: no curtain for half a second
  const until = Date.now() + 11000;
  let calm = 0;
  while (Date.now() < until && calm < 5) {
    calm = (await page.$('[data-testid="scene-curtain"]')) ? 0 : calm + 1;
    await sleep(110);
  }
  hold = 0;
  const s = await page.evaluate(() => ({ bare: window.__bare, curtain: window.__curtain }));
  if (SHOTS) await shot(page, `scene-${name}-2`);
  check(`S1 ${name}: never its things without its picture`, s.bare.length === 0, {
    frames: s.bare.length,
    which: [...new Set(s.bare.map((b) => b[0]))].slice(0, 4),
  });
  check(`S2 ${name}: all there${s.curtain ? " (waited)" : ""}`, calm >= 5, s.curtain);
}

if (PART === "clean") {
  delete save.business.fridgeSort;
  delete save.business.stockroomSort;
  const jobs = { kitchen: "wipe-boards", dining: "floor", restroom: "restroom-floor" };
  save.business.cleanliness = {
    tasks: Object.values(jobs).map((kind) => ({ kind, count: 1, since: 1 })),
    open: {},
    counters: { sink: 0, paper: 0 },
    cleanerAreas: [],
    introSeen: true,
    cupboardAt: 21,
    lastStart: null,
    cleaned: 0,
    byCleaner: 0,
  };
  save.business.supplies = {
    ...save.business.supplies,
    stock: {
      ...save.business.supplies.stock,
      ...Object.fromEntries(
        [
          "floor-cleaner",
          "disinfectant",
          "sponges-cloths",
          "degreaser",
          "toilet-brushes",
          "brooms",
          "mop-bucket",
        ].map((id) => [id, { units: 40, costBasis: 40 }]),
      ),
    },
  };
  for (const [room, kind] of Object.entries(jobs)) {
    await home();
    // (the Cleanliness page shows the same rooms small: kept back from there on, or the room would be here already)
    hold = 5200;
    await press('[data-testid="minigames-shortcut"]');
    await sleep(500);
    await press('[data-testid="minigames-tab-cleaning"]');
    await sleep(300);
    await press('[data-testid="minigame-cleaning"]');
    await page.waitForSelector(`[data-testid="area-${room}"]`, { timeout: 15000 });
    await sleep(400);
    await press(`[data-testid="area-${room}"] button[aria-expanded]`);
    await sleep(300);
    await go(`cleaning-${room}`, () => press(`[data-task="${kind}"] button:not([disabled])`));
    check(`S0 cleaning-${room} opened`, !!(await page.$('[data-testid="cleaning-stage"]')));
  }
  // S3
  await home();
  never = true;
  hold = HOLD;
  await press('[data-nav="restaurant-map"]');
  const t0 = Date.now();
  await sleep(1500);
  const up = !!(await page.$('[data-testid="scene-curtain"]'));
  while (Date.now() - t0 < 13000 && (await page.$('[data-testid="scene-curtain"]')))
    await sleep(200);
  const took = Date.now() - t0;
  check("S3 a picture that never comes: the curtain waits, then opens", up && took < 11500, {
    up,
    took,
  });
}
if (PART === "pages") {
  await home();
  await go("restaurant", () => press('[data-nav="restaurant-map"]'));
  await go("second-floor", () => word(/2nd Floor|Second Floor|Upstairs/));
  await home();
  await go("market", () => openSection(page, "Market"));
  await go("business", () => openShortcut(page, "business"));
  await go("inventory", () => openShortcut(page, "inventory"));
  await home();
  await go("achievements", () => press('[data-testid="kitchen-rank"]'));
  await home();
  await go("settings", () => press('[aria-label="Settings"]'));
  await home();
  await go("service-check", () => word(/^Open for service$/));
}
const GAMES =
  "inspection,fridge-sort,sauce,stockroom,fridge-check,car-park,dessert-run,kitchen-dispatch,festival".split(
    ",",
  );
if (/^games/.test(PART))
  for (const [n, id] of GAMES.entries()) {
    if (/[12]$/.test(PART) && (n % 2) + 1 !== Number(PART.at(-1))) continue;
    if (id === "fridge-sort")
      save.business.deliveryInspection = { seed: 1, inspected: 99, howto: 1 };
    else delete save.business.deliveryInspection;
    await home();
    await go(`game-${id}`, async () => {
      await press('[data-testid="minigames-shortcut"]');
      await sleep(500);
      return press(`[data-testid="${id === "festival" ? "mg-festival" : `minigame-${id}`}"]`);
    });
  }
if (PART === "work") {
  // the sink and the stove (each through the real way in)
  const level = (n) => ({
    currentLevelId: `level-${n}`,
    highestUnlockedLevelId: `level-${n}`,
    completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  });
  delete save.business.fridgeSort;
  delete save.business.stockroomSort;
  save.business.restaurantSupplies = {
    soapPct: 60,
    cleanerPct: 60,
    washing: 0,
    dirty: { "frying-pans": 1, "dinner-plates": 2 },
    washedTotal: 100,
    washedKitchen: 0,
    used: {},
    brokenTotal: 0,
  };
  save.business.supplies = {
    ...save.business.supplies,
    stock: {
      ...save.business.supplies.stock,
      "dinner-plates": { units: 24, costBasis: 2400 },
      "frying-pans": { units: 2, costBasis: 1868 },
      "dish-soap": { units: 2, costBasis: 3000 },
    },
  };
  save.levelProgress = level(12);
  await home();
  await press('[data-testid="minigames-shortcut"]');
  await sleep(500);
  await press('[data-testid="minigames-tab-cleaning"]');
  await sleep(300);
  await press('[data-testid="minigame-cleaning"]');
  await page.waitForSelector('[data-testid="sink-wash"]', { timeout: 15000 }).catch(() => null);
  await sleep(500);
  await go("sink", () => {
    return page.evaluate(() => {
      const b = [...document.querySelectorAll('[data-testid="sink-wash"] button')].find((x) =>
        /Wash/.test(x.textContent),
      );
      b?.click();
      return !!b;
    });
  });
  check("S0 sink opened", !!(await page.$('[data-testid="wash-up-sink"]')));
  for (const cook of [1, 8]) {
    hold = 0;
    await page.goto(`${page.url().split("?")[0]}?cook=${cook}&kitchen=3`, {
      waitUntil: "domcontentloaded",
    });
    hold = HOLD;
    await page.evaluate(() => (window.__bare = []));
    await page.waitForFunction(
      () => document.querySelector(".ck-canvas") && !document.getElementById("boot-splash"),
      { timeout: 30000, polling: "raf" },
    );
    // (a new page forgot the switches of the watcher; what it saw since the loading picture went counts too)
    await go(`stove-${cook}`, () => true);
    const empty = await page.evaluate(() => {
      const c = document.querySelector(".ck-canvas.ck-room");
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 250) n++;
      return n / (d.length / (4 * 97));
    });
    check(`S1b stove-${cook}: its kitchen is painted`, empty < 0.02, empty);
    // the stove's room is a canvas: never an empty one in sight
    check(`S0 stove-${cook} opened`, !!(await page.$(".ck-canvas")));
  }
}
const bad = logs.filter((l) => /error/i.test(l) && !/favicon|ERR_|Failed to load/i.test(l));
check("S4 no errors", bad.length === 0, bad.slice(0, 3));
await browser.close();
console.log(failed ? `FAILED ${failed}` : "ALL PASS");
process.exit(failed ? 1 : 0);
