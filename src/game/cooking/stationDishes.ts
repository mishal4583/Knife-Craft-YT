/**
 * WHAT IS MADE AT THE OTHER STATIONS, move by move (stationLine.ts). Every dish is cooked as its real recipe says (looked up on the web when it was written, 2027-01-01; the
 * sources are in docs/REFERENCE.md "The new stations"). Every food the player has cut is used, in the picture of that cut; everything else is a free basic of the kitchen.
 */
import { MORE_DISHES } from "./stationDishesMore";
import {
  basic,
  dough,
  flame,
  food,
  free,
  heat,
  out,
  overTheCoals,
  plate,
  side,
  SPOON,
  work,
  type Made,
} from "./stationMoves";
import type { StationDish, StationMove } from "./stationLine";

const pizza = (body: "margherita" | "capricciosa"): StationMove[] => [
  work("push", "Slide it into the hot oven", { show: { body, stage: 0 } }),
  heat(
    "It bakes fast in the fire…",
    [
      side("turn", 3000, 0, 1.1, "The fire side is golden! Turn it"),
      side("pull", 2600, 1.1, 2, "Golden all round! Pull it out"),
    ],
    { at: "pizzaoven", what: "The pizza" },
  ),
  out("Slide the pizza onto the plate", { at: "counter", stand: "peel" }),
];
const pizzaDough = (): StationMove[] => [
  dough("peel", "Put the dough on the peel"),
  work("rub", "Stretch the dough into a circle", { from: 0, to: 2, much: 1.3, sound: "press" }),
  food("tomato-diced", "Put the tomatoes on the dough"),
  work("rub", "Crush and spread the tomato", { from: 2, to: 3, ...SPOON, show: { clear: true } }),
];

