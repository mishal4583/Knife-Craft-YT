/**
 * CAR PARK QA (developer 2026-11-15: the guests' cars and the neighbour's share one lot; tap a clear vehicle and it drives out).
 * business/carPark.ts.
 *
 *  A  Every lot is solvable BY CONSTRUCTION: 500 seeds per tier, each solved by the real solver, no overlap, in bounds, the vehicle count
 *     of the tier, few vehicles free at the start and a long enough chain (the difficulty), the same seed is the same lot, some vehicles
 *     are the neighbour's (grey / white), and one lot takes well under a second.
 *  B  The moves: a blocked vehicle does not leave, a free one does, a tow removes any one vehicle and the lot stays solvable.
 *  C  Stars: 0 honks 3, 1 honk 2, 2 honks 1, a tow costs one star (a cleared lot keeps at least one), 3 honks 0.
 *  D  The routine and the save: locked below Level 15, the last step of the day, once a business day, never the Prep Cook's (RULE CHANGE
 *     2026-12-27), and a round moves no money, no stock and no ledger entry.
 *  F  The vehicles (developer 2026-12-27): 39 kinds in four true sizes, each with its picture; hardly two alike in a lot; the day's theme; the emergency vehicle
 *     (from Level 22) can ALWAYS be got out in time, which is proved by playing it; the lot on its side is the same puzzle.
 *
 * Run: npx tsx scripts/car-park-qa.mts   (CARPARK_QA_SEEDS=50 for a quick run)
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE } from "../src/game/SaveManager.ts";
import { flowSteps, PREP_COOK_STEPS } from "../src/game/business/deliveryFlow.ts";
import {
  CAR_PARK_FIRST_LEVEL,
  CAR_PARK_STRIKES,
  CAR_PARK_TIERS,
  autoCarPark,
  blockersFor,
  canLeave,
  carParkDue,
  carParkTowAdAvailable,
  withCarParkTowAd,
  spendCarParkAdTow,
  carParkStateOf,
  finishCarPark,
  generateLot,
  carParkTierAt,
  isLotCleared,
  leave,
  lotFor,
  mustLeaveFirst,
  nearestBlocker,
  solve,
  starsFor,
  towVehicle,
  turnedLot,
  CAR_PARK_EMERGENCY_LEVEL,
  type CarParkLot,
} from "../src/game/business/carPark.ts";
import {
  CAR_PARK_KIND_IDS,
  CAR_PARK_THEMES,
  kindOf,
} from "../src/game/business/carParkVehicles.ts";
import { secondFloorOf } from "../src/game/restaurant/secondFloor.ts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(`  ${cond ? "ok " : "FAIL"} ${msg}`);
  if (!cond) {
    failures++;
    if (detail !== undefined) console.log("       ", JSON.stringify(detail));
  }
}
const art = path.resolve(import.meta.dirname, "../public/business/carpark");
const SEEDS = Number(process.env.CARPARK_QA_SEEDS ?? 500);

function chainOf(lot: CarParkLot): number {
  const memo = new Map<string, number>();
  const depth = (id: string): number => {
    const known = memo.get(id);
    if (known !== undefined) return known;
    const deps = blockersFor(
      lot,
      lot.vehicles.find((v) => v.id === id)!,
    );
    const d = deps.length ? Math.max(...deps.map((x) => depth(x) + 1)) : 0;
    memo.set(id, d);
    return d;
  };
  return Math.max(0, ...lot.vehicles.map((v) => depth(v.id)));
}

console.log("A. Every lot is solvable, and as hard as its tier");
{
  const levels = CAR_PARK_TIERS.map((t) => t.from);
  // RULE CHANGE (developer 2026-11-28, "unlock the car park at level 12"; it was 15, the first tier's own level): Levels 12-14 play the same lot as 15.
  assert(
    CAR_PARK_FIRST_LEVEL === 12 &&
      levels[0]! >= CAR_PARK_FIRST_LEVEL &&
      JSON.stringify(carParkTierAt(CAR_PARK_FIRST_LEVEL)) ===
        JSON.stringify(carParkTierAt(levels[0]!)),
    "A0: the first tier covers the first Car Park level (12; it plays the first tier's lot until its own Level 15)",
  );
  for (const level of levels) {
    // RULE CHANGE (developer 2026-11-28): the game opens before the first tier's own level, and those levels play the first tier (as carParkTierAt does).
    const tier = CAR_PARK_TIERS.findLast((t) => t.from <= level) ?? CAR_PARK_TIERS[0]!;
    const bad: string[] = [];
    let slowest = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const t0 = performance.now();
      const lot = generateLot(level, seed);
      slowest = Math.max(slowest, performance.now() - t0);
      const taken = new Set<string>();
      let inBounds = true;
      let overlap = false;
      for (const v of lot.vehicles)
        for (let i = 0; i < v.length; i++) {
          const x = v.axis === "h" ? v.x + i : v.x;
          const y = v.axis === "v" ? v.y + i : v.y;
          if (x < 0 || y < 0 || x >= lot.cols || y >= lot.rows) inBounds = false;
          if (taken.has(`${x},${y}`)) overlap = true;
          taken.add(`${x},${y}`);
        }
      const free = lot.vehicles.filter((v) => blockersFor(lot, v).length === 0).length;
      const why: string[] = [];
      if (solve(lot)?.length !== lot.vehicles.length) why.push("unsolvable");
      if (!inBounds) why.push("out of bounds");
      if (overlap) why.push("overlap");
      if (lot.vehicles.length < tier.minVehicles || lot.vehicles.length > tier.maxVehicles)
        why.push(`count ${lot.vehicles.length}`);
      if (free < tier.minFree || free > tier.maxFree) why.push(`free ${free}`);
      if (chainOf(lot) < tier.chain) why.push(`chain ${chainOf(lot)}`);
      if (!lot.vehicles.some((v) => v.neighbor) || !lot.vehicles.some((v) => !v.neighbor))
        why.push("no neighbour / no guest");
      for (const v of lot.vehicles) {
        // RULE CHANGE (developer 2026-12-27): a vehicle is a KIND with its own picture and length, no longer a colour of one car, van or bus
        if (kindOf(v.kind)?.length !== v.length) why.push(`${v.kind} is not ${v.length} long`);
        if (!fs.existsSync(path.join(art, `v-${v.kind}.webp`))) why.push(`no picture ${v.kind}`);
      }
      if (JSON.stringify(lot) !== JSON.stringify(generateLot(level, seed)))
        why.push("not deterministic");
      if (why.length) bad.push(`seed ${seed}: ${why.join(", ")}`);
    }
    assert(
      bad.length === 0,
      `A${level}: ${SEEDS} lots at Level ${level} (${tier.cols}x${tier.rows}) are solvable, in bounds, in the vehicle range and hard enough (${bad.length} bad); slowest ${Math.round(slowest)} ms`,
      bad.slice(0, 5),
    );
    assert(slowest < 800, `A${level}t: a lot builds in well under a second`, slowest);
  }
  const lots = new Set(
    Array.from({ length: 40 }, (_, s) =>
      JSON.stringify(
        generateLot(32, s + 1).vehicles.map((v) => [v.x, v.y, v.length, v.axis, v.dir]),
      ),
    ),
  );
  assert(lots.size >= 38, "A9: different seeds are different lots, not mirrored copies", lots.size);
}

// RULE CHANGE (developer 2026-11-19: every mini-game climbs level by level like the rest, `difficultyRamp.ts`): vehicles, free vehicles and the chain
// move from one tier's values to the next tier's between their first levels.
console.log("A+. The ramp between tiers");
{
  const bad: string[] = [];
  for (const t of CAR_PARK_TIERS) {
    const at = carParkTierAt(t.from);
    if (
      at.minVehicles !== t.minVehicles ||
      at.maxVehicles !== t.maxVehicles ||
      at.minFree !== t.minFree ||
      at.maxFree !== t.maxFree ||
      at.chain !== t.chain
    )
      bad.push(`tier ${t.from} is not its own on its first level`);
  }
  let prev: ReturnType<typeof carParkTierAt> | null = null;
  const steps = Math.max(6, Math.floor(SEEDS / 50)); // 10 lots a level at the default 500 seeds
  for (let level = 15; level <= 91; level++) {
    const t = carParkTierAt(level);
    if (
      prev &&
      (t.minVehicles < prev.minVehicles ||
        t.maxVehicles < prev.maxVehicles ||
        t.minFree > prev.minFree ||
        t.maxFree > prev.maxFree ||
        t.chain < prev.chain)
    )
      bad.push(`level ${level} is easier than level ${level - 1}`);
    prev = t;
    for (let seed = 1; seed <= steps; seed++) {
      const lot = generateLot(level, seed);
      const free = lot.vehicles.filter((v) => blockersFor(lot, v).length === 0).length;
      if (
        solve(lot)?.length !== lot.vehicles.length ||
        lot.vehicles.length < t.minVehicles ||
        lot.vehicles.length > t.maxVehicles ||
        free < t.minFree ||
        free > t.maxFree ||
        chainOf(lot) < t.chain
      )
        bad.push(
          `level ${level} seed ${seed}: ${lot.vehicles.length} vehicles, ${free} free, chain ${chainOf(lot)}`,
        );
    }
  }
  assert(
    bad.length === 0,
    "A10: every level 15-91 builds solvable lots that meet the ramped numbers, and no level is easier than the one before",
    bad.slice(0, 5),
  );
  assert(
    new Set([15, 17, 19, 21].map((l) => carParkTierAt(l).maxVehicles)).size >= 3,
    "A11: Levels 15-21 really climb (it was one lot of 5-6 vehicles)",
  );
}

console.log("B. The moves");
{
  const lot = generateLot(22, 1);
  const blocked = lot.vehicles.find((v) => !canLeave(lot, v.id))!;
  const free = lot.vehicles.find((v) => canLeave(lot, v.id))!;
  assert(!!blocked && !!free, "B1: a lot has a blocked vehicle and a free one");
  assert(
    leave(lot, blocked.id) === lot,
    "B2: a blocked vehicle does not leave (the lot is unchanged)",
  );
  assert(
    leave(lot, free.id).vehicles.length === lot.vehicles.length - 1,
    "B3: a free vehicle drives out",
  );
  const towed = towVehicle(lot, blocked.id);
  assert(
    towed.vehicles.length === lot.vehicles.length - 1 && solve(towed) !== null,
    "B4: a tow removes a blocked vehicle and the lot stays solvable",
  );
  assert(
    towVehicle(lot, "nope").vehicles.length === lot.vehicles.length,
    "B5: a tow of nothing changes nothing",
  );
  let cleared = lot;
  for (const id of solve(lot)!) cleared = leave(cleared, id);
  assert(isLotCleared(cleared), "B6: playing the solver's order clears the lot");
}

console.log("C. Stars");
{
  assert(CAR_PARK_STRIKES === 3, "C0: three strikes");
  assert(
    starsFor(0, false) === 3 &&
      starsFor(1, false) === 2 &&
      starsFor(2, false) === 1 &&
      starsFor(3, false) === 0,
    "C1: no honk 3 stars, one 2, two 1, three honks 0",
  );
  assert(
    starsFor(0, true) === 2 && starsFor(1, true) === 1 && starsFor(2, true) === 1,
    "C2: a tow costs one star but a cleared lot keeps one",
  );
}

console.log("D. The routine and the save");
{
  // RULE CHANGE (developer 2026-11-28, business/requiredPlays.ts): this is the DAILY step, so the save has done every required first play.
  const save = (day: number, extra = {}) => ({
    ...DEFAULT_SAVE,
    business: {
      ...DEFAULT_SAVE.business,
      firstPlays: [
        "stockroom",
        "inspection",
        "fridge-sort",
        "fridge-check",
        "car-park",
        "kitchen-dispatch",
      ],
      festivals: {
        v: 1 as const,
        record: { burger: { plays: 3, wins: 3, best: 1, stars: 3, cleared: 3 } },
      },
      calendar: { ...DEFAULT_SAVE.business.calendar, businessDay: day },
      ...extra,
    },
  });
  assert(
    !flowSteps(save(3), CAR_PARK_FIRST_LEVEL - 1).some((s) => s.id === "carpark"),
    "D1: locked below Level 12",
  );
  const steps = flowSteps(save(3), CAR_PARK_FIRST_LEVEL);
  assert(
    steps.at(-1)?.id === "carpark" && steps.at(-1)?.to === "car-park",
    "D2: the last step of the opening routine, and it opens the Car Park",
    steps.map((s) => s.id),
  );
  const done = finishCarPark(save(3), 15, 0, false, 3);
  assert(
    !flowSteps(done, 15).some((s) => s.id === "carpark") && !carParkDue(done, 15),
    "D3: once a business day",
  );
  assert(
    carParkDue(save(4, { carPark: { doneDay: 3 } }), 15),
    "D4: due again the next business day",
  );
  assert(
    done.credits === DEFAULT_SAVE.credits &&
      done.business.inventory === DEFAULT_SAVE.business.inventory,
    "D5: a round moves no money and no stock",
  );
  assert(
    (done.economyLedger?.length ?? 0) === (DEFAULT_SAVE.economyLedger?.length ?? 0),
    "D6: no ledger entry",
  );
  const auto = autoCarPark(save(3));
  assert(
    auto.business.carPark?.doneDay === 3 && !auto.business.carPark?.stars,
    "D7: an ad's pass ends the step with no stars",
  );
  // RULE CHANGE (developer 2026-12-27, "dont add hire prep cook for festivals and parking game"): D8 / D9 had him clear the lot from Level 30
  assert(!PREP_COOK_STEPS.includes("carpark"), "D8: the Car Park is never the Prep Cook's job");
  assert(
    lotFor(save(3), 22).vehicles.length > 0 &&
      JSON.stringify(lotFor(save(3), 22)) === JSON.stringify(lotFor(save(3), 22)),
    "D10: today's lot is the same every time it is asked for",
  );
}

console.log("E. The tow ad, the once-a-day Hype and an unused tow (deep check 2026-11-27)");
{
  // a real player's counters: the four days closed before Level 10 leave calendar.businessDay behind restaurantDay.day for good
  const drifted = (calendarDay: number, restaurantDay: number) =>
    ({
      ...DEFAULT_SAVE,
      business: {
        ...DEFAULT_SAVE.business,
        calendar: { ...DEFAULT_SAVE.business.calendar, businessDay: calendarDay },
        restaurantDay: { ...DEFAULT_SAVE.business.restaurantDay, day: restaurantDay },
      },
    }) as typeof DEFAULT_SAVE;
  const today = drifted(3, 7);
  const watched = withCarParkTowAd(today);
  assert(
    carParkTowAdAvailable(today) && !carParkTowAdAvailable(watched),
    "E1: once the tow ad is watched it is not offered again that day, however far the two day counters are apart",
    { towAdDay: watched.business.carPark },
  );
  const tomorrow = {
    ...watched,
    business: {
      ...watched.business,
      calendar: { ...watched.business.calendar, businessDay: 4 },
      restaurantDay: { ...watched.business.restaurantDay!, day: 8 },
    },
  };
  assert(carParkTowAdAvailable(tomorrow), "E2: and it is offered again the next day");
  const app = fs.readFileSync(path.resolve(import.meta.dirname, "../src/App.tsx"), "utf8");
  assert(
    /persist\(withCarParkTowAd\(latest\)\)/.test(app) && !/towAdDay:/.test(app),
    "E3: the app stamps the ad only through the rules (never with calendar.businessDay)",
  );
  const once = finishCarPark(today, 22, 0, false, 3);
  const twice = finishCarPark(once, 22, 0, false, 3);
  assert(
    secondFloorOf(once).hype! > (secondFloorOf(today).hype ?? 0) &&
      secondFloorOf(twice).hype === secondFloorOf(once).hype &&
      twice.business.carPark!.rounds === 2,
    "E4: a second finish the same day counts the round but pays no second Hype",
    [secondFloorOf(today).hype, secondFloorOf(once).hype, secondFloorOf(twice).hype],
  );
  const game = fs.readFileSync(
    path.resolve(import.meta.dirname, "../src/components/kc/inventory/CarParkGame.tsx"),
    "utf8",
  );
  const retry = game.slice(game.indexOf("function retry()"), game.indexOf("function closeHowto()"));
  assert(
    /if \(bonusTowUsed\) setBonusTowAvailable\(false\);/.test(retry) &&
      /setBonusTowUsed\(false\);\s+setBonusTowAvailable\(true\);/.test(game),
    "E5: an unused ad tow stays after Restart; a granted one can always be used",
  );
  assert(
    /disabled=\{phase !== "playing" && phase !== "paused"\}/.test(game),
    "E6: Pause does nothing on the end cards (it could restart a cleared lot)",
  );

  // The ad's tow is the player's until it tows a car (developer 2026-11-28)
  const reloaded = JSON.parse(JSON.stringify(watched)) as typeof DEFAULT_SAVE;
  assert(
    carParkStateOf(today).towHeld === undefined && carParkStateOf(reloaded).towHeld === true,
    "E7: a watched tow is held in the save, and is still there after the game is closed",
    reloaded.business.carPark,
  );
  const nextDay = {
    ...reloaded,
    business: {
      ...reloaded.business,
      restaurantDay: { ...reloaded.business.restaurantDay!, day: 8 },
    },
  };
  assert(
    carParkStateOf(nextDay).towHeld === true &&
      carParkStateOf(finishCarPark(reloaded, 22, 0, true, 2)).towHeld === true &&
      carParkStateOf(autoCarPark(reloaded)).towHeld === true,
    "E8: a new day, a finished lot or the Prep Cook does not take an unused tow away",
  );
  const spent = spendCarParkAdTow(reloaded);
  assert(
    carParkStateOf(spent).towHeld === undefined &&
      !("towHeld" in spent.business.carPark!) &&
      !carParkTowAdAvailable(spent) &&
      spendCarParkAdTow(spent) === spent &&
      spendCarParkAdTow(today) === today &&
      spent.credits === reloaded.credits,
    "E9: using it removes it once; the same day offers no second ad, and no money moves",
    spent.business.carPark,
  );
  const junk = {
    ...today,
    business: { ...today.business, carPark: { towHeld: "yes" as unknown as boolean } },
  };
  assert(carParkStateOf(junk).towHeld === undefined, "E10: a damaged value holds no tow");
  assert(
    /useState\(\s*\(\) => carParkStateOf\(save\)\.towHeld === true,?\s*\)/.test(game) &&
      /setBonusTowUsed\(true\);\s+onAction\(\{ kind: "adTowSpent" \}\);/.test(game) &&
      /persist\(spendCarParkAdTow\(current\)\)/.test(app),
    "E11: the game starts with the saved tow and tells the app only when the ad's tow is used",
  );
}

console.log("F. The vehicles, the emergency and the lot on its side (developer 2026-12-27)");
{
  const of = (n: number) => CAR_PARK_KIND_IDS.filter((id) => kindOf(id).length === n).length;
  assert(
    CAR_PARK_KIND_IDS.length === 39 && of(1) === 7 && of(2) === 16 && of(3) === 8 && of(4) === 8,
    "F1: 39 kinds: 7 bikes, 16 cars, 8 vans, 8 long ones",
    [1, 2, 3, 4].map(of),
  );
  assert(
    CAR_PARK_KIND_IDS.every((id) => {
      const k = kindOf(id);
      return !!k.light !== !!(k.themes.length || k.neighbor);
    }),
    "F2: only an emergency vehicle has a blue light, and it never comes as an ordinary one",
  );
  const seeds = Math.max(20, Math.floor(SEEDS / 5));
  const bad: string[] = [];
  const themes = new Set<string>();
  const seen = new Set<string>();
  let lots = 0;
  let alike = 0;
  let withSos = 0;
  let from22 = 0;
  for (const level of [12, 15, 21, 22, 32, 45, 65, 91])
    for (let seed = 1; seed <= seeds; seed++) {
      const lot = generateLot(level, seed);
      const at = `level ${level} seed ${seed}`;
      lots++;
      themes.add(lot.theme!);
      lot.vehicles.forEach((v) => seen.add(v.kind));
      alike += lot.vehicles.length - new Set(lot.vehicles.map((v) => v.kind)).size;
      const lights = lot.vehicles.filter((v) => kindOf(v.kind).light);
      if (lights.length !== (lot.emergency ? 1 : 0))
        bad.push(`${at}: ${lights.length} blue lights`);
      if (level >= CAR_PARK_EMERGENCY_LEVEL) from22++;
      if (lot.emergency) {
        withSos++;
        const { id, within } = lot.emergency;
        if (level < CAR_PARK_EMERGENCY_LEVEL) bad.push(`${at}: an emergency too early`);
        if (canLeave(lot, id)) bad.push(`${at}: the emergency vehicle is free from the start`);
        // play it: only what is in its way leaves, one by one, then it drives out itself
        const first = new Set(mustLeaveFirst(lot, id));
        let now = lot;
        let count = 0;
        while (!canLeave(now, id)) {
          const next = now.vehicles.find((v) => first.has(v.id) && canLeave(now, v.id));
          if (!next) break;
          now = leave(now, next.id);
          count++;
        }
        if (!canLeave(now, id) || count + 1 > within)
          bad.push(`${at}: out as number ${count + 1}, allowed ${within}`);
        if (within >= lot.vehicles.length) bad.push(`${at}: it cannot be missed`);
      }
      const side = turnedLot(lot);
      if (
        side.cols !== lot.rows ||
        side.rows !== lot.cols ||
        lot.vehicles.some(
          (v, i) =>
            JSON.stringify(blockersFor(side, side.vehicles[i]!)) !==
            JSON.stringify(blockersFor(lot, v)),
        ) ||
        JSON.stringify(turnedLot(side)) !== JSON.stringify(lot)
      )
        bad.push(`${at}: on its side it is another puzzle`);
      for (const v of lot.vehicles) {
        const hit = nearestBlocker(lot, v);
        const all = blockersFor(lot, v);
        if (!!hit !== all.length > 0 || (hit && !all.includes(hit.id)))
          bad.push(`${at}: ${v.id} is shown the wrong vehicle in its way`);
      }
    }
  assert(
    !bad.length,
    `F3: ${lots} lots: one blue light at most, always out in time when played for it, never for nothing; on its side the same puzzle; a bump names a real blocker`,
    bad.slice(0, 5),
  );
  assert(
    themes.size === Object.keys(CAR_PARK_THEMES).length && seen.size === CAR_PARK_KIND_IDS.length,
    "F4: every theme and every kind comes",
    CAR_PARK_KIND_IDS.filter((id) => !seen.has(id)),
  );
  assert(alike / lots < 0.4, "F5: hardly ever two alike in one lot", alike / lots);
  assert(
    withSos / from22 > 0.5 && withSos / from22 < 0.8,
    "F6: from Level 22 about two lots in three have an emergency vehicle",
    withSos / from22,
  );
  const game = fs.readFileSync(
    path.resolve(import.meta.dirname, "../src/components/kc/inventory/CarParkGame.tsx"),
    "utf8",
  );
  assert(
    !/\p{Extended_Pictographic}/u.test(game.replace(/[★™©®]/gu, "")),
    "F7: no emoji in the game (painted pictures only)",
  );
  assert(
    /if \(gold\) \{\s*setGold\(false\);\s*return;/.test(game) &&
      /setSaved\(false\);\s*setGold\(false\);/.test(game),
    "F8: the golden heart takes one honk and is gone; Try again starts without it",
  );
}

console.log(failures ? `\nCAR PARK QA: ${failures} FAILURE(S)` : "\nCAR PARK QA: ALL PASS");
process.exit(failures ? 1 : 0);
