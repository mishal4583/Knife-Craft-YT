// The income / ad-bonus card (src/components/kc/ads/AdBonusSheet.tsx, developer 2026-12-21, from the Second Floor Income mock-up): screenshots of the card in its states and a few
// layout checks, in a real browser, restaurant build, rewarded ads stubbed like welcomeback.mjs. Shots go to tools/e2e/out/income-*.png.
//   I1 away with the Second Floor and table cash waiting: titled "Second Floor Income", "Welcome back!", the free total, Collect buttons, an ad button and Later
//   I2 the same card fits whole in 320 x 568, 390 x 844 and a wide 1280 x 720 window (the card is never cut off, every button >= 48 px tall)
//   I3 the daily gift, the ad-only welcome back and the "added" card show their own title and keep their buttons
//   I4 no console errors
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, clickButton, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

await page.evaluateOnNewDocument(() => {
  window.__rewarded = [];
  let real;
  Object.defineProperty(window, "bridge", {
    configurable: true,
    get() {
      return real;
    },
    set(b) {
      real = b;
      const init = b.initialize.bind(b);
      b.initialize = (...args) =>
        init(...args).then((r) => {
          const adv = b.advertisement;
          const handlers = {};
          Object.defineProperty(adv, "isRewardedSupported", {
            get: () => true,
            configurable: true,
          });
          Object.defineProperty(adv, "isInterstitialSupported", {
            get: () => true,
            configurable: true,
          });
          adv.on = (e, cb) => (handlers[e] ??= []).push(cb);
          adv.off = (e, cb) => (handlers[e] = (handlers[e] ?? []).filter((x) => x !== cb));
          const emit = (e, s) => (handlers[e] ?? []).slice().forEach((h) => h(s));
          adv.showRewarded = (placement) => {
            window.__rewarded.push(placement);
            ["opened", "rewarded", "closed"].forEach((s, i) =>
              setTimeout(() => emit(b.EVENT_NAME.REWARDED_STATE_CHANGED, s), 80 * (i + 1)),
            );
          };
          adv.showInterstitial = () => {
            ["opened", "closed"].forEach((s, i) =>
              setTimeout(() => emit(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, s), 60 * (i + 1)),
            );
          };
          return r;
        });
    },
  });
});

const H = 3_600_000;
const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const at = (n, ledger) =>
  seedSave({
    business: { ...MOVED_IN_BUSINESS },
    credits: 5000,
    economyLedger: ledger,
    story: { introDone: true, milestoneMask: 4095, finaleSeen: false },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    },
  });
const seedAway = (ms, giftToday = true) =>
  at(
    40,
    giftToday
      ? [
          {
            id: "seed-gift",
            timestamp: Date.now() - ms,
            category: "daily-reward",
            amount: 2000,
            description: `knifecraft-daily-gift-${dayKey()}`,
          },
        ]
      : [
          {
            id: "seed-x",
            timestamp: Date.now() - ms,
            category: "completion-reward",
            amount: 100,
            description: "x",
          },
        ],
  );
const card = () =>
  page.evaluate(() => {
    const el = document.querySelector(
      '[data-testid="ad-bonus-sheet"], [data-testid="ad-bonus-done"]',
    );
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const veil = el.closest(".ab-veil").getBoundingClientRect();
    return {
      kind: el.getAttribute("data-ad-bonus"),
      done: el.getAttribute("data-testid") === "ad-bonus-done",
      text: el.innerText.replace(/\s+/g, " "),
      title: el.querySelector("h2")?.textContent ?? "",
      emblem: el.querySelector(".ab-emblem-img, .gf-hero")?.getAttribute("src") ?? "",
      emblemLoaded: (() => {
        const i = el.querySelector(".ab-emblem-img, .gf-hero");
        return !!i && i.complete && i.naturalWidth > 0;
      })(),
      buttons: [...el.querySelectorAll("button")].map((b) => ({
        t: b.textContent.trim(),
        h: Math.round(b.getBoundingClientRect().height),
        w: Math.round(b.getBoundingClientRect().width),
      })),
      inside: r.top >= veil.top - 2 && r.bottom <= veil.bottom + 2 && r.left >= -2,
      box: [Math.round(r.width), Math.round(r.height)],
    };
  });

