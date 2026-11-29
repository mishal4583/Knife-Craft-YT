/**
 * Writes the Codex prompts for the festival pictures that are STILL NEEDED after the first delivery was checked (2026-11-29): the wrong or missing
 * pictures of the five festivals Codex started, and everything of the nine it has not started. File names and sizes are read from the full list
 * (docs/planning/FESTIVAL-ALL-ART-CODEX-PROMPTS-2026-11-28.md), so they cannot drift; the descriptions are rewritten to prevent the mistakes found:
 * wrong pictures under a name (sheets cut apart), cooking pictures that included a pan, states in the wrong order or in different shapes, faint grey
 * boxes behind a picture, and pictures drawn far too small.
 *
 * Run: npx tsx scripts/make-festival-art-remaining-prompts.mts   (writes docs/planning/FESTIVAL-ART-REMAINING-CODEX-PROMPTS-2026-11-29.md)
 */
import { readFileSync, writeFileSync } from "node:fs";

const FULL = "docs/planning/FESTIVAL-ALL-ART-CODEX-PROMPTS-2026-11-28.md";
const OUT = "docs/planning/FESTIVAL-ART-REMAINING-CODEX-PROMPTS-2026-11-29.md";
const BASE = "D:\\WORKS\\GAMES\\Knife Craft\\Festival competition assets";
const KIT = "D:\\WORKS\\GAMES\\Knife Craft\\public\\festival\\burger";

type Job = { file: string; size: string };
const full = new Map<string, { title: string; jobs: Job[] }>();
{
  let title = "";
  let current = "";
  for (const line of readFileSync(FULL, "utf8").split(/\r?\n/)) {
    const head = /^## \d+\. (.+) \(\d+ pictures\)$/.exec(line);
    if (head) title = head[1]!;
    const folder = /^Save into: .*\\gameplay\\(\w+)\\\s*$/.exec(line);
    if (folder) {
      current = folder[1]!;
      full.set(current, { title, jobs: [] });
    }
    const job = /^\s*\d+\.\s+(\S+\.png)\s+\((\d+ x \d+)\)/.exec(line);
    if (job && current) full.get(current)!.jobs.push({ file: job[1]!, size: job[2]! });
  }
}

/** What went wrong or is missing in the five started festivals (checked by eye and by script, 2026-11-29). */
const m4 = (food: string) =>
  ["raw", "cooking", "cooked", "burnt"].map((s) => `meat_${food}_${s}.png`);
const REDO: Record<string, readonly string[] | "all"> = {
  breakfast: "all",
  street: [
    "tray_chilli.png",
    "tray_tahini.png",
    "layer_halloumi.png",
    "chip_shawarma.png",
    ...m4("shawarma"),
    ...m4("kofta"),
    "meat_halloumi_raw.png",
    "meat_halloumi_cooking.png",
    "basket_falafel_golden.png",
    "basket_falafel_burnt.png",
  ],
  asian: [
    "chip_soy.png",
    "layer_spring-onion.png",
    "layer_sriracha.png",
    "chip_sriracha.png",
    ...m4("teriyaki"),
    ...m4("prawns"),
    ...m4("tofu"),
    "basket_spring-rolls_raw.png",
    "basket_spring-rolls_golden.png",
    "basket_spring-rolls_burnt.png",
    "side_spring-rolls.png",
    "cup_green-tea.png",
    "cup_lychee.png",
    "cup_bubble-tea.png",
    "cookware_wok.png",
  ],
  sandwich: ["tray_mayo.png", "layer_toast.png", ...m4("fried-egg")],
  pizza: [
    "tray_pizza-sauce.png",
    "tray_pesto.png",
    "layer_pesto.png",
    "chip_pizza-sauce.png",
    "chip_pesto.png",
  ],
};
const NOT_STARTED = [
  "healthy",
  "bbq",
  "pasta",
  "seafood",
  "bakery",
  "indian",
  "mexican",
  "gourmet",
  "championship",
];

