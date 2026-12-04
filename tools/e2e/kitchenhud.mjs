// THE KITCHEN'S BUTTONS FIT EVERY WINDOW (developer 2026-12-04, a Playgama screenshot at 1397x842: the Growing Kitchen card was cut off on its right edge and the "+$50.00"
// bonus chip covered the Market label on the left rail). Restaurant build, real browser. At each window size the Kitchen home is opened and EVERY visible button and card is measured:
//   H1 none is CLIPPED by a container that hides its overflow (more than 1 px of it cut off), and none sits outside the window
//   H2 none OVERLAPS another button (more than 12 px squared; a badge inside its own button is not an overlap)
//   H3 every button is at least 40 px on its shorter side (the Playables touch minimum is 48 dp: only a hard failure below 40 here)
//   H4 the floating cash bag (it drifts in after a minute) never lands on the navigation rail or on another button, at three sizes
//   H5 no sideways scroll, no console errors
// Sizes: wide desktops and laptops (a Playgama window included), short windows, a tablet both ways, and phones both ways.
// Prints PASS/FAIL per check and exits 1 on any failure. Screenshots: out/kitchenhud-<w>x<h>.png.
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const SIZES = [
  [1920, 1080],
  [1536, 864],
  [1440, 900],
  [1397, 842], // the Playgama window of the report
  [1366, 768],
  [1280, 720],
  [1180, 820],
  [1024, 576],
  [900, 480],
  [844, 390],
  [740, 360],
  [820, 1180],
  [768, 1024],
  [430, 900],
  [390, 844],
  [360, 640],
  [320, 568],
];

const saveAt = (n) =>
  seedSave({
    credits: 4265.42,
    business: {
      ...MOVED_IN_BUSINESS,
      firstPlays: [
        "stockroom",
        "inspection",
        "fridge-sort",
        "fridge-check",
        "car-park",
        "kitchen-dispatch",
      ],
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

/** Runs inside the page: every visible control of the Kitchen, with how much of it is clipped, where it overlaps, and how small it is. */
function measure() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const visible = (e) => {
    const s = getComputedStyle(e);
    if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) < 0.05) return false;
    for (let a = e.parentElement; a; a = a.parentElement) {
      const as = getComputedStyle(a);
      if (as.display === "none" || as.visibility === "hidden" || Number(as.opacity) < 0.05)
        return false;
    }
    const r = e.getBoundingClientRect();
    if (r.width <= 4 || r.height <= 4) return false;
    // stowed away (a card waiting off the window): mostly outside the window is not a control the player can see. A control only PARTLY outside is the problem.
    const inside =
      Math.max(0, Math.min(r.right, window.innerWidth) - Math.max(r.left, 0)) *
      Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
    return inside >= 0.5 * r.width * r.height;
  };
  const label = (e) =>
    (
      e.getAttribute("data-testid") ||
      e.getAttribute("data-nav") ||
      e.getAttribute("aria-label") ||
      e.textContent ||
      e.tagName
    )
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 38);
  const els = [
    ...document.querySelectorAll(
      "button, [data-testid='kitchen-rank'], [data-testid='kitchen-gift'], [data-testid='next-kitchen-strip']",
    ),
  ].filter(visible);
  const rects = new Map(els.map((e) => [e, e.getBoundingClientRect()]));
  const clipped = [];
  const outside = [];
  const small = [];
  for (const e of els) {
    const r = rects.get(e);
    // outside the window
    const out = Math.max(0, -r.left, -r.top, r.right - vw, r.bottom - vh);
    if (out > 1.5) outside.push({ el: label(e), px: Math.round(out) });
    // clipped by an ancestor that hides or scrolls its overflow
    let worst = 0;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX === "visible" && s.overflowY === "visible") continue;
      const pr = p.getBoundingClientRect();
      const cut = Math.max(
        s.overflowX !== "visible" ? Math.max(0, r.right - pr.right, pr.left - r.left) : 0,
        s.overflowY !== "visible" ? Math.max(0, r.bottom - pr.bottom, pr.top - r.top) : 0,
      );
      if (cut > worst) worst = cut;
    }
    if (worst > 1.5) clipped.push({ el: label(e), px: Math.round(worst) });
    if (Math.min(r.width, r.height) < 40 && r.width * r.height > 100)
      small.push({ el: label(e), size: `${Math.round(r.width)}x${Math.round(r.height)}` });
  }
  // overlaps between controls (a child inside its own control is not one)
  const overlaps = [];
  const list = els.filter((e) => rects.get(e).width * rects.get(e).height > 400);
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ra = rects.get(a);
      const rb = rects.get(b);
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 3 && h > 3 && w * h > 12)
        overlaps.push({ a: label(a), b: label(b), px: `${Math.round(w)}x${Math.round(h)}` });
    }
  }
  return {
    clipped,
    outside,
    small,
    overlaps,
    sideways: document.documentElement.scrollWidth > vw + 1,
    controls: els.length,
  };
}

