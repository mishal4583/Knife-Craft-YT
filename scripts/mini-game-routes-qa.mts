/**
 * MINI-GAME ROUTES QA (bug report 2026-12-03, from Playgama: "Fridge Sort comes right after Check the delivery at Level 3, and when it is tapped the screen says
 * 'The fridge is tidy'"). Food was waiting, the inspection (Level 3) was done, and its result card offered a "Fridge Sort" button, but Fridge Sort opens only at
 * Level 5, so the game had nothing to build a round from and showed an empty screen. The rule this guards, for the WHOLE game:
 *
 *   A. no step of the delivery routine, at any level 1-91 and with food waiting, points at a mini-game that is not open at that level
 *   B. the one question "may a button send the player to Fridge Sort?" (`unpackOffered`) is true only when the game is open and a crate waits;
 *      the reported case (Level 3 and 4, food waiting, baskets checked) is false
 *   C. the app's `go()` refuses ANY mini-game that is not open (the registry says when), so no button, tip or link can open an empty one
 *   D. the inspection's result card uses that question; the games' own empty screens tell "not open yet" from "tidy"
 *   E. every mini-game on the shelf has a level, an open rule and a screen; a closed one shows as locked
 * Run: npx tsx scripts/mini-game-routes-qa.mts
 */
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { MINI_GAMES, isMiniGameScreen, miniGameViews } from "../src/game/business/miniGames.ts";
import { flowSteps, unpackOffered } from "../src/game/business/deliveryFlow.ts";
import {
  FRIDGE_SORT_FIRST_LEVEL,
  addToCrate,
  fridgeSortOf,
  isFridgeSortOpen,
  piecesWaiting,
  roundFor,
} from "../src/game/business/fridgeSort.ts";
import { pendingInspections } from "../src/game/business/deliveryInspection.ts";
import { addToSupplyCrate } from "../src/game/business/stockroomSort.ts";

let failures = 0;
const assert = (ok: boolean, text: string, detail?: unknown) => {
  if (ok) console.log(`  ok  ${text}`);
  else {
    failures += 1;
    console.log(
      `  FAIL ${text}${detail === undefined ? "" : "\n       " + JSON.stringify(detail).slice(0, 500)}`,
    );
  }
};
const read = (p: string) => fs.readFileSync(p, "utf8");

