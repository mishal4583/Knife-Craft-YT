// The LANDSCAPE oven (developer 2026-11-23), restaurant build. RULE CHANGE (developer 2026-12-29, bug document 1): a painted wide oven with the player's own slices, no film.
//   1. in a 1280x720 window the oven step shows its wide painting full frame, the controls in a panel at the top right that stays clear of the slices,
//      the "Take it out" button 48 px tall and on screen;
//   2. what is seen is the bake clock: while the zone is "golden" the golden painting is up (stage 2);
//   3. the same panel fits 1815x867, a phone on its side (740x360) and a very wide window (1920x540), the slices whole and clear of it;
//   4. a double tap in the golden window takes it out once ("Golden and crisp!"), then the Knife Report;
//   5. an upright phone (390x844) shows the upright painting;
//   6. no console errors.
// Prints PASS/FAIL per check and exits 1 on any failure.
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, shot, clickButton } from "./harness.mjs";
import { butterBread, cookDish, playToReport, geometryFromCanvas } from "./solver.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const N = 4;
const RECIPE = "camp-tomato-basil-toast"; // bread, oven dish
const stock = (ids) =>
  Object.fromEntries(
    ids.map((id) => [id, { ingredientId: id, quantity: 6, unitCost: 100, purchaseDay: 7 }]),
  );
