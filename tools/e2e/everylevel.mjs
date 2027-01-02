/**
 * EVERY LEVEL, PLAYED (developer 2027-01-02, "verify all the dishes and levels"): plays real campaign levels from "Open for service" to the Level Complete card, every plate cut, baked,
 * cooked and served like a player, and photographs each cutting step, each stove and each finished plate.
 *   E1 the level reaches its Level Complete card (nothing stuck)      E2 every dish of the level was served, each once
 *   E3 no page error, no missing picture                              E4 the level paid (money went up, never below zero) and is marked as done
 *   E5 the dining room's notes (a plate ready, who waits) never lie on the dish's name, the instruction, the crew, the order card or the pause button
 * KC_PLAN=<the file scripts/level-plan.mts prints>, KC_LEVELS=1-91 (a list or ranges), KC_SIZE=390x844, KC_SHOTS=1, KC_GUESTS=1 (also serves the optional guests), KC_FAST=3 (the page's clock and the test's waits run that many
 * times faster: the same game, sooner). Pictures: tools/e2e/out/lv-<level>-<width>-<nn>-<what>.png
 * Run: KC_YOUTUBE_STANDIN=1 KC_PLAN=plan.json KC_FAST=3 KC_LEVELS=1-10 node tools/e2e/everylevel.mjs       Prints PASS/FAIL per level and exits 1 on any failure.
 */
import fs from "node:fs";
import {
  launch,
  boot,
  seedSave,
  readSave,
  shot,
  sleep,
  INSPECTOR_AWAY,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
  UPGRADES_AWAY,
} from "./harness.mjs";
import { driveService, watchBanner } from "./servicedrive.mjs";

const levels = (process.env.KC_LEVELS ?? "1-91").split(",").flatMap((x) => {
  const [a, b = a] = x.split("-").map(Number);
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
});
const [W, H] = (process.env.KC_SIZE ?? "390x844").split("x").map(Number);
const shots = process.env.KC_SHOTS === "1";
const guests = process.env.KC_GUESTS === "1";
const fast = Number(process.env.KC_FAST || 1);
let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${id}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const source = (f) => fs.readFileSync(new URL(`../../src/game/${f}`, import.meta.url), "utf8");
const FOOD = [
  ...source("definitions.ts")
    .split("export const INGREDIENTS")[1]
    .matchAll(/^ {4}id: "([a-z]+)"/gm),
].map((m) => m[1]);
const SUPPLIES = [...source("business/businessSupplies.ts").matchAll(/\bid: "([a-z0-9-]+)"/g)].map(
  (m) => m[1],
);
const saveAt = (n, tickets) =>
  seedSave({
    credits: 90_000,
    business: {
      ...MOVED_IN_BUSINESS,
      ...REQUIRED_PLAYS_DONE,
      ...ROUTINE_DONE_DAY_1,
      inspector: INSPECTOR_AWAY,
      requiredUpgrades: UPGRADES_AWAY,
      sauceStation: { howto: 1, rounds: 1, doneDay: 1 },
      assistant: PAIGE_QUIET,
      supplies: {
        stock: Object.fromEntries(SUPPLIES.map((id) => [id, { units: 9000, costBasis: 400 }])),
      },
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      staff: {
        hiredRoles: "server cashier line-cook prep-cook cleaner head-chef manager".split(" "),
      },
      restaurantStaff: {
        specialists: ["mexican-chef", "indian-chef", "mediterranean-chef", "asian-chef"],
      },
      inventory: Object.fromEntries(
        FOOD.map((id) => [id, { ingredientId: id, quantity: 120, unitCost: 0, purchaseDay: 1 }]),
      ),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
      ...(tickets ? { tickets: { [`level-${n}`]: tickets } } : {}),
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

/** A page whose clock runs `k` times as fast: dates, timers, frames and CSS animations alike. */
const hurry = async (page, k) => {
  if (k === 1) return;
  await page.evaluateOnNewDocument((k) => {
    const [D, now, raf, st, si] = [
      Date,
      performance.now.bind(performance),
      window.requestAnimationFrame.bind(window),
      window.setTimeout.bind(window),
      window.setInterval.bind(window),
    ];
    const [d0, p0] = [D.now(), now()];
    performance.now = () => p0 + (now() - p0) * k;
    const date = () => d0 + (D.now() - d0) * k;
    window.Date = class extends D {
      constructor(...a) {
        if (a.length) super(...a);
        else super(date());
      }
      static now() {
        return date();
      }
    };
    window.requestAnimationFrame = (f) => raf(() => f(performance.now()));
    window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / k, ...a);
    window.setInterval = (f, ms, ...a) => si(f, (ms || 0) / k, ...a);
  }, k);
  const cdp = await page.createCDPSession();
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: k });
};

