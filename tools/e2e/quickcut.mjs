// Quick Cut (YouTube build, developer 2026-12-04; src/components/kc/prepRush/PrepRush.tsx mode "quick"). Needs KC_YOUTUBE_STANDIN=1 and the DEFAULT build:
//   Q1 the Order Board has a Quick Cut tile and it opens the screen (no intro card, the run is already going);
//   Q2 swiping across the belt cuts (score goes up) and a perfect streak shows;
//   Q3 doing NOTHING never ends the run early (no fail: misses only reset the combo, no hearts);
//   Q4 it ends by itself after 30 s on a "Nice cutting!" card; Cut again restarts in one tap from 0 on a full clock;
//   Q5 leaving returns to the Kitchen and money, ledger and progress are exactly as they were (only Reputation and the ad count may change);
//   Q6 ?quickCut opens it straight away; fits at 320x568; no page errors.
import { launch, boot, seedSave, readSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const save = seedSave({
  credits: 500,
  levelProgress: {
    currentLevelId: "level-3",
    highestUnlockedLevelId: "level-3",
    completedLevelIds: ["level-1", "level-2"],
  },
  story: { introDone: true, milestoneMask: 127, finaleSeen: false },
});
const hud = () =>
  page.evaluate(() => {
    const root = document.querySelector('[data-testid="quick-cut"]');
    const t = (id) => document.querySelector(`[data-testid="${id}"]`)?.textContent ?? null;
    return {
      on: !!root,
      phase: root?.getAttribute("data-phase") ?? null,
      score: Number((t("rush-score") ?? "").replace(/\D/g, "")),
      time: Number((t("rush-time") ?? "").replace(/\D/g, "")),
      hearts: !!document.querySelector('[data-testid="rush-misses"]'),
      intro: !!document.querySelector('[data-testid="rush-intro"]'),
      streak: t("quick-streak"),
    };
  });
const box = () =>
  page.evaluate(() => {
    const r = document.querySelector('[data-testid="prep-rush-viewport"]').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
async function stroke(x0, y0, x1, y1, steps = 8) {
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
    await sleep(12);
  }
  await page.mouse.up();
}
const swipe = async (fx) => {
  const b = await box();
  const x = b.x + b.w * fx;
  const y = b.y + b.h * 0.42;
  await stroke(x, y - b.h * 0.14, x, y + b.h * 0.14);
};

await page.setViewport({ width: 430, height: 900 });
await boot(page, save);
const saveBefore = JSON.stringify(await readSave(page));
// Quick Cut may give Reputation (3 stars, once a game day); it must never move money, the ledger or progress.
// RULE CHANGE (developer 2026-12-12, "a proper Quick Cut"): it now also SAVES its own progress (best, runs, daily best, streak) in business.quickCut, so that one
// field is left out of the comparison; every other field, money and the ledger included, must still be exactly as it was (tools/e2e/frontdoor.mjs checks the field itself).
const sameButReputation = (before, after) => {
  const strip = (j) => {
    const o = JSON.parse(j);
    delete o.business?.reputation;
    delete o.business?.gameAds;
    delete o.business?.quickCut;
    return JSON.stringify(o);
  };
  return strip(before) === strip(after);
};

// Q1: the tile
await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
await sleep(500);
await page.evaluate(() =>
  [...document.querySelectorAll("button")]
    .find((b) => /^See all orders/.test(b.textContent))
    ?.click(),
);
await sleep(600);
const tile = await page.$('[data-testid="quick-cut-tile"]');
await page.evaluate(() => document.querySelector('[data-testid="quick-cut-tile"]')?.click());
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 15000 });
await sleep(500);
const h1 = await hud();
check(
  "Q1 the board tile opens Quick Cut already running: no intro card, no hearts",
  !!tile && h1.on && h1.phase === "playing" && !h1.intro && !h1.hearts,
  h1,
);

// Q2: swipe
for (let i = 0; i < 30; i++) {
  await swipe(0.45);
  await sleep(160);
}
const h2 = await hud();
check("Q2 swiping across the belt cuts what passes (score goes up)", h2.score > 0, h2);
await shot(page, "quickcut-playing");