/** The dish each festival makes. */
const DISH: Record<string, string> = {
  pizza: "pizza",
  sandwich: "sandwich",
  breakfast: "breakfast plate",
  street: "wrap",
  asian: "rice bowl",
  healthy: "salad",
  bbq: "barbecue platter",
  pasta: "pasta bowl",
  seafood: "seafood plate",
  bakery: "cake plate",
  indian: "Indian plate",
  mexican: "taco",
  gourmet: "fine-dining course",
  championship: "championship plate",
};

/** Each base: what stands in its tray, and what the base layer is. */
const BASES: Record<string, { tray: string; layer: string }> = {
  "breakfast-plate": {
    tray: "a short neat stack of 3 clean EMPTY round breakfast plates (no metal pan, no food)",
    layer: "ONE empty round breakfast plate, no food on it",
  },
  "salad-bowl": {
    tray: "a metal kitchen pan of fresh mixed salad leaves",
    layer: "ONE wide shallow bowl filled with a flat bed of plain salad leaves",
  },
  "bbq-board": {
    tray: "a short stack of 3 EMPTY wooden serving boards (no metal pan, no food)",
    layer: "ONE empty wooden barbecue serving board",
  },
  "pasta-bowl": {
    tray: "a short stack of 3 EMPTY wide pasta bowls (no metal pan, no food)",
    layer: "ONE empty wide pasta bowl",
  },
  "rice-plate": {
    tray: "a metal kitchen pan of plain cooked white rice",
    layer: "ONE round plate with a flat bed of plain white rice",
  },
  "cake-plate": {
    tray: "a short stack of 3 EMPTY pretty cake plates (no metal pan, no food)",
    layer: "ONE empty round cake plate",
  },
  thali: {
    tray: "a short stack of 3 EMPTY round steel thali plates (no metal pan, no food)",
    layer: "ONE empty round steel thali plate",
  },
  tortilla: {
    tray: "a metal kitchen pan of soft plain tortillas",
    layer: "ONE plain soft tortilla lying flat",
  },
  "fine-plate": {
    tray: "a short stack of 3 EMPTY white fine-dining plates (no metal pan, no food)",
    layer: "ONE empty wide white fine-dining plate",
  },
  "champion-plate": {
    tray: "a short stack of 3 EMPTY gold-rimmed plates (no metal pan, no food)",
    layer: "ONE empty round gold-rimmed plate",
  },
};
const SAUCE_LOOK: Record<string, string> = {
  "pizza-sauce": "bright red tomato sauce",
  pesto: "green basil pesto",
  mayo: "pale cream mayonnaise",
  mustard: "yellow mustard",
  syrup: "golden-amber maple syrup",
  "choc-sauce": "dark brown chocolate sauce",
  tahini: "pale beige tahini",
  chilli: "bright red chilli sauce",
  soy: "very dark brown soy sauce",
  sriracha: "red-orange sriracha",
  "lemon-dressing": "pale yellow lemon dressing",
  "yogurt-dressing": "white yogurt dressing with green herb flecks",
  "bbq-sauce": "dark red-brown barbecue sauce",
  "hot-sauce": "fiery red hot sauce",
  alfredo: "creamy white alfredo sauce",
  tartar: "white tartar sauce with green flecks",
  "garlic-butter": "pale yellow melted garlic butter",
  caramel: "golden caramel sauce",
  "mint-chutney": "bright green mint chutney",
  "tamarind-chutney": "dark brown tamarind chutney",
  "sour-cream": "thick white sour cream",
  jus: "glossy dark brown gravy",
  "gold-glaze": "shining golden glaze",
};
const SAUCES = new Set(Object.keys(SAUCE_LOOK));
/** pesto is a sauce in Pizza and Pasta; marinara is a topping in Pasta. */
const FOOD_WORDS: Record<string, string> = {
  strawberry: "strawberries and a few mixed berries",
  "red-cabbage": "shredded red cabbage",
  "spring-onion": "chopped spring onion",
  pepper: "pepper strips",
  slaw: "coleslaw",
  beans: "baked beans",
  sweetcorn: "sweetcorn kernels",
  "cherry-tomato": "halved cherry tomatoes",
  jalapeno: "sliced jalapeño",
  "potato-masala": "yellow spiced potato masala",
  "fajita-veg": "fajita vegetables (pepper and onion strips)",
  "carne-asada": "carne asada beef strips",
  "white-fish": "white fish fillet",
  "paneer-tikka": "paneer tikka cubes",
  "glazed-chicken": "glazed chicken breast",
  cream: "whipped cream",
  banana: "banana slices",
  blueberry: "fresh blueberries",
  "choc-chips": "chocolate chips",
  almonds: "sliced almonds",
  parmesan: "grated parmesan",
  marinara: "thick red marinara tomato sauce",
  salsa: "chunky salsa",
  curd: "thick white curd (yogurt)",
  coriander: "fresh chopped coriander",
  butter: "butter pats and curls",
  icing: "white icing",
  mash: "creamy mashed potato",
  microgreens: "microgreens",
};
/** What the four cooking states look like. */
const STATES: Record<string, { raw: string; cooked: string }> = {
  pancake: { raw: "a pale wet round of pancake batter", cooked: "one golden-brown round pancake" },
  waffle: {
    raw: "pale uncooked batter in a round waffle shape",
    cooked: "one golden crisp round waffle",
  },
  "french-toast": {
    raw: "two pale egg-soaked slices of bread, soft and wet",
    cooked: "two golden-brown slices of French toast",
  },
  "fried-egg": {
    raw: "ONE round cracked egg: clear wet white, bright yellow yolk (a ROUND egg, never a strip)",
    cooked: "ONE round fried egg: solid white, golden crisp edge, yellow yolk",
  },
  shawarma: {
    raw: "a pile of pale pink raw marinated chicken strips",
    cooked: "a pile of golden-brown shawarma strips",
  },
  kofta: {
    raw: "three raw pink-red minced-meat kofta, sausage-shaped",
    cooked: "three browned grilled kofta",
  },
  halloumi: {
    raw: "two plain WHITE slices of halloumi with NO grill marks",
    cooked: "two golden slices of halloumi with brown grill marks",
  },
  teriyaki: { raw: "raw pale pink chicken pieces", cooked: "glossy brown teriyaki chicken pieces" },
  prawns: { raw: "raw grey-pink prawns", cooked: "bright orange-pink cooked prawns" },
  tofu: { raw: "plain white tofu cubes", cooked: "golden seared tofu cubes" },
  chicken: { raw: "one raw pale pink chicken breast", cooked: "one golden grilled chicken breast" },
  salmon: {
    raw: "one raw bright orange-pink salmon fillet",
    cooked: "one seared golden salmon fillet",
  },
  sausage: { raw: "two raw pale pink sausages", cooked: "two browned grilled sausages" },
  ribs: { raw: "a small rack of raw red ribs", cooked: "a glossy brown rack of cooked ribs" },
  steak: { raw: "one raw red steak", cooked: "one seared brown steak with grill marks" },
  spaghetti: {
    raw: "a bundle of dry straight pale spaghetti",
    cooked: "a soft golden nest of cooked spaghetti",
  },
  penne: { raw: "a small heap of dry pale penne", cooked: "a small heap of soft cooked penne" },
  ravioli: { raw: "pale uncooked ravioli squares", cooked: "plump golden cooked ravioli" },
  "white-fish": {
    raw: "one raw translucent white fish fillet",
    cooked: "one golden pan-seared white fish fillet",
  },
  muffin: {
    raw: "wet batter in one paper muffin case",
    cooked: "one risen golden muffin in its paper case",
  },
  croissant: { raw: "one pale unbaked croissant dough", cooked: "one golden flaky croissant" },
  "cinnamon-roll": {
    raw: "one pale unbaked cinnamon roll dough spiral",
    cooked: "one golden baked cinnamon roll",
  },
  dosa: { raw: "a pale wet round of dosa batter", cooked: "one crisp golden folded dosa" },
  paratha: { raw: "one pale uncooked round paratha dough", cooked: "one golden spotted paratha" },
  "paneer-tikka": {
    raw: "orange-marinated raw paneer cubes, no char",
    cooked: "paneer tikka cubes with golden char",
  },
  "carne-asada": { raw: "raw red beef strips", cooked: "browned grilled carne asada strips" },
  "fajita-veg": {
    raw: "crisp raw pepper and onion strips",
    cooked: "soft lightly charred fajita vegetables",
  },
  scallops: { raw: "three raw white translucent scallops", cooked: "three golden seared scallops" },
  wagyu: { raw: "one raw richly marbled red wagyu steak", cooked: "one seared wagyu steak" },
  lobster: {
    raw: "one raw dark blue-grey lobster tail",
    cooked: "one bright red cooked lobster tail",
  },
  "glazed-chicken": {
    raw: "one raw pale chicken breast with a thin glaze",
    cooked: "one shining golden glazed chicken breast",
  },
  bacon: { raw: "two raw bacon rashers", cooked: "two crisp bacon rashers" },
};
const DRINK_LOOK: Record<string, string> = {
  coffee: "iced coffee, dark brown",
  "orange-juice": "orange juice",
  milk: "cold white milk",
  "green-tea": "pale green iced tea",
  lychee: "pale pink lychee drink with lychee pieces",
  "bubble-tea": "milk bubble tea with black pearls at the bottom",
  "mint-lemonade": "mint lemonade, pale green with mint leaves",
  ayran: "white ayran yogurt drink",
  tamarind: "brown tamarind drink with ice",
  water: "clear iced water",
  "green-smoothie": "green smoothie",
  "root-beer": "dark root beer with foam",
  "grape-juice": "purple grape juice",
  "coconut-water": "pale coconut water",
  "hot-chocolate": "hot chocolate with cream",
  "masala-chai": "milky masala chai",
  "nimbu-pani": "cloudy Indian lemon water with a lime slice inside",
  lassi: "thick white lassi",
  horchata: "creamy off-white horchata with cinnamon",
  "lime-soda": "fizzy pale green lime soda",
  "agua-fresca": "pink watermelon agua fresca",
  lemonade: "pale yellow lemonade",
  "iced-tea": "amber iced tea",
  milkshake: "thick milkshake with cream",
  smoothie: "pink berry smoothie",
  limonata: "cloudy lemon soda with lemon slices",
};

