/**
 * SAVE SHAPE QA (deep check, developer 2026-12-03). A real player's save is as old as their first visit: every field added to a NESTED save object since then is missing from it.
 * The loader merges `business` one level deep, so a missing INNER field (business.staff.x, business.finance.y, business.chefRecord.z ...) reaches the game as `undefined`, and any screen that
 * reads it without a fallback crashes (a white screen, then "The game hit a snag"). This test makes such saves on purpose:
 *   A. from saves at Levels 1, 12, 40 and 91, delete 1-3 random nested fields of `business` (up to three levels deep), load the result through the REAL loader, and run the game's pure
 *      selectors on it (the routine, the Mini-games shelf, Reputation, the city ranking, Paige's tip, the required games, the chef record, the restaurant day, the wallet invariant).
 *      NONE may throw, and the wallet invariant must hold.
 *   B. the same with WRONG TYPES (a string where an object is, null, NaN): reported only (a corrupted save is not an old save), never failing.
 * Deterministic (a seeded generator). Run: npx tsx scripts/save-shape-qa.mts
 */
import { migrateToUnifiedRestaurant } from "../src/game/restaurant/restaurantMigration.ts";

type Rec = Record<string, unknown>;
const stored: { value: string | null } = { value: null };
const bridge = {
  EVENT_NAME: {
    PAUSE_STATE_CHANGED: "p",
    AUDIO_STATE_CHANGED: "a",
    INTERSTITIAL_STATE_CHANGED: "i",
    REWARDED_STATE_CHANGED: "r",
  },
  initialize: () => Promise.resolve(),
  platform: { language: "en", isAudioEnabled: true, on() {}, sendMessage() {} },
  storage: {
    get: (keys: string[]) => Promise.resolve(keys.map(() => stored.value)),
    set: () => Promise.resolve(),
  },
  advertisement: {
    isInterstitialSupported: false,
    isRewardedSupported: false,
    on() {},
    off() {},
    showInterstitial() {},
    showRewarded() {},
  },
  analytics: { send: () => Promise.resolve() },
};
(globalThis as unknown as { window: unknown }).window = {
  bridge,
  addEventListener() {},
  removeEventListener() {},
};
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: () => null,
  setItem() {},
  removeItem() {},
};
const quiet = console.error;
console.error = () => {};
console.warn = () => {};

const base = await import("../src/game/SaveManager.ts");
const { walletInvariantViolation } = await import("../src/game/economy/wallet.ts");
const { flowSteps, serviceGate } = await import("../src/game/business/deliveryFlow.ts");
const { miniGameViews } = await import("../src/game/business/miniGames.ts");
const { derivedReputation, extraReputation } = await import("../src/game/restaurant/reputation.ts");
const { assistantBeatFor } = await import("../src/game/restaurant/assistant.ts");
const { pendingRequiredPlays } = await import("../src/game/business/requiredPlays.ts");
const { chefRecordOf } = await import("../src/game/restaurant/chefRecord.ts");
const { restaurantDayOf } = await import("../src/game/restaurant/restaurantDay.ts");
const { restaurantLevelOf } = await import("../src/game/restaurant/restaurantMenu.ts");
const { cityRanking } = await import("../src/game/restaurant/cityRanking.ts");

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
const isObj = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);

/** Every path to a key inside `business`, up to three levels deep. */
function paths(obj: Rec, prefix: string[] = [], depth = 0): string[][] {
  const out: string[][] = [];
  for (const [k, v] of Object.entries(obj)) {
    out.push([...prefix, k]);
    if (isObj(v) && depth < 2) out.push(...paths(v, [...prefix, k], depth + 1));
  }
  return out;
}
function setAt(root: Rec, path: string[], fn: (parent: Rec, key: string) => void) {
  let cur: Rec = root;
  for (const k of path.slice(0, -1)) {
    const next = cur[k];
    if (!isObj(next)) return;
    cur = next;
  }
  fn(cur, path[path.length - 1]!);
}

