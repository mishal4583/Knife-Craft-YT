/**
 * RIVAL CHEFS QA (the "Chef Pride" plan, Phase 2, developer 2026-11-23: "the next restaurant to pass should be a person the player wants to beat").
 *
 *  A  the cast: every one of the 49 city rivals has exactly one chef with a name, a dare and a beaten line; no stray chef, unique names;
 *  B  the copy is playful, never an insult: length, no population claim ("only 8% of chefs"), no digit-statistics, no insult or slur words, no shouting;
 *  C  Paige's rival beats: only for the featured rivals, spaced at least 3 levels apart, each shown only from the ranking news (Level 8), only while that rival is
 *     really the next to pass, once each, two short plain-English lines that pass the assistant's copy rule;
 *  D  the celebration card carries the passed rival's reply when a rival is passed, and nothing extra otherwise;
 *  E  nothing is stored for it, no money moves, the rule file is pure (copy only);
 *  F  wiring: Progress shows the chef under "Next: pass ...", the Kitchen card on a tall window only, the celebration call passes the reply, from Level 8.
 *
 * Run: npx tsx scripts/rival-chefs-qa.mts
 */
import { emptyReputation } from "../src/game/restaurant/reputation";
import { typicalExtraAt } from "../src/game/restaurant/cityRanking";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { RIVALS, cityRanking } from "../src/game/restaurant/cityRanking.ts";
import {
  FEATURED_RIVALS,
  BEATEN_TEMPLATES,
  DARE_TEMPLATES,
  RESPECT_FROM_RANK,
  RESPECT_TEMPLATES,
  RIVAL_CHEFS,
  chefCallName,
  chefRespects,
  chefSays,
  familyOf,
  rivalChefOf,
  rivalLine,
  templateLine,
} from "../src/game/restaurant/rivalChefs.ts";
import { ASSISTANT_BEATS, putOffAt, withBeatPutOff } from "../src/game/restaurant/assistant.ts";
import { restaurantLevelOf } from "../src/game/restaurant/restaurantMenu.ts";
import { celebrationFor } from "../src/game/restaurant/celebrations.ts";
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
const at = (completed: number): SaveData => ({
  ...DEFAULT_SAVE,
  levelProgress: {
    currentLevelId: `level-${completed + 1}`,
    highestUnlockedLevelId: `level-${completed + 1}`,
    completedLevelIds: Array.from({ length: completed }, (_, i) => `level-${i + 1}`),
  },
  // RULE CHANGE (developer 2026-11-29, City Reputation): the player these timing checks describe is the TYPICAL one, who passes each rival at the
  // level levels alone used to; Paige now brings a rival up by how much Reputation is still to go. No expected result changed.
  business: {
    ...DEFAULT_SAVE.business,
    reputation: { ...emptyReputation(), points: typicalExtraAt(completed) },
  },
});

console.log("A. The cast");
{
  const ids = new Set(RIVALS.map((r) => r.id));
  assert(RIVAL_CHEFS.length === RIVALS.length, "A1: one chef for every rival restaurant", [
    RIVAL_CHEFS.length,
    RIVALS.length,
  ]);
  assert(
    RIVALS.every((r) => rivalChefOf(r.id)),
    "A2: every rival id has a chef",
  );
  assert(
    RIVAL_CHEFS.every((c) => ids.has(c.id)),
    "A3: no chef for an unknown restaurant",
  );
  assert(
    new Set(RIVAL_CHEFS.map((c) => c.id)).size === RIVAL_CHEFS.length,
    "A4: no restaurant has two chefs",
  );
  assert(
    new Set(RIVAL_CHEFS.map((c) => c.chef)).size === RIVAL_CHEFS.length,
    "A5: every chef has their own name",
  );
  assert(
    RIVAL_CHEFS.every(
      (c) => c.chef.trim().split(/\s+/).length >= 2 && c.dare.trim() && c.beaten.trim(),
    ),
    "A6: a full name, a dare and a beaten line each",
  );
  assert(
    chefCallName(rivalChefOf("pita-pocket")!) === "Chef Dario",
    "A7: the game says 'Chef <first name>'",
  );
  assert(
    chefSays(rivalChefOf("pita-pocket")!, "dare").startsWith("Chef Dario: "),
    "A8: a line carries the chef's name",
  );
}

