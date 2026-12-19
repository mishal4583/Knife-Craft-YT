/**
 * AD PACING QA (developer 2026-12-19, plan docs/planning/INTERSTITIAL-ADS-PLAN-2026-12-19.md, releases A0 to A2; YouTube Playables Monetization 2.2).
 *
 *  A  the pacing rules: not before 5 finished services or a 4-minute-old session, 4 minutes between ads, quiet after a rewarded ad, 3 a session, never after a loss;
 *  B  the gate over a whole sequence: a service that also closes the business day asks once; a repeated transition, another ad and a missing API still stop a request;
 *  C  where a break may come from: only `ResultCard`'s `leaves` buttons after a WIN, never a retry or a "Next ...", only the van, Dessert Run and finished festivals,
 *     never the routine games, never a required first play; the policy has no clock or numbers of its own (they live in adPacing.ts);
 *  D  the rule change is written down (CLAUDE.md, REFERENCE).
 *
 * Run: npx tsx scripts/ad-pacing-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { AD_PACING, pacingRefusal, type PacingState } from "../src/game/ads/adPacing.ts";
import {
  decideInterstitial,
  type InterstitialInput,
  type InterstitialPolicyState,
} from "../src/game/ads/interstitialPolicy.ts";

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
const MIN = 60_000;

console.log("A. The pacing rules");
{
  const fresh: PacingState = { shown: 0, lastShownAt: null };
  const ok = { now: 10 * MIN, sessionStartedAt: 0, services: 5, lastRewardedAt: null, won: null };
  assert(
    AD_PACING.minServices === 5 && AD_PACING.sessionCap === 3,
    "the proposed numbers: 5 services, 3 a session",
  );
  assert(pacingRefusal(fresh, ok) === null, "a settled session at 5 services may ask");
  assert(
    pacingRefusal(fresh, { ...ok, services: 4 }) === "services",
    "4 finished services: no (a new player)",
  );
  assert(pacingRefusal(fresh, { ...ok, services: 0 }) === "services", "a brand-new player: no");
  assert(
    pacingRefusal(fresh, { ...ok, now: 3 * MIN }) === "session",
    "a session under 4 minutes old: no (the launch ad just played)",
  );
  assert(pacingRefusal(fresh, { ...ok, won: false }) === "loss", "after a loss: never");
  assert(pacingRefusal(fresh, { ...ok, won: true }) === null, "after a win: yes");
  assert(
    pacingRefusal({ shown: 1, lastShownAt: 8 * MIN }, ok) === "gap",
    "2 minutes after the last ad: no",
  );
  assert(
    pacingRefusal({ shown: 1, lastShownAt: 6 * MIN }, ok) === null,
    "exactly 4 minutes after the last ad: yes",
  );
  assert(
    pacingRefusal({ shown: 3, lastShownAt: 1 * MIN }, ok) === "cap",
    "the session's third ad was the last",
  );
  assert(
    pacingRefusal(fresh, { ...ok, lastRewardedAt: 8 * MIN }) === "afterRewarded",
    "2 minutes after a rewarded ad: no",
  );
  assert(
    pacingRefusal(fresh, { ...ok, lastRewardedAt: 7 * MIN }) === null,
    "3 minutes after a rewarded ad: yes",
  );
}

console.log("B. A whole sequence");
{
  let st: InterstitialPolicyState = { handled: new Set(), shown: 0, lastShownAt: null };
  const base: Omit<InterstitialInput, "transitionId" | "now"> = {
    adActive: false,
    available: true,
    sessionStartedAt: 0,
    services: 6,
    lastRewardedAt: null,
    won: null,
  };
  const ask = (id: string, now: number, extra: Partial<InterstitialInput> = {}) => {
    const r = decideInterstitial(st, { ...base, transitionId: id, now, ...extra });
    st = r.state;
    return r.decision.show ? "show" : (r.decision as { reason: string }).reason;
  };
  assert(ask("level-1", 5 * MIN, { services: 3 }) === "services", "an early level finish: no");
  assert(ask("level-2", 5 * MIN) === "show", "the first settled break: yes");
  assert(
    ask("business-day-1", 5 * MIN + 2_000) === "gap",
    "the same service closing the business day: no (it asks once)",
  );
  assert(ask("level-3", 9 * MIN) === "show", "four minutes later: yes");
  assert(ask("level-3", 14 * MIN) === "duplicate", "the same transition again: handled once");
  assert(
    ask("game-leave:van:1", 13 * MIN, { won: true }) === "show",
    "a won van leave, 4 minutes on: the third and last",
  );
  assert(
    ask("game-leave:van:2", 30 * MIN, { won: true }) === "cap",
    "the fourth in one session: no",
  );
  assert(
    ask("lost", 40 * MIN, { won: false }) === "loss",
    'a loss answers "loss" even in a full session',
  );
  st = { handled: new Set(), shown: 0, lastShownAt: null };
  assert(ask("lossfirst", 20 * MIN, { won: false }) === "loss", "a loss on a fresh session: no");
  assert(ask("un", 20 * MIN, { available: false }) === "unavailable", "no ads API: no");
  assert(ask("act", 20 * MIN, { adActive: true }) === "adActive", "another ad in the way: no");
  assert(
    ask("afterRewarded", 20 * MIN, { lastRewardedAt: 19 * MIN }) === "afterRewarded",
    "a minute after a rewarded ad: no",
  );
}

console.log("C. Where a break may come from");
{
  const card = read("src/components/kc/common/ResultCard.tsx");
  assert(
    /action\.leaves\)\s*onLeave\?\.\(\)/.test(card),
    "ResultCard runs the break only for a `leaves` button",
  );
  assert(
    /adGame && tone === "win"/.test(card),
    "…only after a WIN and only when the game named itself (`adGame`)",
  );
  const leavesLines = (src: string) =>
    [
      ...src.matchAll(
        /testId:\s*"([\w-]+)"[^}]*?leaves:\s*true|leaves:\s*true[^}]*?testId:\s*"([\w-]+)"/g,
      ),
    ].map((m) => m[1] ?? m[2]);
  const van = read("src/components/kc/inventory/KitchenDispatchGame.tsx");
  const dessert = read("src/components/kc/inventory/DessertRunGame.tsx");
  const fest = read("src/components/kc/festival/FestivalGame.tsx");
  const all = [...leavesLines(van), ...leavesLines(dessert), ...leavesLines(fest)];
  assert(all.length >= 7, "the leave buttons are marked", all);
  assert(
    all.every((id) => /(done|leave|levels|to-list|to-kitchen)$/.test(id!)),
    "only leave buttons carry it (done / leave / levels / to-list / to-kitchen)",
    all,
  );
  assert(
    !all.some((id) => /restart|again|next|retry/.test(id!)),
    "never a retry or a 'Next ...'",
    all,
  );
  assert(
    /adGame: "van"/.test(van) && /firstWin \? \{\}/.test(van),
    "the van names itself, not on its required first win",
  );
  assert(
    /adGame: "dessert-run"/.test(dessert) && /required \? \{\}/.test(dessert),
    "Dessert Run names itself, not while its first plate is required",
  );
  assert(
    /adGame: "festival"/.test(fest) &&
      /after === null/.test(fest) &&
      /REQUIRED_FESTIVAL\.id/.test(fest),
    "a festival names itself only once finished, and not the required first one",
  );
  const routine = [
    "src/components/kc/inventory/FridgeSortGame.tsx",
    "src/components/kc/inventory/StockroomSortGame.tsx",
    "src/components/kc/inventory/DeliveryInspectionGame.tsx",
    "src/components/kc/inventory/CarParkGame.tsx",
    "src/components/kc/restaurant/FridgeCheckGame.tsx",
    "src/components/kc/sauce/SauceStationGame.tsx",
  ];
  assert(
    routine.every(
      (f) => !/adGame|leaves:\s*true|requestGameLeaveBreak|maybeShowInterstitial/.test(read(f)),
    ),
    "the delivery routine's small games never carry a break",
  );
  const srcDir = path.join(root, "src");
  const callers: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (
        /\.(ts|tsx)$/.test(e.name) &&
        /maybeShowInterstitial\(/.test(fs.readFileSync(p, "utf8"))
      )
        callers.push(path.relative(root, p).replace(/\\/g, "/"));
    }
  };
  walk(srcDir);
  assert(
    JSON.stringify(callers.sort()) ===
      JSON.stringify([
        "src/App.tsx",
        "src/game/ads/adBreaks.ts",
        "src/game/ads/interstitialPolicy.ts",
      ]),
    "only App (3 level and day breaks) and the shared mini-game helper ask the gate",
    callers,
  );
  assert(
    !/maybeShowInterstitial|requestGameLeaveBreak/.test(
      read("src/components/kc/game/Preparation.tsx"),
    ),
    "the cutting scene never asks (never during play)",
  );
  const policy = code("src/game/ads/interstitialPolicy.ts");
  assert(
    !/Date\.now|performance\.now|setTimeout|\b\d{4,}\b|60_000|MIN\b/.test(policy),
    "the policy holds no clock and no number of its own: they live in adPacing.ts",
  );
  assert(
    /won\s*===\s*false/.test(code("src/game/ads/adPacing.ts")) &&
      /"loss"/.test(code("src/game/ads/adPacing.ts")),
    "a loss is refused in the pacing file",
  );
  assert(
    /noteRewardedAdEnded\(\)/.test(read("src/game/PlayablesSDK.ts")),
    "a watched rewarded ad starts the quiet spell",
  );
}

console.log("D. The rule change is written down");
{
  assert(
    /Interstitial pacing/i.test(read("CLAUDE.md")) && /RULE CHANGE/.test(read("CLAUDE.md")),
    "CLAUDE.md records that this fork paces its own interstitials",
  );
  assert(/adPacing\.ts/.test(read("docs/REFERENCE.md")), "REFERENCE describes the pacing");
}

if (failures > 0) {
  console.log(`\nAD-PACING-QA: ${failures} FAILED`);
  process.exit(1);
}
console.log("\nAD-PACING-QA: ALL PASS");
