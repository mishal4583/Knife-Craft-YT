// Posters, restaurant build, real browser (developer 2026-12-13/14; game/poster, plan docs/planning/POSTERS-PLAN-2026-12-13.md, hooks docs/planning/POSTERS-HOOKS-PLAN-2026-12-14.md).
// RULE CHANGE 2026-12-14 ("dont use stupid emojis in center, use high quality images"): a poster's hero is a painted picture or there is no poster (the "no hero, no poster" rule is
// guarded in poster-qa E7/F14). The fifteen festival heroes and the four panel textures were built the same day, so P1 is the festival poster; P2-P14 run on the mini-games.
//   P1  a festival shows its poster over the list (name, the rival's real face, the goal in real money, New tag, painted hero and panel, no emoji); P1b its button opens the start card, nothing written
//   P2  the mini-game poster fits at 320x568, 360x640, 390x844, 430x900, 768x1024 and on its side (844x390, 1280x720): no sideways scroll, 48 px targets, and its parts are CENTRED
//       (title, ribbon, hero and button on the panel's middle line, the hero in the middle of the space between the title and the facts)
//   P3  its own lazy chunk: not requested before a poster is due; a painted piece only when the manifest lists it; none missing; no sparkles picture
//   P5  the X steps back to the sheet with nothing started
//   P8  no console errors
//   P9  a mini-game never played shows its poster over the sheet: name, its one line, its Mastery fact, the corner tag "New"; the game itself has not opened
//   P10 Esc closes only the poster (the sheet stays) without preventDefault; tapping the game again opens it straight away (once a visit)
//   P11 the poster's button opens the game, and nothing was written to the save
//   P12 a mini-game already played shows no poster
//   P13 no emoji and no four-point sparkle star on a poster (a painted hero image; the texture layers are bokeh, dust, grain and a sheen)
//   P14 the attention animations run (hero pop, sheen, tag, button shine) and stop under prefers-reduced-motion
//   P15 the Festival-opens poster (a pushed one): on a calm Kitchen at Level 6 with no festival entered it appears by itself, a moment after arriving, with the real
//       purse and the first rival's face; its button opens the festival list; the X closes it and it does not come back this session; at Level 12 it never shows
//   P16 the Quick Cut streak poster (a pushed one): a real 30 s run that is the first of the day and takes the streak from 1 to 2 shows "2-day streak" over the result a
//       moment later, with the week bar at 2 of 7; its button starts another run
//   P17 a second run the same day shows no poster (at most one a day)
// Screenshots: out/posters-*.png. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  shot,
  SAVE_KEY,
  plant,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const q = (id) => `[data-testid="${id}"]`;

const saveAt = (n, extra = {}) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      ...(extra.business ?? {}),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page, logs } = await launch({ poster: true, pushPosters: true });
const requested = [];
page.on("request", (r) => requested.push(r.url()));
const has = async (id) => !!(await page.$(q(id)));
const stored = () =>
  page.evaluate(async (key) => {
    const [raw] = await window.bridge.storage.get([key]);
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  }, SAVE_KEY);

async function open(save, w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await plant(page, save, `${base}`);
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(500);
}
async function openList() {
  await page.waitForSelector(q("minigames-shortcut"), { timeout: 15000 });
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="guide-card"]');
      if (!card) return true;
      [...card.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(600);
  }
  await sleep(700);
  await page.click(q("minigames-shortcut"));
  await page.waitForSelector(q("mg-festival"), { timeout: 8000 });
  await sleep(500);
  await page.click(q("mg-festival"));
  await page.waitForSelector(q("festival-play-burger"), { timeout: 15000 });
}
const tapPlay = async () => {
  await page.click(q("festival-play-burger"));
  await sleep(700);
};