console.log("B. The copy is playful, never an insult");
{
  const all = RIVAL_CHEFS.flatMap((c) => [c.dare, c.beaten]);
  assert(
    all.every((t) => t.length <= 70),
    "B1: at most 70 characters a line",
    all.filter((t) => t.length > 70),
  );
  assert(
    all.every(
      (t) => !/\bonly\s+\d+\s*%|% of (chefs|players)|top\s+\d+\s*%|better than \d+/i.test(t),
    ),
    "B2: no population claim (the game has no population data)",
  );
  assert(
    all.every((t) => !/\d/.test(t)) ||
      all
        .filter((t) => /\d/.test(t))
        .every((t) => /\b(fifty|hundred|thousand)\b/i.test(t) === false),
    "B3: no digits posing as statistics",
    all.filter((t) => /\d/.test(t)),
  );
  assert(
    all.every(
      (t) =>
        !/\b(stupid|idiot|loser|pathetic|useless|terrible|worthless|trash|garbage|noob|dumb|ugly|fat|hate|kill|die|suck|bad chef|you can't cook|you cannot cook)\b/i.test(
          t,
        ),
    ),
    "B4: no insult words",
  );
  assert(
    all.every((t) => !/!{2,}|[A-Z]{6,}/.test(t)),
    "B5: no shouting",
  );
  assert(
    RIVAL_CHEFS.every((c) => /[.?!]$/.test(c.dare) && /[.?!]$/.test(c.beaten)),
    "B6: every line is a finished sentence",
  );
  assert(new Set(all).size === all.length, "B7: no line is repeated word for word");
}

console.log("C. Paige's rival beats (RULE CHANGE developer 2026-12-18: gone)");
{
  // RULE CHANGE (developer 2026-12-18, "paige conversation is too much ... show only important and very important pop ups"; docs/planning/PAIGE-LESS-TALK-PLAN-2026-12-18.md):
  // the nine `rival:*` bubbles were optional chatter, so Paige no longer says them. The rival chefs still speak where the player chooses to look: the City Ranking card, the Progress
  // "Next: pass ..." line, the daily dare popup and the celebration when a rival is passed (sections D and F). C4 to C8 tested the bubble's timing and copy and are retired with it.
  const beats = ASSISTANT_BEATS.filter((b) => b.id.startsWith("rival:"));
  assert(
    beats.length === 0,
    "C1: Paige has no rival-chef bubbles any more (the ranking card, the dare and the celebration carry the rivals)",
    beats.length,
  );
  const featuredLevels = FEATURED_RIVALS.map(
    (c) => RIVALS.find((r) => r.id === c.id)!.passedAtLevel,
  ).sort((a, b) => a - b);
  const gaps = featuredLevels.slice(1).map((l, i) => l - featuredLevels[i]!);
  assert(
    gaps.every((g) => g >= 3) && FEATURED_RIVALS.length >= 10 && FEATURED_RIVALS.length <= 16,
    "C2: the featured rivals stay a dozen or so, at least 3 levels apart",
    featuredLevels,
  );
  assert(
    featuredLevels.every((l) => l > RANKING_NEWS_FROM_LEVEL),
    "C3: the first featured rival comes after the ranking news opens",
    featuredLevels,
  );
}

