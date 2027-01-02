/**
 * THE PLAYER'S HAND (2026-12-30): at the stove and the oven nothing is a button any more, so a test has to do what a player does: drag, pour, shake, stir, flip, tip,
 * mash, spread, slide in and pull out, with the real pointer. `cookHand` makes the one move the stove's instruction asks for; `ovenHand` the one the oven asks for.
 * RULE CHANGE (developer 2026-12-31): the full plate is finished with one button, and everything that is dragged also goes with two taps, the thing and then where it belongs (`cookTwoTaps`).
 * (solver.mjs plays whole levels with key presses instead, the other way the game answers to: faster, and it keeps that way tested.)
 */
import { sleep } from "./harness.mjs";

const middle = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const rectOf = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  }, sel);

/** Where the finger is: with the mouse, or with a real touch (`page.kcTouch = true`). */
const finger = (page) => {
  let held = null;
  return {
    async down({ x, y }) {
      if (page.kcTouch) held = await page.touchscreen.touchStart(x, y);
      else {
        await page.mouse.move(x, y);
        await page.mouse.down();
      }
    },
    async to({ x, y }) {
      if (page.kcTouch) await (held?.move ? held.move(x, y) : page.touchscreen.touchMove(x, y));
      else await page.mouse.move(x, y);
    },
    async up() {
      if (page.kcTouch) await (held?.end ? held.end() : page.touchscreen.touchEnd());
      else await page.mouse.up();
    },
  };
};
/** The promo films play the game many times slower (tools/e2e/promo): there a hand waits as much longer. 1 in every test. */
const SLOW = Number(process.env.KC_HAND_SLOW || 1);
const glide = async (f, a, b, n = 8) => {
  for (let i = 1; i <= n; i++) {
    await f.to({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n });
    await sleep(12 * SLOW);
  }
};
/** Round and round `at` until `done` says so. */
const rub = async (f, at, rx, ry, done, ms = 5000) => {
  const end = Date.now() + ms * SLOW;
  for (let i = 0; Date.now() < end; i++) {
    const a = i * 0.7;
    await f.to({ x: at.x + Math.cos(a) * rx, y: at.y + Math.sin(a) * ry });
    await sleep(14 * SLOW);
    if (i % 5 === 4 && (await done())) return true;
  }
  return false;
};

/** Where the food under the flame is palest, on the page. */
const palest = (page) =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="cook-game"]');
    const a = g.getBoundingClientRect();
    const [x, y] = (g.dataset.pale ?? "").split(",").map(Number);
    return Number.isFinite(y) ? { x: a.left + x, y: a.top + y } : null;
  });

/** The work at another station (StationGame.tsx, 2027-01-01): what its `data-how` asks for, with the whole hand, or with taps only. Null when it is not that kind of moment. */
async function stationHand(page, taps = false) {
  const d = await page.evaluate(() => {
    const g = document.querySelector('[data-testid="cook-game"]');
    if (!g?.dataset.station || g.dataset.target !== "ware") return null;
    const r = document.querySelector('[data-testid="cook-ware-station"]').getBoundingClientRect();
    const a = document.querySelector('[data-testid="cook-game"]').getBoundingClientRect();
    return {
      how: g.dataset.how,
      r: { x: r.left, y: r.top, w: r.width, h: r.height },
      w: a.width,
      step: document.querySelector('[data-testid="cook-guide"]').dataset.step,
    };
  });
  if (!d) return null;
  const f = finger(page);
  const at = middle(d.r);
  const done = () =>
    page.$eval(
      '[data-testid="cook-game"]',
      (g, was) =>
        g.dataset.target !== "ware" ||
        document.querySelector('[data-testid="cook-guide"]').dataset.step !== was,
      d.step,
    );
  const end = Date.now() + 9000 * SLOW;
  if (taps) {
    for (let i = 0; Date.now() < end && !(await done()); i++) {
      const flame = d.how === "flame";
      // (a player holds the flame where the food is still pale)
      const p = (flame && (await palest(page))) || at;
      await f.down(p);
      await f.up();
      await sleep(flame ? 680 : 90);
    }
    return d.how;
  }
  await f.down(at);
  if (d.how === "hold") while (Date.now() < end && !(await done())) await sleep(60);
  else if (d.how === "rub" || d.how === "pound")
    await rub(f, at, d.r.w * 0.24, d.r.h * 0.16, done, 9000);
  else if (d.how === "flame") {
    // (2027-01-01: it swept the whole board, beside the food as often as over it; a player moves to what is still pale)
    let p = at;
    let to = null;
    for (let i = 0; Date.now() < end && !(await done()); i++) {
      if (!to || Math.hypot(to.x - p.x, to.y - p.y) < 4) to = (await palest(page)) ?? at;
      const far = Math.hypot(to.x - p.x, to.y - p.y);
      const by = Math.min(1, 14 / Math.max(far, 1));
      p = { x: p.x + (to.x - p.x) * by, y: p.y + (to.y - p.y) * by };
      await f.to(p);
      await sleep(16 * SLOW);
    }
  } else {
    const [dx, dy] = d.how === "toss" ? [56, 0] : d.how === "pull" ? [0, 60] : [0, -60];
    await glide(f, at, { x: at.x + dx, y: at.y + dy }, 6);
  }
  await f.up();
  return d.how;
}