const seed = () => {
  const s = seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      staff: { hiredRoles: ["server", "cashier"] },
      calendar: { businessDay: 7 },
      inventory: stock(["bread", "tomato", "basil"]),
      restaurantStaff: { specialists: ["mexican-chef"] },
      sectionsSeen: ["inventory", "shop", "rack", "business"],
    },
    credits: 5_000_000,
    levelProgress: {
      currentLevelId: `level-${N}`,
      highestUnlockedLevelId: `level-${N}`,
      completedLevelIds: Array.from({ length: N - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
      tickets: { [`level-${N}`]: [RECIPE, RECIPE] },
    },
    story: { introDone: true, milestoneMask: 0, finaleSeen: false },
  });
  s.version = 3;
  return s;
};
const click = async (re) => {
  const r = await page.evaluate((src) => {
    const b = [...document.querySelectorAll("button")].find(
      (x) =>
        new RegExp(src, "i").test(x.textContent.trim()) &&
        !x.disabled &&
        x.getBoundingClientRect().width > 0,
    );
    if (!b) return null;
    const q = b.getBoundingClientRect();
    return { x: q.x + q.width / 2, y: q.y + q.height / 2 };
  }, re.source);
  if (r) await page.mouse.click(r.x, r.y);
  return !!r;
};
/** A one-dish service in a window of this size, played until the oven shows; the cutting solver can stall, so one retry. */
async function toOven(size) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.setViewport({ ...size, deviceScaleFactor: 1, hasTouch: size.width < 500 });
    await boot(page, seed());
    await sleep(2500);
    await clickButton(page, /^Open for service$/);
    await sleep(1500);
    for (let i = 0; i < 6; i++) {
      const had = await click(/(Hire Server &|Open restaurant|Start cooking)/);
      await sleep(1800);
      if (!had) break;
    }
    await click(/Start cooking/);
    await sleep(2500);
    const geom = size.width >= 700 ? await geometryFromCanvas(page) : undefined;
    const r = await playToReport(page, {
      maxMs: 120000,
      until: untilOven,
      ...(geom ? { geom } : {}),
    });
    if (r.stopped) {
      await butterBread(page); // (pushed into the oven by the player, 2026-12-30)
      return r;
    }
  }
  return { stopped: false };
}
const oven = () =>
  page.evaluate(() => {
    const o = document.querySelector('[data-testid="oven-step"]');
    if (!o) return null;
    const room = o.querySelector('[data-testid="oven-room"]');
    const b = [...o.querySelectorAll("button")]
      .find((x) => /Take it out/.test(x.textContent))
      ?.getBoundingClientRect();
    const panel = o.querySelector('[data-testid="oven-panel"]')?.getBoundingClientRect();
    return {
      state: o.dataset.state,
      zone: o.dataset.zone,
      result: o.querySelector('[data-testid="oven-result"]')?.textContent ?? null,
      wide: o.dataset.wide === "on",
      src: room?.currentSrc ?? null,
      whole: room ? room.complete && room.naturalWidth > 0 : false,
      video: !!o.querySelector("video"),
      clear: [...o.querySelectorAll('[data-testid="oven-slice"]')].every((x) => {
        const q = x.getBoundingClientRect();
        return (
          q.left >= 0 &&
          q.right <= innerWidth &&
          q.top >= 0 &&
          q.bottom <= innerHeight &&
          (q.right <= panel.left + 8 || q.top >= panel.bottom - 8 || q.bottom <= panel.top + 8)
        );
      }),
      skip: [...o.querySelectorAll("button")].some((x) => /skip/i.test(x.textContent)),
      btnH: b ? Math.round(b.height) : null,
      // RULE CHANGE (developer 2026-12-30, by hand): what is taken hold of is the whole tray, not a button; at least half of it lies on the screen
      btnOn: b
        ? Math.min(b.bottom, innerHeight) - Math.max(b.top, 0) >= Math.max(48, b.height / 2) &&
          Math.min(b.right, innerWidth) - Math.max(b.left, 0) >= Math.max(48, b.width / 2)
        : null,
      panelLeftShare: panel ? Math.round((panel.left / innerWidth) * 100) / 100 : null,
      panelBottomShare: panel ? Math.round((panel.bottom / innerHeight) * 100) / 100 : null,
      panelOn: panel
        ? panel.top >= 0 && panel.bottom <= innerHeight && panel.right <= innerWidth
        : null,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
const untilOven = () => !!document.querySelector('[data-testid="oven-step"]');

// ---------- wide window ----------
const cut = await toOven({ width: 1280, height: 720 });
// (2026-12-29: "Take it out" comes when the bread is baking, no longer dead on the screen while the tray slides in)
await page.waitForSelector('[data-testid="oven-take"]', { timeout: 6000 }).catch(() => null);
await sleep(200);
const first = await oven();
await shot(page, "ovenwide-1-in");
check(
  "1 in a 1280x720 window the wide painted oven fills the frame (no video, no skip), the meter in a top-right panel, never over the slices, the tray to pull (at least 48 px) on screen",
  cut.stopped &&
    !!first &&
    first.wide &&
    (first.src ?? "").includes("room-oven-wide") &&
    first.whole &&
    !first.video &&
    first.clear &&
    !first.skip &&
    first.btnH >= 47.5 &&
    first.btnOn &&
    first.panelOn &&
    first.panelLeftShare >= 0.7 &&
    first.panelBottomShare <= 0.5,
  first,
);

// 2/4. the golden window: the golden painting, then a double tap
const golden = await page.evaluate(
  () =>
    new Promise((resolve) => {
      const t0 = performance.now();
      const look = () => {
        const o = document.querySelector('[data-testid="oven-step"]');
        if (o?.dataset.zone === "golden") {
          const b = [...o.querySelectorAll("button")].find((x) =>
            /Take it out/.test(x.textContent),
          );
          const t = Number(o.dataset.stage);
          b?.click();
          b?.click();
          // (read in the page itself: the result line stays 1.1 s, and a screenshot of a wide window can take longer than that)
          return window.setTimeout(() => {
            const d = document.querySelector('[data-testid="oven-step"]');
            resolve({
              t,
              state: d?.dataset.state ?? null,
              result: d?.querySelector('[data-testid="oven-result"]')?.textContent ?? null,
            });
          }, 300);
        }
        if (performance.now() - t0 > 15000) return resolve(null);
        requestAnimationFrame(look);
      };
      look();
    }),
);
const shotFrom = Date.now();
await shot(page, "ovenwide-2-golden");
console.log(`(the screenshot took ${Date.now() - shotFrom} ms)`);
check("2 while the bake is golden the golden painting is up", !!golden && golden.t === 2, golden);
const out = golden;
check(
  "4a a double tap in the golden window takes it out once: 'Golden and crisp!'",
  out?.state === "done" && out.result === "Golden and crisp!",
  out,
);
// RULE CHANGE (developer 2026-12-24, real cooking): the baked bread is topped at the stove before the Knife Report.
const topped = await cookDish(page);
await page
  .waitForFunction(() => /KNIFE REPORT/i.test(document.body.innerText), { timeout: 10000 })
  .catch(() => null);
check(
  "4b then the Knife Report, no oven left",
  topped &&
    (await page.evaluate(
      () =>
        /KNIFE REPORT/i.test(document.body.innerText) &&
        !document.querySelector('[data-testid="oven-step"]'),
    )),
);

// ---------- other windows (a fresh bake each) ----------
const sizes = {};
for (const [w, h] of [
  [1815, 867],
  [740, 360],
  [1920, 540],
]) {
  if (w === 1815) await toOven({ width: w, height: h });
  else await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(w === 1815 ? 700 : 400); // (one bake, 6.5 s, for all three windows)
  sizes[w] = await oven();
  await shot(page, `ovenwide-${w}`);
}
check(
  "3 the panel fits 1815x867, a phone on its side (740x360) and 1920x540: on screen, a 48 px button, no sideways scroll, the slices whole and clear of it",
  Object.values(sizes).every(
    (o) => o && o.wide && o.btnOn && o.btnH >= 47.5 && o.panelOn && o.overflow <= 0 && o.clear,
  ),
  sizes,
);

// ---------- an upright phone ----------
await toOven({ width: 390, height: 844 });
await sleep(1200);
const upright = await oven();
await shot(page, "ovenwide-390");
check(
  "5 an upright phone shows the upright painting (not the wide one)",
  !!upright && !upright.wide && (upright.src ?? "").includes("room-oven-tall"),
  upright,
);

const errs = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l));
check("6 no console errors", errs.length === 0, errs.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : "\nALL PASS");
process.exit(failed.length ? 1 : 0);