/** Paige's first-visit pointer card ("Later / Show me") and any other card over the home: put away, as a player does, so the HUD itself is what is measured. */
async function clearCards() {
  let quiet = 0;
  for (let i = 0; i < 14 && quiet < 2; i++) {
    const at = await page.evaluate(() => {
      const b = [...document.querySelectorAll("button")].find(
        (x) =>
          /^(Later|Got it|Close|Not today)$/.test((x.textContent ?? "").trim()) &&
          x.getBoundingClientRect().width > 20 &&
          x.getBoundingClientRect().right > 0,
      );
      const r = b?.getBoundingClientRect();
      return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
    });
    if (!at) {
      quiet += 1;
      await sleep(1500); // a late offer (Paige's next step) can still arrive
      continue;
    }
    quiet = 0;
    await page.mouse.click(at.x, at.y);
    await sleep(900);
  }
}

const { browser, page, logs } = await launch();
// a stand-in for a platform with rewarded ads, so the floating cash bag (which needs them) can drift in
await page.evaluateOnNewDocument(() => {
  let real;
  Object.defineProperty(window, "bridge", {
    configurable: true,
    get: () => real,
    set(b) {
      real = b;
      const init = b.initialize.bind(b);
      b.initialize = (...args) =>
        init(...args).then((r) => {
          Object.defineProperty(b.advertisement, "isRewardedSupported", {
            get: () => true,
            configurable: true,
          });
          return r;
        });
    },
  });
});
let first = true;
const report = [];
for (const [w, h] of SIZES) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 900 });
  if (first) {
    await boot(page, saveAt(12));
    await sleep(1800);
    await clearCards();
    first = false;
  } else {
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await sleep(600);
    await clearCards();
  }
  await sleep(1400);
  const m = await page.evaluate(measure);
  report.push([w, h, m]);
  await shot(page, `kitchenhud-${w}x${h}`);
}
for (const [w, h, m] of report) {
  const tag = `${w}x${h}`;
  check(
    `H1 ${tag}: nothing clipped by its container or outside the window`,
    m.clipped.length === 0 && m.outside.length === 0,
    { clipped: m.clipped.slice(0, 4), outside: m.outside.slice(0, 4) },
  );
  check(`H2 ${tag}: no button overlaps another`, m.overlaps.length === 0, m.overlaps.slice(0, 4));
  check(
    `H3 ${tag}: every button is at least 40 px on its shorter side (${m.controls} measured)`,
    m.small.length === 0,
    m.small.slice(0, 5),
  );
  check(`H5 ${tag}: no sideways scroll`, !m.sideways);
}

// H4: the floating cash bag drifts in after a minute and stays 15 s; each group of sizes is measured in its own boot, back to back, while it is up
async function bagAt(first, others) {
  const [w0, h0] = first;
  await page.setViewport({ width: w0, height: h0, deviceScaleFactor: 1, hasTouch: w0 < 900 });
  await boot(page, saveAt(12));
  await sleep(1800);
  await clearCards();
  let bag = false;
  for (let i = 0; i < 110 && !bag; i++) {
    await sleep(1000);
    bag = await page.evaluate(() => !!document.querySelector('[data-testid="floating-cash"]'));
  }
  if (!bag)
    return check(
      `H4 ${w0}x${h0}: the floating cash bag showed up to be measured`,
      false,
      "it did not drift in within 110 s",
    );
  for (const [w, h] of [first, ...others]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 900 });
    await sleep(300);
    const r = await page.evaluate(() => {
      const bagEl = document.querySelector('[data-testid="floating-cash"]');
      if (!bagEl) return null;
      const b = bagEl.getBoundingClientRect();
      const hits = [...document.querySelectorAll("button, nav, [data-bottom-nav]")]
        .filter((e) => e !== bagEl && !bagEl.contains(e) && !e.contains(bagEl))
        .filter((e) => {
          const s = getComputedStyle(e);
          if (s.display === "none" || s.visibility === "hidden") return false;
          const r = e.getBoundingClientRect();
          return (
            r.width > 4 &&
            Math.min(r.right, b.right) - Math.max(r.left, b.left) > 3 &&
            Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 3
          );
        })
        .map((e) =>
          (e.getAttribute("data-nav") || e.getAttribute("data-testid") || e.tagName).slice(0, 30),
        );
      return { left: Math.round(b.left), top: Math.round(b.top), over: hits };
    });
    check(
      `H4 ${w}x${h}: the floating cash bag covers no button and no part of the rail`,
      r !== null && r.over.length === 0,
      r,
    );
  }
}
await bagAt([1397, 842], [[1024, 576]]);
await bagAt([390, 844], []);
check(
  "H5 no console errors",
  logs.filter((l) => /error/i.test(l.type ?? "") && !/favicon|net::ERR/i.test(JSON.stringify(l)))
    .length === 0,
);
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `${bad.length} FAILED` : "KITCHEN HUD: ALL PASS");
process.exit(bad.length ? 1 : 0);
