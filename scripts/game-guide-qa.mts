/**
 * QA: THE PICTURE GUIDES. RULE CHANGE (developer 2026-12-26, from players: "no proper instruction", "the instruction button is some long essay"; their reference: three
 * big pictures joined by arrows, a few words under each, "Tap to Continue"). This suite replaces game-tour-qa (2026-12-15): the text cards, the pointing tour after them
 * and the ⓘ essays are one guide now. Run: npx tsx scripts/game-guide-qa.mts
 *
 *   U1  every mini-game, Fridge Check's wrap round, the festival and dishwashing has a guide: a title, a goal, three captions, three pictures, an emblem that exists
 *   U2  every line is plain English and short (one line under a picture), and says what to do or what happens
 *   U3  every game opens it by itself and from its ? button, and no game keeps an essay (InfoTip) or a text card
 *   U4  due rules: a new game is due, a won one is not; the festival only before any festival was entered; asking writes nothing
 *   U5  every picture a guide names exists on disk
 *   U6  the game waits behind it: every clock knows `guide`; the festival is held through PauseManager and only its own hold is lifted
 *   U7  still under Reduced motion; Esc closes it; the first moment ignores a stray tap; the words are true (3 honks, 5 spots, sets of 3)
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { MINI_GAMES } from "../src/game/business/miniGames";
import { withRequiredPlayed } from "../src/game/business/requiredPlays";
import { CAR_PARK_STRIKES } from "../src/game/business/carPark";
import { DESSERT_RUN_FIRST_LEVEL, SPOT_COUNT } from "../src/game/business/dessertRun";
import { FESTIVAL_EVENTS } from "../src/game/festival/events";
import { FESTIVAL_MENUS } from "../src/game/festival/menus";
import { recordFestivalRound } from "../src/game/festival/state";
import {
  FESTIVAL_BAKE_STEPS,
  GAME_GUIDES,
  GUIDE_CAPTION_MAX,
  guideDue,
  type GuideId,
} from "../src/game/howto/gameGuides";

const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8").replace(/\r\n/g, "\n");
const has = (p: string) => fs.existsSync(path.join(root, p));
let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown) {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}

const K = "src/components/kc/";
/** The screen of each game, its ? button, and how its guide first opens. */
const SCREENS: Record<string, { file: string; help: string; opens: RegExp }> = {
  stockroom: {
    file: K + "inventory/StockroomSortGame.tsx",
    help: "stock-help",
    opens:
      /setGuide\] = useState<boolean>\(\(\) => \(stockroomSortOf\(save\)\.rounds \?\? 0\) === 0/,
  },
  inspection: {
    file: K + "inventory/DeliveryInspectionGame.tsx",
    help: "insp-help",
    opens: /setGuide\] = useState\(howtoDue\(save, crate\.tier\)\)/,
  },
  "fridge-sort": {
    file: K + "inventory/FridgeSortGame.tsx",
    help: "sort-help",
    opens: /setGuide\] = useState<boolean>\(\(\) => \(fridgeSortOf\(save\)\.rounds \?\? 0\) === 0/,
  },
  "fridge-check": {
    file: K + "restaurant/FridgeCheckGame.tsx",
    help: "fc-help",
    opens: /setGuide\] = useState\(!howtoSeen\(save, stage\)\)/,
  },
  sauce: {
    file: K + "sauce/SauceStationGame.tsx",
    help: "sauce-howto",
    opens: /setGuide\] = useState\(!howtoSeen\(save\)\)/,
  },
  "car-park": {
    file: K + "inventory/CarParkGame.tsx",
    help: "carpark-help",
    opens: /setShowHowto\] = useState\(!carParkStateOf\(save\)\.howto\)/,
  },
  "kitchen-dispatch": {
    file: K + "inventory/KitchenDispatchGame.tsx",
    help: "kd-help",
    opens: /setGuide\] = useState\(required \|\| guideDue\(save, "kitchen-dispatch"\)\)/,
  },
  "dessert-run": {
    file: K + "inventory/DessertRunGame.tsx",
    help: "dr-help",
    opens: /setGuide\] = useState\(\(\) => guideDue\(save, "dessert-run"\)\)/,
  },
  festival: {
    file: K + "festival/FestivalGame.tsx",
    help: "fest-help",
    opens: /if \(phase !== "play" \|\| !coach \|\| guideAsked\.current\) return;/,
  },
  dishwashing: {
    file: K + "restaurant/WashUpSink.tsx",
    help: "wash-help",
    opens: /setGuide\] = useState\(\(\) => seed < GUIDE_UNTIL && !guideShown\)/,
  },
};
const ids = Object.keys(GAME_GUIDES) as GuideId[];
const scenes = read(K + "howto/guideScenes.tsx");
const festScenes = read(K + "festival/FestivalGuideScenes.tsx");

