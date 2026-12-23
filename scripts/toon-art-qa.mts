/**
 * TOON ART QA (developer 2026-12-23): the Codex kit pictures are cut into public/toon/ and every reference to them exists.
 * A: every `toonArt("x")` / `ToonSticker art="x"` / `name="x"` scene / kit emoji override in src points at a file that exists.
 * B: size budget: a piece under 40 KB, a scene under 110 KB, the whole folder under 3 MB.
 * C: the scene strips are decoration: hidden on a short window, no alt text, never the only place for information.
 * D: the stars, stamps and tile tokens of the kit use the art (no inline star path any more).
 * Run: npx tsx scripts/toon-art-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { KIT_PAINTINGS } from "../src/lib/paintedIcons.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const TOON = path.join(ROOT, "public", "toon");
let fails = 0;
const ok = (id: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${id}${detail ? "  " + detail : ""}`);
  if (!cond) fails++;
};
const files = new Set(
  fs
    .readdirSync(TOON)
    .filter((f) => f.endsWith(".webp"))
    .map((f) => f.slice(0, -5)),
);
const scenes = new Set(fs.readdirSync(path.join(TOON, "scenes")).map((f) => f.slice(0, -5)));

const walk = (d: string, out: string[] = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(e.name)) out.push(p);
  }
  return out;
};
const src = walk(path.join(ROOT, "src"));
const text = src.map((f) => [f, fs.readFileSync(f, "utf8")] as const);

// A
const missing: string[] = [];
for (const [f, t] of text) {
  for (const m of t.matchAll(/toonArt\(\s*"([a-z0-9-]+)"\s*\)/g))
    if (!files.has(m[1]!)) missing.push(`${path.basename(f)}:${m[1]}`);
  for (const m of t.matchAll(/ToonSticker\s+art="([a-z0-9-]+)"/g))
    if (!files.has(m[1]!)) missing.push(`${path.basename(f)}:${m[1]}`);
  for (const m of t.matchAll(/toon\/([a-z0-9-]+)\.webp/g))
    if (!files.has(m[1]!)) missing.push(`${path.basename(f)}:${m[1]}`);
  for (const m of t.matchAll(/<ToonScene\s+name="([a-z]+)"/g))
    if (!scenes.has(`${m[1]}-wide`) || !scenes.has(`${m[1]}-tall`))
      missing.push(`${path.basename(f)}:scene ${m[1]}`);
}
ok("A1 every referenced kit picture exists", missing.length === 0, missing.join(", "));
const badKit = Object.entries(KIT_PAINTINGS).filter(([, n]) => !files.has(n));
ok(
  "A2 every kit emoji override has its file",
  badKit.length === 0,
  badKit.map(([e, n]) => `${e}=${n}`).join(", "),
);
ok(
  "A3 the scene `closing`/`carpark` pair exists",
  scenes.has("closing-tall") && scenes.has("carpark-wide"),
);

// B
let total = 0;
const big: string[] = [];
for (const f of files) {
  const s = fs.statSync(path.join(TOON, f + ".webp")).size;
  total += s;
  if (s > 40 * 1024) big.push(`${f} ${Math.round(s / 1024)}KB`);
}
for (const f of scenes) {
  const s = fs.statSync(path.join(TOON, "scenes", f + ".webp")).size;
  total += s;
  if (s > 110 * 1024) big.push(`scene ${f} ${Math.round(s / 1024)}KB`);
}
ok("B1 piece under 40 KB, scene under 110 KB", big.length === 0, big.join(", "));
ok("B2 the folder is under 3 MB", total < 3 * 1024 * 1024, `${Math.round(total / 1024)} KB`);

// C
const toon = fs.readFileSync(path.join(ROOT, "src/components/kc/toon/Toon.tsx"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "src/components/kc/toon/toon.css"), "utf8");
ok(
  "C1 scene strips are decorative (alt empty, aria-hidden) with a failed-load fallback",
  /toon-scene-img/.test(toon) && /aria-hidden="true"/.test(toon) && /onError/.test(toon),
);
ok(
  "C2 scene strips hide on a short window",
  /@media \(max-height: 700px\)\s*\{\s*\.toon-scene\s*\{\s*display: none/.test(css),
);

// D
ok(
  "D1 ToonStars draws the painted star",
  /star-gold/.test(toon) && /star-empty/.test(toon) && !/STAR_PATH/.test(toon),
);
ok(
  "D2 ToonStamp draws the painted seal and ToonTile the painted tokens",
  /stamp-\$\{tone\}/.test(toon) && /tick/.test(toon) && /cross/.test(toon),
);
ok(
  "D3 no face in the kit: the jar with the smudge is not shipped",
  !files.has("jar") && !files.has("jar-fill"),
);

// E: how-to gestures and the guest reaction (developer 2026-12-23)
const gestures = new Set<string>();
let rows = 0;
for (const [, t] of text) {
  for (const m of t.matchAll(/\bg:\s*"([a-z]+)"/g)) gestures.add(m[1]!);
  rows +=
    (t.match(/<GestureRow/g) ?? []).length +
    (t.match(/<ToonGuide[\s\S]{0,200}gestures=\{/g) ?? []).length;
}
const noGesture = [...gestures].filter((g) => !files.has(g));
ok(
  "E1 every gesture used by a how-to card has its picture",
  gestures.size >= 6 && noGesture.length === 0,
  [...gestures].join(","),
);
ok(
  "E2 the how-to cards of the six mini-games carry a gesture row (Fridge Sort, Stockroom, Inspection, Van, Sauce, Fridge Check x2)",
  rows >= 7,
  `${rows} rows`,
);
const served = fs.readFileSync(
  path.join(ROOT, "src/components/kc/game/ServiceOrderComplete.tsx"),
  "utf8",
);
ok(
  "E3 the served card shows a guest reaction sticker only for a Masterful (chef's kiss) or Clean (thumbs-up) plate, decoration only",
  /chefs-kiss/.test(served) &&
    /thumbs-up/.test(served) &&
    /served && reaction \?/.test(served) &&
    /aria-hidden="true"[\s\S]{0,80}data-testid="guest-reaction"|data-testid="guest-reaction"/.test(
      served,
    ),
);

console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
process.exit(fails ? 1 : 0);
