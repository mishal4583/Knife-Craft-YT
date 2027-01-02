/**
 * LEVEL_PLAN (2027-01-02): what tools/e2e/everylevel.mjs plays. One line of JSON: for every level the orders the game rolls by itself, and, where the level's pool has a dish
 * those orders leave out, a second run with that dish on the ticket. Run: npx tsx scripts/level-plan.mts > plan.json
 */
import { LEVELS } from "../src/game/levels/levelDefinitions.ts";
import { recipeIdsOfLevel } from "../src/game/levels/levelMastery.ts";
import { getCampaignRecipe } from "../src/game/recipes/campaignRecipes.ts";
import { rollServiceTickets } from "../src/game/restaurant/serviceTickets.ts";

const name = (id: string) => getCampaignRecipe(id)!.name;
console.log(
  JSON.stringify(
    LEVELS.flatMap((l, i) => {
      const rolled = rollServiceTickets(l).map((r) => r.id);
      const all = [...recipeIdsOfLevel(l)];
      const own = rolled.length ? rolled : all;
      const left = all.filter((id) => !own.includes(id));
      const runs = [{ level: i + 1, ids: own, names: own.map(name), planted: false }];
      for (let k = 0; k < left.length; k += own.length) {
        const ids = [...left.slice(k, k + own.length)];
        for (const id of own) if (ids.length < own.length) ids.push(id);
        runs.push({ level: i + 1, ids, names: ids.map(name), planted: true });
      }
      return runs;
    }),
  ),
);
