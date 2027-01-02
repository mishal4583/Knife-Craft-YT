/**
 * COOK_LINE_QA: the stove's rules (game/cooking/cookLine.ts, cookRecipes.ts; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md).
 *   R. recipes: EVERY dish of the game (levels, guests, Business) has one; each cooks exactly what is cut for it; no raw meat is ever served; every picture is there;
 *   M. meat (developer 2026-12-25): what is cut before the stove is cooked in pieces, what is cooked whole is cut afterwards, in every dish;
 *   P. phases: raw, golden, over, burnt; nothing raw is served; oil before food; sauce after food; fresh last;
 *   G. grill: two sides, flip, take off; burnt goes in the bin and the tray fills again;
 *   W. wok and pan: tossing, sticking, tipping out; K. the pot, the oven, the toast and the dressing;
 *   H. people: simulated newcomers, average and skilled players following the guide finish every dish in the planned time and star bands;
 *   D. dials: over every pan, on every window, they stay under the instruction card and the pan is a fair size;
 *   N. the six painted kitchens: their pictures fill every window, few burners, nothing on top of each other;
 *   T. true to the real dish (developer 2026-12-28): each of the 222 has its real recipe's fat, seasoning, sauce and finish, all free, all used, in a cook's order;
 *   F. the finished dish is the served painting; food has the shape it was cut into;
 *   L. liquids (developer 2026-12-27, "fix the oil, water and everything in the pot properly"): a pot's liquid touches its wall, a pan's oil stays on its bottom, every sauce is drawn;
 *   B. by hand (developer 2026-12-30): every step of every dish is a move of the player's own, none is a button;
 *   S. safety: a dish left alone then picked up again still finishes; the rules touch no wallet, save, stock or Math.random.
 * Run: npx tsx scripts/cook-line-qa.mts
 */
import { BOARD_PHOTOS } from "../src/game/textures/boardPhotos";
import { recipeSteps, stepDone, stepNow } from "../src/game/cooking/cookSteps";
import fs from "node:fs";
import { BUSINESS_ONLY_RECIPES, CAMPAIGN_RECIPES } from "../src/game/recipes/campaignRecipes.ts";
import {
  CUT_LOOKS,
  carveSteps,
  carvedMeats,
  cookMethodOf,
  cookRecipe,
  lastCuts,
  type CookMethod,
  finishingRecipe,
} from "../src/game/cooking/cookRecipes.ts";
import { preparationStepsForRecipe } from "../src/game/service/stepsForRecipe.ts";
import { DISH_ART_IDS } from "../src/game/dishArtFiles.ts";
import { PANTRY_IDS, pantryOf } from "../src/game/cooking/dishPantry.ts";
import { INGREDIENTS } from "../src/game/definitions.ts";
import {
  bakedOn,
  plainBread,
  ovenBreadOf,
  ovenStepFor,
  sliceCount,
} from "../src/game/cooking/ovenStep.ts";
import { crewFor } from "../src/game/cooking/crew.ts";
import { STATION_DISH_IDS, isStationDish } from "../src/game/cooking/stationDishes.ts";
import { HAND, SPREAD, covered, handShownAt, stepHand } from "../src/game/cooking/hands.ts";
import {
  BASICS,
  COOK_FOODS,
  GRILL_SPOTS,
  HOT_MS,
  STICK_MS,
  act,
  cookedThrough,
  downPhase,
  guideOf,
  phaseOf,
  pictureOf,
  portionsOf,
  trayPictureOf,
  plateComplete,
  foodOnPlate,
  resultOf,
  startCooking,
  tick,
  type CookAction,
  type CookFoodId,
  type CookHelp,
  type CookRecipe,
  type CookState,
} from "../src/game/cooking/cookLine.ts";
import {
  SOLO,
  STATION,
  dialSize,
  onTable,
  roomOf,
  ringsASide,
  stoveLayout,
  type Box,
} from "../src/components/kc/cooking/stoveLayout.ts";
import {
  finishLabel,
  finishText,
  finishTool,
  garnishOf,
  garnishPicture,
} from "../src/game/cooking/finishing.ts";
import { plateSpots } from "../src/components/kc/cooking/plateSpots.ts";
import { afloat, filmOf, surfaceOf } from "../src/components/kc/cooking/stoveLiquid.ts";

