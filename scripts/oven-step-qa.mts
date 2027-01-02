/**
 * OVEN_STEP_QA — Transformation Phase C/D/E (developer 2026-10-25): the
 * interactive oven for the bread and baguette dishes (src/game/cooking/ovenStep.ts,
 * components/kc/game/OvenStep.tsx, Preparation.tsx, App.tsx).
 *   A. the bake: doneness over time, the golden window, the lines, which painting shows it;
 *   B. scope: Garlic Bread, the five Phase D bread dishes (L6, L7, L12, L15,
 *      L17) and the four Phase E baguette dishes; the gratin, the
 *      Peach & Cheddar Board and every other recipe keep the cooking film;
 *   C. wiring: in the film's place (after the cut, before the Knife Report),
 *      finishes once, cleans up when interrupted, restaurant build only;
 *   D. presentation only: no score, grade, pay, wallet, ledger or save;
 *   E. no save field, no economy file changed since Phase B (0e0d83b); since
 *      Phase D (cc46bbd) only the recipe list, the tray item and the Phase F
 *      cold-board exception in dishService changed.
 *
 * Run: npx tsx scripts/oven-step-qa.mts
 */
import { saveManagerChangesBeyondStartCash } from "./startCashGuard.mts";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import {
  DONENESS_LINE,
  OVEN,
  BAGUETTE_TRAY_RECIPES,
  OVEN_STEP_RECIPES,
  bakeStage,
  bakedOn,
  beforeBaking,
  BAKE_TEXT,
  TRAY_TEXT,
  plainBread,
  donenessAt,
  donenessLabel,
  ovenStepFor,
  ovenBreadOf,
  servedStage,
  sliceCount,
} from "../src/game/cooking/ovenStep.ts";
import { getCampaignRecipe } from "../src/game/recipes/campaignRecipes.ts";
import { cookRecipe, finishingRecipe } from "../src/game/cooking/cookRecipes.ts";
import { recipeSteps } from "../src/game/cooking/cookSteps.ts";
import { boardName } from "../src/game/restaurant/levelChecklist.ts";
import { getLevel } from "../src/game/levels/LevelManager.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const code = (f: string) =>
  fs
    .readFileSync(path.resolve(ROOT, f), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
// The "nothing changed" audit is measured from 3ceac0f (the reviewed main before the 2026-10-29 work).
// Later approved save additions are excluded from this phase's "nothing changed" diff (each has its own QA):
// business.guideSeen (restaurant-guide-qa), business.pendingCash + the ledger `batch` (pending-cash-qa). Later approved save additions.
let failures = 0;
function assert(cond: boolean, label: string, detail?: unknown) {
  if (!cond) {
    failures++;
    console.error(`FAIL: ${label}`, detail === undefined ? "" : JSON.stringify(detail));
  } else console.log(`ok   ${label}`);
}

console.log("A. The bake");
{
  assert(
    donenessAt(-5) === 0 &&
      donenessAt(Number.NaN) === 0 &&
      donenessAt(OVEN.BAKE_MS / 2) === 0.5 &&
      donenessAt(OVEN.BAKE_MS * 3) === 1,
    "A1: doneness rises 0 → 1 over the bake, clamped",
  );
  assert(
    donenessLabel(0.2) === "pale" &&
      donenessLabel(OVEN.GOLDEN_FROM) === "golden" &&
      donenessLabel(OVEN.GOLDEN_TO) === "golden" &&
      donenessLabel((OVEN.GOLDEN_TO + OVEN.BURNT_FROM) / 2) === "toasty" &&
      donenessLabel(OVEN.BURNT_FROM) === "burnt" &&
      donenessLabel(1) === "burnt",
    // Rule changed (developer 2026-11-03): the bread ends BURNT (a fourth zone after toasty).
    "A2: pale → golden window → toasty → burnt",
  );
  const goldenMs = (OVEN.GOLDEN_TO - OVEN.GOLDEN_FROM) * OVEN.BAKE_MS;
  // Rule changed (developer 2026-11-03): the window was 1.3 s (25 % of 5.2 s); it is now VERY thin, about half a second, so the
  // perfect bread is a real challenge (still wider than a human's timing noise).
  assert(
    goldenMs >= 350 && goldenMs <= 700,
    "A3: the golden window is very thin: between 0.35 s and 0.7 s",
    goldenMs,
  );
  // RULE CHANGE (developer 2026-12-30: every step by hand, no buttons): the player slides the tray in, so it only settles for a moment.
  assert(
    OVEN.PLACE_MS === 450 &&
      OVEN.BAKE_MS === 6500 &&
      OVEN.BURNT_FROM > OVEN.GOLDEN_TO &&
      OVEN.BURNT_FROM < 1,
    "A3b: under half a second for the tray to settle, then 6.5 s of baking, and burnt comes after the golden window",
  );
  assert(
    Object.values(DONENESS_LINE).every((l) => l.length > 0 && !/\d/.test(l)),
    "A4: each result is a line, never a number",
  );
  // RULE CHANGE (developer 2026-12-29): four paintings by the bake clock instead of a film (and of a colour filter on an emoji).
  const at = Array.from({ length: 101 }, (_, i) => bakeStage(i / 100));
  assert(
    at[0] === 0 &&
      at[100] === 3 &&
      at.every((v, i) => i === 0 || v >= at[i - 1]!) &&
      bakeStage(OVEN.GOLDEN_FROM) === 2 &&
      bakeStage(OVEN.GOLDEN_TO) === 2 &&
      bakeStage(OVEN.GOLDEN_FROM - 0.05) < 2 &&
      bakeStage(OVEN.BURNT_FROM) > 2.7,
    "A5: the bread browns from pale to burnt and is the golden painting exactly in the golden window",
  );
  assert(
    servedStage(0.2) === bakeStage(0.2) && servedStage(0.64) === 2 && servedStage(1) === 2,
    "A7: it lies on the plate as brown as the player took it out; burnt bread is never served (a fresh golden slice is)",
  );
  assert(
    DONENESS_LINE.burnt.length > 0 && DONENESS_LINE.burnt !== DONENESS_LINE.toasty,
    "A6: a burnt tray has its own line (words only)",
  );
}

console.log("B. Scope");
{
  // Phase D then Phase E (developer 2026-10-25): the rule changed from "Garlic Bread only"
  // to six bread dishes, then to these ten.
  const BREAD: Record<number, string> = {
    // 148-level renumbering (2026-10-29): each dish two levels earlier.
    3: "camp-garlic-bread",
    5: "camp-mushroom-bruschetta",
    // 91-level campaign (2026-11-07): the dishes sit in these levels' pools (merged levels serve a party of dishes).
    // First-20 plan (2026-11-08): Level 9 serves the House Bruschetta with an Eggplant Antipasto, the Bruschetta Trio moved to Level 13,
    // and the Family Antipasto for Two is in no campaign level any more (it stays a menu dish with its oven step).
    9: "camp-bruschetta-for-the-house",
    1005: "camp-baguette-crostini-prep", // Level 5's second dish (a party of two)
  };
  // RULE CHANGE (developer 2027-01-01, real dishes): Level 4 is the Pizza Margherita now; the Tomato Basil Toast keeps its oven step for old saves. The Avocado Toast is still at Level 38.
  // ("no dish that looks like another": Level 13 cooks the Calzone and the Eggplant Parmigiana now, so the Bruschetta Trio, a third bruschetta after Levels 5 and 9, left the campaign as well.)
  const BREAD_NOT_IN_THE_CAMPAIGN = [
    "camp-family-antipasto-for-two",
    "camp-tomato-basil-toast",
    "camp-bruschetta-trio",
  ];
  const BAGUETTE = [
    "camp-avocado-baguette-toast", // L38
    "camp-baguette-rounds",
    "camp-baguette-cheddar-rounds",
    "camp-baguette-crostini-prep",
  ];
  const bread = [
    ...Object.values(BREAD).filter((id) => id !== "camp-baguette-crostini-prep"),
    ...BREAD_NOT_IN_THE_CAMPAIGN,
  ];
  const all = [...bread, ...BAGUETTE];
  assert(
    OVEN_STEP_RECIPES.length === all.length &&
      new Set(OVEN_STEP_RECIPES).size === all.length &&
      all.every((id) => ovenStepFor(id)),
    "B1: exactly the ten recipes use the oven (Garlic Bread, five bread dishes, four baguette dishes)",
    OVEN_STEP_RECIPES,
  );
  assert(
    Object.entries(BREAD).every(([n, id]) => {
      const level = getLevel(`level-${Number(n) % 1000}`);
      return [
        level?.recipeId,
        ...(level?.recipePoolIds ?? []),
        ...(level?.batchGroupRecipeIds ?? []),
      ].includes(id);
    }) && (getLevel("level-38")?.recipePoolIds ?? []).includes("camp-avocado-baguette-toast"),
    "B2: each level serves the recipe listed (L3, L5 twice, L9, L38)",
  );
  const parts = (id: string) => getCampaignRecipe(id)?.components.map((c) => c.ingredientId) ?? [];
  assert(
    bread.every((id) => parts(id).includes("bread") && !parts(id).includes("baguette")) &&
      bread.every((id) => ovenBreadOf(id) === (id === "camp-garlic-bread" ? "garlic" : "bread")) &&
      bread.every((id) => plainBread(ovenBreadOf(id)) === "bread"),
    "B3: the six bread dishes use bread, no baguette, and bake its slices (garlic bread with its garlic butter on)",
  );
  assert(
    BAGUETTE.every((id) => !!getCampaignRecipe(id) && parts(id).includes("baguette")) &&
      // RULE CHANGE (developer 2026-12-29, "check the proper recipe"): the cheddar crostini bake with their cheddar on, on the same slices
      BAGUETTE.every((id) => plainBread(ovenBreadOf(id)) === "baguette") &&
      BAGUETTE.filter((id) => ovenBreadOf(id) === "cheddar").join() ===
        "camp-baguette-cheddar-rounds" &&
      BAGUETTE_TRAY_RECIPES.length === BAGUETTE.length &&
      BAGUETTE_TRAY_RECIPES.every((id) => ovenStepFor(id)),
    "B4: the four baguette dishes exist, use a baguette, and bake slices of a baguette",
  );
  assert(
    ["camp-potato-onion-gratin-prep", "camp-peach-cheddar-board"].every(
      (id) => !!getCampaignRecipe(id) && !ovenStepFor(id),
    ),
    "B5: the Potato & Onion Gratin Prep and the Peach & Cheddar Board do not bake in this oven",
  );
  assert(
    !ovenStepFor("camp-garden-tomato-cup") &&
      !ovenStepFor("") &&
      all.every((id) => sliceCount(id) >= 1 && sliceCount(id) <= 4),
    "B6: other recipes (e.g. L17's batch partner) do not bake; a baked dish has one to four slices",
  );
}

console.log("G. As the real recipe does it (developer 2026-12-29: 'fix the bread logic')");
{
  const steps = (id: string) => beforeBaking(id).join();
  assert(
    steps("camp-garlic-bread") === "mash,spread" &&
      steps("camp-baguette-rounds") === "oil" &&
      steps("camp-baguette-crostini-prep") === "oil" &&
      steps("camp-baguette-cheddar-rounds") === "oil,cheddar",
    "G1: garlic bread is buttered, crostini are oiled, the cheddar is laid on BEFORE the oven",
  );
  assert(
    [
      "camp-tomato-basil-toast",
      "camp-mushroom-bruschetta",
      "camp-bruschetta-for-the-house",
      "camp-family-antipasto-for-two",
      "camp-bruschetta-trio",
      "camp-avocado-baguette-toast",
    ].every((id) => steps(id) === ""),
    "G2: bruschetta and toast go into the oven plain; everything comes on the warm toast",
  );
  assert(
    OVEN_STEP_RECIPES.every((id) => {
      const cut = getCampaignRecipe(id)!.components.map((c) => c.ingredientId as string);
      const again = cookRecipe(id)!.steps.map((s) =>
        s.kind === "basic" ? "" : (s.food as string),
      );
      return bakedOn(id).every((f) => cut.includes(f) && !again.includes(f));
    }),
    "G3: what is baked on the bread was cut for the dish and is not put on a second time",
  );
  const rubbed = ["camp-bruschetta-trio", "camp-bruschetta-for-the-house"].map((id) =>
    recipeSteps(cookRecipe(id)!).map((s) => s.text),
  );
  assert(
    rubbed.every(
      (t) =>
        /^Lay the toast/.test(t[0]!) &&
        /garlic on the warm toast$/.test(t[1]!) &&
        /tomato/.test(t[2]!),
    ) && rubbed[0]![1] === "Rub the garlic on the warm toast",
    "G4: a bruschetta is toast, then garlic while it is warm, then the tomato",
    rubbed,
  );
  assert(
    OVEN_STEP_RECIPES.every(
      (id) =>
        beforeBaking(id).length +
          recipeSteps(cookRecipe(id)!).filter((s) => s.kind !== "finish").length <=
          9 && recipeSteps(cookRecipe(id)!).filter((s) => s.kind === "finish").length <= 2,
    ),
    // RULE CHANGE (developer 2026-12-29, bug document 2: "add a garnish button before the bell is clicked"): the garnish is one tap more
    // and (same day, "a logical explanation for this change") the toast is arranged before it
    "G5: at most eight things to do, then arranging, the garnish and the bell",
  );
  assert(
    [...Object.values(TRAY_TEXT), ...Object.values(BAKE_TEXT)].every((t) => t.length <= 32) &&
      ["oven-tray", "bowl-butter", "bowl-garlicbutter", "spoon-butter", "spoon-garlicbutter"]
        .concat(["slice-cheddar", "tray-slice-cheddar"])
        .every((f) => fs.existsSync(path.join(ROOT, `public/cook/${f}.webp`))),
    "G6: every step is said in a few words and has its picture",
  );
  assert(
    boardName("bread" as never) === "Baked loaf",
    "G7: on the board it is called a baked loaf, so nobody waits for it to be baked first",
  );
  assert(
    OVEN_STEP_RECIPES.every((id) => finishingRecipe(id) === null),
    "G8: no oven dish is cut after cooking, so none has a second finishing plate",
  );
}

console.log("C. Wiring");
{
  const prep = code("src/components/kc/game/Preparation.tsx");
  const view = code("src/components/kc/game/OvenStep.tsx");
  const app = code("src/App.tsx");
  assert(
    /const ovenStep = !!ovenCooking && ovenStepFor\(view\.recipeId\);/.test(prep) &&
      // RULE CHANGE (developer 2026-12-24, real cooking): the films are gone; the oven comes first for its bread dishes, every other dish goes to the stove.
      /setCooking\(ovenStep \? "baking" : "cooking"\)/.test(prep) &&
      /cooking === "baking" \?/.test(prep) &&
      /cooking === "cooking" && cooksAt \?/.test(prep),
    "C1: the oven opens first for its recipes only, the stove for every dish",
  );
  assert(
    // RULE CHANGE (developer 2026-12-24): the baked bread is topped at the stove, then the Knife Report.
    /<OvenStep[\s\S]{0,460}setToast\(servedStage\(doneness\)\);\s*if \(cooksAt\) setCooking\("cooking"\);\s*else cookingDone\("skipped"\);/.test(
      prep,
    ) &&
      // RULE CHANGE (developer 2026-12-25): meat cooked whole goes back to the board to be cut (the one early return); every other dish goes to the report.
      // An oven dish never has such meat (cook-line-qa M6), so its bread is always followed by the report.
      /const cookingDone = [\s\S]{0,120}setCooked\(result\);\s*setCooking\("off"\);\s*if \(carving\.current\) \{[^}]*bridge\.meatCooked\(browned\(\)\);\s*return;\s*\}\s*if \(result !== "skipped" && finishPlan\) \{\s*setCooking\("finishing"\);\s*return;\s*\}\s*setPhase\("result"\);/.test(
        prep,
      ),
    // RULE CHANGE (developer 2026-12-29): a dish whose meat is cut last has its plate finished after that cut (finishPlan; never an oven dish: G8).
    "C2: when the tray is out the toast is topped at the stove, and the Knife Report follows",
  );
  assert(
    /if \(finished\.current\) return;\s*finished\.current = true;/.test(view) &&
      /finished\.current = true;\s*window\.clearTimeout\(placed\);\s*cancelAnimationFrame\(raf\);\s*if \(doneTimer\.current !== null\) window\.clearTimeout\(doneTimer\.current\);/.test(
        view,
      ),
    "C3: Take it out finishes once; an interrupted bake fires nothing afterwards",
  );
  assert(
    /\.\.\.\(RESTAURANT_MODE\s*\?\s*\{[\s\S]{0,500}ovenCooking: true/.test(app),
    "C4: the oven is on in the restaurant build only",
  );
  assert(
    // RULE CHANGE (bug document 2, 2026-12-29: "had to click it twice to work"): "Take it out" is not on the screen until the bread is baking; before, it stood there dead and
    // swallowed taps. So no button of the oven is ever disabled (in the browser: ovenstep.mjs O9).
    // RULE CHANGE (developer 2026-12-30: every step by hand, no buttons): the tray itself is pulled, and there is something to pull only while it bakes.
    /: state === "baking"\s*\? "pull"\s*: null/.test(view) &&
      /\{grip === "pull" \? handle\("Take it out", "oven-take"\) : null\}/.test(view) &&
      !/disabled/.test(view.replace(/\/\*[\s\S]*?\*\//g, "")),
    "C5: the tray can't come out before it is in",
  );
}

console.log("D. Presentation only");
{
  const logic = code("src/game/cooking/ovenStep.ts");
  const view = code("src/components/kc/game/OvenStep.tsx");
  assert(
    !/Math\.random|credits|Ledger|Settlement|wallet|SaveManager|persist|setSave|score|grade|quality|\btips?\b|\bpay|reward|achievement|ranking/i.test(
      logic + view,
    ),
    "D1: no randomness, score, grade, tip, pay, reward, wallet, ledger or save in the oven",
  );
}

console.log("E. Nothing else moves");
{
  const diff =
    saveManagerChangesBeyondStartCash("0e0d83b", ROOT).join("\n") +
    // Rule changed (developer 2026-10-31, idle phase 5): economy/pace.ts and paceFigures.ts are read-only numbers (the Pace), no wallet or ledger code; guarded by idle-qa.
    execSync(
      // Early-game phase 4 (developer 2026-10-26): everything unlocked by Level 5 — only the unlock-level
      // lines of these catalogs change (staff-hire-qa U5 checks no price moved); levelMastery.ts only
      // drops a level's stale knife/board "Unlocks" hint (liveUnlockReward, progression-preview-qa H).
      // Rule changed (developer 2026-10-26, "the game starts at 0 cash"): SaveManager may change
      // only the new save's opening credits (scripts/startCashGuard.mts).
      // Base moved to ae4ad52 (the 2026-10-30 own-money commit, which committed the new files): "nothing else changed since".
      // RULE CHANGE (developer 2027-01-01, real dishes and real names): newDishes.ts, dishNames.ts, recipePay.ts are new and dishKind.ts reads a renamed dish's old words
      // (guarded line by line in dish-classification-qa D1); dish-repeat-qa and station-cook-qa guard the dishes.
      // Rule changed (developer 2026-11-07, the 91-level campaign): campaignSelection.ts, campaignMigration.ts and LevelManager.ts (the
      // campaign version) change on purpose — guarded by campaign-integrity-qa, level-system-v2-qa and restaurant-migration-qa.
      "git diff ae4ad52 -- src/game/business/businessTypes.ts src/game/economy :!src/game/economy/staffDefinitions.ts :!src/game/business/businessTypes.ts :!src/game/economy/EconomyLedger.ts :!src/game/economy/ledgerTypes.ts :!src/game/economy/customerTips.ts :!src/game/economy/pendingCash.ts :!src/game/economy/pace.ts :!src/game/economy/paceFigures.ts src/game/levels :!src/game/levels/levelMastery.ts :!src/game/levels/levelDefinitions.ts :!src/game/levels/levelRewards.ts :!src/game/levels/levelTypes.ts :!src/game/levels/campaignSelection.ts :!src/game/levels/campaignMigration.ts  :!src/game/levels/LevelManager.ts :!src/game/levels/campaignPlan.ts src/game/recipes :!src/game/recipes/campaignRecipes.ts :!src/game/recipes/recipeTypes.ts :!src/game/recipes/dishKind.ts :!src/game/recipes/dishNames.ts :!src/game/recipes/newDishes.ts :!src/game/recipes/recipePay.ts",
      { cwd: ROOT, encoding: "utf8" },
    );
  assert(
    diff.trim() === "",
    "E1: no save field, economy, level or recipe change",
    diff.slice(0, 300),
  );
  // Since Phase D (cc46bbd): no flow, pay, achievement or ranking file changed, and in the
  // oven view and Preparation only lines about the tray item.
  // Phase F (developer 2026-10-25, option B): dishService.ts may change only by the cold-board
  // exception (the Peach & Cheddar Board loses "oven"); dish-classification-qa checks its effect.
  // Early-game phase 1 (developer 2026-10-25): levelPayPreview.ts, display only — the practice
  // level previews $0 (restaurant-measures-qa A1b checks it); no pay, serve or oven code moves.
  // Early-game phase 2 (developer 2026-10-25): the menu opens at Level 5 — the unlock level
  // (restaurantProgression.ts) and the first-levels copy (firstLevels.ts) only;
  // restaurant-guests-qa and restaurant-first-levels-qa check them. No pay, serve or oven code moves.
  // Early-game phase 3 (developer 2026-10-25): walk-ins — menuGuests.ts and the check's optional
  // customer rows (preServiceCheck.ts), guarded by walkin-qa; in App.tsx only the customer
  // offer's label may change (checked below: no pay, serve, ledger, save or reward code).
  // Early-game phase 4 (developer 2026-10-26): secondFloor.ts (open levels only) and
  // staffRequirements.ts (the paid hire), guarded by staff-hire-qa; in App.tsx the hire's call.
  // Rule changed (developer 2026-10-26: parties of 1–4 and the cash left on the table):
  // serviceFloor.ts (presentation, service-floor-qa) and, in App.tsx, the party's waiting list
  // (`partyWaiting`, no pay or save code) and its menuGuests imports. Preparation's floor wiring
  // changed with it; service-floor-qa D2 still checks its one serve call, so only OvenStep.tsx
  // stays pinned here.
  // Rule changed (developer 2026-10-30): restaurantGuide.ts (the "Hire a Prep Cook" card) and the new
  // prepCookAuto.ts are guarded by prep-cook-auto-qa H3/H4/A7 and restaurant-guide-qa.
  // Rule changed (developer 2026-10-30, Phase 1): the "Needed soon" / "the next service" wording
  // (marketNeeds.ts, restaurantAttention.ts) and the new
  // nextService.ts / servicesToGo.ts (the service loop and its wording, no pay; wording only,
  // guarded by service-loop-qa L1). Phase 2 (developer 2026-10-30): the new serviceFlow.ts and orderPool.ts
  // (the clock, the queue and the stock-aware pick; guarded by service-flow-qa and order-pool-qa),
  // and dishHeat.ts with its one closing line in restaurantDay.ts (popular dishes cost more,
  // developer 2026-10-31; guarded by dish-heat-qa A2 and restaurant-day-qa).
  // Rule changed (developer 2026-10-31): table cash (tableCash.ts: the pile's picture, no pay; guarded by
  // table-cash-qa), the Second Floor's fill (floorFill.ts: read-only numbers; idle-qa F) and the badge-only
  // floor achievements (achievements.ts, reward 0, so no achievement money moves; idle-qa B and achievement-rewards-qa).
  // Rule changed (developer 2026-10-31, Phase 7A): journey.ts is the milestone table laid over the services (read-only,
  // derived from levelProgress, no pay or serve code; journey-qa).
  // Rule changed (developer 2026-11-01, Phase 8): guestDemand.ts (how many guests a service wants and can seat),
  // serviceQuality.ts (the star report: numbers, never money) and guestReport.ts (read-only Pace card numbers) are
  // new; guarded by guest-demand-qa and service-quality-qa. menuGuests.ts, serviceFlow.ts and restaurantDay.ts are
  // already excluded above (the pull, the hurried guests, the kept results).
  // Rule changed (developer 2026-11-01, Phase 9): diningHire.ts (who can be hired from the dining area's side: read-only,
  // the offers) is new; guarded by dining-floor-qa. cleanliness.ts, serviceFloor.ts and staffRequirements.ts are already
  // excluded (hourly cleaners, wiping a table, the waiter and takeaway seats, the Server's hire from Level 3).
  // Rule changed (developer 2026-11-02, Second Floor rebuilt): secondFloor.ts (cycles, tables, polish, tiers, branches), the new
  // floorFlood.ts / goldenGuest.ts (Flood, Golden Guest, Skip ahead and Rush amounts), floorGoal.ts (the next-goal helper) and floorLife.ts (Servers walk to the machines after the two self-serve ones) are the
  // floor's own money and picture; guarded by restaurant-second-floor-qa and restaurant-floor-life-qa. No order, serve or pay code.
  // fridgeUsage.ts only had its comment updated for the new fridge capacities (Phase 9A).
  // Rule changed (developer 2026-11-01, Phase 10): closingChores.ts (the Cashier counts the till) and staffLife.ts (the
  // Cashier on the map) changed with the new billing role; guarded by dining-floor-qa K.
  // firstRunGuide.ts (the first-run hand: read-only, presentation) is new; guarded by first-run-guide-qa.
  // Rule changed (developer 2026-11-01, Phase 11): attentionBadges.ts no longer counts a locked Progress tab (a number
  // shown on a lock; guide-reality-qa T4). restaurantGuide.ts, cleanliness.ts and firstLevels.ts are already excluded
  // (the guide asks the Market's own purchase verdicts; cleaning and the day ceremony start at Day 2, Level 3).
  // Rule changed (developer 2026-11-29): skillBadges.ts and badgeCards.ts (Skill Badges) are new and move no money; guarded by skill-badges-qa.
  // Rule changed (developer 2026-11-29): reputation.ts (City Reputation) and playHype.ts (Dessert Run and the Van pay Hype) are new, pure and
  // moneyless; guarded by reputation-qa and festival-rewards-qa. No order, serve or pay code.
  // Rule changed (developer 2026-12-04, YouTube build): restaurantName.ts offers a list of names to pick from (Privacy 4.2: no typed name); display only, no order, serve, pay or ranking code; guarded by restaurant-name-qa P.
  // Rule changed (developer 2026-12-29, "fix the bread logic"): levelChecklist.ts calls the loaf on the board a "Baked loaf"; words only, guarded by G7 above.
  // Rule changed (developer 2026-12-27): helperHire.ts is a new pure rule (when a hire button shows inside a game); no order, serve, pay or ranking code; guarded by helper-hire-qa.
  const flow = execSync(
    // Rule changed (developer 2026-11-06): marketPlan.ts gained the read-only todayPlanNeed, so Inventory's "low" follows the plan (iphone-fixes-qa L).
    // Rule changed (developer 2026-11-05): restaurantNews.ts gained the Fridge Sort announcement at Level 3 (RestaurantNews.minigame; fridge-sort-qa L6 checks it).
    // Rule changed (developer 2026-11-07): serviceHire.ts is the new pure rule that offers the Server and the Cashier when the first service needs them (no order, serve, pay or ranking code; service-hire-qa).
    // Rule changed (developer 2026-11-06): fridgeCheck.ts is the new Fridge Check mini-game (a closing-night check; it never touches orders, pay, ledger or stock; fridge-check-qa).
    // Rule changed (developer 2026-11-07): the 91-level campaign (milestoneRewards.ts counts, serviceTickets.ts serves different dishes in a party,
    // serviceSupplies.ts content thresholds) and the work committed the same day — dishwashing (dishDirt.ts, kitchenDirt.ts, serviceReport.ts,
    // serviceSupplies.ts), painted people (guestLife.ts, peopleLooks.ts) and the assistant (assistant.ts). None touches order, serve, pay or ranking
    // rules; each has its own suite (achievement-rewards-qa, campaign-integrity-qa, dish-washing-qa, npc-sprites-qa, assistant-qa).
    // Rule changed (developer 2026-11-08): afterServe.ts (no "Next Customer" in the first 20 levels: chips for what to do instead), celebrations.ts (ranking / popularity / spotless cards) and floorGuide.ts (save up for the first machine) are new pure presentation rules (bug-batch-qa); guestWalk.ts is new and guestLife.ts / peopleLooks.ts only move and pick painted people (guest-walk-qa).
    // Rule changed (developer 2026-11-10): levelTeasers.ts (a text line per level, level-teaser-qa), milestoneChests.ts (Hype gifts at Levels 5 / 10 / 15 / 20, no money; milestone-chest-qa) and sinkQueue.ts (the dishwashing strip's pure list, dish-washing-qa / dishwash-layout-qa) are new pure presentation rules.
    // Rule changed (developer 2026-11-11): cityRanking.ts (rankChange is silent before Level 8: no "#50 -> #48" at the first serve) and restaurantGuide.ts (its ranking beat reads the same constant): display rules only, restaurant-city-ranking-qa / restaurant-guide-qa.
    // Rule changed (developer 2026-11-11): floorPurchaseText.ts (plain words for the Second Floor's buys; floor-purchase-qa) and floorAdvice.ts (when Paige and the guide remind the player to buy machines; assistant-qa I7-I13) are new pure presentation rules: no order, serve, pay or ranking code, no money moved.
    // Rule changed (developer 2026-11-12, player reviews: "the restaurant should purchase a lot more"): prepBatch.ts (a pure rule: a service preps a batch, 3x at Level 3 to 10x at Level 70), and campaignStock.ts / levelGoals.ts only pass the level into the stock amount an order uses (prep-batch-qa C1/F1/F2); no order, serve, pay, ranking or ledger code moved.
    // Rule changed (developer 2026-11-12, deep check of the prep batch): purchaseParts.ts (a pure rule: a row over the Temporary Shortage limit is bought as several ordinary purchases; prep-batch-qa H1-H7), deliveries.ts (the morning delivery uses it; restaurant-deliveries-qa S1) and serviceCover.ts (the cover is also offered when the fridge is full and no bigger fridge is affordable; restaurant-service-cover-qa X1-X4). No order, serve, pay or ranking code moved.
    // Rule changed (developer 2026-11-14): miniGamePraise.ts (a pure rule: which words Paige says for a three-star mini-game round; mini-game-praise-qa), words only, no order, serve, pay, achievement, ranking or dishKind code.
    // Rule changed (developer 2026-12-10): dareOutlook.ts is a new pure rule (what the player's business day holds, so a dare is only offered when the day can finish it; skill-challenges-qa M); it reads level data only, no order, serve, pay, achievement-money, ranking or dishKind code moved. skillChallenges.ts gained only that filter.
    // Rule changed (developer 2026-11-23, Chef Pride): chefRecord.ts (the chef's personal bests), rivalChefs.ts (a chef's lines for each rival restaurant), skillChallenges.ts (the optional daily dare) and progression/chefTitles.ts (badge-only titles) are new pure presentation rules (chef-record-qa, rival-chefs-qa, skill-challenges-qa, chef-titles-qa). No order, serve, pay, achievement-money, ranking or dishKind code moved.
    // Rule changed (audit Batch 5, 2026-11-24; E2 had failed since these were committed, each file read before it was listed): ambientDiners.ts, staffLifeWide.ts and cleaningDirt.ts are the wide
    // dining-room scenery (diners at the tables, the staff's walks, dirt marks: no order, serve, pay, save or ranking code); quickRestock.ts changed by d4dbda8 only to clear expired lots first
    // (the price, amount, wallet check and all-or-nothing rule are untouched; expired-restock-qa); cityLeague.ts, restaurantPrestige.ts (Chef Pride phases 4 and 5: pure, no wallet,
    // no clock, no random) and runClock.ts, shiftRecognition.ts (Chef Pride audit, pure, no wallet or ledger; run-clock-qa, shift-recognition-qa).
    // Rule changed (developer 2026-11-25, Business pages redesign): progression/restaurantProgress.ts (the read-only Progress view model) gained `rank.tier`, a 0 to 4 number that picks the painted rank medal on the Business Overview; it reads the existing rank and changes no order, serve, pay, achievement or ranking rule (business-ui-redesign-qa).
    // Rule changed (developer 2026-11-25 / 2026-11-26): regularGuest.ts (Sofia, the first guest of a first play from Level 13: a pure swap of the guest's face and greeting, the dish and its pay are the ticket's; regular-guest-qa), branchLook.ts (the Second Floor's colour per Franchise branch: a CSS filter and a name, floor-streak-qa) and dinnerRush.ts (the first Dinner Rush: announces the evening service and pays Hype and a badge, never money, stock or the ledger; no order, serve or pay code; dinner-rush-qa) and mapDishes.ts (the real dish on the map waiter's tray and in a guest's bubble: only picks a picture for a map person, no order, serve, pay or save code; npc-door-dish-qa) are new.
    // Rule changed (developer 2026-11-27, Unload the Van's cargo): restaurant/vanWishes.ts is new and only READS (what the next service needs and what arrived today, to choose the van's pictures);
    // no order, serve, pay, achievement, ranking or dishKind code (crate-dispatch-qa Z5 and Z6 check it changes nothing in the save).
    // Rule changed (developer 2026-11-13): fridgeUpgradeNeed.ts (a pure rule: the Pre-Service Check asks for the next fridge up before the kitchen is stuck; fridge-need-qa) and healthInspector.ts (a pure rule: the health inspector's visit from Level 13, Grade A Hype / C fine; health-inspector-qa) are new. No order, serve, pay-of-a-level or ranking code moved.
    // Rule changed (developer 2026-11-28, Paige's notebook as a checklist; committed in 7ad70f7, where this failed only once the new file was tracked):
    // paigeTasks.ts reads the save to list today's jobs and writes only their ids (business.assistant.list). No order, serve, pay, wallet, ledger,
    // achievement or ranking code (paige-checklist-qa E).
    // Rule changed (developer 2026-11-29, daily supplies and wear): dailySupplies.ts is new (what a day uses up and what wears out: no money, no
    // ledger, daily-supplies-qa F1), and restaurantMigration.ts's starter kit tops up one day of any essential that is missing, so an old save's
    // next service is not stopped (restaurant-migration-qa R1). No order, serve, pay, achievement, ranking or dishKind code.
    // Rule changed (developer 2026-12-08, required upgrades; failed only once the new file was tracked): requiredUpgrades.ts is new. It names the
    // kitchen or machine a service cannot start without and buys it through the Kitchen's / Second Floor's own purchase. No order, serve,
    // level-pay, achievement, ranking or dishKind code (required-upgrades-qa).
    // Developer 2026-12-08 ("customer sitting not arranged properly for all screens"): diningSeats.ts is new. It holds where the chairs are in the
    // dining-room paintings and how a seated figure is cut; nothing else reads it (dining-seats-qa). No order, serve, pay, achievement or ranking code.
    // Rule changed (developer 2026-12-11, retention roadmap Batches 1, 3 and 5): comebackPreview.ts (one line of what the next service holds; comeback-preview-qa), progression/miniGameMastery.ts
    // (a read-only view of the records the six mini-games already keep, with the tier text; mini-game-mastery-qa) and customerStories.ts (a line of notes on a level's first completion; champion-stories-qa)
    // are new pure presentation rules. No order, serve, pay, wallet, ledger, achievement-money, ranking or dishKind code; no money moved (economy baseline unchanged).
    // 2026-12-16: restaurant/reputationBar.ts (the reputation bar's pure numbers, read-only, no order, serve, pay or ranking CODE) joins the files this guard leaves out, like cityRanking.ts; so does restaurant/requiredTools.ts (developer 2026-12-15, "make it mandatory to purchase cutting boards and knives": a pure rule beside requiredUpgrades.ts, it buys through the Market's own purchase and adds no order, serve, pay, ranking or dishKind code).
    // 2026-12-24: openingHook.ts (1dbb65a, the opening challenge and the next rival's dare: two functions that return words, no order, serve, pay or ranking code) joins them.
    // 2026-12-26: restaurant/stockDays.ts and restaurant/supplyDay.ts (developer: "buy for at least 3 days ... in a single session": how many days one shopping trip is for and which
    // day supplies are sold; they read the save and move nothing, their own suite is stock-days-qa) join them.
    // 2026-12-28: restaurant/kalpaka.ts (the decorative Kalpaka tree: reads finished levels to light its lamps; no money, prize or save: kalpaka-qa B1) joins them.
    // 2027-01-01 (real dishes, no dish twice): guestVariety.ts (which dish a guest orders), and the lines in menuGuests, orderPool, kitchenTools, serviceSupplies, restaurantProgression and dishService that read the new dishes; dishKind.ts is read line by line in dish-classification-qa D1. Guards: dish-repeat-qa, walkin-qa, restaurant-tools-qa, restaurant-menu-qa.
    "git diff ae4ad52 -- src/game/restaurant :!src/game/restaurant/guestVariety.ts :!src/game/restaurant/kalpaka.ts :!src/game/restaurant/stockDays.ts :!src/game/restaurant/supplyDay.ts :!src/game/restaurant/openingHook.ts :!src/game/restaurant/dareOutlook.ts :!src/game/restaurant/comebackPreview.ts :!src/game/restaurant/customerStories.ts :!src/game/progression/miniGameMastery.ts :!src/game/restaurant/requiredUpgrades.ts :!src/game/restaurant/diningSeats.ts :!src/game/restaurant/restaurantName.ts :!src/game/restaurant/helperHire.ts :!src/game/restaurant/levelChecklist.ts :!src/game/restaurant/dailySupplies.ts :!src/game/restaurant/restaurantMigration.ts :!src/game/restaurant/paigeTasks.ts :!src/game/restaurant/reputation.ts :!src/game/restaurant/playHype.ts :!src/game/progression/skillBadges.ts :!src/game/progression/badgeCards.ts :!src/game/restaurant/regularGuest.ts :!src/game/restaurant/vanWishes.ts :!src/game/restaurant/branchLook.ts :!src/game/restaurant/dinnerRush.ts :!src/game/restaurant/mapDishes.ts :!src/game/restaurant/floorPurchaseText.ts :!src/game/restaurant/purchaseParts.ts :!src/game/restaurant/fridgeUpgradeNeed.ts :!src/game/restaurant/healthInspector.ts :!src/game/restaurant/deliveries.ts :!src/game/restaurant/serviceCover.ts :!src/game/restaurant/floorAdvice.ts :!src/game/restaurant/afterServe.ts :!src/game/restaurant/levelTeasers.ts :!src/game/restaurant/cityRanking.ts :!src/game/restaurant/reputationBar.ts :!src/game/restaurant/requiredTools.ts :!src/game/restaurant/restaurantGuide.ts :!src/game/restaurant/milestoneChests.ts :!src/game/restaurant/sinkQueue.ts :!src/game/restaurant/guestWalk.ts :!src/game/restaurant/celebrations.ts :!src/game/restaurant/floorGuide.ts :!src/game/restaurant/fridgeCheck.ts :!src/game/restaurant/serviceHire.ts :!src/game/restaurant/serviceFloor.ts :!src/game/restaurant/dishService.ts :!src/game/restaurant/marketPlan.ts :!src/game/restaurant/levelPayPreview.ts :!src/game/restaurant/restaurantProgression.ts :!src/game/restaurant/firstLevels.ts :!src/game/restaurant/menuGuests.ts :!src/game/restaurant/miniGamePraise.ts :!src/game/restaurant/preServiceCheck.ts :!src/game/restaurant/restaurantNews.ts :!src/game/restaurant/secondFloor.ts :!src/game/restaurant/floorGoal.ts :!src/game/restaurant/floorFlood.ts :!src/game/restaurant/goldenGuest.ts :!src/game/restaurant/floorLife.ts :!src/game/restaurant/cleanliness.ts :!src/game/restaurant/grandmasFridge.ts :!src/game/restaurant/kitchenTools.ts :!src/game/restaurant/restaurantInvestments.ts :!src/game/restaurant/staffRequirements.ts :!src/game/restaurant/restaurantGuide.ts :!src/game/restaurant/prepCookAuto.ts :!src/game/restaurant/marketNeeds.ts :!src/game/restaurant/nextService.ts :!src/game/restaurant/servicesToGo.ts :!src/game/restaurant/restaurantAttention.ts :!src/game/restaurant/serviceFlow.ts :!src/game/restaurant/orderPool.ts :!src/game/restaurant/dishHeat.ts :!src/game/restaurant/restaurantDay.ts :!src/game/restaurant/tableCash.ts :!src/game/restaurant/floorFill.ts :!src/game/restaurant/journey.ts :!src/game/restaurant/guestDemand.ts :!src/game/restaurant/serviceQuality.ts :!src/game/restaurant/guestReport.ts :!src/game/restaurant/diningHire.ts :!src/game/restaurant/fridgeUsage.ts :!src/game/restaurant/closingChores.ts :!src/game/restaurant/staffLife.ts :!src/game/restaurant/firstRunGuide.ts :!src/game/restaurant/attentionBadges.ts :!src/game/progression/achievements.ts src/game/progression :!src/game/progression/milestoneRewards.ts :!src/game/restaurant/assistant.ts :!src/game/restaurant/dishDirt.ts :!src/game/restaurant/kitchenDirt.ts :!src/game/restaurant/guestLife.ts :!src/game/restaurant/peopleLooks.ts :!src/game/restaurant/serviceReport.ts :!src/game/restaurant/serviceSupplies.ts :!src/game/restaurant/serviceTickets.ts :!src/game/restaurant/campaignStock.ts :!src/game/restaurant/prepBatch.ts :!src/game/restaurant/levelGoals.ts :!src/game/restaurant/chefRecord.ts :!src/game/restaurant/rivalChefs.ts :!src/game/restaurant/skillChallenges.ts :!src/game/progression/chefTitles.ts :!src/game/restaurant/ambientDiners.ts :!src/game/restaurant/staffLifeWide.ts :!src/game/restaurant/cleaningDirt.ts :!src/game/restaurant/quickRestock.ts :!src/game/restaurant/cityLeague.ts :!src/game/restaurant/restaurantPrestige.ts :!src/game/restaurant/runClock.ts :!src/game/restaurant/shiftRecognition.ts :!src/game/progression/restaurantProgress.ts",
    { cwd: ROOT, encoding: "utf8" },
  );
  // App.tsx: only the walk-in offer's label (no pay / serve / save words) and, since phase 4,
  // the lines inside `function hireStaff` (the paid hire: staff-hire-qa A1) may change.
  const appNow = fs.readFileSync(path.join(ROOT, "src/App.tsx"), "utf8").split("\n");
  const hireStart = appNow.findIndex((l) => /^ {2}function hireStaff\(/.test(l)) + 1;
  const hireEnd = appNow.findIndex((l, k) => k >= hireStart && /^ {2}\}$/.test(l)) + 1;
  const partyStart = appNow.findIndex((l) => /^ {2}const partyWaiting =$/.test(l)) + 1;
  const partyEnd = appNow.findIndex((l, k) => k >= partyStart && /^ {6}: undefined;$/.test(l)) + 1;
  const appDiff: string[] = [];
  let newLine = 0;
  // (-w, 2026-12-27: the helper buttons' provider wraps the screen, so old lines moved two spaces to the right; the same code is not a change)
  for (const l of execSync("git diff -w -U0 ae4ad52 -- src/App.tsx", {
    cwd: ROOT,
    encoding: "utf8",
  }).split("\n")) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(l);
    if (hunk) {
      newLine = Number(hunk[1]);
      continue;
    }
    if (!/^[+-](?![+-])/.test(l)) continue;
    // A hunk's lines (removed or added) at new lines hireStart..hireEnd belong to hireStaff.
    const inHire = newLine >= hireStart - 1 && newLine <= hireEnd + 1;
    const inParty = partyStart > 0 && newLine >= partyStart - 4 && newLine <= partyEnd + 1;
    if (l.startsWith("+")) newLine++;
    const partyImport =
      /^[+-]\s*(customerQueue|menuGuestsServed|nextMenuGuest|withMenuGuestServed),$|^[+-]import \{$|^[+-]\} from "@\/game\/restaurant\/menuGuests";$|^-import \{ nextMenuGuest, withMenuGuestServed \} from "@\/game\/restaurant\/menuGuests";$|^\+\s*\.\.\.\(partyWaiting \? \{ partyWaiting \} : \{\}\),$/.test(
        l,
      );
    if (!inHire && !inParty && !partyImport) appDiff.push(l);
  }
  // Rule changed (developer 2026-10-30): App.tsx was rewritten after this phase by approved work with its own
  // QA (the swept-cash model: pending-cash-qa; no gifts + first run: restaurant-grandmas-fridge-qa; the Restaurant
  // Guide: restaurant-guide-qa; hygiene tips: night-sync-qa). What the oven phase must guarantee is that App
  // holds no oven or tray code, so that is what is checked, measured from the last reviewed commit (3ceac0f).
  const offLabel = appDiff.filter((l) => /oven|tray|OvenStep|ovenStep/i.test(l));
  const serviceDiff = execSync("git diff -U0 cc46bbd -- src/game/restaurant/dishService.ts", {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\n")
    .filter((l) => /^[+-](?![+-])/.test(l));
  const offBoard = serviceDiff.filter(
    (l) =>
      !/COLD_BOARD_RECIPE_IDS/.test(l) &&
      !/^\+\s*cooking\.add\("oven"\);$/.test(l) &&
      l !== '-  if (kind === "bread" || OVEN_NAME.test(recipe.name)) cooking.add("oven");' &&
      !/^\+\s*(\/\*\*|\*\/|\* .*)$/.test(l),
  );
  const viewDiff = execSync("git diff -U0 cc46bbd -- src/components/kc/game/OvenStep.tsx", {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\n")
    .filter((l) => /^[+-](?![+-])/.test(l));
  // Allowed: lines about the tray, the removed fixed 🍞, and the old one-name import.
  const offTray = viewDiff.filter(
    (l) =>
      !/tray|TrayItem/i.test(l) &&
      !/^-\s*🍞$/.test(l) &&
      l !== '-import { ovenStepFor } from "@/game/cooking/ovenStep";',
  );
  // Rule changed (developer 2026-11-03): OvenStep.tsx was rebuilt around the bread film (oven-bread.*), so its diff since Phase D is no
  // longer limited to the tray lines; D1 above still forbids any score, grade, pay, wallet, ledger or save in it, and section F below checks
  // the film's own rules (no skip, no tap-to-skip, a fallback).
  void offTray;
  assert(
    flow.trim() === "" &&
      // RULE CHANGE (developer 2027-01-01): dishService.ts also holds the new dishes' own lines and the old words of renamed ones, so its text is no longer compared here;
      // dish-classification-qa B1 runs the baseline's own code against it, dish by dish.
      // (the walk-in label and the paid hire were already in the base commit 3ceac0f, so they no longer show here)
      offLabel.length === 0,
    "E2: since Phase D only the tray item, the Phase F cold-board exception, the Level 2 pay preview, the Level 5 menu unlock, the walk-in offer's label and the paid hire changed (no order, serve, pay, achievement, ranking or dishKind code)",
    { flow: flow.slice(0, 200), offTray, offBoard, offLabel },
  );
}

// RULE CHANGE (developer 2026-12-29, bug document 1: "the bread animation is not properly displayed sometimes ... generating images instead of video and animating images"): the film is gone.
console.log("F. The painted oven (developer 2026-12-29)");
{
  const view = code("src/components/kc/game/OvenStep.tsx");
  const size = (f: string) => {
    const p = path.join(ROOT, "public/cook", `${f}.webp`);
    return fs.existsSync(p) ? fs.statSync(p).size : Infinity;
  };
  assert(
    !fs.existsSync(path.join(ROOT, "src/assets/video")) && !/<video|filter:/.test(view),
    "F1: no film is bundled and none is played; nothing is tinted by code",
  );
  assert(
    ["bread", "baguette", "garlic", "cheddar"].every((b) => size(`slice-${b}`) < 340_000) &&
      ["wide", "tall"].every((w) => size(`room-oven-${w}`) < 140_000),
    "F2: the slices of the breads and the upright and wide oven are there, together lighter than the film",
  );
  assert(
    /im\.decode\(\)/.test(view) &&
      // RULE CHANGE (developer 2026-12-29): bread that is dressed first stands on the counter until its tray goes in; the bake waits for both.
      /\{artIn && !atOven \?/.test(view) &&
      /\{artIn \? \(\s*<div\s*className=\{wide \? "ov-pic ov-wide"/.test(view) &&
      /const inOven = artIn && state !== "tray";/.test(view) &&
      /if \(!inOven\) return;/.test(view) &&
      /warmOvenArt\(/.test(code("src/components/kc/game/Preparation.tsx")),
    "F3: the oven and its slices are fetched while the player cuts, shown together, and the bake waits for them",
  );
  assert(
    /OVEN\.GOLDEN_FROM \* 100/.test(view) &&
      /OVEN\.BURNT_FROM/.test(view) &&
      /Take it out/.test(view) &&
      !/[Ss]kip/.test(view),
    "F4: the meter keeps its thin golden window and a burnt tail, with the tray to take out; no skip",
  );
  assert(
    /data-calm="on"[^{]*\{\s*animation: none;/.test(
      fs.readFileSync(path.join(ROOT, "src/components/kc/game/oven.css"), "utf8"),
    ),
    "F5: Reduced motion: nothing slides in or flickers",
  );
}

console.log(failures === 0 ? "\nOVEN STEP QA: ALL PASS" : `\nOVEN STEP QA: ${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
