// The front door and the proper Quick Cut (developer 2026-12-12, "Quick Cut first"; src/game/quickCut/progress.ts, PrepRush.tsx, App.tsx).
// Needs KC_YOUTUBE_STANDIN=1 and the DEFAULT build (not VITE_YT_OPENING=0, not VITE_YT_FRONTDOOR=0):
//   F1 a brand-new player's FIRST screen is Quick Cut already running (no name card, no intro, no text field), with the coach hand, and the platform was told "ready";
//   F2 the first cut takes the coach hand away and the score goes up;
//   F3 the run ends on its own after 30 s: the card offers "Open your restaurant" and "Cut again" only (no chest, ad, Collection, Daily or Back button);
//      it paid nothing: the opening cash is unchanged, no Reputation, no chest, and the run is saved (runs 1, taster NOT done yet);
//   F4 "Open your restaurant" leads to the name card, a name goes straight into Level 1's cutting (as the 2026-12-04 opening), and the taster is done;
//   F5 a returning player never sees the taster again;
//   P1 (a player past the opening) Quick Cut shows "Your best", the stars' next step, a day streak and a Daily challenge button;
//   P2 the Daily challenge says so on its card, keeps a best of the day, and it all survives a reload.
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  launch,
  boot,
  seedSave,
  readSave,
  sleep,
  shot,
  passNameCard,
  freshPlayer,
  GAME_URL,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const hud = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-testid="quick-cut"]');
    const t = (id) => document.querySelector(`[data-testid="${id}"]`)?.textContent ?? null;
    return {
      on: !!root,
      phase: root?.getAttribute("data-phase") ?? null,
      score: Number((t("rush-score") ?? "").replace(/\D/g, "")),
      coach: !!document.querySelector('[data-testid="quick-coach"]'),
      nameCard: !!document.querySelector('[data-testid="restaurant-name-card"]'),
    };
  });
const box = (page) =>
  page.evaluate(() => {
    const r = document.querySelector('[data-testid="prep-rush-viewport"]').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
async function stroke(page, x0, y0, x1, y1, steps = 8) {
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
    await sleep(12);
  }
  await page.mouse.up();
}
const swipe = async (page, fx) => {
  const b = await box(page);
  const x = b.x + b.w * fx;
  const y = b.y + b.h * 0.42;
  await stroke(page, x, y - b.h * 0.14, x, y + b.h * 0.14);
};
const cutFor = async (page, times) => {
  for (let i = 0; i < times; i++) {
    await swipe(page, 0.45);
    await sleep(160);
  }
};
const buttons = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="rush-results"] button')].map((b) =>
      b.textContent.trim().replace(/\s+/g, " "),
    ),
  );
const ids = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="rush-results"] [data-testid]')].map((e) =>
      e.getAttribute("data-testid"),
    ),
  );

// ---------- a brand-new player ----------
const { browser, page, logs } = await launch({ taster: true, nameCard: true });
await page.setViewport({ width: 430, height: 900 });
await freshPlayer(page);
await page.waitForSelector('[data-testid="quick-cut"]', { timeout: 30000 });
await sleep(700);
const first = await page.evaluate(() => ({
  skip: !!document.querySelector('[aria-label="Skip intro"]'),
  intro: !!document.querySelector("[data-intro-scene]"),
  fields: document.querySelectorAll("input, textarea").length,
  gameReady: window.__yt?.log?.includes("gameReady") ?? null,
}));
const h1 = await hud(page);
check(
  "F1 a new player's first screen is Quick Cut already running, with the coach hand; no intro, no name card, no text field",
  h1.on &&
    h1.phase === "playing" &&
    h1.coach &&
    !h1.nameCard &&
    !first.skip &&
    !first.intro &&
    first.fields === 0,
  { h1, first },
);
check("F1b the platform was told the game is ready", first.gameReady !== false, first);
await shot(page, "frontdoor-first");

await cutFor(page, 6);
const h2 = await hud(page);
check(
  "F2 the first cut takes the coach hand away and the score goes up",
  h2.score > 0 && !h2.coach,
  h2,
);

await page.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
await sleep(400);
const labels = await buttons(page);
const idList = await ids(page);
const save1 = await readSave(page);
const rep = save1?.business?.reputation;
check(
  "F3 the card offers 'Open your restaurant' and 'Cut again' only",
  labels.some((l) => /^Open your restaurant/.test(l)) &&
    labels.some((l) => /^Cut again/.test(l)) &&
    !labels.some((l) => /chest|Watch|Collection|Daily|Back to/i.test(l)),
  labels,
);
check(
  "F3b it paid nothing and was saved: the opening cash is unchanged, no chest, no Reputation, runs 1, taster not done yet",
  save1?.credits === 23600 &&
    (save1?.business?.collection?.chests ?? 0) === 0 &&
    !(rep && JSON.stringify(rep).match(/quick-cut/)) &&
    save1?.business?.quickCut?.runs === 1 &&
    save1?.business?.quickCut?.tasterDone !== true &&
    save1?.business?.quickCut?.best > 0,
  { credits: save1?.credits, quickCut: save1?.business?.quickCut, idList },
);
await shot(page, "frontdoor-result");

