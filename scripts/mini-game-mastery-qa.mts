/**
 * MINI-GAME MASTERY QA (retention roadmap Batch 3, developer 2026-12-11). What must hold:
 *   A  six games with a record, each pinned to its game's own first level, each with its badge; nothing for the games that keep no record;
 *   B  the value is READ from the game's own record (no second count); Car Park reads total stars because its `perfect` is a resetting streak;
 *   C  badges: a tier pays Reputation once (+5 / +10 / +15), is kept when the record falls, and moves no money, stock or ledger entry;
 *   D  nothing asks for a locked game; the Game Master counts games, opens when all six are open, and its tiers are reachable;
 *   E  the Prep Cook's put-away never counts; Reputation markers stay far under the clamp (MOST_ONCE = 600, audit 2026-12-11 finding 8);
 *   F  the card chip is short, true, and absent for a locked game or one with no mastery; the sheet wires it.
 *
 * Run: npx tsx scripts/mini-game-mastery-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import {
  ALL_GAMES_FROM_LEVEL,
  MASTERY_GAMES,
  MASTERY_TIER_NAMES,
  gamesMastered,
  masteryLine,
  masteryOf,
  masteryShort,
  masteryTierFor,
  masteryViews,
} from "../src/game/progression/miniGameMastery";
import {
  BADGES,
  badgeById,
  badgeViews,
  badgesOf,
  settleBadges,
  tierReputation,
} from "../src/game/progression/skillBadges";
import { emptyReputation } from "../src/game/restaurant/reputation";
import {
  FRIDGE_SORT_FIRST_LEVEL,
  autoPutAway,
  fridgeSortOf,
} from "../src/game/business/fridgeSort";
import { STOCKROOM_FIRST_LEVEL } from "../src/game/business/stockroomSort";
import { INSPECTION_FIRST_LEVEL } from "../src/game/business/deliveryInspection";
import { FRIDGE_CHECK_FIRST_LEVEL } from "../src/game/restaurant/fridgeCheck";
import { SAUCE_FIRST_LEVEL } from "../src/game/business/sauceStation";
import { CAR_PARK_FIRST_LEVEL } from "../src/game/business/carPark";
import { MINI_GAMES } from "../src/game/business/miniGames";
import { FESTIVAL_EVENTS, FESTIVAL_STAGES } from "../src/game/festival/events";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown): void {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

const fresh = (): SaveData => ({
  ...structuredClone(DEFAULT_SAVE),
  economyLedger: [],
  business: { ...structuredClone(DEFAULT_SAVE.business), reputation: emptyReputation() },
});
/** A save whose record for one game holds `value` (the game's own field). */
function withRecord(id: string, value: number, base: SaveData = fresh()): SaveData {
  const b = { ...base.business };
  switch (id) {
    case "fridge-sort":
      b.fridgeSort = { ...(b.fridgeSort ?? {}), perfect: value };
      break;
    case "stockroom":
      b.stockroomSort = { ...(b.stockroomSort ?? {}), perfect: value };
      break;
    case "inspection":
      b.deliveryInspection = { ...(b.deliveryInspection ?? {}), perfect: value };
      break;
    case "fridge-check":
      b.fridgeCheck = { ...(b.fridgeCheck ?? {}), perfect: value };
      break;
    case "sauce":
      b.sauceStation = { ...(b.sauceStation ?? {}), perfect: value };
      break;
    case "car-park":
      b.carPark = { ...(b.carPark ?? {}), stars: value };
      break;
  }
  return { ...base, business: b };
}
const rep = (s: SaveData): number => s.business.reputation?.points ?? 0;

console.log("A. The games and their badges");
{
  const REAL: Record<string, number> = {
    "fridge-sort": FRIDGE_SORT_FIRST_LEVEL,
    stockroom: STOCKROOM_FIRST_LEVEL,
    inspection: INSPECTION_FIRST_LEVEL,
    "fridge-check": FRIDGE_CHECK_FIRST_LEVEL,
    sauce: SAUCE_FIRST_LEVEL,
    "car-park": CAR_PARK_FIRST_LEVEL,
  };
  assert(
    MASTERY_GAMES.length === 6 &&
      new Set(MASTERY_GAMES.map((g) => g.id)).size === 6 &&
      new Set(MASTERY_GAMES.map((g) => g.badgeId)).size === 6,
    "A1: six games, each with its own id and badge",
  );
  assert(
    MASTERY_GAMES.every((g) => g.firstLevel === REAL[g.id]),
    "A2: every game's first level is its own constant (the copy in miniGameMastery.ts is pinned)",
    MASTERY_GAMES.map((g) => [g.id, g.firstLevel, REAL[g.id]]),
  );
  assert(
    MASTERY_GAMES.every((g) =>
      MINI_GAMES.some((m) => m.id === g.id && m.firstLevel === g.firstLevel),
    ),
    "A3: each is a real entry of the Mini-games shelf, opening at the same level",
  );
  assert(
    MASTERY_GAMES.every(
      (g) => g.tiers[0] < g.tiers[1] && g.tiers[1] < g.tiers[2] && g.tiers[0] >= 1,
    ),
    "A4: three rising tiers, the first reachable by one round",
  );
  assert(
    !MASTERY_GAMES.some((g) => ["dessert-run", "kitchen-dispatch"].includes(g.id)) &&
      masteryOf("dessert-run") === undefined &&
      masteryShort(fresh(), "dessert-run") === null &&
      masteryLine(fresh(), "kitchen-dispatch") === null,
    "A5: Dessert Run and Unload the Van keep no record, so they have no mastery (needs the developer's approval of a nested field)",
  );
  assert(
    MASTERY_GAMES.every((g) => {
      const b = badgeById(g.badgeId);
      return (
        !!b &&
        b.name === g.name &&
        b.opensAt === g.firstLevel &&
        b.tiers.join() === g.tiers.join() &&
        !b.hidden &&
        !b.noReputation
      );
    }),
    "A6: each game has its skill badge with the same name, tiers and opening level",
  );
  assert(
    MASTERY_TIER_NAMES.join() === "Apprentice,Sous Chef,Master Chef",
    "A7: the tier names are the skill badges'",
  );
}

