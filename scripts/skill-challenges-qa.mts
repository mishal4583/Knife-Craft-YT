/**
 * SKILL CHALLENGES QA (the "Chef Pride" plan, Phase 3b, developer 2026-11-23: "you probably can't do this", optional daily dares).
 *
 *  A  the dares: five, unique, playful short copy, exact unlock levels (Level 6; Zero Waste with spoilage; Clean Freak with dine-in), none before Level 6;
 *  B  the pick: the same dare for the same calendar day, spread over the days, only from what is unlocked;
 *  C  opt-in: a dare is only OFFERED; taking it is a tap, "Not today" hides it; nothing moves until it is taken; a new day starts fresh;
 *  D  No Mercy Prep and Perfect Chef: plates in a row counted from taking it, a weaker plate breaks the run, the win is counted once;
 *  E  Speed Demon: one fair, quick, Clean plate;
 *  F  Clean Freak (a spotless service) and Zero Waste (a day with no spoiled stock) read only their own event and only when taken;
 *  G  the Knife Report line: the win, the run so far, a broken run; nothing when no dare is taken;
 *  H  nothing is paid: badge only (the dares ladder, reward 0), no ledger, the rule file is pure, no new top-level save field, a damaged state is clamped;
 *  M  a dare is only offered when the player's business day holds what it asks for (plates, surprise plates, a service, the closing), and the level-over card tells it;
 *  I  wiring: the plate, the service and the day close move the dare, the Kitchen row and its buttons, the marker on View Details, the Knife Report line.
 *
 * Run: npx tsx scripts/skill-challenges-qa.mts
 */
import { CHAOS } from "../src/game/kitchenChaos";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  DARES,
  DARES_FROM_LEVEL,
  advanceDareOnDay,
  advanceDareOnPlate,
  advanceDareOnService,
  dareById,
  dareReportLine,
  dareToday,
  declineDare,
  dareFits,
  eligibleDares,
  offerableDares,
  pickDare,
  takeDare,
  darePopupDue,
  markDarePopup,
} from "../src/game/restaurant/skillChallenges.ts";
import { dareOutlookAt, dayRangeOf } from "../src/game/restaurant/dareOutlook.ts";
import { LEVELS } from "../src/game/levels/levelDefinitions.ts";
import {
  DEFAULT_CHEF_RECORD,
  chefRecordOf,
  clampChefRecord,
  type ChefRecord,
} from "../src/game/restaurant/chefRecord.ts";
import { achievementsFor, collectableTotal } from "../src/game/progression/achievements.ts";
import {
  restaurantSystem,
  servicesForDayAt,
} from "../src/game/restaurant/restaurantProgression.ts";

