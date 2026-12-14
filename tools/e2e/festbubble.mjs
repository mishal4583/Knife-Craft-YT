// Burger Festival order cards: nothing on a card may sit on its hearts, and every picture stays inside the card (developer 2026-12-12: "the ingredients are not
// properly visible due to the hearts"; the low landscape card held burger + toppings + hearts in 72 units of a 48-unit room).
// The round runs for real (no taps, so orders pile up and their patience runs down); it is sampled at 390x844 (upright), 1280x720 (landscape) and 844x390 (a landscape phone),
// at paces whose orders carry up to three toppings and sides.
import { MOVED_IN_BUSINESS, launch, seedSave, sleep, plant, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const n = 12;
const save = seedSave({
  credits: 50_000,
  business: { ...MOVED_IN_BUSINESS, sectionsSeen: ["shop", "inventory", "rack", "business"] },
  levelProgress: {
    currentLevelId: `level-${n}`,
    highestUnlockedLevelId: `level-${n}`,
    completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();

/** Every card on screen: which of its pictures touch the hearts or stick out of the card. */
const measure = () =>
  page.evaluate(() => {
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    };
    const hit = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
    return [...document.querySelectorAll('[data-testid="fest-bubble"]')].map((card) => {
      const c = box(card);
      const hearts = box(card.querySelector(".fest-hearts"));
      const pics = [
        ...card.querySelectorAll(".fest-want-burger, .fest-chip, .fest-want-pic"),
      ].filter((e) => e.getBoundingClientRect().width > 0);
      return {
        pics: pics.length,
        onHearts: pics.filter((e) => hit(box(e), hearts)).map((e) => e.getAttribute("class") ?? ""),
        outside: pics
          .filter((e) => {
            const b = box(e);
            return b.l < c.l - 0.5 || b.r > c.r + 0.5 || b.b > c.b + 0.5;
          })
          .map((e) => e.getAttribute("class") ?? ""),
        chips: card.querySelectorAll(".fest-chip").length,
        wants: card.querySelectorAll(".fest-want").length,
      };
    });
  });

for (const [w, h, tag] of [
  [390, 844, "upright"],
  [1280, 720, "landscape"],
  [844, 390, "landscape phone"],
]) {
  let cards = 0;
  let rich = 0;
  const bad = [];
  for (const pace of [12, 15]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await plant(page, save, `${base}?festival=1&pace=${pace}`);
    await page.waitForFunction(
      () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
      { timeout: 20000 },
    );
    await sleep(500);
    await page.waitForSelector('[data-testid="fest-start"]', { timeout: 15000 });
    await page.click('[data-testid="fest-start"]');
    await page.waitForSelector('[data-testid="fest-bubble"]', { timeout: 8000 });
    for (let k = 0; k < 6; k++) {
      await sleep(2500);
      for (const c of await measure()) {
        cards += 1;
        if (c.chips >= 2 || c.wants >= 2) rich += 1;
        if (c.onHearts.length || c.outside.length) {
          if (!bad.length) await shot(page, `festbubble-bad-${tag.replace(/ /g, "-")}`);
          bad.push(c);
        }
      }
      if (k === 3 && pace === 12) await shot(page, `festbubble-${tag.replace(/ /g, "-")}`);
    }
  }
  check(
    `B1 ${tag} ${w}x${h}: no picture of any order card sits on its hearts or sticks out of the card`,
    bad.length === 0 && cards > 0,
    { cards, withToppingsOrSides: rich, bad: bad.slice(0, 3) },
  );
}
const errors = logs.filter(
  (l) => /error/i.test(String(l)) && !/Failed to load resource/.test(String(l)),
);
check("B2 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log(results.every((r) => r.ok) ? "FEST BUBBLE E2E: ALL PASS" : "FEST BUBBLE E2E: FAILURES");
process.exit(results.every((r) => r.ok) ? 0 : 1);
