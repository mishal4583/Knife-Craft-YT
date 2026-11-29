/**
 * CITY RANKING QA (developer 2026-10-09: "add some mock restaurants and
 * implement a ranking — gradually progress to the top 1 restaurant after
 * completing the campaign").
 *
 *  C1 the guide: 49 made-up rivals + the player = 50, unique, reputations
 *     strictly rising weakest → best;
 *  C2 the climb: #50 before any level, never down as levels complete, at
 *     most one rival passed per level, never more than 8 levels without
 *     passing one, #2 at Level 149 and #1 exactly at Level 150 (was 249 / 250);
 *  C3 each rival is passed by completing its own level;
 *  C4 derived from the save (no new save field), the Endless stars after
 *     Level 150 only add reputation;
 *  C5 rankChange: the first completion that passes a rival names it, a
 *     replay (no new level) or a level that passes nobody returns null;
 *  W  wiring: the Kitchen card and Restaurant Progress show it in the
 *     restaurant build, App's completion adds the Level Complete line, the
 *     classic build keeps its café rank card.
 *
 * Run: npx tsx scripts/restaurant-city-ranking-qa.mts
 */
import { emptyReputation } from "../src/game/restaurant/reputation";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { LAST_CAMPAIGN_LEVEL } from "../src/game/restaurant/restaurantProgression.ts";
import {
  CITY_RESTAURANTS,
  REPUTATION_PER_LEVEL,
  RIVALS,
  cityRanking,
  cityRankingAt,
  completedCampaignLevels,
  rankChange,
  reputationFor,
  typicalExtraAt,
} from "../src/game/restaurant/cityRanking.ts";
import { RANKING_NEWS_FROM_LEVEL } from "../src/game/config/earlyLevels.ts";

let failures = 0;
function assert(cond: unknown, msg: string) {
  console.log(`  ${cond ? "ok " : "FAIL"} ${msg}`);
  if (!cond) failures++;
}
const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const done = (n: number) => Array.from({ length: n }, (_, i) => `level-${i + 1}`);
const saveAt = (n: number, extra: Partial<SaveData> = {}): SaveData => ({
  ...DEFAULT_SAVE,
  levelProgress: {
    currentLevelId: `level-${Math.min(n + 1, LAST_CAMPAIGN_LEVEL)}`,
    highestUnlockedLevelId: `level-${Math.min(n + 1, LAST_CAMPAIGN_LEVEL)}`,
    completedLevelIds: done(n),
  },
  ...extra,
});

// RULE CHANGE (developer 2026-11-29, City Reputation: "to outrank each restaurant there needs a certain amount" and "let players only reach #1 when
// the campaign levels are finished"): the rivals' totals rose to what a TYPICAL player has at each level (levels plus the other ways to earn), so
// the old pace (a rival at its level) is now the typical player's, not the levels-only player's. reputation-qa holds the other kinds of player.
const typical = (n: number) => cityRankingAt(n, 0, typicalExtraAt(n));
const typicalSave = (n: number): SaveData =>
  saveAt(n, {
    business: {
      ...DEFAULT_SAVE.business,
      reputation: { ...emptyReputation(), points: typicalExtraAt(n) },
    },
  });

console.log("C1. The guide");
{
  const ids = new Set(RIVALS.map((r) => r.id));
  const names = new Set(RIVALS.map((r) => r.name));
  assert(
    RIVALS.length === 49 &&
      CITY_RESTAURANTS === 50 &&
      ids.size === 49 &&
      names.size === 49 &&
      RIVALS.every((r, i) => i === 0 || r.reputation > RIVALS[i - 1]!.reputation) &&
      RIVALS.every((r) => r.emoji && r.cuisine && r.district),
    "C1: 49 rivals + you = 50 restaurants, unique, reputations strictly rising weakest → best",
  );
}

console.log("C2. The climb");
{
  // The 150-level campaign (2026-10-15): the climb ends at LAST_CAMPAIGN_LEVEL (was 250).
  const L = LAST_CAMPAIGN_LEVEL;
  const ranks = Array.from({ length: L + 1 }, (_, n) => typical(n).rank);
  let maxGap = 0;
  let since = 0;
  for (let n = 1; n <= L; n++) {
    since = ranks[n]! < ranks[n - 1]! ? 0 : since + 1;
    maxGap = Math.max(maxGap, since);
  }
  assert(
    ranks[0] === 50 &&
      ranks.every((r, n) => n === 0 || r <= ranks[n - 1]!) &&
      ranks.every((r, n) => n === 0 || ranks[n - 1]! - r <= 1) &&
      maxGap <= 8 &&
      ranks[L - 1] === 2 &&
      ranks[L] === 1 &&
      L === 91 &&
      ranks.slice(0, L).every((r) => r > 1) &&
      // whatever the points, never #1 before the last level
      Array.from({ length: L }, (_, n) => cityRankingAt(n, 0, 1_000_000).rank).every(
        (r) => r === 2,
      ),
    `C2: #50 → #1 one rival at a time, never more than 8 levels without passing one (longest ${maxGap}); #1 only at Level 91`,
  );
  const at = typical(L);
  assert(
    at.next === null && at.fraction === 1 && at.table[0]!.player && at.table.length === 50,
    "C2: at Level 148 you top the table — nobody left to pass",
  );
}

