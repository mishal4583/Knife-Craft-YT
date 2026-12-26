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
import { KIT_PAINTINGS, RICHER_PAINTINGS } from "../src/lib/paintedIcons.ts";
import { guideArt } from "../src/components/kc/restaurant/guideArt.ts";
import { KNIFE_CATALOG } from "../src/game/knives/knifeDefinitions.ts";
import { BOARD_CATALOG } from "../src/game/boards/boardDefinitions.ts";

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
ok("A3 the scene `closing` pair exists", scenes.has("closing-tall") && scenes.has("closing-wide"));
// RULE CHANGE (developer 2026-12-26, "use the previous background image itself"): the Car Park keeps its grey street; the kit's repainted lot is gone
const carPark = fs.readFileSync("src/components/kc/inventory/CarParkGame.tsx", "utf8");
ok(
  "A4 the Car Park shows its own street pictures, never the kit's walled lot",
  ![...scenes].some((s) => s.startsWith("carpark")) &&
    !carPark.includes("toon/scenes") &&
    carPark.includes('src={wide ? landscapeGameArt("car-park") : art("car-park-backdrop")}') &&
    fs.existsSync("public/landscape-art/true/game-car-park.webp") &&
    fs.existsSync("public/business/carpark/car-park-backdrop.webp"),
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
// RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx): the gesture rows went with the text cards; the guides' own art is checked by game-guide-qa. The gesture pictures the guides and tips still use must exist.
ok(
  "E1 the painted hands are in the kit",
  ["tap", "drag", "hold", "stir", "swipe", "timer", "honk"].every((g) => files.has(g)),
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

// F: proper assets, not emoji (developer 2026-12-26): the thing itself where the game has its picture
const pub = (f: string) => fs.existsSync(path.join(ROOT, "public", `${f}.webp`));
const noFile = Object.entries(RICHER_PAINTINGS).filter(([, f]) => !pub(f));
ok(
  `F1 the ${Object.keys(RICHER_PAINTINGS).length} richer paintings that replace an emoji-like icon all exist`,
  noFile.length === 0,
  noFile.join(" "),
);
const artFile = (n: string) =>
  n.startsWith("biz:") ? `business/art/${n.slice(4)}` : `progress/${n}`;
const steps = [
  ...["achievements", "achievements-intro", "floor-machine", "floor-machine2", "blacksmith"],
  ...["staff-first", "supplier", "rank:climb", "fridge:basic-refrigerator"],
  "fridge:commercial-refrigerator",
  ...KNIFE_CATALOG.map((k) => `knife:${k.id}`),
  ...BOARD_CATALOG.map((b) => `board:${b.id}`),
];
const noArt = steps.filter((s) => !pub(artFile(guideArt(s))));
ok(
  `F2 every "Next step" card has a painted picture of its subject (${steps.length} steps)`,
  noArt.length === 0,
  noArt.join(" "),
);
const listsWithEmoji = ["Kitchen.tsx", "Recipes.tsx", "Journal.tsx"].filter((f) =>
  /[{(:]\s*(entry\.)?level\.emoji\s*[:})]/.test(
    fs
      .readFileSync(path.join(ROOT, "src/components/kc", f), "utf8")
      .replace(/emoji=\{(entry\.)?level\.emoji\}/g, ""),
  ),
);
ok(
  "F3 a dish in a list is its own painting (common/DishPic.tsx), never its emoji",
  listsWithEmoji.length === 0,
  listsWithEmoji.join(" "),
);

console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
process.exit(fails ? 1 : 0);
