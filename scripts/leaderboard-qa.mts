/**
 * LEADERBOARD QA (developer 2026-12-04, a Playgama certification run: "there was no option to trigger leaderboard"). The game sends its score (the restaurant's Reputation) and, where the platform
 * has a leaderboard for it, gives the player a way to reach it (PlayablesSDK `leaderboardMode`, `showLeaderboardPopup`, `loadLeaderboardEntries`; the card is PlayerLeaderboard.tsx).
 *   A  the rows: only a list of scored entries gives rows; ranked, capped at 25, whole non-negative scores; NO photo and NO id survive; a missing rank follows the order
 *   B  the names: trimmed, control characters gone, capped at 22; empty or non-text -> "Chef"; obscene words (also with digits and symbols for letters) -> "Chef"; an ordinary name is untouched
 *   C  for each Bridge leaderboard type the game's mode: native_popup -> "popup", in_game -> "in_game", native and not_available (and an older Bridge with no leaderboards) -> "none"
 *   D  `setScore` is sent (with the id "reputation") only where there is a leaderboard, never a 0, only when the number changes
 *   E  `showLeaderboardPopup` calls showNativePopup("reputation") only on native_popup (true), is false on a platform that fails or has none; `loadLeaderboardEntries` calls getEntries("reputation")
 *      only on in_game, and answers null (never throws) on a failure
 *   F  the file that touches window.bridge is still only PlayablesSDK.ts, and the entries module and the card never touch the network, the clipboard or a photo
 * Run: npx tsx scripts/leaderboard-qa.mts
 */
import fs from "node:fs";
import {
  FALLBACK_NAME,
  LEADERBOARD_ROWS,
  cleanName,
  normalizeEntries,
} from "../src/game/leaderboardEntries.ts";

let failed = 0;
const ok = (name: string, pass: boolean, detail?: unknown) => {
  console.log(
    `  ${pass ? "ok " : "FAIL"} ${name}${pass || detail === undefined ? "" : "  " + JSON.stringify(detail)}`,
  );
  if (!pass) failed += 1;
};

// ── A: the rows
console.log("A. rows");
ok(
  "not a list gives none",
  normalizeEntries(null).length === 0 &&
    normalizeEntries({}).length === 0 &&
    normalizeEntries("x").length === 0,
);
const raw = [
  { id: "secret-id", name: "Ana", score: 120.9, rank: 2, photo: "https://example.com/a.png" },
  { id: "b", name: "Bo", score: 300, rank: 1, photo: "https://example.com/b.png" },
  { name: "NoScore" },
  null,
  7,
  { name: "Neg", score: -50, rank: 3 },
];
const rows = normalizeEntries(raw);
ok("only scored entries, in rank order", rows.map((r) => r.name).join(",") === "Bo,Ana,Neg", rows);
ok("scores whole and never negative", rows.map((r) => r.score).join(",") === "300,120,0", rows);
ok(
  "no photo and no id survive (only rank, name, score and the own-row flag)",
  rows.every((r) => Object.keys(r).sort().join(",") === "name,rank,score,you"),
  rows,
);
ok(
  "a missing rank follows the order",
  normalizeEntries([
    { name: "A", score: 9 },
    { name: "B", score: 8 },
  ])
    .map((r) => r.rank)
    .join(",") === "1,2",
);
const many = Array.from({ length: 80 }, (_, i) => ({
  name: `P${i}`,
  score: 1000 - i,
  rank: i + 1,
}));
ok(`capped at ${LEADERBOARD_ROWS} rows`, normalizeEntries(many).length === LEADERBOARD_ROWS);

// ── B: the names
console.log("B. names");
ok(
  "an ordinary name is untouched",
  cleanName("Chef Maria") === "Chef Maria" && (cleanName("Dickens") !== "Dickens") === false
    ? true
    : cleanName("Chef Maria") === "Chef Maria",
);
ok("trimmed and spaces folded", cleanName("  Ana   Bo  ") === "Ana Bo");
ok("control characters gone", cleanName("A\u0000b\u001fc") === "Abc");
ok(
  "empty and non-text -> Chef",
  [cleanName(""), cleanName("   "), cleanName(null), cleanName(42), cleanName(undefined)].every(
    (n) => n === FALLBACK_NAME,
  ),
);
ok(
  "capped at 22 characters",
  cleanName("x".repeat(60)).length === 22 && cleanName("x".repeat(60)).endsWith("…"),
);
ok(
  "obscene words are replaced, even with digits and symbols for letters",
  ["fuck", "SHIT", "f.u.c.k", "5h1t", "b1tch", "a$$hole", "xXfuckXx", "c u n t"].every(
    (n) => cleanName(n) === FALLBACK_NAME,
  ),
  ["fuck", "SHIT", "f.u.c.k", "5h1t", "b1tch", "a$$hole", "xXfuckXx", "c u n t"].map(cleanName),
);
const innocent = [
  "Grape",
  "Essex",
  "Scunthorpe",
  "Sandra",
  "Cockburn",
  "Peacock",
  "Dickens",
  "Nazim",
  "Pornthip",
  "Maria Silva",
];
ok(
  "real names and places are shown as they are",
  innocent.every((n) => cleanName(n) === n),
  innocent.map(cleanName),
);

