// LOAD AUDIT (developer 2026-12-17, "find the places where assets load slower than the game"): walks the screens of the game on a throttled connection
// (default 6 Mbps, 60 ms; env KC_AUDIT_MBPS / KC_AUDIT_RTT) with an EMPTY browser cache per route, and for each step (a tap that opens a screen) reports, measured from the tap:
//   req   files requested after the tap          kb    their size            tail  ms until the last of them arrived
//   late  files that arrived more than 400 ms after the tap (the screen is up by then: these are the pictures that pop in)
//   hold  ms the screen was held back by ScreenReveal (data-screen-reveal="waiting")
// and lists the slowest files. It judges nothing: it is the map of where the wait is. Writes out/loadaudit-<route or all>.json (every file of every step).
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/loadaudit.mjs [--only=<route>] [--warm=0]   (against `npx vite preview --port 4173 --strictPort`)
import fs from "node:fs";
import { MOVED_IN_BUSINESS, PAIGE_QUIET, launch, seedSave, sleep, plant, OUT } from "./harness.mjs";

const q = (id) => `[data-testid="${id}"]`;
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const only = process.argv.find((s) => s.startsWith("--only="))?.slice(7);
const MBPS = Number(process.env.KC_AUDIT_MBPS || 6);
const RTT = Number(process.env.KC_AUDIT_RTT || 60);
const CRATE = ["tomato", "carrot", "cheddar", "apple", "salmon", "basil"];
const STOCK = Object.fromEntries(
  [...CRATE, "potato", "onion", "chicken", "lemon"].map((id) => [
    id,
    { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 },
  ]),
);
const DELIVERY = {
  inventory: STOCK,
  fridgeSort: {
    crate: CRATE,
    counts: { tomato: 3, carrot: 2, cheddar: 1, apple: 2, salmon: 1, basil: 1 },
    seed: 1,
  },
};
const GAMES = {
  stockroom: [
    22,
    {
      stockroomSort: {
        crate: [
          { id: "tongs", sets: 2 },
          { id: "frying-pans", sets: 2 },
          { id: "sheet-pans", sets: 2 },
        ],
        seed: 1,
      },
    },
  ],
  "fridge-sort": [22, { ...DELIVERY, deliveryInspection: { seed: 1, inspected: 99, howto: 1 } }],
  inspection: [22, { ...DELIVERY, deliveryInspection: { seed: 1, inspected: 0 } }],
  "fridge-check": [30, { inventory: STOCK }],
  sauce: [30, {}],
  "car-park": [40, {}],
  "dessert-run": [19, {}],
  "kitchen-dispatch": [40, {}],
};
const saveAt = (n, extra) =>
  seedSave({
    credits: 80_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      ...(extra ?? {}),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page } = await launch({ poster: true, pushPosters: true, coach: true });
const cdp = await page.createCDPSession();
await cdp.send("Network.enable");
const rows = [];
await page.evaluateOnNewDocument(() => performance.setResourceTimingBufferSize(10000));

async function fresh(n, extra, url = base) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  // a first visit: an empty cache and a mobile line from the very start (the boot is throttled too); then a few seconds on the Kitchen, as a player has
  await cdp.send("Network.clearBrowserCache");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: RTT,
    downloadThroughput: (MBPS * 1024 * 1024) / 8,
    uploadThroughput: (1024 * 1024) / 8,
  });
  await plant(page, saveAt(n, extra), url);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 90000 },
  );
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const c = document.querySelector('[data-testid="guide-card"]');
      if (!c) return true;
      [...c.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(700);
  }
  await sleep(Number(process.env.KC_AUDIT_DWELL || 3000));
}