console.log("C3. Each rival has its level");
{
  assert(
    RIVALS.every(
      (r) =>
        typical(r.passedAtLevel - 1).next?.id === r.id &&
        typical(r.passedAtLevel).passed?.id === r.id,
    ),
    "C3: every rival is the next to pass until its level is completed, then the last one passed",
  );
}

console.log("C4. Derived from the save");
{
  const s = saveAt(47);
  const c = cityRanking(s);
  const stars = cityRanking({
    ...saveAt(LAST_CAMPAIGN_LEVEL),
    business: { ...DEFAULT_SAVE.business, endlessStars: { total: 12, days: 6, bestDay: 3 } },
  });
  assert(
    completedCampaignLevels(s) === 47 &&
      c.rank === cityRankingAt(47).rank &&
      c.reputation === 47 * REPUTATION_PER_LEVEL &&
      completedCampaignLevels({
        levelProgress: { ...s.levelProgress, completedLevelIds: [...done(47), "level-3"] },
      }) === 47 &&
      stars.rank > 1 && // levels and a few stars alone no longer top the city
      stars.reputation === reputationFor(LAST_CAMPAIGN_LEVEL, 12) &&
      cityRankingAt(LAST_CAMPAIGN_LEVEL, 12, 5_000).rank === 1 &&
      // SaveManager's only use of the ranking is the one-time credit that keeps an old save's rank
      (read("src/game/SaveManager.ts").match(/cityRank[A-Za-z]*\(|cityRanking"/g) ?? []).length ===
        1 &&
      /withLegacyReputation/.test(read("src/game/SaveManager.ts")),
    "C4: the ranking reads the completed levels (duplicates once) and the Reputation record; the rank itself is never saved",
  );
}

console.log("C5. Rank changes");
{
  const pass = RIVALS[20]!; // a mid-table rival
  const before = typicalSave(pass.passedAtLevel - 1);
  const after = typicalSave(pass.passedAtLevel);
  const moved = rankChange(before, after);
  const quiet = RIVALS.find((r, i) => i > 0 && r.passedAtLevel - RIVALS[i - 1]!.passedAtLevel > 1)!;
  assert(
    moved !== null &&
      moved.to === moved.from - 1 &&
      moved.passed.length === 1 &&
      moved.passed[0]!.id === pass.id &&
      rankChange(after, after) === null &&
      rankChange(typicalSave(quiet.passedAtLevel - 2), typicalSave(quiet.passedAtLevel - 1)) ===
        null,
    `C5: completing Level ${pass.passedAtLevel} passes ${pass.name} (#${moved?.from} → #${moved?.to}); a replay or a quiet level moves nothing`,
  );
}

console.log("C6. Ranking news starts at Level 8 (developer 2026-11-11)");
{
  // The ranking itself still moves from the first level (#50 -> #48 at the first serve), but it is not announced yet.
  const climbsAtOne = cityRankingAt(1).rank < cityRankingAt(0).rank;
  let early = 0;
  for (let n = 1; n < RANKING_NEWS_FROM_LEVEL; n++)
    if (rankChange(saveAt(n - 1), saveAt(n)) !== null) early++;
  assert(
    climbsAtOne && early === 0,
    `C6a: the rank really climbs at the first serve (#${cityRankingAt(0).rank} -> #${cityRankingAt(1).rank}) but Levels 1-${RANKING_NEWS_FROM_LEVEL - 1} announce nothing`,
  );
  let later = 0;
  for (let n = RANKING_NEWS_FROM_LEVEL; n <= 40; n++)
    if (
      cityRankingAt(n).rank < cityRankingAt(n - 1).rank &&
      rankChange(saveAt(n - 1), saveAt(n)) !== null
    )
      later++;
  assert(later > 0, "C6b: from Level 8 a climb is announced again");
  const app = read("src/App.tsx");
  assert(
    /const rise = rankChange\(save, finalSave\)/.test(app) &&
      /RANKING_NEWS_FROM_LEVEL = 8/.test(read("src/game/config/earlyLevels.ts")),
    "C6c: the Congratulations card and the Level Complete row both read rankChange, which is silent before Level 8",
  );
}

console.log("W. Wiring");
{
  const kitchen = read("src/components/kc/Kitchen.tsx");
  const progress = read("src/components/kc/RestaurantProgress.tsx");
  const app = read("src/App.tsx");
  assert(
    /RESTAURANT_MODE \? \(\s*<CityRankBadge save=\{save\} \/>/.test(kitchen) &&
      /CAFE_MILESTONES\.length/.test(kitchen) &&
      /<CityRankHero save=\{save\} \/>/.test(progress) &&
      /<CityLeaderboard save=\{save\} \/>/.test(progress) &&
      /<RankHero p=\{p\} \/>/.test(progress) &&
      /RESTAURANT_MODE && isFirstCompletion \? rankChange\(save, finalSave\)/.test(app) &&
      /label: "🏆 City ranking"/.test(app),
    "W: the Kitchen card and Restaurant Progress show the city ranking (restaurant build), Level Complete says when you climb, the classic build keeps its café rank",
  );
}

console.log(failures ? `CITY RANKING QA: ${failures} FAILURE(S)` : "CITY RANKING QA: ALL PASS");
process.exit(failures ? 1 : 0);