// Cut again works in one tap, then leave
await page.evaluate(() => document.querySelector('[data-testid="quick-again"]')?.click());
await sleep(600);
const h3 = await hud(page);
check(
  "F3c 'Cut again' starts a fresh run in one tap",
  h3.phase === "playing" && h3.score === 0,
  h3,
);
// F3d: a CLUMSY player (taps only, never a clean swipe, one tap every 1.2 s sweeping across the belt) still gets 2 stars in the taster (Gate 4: the taster's lighter table)
{
  const bx = await box(page);
  const t0 = Date.now();
  let k = 0;
  let meterSeen = 0;
  while (Date.now() - t0 < 31000) {
    const fx = 0.12 + ((k * 0.17) % 0.78);
    await page.mouse.click(bx.x + bx.w * fx, bx.y + bx.h * 0.42);
    k += 1;
    if (!meterSeen) {
      meterSeen = await page.evaluate(() =>
        Number(
          document.querySelector('[data-testid="quick-meter"]')?.getAttribute("data-lit") ?? 0,
        ),
      );
    }
    await sleep(1200);
    if (await page.$('[data-testid="rush-results"]')) break;
  }
  check("F3e the star meter lights at the first cut (star 1) while the run is on", meterSeen >= 1, {
    meterSeen,
  });
}
await page.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
await sleep(400);
const clumsy = await page.evaluate(() => ({
  stars: Number(
    document.querySelector('[data-testid="quick-stars"]')?.getAttribute("data-stars") ?? 0,
  ),
  prepared:
    document
      .querySelector('[data-testid="rush-results"]')
      ?.innerText.match(/(\d+) prepared/)?.[1] ?? null,
  guest: !!document.querySelector('[data-testid="quick-next-guest"] img'),
}));
check(
  "F3d a clumsy player (taps only, no clean cut) still gets at least 2 stars in the taster",
  clumsy.stars >= 2,
  clumsy,
);
check("F3f the card shows the first guest's dish and the next step", clumsy.guest, clumsy);
await page.evaluate(() => document.querySelector('[data-testid="quick-open-restaurant"]')?.click());
await page.waitForSelector('[data-testid="restaurant-name-card"]', { timeout: 10000 });
check("F4 'Open your restaurant' leads to the name card", true);
await passNameCard(page);
await page.waitForFunction(
  () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
  { timeout: 30000 },
);
const save2 = await readSave(page);
check(
  "F4b a name goes straight into Level 1's cutting, and the taster is done",
  save2?.business?.quickCut?.tasterDone === true &&
    typeof save2?.settings?.restaurantName === "string",
  { quickCut: save2?.business?.quickCut, name: save2?.settings?.restaurantName },
);

// F5: a returning player
await page.reload({ waitUntil: "networkidle0" });
await sleep(2500);
const h5 = await hud(page);
check("F5 a returning player never sees the taster again", !h5.on && !h5.coach, h5);
const errs = (l) =>
  l.filter((x) => /error|exception/i.test(x) && !/favicon|Failed to load resource/i.test(x));
check("F6 no page errors", errs(logs).length === 0, errs(logs).slice(0, 3));
await browser.close();

