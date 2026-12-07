// The floating money bag on the Kitchen (ads/FloatingCash.tsx), real browser. 2026-12-07: on a 360x640 phone it covered the "next kitchen" strip.
//   B1 at every size the bag shows, wholly inside the window
//   B2 it covers no button and no card: not the rank, gift or next-kitchen cards, the shortcuts, the day strip, Today's Order or the bottom bar
// The bag comes after a minute in the game, so the page's clock is moved on. Prints PASS/FAIL per size and exits 1 on any failure.
import { MOVED_IN_BUSINESS, boot, launch, seedSave, shot, sleep } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [844, 390],
  [1280, 720],
];
const saveAt = (n) =>
  seedSave({
    credits: 500_000,
    business: { ...MOVED_IN_BUSINESS, sectionsSeen: ["shop", "inventory", "rack", "business"] },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page, logs } = await launch();
for (const [w, h] of SIZES) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, saveAt(12));
  await sleep(900);
  // answer Paige's "Next step" card: the bag waits until nothing else asks for the player
  for (let i = 0; i < 6; i++) {
    const had = await page.evaluate(() => {
      const later = [...document.querySelectorAll('[data-testid="guide-card"] button')].find((b) =>
        b.textContent.includes("Later"),
      );
      later?.click();
      return !!later;
    });
    await sleep(500);
    if (!had) break;
  }
  await page.evaluate(() => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + 61_000;
  });
  await page.waitForSelector('[data-testid="floating-cash"]', { timeout: 8000 }).catch(() => {});
  await sleep(700);
  const seen = await page.evaluate(() => {
    const bag = document.querySelector('[data-testid="floating-cash"]');
    if (!bag) return null;
    // (the bag's circle breathes and its price pill is wider than the button's own box: measure everything it draws)
    const boxes = [bag, ...bag.querySelectorAll("*")].map((e) => e.getBoundingClientRect());
    const b = {
      left: Math.min(...boxes.map((r) => r.left)),
      top: Math.min(...boxes.map((r) => r.top)),
      right: Math.max(...boxes.map((r) => r.right)),
      bottom: Math.max(...boxes.map((r) => r.bottom)),
    };
    const hits = [];
    for (const e of document.querySelectorAll('button, [data-testid="day-strip"]')) {
      if (e === bag || bag.contains(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || getComputedStyle(e).visibility === "hidden") continue;
      const x = Math.min(b.right, r.right) - Math.max(b.left, r.left);
      const y = Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top);
      if (x > 1 && y > 1)
        hits.push({
          on: e.dataset.testid || e.getAttribute("aria-label") || e.textContent.trim().slice(0, 30),
          px: `${Math.round(x)}x${Math.round(y)}`,
        });
    }
    return {
      box: [b.left, b.top, b.right, b.bottom].map(Math.round),
      inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight,
      hits,
    };
  });
  await shot(page, `floatingcash-${w}x${h}`);
  check(`B1 ${w}x${h}: the bag shows, inside the window`, !!seen?.inside, seen?.box ?? "no bag");
  check(`B2 ${w}x${h}: it covers no button or card`, seen?.hits.length === 0, seen?.hits);
}
check(
  "no console errors",
  logs.filter((l) => /^error|pageerror/i.test(l)).length === 0,
  logs.filter((l) => /^error|pageerror/i.test(l)).slice(0, 3),
);
await browser.close();
const failed = results.filter((ok) => !ok).length;
console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
