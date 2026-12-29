// How smoothly the wiping screen runs in a real browser (developer 2026-12-29, bug list 2, 3: "frame drop while wiping the dirt and the sponge is only moving slow ...
// Mozilla browser"). A headless Firefox (or, with KC_BROWSER=chrome, Chrome) with a throwaway profile. The hand moves the sponge over the dirt for 4 seconds, several
// pointer moves a frame as a quick mouse sends them, and the frames are timed in the page.
//   W1 the frames stay even: 95 % of them under 34 ms, none over 120 ms
//   W2 the sponge is under the finger in every frame (no more than one frame behind)
//   W3 the dirt under the sponge goes
// FIREFOX_PATH, KC_URL, KC_SIZE=1536x730. Skipped (exit 0, says so) where Firefox is not installed.
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import { GAME_URL, MOVED_IN_BUSINESS, OUT, boot, launch, seedSave, sleep } from "./harness.mjs";

const CHROME = process.env.KC_BROWSER === "chrome";
const FIREFOX = process.env.FIREFOX_PATH || "C:/Program Files/Mozilla Firefox/firefox.exe";
if (!CHROME && !fs.existsSync(FIREFOX)) {
  console.log("SKIPPED: Firefox is not installed (FIREFOX_PATH)");
  process.exit(0);
}
const [width, height] = (process.env.KC_SIZE || "1536x730").split("x").map(Number);
let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const AREA = {
  grease: "kitchen",
  "wipe-boards": "kitchen",
  "restroom-disinfect": "restroom",
  tables: "dining",
  floor: "dining",
};
const SUPPLIES = [
  "bin-liners",
  "brooms",
  "disinfectant",
  "floor-cleaner",
  "hand-soap",
  "mop-bucket",
  "paper-towels",
  "sponges-cloths",
  "toilet-brushes",
  "toilet-paper",
];
const N = 25;
const saveWith = (tasks, settings = {}, cleaned = 0) =>
  seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      supplies: {
        stock: {
          ...MOVED_IN_BUSINESS.supplies.stock,
          ...Object.fromEntries(SUPPLIES.map((id) => [id, { units: 40, costBasis: 40 }])),
        },
      },
      cleanliness: {
        tasks: tasks.map((kind) => ({ kind, count: 1, since: N - 1 })),
        open: {},
        counters: { sink: 0, paper: 0 },
        cleanerAreas: [],
        introSeen: true,
        cupboardAt: 21,
        lastStart: null,
        cleaned,
        byCleaner: 0,
      },
    },
    credits: 500000,
    levelProgress: {
      currentLevelId: `level-${N}`,
      highestUnlockedLevelId: `level-${N}`,
      completedLevelIds: Array.from({ length: N - 1 }, (_, i) => `level-${i + 1}`),
    },
    story: { introDone: true, milestoneMask: 4095, finaleSeen: false },
    ...(Object.keys(settings).length
      ? { settings: { sound: false, music: false, reducedMotion: false, ...settings } }
      : {}),
  });

async function openTask(task) {
  await page.evaluate(() => document.querySelector('[data-nav="restaurant-map"]')?.click());
  await page.waitForSelector(".map-hotspot-zone", { timeout: 15000 }).catch(() => null);
  await sleep(600);
  await page.evaluate(() =>
    [...document.querySelectorAll(".map-hotspot-zone")]
      .find((e) => /Manager \/ Office/.test(e.getAttribute("aria-label") ?? ""))
      ?.click(),
  );
  await sleep(800);
  await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(700);
  await page.evaluate(() => document.querySelector('[data-testid="minigames-shortcut"]')?.click());
  await sleep(500);
  await page.evaluate(() =>
    document.querySelector('[data-testid="minigames-tab-cleaning"]')?.click(),
  );
  await new Promise((r) => setTimeout(r, 300));
  await page.evaluate(() => document.querySelector('[data-testid="minigame-cleaning"]')?.click());
  await sleep(900);
  await page.evaluate(
    (a, t) => {
      const card = document.querySelector(`[data-testid="area-${a}"]`);
      if (!card?.querySelector(`[data-task="${t}"]`)) card?.querySelector("button")?.click();
    },
    AREA[task],
    task,
  );
  await sleep(500);
  await page.evaluate((t) => {
    [...(document.querySelector(`[data-task="${t}"]`)?.querySelectorAll("button") ?? [])]
      .find((x) => !x.disabled && /Clean/.test(x.textContent))
      ?.click();
  }, task);
  await page.waitForSelector('[data-testid="cleaning-stage"]', { timeout: 8000 }).catch(() => null);
  await sleep(700);
}