const words = (id: string) => FOOD_WORDS[id] ?? id.replaceAll("-", " ");

/** The base food of a festival: the first tray of its full list. */
const baseOf = (fest: string) => full.get(fest)!.jobs[0]!.file.slice("tray_".length, -4);
/** Its cooked foods: the ones with cooking pictures (Pizza's are baked whole, so its toppings stand in). */
const mainsOf = (fest: string) =>
  new Set(
    full
      .get(fest)!
      .jobs.map((j) => /^meat_(.+)_raw\.png$/.exec(j.file)?.[1])
      .filter((x): x is string => !!x),
  );
const sauceIn = (fest: string, id: string) =>
  full.get(fest)!.jobs.some((j) => j.file === `tray_${id}.png` && j.size === "130 x 320") ||
  (SAUCES.has(id) && !full.get(fest)!.jobs.some((j) => j.file === `tray_${id}.png`));

function describe(fest: string, file: string): string {
  const name = file.replace(/\.png$/, "");
  const [kind, ...rest] = name.split("_") as [string, ...string[]];
  const state = ["raw", "cooking", "cooked", "burnt", "golden"].includes(rest[rest.length - 1]!)
    ? rest.pop()!
    : "";
  const id = rest.join("_");
  const dish = DISH[fest]!;
  const isBase = id === baseOf(fest);
  const isSauce = (kind === "tray" || kind === "layer" || kind === "chip") && sauceIn(fest, id);
  const cooked = mainsOf(fest).has(id);
  switch (kind) {
    case "tray":
      if (isSauce)
        return `ONE squeeze bottle of ${SAUCE_LOOK[id]}, standing upright, no label. The bottle fills about 90% of the canvas HEIGHT`;
      if (isBase)
        return BASES[id]?.tray ?? `a metal kitchen pan of plain ${words(id)}, not yet dressed`;
      if (cooked)
        return `a metal kitchen pan holding RAW ${words(id)}: ${STATES[id]?.raw ?? "uncooked"}`;
      return `a metal kitchen pan holding ${words(id)}, ready to use`;
    case "layer":
      if (isSauce)
        return `ONLY a zig-zag drizzle of ${SAUCE_LOOK[id]}, seen from the camera angle. No bottle, no plate, no food under it`;
      if (isBase)
        return `${BASES[id]?.layer ?? `ONE plain ${words(id)}`}, seen from the camera angle, filling 90% of the canvas WIDTH`;
      if (cooked)
        return `ONLY the COOKED ${words(id)} as it sits on a ${dish}: ${STATES[id]?.cooked ?? "cooked"}. Nothing under it: no bread, plate or bowl`;
      return `ONLY ${words(id)}, spread as a loose flat layer the way it sits on a ${dish}. Nothing under it`;
    case "chip":
      return `one small bold picture of ONLY ${isSauce ? `a short thick drizzle of ${SAUCE_LOOK[id]}` : cooked ? (STATES[id]?.cooked ?? words(id)) : words(id)}. No bubble, no plate, no frame, no bottle, no background`;
    case "meat": {
      const s = STATES[id] ?? { raw: `raw ${words(id)}`, cooked: `cooked ${words(id)}` };
      const how: Record<string, string> = {
        raw: `RAW (not cooked at all): ${s.raw}`,
        cooking: "HALF COOKED: between raw and cooked, just starting to brown",
        cooked: `COOKED and ready to eat: ${s.cooked}`,
        burnt: "BURNT: the same food charred black",
      };
      return `${how[state]}. FOOD ONLY`;
    }
    case "basket":
      return `a wire fryer basket with a red handle holding ${words(id)}, ${state === "raw" ? "raw (uncooked, pale)" : state === "golden" ? "golden and ready" : "burnt black"}`;
    case "side":
      return `one serving of cooked ${words(id)} in a paper carton or small dish, as handed to a customer`;
    case "cup":
      return `ONE clear take-away cup with a lid and straw, full of ${DRINK_LOOK[id] ?? words(id)}. Nothing beside the cup`;
    case "cookware":
      return `ONE empty ${id === "pot" ? "pot of simmering water" : id === "tawa" ? "flat Indian tawa griddle pan" : id} seen from the camera angle, to stand on a stove ring under the food`;
    case "station":
      return "a small brick oven seen from the front with a wide open mouth showing four empty baking places on two shelves";
    default:
      throw new Error(`no description for ${file}`);
  }
}