let failed = 0;
const check = (id: string, ok: boolean, detail?: unknown) => {
  if (!ok) failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${id}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const run = (r: CookRecipe, s: CookState, ms: number) => {
  let st = s;
  for (let t = 0; t < ms; t += 50) st = tick(r, st, 50).state;
  return st;
};
const does = (r: CookRecipe, s: CookState, a: CookAction) => act(r, s, a).state;
const says = (r: CookRecipe, s: CookState, a: CookAction) =>
  act(r, s, a)
    .events.flatMap((e) => (e.type === "hint" ? [e.text] : []))
    .join();
const dish = (id: string) => cookRecipe(`camp-${id}`)!;
const ribeye = dish("steak-slice-intro");
const carrots = dish("steak-carrot-plate");
const wok = dish("steak-pepper-stirfry");
// RULE CHANGE (developer 2027-01-01, "add any new kind of equipment"): twenty-nine dishes are made at the other stations (stationDishes.ts; station-cook-qa checks them); this suite is the stove's
const everyDish = [...CAMPAIGN_RECIPES, ...BUSINESS_ONLY_RECIPES];
const kitchen = everyDish.filter((c) => !isStationDish(c.id));
const ALL = kitchen.map((c) => cookRecipe(c.id)).filter((r) => !!r);
const COOKED = ALL.filter((r) => r.wares.length > 0);

// R
// RULE CHANGE (developer 2027-01-01, "much better real world recipes ... add any new kind of equipment"): the fryer stands on the worktop like the grill; warm tortillas and churro dough are free and never cut
const TABLE_WARES: readonly string[] = ["grill", "oven", "fryer"];
const NEVER_CUT = new Set(["tortilla", "churro"]);
const plain = (f: string) => (f.startsWith("sashimi") ? "salmon" : f.replace(/-(strip|cube)$/, ""));
const wrong = <T,>(list: readonly T[], bad: (x: T) => boolean, name: (x: T) => string) =>
  list.filter(bad).map(name);
const none = (id: string, bad: readonly string[]) => check(id, bad.length === 0, bad.slice(0, 12));
check(
  `R0 every one of the ${everyDish.length} dishes has a recipe: ${kitchen.length} at the stove, ${everyDish.length - kitchen.length} at the other stations`,
  ALL.length === kitchen.length &&
    everyDish.length - kitchen.length === STATION_DISH_IDS.length &&
    everyDish.every((c) => isStationDish(c.id) === !cookRecipe(c.id)),
);
none(
  "R1 each cooks exactly what is cut for it, each thing once",
  wrong(
    kitchen,
    (c) => {
      const cut = [...new Set(c.components.map((x) => x.ingredientId as string))].sort();
      const used = cookRecipe(c.id)!
        .steps.flatMap((s) => (s.kind === "basic" || NEVER_CUT.has(s.food) ? [] : [plain(s.food)]))
        // RULE CHANGE (developer 2026-12-29, "check the proper recipe and preparation"): garlic bread's garlic is in its butter and the crostini's cheddar melts on them in the oven (ovenStep.ts)
        .concat(bakedOn(c.id))
        .sort();
      return cut.join() !== used.join();
    },
    (c) => c.id,
  ),
);
none(
  "R2 its finished picture exists, or is one the game knows it does not have (then the player's own plate is shown)",
  wrong(
    ALL,
    (r) => DISH_ART_IDS.has(r.id) !== fs.existsSync(`public/dishes/${r.id}.webp`),
    (r) => r.id,
  ),
);
none(
  "R3 every step's cookware is on the stove, at most two of them, at most eight steps",
  wrong(
    ALL,
    (r) =>
      r.wares.length > 2 ||
      r.steps.length > 8 ||
      r.steps.some((s) => s.kind !== "fresh" && s.on !== "plate" && !r.wares.includes(s.on)),
    (r) => r.id,
  ),
);
none(
  "R4 no raw meat: chicken and steak are always cooked; raw salmon is only the sashimi and avocado dishes",
  wrong(
    ALL,
    (r) =>
      r.steps.some(
        (s) =>
          s.kind === "fresh" &&
          /^(chicken|steak|potato|turnip|pumpkin|sweetpotato|eggplant)/.test(s.food),
      ),
    (r) => r.id,
  ),
);
none(
  "R5 the grill has a spot for every piece",
  wrong(
    ALL,
    (r) =>
      r.steps.reduce((n, s) => n + (s.kind === "food" && s.on === "grill" ? s.count : 0), 0) >
      GRILL_SPOTS,
    (r) => r.id,
  ),
);
none(
  "R6 every food has its pieces and its tray, every basic its product",
  [
    ...new Set(
      ALL.flatMap((r) =>
        r.steps.flatMap((s) =>
          s.kind === "basic"
            ? [`basic-${s.id}`]
            : [pictureOf(s), `tray-${pictureOf(s)}`, `tray-${trayPictureOf(s, false)}`],
        ),
      ),
    ),
  ].filter((f) => !fs.existsSync(`public/cook/${f}.webp`)),
);
none(
  "R7 what bakes in the oven first is what is topped here, and nothing else",
  wrong(
    ALL,
    (r) => ovenStepFor(r.id) !== (cookMethodOf(r.id) === "toast"),
    (r) => r.id,
  ),
);

// T: the real dish. RULE CHANGE (developer 2026-12-28, "check the realistic ingredients and add that ... for all the levels including optional guests"): the stove used six basics by the way
// of cooking alone; now dishPantry.ts gives each dish what its real recipe has. (R1 stays: what is CUT is used once, each.)
const basicsOf = (r: CookRecipe) => r.steps.flatMap((s) => (s.kind === "basic" ? [s] : []));
const has = (r: CookRecipe, ...ids: string[]) =>
  ids.some((x) => basicsOf(r).some((b) => b.id === x));
none("T1 every dish has its own line in the pantry, and no line is for a dish that is not there", [
  ...kitchen.filter((c) => !PANTRY_IDS.includes(c.id)).map((c) => c.id),
  ...PANTRY_IDS.filter((id) => !kitchen.some((c) => c.id === id)),
]);
none(
  "T2 every basic of its line is a step at the stove, known, and none is there twice in one pan",
  wrong(
    ALL,
    (r) => {
      const p = pantryOf(r.id);
      const want = [
        ...Object.entries(p.on).flatMap(([w, l]) => l.flat().map((b) => `${w}:${b}`)),
        ...p.plate.map((b) => `plate:${b}`),
      ].sort();
      const have = basicsOf(r)
        .map((b) => `${b.on}:${b.id}`)
        .sort();
      return (
        want.join() !== have.join() ||
        new Set(have).size !== have.length ||
        basicsOf(r).some((b) => !BASICS[b.id])
      );
    },
    (r) => r.id,
  ),
);
none(
  "T3 every basic says in plain words what to do with it, wherever it is used",
  ALL.flatMap((r) =>
    basicsOf(r)
      .filter((b) => !(b.on === "plate" ? BASICS[b.id].dress : BASICS[b.id].add))
      .map((b) => `${r.id} ${b.id} on ${b.on}`),
  ),
);
none(
  "T4 fat before the food in every pan and wok, seasoning or sauce in every cooked dish, a finish on every cold one",
  wrong(
    ALL,
    (r) =>
      r.wares.some(
        (w) =>
          (w === "pan" || w === "wok") &&
          !basicsOf(r).some(
            (b) => b.on === w && b.when === "first" && (b.id === "oil" || b.id === "butter"),
          ),
      ) ||
      (r.wares.length > 0 && // (2027-01-01: a chili's cumin, a curry paste and a curry block season their pots)
        !has(r, "salt", "soy", "fishsauce", "spice", "sugar", "pepper") &&
        !has(r, "cumin", "greencurry", "curryblock")) ||
      (r.wares.length === 0 && r.id !== "camp-coconut-prep" && !basicsOf(r).length),
    (r) => r.id,
  ),
);
none(
  "T5 nothing free at the stove is sold in the Market under the same name, and butter that is cut is not joined by free butter",
  [
    ...Object.values(BASICS)
      .map((b) => b.name)
      .filter((n) =>
        Object.values(INGREDIENTS).some((i) => i.name.toLowerCase() === n.toLowerCase()),
      ),
    ...kitchen
      .filter(
        (c) =>
          c.components.some((x) => x.ingredientId === "butter") && has(cookRecipe(c.id)!, "butter"),
      )
      .map((c) => c.id),
  ],
);
{
  const line = (id: string) =>
    dish(id)
      .steps.map((s) => (s.kind === "basic" ? s.id : s.food))
      .join(" ");
  const real: Record<string, string> = {
    // what the recipes have in common (sources in the audit)
    "steak-carrot-plate": "oil steak salt pepper carrot butter honey soy",
    "radish-cucumber-namasu": "radish cucumber ginger vinegar sugar salt sesame",
    "thai-chicken-basil": "oil onion garlic chilli chicken-strip fishsauce oyster basil",
    "mushroom-duxelles-prep": "butter onion garlic mushroom salt pepper thyme",
    "mango-chutney-base": "oil chilli spice sugar salt mango vinegar",
    "celery-apple-remoulade-prep": "celery apple lemon mayo mustard salt",
    "korean-steak-cabbage": "oil steak-strip cabbage sugar pepper soy sesameoil sesame",
    "salmon-persillade": "oil salmon garlic salt pepper butter parsley",
    "potato-onion-gratin-prep": "potato onion salt pepper cream parmesan",
    // (RULE CHANGE 2027-01-01: in the fryer the oil is already there, and fried food is salted on the plate)
    "finale-onion-rings-smash": "batter onion garlic salt pepper",
  };
  none(
    "T6 ten well-known dishes, step by step as their recipes go",
    Object.entries(real)
      .filter(([id, want]) => line(id) !== want)
      .map(([id]) => `${id}: ${line(id)}`),
  );
  none(
    "T7 cuisines keep to their own pantry: no soy sauce in Italian, French, Mediterranean, Latin or Indian dishes, no fish sauce but in Thai ones",
    wrong(
      ALL,
      (r) =>
        (/^camp-(italian|french|med|latin|indian)-/.test(r.id) &&
          has(r, "soy", "oyster", "sesameoil", "fishsauce")) ||
        (has(r, "fishsauce") && !/^camp-(thai-|tom-kha-gai$|massaman$)/.test(r.id)),
      (r) => r.id,
    ),
  );
}
{
  // a player who does what the guide says leaves nothing out
  none(
    "T8 following the guide uses every basic of every dish",
    wrong(
      ALL,
      (r) => {
        let s = startCooking(r);
        while (!s.done && s.now < 120_000) {
          const g = guideOf(r, s);
          s = run(r, g.action ? does(r, s, g.action) : s, 300);
        }
        return !s.done || r.steps.some((x, i) => x.kind === "basic" && !s.used.includes(i));
      },
      (r) => r.id,
    ),
  );
}

// M: chicken, steak and salmon are never whole at the stove after they were cut, nor in pieces before
const MEATS = ["chicken", "steak", "salmon"];
const meatDishes = kitchen.filter((c) =>
  c.components.some((x) => MEATS.includes(x.ingredientId as string)),
);
const atStove = (id: string) =>
  cookRecipe(id)!.steps.flatMap((s) => (s.kind === "basic" ? [] : [s.food as string]));
none(
  `M1 in each of the ${meatDishes.length} meat dishes, meat is whole at the stove only when it is cut afterwards, and in pieces only when it was cut before`,
  wrong(
    meatDishes,
    (c) => {
      const carved = carvedMeats(c.id);
      return MEATS.some((m) => {
        const cuts = c.components.filter((x) => x.ingredientId === m).map((x) => x.technique);
        if (!cuts.length) return false;
        const seen = atStove(c.id).filter((f) => plain(f) === m);
        const raw = cookMethodOf(c.id) === "cold" ? "sashimi" : null;
        const cubes = cuts.every((t) => t === "dice");
        const want = carved.includes(m)
          ? m
          : raw
            ? cubes
              ? "sashimi-cube"
              : raw
            : `${m}-${cubes ? "cube" : "strip"}`;
        return seen.join() !== want;
      });
    },
    (c) => c.id,
  ),
);
none(
  "M2 a stir-fry and a curry take meat in pieces; a grill takes it whole",
  wrong(
    meatDishes,
    (c) => {
      const m = cookMethodOf(c.id);
      const whole = carvedMeats(c.id).length > 0;
      return m === "wok" || m === "pot" || m === "cold" ? whole : m === "grill" ? !whole : false;
    },
    (c) => `${c.id} ${cookMethodOf(c.id)}`,
  ),
);
const key = (s: { ingredient: string; technique: string }) => `${s.ingredient}:${s.technique}`;
none(
  "M3 the cutting order: every step stays, a carved meat comes after everything else, each food's own steps stay together and in order",
  wrong(
    kitchen,
    (c) => {
      const before = preparationStepsForRecipe(c);
      const carved = carvedMeats(c.id);
      const after = carveSteps(c.id, before);
      const is = (s: { ingredient: string }) => carved.includes(s.ingredient);
      const first = after.findIndex(is);
      return (
        [...before].map(key).sort().join() !== [...after].map(key).sort().join() ||
        (first >= 0 && !after.slice(first).every(is)) ||
        before.filter(is).map(key).join() !== after.filter(is).map(key).join() ||
        before
          .filter((s) => !is(s))
          .map(key)
          .join() !==
          after
            .filter((s) => !is(s))
            .map(key)
            .join()
      );
    },
    (c) => c.id,
  ),
);
{
  // two plates of one dish: the second plate's food is a fresh piece, not the first one cut again
  const one = preparationStepsForRecipe(kitchen.find((c) => c.id === "camp-steak-slice-intro")!);
  const two = carveSteps("camp-steak-slice-intro", [...one, ...one]);
  check(
    "M4 two plates together: mushrooms, mushrooms, stove, steak, steak, each a fresh piece",
    two.map(key).join() === "mushroom:slice,mushroom:slice,steak:slice,steak:slice" &&
      !!two[1]!.chainBreak &&
      !!two[3]!.chainBreak,
    two,
  );
  const prep = fs.readFileSync("src/components/kc/game/Preparation.tsx", "utf8");
  const scene = fs.readFileSync("src/game/scenes/PreparationScene.ts", "utf8");
  // RULE CHANGE (developer 2026-12-27, "when prepare again is clicked only cut can be prepared again, cooking is not coming"): the replay cooks too
  check(
    "P1 Prepare Again forgets the cooking, so the oven and the stove come back",
    /function restartRun[\s\S]*?cookedRef\.current = null;\s*setCooked\(null\);[\s\S]*?bridge\.restartPreparation\(\)/.test(
      prep,
    ),
  );
  check(
    "M5 the game uses it: the cutting screen orders its steps so and marks the meat cooked; the board waits for the stove and paints it cooked",
    /carveSteps\(/.test(prep) &&
      /cooked: bakedWhole\(dishId\)\?\.as \?\? \(true as const\)/.test(prep) &&
      /bridge\.meatCooked\(/.test(prep) &&
      /waitForStove\(/.test(scene) &&
      /paintCookedOverlay\(/.test(scene),
  );
  const paint = fs.readFileSync("src/game/textures/cookedMeat.ts", "utf8");
  const rails = JSON.parse(fs.readFileSync("scripts/meat-outlines.json", "utf8")) as Record<
    string,
    { rails: number[][] }
  >;
  check(
    "M7 cooked chicken, steak and salmon are paintings on the board, in the board's own outline, laid only where the food is (bug document 2026-12-29, issue 7)",
    (["chicken", "steak", "salmon"] as const).every(
      (id) =>
        fs.existsSync(`public/board/cooked-${id}.webp`) &&
        BOARD_PHOTOS.includes(`cooked-${id}`) &&
        rails[id]?.rails.length === 121,
    ) && /globalCompositeOperation = "source-atop";[\s\S]*?drawImage\(im/.test(paint),
  );
  const breadToo = [...CAMPAIGN_RECIPES, ...BUSINESS_ONLY_RECIPES]
    .filter((r) => ovenStepFor(r.id) && carvedMeats(r.id).length > 0)
    .map((r) => r.id);
  check(
    "M6 no oven dish has meat that is cut after the stove (the stove in the middle would skip its baking)",
    breadToo.length === 0,
    breadToo,
  );
}

// P
{
  const f = COOK_FOODS.steak;
  check(
    "P1 raw, golden, over, burnt in turn",
    phaseOf("steak", 0) === "raw" &&
      phaseOf("steak", f.cookMs) === "golden" &&
      phaseOf("steak", f.cookMs + f.goldenMs) === "over" &&
      phaseOf("steak", f.cookMs + f.goldenMs + f.overMs) === "burnt",
  );
  const cold = startCooking(wok);
  check(
    "P2 food before oil: told so, nothing happens",
    /Oil first/.test(says(wok, cold, { kind: "step", step: 1 })),
  );
  const oiled = does(wok, cold, { kind: "step", step: 0 });
  check(
    "P3 food in a cold wok: told to wait",
    /heating/.test(says(wok, oiled, { kind: "step", step: 1 })),
  );
  const hot = run(wok, oiled, HOT_MS + 50);
  const garlic = does(wok, hot, { kind: "step", step: 1 });
  check("P4 a hot, oiled wok takes the garlic", garlic.hot.length === 1 && garlic.left[1] === 0);
  check(
    "P5 the sauce waits until everything is in",
    /last/.test(says(wok, garlic, { kind: "step", step: 6 })),
  );
  check(
    "P6 fresh things wait until the cooking is done",
    /last/.test(says(wok, garlic, { kind: "step", step: 7 })),
  );
  check(
    "P7 a half-filled wok cannot be tipped out",
    does(wok, run(wok, garlic, 4000), { kind: "plate" }).plate.length === 0,
  );
  check(
    "P8 the bell does nothing on an unfinished plate",
    !does(wok, garlic, { kind: "bell" }).done,
  );
}

// G
{
  let s = does(ribeye, startCooking(ribeye), { kind: "step", step: 0 });
  const id = s.hot[0]!.id;
  check("G1 a raw side is not flipped", does(ribeye, s, { kind: "item", id }).hot[0]!.side === 0);
  s = does(ribeye, run(ribeye, s, 4800), { kind: "item", id });
  check("G2 golden underneath: a swipe flips it", s.hot[0]!.side === 1);
  check(
    "G3 one cooked side is not enough",
    does(ribeye, s, { kind: "item", id }).plate.length === 0,
  );
  const off = does(ribeye, run(ribeye, s, 4800), { kind: "item", id });
  check(
    "G4 both sides golden: carried over, it is plated, at full quality",
    off.plate[0]?.quality === 1,
  );
  const burnt = run(ribeye, s, 20_000);
  const binned = does(ribeye, burnt, { kind: "item", id });
  check(
    "G5 burnt goes in the bin and the tray fills again",
    binned.hot.length === 0 &&
      binned.binned === 1 &&
      binned.left[0] === 3 &&
      binned.plate.length === 0,
  );
}

// W
{
  const oiled = run(
    carrots,
    does(carrots, startCooking(carrots), { kind: "step", step: 0 }),
    HOT_MS + 50,
  );
  const at = carrots.steps.findIndex((x) => x.kind === "food" && x.food === "carrot");
  const s = does(carrots, oiled, { kind: "step", step: at });
  const left = run(carrots, s, STICK_MS + 1000);
  const tossed = run(
    carrots,
    does(carrots, run(carrots, s, 3000), { kind: "toss", ware: "pan" }),
    STICK_MS + 1000 - 3000,
  );
  check(
    "W1 left alone it sticks once and browns faster",
    left.stuck === 1 && left.hot[0]!.heat[0] > tossed.hot[0]!.heat[0],
  );
  check("W2 tossed in time it does not stick", tossed.stuck === 0);
  // (2026-12-28: a glaze belongs in this pan too; it is not complete, and cannot be tipped out, without it)
  const bare = does(carrots, run(carrots, tossed, 1500), { kind: "plate" });
  const glazed = carrots.steps.reduce(
    (st, x, i) =>
      x.kind === "basic" && x.on === "pan" ? does(carrots, st, { kind: "step", step: i }) : st,
    run(carrots, tossed, 1500),
  );
  const done = does(carrots, glazed, { kind: "plate" });
  check(
    "W3 golden and complete: tipped onto the plate, it is out",
    bare.plate.length === 0 && done.plate.length === 1 && done.hot.length === 0,
  );
  const ash = run(carrots, s, 30_000);
  const cleared = does(carrots, ash, { kind: "toss", ware: "pan" });
  check(
    "W4 burnt in the pan: a shake clears it and the tray fills",
    cleared.hot.length === 0 && cleared.left[at] === 1,
  );
}

// K
{
  const boil = dish("halved-potato-bowl");
  let s = startCooking(boil);
  check(
    "K1 an empty pot does not boil: water first",
    /water first/i.test(says(boil, run(boil, s, 9000), { kind: "step", step: 2 })) &&
      run(boil, s, 9000).warm["pot"] === 0,
  );
  s = run(boil, does(boil, s, { kind: "step", step: 0 }), HOT_MS + 50);
  s = does(boil, s, { kind: "step", step: 1 });
  check("K2 the salt goes into the water before the food", s.used.length === 2);
  s = does(boil, does(boil, s, { kind: "step", step: 2 }), { kind: "step", step: 3 });
  const tender = run(boil, s, 7500);
  check("K3 boiling food never sticks", tender.stuck === 0);
  check(
    "K4 tender: tipping it drains it",
    does(boil, tender, { kind: "plate" }).plate.length === 2,
  );
  const curry = dish("cauliflower-curry");
  const at = (id: string) =>
    curry.steps.findIndex((x) => (x.kind === "basic" ? x.id : x.food) === id);
  check(
    "K5 a curry goes base, spice, the main thing, stock",
    at("onion") < at("spice") && at("spice") < at("cauliflower") && at("cauliflower") < at("stock"),
  );
  let c = run(
    curry,
    does(curry, startCooking(curry), { kind: "step", step: at("oil") }),
    HOT_MS + 50,
  );
  c = does(curry, c, { kind: "step", step: at("onion") });
  check(
    "K6 the stock waits for the rest",
    /stock goes in when/i.test(says(curry, c, { kind: "step", step: at("stock") })),
  );
  const toast = dish("mushroom-bruschetta");
  check(
    "K7 the toast goes on the plate before anything else",
    guideOf(toast, startCooking(toast)).text === "Lay the toast on the plate",
  );
  // K9-K11: bug document 2026-12-29, issue 3 ("the bread is not toasted ... but it says toasted bread, and the final dish is in baguette shape")
  const breads = ALL.flatMap((r) =>
    r.steps.flatMap((s) => (s.kind === "fresh" && s.base ? [{ r, s }] : [])),
  );
  check(
    "K9 every bread dish lays its slices first, cut from the bread it was made with, one shape from the board to the plate",
    breads.length === 11 &&
      breads.every(({ r, s }) =>
        ovenStepFor(r.id)
          ? s.look === `slice-${ovenBreadOf(r.id)}` &&
            (plainBread(ovenBreadOf(r.id)) === "baguette") === (s.food === "baguette")
          : s.look === "slice-fresh" && s.food === "baguette",
      ),
  );
  check(
    "K10 it is called toast only when the player has toasted it",
    breads.every(({ r, s }) =>
      ovenStepFor(r.id)
        ? /^(Toast|Garlic bread|Cheddar toast)$/.test(s.name ?? "")
        : s.name === "Bread" &&
          /^Lay the bread on the plate/.test(guideOf(r, startCooking(r)).text),
    ),
  );
  check(
    "K11 one to four slices, as many as the dish's painting has; the board, the oven and the Market show the same loaf",
    breads.every(({ r }) => sliceCount(r.id) >= 1 && sliceCount(r.id) <= 4) &&
      ["board/bread", "board/baguette", "business/ingredients/bread"].every((f) =>
        fs.existsSync(`public/${f}.webp`),
      ) &&
      /drawBoardPhoto\(ctx, "bread"/.test(
        fs.readFileSync("src/game/textures/breadTexture.ts", "utf8"),
      ),
  );
  const salad = dish("garden-tomato-cucumber");
  let p = startCooking(salad);
  check(
    "K8 a cold dish is dressed last",
    /last/.test(says(salad, p, { kind: "step", step: salad.steps.length - 1 })) &&
      !does(salad, p, { kind: "bell" }).done,
  );
  // (RULE CHANGE, developer 2026-12-30: a tray of cut pieces takes three goes)
  for (let i = 0; i < 13 && !p.done; i++) p = does(salad, p, guideOf(salad, p).action!);
  check(
    "K9 arranged, dressed, served, with no cooking stars to show",
    p.done && !resultOf(p).cooked,
  );
  // the guide never sends a food in before the one that needs longer
  none(
    "K10 the guide keeps the recipe's order",
    wrong(
      COOKED,
      (r) => {
        let st = startCooking(r);
        const seen: number[] = [];
        while (!st.done && st.now < 120_000) {
          const g = guideOf(r, st);
          if (g.action?.kind === "step" && r.steps[g.action.step]!.kind === "food")
            seen.push(g.action.step);
          st = run(r, g.action ? does(r, st, g.action) : st, 100);
        }
        return ["pan", "wok", "pot", "oven"].some((w) => {
          const mine = seen.filter((i) => (r.steps[i] as { on: string }).on === w);
          return mine.some((v, i) => i > 0 && v < mine[i - 1]!);
        });
      },
      (r) => r.id,
    ),
  );
}

// C: raw food cools the pan
{
  const garlicAt = (withStrips: boolean) => {
    let s = run(wok, does(wok, startCooking(wok), { kind: "step", step: 0 }), HOT_MS + 50);
    s = run(wok, does(wok, s, { kind: "step", step: 1 }), COOK_FOODS.garlic.cookMs + 100);
    s = does(wok, s, { kind: "step", step: 2 });
    if (withStrips) s = does(wok, s, { kind: "step", step: 3 });
    const from = s.hot[0]!.heat[0];
    return run(wok, run(wok, s, 1000), withStrips ? 1000 : 0).hot[0]!.heat[0] - from;
  };
  check(
    "C1 golden garlic browns at half speed while raw food is in the wok",
    garlicAt(true) === 1000,
    garlicAt(true),
  );
}

// H: people follow the guide, late, unevenly, and sometimes look away
const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const PEOPLE = {
  newcomer: { react: 1500, spread: 900, away: 0.1, awayMs: 2600 },
  average: { react: 850, spread: 500, away: 0.05, awayMs: 1800 },
  skilled: { react: 450, spread: 250, away: 0.01, awayMs: 1000 },
};
type Who = keyof typeof PEOPLE;
function play(r: CookRecipe, who: Who, seed: number) {
  const p = PEOPLE[who];
  const rand = rng(seed);
  let s = startCooking(r);
  let wait = p.react;
  while (!s.done && s.now < 180_000) {
    const g = guideOf(r, s);
    if (g.action) {
      wait -= 50;
      if (wait <= 0) {
        s = does(r, s, g.action);
        wait = p.react + (rand() - 0.5) * 2 * p.spread + (rand() < p.away ? p.awayMs : 0);
      }
    } else wait = Math.max(wait, p.react * 0.5);
    s = tick(r, s, 50).state;
  }
  return { done: s.done, ...resultOf(s) };
}
const ROUNDS = 40;
// Three stars, over all the dishes of one way of cooking (the boiled ones and the topped toast come first in the game and are meant to be easy)
const EASY: ReadonlySet<CookMethod> = new Set(["boil", "toast", "fry", "oven"]);
const BAND: Record<Who, [number, number]> = {
  newcomer: [0.35, 0.9],
  average: [0.75, 0.99],
  skilled: [0.93, 1],
};
const methods = new Map<CookMethod, CookRecipe[]>();
for (const r of COOKED) {
  const m = cookMethodOf(r.id);
  methods.set(m, [...(methods.get(m) ?? []), r]);
}
for (const [method, list] of methods)
  for (const who of Object.keys(PEOPLE) as Who[]) {
    const each = list.map((r) => {
      const all = Array.from({ length: ROUNDS }, (_, i) => play(r, who, i * 7919 + 13));
      return {
        id: r.id,
        done: all.every((x) => x.done),
        three: all.filter((x) => x.stars === 3).length / ROUNDS,
        secs: all.reduce((n, x) => n + x.ms, 0) / ROUNDS / 1000,
      };
    });
    none(
      `H1 ${method}, ${who}: every one of ${list.length} dishes is always finished, in 6 to 40 s`,
      wrong(
        each,
        (x) => !x.done || x.secs < 5.5 || x.secs > 40,
        (x) => `${x.id} ${x.secs.toFixed(0)}s`,
      ),
    );
    const mean = each.reduce((n, x) => n + x.three, 0) / each.length;
    const secs = each.reduce((n, x) => n + x.secs, 0) / each.length;
    const [lo, hi] = BAND[who];
    check(
      `H2 ${method}, ${who}: three stars ${(mean * 100).toFixed(0)}%, ${secs.toFixed(0)} s a dish`,
      mean >= lo && (EASY.has(method) || mean <= hi),
    );
    // no single dish is a wall, or a trick
    none(
      `H3 ${method}, ${who}: no dish far harder than the rest`,
      wrong(
        each,
        (x) => x.three < lo * 0.5,
        (x) => `${x.id} ${(x.three * 100).toFixed(0)}%`,
      ),
    );
  }

// Y: the recipe as numbered steps (developer 2026-12-28: the strip "Step 3 of 9" and the recipe card, game/cooking/cookSteps.ts)
{
  const ALL = PANTRY_IDS.map((id) => cookRecipe(id)!);
  none(
    "Y1 every dish has its steps: each thing on the counter once, one for each pan that cooks food, the bell last",
    wrong(
      ALL,
      (r) => {
        const plan = recipeSteps(r);
        const adds = plan.flatMap((p) => (p.kind === "add" ? [p.step] : []));
        const pans = plan.flatMap((p) => (p.kind === "cook" ? [p.ware] : []));
        const cooks = r.wares.filter((w) => r.steps.some((s) => s.kind === "food" && s.on === w));
        return (
          adds.length !== r.steps.length ||
          new Set(adds).size !== adds.length ||
          [...pans].sort().join() !== [...cooks].sort().join() ||
          plan.at(-1)!.kind !== "serve" ||
          plan.filter((p) => p.kind === "serve").length !== 1
        );
      },
      (r) => r.id,
    ),
  );
  none(
    "Y2 no more than 12 steps, and every line is short words that fit the strip",
    wrong(
      ALL,
      (r) =>
        recipeSteps(r).length > 12 ||
        recipeSteps(r).some(
          (p) => !p.text.trim() || p.text.length > 36 || /…|undefined/.test(p.text),
        ),
      (r) => `${r.id} ${recipeSteps(r).length}`,
    ),
  );
  none(
    "Y3 following the guide the count starts at 1, never goes back, misses no step and ends on the last",
    wrong(
      ALL,
      (r) => {
        const plan = recipeSteps(r);
        const seen: number[] = [];
        let s = startCooking(r);
        while (!s.done && s.now < 180_000) {
          const g = guideOf(r, s);
          seen.push(stepNow(r, s, g));
          s = run(r, g.action ? does(r, s, g.action) : s, 100);
        }
        return (
          seen[0] !== 0 ||
          seen.some((n, i) => i > 0 && (n < seen[i - 1]! || n > seen[i - 1]! + 1)) ||
          seen.at(-1) !== plan.length - 1 ||
          !plan.every((p) => stepDone(r, s, p))
        );
      },
      (r) => r.id,
    ),
  );
}

// D (2026-12-24: on a landscape phone the pot's dials slid up behind the card)
const WINDOWS: readonly (readonly [number, number])[] = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [667, 375],
  [844, 390],
  [1280, 720],
  [1920, 1080],
];
const hidden: string[] = [];
for (const r of COOKED)
  for (const [w, h] of WINDOWS) {
    const lay = stoveLayout(w, h, w > h, r);
    for (const [ware, box] of Object.entries(lay.wares)) {
      if (ware === "grill") continue; // (its dials lie on the meat)
      const top = box.art.y - dialSize(box.art.w) * 2.27;
      if (top < lay.guide.y + lay.guide.h || box.art.w < 84)
        hidden.push(`${r.id} ${ware} ${w}x${h}: ${Math.round(top)}, ${Math.round(box.art.w)} wide`);
    }
  }
check(
  "D1 every pan's dials are under the instruction card on every window, and the pan is still easy to take hold of",
  hidden.length === 0,
  [hidden.length, ...hidden.slice(0, 5)],
);

const COOK_TRIES = new Set(
  [
    "steak-slice-intro",
    "steak-carrot-plate",
    "steak-pepper-stirfry",
    "potato-onion-gratin-prep",
  ].map((x) => `camp-${x}`),
);
// N: the six kitchens. RULE CHANGE (developer 2026-12-26: "should match the kitchen and restaurant current assets according to the six kitchens", "not too much cartoonish"): each is one
// painted room, upright and wide, with its own cookware; the drawn parts of 2026-12-24 (wall, top, front, knob, ring, counter, mat) are gone. The knobs are painted on the hob.
const PAINTED = "wide tall bare-wide bare-tall solo burner grill pot pan wok tray bell cloth".split(
  " ",
);
none(
  "N1 each of the six kitchens is painted for both ways of holding the screen, with its own cookware, and nothing of the drawn ones is left",
  [
    ...[1, 2, 3, 4, 5, 6].flatMap((k) =>
      PAINTED.map((p) => `k${k}-${p}`).filter((f) => !fs.existsSync(`public/cook/${f}.webp`)),
    ),
    ...fs
      .readdirSync("public/cook")
      .filter((f) => /^k\d-/.test(f) && !PAINTED.includes(f.replace(/^k\d-|\.webp$/g, ""))),
  ],
);
const upgrades = fs.readFileSync("src/game/kitchen/kitchenUpgradeDefinitions.ts", "utf8");
check(
  "N2 a kitchen for every restaurant upgrade, and no more",
  JSON.stringify([...upgrades.matchAll(/asset: "skin-(\d+)"/g)].map((m) => Number(m[1]))) ===
    "[1,2,3,4,5,6]",
);
const crowded: string[] = [];
for (const r of COOKED)
  for (const k of [1, 6])
    for (const [w, h] of WINDOWS) {
      const { line, wares } = stoveLayout(w, h, w > h, r, k);
      const pans = Object.values(wares).map((b) => b.art);
      const id = `${r.id} kitchen ${k} ${w}x${h}`;
      if (line.spare.length > ringsASide(k) * 2) crowded.push(`${id}: ${line.spare.length} rings`);
      if (line.spare.some((s) => s.x < 0 || s.x + s.w > w))
        crowded.push(`${id}: a ring is cut off`);
      if (line.spare.some((s) => pans.some((p) => s.x < p.x + p.w && s.x + s.w > p.x)))
        crowded.push(`${id}: a ring is under a pan`);
      const { scale, left, back, edge, counter } = line;
      const pic = STATION[w > h ? "wide" : "tall"];
      if (left > 0.01 || left + pic.w * scale < w - 0.01) crowded.push(`${id}: bare sides`);
      if (pic.lines[0] * pic.h * scale < back - 0.01) crowded.push(`${id}: bare above the wall`);
      if (!(back > 0 && back < edge && edge < counter && counter < line.front && line.front < h))
        crowded.push(`${id}: the lines are not in order`);
      const from = left + pic.hob[0] * pic.w * scale - 1;
      const to = left + pic.hob[1] * pic.w * scale + 1;
      if (line.spare.some((s) => s.x < from || s.x + s.w > to || s.y < back || s.y + s.h > edge))
        crowded.push(`${id}: a burner is not on the hob`);
      // (a pan's handle may reach over; its foot may not)
      if (
        w > h &&
        !onTable(r) &&
        Object.values(wares).some(
          (b) => b.mouth.cx - b.mouth.rx < from || b.mouth.cx + b.mouth.rx > to,
        )
      )
        crowded.push(`${id}: a pan stands beside the hob`);
    }
// N4 (developer 2026-12-28, "the stove is not properly sitting on the table"): what stands on something stands ON it
const loose: string[] = [];
for (const r of ALL.filter((x) => COOK_TRIES.has(x.id) || x.steps.length >= 8 || onTable(x)))
  for (const k of [1, 6])
    for (const [w, h] of WINDOWS) {
      const { line, wares, mat, plate, bell, trays, finish, table, solo } = stoveLayout(
        w,
        h,
        w > h,
        r,
        k,
      );
      const id = `${r.id} kitchen ${k} ${w}x${h}`;
      for (const [name, b] of Object.entries(wares)) {
        // (RULE CHANGE, developer 2026-12-31, "the pan handle should be on the chefs palms": the handle comes down in front of the hob, so the foot is not the picture's end any more)
        const { foot } = b;
        const low = b.art.y + b.art.h;
        if (foot > low + 0.01 || foot < b.mouth.cy + b.mouth.ry)
          loose.push(`${id}: the ${name}'s foot is not under its opening`);
        if (name === "pan" || name === "wok") {
          if (b.grip.y < b.mouth.cy + b.mouth.ry * 1.2 || b.grip.x < b.mouth.cx + b.mouth.rx * 0.9)
            loose.push(`${id}: the ${name}'s handle does not point at the chef`);
          // (it may reach over the bare worktop, never over the plate, the bell or a tray)
          for (const [what, x] of [
            ["plate", plate],
            ["bell", bell],
            ...trays.map((t) => ["tray", t]),
          ] as [string, Box][])
            if (
              b.grip.x > x.x &&
              b.art.x < x.x + x.w &&
              low > x.y + x.h * 0.12 &&
              b.art.x + b.art.w * 0.75 < x.x + x.w &&
              b.art.x + b.art.w > x.x
            )
              loose.push(`${id}: the ${name}'s handle lies on the ${what}`);
        }
        // (a pan beside the grill stands on its own small hob, everything else on the kitchen's)
        const back = solo ? solo.y + solo.h * SOLO.far : line.back;
        const edge = solo ? solo.y + solo.h * SOLO.near : line.edge;
        if (b.art.x < -1 || b.art.x + b.art.w > w + 1) loose.push(`${id}: the ${name} is cut off`);
        if (TABLE_WARES.includes(name)) {
          if (foot <= line.edge || foot > line.counter)
            loose.push(`${id}: the ${name} does not stand on the worktop`);
          if (solo && b.art.x + b.art.w > solo.x) loose.push(`${id}: the ${name} touches the hob`);
          continue;
        }
        if (foot > edge || foot < back) loose.push(`${id}: the ${name} is not on the hob`);
        if (!b.ring) continue;
        if (foot < b.ring.y + b.ring.h * 0.4 || foot > b.ring.y + b.ring.h)
          loose.push(`${id}: the ${name} is not on its burner`);
        if (b.ring.y < back - 1 || b.ring.y + b.ring.h > edge)
          loose.push(`${id}: the burner under the ${name} is not on the hob`);
      }
      const pan = Object.values(wares);
      if (pan.length === 1) {
        const mid = pan[0]!.art.x + pan[0]!.art.w / 2;
        const onLeft = line.spare.filter((s) => s.x < mid).length;
        if (onLeft * 2 !== line.spare.length) loose.push(`${id}: spare burners on one side only`);
      }
      if (table !== r.wares.some((x) => TABLE_WARES.includes(x)) || (table && line.spare.length))
        loose.push(`${id}: a hob under the grill`);
      if (!!solo !== (table && r.wares.includes("pan"))) loose.push(`${id}: the small hob`);
      if (w > h) {
        if (mat.y < line.counter - 1 || mat.y + mat.h > h || mat.x + mat.w > w)
          loose.push(`${id}: the plate's cloth is cut off or lies on the hob`);
        if (bell.x + bell.w > mat.x) loose.push(`${id}: the bell is on the cloth`);
      }
      if (plate.x < 0 || plate.x + plate.w > w) loose.push(`${id}: the plate is cut off`);
      // (developer 2026-12-30, "looks like wooden floor and everything is kept on the floor": the worktop has a front edge with the cabinets under it)
      const lip = h - line.front;
      if (lip < 16) loose.push(`${id}: only ${Math.round(lip)} px of the worktop's edge shows`);
      const standing = { plate, mat, bell, finish, ...Object.fromEntries(trays.entries()) };
      for (const [name, b] of Object.entries(standing))
        if (b.y + b.h > line.front) loose.push(`${id}: ${name} hangs over the worktop's edge`);
    }
const drawing = fs.readFileSync("src/components/kc/cooking/stoveDraw.ts", "utf8");
none(
  "N6 the grill stands on the worktop in a room without a stove (developer 2026-12-28), every other dish keeps the kitchen's stove",
  wrong(
    ALL,
    (r) =>
      [true, false].some((wide) => {
        const shape = wide ? "wide" : "tall";
        const grilled = r.wares.some((x) => TABLE_WARES.includes(x));
        return roomOf(r, wide) !== (grilled ? `bare-${shape}` : shape);
      }) || !/kitchenUrl\(kitchen, roomOf\(recipe, wide\)\)/.test(drawing),
    (r) => r.id,
  ),
);
check(
  "N4 pans stand on their burners, burners on the hob, plate and bell whole on the worktop",
  loose.length === 0,
  [loose.length, ...loose.slice(0, 8)],
);
{
  const script = fs.readFileSync("scripts/make-cook-kitchens.py", "utf8");
  check(
    "N5 every wide room is painted with the hob standing on one worktop (no cupboard doors in front of it), that ends in a front edge, and picture and layout share their lines",
    /pics\["wide"\], bare\["wide"\], small = on_the_table\(/.test(script) &&
      /x\[front:\] = under_the_top\(/.test(script) &&
      /a\[front:\] = under_the_top\(/.test(script) &&
      script.includes(`"wide": (${STATION.wide.lines.join(", ")})`) &&
      script.includes(`"tall": (${STATION.tall.lines.join(", ")})`),
  );
}
check(
  "N3 the painted room fills every window; at most two spare burners a side, whole, on the hob, clear of the pans",
  crowded.length === 0,
  [crowded.length, ...crowded.slice(0, 6)],
);

// F: the finished dish, and food as it was cut (developer 2026-12-26: "the made dish also should match the served food assets")
none(
  "F1 every dish that is ready at the stove turns into the very painting the guest is served",
  wrong(
    ALL.filter((r) => !r.carve && DISH_ART_IDS.has(r.id)),
    (r) => !fs.existsSync(`public/cook/dish/${r.id}.webp`),
    (r) => r.id,
  ),
);
const lookOf = (id: string, food: string) => {
  const s = dish(id).steps.find((x) => x.kind !== "basic" && x.food === food);
  return s && s.kind !== "basic" ? pictureOf(s) : "";
};
const CUT_NAMES: Record<string, [RegExp, readonly string[]]> = {
  garlic: [/minced$/, ["rockMince", "chop"]],
  ginger: [/minced$/, ["rockMince"]],
  onion: [/chopped$/, ["chop", "dice"]],
  tomato: [/diced$/, ["dice"]],
  pepper: [/diced$/, ["dice"]],
  carrot: [/sticks$/, ["julienne"]],
  cabbage: [/shredded$/, ["slice"]],
  cucumber: [/sticks$/, ["julienne"]],
  radish: [/sticks$/, ["julienne"]],
};
none(
  "F2 food in the pan and on the plate has the shape the player cut it into",
  kitchen.flatMap((c) =>
    Object.entries(CUT_NAMES)
      .filter(([food]) => c.components.some((x) => x.ingredientId === food))
      .filter(([food, [shape, cuts]]) => {
        const mine = c.components
          .filter((x) => x.ingredientId === food && x.technique !== "peel")
          .map((x) => x.technique as string);
        // (a dish that cuts one food in two ways shows one of them)
        if (new Set(mine).size !== 1) return false;
        return (
          cuts.includes(mine[0]!) !==
          shape.test(lookOf(c.id.slice(5), food).replace(/-battered$/, ""))
        );
      })
      .map(([food]) => `${c.id} ${food}`),
  ),
);
check(
  "F2b onion fried in batter lies plain in its tray, is coated by the batter, and only then",
  ALL.every((r) => {
    const dip = r.steps.some((s) => s.kind === "basic" && s.id === "batter");
    return r.steps.every(
      (s) =>
        s.kind === "basic" ||
        s.food !== "onion" ||
        (/-battered$/.test(pictureOf(s)) === dip &&
          (!dip ||
            (trayPictureOf(s, false) === pictureOf(s).replace(/-battered$/, "") &&
              trayPictureOf(s, true) === pictureOf(s)))),
    );
  }) &&
    // (the three old ones, and since 2027-01-01 the zucchini sticks and slices, the fish, the bhaji, the bunuelos and the tempura)
    ALL.filter((r) => r.steps.some((s) => s.kind === "basic" && s.id === "batter")).length === 9,
);
check(
  "F3 smashed garlic is smashed, sliced meat is in strips, diced tomato is in cubes",
  lookOf("steak-pepper-stirfry", "steak-strip") === "steak-strip" &&
    ALL.some((r) => r.steps.some((x) => x.kind === "food" && x.look === "garlic-smashed")),
);
{
  const script = fs.readFileSync("scripts/make-cook-food-art.py", "utf8");
  const draw = fs.readFileSync("src/components/kc/cooking/stoveDraw.ts", "utf8");
  const px: Record<string, number> = { S: 80, M: 112, B: 150 };
  const cell = new Map(
    [
      ...script.matchAll(
        /"([a-z-]+)": (?:\{\*\*)?(?:f|raw)\("[\w-]+", \d+(?:, \d+)?(?:, ([SMB]))?/g,
      ),
    ].map((m) => [m[1]!, px[m[2] ?? "M"]!]),
  );
  // (one food cut two ways: three pieces of each, in the usual cell)
  for (const m of script.matchAll(/"([a-z-]+-two)": \("/g)) cell.set(m[1]!, px["M"]!);
  // (the foods of 2027-01-01 are cut out by their own script: "name": (sheet, column, size, ...))
  const later = fs.readFileSync("scripts/make-new-dishes-art.py", "utf8");
  for (const m of later.matchAll(/"([a-z-]+)": \(f\d, \d, ([SMB]), /g)) cell.set(m[1]!, px[m[2]!]!);
  // (two are the same fried pieces in their sauce: "name": (made from, colour ...))
  for (const n of ["chicken-cube-glazed", "chicken-cube-sweetsour"])
    if (later.includes(`"${n}"`)) cell.set(n, px["M"]!);
  // (only the colour of the whole breaded cutlet is taken from it: make-new-dishes-extra.py)
  cell.delete("chicken-crumbed");
  const drawn = [...draw.matchAll(/^ {2}"?([a-z-]+)"?: \[(\d+), \d+, [\d.]+\],/gm)].map((m) => [
    m[1]!,
    Number(m[2]),
  ]) as [string, number][];
  check(
    "F4 the game cuts every food's picture into the cells the script painted, and no food is flattened into a cartoon",
    cell.size > 70 &&
      drawn.length === cell.size &&
      drawn.every(([f, c]) => cell.get(f) === c) &&
      !/toon\(/.test(script + fs.readFileSync("scripts/cook_art.py", "utf8")),
    [cell.size, drawn.length, drawn.filter(([f, c]) => cell.get(f) !== c).slice(0, 5)],
  );
}

// L
{
  const rows = ALL.flatMap((r) =>
    [
      [390, 844],
      [844, 390],
      [1520, 760],
      [320, 568],
    ].flatMap(([w, h]) =>
      Object.entries(stoveLayout(w!, h!, w! / h! >= 1.3, r).wares)
        .filter(([ware]) => ware === "pot" || ware === "pan" || ware === "wok")
        .map(([ware, box]) => ({ id: `${r.id} ${ware} ${w}x${h}`, ware, ...box! })),
    ),
  );
  none(
    "L1 a pot's liquid is as wide as the pot, its far edge is seen inside and its near edge is behind the front rim, at every level (it floated in the middle)",
    wrong(
      rows.filter((x) => x.ware === "pot"),
      ({ mouth }) =>
        [0.25, 0.5, 1].some((level) => {
          const o = surfaceOf(mouth, level);
          return (
            o.rx < mouth.rx * 0.94 ||
            o.cy - o.ry <= mouth.cy - mouth.ry ||
            o.cy - o.ry >= mouth.cy + mouth.ry * 0.6 ||
            o.cy + o.ry <= mouth.cy + mouth.ry
          );
        }),
      (x) => x.id,
    ),
  );
  none(
    // RULE CHANGE (developer 2026-12-29: the oil "is not in the depth of the pot as well as the pan ... just floating around"): the bottom of a pan seen at a slant lies in the front half
    // of the opening, and the front rim hides its near edge; food stands on that bottom, between its far edge and the rim
    "L2 oil and sauce lie in the depth of the pan: low in the opening, their near edge behind the front rim, wider than the food's heap and never wider than the pan; food floats inside the pot",
    wrong(
      rows,
      ({ ware, mouth, floor, bed }) => {
        const up = afloat(mouth, 1);
        return (
          floor.rx * 1.04 > mouth.rx ||
          floor.rx < bed.rx ||
          floor.cy - floor.ry < mouth.cy - mouth.ry * 0.4 ||
          floor.cy + floor.ry < mouth.cy + mouth.ry * 1.1 ||
          bed.cy < floor.cy - floor.ry ||
          bed.cy + bed.ry > mouth.cy + mouth.ry ||
          (ware === "pot" && (up.rx > mouth.rx * 0.8 || up.cy + up.ry > mouth.cy + mouth.ry))
        );
      },
      (x) => x.id,
    ),
  );
  const draw = fs.readFileSync("src/components/kc/cooking/stoveDraw.ts", "utf8");
  const pours = new Set(
    [...draw.matchAll(/^ {2}(\w+): \{\s*pour:/gm)].map((m) => m[1]!).filter((x) => x !== "batter"),
  );
  none(
    "L3 whatever is poured into a pan, a wok or the oven's tray is drawn as a film of its own colour (cream lay on the food like a fried egg)",
    [
      ...new Set(
        ALL.flatMap((r) =>
          r.steps.flatMap((s) =>
            s.kind === "basic" &&
            (s.on === "pan" || s.on === "wok" || s.on === "oven") &&
            pours.has(s.id) &&
            !filmOf([{ id: s.id, at: 0 }], 9000)
              ? [s.id]
              : [],
          ),
        ),
      ),
    ],
  );
  check(
    "L4 oil runs out over the pan as it is poured, butter melts first, and a dash of sauce only tints a pan of coconut milk",
    pours.size > 12 &&
      filmOf([{ id: "oil", at: 0 }], 100) === null &&
      filmOf([{ id: "oil", at: 0 }], 400)!.size < filmOf([{ id: "oil", at: 0 }], 3000)!.size &&
      filmOf([{ id: "butter", at: 0 }], 800) === null &&
      filmOf(
        [
          { id: "coconutmilk", at: 0 },
          { id: "fishsauce", at: 2000 },
        ],
        9000,
      )!.c[2] > 180,
  );
  check(
    // RULE CHANGE (bug document 2026-12-29, issue 4 "the oil is not proper inside the pot"): the light on clear oil is its own painting (cold, hot, butter's foam); a spoon of oil in a
    // pan is never the picture of a pot of boiling frying oil again
    "L5 oil in a pan, frying oil and water have paintings of their own, cold and hot, and the pan's oil is never the frying oil",
    ["film-oil", "film-oil-hot", "film-butter", "soup-oil", "soup-oil-hot", "soup-water"].every(
      (f) =>
        (fs.existsSync(`public/cook/${f}.webp`) &&
          draw.includes(`"${f.replace("soup-water", "water")}"`)) ||
        f === "soup-oil",
    ) &&
      !/film[\s\S]{0,60}soup-oil/.test(draw) &&
      /heat: warm/.test(draw),
  );
  const flat = fs.readFileSync("src/components/kc/cooking/stoveLiquid.ts", "utf8");
  check(
    // RULE CHANGE (developer 2026-12-29: "olive oil needs to be proper and in depth of the pot, not just floating around"): the layer that faded out to nothing had no body and no edge; oil is
    // a pool of clear gold with the thin bright edge of a liquid, and the painted light only plays on it
    "L6 oil is a pool: it has its own bright edge, the painted light on it stays faint, and the pan shows through it",
    /the thin bright edge where it meets the metal/.test(flat) &&
      /\[cold, 0\.2 \* \(1 - warm\)\]/.test(flat) &&
      filmOf([{ id: "oil", at: 0 }], 9000)!.solid < 0.5,
  );
}

// S
const walkedAway = COOKED.map((r) => {
  let s = startCooking(r);
  for (let i = 0; i < 7; i++) {
    const g = guideOf(r, s);
    if (g.action) s = does(r, s, g.action);
    s = run(r, s, 700);
  }
  s = run(r, s, 60_000);
  let n = 0;
  while (!s.done && n++ < 4000) {
    const g = guideOf(r, s);
    if (g.action) s = does(r, s, g.action);
    s = run(r, s, 100);
  }
  return { id: r.id, ok: s.done && s.binned > 0 && plateComplete(r, s) };
});
none(
  "S1 left for a minute in the middle, everything burnt: every dish still finishes, nothing raw, nothing left over",
  wrong(
    walkedAway,
    (x) => !x.ok,
    (x) => x.id,
  ),
);
check(
  "S3 cooked through needs both sides of a steak",
  !cookedThrough({ id: 1, step: 0, food: "steak", on: "grill", spot: 0, heat: [9000, 0], side: 0 }),
);
const src = ["cookLine", "cookRecipes"]
  .map((f) => fs.readFileSync(`src/game/cooking/${f}.ts`, "utf8"))
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
check(
  "S4 the rules import no wallet, save, ledger or stock and never call Math.random",
  !/Math\.random|SaveManager|wallet|Ledger|inventory/i.test(src),
);

// N (developer 2026-12-29, bug list 2, 6: "the carrot is cut in chop but the final dish is not chopped"): every cut of every food has a picture of its own, and the finished dish shows it
{
  const OWN = /^(steak|chicken|salmon|sashimi|bread|baguette)/; // (meat and bread are cut and shown by their own rules: K, M)
  const used = ALL.flatMap((r) =>
    r.steps.flatMap((s) => (s.kind === "basic" || OWN.test(s.food) ? [] : [{ id: r.id, s }])),
  );
  const cutsOf = new Map<string, Set<string>>();
  const missing: string[] = [];
  const other: string[] = [];
  for (const { id, s } of used) {
    if (s.kind === "basic" || NEVER_CUT.has(s.food)) continue;
    const cut = lastCuts(id, s.food);
    const look = CUT_LOOKS[s.food]?.[cut];
    if (!look) missing.push(`${id}: ${s.food} ${cut}`);
    else {
      const shown = s.look ?? s.food;
      // (three salads are made with red onion, as their paintings show: the same rings, pink)
      if (
        ![
          look,
          `${look}-raw`,
          // (fried in batter)
          `${look}-battered`,
          ...(look === "onion" ? ["onion-pink"] : []),
        ].includes(shown)
      )
        other.push(`${id}: ${shown}, not ${look}`);
      (cutsOf.get(s.food) ?? cutsOf.set(s.food, new Set()).get(s.food)!).add(cut);
    }
  }
  check(
    "N1 every cut of every food in every dish has its picture (CUT_LOOKS)",
    !missing.length,
    missing,
  );
  check("N2 the stove shows that picture", !other.length, other);
  // two cuts may share a picture only where the pieces are the same: chopped and diced onion, chopped and minced garlic, asparagus in short pieces, potato in cubes
  const SAME = new Set([
    "onion chop dice",
    "garlic chop rockMince",
    "asparagus chop slice",
    "potato chop dice dice+chop",
  ]);
  const shared = [...cutsOf].flatMap(([food, cuts]) => {
    const by = new Map<string, string[]>();
    for (const c of [...cuts].sort())
      by.set(CUT_LOOKS[food]![c]!, [...(by.get(CUT_LOOKS[food]![c]!) ?? []), c]);
    return [...by.values()].filter((c) => c.length > 1).map((c) => `${food} ${c.join(" ")}`);
  });
  check(
    "N3 two different cuts of a food never look the same",
    shared.every((x) => SAME.has(x)),
    shared,
  );
  const files = Object.values(CUT_LOOKS).flatMap((c) => Object.values(c));
  const noFile = files
    .flatMap((f) => [f, `tray-${f}`])
    .filter((f) => !fs.existsSync(`public/cook/${f}.webp`));
  check("N4 every one of these pictures is there, loose and in its tray", !noFile.length, noFile);
  // every one of the 222 dishes was compared with its painting by eye (docs/planning/DISH-MATCH-AUDIT-2026-12-29.md); the 150 that did not match are on the sheets plates-01 to -13
  const sheets = JSON.parse(fs.readFileSync("scripts/dish-sheets.json", "utf8")) as {
    sheet: string;
    dishes: { id: string }[];
  }[];
  const again = sheets.filter((s) => /^plates-\d\d$/.test(s.sheet)).flatMap((s) => s.dishes);
  check(
    "N5 the 150 dishes whose painting did not show their cuts are painted again",
    new Set(again.map((d) => d.id)).size === 150,
    again.length,
  );
}

// V: the last touch (RULE CHANGE, developer 2026-12-31: "make it as a single button toss and garnish and make it directly convert to final dish"; 2026-12-29 it was two moves)
{
  const ALL = PANTRY_IDS.map((id) => cookRecipe(id)!);
  const plain = ALL.filter((r) => garnishOf(r.id) === null);
  none(
    "V1 every dish has its own garnish, read off its painting; the ten whose painting has none are named",
    [
      ...ALL.filter((r) => garnishOf(r.id) === undefined).map((r) => r.id),
      // RULE CHANGE (developer 2026-12-29, "analyse the screenshot if it is fixed properly"): the mango chutney's painting shows no herb, so none is asked for
      // RULE CHANGE (developer 2027-01-01): nor do the new Greek salad's, the tempura's and the Japanese curry's
      ...(plain.length === 10 ? [] : [`${plain.length} without`]),
    ],
  );
  none(
    // RULE CHANGE (developer 2026-12-29, "a logical explanation for this change"): toast is arranged before it is garnished, like every other plate
    "V2 ONE button finishes every plate, and says so: Toss, Stir, Thread or Arrange, with '& garnish' where the painting has one; toast is arranged; meat that is cut afterwards is finished after that cut",
    ALL.filter((r) => {
      const at = finishingRecipe(r.id);
      const moves = (at ?? r).finish ?? [];
      const bread = r.steps.some((s) => s.kind === "fresh" && s.base);
      return (
        !!at !== !!r.carve ||
        (!!r.carve && !!r.finish) ||
        moves.length !== 1 ||
        !/^(Toss|Stir|Thread|Arrange)( & garnish)?$/.test(finishLabel(r.id, moves[0]!)) ||
        / & garnish$/.test(finishLabel(r.id, moves[0]!)) !== !!garnishOf(r.id) ||
        (bread && moves[0] !== "arrange")
      );
    }).map((r) => r.id),
  );
  none(
    "V3 the bell waits for it; it cannot fail and changes nothing but the plate's looks",
    ALL.filter((r) => {
      let s = startCooking(r);
      while (!foodOnPlate(r, s) && s.now < 180_000) {
        const g = guideOf(r, s);
        if (g.action) s = does(r, s, g.action);
        s = run(r, s, 100);
      }
      const full = JSON.stringify([s.plate, resultOf(s)]);
      for (const move of r.finish ?? []) {
        if (does(r, s, { kind: "bell" }).done) return true;
        const g = guideOf(r, s);
        if (g.target.kind !== "finish" || g.text !== finishText(r.id, move)) return true;
        s = does(r, s, g.action!);
      }
      return (
        guideOf(r, s).target.kind !== "bell" ||
        !does(r, s, { kind: "bell" }).done ||
        JSON.stringify([s.plate, resultOf(s)]) !== full
      );
    }).map((r) => r.id),
  );
  const later = ALL.flatMap((r) => finishingRecipe(r.id) ?? []);
  // (the two that are baked whole at another station: a Level 30 card showed a broken picture, 2027-01-02)
  const baked = STATION_DISH_IDS.flatMap((id) => finishingRecipe(id) ?? []);
  none(
    "V4 after the meat is cut the plate comes back full, the meat in the pieces it was cut into, and only the last touches are left",
    later
      .filter((r) => {
        const s = startCooking(r);
        return (
          !foodOnPlate(r, s) ||
          guideOf(r, s).target.kind !== "finish" ||
          r.steps.some(
            (x) => x.kind !== "basic" && /^(steak|chicken|salmon)$/.test(pictureOf(x)),
          ) ||
          !r.steps.some(
            (x) => x.kind !== "basic" && /^(steak|chicken|salmon)-(slice|cube)$/.test(pictureOf(x)),
          )
        );
      })
      .map((r) => r.id),
  );
  const art = [
    ...new Set(
      [...ALL, ...later, ...baked].flatMap((r) => [
        ...(r.finish ?? []).map(finishTool),
        ...(garnishOf(r.id) ? [garnishPicture(garnishOf(r.id)!)] : []),
        ...r.steps.flatMap((s) =>
          s.kind === "basic" ? [] : [pictureOf(s), `tray-${pictureOf(s)}`],
        ),
      ]),
    ),
  ];
  none(
    "V5 every garnish, tool and cut has its picture",
    art.filter((f) => !fs.existsSync(`public/cook/${f}.webp`)),
  );
  // RULE CHANGE (developer 2026-12-31): no spoon goes round and no garnish falls by itself: one tap, and the plate is the very painting the guest is served
  {
    const draw = fs.readFileSync("src/components/kc/cooking/stoveDraw.ts", "utf8");
    const ms = Number(/FINISH_MS = (\d+)/.exec(draw)?.[1]);
    check(
      "V7 the plate turns straight into the finished painting, in under half a second, with no tool drawn over it",
      ms > 0 && ms < 500 && !/drawTool|drawSprinkle|dish\/bare/.test(draw),
      ms,
    );
  }
  const size = (look: string) => (/minced|smashed/.test(look) ? 0.13 : 0.17);
  none(
    "V6 every piece lies inside the rim, each food shows several pieces, and it is the same every time",
    [...ALL, ...later]
      .filter((r) => r.finish?.[0])
      .filter((r) => {
        const spots = plateSpots(r, r.finish![0]!, size, 158 / 214);
        const few = r.steps.some(
          (s, i) =>
            s.kind !== "basic" &&
            s.food !== "butter" &&
            spots.filter((p) => p.step === i).length < 2,
        );
        return (
          few ||
          spots.some((p) => Math.hypot(p.x / 0.5, p.y / 0.5) > 0.9) ||
          JSON.stringify(spots) !== JSON.stringify(plateSpots(r, r.finish![0]!, size, 158 / 214))
        );
      })
      .map((r) => r.id),
  );
}

console.log(
  "B. By hand (RULE CHANGE, developer 2026-12-30: 'ask players to mash it or mix it by themselves ... not just buttons, make all of it manual')",
);
{
  const every = [...ALL, ...ALL.flatMap((r) => finishingRecipe(r.id) ?? [])];
  const steps = every.flatMap((r) => r.steps.map((s) => ({ r, s, hand: stepHand(s) })));
  const wrong = steps.filter(({ s, hand }) =>
    s.kind === "basic" ? !hand || hand === "rub" : hand !== "drop" && hand !== "rub",
  );
  none(
    "B1 every step of every dish is a move of the hand: food is dragged (or rubbed on the toast), bottles pour, jars are shaken",
    wrong.map(({ r, s }) => `${r.id} ${s.kind}`),
  );
  none(
    "B1b garlic is rubbed only on a warm toast; smashed garlic in a salsa is dropped in",
    steps
      .filter(
        ({ r, s, hand }) => hand === "rub" && !(s.kind === "fresh" && s.warm && ovenStepFor(r.id)),
      )
      .map(({ r }) => r.id),
  );
  const liquid = /oil|stock|water|sauce|soy|vinegar|honey|milk|cream|broth|juice|dressing/i;
  none(
    "B2 nothing liquid is shaken like salt, and nothing is poured that is a powder",
    steps
      .filter(
        ({ s, hand }) =>
          s.kind === "basic" &&
          (hand === "shake" ? liquid.test(s.id) : /salt|pepper|spice|sugar|seed/.test(s.id)),
      )
      .map(({ s }) => (s.kind === "basic" ? `${s.id} ${stepHand(s)}` : "")),
  );
  // B7, B8: RULE CHANGE (developer 2026-12-31: "drop on the plate and that too together, but not every piece stick together like a ball, few pieces can stick together"; it was a few at a time)
  none(
    "B7 a tray of cut food goes on the plate all together, in one go",
    every.flatMap((r) =>
      r.steps.flatMap((s, i) =>
        s.kind === "fresh" && startCooking(r).left[i]! > 1 ? [`${r.id} ${i}`] : [],
      ),
    ),
  );
  const fell = every.flatMap((r) => {
    const move = r.finish?.[0];
    if (!move || r.steps.some((x) => x.kind === "fresh" && x.base)) return [];
    const all = plateSpots(r, move, () => 0.17, 158 / 214);
    return r.steps.flatMap((s, step) => {
      const mine = all.filter((p) => p.step === step);
      return s.kind === "basic" || mine.length < 5 ? [] : [{ id: `${r.id} ${step}`, mine }];
    });
  });
  // (pieces of one food that lie over each other or touch are one little group)
  const groups = (mine: (typeof fell)[number]["mine"], near: number) => {
    const of = mine.map((_, i) => i);
    const root = (i: number): number => (of[i] === i ? i : root(of[i]!));
    mine.forEach((p, i) =>
      mine.slice(0, i).forEach((o, j) => {
        const apart = Math.hypot(p.x - o.x, (p.y - o.y) * (158 / 214));
        if (apart < ((p.size + o.size) / 2) * near) of[root(i)] = root(j);
      }),
    );
    const sizes = new Map<number, number>();
    mine.forEach((_, i) => sizes.set(root(i), (sizes.get(root(i)) ?? 0) + 1));
    return [...sizes.values()];
  };
  none(
    "B8 its pieces lie all over the plate, not in a ball: some touch, but no lump holds more than three quarters of them",
    fell
      .filter(({ mine }) => {
        const wide = Math.max(
          ...mine.flatMap((p) => mine.map((o) => Math.hypot(p.x - o.x, p.y - o.y))),
        );
        return wide < 0.33 || Math.max(...groups(mine, 0.55)) > Math.ceil(mine.length * 0.75);
      })
      .map(({ id, mine }) => `${id} ${groups(mine, 0.55).join("+")}`),
  );
  check(
    "B9 and a few do lie together: most trays have a group of two or more",
    fell.filter(({ mine }) => Math.max(...groups(mine, 0.85)) >= 2).length > fell.length * 0.6,
    [fell.filter(({ mine }) => Math.max(...groups(mine, 0.85)) >= 2).length, fell.length],
  );
  const line = (v: number) => Array.from({ length: 11 }, (_, i) => [i / 10, v] as const);
  check(
    "B4 one stroke never butters a slice, three strokes always do",
    covered(line(0.5)) < SPREAD.enough && covered([0.2, 0.5, 0.8].flatMap(line)) >= SPREAD.enough,
  );
  const view = fs.readFileSync("src/components/kc/cooking/CookGame.tsx", "utf8");
  const oven = fs.readFileSync("src/components/kc/game/OvenStep.tsx", "utf8");
  check(
    // (the tap of a thing in the hand is shared with the other stations since 2027-01-01: stoveHand.ts)
    // RULE CHANGE (developer 2026-12-31: "add tap select and drop on the plate"): a tap did nothing but say how
    "B5 a tap picks up, the next tap on the plate or the pan puts down; a key press still does the step at once",
    /data-testid="cook-put"/.test(view) &&
      /if \(e\.detail === 0\) key\(\);/.test(
        fs.readFileSync("src/components/kc/cooking/stoveHand.ts", "utf8"),
      ) &&
      /if \(e\.detail !== 0\) return;/.test(oven),
  );
  const prep = fs.readFileSync("src/components/kc/game/Preparation.tsx", "utf8");
  check(
    // RULE CHANGE (developer 2027-01-01): and once more where a new piece of equipment first comes (station-cook-qa E4)
    "B10 the painted hand shows the moves in Levels 1 and 2 only, the first time through (developer 2026-12-31), at the stove and at the oven",
    [1, 2].every(handShownAt) &&
      ![3, 4, 20, 91].some(handShownAt) &&
      /showHand =\s*!!coachLevelId &&\s*\(handShownAt\([^)]*\)\) \|\|\s*bringsEquipment\(/.test(
        prep,
      ) &&
      (prep.match(/showHand=\{showHand\}/g) ?? []).length === 3 &&
      /if \(!ready \|\| !showHand\) return null;/.test(view) &&
      /showHand && grip === move/.test(oven),
  );
  check(
    "B6 food browns slower while a hand is busy, so a careful player loses no star",
    HAND.HEAT_RATE <= 0.6 && /HAND\.HEAT_RATE/.test(view),
  );
}

// C. The crew at the stove (developer 2026-12-31: "these chefs and other staffs doesn't have any role and they are not mandatory to hire at some point")
console.log("C. The crew at the stove");
{
  const team = ["line-cook", "head-chef", "indian-chef", "asian-chef"];
  const ids = (cuisine: string | null, who: readonly string[] = team) =>
    crewFor(who, cuisine).map((m) => m.id);
  check(
    "C1 the Line Cook and the Head Chef stand at every dish, a specialist only at the dishes of the own cuisine",
    ids(null).join() === "line-cook,head-chef" &&
      ids("indian").join() === "line-cook,head-chef,indian-chef" &&
      ids("korean").join() === "line-cook,head-chef,asian-chef" &&
      ids("mexican").join() === "line-cook,head-chef" &&
      ids("indian", []).length === 0,
    [ids(null), ids("indian")],
  );
  const wok = ALL.find((r) => r.wares[0] === "wok")!;
  const at = wok.steps.findIndex((x) => x.kind === "food");
  const food = (wok.steps[at] as { food: CookFoodId }).food;
  // (one thing in the pan, everything else done: it only browns)
  const start = (): CookState => {
    let st = startCooking(wok);
    for (let i = 0; i < 40; i++) st = tick(wok, st, 50).state;
    wok.steps.forEach((x, i) => {
      if (x.kind === "basic" && i < at) st = act(wok, st, { kind: "step", step: i }).state;
    });
    return act(wok, st, { kind: "step", step: at }).state;
  };
  const until = (want: string, help: CookHelp, from = start()) => {
    let st = from;
    let ms = 0;
    while (ms < 90_000 && st.hot.length && downPhase(st.hot[0]!) !== want) {
      st = tick(wok, st, 50, help).state;
      ms += 50;
    }
    return { ms, st };
  };
  const alone = until("golden", {});
  const quick = until("golden", { quick: true });
  check(
    "C2 with a Line Cook raw food is done in about three quarters of the time",
    alone.ms > 0 && quick.ms < alone.ms * 0.8 && quick.ms > alone.ms * 0.68,
    [food, alone.ms, quick.ms],
  );
  const over = until("over", {}, alone.st).ms;
  const calm = until("over", { calm: true }, alone.st).ms;
  check("C3 with a Head Chef it stays golden much longer", calm > over * 1.35, [over, calm]);
  check(
    "C4 with the dish's own specialist nothing burns, however long it is left; alone it does",
    until("burnt", {}).ms < 90_000 && until("burnt", { noBurn: true }).ms >= 90_000,
  );
  const crewSrc = fs.readFileSync("src/game/cooking/crew.ts", "utf8");
  check(
    "C5 the crew helps with time only: its file knows no money, stock or grade",
    !/wallet|Ledger|inventory|grade[^,]/i.test(crewSrc.replace(/\/\*[\s\S]*?\*\//g, "")),
  );
}

console.log(failed ? `\nCOOK_LINE_QA: ${failed} FAILED` : "\nCOOK_LINE_QA: ALL PASS");
process.exit(failed ? 1 : 0);
