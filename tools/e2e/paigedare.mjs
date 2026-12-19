// PAIGE'S NOTEBOOK: TODAY'S DARE (developer 2026-12-19: "add a section for dare in the paige notebook, to view what the dare is, progress of the dare and all those necessary things"), restaurant build:
//   N1 an offered dare shows in the notebook: its title, what it asks, how it counts, the prize, "On offer", and two 48 px buttons
//   N2 "Take the dare" there saves it (business.chefRecord.challenge accepted, today), the chip says "Taken", the buttons go and no money moves
//   N3 a taken run dare shows its progress bar and "2 of 5 dishes in a row"
//   N4 a won dare shows the win line with its Reputation; "Not today" there saves declined and says skipped
//   N5 before the dares open there is no dare section
//   N6 it fits 320x568, 390x844 and a phone on its side (844x390): no sideways scroll, the section inside the page, buttons 48 px; no console errors
// Run on the normal build:  KC_YOUTUBE_STANDIN=1 node tools/e2e/paigedare.mjs
process.env.KC_YOUTUBE_STANDIN = "1";
const { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, shot, readSave } =
  await import("./harness.mjs");

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const now = new Date();
const TODAY = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const saveAt = (completed, chefRecord = {}) => {
  const s = seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: { hired: true, seen: [], tipsOff: true },
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      staff: { hiredRoles: ["server", "cashier"] },
      calendar: { businessDay: 7 },
      chefRecord: { darePopupDay: TODAY, ...chefRecord },
    },
    credits: 500_000,
    levelProgress: {
      currentLevelId: `level-${completed + 1}`,
      highestUnlockedLevelId: `level-${completed + 1}`,
      completedLevelIds: Array.from({ length: completed }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
  s.version = 3;
  return s;
};
const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const click = async (sel, wait = 400) => {
  const ok = await page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return false;
    e.click();
    return true;
  }, sel);
  await sleep(wait);
  return ok;
};
const openBook = async () => {
  await page.waitForSelector('[data-testid="ask-paige"]', { timeout: 15000 }).catch(() => null);
  await click('[data-testid="ask-paige"]', 700);
};
const read = () =>
  page.evaluate(() => {
    const sec = document.querySelector('[data-testid="paige-dare"]');
    const txt = (id) =>
      document.querySelector(`[data-testid="${id}"]`)?.textContent?.trim() ?? null;
    const box = (id) => {
      const r = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect();
      return r ? [Math.round(r.width), Math.round(r.height)] : null;
    };
    const page = document.querySelector(".pn-page")?.getBoundingClientRect();
    const r = sec?.getBoundingClientRect();
    return {
      has: !!sec,
      status: sec?.getAttribute("data-status") ?? null,
      id: sec?.getAttribute("data-dare") ?? null,
      text: sec?.textContent ?? "",
      chip: txt("paige-dare-status"),
      ask: txt("paige-dare-ask"),
      progress: txt("paige-dare-progress"),
      won: txt("paige-dare-won"),
      take: box("paige-dare-take"),
      decline: box("paige-dare-decline"),
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
      inPage: !!(r && page && r.left >= page.left - 1 && r.right <= page.right + 1),
      bookOpen: !!document.querySelector('[data-testid="paige-notebook"]'),
    };
  });

// N1, N2: a day with an offered dare
await boot(page, saveAt(8));
await openBook();
const n1 = await read();
await shot(page, "paigedare-1-offered");
check(
  "N1 an offered dare is in the notebook: title, ask, how it counts, the prize, On offer, two 48 px buttons",
  n1.bookOpen &&
    n1.has &&
    n1.status === "offered" &&
    n1.chip === "On offer" &&
    !!n1.ask &&
    /Counts|Only surprise/.test(n1.text) &&
    /Win: \+\d+ Reputation/.test(n1.text) &&
    n1.take?.[1] >= 47.5 &&
    n1.decline?.[1] >= 47.5,
  n1,
);
const credits0 = (await readSave(page)).credits;
await click('[data-testid="paige-dare-take"]', 900);
const n2 = await read();
const s2 = await readSave(page);
await shot(page, "paigedare-2-taken");
check(
  "N2 'Take the dare' in the notebook saves it for today, the chip says Taken, the buttons go, no money moves",
  n2.status === "accepted" &&
    n2.chip === "Taken" &&
    !n2.take &&
    !n2.decline &&
    s2.business.chefRecord?.challenge?.state === "accepted" &&
    s2.business.chefRecord?.challenge?.day === TODAY &&
    s2.credits === credits0,
  { n2: { status: n2.status, chip: n2.chip }, ch: s2.business.chefRecord?.challenge },
);

// N3: a taken run dare with progress
await boot(
  page,
  saveAt(8, { challenge: { day: TODAY, id: "no-mercy", state: "accepted", progress: 2 } }),
);
await openBook();
const n3 = await read();
await shot(page, "paigedare-3-progress");
check(
  "N3 a taken run dare shows 'Cut 5 dishes in a row…' with 2 of 5 dishes in a row",
  n3.id === "no-mercy" &&
    n3.status === "accepted" &&
    /2 of 5 dishes in a row/.test(n3.progress ?? "") &&
    /Cut 5 dishes in a row/.test(n3.ask ?? "") &&
    !/plate/i.test(n3.text),
  n3,
);

// N4: won, and declined
await boot(
  page,
  saveAt(8, {
    challenge: { day: TODAY, id: "clean-cut", state: "won", progress: 1 },
    daresWon: 3,
  }),
);
await openBook();
const n4 = await read();
check(
  "N4a a won dare shows the win line with its Reputation and the dares won so far",
  n4.status === "won" &&
    /Dare won! \+\d+ Reputation/.test(n4.won ?? "") &&
    /Dares won so far: 3/.test(n4.text),
  n4,
);
await boot(page, saveAt(8));
await openBook();
await click('[data-testid="paige-dare-decline"]', 900);
const n4b = await read();
const s4 = await readSave(page);
check(
  "N4b 'Not today' in the notebook saves declined and says skipped",
  n4b.status === "declined" &&
    n4b.chip === "Skipped" &&
    /Skipped for today/.test(n4b.text) &&
    s4.business.chefRecord?.challenge?.state === "declined",
  n4b,
);

// N5: before the dares open
await boot(page, saveAt(2));
await openBook();
const n5 = await read();
check("N5 before the dares open there is no dare section", n5.bookOpen && !n5.has, n5);

// N6: sizes
const sizes = [
  [320, 568],
  [390, 844],
  [844, 390],
];
const fits = [];
for (const [w, h] of sizes) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, saveAt(8));
  await openBook();
  const r = await read();
  await shot(page, `paigedare-6-${w}x${h}`);
  fits.push({ w, h, has: r.has, sideways: r.sideways, inPage: r.inPage, take: r.take });
}
check(
  "N6 it fits 320x568, 390x844 and 844x390: present, no sideways scroll, inside the page, buttons 48 px",
  fits.every(
    (f) => f.has && !f.sideways && f.inPage && f.take && f.take[1] >= 47.5 && f.take[0] >= 47.5,
  ),
  fits,
);

const errors = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l));
check("N7 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
