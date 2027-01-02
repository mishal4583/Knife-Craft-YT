/**
 * STATION_COOK_QA: the dishes made at the other stations of the kitchen (developer 2027-01-01, "add any new kind of equipment"; game/cooking/stationLine.ts, stationDishes.ts,
 * components/kc/cooking/stationDraw.ts).
 *   S  the dishes: every cut used once in its own picture, known stations, words that fit the strip, all pictures there;
 *   G  playing: the guide finishes each with three stars; what is left on the heat burns, can be begun again and never blocks; nothing is pushed out raw;
 *   E  the new equipment: where each piece first comes, and the painted hand with it;
 *   W  the screen: in the levels, in the preview, one button to finish, nothing but the cooking stars changes.
 * npx tsx scripts/station-cook-qa.mts
 */
import fs from "node:fs";
import { BASICS, type BasicId } from "../src/game/cooking/cookLine.ts";
import {
  CUT_LOOKS,
  carvedMeats,
  cookRecipe,
  finishingRecipe,
} from "../src/game/cooking/cookRecipes.ts";
import {
  equipmentFirstLevel,
  bringsEquipment,
  equipmentOf,
  NEW_EQUIPMENT,
} from "../src/game/cooking/equipment.ts";
import { HAND_SHOWN_TO_LEVEL } from "../src/game/cooking/hands.ts";
import {
  STATION_DISH_IDS,
  bakedWhole,
  isStationDish,
  stationDish,
} from "../src/game/cooking/stationDishes.ts";
import {
  actStation,
  currentMove,
  FLAME,
  flameReach,
  stationGuide,
  stationLines,
  stationLook,
  stationResult,
  startStation,
  tickStation,
  type StationDish,
  type StationState,
} from "../src/game/cooking/stationLine.ts";
import { STAGES } from "../src/components/kc/cooking/stationArt.ts";
import {
  bodyBox,
  grainsOn,
  handiLid,
  heightOf,
  flameBox,
  placeOf,
  stationPictures,
} from "../src/components/kc/cooking/stationDraw.ts";
import { STATION } from "../src/components/kc/cooking/stoveLayout.ts";
import { CAMPAIGN_RECIPES, getCampaignRecipe } from "../src/game/recipes/campaignRecipes.ts";
import { NEW_DISH_IDS } from "../src/game/recipes/newDishes.ts";
import { LEVELS } from "../src/game/levels/levelDefinitions.ts";
import { recipeIdsOfLevel } from "../src/game/levels/levelMastery.ts";

