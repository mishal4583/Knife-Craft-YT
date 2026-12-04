// THE LEADERBOARD CAN BE REACHED (developer 2026-12-04, a Playgama certification run: the game sent its score but there was nothing to press, and the tester was stuck). Restaurant build, real browser,
// with a stand-in Bridge for each leaderboard type (Bridge `leaderboards.type`). On Restaurant Progress:
//   L1 native_popup: a "Leaderboard" card with an "Open leaderboard" button (>= 48 px); a tap calls showNativePopup("reputation") once
//   L2 in_game: "Show top players" loads the rows (rank, name, score; an obscene name shows as "Chef"; no picture), "Hide" folds them; a failed load says so and "Try again" works
//   L3 native: NO card (the platform draws its own); the score was still sent
//   L4 not_available: NO card and no score sent
//   L5 the score sent is the Reputation the card shows ("Your Reputation")
//   L6 at 360x640 and 1397x842 the opened card fits the window: no sideways scroll, every button and row inside the window, buttons >= 48 px
//   L7 no console errors
// Prints PASS/FAIL per check and exits 1 on any failure. Run from the repo root. Screenshots: out/leaderboard-<type>-<size>.png.
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const save = () =>
  seedSave({
    credits: 4265.42,
    business: {
      ...MOVED_IN_BUSINESS,
      firstPlays: [
        "stockroom",
        "inspection",
        "fridge-sort",
        "fridge-check",
        "car-park",
        "kitchen-dispatch",
      ],
    },
    levelProgress: {
      currentLevelId: "level-12",
      highestUnlockedLevelId: "level-12",
      completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

/** Opens Restaurant Progress from the Kitchen (a "no card" check proves nothing unless it is really open). */
async function openProgress(page, type) {
  await page.evaluate(() => document.querySelector('[data-testid="kitchen-rank"]')?.click());
  await sleep(1600);
  // the rank card opens Achievements first while rewards wait to be collected: its Back button leads to Restaurant Progress
  if (!(await page.evaluate(() => !!document.querySelector('[data-testid="city-leaderboard"]')))) {
    await page.evaluate(() => {
      const b = [...document.querySelectorAll("button")].find(
        (x) =>
          x.getBoundingClientRect().width > 0 &&
          /back|‹/i.test((x.getAttribute("aria-label") ?? "") + x.textContent),
      );
      b?.click();
    });
    await sleep(1600);
  }
  // a "no card" check proves nothing unless Restaurant Progress is really open
  if (!(await page.evaluate(() => !!document.querySelector('[data-testid="city-leaderboard"]'))))
    throw new Error(`Restaurant Progress did not open (${type})`);
}

/** One browser per leaderboard type: the stand-in sets `bridge.leaderboards` right after the real Bridge starts. */
async function session(type) {
  const { browser, page, logs } = await launch();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
  await page.evaluateOnNewDocument((t) => {
    window.__lb = {
      setScore: [],
      popup: [],
      entries: [],
      fail: false,
      authorize: 0,
      authFails: true,
      authorized: false,
    };
    let real;
    Object.defineProperty(window, "bridge", {
      configurable: true,
      get: () => real,
      set(b) {
        real = b;
        const init = b.initialize.bind(b);
        b.initialize = (...args) =>
          init(...args).then((r) => {
            if (t !== "older") {
              const boards = {
                type: t === "in_game_signin" ? "in_game" : t,
                setScore: (id, score) => {
                  window.__lb.setScore.push([id, score]);
                  return Promise.resolve();
                },
                showNativePopup: (id) => {
                  window.__lb.popup.push(id);
                  return Promise.resolve();
                },
                getEntries: (id) => {
                  window.__lb.entries.push(id);
                  return window.__lb.fail
                    ? Promise.reject(new Error("down"))
                    : Promise.resolve([
                        {
                          id: "p1",
                          name: "Marta",
                          score: 5200,
                          rank: 1,
                          photo: "https://example.com/p1.png",
                        },
                        {
                          id: "p2",
                          name: "fuck_you",
                          score: 4100,
                          rank: 2,
                          photo: "https://example.com/p2.png",
                        },
                        { id: "p3", name: "Chef Ahmed", score: 3900, rank: 3 },
                        { id: "p4", name: "Lin", score: 800, rank: 4 },
                      ]);
                },
              };
              Object.defineProperty(b, "leaderboards", { get: () => boards, configurable: true });
              if (t === "in_game_signin") {
                // a platform with a sign-in: the player is anonymous until authorize() succeeds (the first try is refused, as a cancelled login is)
                const player = {
                  isAuthorizationSupported: true,
                  get isAuthorized() {
                    return window.__lb.authorized;
                  },
                  get id() {
                    return window.__lb.authorized ? "p3" : null;
                  },
                  authorize: () => {
                    window.__lb.authorize += 1;
                    if (window.__lb.authFails) return Promise.reject(new Error("cancelled"));
                    window.__lb.authorized = true;
                    return Promise.resolve();
                  },
                };
                Object.defineProperty(b, "player", { get: () => player, configurable: true });
              }
            }
            return r;
          });
      },
    });
  }, type);
  await boot(page, save());
  await sleep(1800);
  // put Paige's cards away, as a player does
  for (let i = 0; i < 6; i++) {
    const gone = await page.evaluate(() => {
      const b = [...document.querySelectorAll("button")].find((x) =>
        /^(Later|Got it)$/.test((x.textContent ?? "").trim()),
      );
      if (!b) return true;
      b.click();
      return false;
    });
    if (gone) break;
    await sleep(900);
  }
  await openProgress(page, type);
  return { browser, page, logs };
}

const card = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('[data-testid="player-leaderboard"]');
    if (!c) return null;
    const btn = c.querySelector('[data-testid="player-leaderboard-open"]');
    const r = btn?.getBoundingClientRect();
    return {
      mode: c.getAttribute("data-mode"),
      mine: c.querySelector('[data-testid="player-leaderboard-mine"]')?.textContent,
      button: btn?.textContent?.trim(),
      buttonH: r ? Math.round(r.height) : 0,
      rows: [...c.querySelectorAll("[data-leaderboard-rank]")].map((x) =>
        x.textContent.replace(/\s+/g, " ").trim(),
      ),
      images: c.querySelectorAll("img[src^='http']").length,
      failed: !!c.querySelector('[data-testid="player-leaderboard-failed"]'),
    };
  });
const tap = async (page, sel) => {
  await page.evaluate((s) => document.querySelector(s)?.click(), sel);
  await sleep(900);
};
const lb = (page) => page.evaluate(() => window.__lb);

let allLogs = [];
try {
  // ── native_popup
  {
    const { browser, page, logs } = await session("native_popup");
    allLogs.push(...logs);
    const c = await card(page);
    check(
      "L1 native_popup: the card is there with an Open leaderboard button of at least 48 px",
      !!c && c.mode === "popup" && /Open leaderboard/.test(c.button ?? "") && c.buttonH >= 48,
      c,
    );
    await shot(page, "leaderboard-popup-390x844");
    await tap(page, '[data-testid="player-leaderboard-open"]');
    const s = await lb(page);
    check(
      'L1 a tap calls showNativePopup("reputation") once and draws no rows of its own',
      s.popup.join() === "reputation" && (await card(page)).rows.length === 0,
      s.popup,
    );
    const last = s.setScore.at(-1);
    check(
      "L5 the score sent is the Reputation the card shows",
      !!last &&
        last[0] === "reputation" &&
        String(last[1]) === (c?.mine ?? "").replace(/[^\d]/g, ""),
      { last, shown: c?.mine },
    );
    await browser.close();
  }
  // ── in_game
  {
    const { browser, page, logs } = await session("in_game");
    allLogs.push(...logs);
    const c0 = await card(page);
    check(
      "L2 in_game: the card has a Show top players button (>= 48 px) and no rows yet",
      !!c0 &&
        c0.mode === "in_game" &&
        /Show top players/.test(c0.button ?? "") &&
        c0.buttonH >= 48 &&
        c0.rows.length === 0,
      c0,
    );
    await tap(page, '[data-testid="player-leaderboard-open"]');
    const c1 = await card(page);
    check(
      "L2 the rows load: ranks and scores in order, the obscene name shows as Chef, and there are no pictures",
      !!c1 &&
        c1.rows.length === 4 &&
        /^1\s*Marta/.test(c1.rows[0]) &&
        /^2\s*Chef/.test(c1.rows[1]) &&
        !/fuck/i.test(c1.rows.join(" ")) &&
        c1.images === 0 &&
        /5200/.test(c1.rows[0]),
      c1,
    );
    check(
      'L2 getEntries was asked for "reputation"',
      (await lb(page)).entries.join() === "reputation",
    );
    check(
      "L8 in_game on a platform with no sign-in: no sign-in button",
      !(await page.evaluate(
        () => !!document.querySelector('[data-testid="player-leaderboard-signin"]'),
      )),
    );
    await shot(page, "leaderboard-in_game-390x844");
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
    await sleep(600);
    await tap(page, '[data-testid="player-leaderboard-open"]');
    const folded = await card(page);
    check(
      "L2 Hide folds the rows away",
      !!folded && folded.rows.length === 0 && /Show top players/.test(folded.button ?? ""),
      folded,
    );
    // a failed load, then Try again
    await page.evaluate(() => (window.__lb.fail = true));
    await tap(page, '[data-testid="player-leaderboard-open"]');
    const bad = await card(page);
    check(
      "L2 a failed load says so and offers Try again (no rows, no error thrown)",
      !!bad && bad.failed && bad.rows.length === 0,
      bad,
    );
    await page.evaluate(() => (window.__lb.fail = false));
    await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid="player-leaderboard-failed"] button')]
        .find((b) => /Try again/.test(b.textContent))
        ?.click(),
    );
    await sleep(1000);
    const again = await card(page);
    check(
      "L2 Try again loads the rows",
      !!again && again.rows.length === 4 && !again.failed,
      again,
    );
    // layout at a phone and a wide window, opened (a switch of layout rebuilds the screen: open Progress again)
    for (const [w, h] of [
      [360, 640],
      [1397, 842],
    ]) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 900 });
      await sleep(1200);
      for (let i = 0; i < 4; i++) {
        const gone = await page.evaluate(() => {
          const b = [...document.querySelectorAll("button")].find((x) =>
            /^(Later|Got it)$/.test((x.textContent ?? "").trim()),
          );
          if (!b) return true;
          b.click();
          return false;
        });
        if (gone) break;
        await sleep(800);
      }
      if (
        !(await page.evaluate(() => !!document.querySelector('[data-testid="player-leaderboard"]')))
      )
        await openProgress(page, "in_game");
      if ((await card(page))?.rows.length === 0)
        await tap(page, '[data-testid="player-leaderboard-open"]');
      await page.evaluate(() =>
        document
          .querySelector('[data-testid="player-leaderboard"]')
          ?.scrollIntoView({ block: "center" }),
      );
      await sleep(500);
      const m = await page.evaluate(() => {
        const c = document.querySelector('[data-testid="player-leaderboard"]');
        if (!c) return null;
        const els = [...c.querySelectorAll("button, [data-leaderboard-rank]")];
        const out = els.filter((e) => {
          const r = e.getBoundingClientRect();
          return r.left < -1 || r.right > window.innerWidth + 1;
        }).length;
        const small = [...c.querySelectorAll("button")].filter(
          (b) => b.getBoundingClientRect().height < 47.5,
        ).length;
        return {
          sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
          outside: out,
          smallButtons: small,
          controls: els.length,
          rows: c.querySelectorAll("[data-leaderboard-rank]").length,
        };
      });
      await shot(page, `leaderboard-in_game-${w}x${h}`);
      check(
        `L6 ${w}x${h}: the opened card fits the window (no sideways scroll, nothing outside it, buttons >= 48 px)`,
        !!m && !m.sideways && m.outside === 0 && m.smallButtons === 0 && m.rows === 4,
        m,
      );
    }
    await browser.close();
  }
  // ── in_game on a platform with a sign-in (Yandex, Y8)
  {
    const { browser, page, logs } = await session("in_game_signin");
    allLogs.push(...logs);
    const signin = () =>
      page.evaluate(() => {
        const w = document.querySelector('[data-testid="player-leaderboard-signin"]');
        const b = w?.querySelector("button");
        return w && b
          ? { text: (b.textContent ?? "").trim(), h: b.getBoundingClientRect().height }
          : null;
      });
    const s0 = await signin();
    const before = await lb(page);
    check(
      "L8 sign-in: the button is offered (>= 48 px), and the game did not sign anyone in by itself",
      !!s0 && /Sign in/.test(s0.text) && s0.h >= 48 && before.authorize === 0,
      { s0, authorize: before.authorize },
    );
    await page.evaluate(() =>
      document
        .querySelector('[data-testid="player-leaderboard"]')
        ?.scrollIntoView({ block: "center" }),
    );
    await sleep(400);
    await shot(page, "leaderboard-signin-390x844");
    await tap(page, '[data-testid="player-leaderboard-open"]');
    await sleep(1200);
    await tap(page, '[data-testid="player-leaderboard-signin"] button');
    await sleep(1200);
    const refused = await page.evaluate(() => ({
      note: [...document.querySelectorAll('[data-testid="player-leaderboard"] [role="status"]')]
        .map((n) => (n.textContent ?? "").trim())
        .join(" | "),
      stillThere: !!document.querySelector('[data-testid="player-leaderboard-signin"] button'),
    }));
    check(
      "L8 a cancelled sign-in says so, keeps the button and changes nothing else",
      /Sign-in didn't work/.test(refused.note) &&
        refused.stillThere &&
        (await lb(page)).authorize === 1,
      refused,
    );
    const sentBefore = (await lb(page)).setScore.length;
    await page.evaluate(() => (window.__lb.authFails = false));
    await tap(page, '[data-testid="player-leaderboard-signin"] button');
    await sleep(1800);
    const after = await lb(page);
    const rowsNow = await page.evaluate(() =>
      [...document.querySelectorAll("[data-leaderboard-rank]")].map((r) => ({
        rank: r.getAttribute("data-leaderboard-rank"),
        you: r.hasAttribute("data-leaderboard-you"),
        text: (r.textContent ?? "").replace(/\s+/g, " ").trim(),
      })),
    );
    check(
      "L8 after a sign-in the button goes, the score is sent again and the rows reload with the player's own row marked",
      (await signin()) === null &&
        after.authorize === 2 &&
        after.setScore.length > sentBefore &&
        rowsNow.length === 4 &&
        rowsNow.filter((r) => r.you).length === 1 &&
        rowsNow.find((r) => r.you)?.rank === "3" &&
        /You/.test(rowsNow.find((r) => r.you)?.text ?? ""),
      { authorize: after.authorize, sentBefore, sentAfter: after.setScore.length, rowsNow },
    );
    await page.evaluate(() =>
      document
        .querySelector('[data-testid="player-leaderboard"]')
        ?.scrollIntoView({ block: "center" }),
    );
    await sleep(400);
    await shot(page, "leaderboard-signin-done-390x844");
    await browser.close();
  }
  // ── native and not_available
  for (const type of ["native", "not_available"]) {
    const { browser, page, logs } = await session(type);
    allLogs.push(...logs);
    const c = await card(page);
    const s = await lb(page);
    if (type === "native")
      check(
        "L3 native: no card is shown, and the score was still sent",
        c === null && s.setScore.length > 0 && s.setScore.at(-1)[0] === "reputation",
        { card: c, sent: s.setScore.slice(-1) },
      );
    else
      check(
        "L4 not_available: no card is shown and no score is sent",
        c === null && s.setScore.length === 0,
        { card: c, sent: s.setScore },
      );
    await shot(page, `leaderboard-${type}-390x844`);
    await browser.close();
  }
  // ── an older Bridge with no leaderboards at all
  {
    const { browser, page, logs } = await session("older");
    allLogs.push(...logs);
    check("L4 an older Bridge with no leaderboards: no card", (await card(page)) === null);
    await browser.close();
  }
  const errors = allLogs.filter(
    (l) => /error/i.test(String(l)) && !/favicon|net::ERR|Failed to load resource/i.test(String(l)),
  );
  check("L7 no console errors", errors.length === 0, errors.slice(0, 3));
} catch (e) {
  check("run", false, String(e).slice(0, 400));
}
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `${bad.length} FAILED` : "LEADERBOARD E2E: ALL PASS");
process.exit(bad.length ? 1 : 0);
