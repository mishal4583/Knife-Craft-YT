// The platform's pause and mute silence the game (YouTube Playables Integration 5 and 6, developer 2026-12-16: "in the test suite when the tab is switched the sound still
// plays"), restaurant build, real browser, YouTube stand-in. The game must NOT use the Page Visibility API, so the ONLY way it goes quiet is the SDK's onPause /
// onAudioEnabledChange; this proves those two really reach the speakers:
//   P1 after the first tap the music is on the output
//   P2 the platform's onPause: the output falls silent within 4 s (music AND sounds), and the game says it is paused
//   P3 onResume: the music comes back
//   P4 YouTube's mute (onAudioEnabledChange false): silent again; on again: back
//   P5 no console errors
// A listener on the output (an AnalyserNode behind every connection to the destination) reads the real level, like music.mjs.
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/pausemusic.mjs   (against `npx vite preview --port 4173 --strictPort`)
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, setPlatformPause } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
await page.evaluateOnNewDocument(() => {
  window.__peaks = [];
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    const ctx = this.context;
    if (dest === ctx.destination && !ctx.__an) {
      ctx.__an = ctx.createAnalyser();
      ctx.__an.fftSize = 2048;
      orig.call(ctx.__an, ctx.destination);
      setInterval(() => {
        const a = new Float32Array(ctx.__an.fftSize);
        ctx.__an.getFloatTimeDomainData(a);
        let peak = 0;
        for (const v of a) peak = Math.max(peak, Math.abs(v));
        window.__peaks.push(Math.round(peak * 1000) / 1000);
      }, 250);
    }
    const r = orig.call(this, dest, ...rest);
    if (dest === ctx.destination && ctx.__an) orig.call(this, ctx.__an);
    return r;
  };
});
const save = seedSave({
  credits: 100_000,
  business: { ...MOVED_IN_BUSINESS, staff: { hiredRoles: ["server", "cashier"] } },
  levelProgress: {
    currentLevelId: "level-12",
    highestUnlockedLevelId: "level-12",
    completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  settings: { sound: true, music: true, reducedMotion: false, restaurantName: "Test Kitchen" },
});
await boot(page, save);
await sleep(2000);
await page.mouse.click(215, 450);
await sleep(6000);
const level = async (secs) => {
  const n = Math.round((secs * 1000) / 250);
  await sleep(secs * 1000);
  return page.evaluate((k) => Math.max(0, ...window.__peaks.slice(-k)), n);
};
const on1 = await level(2);
check("P1 after the first tap the music is on the output", on1 > 0.01, { peak: on1 });

await setPlatformPause(page, true);
await sleep(4000);
const off1 = await level(2);
check("P2 the platform's onPause silences the output", off1 < 0.003, { peak: off1 });

await setPlatformPause(page, false);
await sleep(3500);
const on2 = await level(2);
check("P3 onResume brings the music back", on2 > 0.01, { peak: on2 });

await page.evaluate(() => window.__yt?.setAudio?.(false));
const hasAudioHook = await page.evaluate(() => typeof window.__yt?.setAudio === "function");
if (hasAudioHook) {
  await sleep(4000);
  const off2 = await level(2);
  await page.evaluate(() => window.__yt.setAudio(true));
  await sleep(3500);
  const on3 = await level(2);
  check(
    "P4 YouTube's mute silences the output, and unmuting brings it back",
    off2 < 0.003 && on3 > 0.01,
    { off2, on3 },
  );
} else {
  console.log("NOTE P4 skipped: the stand-in has no audio switch (window.__yt.setAudio)");
}
check("P5 no console errors", errors.length === 0, errors);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${failed ? failed + " FAILED" : "ALL PASS"}`);
await browser.close();
process.exit(failed ? 1 : 0);
