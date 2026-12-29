/**
 * OIL, BUTTER AND WATER ON THE STOVE (bug document 2026-12-29, issue 4: "the oil is not proper inside the pot").
 *
 *  L1 a spoon of oil lies in the DEPTH of the pan: the wall over the painted bottom stays bare, and the oil goes on down to the front rim
 *  L2 it is one pool, not streaks: every row of it is oil from its far edge to the rim
 *     (RULE CHANGE, developer 2026-12-29, "not in the depth of the pot ... just floating around": until then L2 asked for no edge at all, which left loose streaks on the back wall)
 *  L2b it is clear: the pan still shows through it
 *  L3 it shimmers when hot
 *  L4 a pot of frying oil or water fills the pot from wall to wall
 *  L5 no errors
 * Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/stoveoil.mjs   (KC_SIZE=390x844; KC_DISHES=wok,pan,fry,water)   -> tools/e2e/out/oil-*.png
 */
import {
  launch,
  plant,
  seedSave,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
} from "./harness.mjs";

const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
// (?cook=N: COOK_PREVIEW in cookRecipes.ts)
// (curry and tomato: oil goes into the empty pot first, then the food, then the sauce)
const DISHES = { wok: 13, pan: 8, fry: 9, water: 5, salmon: 14, tomato: 6 };
const kitchen = process.env.KC_KITCHEN || "1";
const asked = (process.env.KC_DISHES || "wok,pan,fry,water").split(",");
const [w, h] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(detail)}`}`);
  if (!ok) failed++;
};
const save = seedSave({
  credits: 50_000,
  business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
  levelProgress: {
    currentLevelId: "level-20",
    highestUnlockedLevelId: "level-20",
    completedLevelIds: Array.from({ length: 19 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
await page.setViewport({ width: w, height: h, deviceScaleFactor: Number(process.env.KC_DPR || 1) });

/** Keeps the pan's pixels in the page under a name. */
const keep = (ware, name) =>
  page.evaluate(
    (id, as) => {
      const canvas = document.querySelector('[data-testid="cook-game"] canvas:not(.ck-room)');
      const b = document.querySelector(`[data-testid="cook-ware-${id}"]`).getBoundingClientRect();
      const c = canvas.getBoundingClientRect();
      const k = canvas.width / c.width;
      (window.__pan ??= {})[as] = canvas
        .getContext("2d")
        .getImageData(
          Math.round((b.x - c.x) * k),
          Math.round((b.y - c.y) * k),
          Math.round(b.width * k),
          Math.round(b.height * k),
        );
      return [canvas.width, canvas.height, c.width, b.x, b.y, b.width, b.height];
    },
    ware,
    name,
  );
/** Two of them compared: the mean change in the middle, the sharpest step along the most changed row, the widest changed row, the share of pixels that changed. */
const INSIDE = {
  // (left, right, top, bottom, as shares of the picture: only the inside of the pan, never its handle or the flame under it)
  // (moved down with the oil, 2026-12-29)
  wok: [0.25, 0.75, 0.46, 0.68],
  pan: [0.12, 0.6, 0.46, 0.76],
  pot: [0.12, 0.88, 0.1, 0.5],
};
const compare = (one, two, ware) =>
  page.evaluate(
    (a, b, [x0, x1, y0, y1]) => {
      const [p, q] = [window.__pan[a], window.__pan[b]];
      const gap = (x, y) => {
        const i = (y * p.width + x) * 4;
        return [0, 1, 2].reduce((n, k) => n + Math.abs(p.data[i + k] - q.data[i + k]), 0);
      };
      let [best, line, wide, n] = [0, [], 0, 0];
      const steps = [];
      // (inside the pan only: under it burns the flame)
      for (let y = Math.round(p.height * y0); y < p.height * y1; y++) {
        const row = Array.from({ length: Math.round(p.width * (x1 - x0)) }, (_, x) =>
          gap(x + Math.round(p.width * x0), y),
        );
        const sum = row.reduce((s, v) => s + v, 0);
        const changed = row.filter((v) => v > 24).length;
        n += changed;
        wide = Math.max(wide, changed / row.length);
        if (sum > best) [best, line] = [sum, row];
        steps.push(Math.max(...row.slice(3).map((v, i) => Math.abs(v - row[i]))));
      }
      const light = [];
      for (
        let y = Math.round(p.height * (y0 * 0.6 + y1 * 0.4));
        y < p.height * (y0 * 0.4 + y1 * 0.6);
        y++
      )
        for (
          let x = Math.round(p.width * (x0 * 0.6 + x1 * 0.4));
          x < p.width * (x0 * 0.4 + x1 * 0.6);
          x++
        ) {
          const i = (y * p.width + x) * 4;
          light.push((p.data[i] + p.data[i + 1] + p.data[i + 2]) / 3);
        }
      const mid = line.slice(Math.round(line.length * 0.4), Math.round(line.length * 0.6));
      return {
        // (the darkest tenth of its middle: where only the pan is seen)
        light: Math.round(light.sort((s, v) => s - v)[Math.floor(light.length / 10)]),
        mean: Math.round(mid.reduce((s, v) => s + v, 0) / mid.length),
        // (an edge is there in every row; a bright bubble is not)
        jump: steps.sort((s, v) => s - v)[Math.floor(steps.length / 2)],
        wide,
        share: n / (p.width * p.height * (x1 - x0) * (y1 - y0)),
      };
    },
    one,
    two,
    INSIDE[ware],
  );
/** The highest place oil may reach (the far edge of the painted bottom; in the bowl of a wok a third down) and where the front rim is, as shares of the picture's height. */
const DEEP = { wok: [0.4, 0.67], pan: [0.42, 0.79], pot: [0.33, 0.55] };
/** The middle columns of the pan, row by row: where the oil begins and ends, how many of the rows between are oil, how strong it is, and how much brighter it makes the darkest part. */
const depth = (one, two, ware) =>
  page.evaluate(
    (a, b, mid, end) => {
      const [p, q] = [window.__pan[a], window.__pan[b]];
      const rows = [];
      const dark = [[], []];
      for (let y = 0; y < Math.round(p.height * end); y++) {
        let sum = 0;
        let n = 0;
        const line = [[], []];
        for (let x = Math.round(p.width * (mid - 0.1)); x < p.width * (mid + 0.1); x++) {
          const i = (y * p.width + x) * 4;
          sum += [0, 1, 2].reduce((s, k) => s + Math.abs(p.data[i + k] - q.data[i + k]), 0);
          n++;
          [p, q].forEach((d, k) => line[k].push((d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3));
        }
        rows.push(sum / n);
        if (sum / n > 30) line.forEach((l, k) => dark[k].push(...l));
      }
      const oil = rows.map((v) => v > 30);
      const from = oil.indexOf(true);
      const to = oil.lastIndexOf(true);
      const tenth = (l) => l.sort((s, v) => s - v)[Math.floor(l.length / 10)] ?? 0;
      const inside = rows.slice(from, to + 1);
      return {
        from: from / p.height,
        to: to / p.height,
        filled: inside.filter((v) => v > 30).length / inside.length,
        mean: Math.round(inside.reduce((s, v) => s + v, 0) / inside.length),
        lift: Math.round(tenth(dark[0]) - tenth(dark[1])),
      };
    },
    one,
    two,
    ware === "pan" ? 0.36 : 0.5,
    { wok: 0.7, pan: 0.82, pot: 0.575 }[ware],
  );

let planted = false;
for (const name of asked) {
  const url = `${base}?cook=${DISHES[name]}&kitchen=${kitchen}`;
  if (planted) await page.goto(url, { waitUntil: "domcontentloaded" });
  else await plant(page, save, url);
  planted = true;
  await page.waitForSelector('[data-testid="cook-game"][data-ready="1"]', { timeout: 30000 });
  await sleep(400);
  const state = () =>
    page.evaluate(() => {
      const d = document.querySelector('[data-testid="cook-game"]').dataset;
      const id =
        d.target === "step"
          ? document.querySelector(".ck-tray.ck-now")?.dataset.testid
          : d.target === "item"
            ? `cook-item-${d.targetId}`
            : d.target === "ware"
              ? `cook-ware-${d.targetId}`
              : "";
      const bottle = document.querySelector(".ck-tray.ck-now .ck-basic")?.src ?? "";
      return {
        id,
        target: d.target,
        what: /basic-(\w+)/.exec(bottle)?.[1] ?? d.targetId ?? "",
        hot: Number(d.hot),
      };
    });
  const press = (id) =>
    page.evaluate((t) => {
      document
        .querySelector(`[data-testid="${t}"]`)
        ?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    }, id);
  const ware = await page.evaluate(
    () =>
      [...document.querySelectorAll('[data-testid^="cook-ware-"]')]
        .map((e) => e.dataset.testid.replace("cook-ware-", ""))
        .find((x) => x !== "oven") ?? "",
  );
  await sleep(700);
  const size = await keep(ware, "empty");
  if (!(size[5] > 40)) console.log("size", JSON.stringify(size));
  await shot(page, `oil-${name}-${w}${kitchen === "1" ? "" : `-k${kitchen}`}-0-empty`);
  let cold = false;
  let hot = false;
  const seen = [];
  const until = Date.now() + 17000;
  while (Date.now() < until) {
    const s = await state();
    if (seen.at(-1) !== `${s.target}:${s.what}`) seen.push(`${s.target}:${s.what}`);
    if (s.hot > 0 && cold) {
      await sleep(1100);
      await shot(page, `oil-${name}-${w}${kitchen === "1" ? "" : `-k${kitchen}`}-4-food`);
      break;
    }
    if (!cold && /^(oil|water)$/.test(s.what)) {
      await press(s.id);
      await sleep(420);
      await shot(page, `oil-${name}-${w}${kitchen === "1" ? "" : `-k${kitchen}`}-1-pour`);
      await sleep(1900);
      await keep(ware, "cold");
      cold = true;
      await shot(page, `oil-${name}-${w}${kitchen === "1" ? "" : `-k${kitchen}`}-2-in`);
      continue;
    }
    if (cold && !hot && s.target === "step" && !/^(salt|sugar)$/.test(s.what)) {
      await keep(ware, "hot");
      await sleep(420);
      await keep(ware, "later");
      hot = true;
      await shot(page, `oil-${name}-${w}${kitchen === "1" ? "" : `-k${kitchen}`}-3-hot`);
    }
    if (s.id) await press(s.id);
    await sleep(160);
  }
  check(`L0 ${name}: poured into the ${ware} and heated`, cold, { seen });
  if (!cold) continue;
  const c = await compare("cold", "empty", ware);
  const bare = await compare("empty", "cold", ware);
  // how much brighter the oil makes the darkest part of the pan (the old oil, on the developer's screenshot: 95 over a bare 42)
  c.lift = c.light - bare.light;
  if (/fry|water/.test(name))
    check(`L4 ${name}: it fills the pot from wall to wall`, c.wide > 0.8, c);
  else {
    const d = await depth("cold", "empty", ware);
    const [far, rim] = DEEP[ware];
    check(`L1 ${name}: it lies in the depth of the ${ware}`, d.from >= far && d.to >= rim, d);
    check(`L2 ${name}: one pool, no streaks`, d.filled > 0.97 && d.mean > 60, d);
    check(`L2b ${name}: clear: the ${ware} shows through it`, d.lift < 90, d);
  }
  if (hot) {
    const m = await compare("hot", "later", ware);
    check(`L3 ${name}: it moves once it is hot`, m.share > 0.004, m);
  }
  console.log(name, JSON.stringify(c));
}
const bad = logs.filter((l) => /error/i.test(l) && !/favicon/i.test(l));
check("L5 no errors", bad.length === 0, bad.slice(0, 3));
await browser.close();
console.log(failed ? `FAILED ${failed}` : "ALL PASS");
process.exit(failed ? 1 : 0);
