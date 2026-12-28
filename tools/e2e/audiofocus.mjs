// The game is silent when it is not on screen, and never takes the phone's audio for itself (developer 2026-12-28).
//   On the GitHub test page's build (VITE_WEB_TEST_PAGE=1, no KC_YOUTUBE_STANDIN): another tab in front, then the window minimised -> the audio output stops; back -> it plays.
//   On the YouTube build (KC_YOUTUBE_STANDIN=1): the same through ytgame's onPause / onResume, and a hidden page alone does nothing (YouTube decides).
//   Both: no <audio>, no film with sound; Settings' Music off leaves the effects on.
// "Plays" = the AudioContext runs and its clock moves; "silent" = it is suspended and its clock stands still. Prints PASS/FAIL per check, exits 1 on any failure.
import {
  GAME_URL,
  MOVED_IN_BUSINESS,
  boot,
  launch,
  seedSave,
  setPlatformPause,
  sleep,
} from "./harness.mjs";

const YT = !!process.env.KC_YOUTUBE_STANDIN;
let bad = 0;
const check = (id, ok, detail) => {
  if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page } = await launch({});
await page.evaluateOnNewDocument(() => {
  const Real = window.AudioContext;
  window.__ctxs = [];
  window.AudioContext = class extends Real {
    constructor(...a) {
      super(...a);
      window.__ctxs.push(this);
    }
  };
});
// KC_FRESH=1 (and always on the test page): a new player, whose first screen is the cutting board (Phaser); otherwise the Kitchen.
if (YT && !process.env.KC_FRESH) await boot(page, seedSave({ business: MOVED_IN_BUSINESS }));
else {
  await page.goto(GAME_URL, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#root canvas", { timeout: 45000 });
  await sleep(2500);
}
await page.mouse.click(5, 5);
await sleep(2500);
const audio = async () => {
  const read = () =>
    page.evaluate(() => ({
      states: window.__ctxs.map((c) => c.state),
      t: Math.max(0, ...window.__ctxs.map((c) => c.currentTime)),
      hidden: document.hidden,
    }));
  const a = await read();
  await sleep(400);
  const b = await read();
  return { states: b.states, moved: +(b.t - a.t).toFixed(2), hidden: b.hidden };
};
const plays = (a) => a.states.length === 1 && a.states[0] === "running" && a.moved > 0.2;
const silent = (a) => a.states.every((s) => s === "suspended") && a.moved === 0;

const first = await audio();
check("A1 after the first tap the game's sound runs", plays(first), first);

if (YT) {
  await setPlatformPause(page, true);
  await sleep(1300);
  const paused = await audio();
  check("B1 YouTube pauses the game: the audio output stops", silent(paused), paused);
  await page.mouse.click(5, 5);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await sleep(300);
  const poked = await audio();
  check("B2 a tap or a focus does not wake it", silent(poked), poked);
  await setPlatformPause(page, false);
  await sleep(700);
  const back = await audio();
  check("B3 YouTube resumes the game: the sound is back", plays(back), back);
}
{
  const other = await browser.newPage();
  await other.goto("about:blank");
  await other.bringToFront();
  await sleep(1800);
  const away = await audio();
  if (YT)
    check(
      "C1 a hidden page alone changes nothing here (only YouTube decides)",
      away.hidden && plays(away),
      away,
    );
  else check("C1 another tab in front: silent", away.hidden && silent(away), away);
  await page.bringToFront();
  await other.close();
  await sleep(900);
  const back = await audio();
  check("C2 back on the game's tab: the sound plays", !back.hidden && plays(back), back);
}
if (!YT) {
  const cdp = await page.createCDPSession();
  const { windowId } = await cdp.send("Browser.getWindowForTarget");
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "minimized" } });
  await sleep(1800);
  const small = await audio();
  check("D1 the window minimised: silent", small.hidden && silent(small), small);
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
  await sleep(900);
  const back = await audio();
  check("D2 the window back: the sound plays", !back.hidden && plays(back), back);
}
const loud = await page.evaluate(
  () => [...document.querySelectorAll("audio, video")].filter((m) => !m.muted).length,
);
check("E1 no media element with sound (it would pause the player's own music)", loud === 0, loud);
await browser.close();
console.log(bad ? `AUDIO FOCUS: ${bad} FAILURE(S)` : "AUDIO FOCUS: ALL PASS");
process.exit(bad ? 1 : 0);
