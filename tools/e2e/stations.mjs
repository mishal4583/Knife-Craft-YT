// The other stations of the kitchen (2027-01-01; src/components/kc/cooking/StationGame.tsx, game/cooking/stationDishes.ts) and the new dishes of the stove, each cooked from start
// to bell in the preview (?cook=<recipe id>).
//   T0 the dish that was asked for is the one that opens;
//   T1 following the strip finishes the dish with three stars;   T2 the strip's words are never cut;   T3 every tray, button and the station lie whole in the window;
//   T4 no page errors, no missing picture.
//   T5 (KC_LOST=1) every canvas picture fails the first time it is asked for, as on a weak connection: each is asked for again, and the dish is drawn whole.
// KC_DISHES=camp-a,camp-b (all the station dishes without it), KC_SIZE=390x844, KC_HOW=hand | taps | keys, KC_SHOTS=1 (a picture at every step).
// Prints PASS/FAIL per check and exits 1 on any failure. Needs KC_YOUTUBE_STANDIN=1.
import fs from "node:fs";
import {
  launch,
  plant,
  seedSave,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
} from "./harness.mjs";
import { cookHand, cookTwoTaps } from "./hands.mjs";
import { cookTap } from "./solver.mjs";

const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const [W, H] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const how = process.env.KC_HOW || "hand";
const shots = process.env.KC_SHOTS === "1";
const allStations = () =>
  [
    ...["stationDishes", "stationDishesMore"]
      .map((f) => fs.readFileSync(`src/game/cooking/${f}.ts`, "utf8").split("_DISHES:")[1])
      .join("")
      .matchAll(/^ {2}"?([a-z][a-z-]+)"?: (?:dish|\{|[a-zA-Z]+\()/gm),
  ].map((m) => `camp-${m[1]}`);
const dishes = process.env.KC_DISHES ? process.env.KC_DISHES.split(",") : allStations();
const kitchen = process.env.KC_KITCHEN || "1";
const results = [];
const check = (id, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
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
const missing = [];
page.on("response", (r) => r.status() >= 400 && missing.push(r.url().split("/").pop()));
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
if (process.env.KC_LOST)
  await page.evaluateOnNewDocument(() => {
    const own = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    window.__asked = {};
    Object.defineProperty(HTMLImageElement.prototype, "src", {
      ...own,
      set(url) {
        const cook = /\/cook\//.test(url);
        const n = cook ? (window.__asked[url] = (window.__asked[url] ?? 0) + 1) : 2;
        own.set.call(this, n === 1 ? "data:image/png;base64,lost" : url);
      },
    });
  });
let first = true;
for (const id of dishes) {
  const url = `${base}?cook=${id}&kitchen=${kitchen}`;
  if (first) await plant(page, save, url);
  else await page.goto(url, { waitUntil: "domcontentloaded" });
  first = false;
  await page.waitForSelector(`[data-testid="cook-game"][data-ready="1"]`, { timeout: 30000 });
  const opened = await page.$eval('[data-testid="cook-game"]', (g) => g.dataset.recipe);
  check(`T0 ${id} is the dish that opens`, opened === id, opened);
  if (opened !== id) continue;
  await sleep(450);
  const bad = new Set();
  const look = () =>
    page.evaluate(() => {
      const g = document.querySelector('[data-testid="cook-game"]');
      const out = [];
      const t = document.querySelector(".ck-guide-text");
      if (t && (t.scrollHeight > t.clientHeight + 3 || t.scrollWidth > t.clientWidth + 1))
        out.push(`cut: ${t.textContent}`);
      const strip = document.querySelector(".ck-guide")?.getBoundingClientRect();
      const words = t?.getBoundingClientRect();
      const far = document.querySelector(".ck-pill")?.getBoundingClientRect();
      if (strip && far && far.bottom > strip.bottom - 3)
        out.push(`too long for the strip: ${t.textContent}`);
      if (strip && words && (words.top < strip.top || words.bottom > strip.bottom))
        out.push(`higher than the strip: ${t.textContent}`);
      for (const el of g.querySelectorAll(
        ".ck-tray, .ck-bell, .ck-touch, [data-testid=cook-ware-station], [data-testid=cook-plate]",
      )) {
        const r = el.getBoundingClientRect();
        if (r.left < -1 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
          out.push(`off the screen: ${el.dataset.testid}`);
        if (el.matches(".ck-tray") && (r.width < 47 || r.height < 47))
          out.push(`small: ${el.dataset.testid} ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
      const names = [...g.querySelectorAll(".ck-tray .ck-name, .ck-tray > span:last-child")]
        .filter((e) => e.textContent.trim())
        .map((e) => ({ t: e.textContent, r: e.getBoundingClientRect() }));
      for (const e of g.querySelectorAll(".ck-tray .ck-name"))
        if (e.scrollWidth > e.clientWidth + 1) out.push(`name too long: ${e.textContent}`);
      names.forEach((a, i) =>
        names.slice(i + 1).forEach((b) => {
          if (
            a.r.right > b.r.left + 1 &&
            b.r.right > a.r.left + 1 &&
            a.r.bottom > b.r.top + 1 &&
            b.r.bottom > a.r.top + 1
          )
            out.push(`names touch: ${a.t} / ${b.t}`);
        }),
      );
      return {
        out,
        step: document.querySelector('[data-testid="cook-guide"]')?.dataset.step,
        target: g.dataset.target,
        served: g.dataset.served === "1",
        text: t?.textContent,
      };
    });
  const end = Date.now() + 70000;
  let was = "";
  let n = 0;
  for (;;) {
    const s = await look();
    s.out.forEach((b) => bad.add(b));
    const key = `${s.step} ${s.target}`;
    if (shots && key !== was) {
      await sleep(how === "keys" ? 250 : 420);
      await shot(page, `st-${id.slice(5)}-${W}-${String(n++).padStart(2, "0")}`);
    }
    was = key;
    if (s.served || Date.now() > end) break;
    if (how === "keys") await cookTap(page);
    else if (how === "taps") await cookTwoTaps(page);
    else await cookHand(page);
    await sleep(how === "keys" ? 160 : 110);
  }
  if (shots) {
    await sleep(700);
    await shot(page, `st-${id.slice(5)}-${W}-${String(n).padStart(2, "0")}-served`);
  }
  const stars = await page
    .waitForSelector('[data-testid="cook-result"]', { timeout: 9000 })
    .then((e) =>
      e.evaluate((el) => el.dataset.stars ?? el.querySelector("[data-stars]")?.dataset.stars),
    )
    .catch(() => null);
  check(`T1 ${id}: three stars (${how})`, stars === "3", stars);
  if (process.env.KC_LOST) {
    const asked = await page.evaluate(() => window.__asked);
    // (the strip's small pictures are only warmed here: the page asks for them itself when it shows them)
    const once = Object.keys(asked).filter(
      (u) => asked[u] < 2 && !/\/(step-[a-z]+|tool-[a-z]+|oven)\.webp/.test(u),
    );
    check(
      `T5 ${id}: every lost picture was asked for again`,
      Object.keys(asked).length > 5 && !once.length,
      { lost: Object.keys(asked).length, once: once.slice(0, 5) },
    );
  }
  check(`T2-3 ${id}: nothing cut, off the screen or too small`, bad.size === 0, [...bad]);
}
const errors = logs.filter((l) => /pageerror|Uncaught|TypeError/i.test(l));
check("T4 no page errors, no missing picture", errors.length === 0 && missing.length === 0, {
  errors: errors.slice(0, 4),
  missing: [...new Set(missing)].slice(0, 8),
});
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
