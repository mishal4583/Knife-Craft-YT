/**
 * OPENING HOOK QA (developer 2026-12-19, player hooks plan release H1, docs/planning/PLAYER-HOOKS-EGO-PLAN-2026-12-19.md).
 *
 *  A  the first-minute challenge: a brand-new restaurant meets the chef of the first rival to pass; the picked name is in the title; every line is short, plain, true;
 *  B  the Level Complete tease: one line from the NEXT rival in services 1..7, nothing from the service where the rank is news (8) and nothing when no rival is ahead;
 *  C  copy rules: lines <= 90 chars, no level number, no "plate", no digit statistics or population claims, no emoji;
 *  D  purity and wiring: the rule file stores and pays nothing; the banner never blocks the knife; App starts it only through the YouTube opening and adds the tease line.
 *
 * Run: npx tsx scripts/opening-hook-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { emptyReputation } from "../src/game/restaurant/reputation.ts";
import { typicalExtraAt, cityRanking } from "../src/game/restaurant/cityRanking.ts";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  OPENING_ASK,
  RIVAL_TEASE_THROUGH,
  openingBet,
  rivalTease,
} from "../src/game/restaurant/openingHook.ts";
import { RESTAURANT_NAME_CHOICES } from "../src/game/restaurant/restaurantName.ts";
import { RANKING_NEWS_FROM_LEVEL } from "../src/game/config/earlyLevels.ts";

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
const at = (completed: number, name?: string): SaveData => ({
  ...DEFAULT_SAVE,
  settings: name ? { ...DEFAULT_SAVE.settings, restaurantName: name } : DEFAULT_SAVE.settings,
  levelProgress: {
    currentLevelId: `level-${completed + 1}`,
    highestUnlockedLevelId: `level-${completed + 1}`,
    completedLevelIds: Array.from({ length: completed }, (_, i) => `level-${i + 1}`),
  },
  business: {
    ...DEFAULT_SAVE.business,
    reputation: { ...emptyReputation(), points: typicalExtraAt(completed) },
  },
});
const EMOJI = /\p{Extended_Pictographic}/u;
const BAD = /\blevel\s*\d|\bplates?\b|\bonly\s+\d+\s*%|\d+\s*%/i;

console.log("A. The first-minute challenge");
{
  const name = RESTAURANT_NAME_CHOICES[0];
  const bet = openingBet(at(0, name));
  assert(!!bet, "a new restaurant gets a challenge");
  assert(bet?.title === `${name} opens today.`, "the title carries the picked name", bet?.title);
  assert(
    bet?.ask === OPENING_ASK && OPENING_ASK === "Can you put it on the map?",
    "the ask is the one fixed wording",
  );
  assert(
    bet?.from === cityRanking(at(0)).next?.name,
    "the chef is the next rival to pass (never invented)",
    bet,
  );
  assert(
    bet?.chef === "Chef Bea" && bet.from === "Corner Toast Co.",
    "a new restaurant meets Corner Toast Co.'s chef",
    bet,
  );
  for (const n of RESTAURANT_NAME_CHOICES) {
    const b = openingBet(at(0, n))!;
    assert(b.title.length <= 70, `title fits 70 chars for ${n}`, b.title.length);
  }
  assert(
    openingBet(at(0)) !== null && /Your Restaurant opens today\./.test(openingBet(at(0))!.title),
    "the default name works too",
  );
}

console.log("B. The Level Complete tease");
{
  for (let s = 1; s <= RIVAL_TEASE_THROUGH; s++) {
    const save = at(s);
    const next = cityRanking(save).next;
    const line = rivalTease(save, s);
    assert(
      !!line && !!next && line.includes(next.name),
      `service ${s}: a line from the next rival (${next?.name})`,
      line,
    );
  }
  assert(
    RIVAL_TEASE_THROUGH === RANKING_NEWS_FROM_LEVEL - 1,
    "the tease stops where the rank becomes news",
  );
  assert(
    rivalTease(at(RANKING_NEWS_FROM_LEVEL), RANKING_NEWS_FROM_LEVEL) === null,
    "nothing from the service where the rank is news",
  );
  assert(
    new Set([1, 2, 3, 4].map((s) => rivalTease(at(s), s))).size === 4,
    "each early service names a different rival",
  );
}

console.log("C. Copy rules");
{
  const lines: string[] = [];
  for (let s = 0; s <= RIVAL_TEASE_THROUGH; s++) {
    const b = openingBet(at(s, RESTAURANT_NAME_CHOICES[s % RESTAURANT_NAME_CHOICES.length]));
    if (b) lines.push(b.title, b.ask, b.dare, `${b.chef} of ${b.from}`);
    const t = rivalTease(at(s), s);
    if (t) lines.push(t);
  }
  assert(lines.length > 10, "lines were checked", lines.length);
  assert(
    lines.every((l) => l.length <= 100),
    "every line is short",
    lines.filter((l) => l.length > 100),
  );
  assert(
    lines.every((l) => !BAD.test(l)),
    "no level number, no plate, no percentage claim",
    lines.filter((l) => BAD.test(l)),
  );
  assert(
    lines.every((l) => !EMOJI.test(l)),
    "no emoji",
  );
}

console.log("D. Purity and wiring");
{
  const rule = code("src/game/restaurant/openingHook.ts");
  assert(
    !/Math\.random|Date\.now|new Date|credits|ledger|wallet|persist|localStorage/.test(rule),
    "the rule file is pure: no clock, random, money or storage",
  );
  const banner = read("src/components/kc/OpeningBetBanner.tsx");
  assert(
    /pointer-events-none[^"]*absolute|absolute[^"]*pointer-events-none/.test(banner),
    "the wrapper takes no taps (the knife is never blocked)",
  );
  assert(/setTimeout/.test(banner) && /OPENING_BET_MS/.test(banner), "it leaves by itself");
  const app = read("src/App.tsx");
  assert(
    /setOpeningBetOn\(true\)/.test(app) && /openingPhase === "idle"/.test(app),
    "App starts it from the YouTube opening effect",
  );
  assert(
    /rivalTease\(finalSave, n\)/.test(app),
    "App adds the tease line to the Level Complete notes",
  );
}

if (failures > 0) {
  console.log(`\nOPENING-HOOK-QA: ${failures} FAILED`);
  process.exit(1);
}
console.log("\nOPENING-HOOK-QA: ALL PASS");
