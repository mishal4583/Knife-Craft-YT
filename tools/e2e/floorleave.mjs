// Bug report 2026-11-29 ("there is no back button or exit button to go back to the kitchen"): the dining room's order screen, restaurant build.
//   L1 on phones and wide windows the "Kitchen" button is on screen, at least 48 px, and covers neither the order card nor the order bubble.
//   L2 a tap leaves for the Kitchen: no dining room, not paused, the wallet untouched.
//   L3 "Open for service" opens the order again (nothing was lost), and no console errors.
// Screenshots: out/floorleave-<w>x<h>.png. Prints PASS/FAIL per check and exits 1 on any failure.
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
const save = () =>
  seedSave({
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
async function openOrder() {
  await clickButton(page, /^Open for service$/).catch(() => null);
  for (let i = 0; i < 10 && !(await page.$('[data-testid="service-floor"]')); i++) {
    await sleep(700);
    await page.evaluate(() =>
      [...document.querySelectorAll("button")]
        .find((x) => /(Open restaurant|Start service)$|^Buy · \$/i.test(x.textContent.trim()))
        ?.click(),
    );
  }
  await page.waitForSelector('[data-testid="service-floor"]', { timeout: 15000 }).catch(() => null);
}
const measure = () =>
  page.evaluate(() => {
    const box = (s) => document.querySelector(s)?.getBoundingClientRect() ?? null;
    const b = box('[data-testid="floor-leave"]');
    const over = (r) =>
      !!(b && r && b.left < r.right && r.left < b.right && b.top < r.bottom && r.top < b.bottom);
    return {
      button: b
        ? {
            x: Math.round(b.left),
            y: Math.round(b.top),
            w: Math.round(b.width),
            h: Math.round(b.height),
          }
        : null,
      onScreen:
        !!b && b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight,
      onTop:
        !!b &&
        !!document
          .elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
          ?.closest('[data-testid="floor-leave"]'),
      coversCard: over(box('[data-testid="order-card"]')),
      coversBubble: over(box('[data-testid="service-floor-order"]')),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
await boot(page, save());
await openShortcut(page, "kitchen");
await sleep(900);
await openOrder();
await sleep(4500);
const seen = {};
for (const [w, h] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [768, 1024],
  [740, 360],
  [844, 390],
  [1280, 720],
  [1815, 867],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(600);
  seen[`${w}x${h}`] = await measure();
  await shot(page, `floorleave-${w}x${h}`);
}
check(
  "L1 the back button is on screen at 8 sizes, 48 px or more, on top, covering neither the order card nor the bubble",
  Object.values(seen).every(
    (m) =>
      m.button &&
      m.button.h >= 47.5 &&
      m.button.w >= 47.5 &&
      m.onScreen &&
      m.onTop &&
      !m.coversCard &&
      !m.coversBubble &&
      m.overflow <= 0,
  ),
  seen,
);

await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await sleep(500);
const before = await readSave(page);
await page.click('[data-testid="floor-leave"]');
await sleep(1200);
const home = await page.evaluate(() => ({
  floor: !!document.querySelector('[data-testid="service-floor"]'),
  open: [...document.querySelectorAll("button")].some(
    (x) => x.textContent.trim() === "Open for service",
  ),
  paused: /PAUSED/i.test(document.body.innerText),
}));
await shot(page, "floorleave-home");
const after = await readSave(page);
check(
  "L2 a tap leaves for the Kitchen: no dining room, nothing paused, the wallet untouched",
  !home.floor && home.open && !home.paused && after.credits === before.credits,
  { home, credits: [before.credits, after.credits] },
);

await openOrder();
await sleep(1500);
const again = await page.evaluate(() => !!document.querySelector('[data-testid="service-floor"]'));
const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/bridge|favicon|ERR_/.test(l));
check("L3 the order opens again, and no console errors", again && errors.length === 0, {
  again,
  errors: errors.slice(0, 5),
});
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(
  failed.length ? `\nFLOOR LEAVE E2E: ${failed.length} FAILURE(S)` : "\nFLOOR LEAVE E2E: ALL PASS",
);
process.exit(failed.length ? 1 : 0);
