// Bug report 2026-11-29 (the dare as a popup with the chef, the developer's mock-up), restaurant build, in a real browser.
//   P1 on the Kitchen, a moment after it is calm, today's new dare opens as a popup: the rival chef's own portrait and name, the dare, both
//      buttons and a close; on screen with 48 px buttons and no sideways scroll at 8 phone and wide sizes.
//   P2 the close puts it away: the dare stays on offer under View Details, and it does not come back after a reload.
//   P3 "Take the dare" saves it as accepted; "Not today" as declined; neither shows the popup again; no money moves.
//   P4 below Level 6 there is no popup; no console errors.
// Screenshots: out/darepopup-<w>x<h>.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  launch,
  boot,
  seedSave,
  MOVED_IN_BUSINESS,
  clickButton,
  sleep,
  readSave,
  shot,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const saveAt = (level) =>
  seedSave({
    credits: 5_000_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: { hired: true, seen: [], tipsOff: true },
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      staff: { hiredRoles: ["server", "cashier", "line-cook", "head-chef", "manager"] },
      chefRecord: {},
    },
    levelProgress: {
      currentLevelId: `level-${level}`,
      highestUnlockedLevelId: `level-${level}`,
      completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page, logs } = await launch();
const popup = () =>
  page.evaluate(() => {
    const p = document.querySelector('[data-testid="dare-popup"]');
    if (!p) return null;
    const box = (s) => p.querySelector(s)?.getBoundingClientRect() ?? null;
    const inside = (r) =>
      !!r &&
      r.left >= -0.5 &&
      r.right <= innerWidth + 0.5 &&
      r.top >= -0.5 &&
      r.bottom <= innerHeight + 0.5;
    const buttons = ["take", "decline", "close"].map((k) => box(`[data-testid="dare-popup-${k}"]`));
    const portrait = p.querySelector("img[data-portrait]");
    return {
      dare: p.dataset.dare,
      rival: p.dataset.rival,
      heading: p.querySelector('[data-testid="dare-popup-heading"]')?.textContent ?? "",
      say: p.querySelector('[data-testid="dare-popup-say"]')?.textContent ?? "",
      ask: p.querySelector('[data-testid="dare-popup-ask"]')?.textContent ?? "",
      portrait: portrait ? portrait.complete && portrait.naturalWidth > 0 : null,
      portraitOn:
        !!portrait &&
        portrait.getBoundingClientRect().height >= 100 &&
        inside(portrait.getBoundingClientRect()),
      buttons: buttons.map((r) => (r ? [Math.round(r.width), Math.round(r.height)] : null)),
      buttonsOn: buttons.every(inside),
      headingOn: inside(box('[data-testid="dare-popup-heading"]')),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
// The popup waits for any other card: Paige's guide to the next step asks first, so it is put off with her own "Later".
let guideAsked = false;
const waitPopup = async () => {
  for (let i = 0; i < 30; i++) {
    if (await page.$('[data-testid="dare-popup"]')) return;
    const later = await page.evaluate(() => {
      const b = [...document.querySelectorAll("button")].find(
        (x) => x.textContent.trim() === "Later",
      );
      b?.click();
      return !!b;
    });
    guideAsked ||= later;
    await sleep(600);
  }
};
const money = (s) => [s.credits, s.economyLedger.length];

// ---------- P1 ----------
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await boot(page, saveAt(20));
await waitPopup();
await sleep(900);
const seen = {};
for (const [w, h] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [768, 1024],
  [740, 360],
  [844, 390],
  [1280, 720],
  [1815, 867],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(600);
  seen[`${w}x${h}`] = await popup();
  await shot(page, `darepopup-${w}x${h}`);
}
check(
  "P1 the popup shows the rival chef (portrait and name), the dare and its three buttons, on screen with 48 px targets at 8 sizes",
  Object.values(seen).every(
    (p) =>
      p &&
      !!p.rival &&
      /^A Dare from\s?Chef \S+!$/.test(p.heading) &&
      p.say.length > 10 &&
      p.ask.length > 6 &&
      // the chef is always in the picture, on the smallest phone too
      p.portrait === true &&
      p.portraitOn &&
      p.buttons.every((b) => b && b[0] >= 47.5 && b[1] >= 47.5) &&
      p.buttonsOn &&
      p.headingOn &&
      p.overflow <= 0,
  ),
  seen,
);

// ---------- P1b ----------
// NEW (bug report 2026-11-29: "the dare screen uses cartoonish chef photo"; and its words): at Level 6, where dares start (before the city ranking
// names anyone), the popup still has a painted chef and no chef emoji, and nothing in it speaks of plates.
await page.setViewport({ width: 393, height: 710, deviceScaleFactor: 1 });
await boot(page, saveAt(6));
await waitPopup();
await sleep(900);
const atSix = await popup();
const atSixText = await page.evaluate(
  () => document.querySelector('[data-testid="dare-popup"]')?.textContent ?? "",
);
await shot(page, "darepopup-level6-393x710");
check(
  "P1b at Level 6 the popup shows a painted chef (no chef emoji) and says nothing of plates",
  !!atSix &&
    atSix.portrait === true &&
    atSix.portraitOn &&
    atSix.buttonsOn &&
    /^A Dare from\s?Chef \S+!$/.test(atSix.heading) &&
    !atSixText.includes("\u{1F468}") &&
    !/plate/i.test(atSixText),
  { atSix, text: atSixText.slice(0, 200) },
);

// ---------- P2: close ----------
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await sleep(500);
const m0 = money(await readSave(page));
await page.click('[data-testid="dare-popup-close"]');
await sleep(1200);
const closed = await readSave(page);
const gone = (await popup()) === null;
await clickButton(page, /View Details/).catch(() => null);
await sleep(700);
const row = await page.evaluate(
  () => document.querySelector('[data-testid="kitchen-dare"]')?.getAttribute("data-status") ?? null,
);
await boot(page, closed);
await waitPopup();
const again = await popup();
check(
  "P2 closing puts it away for the day (also after a reload); the dare is still on offer under View Details",
  gone &&
    row === "offered" &&
    again === null &&
    !closed.business.chefRecord.challenge &&
    JSON.stringify(money(closed)) === JSON.stringify(m0),
  { gone, row, again, rec: closed.business.chefRecord },
);

// ---------- P3: take / not today ----------
const answers = {};
for (const choice of ["take", "decline"]) {
  await boot(page, saveAt(20));
  await waitPopup();
  await sleep(700);
  const before = money(await readSave(page));
  await page.click(`[data-testid="dare-popup-${choice}"]`);
  await sleep(2800);
  const s = await readSave(page);
  answers[choice] = {
    state: s.business.chefRecord.challenge?.state ?? null,
    popup: (await popup()) !== null,
    money: JSON.stringify(money(s)) === JSON.stringify(before),
  };
}
check(
  "P3 'Take the dare' saves it accepted, 'Not today' declined; the popup does not return and no money moves",
  answers.take.state === "accepted" &&
    answers.decline.state === "declined" &&
    !answers.take.popup &&
    !answers.decline.popup &&
    answers.take.money &&
    answers.decline.money,
  answers,
);

// ---------- P4 ----------
await boot(page, saveAt(5));
await sleep(4500);
const early = await popup();
const errors = logs.filter((l) => /^(error|pageerror)/.test(l) && !/bridge|favicon|ERR_/.test(l));
check("P4 no popup below Level 6, and no console errors", early === null && errors.length === 0, {
  early,
  errors: errors.slice(0, 5),
});
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(
  failed.length ? `\nDARE POPUP E2E: ${failed.length} FAILURE(S)` : "\nDARE POPUP E2E: ALL PASS",
);
process.exit(failed.length ? 1 : 0);