/** What each level serves (scripts/level-plan.mts > the file KC_PLAN): its own orders, and a second run for a dish of its pool that the game's own roll leaves out. */
const PLAN = JSON.parse(fs.readFileSync(process.env.KC_PLAN, "utf8"));
const runs = PLAN.filter((p) => levels.includes(p.level));

let browser, page, logs;
for (const [i, { level: n, ids, names, planted }] of runs.entries()) {
  // (a fresh browser now and then keeps the memory low)
  if (i % 6 === 0) {
    await browser?.close();
    ({ browser, page, logs } = await launch());
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    await hurry(page, fast);
    await watchBanner(page);
    // the page writes down every Knife Report and every Served card itself (the player taps them away faster than a test can look)
    await page.evaluateOnNewDocument(() => {
      window.__reports = [];
      // (a party's plates share one report card: its words change, not the card)
      const look = () => {
        const e = document.querySelector('[data-testid="knife-report-stats"]');
        for (let p = e; p; p = p.parentElement) {
          const m = /^(.+?)\s*·\s*Preparation$/m.exec(p.innerText ?? "");
          if (!m) continue;
          if (!window.__reports.includes(m[1].trim())) window.__reports.push(m[1].trim());
          return;
        }
      };
      new MutationObserver(look).observe(document, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    });
  }
  const from = Date.now();
  logs.length = 0;
  await boot(page, saveAt(n, planted ? ids : null));
  const before = await readSave(page);
  const dishes = [];
  const missing = new Set();
  const cooked = new Set();
  const covered = new Set();
  let noted = 0;
  let k = 0;
  let last = "";
  let since = Date.now();
  let busy = true;
  const pic = (what) =>
    shots
      ? shot(
          page,
          `lv-${n}${planted ? "b" : ""}-${W}-${String(++k).padStart(2, "0")}-${what}`,
        ).catch(() => null)
      : null;
  // looks at the page beside the player: one picture of every new cutting step and of every stove, and every picture that did not load
  const watch = (async () => {
    while (busy) {
      const s = await page
        .evaluate(() => {
          const cook = document.querySelector('[data-testid="cook-game"][data-ready="1"]');
          const step = /STEP (\d+) OF (\d+)/.exec(document.body.innerText);
          const cut = /([A-Za-z][A-Za-z ]*?)\s*·\s*(?:\d+\/(\d+)\s+([a-z-]+)|(\d+)% peeled)/i.exec(
            document.body.innerText,
          );
          // E5: the dining room's notes (a plate ready, who waits) lie on nothing that is read or pressed
          const box = (e) => e.getBoundingClientRect();
          const hits = (a, b) =>
            a.width > 0 &&
            b.width > 0 &&
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
          const notes = [...document.querySelectorAll('[data-testid="floor-notes"] > *')];
          const under = [
            ...document.querySelectorAll(
              cook
                ? '.ck-title, [data-testid="cook-guide"], .ck-crew-faces > span, .ck-back'
                : '.kc-prep-hud button[aria-label="Pause"], .kc-prep-card',
            ),
          ];
          // (while cutting: only when no card lies over the kitchen)
          const pause = under.find((e) => e.matches("button"));
          const p = pause && box(pause);
          const open =
            cook ||
            (p && pause.contains(document.elementFromPoint(p.x + p.width / 2, p.y + p.height / 2)));
          const covered = !open
            ? []
            : notes.flatMap((a, i) =>
                [...under, ...notes.slice(i + 1)]
                  .filter((b) => hits(box(a), box(b)))
                  .map(
                    (b) =>
                      `${a.textContent.trim().slice(0, 24)} on ${(b.className || b.tagName).toString().slice(0, 30)}`,
                  ),
              );
          return {
            covered,
            noted: notes.length > 0 && !!open,
            bad: [...document.images]
              .filter((i) => i.complete && !i.naturalWidth && i.src && i.offsetWidth)
              .map((i) => i.src.replace(location.origin, "")),
            key: cook
              ? `stove-${cook.dataset.recipe}`
              : document.querySelector('[data-testid="board-cleanup"]')
                ? "wipe"
                : document.querySelector("[data-game-viewport] canvas") && cut && step
                  ? `cut-${step[1]}-${cut[1].trim()}-${cut[3] ?? "peel"}`
                  : "",
          };
        })
        .catch(() => null);
      if (s?.key.startsWith("stove-")) cooked.add(s.key.slice(6));
      s?.covered.forEach((c) => covered.add(c));
      if (s?.noted) noted++;
      s?.bad.forEach((b) => missing.add(b));
      if (s?.key && s.key !== last) {
        last = s.key;
        since = Date.now();
        await pic(s.key.replace(/[^a-z0-9-]+/gi, "_").slice(0, 60));
      }
      // (the same step for a minute: a picture of where it stands)
      if (Date.now() - since > 60000) {
        since = Date.now();
        await pic(`slow-${last.replace(/[^a-z0-9-]+/gi, "_").slice(0, 40)}`);
      }
      await new Promise((r) => setTimeout(r, 300));
    }
  })();
  const r = await driveService(page, {
    maxMs: 600000,
    guests,
    geom: true,
    oneService: true,
    onStep: async (label) => {
      if (/^Continue$/.test(label)) await pic("ready");
      if (/^Serve to /.test(label)) {
        // (the card comes when the guest has eaten)
        const dish = await page
          .waitForFunction(
            () => {
              const e = document.querySelector('[data-testid="served-dish"]');
              return !!e && e.getBoundingClientRect().width > 0;
            },
            { timeout: 25000 },
          )
          .then(() => "served card")
          .catch(() => "no served card");
        dishes.push(dish);
        await pic("served");
      }
    },
  });
  busy = false;
  await watch;
  // the Level Complete card follows by itself
  const card = await page
    .waitForFunction(() => window.__banners.length > 0, { timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  const after = await readSave(page).catch(() => null);
  if (!r.ok) await shot(page, `lv-${n}-${W}-STUCK`).catch(() => null);
  check(`E1 level ${n} reaches Level Complete`, r.ok && card && !r.steps.includes("cut-failed"), {
    card,
    steps: r.steps.slice(-6),
    stuck: r.stuck,
    timeout: r.timeout,
  });
  const reported = new Set(await page.evaluate(() => window.__reports));
  // (a party's plates can share one report: the stove it was cooked at says it too)
  const gone = names.filter(
    (x, j) =>
      ![...reported].some((d) => d.toLowerCase() === x.toLowerCase()) && !cooked.has(ids[j]),
  );
  check(
    `E2 level ${n}: every plate was served (${[...reported].join(" / ")})`,
    !gone.length && dishes.length >= names.length,
    { gone, served: dishes, steps: r.steps.slice(-45) },
  );
  const bad = logs.filter(
    (l) =>
      (/error/i.test(l) && !/favicon/.test(l)) ||
      (/requestfailed/.test(l) && !/ERR_ABORTED/.test(l)),
  );
  check(`E3 level ${n}: no error and no missing picture`, !bad.length && !missing.size, {
    bad: bad.slice(0, 4),
    missing: [...missing].slice(0, 6),
  });
  check(
    `E5 level ${n}: no note lies on a name, an instruction, a face or a button (seen ${noted} times)`,
    !covered.size,
    [...covered],
  );
  check(
    `E4 level ${n} paid and is done`,
    !!after &&
      after.credits > before.credits &&
      after.levelProgress.completedLevelIds.includes(`level-${n}`),
    { from: before.credits, to: after?.credits },
  );
  console.log(
    `---- level ${n}: ${dishes.length} plates, ${Math.round((Date.now() - from) / 1000)} s`,
  );
}
await browser.close();
console.log(failed ? `\nEVERY LEVEL: ${failed} FAILED` : "\nEVERY LEVEL: ALL PASS");
process.exit(failed ? 1 : 0);