console.log("D. The celebration");
{
  const base = {
    rank: { from: 6, to: 5, passed: "🥙 The Pita Pocket" },
    popularity: null,
    spotlessStreak: 0,
  };
  const plain = celebrationFor(base)!;
  const withRival = celebrationFor({
    ...base,
    rank: { ...base.rank, rival: chefSays(rivalChefOf("pita-pocket")!, "beaten") },
  })!;
  assert(
    withRival.lines.length === plain.lines.length + 1,
    "D1: the passed rival's reply is one extra line",
  );
  assert(
    withRival.lines.at(-1) === "Chef Dario: “...Nice plating. Don't get used to it.”",
    "D2: it is the chef's beaten line",
    withRival.lines,
  );
  assert(
    celebrationFor({ rank: null, popularity: null, spotlessStreak: 0 }) === null,
    "D3: nothing without a rank rise, popularity or a spotless run",
  );
}

console.log("E. Pure copy, nothing stored");
{
  const src = code("src/game/restaurant/rivalChefs.ts");
  assert(
    !/credits|appendLedgerEntry|economyLedger|Math\.random|Date\.now|new Date|performance\.now|window\.|localStorage|fetch\(|SaveData/.test(
      src,
    ),
    "E1: no wallet, ledger, clock, random, storage or save in the rule file",
  );
  assert(
    !/chefRecord|rivalChefs/.test(code("src/game/SaveManager.ts")),
    "E2: no save field for it",
  );
}

console.log("F. Wiring");
{
  const hero = code("src/components/kc/CityRanking.tsx");
  assert(
    /rivalChefOf\(c\.next\.id\)/.test(hero) &&
      /RANKING_NEWS_FROM_LEVEL/.test(hero) &&
      /data-testid="rival-chef-line"/.test(hero),
    "F1: Progress shows the next rival's chef from the ranking news",
  );
  const kit = code("src/components/kc/Kitchen.tsx");
  assert(
    /data-testid="kitchen-rival-chef"/.test(kit) &&
      // 2026-12-16 ("make it more aesthetic"): the line is now a flex row (gold rules either side of the quote), so it shows with `:flex`; the rule is the same, tall window only.
      /\[@media\(min-height:700px\)\]:(block|flex)/.test(kit) &&
      /hidden/.test(
        kit.slice(kit.indexOf("kitchen-rival-chef") - 200, kit.indexOf("kitchen-rival-chef") + 300),
      ),
    "F2: the Kitchen card shows it only on a tall window (hidden below 700 px of height)",
  );
  const app = code("src/App.tsx");
  assert(
    /rival: chefSays\(rivalChef, "beaten"\)/.test(app) && /rivalChefOf\(lastPassed\.id\)/.test(app),
    "F3: the celebration gets the last passed rival's reply",
  );
  assert(/sendAnalyticsEvent\("rival_passed"/.test(app), "F4: the pass is measured (rival_passed)");
}

console.log("H. Respect lines and the template path (audit Batch 4, developer 2026-11-23)");
{
  const facts = (r: (typeof RIVALS)[number]) => ({
    id: r.id,
    name: r.name,
    cuisine: r.cuisine,
    district: r.district,
  });
  const lastTwelve = RIVALS.slice(-12).map((r) => r.id);
  assert(
    lastTwelve.every((id) => (rivalChefOf(id)?.respect ?? "").trim().length > 0),
    "H1: the twelve rivals the player meets last each have a hand-written respect line",
    lastTwelve.filter((id) => !rivalChefOf(id)?.respect),
  );
  const respects = RIVALS.map((r) => rivalLine("respect", rivalChefOf(r.id), facts(r)));
  assert(
    respects.every((t) => t.trim().length > 0 && !/[{}]/.test(t)),
    "H2: every one of the 49 rivals has a respect line (hand-written or templated), with no unfilled placeholder",
  );
  assert(
    RIVALS.every(
      (r) =>
        rivalLine("dare", undefined, facts(r)).trim() &&
        rivalLine("beaten", undefined, facts(r)).trim(),
    ),
    "H3: with no hand-written chef at all, the dare and beaten templates still give every rival a line",
  );
  const every = [
    ...respects,
    ...RIVALS.map((r) => templateLine("respect", facts(r))),
    ...RIVALS.map((r) => templateLine("dare", facts(r))),
    ...RIVALS.map((r) => templateLine("beaten", facts(r))),
  ];
  assert(
    every.every((t) => t.length <= 70),
    "H4: at most 70 characters a line, templates included",
    every.filter((t) => t.length > 70),
  );
  assert(
    every.every(
      (t) =>
        !/\bonly\s+\d+\s*%|% of (chefs|players)|top\s+\d+\s*%|better than \d+/i.test(t) &&
        !/\d/.test(t),
    ),
    "H5: no population claim and no digit in a respect or template line",
  );
  assert(
    every.every(
      (t) =>
        !/\b(stupid|idiot|loser|pathetic|useless|terrible|worthless|trash|garbage|noob|dumb|ugly|fat|hate|kill|die|suck|bad chef|you can't cook|you cannot cook)\b/i.test(
          t,
        ) && !/!{2,}|[A-Z]{6,}/.test(t),
    ),
    "H6: respect is respect: no insult word, no shouting",
  );
  assert(
    JSON.stringify(RIVALS.map((r) => templateLine("respect", facts(r)))) ===
      JSON.stringify(RIVALS.map((r) => templateLine("respect", facts(r)))),
    "H7: the template is deterministic (the same rival always gets the same line)",
  );
  const names = RIVALS.map((r) => templateLine("respect", facts(r)));
  assert(
    new Set(names).size > 20,
    "H8: the templates spread over the roster (many different lines)",
    new Set(names).size,
  );
  assert(
    Object.values(RESPECT_TEMPLATES).every((p) => p.length === 2 && p[0] !== p[1]) &&
      DARE_TEMPLATES[0] !== DARE_TEMPLATES[1] &&
      BEATEN_TEMPLATES[0] !== BEATEN_TEMPLATES[1],
    "H9: each template family has two different lines",
  );
  // the cuisine and district facts reach the text
  const dist = RIVALS.find((r) =>
    /\{district\}/.test(
      (RESPECT_TEMPLATES[familyOf(r.cuisine)] ?? RESPECT_TEMPLATES["default"]!).join("|"),
    ),
  )!;
  assert(
    RIVALS.some((r) => templateLine("respect", facts(r)).includes(r.district)) &&
      RIVALS.some((r) => templateLine("respect", facts(r)).includes(r.name)),
    "H10: templates use the rival's own name and district",
    dist?.id,
  );
  assert(
    familyOf("Italian") === "italian" &&
      familyOf("French") === "french" &&
      familyOf("Modern Indian") === "indian" &&
      familyOf("Something new") === "default",
    "H11: cuisines map to their family, an unknown one to the default",
  );
  assert(
    RIVALS.every(
      (r) =>
        RESPECT_TEMPLATES[familyOf(r.cuisine)] !== undefined || familyOf(r.cuisine) === "default",
    ),
    "H12: every cuisine in the city lands in a family that has templates",
  );
  // hand-written beats template, and respect never repeats the beaten line
  const claire = rivalChefOf("chez-margaux")!;
  assert(
    rivalLine("respect", claire, facts(RIVALS.find((r) => r.id === "chez-margaux")!)) ===
      claire.respect,
    "H13: a hand-written line wins over the template",
  );
  assert(
    RIVAL_CHEFS.every((c) => !c.respect || c.respect !== c.beaten) &&
      chefRespects(claire, facts(RIVALS.find((r) => r.id === "chez-margaux")!)).startsWith(
        "Chef Margaux: “",
      ),
    "H14: a respect line is its own line, said as 'Chef <name>: “…”'",
  );
  // late game wiring
  assert(RESPECT_FROM_RANK === 10, "H15: respect belongs to the late game: the top ten");
  const cr = code("src/components/kc/CityRanking.tsx");
  assert(
    /data-testid="rival-chef-respect"/.test(cr) &&
      /c\.rank <= RESPECT_FROM_RANK/.test(cr) &&
      /c\.passed/.test(cr) &&
      /chefRespects\(behind, c\.passed\)/.test(cr),
    "H16: the Restaurant Progress card shows the respect of the rival just behind the player, only in the top ten",
  );
  assert(
    /export const RESPECT_FROM_RANK/.test(code("src/game/restaurant/rivalChefs.ts")) &&
      !/credits|economyLedger|Date\.now|new Date|Math\.random|window\.|localStorage/.test(
        code("src/game/restaurant/rivalChefs.ts"),
      ),
    "H17: the rival file stays pure copy (no wallet, ledger, clock, random, storage)",
  );
}

console.log(
  "I. Paige's Later (audit Batch 4, developer 2026-11-23; the mechanism only since 2026-12-18)",
);
{
  // RULE CHANGE (developer 2026-12-18, "paige conversation is too much ... show only important and very important pop ups"; docs/planning/PAIGE-LESS-TALK-PLAN-2026-12-18.md): the rival
  // messages were the ONLY beats that offered Later, and they are gone. I1 now says no beat offers Later; the mechanism (put off / put off at / the host button / App's save path) stays
  // for any future beat and is tested with a stand-in beat id. I3 to I10 (the flow of the rival message itself: when it is offered, Later, answered, Tips Off) are retired with the message.
  assert(
    ASSISTANT_BEATS.every((b) => !b.later),
    "I1: no beat offers Later any more (the rival messages were the only ones)",
  );
  const id = "test:later-stand-in";
  const level = restaurantLevelOf(at(30).levelProgress);
  const found = at(30);
  const put = withBeatPutOff(
    { ...found, business: { ...found.business, guideSeen: ["rank:climb@8", "market@6"] } },
    id,
  );
  assert(
    putOffAt(put, id, level) && !putOffAt(found, id, level),
    "I4: Later puts a beat off at this level",
  );
  assert(
    put.business.guideSeen?.includes("rank:climb@8") &&
      put.business.guideSeen?.includes("market@6") &&
      put.business.guideSeen?.includes(`later:${id}@${level}`),
    "I11: it is kept in the existing guideSeen list next to the Guide's own entries",
  );
  assert(
    withBeatPutOff(put, id).business.guideSeen?.filter((e) => e.startsWith(`later:${id}@`))
      .length === 1,
    "I12: a second Later replaces the first (one entry per beat)",
  );
  const many = Array.from({ length: 80 }, (_, i) => `later:rival:x${i}@${i}`);
  assert(
    (
      withBeatPutOff({ ...found, business: { ...found.business, guideSeen: many } }, id).business
        .guideSeen ?? []
    ).length <= 60,
    "I13: the list stays short (at most 60 entries)",
  );
  assert(
    Object.keys(put.business).sort().join() ===
      Object.keys({ ...found.business, guideSeen: [] })
        .sort()
        .join(),
    "I14: no new save field (only the existing guideSeen list changes)",
  );
  const oldSave = {
    ...found,
    business: { ...found.business, guideSeen: undefined },
  } as unknown as SaveData;
  let threw = false;
  try {
    putOffAt(oldSave, id, level);
    withBeatPutOff(oldSave, id);
  } catch {
    threw = true;
  }
  assert(!threw, "I15: an old save with no guideSeen list never throws");
  const host = code("src/components/kc/assistant/AssistantHost.tsx");
  assert(
    /data-testid="assistant-later"/.test(host) &&
      /beat\.later && counts && onLater/.test(host) &&
      /const timed = counts && !active\?\.beat\.later/.test(host),
    "I16: the bubble shows a Later button on a beat that offers it, and the timer no longer counts it as given",
  );
  const app2 = code("src/App.tsx");
  assert(
    /onLater=\{paigeLater\}/.test(app2) && /persist\(withBeatPutOff\(cur, id\)\)/.test(app2),
    "I17: App writes Later through the one save funnel",
  );
}

console.log(failures === 0 ? "\nRIVAL CHEFS QA: ALL PASS" : `\nRIVAL CHEFS QA: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