/** Runs `tap` and measures what the screen it opens fetches. */
async function step(route, name, tap, settle = 5000) {
  const t0 = await page.evaluate(() => performance.now());
  const held = page.evaluate(
    (ms) =>
      new Promise((res) => {
        let waiting = 0;
        const t = performance.now();
        const id = setInterval(() => {
          if (document.querySelector('[data-screen-reveal="waiting"]')) waiting += 40;
          if (performance.now() - t > ms) {
            clearInterval(id);
            res(waiting);
          }
        }, 40);
      }),
    settle,
  );
  const ok = await tap();
  const hold = await held;
  const res = await page.evaluate((t) => {
    const list = performance
      .getEntriesByType("resource")
      .filter((e) => e.startTime >= t)
      .map((e) => ({
        n: e.name.replace(/^https?:\/\/[^/]+\//, "").slice(0, 90),
        kb: Math.round((e.transferSize || e.encodedBodySize || 0) / 1024),
        end: Math.round(e.responseEnd - t),
      }));
    return list;
  }, t0);
  const kb = res.reduce((a, r) => a + r.kb, 0);
  const tail = res.reduce((a, r) => Math.max(a, r.end), 0);
  const late = res.filter((r) => r.end > 400);
  const slow = [...res].sort((a, b) => b.end - a.end).slice(0, 5);
  const row = {
    route,
    step: name,
    ok,
    req: res.length,
    kb,
    tail,
    late: late.length,
    lateKb: late.reduce((a, r) => a + r.kb, 0),
    hold,
    slow: slow.map((r) => `${r.n} ${r.kb}KB @${r.end}`),
    all: res.map((r) => `${r.n}|${r.kb}|${r.end}`),
  };
  rows.push(row);
  console.log(
    `${route.padEnd(18)} ${name.padEnd(14)} req ${String(row.req).padStart(3)}  ${String(kb).padStart(5)} KB  tail ${String(tail).padStart(5)} ms  late ${String(row.late).padStart(3)} (${row.lateKb} KB)  hold ${hold} ms${ok ? "" : "  [TAP FAILED]"}`,
  );
  for (const s of row.slow.slice(0, 3)) console.log(`      ${s}`);
}
const nav = (id) => () =>
  page.evaluate((i) => {
    const b = document.querySelector(`[data-nav="${i}"]`);
    b?.click();
    return !!b;
  }, id);
const hotspot = (re) => () =>
  page.evaluate((src) => {
    const z = [...document.querySelectorAll(".map-hotspot-zone")].find((e) =>
      new RegExp(src).test(e.getAttribute("aria-label") ?? ""),
    );
    z?.click();
    return !!z;
  }, re);
const byId = (id) => () =>
  page.evaluate((i) => {
    const b = document.querySelector(`[data-testid="${i}"]`);
    b?.click();
    return !!b;
  }, id);
const byText = (re) => () =>
  page.evaluate((src) => {
    const b = [...document.querySelectorAll("button, [role=tab]")].find((e) =>
      new RegExp(src, "i").test((e.textContent ?? "").trim()),
    );
    b?.click();
    return !!b;
  }, re);
const want = (r) => !only || only === r;

// ── the three bottom tabs, the office, the stockroom and progress, in the order a player visits them
if (want("tabs")) {
  await fresh(30, {});
  await step("tabs", "Market", nav("shop"));
  await step("tabs", "Kitchen", nav("kitchen"));
  await step("tabs", "Restaurant map", nav("restaurant-map"));
  await sleep(800);
  await step("tabs", "Office", hotspot("^Manager \\/ Office"));
  await step("tabs", "Staff tab", byText("^Staff"));
  await step("tabs", "Menu tab", byText("^Menu"));
  await step("tabs", "Equipment tab", byText("^Equipment"));
  await step("tabs", "Kitchen", nav("kitchen"));
  await step("tabs", "Restaurant map", nav("restaurant-map"));
  await sleep(800);
  await step("tabs", "Stockroom", hotspot("^Inventory "));
  await step("tabs", "Kitchen", nav("kitchen"));
  await step("tabs", "Rank/Progress", byId("kitchen-rank"));
  await step("tabs", "Achievements", byText("Achievements"));
}
// ── the mini-games sheet and its tabs, then each game's poster and board
if (want("sheet")) {
  await fresh(40, {});
  await step("sheet", "Mini-games", byId("minigames-shortcut"));
  await sleep(300);
  await step("sheet", "Collection tab", byId("minigames-tab-collection"));
}
for (const [id, [lvl, extra]] of Object.entries(GAMES)) {
  if (!want(id)) continue;
  await fresh(lvl, extra);
  await step(id, "sheet", byId("minigames-shortcut"), 3000);
  await step(id, "poster", byId(`minigame-${id}`), 4000);
  await step(id, "board", byId("poster-go"), 6000);
}
if (want("festival")) {
  await fresh(40, {});
  await step("festival", "sheet", byId("minigames-shortcut"), 3000);
  await step("festival", "festival list", byId("mg-festival"), 4000);
  await step("festival", "Play", byText("^Play"), 4000);
  await step("festival", "poster-go", byId("poster-go"), 8000);
}
if (want("quickcut")) {
  // a returning player's Quick Cut (the pot's painted pieces: when do they arrive against the first touch?)
  await fresh(30, {}, `${base}?quickCut`);
  await step("quickcut", "run", () => true, 9000);
}

/** The cold start: from the page request to the loading screen leaving, then what the idle warming fetches in the next seconds. */
async function bootRun(route, save) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await cdp.send("Network.clearBrowserCache");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: RTT,
    downloadThroughput: (MBPS * 1024 * 1024) / 8,
    uploadThroughput: (1024 * 1024) / 8,
  });
  await page.goto("about:blank");
  await page.goto(new URL("favicon.ico", base).href, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    (raw, key) => {
      localStorage.clear();
      if (raw) {
        localStorage.setItem(key, raw);
        localStorage.setItem(`stub:${key}`, raw);
      }
    },
    save ? JSON.stringify(save) : "",
    "knifecraft_save",
  );
  const t0 = Date.now();
  await page.goto(base, { waitUntil: "domcontentloaded" });
  const sawSplash = await page
    .waitForFunction(() => !!document.getElementById("boot-splash"), { timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  await page
    .waitForFunction(() => !document.getElementById("boot-splash"), { timeout: 90000 })
    .catch(() => {});
  const upMs = Date.now() - t0;
  const upAt = await page.evaluate(() => performance.now());
  await sleep(Number(process.env.KC_AUDIT_DWELL || 8000));
  const res = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((e) => ({
      n: e.name.replace(/^https?:\/\/[^/]+\//, "").slice(0, 90),
      kb: Math.round((e.transferSize || e.encodedBodySize || 0) / 1024),
      end: Math.round(e.responseEnd),
    })),
  );
  const before = res.filter((r) => r.end <= upAt);
  const after = res.filter((r) => r.end > upAt);
  const sum = (l) => l.reduce((a, r) => a + r.kb, 0);
  const js = before.filter((r) => /\.js$/.test(r.n));
  rows.push({
    route,
    step: "boot",
    ok: true,
    sawSplash,
    upMs,
    req: before.length,
    kb: sum(before),
    jsKb: sum(js),
    afterReq: after.length,
    afterKb: sum(after),
    all: res.map((r) => `${r.n}|${r.kb}|${r.end}`),
  });
  console.log(
    `${route.padEnd(18)} boot  screen up after ${upMs} ms  before it: ${before.length} files ${sum(before)} KB (js ${sum(js)} KB)  after it: ${after.length} files ${sum(after)} KB`,
  );
  const big = [...before].sort((a, b) => b.kb - a.kb).slice(0, 6);
  for (const b of big) console.log(`      ${b.n} ${b.kb}KB @${b.end}`);
}
// ── the screens off the Kitchen home and the Market and the Restaurant map (developer 2026-12-17: "optimize the entire game and all the screens")
const label = (re) => () =>
  page.evaluate((src) => {
    const b = [...document.querySelectorAll("button, [role=button]")].find((e) =>
      new RegExp(src, "i").test(e.getAttribute("aria-label") ?? ""),
    );
    b?.click();
    return !!b;
  }, re);
const shortcut = (id) => async () => {
  const tap = () =>
    page.evaluate((i) => {
      const b = document.querySelector(`[data-testid="${i}-shortcut"]`);
      b?.click();
      return !!b;
    }, id);
  const ok = await tap();
  await sleep(250);
  await tap();
  return ok;
};
if (want("hub")) {
  await fresh(30, {});
  for (const [name, tap] of [
    ["Settings", label("^Settings$")],
    ["Recipe Book", label("^Recipe Book$")],
    ["All orders", byText("^See all orders")],
    ["Daily", byText("Daily")],
    ["Business", shortcut("business")],
    ["Inventory", shortcut("inventory")],
    ["Collection", byId("collection-tile")],
    ["Prep Rush", byId("prep-rush-tile")],
    ["Endless", byId("endless-tile")],
    ["Quick Cut tile", byId("quick-cut-tile")],
  ]) {
    await step("hub", name, tap, 5000);
    await sleep(500);
    await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
    await sleep(1200);
  }
}
if (want("market")) {
  await fresh(30, {});
  await step("market", "Market", nav("shop"));
  for (const t of [
    "Ingredients",
    "Supplies",
    "Second Floor",
    "Knives",
    "Cutting Boards",
    "Blacksmith",
    "Campaign Supplier",
  ]) {
    await step("market", t, byText(t), 4000);
    await sleep(400);
  }
}
if (want("map")) {
  await fresh(30, {});
  await step("map", "Restaurant map", nav("restaurant-map"));
  await sleep(1500);
  const zones = await page.evaluate(() =>
    [...document.querySelectorAll(".map-hotspot-zone")].map((e) => e.getAttribute("aria-label")),
  );
  console.log("      hotspots:", zones.length);
  for (const z of zones) {
    const name = (z ?? "").split(" - ")[0].slice(0, 20);
    await step("map", name, hotspot(z.slice(0, 18).replace(/[()\\/]/g, ".")), 4000);
    await sleep(500);
    await step("map", "back", nav("restaurant-map"), 2500);
    await sleep(700);
  }
}
if (want("level")) {
  // a returning player's service: Open for service -> the Pre-Service Check -> START -> Start cooking -> the cutting (Phaser, the knife, the food's art)
  await fresh(30, { inventory: STOCK });
  await step("level", "Open service", byText("^Open for service$"), 4000);
  await sleep(800);
  await step("level", "START", byId("psc-start"), 4000);
  await sleep(800);
  const t2 = Date.now();
  await step(
    "level",
    "Start cooking",
    async () => {
      const ok = await byText("Start cooking")();
      await page
        .waitForFunction(
          () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
          { timeout: 30000 },
        )
        .catch(() => null);
      console.log(`      cutting screen after ${Date.now() - t2} ms`);
      return ok;
    },
    9000,
  );
}
if (want("level1")) {
  // a new player's own Level 1 from the page request (the harness answers the name card): the time to the first cutting screen and what arrives after it
  await cdp.send("Network.clearBrowserCache");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: RTT,
    downloadThroughput: (MBPS * 1024 * 1024) / 8,
    uploadThroughput: (1024 * 1024) / 8,
  });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.goto("about:blank");
  await page.goto(new URL("favicon.ico", base).href, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  const t0 = Date.now();
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page
    .waitForFunction(
      () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
      { timeout: 90000, polling: 100 },
    )
    .catch(() => null);
  const cutMs = Date.now() - t0;
  const at = await page.evaluate(() => performance.now());
  await sleep(6000);
  const res = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((e) => ({
      n: e.name.replace(/^https?:\/\/[^/]+\//, "").slice(0, 90),
      kb: Math.round((e.transferSize || e.encodedBodySize || 0) / 1024),
      end: Math.round(e.responseEnd),
    })),
  );
  const before = res.filter((r) => r.end <= at);
  const after = res.filter((r) => r.end > at);
  const sum = (l) => l.reduce((a, r) => a + r.kb, 0);
  rows.push({
    route: "level1",
    step: "first cut",
    ok: true,
    cutMs,
    req: before.length,
    kb: sum(before),
    afterReq: after.length,
    afterKb: sum(after),
    all: res.map((r) => `${r.n}|${r.kb}|${r.end}`),
  });
  console.log(
    `level1             first cutting screen after ${cutMs} ms; before it ${before.length} files ${sum(before)} KB; in the next 6 s ${after.length} files ${sum(after)} KB`,
  );
  const people = after.filter((r) => /^people\//.test(r.n));
  console.log(`      of those, people sheets: ${people.length} files ${sum(people)} KB`);
}
if (want("boot-new")) await bootRun("boot-new", null);
if (want("boot-returning")) await bootRun("boot-returning", saveAt(30, {}));

fs.writeFileSync(`${OUT}out/loadaudit-${only || "all"}.json`, JSON.stringify(rows, null, 1));
await browser.close();
