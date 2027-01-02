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
// F the mini-games' dark overlays (how-to, pause, result cards): the centred card fits through `ref={fitCard}`, and no overlay is left as a scrolling host around an `m-auto` card
// (that card sat at the top and ran off the bottom of a short window, and the hidden bar hid that there was more)
const games = [
  "inventory/CarParkGame.tsx",
  "inventory/DeliveryInspectionGame.tsx",
  "inventory/FridgeSortGame.tsx",
  "inventory/KitchenDispatchGame.tsx",
  "inventory/StockroomSortGame.tsx",
  "restaurant/FridgeCheckGame.tsx",
  "sauce/SauceStationGame.tsx",
];
// RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx): the van's only card of this kind was its how-to, now the shared guide
games.splice(games.indexOf("inventory/KitchenDispatchGame.tsx"), 1);
// RULE CHANGE (developer 2027-01-01, "design the pause card for the whole game"): the pause is the shared toon/PauseCard.tsx, which fits itself; a game with no other card of its own needs no fitCard
const pauseCard = read(K + "toon/PauseCard.tsx");
const pauseFits =
  /ref=\{fitCard\}/.test(pauseCard) &&
  /from "\.\.\/common\/useFitScale"/.test(pauseCard) &&
  /kc-fit/.test(pauseCard);
assert(pauseFits, "F toon/PauseCard.tsx: the one pause card fits every window (fitCard)");
for (const f of games) {
  const t = read(K + f);
  const old = t
    .split("\n")
    .some(
      (l, i, a) =>
        /flex overflow-y-auto overscroll-contain/.test(l) &&
        /absolute inset-0/.test(l) &&
        a.slice(i + 1, i + 9).some((x) => /<div className="(relative )?m-auto /.test(x)),
    );
  assert(
    ((/[rR]ef=\{fitCard\}/.test(t) && /from "\.\.\/common\/useFitScale"/.test(t)) ||
      (pauseFits && /<PauseCard\b/.test(t) && !/m-auto[^"]*(?:toon-card|rounded-)/.test(t))) &&
      !old,
    `F ${f}: its overlay cards fit (fitCard), none left as a scrolling host`,
  );
}
// RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx): the guide is not a card any more, it fills the window with sizes taken from the window (cqw / cqh), so nothing can scroll or be cut
const gg = read(K + "howto/howto.css");
assert(
  /\.kc-gg \{[^}]*inset: 0;[^}]*container-type: size;[^}]*overflow: hidden;/.test(gg) &&
    /--sw: min\(58cqw, 26\.5cqh\)/.test(gg) &&
    !/overflow-y|overflow: auto/.test(gg),
  "F the picture guide fills the window and sizes itself from it, with nothing that scrolls",
);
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
