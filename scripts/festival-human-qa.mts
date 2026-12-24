/**
 * FESTIVAL DIFFICULTY FOR PEOPLE (developer 2026-12-24: "very hard to score three stars in the first burger festival itself ... challenging as well as satisfying";
 * docs/planning/FESTIVAL-DIFFICULTY-PLAN-2026-12-24.md). Three human-like players (scripts/festival-human.ts) play all 45 stages with NO power-up, no ad and no help.
 *
 *  A  three stars stay in a band: the first festivals are nearly sure for an average player, the last are a real challenge but never hopeless
 *  B  an average player WINS almost always; a skilled one always has a fair chance of three stars
 *  C  a newcomer wins the first festivals, and gets there in the others with the free help after two losses
 *
 * Run: npx tsx scripts/festival-human-qa.mts   (one part of six, to run them side by side: ... 0 6)
 */
import { easedPace, ASSIST_MAX_OTHER } from "../src/game/festival/assist.ts";
import { FESTIVAL_EVENTS, paceOfStage } from "../src/game/festival/events.ts";
import { humanRates } from "./festival-human.ts";

const N = 24;
const part = Number(process.argv[2] ?? 0);
const parts = Number(process.argv[3] ?? 1);
let failures = 0;
const check = (ok: boolean, label: string) => {
  if (!ok) failures++;
  if (!ok) console.log(`FAIL: ${label}`);
};
/** [lowest, highest] three-star rate of an average player, then the lowest of a skilled one, by festival. */
const band = (e: number): { avg: [number, number]; skilled: number } =>
  e <= 2
    ? { avg: [0.9, 1], skilled: 0.95 }
    : e <= 4
      ? { avg: [0.75, 1], skilled: 0.95 }
      : e <= 7
        ? { avg: [0.5, 1], skilled: 0.9 }
        : e <= 9
          ? { avg: [0.35, 0.95], skilled: 0.85 }
          : e <= 12
            ? { avg: [0.2, 0.9], skilled: 0.7 }
            : { avg: [0.08, 0.8], skilled: 0.6 };
const pc = (x: number) => `${Math.round(x * 100)}`.padStart(3);
FESTIVAL_EVENTS.forEach((event, i) =>
  [1, 2, 3].forEach((stage) => {
    if ((i * 3 + stage) % parts !== part) return;
    const at = `${event.number}.${stage}`;
    const pace = paceOfStage(event, stage);
    const r = humanRates(event, stage, pace, N, ["newcomer", "average", "skilled"]);
    const want = band(event.number);
    const helped = humanRates(event, stage, easedPace(pace, ASSIST_MAX_OTHER), N, [
      "newcomer",
    ]).newcomer;
    console.log(
      `${at.padStart(4)}  win/3* newcomer ${pc(r.newcomer.win)}/${pc(r.newcomer.three)}  average ${pc(r.average.win)}/${pc(r.average.three)}  skilled ${pc(r.skilled.win)}/${pc(r.skilled.three)}  newcomer with help wins ${pc(helped.win)}`,
    );
    check(
      r.average.three >= want.avg[0] && r.average.three <= want.avg[1] + 1e-9,
      `A ${at}: an average player's three stars ${pc(r.average.three)}% outside ${want.avg.map(pc).join("-")}%`,
    );
    check(r.average.win >= 0.85, `B ${at}: an average player wins only ${pc(r.average.win)}%`);
    check(
      r.skilled.three >= want.skilled,
      `B ${at}: a skilled player's three stars ${pc(r.skilled.three)}%`,
    );
    check(
      event.number > 2 || r.newcomer.win >= 0.9,
      `C ${at}: a newcomer wins only ${pc(r.newcomer.win)}%`,
    );
    check(
      event.number > 1 || r.newcomer.three >= 0.7,
      `C ${at}: a newcomer's three stars ${pc(r.newcomer.three)}%`,
    );
    check(helped.win >= 0.6, `C ${at}: with the free help a newcomer wins only ${pc(helped.win)}%`);
  }),
);
console.log(failures ? `\nFESTIVAL HUMAN QA: ${failures} FAILED` : "\nFESTIVAL HUMAN QA: ALL PASS");
process.exit(failures ? 1 : 0);
