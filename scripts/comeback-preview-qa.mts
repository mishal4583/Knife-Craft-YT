/**
 * COMEBACK PREVIEW QA (retention roadmap Batch 1, developer 2026-12-11): one TRUE next goal on the Level Complete card and the Kitchen.
 *   A. True: the unlock text names the journey's own current milestone and the exact number of services left (`servicesLeft`), at every level 1-91.
 *   B. Wording: services, never a level number; short; no countdown, urgency or loss words.
 *   C. Writes nothing: the save is deep-equal before and after, and the function is deterministic.
 *   D. A badge is shown only when it is really on its way (half of the next target or more, not finished, not locked, not secret) and the unlock is far.
 *   E. Nothing to say, nothing shown: a finished journey gives null.
 *   F. The card never gives a number that is zero or negative.
 *   G. The guide card and the preview never say the same thing: at every level 1-91, no step the guide offers repeats the preview's text, the "Next:" / "after the next service" wording, or the badge line (they read different sources: actions to take against a goal to look forward to).
 *
 * Run: npx tsx scripts/comeback-preview-qa.mts
 */
const store: Record<string, string> = {};
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => void (store[k] = v),
  removeItem: (k: string) => void delete store[k],
  clear: () => void Object.keys(store).forEach((k) => delete store[k]),
  key: () => null,
  length: 0,
} as Storage;

const { DEFAULT_SAVE } = await import("../src/game/SaveManager.ts");
type SaveData = import("../src/game/SaveManager.ts").SaveData;
const C = await import("../src/game/restaurant/comebackPreview.ts");
const { journeyOf } = await import("../src/game/restaurant/journey.ts");
const { LEVELS } = await import("../src/game/levels/levelDefinitions.ts");
const { badgesOf } = await import("../src/game/progression/skillBadges.ts");

let failed = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  console.log(
    `${ok ? "  ok" : "  FAIL"} ${name}${ok || detail === undefined ? "" : ` ${JSON.stringify(detail)}`}`,
  );
  if (!ok) failed++;
};

/** A save that has just finished service `done` (so the next service to play is done + 1). */
const afterService = (done: number): SaveData => ({
  ...structuredClone(DEFAULT_SAVE),
  levelProgress: {
    currentLevelId: `level-${Math.min(LEVELS.length, done + 1)}`,
    highestUnlockedLevelId: `level-${Math.min(LEVELS.length, done + 1)}`,
    completedLevelIds: Array.from({ length: done }, (_, i) => `level-${i + 1}`),
  },
});

const FORBIDDEN =
  /\blevel\s*\d|\bL\d+\b|hurry|last chance|don't miss|only \d+ left|expires|streak lost|you will lose|\bnow or\b/i;

// A, B, F
{
  const bad: string[] = [];
  for (let done = 0; done < LEVELS.length; done++) {
    const save = afterService(done);
    const j = journeyOf(save);
    const c = C.comebackPreview(save);
    if (!j.current) continue;
    if (!c) {
      bad.push(`none at ${done}`);
      continue;
    }
    if (c.kind === "unlock") {
      const left = j.servicesLeft;
      const expected = left === 1 ? "after the next service" : `in ${left} services`;
      if (!c.text.includes(j.current.name) || !c.text.endsWith(expected))
        bad.push(`A ${done}: ${c.text} vs ${j.current.name} / ${expected}`);
      if (left < 1) bad.push(`F ${done}: left ${left}`);
    }
    if (FORBIDDEN.test(c.text)) bad.push(`B ${done}: ${c.text}`);
    if (c.text.length > 90) bad.push(`B long ${done}: ${c.text.length}`);
    if (/\b(0|-\d+) services?\b/.test(c.text)) bad.push(`F ${done}: ${c.text}`);
  }
  check(
    "A/B/F at every service 1-91: the line names the journey's own milestone, the exact services left, in services and never a level number",
    bad.length === 0,
    bad.slice(0, 4),
  );
}

// C
{
  const bad: string[] = [];
  for (const done of [0, 1, 4, 5, 9, 10, 20, 50, 90]) {
    const save = afterService(done);
    const before = JSON.stringify(save);
    const a = C.comebackPreview(save);
    const b = C.comebackPreview(save);
    if (JSON.stringify(save) !== before) bad.push(`wrote ${done}`);
    if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`not deterministic ${done}`);
  }
  check(
    "C the save is untouched (deep-equal) and the answer is deterministic",
    bad.length === 0,
    bad,
  );
}

// D
{
  const withBlade = (done: number, blade: number): SaveData => {
    const save = afterService(done);
    return {
      ...save,
      business: {
        ...save.business,
        badges: { ...badgesOf(save), n: { ...badgesOf(save).n, blade } },
      },
    };
  };
  // afterService(3): the next service is Level 4 (even): a badge at 3 of 5 (60 %) takes the line; at 2 of 5 (40 %) it does not.
  const even = C.comebackPreview(withBlade(3, 3));
  const farBadge = C.comebackPreview(withBlade(3, 2));
  const odd = C.comebackPreview(withBlade(4, 3));
  check(
    "D1 a badge on its way (60 %) takes the line on an even service, with its true numbers",
    !!even && even.kind === "badge" && /Blade Runner: 3 \/ 5 to Apprentice/.test(even.text),
    even,
  );
  check(
    "D2 a badge under half of its next target never shows (40 % stays the unlock)",
    !!farBadge && farBadge.kind === "unlock",
    farBadge,
  );
  check(
    "D3 on an odd service the unlock is shown even with a badge on its way (the alternation)",
    !!odd && odd.kind === "unlock",
    odd,
  );
  check(
    "D4 a finished badge tier (value at or past the target) is not offered",
    (() => {
      const c = C.comebackPreview(withBlade(3, 5));
      return !!c && !(c.kind === "badge" && /Blade Runner/.test(c.text));
    })(),
  );
}

// E
{
  const done = afterService(LEVELS.length);
  const j = journeyOf(done);
  check(
    "E a finished journey says nothing (null)",
    j.current === null && C.comebackPreview(done) === null,
    C.comebackPreview(done),
  );
}

console.log("G. the guide card and the preview are never the same message");
{
  const G = await import("../src/game/restaurant/restaurantGuide.ts");
  const clash: unknown[] = [];
  let compared = 0;
  for (let done = 0; done <= 91; done++) {
    const save = afterService(done);
    const preview = C.comebackPreview(save);
    const steps = G.guideStepsApplying(save);
    for (const step of steps) {
      const said = `${step.title} ${step.why} ${step.button}`;
      compared++;
      if (
        /after the next service|^Next:|\bto (Apprentice|Sous Chef|Master Chef|Legend)\b/i.test(
          said,
        ) ||
        (preview && (said.includes(preview.text) || preview.text.includes(step.title)))
      )
        clash.push({ done, step: step.id, preview: preview?.text });
    }
  }
  check(
    "G1 no guide step repeats the preview's text or wording at any level 1-91",
    clash.length === 0,
    clash.slice(0, 3),
  );
  check("G2 the comparison really ran (steps were found across the levels)", compared > 0, {
    compared,
  });
}

console.log(
  failed ? `\nCOMEBACK PREVIEW QA: ${failed} FAILURE(S)` : "\nCOMEBACK PREVIEW QA: ALL PASS",
);
process.exit(failed ? 1 : 0);