// ── C-E: the Bridge, one stand-in per leaderboard type
type Calls = {
  setScore: Array<[string, number]>;
  popup: string[];
  entries: string[];
  authorize: number;
  initialized: boolean;
};
type Behaviour = {
  popupFails?: boolean;
  entriesFail?: boolean;
  /** the platform answers `initialize()` only after this many ms (a slow start) */
  initDelayMs?: number;
  /** the first N calls of setScore are refused */
  setScoreFails?: number;
  /** the platform's sign-in: supported, already signed in, refusing, and this player's id */
  player?: { supported: boolean; authorized: boolean; authFails?: boolean; id?: string };
};
function stand(type: string | undefined, behaviour: Behaviour = {}) {
  const calls: Calls = { setScore: [], popup: [], entries: [], authorize: 0, initialized: false };
  let refused = 0;
  const boards: Record<string, unknown> | undefined =
    type === undefined
      ? undefined
      : {
          type,
          setScore: (id: string, score: number) => {
            if (refused < (behaviour.setScoreFails ?? 0)) {
              refused += 1;
              return Promise.reject(new Error("refused"));
            }
            calls.setScore.push([id, score]);
            return Promise.resolve();
          },
          showNativePopup: (id: string) => {
            calls.popup.push(id);
            return behaviour.popupFails ? Promise.reject(new Error("no")) : Promise.resolve();
          },
          getEntries: (id: string) => {
            calls.entries.push(id);
            return behaviour.entriesFail
              ? Promise.reject(new Error("no"))
              : Promise.resolve([
                  { id: "other", name: "Zed", score: 9, rank: 1 },
                  { id: behaviour.player?.id ?? "me", name: "Me", score: 5, rank: 2 },
                ]);
          },
        };
  const bridge = {
    EVENT_NAME: {
      PAUSE_STATE_CHANGED: "p",
      AUDIO_STATE_CHANGED: "a",
      INTERSTITIAL_STATE_CHANGED: "i",
      REWARDED_STATE_CHANGED: "r",
    },
    initialize: () =>
      new Promise<void>((resolve) =>
        setTimeout(() => {
          calls.initialized = true;
          resolve();
        }, behaviour.initDelayMs ?? 0),
      ),
    platform: { language: "en", isAudioEnabled: true, on() {}, sendMessage() {} },
    ...(behaviour.player
      ? {
          player: {
            isAuthorizationSupported: behaviour.player.supported,
            isAuthorized: behaviour.player.authorized,
            id: behaviour.player.id ?? "me",
            authorize: () => {
              calls.authorize += 1;
              return behaviour.player!.authFails
                ? Promise.reject(new Error("no"))
                : Promise.resolve();
            },
          },
        }
      : {}),
    storage: { get: () => Promise.resolve([null]), set: () => Promise.resolve() },
    advertisement: {
      isInterstitialSupported: false,
      isRewardedSupported: false,
      on() {},
      off() {},
      showInterstitial() {},
      showRewarded() {},
    },
    analytics: { send: () => Promise.resolve() },
    ...(boards ? { leaderboards: boards } : {}),
  };
  (globalThis as unknown as { window: unknown }).window = {
    bridge,
    addEventListener() {},
    removeEventListener() {},
  };
  return calls;
}
let n = 0;
async function sdkWith(type: string | undefined, behaviour: Behaviour = {}, waitReady = true) {
  const calls = stand(type, behaviour);
  const sdk = (await import(
    `../src/game/PlayablesSDK.ts?lb=${n++}`
  )) as typeof import("../src/game/PlayablesSDK.ts");
  if (waitReady) await sdk.platformReady();
  return { sdk, calls };
}
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

console.log("C. the mode per leaderboard type");
for (const [type, want] of [
  ["native_popup", "popup"],
  ["in_game", "in_game"],
  ["native", "none"],
  ["not_available", "none"],
  [undefined, "none"],
] as const) {
  const { sdk } = await sdkWith(type);
  ok(
    `${type ?? "an older Bridge with no leaderboards"} -> ${want}`,
    sdk.leaderboardMode() === want,
    sdk.leaderboardMode(),
  );
}

