// THE YOUTUBE / MEDIACUBE BUILD INSIDE A STAND-IN PLAYABLES ENVIRONMENT (developer 2026-12-04).
// The harness answers https://www.youtube.com/game_api/v1 with a stand-in `ytgame` (KC_YOUTUBE_STANDIN=1) that records its calls in window.__yt.
//   Y1 firstFrameReady is the FIRST SDK call (the loading screen is up)
//   Y2 loadData runs, and gameReady is called exactly once and only after it (the first screen is interactive)
//   Y3 no saveData was refused for coming before loadData
//   Y4 the platform is the adapter (window.bridge.platform.id === "youtube") and the seeded save arrived through loadData (Level 12)
//   Y5 the game asks for nothing outside its own host except www.youtube.com
//   Y6 a save written through the game reaches saveData as ONE string under 3 MiB, and survives a reload
//   Y7 no console errors and no page errors
// Run from the repo root on the normal build:  KC_YOUTUBE_STANDIN=1 node tools/e2e/youtube.mjs
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep } from "./harness.mjs";

process.env.KC_YOUTUBE_STANDIN = "1";
const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const save = seedSave({
  credits: 4265.42,
  business: { ...MOVED_IN_BUSINESS },
  levelProgress: {
    currentLevelId: "level-12",
    highestUnlockedLevelId: "level-12",
    completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});

const { browser, page, logs } = await launch();
const hosts = new Set();
page.on("request", (r) => {
  try {
    const u = new URL(r.url());
    if (u.protocol.startsWith("http")) hosts.add(u.host);
  } catch {}
});
try {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
  await boot(page, save);
  await sleep(2500);
  const yt = await page.evaluate(() => ({ ...window.__yt }));
  check("Y1 firstFrameReady is the first SDK call", yt.log[0] === "firstFrameReady", yt.log);
  const ld = yt.log.indexOf("loadData");
  const gr = yt.log.indexOf("gameReady");
  check(
    "Y2 loadData, then gameReady exactly once",
    ld > -1 && gr > ld && yt.log.filter((x) => x === "gameReady").length === 1,
    yt.log,
  );
  check("Y3 no save came before loadData", yt.loadedBeforeSave === true);
  const info = await page.evaluate(async () => ({
    id: window.bridge?.platform?.id,
    raw: (await window.bridge.storage.get(["knifecraft_save"]))[0],
  }));
  const saved = info.raw ? JSON.parse(info.raw) : null;
  check(
    "Y4 the adapter is the platform and the seeded save arrived (Level 12)",
    info.id === "youtube" && saved?.levelProgress?.currentLevelId === "level-12",
    { id: info.id, level: saved?.levelProgress?.currentLevelId },
  );
  const own = new URL(page.url()).host;
  const other = [...hosts].filter((h) => h !== own && h !== "www.youtube.com");
  check("Y5 no host besides the game's own and www.youtube.com", other.length === 0, other);

  // Y6: a real save through the game's own storage path, then a reload
  await page.evaluate(async () => {
    const [raw] = await window.bridge.storage.get(["knifecraft_save"]);
    const s = JSON.parse(raw);
    s.credits = (s.credits ?? 0) + 1;
    await window.bridge.storage.set(["knifecraft_save"], [JSON.stringify(s)]);
  });
  const afterSave = await page.evaluate(() => window.__yt.saved.slice());
  check(
    "Y6a a save reaches saveData as one string under 3 MiB",
    afterSave.length >= 1 && afterSave.every((n) => n < 3 * 1024 * 1024),
    afterSave,
  );
  const credits = JSON.parse(info.raw).credits + 1;
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForFunction(() => document.querySelectorAll("button").length > 3, {
    timeout: 20000,
  });
  const back = await page.evaluate(async () => {
    const [raw] = await window.bridge.storage.get(["knifecraft_save"]);
    return JSON.parse(raw).credits;
  });
  check("Y6b the saved state is what the game loads after a reload", back === credits, {
    back,
    credits,
  });
  const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/favicon/i.test(l));
  check("Y7 no console errors and no page errors", errors.length === 0, errors.slice(0, 4));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? "\nYOUTUBE E2E: ALL PASS" : `\nYOUTUBE E2E: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
