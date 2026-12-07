// THE CAST'S PEEK (developer 2026-12-07, a picture: Captain Carrot cut off at the bottom of a wide window): the character's whole face must be inside the window and the canvas
// at every size. The scene writes where the head stands to `canvas.dataset.castBox`; this plays the first dish until a character appears.
//
//   KC_YOUTUBE_STANDIN=1 node tools/e2e/castpeek.mjs
process.env.KC_YOUTUBE_STANDIN = "1";
const base = process.env.KC_URL || "http://localhost:4173/";
process.env.KC_URL = `${base.split("?")[0]}?feel=unhinged`;
const { launch, startFirstLevel, sleep, shot } = await import("./harness.mjs");
const { playToReport, geometryFromCanvas } = await import("./solver.mjs");

const SIZES = (process.env.SIZES || "320x568,360x640,390x844,430x900,768x1024,1280x720,1917x893")
  .split(",")
  .map((s) => s.split("x").map(Number));
let failed = false;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${JSON.stringify(detail)}`);
  if (!ok) failed = true;
};

for (const [w, h] of SIZES) {
  const { browser, page, logs } = await launch({ nameCard: true });
  try {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 700 });
    await startFirstLevel(page);
    await sleep(1200);
    const geom = await geometryFromCanvas(page);
    let done = false;
    const playing = playToReport(page, geom ? { geom } : {})
      .catch(() => null)
      .then(() => (done = true));
    let box = null;
    while (!done && !box) {
      box = await page
        .evaluate(() => document.querySelector("canvas[data-cast-box]")?.dataset.castBox ?? null)
        .catch(() => null);
      if (!box) await sleep(60);
    }
    await sleep(700);
    await shot(page, `castpeek-${w}x${h}`);
    const [left, top, right, bottom, cl, ct, cr, cb, bl, bt, br, bbt] = (box ?? "")
      .split(",")
      .map(Number);
    // the combo banner, if it is up at the same moment
    const pill = await page.evaluate(() => {
      const r = document
        .querySelector('[data-testid="combo-milestone"] span')
        ?.getBoundingClientRect();
      return r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null;
    });
    const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    check(
      `P4 ${w}x${h}: the combo banner covers neither the head nor the words, and stays inside the window`,
      !!box &&
        (!pill ||
          (!hits(pill, [left, top, right, bottom]) &&
            !hits(pill, [bl, bt, br, bbt]) &&
            pill[0] >= 0 &&
            pill[2] <= w)),
      { pill, words: [bl, bt, br, bbt] },
    );
    const floor = Math.min(h, cb);
    const shown = box ? Math.min(1, (floor - top) / (bottom - top)) : 0;
    check(
      `P1 ${w}x${h}: at least 94 % of the head is above the edge, and all of it is inside the sides`,
      !!box && shown >= 0.94 && left >= Math.max(0, cl) && right <= Math.min(w, cr) && top >= ct,
      {
        shown: Math.round(shown * 100),
        head: [left, top, right, bottom],
        canvas: [cl, ct, cr, cb],
      },
    );
    check(
      `P2 ${w}x${h}: the picture's flat lower edge stays hidden (it never floats above the edge)`,
      !!box && bottom >= floor - 1,
      { bottom, floor },
    );
    done = true;
    await Promise.race([playing, sleep(100)]);
    check(`P3 ${w}x${h}: no page errors`, !logs?.some?.((l) => /pageerror/i.test(String(l))), []);
  } finally {
    await browser.close();
  }
}
console.log(failed ? "FAILED" : "ALL PASS");
process.exit(failed ? 1 : 0);
