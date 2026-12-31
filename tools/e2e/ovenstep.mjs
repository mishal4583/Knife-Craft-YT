// Transformation Phase C (2026-10-25) — the interactive oven, restaurant build, Level 5
// (Garlic Bread), in a real browser. RULE CHANGE (developer 2026-12-29, bug document 1): no film any more; the oven is a painted room with the player's own slices, browning
// through four paintings by the bake clock.
//   O1 after the cut the oven appears with every picture in (no video): for garlic bread first the tray on the counter, two plain slices, and nothing bakes before the player has mashed the garlic into the butter, spread it and put the tray in;
//      then the garlic bread bakes: pale, half, golden, with the meter's thin golden window.
//   O2 it fits 320×568, 390×844 and 768×1024 (no sideways scroll, the button on screen, the slices whole on the tray and not under the panel).
//   O3 a double tap in the golden window takes it out once: "Golden and crisp!", then the
//      Knife Report (the order is not served or paid by the oven). O3b the bread lies golden on the plate, called by its name.
//   O4 Serve pays once (one settlement entry), as for any dish.
//   O5 Reduced Motion: the same bake, nothing moves; left alone it comes out by itself.
//   O8 with the pictures held back nothing half-drawn is shown: no slice without its oven; the bake waits for them.
//   O9 no button is ever dead, and the tray can be pulled only when it is in (bug document 2).
//   O7 (2026-12-30, by hand) a finger pulls the tray out: done while it is still down; RULE CHANGE (developer 2026-12-31): a tap takes it out too once it is golden (ovenhands.mjs B6); while it is pale a tap only says so.
//   O6 no console errors.
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  launch,
  boot,
  seedSave,
  MOVED_IN_BUSINESS,
  clickButton,
  sleep,
  readSave,
  shot,
} from "./harness.mjs";
import { butterBread, cookDish, cookTap, playToReport } from "./solver.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const FOOD = Object.fromEntries(
  ["bread", "garlic"].map((id) => [
    id,
    { ingredientId: id, quantity: 3, unitCost: 0, purchaseDay: 1 },
  ]),
);
const saveAt5 = (reducedMotion) => {
  const s = seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      // (2026-11-29: Garlic Bread is Level 3 in the 91-level campaign; the two earlier required first plays are done)
      firstPlays: ["stockroom", "inspection"],
      inventory: FOOD,
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      staff: { hiredRoles: ["server", "cashier"] },
    },
    credits: 5000,
    levelProgress: {
      currentLevelId: "level-3",
      highestUnlockedLevelId: "level-3",
      campaignVersion: 4,
      completedLevelIds: ["level-1", "level-2"],
    },
    story: { introDone: true, milestoneMask: 0, finaleSeen: false },
  });
  s.settings = { ...(s.settings ?? {}), reducedMotion };
  return s;
};
async function startLevel5() {
  await page.evaluate(() =>
    [...document.querySelectorAll("nav button")]
      .find((x) => x.textContent.includes("Kitchen"))
      ?.click(),
  );
  await sleep(500);
  await clickButton(page, /^Later$/);
  await sleep(300);
  await clickButton(page, /^Open for service$/);
  await sleep(900);
  if (await page.evaluate(() => !!document.querySelector('[data-testid="pre-service-check"]')))
    await clickButton(
      page,
      /^((?:OPEN THE RESTAURANT|🚪 Open restaurant)|(?:START SERVICE|🔥 Start service))$/,
    );
  await sleep(600);
}
const oven = () =>
  page.evaluate(() => {
    const o = document.querySelector('[data-testid="oven-step"]');
    if (!o) return null;
    const b = [...o.querySelectorAll("button")]
      .find((x) => /Take it out/.test(x.textContent))
      ?.getBoundingClientRect();
    return {
      state: o.dataset.state,
      zone: o.dataset.zone,
      result: o.querySelector('[data-testid="oven-result"]')?.textContent ?? null,
      stage: Number(o.dataset.stage),
      bread: o.dataset.bread,
      room: (() => {
        const im = o.querySelector('[data-testid="oven-room"], [data-testid="oven-tray"] img');
        return !!im && im.complete && im.naturalWidth > 0;
      })(),
      slices: o.querySelectorAll('[data-testid="oven-slice"]').length,
      // every slice whole on the screen and clear of the panel
      clear: (() => {
        const p = o.querySelector('[data-testid="oven-panel"]')?.getBoundingClientRect();
        if (!p) return o.dataset.state === "loading"; // (it comes with the pictures)
        return [...o.querySelectorAll('[data-testid="oven-slice"]')].every((x) => {
          const q = x.getBoundingClientRect();
          const inside =
            q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight;
          const off = q.bottom <= p.top + 8 || q.right <= p.left + 8 || q.top >= p.bottom - 8;
          return inside && off;
        });
      })(),
      video: !!o.querySelector("video"),
      skip: [...o.querySelectorAll("button")].some((x) => /skip/i.test(x.textContent)),
      window: (() => {
        const w = o.querySelector('[data-testid="oven-window"]');
        const bar = w?.parentElement?.getBoundingClientRect();
        const r = w?.getBoundingClientRect();
        return w && bar && r ? Math.round((r.width / bar.width) * 100) : null;
      })(),
      buttonOn: b ? b.top >= 0 && b.bottom <= innerHeight && b.height >= 47.5 : null,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
const untilOven = () => !!document.querySelector('[data-testid="oven-step"]');

// ---------- O1–O4 ----------
await boot(page, saveAt5(false));
await startLevel5();
const cut = await playToReport(page, { maxMs: 150000, until: untilOven });
await page
  .waitForFunction(
    () => document.querySelector('[data-testid="oven-step"]')?.dataset.state === "tray",
    { timeout: 9000 },
  )
  .catch(() => null);
await sleep(900);
const first = await oven();
await shot(page, "oven-1-in");
// nothing bakes by itself before the butter is on
await sleep(1500);
const still = await oven();
const watching = page.evaluate(
  () =>
    new Promise((resolve) => {
      const seen = { frames: 0, dead: [], early: 0 };
      const end = performance.now() + 9000;
      const look = () => {
        const o = document.querySelector('[data-testid="oven-step"]');
        seen.frames++;
        for (const b of o?.querySelectorAll("button") ?? [])
          if (b.disabled && !seen.dead.includes(b.textContent)) seen.dead.push(b.textContent);
        const take = o?.querySelector('[data-testid="oven-take"]');
        if (take && o.dataset.state !== "baking") seen.early++;
        if ((take && o.dataset.state === "baking") || performance.now() > end) return resolve(seen);
        requestAnimationFrame(look);
      };
      look();
    }),
);
await butterBread(page);
const watched = await watching;
await page
  .waitForFunction(
    () => Number(document.querySelector('[data-testid="oven-step"]')?.dataset.stage) > 0.05,
    { timeout: 6000 },
  )
  .catch(() => null);
const baking = await oven();
// O9 (bug document 2, 2026-12-29: "had to click it twice to work"): "Take it out" is never there before it works, and no button of the oven is ever dead
check(
  "O9 from the tray to the oven no button is ever dead, and the tray can be pulled only when the bread is baking",
  watched.frames > 20 && watched.dead.length === 0 && watched.early === 0,
  watched,
);
check(
  "O1 after the cut: the tray on the counter with two plain slices, no video; it waits for the garlic butter, then in the oven the garlic bread bakes, with a thin golden window (about 8 % of the bar)",
  cut.stopped &&
    first?.state === "tray" &&
    first.room &&
    first.slices === 2 &&
    first.bread === "garlic" &&
    !first.video &&
    !first.skip &&
    still?.state === "tray" &&
    still.stage === 0 &&
    baking?.state === "baking" &&
    baking.window >= 6 &&
    baking.window <= 10,
  { first, still, baking },
);

const sizes = {};
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [768, 1024],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(180);
  sizes[w] = await oven();
  await shot(page, `oven-${w}`);
}
await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
check(
  "O2 the oven fits 320, 390 and 768 px: no sideways scroll, the tray to pull whole on screen, the slices whole and clear of the panel",
  Object.values(sizes).every(
    (o) => o && o.state === "baking" && o.overflow <= 0 && o.buttonOn && o.clear,
  ),
  sizes,
);

// The golden window is about half a second: an in-page frame loop taps (twice) in the first frame it is open.
const tapped = await page.evaluate(
  () =>
    new Promise((resolve) => {
      const t0 = performance.now();
      const look = () => {
        const o = document.querySelector('[data-testid="oven-step"]');
        if (o?.dataset.zone === "golden") {
          const b = [...o.querySelectorAll("button")].find((x) =>
            /Take it out/.test(x.textContent),
          );
          b?.click();
          b?.click();
          return resolve(true);
        }
        if (performance.now() - t0 > 15000) return resolve(false);
        requestAnimationFrame(look);
      };
      look();
    }),
);
await shot(page, "oven-2-golden");
await sleep(200);
const out = await oven();
await shot(page, "oven-3-out");
// RULE CHANGE (developer 2026-12-24, real cooking): the baked bread is topped at the stove before the Knife Report.
await page.waitForSelector('[data-testid="cook-step"]', { timeout: 9000 }).catch(() => null);
await sleep(600);
const said = await page.evaluate(
  () => document.querySelector('[data-testid="cook-guide"]')?.textContent ?? "",
);
await cookTap(page);
await sleep(900);
await shot(page, "oven-4-plate");
check(
  "O3b at the stove it is called garlic bread (not toast) and is laid on the plate",
  /Lay the garlic bread on the plate/.test(said),
  said,
);
const topped = await cookDish(page);
await page
  .waitForFunction(() => /KNIFE REPORT/i.test(document.body.innerText), { timeout: 10000 })
  .catch(() => null);
const report = await page.evaluate(() => ({
  report: /KNIFE REPORT/i.test(document.body.innerText),
  oven: !!document.querySelector('[data-testid="oven-step"]'),
}));
check(
  "O3 a double tap in the golden window takes it out once: 'Golden and crisp!', then the Knife Report",
  tapped &&
    out?.state === "done" &&
    out.result === "Golden and crisp!" &&
    topped &&
    report.report &&
    !report.oven,
  { tapped, out, report },
);

await clickButton(page, /^Continue$/);
await sleep(900);
const before = await readSave(page);
await clickButton(page, /^Serve to /);
await sleep(2500);
await clickButton(page, /^Serve to /);
await sleep(400);
const after = await readSave(page);
// Since 2026-10-31 the pay lies on the table until the player collects it (pendingCash), so a serve shows as cash owed, not yet as a settlement.
const owed = (s) =>
  s?.business?.pendingCash ? s.business.pendingCash.payCents + s.business.pendingCash.tipCents : 0;
check(
  "O4 Serve puts the dish's pay on the table once (cash waiting to be collected), as for any dish",
  owed(after) > owed(before) && owed(after) - owed(before) < 100000,
  [owed(before), owed(after)],
);

// ---------- O5 Reduced Motion ----------
await boot(page, saveAt5(true));
await startLevel5();
await playToReport(page, { maxMs: 150000, until: untilOven });
await page
  .waitForFunction(
    () => document.querySelector('[data-testid="oven-step"]')?.dataset.state === "tray",
    { timeout: 9000 },
  )
  .catch(() => null);
await butterBread(page);
await page
  .waitForFunction(
    () => document.querySelector('[data-testid="oven-step"]')?.dataset.state === "baking",
    { timeout: 3000 },
  )
  .catch(() => null);
const rm0 = await oven();
// RULE CHANGE (developer 2026-12-24, real cooking): the baked bread is topped at the stove before the Knife Report.
const toppedAlone = await cookDish(page);
await page
  .waitForFunction(() => /KNIFE REPORT/i.test(document.body.innerText), { timeout: 15000 })
  .catch(() => null);
const rmEnd = await page.evaluate(() => /KNIFE REPORT/i.test(document.body.innerText));
check(
  "O5 Reduced Motion: the same painted oven; left alone it comes out by itself, burnt, then the Knife Report",
  rm0?.state === "baking" && rm0.room && !rm0.video && toppedAlone && rmEnd,
  { rm0, rmEnd },
);

const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/bridge|favicon|ERR_/.test(l));
// O7. RULE CHANGE (developer 2026-12-30: every step by hand, no buttons): there is no button to miss any more (bug report 2026-11-29, a touch at its edge); a finger anywhere on the tray,
// its very corner too, pulls it out, and it is out before the finger lifts. (RULE CHANGE, developer 2026-12-31, "add tap select": a tap takes it out as well once it is golden; on a pale tray it only says so.)
await page.setViewport({
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
});
// O8: the oven's own pictures are kept back from the start
const held = [];
page.kcHold = (q) => /room-oven|cook\/slice-/.test(q.url()) && held.push(q) > 0;
await boot(page, saveAt5(true));
await startLevel5();
await playToReport(page, { maxMs: 150000, until: untilOven });
await sleep(900);
const bare = await oven();
const early = await page.$('[data-testid="oven-next"]');
page.kcHold = null;
for (const q of held) void q.continue();
await page
  .waitForFunction(
    () => document.querySelector('[data-testid="oven-step"]')?.dataset.state === "tray",
    { timeout: 12000 },
  )
  .catch(() => null);
const come = await oven();
check(
  "O8 with its pictures held back the oven shows no slice, no button and bakes nothing; all come together",
  held.length > 0 &&
    bare?.state === "loading" &&
    bare.slices === 0 &&
    !early &&
    come?.state === "tray" &&
    come.slices === 2,
  { held: held.length, bare, come },
);
await butterBread(page);
await page.waitForSelector('[data-testid="oven-take"]', { timeout: 6000 }).catch(() => null);
await sleep(200);
const edge = await page.evaluate(() => {
  const r = document.querySelector('[data-testid="oven-take"]')?.getBoundingClientRect();
  return r ? { x: Math.max(12, r.left + 8), y: r.bottom - 6, h: Math.round(r.height) } : null;
});
await page.touchscreen.tap(edge?.x ?? 1, edge?.y ?? 1);
await sleep(150);
const tapOnly = await page.evaluate(() => ({
  state: document.querySelector('[data-testid="oven-step"]')?.dataset.state,
  says: document.querySelector('[data-testid="oven-guide"] b')?.textContent,
}));
let whileHeld = null;
if (edge) {
  const finger = await page.touchscreen.touchStart(edge.x, edge.y);
  for (let i = 1; i <= 6; i++) {
    const [x, y] = [edge.x, edge.y + i * 10];
    await (finger?.move ? finger.move(x, y) : page.touchscreen.touchMove(x, y));
    await sleep(16);
  }
  await sleep(150);
  whileHeld = await page.evaluate(
    () => document.querySelector('[data-testid="oven-step"]')?.getAttribute("data-state") ?? null,
  );
  await (finger?.end ? finger.end() : page.touchscreen.touchEnd());
}
check(
  "O7 a finger on the very corner of the tray pulls it out, done while it is still down; a tap on a pale tray takes nothing out and says so",
  !!edge &&
    edge.h >= 64 &&
    tapOnly.state === "baking" &&
    /Not golden yet/.test(tapOnly.says ?? "") &&
    whileHeld === "done",
  { edge, tapOnly, whileHeld },
);
check("O6 no console errors", errors.length === 0, errors.slice(0, 5));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(
  failed.length ? `\nOVEN STEP E2E: ${failed.length} FAILURE(S)` : "\nOVEN STEP E2E: ALL PASS",
);
process.exit(failed.length ? 1 : 0);
