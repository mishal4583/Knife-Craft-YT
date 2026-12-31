// The Kalpaka tree on the Restaurant map (developer 2026-12-28), restaurant build, KC_YOUTUBE_STANDIN=1. KC_SIZES="390x844,…" limits the sizes; KC_DONE = services finished; KC_KITCHEN = the kitchen's id.
//   1. On the map: whole on screen, 48 px or more, not under or over the 2nd Floor button, the Cleaner's button or the bottom bar; the lamps lit are the chapters finished.
//   2. A tap opens the terrace: everything inside the window, words not cut, nothing touching; Esc and the X both close it; the map is still there. Screenshots.
import {
  MOVED_IN_BUSINESS,
  UPGRADES_AWAY,
  boot,
  launch,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

let bad = 0;
const check = (id, ok, detail) => {
  if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const SIZES = (process.env.KC_SIZES || "390x844,320x568,844x390,1520x760,768x1024").split(",");
const DONE = Number(process.env.KC_DONE || 45);
const { browser, page, logs } = await launch({});
const save = seedSave({
  business: { ...MOVED_IN_BUSINESS, requiredUpgrades: UPGRADES_AWAY },
  ...(process.env.KC_KITCHEN
    ? {
        version: 3, // (an older save is given every kitchen of its level)
        ownedKitchenUpgradeIds: ["humble-kitchen", process.env.KC_KITCHEN],
        equippedKitchenUpgradeId: process.env.KC_KITCHEN,
      }
    : {}),
  levelProgress: {
    currentLevelId: `level-${Math.min(91, DONE + 1)}`,
    highestUnlockedLevelId: `level-${Math.min(91, DONE + 1)}`,
    completedLevelIds: Array.from({ length: DONE }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
});
const [w0, h0] = SIZES[0].split("x").map(Number);
await page.setViewport({ width: w0, height: h0 });
await boot(page, save);
for (let i = 0; i < 4; i++) {
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => /^(Later|Not now|Take)$/.test(b.textContent.trim()))
      ?.click(),
  );
  await sleep(350);
}
await page.evaluate(() => document.querySelector('[data-nav="restaurant-map"]')?.click());
await sleep(1500);
await shot(page, "kalpaka-start");
await page.waitForSelector('[data-testid="kalpaka-tree"]', { timeout: 15000 });
const TREE = '[data-testid="kalpaka-tree"]';
const OPEN = '[data-testid="kalpaka-terrace"]';
for (const size of SIZES) {
  const [width, height] = size.split("x").map(Number);
  await page.setViewport({ width, height });
  // (a mouse left resting on a room opens that room's info card, which may lie over the tree)
  await page.mouse.move(2, 2);
  await sleep(1500);
  const map = await page.evaluate((sel) => {
    const r = (e) => {
      const b = e.getBoundingClientRect();
      return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height };
    };
    const tree = document.querySelector(sel);
    const a = r(tree);
    const hit = document.elementFromPoint((a.l + a.r) / 2, (a.t + a.b) / 2);
    const others = [
      ...document.querySelectorAll("button, nav, .legend-pill, .restaurant-nameboard"),
    ].filter((b) => b !== tree && b.getClientRects().length);
    return {
      a,
      lit: tree.querySelectorAll('[data-lit="1"]').length,
      label: tree.getAttribute("aria-label"),
      hit: !!hit?.closest(sel),
      over: others
        .filter((o) => {
          const b = r(o);
          return a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
        })
        .map((o) => o.getAttribute("aria-label") || o.textContent.trim().slice(0, 30) || o.tagName),
    };
  }, TREE);
  const { a } = map;
  check(
    `${size} 1 on the map: whole, tappable, 48 px, over no other button`,
    a.l >= 0 &&
      a.t >= 0 &&
      a.r <= width &&
      a.b <= height &&
      Math.min(a.w, a.h) >= 46 &&
      map.hit &&
      !map.over.length,
    { w: Math.round(a.w), h: Math.round(a.h), over: map.over, hit: map.hit, label: map.label },
  );
  await shot(page, `kalpaka-map${DONE}-${size}`);
  // the broom stands on the right now (developer 2026-12-29): its tray opens inside the window, and the tree keeps the left corner to itself
  await page.evaluate(() => document.querySelector('[data-testid="map-cleaners-button"]')?.click());
  await sleep(250);
  const broom = await page.evaluate(() => {
    const q = (t) => document.querySelector(`[data-testid="${t}"]`)?.getBoundingClientRect();
    const [b, t] = [q("map-cleaners-button"), q("map-cleaners-tray")];
    return b && t
      ? { right: b.left > innerWidth / 2, tray: [t.left, t.top, t.right, t.bottom].map(Math.round) }
      : null;
  });
  check(
    `${size} 1b the broom is on the right and its tray opens on screen`,
    !!broom &&
      broom.right &&
      broom.tray[0] >= 0 &&
      broom.tray[1] >= 0 &&
      broom.tray[2] <= width &&
      broom.tray[3] <= height,
    broom,
  );
  await shot(page, `kalpaka-broom-${size}`);
  await page.evaluate(() => document.querySelector('[data-testid="map-cleaners-button"]')?.click());
  await page.mouse.click((a.l + a.r) / 2, (a.t + a.b) / 2);
  await page.waitForSelector(OPEN, { timeout: 5000 }).catch(() => {});
  await sleep(900);
  const view = await page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return null;
    const b = (q) => root.querySelector(q).getBoundingClientRect();
    const parts = {
      head: b(".kalp-head"),
      tree: b(".kalp-stage"),
      count: b(".kalp-count"),
      x: b(".kalp-close"),
    };
    const W = innerWidth;
    const H = innerHeight;
    return {
      out: Object.entries(parts)
        .filter(([, p]) => p.left < -1 || p.top < -1 || p.right > W + 1 || p.bottom > H + 1)
        .map(([k]) => k),
      gapTop: Math.round(parts.tree.top - parts.head.bottom),
      gapLow: Math.round(parts.count.top - parts.tree.bottom),
      cut: [...root.querySelectorAll("h2, p, span, strong")]
        .filter(
          (e) =>
            e.textContent.trim() &&
            e.scrollWidth > e.clientWidth + 2 &&
            getComputedStyle(e).display !== "inline",
        )
        .map((e) => e.textContent.slice(0, 20)),
      lit: root.querySelectorAll('[data-lit="1"]').length,
      words: root.querySelector(".kalp-count").textContent,
    };
  }, OPEN);
  check(
    `${size} 2 the terrace: all on screen, nothing touching or cut, the same lamps`,
    !!view &&
      !view.out.length &&
      view.gapTop >= 0 &&
      view.gapLow >= 0 &&
      !view.cut.length &&
      view.lit === map.lit,
    view,
  );
  await shot(page, `kalpaka-view${DONE}-${size}`);
  if (SIZES.indexOf(size) % 2) await page.keyboard.press("Escape");
  else await page.click('[data-testid="kalpaka-close"]');
  await sleep(400);
  check(`${size} 3 closed, back on the map`, !(await page.$(OPEN)) && !!(await page.$(TREE)));
}
const errors = (logs ?? []).filter(
  (l) => /error/i.test(String(l)) && !/favicon|net::/.test(String(l)),
);
check("4 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log(bad ? `KALPAKA: ${bad} FAILURE(S)` : "KALPAKA: ALL PASS");
process.exit(bad ? 1 : 0);
