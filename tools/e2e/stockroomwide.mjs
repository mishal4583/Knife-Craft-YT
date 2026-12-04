// STOCK THE SHELVES STANDS ON THE COUNTER (developer 2026-12-04, a Playgama screenshot at 1385x850: the shelf unit floated mid-wall above the painted counter). Restaurant build, real browser.
// The wide picture (`game-stockroom.webp`, 16:9, covers the board from its bottom edge) has its counter top COUNTER_FROM_BOTTOM (0.195) of the picture's height above the bottom edge.
// At every wide window size:
//   W1 the unit's base (its bottom edge) is on that counter line, within 4 px
//   W2 the whole unit is inside the board (top >= 0) and does not scroll
//   W3 every cubby is at least 36 px wide and tall (a phone on its side is small, but never crushed: it was 224 px wide at 844x390)
//   W5 no console errors (W4, the HUD plaques, is judged by eye from the screenshots)
// Prints PASS/FAIL per check and exits 1 on any failure. Run from the repo root.
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, openShortcut } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const COUNTER_FROM_BOTTOM = 0.195;
const CRATE = ["tongs", "ladles", "whisks", "spatulas", "peelers"].map((id) => ({ id, sets: 2 }));
const n = 12;
const save = seedSave({
  credits: 50000,
  business: { ...MOVED_IN_BUSINESS, stockroomSort: { crate: CRATE, seed: 1 } },
  levelProgress: {
    currentLevelId: `level-${n}`,
    highestUnlockedLevelId: `level-${n}`,
    completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
try {
  await page.setViewport({ width: 1397, height: 842 });
  await boot(page, save);
  await sleep(1500);
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() =>
      [...document.querySelectorAll("button")]
        .find((b) => /^(Later|Got it)$/.test(b.textContent.trim()))
        ?.click(),
    );
    await sleep(700);
  }
  await openShortcut(page, "inventory");
  await sleep(1200);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => /^\S*\s*Supplies/.test(b.textContent?.trim() ?? ""))
      ?.click(),
  );
  await sleep(900);
  await page.evaluate(() => document.querySelector('[data-testid="stockroom-sort-chip"]')?.click());
  await sleep(1000);
  await page.evaluate(() => document.querySelector('[data-testid="stock-guide-ok"]')?.click());
  await sleep(600);
  for (const [w, h] of [
    [1920, 1080],
    [1397, 842],
    [1385, 850],
    [1280, 720],
    [1024, 768],
    [844, 390],
  ]) {
    await page.setViewport({ width: w, height: h });
    await sleep(900);
    const m = await page.evaluate(() => {
      const root = document.querySelector('[data-testid="stockroom-sort"]');
      const unit = document.querySelector('[data-testid="stock-unit"]');
      if (!root || !unit) return null;
      const r = root.getBoundingClientRect();
      const u = unit.getBoundingClientRect();
      const cub = [...document.querySelectorAll("[data-cubby]")].map((c) =>
        c.getBoundingClientRect(),
      );
      const hud = [
        ...document.querySelectorAll('[data-testid="stock-timer"], [data-testid="stock-score"]'),
      ]
        .map((e) => e.closest("div")?.getBoundingClientRect())
        .filter(Boolean);
      const scroller = unit.parentElement?.parentElement;
      return {
        rootW: r.width,
        rootH: r.height,
        uTop: u.top - r.top,
        uBottom: u.bottom - r.top,
        minCubby: Math.round(Math.min(...cub.map((c) => Math.min(c.width, c.height)))),
        cubbies: cub.length,
        scrolls: scroller ? scroller.scrollHeight > scroller.clientHeight + 2 : null,
        hud: hud.length,
      };
    });
    if (!m) {
      check(`${w}x${h}: the unit is on screen`, false);
      continue;
    }
    const counter = m.rootH - COUNTER_FROM_BOTTOM * Math.max((m.rootW * 9) / 16, m.rootH);
    check(
      `W1 ${w}x${h}: the unit stands on the counter line (base ${Math.round(m.uBottom)}, counter ${Math.round(counter)})`,
      Math.abs(m.uBottom - counter) <= 4,
      m,
    );
    check(
      `W2 ${w}x${h}: the whole unit is inside the board`,
      m.uTop >= -1 && m.scrolls !== true,
      m,
    );
    check(
      `W3 ${w}x${h}: no cubby is crushed (smallest ${m.minCubby} px of ${m.cubbies})`,
      m.minCubby >= 36,
    );
  }
  check(
    "W5 no console errors",
    logs.filter((l) => /error/i.test(String(l)) && !/favicon|net::ERR/i.test(String(l))).length ===
      0,
  );
} catch (e) {
  check("run", false, String(e).slice(0, 300));
} finally {
  await browser.close();
}
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `${bad.length} FAILED` : "STOCKROOM WIDE: ALL PASS");
process.exit(bad.length ? 1 : 0);
