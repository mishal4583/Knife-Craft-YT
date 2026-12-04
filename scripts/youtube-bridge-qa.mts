/**
 * YOUTUBE ADAPTER QA (src/game/youtubeBridge.ts): the `ytgame` SDK presented as the Bridge the game's platform layer speaks.
 * Certification points it proves: Integration 2 (firstFrameReady / gameReady), 4 (saveData waits for loadData, under 3 MiB), 5 (audio), 6 (pause),
 * Monetization 2 (YouTube's own ad calls, fixed reward ids), and that nothing is installed outside the Playables environment.
 * Run: npx tsx scripts/youtube-bridge-qa.mts
 */
import fs from "node:fs";
import {
  YT_SAVE_LIMIT_BYTES,
  HEALTH_REPORT_CAP,
  installYouTubeBridge,
  makeYouTubeBridge,
  parseStore,
  serializeStore,
} from "../src/game/youtubeBridge.ts";

let failures = 0;
function ok(name: string, pass: boolean, detail?: unknown): void {
  if (!pass) failures++;
  console.log(
    `${pass ? "  ok  " : "  FAIL"} ${name}${pass || detail === undefined ? "" : "  " + JSON.stringify(detail)}`,
  );
}
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));

type Opts = {
  stored?: string;
  loadFails?: boolean;
  saveFails?: boolean;
  rewarded?: boolean | "reject";
  interstitialFails?: boolean;
  language?: string;
};
function standIn(o: Opts = {}) {
  const log: string[] = [];
  const saved: string[] = [];
  let pauseCb: () => void = () => {};
  let resumeCb: () => void = () => {};
  let audioCb: (e: boolean) => void = () => {};
  let audio = true;
  let loadDone = false;
  const rewardIds: string[] = [];
  const scores: number[] = [];
  const yt = {
    IN_PLAYABLES_ENV: true,
    game: {
      firstFrameReady: () => log.push("firstFrameReady"),
      gameReady: () => log.push("gameReady"),
      loadData: async () => {
        await tick(10);
        if (o.loadFails) throw new Error("load failed");
        loadDone = true;
        log.push("loadData");
        return o.stored ?? "";
      },
      saveData: async (data: string) => {
        if (!loadDone) throw new Error("saveData before loadData is refused");
        if (o.saveFails) throw new Error("save failed");
        saved.push(data);
      },
    },
    system: {
      isAudioEnabled: () => audio,
      onAudioEnabledChange: (cb: (e: boolean) => void) => (audioCb = cb),
      onPause: (cb: () => void) => (pauseCb = cb),
      onResume: (cb: () => void) => (resumeCb = cb),
      getLanguage: async () => o.language ?? "en-GB",
    },
    ads: {
      requestInterstitialAd: async () => {
        if (o.interstitialFails) throw new Error("no ad");
      },
      requestRewardedAd: async (id: string) => {
        rewardIds.push(id);
        if (o.rewarded === "reject") throw new Error("no ad");
        return o.rewarded !== false;
      },
    },
    engagement: {
      sendScore: async (s: { value: number }) => {
        scores.push(s.value);
      },
    },
  };
  return {
    yt,
    log,
    saved,
    rewardIds,
    scores,
    pause: () => pauseCb(),
    resume: () => resumeCb(),
    mute: (e: boolean) => {
      audio = e;
      audioCb(e);
    },
  };
}

console.log("A. the store string");
{
  ok("an empty string (a new player) is an empty store", Object.keys(parseStore("")).length === 0);
  ok(
    "not JSON, an array or a number is an empty store, never a throw",
    Object.keys(parseStore("{oops")).length === 0 &&
      Object.keys(parseStore("[1]")).length === 0 &&
      Object.keys(parseStore("5")).length === 0,
  );
  ok("a stored object round-trips", parseStore(serializeStore({ a: "x", b: { c: 1 } })).a === "x");
  const big = "z".repeat(YT_SAVE_LIMIT_BYTES);
  const lean = parseStore(serializeStore({ knifecraft_save: "s", knifecraft_save_backup: big }));
  ok(
    "a too-big store drops the BACKUP key and keeps the save",
    lean.knifecraft_save === "s" && !("knifecraft_save_backup" in lean),
  );
  const small = parseStore(serializeStore({ knifecraft_save: "s", knifecraft_save_backup: "b" }));
  ok("a small store keeps the backup", small.knifecraft_save_backup === "b");
}

