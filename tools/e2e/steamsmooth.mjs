// The kitchen's steam on a phone (bug report 2026-11-29: "it shivers or its frame rate has an issue ... only in mobile browsers"), restaurant build,
// real browser at an iPhone's size with the processor slowed six times. Every screen refresh for three seconds, the first pot's steam is read back:
//   M1 it is redrawn on (nearly) every refresh, not 8 times a second
//   M2 it never jumps: no refresh changes the picture much more than a typical one
//   M3 no console errors
// Prints PASS/FAIL per check and exits 1 on any failure.
import { MOVED_IN_BUSINESS, PAIGE_QUIET, launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
await page.setViewport({
  width: 390,
  height: 844,
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});
await boot(
  page,
  seedSave({
    business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  }),
);
await sleep(2500);
const cdp = await page.createCDPSession();
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
const seen = await page.evaluate(
  () =>
    new Promise((done) => {
      const canvas = document.querySelector('[data-testid="ka-steam"] canvas.ka-film');
      if (!canvas) return done(null);
      const ctx = canvas.getContext("2d");
      let last = null;
      const diffs = [];
      const gaps = [];
      let before = performance.now();
      const start = before;
      const tick = (now) => {
        // the steam's own loop runs in the same refresh, registered earlier, so this reads what that refresh drew
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        if (last) {
          let sum = 0;
          for (let i = 3; i < data.length; i += 16) sum += Math.abs(data[i] - last[i]);
          diffs.push(sum / (data.length / 16));
          gaps.push(now - before);
        }
        before = now;
        last = data.slice();
        if (now - start < 3000) requestAnimationFrame(tick);
        else done({ diffs, gaps });
      };
      requestAnimationFrame(tick);
    }),
);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
await shot(page, "steamsmooth-phone");
if (!seen) check("M1 the steam canvas is on the Kitchen", false);
else {
  const changed = seen.diffs.filter((d) => d > 0).length;
  const sorted = [...seen.diffs].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  // a long refresh (the slowed processor) rightly moves the steam further: compare the change per millisecond
  const rate = seen.diffs.map((d, i) => d / seen.gaps[i]);
  const sortedRate = [...rate].sort((a, b) => a - b);
  const medianRate = sortedRate[Math.floor(sortedRate.length / 2)];
  const worstRate = sortedRate[sortedRate.length - 1];
  const fps = Math.round(1000 / (seen.gaps.reduce((a, b) => a + b, 0) / seen.gaps.length));
  check(
    "M1 the steam changes on nearly every refresh (it used to step 8 times a second)",
    changed >= seen.diffs.length * 0.9,
    { refreshes: seen.diffs.length, changed, fps },
  );
  check(
    "M2 no jump: the fastest change is close to the typical one",
    medianRate > 0 && worstRate <= medianRate * 3.5,
    {
      medianChange: +median.toFixed(2),
      medianRate: +medianRate.toFixed(4),
      worstRate: +worstRate.toFixed(4),
    },
  );
}
const errors = logs.filter((l) => /^(error|pageerror)/.test(l));
check("M3 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} FAILED` : "\nSTEAM SMOOTH E2E: ALL PASS");
process.exit(failed ? 1 : 0);
