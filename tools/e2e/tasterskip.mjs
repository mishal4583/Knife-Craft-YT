// The taster's SKIP button (developer 2026-12-16; PotInterface.tsx `SkipPill`, PrepRush.tsx). Needs KC_YOUTUBE_STANDIN=1 and the DEFAULT build.
// Run it as is for the plain taster, and with `KC_URL=http://localhost:4173/?pot` for the painted (pot) one: both must pass.
//   K1 a brand-new player does not see Skip at the very start (the first thing is the food, not a way out);
//   K2 after the first cut Skip shows, at least 48 px tall and wide, fully inside the window, clear of the pause button, at 320x568, 390x844 and 890x500;
//   K3 it shows by itself after about 8 s even with no cut;
//   K4 tapping it leaves the taster for the name card (the same place "Open your restaurant" goes) and the taster pays nothing (credits unchanged);
//   K5 no page errors.
import { launch, sleep, shot, readSave, GAME_URL } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch({ nameCard: true, taster: true });
const fresh = async (w, h) => {
  await page.setViewport({ width: w, height: h });
  await page.goto(GAME_URL, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="quick-coach"]', { timeout: 60000 });
};
const rect = (sel) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {
      l: b.left,
      t: b.top,
      r: b.right,
      b: b.bottom,
      w: b.width,
      h: b.height,
      vw: innerWidth,
      vh: innerHeight,
    };
  }, sel);
/** Swipes across the belt, wherever the food is, until a cut lands (the score moves) or 16 tries have passed. */
async function cutSome() {
  const r = await rect('[data-testid="prep-rush-viewport"]');
  const score = () =>
    page.evaluate(() =>
      Number(
        (document.querySelector('[data-testid="rush-score"]')?.textContent ?? "").replace(
          /\D/g,
          "",
        ),
      ),
    );
  for (let i = 0; i < 16 && (await score()) === 0; i++) {
    const x = r.l + r.w * (0.12 + (i % 7) * 0.1);
    const y = r.t + r.h * 0.4;
    await page.mouse.move(x, y - r.h * 0.12);
    await page.mouse.down();
    for (let k = 1; k <= 8; k++) {
      await page.mouse.move(x, y - r.h * 0.12 + (r.h * 0.24 * k) / 8);
      await sleep(12);
    }
    await page.mouse.up();
    await sleep(350);
  }
}

// K1 + K3 on the first size
await fresh(390, 844);
await sleep(1200);
check("K1 no Skip at the very start", (await rect('[data-testid="taster-skip"]')) === null);
await page.waitForSelector('[data-testid="taster-skip"]', { timeout: 14000 });
const t3 = await page.evaluate(() =>
  Number(
    (document.querySelector('[data-testid="rush-time"]')?.textContent ?? "").replace(/\D/g, ""),
  ),
);
check(
  "K3 it shows by itself after about 8 s with no cut (22 s or less left)",
  t3 > 0 && t3 <= 23,
  t3,
);

// K2 at three sizes
const bad = [];
for (const [w, h] of [
  [390, 844],
  [320, 568],
  [890, 500],
]) {
  await fresh(w, h);
  await cutSome();
  await sleep(400);
  const s = await rect('[data-testid="taster-skip"]');
  const p = await rect('[aria-label="Pause"]');
  const inside = s && s.l >= 0 && s.t >= 0 && s.r <= s.vw && s.b <= s.vh;
  const clear = s && p && (s.r < p.l || s.l > p.r || s.b < p.t || s.t > p.b);
  if (!s || s.h < 48 || s.w < 48 || !inside || !clear) bad.push({ w, h, s, p });
  await shot(page, `tasterskip-${w}x${h}`);
}
check(
  "K2 Skip after the first cut: 48 px or more each way, inside the window, clear of Pause, at 3 sizes",
  bad.length === 0,
  bad,
);

// K4 tap it
await fresh(390, 844);
await cutSome();
await page.waitForSelector('[data-testid="taster-skip"]', { timeout: 10000 });
const before = await readSave(page);
await page.evaluate(() => document.querySelector('[data-testid="taster-skip"]').click());
await page.waitForSelector('[data-testid="restaurant-name-card"]', { timeout: 10000 });
const after = await readSave(page);
check(
  "K4 Skip leaves the taster for the name card, and nothing was paid (credits and the ledger unchanged)",
  typeof before?.credits === "number" &&
    before.credits === after?.credits &&
    (before.economyLedger?.length ?? 0) === (after?.economyLedger?.length ?? 0),
  { before: before?.credits, after: after?.credits },
);

const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("K5 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