/** Extra instructions for pictures that must be edited from a good one that already exists. */
const NOTES: Record<string, string> = {
  street: `Use these GOOD pictures as the starting images and edit them:
  - basket_falafel_golden and basket_falafel_burnt: edit ${BASE}\\gameplay\\street\\basket_falafel_raw.png (same basket, same angle, same place; change only the falafel).
  - meat_halloumi_raw and meat_halloumi_cooking: edit ${BASE}\\gameplay\\street\\meat_halloumi_cooked.png (same two slices, same place; change only colour and grill marks).`,
  sandwich: `Match the good bacon set ${BASE}\\gameplay\\sandwich\\meat_bacon_cooked.png for size and framing (but an egg is ROUND).`,
  asian: `Match the good pictures already in ${BASE}\\gameplay\\asian\\ for style.`,
  pizza: `Match the good pictures already in ${BASE}\\gameplay\\pizza\\ for style.`,
};

const RULES = `RULES (they matter more than speed)
1. ONE picture per generation, one file at a time. NEVER make a sheet or grid and cut it up. Never rename or move other files.
2. Right after saving each file, OPEN it and write one line: "<file name> : <what I actually see in it>". If what you see is not what the list asks
   for, or does not match the file name, make it again before going to the next one.
3. Exactly the file name and pixel size given. PNG with a TRUE transparent background: every pixel outside the object is fully clear. NO glow, haze,
   soft light cloud, grey box, backdrop, checkerboard or coloured edge. Only a very small soft shadow touching the object is allowed.
4. Only the object described. No extra plate, pan, speech bubble, frame, badge, leaves, fruit beside a cup, smoke, flames, text or logo.
5. Centred, not cut off, filling about 85 % of the canvas on its longest side.
6. COOKING PICTURES (meat_*): FOOD ONLY. No pan, no grill, no griddle, no plate, no skewer rack. The game draws the stove itself.
   Make the COOKED picture first. Make raw, cooking and burnt by EDITING that same picture: identical outline, size, angle and position; change only
   colour and surface. Check the order: raw is the palest and wettest, then cooking, then cooked, then burnt (black).
7. FRYER BASKETS (basket_*): make ONE basket picture first, then make the other two by editing it: same basket, red handle pointing up to the right,
   same size, same place; change only the food.
8. Same glossy 3D cartoon style as the Burger kit, seen from the same camera: looking down about 50 degrees from the front, soft light from the
   top left. Style and framing references: ${KIT}\\meat-patty-cooked.webp (cooking food), and any tray_*.png in ${BASE}\\gameplay\\pizza\\.
9. Make no files that are not on the list. When the list is done, give the full list of "file name : what I see" lines and stop.`;