console.log("B. loading and saving (Integration 4)");
{
  const s = standIn({ stored: JSON.stringify({ knifecraft_save: "SAVE-1" }) });
  const b = makeYouTubeBridge(s.yt as never);
  await b.initialize();
  const [v] = await b.storage.get(["knifecraft_save"]);
  ok(
    "initialize loads the stored save before anything is read",
    v === "SAVE-1" && s.log.includes("loadData"),
  );
  await b.storage.set(["knifecraft_save"], ["SAVE-2"]);
  ok(
    "a save goes out after loadData finished, as ONE JSON string",
    s.saved.length === 1 && parseStore(s.saved[0]).knifecraft_save === "SAVE-2",
  );
  await b.storage.set(["knifecraft_save_backup"], ["B"]);
  const last = parseStore(s.saved[1]);
  ok(
    "a second key is added without losing the first",
    last.knifecraft_save === "SAVE-2" && last.knifecraft_save_backup === "B",
  );
  const [again] = await b.storage.get(["knifecraft_save", "missing"]);
  ok(
    "reads come from what was saved; a missing key is null",
    again === "SAVE-2" && (await b.storage.get(["missing"]))[0] === null,
  );

  const f = standIn({ saveFails: true, stored: JSON.stringify({ knifecraft_save: "OLD" }) });
  const bf = makeYouTubeBridge(f.yt as never);
  await bf.initialize();
  let threw = false;
  await bf.storage.set(["knifecraft_save"], ["NEW"]).catch(() => (threw = true));
  ok("a refused save rejects (the game's own retries take over)", threw);
  ok(
    "and the cache keeps the OLD value (it follows only a save that went through)",
    (await bf.storage.get(["knifecraft_save"]))[0] === "OLD",
  );

  const l = standIn({ loadFails: true });
  const bl = makeYouTubeBridge(l.yt as never);
  let initFailed = false;
  await bl.initialize().catch(() => (initFailed = true));
  ok("a failed loadData fails initialize (it is never taken as an empty save)", initFailed);
  l.yt.game.loadData = async () => JSON.stringify({ knifecraft_save: "BACK" });
  await bl.initialize();
  ok(
    "a later initialize tries again and then works",
    (await bl.storage.get(["knifecraft_save"]))[0] === "BACK",
  );
}

console.log("C. ready, pause, audio (Integration 2, 5, 6)");
{
  const s = standIn({ language: "pt-BR" });
  const b = makeYouTubeBridge(s.yt as never);
  await b.initialize();
  ok("the language is the first two letters, lower case", b.platform.language === "pt");
  ok("the platform id is youtube (the game then hides sharing)", b.platform.id === "youtube");
  b.platform.sendMessage("level_started", { world: "1", level: "1" });
  ok("level messages are not YouTube calls", !s.log.includes("gameReady"));
  b.platform.sendMessage("game_ready");
  ok("game_ready calls gameReady()", s.log.filter((x) => x === "gameReady").length === 1);
  const seen: string[] = [];
  b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, (p) => seen.push(p ? "pause" : "resume"));
  b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, (e) => seen.push(e ? "sound" : "mute"));
  s.pause();
  s.resume();
  s.mute(false);
  s.mute(true);
  ok(
    "pause, resume and mute reach the game in order",
    seen.join() === "pause,resume,mute,sound",
    seen,
  );
  s.mute(false);
  ok("isAudioEnabled reads YouTube's setting live", b.platform.isAudioEnabled === false);
}

console.log("D. ads (Monetization 2)");
{
  const s = standIn({ rewarded: true });
  const b = makeYouTubeBridge(s.yt as never);
  await b.initialize();
  const states: string[] = [];
  b.advertisement.on(b.EVENT_NAME.REWARDED_STATE_CHANGED, (x) => states.push(x));
  b.advertisement.showRewarded("daily_gift");
  await tick();
  ok(
    "a rewarded ad: loading, rewarded, closed; the reward id is the fixed placement",
    states.join() === "loading,rewarded,closed" && s.rewardIds[0] === "daily_gift",
    states,
  );
  const n = standIn({ rewarded: false });
  const bn = makeYouTubeBridge(n.yt as never);
  await bn.initialize();
  const ns: string[] = [];
  bn.advertisement.on(bn.EVENT_NAME.REWARDED_STATE_CHANGED, (x) => ns.push(x));
  bn.advertisement.showRewarded("daily_gift");
  await tick();
  ok(
    "an ad watched without the reward ends closed, never rewarded",
    ns.join() === "loading,closed",
    ns,
  );
  const r = standIn({ rewarded: "reject" });
  const br = makeYouTubeBridge(r.yt as never);
  await br.initialize();
  const rs: string[] = [];
  br.advertisement.on(br.EVENT_NAME.REWARDED_STATE_CHANGED, (x) => rs.push(x));
  br.advertisement.showRewarded("daily_gift");
  await tick();
  ok("a refused request ends failed", rs.join() === "loading,failed", rs);
  const i = standIn();
  const bi = makeYouTubeBridge(i.yt as never);
  await bi.initialize();
  const is: string[] = [];
  bi.advertisement.on(bi.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, (x) => is.push(x));
  bi.advertisement.showInterstitial("level_completed");
  await tick();
  ok("an interstitial: loading, opened, closed", is.join() === "loading,opened,closed", is);
  const f = standIn({ interstitialFails: true });
  const bf = makeYouTubeBridge(f.yt as never);
  await bf.initialize();
  const fs2: string[] = [];
  bf.advertisement.on(bf.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, (x) => fs2.push(x));
  bf.advertisement.showInterstitial();
  await tick();
  ok("a failed interstitial ends failed", fs2.join() === "loading,failed", fs2);
  ok(
    "a leaderboard score goes to sendScore as { value }",
    await (async () => {
      await b.leaderboards!.setScore("reputation", 321);
      return s.scores[0] === 321;
    })(),
  );
  ok(
    "the board is `native` (YouTube draws it: the game shows no button)",
    b.leaderboards!.type === "native",
  );
}