/** One move at the stove. Returns what it did, null while there is nothing to do but watch, "served" at the end. */
export async function cookHand(page) {
  const worked = await stationHand(page);
  if (worked) return worked;
  const d = await page.evaluate(() => {
    const g = document.querySelector('[data-testid="cook-game"]');
    if (!g || g.dataset.served === "1") return "served";
    if (g.dataset.ready !== "1") return null;
    const { target, targetId, tip } = g.dataset;
    const el =
      target === "step"
        ? document.querySelector(".ck-now")
        : target === "finish"
          ? document.querySelector(".ck-touch-now")
          : target === "item"
            ? document.querySelector(`[data-testid="cook-item-${targetId}"]`)
            : target === "ware" || (target === "plate" && tip)
              ? document.querySelector(`[data-testid="cook-ware-${targetId ?? tip}"]`)
              : target === "bell"
                ? document.querySelector('[data-testid="cook-bell"]')
                : null;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      target,
      ware: targetId,
      id: el.dataset.testid,
      hand: el.dataset.hand,
      label: el.getAttribute("aria-label") ?? "",
      r: { x: r.left, y: r.top, w: r.width, h: r.height },
    };
  });
  if (!d || d === "served") return d;
  const f = finger(page);
  const from = middle(d.r);
  if (d.target === "bell" || d.target === "finish") {
    await f.down(from);
    await f.up();
    return d.id;
  }
  const plate = middle(await rectOf(page, '[data-testid="cook-plate"]'));
  await f.down(from);
  const gone = async () => !(await page.$('[data-testid="cook-held"]'));
  if (d.target === "step") {
    await page.waitForSelector(".ck-aim", { timeout: 1000 * SLOW }).catch(() => null);
    const aim = await rectOf(page, ".ck-aim");
    if (!aim) {
      await f.up();
      return `${d.id} (no aim)`;
    }
    const to = middle(aim);
    await glide(f, from, to);
    if (d.hand === "pour")
      await page
        .waitForFunction(() => !document.querySelector('[data-testid="cook-held"]'), {
          timeout: 3000 * SLOW,
        })
        .catch(() => null);
    else if (d.hand !== "drop") await rub(f, to, aim.w * 0.2, aim.h * 0.18, gone);
  } else if (d.target === "ware") {
    const tossed = async () =>
      (await page.$eval('[data-testid="cook-game"]', (e) => e.dataset.target)) !== "ware";
    await rub(f, from, d.r.w * 0.16, d.r.h * 0.12, tossed, 2500);
  } else if (d.target === "plate") await glide(f, from, plate, 10);
  else if (/^(Take off)/.test(d.label)) await glide(f, from, plate, 10);
  else await glide(f, from, { x: from.x + 4, y: from.y - 78 }, 6);
  await f.up();
  return d.id;
}

