/**
 * THE LAST TOUCHES ON THE PLATE (RULE CHANGE, developer 2026-12-29: "without even garnishing or something it goes to this … add a garnish button before the bell is
 * clicked"). The food lies on the plate as it came out of the pan; the player tosses or arranges it (one tap), drops the garnish on it (one tap), and only then the
 * bell rings. Behind the spoon or the tongs the plate is the dish's own painting, still without its garnish, and the garnish tap adds only that: the plate the player
 * made and the dish the guest gets are the same picture (scripts/make-dish-bare.py). Neither tap can fail:
 * they cost nothing and change no star, pay or stock. Pure data and words; the taps are cookLine.ts `act`, the picture stoveDraw.ts and plateSpots.ts.
 */

/** toss: everything is mixed. stir: a bowl of soup or sauce. arrange: each food has its own place. skewer: threaded on wooden sticks. */
export type FinishMove = "toss" | "stir" | "arrange" | "skewer" | "garnish";
export type GarnishId =
  | "parsley"
  | "chopped-parsley"
  | "basil"
  | "coriander"
  | "chopped-coriander"
  | "mint"
  | "dill"
  | "thyme"
  | "rosemary"
  | "chives";

/** What each dish is garnished with: read off its painting (public/cook/dish/). Every dish is here or in `PLAIN` (cook-line-qa V). */
const GARNISHED: Readonly<Record<GarnishId, string>> = {
  parsley:
    "carrot-chop-bowl garden-tomato-cucumber onion-prep-chain garden-tomato-cup peeled-potato-bowl smashed-garlic-prep " +
    "simple-garden-salad zucchini-garden-plate garden-minestrone-base julienne-carrot-garnish onion-two-ways potato-veloute-base " +
    "asparagus-carrot-precision-plate celery-potato-prep parsley-chiffonade-garnish potato-onion-gratin-prep " +
    "celery-apple-remoulade-prep baguette-cheddar-rounds cucumber-tomato-mezze eggplant-plate tabbouleh-inspired-base " +
    "mezze-plate-for-two corn-tomato-salsa avocado-plate beetroot-plate pepper-two-ways pear-radish-side korean-grand-service-plate " +
    "italian-lettuce-tomato italian-chicken-artichoke italian-chicken-branch french-turnip-carrot french-salmon-asparagus " +
    "peach-cheddar-board french-carrot-batch-b asparagus-persillade-cup salmon-persillade turnip-persillade-bowl med-salmon-lemon " +
    "med-chicken-watermelon beetroot-pomegranate-plate med-lemon-3way-a med-lemon-3way-b finale-steak-salmon-batch-b " +
    "finale-apple-cheddar finale-garlic-grand-b",
  "chopped-parsley":
    "diced-tomato-cup garlic-bread bruschetta-trio mushroom-bruschetta julienne-vegetable-medley baguette-rounds " +
    "rock-minced-garlic-herb mushroom-garlic-saute-prep julienne-trio-potato baguette-crostini-prep avocado-baguette-toast " +
    "pomegranate-garnish med-salmon-branch finale-onion-rings-smash ribeye-herb-butter",
  basil:
    "sliced-tomato-plate tomato-basil-toast caprese-plate bruschetta-for-the-house mozzarella-tomato-skewers italian-garden-plate " +
    "julienne-pepper-ribbons eggplant-antipasto caprese-skewers-batch family-antipasto-for-two chiffonade-herb-garnish " +
    "herb-butter-vegetable-plate three-herb-garnish thai-basil-garlic-base thai-chicken-basil thai-chicken-branch thai-aromatic-batch-a " +
    "thai-aromatic-batch-b thai-aromatic-batch-c italian-caprese-lettuce italian-basil-batch-a italian-basil-batch-b " +
    "italian-mozzarella-3way-a italian-mozzarella-3way-b italian-mozzarella-3way-c med-cucumber-batch-a fusion2-salmon-basil " +
    "fusion2-pepper-batch-b finale-garlic-grand-c",
  coriander:
    "potato-curry-base onion-tomato-masala-base cauliflower-chop-bowl pumpkin-curry-dice aromatic-garlic-smash " +
    "spinach-curry cauliflower-curry mango-onion-relish potato-tomato-curry pea-tomato-curry pumpkin-coconut-curry pumpkin-garlic-curry " +
    "mango-garlic-chutney pickled-onion-rings pepper-fajita-julienne sweetpotato-hash pineapple-salsa latin-garden-plate " +
    "fresh-tomato-salsa thai-salmon-coconut thai-cucumber-peapod thai-salmon-mango indian-onion-rings-plate indian-steak-curry " +
    "indian-chicken-rings eggplant-masala-prep indian-potato-branch indian-tomato-3way-a indian-tomato-3way-b indian-tomato-3way-c " +
    "latin-steak-corn latin-chicken-avocado-grapes sweet-potato-strawberry-plate latin-pepper-batch-a latin-pepper-batch-b " +
    "latin-chicken-branch latin-avocado-3way-a latin-avocado-3way-b latin-avocado-3way-c",
  "chopped-coriander":
    "pineapple-mango-fresh indian-onion-batch-a indian-onion-batch-b finale-nine-cuisine-sampler",
  mint:
    "orange-rose-garnish coconut-prep lemon-garnish thai-mango-pineapple med-kiwi-watermelon pomegranate-apple-plate " +
    "med-cucumber-batch-b med-lemon-3way-c latin-grapes-strawberry finale-kiwi-lemon-plate",
  dill:
    "fresh-cucumber-plate zucchini-fennel-julienne spinach-fennel-chiffonade-plate fennel-celery-julienne italian-artichoke-fennel " +
    "french-peach-garnish",
  thyme:
    "halved-potato-bowl french-onion-base mushroom-duxelles-prep french-steak-turnip french-carrot-batch-a french-steak-branch " +
    "finale-chicken-grand finale-steak-salmon-batch-a finale-garlic-grand-a",
  rosemary: "finale-chicken-branch-grand",
  chives:
    "spinach-peapod-bowl chicken-slice-intro chicken-halve-slice chicken-halve-dice chicken-garden-plate steak-slice-intro " +
    "steak-slice-dice steak-mushroom-cabbage salmon-slice-intro salmon-avocado-plate salmon-cucumber-radish chicken-cabbage-carrot " +
    "salmon-tofu-spinach radish-cucumber-namasu chicken-julienne-carrot-bowl chicken-julienne-pepper-cup chicken-protein-branch " +
    "chicken-carrot-plate salmon-carrot-plate steak-carrot-plate tofu-broccoli-bowl cabbage-cauliflower-bowl chicken-pepper-stirfry " +
    "steak-pepper-stirfry carrot-peapod-batch carrot-pepper-batch eggplant-green-onion-wok-bowl chicken-broccoli-plate " +
    "tofu-cauliflower-bowl chicken-dice-batch-a chicken-dice-batch-b chicken-dice-batch-c steak-protein-branch full-wok-plate " +
    "korean-steak-cabbage korean-garlic-onion-base korean-steak-julienne-carrot korean-steak-batch-a korean-steak-batch-b " +
    "korean-chicken-branch fusion-salmon-cabbage fusion-steak-spinach radish-pear-fusion-cup fusion-mushroom-batch-a " +
    "fusion-mushroom-batch-b fusion-salmon-branch fusion-carrot-3way-a fusion-carrot-3way-b fusion-carrot-3way-c " +
    "fusion2-chicken-broccoli green-bean-tofu-wok-bowl fusion2-pepper-batch-a fusion2-steak-branch fusion2-garlic-3way-a " +
    "fusion2-garlic-3way-b fusion2-garlic-3way-c",
};
/** Their paintings show no garnish: they are finished when they are tossed or arranged. */
const PLAIN =
  "onion-rings-basket garlic-curry-paste mango-chutney-base chicken-julienne-cabbage mushroom-spinach-bowl thai-greenbean-pepper korean-chicken-spinach";

