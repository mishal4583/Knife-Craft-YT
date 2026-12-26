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

// RULE CHANGE (developer 2026-12-25, "use the previous beige and white or off white type colour in the entire game, not just beige"): B, C4, E1 and F4 used to hold every surface at a flat beige
// (at most 85 to 93 % light) with a dark outline. Now the surfaces are off-white and cream, never pure white, and a caramel edge replaces the dark one.
console.log("B. off-white and cream: not flat beige, not pure white");
/** oklch(L C H) -> L */
const lightness = (decl: string) => Number(/oklch\(\s*([0-9.]+)/.exec(decl)?.[1] ?? "NaN");
const tok = (name: string) => new RegExp(`--${name}:\\s*([^;]+);`).exec(styles)?.[1] ?? "";
const between = (v: number, a: number, b: number) => v >= a && v <= b;
assert(
  between(lightness(tok("color-ivory")), 0.955, 0.985),
  "B1 --color-ivory is an off-white (95.5 to 98.5 % light)",
  tok("color-ivory"),
);
assert(
  between(lightness(tok("color-cream")), 0.94, 0.97),
  "B2 --color-cream, the page, is a light cream (94 to 97 %)",
  tok("color-cream"),
);
for (const t of ["toon-paper", "toon-card", "toon-well", "toon-outline", "toon-ink"])
  assert(tok(t) !== "", `B3 token --${t}`);
const hexL = (h: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255);
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
};
/** WCAG contrast of two hex colours. */
const contrast = (a: string, b: string) => {
  const lum = (h: string) => {
    const [r, g, bl] = [0, 2, 4]
      .map((i) => parseInt(h.trim().slice(1 + i, 3 + i), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
assert(
  between(hexL(tok("toon-card").trim()), 0.86, 0.93),
  "B4 the foot of a card is cream (86 to 93 % light)",
  tok("toon-card"),
);
assert(
  between(hexL(tok("toon-paper").trim()), 0.95, 0.985),
  "B5 the top of a card is off-white, never pure white",
  tok("toon-paper"),
);
for (const t of ["toon-paper", "toon-card", "toon-well"])
  assert(
    contrast(tok("toon-ink"), tok(t)) >= 7,
    `B6 the dark ink reads on --${t} (7:1 or more)`,
    contrast(tok("toon-ink"), tok(t)),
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
// every button face, read from the code: the words against the darkest-for-them end of the face. 3:1 is WCAG for large text (Lilita One, outlined); the bright faces keep 4.5:1.
const faceOf = (decl: string) => {
  const v = (n: string) => new RegExp(`--tb-${n}:\\s*(#[0-9a-f]{6})`, "i").exec(decl)?.[1] ?? "";
  return { top: v("top"), bot: v("bot"), ink: v("ink"), stroke: v("stroke") };
};
const faces: Record<string, string> = {
  green: styles.split("@utility toon-btn {")[1]?.split("\n}")[0] ?? "",
};
for (const m of prim.matchAll(/^\s+(gold|orange|red|blue|cream|walnut):\s*"(\[--tb-top[^"]+)"/gm))
  faces[m[1]] = m[2];
assert(Object.keys(faces).length === 7, "C4a all seven faces are read", Object.keys(faces));
for (const [name, decl] of Object.entries(faces)) {
  const f = faceOf(decl);
  const worst = Math.min(contrast(f.ink, f.top), contrast(f.ink, f.bot));
  const dark = hexL(f.ink) < 0.4;
  assert(worst >= (dark ? 4.5 : 3), `C4 the words read on the ${name} button`, { ...f, worst });
  if (!dark) assert(f.stroke !== "", `C4b ${name}: light words have a dark outline`);
}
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

console.log("E. the flat beige of 2026-12-23 stays away");
// the 48 beiges that recolour had put on the panels and rows (two of its values are gold highlights that were always there: #fff1cf, #fff0b8)
const FLAT_BEIGE = new Set(
  "#efd7a2 #f0d6ab #f1dfad #efdaa6 #f3e9bb #f2deb3 #efdaa2 #efd6a4 #f0d9aa #f3e8bc #efd6a2 #f2dfb8 #efd5a4 #efdaa5 #f0ddad #eed9a0 #f2e7b3 #f0deab #f0e1a8 #eedda0 #f0dfa8 #f0d9a8 #efd8a6 #f0daab #f1dab1 #fff0c0 #efd8a2 #f2e1b3 #f1e2b1 #fdf0cf #eee0a1 #f3e7bc #eed8a0 #f1ddae #efd9a4 #efdfa7 #f3e6bd #efe2a2 #f0dcaa #f7e0ac #efd5a6 #ffd5cb #f2e0b5 #f3eebc #eed8a1 #efd0a6 #efdba7 #efd8a3".split(
    " ",
  ),
);
const where: Record<string, number> = {};
for (const f of walk("src/components/kc").filter((p) => /\.(css|tsx)$/.test(p)))
  for (const m of read(f).matchAll(/#[0-9a-fA-F]{6}\b/g))
    if (FLAT_BEIGE.has(m[0].toLowerCase())) where[f] = (where[f] ?? 0) + 1;
assert(Object.keys(where).length === 0, "E1 none of them is back in a component", where);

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
const pieces = ("@utility pg-card" + pgBlock).split("@utility ").slice(1);
assert(
  pieces.length >= 5 &&
    /var\(--toon-outline\)/.test(pieces[0]) &&
    pieces.filter((u) => /border: [23]px solid (var\(--toon-outline\)|#[0-9a-f]{6})/.test(u))
      .length >= 5,
  "F4 the Progress / Business card, ribbon and pill each have a drawn edge",
  pieces.map((u) => u.split(" ")[0]),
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

// G (design audit 2026-12-25, "deep check for bugs and issues and make sure these are not repeated"): small words that were too pale on the cream cards (2.0 to 3.7 to 1) in
// 93 files. The layout half of that audit (cut, cramped, overlapping, uneven) is measured in a browser: tools/e2e/designaudit.mjs.
const pale: string[] = [];
for (const f of walk("src/components").filter((x) => x.endsWith(".tsx")))
  for (const m of read(f).matchAll(
    /(?<![-\w])text-(walnut\/(?:3[5-9]|[4-8]\d)|copper|tomato|sage)(?![-\w])/g,
  ))
    pale.push(`${f}: ${m[0]}`);
assert(
  pale.length === 0,
  "G1 no pale brown, copper, tomato or sage words (use text-walnut/90, text-caramel, text-brick, text-moss)",
  pale.slice(0, 8),
);
for (const name of ["caramel", "brick", "moss"])
  for (const on of ["toon-card", "toon-well"]) {
    const got = contrast(tok(`color-${name}`), tok(on));
    assert(got >= 4.5, `G2 text-${name} is readable on ${on} (4.5 to 1)`, got.toFixed(2));
  }
const kitchenTsx = read("src/components/kc/Kitchen.tsx");
assert(
  /lead && "max-\[479px\]:sr-only"/.test(kitchenTsx) &&
    /max-\[479px\]:hidden">: “\{chef\.dare\}”/.test(kitchenTsx),
  "G3 a phone's City ranking plate shows whole words: no half title, no half quote",
);
assert(
  !/bg-walnut-dark\/85 px-3/.test(read("src/components/kc/common/ScrollCue.tsx")) &&
    /h-12 w-12/.test(read("src/components/kc/common/ScrollCue.tsx")),
  "G4 the scroll cue is a small round arrow (48 px to touch), not a wide pill over the words of a card",
);

const gate = read("src/components/kc/business/DeliveryRoutine.tsx");
assert(
  /data-testid="service-gate"\s+className="[^"]*\boverflow-y-auto\b/.test(gate) &&
    /className="m-auto [^"]*land:max-w-/.test(gate),
  "G5 the 'Before you open' card scrolls when it is taller than the window and is wide in landscape (its title and buttons were outside a sideways phone)",
);
assert(
  /\.td-inline \.td-ribbon \{[^}]*margin-bottom: 1\dpx/.test(
    read("src/components/kc/toon/toonDialog.css"),
  ),
  "G6 the leaf ribbon of a card never lies over its first line",
);

assert(
  // RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx): the card's three hint lines are the guide's pictures now, so it is the goal and its buttons, side by side in landscape
  /data-testid="insp-ready"[\s\S]{0,700}maxWidth=\{wide \? 660 : 340\}[\s\S]{0,900}td-buttons land:auto-cols-fr land:grid-flow-col/.test(
    read("src/components/kc/inventory/DeliveryInspectionGame.tsx"),
  ),
  "G7 Check the delivery's start card is wide in landscape, so its Start button is inside a sideways phone",
);

console.log(failures === 0 ? "\nCARTOON KIT QA: ALL PASS" : `\nCARTOON KIT QA: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
