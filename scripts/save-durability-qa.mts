/**
 * SAVE DURABILITY QA (bug report 2026-12-02: "Hire Paige came again", "the Server and Cashier are needed again on Day 11", "I bought three days of food twice").
 * Progress came back as an OLDER state on the phone. Playgama's Bridge 2.5 (1 December) throttles cloud writes and lets the cloud win after a login, so the
 * game now defends its own progress. Each scenario runs in its own process (the platform layer remembers the first bridge it sees).
 *
 *  A. a write that fails twice is tried again and lands (the newest state is what is stored)
 *  B. a write that keeps failing is reported ONCE (a bounded reason, no save content) and is tried again in the background until storage recovers
 *  C. a write that "succeeds" but is not kept is read back and written again (and said)
 *  D. a login that puts an OLDER save back in storage is repaired by the game's own newer state
 *  E. a stored save that is FURTHER ALONG (another device) is never overwritten by a repair, only reported
 *  F. Bridge that fails to start twice still starts (the cloud save is read, not an empty localStorage fork)
 *  G. Bridge that never starts: the session is a local fork and is never pushed into the cloud later
 *  H. loading a save changes nothing that matters: hired roles, Paige, stock, wallet, ledger, the day and the level are the same after a round trip
 *  I. no analytics value carries text from the save or an error message
 * Run: npx tsx scripts/save-durability-qa.mts
 */
import { spawnSync } from "node:child_process";

const mode = process.argv[2];

if (!mode) {
  let failures = 0;
  const run = (m: string): { ok: boolean; out: string } => {
    const r = spawnSync("npx", ["tsx", `"${process.argv[1]!}"`, m], {
      shell: true,
      encoding: "utf8",
    });
    const lines = r.stdout.split("\n").filter((l) => l.startsWith("RESULT "));
    return {
      ok: r.status === 0 && lines.length > 0 && lines.every((l) => l.includes(" ok ")),
      out: lines.join("\n") + (lines.length ? "" : (r.stderr || r.stdout).slice(-600)),
    };
  };
  for (const [id, text, m] of [
    ["A", "a write that fails twice is tried again and lands", "writeretry"],
    [
      "B",
      "a write that keeps failing is said once and retried in the background until storage recovers",
      "writefail",
    ],
    ["C", "a write that was not kept is read back and written again", "silentdrop"],
    [
      "D",
      "an older save put back by a login is repaired with the game's newer state",
      "loginrevert",
    ],
    ["E", "a stored save further along is never overwritten, only reported", "ahead"],
    ["F", "Bridge that fails to start twice still starts and the cloud save is read", "initretry"],
    ["G", "Bridge that never starts: a local fork that is never pushed into the cloud", "initfail"],
    [
      "H",
      "a save loads back with the same hires, Paige, stock, wallet, ledger, day and level",
      "roundtrip",
    ],
  ] as const) {
    const r = run(m);
    console.log(`  ${r.ok ? "ok " : "FAIL"} ${id}: ${text}`);
    if (!r.ok) {
      failures++;
      console.log(r.out);
    }
  }
  console.log(
    failures ? `\nSAVE DURABILITY QA: ${failures} FAILED` : "\nSAVE DURABILITY QA: ALL PASS",
  );
  process.exit(failures ? 1 : 0);
}

// ── the child: a stub Bridge whose storage behaves as the mode says ──
type Ev = { name: string; data: Record<string, unknown> };
const events: Ev[] = [];
const store: Record<string, string | undefined> = {};
const local: Record<string, string> = {};
let setCalls = 0;
let initCalls = 0;
let broken = false;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const bridge = {
  EVENT_NAME: {
    PAUSE_STATE_CHANGED: "p",
    AUDIO_STATE_CHANGED: "a",
    INTERSTITIAL_STATE_CHANGED: "i",
    REWARDED_STATE_CHANGED: "r",
  },
  initialize: () => {
    initCalls++;
    if ((mode === "initretry" && initCalls <= 2) || mode === "initfail")
      return Promise.reject(new Error("initialization failed"));
    return Promise.resolve();
  },
  platform: { language: "en", isAudioEnabled: true, on() {}, sendMessage() {} },
  storage: {
    get: (keys: string[]) => Promise.resolve(keys.map((k) => store[k] ?? null)),
    set: (keys: string[], values: string[]) => {
      setCalls++;
      if (mode === "writeretry" && setCalls <= 2)
        return Promise.reject(new Error("temporary failure"));
      if (mode === "writefail" && broken)
        return Promise.reject(new Error("STORAGE_QUOTA_EXCEEDED: too big"));
      if (mode === "silentdrop" && setCalls === 1) return Promise.resolve(); // "saved", but not kept
      keys.forEach((k, i) => (store[k] = values[i]));
      return Promise.resolve();
    },
  },
  advertisement: {
    isInterstitialSupported: false,
    isRewardedSupported: false,
    on() {},
    off() {},
    showInterstitial() {},
    showRewarded() {},
  },
  analytics: {
    send: (name: string, data: Record<string, unknown>) => {
      events.push({ name, data });
      return Promise.resolve();
    },
  },
};
const g = globalThis as unknown as Record<string, unknown>;
g.window = { bridge, addEventListener() {}, removeEventListener() {} };
g.localStorage = {
  getItem: (k: string) => local[k] ?? null,
  setItem: (k: string, v: string) => void (local[k] = v),
  removeItem: (k: string) => void delete local[k],
};
console.error = () => {};
console.warn = () => {};

