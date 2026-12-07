// THE CUT WORD STANDS ABOVE THE BOARD (developer 2026-12-07, a picture of "CRISP!" on a green ribbon over the cutting board: "just normal text ... place it on top, do not overlap
// the cutting board"). The scene writes the word's top and bottom and the board's far edge, in window pixels, to `canvas.dataset.wordBox`; this plays the first dish at several
// window shapes and checks every word it sees: W1 it ends above the board, W2 it is on the screen, W3 it is big enough to read.
//
//   KC_YOUTUBE_STANDIN=1 node tools/e2e/cutword.mjs
process.env.KC_YOUTUBE_STANDIN = "1";
const base = process.env.KC_URL || "http://localhost:4173/";
process.env.KC_URL = `${base.split("?")[0]}?feel=unhinged`;
const { launch, startFirstLevel, sleep, shot } = await import("./harness.mjs");
const { playToReport, geometryFromCanvas } = await import("./solver.mjs");

const SIZES = (process.env.SIZES || "320x568,390x844,768x1024,1280x720,1917x893")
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
    const seen = new Set();
    let pictured = false;
    for (let i = 0; i < 700 && !done; i++) {
      const box = await page
        .evaluate(() => document.querySelector("canvas[data-word-box]")?.dataset.wordBox ?? null)
        .catch(() => null);
      if (box) {
        seen.add(box);
        if (!pictured) {
          await sleep(220);
          await shot(page, `cutword-${w}x${h}`);
          pictured = true;
        }
      }
      await sleep(60);
    }
    const words = [...seen].map((b) => {
      const [top, bottom, board, word] = b.split(",");
      return { word, top: Number(top), bottom: Number(bottom), board: Number(board) };
    });
    check(
      `W1 ${w}x${h}: every word ends above the board`,
      words.length > 0 && words.every((x) => x.bottom <= x.board + 1),
      words.slice(0, 4),
    );
    check(
      `W2 ${w}x${h}: every word is on the screen`,
      words.length > 0 && words.every((x) => x.top >= -1),
      words.map((x) => x.top),
    );
    check(
      `W3 ${w}x${h}: every word is big enough to read`,
      words.length > 0 && words.every((x) => x.bottom - x.top >= 18),
      words.map((x) => x.bottom - x.top),
    );
    done = true;
    await Promise.race([playing, sleep(100)]);
    check(`W4 ${w}x${h}: no page errors`, !logs?.some?.((l) => /pageerror/i.test(String(l))), []);
  } finally {
    await browser.close();
  }
}
console.log(failed ? "FAILED" : "ALL PASS");
process.exit(failed ? 1 : 0);