const atLevel = (n: number): SaveData =>
  ({
    ...DEFAULT_SAVE,
    levelProgress: {
      ...DEFAULT_SAVE.levelProgress,
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
  }) as SaveData;

/** Food and supplies waiting, and every basket already checked (the reported state). */
function withFoodWaiting(n: number): SaveData {
  let save = addToCrate(atLevel(n), ["tomato", "carrot", "onion", "cucumber"], n);
  save = addToSupplyCrate(save, [{ id: "saucepans", packs: 1 }], n);
  const seed = fridgeSortOf(save).seed;
  return {
    ...save,
    business: { ...save.business, deliveryInspection: { seed, inspected: 99, howto: 1 } },
  } as SaveData;
}

const variants: Array<[string, (n: number) => SaveData]> = [
  ["a new save", atLevel],
  [
    "food waiting, baskets not checked",
    (n) => addToCrate(atLevel(n), ["tomato", "carrot", "onion"], n),
  ],
  ["food waiting, baskets checked", withFoodWaiting],
];

console.log("A. the delivery routine never points at a closed mini-game");
{
  const bad: string[] = [];
  let seen = 0;
  for (let level = 1; level <= 91; level++) {
    for (const [name, make] of variants) {
      const save = make(level);
      for (const step of flowSteps(save, level)) {
        const entry = MINI_GAMES.find((g) => g.screen === step.to);
        if (!entry) continue;
        seen += 1;
        if (!entry.open(save, level)) bad.push(`L${level} ${name}: ${step.id} -> ${step.to}`);
      }
    }
  }
  assert(
    bad.length === 0 && seen > 100,
    `A1: ${seen} routine steps over 91 levels x ${variants.length} saves all point at an open game`,
    bad.slice(0, 6),
  );
}

console.log("B. the question a button asks before sending the player to Fridge Sort");
{
  const wrong: string[] = [];
  for (let level = 1; level <= 91; level++) {
    for (const [name, make] of variants) {
      const save = make(level);
      if (unpackOffered(save, level) && !(isFridgeSortOpen(level) && roundFor(save, level)))
        wrong.push(`L${level} ${name}`);
    }
  }
  assert(
    wrong.length === 0,
    "B1: offered only when the game is open and a crate waits",
    wrong.slice(0, 6),
  );
  for (const level of [3, 4]) {
    const save = withFoodWaiting(level);
    assert(
      piecesWaiting(save) > 0 &&
        pendingInspections(save, level) === 0 &&
        !unpackOffered(save, level),
      `B2: Level ${level}, food waiting and every basket checked (the reported state): no Fridge Sort button`,
      {
        pieces: piecesWaiting(save),
        baskets: pendingInspections(save, level),
        offered: unpackOffered(save, level),
      },
    );
  }
  const five = withFoodWaiting(FRIDGE_SORT_FIRST_LEVEL);
  assert(
    unpackOffered(five, FRIDGE_SORT_FIRST_LEVEL),
    `B3: from Level ${FRIDGE_SORT_FIRST_LEVEL} the button is there`,
  );
}

console.log("C. the app's navigation refuses a mini-game that is not open");
{
  const app = read("src/App.tsx");
  assert(
    /if \(RESTAURANT_MODE && saveRef\.current && isMiniGameScreen\(s\)\) \{[\s\S]{0,400}!entry\.open\(saveRef\.current, here\)[\s\S]{0,200}return;/.test(
      app,
    ),
    "C1: go() looks the screen up in the mini-game registry and stops when it is not open",
  );
  assert(
    MINI_GAMES.every((g) => isMiniGameScreen(g.screen)),
    "C2: every registered game is a mini-game screen for that guard",
  );
}

console.log("D. the buttons and the empty screens");
{
  const insp = read("src/components/kc/inventory/DeliveryInspectionGame.tsx");
  assert(
    /unpackOffered\(save, level\)/.test(insp) &&
      /testId: "insp-unpack"/.test(
        insp,
      ) /* RULE CHANGE 2026-12-19: the buttons are `ResultCard` actions now */ &&
      !/piecesWaiting\(save\) > 0 && pendingInspections/.test(insp),
    "D1: the inspection's result card asks unpackOffered",
  );
  const fridge = read("src/components/kc/inventory/FridgeSortGame.tsx");
  const stock = read("src/components/kc/inventory/StockroomSortGame.tsx");
  assert(
    /isFridgeSortOpen\(playerLevel\) \? \(/.test(fridge) &&
      fridge.includes("Fridge Sort is not open yet"),
    "D2: Fridge Sort's empty screen says 'not open yet' instead of 'tidy' when it is not open",
  );
  assert(
    /isStockroomOpen\(playerLevel\) \? \(/.test(stock) &&
      stock.includes("Stock the shelves is not open yet"),
    "D3: the same for Stock the shelves",
  );
}

console.log("E. the shelf");
{
  assert(
    MINI_GAMES.every((g) => g.firstLevel >= 1 && typeof g.open === "function" && g.screen),
    "E1: every game has a level, an open rule and a screen",
  );
  const views = miniGameViews(atLevel(1), 1);
  assert(
    views.every((v) => v.state === "locked" || v.entry.open(atLevel(1), 1)),
    "E2: a game that is closed shows as locked",
  );
}

console.log(
  failures ? `\nMINI-GAME ROUTES QA: ${failures} FAILURE(S)` : "\nMINI-GAME ROUTES QA: ALL PASS",
);
process.exit(failures ? 1 : 0);