console.log("E. installed only inside Playables");
{
  const w = globalThis as unknown as { window?: Record<string, unknown> };
  w.window = {};
  installYouTubeBridge();
  ok(
    "no ytgame: nothing installed (the game plays on localStorage)",
    w.window.bridge === undefined,
  );
  const s = standIn();
  (s.yt as { IN_PLAYABLES_ENV: boolean }).IN_PLAYABLES_ENV = false;
  w.window = { ytgame: s.yt };
  installYouTubeBridge();
  ok(
    "ytgame present but IN_PLAYABLES_ENV false: nothing installed",
    w.window.bridge === undefined && s.log.length === 0,
  );
  const t = standIn();
  w.window = { ytgame: t.yt };
  installYouTubeBridge();
  ok(
    "inside Playables the bridge is installed and firstFrameReady is called once",
    w.window.bridge !== undefined && t.log.join() === "firstFrameReady",
  );
  const own = { stand: "in" };
  w.window = { ytgame: standIn().yt, bridge: own };
  installYouTubeBridge();
  ok("a bridge already there (a test stand-in) is never replaced", w.window.bridge === own);
  // Game health: an uncaught error / unhandled rejection is reported to YouTube, never more than the cap, never throwing.
  const listeners: Record<string, () => void> = {};
  const health: string[] = [];
  const h = standIn();
  (h.yt as unknown as { health: unknown }).health = {
    logError: () => health.push("error"),
    logWarning: () => health.push("warning"),
  };
  w.window = {
    ytgame: h.yt,
    addEventListener: (k: string, f: () => void) => {
      listeners[k] = f;
    },
  };
  installYouTubeBridge();
  listeners.error?.();
  listeners.unhandledrejection?.();
  for (let i = 0; i < 50; i++) listeners.error?.();
  ok(
    "health: an uncaught error is logged with ytgame.health.logError, a rejection with logWarning, at most " +
      HEALTH_REPORT_CAP +
      " a session",
    health[0] === "error" && health[1] === "warning" && health.length === HEALTH_REPORT_CAP,
    health.length,
  );
  delete w.window;
}

console.log("F. the files");
{
  const html = fs.readFileSync("index.html", "utf8");
  const pos = html.indexOf("https://www.youtube.com/game_api/v1");
  ok(
    "index.html loads the YouTube SDK first, before the game's module",
    pos !== -1 && pos < html.indexOf('src="./src/main.tsx"'),
  );
  ok("index.html loads no Playgama script", !/bridge\.playgama\.com/.test(html));
  const main = fs.readFileSync("src/main.tsx", "utf8");
  ok(
    "main.tsx installs the adapter before the platform starts",
    main.indexOf("installYouTubeBridge();") !== -1 &&
      main.indexOf("installYouTubeBridge();") < main.indexOf("startPlatform();"),
  );
  const src = fs.readFileSync("src/game/youtubeBridge.ts", "utf8");
  ok(
    "only this file touches ytgame",
    !/ytgame/.test(
      fs.readFileSync("src/game/PlayablesSDK.ts", "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""),
    ) && /ytgame/.test(src),
  );
}

console.log(
  failures === 0 ? "\nYOUTUBE BRIDGE QA: ALL PASS" : `\nYOUTUBE BRIDGE QA: ${failures} FAILED`,
);
process.exit(failures === 0 ? 0 : 1);
