// The Kitchen's slow zoom in a real FIREFOX (developer 2026-12-29: "like shivering a little in mozilla firefox"), on the normal restaurant build. A headless Firefox with its own
// throwaway profile (never yours). Firefox put a slowly scaled picture on whole pixels, each piece at its own moment; now the stage comes nearer in 3D (kitchenAmbient.css).
//   Z1 the kitchen's zoom is the 3D one in Firefox, and it still ends 4.5 % larger
//   Z2 the zoom is even: the frames of 3 seconds are saved for `scripts/measure-zoom.py`, which follows sharp corners and fails above 0.15 px (before: 0.69 px)
//   Z3 the floating cash uses it too (the posters' sheet loads later: `kitchen-ambient-qa` D6 reads it)
// FIREFOX_PATH, KC_URL, KC_SIZE=1600x828. Skipped (exit 0, says so) where Firefox is not installed.
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { GAME_URL, MOVED_IN_BUSINESS, OUT, seedSave, sleep } from "./harness.mjs";

const FIREFOX = process.env.FIREFOX_PATH || "C:/Program Files/Mozilla Firefox/firefox.exe";
if (!fs.existsSync(FIREFOX)) {
  console.log("SKIPPED: Firefox is not installed (FIREFOX_PATH)");
  process.exit(0);
}
const [width, height] = (process.env.KC_SIZE || "1600x828").split("x").map(Number);
let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const save = seedSave({
  business: { ...MOVED_IN_BUSINESS, assistant: { hired: true, seen: [], tipsOff: true } },
  credits: 5000,
  story: { introDone: true, milestoneMask: 4095, finaleSeen: false },
  levelProgress: {
    currentLevelId: "level-8",
    highestUnlockedLevelId: "level-8",
    completedLevelIds: Array.from({ length: 7 }, (_, i) => `level-${i + 1}`),
  },
});
const frames = fs.mkdtempSync(path.join(os.tmpdir(), "kc-zoom-"));
const browser = await puppeteer.launch({
  browser: "firefox",
  executablePath: FIREFOX,
  headless: true,
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width, height });
  await page.goto(new URL("favicon.ico", GAME_URL).href);
  await page.evaluate(
    (key, raw) => {
      localStorage.clear();
      localStorage.setItem(key, raw);
    },
    "knifecraft.save.v1", // (no platform here: the game keeps its save in localStorage, SaveManager STORAGE_KEY)
    JSON.stringify(save),
  );
  await page.goto(GAME_URL, { waitUntil: "load" });
  await page.waitForFunction(() => !!document.querySelector(".kitchen-ambient"), {
    timeout: 40000,
  });
  await sleep(1500);
  const z = await page.evaluate(() => {
    const stage = document.querySelector(".ka-stage");
    const push = stage.getAnimations()[0];
    const at = (t) => {
      push.currentTime = t;
      return stage.getBoundingClientRect().width;
    };
    push.pause();
    const names = {};
    for (const sheet of document.styleSheets) {
      let rules = [];
      try {
        rules = [...sheet.cssRules];
      } catch {
        continue; // another site's sheet
      }
      for (const r of rules)
        if (r instanceof CSSSupportsRule)
          for (const k of r.cssRules)
            if (k instanceof CSSKeyframesRule) names[k.name] = /perspective/.test(k.cssText);
    }
    return {
      transform: push.effect.getKeyframes().map((k) => k.transform),
      grows: at(29999.99) / at(0),
      names,
    };
  });
  check(
    "Z1 the kitchen comes nearer in 3D and still ends 4.5 % larger",
    z.transform.every((t) => /perspective/.test(t)) && Math.abs(z.grows - 1.045) < 0.001,
    z,
  );
  await page.screenshot({ path: `${OUT}out/firefoxzoom-${width}x${height}.png` }); // (the zoom at its end: steam and light must still sit on the painting)
  // only the painting and its zoom are measured: the cards over it and the steam, lamps and petals have their own movement
  await page.addStyleTag({
    content:
      "body *{visibility:hidden!important}.ka-stage>img{visibility:visible!important}*{transition:none!important}",
  });
  for (let i = 0; i < 20; i++) {
    await page.evaluate(
      (t) => {
        const a = document.querySelector(".ka-stage").getAnimations()[0];
        a.currentTime = t;
        return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      },
      13500 + i * 150,
    );
    await page.screenshot({ path: path.join(frames, `f${String(i).padStart(2, "0")}.png`) });
  }
  await page.evaluate(() => {
    document.querySelector(".ka-stage").getAnimations()[0].currentTime = 0;
  });
  const m = spawnSync("py", ["-3", "scripts/measure-zoom.py", frames], { encoding: "utf8" });
  const r = JSON.parse(m.stdout || "null");
  check(
    `Z2 the zoom is even at ${width}x${height} (step error under 0.15 px)`,
    r && r.points > 60 && r.step95 < 0.15,
    r ?? m.stderr,
  );
  check("Z3 the floating cash uses the 3D move too", z.names["kc-breathe"] === true, z.names);
} catch (e) {
  const pg = (await browser.pages()).at(-1);
  await pg.screenshot({ path: `${OUT}out/firefoxzoom-stuck.png` }).catch(() => {});
  console.log(
    await pg
      .evaluate(() => [
        location.href,
        document.body.innerText.slice(0, 200),
        Object.keys(localStorage).join(),
        matchMedia("(prefers-reduced-motion: reduce)").matches,
        document.documentElement.className,
      ])
      .catch(String),
  );
  check("run", false, String(e).slice(0, 400));
} finally {
  await browser.close();
  fs.rmSync(frames, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
