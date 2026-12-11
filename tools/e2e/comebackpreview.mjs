// Comeback preview (retention roadmap Batch 1, 2026-12-11), YouTube build:
//   C1 the Kitchen shows ONE true next-goal line under the order card ("Next: <milestone> · after the next service"), no level number.
//   C2 it fits at 390x844, 430x900, 768x1024 and a wide window (1280x720): not clipped sideways, no horizontal scroll; on 320x568 and 360x640 (under 700 px high) it gives its row back.
//   C3 it writes nothing: the save is byte-identical after the Kitchen has shown it.
//   C4 no console errors.
import { launch, boot, seedSave, MOVED_IN_BUSINESS, sleep, readSave } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const saveAt = (n) => {
  const s = seedSave({
    business: { ...MOVED_IN_BUSINESS, sectionsSeen: ["inventory", "shop", "business", "guide"] },
    credits: 2_000,
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0, finaleSeen: false },
  });
  s.version = 3;
  return s;
};
const line = () =>
  page.evaluate(() => {
    const el = document.querySelector('[data-testid="comeback-preview"]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      text: el.textContent.trim(),
      kind: el.getAttribute("data-kind"),
      visible: cs.display !== "none" && r.width > 0 && r.height > 0,
      inside: r.left >= 0 && r.right <= innerWidth,
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });

try {
  await boot(page, saveAt(7));
  await sleep(2500);
  let l = await line();
  check(
    "C1 the Kitchen shows one next-goal line, in services, no level number",
    !!l &&
      l.kind === "unlock" &&
      /^🔜 Next: .+ · after the next service$/.test(l.text) &&
      !/level\s*\d/i.test(l.text),
    l,
  );
  for (const [w, h, expectVisible] of [
    [390, 844, true],
    [430, 900, true],
    [768, 1024, true],
    [1280, 720, true],
    [360, 640, false],
    [320, 568, false],
  ]) {
    await page.setViewport({ width: w, height: h });
    await sleep(500);
    l = await line();
    check(
      `C2 ${w}x${h}: ${expectVisible ? "shown and inside" : "gives its row back"}, no sideways scroll`,
      !!l && l.visible === expectVisible && !l.sideways && (!expectVisible || l.inside),
      l,
    );
  }
  await page.setViewport({ width: 390, height: 844 });
  await sleep(300);
  const before = JSON.stringify(await readSave(page));
  await sleep(1500);
  const after = JSON.stringify(await readSave(page));
  check("C3 the line writes nothing: the save is unchanged", before === after);
  const errs = logs.filter(
    (x) => /error/i.test(x.type ?? x) && !/favicon|ytgame|net::/i.test(String(x.text ?? x)),
  );
  check("C4 no console errors", errs.length === 0, errs.slice(0, 3));
} finally {
  await browser.close();
}
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `\n${bad.length} FAILED` : "\nALL PASS");
process.exit(bad.length ? 1 : 0);