// P1 the festival poster (the fifteen painted heroes exist since 2026-12-14): a festival never entered shows its poster over the list
await open(saveAt(12));
await openList();
const savedFest = JSON.stringify(await stored());
// P3 is read here: the festival list is open but no poster is due yet, so the lazy chunk must not have been requested (the festival poster, opened next, is the first one)
const chunkBefore = requested.filter((u) => /\/assets\/Poster-[^/]*\.js/.test(u)).length;
await tapPlay();
const fest = (await has("poster"))
  ? await page.evaluate(() => {
      const img = document.querySelector('[data-testid="poster-hero"]');
      const face = document.querySelector('[data-testid="poster-face"]');
      const root = document.querySelector('[data-testid="poster"]');
      return {
        id: root.dataset.poster,
        title: document.querySelector('[data-testid="poster-title"]').textContent,
        line: document.querySelector('[data-testid="poster-line"]').textContent,
        facts: [...document.querySelectorAll('[data-testid="poster-facts"] li')].map((l) =>
          l.textContent.replace(/\s+/g, " ").trim(),
        ),
        badge: document.querySelector('[data-testid="poster-badge"]')?.textContent,
        heroLoaded: !!img && img.complete && img.naturalWidth > 100,
        heroSrc: img?.getAttribute("src"),
        faceLoaded: !!face && face.complete && face.naturalWidth > 20,
        panelPainted: document.querySelector(".kc-poster-surface")?.hasAttribute("data-painted"),
        emoji: /\p{Extended_Pictographic}/u.test(root.textContent.replace(/[✕×]/g, "")),
      };
    })
  : null;
await shot(page, "posters-festival");
check(
  "P1 a festival shows its poster over the list: name, the rival's real face, the goal in real money, the New tag, a painted hero and a painted panel, no emoji; the start card has not opened",
  fest?.id === "festival-burger" &&
    /Burger/.test(fest.title) &&
    /^Win all 3 stages: \$500\.00 in prizes\.$/.test(fest.line) &&
    fest.facts.some((f) => /vs /.test(f)) &&
    fest.badge === "New" &&
    fest.heroLoaded &&
    /fest-burger/.test(fest.heroSrc ?? "") &&
    fest.faceLoaded &&
    fest.panelPainted &&
    !fest.emoji &&
    !(await has("fest-start")),
  fest,
);
await page.click(q("poster-go"));
await sleep(900);
check(
  "P1b the festival poster's button opens the start card and the poster wrote nothing to the save",
  (await has("fest-start")) &&
    !(await has("poster")) &&
    JSON.stringify(await stored()) === savedFest,
);

// P9-P11 the mini-game posters (the Mini-games sheet, game never played)
async function openSheet() {
  await page.waitForSelector(q("minigames-shortcut"), { timeout: 15000 });
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="guide-card"]');
      if (!card) return true;
      [...card.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(600);
  }
  await sleep(700);
  await page.click(q("minigames-shortcut"));
  await page.waitForSelector(q("minigame-car-park"), { timeout: 8000 });
  await sleep(500);
}
await open(saveAt(30));
await openSheet();
await page.click(q("minigame-car-park"));
// wait for the poster and its picture (the lazy chunk and the hero load from the network: a fixed sleep is not a measure on a slow machine)
await page.waitForSelector(q("poster"), { timeout: 15000 }).catch(() => {});
await page
  .waitForFunction(
    () => {
      const i = document.querySelector('[data-testid="poster-hero"]');
      return !!i && i.complete && i.naturalWidth > 100;
    },
    { timeout: 15000 },
  )
  .catch(() => {});
const mini = (await has("poster"))
  ? await page.evaluate(() => ({
      id: document.querySelector('[data-testid="poster"]').dataset.poster,
      title: document.querySelector('[data-testid="poster-title"]').textContent,
      line: document.querySelector('[data-testid="poster-line"]').textContent,
      facts: [...document.querySelectorAll('[data-testid="poster-facts"] li')].map((l) =>
        l.textContent.replace(/\s+/g, " ").trim(),
      ),
      badge: document.querySelector('[data-testid="poster-badge"]')?.textContent,
      heroTag: document.querySelector('[data-testid="poster-hero"]')?.tagName,
    }))
  : null;
await shot(page, "posters-minigame");
check(
  "P9 a mini-game never played shows its poster over the sheet: name, its one line, its Mastery fact, the tag New, a painted hero image; the game itself has not opened",
  mini?.id === "mini-car-park" &&
    mini.title === "Car Park" &&
    /Three honks/.test(mini.line) &&
    mini.facts.some((f) => /Mastery/.test(f)) &&
    mini.badge === "New" &&
    mini.heroTag === "IMG" &&
    (await has("minigames-sheet")) &&
    !(await page.evaluate(() => document.body.textContent.includes("Clear the car park"))),
  mini,
);

