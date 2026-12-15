// THE WALL OF FAME FILLS ITSELF (developer 2026-12-07: "let the game automatically pin the best medals until the player changes"). Restaurant build, real browser.
//   W1 a player who never pinned anything sees their three best badges hanging
//   W2 pinning a fourth from Achievements swaps out the least fine one, and the wall keeps that choice after a reload
//   W3 no console errors
//   W4 (developer 2026-12-15, "pin the badges properly in the board and make it centred and arranged") the badges hang as a centred, evenly spaced row on the
//      middle of the board, clear of its edges, each held by a brass pin; at 390x844, 320x568 and 430x900
// Screenshots: out/badgewall-auto.png, out/badgewall-chosen.png. Run from the repo root: KC_YOUTUBE_STANDIN=1 node tools/e2e/badgewall.mjs
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  plant,
  seedSave,
  sleep,
  shot,
  readSave,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const GOT = { "speed-slicer": 1, "prep-pro": 3, "busy-owner": 2, "kitchen-optimizer": 3 };
const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
const click = (sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
const wall = () =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-wall-badge]")].map((e) => e.dataset.wallBadge),
  );
const openProgress = async () => {
  await click('[data-testid="kitchen-rank"]');
  await sleep(1600);
  if (!(await page.$('[data-testid="badge-wall"]'))) {
    await page.evaluate(() =>
      [...document.querySelectorAll("button")]
        .find(
          (x) =>
            x.getBoundingClientRect().width > 0 &&
            /back|‹/i.test((x.getAttribute("aria-label") ?? "") + x.textContent),
        )
        ?.click(),
    );
    await sleep(1600);
  }
  await page.evaluate(() =>
    document.querySelector('[data-testid="badge-wall"]')?.scrollIntoView({ block: "center" }),
  );
  await sleep(900);
};

await boot(
  page,
  seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      badges: {
        v: 1,
        got: GOT,
        n: {},
        flow: { day: 0, cut: false, sort: false, clean: false, counted: false },
        run: 0,
        pins: [],
      },
    },
    levelProgress: {
      currentLevelId: "level-12",
      highestUnlockedLevelId: "level-12",
      completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  }),
);
await sleep(1500);
await openProgress();
const auto = await wall();
await shot(page, "badgewall-auto");
check(
  "W1 never pinned: the three best hang by themselves (golds first)",
  auto.length === 3 &&
    !auto.includes("speed-slicer") &&
    auto.includes("prep-pro") &&
    auto.includes("kitchen-optimizer"),
  auto,
);

// W4: how the badges are arranged on the board
const arranged = () =>
  page.evaluate(() => {
    const board = document.querySelector('[data-testid="badge-wall"] img')?.getBoundingClientRect();
    const rects = [...document.querySelectorAll("[data-wall-badge]")]
      .map((e) => e.getBoundingClientRect())
      .sort((a, b) => a.left - b.left);
    if (!board || rects.length === 0) return null;
    const groupMid = (rects[0].left + rects.at(-1).right) / 2;
    const gaps = rects.slice(1).map((r, i) => r.left - rects[i].right);
    const midY = rects.reduce((t, r) => t + (r.top + r.bottom) / 2, 0) / rects.length;
    return {
      n: rects.length,
      pins: document.querySelectorAll("[data-wall-pin]").length,
      offCentrePx: Math.round(Math.abs(groupMid - (board.left + board.right) / 2)),
      gapSpreadPx: gaps.length ? Math.round(Math.max(...gaps) - Math.min(...gaps)) : 0,
      vertOffPct: Math.round(
        (Math.abs(midY - (board.top + board.bottom) / 2) / board.height) * 100,
      ),
      bottomRoomPct: Math.round(
        ((board.bottom - Math.max(...rects.map((r) => r.bottom))) / board.height) * 100,
      ),
      topRoomPct: Math.round(
        ((Math.min(...rects.map((r) => r.top)) - board.top) / board.height) * 100,
      ),
      inside: rects[0].left >= board.left && rects.at(-1).right <= board.right,
    };
  });
const sizes = [
  [390, 844],
  [320, 568],
  [430, 900],
];
const layouts = [];
for (const [w, h] of sizes) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: true });
  await sleep(700);
  await page.evaluate(() =>
    document.querySelector('[data-testid="badge-wall"]')?.scrollIntoView({ block: "center" }),
  );
  await sleep(500);
  layouts.push({ size: `${w}x${h}`, ...(await arranged()) });
  if (w === 390) await shot(page, "badgewall-arranged");
}
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
check(
  "W4 the badges are a centred, evenly spaced row on the middle of the board, each with its pin, clear of the board's edges",
  layouts.every(
    (l) =>
      l.n === 3 &&
      l.pins === 3 &&
      l.offCentrePx <= 3 &&
      l.gapSpreadPx <= 3 &&
      l.vertOffPct <= 4 &&
      l.bottomRoomPct >= 6 &&
      l.topRoomPct >= 6 &&
      l.inside,
  ),
  layouts,
);

await click('[data-testid="badge-wall"] button');
await sleep(1500);
await click('[data-badge="speed-slicer"]');
await sleep(800);
const button = await page.evaluate(() => {
  const b = document.querySelector('[data-testid="badge-pin"]');
  return b && { text: b.textContent, disabled: b.disabled };
});
await click('[data-testid="badge-pin"]');
await sleep(1200);
await plant(page, await readSave(page));
await sleep(1500);
await openProgress();
const chosen = await wall();
await shot(page, "badgewall-chosen");
check(
  "W2 pinning a fourth swaps out the least fine one, and the choice survives a reload",
  button?.disabled === false && chosen.join() === `${auto[0]},${auto[1]},speed-slicer`,
  { button, chosen },
);
const errors = logs.filter((l) => /pageerror|TypeError|ReferenceError/i.test(String(l)));
check("W3 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `${failed} FAILED` : "BADGE WALL E2E: ALL PASS");
process.exit(failed ? 1 : 0);
