/**
 * PAINTED PICTURES IN PLACE OF AN ICON (developer 2026-11-20: "use proper emojis or assets throughout the game"). Playgama 4.3.2 does not allow an emoji where an icon
 * belongs, and the line icons of `emojiIcons.ts` stood in for them; the developer wants the game's own coloured, painted pictures instead. `iconFor` looks here FIRST:
 * an emoji with a painting is drawn as that painting (an `<img>`, 1.4 em), everything else keeps its line icon until its painting arrives.
 *
 * Two sources:
 *  - the 160 px ingredient paintings that already exist (`public/business/ingredients/`), for the foods whose emoji they depict faithfully;
 *  - the icon sheets Codex paints (`docs/planning/ICON-PAINTED-ASSETS-CODEX-PROMPTS-2026-11-20.md`), built by `scripts/make-icon-assets.py` into `public/icons/<name>.webp`.
 *    Add a line to `ICON_FILES` when a picture is delivered (the name is the file's name, no extension).
 *
 * Keys are emoji with no variation selector and no skin tone (like `EMOJI_ICONS`).
 */
import { PAINTED_ICON_FILES } from "./paintedIconFiles.ts";

const INGREDIENT: Readonly<Record<string, string>> = {
  "🍅": "tomato",
  "🥔": "potato",
  "🧅": "onion",
  "🧄": "garlic",
  "🧀": "cheddar",
  "🫑": "pepper",
  "🍄": "mushroom",
  "🥒": "cucumber",
  "🥭": "mango",
  "🥦": "broccoli",
  "🥑": "avocado",
  "🌶": "chilli",
  "🌽": "corn",
  "🍍": "pineapple",
  "🍆": "eggplant",
  "🎃": "pumpkin",
  "🥥": "coconut",
  "🍠": "sweetpotato",
  "🍑": "peach",
  "🥝": "kiwi",
  "🍐": "pear",
  "🍓": "strawberry",
  "🍉": "watermelon",
  "🥕": "carrot",
  "🥬": "lettuce",
  "🍎": "apple",
  "🍋": "lemon",
  "🍊": "orange",
  "🍇": "grapes",
  "🥖": "baguette",
  "🍞": "bread",
  "🧈": "butter",
  "🫛": "peapod",
  "🥩": "steak",
  "🐟": "salmon",
  "🫚": "ginger",
  "🌿": "basil",
};

/** The delivered icon pictures (Codex, 2026-11-21): emoji -> file name in `public/icons/`, written by `scripts/make-icon-assets.py`. */
/**
 * Emoji that had no picture at all (found 2026-11-29 by scanning the code, for Playgama 4.3.2: no emoji where an icon belongs). Each borrows the
 * closest painting the game already has. Written by hand: the generated list is not edited.
 */
const BORROWED_PAINTINGS: Readonly<Record<string, string>> = {
  "⚔": "fork-knife",
  "🌪": "swirl",
  "👍": "clap",
  "❌": "no-entry",
  "💔": "warning",
  "📶": "chart-bars",
  "🚩": "flag",
  "👛": "money-bag",
  "💛": "heart",
  "🥪": "burger",
  "🥞": "flatbread",
  "🍖": "drumstick",
  "🦐": "shrimp",
  "🌯": "taco",
};

/**
 * THE CARTOON KIT'S OWN PICTURES (developer 2026-12-23; Codex sheets `Kit Assets/`, cut by `scripts/make-toon-art.py` into `public/toon/`). They win over the older icon sheets
 * for the emoji they depict, so the trophy, the stars, the coin, the lock and the status ticks are one hand wherever they show. Written by hand; file names are `public/toon/<name>.webp`.
 */
export const KIT_PAINTINGS: Readonly<Record<string, string>> = {
  "🏆": "trophy",
  "🎁": "gift",
  "🏅": "medal",
  "🎖": "medal",
  "🥇": "medal",
  "📖": "recipe-book",
  "👑": "crown",
  "🔥": "flame",
  "❤": "heart",
  "♥": "heart",
  "👍": "thumbs-up",
  "⭐": "star-gold",
  "🌟": "star-glow",
  "★": "star-gold",
  "🪙": "coin",
  "💵": "banknotes",
  "🔒": "lock",
  "🔓": "unlock",
  "✅": "tick",
  "❌": "cross",
  "⚠": "warning",
  "🔔": "bell",
  "🚚": "van",
  "📦": "crate",
  "🏪": "shop",
  "🏬": "shop",
  "📋": "t-checklist",
  "🧴": "t-cleaning",
  "🧺": "t-ingredients",
  "🍽": "t-tableware",
  "⚙": "gear",
  "👆": "tap",
  "👇": "tap",
  "👉": "swipe",
  "⏱": "timer",
  "🎯": "aim",
  "🧑‍🍳": "t-staff",
  "👨‍🍳": "t-staff",
  "👩‍🍳": "t-staff",
  "🍳": "stove",
  "⚒": "anvil",
};

