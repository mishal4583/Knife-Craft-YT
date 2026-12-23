// CARTOON KIT QA (cartoon plan 2026-12-23, `docs/planning/CARTOON-FIX-AND-VISUAL-HOOKS-PLAN-2026-12-23.md`). Guards the look decisions so they are not undone by accident:
//   A the display font is bundled, licensed and wired (Lilita One, OFL); story pages keep the serif;
//   B the card colours are BEIGE, never near-white (the testers saw 92-97 % lightness cards as white);
//   C KButton has one chunky face per role, every old variant name still maps, and the text colours are the contrast-safe ones;
//   D the kit components exist, say what they are, and use tokens (no white fills, every selector `toon-`, every animation has a Reduced-motion rule);
//   E near-white hex colours in the flat UI files do not creep back (art, boards, posters and the benchmark screens are exempt);
//   F the shared pieces of the lists (picture tile, row card, segmented choice, Badge, the Progress/Business cards, the Market buy buttons, the error page) wear the toon outline, and Caveat is only for story and notes.
// Run: npx tsx scripts/cartoon-kit-qa.mts
import fs from "node:fs";
import path from "node:path";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const read = (p: string) => fs.readFileSync(p, "utf8");
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p.replace(/\\/g, "/")];
  });

const styles = read("src/styles.css");
const prim = read("src/components/kc/common/primitives.tsx");
const toonCss = read("src/components/kc/toon/toon.css");
const toonTsx = read("src/components/kc/toon/Toon.tsx");

console.log("A. font");
assert(fs.existsSync("src/assets/fonts/lilita-one.woff2"), "A1 Lilita One woff2 is bundled");
assert(
  fs.statSync("src/assets/fonts/lilita-one.woff2").size < 40_000,
  "A2 the font file is small (< 40 KB)",
);
assert(
  /SIL OPEN FONT LICENSE/i.test(read("src/assets/fonts/LILITA-ONE-OFL.txt")),
  "A3 the OFL licence text sits beside it",
);
assert(
  /font-family:\s*"Lilita One"[\s\S]{0,200}lilita-one\.woff2/.test(styles),
  "A4 @font-face declares it from the bundled file",
);
assert(/--font-display:\s*"Lilita One"/.test(styles), "A5 --font-display is Lilita One");
assert(/--font-story:\s*"Fraunces"/.test(styles), "A6 the serif stays as --font-story");
assert(
  /font-synthesis-weight:\s*none/.test(styles),
  "A7 no faux bold on the one-weight display font",
);
for (const f of [
  "src/components/kc/story/StoryOverlay.tsx",
  "src/components/kc/story/MilestoneBanner.tsx",
]) {
  const t = read(f);
  assert(
    /font-story/.test(t) && !/\bfont-display\b/.test(t),
    `A8 ${path.basename(f)} keeps the serif`,
  );
}
assert(
  /Lilita One/.test(read("src/lib/bootSplash.ts")),
  "A9 the boot splash preloads the display font",
);
assert(!/fonts\.googleapis|fonts\.gstatic/.test(styles + read("index.html")), "A10 no remote font");

console.log("B. beige, not white");
/** oklch(L C H) -> L */
const lightness = (decl: string) => Number(/oklch\(\s*([0-9.]+)/.exec(decl)?.[1] ?? "NaN");
const tok = (name: string) => new RegExp(`--${name}:\\s*([^;]+);`).exec(styles)?.[1] ?? "";
assert(
  lightness(tok("color-ivory")) <= 0.93,
  "B1 --color-ivory is at most 93 % light",
  tok("color-ivory"),
);
assert(
  lightness(tok("color-cream")) <= 0.9,
  "B2 --color-cream is at most 90 % light",
  tok("color-cream"),
);
for (const t of ["toon-paper", "toon-card", "toon-well", "toon-outline", "toon-ink"])
  assert(tok(t) !== "", `B3 token --${t}`);
const hexL = (h: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255);
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
};
assert(
  hexL(tok("toon-card").trim()) <= 0.85,
  "B4 the card fill is parchment (<= 85 % light)",
  tok("toon-card"),
);
assert(
  hexL(tok("toon-paper").trim()) <= 0.9,
  "B5 even the paper highlight is not white (<= 90 %)",
  tok("toon-paper"),
);

console.log("C. buttons");
for (const v of [
  "wood",
  "cream",
  "sage",
  "green",
  "ghost",
  "copper",
  "gold",
  "orange",
  "red",
  "blue",
  "walnut",
]) {
  assert(
    new RegExp(`\\b${v}:\\s*"`).test(prim) || new RegExp(`"${v}"`).test(prim),
    `C1 variant ${v} is handled`,
  );
}
assert(/toon-btn/.test(prim), "C2 KButton uses the toon button");
assert(
  /@utility toon-btn/.test(styles) && /@utility toon-card/.test(styles),
  "C3 the toon utilities exist",
);
assert(
  /--tb-ink:\s*#4a2610/i.test(prim) && /--tb-ink:\s*#1d3a0c/i.test(styles),
  "C4 bright faces carry dark text (WCAG, tools/e2e/contrast.mjs)",
);
assert(/translateY\(4px\)/.test(styles), "C5 the press sinks the button");