// P3 the lazy chunk and the pictures requested
const chunkAfter = requested.filter((u) => /\/assets\/Poster-[^/]*\.js/.test(u)).length;
const pictures = requested.filter((u) => /\/poster\/[^/]+\.webp/.test(u));
const failedPictures = logs.filter((l) => /poster\/.*\.webp/.test(l));
const manifest = (await import("../../src/components/kc/poster/posterManifest.ts")).POSTER_FILES;
check(
  "P3 the poster is its own lazy chunk (not requested before a poster is due); a painted piece only when the manifest lists it, none missing, no sparkles picture",
  chunkBefore === 0 &&
    chunkAfter >= 1 &&
    pictures.every((u) => manifest.includes(u.match(/\/poster\/([^/.]+)\.webp/)[1])) &&
    !pictures.some((u) => /sparkles/.test(u)) &&
    !failedPictures.length,
  { chunkBefore, chunkAfter, pictures: pictures.length, failedPictures },
);

// P13 no emoji, no four-point star
const look = await page.evaluate(() => {
  const root = document.querySelector('[data-testid="poster"]');
  const text = root.textContent;
  const emoji = /\p{Extended_Pictographic}/u.test(text.replace(/[✕×]/g, ""));
  return {
    emoji,
    emojiClass: !!root.querySelector(".kc-poster-emoji"),
    sparks: !!root.querySelector(".kc-poster-sparks"),
    grain: !!root.querySelector(".kc-poster-grain"),
    bokeh: !!root.querySelector(".kc-poster-bokeh"),
    heroLoaded: (() => {
      const img = root.querySelector('[data-testid="poster-hero"]');
      return !!img && img.complete && img.naturalWidth > 100;
    })(),
  };
});
check(
  "P13 no emoji and no four-point sparkle star on the poster: a painted hero image, and bokeh, dust, grain and a sheen for texture",
  !look.emoji && !look.emojiClass && !look.sparks && look.grain && look.bokeh && look.heroLoaded,
  look,
);

// P14 the attention animations run, and stop under reduced motion
const anim = () =>
  page.evaluate(() => {
    const name = (sel) => getComputedStyle(document.querySelector(sel)).animationName;
    return {
      hero: name(".kc-poster-hero"),
      sheen: name(".kc-poster-sheen"),
      tag: name(".kc-poster-badge"),
      shine: getComputedStyle(document.querySelector(".kc-poster-go"), "::after").animationName,
    };
  });
const running = await anim();
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
await sleep(300);
const still = await anim();
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
check(
  "P14 the attention animations (hero pop, sheen, tag, button shine) run, and all stop under prefers-reduced-motion",
  Object.values(running).every((n) => n && n !== "none") &&
    Object.values(still).every((n) => n === "none"),
  { running, still },
);

