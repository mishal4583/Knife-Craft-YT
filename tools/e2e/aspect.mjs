// EVERY ASPECT RATIO YOUTUBE NAMES (9:32 to 32:9; Playables Design 1: "playable in all aspect ratios and adjust automatically", developer 2026-12-04).
// Restaurant build, real browser. At each window shape the Kitchen, Market, Restaurant map and Business are opened and EVERY visible button is measured:
//   A1 none is clipped by a container that hides its overflow, and none sits outside the window
//   A2 none overlaps another button
//   A3 every button is at least 40 px on its shorter side
//   A4 no sideways scroll, no console errors, no page errors
// A SCROLLING screen (the Market list) is judged the way a player meets it (RULE FOR THIS TEST, 2026-12-11: the old version measured only the top of the page, so every
// card at the fold counted as clipped, and the 7 Shop failures it reported were that, not a layout fault). The page is scrolled in steps; a control that is only PART visible
// at the edge of the scroll area or under the bottom bar, while the page can still scroll that way, is "in transit" and is not judged at that stop (it is judged at the stop
// where it is whole); the floating "More" cue is exempt while it shows. Nothing else is exempt. Then the END of the page is judged strictly (A6): the last controls must clear
// the bottom bar and the "Top" cue, which is what the page's bottom padding is for. Horizontal clipping and sideways scroll are judged at every stop, as before.
// Run from the repo root on the normal build:  KC_YOUTUBE_STANDIN=1 node tools/e2e/aspect.mjs   Screenshots: out/aspect-<screen>-<w>x<h>.png
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const SIZES = [
  [270, 960], // 9:32 on a small phone (narrower than the smallest layout)
  [360, 1280], // 9:32
  [360, 840], // 9:21
  [360, 640], // 9:16
  [540, 960], // 9:16
  [768, 1024], // 3:4
  [800, 800], // 1:1
  [1024, 768], // 4:3
  [1280, 720], // 16:9
  [1680, 720], // 21:9
  [1920, 540], // 32:9
  [2560, 720], // 32:9, a big one
];
const SCREENS = ["kitchen", "shop", "restaurant-map", "business"];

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
  // the screen's own scroll area (the tallest vertical one outside the bottom bar), the way ScrollCue finds it
  const bar = document.querySelector('[data-nav="kitchen"]')?.closest("nav") ?? null;
  const scroller =
    [...document.querySelectorAll(".overflow-y-auto, .overflow-auto")]
      .filter((x) => !x.closest("nav") && x.scrollHeight - x.clientHeight > 24)
      .sort((x, y) => y.clientHeight - x.clientHeight)[0] ?? null;
  const sr = scroller?.getBoundingClientRect() ?? null;
  const canDown =
    !!scroller && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2;
  const canUp = !!scroller && scroller.scrollTop > 2;
  const limit = sr
    ? Math.min(sr.bottom, bar ? bar.getBoundingClientRect().top : Infinity)
    : Infinity;
  const transit = (e, r) =>
    !!scroller &&
    scroller.contains(e) &&
    ((canDown && r.bottom > limit + 1) || (canUp && sr && r.top < sr.top - 1));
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
    const moving = transit(e, r);
    // outside the window
    const out = moving
      ? Math.max(0, -r.left, r.right - vw)
      : Math.max(0, -r.left, -r.top, r.right - vw, r.bottom - vh);
    if (out > 1.5) outside.push({ el: label(e), px: Math.round(out) });
    // clipped by an ancestor that hides or scrolls its overflow
    let worst = 0;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX === "visible" && s.overflowY === "visible") continue;
      const pr = p.getBoundingClientRect();
      const cut = Math.max(
        s.overflowX !== "visible" ? Math.max(0, r.right - pr.right, pr.left - r.left) : 0,
        s.overflowY !== "visible" && !moving
          ? Math.max(0, r.bottom - pr.bottom, pr.top - r.top)
          : 0,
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
      if (transit(a, rects.get(a)) || transit(b, rects.get(b))) continue;
      const cue = [a, b].find((x) => x.getAttribute("data-testid") === "scroll-cue");
      if (cue && cue.getAttribute("data-scroll-cue") === "more") continue; // floats over a list that still scrolls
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
    scroll: scroller
      ? {
          top: Math.round(scroller.scrollTop),
          max: Math.round(scroller.scrollHeight - scroller.clientHeight),
          h: scroller.clientHeight,
        }
      : null,
  };
}