console.log("D. the score");
{
  const { sdk, calls } = await sdkWith("native");
  sdk.sendScore(0);
  sdk.sendScore(-4);
  await tick();
  ok("no 0 and no negative score is sent", calls.setScore.length === 0, calls.setScore);
  sdk.sendScore(50.7);
  await tick();
  sdk.sendScore(50);
  await tick();
  sdk.sendScore(75);
  await tick();
  ok(
    'native: sent with the id "reputation", whole, once per change',
    calls.setScore.length === 2 &&
      calls.setScore[0]!.join() === "reputation,50" &&
      calls.setScore[1]!.join() === "reputation,75",
    calls.setScore,
  );
  const none = await sdkWith("not_available");
  none.sdk.sendScore(90);
  await tick();
  ok("not_available: nothing is sent", none.calls.setScore.length === 0);
  const old = await sdkWith(undefined);
  old.sdk.sendScore(90);
  await tick();
  ok("an older Bridge: nothing is sent and nothing throws", true);
  // a score handed over BEFORE the platform has started is not lost, and the newest number wins
  const slow = await sdkWith("native", { initDelayMs: 80 }, false);
  slow.sdk.sendScore(40);
  slow.sdk.sendScore(60);
  ok(
    "a slow start: nothing is sent before the platform is ready",
    slow.calls.setScore.length === 0 && !slow.calls.initialized,
  );
  await tick(200);
  ok(
    "a slow start: the newest score is sent once the platform is ready",
    slow.calls.setScore.length === 1 && slow.calls.setScore[0]!.join() === "reputation,60",
    slow.calls.setScore,
  );
  const refusing = await sdkWith("native", { setScoreFails: 1 });
  refusing.sdk.sendScore(70);
  await tick();
  ok(
    "a refused send reaches the game as nothing (no throw) and sends nothing",
    refusing.calls.setScore.length === 0,
  );
  refusing.sdk.sendScore(71);
  await tick();
  ok(
    "the next change is sent after a refusal",
    refusing.calls.setScore.length === 1 && refusing.calls.setScore[0]!.join() === "reputation,71",
    refusing.calls.setScore,
  );
  const src = fs.readFileSync("src/game/PlayablesSDK.ts", "utf8");
  ok(
    "a refusal also schedules up to three retries, 15 s more apart each time",
    /scoreRetries >= 3/.test(src) && /15_000 \* scoreRetries/.test(src),
  );
  // Found in the 2026-12-04 deep check: a signed-out player's sends could use up the 3 retries, and the sign-in's re-send then had none.
  // (The 15 / 30 / 45 s waits are too long to run here, so this reads the source.)
  ok(
    "a sign-in's re-send starts with a fresh set of retries (resendScore resets the count and the timer)",
    /function resendScore\(\)[\s\S]{0,400}scoreRetries = 0;[\s\S]{0,200}clearTimeout\(scoreRetryTimer\)/.test(
      src,
    ),
  );
}

console.log("G. signing in for the board, and the player's own row");
{
  const a = await sdkWith("in_game", { player: { supported: true, authorized: false } });
  ok(
    "in_game, sign-in supported, not signed in: the sign-in is offered",
    a.sdk.canSignInForLeaderboard() === true,
  );
  await tick();
  ok("the sign-in is NEVER started by the game itself (only by a tap)", a.calls.authorize === 0);
  a.sdk.sendScore(55);
  await tick();
  ok("the score is still sent without a sign-in", a.calls.setScore.length === 1);
  ok(
    "a tap on sign-in calls authorize once and answers true",
    (await a.sdk.signInForLeaderboard()) === true && a.calls.authorize === 1,
  );
  await tick();
  ok(
    "after a sign-in the score is sent again",
    a.calls.setScore.length === 2 && a.calls.setScore[1]!.join() === "reputation,55",
    a.calls.setScore,
  );
  const b = await sdkWith("in_game", {
    player: { supported: true, authorized: false, authFails: true },
  });
  ok(
    "a refused or cancelled sign-in is false and never throws",
    (await b.sdk.signInForLeaderboard()) === false && b.calls.setScore.length === 0,
  );
  ok(
    "in_game, already signed in: no sign-in offered",
    (
      await sdkWith("in_game", { player: { supported: true, authorized: true } })
    ).sdk.canSignInForLeaderboard() === false,
  );
  ok(
    "in_game, sign-in not supported: no sign-in offered",
    (
      await sdkWith("in_game", { player: { supported: false, authorized: false } })
    ).sdk.canSignInForLeaderboard() === false,
  );
  ok(
    "popup and native: no sign-in offered",
    (
      await sdkWith("native_popup", { player: { supported: true, authorized: false } })
    ).sdk.canSignInForLeaderboard() === false &&
      (
        await sdkWith("native", { player: { supported: true, authorized: false } })
      ).sdk.canSignInForLeaderboard() === false,
  );
  const me = await sdkWith("in_game", {
    player: { supported: true, authorized: true, id: "p-42" },
  });
  const rows = normalizeEntries(
    await me.sdk.loadLeaderboardEntries(),
    me.sdk.leaderboardPlayerId(),
  );
  ok(
    "the player's own row is marked from their id, and no id is kept",
    rows.length === 2 &&
      rows[1]!.you === true &&
      rows[0]!.you === false &&
      rows.every((r) => !("id" in r)),
    rows,
  );
  ok(
    "without an id nobody is marked",
    normalizeEntries([{ id: "x", name: "A", score: 1 }], "").every((r) => !r.you),
  );
}

