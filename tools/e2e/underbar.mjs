/**
 * UNDER SAFARI'S ADDRESS BAR (bug document 2026-12-29, issue 5: the brown area at the bottom).
 *
 * Chrome has no floating bar, so the test makes one: the page believes it is an iPhone, and the game's window ends 92 px above the glass (`--kc-shell-h`), as in Safari.
 *  U1 the game ends where the bar begins, and no button lies under the bar
 *  U2 the strip under the bar goes on in the colours of the screen above it (never the flat brown), on every screen looked at
 *  U3 the page cannot be scrolled away
 *  U4 on a computer, an Android phone and inside YouTube nothing of this runs: the game has the whole window
 *  U5 no errors
 * Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/underbar.mjs      -> tools/e2e/out/bar-*.png
 */
import {
  launch,
  boot,
  seedSave,
  shot,
  sleep,
  clickButton,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
} from "./harness.mjs";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const BAR = 92;
const [W, H] = [390, 844];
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

// a plain browser tab, never YouTube (with the stand-in for YouTube nothing of this may run: `KC_INSIDE=1` checks that)
const INSIDE = !!process.env.KC_INSIDE;
if (!INSIDE) {
  delete process.env.KC_YOUTUBE_STANDIN;
  process.env.KC_OFFLINE_BRIDGE = "1";
}
const { browser, page, logs } = await launch();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, hasTouch: true });

const look = async (name) => {
  await sleep(1500);
  await shot(page, `bar-${name}`);
  const s = await page.evaluate(
    (bar, h) => {
      const strip = document.querySelector(".kc-under-bar-strip");
      const shell = document.querySelector(".kc-shell").getBoundingClientRect();
      const low = [...document.querySelectorAll(".kc-shell button")]
        .map((b) => [b, b.getBoundingClientRect()])
        .filter(([, r]) => r.width > 0 && r.top < h && r.bottom > h - bar + 1)
        .filter(([b]) => !b.closest(".overflow-y-auto, .overflow-auto, .no-scrollbar"))
        .map(([b]) => b.textContent.trim().slice(0, 30));
      window.scrollTo(0, 200);
      const d = strip?.getContext("2d").getImageData(0, 0, strip.width, 1).data;
      return {
        bottom: Math.round(shell.bottom),
        low,
        scrolled: window.scrollY,
        flat: getComputedStyle(document.body).backgroundColor,
        row: d ? Array.from({ length: 16 }, (_, i) => [...d.slice(i * 80, i * 80 + 4)]) : [],
      };
    },
    BAR,
    H,
  );
  // what is really on the glass: a row of the game just above the bar and one of the strip just under its edge
  const png = await page.screenshot({ encoding: "base64" });
  const gap = await page.evaluate(
    async (src, y, w) => {
      const im = new Image();
      im.src = `data:image/png;base64,${src}`;
      await im.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = [im.width, im.height];
      const g = c.getContext("2d");
      g.drawImage(im, 0, 0);
      const mean = (x, yy) => {
        const d = g.getImageData(x, yy, 48, 3).data;
        return [0, 1, 2].map((k) => {
          let n = 0;
          for (let i = k; i < d.length; i += 4) n += d[i];
          return n / (d.length / 4);
        });
      };
      return Array.from({ length: 8 }, (_, i) => {
        const x = Math.round((i * w) / 8);
        const [a, b] = [mean(x, y - 5), mean(x, y + 8)];
        return Math.round(a.reduce((s, v, k) => s + Math.abs(v - b[k]), 0) / 3);
      });
    },
    png,
    H - BAR,
    W,
  );
  const mean = gap.reduce((a, b) => a + b, 0) / gap.length;
  check(`U1 ${name}: the game ends above the bar`, s.bottom === H - BAR && !s.low.length, s);
  check(
    `U2 ${name}: the strip goes on in the screen's own colours`,
    mean < 26 && s.row.every((c) => c[3] === 255) && s.flat !== "rgb(43, 26, 14)",
    { gap, flat: s.flat },
  );
  check(`U3 ${name}: the page stays put`, s.scrolled === 0, s.scrolled);
};

await page.setUserAgent(IPHONE);
await page.evaluateOnNewDocument((bar) => {
  const css = `:root { --kc-shell-h: calc(100dvh - ${bar}px); }`;
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = css;
    document.head.append(s);
  });
}, BAR);
if (INSIDE) await boot(page, save);
else {
  // (no platform at all: the save lies in localStorage)
  const url = process.env.KC_URL || "http://localhost:4173/";
  await page.goto(new URL("favicon.ico", url).href, { waitUntil: "domcontentloaded" });
  await page.evaluate((raw) => localStorage.setItem("knifecraft_save", raw), JSON.stringify(save));
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => !document.getElementById("boot-splash") && document.querySelectorAll("button").length > 3,
    { timeout: 25000 },
  );
}
if (INSIDE) {
  await sleep(1200);
  const s = await page.evaluate(() => ({
    strip: !!document.querySelector(".kc-under-bar-strip"),
    bottom: Math.round(document.querySelector(".kc-shell").getBoundingClientRect().bottom),
  }));
  check(
    "U4 inside YouTube on an iPhone: the game has the whole window",
    !s.strip && s.bottom === H,
    s,
  );
  await browser.close();
  process.exit(failed ? 1 : 0);
}
await sleep(2500);
await clickButton(page, /^Later$/i).catch(() => null);
await sleep(700);
await look("order");
await page.evaluate(() =>
  [...document.querySelectorAll("button")]
    .find((b) => /start cooking/i.test(b.textContent))
    ?.click(),
);
await sleep(2200);
await look("cutting");
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => !document.getElementById("boot-splash"), { timeout: 25000 });
await sleep(1500);
await clickButton(page, /Kitchen/).catch(() => null);
await sleep(1500);
await clickButton(page, /^Later$/i).catch(() => null);
await look("kitchen");
const go = async (name) => {
  await clickButton(page, name).catch(() => null);
};
await go(/Market/i);
await look("market");
for (const cook of [13, 11]) {
  await page.goto(
    `${(process.env.KC_URL || "http://localhost:4173/").split("?")[0]}?cook=${cook}`,
    { waitUntil: "domcontentloaded" },
  );
  await page.waitForSelector('[data-testid="cook-game"][data-ready="1"]', { timeout: 30000 });
  await look(`stove-${cook}`);
}
// everywhere else
for (const [who, ua] of [
  ["a computer", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36"],
  [
    "an Android phone",
    "Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/130.0 Mobile Safari/537.36",
  ],
]) {
  await page.setUserAgent(ua);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".kc-shell", { timeout: 30000 });
  const s = await page.evaluate(() => ({
    on: document.documentElement.classList.contains("kc-under-bar"),
    strip: !!document.querySelector(".kc-under-bar-strip"),
    bottom: Math.round(document.querySelector(".kc-shell").getBoundingClientRect().bottom),
  }));
  check(`U4 ${who}: nothing of this runs`, !s.on && !s.strip && s.bottom === H, s);
}
const bad = logs.filter((l) => /error/i.test(l) && !/favicon/i.test(l));
check("U5 no errors", bad.length === 0, bad.slice(0, 3));
await browser.close();
console.log(failed ? `FAILED ${failed}` : "ALL PASS");
process.exit(failed ? 1 : 0);
