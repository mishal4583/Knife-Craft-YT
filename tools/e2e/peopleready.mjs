// The people are in memory before the first service (developer 2026-12-07: "customers are still not visible while serving, fix the loading"):
//   P1 after a short wait on the Kitchen every guest and regular sheet has been fetched in the background (preloadPeopleSheets, peopleSheets.ts), even with each sheet slowed by 300 ms;
//   P2 from the moment the service floor appears, EVERY person on it shows a figure (painted or the puppet), at no sample is anyone missing;
//   P3 the figures are the painted ones straight away (no puppet stand-in) once the sheets were fetched.
//   P0 THE REAL CAUSE (developer 2026-12-07, "still no customer is visible"): the Restaurant map is opened FIRST. Its stylesheet had a bare `.guest-sitting-pose { opacity: 0 }`
//      that made every seated guest of every other screen invisible from then on. What is measured is the drawn picture itself with every ancestor's opacity, never only its box.
// Needs KC_YOUTUBE_STANDIN=1. WAIT=0 DELAY=2500 reproduces the old behaviour (the check then fails).
// A guest is ALWAYS on the floor (developer 2026-12-05: "the NPC is not visible"; src/components/kc/restaurantMap/GuestPoses.tsx, peopleSheets.ts):
//   G1 with the painted people's sheets BLOCKED (a failed or stalled load) the service floor still shows the seated guest, as the SVG puppet, inside the room, with the order bubble;
//   G2 the same at 320x568, 390x844 and the wide 1920x960 window;
//   G3 no page errors.
// Prints PASS/FAIL per check and exits 1 on any failure. Needs KC_YOUTUBE_STANDIN=1.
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
  shot,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const cdp = await page.createCDPSession();
await cdp.send("Network.enable");

const FOOD = Object.fromEntries(
  ["bread", "tomato", "garlic", "basil", "mozzarella", "mushroom", "cucumber", "carrot"].map(
    (id) => [id, { ingredientId: id, quantity: 3, unitCost: 0, purchaseDay: 1 }],
  ),
);
const save = seedSave({
  business: {
    firstPlays: ["stockroom", "inspection"],
    ...MOVED_IN_BUSINESS,
    inventory: FOOD,
    staff: { hiredRoles: ["server", "cashier"] },
    assistant: PAIGE_QUIET,
    healthInspector: INSPECTOR_AWAY,
  },
  credits: 900_000,
  levelProgress: {
    currentLevelId: "level-4",
    highestUnlockedLevelId: "level-4",
    completedLevelIds: ["level-1", "level-2", "level-3"],
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 127, finaleSeen: false },
});
await boot(page, save);
let fetched = 0;
page.on("requestfinished", (rq) => {
  if (/\/people\/[^/]+\/a\.webp/.test(rq.url())) fetched++;
});
await page.setRequestInterception(true);
page.on("request", (rq) => {
  if (/\/people\//.test(rq.url()))
    setTimeout(() => rq.continue().catch(() => {}), Number(process.env.DELAY ?? 300));
  else rq.continue().catch(() => {});
});
await openShortcut(page, "kitchen");
await sleep(Number(process.env.WAIT ?? 15000));
await page.evaluate(() => document.querySelector('[data-nav="restaurant-map"]')?.click());
const mapSeen = await page
  .waitForSelector(".restaurant-map-stage", { timeout: 15000 })
  .then(() => true)
  .catch(() => false);
check("P0 the Restaurant map was opened before the service", mapSeen);
await sleep(1500);
await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
await sleep(1000);
await clickButton(page, /^Open for service$/).catch(() => null);
for (let i = 0; i < 10 && !(await page.$('[data-testid="service-floor"]')); i++) {
  await sleep(700);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((x) => /(Open restaurant|Start service)$/i.test(x.textContent.trim()))
      ?.click(),
  );
}

const t0 = Date.now();
let seenFloor = null;
const rows = [];
for (let n = 0; n < 40; n++) {
  const r = await page.evaluate(() => {
    const f = document.querySelector('[data-testid="service-floor"]');
    if (!f) return null;
    const people = [...f.querySelectorAll(".sf-person, .sf-diner")];
    // the drawn picture (a painted cell or the puppet), as the eye gets it: nothing above it hides it
    const drawn = (el) => {
      const box = el.getBoundingClientRect();
      if (box.width <= 8 || box.height <= 8) return false;
      let opacity = 1;
      for (let e = el; e && e !== f; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.display === "none" || cs.visibility === "hidden") return false;
        opacity *= Number(cs.opacity);
      }
      return opacity > 0.5;
    };
    const shown = people.filter((p) =>
      [...p.querySelectorAll(".cs-cell, svg.guest-pose")].some((e) => drawn(e)),
    );
    return {
      state: f.getAttribute("data-state"),
      people: people.length,
      shown: shown.length,
      painted: !!f.querySelector(".guest-sprite"),
    };
  });
  if (r && seenFloor === null) seenFloor = Date.now();
  rows.push(
    r
      ? `${Date.now() - (seenFloor ?? t0)}ms ${r.state} people=${r.people} shown=${r.shown}${r.painted ? " painted" : ""}`
      : "no floor",
  );
  await sleep(350);
}
if (process.env.VERBOSE) console.log(rows.join(String.fromCharCode(10)));
const floorRows = rows.filter((r) => r !== "no floor");
const missing = floorRows.filter((r) => {
  const m = /people=(\d+) shown=(\d+)/.exec(r);
  return m && Number(m[1]) !== Number(m[2]);
});
check("P1 the guests' sheets were fetched in the background before the service", fetched >= 20, {
  fetched,
});
check(
  "P2 nobody is ever missing from the floor",
  floorRows.length > 5 && missing.length === 0,
  missing.slice(0, 3),
);
check(
  "P3 the painted figures show straight away",
  /painted/.test(floorRows[0] ?? ""),
  floorRows[0],
);
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `${failed.length} FAILED` : `ALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