const zwFrom = restaurantSystem("fridge-freshness").firstLevel;
const cfFrom = restaurantSystem("dine-in").firstLevel;

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${!cond && detail !== undefined ? ` ${JSON.stringify(detail).slice(0, 300)}` : ""}`,
  );
  if (!cond) failures++;
}
const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const code = (p: string) =>
  read(p)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
const D1 = "2026-11-23";
const D2 = "2026-11-24";
const plate = (score: number, ms = 20000, cuts = 12) => ({ score, cuts, ms });
/** A record that has taken a given dare today (set up by forcing the day's pick). */
function taken(id: string, level = 40, day = D1, progress = 0): ChefRecord {
  return { ...DEFAULT_CHEF_RECORD, challenge: { day, id, state: "accepted", progress } };
}

console.log("A. The dares");
{
  assert(
    // RULE CHANGE (developer 2026-11-29): a sixth dare, Kitchen Chaos (surprise orders in a row), from the level after CHAOS.MIN_LEVEL
    // RULE CHANGE (developer 2026-12-11, retention Batch 2): three more that fit a one-plate service (Clean Cut, Masterful Touch, Two in a Row), nine in all
    DARES.length === 9 &&
      new Set(DARES.map((d) => d.id)).size === 9 &&
      dareById("kitchen-chaos")!.fromLevel === CHAOS.MIN_LEVEL + 1,
    "A1: nine dares, each with its own id (Kitchen Chaos from the surprises' own first level)",
  );
  assert(
    DARES.every(
      (d) =>
        d.ask.split(/\s+/).length <= 14 && d.say.split(/\s+/).length <= 14 && d.say.length <= 70,
    ),
    "A2: short copy (14 words or fewer)",
  );
  const copy = DARES.flatMap((d) => [d.title, d.ask, d.say]);
  assert(
    copy.every((t) => !/\bonly\s+\d+\s*%|% of (chefs|players)|top\s+\d+\s*%/i.test(t)),
    "A3: no population claim",
  );
  assert(
    copy.every(
      (t) =>
        !/\b(stupid|idiot|loser|pathetic|useless|terrible|worthless|trash|garbage|noob|dumb|you can't|can't cook|fail)\b/i.test(
          t,
        ),
    ),
    "A4: playful, never an insult",
  );
  assert(
    DARES.filter((d) => ["no-mercy", "perfect-chef", "speed-demon"].includes(d.id)).every(
      (d) => d.fromLevel === DARES_FROM_LEVEL,
    ),
    "A5: the three plate dares open at Level 6",
  );
  assert(
    dareById("zero-waste")!.fromLevel === zwFrom && dareById("clean-freak")!.fromLevel === cfFrom,
    "A6: Zero Waste opens with spoilage (the fridge-and-freshness level), Clean Freak with dine-in",
  );
  assert(
    // RULE CHANGE (developer 2026-12-11): dares open at Level 5 (was 6), six of them (the three plate dares and the three new one-plate-friendly ones)
    eligibleDares(4).length === 0 && eligibleDares(5).length === 6,
    "A7: nothing before Level 5; six at Level 5",
  );
  assert(
    eligibleDares(zwFrom).length === 7 &&
      eligibleDares(Math.max(zwFrom, cfFrom, CHAOS.MIN_LEVEL + 1)).length === 9 &&
      eligibleDares(zwFrom - 1).length === 6,
    "A8: the others join at their systems' levels",
  );
  assert(
    DARES.every((d) => d.goal >= 1),
    "A9: every dare can be won",
  );
}

console.log("B. The pick");
{
  assert(pickDare(D1, 10)?.id === pickDare(D1, 10)?.id, "B1: the same day gives the same dare");
  assert(pickDare(D1, 4) === null, "B2: no dare before Level 5");
  const days = Array.from(
    { length: 90 },
    (_, i) => `2026-12-${String((i % 28) + 1).padStart(2, "0")}-${i}`,
  );
  const seen = new Set(days.map((d) => pickDare(d, 40)!.id));
  assert(seen.size === 9, "B3: over many days every unlocked dare comes up", [...seen]);
  // the Kitchen Chaos dare: only surprise orders count or break the run, and the Prep Cook's plates move no dare at all
  const chaos = taken("kitchen-chaos");
  const step = (rec: ChefRecord, p: { score: number; chaos?: boolean; byCook?: boolean }) =>
    advanceDareOnPlate(rec, D1, 40, { ...plate(p.score), ...p }).rec;
  const one = step(chaos, { score: 90, chaos: true });
  assert(
    one.challenge!.progress === 1 &&
      step(one, { score: 20 }).challenge!.progress === 1 &&
      step(one, { score: 20, chaos: true }).challenge!.progress === 0 &&
      step(step(one, { score: 90, chaos: true }), { score: 90, chaos: true }).challenge!.state ===
        "won",
    "B3b: Kitchen Chaos counts surprise orders in a row; a plain order neither counts nor breaks it",
    one.challenge,
  );
  assert(
    step(taken("no-mercy"), { score: 100, byCook: true }).challenge!.progress === 0 &&
      step(one, { score: 100, chaos: true, byCook: true }).challenge!.progress === 1 &&
      step(taken("no-mercy", 40, D1, 2), { score: 10, byCook: true }).challenge!.progress === 2,
    "B3c: a plate the Prep Cook cut moves no dare (developer 2026-11-29: the Prep Cook's work earns no Reputation)",
  );
  // RULE CHANGE (developer 2026-12-10): a dare is also only offered when the day holds what it asks for (section M). This check used to expect all
  // three plate dares before the spoilage level; "Cut 5 dishes in a row" is now left out on a day with fewer than five plates, so it expects the
  // plate dares THAT DAY CAN FINISH (a subset of the three), and still none of the locked ones.
  const lvl10 = new Set(days.map((d) => pickDare(d, zwFrom - 1)!.id));
  assert(
    !lvl10.has("zero-waste") &&
      !lvl10.has("clean-freak") &&
      lvl10.size >= 1 &&
      [...lvl10].every((id) => eligibleDares(zwFrom - 1).some((d) => d.id === id)),
    "B4: only what is unlocked (and finishable that day) is picked before the spoilage level",
    [...lvl10],
  );
  const counts = new Map<string, number>();
  for (const d of days) counts.set(pickDare(d, 40)!.id, (counts.get(pickDare(d, 40)!.id) ?? 0) + 1);
  assert(
    [...counts.values()].every((n) => n >= 6),
    "B5: no dare is starved (a spread, not a streak)",
    [...counts],
  );
}

console.log("C. Opt-in");
{
  const v0 = dareToday(DEFAULT_CHEF_RECORD, D1, 10)!;
  assert(v0.status === "offered" && v0.progress === 0, "C1: a dare is only offered");
  const plain = advanceDareOnPlate(DEFAULT_CHEF_RECORD, D1, 10, plate(99));
  assert(
    plain.rec === DEFAULT_CHEF_RECORD && plain.won === null,
    "C2: an offered dare does not move",
  );
  const t = takeDare(DEFAULT_CHEF_RECORD, D1, 10);
  assert(
    dareToday(t, D1, 10)?.status === "accepted" && dareToday(t, D1, 10)?.dare.id === v0.dare.id,
    "C3: taking it accepts that day's dare",
  );
  assert(takeDare(t, D1, 10) === t, "C4: taking it twice changes nothing");
  const d = declineDare(DEFAULT_CHEF_RECORD, D1, 10);
  assert(dareToday(d, D1, 10)?.status === "declined", "C5: 'Not today' hides it for the day");
  assert(
    takeDare(d, D1, 10) === d && advanceDareOnPlate(d, D1, 10, plate(99)).rec === d,
    "C6: a declined dare stays declined and moves nothing",
  );
  assert(
    dareToday(d, D2, 10)?.status === "offered" && dareToday(t, D2, 10)?.status === "offered",
    "C7: a new day starts fresh (offered again, nothing carried)",
  );
  assert(dareToday(DEFAULT_CHEF_RECORD, D1, 4) === null, "C8: no dare before Level 5");
  assert(
    declineDare(DEFAULT_CHEF_RECORD, D1, 4) === DEFAULT_CHEF_RECORD &&
      takeDare(DEFAULT_CHEF_RECORD, D1, 4) === DEFAULT_CHEF_RECORD,
    "C9: nothing to take or decline before Level 5",
  );
}

console.log("D. Plates in a row");
{
  let r = taken("no-mercy");
  for (let i = 1; i <= 4; i++) {
    const s = advanceDareOnPlate(r, D1, 40, plate(88));
    r = s.rec;
    assert(
      s.won === null && dareToday(r, D1, 40)!.progress === i,
      `D${i}: Clean plate ${i} counts (${i} of 5)`,
    );
  }
  const broken = advanceDareOnPlate(r, D1, 40, plate(80));
  assert(
    dareToday(broken.rec, D1, 40)!.progress === 0 && broken.won === null,
    "D5: a weaker plate breaks the run (back to 0)",
  );
  let w = taken("no-mercy", 40, D1, 4);
  const win = advanceDareOnPlate(w, D1, 40, plate(90));
  assert(
    win.won?.id === "no-mercy" &&
      win.rec.daresWon === 1 &&
      dareToday(win.rec, D1, 40)!.status === "won",
    "D6: the fifth Clean plate wins, once",
  );
  const again = advanceDareOnPlate(win.rec, D1, 40, plate(99));
  assert(again.rec === win.rec && again.won === null, "D7: a won dare does not win twice");
  let p = taken("perfect-chef");
  p = advanceDareOnPlate(p, D1, 40, plate(96)).rec;
  p = advanceDareOnPlate(p, D1, 40, plate(90)).rec; // Clean, not Masterful: breaks it
  assert(dareToday(p, D1, 40)!.progress === 0, "D8: a Clean plate breaks the Masterful run");
  for (let i = 0; i < 2; i++) p = advanceDareOnPlate(p, D1, 40, plate(97)).rec;
  const pw = advanceDareOnPlate(p, D1, 40, plate(95));
  assert(
    pw.won?.id === "perfect-chef" && pw.rec.daresWon === 1,
    "D9: the third Masterful plate wins",
  );
}

console.log("E. Speed Demon");
{
  const r = taken("speed-demon");
  const ok = advanceDareOnPlate(r, D1, 40, plate(90, 25000, 8));
  assert(ok.won?.id === "speed-demon", "E1: a Clean plate of 8 cuts in 25 s wins");
  assert(advanceDareOnPlate(r, D1, 40, plate(90, 31000, 8)).won === null, "E2: 31 s is too slow");
  assert(
    advanceDareOnPlate(r, D1, 40, plate(80, 20000, 8)).won === null,
    "E3: under Clean does not win",
  );
  assert(
    advanceDareOnPlate(r, D1, 40, plate(95, 20000, 5)).won === null,
    "E4: under 6 cuts does not win",
  );
  assert(
    advanceDareOnPlate(r, D1, 40, plate(95, 1500, 8)).won === null &&
      advanceDareOnPlate(r, D1, 40, plate(95, 0, 8)).won === null,
    "E5: an unknown or tiny time never wins",
  );
  const miss = advanceDareOnPlate(r, D1, 40, plate(70, 50000, 8));
  assert(
    miss.rec === r || dareToday(miss.rec, D1, 40)!.status === "accepted",
    "E6: a slow plate leaves it open (still accepted)",
  );
}

console.log("F. Service and day dares");
{
  const cf = taken("clean-freak");
  assert(
    advanceDareOnService(cf, D1, 40, { spotless: true }).won?.id === "clean-freak",
    "F1: a spotless service wins Clean Freak",
  );
  assert(
    advanceDareOnService(cf, D1, 40, { spotless: false }).won === null,
    "F2: a service that was not spotless does not",
  );
  assert(
    advanceDareOnService(taken("no-mercy"), D1, 40, { spotless: true }).won === null,
    "F3: a spotless service does nothing for another dare",
  );
  assert(
    advanceDareOnService(DEFAULT_CHEF_RECORD, D1, 40, { spotless: true }).won === null,
    "F4: nothing when no dare is taken",
  );
  const zw = taken("zero-waste");
  assert(
    advanceDareOnDay(zw, D1, 40, { noWaste: true }).won?.id === "zero-waste",
    "F5: a day with no spoiled stock wins Zero Waste",
  );
  assert(
    advanceDareOnDay(zw, D1, 40, { noWaste: false }).won === null,
    "F6: a day that spoiled stock does not win it (still open today)",
  );
  assert(
    advanceDareOnDay(taken("clean-freak"), D1, 40, { noWaste: true }).won === null,
    "F7: a clean day does nothing for another dare",
  );
  assert(advanceDareOnPlate(zw, D1, 40, plate(99)).rec === zw, "F8: plates do not move a day dare");
  assert(
    advanceDareOnDay(zw, D2, 40, { noWaste: true }).won === null,
    "F9: yesterday's dare is not today's",
  );
}

console.log("G. The Knife Report line");
{
  assert(
    dareReportLine(DEFAULT_CHEF_RECORD, D1, 40, plate(99)) === null,
    "G1: nothing when no dare is taken",
  );
  const r2 = taken("no-mercy", 40, D1, 2);
  assert(
    // RULE CHANGE (bug report 2026-11-29): "plates" read as plates to wash; the dare counts dishes
    dareReportLine(r2, D1, 40, plate(90)) === "Dare: 3 of 5 dishes in a row",
    "G2: the run so far",
    dareReportLine(r2, D1, 40, plate(90)),
  );
  assert(
    /^Dare: the run ended at 2\. Try again\?$/.test(dareReportLine(r2, D1, 40, plate(60)) ?? ""),
    "G3: a broken run says where it ended",
  );
  assert(
    dareReportLine(taken("no-mercy", 40, D1, 4), D1, 40, plate(90)) === "Dare won: No Mercy Prep!",
    "G4: the win",
  );
  assert(
    dareReportLine(taken("no-mercy", 40, D1, 0), D1, 40, plate(60)) === null,
    "G5: a weak plate at 0 says nothing",
  );
  assert(
    dareReportLine(taken("speed-demon"), D1, 40, plate(90, 20000, 9)) === "Dare won: Speed Demon!",
    "G6: the Speed Demon win",
  );
  assert(
    dareReportLine(taken("speed-demon"), D1, 40, plate(90, 45000, 9)) === null,
    "G7: a slow plate says nothing",
  );
  assert(
    dareReportLine(taken("clean-freak"), D1, 40, plate(99)) === null,
    "G8: a service dare says nothing at a plate",
  );
}

console.log("H. Nothing is paid");
{
  const src = code("src/game/restaurant/skillChallenges.ts");
  assert(
    !/credits|appendLedgerEntry|economyLedger|Math\.random|Date\.now|new Date|performance\.now|window\.|localStorage|fetch\(/.test(
      src,
    ),
    "H1: no wallet, ledger, clock, random or storage in the rule file",
  );
  const won = achievementsFor({
    ...DEFAULT_SAVE,
    business: { ...DEFAULT_SAVE.business, chefRecord: { ...DEFAULT_CHEF_RECORD, daresWon: 35 } },
  });
  const ladder = won.filter((a) => a.id.startsWith("ach-dares-"));
  assert(
    ladder.length === 4 && ladder.every((a) => a.reward === 0),
    "H2: the dares ladder is four badge tiers, reward 0",
    ladder.map((a) => `${a.id}:${a.reward}`),
  );
  assert(
    ladder.filter((a) => a.reached).length === 3 &&
      ladder.find((a) => a.id === "ach-dares-10")?.title === "Daredevil",
    "H3: 35 dares won earns three tiers (3, 10, 30)",
  );
  assert(
    collectableTotal({
      ...DEFAULT_SAVE,
      business: { ...DEFAULT_SAVE.business, chefRecord: { ...DEFAULT_CHEF_RECORD, daresWon: 100 } },
    }) === collectableTotal(DEFAULT_SAVE),
    "H4: winning dares adds nothing to collect",
  );
  const bad = clampChefRecord({
    challenge: { day: "yesterday", id: "x", state: "accepted", progress: 3 },
  });
  assert(bad.challenge === null, "H5: a damaged challenge state is dropped");
  const huge = clampChefRecord({
    challenge: { day: D1, id: "no-mercy", state: "accepted", progress: 99999 },
  });
  assert(huge.challenge?.progress === 99, "H6: progress is clamped");
  assert(
    chefRecordOf(DEFAULT_SAVE).challenge === null && chefRecordOf(DEFAULT_SAVE).daresWon === 0,
    "H7: an old save has no dare and no wins",
  );
  assert(!/skillChallenges/.test(code("src/game/SaveManager.ts")), "H8: no save field of its own");
  const s: SaveData = {
    ...DEFAULT_SAVE,
    business: { ...DEFAULT_SAVE.business, chefRecord: takeDare(DEFAULT_CHEF_RECORD, D1, 10) },
  };
  assert(
    JSON.stringify(Object.keys(s)) === JSON.stringify(Object.keys(DEFAULT_SAVE)),
    "H9: taking a dare adds no top-level save field",
  );
}

console.log("I. Wiring");
{
  const app = code("src/App.tsx");
  assert(
    /advanceDareOnPlate\(/.test(app) && /pendingRunRef\.current/.test(app),
    "I1: the finished plate moves the dare in the same save as its result",
  );
  assert(
    /advanceDareOnService\(/.test(app) && /Dare won: \$\{t\}/.test(app),
    "I2: a spotless service moves Clean Freak and the card names the dares won",
  );
  assert(
    (app.match(/closeDayDared\(/g) ?? []).length >= 3,
    "I3: both day-close sites go through closeDayDared (Zero Waste)",
    (app.match(/closeDayDared\(/g) ?? []).length,
  );
  assert(
    /onDare=\{handleDare\}/.test(app) &&
      /sendAnalyticsEvent\("dare_taken"/.test(app) &&
      /sendAnalyticsEvent\("dare_completed"/.test(app),
    "I4: the buttons are wired and measured",
  );
  assert(
    (app.match(/dareLine=\{dareLineFor\}/g) ?? []).length === 2,
    "I5: both Preparation mounts get the Knife Report line",
  );
  const kit = code("src/components/kc/Kitchen.tsx");
  assert(
    /data-testid="kitchen-dare"/.test(kit) &&
      /data-testid="kitchen-dare-take"/.test(kit) &&
      /data-testid="kitchen-dare-decline"/.test(kit),
    "I6: the dare row has its two buttons",
  );
  assert(
    /dareOffered && !orderCardExpanded \? "⚔ " : ""/.test(kit),
    "I7: View Details carries a marker while the dare is offered",
  );
  assert(
    // RULE CHANGE (bug report 2026-11-29): a third action, "close", puts the new dare popup away
    /onDare\?: \(action: "take" \| "decline" \| "close"\) => void/.test(kit) &&
      /\{\.\.\.\(onDare \? \{ onDare \} : \{\}\)\}/.test(code("src/ScreensRouter.tsx")),
    "I8: the router passes it to the Kitchen",
  );
  // The popup (developer's mock-up, 2026-11-29): once a day, at a calm moment, after the daily gift
  const day = "2026-11-29";
  const fresh = DEFAULT_CHEF_RECORD;
  const closed = markDarePopup(fresh, day);
  const popup = code("src/components/kc/DarePopup.tsx");
  assert(
    darePopupDue(fresh, day, 6) &&
      !darePopupDue(fresh, day, 4) &&
      !darePopupDue(closed, day, 6) &&
      darePopupDue(closed, "2026-11-30", 6) &&
      !darePopupDue(takeDare(fresh, day, 6), day, 6) &&
      !darePopupDue(declineDare(fresh, day, 6), day, 6) &&
      markDarePopup(closed, day) === closed,
    "I20: the popup is due once a day while the dare is on offer (from Level 5); closed, taken or declined it is not",
  );
  assert(
    dareToday(closed, day, 6)?.status === "offered" &&
      chefRecordOf({ business: { chefRecord: closed } } as never).darePopupDay === day &&
      chefRecordOf({ business: { chefRecord: { darePopupDay: "soon" } } } as never).darePopupDay ===
        "",
    "I21: closing it keeps the dare on offer; the day is saved with the chef record and a bad value is dropped",
  );
  assert(
    /Take the dare/.test(popup) &&
      /Not today/.test(popup) &&
      /data-testid="dare-popup-close"/.test(popup) &&
      /rivalPortraitPath/.test(popup) &&
      /const DARE_POPUP_DELAY_MS = (1[3-9]\d\d|[2-9]\d\d\d);/.test(kit) &&
      /!celebration/.test(code("src/App.tsx")),
    "I22: the popup has the chef's portrait, both buttons and a close, waits for the daily gift and never covers a celebration",
  );
  const prep = code("src/components/kc/game/Preparation.tsx");
  assert(
    /dareLine\?\.\(/.test(prep) && /id: "pride-dare"/.test(prep),
    "I9: the Knife Report shows the dare line",
  );
}

console.log("M. A dare is only offered when the player's day holds it (developer 2026-12-10)");
{
  const LAST = LEVELS.length;
  // the days tile the campaign: every level is in exactly one day, days follow each other, each as long as the schedule says
  let start = 1;
  let tiled = true;
  while (start <= LAST) {
    const [a, b] = dayRangeOf(start);
    const size = Math.min(servicesForDayAt(start).length, LAST - start + 1);
    if (a !== start || b - a + 1 !== size) tiled = false;
    for (let l = a; l <= b; l++) if (dayRangeOf(l)[0] !== a) tiled = false;
    start = b + 1;
  }
  assert(tiled, "M1: the business days tile Levels 1-91 exactly as the schedule says");

  const days = Array.from(
    { length: 60 },
    (_, i) => `2026-12-${String((i % 28) + 1).padStart(2, "0")}-${i}`,
  );
  let empty = 0;
  let unfit: string[] = [];
  for (let level = DARES_FROM_LEVEL; level <= LAST; level++) {
    const pool = offerableDares(level);
    if (!pool.length) empty++;
    const o = dareOutlookAt(level);
    for (const d of days) {
      const p = pickDare(d, level);
      if (!p || !dareFits(p, o) || p.fromLevel > level) unfit.push(`${level}:${p?.id}`);
    }
  }
  assert(empty === 0, "M2: every level from 6 to 91 has at least one dare it can offer");
  assert(
    unfit.length === 0,
    "M3: every dare ever offered fits the day it is offered in",
    unfit.slice(0, 5),
  );

  // the rules, one by one, on real levels
  const needs = (id: string, ok: (o: ReturnType<typeof dareOutlookAt>) => boolean) => {
    const bad: number[] = [];
    for (let level = DARES_FROM_LEVEL; level <= LAST; level++)
      if (
        offerableDares(level).some((d) => d.id === id) !==
        (ok(dareOutlookAt(level)) && eligibleDares(level).some((d) => d.id === id))
      )
        bad.push(level);
    return bad;
  };
  assert(
    needs("no-mercy", (o) => o.plates >= 5).length === 0,
    "M4: Cut 5 in a row is offered only on a day with at least five plates",
  );
  assert(
    needs("perfect-chef", (o) => o.plates >= 3).length === 0,
    "M5: Cut 3 in a row is offered only on a day with at least three plates",
  );
  assert(
    needs("kitchen-chaos", (o) => o.chaosPlates >= 3).length === 0,
    "M6: Kitchen Chaos is offered only with three surprise plates left (none in the gentle opening)",
  );
  const short = [...Array(LAST).keys()]
    .map((i) => i + 1)
    .filter((l) => l >= DARES_FROM_LEVEL && dareOutlookAt(l).plates < 5);
  assert(
    short.length > 0 && short.every((l) => !offerableDares(l).some((d) => d.id === "no-mercy")),
    "M7: such short days exist, and none of them is dared 5 in a row",
    short.slice(0, 6),
  );
  assert(
    dareOutlookAt(LAST).plates >= 1 && dareOutlookAt(LAST + 40).services >= 1,
    "M8: the last level and a level past the campaign still read a day (nothing breaks)",
  );

  // a dare already TAKEN stays the player's own: later levels' outlook never takes it away
  const mine = takeDare(DEFAULT_CHEF_RECORD, D1, 40);
  const picked = dareToday(mine, D1, 40)!.dare.id;
  const later = dareToday(mine, D1, 41);
  assert(
    later?.dare.id === picked && later.status === "accepted",
    "M9: a taken dare is kept when the day moves on",
  );

  // the level-over card tells the dare (App): a win with its reward, the run under way, and nothing leaks to the next level
  const app = code("src/App.tsx");
  assert(
    /dareNotes\?: string\[\]/.test(app) &&
      /Dare won: \$\{t\} · \+\$\{REPUTATION\.DARE\} Reputation/.test(app) &&
      /\.\.\.\(levelRewardNotice\.dareNotes \?\? \[\]\)/.test(app) &&
      /if \(!\(RESTAURANT_MODE && isFirstCompletion\)\) dareWinsRef\.current = \[\]/.test(app),
    "M10: the level-over card has the dare lines (first among its notes, with the Reputation paid), also without a shift card, and a replay's win is not carried to the next card",
  );
}

console.log(
  "N. The Daily Kitchen Challenge from Level 5 (developer 2026-12-11, retention Batch 2)",
);
{
  const LAST_L = LEVELS.length;
  // N1 the completability test: at every level a dare is offered, the day it is offered holds what it asks for
  const stuck: string[] = [];
  for (let l = DARES_FROM_LEVEL; l <= LAST_L; l++) {
    const outlook = dareOutlookAt(l);
    for (const d of offerableDares(l)) {
      const plateNeed = d.hook === "plate" && d.id !== "kitchen-chaos" ? d.goal : 0;
      if (outlook.plates < plateNeed)
        stuck.push(`L${l} ${d.id} needs ${plateNeed}, day has ${outlook.plates}`);
      if (d.id === "kitchen-chaos" && outlook.chaosPlates < d.goal) stuck.push(`L${l} chaos`);
      if (d.id === "clean-freak" && outlook.services < 1) stuck.push(`L${l} clean-freak`);
    }
  }
  assert(
    stuck.length === 0,
    "N1: every dare offered at every level 5-91 can be finished in the day it is offered",
    stuck.slice(0, 4),
  );
  // N2 the valley has a choice (audit 2026-12-11: before, only Speed Demon at Levels 6-9 and nothing at 5)
  const thin = [...Array(LAST_L - DARES_FROM_LEVEL + 1).keys()]
    .map((i) => i + DARES_FROM_LEVEL)
    .filter((l) => offerableDares(l).length < 3);
  assert(
    thin.length === 0,
    "N2: at least three different dares can be offered at every level from 5 to 91",
    thin.slice(0, 6),
  );
  assert(
    offerableDares(5).length >= 4 &&
      ["clean-cut", "masterful-touch", "two-in-a-row", "speed-demon"].every((id) =>
        offerableDares(5).some((d) => d.id === id),
      ),
    "N3: Level 5 offers Clean Cut, Masterful Touch, Two in a Row and Speed Demon",
    offerableDares(5).map((d) => d.id),
  );
  // N4 the new dares read the plate the way their words say
  const cut1 = advanceDareOnPlate(taken("clean-cut", 6), D1, 6, plate(70));
  const cut2 = advanceDareOnPlate(taken("clean-cut", 6), D1, 6, plate(90));
  const mas1 = advanceDareOnPlate(taken("masterful-touch", 6), D1, 6, plate(90));
  const mas2 = advanceDareOnPlate(taken("masterful-touch", 6), D1, 6, plate(97));
  assert(
    !cut1.won && cut2.won?.id === "clean-cut" && !mas1.won && mas2.won?.id === "masterful-touch",
    "N4: Clean Cut needs a Clean grade (85+), Masterful Touch a Masterful one (95+); a lower plate wins nothing",
  );
  const one = (): ChefRecord => taken("two-in-a-row", 6, D1, 1);
  const t1 = advanceDareOnPlate(taken("two-in-a-row", 6), D1, 6, plate(90));
  const t2 = advanceDareOnPlate(one(), D1, 6, plate(90));
  const t3 = advanceDareOnPlate(one(), D1, 6, plate(60));
  assert(
    !t1.won &&
      t1.rec.challenge?.progress === 1 &&
      t2.won?.id === "two-in-a-row" &&
      t3.rec.challenge?.progress === 0,
    "N5: Two in a Row counts Clean dishes in a row: one, then the second wins; a weaker dish resets it",
  );
  const cook = advanceDareOnPlate(taken("clean-cut", 6), D1, 6, { ...plate(99), byCook: true });
  assert(
    !cook.won && cook.rec.daresWon === 0,
    "N6: the Prep Cook's plate moves no new dare and wins nothing",
  );
  assert(
    cut2.rec.daresWon === 1 &&
      cut2.rec.challenge?.state === "won" &&
      advanceDareOnPlate(cut2.rec, D1, 6, plate(99)).won === null,
    "N7: a win counts once (daresWon + 1, the existing Reputation path) and a second clean dish the same day wins nothing more",
  );
  assert(
    DARES.filter((d) => ["clean-cut", "masterful-touch", "two-in-a-row"].includes(d.id)).every(
      (d) => !/plate/i.test(`${d.ask} ${d.say} ${d.title}`) && /grade/i.test(d.ask),
    ),
    "N8: the new dares never say plate and name the grade as a grade",
  );
}

console.log(
  failures === 0 ? "\nSKILL CHALLENGES QA: ALL PASS" : `\nSKILL CHALLENGES QA: ${failures} FAILED`,
);
process.exit(failures === 0 ? 0 : 1);