/** Moves the screen's own scroll area (same finder as measure) to `y` px, or to its end for "end"; returns how far it can go. */
const scrollScreen = (y) =>
  page.evaluate((to) => {
    const sc = [...document.querySelectorAll(".overflow-y-auto, .overflow-auto")]
      .filter((x) => !x.closest("nav") && x.scrollHeight - x.clientHeight > 24)
      .sort((a, b) => b.clientHeight - a.clientHeight)[0];
    if (!sc) return null;
    sc.scrollTop = to === "end" ? sc.scrollHeight : to;
    return { max: sc.scrollHeight - sc.clientHeight, h: sc.clientHeight };
  }, y);

/** Joins what several scroll stops found into one result, each fault tagged with where the page was. */
function mergeStops(stops) {
  const out = {
    clipped: [],
    outside: [],
    small: [],
    overlaps: [],
    sideways: false,
    controls: 0,
    stops: stops.length,
  };
  for (const { at, m } of stops) {
    for (const k of ["clipped", "outside", "small", "overlaps"])
      for (const f of m[k])
        if (!out[k].some((g) => JSON.stringify(g) === JSON.stringify(f))) out[k].push({ ...f, at });
    out.sideways ||= m.sideways;
    out.controls = Math.max(out.controls, m.controls);
  }
  return out;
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
const report = [];
let first = true;
try {
  for (const [w, h] of SIZES) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 900 });
    if (first) {
      await boot(page, saveAt(12));
      await sleep(1800);
      first = false;
    } else {
      await page.evaluate(() => window.dispatchEvent(new Event("resize")));
      await sleep(600);
    }
    await clearCards();
    for (const s of SCREENS) {
      if (s !== "kitchen") {
        await page.evaluate((id) => document.querySelector(`[data-nav="${id}"]`)?.click(), s);
        await sleep(1300);
        await clearCards();
      } else {
        await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
        await sleep(900);
      }
      await scrollScreen(0);
      await sleep(250);
      const first = await page.evaluate(measure);
      await shot(page, `aspect-${s}-${w}x${h}`);
      const stops = [{ at: 0, m: first }];
      let m = first;
      let end = null;
      if (first.scroll) {
        // down the page in steps of 60 % of the window, then the very end (judged strictly below)
        const step = Math.max(120, Math.round(first.scroll.h * 0.6));
        for (let y = step; y < first.scroll.max; y += step) {
          await scrollScreen(y);
          await sleep(250);
          stops.push({ at: y, m: await page.evaluate(measure) });
        }
        await scrollScreen("end");
        await sleep(500);
        end = await page.evaluate(measure);
        stops.push({ at: "end", m: end });
        await shot(page, `aspect-${s}-${w}x${h}-end`);
        await scrollScreen(0);
        m = mergeStops(stops);
      }
      report.push([s, w, h, m, end]);
    }
  }
  for (const [s, w, h, m, end] of report) {
    const tag = `${s} ${w}x${h}`;
    check(
      `A1 ${tag}: nothing clipped or outside`,
      m.clipped.length === 0 && m.outside.length === 0,
      { clipped: m.clipped.slice(0, 3), outside: m.outside.slice(0, 3) },
    );
    check(`A2 ${tag}: no overlapping buttons`, m.overlaps.length === 0, m.overlaps.slice(0, 3));
    check(`A3 ${tag}: buttons >= 40 px`, m.small.length === 0, m.small.slice(0, 3));
    check(`A4 ${tag}: no sideways scroll`, !m.sideways);
    if (end) {
      // A6: at the end of a scrolling page nothing is in transit: the last controls are whole and clear the bottom bar and the "Top" cue
      check(
        `A6 ${tag}: the end of the page clears the bottom bar (${m.stops} scroll stops judged)`,
        end.clipped.length === 0 && end.outside.length === 0 && end.overlaps.length === 0,
        {
          clipped: end.clipped.slice(0, 3),
          outside: end.outside.slice(0, 3),
          overlaps: end.overlaps.slice(0, 3),
        },
      );
    }
  }
  const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/favicon/i.test(l));
  check("A5 no console errors and no page errors", errors.length === 0, errors.slice(0, 4));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? "\nASPECT E2E: ALL PASS" : `\nASPECT E2E: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
