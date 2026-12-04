/**
 * THE CAST (YouTube build, developer 2026-12-04, plan section 7: "a cast of silly characters like a pizza-slice knight"). Six original characters, each
 * a few words per line, friendly and ad-safe (no brand, no real person, nothing scary). Each has an absurd order, written as flavour text for the card
 * in the Collection book; the order itself stays a real recipe, so no new recipe, price or economy figure is involved.
 *
 * The art is not drawn yet: the book shows the character's emoji until Codex's painted cards (docs/planning/CAST-ART-PROMPTS-2026-12-04.md) are made.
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
};

export const CAST: readonly CastMember[] = [
  {
    id: "sir-slice",
    name: "Sir Slice",
    emoji: "🍕",
    line: "A knight's knife must be sharp!",
    order: "A feast fit for a castle",
  },
  {
    id: "toasty",
    name: "Toasty",
    emoji: "🍞",
    line: "Why does everyone cut, never toast?",
    order: "A sandwich, but gently",
  },
  {
    id: "judge-onion",
    name: "Judge Onion",
    emoji: "🧅",
    line: "Order in the kitchen! No tears!",
    order: "A salad with no crying",
  },
  {
    id: "captain-carrot",
    name: "Captain Carrot",
    emoji: "🥕",
    line: "Sail on, brave cook!",
    order: "A soup for the high seas",
  },
  {
    id: "baron-bagel",
    name: "Baron Bagel",
    emoji: "🥯",
    line: "Round and proud, that's me.",
    order: "A snack with a hole in it",
  },
  {
    id: "professor-pickle",
    name: "Professor Pickle",
    emoji: "🥒",
    line: "Patience is the best brine.",
    order: "A salad for a dragon",
  },
];
