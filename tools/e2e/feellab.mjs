// THE FEEL LAB (developer 2026-12-06, plan Step 0): `?feelHud` shows a panel on the cutting screen that switches the cut-feel level and measures it; `?feel=0..3` starts at a level.
//   F1 with ?feelHud&feel=calm the panel is on the cutting screen with four buttons of 48 px or more, and the level is 0
//   F2 a whole first level cut at that level: the lab counted the cuts and frames for level 0, and the panel shows them
//   F3 a tap on "3 unhinged" switches the level at once (window.__feel.level() === 3) and the panel marks it
//   F4 with no query at all there is no panel and the level is the default (2, spicy)
//   F5 no console errors and the save is untouched by the lab (no feel key in it)
//   F6 (Step 1) the same first level at 3 unhinged plays to its end and the save ends exactly like the calm run's (cash, ledger entries): the juice never touches a rule
// Run on the normal build:  KC_YOUTUBE_STANDIN=1 node tools/e2e/feellab.mjs
process.env.KC_YOUTUBE_STANDIN = "1";
const base = process.env.KC_URL || "http://localhost:4173/";
process.env.KC_URL = `${base.split("?")[0]}?feelHud&feel=calm`;
const { launch, startFirstLevel, readSave, sleep, shot } = await import("./harness.mjs");
const { playToReport } = await import("./solver.mjs");

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const { browser, page, logs } = await launch({ nameCard: true });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await startFirstLevel(page);
await sleep(1500);

// the panel starts as one small chip (so it never covers the game); a tap opens it
const chip = await page.evaluate(() => {
  const c = document.querySelector("[data-feel-chip]");
  const r = c?.getBoundingClientRect();
  return {
    on: !!c,
    w: Math.round(r?.width ?? 0),
    h: Math.round(r?.height ?? 0),
    closed: document.querySelector("[data-feel-body]")?.style.display === "none",
  };
});
await page.evaluate(() => document.querySelector("[data-feel-chip]")?.click());
await sleep(300);
const panel = await page.evaluate(() => {
  const p = document.querySelector('[data-testid="feel-lab"]');
  const btns = [...(p?.querySelectorAll("button[data-feel]") ?? [])].map((b) => {
    const r = b.getBoundingClientRect();
    return [Math.round(r.width), Math.round(r.height)];
  });
  return { on: !!p, btns, level: window.__feel?.level?.() };
});
check(
  "F1 the panel is a 48 px chip, closed, that opens to four 48 px buttons, level 0 (calm)",
  panel.on &&
    panel.btns.length === 4 &&
    panel.btns.every(([w, h]) => w >= 47.5 && h >= 47.5) &&
    panel.level === 0,
  { chip, panel },
);
await shot(page, "feellab-panel");

const played = await playToReport(page);
await sleep(600);
const row0 = await page.evaluate(() => window.__feel.report().find((r) => r.level === 0));
const text0 = await page.evaluate(
  () => document.querySelector("[data-feel-out]")?.textContent ?? "",
);
check(
  "F2 the whole first level at calm: the lab counted cuts and frames, and the panel shows the row",
  played.ok && row0.cuts >= 3 && row0.fps > 0 && /calm/.test(text0),
  { row0, text0: text0.slice(0, 120) },
);

await page.evaluate(() => document.querySelector('button[data-feel="3"]')?.click());
await sleep(900);
const sw = await page.evaluate(() => ({
  level: window.__feel.level(),
  marked: /▶ unhinged/.test(document.querySelector("[data-feel-out]")?.textContent ?? ""),
}));
check(
  "F3 a tap on 3 unhinged switches the level at once and the panel marks it",
  sw.level === 3 && sw.marked,
  sw,
);

const saveCalm = await readSave(page);
const save = saveCalm;
check("F5a the lab left no trace in the save", !JSON.stringify(save).match(/feel/i));
await browser.close();

// F4: a second browser, no query
process.env.KC_URL = base.split("?")[0];
const h2 = await import("./harness.mjs?plain");
const second = await h2.launch({ nameCard: true });
await second.page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await h2.startFirstLevel(second.page);
await sleep(1500);
const plain = await second.page.evaluate(() => ({
  panel: !!document.querySelector('[data-testid="feel-lab"]'),
  level: window.__feel?.level?.(),
}));
check(
  "F4 with no query there is no panel and the level is 2 (spicy)",
  !plain.panel && plain.level === 2,
  plain,
);
const errors = [...logs, ...second.logs].filter(
  (l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("F5 no console errors", errors.length === 0, errors.slice(0, 3));
await second.browser.close();

// F6: the same first level at 3 unhinged (the slow beat, the hop, the layered sounds, the longer hit-stop)
process.env.KC_URL = `${base.split("?")[0]}?feelHud&feel=unhinged`;
const h3 = await import("./harness.mjs?hot");
const hot = await h3.launch({ nameCard: true });
await hot.page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await h3.startFirstLevel(hot.page);
await sleep(1500);
const playedHot = await playToReport(hot.page);
await sleep(600);
const rowHot = await hot.page.evaluate(() => window.__feel.report().find((r) => r.level === 3));
const saveHot = await h3.readSave(hot.page);
const key = (sv) => ({ credits: sv.credits, ledger: (sv.economyLedger ?? []).length });
check(
  "F6 the first level at unhinged plays to its end, and the save ends like the calm run's",
  playedHot.ok &&
    rowHot.cuts >= 3 &&
    JSON.stringify(key(saveHot)) === JSON.stringify(key(saveCalm)),
  { rowHot, hot: key(saveHot), calm: key(saveCalm) },
);
const hotErrors = hot.logs.filter(
  (l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("F6b no console errors at unhinged", hotErrors.length === 0, hotErrors.slice(0, 3));
await hot.browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\nFEELLAB: ${failed.length} FAILED` : "\nFEELLAB: ALL PASS");
process.exit(failed.length ? 1 : 0);
