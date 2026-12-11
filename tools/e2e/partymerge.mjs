// PARTY MERGE IN THE REAL GAME (developer 2026-12-10): Level 13 is ONE table of three dishes (shareCommonPrep). Plays the cutting of each plate and reads the scene's
// steps: the first plate is cut in full, a later plate drops the steps an earlier plate already made (Bruschetta Trio and Caprese share the sliced tomato and the
// chopped basil). Prints PASS/FAIL and exits 1 on a failure.
import { MOVED_IN_BUSINESS, launch, boot, readSave, seedSave, sleep, shot } from "./harness.mjs";
import { driveService, serviceSave, watchBanner, bannerSeen } from "./servicedrive.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const readSteps = (page) =>
  page.evaluate(() => {
    const root = document.getElementById("root");
    const key = Object.keys(root).find((k) => k.startsWith("__reactContainer$"));
    const stack = [root[key]];
    const seen = new Set();
    let game = null;
    while (stack.length && !game) {
      const f = stack.pop();
      if (!f || seen.has(f)) continue;
      seen.add(f);
      for (let st = f.memoizedState; st && typeof st === "object"; st = st.next) {
        const cur = st.memoizedState && st.memoizedState.current;
        if (cur && cur.game && cur.game.scene && cur.game.scene.getScene) {
          game = cur.game;
          break;
        }
      }
      if (f.child) stack.push(f.child);
      if (f.sibling) stack.push(f.sibling);
    }
    const sc = game?.scene.getScene("Preparation");
    if (!sc || !Array.isArray(sc.steps)) return null;
    return sc.steps.map((s) => `${s.ingredientId}:${s.techniqueId}`);
  });
const [VW, VH] = (process.env.VIEW ?? "390x844").split("x").map(Number);
await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1, hasTouch: true });
const LEVEL = 13;
const ING = ["tomato", "mozzarella", "basil", "bread", "garlic", "avocado", "lime"];
const full = serviceSave({
  level: LEVEL,
  ingredients: ING,
  quantity: 40,
  // Level 13's own duties are met first: the car park played once, and the Growing Kitchen (required by Level 10) owned
  business: {
    carPark: { howto: true, rounds: 1, doneDay: 7 },
    firstPlays: ["car-park", "fridge-check", "fridge-sort", "inspection"],
  },
  top: {
    ownedKitchenUpgradeIds: ["humble-kitchen", "growing-kitchen"],
    equippedKitchenUpgradeId: "growing-kitchen",
    levelProgress: {
      currentLevelId: `level-${LEVEL}`,
      highestUnlockedLevelId: `level-${LEVEL}`,
      completedLevelIds: Array.from({ length: LEVEL - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
  },
  seedSave,
  MOVED_IN_BUSINESS,
});
await watchBanner(page);
await boot(page, full);
await sleep(2500);
// every cutting board the service opens: its steps are read each time the driver acts, and a new list is a new plate
const plates = [];
const r = await driveService(page, {
  maxMs: 420000,
  onStep: async () => {
    const steps = await readSteps(page);
    if (steps && JSON.stringify(steps) !== JSON.stringify(plates[plates.length - 1] ?? null))
      plates.push(steps);
  },
});
await shot(page, "party-merge");
console.log("plates (steps of each cutting board):", JSON.stringify(plates));
check(
  "1 the level was played to its end (Level Complete card)",
  r.ok,
  r.stuck ?? r.steps?.slice(-5),
);
check("2 three cutting boards, one per dish of the table", plates.length === 3, plates.length);
check(
  "3 the first plate is cut in full (Caprese: slice, slice, chop)",
  plates[0]?.length === 3,
  plates[0],
);
check(
  "4 the second dish drops what the first already made (Bruschetta Trio is 6 steps alone)",
  (plates[1]?.length ?? 99) < 6,
  plates[1],
);
const bad = logs.filter(
  (l) => /error/i.test(l) && !/favicon|net::|Failed to load resource/i.test(l),
);
check("5 no console errors", bad.length === 0, bad.slice(0, 3));
// Retention Batch 1 (2026-12-11): the Level Complete card carries one true next-goal line, in services
const banners = await bannerSeen(page);
// (the next service is Level 14, an even one: a badge on its way may take the line; otherwise it is the unlock)
const nextLine =
  banners
    .flatMap((b) => b.notes ?? [])
    .find(
      (n) =>
        /^(🔜 Next: |🏅 )/.test(n) &&
        /(after the next service|in \d+ services| to (Apprentice|Sous Chef|Master Chef))$/.test(n),
    ) ?? null;
check(
  "6 the Level Complete card carries the next-goal line (services, no level number)",
  !!nextLine && !/level\s*\d/i.test(nextLine),
  nextLine,
);
await browser.close();
const failed = results.filter((x) => !x.ok);
console.log(
  failed.length ? `PARTY MERGE E2E: ${failed.length} FAILED` : "PARTY MERGE E2E: ALL PASS",
);
process.exit(failed.length ? 1 : 0);
