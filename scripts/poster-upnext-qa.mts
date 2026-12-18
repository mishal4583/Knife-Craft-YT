/**
 * POSTER UP-NEXT QA (developer 2026-12-18, "wire it inside the mini game section according to upcoming mini games and festivals and along with the services left to
 * complete to unlock that event; also pop up necessary posters when a serve is done and next we have to do a mini game or festival"; plan
 * docs/planning/POSTERS-NEXT-UP-PLAN-2026-12-18.md). game/poster/upNext.ts.
 *
 *  A  the strip (`upNext`): at most two, nearest first, real services-left counts and bars, required games first, never a level number, nothing saved
 *  B  the preview poster of something locked: same picture and facts, a "Soon" tag, a plain line instead of a button
 *  C  the post-serve poster (`nextUpPoster`): a required game first, then what has just opened; none for Level 1 or when nothing is next
 *  D  the gate: a "peek" (a tap on a locked thing) is allowed again and again, never over another poster
 *  E  the wiring: the strip and the locked taps in the Mini-games sheet, the preview without a button, the Kitchen's poster, no storage, no clock wording
 *
 * Run: npx tsx scripts/poster-upnext-qa.mts
 */
import { readFileSync } from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { getLevels } from "../src/game/levels/LevelManager.ts";
import { FESTIVAL_EVENTS, FESTIVAL_FIRST_LEVEL } from "../src/game/festival/events.ts";
import { recordFestivalRound } from "../src/game/festival/state.ts";
import { MINI_GAMES } from "../src/game/business/miniGames.ts";
import { withRequiredPlayed } from "../src/game/business/requiredPlays.ts";
import { POSTER_FACTS_MAX, POSTER_LINE_MAX, unlockPoster } from "../src/game/poster/posterData.ts";
import {
  UP_NEXT_MAX,
  nextUpPoster,
  previewFestival,
  previewMiniGame,
  upNext,
} from "../src/game/poster/upNext.ts";
import { createPosterGate } from "../src/game/poster/posterGate.ts";
import { POSTER_FILES } from "../src/components/kc/poster/posterManifest.ts";

const store: Record<string, string> = {};
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => void (store[k] = v),
  removeItem: (k: string) => void delete store[k],
  clear: () => void Object.keys(store).forEach((k) => delete store[k]),
  key: () => null,
  length: 0,
} as Storage;

let failures = 0;
function assert(cond: unknown, label: string, detail?: unknown) {
  if (!cond) {
    failures++;
    console.log(`FAIL: ${label}`, detail === undefined ? "" : JSON.stringify(detail));
  } else console.log(`  ok   ${label}`);
}
const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const levels = getLevels();
/** A save about to play level `n` for the first time (levels 1..n-1 done), having played none of the games. */
const at = (n: number): SaveData => ({
  ...structuredClone(DEFAULT_SAVE),
  credits: 12_345,
  levelProgress: {
    ...DEFAULT_SAVE.levelProgress,
    currentLevelId: levels[n - 1]!.id,
    highestUnlockedLevelId: levels[n - 1]!.id,
    completedLevelIds: levels.slice(0, n - 1).map((l) => l.id),
  },
});
const winBurger = (save: SaveData): SaveData =>
  [1, 2, 3].reduce(
    (s, stage) => recordFestivalRound(s, "burger", { score: 100, stars: 2, won: true, stage }),
    save,
  );
const LEVEL_WORDS = /level\s*\d|lvl\s*\d/i;

