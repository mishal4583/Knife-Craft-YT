/**
 * THE SPOON AND THE TOSS (developer 2026-12-31: "when salt and other spices are dropping it goes too fast and not even visible", "dont move the entire bowl just the spoon with
 * spices in it", "when tossing the oil is sticking out of the pan"), on the built game:
 *  S1 salt goes to the pan on a spoon: the bowl stays on the worktop, whole, without its spoon; S2 however fast it is shaken it takes about a second, and grains are seen falling
 *  S3 with two taps the same: the spoon comes by itself, the bowl stays;  T1 in every frame of a toss oil and sauce are kept inside the pan's opening;  E no errors
 * Run: KC_YOUTUBE_STANDIN=1 [KC_COOK=<try-out dish with oil and salt>] [KC_SIZE=390x844] [KC_KITCHEN=1] node tools/e2e/spoontoss.mjs   -> tools/e2e/out/spoontoss-<size>-*.png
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
import { cookTwoTaps } from "./hands.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const [w, h] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const dish = process.env.KC_COOK || "4";
const kitchen = process.env.KC_KITCHEN || "1";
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
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
const pic = (n) => shot(page, `spoontoss-${w}-d${dish}k${kitchen}-${n}`);
const url = `${base}?cook=${dish}&kitchen=${kitchen}`;
const now = () =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="cook-game"]');
    const e = document.querySelector(".ck-tray.ck-now");
    const r = e?.getBoundingClientRect();
    return {
      target: g?.dataset.target,
      ware: g?.dataset.targetId,
      hot: Number(g?.dataset.hot),
      src: e?.querySelector(".ck-basic")?.src ?? "",
      id: e?.dataset.testid,
      at: r && { x: r.left + r.width / 2, y: r.top + r.height / 2 },
    };
  });
const isSpice = (s) =>
  /basic-(salt|pepper|spice|sugar|sesame|oregano|paprika|cumin|chilliflakes)/.test(s);
/**
 * Watches the stove's own canvas: once the pan is drawn, the next thing has to be the outline of its opening (the clip). Whatever is painted before that lies over the pan's
 * front, as the oil did. Counts the frames in which the pan is tilted by a toss, and what was painted outside.
 */
const watch = () =>
  page.evaluate(() => {
    const p = CanvasRenderingContext2D.prototype;
    const seen = (window.kcToss = { frames: 0, outside: 0 });
    let open = false;
    const { drawImage, clip } = p;
    for (const name of ["fill", "stroke", "fillRect"]) {
      const was = p[name];
      p[name] = function (...a) {
        if (open) seen.outside++;
        return was.apply(this, a);
      };
    }
    p.drawImage = function (im, ...a) {
      if (open) seen.outside++;
      const pan = /-(pan|wok)\.webp/.test(im.src ?? "") && Math.abs(this.getTransform().b) > 0.001;
      open = pan;
      if (pan) seen.frames++;
      return drawImage.call(this, im, ...a);
    };
    p.clip = function (...a) {
      open = false;
      return clip.apply(this, a);
    };
  });

for (const way of ["hand", "taps"]) {
  if (way === "hand") await plant(page, save, url);
  else await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="cook-game"][data-ready="1"]', { timeout: 30000 });
  let spiced = false;
  let tossed = false;
  const until = Date.now() + 22000;
  while (Date.now() < until && !(spiced && (tossed || way === "taps"))) {
    const n = await now();
    if (!n.target) break;
    if (n.hot > 0 && !tossed && way === "hand" && n.target !== "plate") {
      await watch();
      await page.evaluate(() =>
        document
          .querySelector('[data-testid="cook-ware-pan"],[data-testid="cook-ware-wok"]')
          .click(),
      );
      for (let i = 0; i < 6; i++) {
        await sleep(70);
        if (i === 1 || i === 3) await pic(`toss${i}`);
      }
      await sleep(300);
      const seen = await page.evaluate(() => window.kcToss);
      check(
        "T1 in every frame of a toss the oil and the sauce are kept inside the pan's opening",
        seen.frames >= 3 && seen.outside === 0,
        seen,
      );
      tossed = true;
      continue;
    }
    if (n.target === "step" && isSpice(n.src) && !spiced) {
      spiced = true;
      const src = () =>
        page.$eval(`[data-testid="${n.id}"] .ck-basic`, (e) => ({
          src: e.src.split("/").pop(),
          seen: getComputedStyle(e).opacity,
        }));
      const aim = await page.evaluate(() => {
        const r = document.querySelector('[data-testid^="cook-ware-"]').getBoundingClientRect();
        return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.42 };
      });
      if (way === "hand") {
        await page.mouse.move(n.at.x, n.at.y);
        await page.mouse.down();
        await page.mouse.move(n.at.x - 20, n.at.y - 40, { steps: 3 });
        await sleep(60);
        await pic("lift");
        await page.mouse.move(aim.x, aim.y, { steps: 6 });
        const t0 = Date.now();
        const held = await page.$$eval('[data-testid="cook-held"] img', (l) =>
          l.map((e) => e.src.split("/").pop()),
        );
        const bowl = await src();
        let shots = 0;
        while (Date.now() - t0 < 6000 && (await page.$('[data-testid="cook-held"]'))) {
          const a = (Date.now() - t0) / 45;
          await page.mouse.move(aim.x + Math.cos(a) * 34, aim.y + Math.sin(a) * 12);
          await sleep(12);
          if (Date.now() - t0 > 380 * (shots + 1) && shots < 3) await pic(`salt${++shots}`);
        }
        const took = Date.now() - t0;
        await page.mouse.up();
        check(
          "S1 only the spoon goes to the pan: the bowl stays on the worktop, without it",
          held.length === 2 &&
            held[0] === "spoon.webp" &&
            /^spoon-of-/.test(held[1]) &&
            /^bare-/.test(bowl.src) &&
            bowl.seen === "1",
          { held, bowl },
        );
        check(
          "S2 shaken as fast as can be it still takes a second",
          took >= 850 && took < 4500,
          took,
        );
        await sleep(500);
        await pic("lies");
        check("S1b the spoon is back in its bowl", /^basic-/.test((await src()).src), await src());
      } else {
        await cookTwoTaps(page);
        await sleep(700);
        const bowl = await src();
        await pic("tap");
        check(
          "S3 with two taps the bowl stays and the spoon goes by itself",
          /^bare-/.test(bowl.src),
          bowl,
        );
      }
      continue;
    }
    await cookTwoTaps(page);
    await sleep(160);
  }
  check(
    `${way}: the dish has a spice${way === "hand" ? " and a toss" : ""}`,
    spiced && (tossed || way === "taps"),
  );
}
const bad = logs.filter((l) => /error/i.test(l));
check("E no errors in the console", bad.length === 0, bad.slice(0, 3));
await browser.close();
console.log(failed ? `SPOONTOSS: ${failed} FAILED` : "SPOONTOSS: ALL PASS");
process.exit(failed ? 1 : 0);
