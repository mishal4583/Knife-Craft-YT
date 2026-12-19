/**
 * DESSERT RUN PROGRESS QA (developer 2026-12-19: "I already finished this level and started the ice cream level and in the mid way I quit and restarted the game and when I clicked
 * dessert run it still continues with the already finished level and the next ice cream level is locked"): business/dessertProgress.ts.
 *
 *  A  the farthest dessert won is kept (never lowered, never past the 50th), and moves no money
 *  B  Dessert Run opens on the first dessert not yet won, never below the player's own level's dessert
 *  C  the screen opens on that dessert, unlocks it, and a win is reported with its place on the list and saved by the app
 *  D  an old save (no field) plays exactly as before
 *
 * Run: npx tsx scripts/dessert-progress-qa.mts
 */
import { readFileSync } from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  DESSERT_COUNT,
  dessertClearedOf,
  dessertFrontier,
  withDessertCleared,
} from "../src/game/business/dessertProgress.ts";
import { DESSERT_RUN_FIRST_LEVEL } from "../src/game/business/dessertRun.ts";
import { ladderLevelFor } from "../src/game/business/dessertRunContent.ts";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "ok  " : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const fresh = (): SaveData => structuredClone(DEFAULT_SAVE);

{
  console.log("A. Kept");
  const s = fresh();
  assert(dessertClearedOf(s) === 0, "A1: a new save has won none");
  const s3 = withDessertCleared(s, 3);
  assert(dessertClearedOf(s3) === 3, "A2: winning dessert 3 keeps 3");
  assert(
    withDessertCleared(s3, 2) === s3 && dessertClearedOf(withDessertCleared(s3, 2)) === 3,
    "A3: an earlier dessert never lowers it (the same save back)",
  );
  assert(
    dessertClearedOf(withDessertCleared(s3, 99)) === DESSERT_COUNT,
    "A4: never past the list's last dessert",
  );
  assert(
    s3.credits === s.credits && s3.economyLedger.length === s.economyLedger.length,
    "A5: no money moves",
  );
  assert(
    dessertClearedOf({ ...s, business: { ...s.business, dessertCleared: -4 } }) === 0,
    "A6: a bad value reads as none",
  );
}
{
  console.log("B. The frontier");
  const L = DESSERT_RUN_FIRST_LEVEL;
  const s = fresh();
  assert(
    dessertFrontier(s, L) === ladderLevelFor(L) && ladderLevelFor(L) === 1,
    "B1: nothing won yet: the player's own dessert (the first)",
  );
  const won2 = withDessertCleared(s, 2);
  assert(dessertFrontier(won2, L) === 3, "B2: dessert 2 won: Dessert Run opens on 3");
  assert(
    dessertFrontier(withDessertCleared(s, 1), 91) === ladderLevelFor(91),
    "B3: never below the player's own level's dessert (a far player who won an early one)",
  );
  assert(
    dessertFrontier(withDessertCleared(s, 50), L) === 50,
    "B4: all won: the last dessert, never past it",
  );
}
{
  console.log("C. The screen and the app");
  const game = read("src/components/kc/inventory/DessertRunGame.tsx");
  const app = read("src/App.tsx");
  const router = read("src/ScreensRouter.tsx");
  assert(
    /useState\(\(\) => dessertFrontier\(save, level\) - ladderLevelFor\(level\)\)/.test(game),
    "C1: the screen opens on the first dessert not yet won",
  );
  assert(
    /Math\.max\(dessertsOpenAt\(level\), reached, Math\.min\(50, cleared \+ 1\)\)/.test(game),
    "C2: the dessert after the last one won is unlocked from the start of a visit",
  );
  assert(
    /wonRef\.current\?\.\(starsForPeakWaiting\(state\.peakWaiting\), pickRef\.current\.ladderLevel\)/.test(
      game,
    ),
    "C3: a win is reported with its place on the list",
  );
  assert(
    /withDessertCleared\(current, level\)/.test(app) &&
      /freePlayWon\("dessert-run", stars, undefined, ladder\)/.test(
        router.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")"),
      ),
    "C4: the app keeps the dessert won through freePlayWon",
  );
}
{
  console.log("D. Old saves");
  const s = fresh();
  assert(
    s.business.dessertCleared === undefined,
    "D1: the field is optional: a save without it reads as none won",
  );
  assert(
    dessertFrontier(s, 40) === ladderLevelFor(40),
    "D2: and plays the player's own dessert as before",
  );
}

console.log(
  failures ? `\nDESSERT PROGRESS QA: ${failures} FAILED` : "\nDESSERT PROGRESS QA: ALL PASS",
);
process.exit(failures ? 1 : 0);