const blocks: string[] = [];
let fixes = 0;
let fresh = 0;
const block = (fest: string, jobs: Job[], folder: string, why: string) => {
  const info = full.get(fest)!;
  blocks.push(
    `### ${info.title} (${jobs.length} pictures)\n\n\`\`\`\n` +
      `KnifeCraft Festival art: ${info.title}. ART ONLY. Do not write or change any code.\n` +
      `Save into: ${folder}\\${fest}\\\n${why}\n\n${RULES}\n` +
      (NOTES[fest] && why.startsWith("Replace") ? `\n${NOTES[fest]}\n` : "") +
      "\nPICTURES\n" +
      jobs
        .map(
          (j, i) =>
            `${String(i + 1).padStart(2)}. ${j.file}  (${j.size})  ${describe(fest, j.file)}`,
        )
        .join("\n") +
      "\n```\n",
  );
};

blocks.push(
  "## Part A: fix and finish the five festivals already started\n\nThese save into a NEW folder, `gameplay_fix`, so the good pictures already made are never overwritten.\n",
);
for (const fest of ["breakfast", "street", "asian", "sandwich", "pizza"]) {
  const all = full.get(fest)!.jobs;
  const wanted = REDO[fest]!;
  const jobs = wanted === "all" ? all : wanted.map((f) => all.find((j) => j.file === f)!);
  if (jobs.some((j) => !j)) throw new Error(`${fest}: a picture is not in the full list`);
  fixes += jobs.length;
  block(
    fest,
    jobs,
    `${BASE}\\gameplay_fix`,
    wanted === "all"
      ? "The first Breakfast set was saved under the wrong names, so make ALL of it again from nothing. Do not copy or rename the old files."
      : "Replace or add ONLY the pictures listed. Leave every other file as it is.",
  );
}
blocks.push("## Part B: the nine festivals not started yet\n");
for (const fest of NOT_STARTED) {
  const jobs = full.get(fest)!.jobs;
  fresh += jobs.length;
  block(fest, jobs, `${BASE}\\gameplay`, "A new festival.");
}

const head = `# Codex art prompts: the pictures still needed (2026-11-29)

Written by \`scripts/make-festival-art-remaining-prompts.mts\` (do not edit by hand). **Use this file instead of the 2026-11-28 one.** The first
delivery was checked: 180 of 519 pictures existed; 101 of them are usable. **${fixes + fresh} pictures are still needed:** ${fixes} to fix or finish in the five
started festivals (Part A) and ${fresh} for the nine not started (Part B).

**How to use it:** give Codex ONE block at a time (each block is complete by itself, rules included). Do Part A first. After each block, ask for a
check before starting the next.

`;
writeFileSync(OUT, head + blocks.join("\n"));
console.log(`${OUT}: ${fixes} fixes + ${fresh} new = ${fixes + fresh}`);
