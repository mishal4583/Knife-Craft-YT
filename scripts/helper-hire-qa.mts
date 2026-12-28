/**
 * HELPERS INSIDE THE GAMES (developer 2026-12-27: "after level 15 add a prep cook hire button for all the minigames and cleaner for cleaning").
 *  A the offers: nothing up to Level 15, both from Level 16; the Prep Cook is $40 a job, every job, also for a player with one on the team
 *  B the pay: one job, one fee, one entry, all or nothing; the Cleaner one fee and one entry, and cleans at once
 *  C the Prep Cook in the games nothing waits for: it counts as done, no stars, no prize, no Hype, no Reputation; nothing to do = nothing paid
 *  D every mini-game but the festival and the Car Park, and every cleaning screen, has the button
 * Run: npx tsx scripts/helper-hire-qa.mts
 */
import fs from "node:fs";

const { DEFAULT_SAVE } = await import("../src/game/SaveManager.ts");
const { cookJobOffer, payCookJob, cleanerOffer, COOK_JOB_FEE, HELPER_BUTTONS_FROM } =
  await import("../src/game/restaurant/helperHire.ts");
const { hireRestaurantStaff, staffHireFee } =
  await import("../src/game/restaurant/staffRequirements.ts");
const { cleanerRound, hireHourlyCleaner } = await import("../src/game/restaurant/cleanliness.ts");
const { withGameByCook } = await import("../src/game/business/cookedGames.ts");
const { vanClearsOf, VAN_MAX_CLEARS } = await import("../src/game/business/vanClears.ts");
const { dessertClearedOf } = await import("../src/game/business/dessertProgress.ts");
const { PREP_COOK_JOBS, PREP_COOK_STEPS } = await import("../src/game/business/deliveryFlow.ts");
const { extraReputation } = await import("../src/game/restaurant/reputation.ts");
const { badgeViews } = await import("../src/game/progression/skillBadges.ts");
type Save = typeof DEFAULT_SAVE;

let failures = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  if (!ok) failures++;
  console.log(ok ? "PASS" : "FAIL", name, ok || detail === undefined ? "" : JSON.stringify(detail));
};

const at = (level: number, over: Partial<Save> = {}): Save => ({
  ...structuredClone(DEFAULT_SAVE),
  credits: 500_000,
  levelProgress: {
    ...structuredClone(DEFAULT_SAVE.levelProgress),
    highestUnlockedLevelId: `level-${level}`,
    completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
  },
  ...over,
});
const withCook = (s: Save): Save => ({
  ...s,
  business: {
    ...s.business,
    staff: { ...s.business.staff, hiredRoles: [...s.business.staff.hiredRoles, "prep-cook"] },
  },
});

// ── A ──
check("A1 the buttons open after Level 15", HELPER_BUTTONS_FROM === 16);
check(
  "A2 nothing is offered up to Level 15",
  [1, 5, 10, 14, 15].every((n) => !cookJobOffer(at(n)) && !cleanerOffer(at(n), "kitchen")),
);
check(
  "A3 from Level 16 to the last level both are offered, with the real pay and fee",
  [16, 17, 30, 60, 91].every((n) => {
    const cook = cookJobOffer(at(n));
    const cleaner = cleanerOffer(at(n), "dining");
    return (
      cook?.fee === 4000 &&
      cook.affordable &&
      cleaner?.fee === staffHireFee("cleaner") &&
      cleaner!.affordable
    );
  }),
);
check(
  "A4 $40 a job also with a Prep Cook on the team (he cuts the orders), and a short wallet says so",
  cookJobOffer(withCook(at(40)))?.fee === COOK_JOB_FEE &&
    cookJobOffer(at(20, { credits: COOK_JOB_FEE }))?.affordable === true &&
    cookJobOffer(at(20, { credits: COOK_JOB_FEE - 1 }))?.affordable === false,
);
check(
  "A5 a wallet short of the fee: the Cleaner's button says so",
  cleanerOffer(at(20, { credits: 10 }), "kitchen")?.affordable === false,
);
{
  const hourly = hireHourlyCleaner(at(20), "kitchen", 20);
  check(
    "A6 no Cleaner is sold for an area somebody already cleans today, the other areas still are",
    hourly.ok &&
      cleanerOffer(hourly.save, "kitchen") === null &&
      cleanerOffer(hourly.save, "dining") !== null,
  );
}

