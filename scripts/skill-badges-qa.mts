/**
 * SKILL BADGES (developer 2026-11-29). What must hold:
 *  A  the nineteen badges of the reference, in its six groups, each with its painted layers;
 *  B  tiers earned once and kept, Reputation once a tier, no money, no perk;
 *  C  every count: what earns it and what does not (the Prep Cook's work earns none);
 *  D  nothing asks for a feature before the level that opens it; the hard ones are reachable;
 *  E  an old save is read once; the Wall of Fame holds three earned badges;
 *  F  the game reports every event, and no scoring file knows the badges exist.
 *
 *   npx tsx scripts/skill-badges-qa.mts
 */
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import {
  BADGES,
  BADGE_GROUPS,
  FIVE_SECONDS_MS,
  NIGHTMARE_PIECES,
  badgeById,
  badgeViews,
  badgesOf,
  frameFor,
  settleBadges,
  tierFor,
  tierReputation,
  togglePin,
  wallOf,
  withoutBadgeWelcome,
  withBadgeEvent,
  type BadgeEvent,
} from "../src/game/progression/skillBadges";
import { badgeCelebration } from "../src/game/progression/badgeCards";
import { emptyReputation, extraReputation } from "../src/game/restaurant/reputation";
import { DEFAULT_CHEF_RECORD } from "../src/game/restaurant/chefRecord";
import { CLEANING_FROM_LEVEL } from "../src/game/config/cleaningStart";
import { FRIDGE_SORT_FIRST_LEVEL, TARGETS, targetsFor } from "../src/game/business/fridgeSort";
import { HEALTH_INSPECTOR_FROM_LEVEL } from "../src/game/restaurant/healthInspector";
import { restaurantSystem } from "../src/game/restaurant/restaurantProgression";
import { staffHireFrom } from "../src/game/restaurant/staffRequirements";
import { STOCKROOM_FROM_LEVEL } from "../src/game/config/earlyLevels";
import { CAMPAIGN_RECIPES } from "../src/game/recipes/campaignRecipes";
import {
  INGREDIENTS,
  TECHNIQUES,
  requiredCutsFor,
  resolveTechniqueFor,
} from "../src/game/definitions";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown): void {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const fresh = (): SaveData => ({
  ...DEFAULT_SAVE,
  economyLedger: [],
  business: { ...DEFAULT_SAVE.business, reputation: emptyReputation() },
});
const record = (part: Partial<typeof DEFAULT_CHEF_RECORD>): SaveData => {
  const s = fresh();
  return { ...s, business: { ...s.business, chefRecord: { ...DEFAULT_CHEF_RECORD, ...part } } };
};
const n = (s: SaveData, key: string) => (badgesOf(s).n as Record<string, number>)[key] ?? 0;
const after = (s: SaveData, ...events: BadgeEvent[]) => events.reduce(withBadgeEvent, s);
const nextDay = (s: SaveData): SaveData => ({
  ...s,
  business: {
    ...s.business,
    calendar: { ...s.business.calendar, businessDay: s.business.calendar.businessDay + 1 },
  },
});

console.log("A. The nineteen, and the seven of mini-game mastery");
{
  const names = BADGES.map((b) => b.name).join("|");
  // RULE CHANGE (developer 2026-12-11, retention Batch 3, mini-game mastery): seven badges join the nineteen of the reference, after them (one for each of six
  // mini-games that keep a record, and the Game Master). The first nineteen are unchanged and in their order.
  const REFERENCE =
    "Blade Runner|Speed Slicer|Prep Pro|Spotless|Health Inspector's Favorite|Mise en Place|Inventory Master|Flow State|Cool Under Pressure|The Closer|Five-Second Rule|Oops, All Onions!|Dishwasher's Nightmare|Prep Cook Extraordinaire|Busy Owner|Kitchen Optimizer|Profit Booster|Service Streak|Kitchen Mogul";
  assert(
    BADGES.length === 26 &&
      new Set(BADGES.map((b) => b.id)).size === 26 &&
      names.startsWith(REFERENCE + "|") &&
      names.slice(REFERENCE.length + 1) ===
        "Shelf Master|Delivery Master|Fridge Sort Master|Sauce Master|Freshness Master|Parking Master|Game Master",
    "A1: the nineteen badges of the reference, in its order, then the seven mastery badges",
    names,
  );
  const per = BADGE_GROUPS.map((g) => BADGES.filter((b) => b.group === g.id).length).join();
  assert(
    BADGE_GROUPS.length === 6 && per === "4,3,5,3,4,7",
    "A2: its six groups hold 4 / 3 / 5 / 3 / 4 / 7 (3 / 2 / 2 / 3 / 3 / 6 before the mastery badges)",
    per,
  );
  const files = [
    ...BADGES.map((b) => `emblem-${b.emblem}`),
    "emblem-mystery",
    "frame-1",
    "frame-2",
    "frame-3",
    "frame-locked",
    "ribbon",
    "header",
    "wall",
    ...BADGE_GROUPS.map((g) => `group-${g.id}`),
  ];
  const missing = files.filter((f) => !fs.existsSync(`public/badges/${f}.webp`));
  assert(missing.length === 0, "A3: every picture a badge is made of is built", missing);
  assert(
    BADGES.every((b) => b.tiers.every((t, i) => i === 0 || t > b.tiers[i - 1]!)) &&
      BADGES.filter((b) => b.hidden).length === 3 &&
      BADGES.every((b) => b.tiers.length === (b.hidden ? 1 : 3)),
    "A4: three rising tiers each; the three hidden ones have one",
  );
}

console.log("B. Earned once, kept, Reputation only");
{
  const zero = settleBadges(fresh());
  assert(
    zero.earned.length === 0 && !!zero.save.business.badges,
    "B1: a new game holds none, and its record is started",
  );
  assert(settleBadges(zero.save).save === zero.save, "B2: nothing new: the very same save");
  const withRecord = (x: SaveData): SaveData => ({
    ...x,
    business: { ...x.business, badges: settleBadges(fresh()).save.business.badges! },
  });
  const s = settleBadges(withRecord(record({ quickClean: 10, masterful: 5 })));
  assert(
    badgesOf(s.save).got["speed-slicer"] === 2 &&
      badgesOf(s.save).got["prep-pro"] === 1 &&
      s.earned.length === 3 &&
      extraReputation(s.save) - extraReputation(record({ quickClean: 10, masterful: 5 })) ===
        5 + 10 + 5,
    "B3: each tier reached is earned with its Reputation (+5 / +10 / +15)",
    [s.earned, extraReputation(s.save)],
  );
  assert(
    settleBadges(s.save).earned.length === 0 &&
      extraReputation(settleBadges(s.save).save) === extraReputation(s.save),
    "B4: once: a second reading gives nothing more",
  );
  const lost = {
    ...s.save,
    business: { ...s.save.business, chefRecord: { ...DEFAULT_CHEF_RECORD } },
  };
  assert(
    badgesOf(settleBadges(lost).save).got["speed-slicer"] === 2,
    "B5: a tier once earned is kept when the record behind it falls",
  );
  assert(
    s.save.credits === DEFAULT_SAVE.credits && s.save.economyLedger.length === 0,
    "B6: no money moves",
  );
  const all = BADGES.reduce(
    (t, b) => t + b.tiers.reduce((x, _v, i) => x + tierReputation(b, i + 1), 0),
    0,
  );
  assert(
    all === 690 && tierReputation(badgeById("prepcook-extraordinaire")!, 3) === 0,
    "B7: 690 Reputation in all (480 + 7 mastery badges x 30); the Prep Cook's own badge gives none",
    all,
  );
  const card = badgeCelebration(s.earned);
  assert(
    !!card && card.kind === "badge" && /3 new badges/.test(card.title) && card.lines.length <= 4,
    "B8: several earned at once share one card, short enough for a phone (four lines at most)",
    card,
  );
  assert(
    frameFor(BADGES[0]!, 0) === "frame-locked" &&
      frameFor(BADGES[0]!, 2) === "frame-2" &&
      frameFor(badgeById("oops-all-onions")!, 1) === "frame-3",
    "B9: grey until earned, then bronze / silver / gold; a hidden one is gold",
  );
}

console.log("C. The counts");
{
  const s = fresh();
  assert(
    n(after(s, { kind: "dish", score: 90, perfectRun: 11 }), "blade") === 11 &&
      n(
        after(
          s,
          { kind: "dish", score: 90, perfectRun: 11 },
          { kind: "dish", score: 90, perfectRun: 4 },
        ),
        "blade",
      ) === 11 &&
      after(s, { kind: "dish", score: 100, perfectRun: 30, byCook: true }) === s,
    "C1: Blade Runner keeps the best run; the Prep Cook's dish counts for nothing",
  );
  const sorted: BadgeEvent = {
    kind: "fridge-sort",
    stars: 3,
    allRight: true,
    wrongPlaces: 0,
    done: true,
    msLeft: 20_000,
  };
  assert(
    n(after(s, sorted), "mise") === 1 &&
      n(after(s, { ...sorted, allRight: false }), "mise") === 0 &&
      n(after(s, { ...sorted, done: false }), "mise") === 0 &&
      n(after(s, { ...sorted, wrongPlaces: 3 }), "onions") === 1 &&
      n(after(s, { ...sorted, wrongPlaces: 2 }), "onions") === 0,
    "C2: Mise en Place needs a whole round with no mistake; the onions need three wrong places",
  );
  const shelves = (msLeft: number, done = true): BadgeEvent => ({
    kind: "stockroom",
    stars: 2,
    done,
    msLeft,
    timeMs: 60_000,
  });
  assert(
    n(after(s, shelves(30_000)), "inventory") === 1 &&
      n(after(s, shelves(29_999)), "inventory") === 0 &&
      n(after(s, shelves(40_000, false)), "inventory") === 0,
    "C3: Inventory Master: all stocked with half the clock left",
  );
  const five = (msLeft: number) => n(after(s, { kind: "timed-win", msLeft }), "five");
  assert(
    five(FIVE_SECONDS_MS) === 1 &&
      five(1) === 1 &&
      five(FIVE_SECONDS_MS + 1) === 0 &&
      five(0) === 0,
    "C4: Five-Second Rule: a win with 1-5 seconds left",
  );
  assert(
    n(after(s, { kind: "clean", dirtyBefore: NIGHTMARE_PIECES }), "dishes") === 1 &&
      n(after(s, { kind: "clean", dirtyBefore: NIGHTMARE_PIECES - 1 }), "dishes") === 0 &&
      n(after(s, { kind: "clean" }), "dishes") === 0,
    "C5: Dishwasher's Nightmare: a washing that starts with the big pile",
  );
  const cut: BadgeEvent = { kind: "dish", score: 90, perfectRun: 0 };
  const wipe: BadgeEvent = { kind: "clean" };
  const day = after(s, cut, sorted, wipe);
  assert(
    n(day, "flow") === 1 &&
      n(after(day, cut, sorted, wipe), "flow") === 1 &&
      n(after(nextDay(day), cut, sorted, wipe), "flow") === 2 &&
      n(after(s, cut, sorted), "flow") === 0 &&
      n(after(s, cut, wipe, sorted), "flow") === 1 &&
      n(after(nextDay(after(s, cut, sorted)), wipe), "flow") === 0 &&
      n(after(s, { ...cut, score: 40 }, sorted, wipe), "flow") === 0,
    "C6: Flow State: all three in ONE game day, once a day; a weak cut does not count",
  );
  const service = (over: Partial<Extract<BadgeEvent, { kind: "service" }>>): BadgeEvent => ({
    kind: "service",
    stars: 5,
    doorGuests: 3,
    walkedOut: 0,
    allClean: true,
    byCook: false,
    lastOfDay: false,
    ...over,
  });
  assert(
    n(after(s, service({})), "cool") === 1 &&
      n(after(s, service({ doorGuests: 0 })), "cool") === 0 &&
      n(after(s, service({ walkedOut: 1 })), "cool") === 0 &&
      n(after(s, service({ allClean: false })), "cool") === 0 &&
      n(after(s, service({ byCook: true })), "cool") === 0 &&
      n(after(s, service({ lastOfDay: true })), "closer") === 1 &&
      n(after(s, service({ lastOfDay: true, walkedOut: 2 })), "closer") === 0,
    "C7: Cool Under Pressure needs a busy door; The Closer the day's last service, nobody leaving",
  );
  const run = after(
    s,
    service({}),
    service({ stars: 4 }),
    service({ stars: null }),
    service({}),
    service({ stars: 3 }),
    service({}),
  );
  assert(
    n(run, "streak") === 3 && badgesOf(run).run === 1,
    "C8: Service Streak counts four stars or more in a row and keeps the best; a service with no report neither adds nor breaks",
    [n(run, "streak"), badgesOf(run).run],
  );
  assert(
    n(after(s, { kind: "prep-cook-job" }, { kind: "prep-cook-job" }), "prepcook") === 2,
    "C9: the Prep Cook's jobs are counted for his own badge",
  );
  const earned = {
    ...s,
    economy: {
      ...s.economy,
      lifetime: { "service-revenue": 1_000_000, "rewarded-ad": 99_000_000 },
    },
  } as SaveData;
  assert(
    badgeById("profit-booster")!.value(earned) === 10_000,
    "C10: Profit Booster counts the restaurant's earnings, not ad money",
    badgeById("profit-booster")!.value(earned),
  );
  const mogul = badgeById("kitchen-mogul")!;
  assert(
    tierFor(mogul, 24) === 0 &&
      tierFor(mogul, 25) === 1 &&
      tierFor(mogul, 40) === 2 &&
      tierFor(mogul, 49) === 3,
    "C11: Kitchen Mogul: the top 25, the top 10, then #1 of 50",
    mogul.tiers,
  );
}

console.log("D. Never ahead of its feature, and reachable");
{
  const needs: Record<string, number> = {
    spotless: restaurantSystem("dine-in").firstLevel,
    "inspector-favorite": HEALTH_INSPECTOR_FROM_LEVEL,
    "mise-en-place": FRIDGE_SORT_FIRST_LEVEL,
    "inventory-master": STOCKROOM_FROM_LEVEL,
    "flow-state": Math.max(CLEANING_FROM_LEVEL, FRIDGE_SORT_FIRST_LEVEL),
    "cool-under-pressure": restaurantSystem("dine-in").firstLevel,
    "the-closer": restaurantSystem("restaurant-day").firstLevel,
    "oops-all-onions": FRIDGE_SORT_FIRST_LEVEL,
    "dishwasher-nightmare": restaurantSystem("dine-in").firstLevel,
    "prepcook-extraordinaire": staffHireFrom("prep-cook"),
    "service-streak": restaurantSystem("dine-in").firstLevel,
  };
  const early = Object.entries(needs).filter(([id, level]) => badgeById(id)!.opensAt < level);
  assert(early.length === 0, "D1: no badge opens before its feature", early);
  const locked = badgeViews(fresh(), 1).filter((v) => v.badge.opensAt > 1);
  assert(
    locked.length > 5 && locked.every((v) => v.locked),
    "D2: below its level a badge is locked (the screen then says only what opens it)",
  );
  const words = BADGES.flatMap((b) => b.tiers.map((t) => b.ask(t)));
  assert(
    words.every((w) => w.length <= 80 && !/\bplates?\b/i.test(w)),
    "D3: short asks, and none says plate (it reads as plates to wash)",
    words.filter((w) => w.length > 80 || /\bplates?\b/i.test(w)),
  );
  const cuts = Object.values(
    CAMPAIGN_RECIPES as unknown as Record<
      string,
      { components: { ingredientId: string; technique: string }[] }
    >,
  ).map((r) =>
    r.components.reduce((t, c) => {
      const ingredient = INGREDIENTS[c.ingredientId as keyof typeof INGREDIENTS];
      const technique = TECHNIQUES[c.technique as keyof typeof TECHNIQUES];
      if (!ingredient || !technique) return t;
      const resolved = resolveTechniqueFor(technique, ingredient);
      return resolved.interactionMode === "cut" ? t + requiredCutsFor(resolved) : t;
    }, 0),
  );
  assert(
    cuts.filter((c) => c >= 15).length > 100,
    "D4: Blade Runner's 15 in one dish is reachable: most dishes have 15 cuts or more",
    cuts.filter((c) => c >= 15).length,
  );
  assert(
    targetsFor([], FRIDGE_SORT_FIRST_LEVEL).length >= 4 && TARGETS.length >= 4,
    "D5: three wrong places exist from the first Fridge Sort",
  );
}

console.log("E. Old saves and the Wall of Fame");
{
  const old = record({ quickClean: 30, masterful: 100 });
  assert(!old.business.badges, "E1: (setup) a save from before badges has no record of them");
  const read = settleBadges(old);
  assert(
    read.earned.length === 0 &&
      badgesOf(read.save).welcome === 2 &&
      !badgesOf(withoutBadgeWelcome(read.save)).welcome &&
      withoutBadgeWelcome(fresh()).business.badges === undefined &&
      !badgesOf(settleBadges(fresh()).save).welcome,
    "E1b: the first reading shows no card for each; it leaves one message to be told once (never for a new game)",
    badgesOf(read.save),
  );
  assert(
    badgesOf(read.save).got["speed-slicer"] === 3 && badgesOf(read.save).got["prep-pro"] === 3,
    "E2: what its records show is earned at the first reading",
  );
  let s = read.save;
  s = togglePin(s, "blade-runner");
  assert(badgesOf(s).pins.length === 0, "E3: an unearned badge cannot be pinned");
  s = {
    ...s,
    business: { ...s.business, badges: { ...badgesOf(s), got: { a: 1, b: 1, c: 1, d: 1 } } },
  };
  for (const id of ["a", "b", "c", "d"]) s = togglePin(s, id);
  assert(badgesOf(s).pins.join() === "a,b,c", "E4: the wall holds three", badgesOf(s).pins);
  assert(togglePin(s, "b").business.badges!.pins.join() === "a,c", "E5: and a pin comes off");
  const garbage = {
    ...fresh(),
    business: {
      ...fresh().business,
      badges: { v: 1, got: { x: 99 }, n: { blade: -4 }, pins: 7 } as never,
    },
  };
  assert(
    badgesOf(garbage).got["x"] === 3 &&
      n(garbage, "blade") === 0 &&
      badgesOf(garbage).pins.length === 0,
    "E6: a damaged record reads safely",
  );
}

console.log("G. The wall fills itself until the player chooses (developer 2026-12-07)");
{
  const holding = (got: Record<string, number>, extra: object = {}) => ({
    ...fresh(),
    business: {
      ...fresh().business,
      badges: { ...badgesOf(fresh()), got, ...extra },
    },
  });
  const wall = (s: ReturnType<typeof fresh>) => wallOf(badgesOf(s)).join();
  const four = holding({
    "speed-slicer": 1,
    "prep-pro": 3,
    "busy-owner": 2,
    "prepcook-extraordinaire": 3,
  });
  assert(
    wall(four) === "prep-pro,prepcook-extraordinaire,busy-owner" &&
      badgesOf(four).pins.length === 0,
    "G1: the best three hang by themselves: gold first (the Prep Cook's badge behind a gold of equal tier), then silver; nothing is stored",
    wall(four),
  );
  assert(
    wall(holding({ "dishwasher-nightmare": 1, "busy-owner": 2, "prep-pro": 3 })) ===
      "prep-pro,dishwasher-nightmare,busy-owner",
    "G2: a hidden badge hangs between gold and silver",
  );
  assert(
    wall(holding({ "speed-slicer": 1 })) === "speed-slicer" && wall(fresh()) === "",
    "G3: fewer than three, or none, hang as they are",
  );
  const better = holding({ ...badgesOf(four).got, "speed-slicer": 3 });
  assert(wall(better).startsWith("speed-slicer,prep-pro"), "G4: a better medal takes its place");
  const mine = togglePin(four, "speed-slicer");
  assert(
    wall(mine) === "prep-pro,prepcook-extraordinaire,speed-slicer" &&
      badgesOf(mine).chosen === true,
    "G5: pinning while the wall is automatic swaps out the least fine one, and the wall is now the player's",
    wall(mine),
  );
  const later = holding({ ...badgesOf(mine).got, "service-streak": 3 }, badgesOf(mine));
  const kept = {
    ...later,
    business: {
      ...later.business,
      badges: { ...badgesOf(later), got: { ...badgesOf(mine).got, "service-streak": 3 } },
    },
  };
  assert(wall(kept) === wall(mine), "G6: a chosen wall never changes by itself", wall(kept));
  const down = togglePin(four, "prep-pro");
  const empty = togglePin(togglePin(down, "prepcook-extraordinaire"), "busy-owner");
  assert(
    wall(down) === "prepcook-extraordinaire,busy-owner" && wall(empty) === "",
    "G7: taking one down keeps the others, and a wall emptied by the player stays empty",
    [wall(down), wall(empty)],
  );
  assert(
    wall(holding(badgesOf(four).got, { pins: ["speed-slicer"] })) === "speed-slicer",
    "G8: a wall pinned before this change stays as it was",
  );
}

console.log("F. Wired in, and no perk");
{
  const app = fs.readFileSync("src/App.tsx", "utf8");
  assert(
    // RULE CHANGE (developer 2026-12-11, retention Batch 4): the line is now `badged`, and the Collection mementos are settled from it in the same write
    /const badged = RESTAURANT_MODE \? settleBadges\(trackPaigeTasks\(paid\)\)\.save : paid;/.test(
      app,
    ),
    "F1: every save write reads the badges, so an award is in the same save as what earned it",
  );
  const kinds = [
    "dish",
    "fridge-sort",
    "stockroom",
    "timed-win",
    "clean",
    "service",
    "prep-cook-job",
  ];
  const unsent = kinds.filter((k) => !app.includes(`kind: "${k}"`));
  assert(unsent.length === 0, "F2: the app reports every kind of event", unsent);
  assert(
    /perfectRun: perfectRow\.current\.best/.test(
      fs.readFileSync("src/components/kc/game/Preparation.tsx", "utf8"),
    ),
    "F3: the cutting screen reports the longest run of Perfect cuts",
  );
  const scoring = [
    "src/game/CutEvaluator.ts",
    "src/game/scenes/PreparationScene.ts",
    "src/game/definitions.ts",
    "src/game/economy/EconomyLedger.ts",
  ].filter((f) => /skillBadges|badgesOf/.test(fs.readFileSync(f, "utf8")));
  assert(
    scoring.length === 0,
    "F4: no cutting, scoring or money file reads a badge (no perks)",
    scoring,
  );
  assert(
    !/Math\.random|Date\.now|new Date\(|appendLedgerEntry|\.credits\b|window\./.test(
      fs.readFileSync("src/game/progression/skillBadges.ts", "utf8"),
    ),
    "F5: the rules use no dice, clock, money or window",
  );
}

console.log(failures ? `SKILL BADGES QA: ${failures} FAILURE(S)` : "SKILL BADGES QA: ALL PASS");
process.exit(failures ? 1 : 0);
