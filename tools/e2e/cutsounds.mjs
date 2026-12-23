// The cut feel's stings and effects (developer 2026-12-22): every recording decodes in a real browser and has the length it was built to have,
// and only the Fever bed is a loop. Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/cutsounds.mjs (against a preview on KC_URL).
//   S1 all 15 files are served as audio and decode
//   S2 their lengths are what the list says (the stings short, the Fever bed 4.4 s)
//   S3 no page errors
import { launch, boot, seedSave } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const NAMES = [
  "word-1",
  "word-2",
  "word-3",
  "perfect-ting",
  "golden-jackpot",
  "slash-1",
  "slash-2",
  "slash-3",
  "impact-1",
  "impact-2",
  "impact-3",
  "fever-start",
  "fever-loop",
  "peek-in",
  "peek-out",
];
try {
  await boot(page, seedSave({}));
  const got = await page.evaluate(async (names) => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = {};
    for (const n of names) {
      try {
        const r = await fetch(`./audio/${n}.mp3`);
        const buf = await ctx.decodeAudioData(await r.arrayBuffer());
        out[n] = {
          ok: r.ok,
          ct: r.headers.get("content-type"),
          s: Math.round(buf.duration * 100) / 100,
        };
      } catch (e) {
        out[n] = { ok: false, err: String(e).slice(0, 80) };
      }
    }
    return out;
  }, NAMES);
  check(
    "S1 all 15 files are served and decode as audio",
    NAMES.every((n) => got[n]?.ok && got[n].s > 0),
    got,
  );
  check(
    "S2 the stings are under 1.5 s (the Fever rise 1.3 s), the Fever bed is 4.4 s",
    NAMES.filter((n) => n !== "fever-loop").every((n) => got[n].s <= 1.5) &&
      Math.abs(got["fever-loop"].s - 4.4) < 0.15,
    Object.fromEntries(NAMES.map((n) => [n, got[n]?.s])),
  );
  const errors = logs.filter(
    (l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l),
  );
  check("S3 no page errors", errors.length === 0, errors.slice(0, 3));
} catch (e) {
  check("run", false, String(e).slice(0, 400));
} finally {
  await browser.close();
}
const failed = results.filter((x) => !x.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