let browser, page;
if (CHROME) ({ browser, page } = await launch());
else {
  browser = await puppeteer.launch({ browser: "firefox", executablePath: FIREFOX, headless: true });
  page = await browser.newPage();
}
try {
  await page.setViewport({ width, height });
  if (CHROME) await boot(page, saveWith(["wipe-boards"]));
  else {
    await page.goto(new URL("favicon.ico", GAME_URL).href);
    await page.evaluate(
      (raw) => {
        localStorage.clear();
        localStorage.setItem("knifecraft.save.v1", raw);
      },
      JSON.stringify(saveWith(["wipe-boards"])),
    );
    await page.goto(GAME_URL, { waitUntil: "load" });
    await page.waitForSelector('[data-nav="restaurant-map"]', { timeout: 40000 });
  }
  await sleep(1200);
  await openTask("wipe-boards");
  if (!(await page.$('[data-testid="cleaning-dirt"]')))
    throw new Error("the wiping screen did not open");
  await sleep(800);
  if (process.env.KC_CSS) await page.addStyleTag({ content: process.env.KC_CSS }); // (to find what costs the time)
  const r = await page.evaluate(async () => {
    Element.prototype.setPointerCapture = () => {}; // (made-up pointers cannot be captured)
    const dirt = document.querySelector('[data-testid="cleaning-dirt"]');
    const stage = document.querySelector('[data-testid="cleaning-stage"]');
    const b = dirt.getBoundingClientRect();
    const send = (type, x, y) =>
      dirt.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          isPrimary: true,
          button: type === "pointermove" ? -1 : 0,
          buttons: 1,
          clientX: x,
          clientY: y,
        }),
      );
    // up and down the worktops in quick strokes, moving across the room
    const at = (t) => [
      b.left + b.width * (0.06 + 0.88 * (((t / 4000) * 2) % 1)),
      b.top + b.height * (0.5 + 0.42 * Math.sin(t / 90)),
    ];
    const cursor = () => {
      const s = [...stage.querySelectorAll("span")].find((e) => e.style.opacity === "1");
      if (!s) return null;
      const q = s.getBoundingClientRect();
      return [q.left + q.width * 0.35, q.top + q.height * 0.75];
    };
    const frames = [];
    const js = [];
    const off = [];
    let last = performance.now();
    const t0 = last;
    send("pointerdown", ...at(0));
    let before = at(0);
    await new Promise((done) => {
      const tick = () => {
        const now = performance.now();
        frames.push(now - last);
        const step = now - last;
        last = now;
        const c = cursor();
        if (c) off.push(Math.hypot(c[0] - before[0], c[1] - before[1]) / b.width);
        if (now - t0 > 4000 || document.querySelector('[data-testid="cleaning-spotless"]'))
          return done();
        const j = performance.now();
        for (let k = 4; k >= 0; k--) send("pointermove", ...at(now - t0 - (step * k) / 5));
        js.push(performance.now() - j);
        before = at(now - t0);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    send("pointerup", ...before);
    const q = (a, p) => +[...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(1);
    return {
      seconds: +((performance.now() - t0) / 1000).toFixed(1),
      frames: frames.length,
      median: q(frames, 0.5),
      p95: q(frames, 0.95),
      worst: q(frames, 1),
      js95: q(js, 0.95),
      off95: +(q(off, 0.95) * 1).toFixed(3),
      pct: +(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow") ?? -1),
    };
  });
  // the picture is taken in the middle of a rub: lifted, the sponge must still lie where it was, and it must be there while it works
  const lying = await page.evaluate(() => {
    const stage = document.querySelector('[data-testid="cleaning-stage"]');
    const there = [...stage.querySelectorAll("span")].some((e) => e.style.opacity === "1");
    const dirt = document.querySelector('[data-testid="cleaning-dirt"]');
    const b = dirt.getBoundingClientRect();
    const send = (type, k) =>
      dirt.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          isPrimary: true,
          button: type === "pointermove" ? -1 : 0,
          buttons: 1,
          clientX: b.left + b.width * (0.47 + 0.007 * k),
          clientY: b.top + b.height * (0.52 + 0.012 * (k % 4)),
        }),
      );
    send("pointerdown", 0);
    for (let k = 1; k <= 12; k++) setTimeout(() => send("pointermove", k), k * 25);
    return there;
  });
  await sleep(360);
  await page.screenshot({ path: `${OUT}out/wipesmooth-${CHROME ? "chrome" : "firefox"}.png` });
  const where = `${CHROME ? "Chrome" : "Firefox"} ${width}x${height}`;
  check(`W1 even frames while wiping, ${where}`, r.p95 < 34 && r.worst < 120, r);
  check("W2 the sponge stays under the finger", r.off95 < 0.05, { off95: r.off95 });
  check("W4 lifted, the sponge lies where it was", lying);
  check("W3 the dirt under the sponge goes", r.pct > 5, { pct: r.pct });
} catch (e) {
  await page.screenshot({ path: `${OUT}out/wipesmooth-stuck.png` }).catch(() => {});
  check("run", false, String(e).slice(0, 300));
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