console.log("A. the strip");
{
  const s1 = at(1);
  const before = JSON.stringify(s1);
  const a = upNext(s1, 1);
  assert(JSON.stringify(s1) === before, "A1: reading the strip changes nothing in the save");
  assert(
    a.length === UP_NEXT_MAX && a.length === 2,
    "A2: at Level 1 two things are listed, never more",
    a.map((i) => i.key),
  );
  const first = MINI_GAMES.filter((g) => g.firstLevel > 1).sort(
    (x, y) => x.firstLevel - y.firstLevel,
  )[0]!;
  assert(
    a[0]!.id === first.id && a[0]!.text === "Opens after the next service",
    "A3: the nearest opening comes first with its real count in words",
    a[0],
  );
  assert(
    a.every(
      (i) => i.bar && i.bar.on >= 0 && i.bar.on <= i.bar.of && i.bar.of >= 1 && i.bar.of <= 6,
    ),
    "A4: every locked item has a bar of services played toward it (1 to 6 segments)",
    a.map((i) => i.bar),
  );
  assert(
    a[0]!.bar!.on === a[0]!.bar!.of - 1,
    "A5: one service left lights all but one segment (goal gradient, a real count)",
    a[0]!.bar,
  );
  const all: string[] = [];
  for (let n = 1; n <= 30; n++) {
    for (const i of upNext(at(n), n)) all.push(`${i.name} ${i.text}`);
  }
  assert(
    all.every((t) => !LEVEL_WORDS.test(t)),
    "A6: no strip line names a level number (the restaurant counts services)",
    all.filter((t) => LEVEL_WORDS.test(t)).slice(0, 3),
  );
  const at5 = upNext(at(5), 5);
  const must = at5.find((i) => i.id === "burger");
  assert(
    must && must.mustPlay && /^Play before (this|the next) service$/.test(must.text) && !must.bar,
    "A7: at Level 5 the Burger Festival is a required game to play now (no bar: it is open)",
    at5,
  );
  assert(
    at5[0]!.mustPlay,
    "A8: a required game that can be played comes before anything still locked",
  );
  const done = upNext(winBurger(at(5)), 5);
  assert(
    !done.some((i) => i.id === "burger" && i.mustPlay),
    "A9: once the festival is won it is no longer listed as required",
    done,
  );
  // later festivals: the wait is in services
  const won = winBurger(at(20));
  const later = upNext(won, 20);
  const fest = later.find((i) => i.kind === "festival");
  assert(
    fest && /^Opens in \d services?$/.test(fest.text) && fest.bar && fest.bar.of === 5,
    "A10: after the first festival is won, the next one shows its services left with a bar of 5",
    later,
  );
  const late = upNext(at(60), 60);
  assert(
    late.every((i) => i.kind === "festival" && !i.mustPlay),
    "A11: far on, every mini-game is open and played, so only a festival can still be to come",
    late,
  );
}

console.log("B. the preview poster");
{
  const s = at(1);
  const dessert = previewMiniGame(s, "dessert-run", 1);
  assert(
    dessert.placement === "preview" &&
      dessert.badge === "Soon" &&
      dessert.id === "preview-mini-dessert-run" &&
      !!dessert.soon,
    "B1: a locked game's poster is a preview with the Soon tag and a plain line instead of a button",
    dessert,
  );
  assert(
    dessert.facts[0]!.id === "soon" &&
      /^Opens (in \d+ services|after the next service)$/.test(dessert.facts[0]!.text) &&
      !!dessert.facts[0]!.bar,
    "B2: its first fact is how long to wait, with the bar",
    dessert.facts[0],
  );
  const fest = previewFestival(s, FESTIVAL_EVENTS[0]!, 1);
  const second = previewFestival(winBurger(at(20)), FESTIVAL_EVENTS[1]!, 20);
  for (const [name, p] of [
    ["game", dessert],
    ["festival", fest],
    ["second festival", second],
  ] as const) {
    const lines = [p.title, p.kicker, p.line, p.soon ?? "", ...p.facts.map((f) => f.text)];
    assert(
      lines.every((t) => t.length > 0 && t.length <= POSTER_LINE_MAX) &&
        p.facts.length >= 1 &&
        p.facts.length <= POSTER_FACTS_MAX &&
        !LEVEL_WORDS.test(lines.join(" ")),
      `B3: the ${name} preview is short, has 1-3 facts and names no level`,
      lines,
    );
    assert(POSTER_FILES.includes(p.hero.file), `B4: the ${name} preview's hero is painted`, p.hero);
  }
  assert(
    previewFestival(s, FESTIVAL_EVENTS[0]!, 1).facts.some((f) => f.id === "prize") &&
      !fest.facts.some((f) => f.id === "stages"),
    "B5: a festival preview keeps the real prize and drops the stage bar it has not started",
    fest.facts,
  );
}

