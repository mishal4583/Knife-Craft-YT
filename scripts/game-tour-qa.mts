/**
 * QA: THE FIRST-PLAY TOURS (developer 2026-12-15, "did we add proper game play instructions for minigames and festivals?"; plan
 * docs/planning/GAME-TOURS-PLAN-2026-12-15.md). Run: npx tsx scripts/game-tour-qa.mts
 *
 *   T1  every mini-game and the festival round has a tour of 1 to 3 marks
 *   T2  every label is plain English (the rule the other game copy follows), 40 characters at most, and says what to DO
 *   T3  every mark points at a real `data-testid` that the game's own source file draws (a renamed element would silently lose its mark)
 *   T4  every game calls `useGameTour` once with its own id, and App mounts the one TourHost
 *   T5  due rules: a new game is due, a played one is not; the festival is due only before any festival was entered; nothing is saved
 *   T6  the tour pauses through PauseManager and lifts only a pause it took; one tour per game per visit; it is its own chunk
 *   T7  the how-to card (the developer's rule: every game opens with one) is untouched: the tour is offered after it, never instead of it
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { MINI_GAMES } from "../src/game/business/miniGames";
import { withRequiredPlayed } from "../src/game/business/requiredPlays";
import { DESSERT_RUN_FIRST_LEVEL } from "../src/game/business/dessertRun";
import { FESTIVAL_EVENTS } from "../src/game/festival/events";
import { recordFestivalRound } from "../src/game/festival/state";
import { COACH_LABEL_MAX_CHARS, TOURS, tourDue, type TourId } from "../src/game/poster/tourData";

const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown) {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}

/** The source file that draws each game, and where its tour hook sits. */
const FILES: Record<TourId, string[]> = {
  stockroom: ["src/components/kc/inventory/StockroomSortGame.tsx"],
  inspection: ["src/components/kc/inventory/DeliveryInspectionGame.tsx"],
  "fridge-sort": ["src/components/kc/inventory/FridgeSortGame.tsx"],
  "fridge-check": [
    "src/components/kc/restaurant/FridgeCheckGame.tsx",
    "src/components/kc/restaurant/FridgeCheckParts.tsx",
  ],
  sauce: ["src/components/kc/sauce/SauceStationGame.tsx"],
  "car-park": ["src/components/kc/inventory/CarParkGame.tsx"],
  "dessert-run": ["src/components/kc/inventory/DessertRunGame.tsx"],
  "kitchen-dispatch": ["src/components/kc/inventory/KitchenDispatchGame.tsx"],
  festival: ["src/components/kc/festival/FestivalGame.tsx"],
};
const ids = Object.keys(FILES) as TourId[];

// T1
{
  const missing = [...MINI_GAMES.map((g) => g.id as TourId), "festival" as TourId].filter(
    (id) => !TOURS[id],
  );
  assert(missing.length === 0, "T1: every mini-game and the festival round has a tour", missing);
  const bad = ids.filter((id) => TOURS[id].marks.length < 1 || TOURS[id].marks.length > 3);
  assert(bad.length === 0, "T1: each tour has 1 to 3 marks (more is a lecture)", bad);
  assert(
    ids.every((id) => TOURS[id].id === id),
    "T1: each tour is filed under its own id",
  );
}