const out = (ok: boolean, what: string, detail?: unknown) =>
  console.log(`RESULT ${ok ? "ok " : "FAIL"} ${what}${ok ? "" : " " + JSON.stringify(detail)}`);
const { SaveManager, DEFAULT_SAVE, SAVE_TIMING } = await import("../src/game/SaveManager.ts");
const { INIT_TIMING } = await import("../src/game/PlayablesSDK.ts");
Object.assign(SAVE_TIMING, {
  writeRetryMs: [5, 5, 5],
  verifyAfterMs: 30,
  backgroundRetryMs: 40,
  maxBackgroundTries: 6,
});
INIT_TIMING.retryMs = [5, 5];
INIT_TIMING.cooldownMs = 60;

const storedSave = (): Record<string, unknown> | null => {
  const raw = store["knifecraft_save"];
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
};
const settle = () => sleep(20);

if (mode === "writeretry") {
  const base = await SaveManager.load();
  await SaveManager.save({ ...base, credits: base.credits + 500 });
  out(setCalls === 3, "tried three times (two failures, then it landed)", setCalls);
  out(
    storedSave()?.credits === base.credits + 500,
    "the newest state is stored",
    storedSave()?.credits,
  );
} else if (mode === "writefail") {
  const base = await SaveManager.load();
  broken = true;
  let rejected = false;
  await SaveManager.save({ ...base, credits: base.credits + 100 }).catch(() => (rejected = true));
  out(rejected, "the caller is told the write failed", rejected);
  await SaveManager.save({ ...base, credits: base.credits + 200 }).catch(() => undefined);
  await sleep(10);
  const failed = events.filter((e) => e.name === "save_write_failed");
  out(failed.length === 1, "said once for the whole episode", failed.length);
  out(
    failed[0]?.data.reason === "quota" &&
      typeof failed[0]?.data.bytes === "number" &&
      !JSON.stringify(failed[0]?.data).includes("too big"),
    "a bounded reason, a size, and no message text",
    failed[0]?.data,
  );
  broken = false;
  await sleep(SAVE_TIMING.backgroundRetryMs * 3);
  out(
    storedSave()?.credits === base.credits + 200,
    "after the recovery the NEWEST state is stored",
    storedSave()?.credits,
  );
} else if (mode === "silentdrop") {
  const base = await SaveManager.load();
  await SaveManager.save({ ...base, credits: base.credits + 300 });
  await settle();
  out(storedSave() === null, "(the stub kept nothing the first time)", storedSave());
  const r = await SaveManager.verifyNow();
  await sleep(40);
  out(r === "repaired", "the read-back saw it and repaired it", r);
  out(
    storedSave()?.credits === base.credits + 300,
    "the state is stored now",
    storedSave()?.credits,
  );
  const rep = events.find((e) => e.name === "save_repaired");
  out(!!rep && rep.data.found === "empty", "said: found empty", rep);
} else if (mode === "loginrevert") {
  const base = await SaveManager.load();
  const here = {
    ...base,
    credits: base.credits + 900,
    business: {
      ...base.business,
      restaurantDay: { ...(base.business as { restaurantDay?: object }).restaurantDay, day: 11 },
    },
  } as typeof base;
  await SaveManager.save(here);
  await sleep(60);
  const older = {
    ...here,
    credits: base.credits + 10,
    business: {
      ...here.business,
      restaurantDay: { ...(here.business as { restaurantDay?: object }).restaurantDay, day: 4 },
    },
  };
  store["knifecraft_save"] = JSON.stringify(older); // the cloud wins after a login: an older copy is back
  const r = await SaveManager.verifyNow();
  await sleep(40);
  out(r === "repaired", "the older copy was noticed and repaired", r);
  out(
    storedSave()?.credits === base.credits + 900,
    "the game's newer state is back in storage",
    storedSave()?.credits,
  );
  const rep = events.find((e) => e.name === "save_repaired");
  out(!!rep && rep.data.found === "older", "said: found older", rep);
} else if (mode === "ahead") {
  const base = await SaveManager.load();
  await SaveManager.save({ ...base, credits: base.credits + 1 });
  await sleep(60);
  const further = {
    ...base,
    credits: base.credits + 7777,
    levelProgress: { ...base.levelProgress, completedLevelIds: ["level-1", "level-2", "level-3"] },
  };
  store["knifecraft_save"] = JSON.stringify(further); // another device went further
  const before = store["knifecraft_save"];
  const r = await SaveManager.verifyNow();
  await sleep(40);
  out(r === "ahead", "recognised as further along", r);
  out(store["knifecraft_save"] === before, "not overwritten", storedSave()?.credits);
  out(
    events.some((e) => e.name === "save_storage_ahead"),
    "reported",
    events,
  );
} else if (mode === "initretry") {
  store["knifecraft_save"] = JSON.stringify({ ...DEFAULT_SAVE, credits: 555500 });
  local["knifecraft.save.v1"] = JSON.stringify({ ...DEFAULT_SAVE, credits: 1 }); // an old fork
  const save = await SaveManager.load();
  out(initCalls === 3, "started on the third try", initCalls);
  out(save.credits === 555500, "the cloud save was read (not the local fork)", save.credits);
} else if (mode === "initfail") {
  local["knifecraft.save.v1"] = JSON.stringify({ ...DEFAULT_SAVE, credits: 1200 });
  store["knifecraft_save"] = JSON.stringify({ ...DEFAULT_SAVE, credits: 999900 });
  const save = await SaveManager.load();
  out(save.credits === 1200, "plays from the local copy", save.credits);
  await sleep(INIT_TIMING.cooldownMs + 30); // Bridge could start later in this stub only if it stopped failing: it never does here
  await SaveManager.save({ ...save, credits: 1300 });
  out(setCalls === 0, "nothing was pushed into the cloud", setCalls);
  out(
    JSON.parse(local["knifecraft.save.v1"]!).credits === 1300,
    "the local copy was kept up to date",
    local,
  );
  out(
    JSON.parse(store["knifecraft_save"]!).credits === 999900,
    "the cloud save is untouched",
    store,
  );
} else if (mode === "roundtrip") {
  const { migrateToUnifiedRestaurant } =
    await import("../src/game/restaurant/restaurantMigration.ts");
  const { hireAssistant, markAssistantSeen } = await import("../src/game/restaurant/assistant.ts");
  const stamped = migrateToUnifiedRestaurant({ ...DEFAULT_SAVE });
  let rich = hireAssistant(stamped);
  rich = markAssistantSeen(rich, "first-pay");
  rich = {
    ...rich,
    credits: 730927,
    levelProgress: {
      ...rich.levelProgress,
      currentLevelId: "level-6",
      highestUnlockedLevelId: "level-6",
      completedLevelIds: ["level-1", "level-2", "level-3", "level-4", "level-5"],
    },
    business: {
      ...rich.business,
      staff: { hiredRoles: ["server", "cashier"] },
      inventory: { ...rich.business.inventory },
      restaurantDay: { ...(rich.business as { restaurantDay?: object }).restaurantDay, day: 11 },
    },
  } as typeof rich;
  store["knifecraft_save"] = JSON.stringify(rich);
  const loaded = await SaveManager.load();
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  out(same(loaded.business.staff, rich.business.staff), "hired roles", loaded.business.staff);
  out(
    same(loaded.business.assistant, rich.business.assistant),
    "Paige: hired and what she has said",
    loaded.business.assistant,
  );
  out(same(loaded.business.inventory, rich.business.inventory), "stock", 0);
  out(
    loaded.credits === 730927 && same(loaded.economyLedger, rich.economyLedger),
    "wallet and ledger",
    loaded.credits,
  );
  out(same(loaded.levelProgress, rich.levelProgress), "levels", loaded.levelProgress);
  out(
    same(
      (loaded.business as { restaurantDay?: unknown }).restaurantDay,
      (rich.business as { restaurantDay?: unknown }).restaurantDay,
    ),
    "the restaurant day",
    0,
  );
  // saving what was loaded and loading it again changes nothing either
  await SaveManager.save(loaded);
  await sleep(10);
  const again = JSON.parse(store["knifecraft_save"]!) as typeof rich;
  out(
    same(again.business.staff, rich.business.staff) &&
      same(again.business.assistant, rich.business.assistant),
    "a second round trip still holds the hires and Paige",
    0,
  );
}
process.exit(0);
