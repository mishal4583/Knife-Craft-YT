/**
 * DARE REWARD QA (developer 2026-12-03, a Playgama player report: "in the game nothing displays or no rewards are given when a dare is complete").
 * A won dare was saved and paid (Reputation = daresWon x REPUTATION.DARE, and a step on the "dares won" badge ladder), but only a small line on the Knife Report and a news
 * line at the end of the service told it, and the reward was never named. What this guards:
 *   A. the reward is real and is what the card says: one more dare won = REPUTATION.DARE more Reputation, and a badge ladder step at each tier
 *   B. the card names the dare, the Reputation, the count, how many more for the next badge, and promises no money
 *   C. every kind of dare win (a plate, a service, a day) queues a card, the card shows after any other card and the level notice, and closing it shows the next one
 *   D. the Knife Report and the Kitchen row name the reward too
 * Run: npx tsx scripts/dare-reward-qa.mts
 */
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { dareCelebration } from "../src/game/restaurant/celebrations.ts";
import { DARE_TITLES } from "../src/game/progression/achievements.ts";
import { REPUTATION, derivedReputation } from "../src/game/restaurant/reputation.ts";
import {
  DARES,
  advanceDareOnDay,
  advanceDareOnPlate,
  advanceDareOnService,
  dareToday,
} from "../src/game/restaurant/skillChallenges.ts";
import { chefRecordOf } from "../src/game/restaurant/chefRecord.ts";

let failures = 0;
const assert = (ok: boolean, text: string, detail?: unknown) => {
  if (ok) console.log(`  ok  ${text}`);
  else {
    failures += 1;
    console.log(
      `  FAIL ${text}${detail === undefined ? "" : "\n       " + JSON.stringify(detail).slice(0, 400)}`,
    );
  }
};
const read = (p: string) => fs.readFileSync(p, "utf8");
const withDares = (n: number): SaveData =>
  ({
    ...DEFAULT_SAVE,
    business: { ...DEFAULT_SAVE.business, chefRecord: { daresWon: n } },
  }) as SaveData;

console.log("A. the reward is real");
{
  assert(REPUTATION.DARE > 0, "A1: a dare pays Reputation", REPUTATION.DARE);
  assert(
    derivedReputation(withDares(3)) - derivedReputation(withDares(2)) === REPUTATION.DARE,
    "A2: one more dare won = exactly REPUTATION.DARE more Reputation",
  );
  assert(
    Object.keys(DARE_TITLES).length >= 3,
    "A3: the dares-won badge ladder has tiers the card can point at",
    DARE_TITLES,
  );
}

console.log("B. what the card says");
{
  const tiers = Object.keys(DARE_TITLES)
    .map(Number)
    .sort((a, b) => a - b);
  const first = dareCelebration({
    title: "No Mercy Prep",
    reputation: REPUTATION.DARE,
    daresWon: 1,
    nextBadgeAt: tiers[0] ?? null,
  });
  const text = [first.title, ...first.lines, first.paige].join(" | ");
  assert(
    first.kind === "dare" && first.title === "Dare won!",
    "B1: a card of its own kind, titled 'Dare won!'",
  );
  assert(
    first.lines.some((l) => l.includes("No Mercy Prep")),
    "B2: it names the dare",
    first.lines,
  );
  assert(
    first.lines.some((l) => l.includes(`+${REPUTATION.DARE} Reputation`)),
    "B3: it names the reward (+Reputation)",
    first.lines,
  );
  assert(
    first.lines.some((l) => /1 dare won/.test(l)),
    "B4: it counts the dares won (1 dare, not 1 dares)",
    first.lines,
  );
  assert(
    /more for the next badge/.test(first.lines.join(" ")) || tiers[0] === 1,
    "B5: it says how many more are needed for the next badge",
    first.lines,
  );
  const top = dareCelebration({
    title: "x",
    reputation: REPUTATION.DARE,
    daresWon: 99,
    nextBadgeAt: null,
  });
  assert(
    !/more for the next badge/.test(top.lines.join(" ")),
    "B6: at the top of the ladder there is no 'more for the next badge'",
  );
  assert(
    !/\$|cash|money|coin/i.test(text),
    "B7: no money is promised (a dare pays Reputation and badges)",
    text,
  );
  assert(
    first.lines.every((l) => l.length <= 60) && first.paige.length <= 70,
    "B8: short lines (the short-copy rule)",
  );
}