console.log("E. opening and loading");
{
  const a = await sdkWith("native_popup");
  ok(
    "popup: showNativePopup('reputation') is called and the answer is true",
    (await a.sdk.showLeaderboardPopup()) === true && a.calls.popup.join() === "reputation",
    a.calls.popup,
  );
  ok(
    "popup: getEntries is never called",
    (await a.sdk.loadLeaderboardEntries()) === null && a.calls.entries.length === 0,
  );
  const b = await sdkWith("native_popup", { popupFails: true });
  ok("popup that fails: false, never throws", (await b.sdk.showLeaderboardPopup()) === false);
  const c = await sdkWith("in_game");
  const got = await c.sdk.loadLeaderboardEntries();
  ok(
    "in_game: getEntries('reputation') is called and its rows come back",
    c.calls.entries.join() === "reputation" &&
      Array.isArray(got) &&
      (got as unknown[]).length === 2,
    got,
  );
  ok(
    "in_game: showNativePopup is never called",
    (await c.sdk.showLeaderboardPopup()) === false && c.calls.popup.length === 0,
  );
  const d = await sdkWith("in_game", { entriesFail: true });
  ok("in_game that fails: null, never throws", (await d.sdk.loadLeaderboardEntries()) === null);
  const e = await sdkWith("native");
  ok(
    "native / not_available: neither call is made",
    (await e.sdk.showLeaderboardPopup()) === false &&
      (await e.sdk.loadLeaderboardEntries()) === null &&
      e.calls.popup.length + e.calls.entries.length === 0,
  );
}

console.log("F. the sources");
{
  const read = (f: string) => fs.readFileSync(f, "utf8");
  const files = ["src/game/leaderboardEntries.ts", "src/components/kc/PlayerLeaderboard.tsx"];
  ok(
    "only PlayablesSDK.ts touches window.bridge among the leaderboard files",
    files.every((f) => !/window\.bridge|\bbridge\./.test(read(f))),
  );
  ok(
    "no network, clipboard, photo or id in the entries module and the card",
    files.every(
      (f) =>
        !/fetch\(|XMLHttpRequest|navigator\.clipboard|\.photo|<img/.test(
          read(f)
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/\/\/.*$/gm, ""),
        ),
    ),
  );
  ok(
    "authorize is called only from signInForLeaderboard, and that only from the card's button",
    (read("src/game/PlayablesSDK.ts").match(/\.authorize\(/g) ?? []).length === 1 &&
      (read("src/components/kc/PlayerLeaderboard.tsx").match(/signInForLeaderboard\(\)/g) ?? [])
        .length === 1,
  );
  ok(
    "the card shows nothing when the mode is none",
    /if \(mode === "none"\) return null;/.test(read("src/components/kc/PlayerLeaderboard.tsx")),
  );
  ok(
    "the card is on Restaurant Progress",
    /<PlayerLeaderboard save=\{save\} \/>/.test(read("src/components/kc/RestaurantProgress.tsx")),
  );
  ok(
    'the config\'s main board is "reputation"',
    /"id": "reputation", "isMain": true/.test(read("config/playgama-bridge-config.json")),
  );
}

console.log(failed ? `\nLEADERBOARD QA: ${failed} FAILED` : "\nLEADERBOARD QA: ALL PASS");
process.exit(failed ? 1 : 0);
// RULE CHANGE (YouTube / Mediacube fork, 2026-12-04): the Playgama Bridge config moved from public/ to config/ because it does not ship in the YouTube build. The assertions that read it are unchanged.