function levelSave(n: number): Rec {
  const fresh = migrateToUnifiedRestaurant({ ...base.DEFAULT_SAVE }) as unknown as Rec;
  return {
    ...fresh,
    credits: 730927,
    levelProgress: {
      ...(fresh.levelProgress as Rec),
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
  };
}

const SELECTORS: Array<[string, (save: any) => unknown]> = [
  [
    "wallet invariant",
    (s) => {
      const v = walletInvariantViolation(s);
      if (v) throw new Error("wallet: " + v);
    },
  ],
  ["routine steps", (s) => flowSteps(s, restaurantLevelOf(s.levelProgress))],
  ["service gate", (s) => serviceGate(s, restaurantLevelOf(s.levelProgress))],
  ["Mini-games shelf", (s) => miniGameViews(s, restaurantLevelOf(s.levelProgress))],
  ["Reputation", (s) => (derivedReputation(s), extraReputation(s))],
  ["city ranking", (s) => cityRanking(s)],
  ["Paige's tip", (s) => assistantBeatFor(s)],
  ["required games", (s) => pendingRequiredPlays(s, restaurantLevelOf(s.levelProgress) + 1)],
  ["chef record", (s) => chefRecordOf(s)],
  ["restaurant day", (s) => restaurantDayOf(s)],
];

const failuresA = new Map<string, { count: number; example: string }>();
const failuresB = new Map<string, number>();
let loadsA = 0;
let loadsB = 0;
let loadErrors = 0;

async function run(seed: number, wrongTypes: boolean, only?: { level: number; path: string[] }) {
  const r = rng(seed);
  const levels = [1, 12, 40, 91];
  const save = JSON.parse(
    JSON.stringify(levelSave(only ? only.level : levels[seed % levels.length]!)),
  ) as Rec;
  const business = save.business as Rec;
  const mutated: string[] = [];
  const count = only ? 1 : 1 + Math.floor(r() * 3);
  const all = paths(business);
  for (let i = 0; i < count; i++) {
    const p = only ? only.path : all[Math.floor(r() * all.length)]!;
    setAt(business, p, (parent, key) => {
      if (!wrongTypes) delete parent[key];
      else parent[key] = [null, "x", Number.NaN, [], { zz: 1 }, -5][Math.floor(r() * 6)];
    });
    mutated.push(p.join("."));
  }
  stored.value = JSON.stringify(save);
  let loaded: unknown;
  try {
    const mod = (await import(
      `../src/game/SaveManager.ts?seed=${seed}-${wrongTypes ? "b" : "a"}`
    )) as typeof base;
    loaded = await mod.SaveManager.load();
  } catch (error) {
    loadErrors += 1;
    const key = `LOAD THROWS | ${String((error as Error).message).slice(0, 90)}`;
    (wrongTypes ? failuresB : (failuresA as unknown as Map<string, number>)).set?.(key, 1);
    if (!wrongTypes) failuresA.set(key, { count: 1, example: mutated.join(", ") });
    return;
  }
  wrongTypes ? (loadsB += 1) : (loadsA += 1);
  for (const [name, fn] of SELECTORS) {
    try {
      fn(loaded);
    } catch (error) {
      const msg = String((error as Error).message)
        .replace(/\s+/g, " ")
        .slice(0, 110);
      const key = `${name} | ${msg}`;
      if (wrongTypes) failuresB.set(key, (failuresB.get(key) ?? 0) + 1);
      else {
        const had = failuresA.get(key);
        failuresA.set(key, {
          count: (had?.count ?? 0) + 1,
          example: had?.example ?? mutated.join(", "),
        });
      }
    }
  }
}

for (let seed = 1; seed <= 240; seed++) await run(seed, false);
// EVERY nested field of `business`, deleted alone, at two levels (a rich save has the most fields)
let exhaustive = 0;
for (const level of [12, 91]) {
  for (const path of paths(levelSave(level).business as Rec)) {
    exhaustive += 1;
    await run(5000 + exhaustive, false, { level, path });
  }
}
for (let seed = 1001; seed <= 1120; seed++) await run(seed, true);
console.error = quiet;

console.log(
  `A. old shapes: ${loadsA} saves loaded (240 random with 1-3 missing inner fields of business, ${exhaustive} with EVERY nested field missing in turn) and ${SELECTORS.length} selectors each`,
);
if (failuresA.size === 0) console.log("  ok  A1: no load or selector threw");
else {
  console.log(`  FAIL A1: ${failuresA.size} different crashes`);
  for (const [key, v] of [...failuresA].sort((a, b) => b[1].count - a[1].count).slice(0, 14))
    console.log(`       x${v.count}  ${key}   (e.g. missing: ${v.example})`);
}
console.log(
  `B. wrong types (information only): ${loadsB} saves loaded, ${failuresB.size} different crash kinds`,
);
for (const [key, n] of [...failuresB].sort((a, b) => b[1] - a[1]).slice(0, 6))
  console.log(`       x${n}  ${key}`);
console.log(failuresA.size ? "\nSAVE SHAPE QA: FAILURES" : "\nSAVE SHAPE QA: ALL PASS");
process.exit(failuresA.size ? 1 : 0);