export const ICON_FILES: Readonly<Record<string, string>> = {
  ...BORROWED_PAINTINGS,
  ...PAINTED_ICON_FILES,
};

/**
 * The game's own richer paintings in place of an icon that looked like an emoji (developer 2026-12-26: "instead of using stupid cartoonish emojis use
 * proper assets"): icon file name -> a picture under `public/`. A cutting board instead of a log, a little restaurant instead of a house.
 */
export const RICHER_PAINTINGS: Readonly<Record<string, string>> = {
  house: "progress/icons-b/prestige-0",
  landmark: "progress/icons-b/prestige-3",
  cityscape: "progress/icons-a/skyline",
  knife: "progress/icons-a/knife",
  log: "progress/icons-a/board",
  "chart-bars": "progress/icons-a/bars",
  "chart-up": "progress/icons-a/chart-trend",
  flag: "progress/icons-a/flag",
  map: "progress/icons-a/map",
  "money-bag": "progress/icons-a/money-bag",
  inspector: "progress/icons-b/inspector",
  soap: "progress/icons-b/soap",
  "shopping-bags": "progress/icons-b/takeaway-bag",
  "hammer-wrench": "progress/icons-b/wrench-hammer",
  hammer: "progress/icons-a/hammer",
  calendar: "progress/icons-c/calendar",
  "calendar-spiral": "business/art/icons-b/date-page",
  team: "progress/icons-c/staff",
  cart: "business/art/icons-a/cart",
  chair: "business/art/icons-a/chair",
  clock: "business/art/icons-a/clock-gold",
  moon: "business/art/icons-a/moon",
  "price-tag": "business/art/icons-a/price-tag",
  "fork-knife": "business/art/icons-b/crossed-cutlery",
  hourglass: "business/art/icons-b/hourglass",
  takeout: "business/art/icons-b/takeaway-box",
  bin: "business/art/icons-b/trash-bin",
  gamepad: "business/minigames/icon-gamepad",
  broom: "business/art/icons-b/broom",
  "ice-cube": "business/art/icons-b/ice-cube",
  shield: "business/art/icons-b/shield",
  snowflake: "business/art/icons-b/snowflake",
  star: "toon/star-gold",
  salad: "business/art/icons-c/salad",
  wrench: "progress/icons-b/wrench-hammer",
  "dusk-city": "progress/icons-a/skyline",
  sun: "business/art/icons-a/sun",
  burst: "business/art/icons-a/burst",
  "raised-hand": "progress/icons-c/hand",
  // the yellow faces: the guests' painted moods
  smile: "icons/happy",
  yum: "icons/happy",
  relieved: "icons/happy",
  "heart-eyes": "icons/happy",
  neutral: "icons/worried",
  triumph: "icons/frown",
};

const base = (): string => import.meta.env?.BASE_URL ?? "/";

/** The picture of one icon by its file name: the richer painting when there is one. Every screen that draws an icon by name asks here. */
export const iconPicture = (name: string): string =>
  `${base()}${RICHER_PAINTINGS[name] ?? `icons/${name}`}.webp`;

/** The painted picture's URL for an emoji (normalised), or null when it has none yet. */
export function paintedFor(key: string): string | null {
  // an ingredient's own painting first (the Market, the fridge and the recipes show the same picture), then the icon sheets
  const food = INGREDIENT[key];
  if (food) return `${base()}business/ingredients/${food}.webp`;
  const kit = KIT_PAINTINGS[key];
  if (kit) return `${base()}toon/${kit}.webp`;
  const own = ICON_FILES[key];
  if (own) return iconPicture(own);
  return null;
}

/** Every emoji that has a painting, for the QA. */
export const PAINTED_EMOJI: readonly string[] = [
  ...Object.keys(INGREDIENT),
  ...Object.keys(ICON_FILES),
  ...Object.keys(KIT_PAINTINGS),
];