const FIRST_DISHES: Readonly<Record<string, Made>> = {
  "pizza-margherita": {
    real: "Pizza Margherita",
    finish: "slice",
    moves: [
      ...pizzaDough(),
      food("mozzarella", "Lay the mozzarella on it", free),
      food("basil-chopped", "Scatter the basil over it", free),
      basic("salt", "A pinch of salt", free),
      basic("oil", "A little olive oil", free),
      ...pizza("margherita"),
    ],
  },
  "pizza-capricciosa": {
    real: "Pizza Capricciosa",
    finish: "slice",
    moves: [
      ...pizzaDough(),
      food("mozzarella", "Lay the mozzarella on it", free),
      food("mushroom", "Add the mushrooms", free),
      food("artichoke", "Add the artichokes", free),
      basic("olives", "A few olives", free),
      ...pizza("capricciosa"),
      food("basil-ribbons", "Basil over the hot pizza", plate),
    ],
  },
  "zucchini-frittata": {
    real: "Frittata di zucchine",
    finish: "slice",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("zucchini", "Lay the zucchini in the pan"),
      heat("Let the zucchini turn golden…", [side("toss", 3000, 0, 1.7, "Golden! Shake the pan")], {
        what: "The zucchini",
      }),
      food("tomato-diced", "Add the tomatoes", free),
      food("basil-chopped", "Add the basil", free),
      basic("beatenegg", "Pour the beaten eggs over it", {
        hidden: true,
        show: { body: "frittata", stage: 0 },
      }),
      basic("salt", "A pinch of salt"),
      heat(
        "Let the eggs set…",
        [
          side("flip", 3600, 0, 1.3, "Set underneath! Flip it over"),
          side("lift", 2400, 1.9, 2, "Golden! Take it off the heat"),
        ],
        { what: "The frittata" },
      ),
      out("Slide it onto the plate"),
      basic("parmesan", "Parmesan on top", plate),
    ],
  },
  "flamed-salmon-nigiri": {
    real: "Aburi salmon nigiri",
    finish: "arrange",
    moves: [
      basic("rice", "Put the sushi rice on the board", {
        at: "counter",
        stand: "board",
        hidden: true,
        show: { body: "stonerice", stage: 0 },
      }),
      work("pound", "Press the rice into small bars", {
        from: 0,
        to: 1,
        much: 0.7,
        sound: "press",
      }),
      food("sashimi", "Lay the salmon on the rice", {
        hidden: true,
        show: { body: "nigiri", stage: 0 },
      }),
      basic("soy", "Brush it with soy sauce"),
      flame("Move the flame over the salmon"),
      out("Set the nigiri on the plate"),
      food("cucumber-sticks", "Cucumber beside it", plate),
      food("lemon", "Lemon beside it", plate),
      basic("sesame", "Sesame seeds on top", plate),
    ],
  },
  "chicken-souvlaki": {
    real: "Kotopoulo souvlaki",
    finish: "arrange",
    moves: [
      food("chicken-cube", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      basic("oil", "Oil over the chicken", free),
      basic("oregano", "A good pinch of oregano", free),
      basic("salt", "A pinch of salt", free),
      food("pepper-diced", "Add the peppers", free),
      work("rub", "Thread the chicken and pepper", {
        stand: "board",
        body: "souvlaki",
        to: 0,
        much: 1.2,
        sound: "press",
      }),
      ...overTheCoals("The chicken"),
      food("lemon", "Lemon beside it", plate),
      basic("yogurt", "A spoon of yogurt", plate),
    ],
  },
  "chicken-tikka": {
    real: "Murgh tikka",
    finish: "arrange",
    moves: [
      food("chicken-cube", "Put the chicken in the bowl", { at: "counter", stand: "bowl" }),
      basic("yogurt", "Spoon yogurt over it", free),
      food("ginger-minced", "Add the ginger", free),
      basic("spice", "A spoon of spice", free),
      basic("paprika", "Paprika for the colour", free),
      basic("lemonjuice", "A squeeze of lemon juice", free),
      work("rub", "Rub the marinade into the chicken", { much: 1, sound: "stir" }),
      work("rub", "Thread the skewers", { stand: "board", body: "tikka", to: 0, sound: "press" }),
      ...overTheCoals("The chicken"),
      food("onion-chopped", "Raw onion beside it", plate),
    ],
  },
  anticuchos: {
    real: "Anticuchos de res",
    finish: "arrange",
    moves: [
      food("steak-cube", "Put the beef in the bowl", { at: "counter", stand: "bowl" }),
      food("garlic-minced", "Add the garlic", free),
      basic("vinegar", "A splash of vinegar", free),
      basic("cumin", "A pinch of cumin", free),
      basic("paprika", "A spoon of paprika", free),
      work("rub", "Rub the marinade into the beef", { much: 1, sound: "stir" }),
      work("rub", "Thread the skewers", {
        stand: "board",
        body: "anticuchos",
        to: 0,
        sound: "press",
      }),
      ...overTheCoals("The beef"),
      food("onion-chopped", "Onion beside it", plate),
      food("lime", "Lime beside it", plate),
    ],
  },
  ratatouille: {
    real: "Ratatouille (confit byaldi)",
    finish: "arrange",
    moves: [
      basic("oil", "Oil in the baking dish", { at: "counter", stand: "dish" }),
      food("garlic-minced", "Add the garlic"),
      food("tomato", "Add the tomato slices", free),
      food("zucchini", "Add the zucchini slices", free),
      food("eggplant", "Add the eggplant slices", free),
      work("rub", "Lay the slices in a ring", {
        body: "ratatouille",
        to: 0,
        much: 1.2,
        sound: "press",
      }),
      basic("salt", "A pinch of salt", free),
      basic("thyme", "A little thyme", free),
      work("push", "Put the dish in the oven"),
      heat("Let it bake until soft…", [side("pull", 6200, 0, 2, "Soft and golden! Pull it out")], {
        at: "oven",
        what: "The vegetables",
      }),
      out("Set it on the plate", { at: "counter" }),
      food("basil-ribbons", "Basil on top", plate),
    ],
  },
  "chicken-provencal": {
    real: "Poulet provençal",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("chicken", "Lay the chicken in the pan"),
      basic("salt", "A pinch of salt"),
      heat(
        "Let the chicken brown…",
        [
          side("flip", 3600, 0, 1.2, "Golden underneath! Turn it"),
          side("toss", 2800, 1.2, 2, "Brown all over! Shake the pan"),
        ],
        { what: "The chicken" },
      ),
      food("garlic-minced", "Add the garlic"),
      food("tomato-diced", "Add the tomatoes", { free: true, show: { film: "tomato" } }),
      basic("olives", "Add the olives", free),
      basic("thyme", "A little thyme", free),
      heat(
        "Let it simmer in the sauce…",
        [side("lift", 3800, 0, 1.5, "The sauce is thick! Take it off")],
        {
          what: "The sauce",
        },
      ),
      out("Tip it onto the plate"),
      food("basil-ribbons", "Basil on top", plate),
    ],
  },
  "spinach-omelette": {
    real: "Omelette aux épinards",
    finish: "arrange",
    moves: [
      basic("butter", "Melt butter in the pan", { at: "pan", show: { film: "butter" } }),
      food("spinach-ribbons", "Add the spinach"),
      heat("Let it wilt…", [side("toss", 2200, 0, 1.6, "Wilted! Shake the pan")], {
        what: "The spinach",
      }),
      basic("beatenegg", "Pour in the beaten eggs", {
        hidden: true,
        show: { body: "omelette", stage: 0 },
      }),
      basic("salt", "A pinch of salt"),
      work("rub", "Draw the egg in from the edges", { from: 0, to: 0.5, ...SPOON }),
      heat("Let the eggs set…", [side("flip", 2800, 0.5, 2, "Just set! Fold it in half")], {
        what: "The omelette",
        show: { fold: true },
      }),
      out("Slide it onto the plate"),
      basic("parmesan", "Parmesan on top", plate),
    ],
  },
  "tarte-tatin": {
    real: "Tarte Tatin",
    finish: "arrange",
    moves: [
      basic("butter", "Melt butter in the iron pan", { at: "hotpot", show: { film: "butter" } }),
      basic("sugar", "Sugar over the butter", { show: { film: "caramel" } }),
      heat("Let the sugar melt into caramel…", [side("toss", 3000, 0, 2, "Amber! Swirl the pan")], {
        what: "The caramel",
      }),
      food("apple", "Lay the apples in the caramel", {
        hidden: true,
        show: { body: "apples", stage: 0 },
      }),
      heat("Let the apples turn amber…", [side("toss", 3400, 0, 1.8, "Amber! Shake the pan")], {
        what: "The apples",
      }),
      basic("pastry", "Cover the apples with the pastry", {
        at: "counter",
        stand: "ironpan",
        hidden: true,
        show: { body: "pastrylid", stage: 0 },
      }),
      work("push", "Put it in the oven"),
      heat("Let the pastry turn golden…", [side("pull", 5200, 0, 2, "Golden! Pull it out")], {
        at: "oven",
        stand: "ironpan",
        what: "The pastry",
      }),
      out("Turn it over onto the plate!", {
        at: "counter",
        stand: "ironpan",
        show: { body: "apples", stage: 2 },
      }),
    ],
  },
  shakshuka: {
    real: "Shakshuka",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("onion-chopped", "Add the onion", free),
      food("pepper-diced", "Add the peppers", free),
      heat("Let them soften…", [side("toss", 2800, 0, 1.4, "Soft! Shake the pan")], {
        what: "The onion",
      }),
      food("garlic-minced", "Add the garlic", free),
      basic("cumin", "A pinch of cumin", free),
      basic("paprika", "A pinch of paprika", free),
      food("tomato-diced", "Add the tomatoes", { show: { film: "tomato" } }),
      heat("Let the sauce thicken…", [side("toss", 3400, 0, 1.4, "Thick! Stir the sauce")], {
        what: "The sauce",
      }),
      basic("egg", "Crack two eggs into the sauce", { hidden: true, show: { top: "egg" } }),
      heat("Let the whites set…", [side("lift", 3200, 0, 1.5, "The whites are set! Take it off")], {
        top: true,
        what: "The eggs",
      }),
      out("Slide it onto the plate"),
      food("parsley-ribbons", "Parsley on top", plate),
    ],
  },
  "guacamole-chips": {
    real: "Guacamole con totopos",
    finish: "arrange",
    moves: [
      food("onion-chopped", "Onion in the mortar", { at: "mortar", free: true }),
      food("chilli", "Add the chilli", free),
      basic("salt", "A pinch of salt", free),
      food("avocado-half", "Add the avocado"),
      work("pound", "Pound it with the pestle", {
        body: "guacamole",
        from: 0,
        to: 2,
        tool: "eq-pestle",
        sound: "pound",
      }),
      out("Onto the plate with it"),
      basic("chips", "Tortilla chips round it", plate),
      food("lime", "Lime beside it", plate),
    ],
  },
  "tropical-batido": {
    real: "Batido de piña y mango",
    finish: "arrange",
    moves: [
      food("pineapple", "Pineapple into the jug", {
        at: "blender",
        hidden: true,
        show: { body: "batido", stage: 0, fill: 0.3 },
      }),
      food("mango", "Add the mango", { hidden: true, show: { fill: 0.5 } }),
      basic("milk", "Pour in the milk", { hidden: true, show: { fill: 0.75 } }),
      basic("honey", "A little honey", { hidden: true, show: { fill: 0.8 } }),
      basic("ice", "Add the ice", { hidden: true, show: { fill: 1 } }),
      work("drop", "Put the lid on", { show: { lid: true } }),
      work("hold", "Hold the button till it's smooth", {
        from: 0,
        to: 2,
        sound: "blend",
        show: { lid: false },
      }),
      out("Pour it into the glasses"),
      food("lime", "Lime beside it", plate),
    ],
  },
  "agua-fresca": {
    real: "Agua fresca de sandía",
    finish: "arrange",
    moves: [
      food("watermelon", "Watermelon into the jug", {
        at: "blender",
        hidden: true,
        show: { body: "aguafresca", stage: 0, fill: 0.35 },
      }),
      food("kiwi", "Add the kiwi", { hidden: true, show: { fill: 0.6 } }),
      basic("sugar", "A spoon of sugar", { hidden: true, show: { fill: 0.66 } }),
      basic("ice", "Add the ice", { hidden: true, show: { fill: 1 } }),
      work("drop", "Put the lid on", { show: { lid: true } }),
      work("hold", "Hold the button till it's smooth", {
        from: 0,
        to: 2,
        sound: "blend",
        show: { lid: false },
      }),
      out("Pour it into the glasses"),
      food("lime", "Lime beside the glasses", plate),
    ],
  },
  "corn-quesadilla": {
    real: "Quesadilla de elote",
    finish: "slice",
    moves: [
      basic("oil", "A little oil in the pan", { at: "pan", show: { film: "oil" } }),
      basic("tortilla", "Lay a tortilla in the pan", {
        hidden: true,
        show: { body: "tortilla", stage: 0.6 },
      }),
      food("cheddar", "Cheddar on the tortilla", free),
      food("corn", "Add the corn", free),
      food("pepper-diced", "Add the peppers", free),
      basic("cumin", "A pinch of cumin", free),
      work("rub", "Fold it over and press it down", {
        show: { body: "quesadilla", stage: 0 },
        much: 0.7,
        sound: "press",
      }),
      heat(
        "Let it turn crisp…",
        [
          side("flip", 3000, 0, 1.3, "Golden underneath! Flip it"),
          side("lift", 2600, 1.9, 2, "Crisp and melting! Take it off"),
        ],
        { what: "The quesadilla" },
      ),
      out("Slide it onto the plate"),
    ],
  },
  "fire-roasted-salsa": {
    real: "Salsa molcajeteada",
    finish: "arrange",
    moves: [
      food("tomato-diced", "Tomatoes into the dry pan", { at: "pan", free: true }),
      food("onion-chopped", "Add the onion", free),
      food("garlic-smashed", "Add the garlic", free),
      food("chilli", "Add the chilli", free),
      heat(
        "Let them char in the dry pan…",
        [side("toss", 4200, 0, 2.3, "Charred! Shake the pan")],
        { what: "The vegetables" },
      ),
      basic("salt", "Into the mortar, with salt", { at: "mortar" }),
      work("pound", "Pound it, but leave it chunky", {
        body: "salsa",
        from: 0,
        to: 2,
        tool: "eq-pestle",
        sound: "pound",
      }),
      food("cilantro", "Stir in the coriander"),
      out("Onto the plate with it"),
      basic("chips", "Tortilla chips round it", plate),
      food("lime", "Lime beside it", plate),
    ],
  },
  "egg-fried-rice": {
    real: "Dan chao fan",
    finish: "toss",
    moves: [
      basic("oil", "Pour oil into the wok", { at: "wok", show: { film: "oil" } }),
      basic("beatenegg", "Pour in the beaten eggs", { hidden: true, show: { film: "egg" } }),
      heat("Let the eggs set…", [side("toss", 1800, 0, 1.2, "Scramble them! Toss the wok")], {
        what: "The egg",
        show: { heaps: ["egg-scrambled"], film: "oil" },
      }),
      food("carrot-cubes", "Add the carrots", free),
      food("peapod", "Add the pea pods", free),
      heat(
        "Let them cook a little…",
        [side("toss", 2800, 0, 1.3, "Crisp and bright! Toss the wok")],
        { what: "The carrots" },
      ),
      basic("rice", "Add the cold rice", {
        hidden: true,
        show: { body: "friedrice", stage: 0, keep: true },
      }),
      basic("soy", "Add the soy sauce"),
      heat("Let the rice fry…", [side("toss", 3200, 0, 2, "Golden! Toss the wok")], {
        what: "The rice",
      }),
      basic("sesameoil", "A few drops of sesame oil", free),
      food("springonion", "Spring onion over it", free),
      out("Tip it onto the plate"),
    ],
  },
  "pineapple-fried-rice": {
    real: "Khao pad sapparod",
    finish: "toss",
    moves: [
      basic("oil", "Pour oil into the wok", { at: "wok", show: { film: "oil" } }),
      food("garlic-minced", "Add the garlic", free),
      food("chilli", "Add the chilli", free),
      basic("beatenegg", "Pour in the beaten eggs", { hidden: true, show: { film: "egg" } }),
      heat("Let the eggs set…", [side("toss", 2000, 0, 1.2, "Scramble them! Toss the wok")], {
        what: "The egg",
        show: { heaps: ["garlic-minced", "egg-scrambled"], film: "oil" },
      }),
      basic("rice", "Add the cold rice", {
        hidden: true,
        show: { body: "friedrice", stage: 0, keep: true },
      }),
      basic("spice", "A spoon of curry powder", free),
      basic("fishsauce", "Add the fish sauce", free),
      heat("Let the rice fry…", [side("toss", 3000, 0, 1.4, "Golden! Toss the wok")], {
        what: "The rice",
      }),
      food("pineapple", "Add the pineapple"),
      heat("Let the pineapple warm up…", [side("toss", 2000, 1.4, 2, "Ready! Toss it once more")], {
        what: "The rice",
      }),
      out("Tip it onto the plate"),
      food("basil-chopped", "Basil over it", plate),
    ],
  },
  "steamed-ginger-salmon": {
    real: "Cantonese steamed fish",
    finish: "arrange",
    moves: [
      food("salmon-strip", "Lay the salmon in the steamer", { at: "steamer" }),
      food("ginger", "Ginger on the salmon"),
      work("drop", "Put the lid on", { show: { lid: true } }),
      heat("Let it steam…", [side("lid", 5200, 0, 1.1, "Just done! Lift the lid")], {
        what: "The salmon",
        show: { lid: false },
      }),
      out("Lay the salmon on the plate"),
      food("springonion", "Spring onion on top", plate),
      basic("soy", "A little soy sauce", plate),
      basic("sesameoil", "Hot sesame oil over it", { on: "plate" }),
    ],
  },
  "chicken-parmigiana": {
    real: "Chicken parmigiana",
    finish: "arrange",
    moves: [
      food("chicken", "Put the chicken on the board", { at: "counter", stand: "board" }),
      basic("beatenegg", "Dip it in the beaten egg", { hidden: true }),
      basic("crumbs", "Roll it in the breadcrumbs", { hidden: true, show: { heaps: ["cutlet"] } }),
      basic("oil", "Pour oil into the pan", { at: "pan", leave: true, show: { film: "oil" } }),
      work("push", "Lay the chicken in the hot oil", { bring: true }),
      heat(
        "Let the crumbs turn golden…",
        [
          side("flip", 3000, 0, 1.1, "Golden underneath! Turn it"),
          side("lift", 2600, 1.1, 2, "Golden! Into the baking dish"),
        ],
        { what: "The chicken" },
      ),
      food("tomato-diced", "Tomato over the chicken", { at: "counter", stand: "dish" }),
      food("mozzarella", "Mozzarella on top"),
      basic("parmesan", "Parmesan over it", {
        hidden: true,
        show: { body: "parmigiana", stage: 0 },
      }),
      work("push", "Put the dish in the oven"),
      heat("Let the cheese melt…", [side("pull", 4200, 0, 2, "Bubbling! Pull it out")], {
        at: "oven",
        what: "The cheese",
      }),
      out("Set it on the plate", { at: "counter" }),
      food("basil-ribbons", "Basil on top", plate),
    ],
  },
  "peach-creme-brulee": {
    real: "Crème brûlée",
    finish: "arrange",
    moves: [
      basic("custard", "Pour the custard into the dish", {
        at: "counter",
        hidden: true,
        show: { body: "souffle", stage: 0 },
      }),
      basic("sugar", "Sugar over the cold custard"),
      work("rub", "Spread the sugar in an even layer", {
        much: 0.6,
        show: { body: "brulee", stage: 0 },
      }),
      flame("Melt the sugar with the flame"),
      out("Set it on the plate"),
      food("peach", "Peach beside it", plate),
    ],
  },
  "cheese-souffle": {
    real: "Soufflé au fromage",
    finish: "arrange",
    moves: [
      food("butter", "Melt the butter in the pan", {
        at: "pan",
        hidden: true,
        show: { film: "butter" },
      }),
      basic("milk", "Add the milk and flour", {
        hidden: true,
        name: "Milk & flour",
        show: { film: "sauce" },
      }),
      work("rub", "Stir it until it is smooth", { ...SPOON }),
      food("cheddar", "Melt the cheddar in it", free),
      basic("pepper", "A little pepper", free),
      basic("beatenegg", "Stir in the egg yolks", {
        hidden: true,
        name: "Egg yolks",
        show: { clear: true, film: "cheese" },
      }),
      basic("meringue", "Whipped egg whites on top", { name: "Egg whites" }),
      work("rub", "Fold them in, gently", {
        ...SPOON,
        much: 0.8,
        show: { body: "souffle", stage: 0 },
      }),
      work("push", "Into the hot oven with it", { at: "counter" }),
      heat(
        "Watch it rise, door shut…",
        [side("pull", 6000, 0, 2, "High and golden! Pull it out")],
        {
          at: "oven",
          what: "The soufflé",
        },
      ),
      out("Quick, onto the plate!", { at: "counter" }),
    ],
  },
  "tam-taeng": {
    real: "Tam taeng",
    finish: "toss",
    moves: [
      food("chilli", "Chilli in the mortar", { at: "mortar", free: true }),
      food("greenbean", "Add the green beans", free),
      basic("sugar", "A spoon of palm sugar", free),
      basic("fishsauce", "Add the fish sauce", free),
      food("tomato", "Add the tomato", free),
      food("carrot-sticks", "Add the carrots", free),
      food("cucumber-sticks", "Add the cucumber", free),
      work("pound", "Bruise it, only lightly", {
        body: "tamtaeng",
        from: 0,
        to: 2,
        much: 0.8,
        tool: "eq-pestle",
        sound: "pound",
      }),
      out("Tip it onto the plate"),
      food("lime", "Lime beside it", plate),
    ],
  },
  "mango-sticky-rice": {
    real: "Khao niao mamuang",
    finish: "arrange",
    moves: [
      basic("stickyrice", "Sticky rice in the steamer", {
        at: "steamer",
        hidden: true,
        show: { body: "stonerice", stage: 0 },
      }),
      work("drop", "Put the lid on", { show: { lid: true } }),
      heat("Let the rice steam…", [side("lid", 5000, 0, 0.3, "Soft and shiny! Lift the lid")], {
        what: "The rice",
        show: { lid: false },
      }),
      basic("coconutmilk", "Coconut milk over the hot rice"),
      basic("sugar", "A spoon of sugar"),
      work("rub", "Fold it in, gently", { ...SPOON, much: 0.8, show: { clear: true } }),
      out("Turn the rice out onto the plate"),
      food("mango-slice", "Lay the mango beside it", plate),
      basic("sesame", "Sesame seeds on top", plate),
    ],
  },
  bibimbap: {
    real: "Dolsot bibimbap",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the pan", { at: "pan", show: { film: "oil" } }),
      food("carrot-sticks", "Add the carrots", free),
      food("spinach", "Add the spinach", free),
      heat("Let them soften…", [side("toss", 2600, 0, 1.3, "Soft and bright! Shake the pan")], {
        what: "The vegetables",
      }),
      basic("sesameoil", "Sesame oil in the hot stone bowl", {
        at: "stone",
        leave: true,
        show: { film: "oil" },
      }),
      basic("rice", "Add the rice", { hidden: true, show: { body: "stonerice", stage: 0 } }),
      work("pound", "Press the rice against the stone", {
        from: 0,
        to: 1,
        much: 0.7,
        sound: "press",
      }),
      heat("Listen for the crackle…", [side("toss", 3600, 1, 2, "It crackles! Shake the bowl")], {
        what: "The rice",
      }),
      work("push", "Lay the vegetables on the rice", { bring: true }),
      food("radish-sticks", "Add the radish", free),
      food("springonion", "Add the spring onion", free),
      basic("egg", "Crack an egg in the middle", { hidden: true, show: { top: "egg" } }),
      heat(
        "The hot bowl cooks the egg…",
        [side("lift", 2600, 0, 1.6, "The white is set! Serve it")],
        { top: true, what: "The egg" },
      ),
      out("Onto the plate with it"),
      basic("chilliflakes", "Chilli flakes over it", plate),
    ],
  },
  okonomiyaki: {
    real: "Osaka-style okonomiyaki",
    finish: "arrange",
    moves: [
      basic("batter", "Batter in the bowl", {
        at: "counter",
        stand: "bowl",
        hidden: true,
        show: { film: "sauce" },
      }),
      basic("beatenegg", "Add the eggs", { hidden: true, show: { film: "cheese" } }),
      food("cabbage-shredded", "Add the cabbage", free),
      food("carrot-sticks", "Add the carrots", free),
      work("rub", "Mix it, only a little", { ...SPOON, much: 0.8 }),
      basic("oil", "Pour oil into the pan", { at: "pan", leave: true, show: { film: "oil" } }),
      work("push", "Pour the mix into the pan", {
        bring: true,
        show: { body: "okonomiyaki", stage: 0 },
      }),
      heat(
        "Let it brown underneath…",
        [
          side("flip", 4000, 0, 1.3, "Brown underneath! Flip it over"),
          side("lift", 3000, 1.9, 2, "Golden on both sides! Take it off"),
        ],
        { what: "The okonomiyaki" },
      ),
      out("Slide it onto the plate"),
      basic("oyster", "Brush on the dark sauce", { on: "plate" }),
      basic("mayo", "Draw lines of mayonnaise", plate),
      food("springonion", "Spring onion on top", plate),
    ],
  },
  "salmon-paella": {
    real: "Paella de salmón",
    finish: "arrange",
    moves: [
      basic("oil", "Pour oil into the paella pan", { at: "paella", show: { film: "oil" } }),
      food("onion-chopped", "Add the onion", free),
      food("garlic-minced", "Add the garlic", free),
      food("pepper", "Add the peppers", free),
      food("tomato-diced", "Add the tomatoes", free),
      heat(
        "Let the sofrito cook down…",
        [side("toss", 3200, 0, 1.3, "Soft and sweet! Shake the pan")],
        { what: "The sofrito" },
      ),
      basic("paprika", "A spoon of paprika", free),
      basic("rice", "Scatter the rice over it", {
        free: true,
        hidden: true,
        show: { body: "stonerice", stage: 0, keep: true },
      }),
      basic("stock", "Pour in the hot stock", { show: { film: "stock" } }),
      food("salmon-cube", "Lay the salmon on top", {
        hidden: true,
        show: { body: "paella", stage: 0, film: null },
      }),
      heat("Do not stir! Let it sink in…", [side("lift", 6400, 0, 2, "It crackles! Take it off")], {
        what: "The rice",
      }),
      out("Onto the plate with it"),
      food("lemon", "Lemon beside it", plate),
    ],
  },
  "kiwi-pavlova": {
    real: "Pavlova",
    finish: "arrange",
    moves: [
      basic("meringue", "Spoon the meringue onto the board", { at: "counter", stand: "board" }),
      basic("sugar", "Fold in the sugar"),
      work("rub", "Shape a nest with a hollow", { ...SPOON, body: "pavlova", to: 0 }),
      work("push", "Put it in a low oven"),
      heat("Let it dry until crisp…", [side("pull", 5000, 0, 0.7, "Crisp! Pull it out")], {
        at: "oven",
        what: "The meringue",
      }),
      flame("Brown its peaks with the flame", { at: "counter", stand: "board" }),
      out("Set the nest on the plate"),
      basic("cream", "Fill it with cream", { on: "plate" }),
      food("kiwi", "Kiwi on top", plate),
      food("strawberry", "Strawberries on top", plate),
    ],
  },
};

const DISHES: Readonly<Record<string, Made>> = { ...FIRST_DISHES, ...MORE_DISHES };

const made = new Map<string, StationDish | null>();
/** How this dish is made at the other stations, or null for a dish that is cooked at the stove (cookRecipes.ts). */
export function stationDish(recipeId: string, name = ""): StationDish | null {
  const known = made.get(recipeId);
  if (known !== undefined) return known;
  const d = DISHES[recipeId.replace(/^camp-/, "")];
  const dish = d
    ? {
        id: recipeId,
        name,
        ...(d.real ? { real: d.real } : {}),
        moves: d.moves,
        finish: d.finish ? [d.finish] : [],
        ...(d.carve ? { carve: d.carve } : {}),
      }
    : null;
  made.set(recipeId, dish);
  return dish;
}
/** Baked whole, then sliced on the board: the meat in it and the picture of the whole. */
export const bakedWhole = (recipeId: string): StationDish["carve"] =>
  DISHES[recipeId.replace(/^camp-/, "")]?.carve;
export const isStationDish = (recipeId: string): boolean =>
  recipeId.replace(/^camp-/, "") in DISHES;
export const STATION_DISH_IDS: readonly string[] = Object.keys(DISHES).map((id) => `camp-${id}`);
