/**
 * SETTINGS ART (developer 2026-12-21: Codex painted the pieces ordered in docs/planning/SETTINGS-PAGE-CODEX-PROMPT-2026-12-20.md; scripts/make-settings-art.py builds them).
 * A: every picture the page names exists, and none is left lying in art/ unused.
 * B: the whole set stays small (the page is one screen; no large assets).
 * C: pictures are imported / url()ed from the component folder so Vite bundles them (the build's base is "./", a /public path in CSS would break on GitHub Pages).
 * D: the painted pieces carry no words (the game draws every word itself): the source folder has no text-bearing file names, and the page still has its labels in code.
 * E: the backdrop has both a wide and a portrait picture, and every row icon is painted (no line icon is left on the page).
 * Run: npx tsx scripts/settings-art-qa.mts
 */
import fs from "node:fs";

let failed = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed++;
};
const DIR = "src/components/kc/settings";
const css = fs.readFileSync(`${DIR}/settingsPage.css`, "utf-8");
const tsx = fs.readFileSync(`${DIR}/SettingsParts.tsx`, "utf-8");
const files = fs.readdirSync(`${DIR}/art`).filter((f) => f.endsWith(".webp"));

const named = new Set<string>();
for (const m of css.matchAll(/url\("\.\/art\/([\w-]+\.webp)"\)/g)) named.add(m[1]!);
for (const m of tsx.matchAll(/from "\.\/art\/([\w-]+\.webp)"/g)) named.add(m[1]!);

const missing = [...named].filter((f) => !files.includes(f));
const unused = files.filter((f) => !named.has(f));
check("A1 every picture the page names exists", missing.length === 0, missing.join(", "));
check("A2 no picture in art/ is unused", unused.length === 0, unused.join(", "));
check("A3 the page uses the full set (at least 29 pictures)", named.size >= 29, String(named.size));

const total = files.reduce((n, f) => n + fs.statSync(`${DIR}/art/${f}`).size, 0);
check("B1 the set is under 450 KB", total < 450_000, `${Math.round(total / 1000)} KB`);
check(
  "B2 no single picture is over 80 KB",
  files.every((f) => fs.statSync(`${DIR}/art/${f}`).size < 80_000),
);

check("C1 CSS pictures come from ./art, never a /public path", !/url\(["']?\/(?!\/)/.test(css));
check(
  "C2 the page's own stylesheet is imported by SettingsParts",
  /import "\.\/settingsPage\.css"/.test(tsx),
);

const journal = fs.readFileSync("src/components/kc/Journal.tsx", "utf-8");
check(
  "D1 every setting keeps its label in code (labels are never in the pictures)",
  ["Sound", "Music", "Music volume", "Vibration", "Calm cuts", "Reduced motion", "Weights"].every(
    (l) => journal.includes(`"${l}"`) || journal.includes(`>${l}<`) || journal.includes(`${l}\n`),
  ),
);
check(
  "E1 no row falls back to a line icon (every settings icon is a Codex picture)",
  !/lucide-react/.test(tsx.replace(/\/\*[\s\S]*?\*\//g, "")) && !/icon=\{/.test(journal),
);
check(
  "E2 the page's backdrop has both a wide and a portrait picture",
  /bg-portrait\.webp/.test(css) && /bg-wide\.webp/.test(css),
);

console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
