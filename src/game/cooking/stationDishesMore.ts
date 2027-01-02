/**
 * THE FORTY-TWO FURTHER DISHES OF THE OTHER STATIONS, move by move (developer 2027-01-01, "do not let a dish repeated more than twice"; docs/planning/NO-REPEATED-DISHES-PLAN-2027-01-01.md).
 * As in stationDishes.ts: every dish as its real recipe says (the sources: docs/REFERENCE.md "The new stations"), every food that was cut is used in the picture of that cut, and
 * everything else is a free basic of the kitchen. What is new here: dough rolled and folded, rolls and sushi, parcels, a fryer, a sealed pot, an iron pot and a hot plate at the table.
 */
import {
  basic,
  dough,
  flat,
  food,
  free,
  fry,
  golden,
  heat,
  out,
  overTheCoals,
  plate,
  side,
  SPOON,
  work,
  type Made,
} from "./stationMoves";

const PIN = { tool: "eq-rollingpin", sound: "press", much: 1.2 } as const;
/** Something new is begun on the counter, and what was cooked waits beside it. */
const aside = (stand: "board" | "dish" | "mat" | "tartpan" | "paper") =>
  ({ at: "counter", stand, leave: true }) as const;

export const MORE_DISHES: Readonly<Record<string, Made>> = {
  // ───── Italy
  calzone: {
    real: "Calzone al forno",
    finish: "slice",
    moves: [
      dough("peel", "Put the dough on the peel"),
      work("rub", "Roll the dough out flat", {
        from: 0,
        to: 2,
        ...PIN,
        show: { body: "calzonefold", stage: 0 },
      }),
      food("tomato-diced", "Tomatoes on one half", free),
      food("mozzarella", "Mozzarella over them", free),
      food("mushroom", "Add the mushrooms", free),
      food("basil-chopped", "Scatter the basil over it", free),
      basic("salt", "A pinch of salt", free),
      work("rub", "Fold it over, press the edge shut", {
        body: "calzonefold",
        from: 1,
        to: 3,
        much: 1.3,
        sound: "press",
      }),
      basic("oil", "Brush it with olive oil"),
      work("push", "Slide it into the hot oven", { show: { body: "calzone", stage: 0 } }),
      heat(
        "It puffs up in the fire…",
        [
          side("turn", 3000, 0, 1.1, "The fire side is golden! Turn it"),
          side("pull", 2600, 1.1, 2, "Golden all round! Pull it out"),
        ],
        { at: "pizzaoven", what: "The calzone" },
      ),
      out("Slide it onto the plate", { at: "counter", stand: "peel" }),
    ],
  },
  "eggplant-parmigiana": {
    real: "Parmigiana di melanzane",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("eggplant", "Lay the eggplant in the oil"),
      basic("salt", "A pinch of salt"),
      heat("Let the slices turn golden…", golden("toss", 3800, 2, "Golden! Shake the pan"), {
        what: "The eggplant",
      }),
      food("tomato-diced", "Tomatoes over the slices", { at: "counter", stand: "dish" }),
      food("mozzarella", "Mozzarella between them", free),
      food("basil-chopped", "Basil between them", free),
      basic("parmesan", "A lot of parmesan", free),
      work("rub", "Build it up in layers", { body: "melanzane", to: 0, much: 1.2, sound: "press" }),
      work("push", "Put the dish in the oven"),
      heat("Let it bubble at the edges…", golden("pull", 5200, 2, "Bubbling! Pull it out"), {
        at: "oven",
        what: "The parmigiana",
      }),
      out("Set it on the plate", { at: "counter" }),
    ],
  },
  // ───── the street and the grill
  cheesesteak: {
    real: "Philly cheesesteak",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("onion-sliced", "Add the onion"),
      heat("Let it turn soft and sweet…", golden("toss", 2800, 1.4, "Sweet! Shake the pan"), {
        what: "The onion",
      }),
      food("steak-strip", "Add the thin steak"),
      basic("salt", "A pinch of salt", free),
      basic("pepper", "Black pepper", free),
      heat("Thin steak browns fast…", golden("toss", 2600, 2, "Brown! Shake the pan"), {
        what: "The steak",
      }),
      food("mozzarella", "Cheese over the hot steak"),
      heat("Let the cheese melt…", golden("lift", 1900, 0.8, "Melted! Take it off the heat"), {
        what: "The cheese",
      }),
      basic("roll", "Open the long roll on the plate", {
        on: "plate",
        show: { body: "rollopen" },
      }),
      out("Fill the roll with it"),
    ],
  },
  "chicken-fajitas": {
    real: "Fajitas de pollo",
    finish: "arrange",
    moves: [
      food("chicken-strip", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      basic("oil", "Oil over the chicken", free),
      basic("cumin", "A pinch of cumin", free),
      basic("paprika", "A spoon of paprika", free),
      work("rub", "Rub the spices into it", { sound: "stir" }),
      work("push", "Lay it over the hot coals"),
      food("pepper", "Peppers beside it", { at: "coals", free: true }),
      food("onion", "Onion rings beside it", { at: "coals", free: true }),
      heat(
        "Let it char at the edges…",
        [
          side("turn", 3200, 0, 1.1, "Charred! Turn it over"),
          side("lift", 2600, 1.1, 2, "Done! Onto the hot plate"),
        ],
        { at: "coals", what: "The chicken" },
      ),
      work("push", "Tip it on the hot iron plate", { at: "sizzle", leave: true, bring: true }),
      heat("Hear it sizzle…", [side("toss", 1700, 2, 2, "Loud and hot! Shake it once")], {
        what: "The chicken",
      }),
      basic("tortilla", "Warm tortillas on the plate", {
        on: "plate",
        show: { body: "tortilla" },
      }),
      out("The hot plate beside them"),
    ],
  },
  "baja-fish-tacos": {
    real: "Tacos de pescado estilo Baja",
    finish: "arrange",
    moves: [
      basic("batter", "Batter in the bowl", {
        at: "counter",
        stand: "bowl",
        hidden: true,
        show: { film: "sauce" },
      }),
      basic("salt", "A pinch of salt"),
      food("salmon-strip", "Turn the salmon in the batter", {
        show: { heaps: ["salmon-strip-battered"], film: null },
      }),
      ...fry("Lower it into the hot oil", "Let the batter turn crisp…", 4200, "The fish"),
      basic("tortilla", "Warm tortillas on the plate", {
        on: "plate",
        show: { body: "tortilla" },
      }),
      food("cabbage-shredded", "Cabbage on the tortillas", { on: "plate" }),
      out("The crisp fish on top"),
      basic("mayo", "A spoon of white sauce", plate),
      food("cilantro", "Coriander over it", plate),
      food("lime", "Lime beside it", plate),
    ],
  },
  "beef-empanadas": {
    real: "Empanadas de carne",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("onion-chopped", "Add the onion", free),
      food("pepper-diced", "Add the peppers", free),
      food("steak-cube", "Add the beef", free),
      basic("cumin", "A pinch of cumin", free),
      basic("paprika", "A spoon of paprika", free),
      heat("Let the filling brown…", golden("toss", 4400, 2, "Brown! Shake the pan"), {
        what: "The filling",
      }),
      basic("rounds", "A pastry round on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "empanadafold", stage: 0 },
      }),
      work("push", "Spoon the filling on it", { bring: true, show: { clear: true, stage: 1 } }),
      basic("beatenegg", "Egg round the edge, to seal it", { hidden: true }),
      work("rub", "Fold it over and crimp the edge", { from: 1, to: 3, much: 1.3, sound: "press" }),
      ...fry("Lower them into the hot oil", "Let them blister…", 4200, "The pastry", {
        show: { body: null, heaps: ["empanada"] },
      }),
      out("Tip them onto the plate"),
    ],
  },
  "chicken-enchiladas": {
    real: "Enchiladas rojas de pollo",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("onion-chopped", "Add the onion", free),
      food("chicken-strip", "Add the chicken", free),
      basic("cumin", "A pinch of cumin", free),
      heat("Let the chicken brown…", golden("toss", 4200, 2, "Brown! Shake the pan"), {
        what: "The chicken",
      }),
      basic("tortilla", "A tortilla on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "enchiladafold", stage: 0 },
      }),
      work("push", "Spoon the chicken on it", { bring: true, show: { clear: true, stage: 1 } }),
      work("rub", "Roll it up, seam down", { from: 1, to: 5, much: 1.3, sound: "press" }),
      food("tomato-diced", "Red tomato sauce over the rolls", { stand: "dish" }),
      food("cheddar", "Cheddar all over it", {
        hidden: true,
        show: { body: "enchiladas", stage: 0 },
      }),
      work("push", "Put the dish in the oven"),
      heat("Let the cheese bubble…", golden("pull", 4600, 2, "Bubbling! Pull it out"), {
        at: "oven",
        what: "The cheese",
      }),
      out("Set it on the plate", { at: "counter" }),
    ],
  },
  "lomo-saltado": {
    real: "Lomo saltado",
    finish: "toss",
    moves: [
      food("potato-sticks", "Lower the chips into the oil", { at: "fryer" }),
      heat("Let the chips turn golden…", golden("lift", 4200, 2, "Golden! Lift the basket"), {
        what: "The chips",
      }),
      basic("oil", "Pour oil into the wok", { at: "wok", leave: true, show: { film: "oil" } }),
      food("steak-strip", "Add the steak"),
      basic("cumin", "A pinch of cumin"),
      heat("Sear it, hot and fast…", golden("toss", 2800, 1.5, "Seared! Toss the wok"), {
        what: "The steak",
      }),
      food("onion-sliced", "Add the onion", free),
      food("tomato", "Add the tomatoes", free),
      basic("soy", "Add the soy sauce", free),
      basic("vinegar", "A splash of vinegar", free),
      heat("Keep the onion crisp…", golden("toss", 2200, 1.5, "Just soft! Toss the wok"), {
        what: "The onion",
      }),
      work("push", "The chips go in last", { bring: true }),
      out("Tip it onto the plate"),
    ],
  },
  "chicken-arepas": {
    real: "Arepas reina pepiada",
    finish: "arrange",
    moves: [
      dough("board", "Corn dough on the board", "corndough"),
      work("rub", "Pat it into flat rounds", { body: "arepa", to: 0, sound: "press" }),
      basic("oil", "A little oil in the pan", { at: "pan", leave: true, show: { film: "oil" } }),
      work("push", "Lay the rounds in the pan", { bring: true }),
      heat(
        "Let a crust form…",
        [
          side("flip", 3200, 0, 1.2, "Golden underneath! Flip them"),
          side("lift", 2800, 1.2, 2, "They sound hollow! Take them off"),
        ],
        { what: "The arepas" },
      ),
      out("Onto the plate, and split them"),
      food("chicken-strip", "Now the chicken in the pan", { at: "pan", show: { film: "oil" } }),
      basic("salt", "A pinch of salt"),
      heat("Let it cook through…", golden("toss", 3600, 2, "Golden! Shake the pan"), {
        what: "The chicken",
      }),
      out("Fill the arepas with it"),
      food("avocado", "Avocado in them", plate),
      basic("mayo", "A spoon of mayonnaise", plate),
      food("lime", "Lime beside them", plate),
    ],
  },
  // ───── France
  "mushroom-crepes": {
    real: "Crêpes aux champignons",
    finish: "arrange",
    moves: [
      basic("butter", "Melt butter in the pan", { at: "pan", show: { film: "butter" } }),
      food("onion-chopped", "Add the onion", free),
      food("garlic-minced", "Add the garlic", free),
      food("mushroom", "Add the mushrooms", free),
      heat("Let the mushrooms brown…", golden("toss", 3800, 2, "Brown! Shake the pan"), {
        what: "The mushrooms",
      }),
      basic("cream", "Pour in the cream", { show: { film: "cream" } }),
      basic("thyme", "A little thyme"),
      basic("crepebatter", "Batter in a clean hot pan", {
        at: "pan",
        leave: true,
        hidden: true,
        show: { body: "crepe", stage: 0 },
      }),
      work("rub", "Tilt the pan to spread it thin", { from: 0, to: 0.5, much: 0.9, sound: "stir" }),
      heat(
        "Watch the edge turn golden…",
        [
          side("flip", 2400, 0.5, 1.4, "The edge lifts! Flip it"),
          side("lift", 1700, 1.4, 1.9, "Golden spots! Now fill it"),
        ],
        { what: "The crêpe" },
      ),
      work("push", "Spoon the filling on, fold it", {
        bring: true,
        show: { fold: true },
      }),
      out("Slide it onto the plate"),
    ],
  },
  "potato-croquettes": {
    real: "Croquettes de pommes de terre",
    finish: "arrange",
    moves: [
      basic("water", "Fill the pot with water", { at: "pot", show: { film: "water" } }),
      food("potato", "Drop in the potatoes"),
      basic("salt", "A pinch of salt"),
      heat("Let them boil until soft…", golden("lift", 4600, 1, "Soft! Drain them"), {
        what: "The potatoes",
      }),
      basic("butter", "Into the bowl, with butter", { at: "counter", stand: "bowl" }),
      food("garlic-minced", "Add the garlic"),
      work("pound", "Mash it smooth", {
        tool: "eq-pestle",
        sound: "press",
        show: { clear: true, body: "mash", stage: 0 },
      }),
      work("rub", "Roll the mash into little logs", {
        stand: "board",
        sound: "press",
        show: { heaps: ["croquette"], body: null },
      }),
      basic("beatenegg", "Dip them in the beaten egg", { hidden: true }),
      basic("crumbs", "Roll them in breadcrumbs", { hidden: true }),
      ...fry("Lower them into the hot oil", "Let the crumbs turn golden…", 4000, "The crumbs"),
      out("Tip them onto the plate"),
    ],
  },
  "garden-quiche": {
    real: "Quiche aux courgettes",
    finish: "slice",
    moves: [
      food("butter", "Melt the butter in the pan", {
        at: "pan",
        hidden: true,
        show: { film: "butter" },
      }),
      food("onion-sliced", "Add the onion", free),
      food("zucchini", "Add the zucchini", free),
      heat("Let them turn soft…", golden("toss", 3400, 1.5, "Soft! Shake the pan"), {
        what: "The vegetables",
      }),
      basic("pastry", "Line the tin with pastry", {
        ...aside("tartpan"),
        hidden: true,
        show: { body: "pastry", stage: 0 },
      }),
      work("push", "Spread the vegetables in it", { bring: true }),
      food("basil-ribbons", "Basil over them", free),
      basic("salt", "A pinch of salt", free),
      basic("cream", "Pour the cream over it", { hidden: true, show: { film: "cream" } }),
      basic("beatenegg", "Then the beaten eggs", {
        hidden: true,
        show: { body: "quiche", stage: 0, film: null },
      }),
      work("push", "Put it in the oven"),
      heat("Let the middle just set…", golden("pull", 5600, 2, "It hardly shakes! Pull it out"), {
        at: "oven",
        what: "The quiche",
      }),
      out("Lift it onto the plate", { at: "counter" }),
    ],
  },
  "beef-wellington": {
    real: "Beef Wellington",
    carve: { meat: "steak", as: "wellington" },
    moves: [
      basic("oil", "Oil in a very hot pan", { at: "pan", show: { film: "oil" } }),
      food("steak", "Lay the whole beef in it"),
      heat(
        "Sear it, do not cook it through…",
        [
          side("flip", 2600, 0, 1.3, "Brown underneath! Turn it"),
          side("lift", 2200, 1.3, 2, "Brown all over! Take it out"),
        ],
        { what: "The beef" },
      ),
      basic("mustard", "Brush the beef with mustard"),
      basic("butter", "Butter for the mushrooms", {
        at: "pan",
        leave: true,
        show: { film: "butter" },
      }),
      food("garlic-minced", "Add the garlic", free),
      food("onion-chopped", "Add the onion", free),
      food("mushroom", "Add the mushrooms", free),
      heat("Cook them until they are dry…", golden("toss", 4200, 2.2, "Dry and dark! Shake it"), {
        what: "The mushrooms",
      }),
      basic("pastry", "Roll the pastry out on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "wellingtonfold", stage: 0 },
      }),
      work("push", "Mushrooms, then the beef on it", {
        bring: true,
        show: { clear: true, stage: 1 },
      }),
      work("rub", "Wrap it up tightly", { from: 1, to: 3, much: 1.3, sound: "press" }),
      basic("beatenegg", "Brush it with beaten egg", { hidden: true }),
      work("push", "Into the hot oven", { show: { body: "wellington", stage: 0 } }),
      heat("Golden outside, pink inside…", golden("pull", 5600, 2, "Golden! Pull it out"), {
        at: "oven",
        what: "The pastry",
      }),
      out("Let it rest on the plate", { at: "counter", stand: "board" }),
    ],
  },
  "salmon-papillote": {
    real: "Saumon en papillote",
    finish: "arrange",
    moves: [
      food("fennel", "Fennel on the baking paper", { at: "counter", stand: "paper" }),
      food("asparagus", "Asparagus beside it", free),
      food("salmon-strip", "Lay the salmon on top"),
      basic("butter", "A little butter", free),
      basic("salt", "A pinch of salt", free),
      basic("thyme", "A sprig of thyme", free),
      food("lemon", "Lemon on the salmon", free),
      work("rub", "Fold the paper, crimp it shut", {
        body: "papillotefold",
        from: 1,
        to: 2,
        much: 1.2,
        sound: "press",
      }),
      work("push", "Put the parcel in the oven", { show: { body: "papillote", stage: 0 } }),
      heat("It steams in its own juice…", golden("pull", 4800, 2, "Puffed up! Pull it out"), {
        at: "oven",
        what: "The parcel",
      }),
      out("Onto the plate, and tear it open", { at: "counter", stand: "board" }),
    ],
  },
  "potage-crecy": {
    real: "Potage Crécy",
    finish: "stir",
    moves: [
      basic("butter", "Melt butter in the pot", { at: "pot", show: { film: "butter" } }),
      food("onion-chopped", "Add the onion", free),
      food("carrot-cubes", "Add the carrots", free),
      food("potato", "Add the potato", free),
      heat("Let them soften in the butter…", golden("toss", 2800, 1, "Soft! Stir the pot"), {
        what: "The vegetables",
      }),
      basic("stock", "Pour in the stock", { show: { film: "stock" } }),
      basic("salt", "A pinch of salt"),
      heat("Let it simmer until tender…", golden("lift", 4200, 1.4, "Tender! Take it off"), {
        what: "The soup",
      }),
      work("push", "Ladle it into the jug", {
        at: "blender",
        leave: true,
        bring: true,
        show: { body: "crecy", stage: 0, fill: 0.85 },
      }),
      work("drop", "Put the lid on", { show: { lid: true } }),
      work("hold", "Hold the button till it's smooth", {
        from: 0,
        to: 2,
        sound: "blend",
        show: { lid: false },
      }),
      out("Pour it into the bowl", { show: { body: null, film: "carrot" } }),
      basic("cream", "Swirl the cream in", { on: "plate" }),
    ],
  },
  "beef-stroganoff": {
    real: "Beef Stroganoff",
    finish: "arrange",
    moves: [
      basic("butter", "Melt butter in the pan", { at: "pan", show: { film: "butter" } }),
      food("steak-strip", "Add the strips of beef"),
      basic("salt", "A pinch of salt"),
      heat("Sear them fast…", golden("toss", 2400, 1.6, "Brown! Shake the pan"), {
        what: "The beef",
      }),
      food("onion-sliced", "Add the onion", free),
      food("mushroom", "Add the mushrooms", free),
      heat("Let the mushrooms brown…", golden("toss", 3200, 1.8, "Brown! Shake the pan"), {
        what: "The mushrooms",
      }),
      basic("mustard", "A spoon of mustard"),
      basic("cream", "Pour in the cream", { show: { film: "cream" } }),
      heat("It must not boil…", golden("lift", 2400, 1.8, "Thick and smooth! Take it off"), {
        what: "The sauce",
      }),
      basic("eggnoodles", "Warm noodles on the plate", {
        on: "plate",
        show: { body: "eggnoodles" },
      }),
      out("Spoon it over the noodles"),
    ],
  },
  "chicken-pot-pie": {
    real: "Chicken pot pie",
    finish: "arrange",
    moves: [
      basic("butter", "Melt butter in the pan", { at: "pan", show: { film: "butter" } }),
      food("onion-chopped", "Add the onion", free),
      food("carrot-cubes", "Add the carrots", free),
      food("chicken-cube", "Add the chicken", free),
      basic("salt", "A pinch of salt", free),
      heat("Let the chicken turn golden…", golden("toss", 4200, 1.8, "Golden! Shake the pan"), {
        what: "The chicken",
      }),
      basic("cream", "Pour in the cream", { show: { film: "cream" } }),
      heat("Let the sauce thicken…", golden("lift", 2400, 1.8, "Thick! Into the pie dish"), {
        what: "The sauce",
      }),
      basic("pastry", "Lay the pastry lid over it", {
        at: "counter",
        stand: "ramekin",
        hidden: true,
        show: { body: "potpie", stage: 0 },
      }),
      work("rub", "Press the edge, cut the vents", { much: 0.9, sound: "press" }),
      basic("beatenegg", "Brush it with beaten egg", { hidden: true }),
      work("push", "Put the pie in the oven"),
      heat("Let the lid turn golden…", golden("pull", 5200, 2, "Golden! Pull it out"), {
        at: "oven",
        what: "The lid",
      }),
      out("Set the pie on the plate", { at: "counter" }),
    ],
  },
  "salmon-en-croute": {
    real: "Saumon en croûte",
    carve: { meat: "salmon", as: "croute" },
    moves: [
      food("butter", "Melt the butter in the pan", {
        at: "pan",
        hidden: true,
        show: { film: "butter" },
      }),
      food("spinach", "Add the spinach"),
      basic("salt", "A pinch of salt"),
      heat("Let it wilt…", golden("toss", 2200, 1.4, "Wilted! Shake the pan"), {
        what: "The spinach",
      }),
      basic("cream", "A little cream", { show: { film: "cream" } }),
      heat("Let the cream cook away…", golden("lift", 2400, 1.6, "Thick! Take it off"), {
        what: "The spinach",
      }),
      basic("pastry", "Roll the pastry out on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "croutefold", stage: 0 },
      }),
      work("push", "Spread the spinach on it", { bring: true }),
      food("salmon", "Lay the whole salmon on top", {
        hidden: true,
        show: { clear: true, stage: 1 },
      }),
      work("rub", "Wrap it, then mark the scales", { from: 1, to: 3, much: 1.3, sound: "press" }),
      basic("beatenegg", "Brush it with beaten egg", { hidden: true }),
      work("push", "Into the hot oven", { show: { body: "croute", stage: 0 } }),
      heat("Let the scales turn golden…", golden("pull", 5400, 2, "Golden! Pull it out"), {
        at: "oven",
        what: "The pastry",
      }),
      out("Let it rest on the plate", { at: "counter", stand: "board" }),
    ],
  },
  // ───── Greece and the Levant
  spanakopita: {
    real: "Spanakopita",
    finish: "slice",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("onion-chopped", "Add the onion"),
      food("spinach", "Add the spinach"),
      heat("Let the water cook away…", golden("toss", 3400, 1.5, "Dry and dark! Shake the pan"), {
        what: "The spinach",
      }),
      basic("feta", "Feta, in the baking dish", { at: "counter", stand: "dish" }),
      basic("beatenegg", "Pour the beaten eggs over it", { hidden: true }),
      work("rub", "Mix the filling", { ...SPOON, much: 0.8 }),
      basic("filo", "Cover it with filo sheets", {
        hidden: true,
        show: { body: "spanakopita", stage: 0 },
      }),
      basic("oil", "Oil between the sheets"),
      work("rub", "Brush every sheet with the oil", {
        tool: "eq-brush",
        sound: "stir",
        much: 0.9,
        show: { clear: true },
      }),
      work("push", "Put it in the oven"),
      heat("Let the sheets turn crisp…", golden("pull", 5400, 2, "Golden and crisp! Pull it out"), {
        at: "oven",
        what: "The filo",
      }),
      out("Set it on the plate", { at: "counter" }),
      food("lemon", "Lemon beside it", plate),
    ],
  },
  falafel: {
    real: "Falafel",
    finish: "arrange",
    moves: [
      basic("chickpeas", "Soaked chickpeas in the mortar", { at: "mortar" }),
      food("onion-chopped", "Add the onion", free),
      food("garlic-minced", "Add the garlic", free),
      food("parsley", "Add the parsley", free),
      basic("cumin", "A pinch of cumin", free),
      basic("salt", "A pinch of salt", free),
      work("pound", "Pound it, but leave it coarse", {
        body: "falafelmix",
        from: 0,
        to: 2,
        tool: "eq-pestle",
        sound: "pound",
      }),
      work("rub", "Roll it into little balls", {
        at: "counter",
        stand: "board",
        sound: "press",
        show: { body: null, heaps: ["falafel"] },
      }),
      ...fry("Lower them into the hot oil", "Let them turn brown and crisp…", 4200, "The falafel"),
      food("lettuce", "Lettuce on the plate", { on: "plate" }),
      out("Tip them onto the lettuce"),
      basic("tahini", "A spoon of tahini", plate),
    ],
  },
  // ───── India
  "vegetable-samosas": {
    real: "Aloo matar samosa",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      basic("cumin", "Cumin, until it crackles"),
      food("ginger-minced", "Add the ginger", free),
      food("potato", "Add the potatoes", free),
      food("peapod", "Add the pea pods", free),
      basic("spice", "A spoon of garam masala", free),
      heat("Let the potatoes get soft…", golden("toss", 4600, 1.7, "Soft and golden! Shake it"), {
        what: "The filling",
      }),
      basic("rounds", "Half a pastry round on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "samosafold", stage: 0 },
      }),
      work("rub", "Fold it into a cone", { from: 0, to: 1, much: 0.8, sound: "press" }),
      work("push", "Spoon the filling in", { bring: true, show: { clear: true, stage: 2 } }),
      work("rub", "Pinch the top shut", { from: 2, to: 3, much: 0.8, sound: "press" }),
      ...fry("Lower them into the hot oil", "Slowly, until they are crisp…", 4600, "The pastry", {
        show: { body: null, heaps: ["samosa"] },
      }),
      out("Tip them onto the plate"),
    ],
  },
  "garlic-naan": {
    real: "Lehsuni naan",
    finish: "arrange",
    moves: [
      dough("board", "Put the dough on the board"),
      basic("yogurt", "A spoon of yogurt, for softness"),
      work("rub", "Roll it out long and thin", { from: 0, to: 2, ...PIN, show: { clear: true } }),
      food("garlic-minced", "Press the garlic into it", {
        hidden: true,
        show: { body: "naan", stage: 0 },
      }),
      work("push", "Slide it into the hot oven"),
      heat("It bubbles in a minute…", golden("pull", 3800, 2, "Blistered! Pull it out"), {
        at: "pizzaoven",
        what: "The naan",
      }),
      out("Onto the plate with it", { at: "counter", stand: "board" }),
      food("butter", "Butter it while it is hot", plate),
    ],
  },
  "chicken-biryani": {
    real: "Hyderabadi dum biryani",
    finish: "arrange",
    moves: [
      food("chicken-cube", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      basic("yogurt", "Spoon yogurt over it", free),
      food("ginger-minced", "Add the ginger", free),
      basic("spice", "Two spoons of spice", free),
      work("rub", "Rub the marinade in", { sound: "stir" }),
      basic("oil", "Oil in the copper pot", { at: "handi", leave: true, show: { film: "oil" } }),
      food("onion", "Add the onion rings"),
      heat("Let the onion turn brown…", golden("toss", 3000, 1.9, "Brown! Shake the pot"), {
        what: "The onion",
      }),
      work("push", "The chicken goes in", { bring: true }),
      food("tomato-diced", "Add the tomatoes"),
      heat("Let the chicken brown…", golden("toss", 3400, 1.9, "Golden! Shake the pot"), {
        what: "The chicken",
      }),
      basic("rice", "Half-cooked rice over the top", {
        hidden: true,
        show: { body: "friedrice", stage: 0.4 },
      }),
      work("drop", "Seal the lid with dough", { show: { lid: true } }),
      heat("No peeking! It steams…", [side("lid", 5200, 0.4, 1.2, "Done! Break the seal")], {
        what: "The rice",
        show: { lid: false },
      }),
      out("Turn it out onto the plate"),
    ],
  },
  // ───── Japan
  "chicken-katsu": {
    real: "Torikatsu",
    finish: "slice",
    moves: [
      food("chicken", "Put the chicken on the board", { at: "counter", stand: "board" }),
      basic("salt", "A pinch of salt"),
      basic("beatenegg", "Dip it in the beaten egg", { hidden: true }),
      basic("crumbs", "Press it into the breadcrumbs", {
        hidden: true,
        show: { heaps: ["cutlet"] },
      }),
      ...fry("Lower it into the hot oil", "Let the crumbs turn golden…", 4800, "The cutlet"),
      food("cabbage-shredded", "Cabbage on the plate", { on: "plate" }),
      out("Lay the cutlet beside it"),
      food("lemon", "Lemon beside it", plate),
      basic("oyster", "Dark sauce beside it", plate),
    ],
  },
  "chicken-yakisoba": {
    real: "Yakisoba",
    finish: "toss",
    moves: [
      basic("oil", "Pour oil into the wok", { at: "wok", show: { film: "oil" } }),
      food("chicken-strip", "Add the chicken"),
      heat("Let the chicken turn golden…", golden("toss", 3400, 1.8, "Golden! Toss the wok"), {
        what: "The chicken",
      }),
      food("carrot-sticks", "Add the carrots", free),
      food("cabbage-shredded", "Add the cabbage", free),
      heat("Keep them crisp…", golden("toss", 2400, 1.2, "Just soft! Toss the wok"), {
        what: "The cabbage",
      }),
      basic("eggnoodles", "Loosen the noodles into it", {
        hidden: true,
        show: { body: "eggnoodles", stage: 1, keep: true },
      }),
      basic("soy", "Add the soy sauce", free),
      basic("oyster", "Add the oyster sauce", free),
      heat("Let the noodles fry…", [side("toss", 3000, 1, 2, "Shiny! Toss them high")], {
        what: "The noodles",
      }),
      out("Tip it onto the plate"),
      basic("sesame", "Sesame seeds on top", plate),
    ],
  },
  oyakodon: {
    real: "Oyakodon",
    finish: "arrange",
    moves: [
      basic("stock", "Pour stock into the pan", { at: "pan", show: { film: "stock" } }),
      basic("soy", "Add the soy sauce", free),
      basic("sugar", "A spoon of sugar", free),
      food("onion-sliced", "Add the onion", free),
      food("chicken-cube", "Add the chicken", free),
      heat("Let it simmer…", golden("toss", 4200, 1.7, "Cooked through! Shake the pan"), {
        what: "The chicken",
      }),
      basic("beatenegg", "Pour the egg round in a ring", {
        hidden: true,
        show: { body: "oyakodon", stage: 0.9, film: null },
      }),
      heat("Leave the egg just soft…", [side("lift", 2400, 0.9, 1.8, "Just set! Take it off")], {
        what: "The egg",
      }),
      basic("rice", "Hot rice on the plate", {
        on: "plate",
        hidden: true,
        show: { body: "stonerice" },
      }),
      out("Slide it over the rice"),
    ],
  },
  "beef-sukiyaki": {
    real: "Sukiyaki",
    finish: "arrange",
    moves: [
      basic("oil", "Oil in the iron pot", { at: "hotpot", show: { film: "oil" } }),
      food("steak-strip", "Lay the thin beef in it"),
      basic("sugar", "Sugar over the beef"),
      heat("Let the sugar brown…", golden("toss", 2600, 1.4, "Shiny and brown! Shake it"), {
        what: "The beef",
      }),
      food("onion-sliced", "Onion in its own corner", free),
      food("mushroom", "Mushrooms in theirs", free),
      food("cabbage", "And the cabbage", free),
      basic("soy", "Add the soy sauce"),
      basic("stock", "Pour the broth round it", { show: { film: "stock" } }),
      heat("Let it simmer, never stir…", golden("lift", 3800, 1.8, "Steaming! To the table"), {
        what: "The pot",
      }),
      out("The whole pot goes to the table"),
    ],
  },
  "salmon-onigiri": {
    real: "Sake onigiri",
    finish: "arrange",
    moves: [
      basic("oil", "A little oil in the pan", { at: "pan", show: { film: "oil" } }),
      food("salmon-cube", "Add the salmon"),
      basic("salt", "A good pinch of salt"),
      heat("Let it cook through…", golden("toss", 3600, 1.9, "Flaky! Shake the pan"), {
        what: "The salmon",
      }),
      basic("rice", "Warm rice on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "onigiri", stage: 0 },
      }),
      work("push", "Salmon into the middle", { bring: true, show: { clear: true, stage: 1 } }),
      work("rub", "Press it into a triangle", { from: 1, to: 2, sound: "press" }),
      basic("sesame", "Roll it in sesame seeds"),
      basic("seaweed", "Wrap the seaweed round it", {
        hidden: true,
        show: { clear: true, stage: 3 },
      }),
      out("Set them on the plate"),
      food("cucumber", "Cucumber beside them", plate),
    ],
  },
  "chicken-ramen": {
    real: "Miso ramen",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("chicken-strip", "Add the chicken"),
      food("mushroom", "Add the mushrooms", free),
      food("corn", "Add the corn", free),
      heat("Let the toppings turn golden…", golden("toss", 4000, 1.9, "Golden! Shake the pan"), {
        what: "The chicken",
      }),
      basic("water", "Water in the pot, no salt", {
        at: "pot",
        leave: true,
        show: { film: "water" },
      }),
      basic("eggnoodles", "Drop in the noodles", {
        hidden: true,
        show: { body: "eggnoodles", stage: 0 },
      }),
      heat("They need only a minute…", [side("lift", 2600, 0, 1, "Springy! Lift them out")], {
        what: "The noodles",
      }),
      work("rub", "Shake the water off them", { tool: "eq-strainer", sound: "stir", much: 0.8 }),
      basic("miso", "Miso in the bowl", { on: "plate" }),
      basic("stock", "Hot stock over the miso", { on: "plate", show: { film: "stock" } }),
      out("Noodles into the broth", { bring: true }),
      food("springonion", "Spring onion on top", plate),
    ],
  },
  "salmon-sushi-rolls": {
    real: "Sake futomaki",
    finish: "slice",
    moves: [
      basic("rice", "Hot rice in the bowl", {
        at: "counter",
        stand: "bowl",
        hidden: true,
        show: { body: "stonerice", stage: 0 },
      }),
      basic("vinegar", "Rice vinegar over it", free),
      basic("sugar", "A spoon of sugar", free),
      work("rub", "Fold it in, until it shines", { ...SPOON, show: { clear: true } }),
      basic("seaweed", "Seaweed on the bamboo mat", {
        ...aside("mat"),
        hidden: true,
        show: { body: "nori" },
      }),
      work("push", "Spread the rice over it", {
        bring: true,
        show: { body: "sushiroll", stage: 0 },
      }),
      food("sashimi", "A line of fresh salmon", free),
      food("cucumber-sticks", "A line of cucumber", free),
      food("avocado", "A line of avocado", free),
      work("rub", "Roll it up with the mat", {
        body: "sushiroll",
        from: 1,
        to: 2,
        much: 1.3,
        sound: "press",
      }),
      out("Lay the roll on the plate"),
      basic("soy", "Soy sauce to dip", plate),
    ],
  },
  // ───── China
  "spring-rolls": {
    real: "Chun juan",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the wok", { at: "wok", show: { film: "oil" } }),
      food("cabbage-shredded", "Add the cabbage", free),
      food("carrot-sticks", "Add the carrots", free),
      food("mushroom", "Add the mushrooms", free),
      basic("soy", "Add the soy sauce", free),
      heat("Cook the filling dry…", golden("toss", 3200, 1.4, "Soft and dry! Toss the wok"), {
        what: "The filling",
      }),
      food("springonion", "Spring onion, off the heat", free),
      basic("sesameoil", "A few drops of sesame oil", free),
      basic("springwrap", "A wrapper on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "springrollfold", stage: 0 },
      }),
      work("push", "Lay the filling on it", { bring: true, show: { clear: true, stage: 1 } }),
      work("rub", "Tuck the sides in, roll it tight", {
        from: 1,
        to: 5,
        much: 1.4,
        sound: "press",
      }),
      ...fry("Lower them into the hot oil", "Let them turn crisp…", 3800, "The rolls", {
        show: { body: null, heaps: ["springroll"] },
      }),
      out("Tip them onto the plate"),
    ],
  },
  "sweet-sour-chicken": {
    real: "Gu lao ji",
    finish: "toss",
    moves: [
      food("chicken-cube", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      basic("batter", "Turn it in the batter", {
        hidden: true,
        show: { heaps: ["chicken-cube-battered"] },
      }),
      ...fry("Lower it into the hot oil", "Let the coat turn crisp…", 4200, "The chicken"),
      basic("oil", "A little oil in the wok", { at: "wok", leave: true, show: { film: "oil" } }),
      food("pepper-diced", "Add the peppers", free),
      food("pineapple", "Add the pineapple", free),
      heat("Keep them crisp…", golden("toss", 2200, 1, "Just warm! Toss the wok"), {
        what: "The peppers",
      }),
      basic("sweetsour", "Add the sweet and sour sauce", { show: { film: "red" } }),
      work("push", "The chicken goes in last", {
        bring: true,
        show: {
          heaps: ["chicken-cube-sweetsour", "pepper-diced", "pineapple"],
          golden: 2,
          film: "red",
        },
      }),
      heat("Coat every piece…", [side("toss", 1600, 2, 2, "Shiny! Toss the wok")], {
        what: "The sauce",
      }),
      out("Tip it onto the plate"),
      basic("sesame", "Sesame seeds on top", plate),
    ],
  },
  "steamed-dumplings": {
    real: "Zheng jiao",
    finish: "arrange",
    moves: [
      food("chicken-cube", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      food("cabbage", "Add the cabbage", free),
      food("springonion", "Add the spring onion", free),
      basic("soy", "A little soy sauce", free),
      basic("sesameoil", "A few drops of sesame oil", free),
      work("rub", "Mix it until it sticks", { ...SPOON }),
      basic("dumplingwrap", "A wrapper on the board", {
        ...aside("board"),
        hidden: true,
        show: { body: "dumplingfold", stage: 0 },
      }),
      work("push", "A spoon of filling on it", { bring: true, show: { clear: true, stage: 1 } }),
      work("rub", "Fold it, then pleat the edge", { from: 1, to: 5, much: 1.4, sound: "press" }),
      work("push", "Set them in the steamer", {
        at: "steamer",
        leave: true,
        bring: true,
        show: { body: "dumplings", stage: 0 },
      }),
      work("drop", "Put the lid on", { show: { lid: true } }),
      heat("Let them steam…", [side("lid", 5000, 0, 1.1, "See-through! Lift the lid")], {
        what: "The dumplings",
        show: { lid: false },
      }),
      out("Lay them on the plate"),
    ],
  },
  // ───── Thailand
  "chicken-satay": {
    real: "Sate gai",
    finish: "arrange",
    moves: [
      food("chicken-strip", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      basic("coconutmilk", "Coconut milk over it", free),
      basic("spice", "A spoon of turmeric and curry", free),
      basic("salt", "A pinch of salt", free),
      work("rub", "Rub the marinade in", { sound: "stir" }),
      work("rub", "Thread the strips like a ribbon", {
        stand: "board",
        body: "satay",
        to: 0,
        much: 1.2,
        sound: "press",
      }),
      ...overTheCoals("The chicken"),
      food("cucumber", "Cucumber beside it", plate),
      food("lime", "Lime beside it", plate),
      basic("peanut", "Peanut sauce to dip", plate),
    ],
  },
  "pad-thai": {
    real: "Pad Thai",
    finish: "toss",
    moves: [
      basic("oil", "Pour oil into the wok", { at: "wok", show: { film: "oil" } }),
      food("tofu", "Add the tofu"),
      heat("Let the tofu turn golden…", golden("toss", 3200, 1.9, "Golden! Toss the wok"), {
        what: "The tofu",
      }),
      basic("beatenegg", "Pour the egg in at the side", { hidden: true, show: { film: "egg" } }),
      heat("Let the egg set…", [side("toss", 1700, 1.9, 1.9, "Break it up! Toss the wok")], {
        what: "The egg",
        show: { heaps: ["tofu", "egg-scrambled"], golden: 1.5, film: "oil" },
      }),
      food("carrot-sticks", "Add the carrots"),
      basic("ricenoodles", "Add the soaked noodles", {
        hidden: true,
        show: { body: "ricenoodles", stage: 0, keep: true },
      }),
      basic("fishsauce", "Add the fish sauce", free),
      basic("sugar", "A spoon of palm sugar", free),
      heat("Let the noodles drink the sauce…", golden("toss", 3400, 2, "Soft and brown! Toss it"), {
        what: "The noodles",
      }),
      food("springonion", "Spring onion, off the heat"),
      out("Tip it onto the plate"),
      food("lime", "Lime beside it", plate),
    ],
  },
  "thai-fish-cakes": {
    real: "Tod man pla",
    finish: "arrange",
    moves: [
      food("salmon-cube", "Salmon in the mortar", { at: "mortar" }),
      basic("spice", "A spoon of red curry", free),
      basic("fishsauce", "Add the fish sauce", free),
      basic("beatenegg", "Add the beaten egg", { hidden: true }),
      food("greenbean", "Add the green beans", free),
      food("chilli", "Add the chilli", free),
      work("pound", "Pound it until it is sticky", {
        body: "fishcakemix",
        from: 0,
        to: 2,
        tool: "eq-pestle",
        sound: "pound",
      }),
      work("rub", "Shape flat little cakes", {
        at: "counter",
        stand: "board",
        sound: "press",
        show: { body: null, heaps: ["fishcake"] },
      }),
      ...fry("Lower them into the hot oil", "Let them puff up…", 3800, "The cakes"),
      out("Tip them onto the plate"),
    ],
  },
  // ───── Korea
  japchae: {
    real: "Japchae",
    finish: "toss",
    moves: [
      basic("water", "Fill the pot with water", { at: "pot", show: { film: "water" } }),
      basic("glassnoodles", "Drop in the glass noodles", {
        hidden: true,
        show: { body: "glassnoodles", stage: 0 },
      }),
      heat("Let them turn clear…", [side("lift", 2800, 0, 1, "See-through! Lift them out")], {
        what: "The noodles",
      }),
      basic("oil", "Pour oil into the wok", { at: "wok", leave: true, show: { film: "oil" } }),
      food("steak-strip", "Add the beef", free),
      food("carrot-sticks", "Add the carrots", free),
      food("mushroom", "Add the mushrooms", free),
      heat("Let the beef brown…", golden("toss", 3800, 1.8, "Brown! Toss the wok"), {
        what: "The beef",
      }),
      food("spinach", "Add the spinach"),
      work("push", "The noodles go in", { bring: true }),
      basic("soy", "Add the soy sauce", free),
      basic("sesameoil", "A few drops of sesame oil", free),
      heat("Let them drink the sauce…", [side("toss", 2800, 1, 2, "Shiny! Toss it together")], {
        what: "The noodles",
      }),
      out("Tip it onto the plate"),
      basic("sesame", "Sesame seeds on top", plate),
    ],
  },
  kimbap: {
    real: "Sogogi gimbap",
    finish: "slice",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("steak-strip", "Add the beef", free),
      food("carrot-sticks", "Add the carrots", free),
      basic("salt", "A pinch of salt", free),
      heat("Let the beef brown…", golden("toss", 3600, 1.8, "Brown! Shake the pan"), {
        what: "The beef",
      }),
      food("spinach", "Spinach in the hot pan, to wilt"),
      basic("seaweed", "Seaweed on the bamboo mat", {
        ...aside("mat"),
        hidden: true,
        show: { body: "nori" },
      }),
      basic("rice", "Spread the rice over it", {
        hidden: true,
        show: { body: "kimbaproll", stage: 0 },
      }),
      basic("sesameoil", "Sesame oil on the rice"),
      food("cucumber-sticks", "A line of cucumber"),
      work("push", "Beef, carrot, spinach beside it", {
        bring: true,
        show: { clear: true, stage: 1 },
      }),
      work("rub", "Roll it up with the mat", { from: 1, to: 2, much: 1.3, sound: "press" }),
      basic("sesame", "Sesame seeds on the roll"),
      out("Lay the roll on the plate"),
    ],
  },
  tteokbokki: {
    real: "Tteokbokki",
    finish: "toss",
    moves: [
      basic("stock", "Pour stock into the pan", { at: "pan", show: { film: "stock" } }),
      basic("chillipaste", "Stir in the chilli paste", { show: { film: "red" } }),
      basic("sugar", "A spoon of sugar"),
      food("cabbage-shredded", "Add the cabbage", free),
      food("carrot-rounds", "Add the carrots", free),
      basic("ricecakes", "Add the rice cakes", {
        hidden: true,
        show: { body: "ricecakes", stage: 0, keep: true },
      }),
      heat(
        "Stir, so that they do not stick…",
        [
          side("toss", 3200, 0, 1.2, "They soften! Stir the pan"),
          side("toss", 3000, 1.2, 2, "Thick and shiny! Stir once more"),
        ],
        { what: "The sauce" },
      ),
      food("springonion", "Spring onion over it"),
      out("Tip it onto the plate"),
    ],
  },
  "korean-fried-chicken": {
    real: "Yangnyeom-tongdak",
    finish: "toss",
    moves: [
      food("chicken-cube", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      basic("batter", "Turn it in the thin batter", {
        hidden: true,
        show: { heaps: ["chicken-cube-crisp"] },
      }),
      work("push", "Lower it into the hot oil", flat("fryer")),
      heat(
        "Fry it once, then once again…",
        [
          side("lift", 3000, 0, 1.1, "Pale gold! Lift, and in again"),
          side("lift", 2400, 1.1, 2, "Now it crackles! Lift it out"),
        ],
        { what: "The chicken" },
      ),
      food("garlic-minced", "Garlic in the wok", {
        at: "wok",
        leave: true,
        show: { film: "oil" },
      }),
      basic("chillipaste", "Add the red chilli paste", { show: { film: "red" } }),
      basic("honey", "A good spoon of honey"),
      heat("Let the glaze bubble…", golden("toss", 2200, 1.4, "Sticky! Shake the wok"), {
        what: "The glaze",
      }),
      work("push", "The chicken goes in", {
        bring: true,
        show: { heaps: ["chicken-cube-glazed"], golden: 2, film: "red" },
      }),
      heat("Coat every piece…", [side("toss", 1600, 2, 2, "Red and shiny! Toss the wok")], {
        what: "The glaze",
      }),
      out("Tip it onto the plate"),
      food("springonion", "Spring onion over it", plate),
      basic("sesame", "Sesame seeds on top", plate),
    ],
  },
  "kimchi-stew": {
    real: "Kimchi jjigae",
    finish: "stir",
    moves: [
      basic("sesameoil", "Sesame oil in the stone bowl", { at: "stone", show: { film: "oil" } }),
      food("cabbage", "Add the cabbage"),
      basic("chillipaste", "A spoon of red chilli paste", { show: { film: "red" } }),
      basic("vinegar", "Sour it with vinegar", free),
      heat("Let the cabbage turn soft…", golden("toss", 3200, 1.4, "Soft and red! Stir it"), {
        what: "The cabbage",
      }),
      food("mushroom", "Add the mushrooms"),
      basic("stock", "Pour in the stock", { show: { film: "red" } }),
      food("tofu", "Lay the tofu on top"),
      heat("Let it bubble in the bowl…", golden("lift", 4200, 1.2, "Bubbling! To the table"), {
        what: "The stew",
      }),
      food("springonion", "Spring onion over it"),
      out("The hot bowl goes to the table"),
    ],
  },
  // ───── Vietnam
  "banh-mi": {
    real: "Bánh mì gà",
    finish: "arrange",
    moves: [
      food("carrot-sticks", "Carrots in the bowl", { at: "counter", stand: "bowl" }),
      basic("vinegar", "Vinegar over them", free),
      basic("sugar", "A spoon of sugar", free),
      work("rub", "Turn them: a quick pickle", { ...SPOON, much: 0.8 }),
      food("chicken-strip", "Chicken over the hot coals", { at: "coals", leave: true }),
      basic("fishsauce", "Brush it with fish sauce"),
      heat(
        "Let it char a little…",
        [
          side("turn", 2800, 0, 1.1, "Charred! Turn it over"),
          side("lift", 2400, 1.1, 2, "Done! Take it off"),
        ],
        { what: "The chicken" },
      ),
      basic("roll", "Open the crisp roll on the plate", {
        on: "plate",
        show: { body: "rollopen" },
      }),
      basic("mayo", "Mayonnaise in the roll", { on: "plate" }),
      out("The chicken and the pickle in it", { bring: true }),
      food("cucumber-sticks", "Cucumber in it", plate),
      food("cilantro", "Coriander on top", plate),
    ],
  },
};
