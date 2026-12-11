/**
 * A TO-DO NEVER ASKS FOR WHAT THE PLAYER DOES NOT HAVE YET (bug report 2026-11-29: "it asks users to clean 8 plates but during that level the dish
 * washing is not even unlocked ... Check and verify these type issues won't repeat in future").
 *
 * The cause was not the level a dare opened at but its WORDS: "Cook 5 Clean plates in a row" (Clean is a cutting grade) reads as washing five plates.
 * So this suite reads every to-do the game gives, at every level, and fails on a word that speaks of a feature before that level has it, and on a
 * word that reads as another feature.
 *
 *  A  the dares: each is offered only where what wins it exists
 *  B  the dares' words: no "plate", no grade name that reads as a chore; a cutting dare says "cut" and names its grade
 *  C  every to-do at every level (Paige's checklist and tips, the guide's steps, the dares, the lines a dare adds to the Knife Report) speaks only of
 *     what is open
 *  D  the guard itself: it catches the words that were reported
 *
 * A NEW to-do text goes through C by itself when it comes from those sources. A NEW source of to-dos must be added to `todosAt`, and a NEW feature to
 * `FEATURE_WORDS`.  Run: npx tsx scripts/task-gating-qa.mts
 */
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { paigeChecklist, trackPaigeTasks } from "../src/game/restaurant/paigeTasks.ts";
import { ASSISTANT_BEATS } from "../src/game/restaurant/assistant.ts";
import { guideStepsApplying } from "../src/game/restaurant/restaurantGuide.ts";
import {
  DARES,
  DARES_FROM_LEVEL,
  advanceDareOnPlate,
  dareProgressText,
  dareReportLine,
  dareToday,
  eligibleDares,
  takeDare,
} from "../src/game/restaurant/skillChallenges.ts";
import { chefRecordOf } from "../src/game/restaurant/chefRecord.ts";
import { isSystemLive, restaurantSystem } from "../src/game/restaurant/restaurantProgression.ts";
import {
  DINE_IN_FROM_LEVEL,
  FRIDGE_FROM_LEVEL,
  SECOND_FLOOR_FROM_LEVEL,
} from "../src/game/config/earlyLevels.ts";
import { CLEANING_FROM_LEVEL } from "../src/game/config/cleaningStart.ts";
import { SAUCE_FIRST_LEVEL } from "../src/game/business/sauceStation.ts";
import { FRIDGE_CHECK_FIRST_LEVEL } from "../src/game/restaurant/fridgeCheck.ts";
import { FESTIVAL_FIRST_LEVEL } from "../src/game/festival/events.ts";
import { CAR_PARK_FIRST_LEVEL } from "../src/game/business/carPark.ts";
import { CRATE_FIRST_LEVEL } from "../src/game/business/crateDispatch.ts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  if (cond) console.log(`  ok  ${msg}`);
  else {
    failures++;
    console.log(`  FAIL ${msg}${detail === undefined ? "" : ` ${JSON.stringify(detail)}`}`);
  }
}