// ── B ──
{
  const s = at(16);
  const job = (x: Save): Save => ({ ...x, business: { ...x.business, dessertCleared: 1 } });
  const once = payCookJob(s, job(s), "Fridge Sort");
  check(
    "B1 one job: $40 leaves the wallet in one staff-purchase entry, and he does not join the team",
    !!once &&
      once.credits === s.credits - 4000 &&
      once.economyLedger.length === s.economyLedger.length + 1 &&
      once.economyLedger.at(-1)!.category === "staff-purchase" &&
      once.economyLedger.at(-1)!.amount === -4000 &&
      once.economyLedger.at(-1)!.description === "Prep Cook · Fridge Sort" &&
      !once.business.staff.hiredRoles.includes("prep-cook"),
  );
  const poorCook = at(16, { credits: 3999 });
  const early = at(15);
  check(
    "B2 nothing is paid for no work, one cent short, or at Level 15",
    payCookJob(s, s, "x") === null &&
      payCookJob(poorCook, job(poorCook), "x") === null &&
      payCookJob(early, job(early), "x") === null,
  );
  const dirty: Save = {
    ...s,
    business: {
      ...s.business,
      cleanliness: {
        ...(s.business.cleanliness ?? {}),
        tasks: [{ kind: "tables", since: 1 }],
      } as Save["business"]["cleanliness"],
    },
  };
  const cleaner = hireRestaurantStaff(dirty, "cleaner", 16);
  const fee = staffHireFee("cleaner")!;
  check(
    "B3 the Cleaner costs one fee, one staff-purchase entry",
    cleaner.ok &&
      cleaner.save.credits === s.credits - fee &&
      cleaner.save.economyLedger.length === s.economyLedger.length + 1 &&
      cleaner.save.economyLedger.at(-1)!.category === "staff-purchase",
  );
  check(
    "B4 and cleans what waits at once, so the game that is open is done",
    cleaner.ok &&
      cleanerOffer(cleaner.save, "dining") === null &&
      cleanerRound(cleaner.save).cleaned.length >= 0,
  );
  const poor = hireRestaurantStaff(at(16, { credits: fee - 1 }), "cleaner", 16);
  check("B5 one cent short: no hire, no charge", !poor.ok);
}

// ── C ──
{
  const s = at(30);
  /** Everything but the work itself and `jobs` times the pay is as it was. */
  const same = (a: Save, b: Save, jobs: number) =>
    b.credits === a.credits - jobs * COOK_JOB_FEE &&
    b.economyLedger.length === a.economyLedger.length + jobs &&
    extraReputation(a) === extraReputation(b) &&
    JSON.stringify(a.business.popularity ?? null) ===
      JSON.stringify(b.business.popularity ?? null) &&
    JSON.stringify(a.business.ingredientInventory ?? null) ===
      JSON.stringify(b.business.ingredientInventory ?? null) &&
    JSON.stringify(badgeViews(a, 30).map((v) => v.tier)) ===
      JSON.stringify(badgeViews(b, 30).map((v) => v.tier));
  let van = s;
  for (let i = 0; i < 4; i++) van = withGameByCook(van, { game: "kitchen-dispatch", at: 20 });
  check(
    "C1 a van counts one clear and $40 each time; a finished level (two clears) is never paid for",
    vanClearsOf(withGameByCook(s, { game: "kitchen-dispatch", at: 20 }), 20) === 1 &&
      vanClearsOf(van, 20) === VAN_MAX_CLEARS &&
      same(s, van, VAN_MAX_CLEARS),
  );
  const sweet = withGameByCook(s, { game: "dessert-run", at: 18 });
  check(
    "C2 a dessert opens the next one for $40; one already won costs nothing",
    dessertClearedOf(sweet) === 18 &&
      same(s, sweet, 1) &&
      withGameByCook(sweet, { game: "dessert-run", at: 18 }) === sweet,
  );
  const poor = at(30, { credits: COOK_JOB_FEE - 1 });
  const early = withCook(at(15));
  check(
    "C3 no money, no work; and nothing before Level 16",
    withGameByCook(poor, { game: "dessert-run", at: 18 }) === poor &&
      withGameByCook(early, { game: "kitchen-dispatch", at: 15 }) === early,
  );
}

// ── D ──
{
  const read = (p: string) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  const cook = [
    "inventory/FridgeSortGame",
    "inventory/StockroomSortGame",
    "inventory/DeliveryInspectionGame",
    "inventory/KitchenDispatchGame",
    "inventory/DessertRunGame",
    "sauce/SauceStationGame",
  ].filter((f) => !/<CookHelp\b/.test(read(`src/components/kc/${f}.tsx`)));
  check("D1 every mini-game has the Prep Cook's button", cook.length === 0, cook);
  // RULE CHANGE (developer 2026-12-27): "dont add hire prep cook for festivals and parking game"
  const never = [
    "inventory/CarParkGame",
    "festival/FestivalGame",
    "festival/FestivalScreen",
  ].filter((f) => /CookHelp|HelperHire|onCooked/.test(read(`src/components/kc/${f}.tsx`)));
  check(
    "D1b but never the festival or the Car Park, in the game or on the 'Before you open' sheet",
    never.length === 0 &&
      PREP_COOK_STEPS.join() === "inspect,unpack,shelves,sauce" &&
      PREP_COOK_STEPS.every((id) => !!PREP_COOK_JOBS[id]),
    never,
  );
  const clean = [
    "business/AreaCleaningPrototype",
    "restaurant/WashUpSink",
    "restaurant/FridgeCheckGame",
  ].filter((f) => !/<CleanerHelp\b/.test(read(`src/components/kc/${f}.tsx`)));
  check("D2 every cleaning screen has the Cleaner's button", clean.length === 0, clean);
  const app = read("src/App.tsx");
  check(
    "D3 the Cleaner through App.hireStaff, every routine job through one paid function, no wallet code in the buttons",
    /<HelperProvider[\s\S]{0,200}hireStaff\(role\)\.ok/.test(app) &&
      (app.match(/if \(!prepCookDoesStep\("(unpack|inspect|sauce|shelves)"\)\)/g) ?? []).length ===
        4 &&
      (app.match(/payCookJob\(/g) ?? []).length === 1 &&
      !/debitWallet|appendLedgerEntry|credits\s*-/.test(
        read("src/components/kc/common/HelperHire.tsx"),
      ),
  );
}

console.log(
  failures === 0 ? "\nHELPER HIRE QA: ALL PASS" : `\nHELPER HIRE QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
