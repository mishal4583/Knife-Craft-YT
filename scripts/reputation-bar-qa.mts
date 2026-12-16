/**
 * REPUTATION BAR QA (developer 2026-12-16, "plan and design for a reputation bar to see the reputation, it is the points that determine going up in the
 * restaurant ranking"; plan docs/planning/REPUTATION-BAR-PLAN-2026-12-16.md). What must hold:
 *   B1 the bar's numbers ARE the ranking's: `have` = reputation, `goal` = the next rival + 1, `toGo` = toPass, the chip says toGo, never 0 while chasing;
 *   B2 earning exactly `toGo` points raises the rank by one and earning one less does not (the bar is honest about what raises the rank);
 *   B3 every campaign level 0-91 on the typical player's curve: the fraction is 0-1, the goal is above the points, the text has no NaN / undefined;
 *   B4 the states: close at a few points to go, campaign (the best rival, levels unfinished, points enough), top at #1 with a full bar and no chip;
 *   B5 nothing here touches money, the save or the ledger: the helper imports only the ranking and the campaign length;
 *   B6 the wiring: both cards use the one helper and the one component, the (i) sits beside the Kitchen card's button, never inside it, and the old
 *      "N to pass" line and decorative 4 px bar are gone.
 *
 * Run: npx tsx scripts/reputation-bar-qa.mts
 */
import fs from "node:fs";
import {
  CITY_RESTAURANTS,
  RIVALS,
  cityRankingAt,
  toPass,
} from "../src/game/restaurant/cityRanking";
import { reputationBar } from "../src/game/restaurant/reputationBar";
import { LAST_CAMPAIGN_LEVEL } from "../src/game/restaurant/restaurantProgression";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown) {
  console.log(
    `${cond ? "  ok " : "  FAIL"} ${msg}${!cond && detail !== undefined ? ` ${JSON.stringify(detail)}` : ""}`,
  );
  if (!cond) failures++;
}
const read = (p: string) => fs.readFileSync(p, "utf8");

console.log("B1. The numbers are the ranking's");
{
  const bad: unknown[] = [];
  for (let n = 0; n <= LAST_CAMPAIGN_LEVEL; n++) {
    const c = cityRankingAt(n, 0, 0);
    const b = reputationBar(c);
    if (b.have !== c.reputation) bad.push({ n, why: "have" });
    if (b.state === "chase" || b.state === "close") {
      if (b.goal !== c.next!.reputation + 1 || b.toGo !== toPass(c) || b.toGo < 1)
        bad.push({ n, why: "goal/toGo", b });
      if (!b.chip.includes(`+${b.toGo.toLocaleString("en-US")} to rank up`))
        bad.push({ n, why: "chip", chip: b.chip });
      if (b.label !== `${b.have.toLocaleString("en-US")} / ${b.goal!.toLocaleString("en-US")}`)
        bad.push({ n, why: "label", label: b.label });
    }
  }
  assert(
    bad.length === 0,
    "B1: have / goal / toGo / chip / label read the ranking at every level",
    bad.slice(0, 3),
  );
}

console.log("B2. toGo points raise the rank, one fewer does not");
{
  const bad: unknown[] = [];
  let tried = 0;
  for (let n = 0; n < LAST_CAMPAIGN_LEVEL; n++) {
    for (const extra of [0, 7, 33]) {
      const c = cityRankingAt(n, 0, extra);
      const b = reputationBar(c);
      if (b.state !== "chase" && b.state !== "close") continue;
      tried++;
      const up = cityRankingAt(n, 0, extra + b.toGo);
      const short = cityRankingAt(n, 0, extra + b.toGo - 1);
      // The best rival is never passed before the last level (needsCampaign), so a rank-up there is not the point.
      if (c.needsCampaign) continue;
      if (up.rank !== c.rank - 1)
        bad.push({ n, extra, why: "no rank-up", from: c.rank, to: up.rank });
      if (short.rank !== c.rank) bad.push({ n, extra, why: "rank-up one point early" });
    }
  }
  assert(
    tried > 100 && bad.length === 0,
    `B2: ${tried} cases, the goal is exactly what raises the rank`,
    bad.slice(0, 3),
  );
}

console.log("B3. Sane at every level");
{
  const bad: unknown[] = [];
  for (let n = 0; n <= LAST_CAMPAIGN_LEVEL; n++) {
    const b = reputationBar(cityRankingAt(n, 0, 0));
    const text = [b.label, b.chip, b.line].join("|");
    if (!(b.fraction >= 0 && b.fraction <= 1)) bad.push({ n, why: "fraction", f: b.fraction });
    if (b.goal !== null && b.goal <= b.have) bad.push({ n, why: "goal not above points" });
    if (/NaN|undefined|null|Infinity/.test(text)) bad.push({ n, why: "text", text });
  }
  assert(
    bad.length === 0,
    "B3: levels 0 to 91, fractions 0-1, goals above the points, clean text",
    bad.slice(0, 3),
  );
}