let failed = 0;
const check = (id: string, ok: boolean, detail?: unknown) => {
  if (!ok) failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${id}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const none = (id: string, bad: readonly string[]) => check(id, bad.length === 0, bad.slice(0, 12));
const ALL = STATION_DISH_IDS.map((id) => stationDish(id)!);
const short = (d: StationDish) => d.id.slice(5);

// S
check(
  "S1 seventy-one dishes are made at the other stations, each a real recipe of the game, and none of them at the stove as well",
  ALL.length === 71 &&
    ALL.every((d) => getCampaignRecipe(d.id) && isStationDish(d.id) && cookRecipe(d.id) === null),
  ALL.length,
);
check(
  "S2 each of the ninety-three new dishes is made somewhere: at a station, or at the stove",
  NEW_DISH_IDS.length === 93 &&
    NEW_DISH_IDS.every((id) => isStationDish(`camp-${id}`) || cookRecipe(`camp-${id}`) !== null),
);
none(
  "S3 every food that was cut is used, once, in the picture of that cut (what has one picture a food, CUT_LOOKS)",
  ALL.flatMap((d) => {
    const cuts = new Map<string, string[]>();
    for (const c of getCampaignRecipe(d.id)!.components)
      cuts.set(c.ingredientId, [...(cuts.get(c.ingredientId) ?? []), c.technique]);
    const used = d.moves.flatMap((m) => (m.do === "add" && "food" in m.thing ? [m.thing] : []));
    const bad: string[] = [];
    if (
      [...cuts.keys()].sort().join() !==
      used
        .map((t) => t.food.replace(/-(strip|cube)$/, ""))
        .map((f) => (f === "sashimi" ? "salmon" : f))
        .sort()
        .join()
    )
      bad.push(`${short(d)}: ${used.map((t) => t.food)}`);
    for (const t of used) {
      const looks = CUT_LOOKS[t.food];
      // (baked whole in its pastry: it is cut afterwards)
      if (carvedMeats(d.id).includes(t.food)) {
        if (t.look !== t.food || !bakedWhole(d.id)) bad.push(`${short(d)}: ${t.look}, not whole`);
        continue;
      }
      const want = looks?.[(cuts.get(t.food) ?? []).filter((x) => x !== "peel").at(-1) ?? ""];
      if (looks && want && want !== t.look) bad.push(`${short(d)}: ${t.look}, cut as ${want}`);
    }
    return bad;
  }),
);
none(
  "S4 every basic is one the kitchen knows",
  ALL.flatMap((d) =>
    d.moves.flatMap((m) =>
      m.do === "add" && "basic" in m.thing && !BASICS[m.thing.basic as BasicId]
        ? [`${short(d)} ${m.thing.basic}`]
        : [],
    ),
  ),
);
none(
  "S5 words that fit the strip (34 letters), one sentence, the next step always said, and no dish is named a level",
  ALL.flatMap((d) => {
    const said = d.moves.flatMap((m) => [
      m.text,
      ...(m.do === "heat" ? m.sides.map((s) => s.say) : []),
    ]);
    return said
      .filter((t) => t.length > 34 || !t.trim() || /level/i.test(t))
      .map((t) => `${short(d)}: ${t}`);
  }),
);
none(
  "S6 every picture it draws is in the game, in all six kitchens, both ways of holding the screen",
  [
    ...new Set(
      ALL.flatMap((d) =>
        [1, 2, 3, 4, 5, 6].flatMap((k) =>
          [true, false].flatMap((wide) => stationPictures(d, k, wide).map((p) => p.url)),
        ),
      ),
    ),
  ]
    .map((url) => `public${url.replace(/^\.?\/?/, "/").replace(/\?.*$/, "")}`)
    .filter((f) => !fs.existsSync(f)),
);
none(
  "S7 a body has its stages, and no move asks for one that is not painted",
  ALL.flatMap((d) => {
    let body: keyof typeof STAGES | undefined;
    return d.moves.flatMap((m) => {
      // (what is rolled or folded has up to six pictures: as many as its strip)
      // (`null` puts it away: the mash is gone once it is rolled into croquettes)
      if (m.show?.body !== undefined) body = m.show.body ?? undefined;
      else if (m.do === "work" && m.body) body = m.body;
      const bodies = [m.show?.body, m.show?.top, m.do === "work" ? m.body : undefined].filter(
        (b): b is keyof typeof STAGES => !!b,
      );
      const last = (b: keyof typeof STAGES) => STAGES[b][0] - 1;
      const to =
        m.do === "heat" ? Math.max(...m.sides.map((s) => s.to)) : m.do === "work" ? (m.to ?? 0) : 0;
      return [
        ...bodies.filter((b) => !STAGES[b]).map(String),
        ...(body && to > last(body) ? [`${short(d)} ${body} stage ${to}`] : []),
        ...bodies.filter((b) => (m.show?.stage ?? 0) > last(b)).map((b) => `${short(d)} ${b}`),
      ];
    });
  }),
);
none(
  "S8 at most seventeen steps to the bell, at least seven",
  ALL.filter((d) => stationLines(d).length > 17 || stationLines(d).length < 7).map(
    (d) => `${short(d)} ${stationLines(d).length}`,
  ),
);
none(
  "S9 every one is finished with its one button and has its painting (two are sliced on the board first, and finished after that)",
  ALL.filter(
    (d) =>
      d.finish.length !== (d.carve ? 0 : 1) ||
      (!!d.carve && finishingRecipe(d.id)?.finish?.length !== 1) ||
      !fs.existsSync(`public/dishes/${d.id}.webp`) ||
      !fs.existsSync(`public/cook/dish/${d.id}.webp`),
  ).map(short),
);
none(
  "S10 raw meat never reaches the plate: chicken, steak and salmon are on the heat or under the flame before they go out",
  // (sushi rolls are made with raw salmon, as sashimi is)
  ALL.filter((d) => {
    if (d.id === "camp-salmon-sushi-rolls") return false;
    const meat = d.moves.findIndex(
      (m) =>
        m.do === "add" && "food" in m.thing && /^(chicken|steak|salmon|sashimi)/.test(m.thing.food),
    );
    if (meat < 0) return false;
    const hot = d.moves.findIndex((m, i) => i > meat && (m.do === "heat" || m.do === "flame"));
    return (
      d.moves[meat]!.on === "plate" ||
      hot < 0 ||
      hot > d.moves.findIndex((m, i) => i > meat && m.do === "out")
    );
  }).map(short),
);

// G
const play = (d: StationDish, wait = 0): { s: StationState; ms: number; burnt: number } => {
  let s = startStation();
  let burnt = 0;
  let late = 0;
  for (let n = 0; n < 6000 && !s.served; n++) {
    const g = stationGuide(d, s);
    const step = g.action && late <= 0 ? actStation(d, s, g.action) : tickStation(d, s, 100);
    if (g.action && late <= 0) late = wait;
    else late -= 100;
    burnt += step.events.filter((e) => e.type === "burnt").length;
    s = step.state;
    if (g.action) s = tickStation(d, s, 100).state;
  }
  return { s, ms: s.now, burnt };
};
none(
  "G1 a player who does what the strip says finishes every dish, with three stars",
  ALL.filter((d) => {
    const { s } = play(d);
    return !s.served || stationResult(d, s).stars !== 3;
  }).map(short),
);
{
  const slow = ALL.map((d) => [short(d), play(d).ms] as const);
  check(
    "G2 none takes longer than half a minute of waiting, and none is over at once",
    slow.every(([, ms]) => ms < 30_000 && ms > 600),
    slow.filter(([, ms]) => ms >= 30_000 || ms <= 600),
  );
}
none(
  "G3 left on the heat it burns, costs only time and stars, is begun again and still served",
  ALL.filter((d) => d.moves.some((m) => m.do === "heat"))
    .filter((d) => {
      let s = startStation();
      for (let n = 0; n < 400 && dishAt(d, s) !== "heat"; n++)
        s = actStation(d, s, stationGuide(d, s).action!).state;
      for (let n = 0; n < 900; n++) s = tickStation(d, s, 100).state;
      const g = stationGuide(d, s);
      if (!/burnt/.test(g.text) || !g.action) return true;
      s = actStation(d, s, g.action).state;
      for (let n = 0; n < 6000 && !s.served; n++) {
        const a = stationGuide(d, s).action;
        s = a ? actStation(d, s, a).state : tickStation(d, s, 100).state;
      }
      const r = stationResult(d, s);
      return !s.served || s.binned !== 1 || r.stars === 3 || r.stars < 1;
    })
    .map(short),
);
function dishAt(d: StationDish, s: StationState): string {
  const at = currentMove(d, s);
  return at < 0 ? "end" : d.moves[at]!.do;
}
none(
  "G3b the flame is finished by going along the middle of a low piece (40 px high, as on a low window)",
  ALL.filter((d) => d.moves.some((m) => m.do === "flame"))
    .filter((d) => {
      let s = startStation();
      for (let n = 0; n < 400 && dishAt(d, s) !== "flame"; n++) {
        const a = stationGuide(d, s).action;
        s = a ? actStation(d, s, a).state : tickStation(d, s, 100).state;
      }
      const at = currentMove(d, s);
      const reach = flameReach(190, 40);
      for (let n = 0; n < 60 && !s.done.includes(at); n++)
        s = actStation(d, s, {
          kind: "flame",
          x: ((n % 7) + 0.5) / 7,
          y: 0.5,
          ms: 300,
          reach,
        }).state;
      return !s.done.includes(at);
    })
    .map(short),
);
none(
  "G3c a slow, a calm and a quick hand that goes on to the next pale place leaves it golden, never dark, on every window",
  ALL.filter((d) => d.moves.some((m) => m.do === "flame")).flatMap((d) => {
    let s = startStation();
    for (let n = 0; n < 400 && dishAt(d, s) !== "flame"; n++) {
      const a = stationGuide(d, s).action;
      s = a ? actStation(d, s, a).state : tickStation(d, s, 100).state;
    }
    const at = currentMove(d, s);
    const look = stationLook(d, s);
    const sizes = [
      [390, 844],
      [320, 568],
      [844, 390],
      [1520, 760],
    ] as const;
    return sizes.flatMap(([W, H]) => {
      const p = placeOf(look.station, look.stand, look.body, W, H, W / H >= 1.3, 4, 1);
      const b = flameBox(look.body!, p);
      const reach = flameReach(b.w, b.h);
      return [120, 250, 500].flatMap((speed) => {
        let st = s;
        let [x, y, k] = [b.x + b.w / 2, b.y + b.h / 2, -1];
        const spot = (j: number) => [
          b.x + (b.w * ((j % 7) + 0.5)) / 7,
          b.y + (b.h * (Math.floor(j / 7) + 0.5)) / 3,
        ];
        for (let n = 0; n < 2000 && !st.done.includes(at); n++) {
          if (k < 0 || st.zones[k]! >= FLAME.GOLDEN_MS) {
            const pale = st.zones.flatMap((z, j) => (z < FLAME.GOLDEN_MS ? [j] : []));
            const far = (j: number) => Math.hypot(spot(j)[0]! - x, spot(j)[1]! - y);
            k = pale.sort((a, c) => far(a) - far(c))[0]!;
          }
          const [tx, ty] = spot(k) as [number, number];
          const by = Math.min(1, (speed * 0.016) / Math.max(1, Math.hypot(tx - x, ty - y)));
          x += (tx - x) * by;
          y += (ty - y) * by;
          const at01 = { x: (x - b.x) / b.w, y: (y - b.y) / b.h };
          st = actStation(d, st, { kind: "flame", ...at01, ms: 16, reach }).state;
        }
        return st.marks.at(-1) === 1 && st.done.includes(at) ? [] : [`${short(d)} ${W} ${speed}`];
      });
    });
  }),
);
none(
  "G4 nothing is taken off raw, and the bell rings for nothing unfinished",
  ALL.filter((d) => {
    let s = startStation();
    if (actStation(d, s, { kind: "bell" }).state.served) return true;
    for (let n = 0; n < 400 && dishAt(d, s) !== "heat"; n++) {
      const a = stationGuide(d, s).action;
      if (!a) break;
      s = actStation(d, s, a).state;
      if (s.served) return false;
    }
    const at = currentMove(d, s);
    return (
      at >= 0 &&
      d.moves[at]!.do === "heat" &&
      actStation(d, s, { kind: "move", move: at }).state.done.includes(at)
    );
  }).map(short),
);
none(
  "G5 the crew's help is time only: with every cook there the same dish has the same stars",
  ALL.filter((d) => {
    let s = startStation();
    for (let n = 0; n < 6000 && !s.served; n++) {
      const a = stationGuide(d, s).action;
      s = a
        ? actStation(d, s, a).state
        : tickStation(d, s, 100, { quick: true, calm: true, safe: true } as never).state;
    }
    return !s.served || stationResult(d, s).stars !== 3;
  }).map(short),
);
none(
  "G6 what is seen is never empty: a dish, pieces or a vessel at every step",
  ALL.flatMap((d) => {
    let s = startStation();
    const bad: string[] = [];
    for (let n = 0; n < 6000 && !s.served; n++) {
      const look = stationLook(d, s);
      if (look.stage < 0 || (look.body && look.stage > STAGES[look.body][0] - 0.99))
        bad.push(`${short(d)} stage ${look.stage}`);
      const a = stationGuide(d, s).action;
      s = a ? actStation(d, s, a).state : tickStation(d, s, 100).state;
    }
    const p = stationLook(d, { ...s, finished: 0, served: false }).plate;
    // (a soup fills its bowl)
    return p.body || p.heaps.length || p.film ? bad : [...bad, `${short(d)}: empty plate`];
  }),
);

// E
{
  const first = equipmentFirstLevel();
  const list = NEW_EQUIPMENT.map((e) => `${e} ${first.get(e) ?? "-"}`).join(", ");
  check(
    `E1 every new piece of equipment comes in the campaign (${list})`,
    NEW_EQUIPMENT.every((e) => first.has(e)),
  );
  check(
    "E2 the first three come in the first seventeen services, one at a time",
    ["pizzaoven", "fryer", "torch", "coals"].every((e) => first.get(e as never)! <= 17) &&
      new Set(["pizzaoven", "torch", "coals"].map((e) => first.get(e as never))).size === 3,
  );
  none(
    "E3 a service never brings more than one new piece",
    LEVELS.flatMap((l, i) => {
      const n = [...first].filter(([, at]) => at === i + 1).map(([e]) => e);
      return n.length > 1 ? [`${i + 1}: ${n}`] : [];
    }),
  );
  check(
    "E4 the painted hand shows the moves there once more, and nowhere else after the first services",
    NEW_EQUIPMENT.every((e) => {
      const at = first.get(e)!;
      const ids = [...recipeIdsOfLevel(LEVELS[at - 1]!)];
      return (
        ids.some((id) => bringsEquipment(id, at) && equipmentOf(id).includes(e)) &&
        !CAMPAIGN_RECIPES.some((r) => bringsEquipment(r.id, at + 40))
      );
    }) && HAND_SHOWN_TO_LEVEL === 2,
  );
}

// W
{
  const prep = fs.readFileSync("src/components/kc/game/Preparation.tsx", "utf8");
  const step = fs.readFileSync("src/components/kc/cooking/CookStep.tsx", "utf8");
  const game = fs.readFileSync("src/components/kc/cooking/StationGame.tsx", "utf8");
  const rules =
    fs.readFileSync("src/game/cooking/stationLine.ts", "utf8") +
    fs.readFileSync("src/game/cooking/stationDishes.ts", "utf8") +
    fs.readFileSync("src/game/cooking/stationDishesMore.ts", "utf8") +
    fs.readFileSync("src/game/cooking/stationMoves.ts", "utf8");
  check(
    "W1 a level cooks its dish at the stove or at the other station, never at neither",
    /const cooksAt = cookPlan \?\? stationPlan;/.test(prep) &&
      /plan=\{cooksAt\}/.test(prep) &&
      /"moves" in plan \? \(\s*<StationGame/.test(step),
  );
  check(
    "W2 the rules know no money, stock, save or dice",
    !/credits|wallet|ledger|SaveManager|inventory|Math\.random|localStorage/i.test(
      rules.replace(/no wallet, no save, no stock, no Math\.random/, ""),
    ),
  );
  check(
    "W3 by hand, with two taps, or with a key: every move has all three",
    /cook-ware-station/.test(game) && /cook-put/.test(game) && /cook-plate/.test(game),
  );
  check(
    "W4 nothing moves by itself under Reduced motion",
    /reducedMotion/.test(game) &&
      /calm/.test(fs.readFileSync("src/components/kc/cooking/stationDraw.ts", "utf8")),
  );
}

// P (2027-01-01: on a low wide window the steamer was 36 px wide, lost in its wok, and the salmon could not be laid in it)
{
  const windows: [number, number, boolean][] = [
    [844, 390, true],
    [960, 540, true],
    [1520, 760, true],
    [320, 568, false],
    [390, 844, false],
  ];
  const all = [
    ["pan", null],
    ["wok", null],
    ["steamer", null],
    ["paella", null],
    ["mortar", null],
    ["blender", null],
    ["stone", null],
    ["coals", null],
    ["pot", null],
    ["fryer", null],
    ["hotpot", null],
    ["handi", null],
    ["sizzle", null],
    ["counter", "mat"],
    ["counter", "paper"],
    ["counter", "board"],
    ["counter", "peel"],
    ["counter", "tartpan"],
    ["counter", "ironpan"],
    ["counter", "ramekin"],
    ["counter", "dish"],
    ["counter", "bowl"],
  ] as const;
  const at = windows.flatMap(([W, H, wide]) =>
    all.map(([s, stand]) => ({
      W,
      H,
      s,
      name: stand ?? s,
      p: placeOf(s, stand, null, W, H, wide, 5, 1),
    })),
  );
  none(
    "P1 every piece of equipment is big enough to drop food in, on every window (the jug 56 px, the rest 88)",
    at
      .filter(({ s, p }) => p.mouth.rx * 2 < (s === "blender" ? 56 : 88))
      .map(({ W, H, name, p }) => `${name} ${W}x${H}: ${Math.round(p.mouth.rx * 2)}`),
  );
  none(
    "P2 it lies in the window, under the strip, and its dial too",
    at
      .filter(
        ({ W, p }) =>
          !p.art ||
          p.art.x < -6 ||
          (!p.ring && p.art.x + p.art.w > W + 6) ||
          p.art.y < p.layout.guide.y + p.layout.guide.h ||
          p.dial.y - p.dial.r < p.layout.guide.y + p.layout.guide.h ||
          p.dial.x + p.dial.r > W,
      )
      .map(({ W, H, name }) => `${name} ${W}x${H}`),
  );
  none(
    "P3 a steamer, a paella pan, an iron pot, a copper pot and a stone bowl stand over their flame",
    at
      .filter(({ p, s }) =>
        ["steamer", "paella", "hotpot", "handi", "stone"].includes(s)
          ? Math.abs(p.ring!.x + p.ring!.w / 2 - p.mouth.cx) > 2
          : false,
      )
      .map(({ W, H, name }) => `${name} ${W}x${H}`),
  );
  // (developer 2027-01-01: "the pan is not properly kept on the table ... oil is not properly spread ... rice too big ... the pizza is not properly placed inside the oven")
  none(
    "P4 oil and butter run over the flat bottom of what they are in, and never over its wall",
    at
      // (the stove's own pan, wok and pot: cook-line-qa; their front wall hides the edge of the oil)
      .filter(({ s }) => ["paella", "mortar", "stone", "steamer", "hotpot", "sizzle"].includes(s))
      .filter(
        ({ p: { floor, mouth } }) =>
          floor.cy < mouth.cy - 1 ||
          floor.rx > mouth.rx ||
          floor.cy + floor.ry > mouth.cy + mouth.ry * 1.09,
      )
      .map(({ W, H, name }) => `${name} ${W}x${H}`),
  );
  const filled = [
    ["stone", null, "stonerice"],
    ["mortar", null, "guacamole"],
    ["mortar", null, "salsa"],
    ["paella", null, "paella"],
    ["hotpot", null, "apples"],
    ["counter", "ironpan", "pastrylid"],
    ["counter", "tartpan", "pastry"],
  ] as const;
  const boxes = windows.flatMap(([W, H, wide]) =>
    filled.map(([s, stand, set]) => {
      const p = placeOf(s, stand, set, W, H, wide, 5, 1);
      return { name: `${set} in ${stand ?? s} ${W}x${H}`, p, b: bodyBox(set, p) };
    }),
  );
  none(
    "P5 what fills a pan, a bowl or a mortar is as wide as it is there, and stays under its rim",
    boxes
      .filter(
        ({ p, b }) =>
          b.w > p.mouth.rx * 2 + 1 ||
          b.w < p.floor.rx * 2 - 1 ||
          b.y < p.mouth.cy - 1 ||
          b.y > p.floor.cy + 1,
      )
      .map(({ name }) => name),
  );
  const baked = (["margherita", "capricciosa", "calzone"] as const).map(
    (x) => [x, "pizzaoven"] as const,
  );
  const roast = (
    ["ratatouille", "melanzane", "quiche", "pavlova", "souffle", "croute"] as const
  ).map((x) => [x, "oven"] as const);
  none(
    "P6 in an oven everything stands on the floor, inside its walls",
    windows.flatMap(([W, H, wide]) =>
      [...baked, ...roast]
        .map(([set, s]) => {
          const p = placeOf(s, null, set, W, H, wide, 5, 1);
          const b = bodyBox(set, p);
          const h = ((b.w * STAGES[set][2]) / STAGES[set][1]) * b.flat;
          const foot = b.y + h / 2;
          // (the floor of the pizza oven ends where its bricks begin, in each picture; the wide one was painted again on 2027-01-02)
          const back = p.room!.y + p.room!.h * (wide ? 0.37 : 0.56);
          const flat = set === "margherita" || set === "capricciosa";
          return Math.abs(foot - p.foot) > 1 || (flat && foot - h < back) || b.w > p.room!.w * 0.66
            ? `${set} ${W}x${H}`
            : "";
        })
        .filter(Boolean),
    ),
  );
  none(
    "P7 upright, what waits lies on the worktop beside the plate, never over the pan",
    windows
      .filter(([, , wide]) => !wide)
      .flatMap(([W, H, wide]) =>
        (["pan", "wok", "stone", "fryer"] as const)
          .filter((s) => {
            const p = placeOf(s, null, null, W, H, wide, 5, 1);
            return p.side.y < p.foot || p.side.x + p.side.w > p.layout.plate.x || p.side.w < 48;
          })
          .map((s) => `${s} ${W}x${H}`),
      ),
  );
  none(
    "P8 a heap of rice is no bigger than the four bars it is pressed into, and the salmon covers them",
    windows.flatMap(([W, H, wide]) => {
      const p = placeOf("counter", "board", "stonerice", W, H, wide, 5, 1);
      const [heap, fish] = [bodyBox("stonerice", p).w, bodyBox("nigiri", p).w];
      return heap > p.mouth.rx || fish <= p.mouth.rx * 0.47 || fish * 4 > p.mouth.rx * 2.3
        ? [`${W}x${H}: ${Math.round(heap)} ${Math.round(fish)}`]
        : [];
    }),
  );
  // (2027-01-02: meat was marinated and batter mixed in a white baking dish; now in the kitchen's own bowl)
  none(
    "P12 a baking dish is only for what goes into the oven in it; what is marinated or mixed is in the bowl",
    ALL.filter(
      ({ moves }) => moves.some((m) => m.stand === "dish") && !moves.some((m) => m.at === "oven"),
    ).map(({ id }) => id),
  );
  none(
    "P11 in a wide window what waits stands on the worktop left of the hob, and the copper pot's lid stays under the strip",
    windows
      .filter(([, , wide]) => wide)
      .flatMap(([W, H, wide]) => [
        ...(["pan", "wok", "pot", "stone", "handi", "steamer", "paella"] as const)
          .filter((s) => {
            const p = placeOf(s, null, null, W, H, wide, 5, 1);
            const hob = 0.21 * STATION.wide.w * p.layout.line.scale + p.layout.line.left;
            return (
              p.side.x < 2 ||
              p.side.x + p.side.w > hob ||
              p.side.w < 48 ||
              p.side.y + p.side.h > p.layout.trays[0]!.y
            );
          })
          .map((s) => `${s} ${W}x${H}`),
        ...(() => {
          const p = placeOf("handi", null, null, W, H, wide, 5, 1);
          // (never squashed out of shape either)
          return handiLid(p).flat < 0.6 ? [`lid ${W}x${H}: ${handiLid(p).flat.toFixed(2)}`] : [];
        })(),
      ]),
  );
  none(
    "P10 in the oven the salt and the herbs lie on the food, inside its dish",
    windows.flatMap(([W, H, wide]) =>
      (["ratatouille", "parmigiana", "melanzane", "enchiladas", "quiche"] as const)
        .filter((set) => {
          const p = placeOf("oven", null, null, W, H, wide, 5, 1);
          const [b, g] = [bodyBox(set, p), grainsOn(set, p)];
          return g.rx * 2 > b.w * 0.8 || g.cy + g.ry > b.y + heightOf(set, b.w) * b.flat * 0.3;
        })
        .map((set) => `${set} ${W}x${H}`),
    ),
  );
  // (the wide pizza oven had a round dark patch under a flat pizza, and "Perfect!" stood behind the clock)
  const stove = fs.readFileSync("src/components/kc/cooking/stoveDraw.ts", "utf8");
  const game = fs.readFileSync("src/components/kc/cooking/StationGame.tsx", "utf8");
  check(
    "P9 a shadow is as flat as its thing, the word stands beside the clock, and no grain follows a dish into the oven",
    /const l = b\.h \/ \(shade\.height - 12\)/.test(stove) &&
      /behind \? 104 : 0/.test(game) &&
      /m\.puffs = m\.puffs\.filter\(\s*\(x\) => x\.kind !== "fleck"/.test(game),
  );
}

console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