/** Nothing is mixed here: slices, wedges and boards are laid out side by side. (Meat that is cut after the stove always is.) */
const LAID_OUT: ReadonlySet<string> = new Set(
  (
    "sliced-tomato-plate fresh-cucumber-plate garden-tomato-cucumber caprese-plate onion-rings-basket orange-rose-garnish eggplant-antipasto lemon-garnish " +
    "eggplant-plate avocado-plate beetroot-plate latin-garden-plate salmon-slice-intro salmon-avocado-plate salmon-cucumber-radish italian-caprese-lettuce " +
    "italian-basil-batch-b italian-mozzarella-3way-a italian-mozzarella-3way-b italian-mozzarella-3way-c chiffonade-herb-garnish beetroot-pomegranate-plate " +
    "latin-avocado-3way-a latin-avocado-3way-b latin-avocado-3way-c indian-onion-rings-plate finale-apple-cheddar finale-onion-rings-smash finale-kiwi-lemon-plate " +
    "potato-onion-gratin-prep julienne-trio-potato peeled-potato-bowl"
  ).split(" "),
);
const SKEWERS: ReadonlySet<string> = new Set([
  "mozzarella-tomato-skewers",
  "caprese-skewers-batch",
]);

const bare = (id: string) => id.replace(/^camp-/, "");
const garnishes = new Map<string, GarnishId | null>([
  ...PLAIN.split(" ").map((id) => [id, null] as const),
  ...Object.entries(GARNISHED).flatMap(([g, ids]) =>
    ids.split(" ").map((id) => [id, g as GarnishId] as const),
  ),
]);
/** undefined: a dish nobody chose a garnish for. */
export const garnishOf = (recipeId: string): GarnishId | null | undefined =>
  garnishes.get(bare(recipeId));