// P2 sizes and centring
const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [844, 390],
  [1280, 720],
];
const geo = [];
for (const [w, h] of sizes) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(900);
  geo.push({
    size: `${w}x${h}`,
    ...(await page.evaluate(() => {
      const root = document.querySelector('[data-testid="poster"]');
      const go = document.querySelector('[data-testid="poster-go"]');
      const close = document.querySelector('[data-testid="poster-close"]');
      root.scrollTop = 0;
      const R = (sel) => document.querySelector(sel).getBoundingClientRect();
      const c = close.getBoundingClientRect();
      const card = R(".kc-poster-card");
      const mid = card.left + card.width / 2;
      const cx = (r) => r.left + r.width / 2;
      const wide = card.width > 520;
      const off = {
        kicker: Math.abs(cx(R(".kc-poster-kicker")) - mid),
        title: Math.abs(cx(R(".kc-poster-title")) - mid),
        hero: Math.abs(cx(R(".kc-poster-hero")) - mid),
        button: Math.abs(cx(R(".kc-poster-go")) - mid),
        line: Math.abs(cx(R(".kc-poster-line")) - mid),
      };
      // sideways the ribbon and the title sit side by side, so it is the pair as a whole that must be on the middle line
      const kb = R(".kc-poster-kicker");
      const tb = R(".kc-poster-title");
      off.group = Math.abs((Math.min(kb.left, tb.left) + Math.max(kb.right, tb.right)) / 2 - mid);
      const stage = R(".kc-poster-stage");
      const hero = R(".kc-poster-hero");
      const heroY = Math.abs(hero.top + hero.height / 2 - (stage.top + stage.height / 2));
      const sideways =
        root.scrollWidth > root.clientWidth + 1 ||
        document.documentElement.scrollWidth > innerWidth + 1;
      go.scrollIntoView({ block: "center" });
      const g = go.getBoundingClientRect();
      return {
        wide,
        off,
        heroY: Math.round(heroY),
        sideways,
        goH: Math.round(g.height),
        closeW: Math.round(c.width),
        closeH: Math.round(c.height),
        goInView: g.top >= 0 && g.bottom <= innerHeight,
        closeInView: c.left >= 0 && c.right <= innerWidth && c.top >= 0,
        cardInWidth: card.left >= 0 && card.right <= innerWidth,
      };
    })),
  });
  await shot(page, `posters-${w}x${h}`);
}
const badGeo = geo.filter((g) => {
  // the upright poster keeps every part on the panel's middle line; the sideways one puts the hero in its own left column, so only the header and button are checked there
  const centred = g.wide
    ? g.off.group < 3
    : [g.off.kicker, g.off.title, g.off.hero, g.off.button, g.off.line].every((o) => o < 3) &&
      g.heroY < 3;
  return !(
    !g.sideways &&
    g.goH >= 48 &&
    g.closeW >= 48 &&
    g.closeH >= 48 &&
    g.goInView &&
    g.closeInView &&
    g.cardInWidth &&
    centred
  );
});
check(
  "P2 the poster fits at 320x568 to 1280x720 (no sideways scroll, 48 px targets, the button reachable) and its parts are centred: ribbon, title, hero, line and button within 3 px of the panel's middle line, the hero in the middle of its stage",
  badGeo.length === 0,
  badGeo,
);
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await sleep(500);
await page.evaluate(() => {
  window.__escPrevented = [];
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") window.__escPrevented.push(e.defaultPrevented);
  });
});
await page.keyboard.press("Escape");
await sleep(600);
const afterEsc = { poster: await has("poster"), sheet: await has("minigames-sheet") };
await page.click(q("minigame-car-park"));
await sleep(1200);
const opened = await page.evaluate(() => document.body.textContent.includes("Clear the car park"));
check(
  "P10 Esc closes only the poster (the sheet stays); tapping the game again opens it straight away (once a visit)",
  !afterEsc.poster &&
    afterEsc.sheet &&
    opened &&
    !(await has("poster")) &&
    (await page.evaluate(() => window.__escPrevented)).every((p) => p === false),
  { afterEsc, opened },
);
// P5 the X
await open(saveAt(30));
await openSheet();
await page.click(q("minigame-car-park"));
await sleep(900);
await page.click(q("poster-close"));
await sleep(600);
check(
  "P5 the X steps back to the sheet with nothing started",
  !(await has("poster")) &&
    (await has("minigames-sheet")) &&
    !(await page.evaluate(() => document.body.textContent.includes("Clear the car park"))),
);
await open(saveAt(30));
await openSheet();
const savedBefore = JSON.stringify(await stored());
await page.click(q("minigame-car-park"));
await sleep(800);
await page.click(q("poster-go"));
await sleep(1200);
const opened2 = await page.evaluate(() => document.body.textContent.includes("Clear the car park"));
check(
  "P11 the poster's button opens the game, and nothing was written to the save by the poster",
  opened2 && !(await has("poster")) && JSON.stringify(await stored()) === savedBefore,
  { opened2 },
);
await open(saveAt(30, { business: { firstPlays: ["car-park"] } }));
await openSheet();
await page.click(q("minigame-car-park"));
await sleep(1200);
check(
  "P12 a mini-game already played shows no poster",
  !(await has("poster")) &&
    (await page.evaluate(() => document.body.textContent.includes("Clear the car park"))),
);

// P15 the Festival-opens poster on a calm Kitchen
async function calmKitchen() {
  await page.waitForSelector(q("minigames-shortcut"), { timeout: 15000 });
  for (let i = 0; i < 6; i++) {
    const clear = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="guide-card"]');
      if (!card) return true;
      [...card.querySelectorAll("button")].find((b) => b.textContent.includes("Later"))?.click();
      return false;
    });
    if (clear) break;
    await sleep(600);
  }
}
await open(saveAt(6));
await calmKitchen();
await page.waitForSelector(q("poster"), { timeout: 12000 }).catch(() => {});
const unlock = (await has("poster"))
  ? await page.evaluate(() => ({
      id: document.querySelector('[data-testid="poster"]').dataset.poster,
      title: document.querySelector('[data-testid="poster-title"]').textContent,
      line: document.querySelector('[data-testid="poster-line"]').textContent,
      badge: document.querySelector('[data-testid="poster-badge"]')?.textContent,
      face: !!document.querySelector('[data-testid="poster-face"]'),
      heroLoaded: (() => {
        const i = document.querySelector('[data-testid="poster-hero"]');
        return !!i && i.complete && i.naturalWidth > 100;
      })(),
    }))
  : null;
