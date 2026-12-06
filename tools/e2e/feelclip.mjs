// A CLIP OF THE NEW CUTTING MOMENTS (cut feel, plan Step 6, developer 2026-12-06): records one whole first dish with the browser's own screencast, for Shorts, the 15-20 s preview
// video and the trailer. Nothing is added to the game: YouTube forbids in-game share prompts, so the clip is cut from a recording, with the game's own sound added by hand (the browser
// screencast is silent). The solver's cuts are guide-snapped taps, so it shows the tier words, the glow, the cast, a golden cut and the last-cut slow beat, but not a perfect-cut thunk.
//
//   KC_YOUTUBE_STANDIN=1 node tools/e2e/feelclip.mjs [portrait|wide] [calm|juicy|spicy|unhinged]
//     portrait (default): a 1080 x 1920 window, for Shorts and the portrait preview
//     wide: a 1920 x 1080 window, for the wide preview and the trailer
//   Writes releases/clips/feel-<shape>-<level>.mp4 (releases/ is git-ignored). Needs ffmpeg (FFMPEG_PATH, or `ffmpeg` on the PATH).
process.env.KC_YOUTUBE_STANDIN = "1";
const shape = process.argv[2] === "wide" ? "wide" : "portrait";
const level = ["calm", "juicy", "spicy", "unhinged"].includes(process.argv[3] ?? "")
  ? process.argv[3]
  : "unhinged";
const base = process.env.KC_URL || "http://localhost:4173/";
process.env.KC_URL = `${base.split("?")[0]}?feel=${level}`;
const fs = await import("node:fs");
const { fileURLToPath } = await import("node:url");
const { launch, startFirstLevel, sleep } = await import("./harness.mjs");
const { playToReport, geometryFromCanvas } = await import("./solver.mjs");

const out = new URL("../../releases/clips/", import.meta.url);
fs.mkdirSync(out, { recursive: true });
const file = new URL(`feel-${shape}-${level}.mp4`, out);
const { browser, page } = await launch({ nameCard: true });
await page.setViewport(
  shape === "wide"
    ? { width: 1920, height: 1080, deviceScaleFactor: 1 }
    : { width: 1080, height: 1920, deviceScaleFactor: 1 },
);
await startFirstLevel(page);
await sleep(1200);
const rec = await page.screencast({
  path: fileURLToPath(file),
  speed: 1,
  ...(process.env.FFMPEG_PATH ? { ffmpegPath: process.env.FFMPEG_PATH } : {}),
});
// the solver's aim points follow the real board, whatever the window
const geom = await geometryFromCanvas(page);
const played = await playToReport(page, geom ? { geom } : {});
await sleep(1500);
await rec.stop();
await browser.close();
console.log(played.ok ? "CLIP DONE" : "CLIP: the dish did not finish", fileURLToPath(file));
process.exit(played.ok ? 0 : 1);