console.log("B4. States");
{
  // Close: a player 3 points short of the first rival.
  const first = RIVALS[0]!;
  const near = cityRankingAt(0, 0, 0);
  // find extra so that toPass is 3
  const extra = first.reputation + 1 - 3;
  const c = cityRankingAt(0, 0, extra);
  const b = reputationBar(c);
  assert(near.next === first || near.next !== null, "B4a: a new game chases a rival");
  assert(
    b.state === "close" && b.toGo === 3 && b.chip === "Only +3 to rank up!",
    "B4b: 3 points short is close",
    b,
  );
  const far = reputationBar(cityRankingAt(0, 0, 0));
  assert(far.state === "chase" && far.chip.startsWith("+"), "B4c: far away is plain chase", far);

  // Campaign: all but the last level done with the points to beat the city's best.
  const top = RIVALS[RIVALS.length - 1]!;
  const lots = cityRankingAt(LAST_CAMPAIGN_LEVEL - 1, 0, top.reputation + 500);
  const bc = reputationBar(lots);
  assert(
    lots.needsCampaign &&
      bc.state === "campaign" &&
      bc.fraction === 1 &&
      bc.chip === "" &&
      bc.goal === null &&
      bc.line === `Finish all ${LAST_CAMPAIGN_LEVEL} levels to take #1`,
    "B4d: points enough, levels not: no number to chase, says what is missing",
    bc,
  );
  // Top: everything finished and the points.
  const best = cityRankingAt(LAST_CAMPAIGN_LEVEL, 0, 5000);
  const bt = reputationBar(best);
  assert(
    best.rank === 1 &&
      best.total === CITY_RESTAURANTS &&
      bt.state === "top" &&
      bt.fraction === 1 &&
      bt.chip === "" &&
      bt.nextName === null,
    "B4e: #1 has a full bar, no chip, no rival",
    bt,
  );
}

console.log("B5. Pure presentation");
{
  const src = read("src/game/restaurant/reputationBar.ts");
  const imports = [...src.matchAll(/^import .* from "(.*)";/gm)].map((m) => m[1]);
  assert(
    imports.every((i) => i === "./cityRanking" || i === "./restaurantProgression"),
    "B5: the helper imports only the ranking and the campaign length (no save, wallet, ledger)",
    imports,
  );
}

console.log("B6. Wiring");
{
  const kit = read("src/components/kc/Kitchen.tsx");
  const hero = read("src/components/kc/CityRanking.tsx");
  const comp = read("src/components/kc/common/ReputationBar.tsx");
  assert(
    /reputationBar\(c\)/.test(kit) &&
      /<ReputationBar bar=\{bar\}/.test(kit) &&
      /reputationBar\(c\)/.test(hero) &&
      /<ReputationBar bar=\{bar\}/.test(hero),
    "B6a: the Kitchen card and the Progress card use the one helper and the one component",
  );
  const ri = kit.indexOf('data-testid="kitchen-rank-info"');
  const rb = kit.indexOf('data-testid="kitchen-rank"\n');
  const rbEnd = kit.indexOf("</button>", rb);
  assert(
    ri > 0 && rb > 0 && !(ri > rb && ri < rbEnd),
    "B6b: the (i) with the ways to earn sits beside the Kitchen card's button, not inside it",
  );
  // (the classic game's café-rank card, a different card, keeps its own 4 px bar)
  const badge = kit.slice(kit.indexOf("function CityRankBadge"));
  assert(
    !/to pass \$\{|h-\[4px\] w-24/.test(badge) && !/Finish every level to pass/.test(badge),
    "B6c: the old '... to pass' line and the decorative 4 px bar are gone from the city-ranking card",
  );
  assert(
    /role="progressbar"/.test(read("src/components/kc/progress/ProgressKit.tsx")) &&
      /Reputation \$\{bar\.label\}/.test(comp),
    "B6d: the bar is a progressbar with a screen-reader label that carries the numbers",
  );
  assert(
    /kc-rep-close/.test(read("src/styles.css")) &&
      /kc-reduced-motion \.kc-rep-close/.test(read("src/styles.css")),
    "B6e: the 'close' pulse is transform only and off under reduced motion",
  );
}

if (failures) {
  console.log(`\n${failures} FAILED`);
  process.exit(1);
}
console.log("\nALL PASS");