console.log("D. the kit");
for (const name of [
  "ToonCard",
  "ToonRibbon",
  "ToonChip",
  "ToonNum",
  "ToonStars",
  "ToonStamp",
  "ToonTile",
  "ToonMeter",
]) {
  assert(new RegExp(`export function ${name}\\b`).test(toonTsx), `D1 ${name} exists`);
}
assert(
  !/#fff(fff)?\b|\bwhite\b/i.test(toonCss.replace(/\/\*[\s\S]*?\*\//g, "")),
  "D2 no pure-white fill in the kit CSS",
);
const selectors = [
  ...toonCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|\})\s*([^{}@]+)\{/g),
].map((m) => m[1].trim());
const bad = selectors
  .flatMap((s) => s.split(","))
  .map((s) => s.trim())
  .filter(
    (s) => s && !/\.toon-|^html\.kc-reduced-motion|^button\.toon-|^to\b|^from\b|^\d+%|^50%/.test(s),
  );
assert(bad.length === 0, "D3 every kit selector is `toon-` scoped (css-scope-qa)", bad);
const keyframes = [...toonCss.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
for (const k of keyframes) {
  // the Reduced-motion block must switch off whatever uses it
  const users = [
    ...toonCss.matchAll(new RegExp(`([^{}]+)\\{[^{}]*animation:\\s*${k}\\b`, "g")),
  ].map((m) => m[1].trim().split(",").pop()!.trim());
  const off = toonCss.slice(toonCss.indexOf("html.kc-reduced-motion"));
  assert(
    users.length > 0 && users.every((u) => off.includes(u.replace(/^.*\s/, ""))),
    `D4 keyframes ${k} is off under Reduced motion`,
    users,
  );
}
assert(
  /min-height:\s*(10\d|1[1-9]\d)px/.test(toonCss.split(".toon-tile {")[1]?.split("}")[0] ?? ""),
  "D5 a tile is at least 100 px tall (touch target >= 48 px)",
);
assert(
  /role="progressbar"/.test(toonTsx) && /aria-label/.test(toonTsx),
  "D6 meter and tile are readable by a screen reader",
);
assert(
  !/⭐|✦|✧|★/.test(toonTsx + toonCss),
  "D7 no sparkle glyphs (project rule: no four-pointed stars)",
);
assert(!/fonts\.googleapis/.test(toonCss), "D8 no remote font in the kit");

console.log("E. near-white hex colours in the flat UI files");
const EXEMPT =
  /^src\/game\/|Game\.tsx$|Draw\.ts$|dessertRunWide|foodShapes|foodLooks|momentCard|PhysicalFridge|\/wash\/|SinkWash|WashUpSink|SauceParts|SauceShelf|poster\.css|resultCard\.css|ResultCard\.tsx|settingsPage\.css|notebook\.css|assistant\.css|festival\.css|CookingClip|CinematicIntro|\/story\/|\/toon\/|primitives\.tsx|adBonusSheet\.css/;
let near = 0;
const where: Record<string, number> = {};
for (const f of walk("src/components/kc").filter(
  (p) => /\.(css|tsx?)$/.test(p) && !EXEMPT.test(p),
)) {
  for (const m of read(f).matchAll(/#([0-9a-fA-F]{6})\b/g)) {
    const h = "#" + m[1];
    if (h.toLowerCase() === "#ffffff") continue;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255);
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b);
    const l = (mx + mn) / 2;
    const d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const hue =
      d === 0
        ? 0
        : ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 +
            360) %
          360;
    if (l >= 0.93 && hue >= 20 && hue <= 70 && s >= 0.3) {
      near++;
      where[f] = (where[f] ?? 0) + 1;
    }
  }
}
assert(
  near <= 4,
  "E1 near-white warm hex colours in the flat UI files stay at the post-recolour level (<= 4)",
  { near, where },
);

console.log("F. the lists, rows and shared pieces (Phase 6 and 7)");
for (const sel of [".toon-pic", ".toon-row", ".toon-seg"]) {
  assert(
    toonCss.includes(sel + " {") || toonCss.includes(sel + "["),
    `F1 ${sel} exists in the kit`,
  );
}
assert(
  /\.toon-seg:focus-visible/.test(toonCss) && /\.toon-seg:active/.test(toonCss),
  "F2 the segmented choice has a keyboard focus ring and a pressed state",
);
assert(
  /var\(--toon-outline/.test(
    read("src/components/kc/common/primitives.tsx").split("export function Badge")[1] ?? "",
  ),
  "F3 Badge wears the toon outline",
);
const pgBlock = styles.split("@utility pg-card")[1]?.split("@utility bz-hot")[0] ?? "";
assert(
  (pgBlock.match(/var\(--toon-outline\)/g) ?? []).length >= 8,
  "F4 the Progress / Business card, ribbon and pill use the toon outline",
);
assert(
  /\.shop-card__buy--go\s*\{[^}]*#f58a1f/.test(styles) &&
    /\.shop-card__buy--short\s*\{[^}]*#c9402f/.test(styles),
  "F5 the Market buy button is orange (spend) and the short one red (blocked)",
);
assert(
  /\.font-hand\s*\{[^}]*var\(--font-ui\)/.test(styles) &&
    /\.font-script\s*\{[^}]*var\(--font-hand\)/.test(styles),
  "F6 hint lines use the body font; Caveat is kept as font-script",
);
for (const f of ["CinematicIntro", "MilestoneBanner", "StoryOverlay"]) {
  assert(
    !/font-hand/.test(read(`src/components/kc/story/${f}.tsx`)),
    `F7 ${f} keeps its handwriting through font-script`,
  );
}
const snag = read("src/main.tsx");
assert(
  /Lilita One/.test(snag) && /boxShadow/.test(snag) && /The game hit a snag/.test(snag),
  "F8 the error page has the toon look inline (it must not depend on a stylesheet)",
);

console.log(failures === 0 ? "\nCARTOON KIT QA: ALL PASS" : `\nCARTOON KIT QA: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