// Q3 + Q4: do nothing: no fail
await sleep(3500);
const h3 = await hud();
check("Q3 doing nothing does not end the run (no fail)", h3.phase === "playing" && h3.time > 0, h3);
await page.waitForSelector('[data-testid="rush-results"]', { timeout: 40000 });
const res = await page.evaluate(() =>
  document.querySelector('[data-testid="rush-results"]').innerText.replace(/\s+/g, " "),
);
check(
  "Q4a it ends by itself on a 'Nice cutting!' card with Cut again",
  /Nice cutting!/.test(res) && /Cut again/.test(res) && /Back to the kitchen/.test(res),
  res,
);
await shot(page, "quickcut-results");
// Q4c: the stars, and the optional +10 seconds ad (the stand-in answers `true`): the SAME run goes on with its score, then ends again.
const stars = await page.evaluate(
  () => document.querySelector('[data-testid="quick-stars"]')?.dataset.stars ?? null,
);
const scoreEnd = Number(
  await page.evaluate(() => document.querySelector('[data-testid="rush-final-score"]').textContent),
);
// RULE CHANGE (2026-12-04, the Codex art is in): the stars are pictures now (3 <img>), the count is in data-stars
const starImgs = await page.evaluate(
  () => document.querySelectorAll('[data-testid="quick-stars"] img').length,
);
check("Q4c the result shows its stars", /^[0-3]$/.test(stars ?? "") && starImgs === 3, {
  stars,
  starImgs,
});
const hasExtra = await page.evaluate(() => !!document.querySelector('[data-testid="quick-extra"]'));
await page.evaluate(() => document.querySelector('[data-testid="quick-extra"]')?.click());
await sleep(900);
const h4c = await hud();
check(
  "Q4d '+10 seconds' goes on with the same score and about 10 s left",
  hasExtra && h4c.phase === "playing" && h4c.score >= scoreEnd && h4c.time > 5 && h4c.time <= 10,
  { hasExtra, scoreEnd, h4c },
);
const adLog = await page.evaluate(() => window.__yt?.ads ?? []);
check(
  "Q4e the ad was asked for with its own placement",
  adLog.includes("r:quick_cut_extra"),
  adLog,
);
await page.waitForSelector('[data-testid="rush-results"]', { timeout: 25000 });
await sleep(300);
await page.evaluate(() => document.querySelector('[data-testid="quick-again"]')?.click());
await sleep(500);
const h4 = await hud();
check(
  "Q4b Cut again restarts in one tap from 0 on a full clock",
  h4.phase === "playing" && h4.score === 0 && h4.time >= 29,
  h4,
);

// Q5: leave
await page.evaluate(() => document.querySelector('[aria-label="Pause"]')?.click());
await sleep(300);
await page.evaluate(() =>
  [...document.querySelectorAll("button")]
    .find((b) => /^Back to the kitchen$/.test(b.textContent))
    ?.click(),
);
await sleep(1200);
const back = await page.evaluate(() => ({
  quick: !!document.querySelector('[data-testid="quick-cut"]'),
  text: document.body.innerText.replace(/\s+/g, " ").slice(0, 80),
}));
const saveAfter = JSON.stringify(await readSave(page));
check(
  "Q5 Back returns to the Kitchen; money, ledger and progress are exactly as they were (only Reputation and the ad count may change)",
  !back.quick && sameButReputation(saveBefore, saveAfter),
  { back },
);

// Q5b: Prep Rush itself is unchanged: intro card, hearts, 60 s, Back to Orders
await page.evaluate(() =>
  [...document.querySelectorAll("button")]
    .find((b) => /^See all orders/.test(b.textContent))
    ?.click(),
);
await sleep(600);
await page.evaluate(() => document.querySelector('[data-testid="prep-rush-tile"]')?.click());
await page.waitForSelector('[data-testid="rush-intro"]', { timeout: 15000 });
const introText = await page.evaluate(() =>
  document.querySelector('[data-testid="rush-intro"]').innerText.replace(/\s+/g, " "),
);
await page.evaluate(() =>
  [...document.querySelectorAll("button")].find((b) => /^Start Rush$/.test(b.textContent))?.click(),
);
await sleep(600);
const rushHud = await page.evaluate(() => ({
  root: document.querySelector('[data-testid="prep-rush"]')?.getAttribute("data-phase"),
  hearts: !!document.querySelector('[data-testid="rush-misses"]'),
  time: Number(
    (document.querySelector('[data-testid="rush-time"]')?.textContent ?? "").replace(/\D/g, ""),
  ),
}));
check(
  "Q5b Prep Rush is unchanged: intro card, hearts, a 60 s clock",
  /Start Rush/.test(introText) &&
    rushHud.root === "playing" &&
    rushHud.hearts &&
    rushHud.time >= 58,
  { introText: introText.slice(0, 60), rushHud },
);

// Q6: hook + 320 px
await page.setViewport({ width: 320, height: 568 });
await page.goto(`${new URL(page.url()).origin}/?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 20000 });
await sleep(800);
const fit = await page.evaluate(() => {
  const r = document
    .querySelector('[data-testid="rush-score"]')
    .parentElement.getBoundingClientRect();
  return {
    right: r.right,
    vw: innerWidth,
    scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});
await shot(page, "quickcut-320");
check(
  "Q6 ?quickCut opens it straight away and its HUD fits at 320 px",
  fit.right <= fit.vw && fit.scroll <= 0,
  fit,
);
const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("Q7 no page errors", errors.length === 0, errors.slice(0, 3));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