console.log("C. the card is queued and shown");
{
  const app = read("src/App.tsx");
  assert(
    /useState<string\[\]>\(\[\]\)/.test(app) && /\[dareCards, setDareCards\]/.test(app),
    "C1: a queue of dares won, not yet told",
  );
  assert(
    /dareWinsRef\.current = \[\.\.\.dareWinsRef\.current, dareWon\.title\];[\s\S]{0,160}setDareCards/.test(
      app,
    ),
    "C2: a plate dare queues its card (persist)",
  );
  assert(
    /function noteDareWin\(dare: Dare\) \{[\s\S]{0,260}setDareCards/.test(app),
    "C3: a service or day dare queues its card (noteDareWin)",
  );
  assert(
    /\(celebration \?\? dareCard\) && !levelRewardNotice && !storyEvent && screen !== "gameplay"/.test(
      app,
    ),
    "C4: shown after any other card, the level notice and the story, never over a plate",
  );
  assert(
    /celebration \? setCelebration\(null\) : setDareCards\(\(cards\) => cards\.slice\(1\)\)/.test(
      app,
    ),
    "C5: closing it shows the next one",
  );
  assert(
    /daresWon: chefRecordOf\(save\)\.daresWon/.test(app) &&
      /reputation: REPUTATION\.DARE/.test(app),
    "C6: the card reads the real count and the real reward",
  );
}

console.log("D. the report and the Kitchen row");
{
  const prep = read("src/components/kc/game/Preparation.tsx");
  const kitchen = read("src/components/kc/Kitchen.tsx");
  assert(
    /won \? ` \+\$\{REPUTATION\.DARE\} Reputation` : ""/.test(prep),
    "D1: a won dare names its reward on the Knife Report",
  );
  assert(
    /Dare won! \+\{REPUTATION\.DARE\} Reputation/.test(kitchen),
    "D2: the Kitchen's dare row names it too",
  );
}

console.log(
  "E. every dare (the three Level 5 ones too) moves no money; an old build's dare still resolves",
);
{
  const DAY = "2026-12-11";
  const accepted = (id: string, progress = 0) =>
    ({
      ...chefRecordOf(DEFAULT_SAVE),
      challenge: { day: DAY, id, state: "accepted", progress },
    }) as ReturnType<typeof chefRecordOf>;
  const win = (id: string, hook: string) => {
    const rec = accepted(id, 0);
    const lvl = 40;
    // every goal is reached by feeding the right number of winning steps
    const goal = DARES.find((d) => d.id === id)!.goal;
    let cur = rec;
    let won = null as unknown;
    for (let i = 0; i < goal; i++) {
      const r =
        hook === "plate"
          ? advanceDareOnPlate(cur, DAY, lvl, { score: 100, cuts: 8, ms: 20_000, chaos: true })
          : hook === "service"
            ? advanceDareOnService(cur, DAY, lvl, { spotless: true })
            : advanceDareOnDay(cur, DAY, lvl, { noWaste: true });
      cur = r.rec;
      won = r.won;
    }
    return { rec: cur, won };
  };
  const before = DEFAULT_SAVE;
  const bad: string[] = [];
  for (const d of DARES) {
    const r = win(d.id, d.hook);
    const after = {
      ...before,
      business: { ...before.business, chefRecord: r.rec },
    } as SaveData;
    const dRep = derivedReputation(after) - derivedReputation(before);
    if (
      !r.won ||
      after.credits !== before.credits ||
      after.economyLedger.length !== before.economyLedger.length ||
      dRep !== REPUTATION.DARE
    )
      bad.push(`${d.id}: won=${!!r.won} rep=${dRep}`);
  }
  assert(
    bad.length === 0,
    "E1: winning each of the nine dares pays exactly REPUTATION.DARE and changes neither the wallet nor the ledger",
    bad,
  );
  const engine = read("src/game/restaurant/skillChallenges.ts").replace(/\/\*[\s\S]*?\*\//g, "");
  assert(
    !/economy\/wallet|EconomyLedger|debitWallet|creditWallet|appendLedgerEntry|credits/.test(
      engine,
    ),
    "E2: the dare engine cannot move money (it imports no wallet or ledger and never names credits)",
  );
  // an in-progress dare written by the build before Level 5 started (the ids never changed) still resolves
  const old = accepted("no-mercy", 4);
  const finished = advanceDareOnPlate(old, DAY, 12, { score: 90, cuts: 8, ms: 30_000 });
  assert(
    !!finished.won && finished.rec.daresWon === old.daresWon + 1,
    "E3: an old save's accepted dare (4 of 5) is won by the next Clean plate and counted once",
  );
  assert(
    dareToday(old, DAY, 4) === null && dareToday(old, "2026-12-12", 12)?.status === "offered",
    "E4: below Level 5 an old accepted dare is ignored, and the next day it is simply offered again",
  );
  const noChallenge = { ...chefRecordOf(DEFAULT_SAVE) } as ReturnType<typeof chefRecordOf>;
  delete (noChallenge as { challenge?: unknown }).challenge;
  assert(
    dareToday(noChallenge, DAY, 12)?.status === "offered",
    "E5: a record with no dare state at all (an old save) is offered one",
  );
}

console.log(failures ? `\nDARE REWARD QA: ${failures} FAILURE(S)` : "\nDARE REWARD QA: ALL PASS");
process.exit(failures ? 1 : 0);