console.log("C. the poster after a service");
{
  assert(nextUpPoster(at(1), 1) === null, "C1: never for Level 1 (the guide's hand leads it)");
  const six = nextUpPoster(at(6), 6);
  assert(
    six &&
      six.id === "next-festival-burger" &&
      six.placement === "next-up" &&
      six.kicker === "Before your next service" &&
      six.cta === "Play now" &&
      six.target === "festival" &&
      six.badge === "Must play",
    "C2: before Level 6 the Burger Festival is the poster, and its button goes straight to the festival",
    six && { id: six.id, kicker: six.kicker, target: six.target },
  );
  assert(
    nextUpPoster(winBurger(at(6)), 6) === null,
    "C3: nothing is announced once it is won and nothing else is next",
  );
  const seven = nextUpPoster(winBurger(at(7)), 7);
  assert(
    seven &&
      seven.id === "next-mini-sauce" &&
      seven.kicker === "Now open" &&
      seven.target === "sauce-station",
    "C4: the Sauce Station's poster comes the service it opens",
    seven && { id: seven.id, kicker: seven.kicker, target: seven.target },
  );
  const eight = nextUpPoster(winBurger(at(8)), 8);
  assert(
    eight && eight.id === "next-mini-sauce" && eight.kicker === "Before your next service",
    "C5: and is required before the next one until a round is played",
    eight && eight.kicker,
  );
  const played = withRequiredPlayed(winBurger(at(8)), "sauce");
  assert(
    nextUpPoster(played, 8) === null || nextUpPoster(played, 8)!.id !== "next-mini-sauce",
    "C6: a played game is never announced again",
  );
  const lines: string[] = [];
  for (let n = 2; n <= 20; n++) {
    for (const sv of [at(n), winBurger(at(n))]) {
      const p = nextUpPoster(sv, n);
      if (p)
        lines.push(
          p.kicker,
          p.cta,
          p.line,
          ...p.facts.map((f) => f.text),
          POSTER_FILES.includes(p.hero.file) ? "" : `NOHERO ${p.id}`,
        );
    }
  }
  assert(
    lines.every(
      (t) => !LEVEL_WORDS.test(t) && !t.startsWith("NOHERO") && t.length <= POSTER_LINE_MAX,
    ),
    "C7: across Levels 2 to 20 every line is short, names no level and has a painted hero",
    lines.filter(
      (t) => LEVEL_WORDS.test(t) || t.startsWith("NOHERO") || t.length > POSTER_LINE_MAX,
    ),
  );
  // the older festival poster still works where nothing else is next
  const old = unlockPoster(at(FESTIVAL_FIRST_LEVEL), FESTIVAL_FIRST_LEVEL);
  assert(
    old === null || old.id === "unlock-festival",
    "C8: the older festival unlock poster is untouched",
  );
  const b = JSON.stringify(at(6));
  nextUpPoster(at(6), 6);
  assert(JSON.stringify(at(6)) === b, "C9: reading it writes nothing");
}

console.log("D. the gate");
{
  const g = createPosterGate(0, 0);
  assert(
    g.canShow("a", "peek", 1, false),
    "D1: a peek is allowed with nothing up, even when the screen is not calm",
  );
  g.open("a", "peek", 1);
  g.close("a", 2);
  assert(
    g.canShow("a", "peek", 3, false),
    "D2: the same peek again after it was closed (a re-read starts nothing)",
  );
  g.open("a", "peek", 3);
  assert(!g.canShow("b", "peek", 4, true), "D3: never over another poster");
  g.close("a", 5);
  assert(g.stats().pushes === 0, "D4: a peek never uses the cap of pushed posters");
}

console.log("E. the wiring");
{
  const sheet = read("src/components/kc/MiniGamesSheet.tsx");
  const poster = read("src/components/kc/poster/Poster.tsx");
  const host = read("src/components/kc/poster/PosterHost.tsx");
  const app = read("src/App.tsx");
  const src = read("src/game/poster/upNext.ts").replace(/\/\*[\s\S]*?\*\//g, "");
  assert(
    /data-testid="upnext-strip"/.test(sheet) && /UpNextStrip items=\{upNextItems\}/.test(sheet),
    "E1: the Mini-games sheet carries the strip",
  );
  assert(
    /kind: "peek"/.test(sheet) &&
      /onClick=\{ready \? onPlay : locked \? onPeek : undefined\}/.test(sheet),
    "E2: a locked tile opens its preview (a peek) and an open one plays as before",
  );
  assert(
    /onClick=\{locked \? onPeek : onPlay\}/.test(sheet),
    "E3: the locked Festival card opens the first festival's preview",
  );
  assert(
    /data\.soon \?/.test(poster) && /data-testid="poster-soon"/.test(poster),
    "E4: a preview poster draws its plain line and no button",
  );
  assert(
    /nextUpPoster\(save, restaurantLevelOf\(save\.levelProgress\)\)/.test(app) &&
      /go\(\(target \?\? "festival"\) as ScreenId\)/.test(app) &&
      /goRef\.current\(unlock\.target\)/.test(host),
    "E5: the Kitchen offers the next-up poster and its button goes where the poster says",
  );
  assert(
    !/localStorage|sessionStorage|persist\(|setItem/.test(src) &&
      !/Math\.random|Date\.now|new Date/.test(src),
    "E6: upNext.ts stores nothing and reads no clock or dice",
  );
  assert(
    !/hurry|ends in|last chance|only \d+ left|limited|expires|countdown/i.test(src),
    "E7: no hurry, scarcity or clock wording",
  );
}

console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
