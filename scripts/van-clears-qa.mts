/**
 * VAN CLEARS QA (developer 2026-12-15, "dont let players repeat levels more than twice ... let them know that this level is finished and in order to play next level
 * complete the next service"). What must hold:
 *   V1 a level can be cleared twice: the count rises 0 -> 1 -> 2 and stops, per level, never touching another level;
 *   V2 the pure functions move no money, no ledger entry and nothing but `business.vanClears`; an old save (no field) reads 0 for every level;
 *   V3 the field survives a JSON round trip and is optional in the type (rule: old saves keep working);
 *   V4 the wiring: a clear is counted ONLY with a win (App's freePlayWon, for the van only), the screen passes the level it played, a finished level blocks the board and says
 *      what opens the next, the win card hides "Next dispatch" and "Play it again" once finished, and a lost round or an ad's pass counts nothing.
 *
 * Run: npx tsx scripts/van-clears-qa.mts
 */
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import {
  VAN_MAX_CLEARS,
  vanClearsOf,
  vanLevelFinished,
  withVanClear,
} from "../src/game/business/vanClears";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown) {
  console.log(
    `${cond ? "  ok " : "  FAIL"} ${msg}${!cond && detail !== undefined ? ` ${JSON.stringify(detail)}` : ""}`,
  );
  if (!cond) failures++;
}
const read = (p: string) => fs.readFileSync(p, "utf8");
const clone = (s: SaveData): SaveData => JSON.parse(JSON.stringify(s)) as SaveData;

// V1
{
  let s = clone(DEFAULT_SAVE);
  const seen: number[] = [vanClearsOf(s, 18)];
  s = withVanClear(s, 18);
  seen.push(vanClearsOf(s, 18));
  s = withVanClear(s, 18);
  seen.push(vanClearsOf(s, 18));
  const again = withVanClear(s, 18);
  seen.push(vanClearsOf(again, 18));
  assert(VAN_MAX_CLEARS === 2, "V1: a level can be cleared twice");
  assert(JSON.stringify(seen) === "[0,1,2,2]", "V1: the count rises 0, 1, 2 and stops", seen);
  assert(
    !vanLevelFinished(withVanClear(clone(DEFAULT_SAVE), 18), 18) && vanLevelFinished(s, 18),
    "V1: finished only at the second clear",
  );
  assert(again === s, "V1: a finished level returns the very same save (no write)");
  const other = withVanClear(s, 19);
  assert(
    vanClearsOf(other, 19) === 1 && vanClearsOf(other, 18) === 2 && !vanLevelFinished(other, 20),
    "V1: each level has its own count",
  );
}

// V2
{
  const before = clone(DEFAULT_SAVE);
  const after = withVanClear(withVanClear(before, 30), 30);
  const { vanClears, ...restAfter } = after.business;
  const { vanClears: none, ...restBefore } = before.business;
  assert(
    after.credits === before.credits &&
      JSON.stringify(after.economyLedger) === JSON.stringify(before.economyLedger) &&
      JSON.stringify(restAfter) === JSON.stringify(restBefore) &&
      none === undefined &&
      JSON.stringify(vanClears) === '{"30":2}',
    "V2: a clear changes only business.vanClears (no money, no ledger, nothing else)",
    vanClears,
  );
  assert(
    [15, 16, 17, 40, 91].every((l) => vanClearsOf(before, l) === 0),
    "V2: an old save with no field reads 0 for every level",
  );
  const odd = clone(DEFAULT_SAVE);
  (odd.business as { vanClears?: Record<string, number> }).vanClears = {
    "18": 9,
    "19": -3,
    "20": 1.7,
  };
  assert(
    vanClearsOf(odd, 18) === 2 && vanClearsOf(odd, 19) === 0 && vanClearsOf(odd, 20) === 1,
    "V2: a damaged count reads inside 0 to 2",
  );
}

// V3
{
  const s = withVanClear(withVanClear(clone(DEFAULT_SAVE), 22), 22);
  const round = JSON.parse(JSON.stringify(s)) as SaveData;
  assert(vanClearsOf(round, 22) === 2, "V3: the count survives a JSON round trip");
  const types = read("src/game/business/businessTypes.ts");
  assert(
    /vanClears\?: Record<string, number>/.test(types),
    "V3: the field is optional in BusinessState",
  );
}

// V4
{
  const app = read("src/App.tsx");
  const fn = app.slice(
    app.indexOf("function freePlayWon("),
    app.indexOf("function setMusicVolume("),
  );
  assert(
    /game === "kitchen-dispatch" && level !== undefined\s*\? withVanClear\(current, level\)/.test(
      fn,
    ),
    "V4: App counts a clear with the win, for the van only",
  );
  const router = read("src/ScreensRouter.tsx");
  assert(
    /freePlayWon\(\s*"kitchen-dispatch",\s*stars,\s*msLeft,\s*level\s*\)/.test(router) &&
      /onWon=\{\(stars, msLeft, level\)/.test(router),
    "V4: the router passes the level the van played",
  );
  const game = read("src/components/kc/inventory/KitchenDispatchGame.tsx");
  assert(/levelRef\.current,\s*\);/.test(game), "V4: the screen reports the level it played");
  assert(
    /const blocked = finished && phase === "play"/.test(game),
    "V4: a finished level blocks the board (the clock waits)",
  );
  assert(
    // 2026-12-16: the copy no longer names a number (service-loop-qa U1: "no unlock copy names a level"; the restaurant build counts services), so the check reads the new words.
    // RULE CHANGE (developer 2026-12-21, "dont lock the levels of unload the van"): every van level 13-91 is open from the first day, so a finished level says "Choose a level you have not finished yet." and no level waits for a service.
    /Choose a level you have not finished yet\./.test(game) &&
      !/Finish your next service/.test(game),
    "V4: the finished card sends the player to another level (every level is open)",
  );
  assert(
    /data-testid="kd-level-finished"/.test(game) && /data-testid="kd-finished"/.test(game),
    "V4: both the card and the win-card note exist",
  );
  assert(
    /phase === "won" && !finished\s*\?/.test(game) &&
      // stale since the shared result card (2026-12-19): the action is an object now, `hidden: passed || (phase === "won" && finished) || phase === "lost"`
      /hidden: passed \|\| \(phase === "won" && finished\)/.test(game),
    "V4: a finished level offers no Next dispatch and no Play it again",
  );
  const wins = (game.match(/wonRef\.current\?\./g) ?? []).length;
  assert(
    wins === 1,
    "V4: the only place that reports a win is the real clear (a loss or an ad's pass counts nothing)",
    wins,
  );
}

console.log(
  failures === 0 ? "\nVAN CLEARS QA: ALL PASS" : `\nVAN CLEARS QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
