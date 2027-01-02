/**
 * PARTY MERGE QA (RULE CHANGE, developer 2026-12-10: "felt too much cutting to reach level 10 ... reduce optional guests and merge the possible orders").
 *
 *  A  the optional guests and the walk-in start at Level 11 (they were Level 5); the menu itself still opens at Level 5;
 *  B  Levels 4, 5, 7, 8, 9 and 10 ask for ONE own plate (they were a party of two), still from their pool of two dishes;
 *  C  the parties whose dishes share a prep are ONE table now (batch with `shareCommonPrep`): Levels 13, 18, 19, 20, 25, 26, 27, 28, 30; every dish is
 *     still served and paid (the order count is the dish count), and the parties with nothing to merge are left alone;
 *  D  the engine: the order cut first is cut in full, the next skips only WHOLE chains already made, in any order the table is cut in every order is READY at
 *     the end, nothing is cut twice, and the total cuts are fewer than cutting each dish alone;
 *  E  nothing else moved: no recipe flag was added (the flags drive staff and knife COGS bonuses), the old batch levels still share only flagged components;
 *  F  the wiring: the level's flag reaches the session, the cutting board drops the skipped steps.
 *
 * Run: npx tsx scripts/party-merge-qa.mts
 */
import fs from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import { LEVELS } from "../src/game/levels/levelDefinitions.ts";
import { ordersRequired } from "../src/game/levels/paidOrders.ts";
import { getCampaignRecipe } from "../src/game/recipes/campaignRecipes.ts";
import { TECHNIQUES } from "../src/game/definitions.ts";
import {
  BUSINESS_MENU_FIRST_LEVEL,
  OPTIONAL_GUESTS_FROM_LEVEL,
  menuGuestsPerService,
  menuGuestsTrimmed,
} from "../src/game/restaurant/restaurantProgression.ts";
import { DEFAULT_SAVE } from "../src/game/SaveManager.ts";
import { WALK_IN_RULES, menuGuestQueue, walkInQueue } from "../src/game/restaurant/menuGuests.ts";
import {
  batchSkipSteps,
  createBatchGroupSession,
  recordBatchGroupComponents,
  type BatchGroupSession,
} from "../src/game/service/ServiceManager.ts";
import type { RecipeDefinition } from "../src/game/recipes/recipeTypes.ts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${!cond && detail !== undefined ? ` ${JSON.stringify(detail).slice(0, 300)}` : ""}`,
  );
  if (!cond) failures++;
}
const root = path.resolve(import.meta.dirname, "..");
const code = (p: string) =>
  fs
    .readFileSync(path.join(root, p), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
const level = (n: number) => LEVELS[n - 1]!;
const cutsOf = (r: RecipeDefinition, skip: readonly number[] = []) =>
  r.components
    .filter((_, i) => !skip.includes(i))
    .reduce((t, c) => t + (TECHNIQUES[c.technique]?.requiredCuts ?? 0), 0);

const ONE_PLATE = [4, 5, 7, 8, 9, 10];
// RULE CHANGE (developer 2027-01-01, no dish twice, real dishes): the line-ups changed; these are the tables that share a prep now, and Levels 4 and 7 ask for one dish of their own.
const MERGED = [13, 20, 21, 22, 24, 25, 26, 28, 36, 37, 46, 55, 57, 63, 67, 69, 74, 76, 83, 84, 86];
const LEFT_PARTIES = [14, 17, 18, 19, 23, 27, 29];

console.log(
  "A. The optional guests start at Level 21 (RULE CHANGE, developer 2026-12-16: was 11, and the schedule is a third lighter)",
);
{
  assert(OPTIONAL_GUESTS_FROM_LEVEL === 21, "A1: the start level is 21 (was 11 until 2026-12-16)");
  const early = [5, 6, 7, 8, 9, 10, 11, 15, 20].map((n) => menuGuestsPerService(n));
  assert(
    early.every((g) => g === 0),
    "A2: no menu guest at Levels 5 to 20",
    early,
  );
  assert(
    menuGuestsPerService(21) === 1 &&
      menuGuestsPerService(30) === 1 &&
      menuGuestsPerService(31) === 3 &&
      menuGuestsPerService(55) === 3 &&
      menuGuestsPerService(75) === 4 &&
      menuGuestsPerService(91) === 4,
    "A3: guests are there from Level 21 and the schedule is 1 / 3 / 3 / 4 from L21 / 31 / 55 / 75 (a third lighter than 2 / 4 / 5 / 6, developer 2026-12-16)",
    [21, 30, 31, 55, 75, 91].map(menuGuestsPerService),
  );
  assert(WALK_IN_RULES.fromLevel === 21, "A4: the walk-in comes from Level 21 too");
  assert(
    BUSINESS_MENU_FIRST_LEVEL === 5,
    "A5: the menu still opens at Level 5 (only the extra customers wait)",
  );
}

console.log("A2. A slight, seeded thinning of the optional guests");
{
  const trimmed = LEVELS.map((_, i) => i + 1).filter((n) => menuGuestsTrimmed(n));
  const again = LEVELS.map((_, i) => i + 1).filter((n) => menuGuestsTrimmed(n));
  assert(
    trimmed.join() === again.join(),
    "A2a: the same levels are trimmed every time (seeded, no Math.random)",
  );
  assert(
    trimmed.every((n) => n >= 11 && menuGuestsPerService(n) >= 2),
    "A2b: only levels of the 2-guest schedule or more, from L11, are trimmed",
    trimmed,
  );
  assert(
    trimmed.length >= 8 && trimmed.length <= 25,
    `A2c: slight: ${trimmed.length} of the 81 guest levels (about 3 in 10)`,
    trimmed,
  );
  const people = (n: number) => {
    const s = {
      ...DEFAULT_SAVE,
      credits: 500_000,
      levelProgress: { ...DEFAULT_SAVE.levelProgress, currentLevelId: `level-${n}` },
    } as never;
    return menuGuestQueue(s, level(n)).length + walkInQueue(s, level(n)).length;
  };
  const sample = trimmed.filter((n) => !level(n).batchGroupRecipeIds?.length).slice(0, 4);
  assert(
    sample.length > 0 &&
      sample.every((n) => people(n) >= 1 && people(n) < menuGuestsPerService(n) + 1),
    "A2d: a trimmed service serves at least one guest and fewer than the untrimmed 2 (the freed seat is not given to the walk-in)",
    sample.map((n) => [n, people(n)]),
  );
}

console.log("B. One own plate at Levels 4 to 10");
{
  for (const n of ONE_PLATE) {
    const l = level(n);
    assert(
      ordersRequired(l) === 1 &&
        (l.recipePoolIds?.length ?? 0) === ([4, 7].includes(n) ? 1 : 2) &&
        !l.batchGroupRecipeIds,
      `B${n}: Level ${n} asks for one order from its dishes`,
      { orders: ordersRequired(l), pool: l.recipePoolIds },
    );
  }
  const own = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].reduce(
    (t, n) => t + (level(n).batchGroupRecipeIds ? 1 : ordersRequired(level(n))),
    0,
  );
  assert(own === 10, "B11: Levels 1 to 10 are ten own plates in all (were sixteen)", own);
}