// T2
{
  const labels = ids.flatMap((id) => TOURS[id].marks.map((m) => ({ id, label: m.label })));
  const long = labels.filter((l) => l.label.length > COACH_LABEL_MAX_CHARS);
  assert(
    long.length === 0,
    `T2: every label is ${COACH_LABEL_MAX_CHARS} characters or fewer`,
    long,
  );
  const odd = labels.filter((l) => !/^[A-Za-z !'.,-]+$/.test(l.label));
  assert(odd.length === 0, "T2: every label is plain English (letters, spaces and . , ! ' -)", odd);
  const verbless = labels.filter(
    (l) =>
      !/^(Tap|Pick|Put|Slide|Undo|Say|Finish|Follow|Fill|Read|Out-score|Unload|The|Three|Find)\b/.test(
        l.label,
      ),
  );
  assert(
    verbless.length === 0,
    "T2: every label starts with what to do or what a thing is (not a vague word)",
    verbless,
  );
  const dup = labels.filter(
    (l, i) => labels.findIndex((o) => o.id === l.id && o.label === l.label) !== i,
  );
  assert(dup.length === 0, "T2: no game repeats a label", dup);
}

// T3
{
  const missing: string[] = [];
  for (const id of ids) {
    const src = FILES[id].map(read).join("\n");
    for (const m of TOURS[id].marks) {
      const testid = /\[data-testid="([^"]+)"\]/.exec(m.target)?.[1];
      if (!testid || (!src.includes(`"${testid}"`) && !src.includes(`testId="${testid}"`)))
        missing.push(`${id}: ${m.target}`);
      for (const part of [m.part, m.partWide])
        if (
          part &&
          (part.length !== 4 ||
            part.some((n) => n < 0 || n > 1) ||
            part[0] + part[2] > 1.001 ||
            part[1] + part[3] > 1.001)
        )
          missing.push(`${id}: bad part ${JSON.stringify(part)}`);
    }
  }
  assert(
    missing.length === 0,
    "T3: every mark points at a data-testid its game's source really draws, and every `part` is four fractions",
    missing,
  );
}

// T4
{
  const wrong: string[] = [];
  for (const id of ids) {
    const src = FILES[id].map(read).join("\n");
    const calls = [...src.matchAll(/useGameTour\(\s*"([a-z-]+)"/g)].map((m) => m[1]);
    if (calls.length !== 1 || calls[0] !== id) wrong.push(`${id}: ${JSON.stringify(calls)}`);
  }
  assert(
    wrong.length === 0,
    "T4: each game calls useGameTour exactly once, with its own id",
    wrong,
  );
  const app = read("src/App.tsx");
  assert((app.match(/<TourHost \/>/g) ?? []).length === 1, "T4: App mounts the one TourHost");
}

// T5
{
  const s: SaveData = structuredClone(DEFAULT_SAVE);
  const required = [
    "stockroom",
    "inspection",
    "fridge-sort",
    "fridge-check",
    "car-park",
    "kitchen-dispatch",
  ] as const;
  assert(
    required.every((id) => tourDue(s, id)) && tourDue(s, "sauce"),
    "T5: on a new save the new games are due",
  );
  const played = withRequiredPlayed(s, "car-park");
  assert(
    !tourDue(played, "car-park") && tourDue(played, "stockroom"),
    "T5: a required game, once played, has no tour; the others still do",
  );
  assert(tourDue(s, "festival"), "T5: the festival tour is due before any festival was entered");
  const entered = recordFestivalRound(s, FESTIVAL_EVENTS[0]!.id, {
    score: 1,
    stars: 0,
    won: false,
  });
  assert(!tourDue(entered, "festival"), "T5: and not after one was entered");
  const before = JSON.stringify(s);
  ids.forEach((id) => tourDue(s, id));
  assert(
    JSON.stringify(s) === before,
    "T5: asking whether a tour is due leaves the save untouched",
  );
  const late: SaveData = {
    ...s,
    levelProgress: {
      ...s.levelProgress,
      currentLevelId: `level-${DESSERT_RUN_FIRST_LEVEL + 12}`,
      highestUnlockedLevelId: `level-${DESSERT_RUN_FIRST_LEVEL + 12}`,
      completedLevelIds: Array.from(
        { length: DESSERT_RUN_FIRST_LEVEL + 11 },
        (_, i) => `level-${i + 1}`,
      ),
    },
  };
  assert(
    tourDue(s, "dessert-run") && !tourDue(late, "dessert-run"),
    "T5: Dessert Run's tour follows its poster's rule (new on the first levels it is open, not for a player far past them)",
  );
  const bus = read("src/components/kc/poster/tourBus.ts");
  assert(
    !/SaveManager|saveGame|persist|localStorage|sessionStorage/.test(
      bus.replace(/\/\*[\s\S]*?\*\//g, ""),
    ),
    "T5: the tour bus writes nothing (session memory only, rule D7)",
  );
}

// T6
{
  const bus = read("src/components/kc/poster/tourBus.ts");
  assert(
    /weStoppedIt\s*=\s*!PauseManager\.isPaused\(\)/.test(bus) &&
      /if \(weStoppedIt\) PauseManager\.pause\(\)/.test(bus) &&
      /if \(weStoppedIt\) PauseManager\.resume\(\)/.test(bus),
    "T6: the tour pauses the game through PauseManager and lifts only a pause it took itself",
  );
  assert(
    /shown\.has\(id\)/.test(bus) && /shown\.add\(id\)/.test(bus),
    "T6: at most one tour per game per visit",
  );
  assert(
    /useEffect\(\(\) => \(\) => closeTour\(\), \[\]\)/.test(bus),
    "T6: a game that closes while its tour is up never leaves the pause behind",
  );
  const lazy = read("src/components/kc/poster/lazyPoster.ts");
  const host = read("src/components/kc/poster/TourHost.tsx");
  assert(
    /CoachMarks/.test(lazy) &&
      /from "\.\/lazyPoster"/.test(host) &&
      !/from "\.\/CoachMarks"/.test(host),
    "T6: the overlay stays its own lazy chunk (TourHost imports it only through lazyPoster)",
  );
  assert(
    /class TourGuard/.test(host) && /closeTour\(\)/.test(host),
    "T6: a tour that fails to load steps aside and lifts its pause",
  );
}

// T7
{
  const howto: Array<[string, RegExp]> = [
    ["src/components/kc/inventory/StockroomSortGame.tsx", /data-testid="stock-guide"/],
    ["src/components/kc/inventory/FridgeSortGame.tsx", /data-testid="sort-guide"/],
    ["src/components/kc/inventory/DeliveryInspectionGame.tsx", /howtoDue\(save, crate\.tier\)/],
    ["src/components/kc/restaurant/FridgeCheckGame.tsx", /FridgeCheckHowTo/],
    ["src/components/kc/sauce/SauceStationGame.tsx", /<HowTo/],
    ["src/components/kc/inventory/CarParkGame.tsx", /Clear the car park/],
    ["src/components/kc/inventory/KitchenDispatchGame.tsx", /data-testid="kd-guide"/],
  ];
  const lost = howto.filter(([p, re]) => !re.test(read(p))).map(([p]) => p);
  assert(lost.length === 0, "T7: every game that opens with a how-to card still does", lost);
  const readyOk = [
    ["stockroom", /useGameTour\("stockroom", !guide,/],
    ["fridge-sort", /useGameTour\("fridge-sort", !guide,/],
    ["fridge-check", /useGameTour\("fridge-check", !guide,/],
    ["car-park", /useGameTour\("car-park", !showHowto,/],
    ["kitchen-dispatch", /useGameTour\("kitchen-dispatch", !guide,/],
    ["inspection", /useGameTour\("inspection", phase === "playing" && !guide,/],
    ["sauce", /useGameTour\("sauce", phase === "mix" && !guide,/],
    ["festival", /useGameTour\("festival", phase === "play",/],
  ] as const;
  const bad = readyOk
    .filter(([id, re]) => !re.test(FILES[id].map(read).join("\n")))
    .map(([id]) => id);
  assert(
    bad.length === 0,
    "T7: each tour waits for the how-to card (and a Start card) to be gone: it is offered after them, never instead",
    bad,
  );
}

console.log(failures === 0 ? "\nGAME TOUR QA: ALL PASS" : `\nGAME TOUR QA: ${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