await sleep(1800); // the entrance animation settles before the picture is taken
await shot(page, "posters-unlock");
await page.click(q("poster-close"));
await sleep(3500);
const unlockBack = await has("poster");
await page.click(q("minigames-shortcut")).catch(() => {});
await open(saveAt(6));
await calmKitchen();
await page.waitForSelector(q("poster"), { timeout: 12000 }).catch(() => {});
await page.click(q("poster-go")).catch(() => {});
await sleep(1500);
const onList = await has("festival-play-burger");
await open(saveAt(12));
await calmKitchen();
await sleep(3500);
const lateUnlock = await has("poster");
check(
  "P15 the Festival-opens poster appears by itself on a calm Kitchen at Level 6 (the real purse, the first rival's face, a painted hero), its button opens the festival list, the X closes it and it does not come back this session, and at Level 12 it never shows",
  unlock?.id === "unlock-festival" &&
    unlock.title === "Festivals are open" &&
    /\$500\.00/.test(unlock.line) &&
    unlock.badge === "New" &&
    unlock.face &&
    unlock.heroLoaded &&
    !unlockBack &&
    onList &&
    !lateUnlock,
  { unlock, unlockBack, onList, lateUnlock },
);

// P16 / P17 the Quick Cut streak poster over a real run's result
const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const yest = new Date();
yest.setDate(yest.getDate() - 1);
await open(
  saveAt(30, {
    business: {
      quickCut: {
        v: 1,
        best: 500,
        bestStars: 1,
        runs: 4,
        tasterDone: true,
        streak: 1,
        lastDay: dayKey(yest),
      },
    },
  }),
);
await page.goto(`${base}?quickCut`, { waitUntil: "networkidle0" });
await page.waitForSelector(q("rush-results"), { timeout: 50000 });
await page.waitForSelector(q("poster"), { timeout: 6000 }).catch(() => {});
const streak = (await has("poster"))
  ? await page.evaluate(() => ({
      id: document.querySelector('[data-testid="poster"]').dataset.poster,
      title: document.querySelector('[data-testid="poster-title"]').textContent,
      line: document.querySelector('[data-testid="poster-line"]').textContent,
      facts: [...document.querySelectorAll('[data-testid="poster-facts"] li')].map((l) =>
        l.textContent.replace(/\s+/g, " ").trim(),
      ),
      bar: document.querySelector(".kc-poster-bar")?.getAttribute("data-lit"),
      go: document.querySelector('[data-testid="poster-go"]').textContent,
      resultBehind: !!document.querySelector('[data-testid="rush-results"]'),
    }))
  : null;
await sleep(1800);
await shot(page, "posters-streak");
await page.click(q("poster-go"));
await sleep(1200);
const again = await page.evaluate(() =>
  document.querySelector('[data-testid="quick-cut"]')?.getAttribute("data-phase"),
);
check(
  "P16 a real first run of the day that takes the streak from 1 to 2 shows the streak poster over its result: '2-day streak', the week bar at 2 of 7, the real best, the result card behind it; its button starts another run",
  streak?.id === "quickcut-streak-2" &&
    streak.title === "2-day streak" &&
    streak.facts.some((f) => /This week: 2 of 7/.test(f)) &&
    streak.facts.some((f) => /Best: \d+/.test(f)) &&
    streak.bar === "2" &&
    streak.go === "Cut again!" &&
    streak.resultBehind &&
    again === "playing",
  { streak, again },
);
await page.waitForSelector(q("rush-results"), { timeout: 50000 });
await sleep(3000);
check("P17 a second run the same day shows no poster (at most one a day)", !(await has("poster")));

check(
  "P8 no console errors",
  logs.filter((l) => !/favicon|ERR_FAILED|net::/.test(l)).length === 0,
  logs.slice(0, 5),
);
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
