/**
 * COOK_LINE_QA: the stove's rules (game/cooking/cookLine.ts, cookRecipes.ts; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md).
 *   R. recipes: EVERY dish of the game (levels, guests, Business) has one; each cooks exactly what is cut for it; no raw meat is ever served; every picture is there;
 *   M. meat (developer 2026-12-25): what is cut before the stove is cooked in pieces, what is cooked whole is cut afterwards, in every dish;
 *   P. phases: raw, golden, over, burnt; nothing raw is served; oil before food; sauce after food; fresh last;
 *   G. grill: two sides, flip, take off; burnt goes in the bin and the tray fills again;
 *   W. wok and pan: tossing, sticking, tipping out; K. the pot, the oven, the toast and the dressing;
 *   H. people: simulated newcomers, average and skilled players following the guide finish every dish in the planned time and star bands;
 *   D. dials: over every pan, on every window, they stay under the instruction card and the pan is a fair size;
 *   N. the six kitchens: their pictures, few rings, nothing on top of each other;
 *   S. safety: a dish left alone then picked up again still finishes; the rules touch no wallet, save, stock or Math.random.
 * Run: npx tsx scripts/cook-line-qa.mts
 */
import fs from "node:fs";
import { BUSINESS_ONLY_RECIPES, CAMPAIGN_RECIPES } from "../src/game/recipes/campaignRecipes.ts";
import {
  carveSteps,
  carvedMeats,
  cookMethodOf,
  cookRecipe,
  type CookMethod,
} from "../src/game/cooking/cookRecipes.ts";
import { preparationStepsForRecipe } from "../src/game/service/stepsForRecipe.ts";
import { DISH_ART_IDS } from "../src/game/dishArtFiles.ts";
import { ovenStepFor } from "../src/game/cooking/ovenStep.ts";
import {
  COOK_FOODS,
  GRILL_SPOTS,
  HOT_MS,
  STICK_MS,
  act,
  cookedThrough,
  guideOf,
  phaseOf,
  plateComplete,
  resultOf,
  startCooking,
  tick,
  type CookAction,
  type CookRecipe,
  type CookState,
} from "../src/game/cooking/cookLine.ts";
import { dialSize, ringsASide, stoveLayout } from "../src/components/kc/cooking/stoveLayout.ts";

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
const kitchen = [...CAMPAIGN_RECIPES, ...BUSINESS_ONLY_RECIPES];
const ALL = kitchen.map((c) => cookRecipe(c.id)).filter((r) => !!r);
const COOKED = ALL.filter((r) => r.wares.length > 0);

// R
const plain = (f: string) => (f.startsWith("sashimi") ? "salmon" : f.replace(/-(strip|cube)$/, ""));
const wrong = <T,>(list: readonly T[], bad: (x: T) => boolean, name: (x: T) => string) =>
  list.filter(bad).map(name);
const none = (id: string, bad: readonly string[]) => check(id, bad.length === 0, bad.slice(0, 12));
check(
  `R0 every one of the ${kitchen.length} dishes has a recipe at the stove`,
  ALL.length === kitchen.length,
);
none(
  "R1 each cooks exactly what is cut for it, each thing once",
  wrong(
    kitchen,
    (c) => {
      const cut = [...new Set(c.components.map((x) => x.ingredientId as string))].sort();
      const used = cookRecipe(c.id)!
        .steps.flatMap((s) => (s.kind === "basic" ? [] : [plain(s.food)]))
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
    ...new Set(ALL.flatMap((r) => r.steps.flatMap((s) => (s.kind === "basic" ? [] : [s.food])))),
  ].filter(
    (f) => !fs.existsSync(`public/cook/${f}.webp`) || !fs.existsSync(`public/cook/tray-${f}.webp`),
  ),
);
none(
  "R7 what bakes in the oven first is what is topped here, and nothing else",
  wrong(
    ALL,
    (r) => ovenStepFor(r.id) !== (cookMethodOf(r.id) === "toast"),
    (r) => r.id,
  ),
);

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
  check(
    "M5 the game uses it: the cutting screen orders its steps so and marks the meat cooked; the board waits for the stove and paints it cooked",
    /carveSteps\(/.test(prep) &&
      /cooked: true/.test(prep) &&
      /bridge\.meatCooked\(/.test(prep) &&
      /waitForStove\(/.test(scene) &&
      /paintCookedOverlay\(/.test(scene),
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
  check("G2 golden underneath: a tap flips it", s.hot[0]!.side === 1);
  check(
    "G3 one cooked side is not enough",
    does(ribeye, s, { kind: "item", id }).plate.length === 0,
  );
  const off = does(ribeye, run(ribeye, s, 4800), { kind: "item", id });
  check("G4 both sides golden: a tap plates it, at full quality", off.plate[0]?.quality === 1);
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
  const done = does(carrots, run(carrots, tossed, 1500), { kind: "plate" });
  check(
    "W3 golden and complete: the plate tap tips it out",
    done.plate.length === 1 && done.hot.length === 0,
  );
  const ash = run(carrots, s, 30_000);
  const cleared = does(carrots, ash, { kind: "toss", ware: "pan" });
  check(
    "W4 burnt in the pan: a tap clears it and the tray fills",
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
    "K4 tender: the plate tap drains it",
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
  const salad = dish("garden-tomato-cucumber");
  let p = startCooking(salad);
  check(
    "K8 a cold dish is dressed last",
    /last/.test(says(salad, p, { kind: "step", step: salad.steps.length - 1 })) &&
      !does(salad, p, { kind: "bell" }).done,
  );
  for (let i = 0; i < 9 && !p.done; i++) p = does(salad, p, guideOf(salad, p).action!);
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
  "D1 every pan's dials are under the instruction card on every window, and the pan is still easy to tap",
  hidden.length === 0,
  [hidden.length, ...hidden.slice(0, 5)],
);

// N: the six kitchens (developer 2026-12-24: one a restaurant upgrade, cartoon like the festival, "reduce the count of stoves")
const DRAWN =
  "wall-wide wall-tall top front knob ring ring-off counter mat tray bell pan wok pot oven grill-top grill-deep".split(
    " ",
  );
none(
  "N1 each of the six kitchens has every picture of its own",
  [1, 2, 3, 4, 5, 6].flatMap((k) =>
    DRAWN.map((p) => `k${k}-${p}`).filter((f) => !fs.existsSync(`public/cook/${f}.webp`)),
  ),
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
      // the front's badge: 248 of its 130-high picture's width, in the middle
      const badge = ((line.counter - line.edge) / 130) * 124;
      if (line.knobs.some((b) => Math.abs(b.x + b.w / 2 - w / 2) < badge + b.w / 2))
        crowded.push(`${id}: a knob on the badge`);
    }
check(
  "N3 at most two spare rings a side, whole, clear of the pans; no knob on the badge",
  crowded.length === 0,
  [crowded.length, ...crowded.slice(0, 6)],
);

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

console.log(failed ? `\nCOOK_LINE_QA: ${failed} FAILED` : "\nCOOK_LINE_QA: ALL PASS");
process.exit(failed ? 1 : 0);
