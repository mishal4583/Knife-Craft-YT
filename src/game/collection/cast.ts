/**
 * THE CAST (YouTube build, developer 2026-12-04, plan section 7: "a cast of silly characters like a pizza-slice knight"). Original characters, each
 * a few words per line, friendly and ad-safe (no brand, no real person, nothing scary). Each has an absurd order, written as flavour text for the card
 * in the Collection book; the order itself stays a real recipe, so no new recipe, price or economy figure is involved.
 *
 * MORE GUESTS (developer 2026-12-07): the first six are there from Level 1; twelve more each ARRIVE at a campaign level (`arrives`), read from the level the player has reached,
 * so there is no new save field. Until then they peek at no dish and their card is in no chest. Art: `scripts/make-collection-assets.py`.
 * Words only here; `collection-qa` keeps every line short and clear of words that read as another feature (task-gating-qa rule).
 */
export type CastMember = {
  id: string;
  name: string;
  /** Until the painted card exists. */
  emoji: string;
  /** What they say when they turn up in a chest. */
  line: string;
  /** Their absurd order, flavour text only. */
  order: string;
  /** The campaign level the player must have reached for them to turn up. */
  arrives: number;
};

export const CAST: readonly CastMember[] = [
  {
    id: "sir-slice",
    name: "Sir Slice",
    emoji: "🍕",
    line: "A knight's knife must be sharp!",
    order: "A feast fit for a castle",
    arrives: 1,
  },
  {
    id: "toasty",
    name: "Toasty",
    emoji: "🍞",
    line: "Why does everyone cut, never toast?",
    order: "A sandwich, but gently",
    arrives: 1,
  },
  {
    id: "judge-onion",
    name: "Judge Onion",
    emoji: "🧅",
    line: "Order in the kitchen! No tears!",
    order: "A salad with no crying",
    arrives: 1,
  },
  {
    id: "captain-carrot",
    name: "Captain Carrot",
    emoji: "🥕",
    line: "Sail on, brave cook!",
    order: "A soup for the high seas",
    arrives: 1,
  },
  {
    id: "baron-bagel",
    name: "Baron Bagel",
    emoji: "🥯",
    line: "Round and proud, that's me.",
    order: "A snack with a hole in it",
    arrives: 1,
  },
  {
    id: "professor-pickle",
    name: "Professor Pickle",
    emoji: "🥒",
    line: "Patience is the best brine.",
    order: "A salad for a dragon",
    arrives: 1,
  },
  {
    id: "sensei-garlic",
    name: "Sensei Garlic",
    emoji: "🧄",
    line: "Breathe, then slice.",
    order: "A very quiet salad",
    arrives: 4,
  },
  {
    id: "rockstar-chili",
    name: "Rockstar Chili",
    emoji: "🌶️",
    line: "Turn the heat up!",
    order: "A soup that sings",
    arrives: 7,
  },
  {
    id: "queen-berry",
    name: "Queen Berry",
    emoji: "🍓",
    line: "We expect sweetness.",
    order: "A tart for a parade",
    arrives: 10,
  },
  {
    id: "wizard-broccoli",
    name: "Wizard Broccoli",
    emoji: "🥦",
    line: "I know a stew spell.",
    order: "A potion, but tasty",
    arrives: 14,
  },
  {
    id: "dj-donut",
    name: "DJ Donut",
    emoji: "🍩",
    line: "Chop to the rhythm!",
    order: "A snack on repeat",
    arrives: 18,
  },
  {
    id: "auntie-avocado",
    name: "Auntie Avocado",
    emoji: "🥑",
    line: "Have you eaten, dear?",
    order: "A toast for a giant",
    arrives: 23,
  },
  {
    id: "detective-mushroom",
    name: "Detective Mushroom",
    emoji: "🍄",
    line: "I follow the crumbs.",
    order: "A mystery stew",
    arrives: 28,
  },
  {
    id: "cowboy-corn",
    name: "Cowboy Corn",
    emoji: "🌽",
    line: "Howdy, cook!",
    order: "A feast for the ranch",
    arrives: 34,
  },
  {
    id: "viking-potato",
    name: "Viking Spud",
    emoji: "🥔",
    line: "A hearty stew, friend!",
    order: "A pot for fifty sailors",
    arrives: 41,
  },
  {
    id: "astro-lemon",
    name: "Astro Lemon",
    emoji: "🍋",
    line: "Zest for adventure!",
    order: "A snack for the moon",
    arrives: 49,
  },
  {
    id: "skater-radish",
    name: "Skater Radish",
    emoji: "🛹",
    line: "Keep it crisp!",
    order: "A salad on wheels",
    arrives: 58,
  },
  {
    id: "sleepy-cheese",
    name: "Sleepy Cheese",
    emoji: "🧀",
    line: "Aged and relaxed.",
    order: "A very slow snack",
    arrives: 68,
  },
  // WAVE 3 (developer 2026-12-15, "add more different characters ... to make cutting less boring"): twelve more, most of them EARLY (Levels 2 to 12 had only six faces, where cutting
  // feels most repeated), then spread to Level 45. Appended, so every earlier character keeps its place in the book and in a chest's order. Art: `make-collection-assets.py` WAVE_3.
  {
    id: "noodle-ninja",
    name: "Noodle Ninja",
    emoji: "🍜",
    line: "Slurp softly, slice swiftly.",
    order: "A bowl made in secret",
    arrives: 2,
  },
  {
    id: "super-pepper",
    name: "Super Pepper",
    emoji: "🫑",
    line: "Never fear, I'm here!",
    order: "A rescue stew",
    arrives: 3,
  },
  {
    id: "surfer-pineapple",
    name: "Surfer Pineapple",
    emoji: "🍍",
    line: "Catch the next wave.",
    order: "A smoothie by the sea",
    arrives: 5,
  },
  {
    id: "granny-ginger",
    name: "Granny Ginger",
    emoji: "🍪",
    line: "Milk and cookies, dear?",
    order: "A tea party for ten",
    arrives: 6,
  },
  {
    id: "coach-pretzel",
    name: "Coach Pretzel",
    emoji: "🥨",
    line: "Twist and shout!",
    order: "A snack for the big game",
    arrives: 8,
  },
  {
    id: "ballerina-pear",
    name: "Ballerina Pear",
    emoji: "🍐",
    line: "Elegance in every slice.",
    order: "A dessert in three acts",
    arrives: 12,
  },
  {
    id: "dumpling-dragon",
    name: "Dumpling Dragon",
    emoji: "🥟",
    line: "Steamed and ready!",
    order: "A feast of tiny pillows",
    arrives: 16,
  },
  {
    id: "doctor-eggplant",
    name: "Doctor Eggplant",
    emoji: "🍆",
    line: "I have a theory.",
    order: "A very scientific soup",
    arrives: 21,
  },
  {
    id: "opera-olive",
    name: "Opera Olive",
    emoji: "🫒",
    line: "Every meal is a show!",
    order: "A dinner with an orchestra",
    arrives: 26,
  },
  {
    id: "lumberjack-leek",
    name: "Lumberjack Leek",
    emoji: "🥬",
    line: "Cut it like you mean it.",
    order: "A stack of tall pancakes",
    arrives: 31,
  },
  {
    id: "frosty-cone",
    name: "Frosty Cone",
    emoji: "🍦",
    line: "Stay cool, chef.",
    order: "A sundae for the sun",
    arrives: 38,
  },
  {
    id: "pharaoh-pumpkin",
    name: "Pharaoh Pumpkin",
    emoji: "🎃",
    line: "I rule this kitchen.",
    order: "A pie for a pyramid",
    arrives: 45,
  },
];