// U1
{
  const missing = [...MINI_GAMES.map((g) => g.id), "fridge-wrap", "festival", "dishwashing"].filter(
    (id) => !GAME_GUIDES[id as GuideId],
  );
  assert(
    !missing.length,
    "U1: every mini-game, the wrap round, the festival and dishwashing has a guide",
    missing,
  );
  assert(
    ids.every(
      (id) => GAME_GUIDES[id].steps.length === 3 && new Set(GAME_GUIDES[id].steps).size === 3,
    ),
    "U1: each guide has exactly three different captions",
  );
  const lists = [...scenes.matchAll(/^const (\w+) = \[\n([\s\S]*?)^\];/gm)].map((m) => ({
    name: m[1],
    n: (m[2]!.match(/<Scene key="/g) ?? []).length,
  }));
  assert(
    lists.length === ids.length - 1 && lists.every((l) => l.n === 3),
    "U1: each guide has exactly three pictures (the festival's are in its own file)",
    lists,
  );
  assert(
    (festScenes.match(/<Scene key="/g) ?? []).length === 4 &&
      /menu\.bake \? \[build, bake, serve\] : \[cook, build, serve\]/.test(festScenes),
    "U1: a festival shows cook, build, serve; one that bakes its dish whole shows build, bake, serve",
  );
  const noEmblem = ids.filter((id) => {
    const e = GAME_GUIDES[id].emblem;
    return e ? !has(`public/poster/${e}.webp`) : !["festival", "dishwashing"].includes(id);
  });
  const fests = FESTIVAL_EVENTS.filter((e) => !has(`public/poster/fest-${e.id}.webp`)).map(
    (e) => e.id,
  );
  assert(
    !noEmblem.length && !fests.length,
    "U1: every guide wears its game's emblem, every festival its own",
    {
      noEmblem,
      fests,
    },
  );
}

// U2
{
  const lines = [
    ...ids.flatMap((id) => GAME_GUIDES[id].steps.map((t) => ({ id, t }))),
    ...FESTIVAL_BAKE_STEPS.map((t) => ({ id: "festival-bake", t })),
  ];
  const long = lines.filter((l) => l.t.length > GUIDE_CAPTION_MAX);
  assert(!long.length, `U2: every caption is ${GUIDE_CAPTION_MAX} characters or fewer`, long);
  const goals = ids.filter((id) => GAME_GUIDES[id].goal.length > 34);
  assert(!goals.length, "U2: every goal is one short line (34 characters or fewer)", goals);
  const odd = [
    ...lines.map((l) => l.t),
    ...ids.flatMap((id) => [GAME_GUIDES[id].goal, GAME_GUIDES[id].title]),
  ].filter((t) => !/^[A-Za-z0-9 ?!:,]+$/.test(t));
  assert(!odd.length, "U2: plain English only, no sign that needs explaining", odd);
  const noVerb = ids.filter(
    (id) =>
      !/\b(Tap|Drag|Draw|Hold|Swipe|Scrub|Rinse|Build|Up)\b/.test(GAME_GUIDES[id].steps.join(" ")),
  );
  assert(!noVerb.length, "U2: every guide says what the hand does", noVerb);
}

// U3
{
  const bad: string[] = [];
  for (const [id, s] of Object.entries(SCREENS)) {
    const src = read(s.file);
    if (!/<GameGuide/.test(src)) bad.push(`${id}: no guide`);
    if (!s.opens.test(src)) bad.push(`${id}: does not open by itself`);
    if (!src.includes(`data-testid="${s.help}"`)) bad.push(`${id}: no ? button`);
    if (/InfoTip|ToonGuide|GestureRow|useGameTour/.test(src))
      bad.push(`${id}: an old essay or card is left`);
  }
  assert(
    !bad.length,
    "U3: every game opens its guide by itself and from its ? button, and no essay or text card is left",
    bad,
  );
  const src = Object.fromEntries(Object.entries(SCREENS).map(([id, s]) => [id, read(s.file)]));
  const small = Object.entries(SCREENS)
    .filter(
      ([id, s]) =>
        !/h-12 w-12/.test(
          src[id]!.slice(src[id]!.indexOf(`data-testid="${s.help}"`)).slice(0, 420),
        ),
    )
    .map(([id]) => id);
  assert(!small.length, "U3: every ? button is 48 px", small);
  assert(
    !has("src/components/kc/poster/TourHost.tsx") &&
      !/TourHost|useGameTour/.test(read("src/App.tsx")),
    "U3: the second overlay (the pointing tour) is gone: a new player sees one guide, then plays",
  );
}

// U4
{
  const s: SaveData = structuredClone(DEFAULT_SAVE);
  const games = MINI_GAMES.map((g) => g.id);
  assert(
    games.every((id) => guideDue(s, id)) && guideDue(s, "festival"),
    "U4: on a new save every guide is due",
  );
  const won = withRequiredPlayed(s, "kitchen-dispatch");
  assert(
    !guideDue(won, "kitchen-dispatch") && guideDue(won, "dessert-run"),
    "U4: once the van has been emptied its guide waits behind the ? button; the others still open",
  );
  const entered = recordFestivalRound(s, FESTIVAL_EVENTS[0]!.id, {
    score: 1,
    stars: 0,
    won: false,
  });
  assert(
    !guideDue(entered, "festival"),
    "U4: the festival's is not due once a festival was entered",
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
    !guideDue(late, "dessert-run"),
    "U4: a player far past Dessert Run's first levels is not taught it again",
  );
  const before = JSON.stringify(s);
  games.forEach((id) => guideDue(s, id));
  assert(JSON.stringify(s) === before, "U4: asking leaves the save untouched");
}

// U5
{
  const dirs: Record<string, string> = {
    good: "business/stockroom/goods/",
    food: "business/ingredients/",
    van: "business/cratedispatch/",
    car: "business/carpark/",
    run: "business/dessertrun/",
  };
  const names = new Set<string>();
  for (const m of (scenes + festScenes).matchAll(/\b(good|food|van|car|run)\("([\w-]+)"\)/g))
    names.add(dirs[m[1]!]! + m[2]);
  for (const m of (scenes + festScenes).matchAll(/(?:src=|pub\(|pic=)"([\w-]+\/[\w/-]+)"/g))
    names.add(m[1]!);
  for (const m of scenes.matchAll(/<(?:Crate|Door) pic="(\w+)"/g))
    names.add(`business/cratedispatch/ingredient-${m[1]}`);
  for (const m of scenes.matchAll(/<Dated pic="(\w+)"/g)) names.add(`business/ingredients/${m[1]}`);
  // (2026-12-26: Dessert Run's guide shows the first plate's own waiters now; their names are read from the pictures instead of a fixed list of three)
  const waiters = [...scenes.matchAll(/<Tile who="(\w+)"/g)].map((m) => m[1]!);
  for (const w of waiters) names.add(`howto/waiter-${w}`);
  assert(
    new Set(waiters).size === 3 && /<Pie [^>]*tiles="lit"/.test(scenes),
    "U5: Dessert Run's guide shows the first plate itself and three of its waiters",
    waiters,
  );
  const lost = [...names].filter((n) => !has(`public/${n}.webp`));
  assert(
    names.size > 45 && !lost.length,
    `U5: every picture the guides name exists (${names.size})`,
    lost,
  );
  const weight = fs
    .readdirSync(path.join(root, "public/howto"))
    .reduce((t, f) => t + fs.statSync(path.join(root, "public/howto", f)).size, 0);
  assert(
    weight < 150_000,
    "U5: the guides' own pictures are light (under 150 KB together)",
    weight,
  );
}

// U6
{
  const waits: Array<[string, RegExp]> = [
    ["stockroom", /phase !== "playing" \|\| !round \|\| guide \|\| away/],
    ["fridge-sort", /phase !== "playing" \|\| !round \|\| guide \|\| away/],
    ["inspection", /phase !== "playing" \|\| guide \|\| away/],
    ["fridge-check", /const frozen = guide \|\| away;/],
    ["kitchen-dispatch", /pausedRef\.current = [^;]*\|\| guide\b/],
    ["dessert-run", /pausedRef\.current = [^;]*\|\| guide\b/],
  ];
  const run = waits.filter(([id, re]) => !re.test(read(SCREENS[id]!.file))).map(([id]) => id);
  assert(!run.length, "U6: no clock runs behind a guide", run);
  // and it runs again when the guide closes: the effect that sets the flag must run on `guide` too (Dessert Run once stood still for every new player)
  const stuck = ["kitchen-dispatch", "dessert-run"].filter(
    (id) =>
      !/pausedRef\.current = [^;]*\|\| guide\b[^;]*;\s*\}, \[[^\]]*\bguide\b[^\]]*\]\);/.test(
        read(SCREENS[id]!.file),
      ),
  );
  assert(!stuck.length, "U6: the game goes on when its guide is closed", stuck);
  const sauce = read(SCREENS.sauce!.file);
  assert(
    /isPaused\(\) \|\| guideRef\.current\) return;/.test(sauce),
    "U6: the Sauce Station's clock waits too (its ? button is pressed in the middle of a round)",
  );
  const fest = read(SCREENS.festival!.file);
  assert(
    /phaseRef\.current === "play" && !PauseManager\.isPaused\(\)/.test(fest) &&
      /if \(guideHeld\.current\) PauseManager\.resume\(\);/.test(fest) &&
      /stopped && !rescue && !guide && phase === "play"/.test(fest),
    "U6: the festival is held through PauseManager, only its own hold is lifted, and no Paused card shows under the guide",
  );
}

// U7
{
  const css = read(K + "howto/howto.css");
  const guide = read(K + "howto/GameGuide.tsx");
  assert(
    /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.kc-gg-p i\[data-a\] \{\s*animation: none;/.test(
      css,
    ),
    "U7: nothing moves under Reduced motion",
  );
  assert(
    /useEscapeClose\(onDone\)/.test(guide) && /data-fresh/.test(guide),
    "U7: Esc closes it, and the tap that opened the game cannot close it",
  );
  assert(
    CAR_PARK_STRIKES === 3 && GAME_GUIDES["car-park"].steps[2].startsWith("3 honks"),
    "U7: the car park's three honks",
  );
  assert(
    SPOT_COUNT === 5 && GAME_GUIDES["dessert-run"].steps[2].startsWith("5 waiters"),
    "U7: Dessert Run's five spots",
  );
  assert(
    FESTIVAL_MENUS.filter((m) => m.bake).every((m) => m.hot === "Oven"),
    "U7: a festival that bakes its dish does it in the oven the picture shows",
  );
}

console.log(
  failures === 0 ? "\nGAME GUIDE QA: ALL PASS" : `\nGAME GUIDE QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
