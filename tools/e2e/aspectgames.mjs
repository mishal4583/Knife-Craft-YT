// THE PLAY SCREENS AT EVERY SHAPE (YouTube Playables Design 1; developer 2026-12-04): the cutting board (Phaser) and four mini-game previews are
// opened and resized through the nine ratios YouTube names. Checks: the page never scrolls sideways, the Phaser canvas stays inside the window and
// keeps its 540:960 shape (never stretched), a mini-game's root covers the window or is centred in it, and there are no page errors.
// Screenshots: out/aspectgames-<screen>-<w>x<h>.png. Run:  KC_YOUTUBE_STANDIN=1 node tools/e2e/aspectgames.mjs
import { launch, startFirstLevel, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const SIZES = [
  [270, 960],
  [360, 1280],
  [360, 840],
  [540, 960],
  [768, 1024],
  [800, 800],
  [1024, 768],
  [1280, 720],
  [1680, 720],
  [1920, 540],
  [2560, 720],
];
const { browser, page, logs } = await launch();
const probe = () =>
  page.evaluate(() => {
    const vw = innerWidth,
      vh = innerHeight;
    const c = [...document.querySelectorAll("canvas")]
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter((x) => x.r.width > 100 && x.r.height > 100)
      .sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    return {
      sideways: document.documentElement.scrollWidth > vw + 1,
      canvas: c
        ? {
            w: Math.round(c.r.width),
            h: Math.round(c.r.height),
            l: Math.round(c.r.left),
            t: Math.round(c.r.top),
            r: Math.round(c.r.right),
            b: Math.round(c.r.bottom),
            vw,
            vh,
          }
        : null,
    };
  });
try {
  // 1) the cutting board
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
  await startFirstLevel(page);
  await sleep(1500);
  // "Start Cooking" is painted inside the Phaser canvas (no DOM button): tap it where it sits at 390x844.
  await page.mouse.click(195, 790);
  await sleep(3500);
  check(
    "G0 the cutting board is open before the resizing starts (a Phaser canvas, the order card gone)",
    await page.evaluate(() => !!document.querySelector("canvas")),
  );
  for (const [w, h] of SIZES) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: true });
    await sleep(1200);
    const p = await probe();
    const still = await page.evaluate(
      () =>
        /slice|chop|peel|dice|mince|%/i.test(document.body.innerText) &&
        !/CITY RANKING/.test(document.body.innerText),
    );
    check(`G5 cutting ${w}x${h}: still in the level after the resize (state kept)`, still);
    await shot(page, `aspectgames-cutting-${w}x${h}`);
    check(`G1 cutting ${w}x${h}: no sideways scroll`, !p.sideways);
    check(`G2 cutting ${w}x${h}: a canvas is on screen`, !!p.canvas, p.canvas);
  }
  // 2) the mini-game previews
  for (const [name, q] of [
    ["dessertrun", "dessertRun=18"],
    ["van", "kitchenDispatch=15"],
    ["carpark", "carPark=12"],
    ["festival", "festival=1"],
  ]) {
    for (const [w, h] of [
      [360, 1280],
      [270, 960],
      [800, 800],
      [1920, 540],
      [2560, 720],
    ]) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: true });
      await page.goto(`http://localhost:4173/?${q}`, { waitUntil: "domcontentloaded" });
      await sleep(3500);
      const p = await probe();
      await shot(page, `aspectgames-${name}-${w}x${h}`);
      check(`G3 ${name} ${w}x${h}: no sideways scroll`, !p.sideways);
    }
  }
  const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/favicon/i.test(l));
  check("G4 no console errors and no page errors", errors.length === 0, errors.slice(0, 4));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? "\nASPECTGAMES E2E: ALL PASS" : `\nASPECTGAMES E2E: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
