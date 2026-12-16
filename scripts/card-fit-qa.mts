// CARDS FIT THEIR WINDOW AND NO SCROLLBAR IS DRAWN (developer 2026-12-16: a Served card scrolled with a bar in a YouTube test-suite frame; "optimize all the cards ... hide the
// scroll bar in any section"). Static guard (the browser guard is tools/e2e/servedfit.mjs):
//   A styles.css hides every scrollbar (scrollbar-width none and ::-webkit-scrollbar display none)
//   B `.kc-fit` exists with the individual `scale` and the `--fit-max` limit, its scrolling floor mode, and the no-`scale` fallback
//   C every card that uses `kc-fit` has a ref and calls useFitScale on it (a class alone would do nothing)
//   D the cards moved to the fit no longer carry their own `max-h-[calc(100%...)]` + overflow-y-auto pair (it would fight the fit)
//   E the Served card's landscape wrapper reads --fit and has no fixed max-height of its own; the floor is not below 0.85 (a 48 px button must stay over 40 px, aspect A3)
// Run: npx tsx scripts/card-fit-qa.mts
import fs from "node:fs";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const read = (p: string) => fs.readFileSync(p, "utf8");
const css = read("src/styles.css");
const K = "src/components/kc/";
const cards = [
  "common/primitives.tsx",
  "game/KnifeReport.tsx",
  "game/OrderComplete.tsx",
  "moments/MomentPreview.tsx",
  "RestorationReveal.tsx",
];

assert(
  /\*\s*\{\s*scrollbar-width:\s*none;?\s*\}/.test(css) &&
    /\*::-webkit-scrollbar\s*\{\s*display:\s*none;?\s*\}/.test(css),
  "A every scrollbar is hidden (scrollbar-width and ::-webkit-scrollbar)",
);
const fit = css.slice(css.indexOf(".kc-fit {"));
assert(
  /scale:\s*var\(--fit,\s*1\)/.test(fit) &&
    /max-height:\s*var\(--fit-max,\s*none\)/.test(fit) &&
    /\.kc-fit\[data-fit-scroll\]\s*\{\s*overflow-y:\s*auto/.test(fit) &&
    /@supports not \(scale: 1\)/.test(fit),
  "B .kc-fit: scale, --fit-max, the floor-mode scroll and the fallback",
);
for (const f of cards) {
  const t = read(K + f);
  assert(
    /kc-fit/.test(t) && /useFitScale\(\s*cardRef/.test(t) && /ref=\{cardRef\}/.test(t),
    `C ${f}: kc-fit has a ref and useFitScale`,
  );
  assert(
    !/max-h-\[calc\(100%[^\]]*\][^"]*overflow-y-auto|overflow-y-auto[^"]*max-h-\[calc\(100%/.test(
      t,
    ),
    `D ${f}: no own max-h + overflow-y-auto pair`,
  );
}
const served = read(K + "game/servedCard.css");
const wrap = served.slice(served.indexOf('[data-orient="landscape"] .sv-wrap {'));
const wrapBody = wrap.slice(0, wrap.indexOf("}"));
assert(
  /scale\(var\(--fit,\s*1\)\)/.test(wrapBody) &&
    /max-height:\s*var\(--fit-max,\s*none\)/.test(wrapBody) &&
    !/max-height:\s*calc/.test(wrapBody),
  "E the Served wrapper reads --fit and --fit-max, no fixed max-height",
);
const hook = read(K + "common/useFitScale.ts");
const floor = Number(/floor = ([\d.]+),/.exec(hook)?.[1] ?? 0);
assert(floor >= 0.85, "E the shrink floor keeps a 48 px button over 40 px", { floor });
console.log(failures ? `\nCARD FIT QA: ${failures} FAILED` : "\nCARD FIT QA: ALL PASS");
process.exit(failures ? 1 : 0);