/** Words that speak of a feature, and the first level that has it. The first two are the words that were misread. */
const FEATURE_WORDS: readonly (readonly [RegExp, number, string])[] = [
  [/clean(ed|ing)?\s+(\S+\s+){0,2}(plates?|dish(es)?)\b/i, DINE_IN_FROM_LEVEL, "washing up"],
  [/\b(plates?|dish(es)?)\s+clean\b/i, DINE_IN_FROM_LEVEL, "washing up"],
  [/wash|\bsink\b|dirty (plate|dish|tableware)/i, DINE_IN_FROM_LEVEL, "washing up"],
  [/tableware|napkin|eat at tables|dine-in|\bspotless\b/i, DINE_IN_FROM_LEVEL, "the dining room"],
  [/\bcleaning (job|task|chore)/i, CLEANING_FROM_LEVEL, "cleaning"],
  [
    /spoil|expired|goes off|freshness/i,
    Math.min(FRIDGE_CHECK_FIRST_LEVEL, FRIDGE_FROM_LEVEL),
    "spoiling food",
  ],
  [/sauce station|make (today's )?sauce/i, SAUCE_FIRST_LEVEL, "the Sauce Station"],
  [/festival/i, FESTIVAL_FIRST_LEVEL, "the festival"],
  [/\bvan\b/i, CRATE_FIRST_LEVEL, "the van"],
  [/car park/i, CAR_PARK_FIRST_LEVEL, "the car park"],
  [/second floor|2nd floor/i, SECOND_FLOOR_FROM_LEVEL, "the second floor"],
  [/takeaway|take-away|parcel/i, restaurantSystem("takeaway").firstLevel, "takeaway"],
  [/\bmop\b|restroom|toilet/i, 14, "the restroom and the mop"],
];

const speaksTooSoon = (text: string, level: number): string | null => {
  const hit = FEATURE_WORDS.find(([words, from]) => level < from && words.test(text));
  return hit ? `speaks of ${hit[2]} (open from Level ${hit[1]})` : null;
};

const saveAt = (n: number, hired: boolean): SaveData => {
  const save = structuredClone(DEFAULT_SAVE) as SaveData;
  save.credits = 5_000_000;
  save.levelProgress = {
    ...save.levelProgress,
    currentLevelId: `level-${n}`,
    highestUnlockedLevelId: `level-${n}`,
    completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
  };
  save.business.assistant = { hired: true, seen: [], tipsOff: false };
  if (hired)
    save.business.staff = {
      ...save.business.staff,
      hiredRoles: ["server", "cashier", "line-cook", "prep-cook"],
    };
  return save;
};

/** A calendar day on which `id` is the dare at `level`. */
const dayOf = (id: string, level: number): string | null => {
  for (let d = 1; d <= 400; d++) {
    const key = `2027-${String(1 + (d % 12)).padStart(2, "0")}-${String(1 + (d % 28)).padStart(2, "0")}`;
    if (dareToday(chefRecordOf(saveAt(level, false)), key, level)?.dare.id === id) return key;
  }
  return null;
};

/** Every to-do the game gives a player at `level`: where it comes from, and its words. */
function todosAt(level: number): [string, string][] {
  const out: [string, string][] = [];
  for (const save of [saveAt(level, false), saveAt(level, true)]) {
    for (const task of paigeChecklist(trackPaigeTasks(save)).todo)
      out.push(["Paige's checklist", task.text]);
    for (const beat of ASSISTANT_BEATS) {
      if (!beat.when(save, level)) continue;
      for (const line of beat.lines) out.push([`Paige's tip ${beat.id}`, line.text]);
    }
    for (const step of guideStepsApplying(save))
      for (const value of Object.values(step))
        if (typeof value === "string" && value.includes(" ")) out.push([`guide ${step.id}`, value]);
  }
  for (const dare of eligibleDares(level))
    for (const words of [dare.title, dare.ask, dare.say, dare.unit])
      if (words) out.push([`dare ${dare.id}`, words]);
  return out;
}

console.log("A. A dare is offered only where what wins it exists");
{
  const needs: Record<string, "fridge-freshness" | "dine-in" | null> = {
    "no-mercy": null,
    "perfect-chef": null,
    "speed-demon": null,
    "zero-waste": "fridge-freshness",
    "clean-freak": "dine-in",
    // its surprises are not a restaurant system: they start after CHAOS.MIN_LEVEL, which skill-challenges-qa A1 holds the dare to
    "kitchen-chaos": null,
    // (developer 2026-12-11, retention Batch 2) three more that need only a cut dish, like the first three
    "clean-cut": null,
    "masterful-touch": null,
    "two-in-a-row": null,
  };
  const unknown = DARES.filter((d) => !(d.id in needs)).map((d) => d.id);
  assert(
    unknown.length === 0,
    "A1: every dare says here what it needs (a new dare must be added with its need)",
    unknown,
  );
  const early: string[] = [];
  for (let level = 1; level <= 91; level++)
    for (const dare of eligibleDares(level)) {
      const system = needs[dare.id];
      if (level < DARES_FROM_LEVEL || (system && !isSystemLive(system, level)))
        early.push(`${dare.id} at Level ${level}`);
    }
  assert(
    early.length === 0,
    "A2: no level offers a dare whose feature it does not have",
    early.slice(0, 6),
  );
}

console.log("B. The dares' words");
{
  const words = (d: (typeof DARES)[number]) => `${d.title} | ${d.ask} | ${d.say} | ${d.unit}`;
  const plates = DARES.filter((d) => /\bplates?\b/i.test(words(d))).map(
    (d) => `${d.id}: ${words(d)}`,
  );
  assert(
    plates.length === 0,
    'B1: no dare says "plate" (it reads as the dining room\'s plates, to be washed)',
    plates,
  );
  const cutting = DARES.filter((d) => d.hook === "plate").filter(
    (d) => !/^Cut\b/.test(d.ask) || !/“(Clean|Masterful)” grade/.test(d.ask),
  );
  assert(
    cutting.length === 0,
    "B2: a cutting dare starts with Cut and names its grade as a grade",
    cutting.map((d) => d.ask),
  );
}

console.log("C. Every to-do at every level speaks only of what is open");
{
  const found = new Map<string, number>();
  let read = 0;
  for (let level = 1; level <= 91; level++) {
    for (const [source, text] of todosAt(level)) {
      read++;
      const why = speaksTooSoon(text, level);
      if (why && !found.has(`${source}: "${text}" ${why}`))
        found.set(`${source}: "${text}" ${why}`, level);
    }
    for (const dare of eligibleDares(level)) {
      const day = dayOf(dare.id, level);
      if (!day) continue;
      const taken = takeDare(chefRecordOf(saveAt(level, false)), day, level);
      const plate = { score: 99, cuts: 12, ms: 20_000 };
      const after = advanceDareOnPlate(taken, day, level, plate).rec;
      const view = dareToday(after, day, level);
      for (const text of [
        dareReportLine(taken, day, level, plate),
        view && dareProgressText(view),
      ]) {
        if (!text) continue;
        read++;
        const why = speaksTooSoon(text, level);
        if (why) found.set(`dare ${dare.id} line: "${text}" ${why}`, level);
      }
    }
  }
  assert(
    read > 5000 && found.size === 0,
    `C1: all ${read} to-do texts of Levels 1-91 speak only of what that level has`,
    [...found].slice(0, 8).map(([what, level]) => `L${level} ${what}`),
  );
}

console.log("D. The guard catches what was reported");
{
  assert(
    !!speaksTooSoon("Cook 5 Clean plates in a row.", DARES_FROM_LEVEL) &&
      !!speaksTooSoon(
        "Think you're ready for this? Five clean plates, no slips.",
        DARES_FROM_LEVEL,
      ) &&
      !!speaksTooSoon("Clean 8 plates.", 8) &&
      !!speaksTooSoon("Wash the dishes.", 8) &&
      !speaksTooSoon("Wash the dishes.", DINE_IN_FROM_LEVEL) &&
      !speaksTooSoon("Cut 5 dishes in a row with a “Clean” grade or better.", DARES_FROM_LEVEL),
    "D1: the old dare's words fail at Level 6; washing words pass once there is washing; the new words pass",
  );
}

console.log(failures ? `\nTASK GATING QA: ${failures} FAILED` : "\nTASK GATING QA: ALL PASS");
process.exit(failures ? 1 : 0);