console.log("C. Parties that share a prep are one table");
{
  for (const n of MERGED) {
    const l = level(n);
    const recipes = (l.batchGroupRecipeIds ?? []).map((id) => getCampaignRecipe(id)!);
    const keys = recipes.map(
      (r) =>
        new Set(r.components.map((c) => `${c.ingredientId}:${c.technique}:${c.resultingState}`)),
    );
    const all = new Set(keys.flatMap((k) => [...k]));
    const common = [...all].filter((k) => keys.filter((set) => set.has(k)).length > 1);
    assert(
      l.shareCommonPrep === true &&
        recipes.length >= 2 &&
        ordersRequired(l) === recipes.length &&
        !l.recipePoolIds &&
        common.length > 0,
      `C${n}: Level ${n} is one table of ${recipes.length}, every dish still an order, with ${common.length} shared component(s)`,
      { shared: l.shareCommonPrep, orders: ordersRequired(l) },
    );
  }
  for (const n of LEFT_PARTIES) {
    const l = level(n);
    assert(
      !l.shareCommonPrep && !!l.recipePoolIds?.length,
      `C${n}: Level ${n} (nothing worth merging) is left as it was`,
    );
  }
  assert(
    LEVELS.filter((l) => l.shareCommonPrep).length === MERGED.length,
    "C-all: no other level carries the merge flag",
  );
}

const perms = <T,>(a: T[]): T[][] =>
  a.length <= 1
    ? [a]
    : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));