console.log("B. The value is read from the game's own record");
{
  const bad: string[] = [];
  for (const g of MASTERY_GAMES) {
    for (const v of [0, 1, g.tiers[1], g.tiers[2] + 5]) {
      const got = g.value(withRecord(g.id, v));
      if (got !== v) bad.push(`${g.id} ${v} -> ${got}`);
    }
    if (g.value(fresh()) !== 0) bad.push(`${g.id} empty`);
  }
  assert(bad.length === 0, "B1: every game's value is its saved count (0 when it has none)", bad);
  const car = withRecord("car-park", 20, {
    ...fresh(),
    business: { ...fresh().business, carPark: { stars: 20, perfect: 0 } },
  });
  assert(
    masteryOf("car-park")!.value(car) === 20 && masteryTierFor(masteryOf("car-park")!, 20) === 2,
    "B2: Car Park reads its total stars, so a broken three-star streak (perfect back to 0) takes nothing away",
  );
  assert(
    fridgeSortOf(withRecord("fridge-sort", 4)).perfect === 4,
    "B3: it reads the very field the game and its magnets use (no second count)",
  );
}

console.log("C. Badges: Reputation once a tier, kept, no money");
{
  const g = masteryOf("fridge-sort")!;
  const b = badgeById(g.badgeId)!;
  const s0 = fresh();
  const s1 = settleBadges(withRecord("fridge-sort", 1)).save;
  const s5 = settleBadges(withRecord("fridge-sort", 5, s1)).save;
  const again = settleBadges(s5);
  assert(
    badgesOf(s1).got[b.id] === 1 && rep(s1) - rep(s0) === tierReputation(b, 1),
    "C1: one 3-star round: Apprentice, +5 Reputation",
    { got: badgesOf(s1).got[b.id], rep: rep(s1) },
  );
  assert(
    badgesOf(s5).got[b.id] === 2 && rep(s5) - rep(s1) === tierReputation(b, 2),
    "C2: five rounds: Sous Chef, +10 more (not paid again for the first)",
  );
  assert(again.save === s5 || rep(again.save) === rep(s5), "C3: settling again pays nothing again");
  const lost = settleBadges(withRecord("fridge-sort", 0, s5)).save;
  assert(badgesOf(lost).got[b.id] === 2, "C4: a tier once earned is kept when the record falls");
  const top = settleBadges(withRecord("fridge-sort", 15, s5)).save;
  assert(
    badgesOf(top).got[b.id] === 3 && rep(top) - rep(s0) === 5 + 10 + 15,
    "C5: Master Chef at 15; 30 Reputation in all for the game, once",
  );
  const all = MASTERY_GAMES.reduce((s, game) => withRecord(game.id, game.tiers[2], s), fresh());
  const done = settleBadges(all).save;
  assert(
    done.credits === DEFAULT_SAVE.credits &&
      done.economyLedger.length === 0 &&
      JSON.stringify(done.inventory) === JSON.stringify(DEFAULT_SAVE.inventory),
    "C6: all six at Master Chef move no money, no ledger entry and no stock",
  );
  assert(
    rep(done) - rep(s0) === 7 * 30,
    "C7: the six games and the Game Master pay 30 Reputation each, 210 in all (once)",
    rep(done) - rep(s0),
  );
}