/** The same move with taps only: food, a bottle or a full pan is picked up by one tap and put down by the next; everything else is one tap. */
export async function cookTwoTaps(page) {
  const worked = await stationHand(page, true);
  if (worked) return worked;
  const d = await page.evaluate(() => {
    const g = document.querySelector('[data-testid="cook-game"]');
    if (!g || g.dataset.served === "1") return "served";
    if (g.dataset.ready !== "1") return null;
    const { target, targetId, tip } = g.dataset;
    const el =
      target === "step"
        ? document.querySelector(".ck-now")
        : target === "finish"
          ? document.querySelector(".ck-touch-now")
          : target === "bell"
            ? document.querySelector('[data-testid="cook-bell"]')
            : target === "item"
              ? document.querySelector(`[data-testid="cook-item-${targetId}"]`)
              : target === "ware" || target === "plate"
                ? document.querySelector(`[data-testid="cook-ware-${targetId ?? tip}"]`)
                : null;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      target,
      id: el.dataset.testid,
      r: { x: r.left, y: r.top, w: r.width, h: r.height },
    };
  });
  if (!d || d === "served") return d;
  const f = finger(page);
  const tap = async (at) => {
    await f.down(at);
    await f.up();
  };
  await tap(middle(d.r));
  if (d.target !== "step" && d.target !== "plate") return d.id;
  await page.waitForSelector('[data-testid="cook-put"]', { timeout: 1200 }).catch(() => null);
  const put = await rectOf(page, '[data-testid="cook-put"]');
  if (!put) return `${d.id} (nowhere to put it)`;
  await tap(middle(put));
  return d.id;
}

/** One move at the oven or its counter: what `data-grip` says can be taken hold of. Returns its name, or null when there is nothing to do. `golden: true`: pulls the tray only then. */
export async function ovenHand(page, { golden = true } = {}) {
  const d = await page.evaluate(() => {
    const o = document.querySelector('[data-testid="oven-step"]');
    const g = o?.querySelector(".ov-grip");
    if (!g) return null;
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    const crock = o.querySelector('[data-testid="oven-crock"]');
    return {
      grip: o.dataset.grip,
      state: o.dataset.state,
      zone: o.dataset.zone,
      from: box(g),
      crock: crock && box(crock),
      slices: [...o.querySelectorAll('[data-testid="oven-slice"]')]
        .filter((s) => s.dataset.done !== "1")
        .map(box),
    };
  });
  if (!d || d.grip === "none") return null;
  if (d.grip === "pull" && golden && d.zone === "pale") return null;
  const f = finger(page);
  const from = middle(d.from);
  const still = async () =>
    (await page.$eval('[data-testid="oven-step"]', (e) => e.dataset.grip).catch(() => "")) !==
    d.grip;
  await f.down(from);
  if (d.grip === "garlic") await glide(f, from, middle(d.crock));
  else if (d.grip === "mash") await rub(f, from, d.crock.w * 0.2, d.crock.w * 0.14, still);
  else if (d.grip === "spread") {
    let at = from;
    for (const s of d.slices)
      for (const v of [0.22, 0.5, 0.78]) {
        const a = { x: s.x + s.w * (v === 0.5 ? 0.9 : 0.1), y: s.y + s.h * v };
        const b = { x: s.x + s.w * (v === 0.5 ? 0.1 : 0.9), y: s.y + s.h * v };
        await glide(f, at, a, 3);
        await glide(f, a, b, 9);
        at = b;
      }
  } else if (d.grip === "oil") {
    let at = from;
    for (const s of d.slices) {
      await glide(f, at, middle(s), 6);
      at = middle(s);
      await sleep(520);
    }
  } else if (d.grip === "cheddar") await glide(f, from, middle(d.slices[0]));
  else if (d.grip === "tray") await glide(f, from, { x: from.x, y: from.y - 400 }, 14);
  else await glide(f, from, { x: from.x, y: from.y + 90 }, 5);
  await f.up();
  return d.grip;
}