console.log("D. The engine: whole chains, in any order, never twice");
{
  let savedTotal = 0;
  let sepTotal = 0;
  for (const n of MERGED) {
    const l = level(n);
    const recipes = l.batchGroupRecipeIds!.map((id) => getCampaignRecipe(id)!);
    const separate = recipes.reduce((t, r) => t + cutsOf(r), 0);
    let allReady = true;
    let neverTwice = true;
    let wholeChains = true;
    let listOrderCuts = 0;
    for (const order of perms(recipes.map((_, i) => i))) {
      let g: BatchGroupSession = createBatchGroupSession(l.id, recipes, () => 0, 1, false, true);
      let cuts = 0;
      const known = new Set<string>();
      for (const i of order) {
        const id = g.orders[i]!.order.id;
        const skip = batchSkipSteps(g, id);
        const comps = recipes[i]!.components;
        // a skipped step is never the middle of a chain: its neighbours in the same chain are skipped with it
        for (const k of skip) {
          const next = comps[k + 1];
          if (
            next &&
            next.ingredientId === comps[k]!.ingredientId &&
            !next.chainBreak &&
            !skip.includes(k + 1)
          )
            wholeChains = false;
          const prev = comps[k - 1];
          if (
            prev &&
            comps[k]!.ingredientId === prev.ingredientId &&
            !comps[k]!.chainBreak &&
            !skip.includes(k - 1)
          )
            wholeChains = false;
        }
        if (g.orders[i]!.order.status !== "READY") {
          cuts += cutsOf(recipes[i]!, skip);
          const before = g.session.outputs.length;
          g = recordBatchGroupComponents(g, id);
          // one output per component actually cut, none for a skipped one; (2027-01-01, L67 and L69) a second avocado halved on its way to slices, or a second garlic peeled,
          // is cut again but adds no second "halved avocado"
          const keys = comps.map((c) => `${c.ingredientId}:${c.technique}:${c.resultingState}`);
          const fresh = keys.filter((k, at) => !skip.includes(at) && !known.has(k)).length;
          if (g.session.outputs.length - before !== fresh) neverTwice = false;
          keys.forEach((k) => known.add(k));
        }
      }
      if (
        !g.orders.every(
          (o) =>
            o.order.status === "READY" ||
            o.order.status === "PAID" ||
            o.order.status === "COMPLETED",
        )
      )
        allReady = false;
      if (cuts > separate) allReady = false;
      if (order.every((v, i) => v === i)) listOrderCuts = cuts;
    }
    assert(
      allReady,
      `D${n}: Level ${n}: cut in any order every dish is ready, never more cuts than alone`,
    );
    assert(
      neverTwice && wholeChains,
      `D${n}b: Level ${n}: skipped steps are whole chains and nothing is made twice`,
    );
    assert(
      listOrderCuts < separate,
      `D${n}c: Level ${n}: ${separate} cuts alone, ${listOrderCuts} as one table`,
      { separate, listOrderCuts },
    );
    savedTotal += separate - listOrderCuts;
    sepTotal += separate;
  }
  console.log(
    `  (the ${MERGED.length} merged levels: ${sepTotal} required cuts alone, ${sepTotal - savedTotal} as one table, ${savedTotal} fewer)`,
  );
  assert(
    savedTotal >= 80,
    "D-total: the merge saves at least 80 required cuts over the merged levels",
    savedTotal,
  );
}

console.log("D2. A plate that is done is never asked to skip everything");
{
  // found in the real browser (2026-12-10): a served plate re-rendered its board with every step skipped and the screen crashed on an empty list
  const l = level(25);
  const recipes = l.batchGroupRecipeIds!.map((id) => getCampaignRecipe(id)!);
  let g = createBatchGroupSession(l.id, recipes, () => 0, 1, false, true);
  g = recordBatchGroupComponents(g, g.orders[0]!.order.id);
  assert(
    batchSkipSteps(g, g.orders[0]!.order.id).length === 0 &&
      batchSkipSteps(g, g.orders[1]!.order.id).length > 0,
    "D2a: the READY plate skips nothing, the plate still to cut skips what the first made",
  );
  for (const status of ["SERVED", "PAID", "COMPLETED"] as const) {
    const done = {
      ...g,
      orders: g.orders.map((o, i) => (i === 0 ? { ...o, order: { ...o.order, status } } : o)),
    };
    assert(
      batchSkipSteps(done, g.orders[0]!.order.id).length === 0,
      `D2b: a ${status} plate skips nothing (its board is never emptied)`,
    );
  }
  const prep = code("src/components/kc/game/Preparation.tsx");
  assert(
    /keptSteps && keptSteps\.length > 0/.test(prep),
    "D2c: the board falls back to the full list rather than an empty one",
  );
}