/** The taps between the last food on the plate and the bell. */
export function finishMoves(
  recipeId: string,
  dish: { bread: boolean; bowl: boolean; carved: boolean },
): readonly FinishMove[] {
  const id = bare(recipeId);
  const garnish: FinishMove[] = garnishOf(id) ? ["garnish"] : [];
  // (toast is never tossed: the slices are laid out)
  const move: FinishMove =
    dish.carved || dish.bread
      ? "arrange"
      : SKEWERS.has(id)
        ? "skewer"
        : dish.bowl
          ? "stir"
          : LAID_OUT.has(id)
            ? "arrange"
            : "toss";
  return [move, ...garnish];
}

const GARNISH_WORDS: Readonly<Record<GarnishId, string>> = {
  parsley: "Parsley",
  "chopped-parsley": "Chopped parsley",
  basil: "Basil",
  coriander: "Coriander",
  "chopped-coriander": "Chopped coriander",
  mint: "Mint",
  dill: "Dill",
  thyme: "Thyme",
  rosemary: "Rosemary",
  chives: "Spring onion",
};
/** The button's word. */
export const finishLabel = (move: FinishMove): string => {
  return move === "garnish"
    ? "Garnish"
    : move === "toss"
      ? "Toss"
      : move === "stir"
        ? "Stir"
        : move === "skewer"
          ? "Thread"
          : "Arrange";
};
/** The guide's words. */
export const finishText = (recipeId: string, move: FinishMove): string => {
  const g = garnishOf(recipeId);
  return move === "garnish"
    ? `Garnish it with ${g ? GARNISH_WORDS[g].toLowerCase() : "herbs"}`
    : move === "toss"
      ? "Toss it all together"
      : move === "stir"
        ? "Give it a gentle stir"
        : move === "skewer"
          ? "Thread it on the skewers"
          : "Arrange it on the plate";
};
/** The picture of a garnish (public/cook/garnish-<name>.webp); a chopped one is the same herb in small bits. */
export const garnishPicture = (g: GarnishId): string => `garnish-${g.replace("chopped-", "")}`;
/** One sprig on top, or a sprinkle of small bits. */
export const sprinkled = (g: GarnishId): boolean => g === "chives" || g.startsWith("chopped-");
/** The tool that does it. */
export const finishTool = (move: FinishMove): "tool-spoon" | "tool-tongs" =>
  move === "toss" || move === "stir" ? "tool-spoon" : "tool-tongs";