console.log("D. Nothing asks for a locked game; the Game Master");
{
  const bad: string[] = [];
  for (const g of MASTERY_GAMES) {
    const at = badgeViews(fresh(), g.firstLevel).find((v) => v.badge.id === g.badgeId)!;
    const fresher = badgeViews(fresh(), g.firstLevel - 1).find((v) => v.badge.id === g.badgeId)!;
    if (!fresher.locked) bad.push(`${g.id} not locked below its level`);
    if (at.locked) bad.push(`${g.id} locked at its level`);
    if (masteryViews(fresh(), g.firstLevel - 1).find((v) => v.game.id === g.id)!.locked !== true)
      bad.push(`${g.id} view not locked`);
  }
  assert(
    bad.length === 0,
    "D1: a mastery badge is locked below its game's level and open at it",
    bad,
  );
  const gm = badgeById("game-master")!;
  assert(
    ALL_GAMES_FROM_LEVEL === Math.max(...MASTERY_GAMES.map((g) => g.firstLevel)) &&
      gm.opensAt === ALL_GAMES_FROM_LEVEL &&
      gm.tiers.join() === "2,4,6",
    "D2: the Game Master opens when the last of the six games is open, and asks 2 / 4 / 6 games",
  );
  assert(
    gamesMastered(fresh()) === 0 &&
      gamesMastered(withRecord("sauce", 1)) === 1 &&
      gamesMastered(withRecord("car-park", 2)) === 0 &&
      gamesMastered(withRecord("car-park", 3, withRecord("sauce", 1))) === 2,
    "D3: it counts games with at least one tier (Car Park needs 3 stars)",
  );
  const six = MASTERY_GAMES.reduce((s, g) => withRecord(g.id, g.tiers[0], s), fresh());
  const settled = settleBadges(six).save;
  assert(
    badgesOf(settled).got["game-master"] === 3,
    "D4: every tier is reachable: one round in each of the six games is Master Chef of the Game Master",
    badgesOf(settled).got["game-master"],
  );
  const early = masteryViews(fresh(), 5)
    .filter((v) => !v.locked)
    .map((v) => v.game.id)
    .sort()
    .join();
  assert(
    early === "fridge-sort,inspection,stockroom",
    "D5: at Level 5 only the three games that are open ask for anything (Stock the Shelves, Check the Delivery, Fridge Sort)",
    early,
  );
}

console.log("E. The Prep Cook, and the Reputation clamp");
{
  const s = withRecord("fridge-sort", 4);
  assert(
    fridgeSortOf(autoPutAway(s)).perfect === 4,
    "E1: the Prep Cook's put-away (autoPutAway) leaves the three-star count alone",
  );
  const app = read("src/App.tsx");
  const autos = [...app.matchAll(/if \(action\.kind === "auto"\) \{([\s\S]*?)\n    \}/g)].map(
    (m) => m[1]!,
  );
  assert(
    autos.length >= 3 && autos.every((b) => !/finish|withBadgeEvent|notePraise/.test(b)),
    "E2: every Prep Cook 'auto' branch in the app only puts away: it never finishes a round, earns a badge event or Paige's praise",
    autos.length,
  );
  // Reputation's once-list keeps the last 600 markers (reputation.ts MOST_ONCE): all that can ever be written must stay far under it
  const badgeMarks = BADGES.reduce((t, b) => t + b.tiers.length, 0);
  const campaign = 91; // "svc:<level>"
  const festivals = FESTIVAL_EVENTS.length * (FESTIVAL_STAGES + 1);
  const total = badgeMarks + campaign + festivals;
  assert(
    total < 600 * 0.7,
    "E3: every once-only marker that can exist (badges, services, festivals) stays under 70 % of the 600 kept",
    { badgeMarks, campaign, festivals, total },
  );
}

console.log("F. The card chip");
{
  const bad: string[] = [];
  for (const g of MASTERY_GAMES)
    for (const v of [0, g.tiers[0], g.tiers[1] - 1, g.tiers[1], g.tiers[2], g.tiers[2] + 9]) {
      const chip = masteryShort(withRecord(g.id, v), g.id);
      if (!chip || chip.length > 24) bad.push(`${g.id} ${v}: ${chip}`);
    }
  assert(bad.length === 0, "F1: the chip is always there and at most 24 characters", bad);
  const g = masteryOf("sauce")!;
  assert(
    masteryShort(fresh(), "sauce") === "0 / 1" &&
      masteryShort(withRecord("sauce", 3), "sauce") === "Apprentice · 3 / 5" &&
      masteryShort(withRecord("sauce", 15), "sauce") === "Master Chef" &&
      masteryLine(withRecord("sauce", 3), "sauce") === `Apprentice · 3 / 5 ${g.unit}`,
    "F2: the chip reads 0 / 1, then 'Apprentice · 3 / 5', then 'Master Chef'",
  );
  const sheet = read("src/components/kc/MiniGamesSheet.tsx");
  assert(
    /masteryShort\(save, v\.entry\.id\)/.test(sheet) &&
      /v\.state === "locked" \? null/.test(sheet) &&
      /data-testid=\{`mg-mastery-\$\{entry\.id\}`\}/.test(sheet),
    "F3: the Mini-games sheet shows the chip for open games only",
  );
  assert(
    !/\b(hurry|last chance|only \d+ left|expires)\b/i.test(
      read("src/game/progression/miniGameMastery.ts"),
    ),
    "F4: no urgency or loss words",
  );
}

console.log(
  failures === 0
    ? "\nMINI-GAME MASTERY QA: ALL PASS"
    : `\nMINI-GAME MASTERY QA: ${failures} FAILED`,
);
process.exit(failures === 0 ? 0 : 1);