console.log("D3. Every guest's plate is cut and cooked by the player");
{
  // (2027-01-02, Level 67: both other dishes had made every cut of the third, so it was READY before its turn and went straight to "Serve", with a score of 0)
  const asleep: string[] = [];
  const empty: string[] = [];
  let whole = 0;
  LEVELS.forEach((l, at) => {
    if (!l.shareCommonPrep || !l.batchGroupRecipeIds) return;
    const recipes = l.batchGroupRecipeIds.map((id) => getCampaignRecipe(id)!);
    for (const order of perms(recipes.map((_, i) => i))) {
      let g = createBatchGroupSession(l.id, recipes, () => 0, 1, false, true);
      for (const i of order) {
        const o = g.orders[i]!;
        if (o.order.status === "READY") asleep.push(`${at + 1} ${o.recipe.name}`);
        const skip = batchSkipSteps(g, o.order.id);
        if (skip.length >= o.recipe.components.length) empty.push(`${at + 1} ${o.recipe.name}`);
        g = recordBatchGroupComponents(g, o.order.id, 90);
        if (g.orders[i]!.order.status === "READY" && g.orders[i]!.order.preparationScore === 90)
          whole++;
        else empty.push(`${at + 1} ${o.recipe.name} not ready`);
      }
    }
  });
  assert(asleep.length === 0, "D3a: no plate is ready before its own turn", asleep.slice(0, 4));
  assert(
    empty.length === 0 && whole > 0,
    `D3b: every plate leaves something to cut, and is ready with its own score after it (${whole} plates)`,
    empty.slice(0, 4),
  );
  const l = level(67);
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let twice = 0;
  for (let k = 0; k < 400; k++) {
    const g = createBatchGroupSession(
      l.id,
      l.batchGroupRecipeIds!.map((id) => getCampaignRecipe(id)!),
      rand,
      1,
      false,
      true,
    );
    if (new Set(g.orders.map((o) => o.customer.name)).size < g.orders.length) twice++;
  }
  assert(twice === 0, "D3c: two guests of one table never have the same name", twice);
}

console.log("E. Nothing else moved");
{
  // the old batch levels (flagged components only) behave as before: no skipping
  const old = LEVELS.filter((l) => l.batchGroupRecipeIds && !l.shareCommonPrep);
  let skipsAnything = false;
  for (const l of old) {
    const recipes = l.batchGroupRecipeIds!.map((id) => getCampaignRecipe(id)!).filter(Boolean);
    if (recipes.length < 2) continue;
    let g = createBatchGroupSession(l.id, recipes, () => 0);
    for (let i = 0; i < recipes.length; i++) {
      if (batchSkipSteps(g, g.orders[i]!.order.id).length) skipsAnything = true;
      g = recordBatchGroupComponents(g, g.orders[i]!.order.id);
    }
  }
  assert(
    // RULE CHANGE (developer 2027-01-01): more of the batch levels share a prep now, so six are left without (16 before).
    old.length === 6 && !skipsAnything,
    `E1: the ${old.length} existing batch levels never skip a step (they share only their flagged components, as before)`,
  );
  // no recipe was given a batchable flag by this change (they drive the Kitchen Assistant and Cleaver bonuses): the file is untouched against HEAD
  // RULE CHANGE (developer 2027-01-01): the file now also takes in the 45 new dishes and the real names, so what is read is the lines that set a flag.
  const changed = execSync("git diff -U0 HEAD -- src/game/recipes/campaignRecipes.ts", {
    cwd: root,
    encoding: "utf8",
  })
    .split("\n")
    .filter((l) => /^[-+][^-+]/.test(l) && /batchable/.test(l))
    .join("\n");
  assert(
    changed === "",
    "E2: no recipe flag was added or removed in campaignRecipes.ts (staff and knife COGS bonuses unchanged)",
    changed,
  );
}

console.log("F. The wiring");
{
  const app = code("src/App.tsx");
  const prep = code("src/components/kc/game/Preparation.tsx");
  assert(
    /!!level\.shareCommonPrep/.test(app) &&
      /skipSteps: batchSkipSteps\(batchGroupSession, batchViewOrderId\)/.test(app),
    "F1: the level's flag reaches the session and the skipped steps reach the board",
  );
  assert(
    /service\?\.skipSteps \?\? \[\]\)\.includes\(i\)/.test(prep),
    "F2: the cutting board drops the skipped steps",
  );
  const plan = code("src/game/levels/levelDefinitions.ts");
  assert(
    /plan\.shareCommon\) level\.shareCommonPrep = true/.test(plan),
    "F3: the plan's flag becomes the level's",
  );
}

console.log(failures === 0 ? "\nPARTY MERGE QA: ALL PASS" : `\nPARTY MERGE QA: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
