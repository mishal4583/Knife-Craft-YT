// STOCK THE SHELVES STANDS ON THE FLOOR (developer 2026-12-04, a Playgama screenshot at 1385x850: the shelf unit floated mid-wall; RULE CHANGE 2026-12-09, their cabinet picture:
// "let the shelf sit on the floor", so the counter of the old room is gone). Restaurant build, real browser.
// The wide picture (`game-stockroom.webp`, 16:9, covers the board from its bottom edge) takes the cabinet's feet FLOOR_WIDE (0.12) of the picture's height above the bottom edge.
// At every wide window size:
//   W1 the cabinet's base (its bottom edge) is on that floor line, within 4 px
//   W2 the whole unit is inside the board (top >= 0) and does not scroll
//   W3 every cubby is at least 36 px wide and tall (a phone on its side is small, but never crushed: it was 224 px wide at 844x390)
//   W5 no console errors (W4, the HUD plaques, is judged by eye from the screenshots)
//   W6 on upright screens it stands on the tall room's floor line (FLOOR_TALL 0.11, a 9:16 picture) without scrolling; a short phone stands at the very bottom
//   W7 the crown carries the name, inside its board
// Prints PASS/FAIL per check and exits 1 on any failure. Run from the repo root.
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, openShortcut } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const FLOOR_WIDE = 0.12;
const FLOOR_TALL = 0.11;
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
    const floor = m.rootH - FLOOR_WIDE * Math.max((m.rootW * 9) / 16, m.rootH);
    check(
      `W1 ${w}x${h}: the cabinet stands on the floor line (base ${Math.round(m.uBottom)}, floor ${Math.round(floor)})`,
      Math.abs(m.uBottom - floor) <= 4,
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
  for (const [w, h] of [
    [390, 844],
    [360, 740],
    [430, 900],
    [768, 1024],
    [360, 640],
    [320, 568],
  ]) {
    await page.setViewport({ width: w, height: h });
    await sleep(900);
    const m = await page.evaluate(() => {
      const root = document.querySelector('[data-testid="stockroom-sort"]');
      const unit = document.querySelector('[data-testid="stock-unit"]');
      if (!root || !unit) return null;
      const r = root.getBoundingClientRect();
      const u = unit.getBoundingClientRect();
      const sign = document.querySelector('[data-testid="stock-sign"]');
      const board = sign?.parentElement?.getBoundingClientRect();
      const scroller = unit.parentElement;
      return {
        rootW: r.width,
        rootH: r.height,
        uBottom: u.bottom - r.top,
        scrolls: scroller.scrollHeight > scroller.clientHeight + 2,
        sideways: scroller.scrollWidth > scroller.clientWidth + 1,
        sign: sign && {
          text: sign.textContent,
          spill: sign.scrollWidth - sign.clientWidth,
          inBoard: board.width > 0 && sign.getBoundingClientRect().right <= board.right,
        },
      };
    });
    if (!m) {
      check(`${w}x${h}: the unit is on screen`, false);
      continue;
    }
    const short = h <= 640;
    const floor = short
      ? m.rootH - 4
      : m.rootH - FLOOR_TALL * Math.max((m.rootW * 16) / 9, m.rootH);
    check(
      `W6 ${w}x${h}: the cabinet stands on the floor (base ${Math.round(m.uBottom)}, floor ${Math.round(floor)}) without scrolling`,
      Math.abs(m.uBottom - floor) <= 4 && !m.scrolls && !m.sideways,
      m,
    );
    check(
      `W7 ${w}x${h}: the name is on its board (a short phone draws no crown)`,
      short
        ? m.sign === null
        : m.sign?.text === "Restaurant Inventory" && m.sign.spill <= 1 && m.sign.inBoard,
      m.sign,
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
