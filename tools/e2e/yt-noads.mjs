// YouTube build: a returning player and a missing / refused ad (checklist 2.5 and 2.6; YouTube Monetization 2.1: nothing blocks progress).
//   N1 a returning player with today's gift due sees the gift within 3 s of the page opening (4x slower CPU)
//   N2 with the ad function MISSING, tapping "Watch" ends in a plain "no ad" state: the sheet stays usable, the wallet is unchanged, no console error
//   N3 the free "Take" still pays exactly once (one ledger entry) and "Later"/close always works
//   N4 with the ad REFUSED (promise rejects) the same holds
// Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/yt-noads.mjs   (vite preview on :4173)
import { launch, boot, seedSave, sleep, readSave, text, shot, GAME_URL } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const client = await page.createCDPSession();
await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

const returning = () =>
  seedSave({
    economyLedger: [],
    levelProgress: {
      currentLevelId: "level-10",
      highestUnlockedLevelId: "level-10",
      completedLevelIds: Array.from({ length: 9 }, (_, i) => `level-${i + 1}`),
    },
  });

// N1: time to the gift
{
  await boot(page, returning());
  const t0 = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page
    .waitForFunction(
      () => document.querySelector('[data-testid="kitchen-gift"][data-state="ready"]') !== null,
      { timeout: 15000 },
    )
    .catch(() => {});
  const ms = Date.now() - t0;
  const seen = await page.evaluate(
    () => document.querySelector('[data-testid="kitchen-gift"][data-state="ready"]') !== null,
  );
  check(
    "N1 the Kitchen's Daily gift card, ready to open, is on screen within 3 s of opening (4x slower CPU)",
    seen && ms < 3000,
    { ms },
  );
  await shot(page, "noads-1");
}

async function press(re) {
  return page.evaluate((src) => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      new RegExp(src).test(x.textContent.trim()),
    );
    if (b) b.click();
    return !!b;
  }, re.source);
}

for (const mode of ["missing", "refused"]) {
  await boot(page, returning());
  await page.evaluate((m) => {
    if (m === "missing") delete window.ytgame.ads.requestRewardedAd;
    else window.ytgame.ads.requestRewardedAd = () => Promise.reject(new Error("no ad"));
  }, mode);
  await page
    .waitForSelector('[data-testid="kitchen-gift"][data-state="ready"]', { timeout: 15000 })
    .catch(() => {});
  // Paige's tour cards (Market, Inventory, ...) come one at a time: put each away.
  for (let i = 0; i < 8; i++) {
    if (!(await press(/^Later$/))) break;
    await sleep(700);
  }
  await page.click('[data-testid="kitchen-gift"]').catch(() => {});
  await sleep(600);
  await shot(page, `noads-${mode}`);
  const before = (await readSave(page)).credits;
  const pressed = await press(/^📺 Watch/);
  await sleep(1500);
  const body = await text(page);
  const after = await readSave(page);
  check(
    `N2 (${mode}) the ad button gives a plain answer, wallet unchanged, sheet still usable`,
    pressed && after.credits === before && /Take \$/.test(body),
    { pressed, before, after: after.credits, head: body.replace(/\s+/g, " ").slice(0, 160) },
  );
  const took = await press(/^Take \$/);
  await sleep(1200);
  const s2 = await readSave(page);
  const gifts = s2.economyLedger.filter((e) => /daily-gift/.test(e.description || "")).length;
  check(
    `N3 (${mode}) the free Take pays once, one ledger entry`,
    took && s2.credits > before && gifts === 1,
    { took, gifts, credits: s2.credits },
  );
}
const errs = logs.filter(
  (l) =>
    /error/i.test(l.type || l) && !/favicon|Failed to load resource/i.test(String(l.text || l)),
);
check("N5 no console errors", errs.length === 0, errs.slice(0, 3));
await browser.close();
const bad = results.filter((r) => !r.ok).length;
console.log(bad ? `\n${bad} FAILED` : `\nALL ${results.length} PASS`);
process.exit(bad ? 1 : 0);