// ---------- a player past the opening: the proper loop ----------
{
  const { browser: b2, page: p2, logs: l2 } = await launch();
  await p2.setViewport({ width: 430, height: 900 });
  const save = seedSave({
    credits: 500,
    levelProgress: {
      currentLevelId: "level-3",
      highestUnlockedLevelId: "level-3",
      completedLevelIds: ["level-1", "level-2"],
    },
    story: { introDone: true, milestoneMask: 127, finaleSeen: false },
  });
  await boot(p2, save);
  const creditsBefore = (await readSave(p2))?.credits;
  await p2.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(500);
  await p2.goto(new URL("?quickCut", p2.url()).href, { waitUntil: "networkidle0" });
  await p2.waitForSelector('[data-testid="quick-cut"]', { timeout: 30000 });
  const h = await hud(p2);
  check("P0 a player past the opening gets Quick Cut with no coach hand", h.on && !h.coach, h);
  await cutFor(p2, 24);
  await p2.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
  await sleep(400);
  const text = await p2.evaluate(() =>
    document.querySelector('[data-testid="rush-results"]').innerText.replace(/\s+/g, " "),
  );
  const lab = await buttons(p2);
  check(
    "P1 the card shows the best, the next star, a day streak and a Daily challenge button",
    /New best|Your best/.test(text) &&
      /more pieces? for the next star|All 3 stars/.test(text) &&
      /1 day in a row/.test(text) &&
      lab.some((l) => /Daily challenge/.test(l)),
    { text: text.slice(0, 260), lab },
  );
  await shot(p2, "quickcut-proper-result");
  const s = await readSave(p2);
  check(
    "P1b the run is saved: best, runs 1, streak 1, no money moved",
    s?.business?.quickCut?.best > 0 &&
      s.business.quickCut.runs === 1 &&
      s.business.quickCut.streak === 1 &&
      s.credits === creditsBefore,
    s?.business?.quickCut,
  );
  await p2.evaluate(() => document.querySelector('[data-testid="quick-daily"]')?.click());
  await sleep(600);
  await cutFor(p2, 24);
  await p2.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
  await sleep(400);
  const text2 = await p2.evaluate(() =>
    document.querySelector('[data-testid="rush-results"]').innerText.replace(/\s+/g, " "),
  );
  const lab2 = await buttons(p2);
  check(
    "P2 the Daily challenge says so and keeps a best of the day",
    /^Daily challenge/.test(text2) &&
      /best today|Best today/i.test(text2) &&
      !lab2.some((l) => /Daily challenge/.test(l)),
    { text: text2.slice(0, 200), lab2 },
  );
  const s2 = await readSave(p2);
  check(
    "P2b today's best is saved with the day, and the run count is 2",
    s2?.business?.quickCut?.daily?.best > 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(s2.business.quickCut.daily.day) &&
      s2.business.quickCut.runs === 2 &&
      s2.business.quickCut.streak === 1,
    s2?.business?.quickCut,
  );
  await p2.reload({ waitUntil: "networkidle0" });
  await sleep(2000);
  const s3 = await readSave(p2);
  check(
    "P2c it all survives a reload",
    JSON.stringify(s3?.business?.quickCut) === JSON.stringify(s2?.business?.quickCut),
    s3?.business?.quickCut,
  );
  // the Kitchen's tile tells today's story: the streak and the open challenge (retention plan, phase B)
  await p2.goto(GAME_URL, { waitUntil: "networkidle0" });
  await sleep(1500);
  await p2.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
  await sleep(500);
  await p2.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => /^See all orders/.test(b.textContent))
      ?.click(),
  );
  await sleep(700);
  const tileLine = await p2.evaluate(
    () => document.querySelector('[data-testid="quick-cut-tile-line"]')?.textContent ?? null,
  );
  check(
    "P2d the Kitchen's Quick Cut tile shows the streak after a run today",
    !!tileLine && /1 day in a row/.test(tileLine),
    tileLine,
  );
  check("P3 no page errors", errs(l2).length === 0, errs(l2).slice(0, 3));
  await b2.close();
}

// ---------- the first screen fits every window (the front door is the first thing every player sees) ----------
{
  const { browser: b3, page: p3, logs: l3 } = await launch({ taster: true, nameCard: true });
  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [844, 390],
    [1280, 720],
  ]) {
    await p3.setViewport({ width: w, height: h });
    await freshPlayer(p3);
    await p3.waitForSelector('[data-testid="quick-coach"]', { timeout: 30000 });
    await sleep(500);
    const coach = await p3.evaluate(() => {
      const r = document.querySelector('[data-testid="quick-coach"]').getBoundingClientRect();
      return {
        l: Math.round(r.left),
        r: Math.round(r.right),
        t: Math.round(r.top),
        b: Math.round(r.bottom),
        vw: innerWidth,
        vh: innerHeight,
        scrollX: document.documentElement.scrollWidth > innerWidth,
      };
    });
    check(
      `S1 ${w}x${h}: the coach hand sits inside the window, no sideways scroll`,
      coach.l >= 0 && coach.r <= coach.vw && coach.t >= 0 && coach.b <= coach.vh && !coach.scrollX,
      coach,
    );
    for (let i = 0; i < 12; i++) {
      const bx = await box(p3);
      await stroke(
        p3,
        bx.x + bx.w * 0.45,
        bx.y + bx.h * 0.28,
        bx.x + bx.w * 0.45,
        bx.y + bx.h * 0.56,
      );
      await sleep(160);
    }
    await p3.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
    await sleep(500);
    const card = await p3.evaluate(() => {
      const c = document.querySelector('[data-testid="rush-results"]');
      const r = c.getBoundingClientRect();
      const open = c.querySelector('[data-testid="quick-open-restaurant"]');
      open?.scrollIntoView({ block: "nearest" });
      const o = open?.getBoundingClientRect();
      return {
        inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
        openVisible: !!o && o.top >= 0 && o.bottom <= innerHeight && o.height >= 44,
        openH: o ? Math.round(o.height) : 0,
      };
    });
    check(
      `S2 ${w}x${h}: the result card fits and "Open your restaurant" is reachable (44 px or more)`,
      card.inside && card.openVisible,
      card,
    );
  }
  const errs3 = l3.filter(
    (x) => /error|exception/i.test(x) && !/favicon|Failed to load resource/i.test(x),
  );
  check("S3 no page errors at any size", errs3.length === 0, errs3.slice(0, 3));
  await b3.close();
}

const failed = results.filter((r) => !r.ok);
console.log(
  failed.length ? `\n${failed.length} FAILED` : `\nFRONT DOOR: ALL ${results.length} PASS`,
);
process.exit(failed.length ? 1 : 0);
