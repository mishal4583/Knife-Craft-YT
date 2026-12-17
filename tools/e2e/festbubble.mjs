// Festival order cards: nothing on a card may sit on its hearts, and every picture stays inside the card (developer 2026-12-12: "the ingredients are not
// properly visible due to the hearts"; the low landscape card held burger + toppings + hearts in 72 units of a 48-unit room).
// RULE CHANGE (developer 2026-12-17, "the ingredients required are hard to identify and are too small": the card is the dish plus an "Ingredients Required" panel, one cell per
// ingredient with its picture, its name and its count): B1 now reads the new cells and also asks that every cell has a loaded picture, a count, and a name drawn whole (never under 8.5 units);
// B3 repeats it for EVERY festival (15 menus) at an upright and a landscape window.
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
        ...card.querySelectorAll(".fest-want-burger, .fest-need-pic, .fest-want-pic"),
      ].filter((e) => e.getBoundingClientRect().width > 0);
      // the ingredient list: every cell has a picture that loaded, a count, a name drawn whole at a readable size, and stays inside the card
      const cells = [...card.querySelectorAll('[data-testid="fest-need-cell"]')];
      const stageScale = card.getBoundingClientRect().width / card.offsetWidth;
      const badCells = cells.flatMap((cell) => {
        const img = cell.querySelector("img.fest-need-pic");
        const svg = cell.querySelector("svg.fest-need-pic");
        const name = cell.querySelector(".fest-need-name");
        const n = cell.querySelector(".fest-need-n");
        const r = cell.getBoundingClientRect();
        const bad = [];
        if (!(img ? img.complete && img.naturalWidth > 0 : !!svg)) bad.push("no picture");
        if (!/^×\d+$/.test(n?.textContent ?? "")) bad.push("no count");
        if (!name || !name.textContent.trim()) bad.push("no name");
        else {
          if (name.scrollWidth > name.clientWidth + 1) bad.push(`name cut: ${name.textContent}`);
          const px = parseFloat(getComputedStyle(name).fontSize);
          if (px < 8.5) bad.push(`name ${px}px`);
        }
        if (r.left < c.l - 0.5 || r.right > c.r + 0.5 || r.bottom > c.b + 0.5 || r.top < c.t - 0.5)
          bad.push("cell outside the card");
        return bad;
      });
      const title = card.querySelector(".fest-need-title");
      return {
        pics: pics.length,
        onHearts: pics.filter((e) => hit(box(e), hearts)).map((e) => e.getAttribute("class") ?? ""),
        outside: pics
          .filter((e) => {
            const b = box(e);
            return b.l < c.l - 0.5 || b.r > c.r + 0.5 || b.b > c.b + 0.5;
          })
          .map((e) => e.getAttribute("class") ?? ""),
        chips: cells.length,
        wants: card.querySelectorAll(".fest-want").length,
        badCells,
        stageScale,
        // the title, when drawn, is the panel's own and never under a cell
        titleCovered:
          title && getComputedStyle(title).display !== "none"
            ? cells.some((cell) => {
                const a = title.getBoundingClientRect();
                const b = cell.getBoundingClientRect();
                return (
                  a.left < b.right - 1 &&
                  b.left < a.right - 1 &&
                  a.top < b.top + 2 &&
                  a.bottom > b.top + 5
                );
              })
            : false,
      };
    });
  });

// Filters for a low-memory machine (the default runs everything): KC_FB_SKIP_B1=1 skips B1, KC_FB_EVENTS=2,9 limits B3 to those festivals, KC_FB_SIZES=upright|landscape limits B3.
const only = (process.env.KC_FB_EVENTS ?? "").split(",").filter(Boolean).map(Number);
for (const [w, h, tag] of process.env.KC_FB_SKIP_B1
  ? []
  : [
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
        if (c.onHearts.length || c.outside.length || c.badCells.length || c.titleCovered) {
          if (!bad.length) await shot(page, `festbubble-bad-${tag.replace(/ /g, "-")}`);
          bad.push(c);
        }
      }
      if (k === 3 && pace === 12) await shot(page, `festbubble-${tag.replace(/ /g, "-")}`);
    }
  }
  check(
    `B1 ${tag} ${w}x${h}: every ingredient cell has its picture, name (whole, 8.5+) and count inside the card; nothing sits on the hearts`,
    bad.length === 0 && cards > 0,
    { cards, withToppingsOrSides: rich, bad: bad.slice(0, 3) },
  );
}
// B3: every festival's menu (the card is the same for all of them, but their names and pictures differ)
{
  const sweep = [];
  for (const [w, h, tag] of [
    [390, 844, "upright"],
    [1280, 720, "landscape"],
  ].filter(([, , t]) => !process.env.KC_FB_SIZES || process.env.KC_FB_SIZES === t)) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    for (let ev = 1; ev <= 15; ev++) {
      if (only.length && !only.includes(ev)) continue;
      await plant(page, save, `${base}?festival=${ev}&pace=15`);
      await page.waitForFunction(
        () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
        { timeout: 20000 },
      );
      await sleep(300);
      await page.waitForSelector('[data-testid="fest-start"]', { timeout: 15000 });
      await page.click('[data-testid="fest-start"]');
      await page.waitForSelector('[data-testid="fest-bubble"]', { timeout: 8000 });
      let cards = 0;
      for (let k = 0; k < 3; k++) {
        await sleep(2200);
        for (const c of await measure()) {
          cards += 1;
          if (c.onHearts.length || c.outside.length || c.badCells.length || c.titleCovered)
            sweep.push({ ev, tag, c: { ...c, pics: undefined } });
        }
      }
      if (cards === 0) sweep.push({ ev, tag, none: true });
    }
  }
  check(
    "B3 all 15 festivals, upright and landscape: every order card reads whole (pictures, names, counts)",
    sweep.length === 0,
    sweep.slice(0, 4),
  );
}
const errors = logs.filter(
  (l) => /error/i.test(String(l)) && !/Failed to load resource/.test(String(l)),
);
check("B2 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log(results.every((r) => r.ok) ? "FEST BUBBLE E2E: ALL PASS" : "FEST BUBBLE E2E: FAILURES");
process.exit(results.every((r) => r.ok) ? 0 : 1);
