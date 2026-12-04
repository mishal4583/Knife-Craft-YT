// After Level 1's serve in the YouTube build, Paige offers Quick Cut (checklist 3.1): she is met, then her first tips come one at a time; the Quick Cut tip appears,
// "Take me there" opens Quick Cut, and nothing is required or blocking. Needs KC_YOUTUBE_STANDIN=1 and the default build.
import { launch, startFirstLevel, sleep, clickButton, sweepCash, text, shot, readSave, openSection } from "./harness.mjs";
import { playToReport } from "./solver.mjs";
const results = [];
const check = (id, ok, detail) => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail)); };
const { browser, page } = await launch();
await startFirstLevel(page);
await playToReport(page);
await clickButton(page, /^Continue$/); await sleep(900);
await clickButton(page, /^Serve to /); await sleep(3500);
await sweepCash(page);
await clickButton(page, /^(Next Customer|Back to Kitchen)$/).catch(() => null);
await sleep(2500);
let offered = false;
const seen = [];
// answer whatever card is up (the title card, Paige's lines); a card that is the Quick Cut offer ends the loop
async function dismissUntilOffer(rounds) {
  for (let i = 0; i < rounds && !offered; i++) {
    const t = (await text(page)).replace(/\s+/g, " ");
    if (/quick warm-up/i.test(t)) { offered = true; return; }
    seen.push(t.replace(/CITY RANKING.*?Inventory/, "").slice(0, 90));
    await page.evaluate(() => {
      const btns = [...document.querySelectorAll("button")];
      const x = document.querySelector('button[aria-label="Close"]'); if (x) { x.click(); return; }
      for (const re of [/^Hire Paige/, /^Keep going/, /^Later/, /^Got it/, /^OK/]) { const b = btns.find((y) => re.test(y.textContent.trim())); if (b) { b.click(); return; } }
      document.querySelector('[data-testid="assistant-hire"]')?.click();
      document.querySelector('[data-testid="assistant-next"]')?.click();
    });
    await sleep(1300);
  }
}
const tab = (name) => openSection(page, name);
await dismissUntilOffer(8);
// Paige gives one tip per screen visit: visit the Market and come back, a few times
for (let v = 0; v < 4 && !offered; v++) {
  await tab("Market"); await sleep(1200);
  await tab("Kitchen"); await sleep(1800);
  await dismissUntilOffer(6);
}
const st = await readSave(page);
console.log("assistant", JSON.stringify(st.business.assistant ?? null), "completed", st.levelProgress.completedLevelIds.length);
await shot(page, "qcoffer");
check("Q1 Paige offers Quick Cut after the first serve", offered, seen);
if (offered) {
  // her offer has two lines: Next, then "Go there"
  for (let i = 0; i < 4 && !(await page.$('[data-testid="assistant-go"]')); i++) {
    await page.evaluate(() => document.querySelector('[data-testid="assistant-next"]')?.click());
    await sleep(900);
  }
  const go = await page.evaluate(() => { const b = document.querySelector('[data-testid="assistant-go"]'); b?.click(); return !!b; });
  await sleep(1500);
  check("Q2 'Go there' opens Quick Cut", go && (await page.$('[data-testid="quick-cut"]')) !== null);
}
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