const awayWithMoney = () => {
  const s = seedAway(4 * H);
  s.business.secondFloor = {
    stations: { coffee: { level: 1, lastCollectAt: Date.now() - 3 * H } },
    servers: 1,
    cleaners: 1,
  };
  s.business.pendingCash = {
    batch: "cash-1",
    category: "campaign-settlement",
    description: "camp-garden-tomato-cucumber",
    tipDescription: "level-9:camp-garden-tomato-cucumber",
    payCents: 6000,
    tipCents: 400,
  };
  return s;
};

try {
  await boot(page, awayWithMoney());
  await sleep(2800);
  await shot(page, "income-welcome-390");
  const w = await card();
  check(
    "I1 the welcome-back card is titled Second Floor Income with 'Welcome back!', two Collect buttons, an ad button and Later",
    w?.kind === "welcome_back" &&
      w.title === "Second Floor Income" &&
      /Welcome back!/i.test(w.text) &&
      w.buttons.some((b) => /^Collect Second Floor/.test(b.t)) &&
      w.buttons.some((b) => /^Collect from the tables/.test(b.t)) &&
      w.buttons.some((b) => /^📺 Watch/.test(b.t)) &&
      w.buttons.some((b) => b.t === "Later"),
    w,
  );
  const sizes = {};
  for (const [name, width, height] of [
    ["320", 320, 568],
    ["390", 390, 844],
    ["wide", 1280, 720],
  ]) {
    await page.setViewport({ width, height, deviceScaleFactor: 2 });
    await sleep(900);
    await shot(page, `income-welcome-${name}`);
    sizes[name] = await card();
  }
  check(
    "I2 the card fits whole in 320 x 568, 390 x 844 and 1280 x 720, and its buttons stay at least 48 px tall",
    Object.values(sizes).every((c) => c && c.inside && c.buttons.every((b) => b.h >= 48)),
    Object.fromEntries(
      Object.entries(sizes).map(([k, c]) => [k, c && { inside: c.inside, box: c.box }]),
    ),
  );

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await boot(page, seedAway(4 * H));
  await sleep(2800);
  await shot(page, "income-ad-only");
  const adOnly = await card();
  await sleep(700);
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="ad-bonus-sheet"] button')]
      .find((b) => /^📺 Watch/.test(b.textContent.trim()))
      ?.click(),
  );
  await page.waitForSelector('[data-testid="ad-bonus-done"]', { timeout: 8000 });
  await page.waitForFunction(() => {
    const i = document.querySelector(".gf-hero");
    return !!i && i.complete && i.naturalWidth > 0;
  });
  await sleep(500);
  await shot(page, "income-added");
  const added = await card();
  await clickButton(page, /^Continue$/);
  await sleep(400);
  await boot(page, seedAway(5 * H, false));
  await sleep(2800);
  await shot(page, "income-daily-gift");
  const gift = await card();
  check(
    "I3 the ad-only welcome back, the 'added' card and the daily gift keep their own titles and buttons",
    adOnly?.title === "Welcome back" &&
      /\+\$90/.test(adOnly.text) &&
      added?.done === true &&
      /added/.test(added.text) &&
      gift?.kind === "daily_gift" &&
      gift.title === "Daily Gift" &&
      gift.buttons.some((b) => /^Take/.test(b.t)),
    {
      adOnly: adOnly?.title,
      added: added?.text,
      emblem: added?.emblem,
      loaded: added?.emblemLoaded,
      gift: gift?.title,
    },
  );

  const errors = logs.filter(
    (l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l),
  );
  check("I4 no console errors", errors.length === 0, errors.slice(0, 3));
} catch (e) {
  check("run", false, String(e).slice(0, 400));
} finally {
  await browser.close();
}
const failedChecks = results.filter((x) => !x.ok);
console.log(`\n${results.length - failedChecks.length}/${results.length} passed`);
process.exit(failedChecks.length ? 1 : 0);
