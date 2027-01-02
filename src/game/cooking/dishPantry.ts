/**
 * WHAT THE REAL DISH NEEDS BESIDE WHAT IS CUT (developer 2026-12-28: "is this actually a real dish? ... check the realistic ingredients and add that ... for all the levels
 * including optional guests"; audit docs/planning/REAL-DISHES-AUDIT-2026-12-28.md). For each of the 222 dishes: the real dish it is, and the free kitchen basics a cook would
 * use for it, in the order they are used. They are never bought, never run out and change no price, pay or stock.
 *
 * One line: the real dish ("~" before it: no such dish has a name; it is the kitchen's own plate, made the way its cuisine would), then the basics of each piece of cookware:
 *   "<ware>: before the food | while it cooks | when everything is in", wares apart with ";", and "plate:" for what goes on the finished plate.
 */
import type { BasicId, WareId } from "./cookLine";

export type Pantry = {
  /** The real dish, or null for one of the kitchen's own. */
  real: string | null;
  /** The basics of each piece of cookware: before the food, while it cooks, when everything is in. */
  on: Partial<Record<WareId, readonly [BasicId[], BasicId[], BasicId[]]>>;
  plate: readonly BasicId[];
};

type Line = readonly [real: string, basics: string];
const DISHES: Readonly<Record<string, Line>> = {
  // ───── opening the restaurant, salads and toasts
  "sliced-tomato-plate": ["Tomato carpaccio", "plate: oil salt pepper"],
  "fresh-cucumber-plate": ["Cucumber salad", "plate: vinegar oil salt"],
  "carrot-chop-bowl": ["Honey butter carrots", "pot: water | salt; plate: butter honey"],
  "garden-tomato-cucumber": ["Tomato cucumber salad", "plate: oil vinegar salt"],
  "onion-prep-chain": ["Golden butter onions", "pan: oil | salt sugar | butter"],
  "diced-tomato-cup": ["Tomato concassé", "plate: oil salt"],
  "garden-tomato-cup": ["Shepherd's salad", "plate: oil vinegar salt"],
  "peeled-potato-bowl": ["Buttered boiled potatoes", "pot: water | salt; plate: butter pepper"],
  "halved-potato-bowl": ["Buttered potatoes and carrots", "pot: water | salt; plate: butter thyme"],
  "smashed-garlic-prep": ["Garlic paste", "plate: salt oil"],
  "simple-garden-salad": ["Garden salad, vinaigrette", "plate: vinegar mustard oil"],
  "garlic-bread": ["Garlic bread", "plate: salt"],
  "bruschetta-trio": ["Bruschetta al pomodoro", "plate: oil salt"],
  "tomato-basil-toast": ["Bruschetta al pomodoro", "plate: oil salt"],
  "mushroom-bruschetta": ["Bruschetta ai funghi", "pan: oil | salt thyme | butter"],
  "zucchini-garden-plate": ["Zucchini trifolate", "pan: oil | salt oregano; plate: parmesan"],
  "caprese-plate": ["Insalata caprese", "plate: oil salt pepper"],
  "onion-rings-basket": ["Battered onion rings", "fryer: batter; plate: salt paprika"],
  "garden-minestrone-base": ["Minestrone", "pot: oil | salt | stock beans"],
  "bruschetta-for-the-house": ["Bruschetta caprese", "plate: oil salt"],
  "mozzarella-tomato-skewers": ["Caprese skewers", "plate: oil salt oregano"],
  "italian-garden-plate": ["Ciambotta", "pan: oil | salt oregano; plate: parmesan"],
  "julienne-carrot-garnish": ["Carottes râpées", "plate: vinegar mustard oil"],
  "julienne-pepper-ribbons": ["Pepper salad", "plate: vinegar oil salt"],
  "orange-rose-garnish": ["Moroccan orange plate", "plate: honey mint"],
  "eggplant-antipasto": ["Melanzane grigliate", "grill: | salt oregano |; plate: vinegar oil"],
  "caprese-skewers-batch": ["Caprese skewers", "plate: oil salt pepper"],
  "julienne-vegetable-medley": ["Rainbow slaw", "plate: vinegar sugar oil"],
  "zucchini-fennel-julienne": ["Zucchini carpaccio", "plate: oil salt parmesan"],
  "onion-two-ways": ["Caramelised onions and carrots", "pan: oil | salt sugar | butter"],
  "family-antipasto-for-two": ["Antipasto della casa", "plate: oil oregano"],
  // ───── French cuts
  "baguette-rounds": ["Crostini", "plate: salt oregano"],
  "french-onion-base": ["French onion soup", "pot: butter | salt thyme | stock; plate: parmesan"],
  "potato-veloute-base": ["Potage Parmentier", "pot: butter | salt pepper | stock cream"],
  "rock-minced-garlic-herb": ["Pan con tomate topping", "plate: oil salt"],
  "chiffonade-herb-garnish": ["Tomato and basil salad", "plate: oil salt"],
  "mushroom-garlic-saute-prep": ["Champignons à l'ail", "pan: oil | salt pepper thyme | butter"],
  "spinach-fennel-chiffonade-plate": ["Spinach and fennel salad", "plate: vinegar oil parmesan"],
  "asparagus-carrot-precision-plate": [
    "Butter-glazed spring vegetables",
    "pan: oil | salt pepper | butter",
  ],
  "celery-potato-prep": [
    "Potato and celery, garlic butter",
    "pot: water | salt; plate: butter pepper",
  ],
  "julienne-trio-potato": ["Buttered jardinière", "pot: water | salt; plate: butter thyme"],
  "parsley-chiffonade-garnish": ["Parsley salad", "plate: vinegar oil salt"],
  "mushroom-duxelles-prep": ["Duxelles", "pan: butter | salt pepper thyme"],
  "potato-onion-gratin-prep": [
    "Gratin of potato and onion",
    "oven: | salt pepper | cream parmesan",
  ],
  "herb-butter-vegetable-plate": ["Vegetables in herb butter", "pot: water | salt; plate: pepper"],
  "celery-apple-remoulade-prep": ["Céleri rémoulade", "plate: mayo mustard salt"],
  "fennel-celery-julienne": ["Fennel and celery salad", "plate: oil salt parmesan"],
  "three-herb-garnish": ["Persillade", "plate: oil salt"],
  "baguette-cheddar-rounds": ["Cheddar and apple crostini", "plate: honey pepper"],
  "baguette-crostini-prep": ["Tomato crostini", "plate: salt oregano"],
  // ───── Indian
  "potato-curry-base": ["Aloo curry", "pot: oil | spice salt | stock"],
  "onion-tomato-masala-base": ["Bhuna masala", "pot: oil | spice salt | stock"],
  "cauliflower-chop-bowl": ["Gobi masala fry", "pan: oil | cumin spice salt"],
  "garlic-curry-paste": ["Vindaloo paste", "pot: oil | spice cumin salt | vinegar"],
  "spinach-peapod-bowl": [
    "Blanched greens with sesame",
    "pot: water | salt; plate: sesameoil soy sesame",
  ],
  "coconut-prep": ["Fresh coconut", ""],
  "mango-chutney-base": ["Mango chutney", "pot: oil | spice sugar salt | vinegar"],
  "pumpkin-curry-dice": ["Kaddu curry", "pot: oil | cumin spice salt | coconutmilk"],
  "aromatic-garlic-smash": ["Tadka", "pan: oil | cumin spice salt"],
  "spinach-curry": ["Saag", "pot: oil | spice salt | stock cream"],
  "cauliflower-curry": ["Gobi curry", "pot: oil | spice salt | stock"],
  "mango-onion-relish": ["Mango kachumber", "plate: lemonjuice salt cumin"],
  "potato-tomato-curry": ["Aloo tamatar", "pot: oil | cumin spice salt | stock"],
  "pea-tomato-curry": ["Matar curry", "pot: oil | spice salt | stock cream"],
  "pumpkin-coconut-curry": ["Pumpkin coconut curry", "pot: oil | spice salt | coconutmilk"],
  "pumpkin-garlic-curry": ["Khatta meetha kaddu", "pot: oil | cumin spice sugar | stock"],
  "mango-garlic-chutney": ["Mango chutney", "pot: oil | spice sugar | vinegar"],
  "indian-onion-rings-plate": ["Onion bhaji", "fryer: batter; plate: salt spice"],
  "indian-steak-curry": ["Beef bhuna", "pot: oil | spice salt | stock"],
  "indian-chicken-rings": ["Chicken do pyaza", "pot: oil | spice | stock yogurt"],
  "eggplant-masala-prep": ["Baingan masala", "pot: oil | spice salt | stock"],
  "indian-onion-batch-a": ["Kachumber", "plate: lemonjuice cumin salt"],
  "indian-onion-batch-b": ["Laccha pyaaz", "plate: lemonjuice paprika salt"],
  "indian-potato-branch": ["Buttered potatoes, cumin", "pot: water | salt; plate: butter cumin"],
  "indian-tomato-3way-a": ["Murgh makhani", "pot: oil | spice salt | cream butter"],
  "indian-tomato-3way-b": ["Beef in tomato masala", "pot: oil | spice cumin salt | stock"],
  "indian-tomato-3way-c": ["Kachumber", "plate: lemonjuice cumin salt"],
  // ───── Mediterranean
  "cucumber-tomato-mezze": ["Çoban salatası", "plate: oil salt"],
  "eggplant-plate": ["Grilled eggplant with tahini", "grill: | salt cumin |; plate: tahini oil"],
  "lemon-garnish": ["Lemon with sugar", "plate: sugar"],
  "avocado-baguette-toast": ["Avocado toast", "plate: oil salt chilliflakes"],
  "pomegranate-garnish": ["~Pomegranate and parsley", "plate: oil salt"],
  "tabbouleh-inspired-base": ["Tabbouleh, without the bulgur", "plate: lemonjuice oil salt"],
  "mezze-plate-for-two": ["Shepherd's salad", "plate: lemonjuice oil salt"],
  "pickled-onion-rings": ["Quick pickled onions", "plate: vinegar sugar salt"],
  "med-kiwi-watermelon": ["Fruit plate with mint", "plate: honey mint"],
  "med-salmon-lemon": ["Greek lemon salmon", "pan: oil | salt pepper oregano"],
  "med-chicken-watermelon": [
    "Grilled chicken, watermelon and feta",
    "grill: | salt oregano |; plate: feta mint",
  ],
  "beetroot-plate": ["Beetroot and orange salad", "pot: water | salt; plate: vinegar oil feta"],
  "beetroot-pomegranate-plate": [
    "Beetroot and feta salad",
    "pot: water | salt; plate: vinegar oil feta",
  ],
  "pomegranate-apple-plate": ["Fruit plate with honey", "plate: honey mint"],
  "med-cucumber-batch-a": ["Greek salad", "plate: oil oregano feta"],
  "med-cucumber-batch-b": ["Watermelon and feta salad", "plate: oil feta mint"],
  "med-salmon-branch": ["Salmon with lemon butter", "pan: oil | salt pepper | butter"],
  "med-lemon-3way-a": ["Greek lemon salmon", "pan: oil | salt oregano"],
  "med-lemon-3way-b": ["Greek lemon chicken", "grill: | salt oregano |; plate: oil"],
  "med-lemon-3way-c": ["Cucumber, pomegranate and mint", "plate: yogurt salt mint"],
  // ───── Latin
  "corn-tomato-salsa": ["Corn salsa", "plate: lemonjuice salt"],
  "avocado-plate": ["Avocado with lime", "plate: oil salt chilliflakes"],
  "pepper-fajita-julienne": ["Fajita vegetables", "pan: oil | salt cumin paprika"],
  "pineapple-mango-fresh": ["Fruit cup with chilli", "plate: sugar chilliflakes"],
  "sweetpotato-hash": ["Sweet potato hash", "pan: oil | salt cumin paprika"],
  "pineapple-salsa": ["Pineapple salsa", "plate: lemonjuice salt"],
  "latin-garden-plate": ["Mexican corn salad", "plate: oil salt paprika"],
  "fresh-tomato-salsa": ["Pico de gallo", "plate: salt"],
  "pepper-two-ways": ["Peperonata", "pan: oil | salt sugar | vinegar"],
  "latin-grapes-strawberry": ["Macedonia of fruit", "plate: sugar mint"],
  "latin-steak-corn": ["Carne asada with elote", "grill: | salt cumin |; plate: butter paprika"],
  "latin-chicken-avocado-grapes": [
    "Pollo asado, avocado and grapes",
    "grill: | salt cumin |; plate: oil",
  ],
  "sweet-potato-strawberry-plate": [
    "~Sweet potato and strawberry",
    "pot: water | salt; plate: honey feta",
  ],
  "latin-pepper-batch-a": ["Peppers and onions", "pan: oil | salt cumin | vinegar"],
  "latin-pepper-batch-b": ["Esquites", "pan: oil | salt paprika | butter; plate: feta"],
  "latin-chicken-branch": ["Pollo asado", "grill: | salt cumin paprika |; plate: oil"],
  "latin-avocado-3way-a": ["Corn and avocado salad", "plate: oil salt feta"],
  "latin-avocado-3way-b": ["Avocado and pepper salad", "plate: oil salt chilliflakes"],
  "latin-avocado-3way-c": ["~Avocado and grape salad", "plate: oil salt pepper"],
  // ───── Japanese
  "chicken-slice-intro": ["Teriyaki chicken", "grill: | salt |; plate: soy honey sesame"],
  "chicken-halve-slice": [
    "Yakitori with salt and lemon",
    "grill: | salt pepper |; plate: sesameoil sesame",
  ],
  "chicken-halve-dice": ["Yakitori with tare", "grill: | salt |; plate: soy honey sesame"],
  "chicken-garden-plate": [
    "Teriyaki chicken plate",
    "pan: oil; grill: | salt |; plate: soy honey sesame",
  ],
  "chicken-julienne-cabbage": ["Yasai itame with chicken", "wok: oil | pepper | soy sesameoil"],
  "steak-slice-intro": ["Wafu steak", "grill: | salt pepper |; plate: butter soy"],
  "steak-slice-dice": ["Wafu steak with onion", "grill: | salt pepper |; plate: butter soy"],
  "steak-mushroom-cabbage": [
    "Teppanyaki steak",
    "pan: oil | | soy; grill: | salt pepper |; plate: butter",
  ],
  "salmon-slice-intro": ["Salmon sashimi", "plate: soy sesame"],
  "salmon-avocado-plate": ["Salmon poke", "plate: soy sesameoil sesame"],
  "salmon-cucumber-radish": ["Salmon sunomono", "plate: vinegar soy sesame"],
  "chicken-cabbage-carrot": [
    "Teriyaki chicken, cabbage and carrot",
    "pan: oil; grill: | salt |; plate: soy honey sesame",
  ],
  "salmon-tofu-spinach": ["Salmon and tofu itame", "pan: oil | | soy sesameoil; plate: sesame"],
  "radish-cucumber-namasu": ["Namasu", "plate: vinegar sugar salt sesame"],
  "chicken-julienne-carrot-bowl": [
    "Kinpira with chicken",
    "wok: oil | sugar | soy sesameoil; plate: sesame",
  ],
  "chicken-julienne-pepper-cup": ["Chinjao rosu with chicken", "wok: oil | sugar | soy oyster"],
  "chicken-protein-branch": ["Yakitori plate", "grill: | salt |; plate: soy honey sesame"],
  "chicken-carrot-plate": ["Teriyaki chicken stir-fry", "wok: oil | | soy honey; plate: sesame"],
  "salmon-carrot-plate": ["Salmon teriyaki", "pan: oil | salt | soy honey; plate: sesame"],
  "steak-carrot-plate": [
    "Wafu steak with carrot glacé",
    "pan: oil | | butter honey; grill: | salt pepper |; plate: soy",
  ],
  // ───── Chinese
  "tofu-broccoli-bowl": [
    "Broccoli tofu in oyster sauce",
    "wok: oil | pepper | soy oyster; plate: sesameoil",
  ],
  "cabbage-cauliflower-bowl": [
    "Dry-fried cauliflower and cabbage",
    "wok: oil | chilliflakes salt | soy vinegar",
  ],
  "chicken-pepper-stirfry": ["Chicken and pepper stir-fry", "wok: oil | | soy"],
  "steak-pepper-stirfry": ["Pepper steak", "wok: oil | | soy"],
  "carrot-peapod-batch": ["Stir-fried snow peas", "wok: oil | salt | soy sesameoil"],
  "carrot-pepper-batch": ["Sweet and sour vegetables", "wok: oil | sugar | soy vinegar"],
  "mushroom-spinach-bowl": ["Mushrooms and spinach in butter", "pan: oil | salt pepper | butter"],
  "eggplant-green-onion-wok-bowl": ["Yuxiang eggplant", "wok: oil | sugar | soy vinegar"],
  "chicken-broccoli-plate": ["Chicken and broccoli", "wok: oil | pepper | soy oyster"],
  "tofu-cauliflower-bowl": ["Tofu and cauliflower stir-fry", "wok: oil | pepper | soy sesameoil"],
  "chicken-dice-batch-a": ["Black pepper chicken", "wok: oil | pepper | soy oyster"],
  "chicken-dice-batch-b": ["Chicken with snow peas", "wok: oil | pepper | soy oyster"],
  "chicken-dice-batch-c": ["Chicken and cabbage stir-fry", "wok: oil | pepper | soy vinegar"],
  "steak-protein-branch": [
    "Steak with spring onion and sesame",
    "grill: | salt pepper |; plate: soy sesame",
  ],
  "full-wok-plate": ["Subgum stir-fry", "wok: oil | | soy oyster"],
  // ───── Thai
  "thai-basil-garlic-base": ["Pounded basil and garlic", "plate: fishsauce chilliflakes oil"],
  "thai-chicken-basil": ["Pad krapow gai", "wok: oil | | fishsauce oyster"],
  "thai-salmon-coconut": ["Salmon choo chee", "pan: oil | spice | coconutmilk fishsauce"],
  "thai-greenbean-pepper": ["Pad prik king", "wok: oil | spice sugar | fishsauce"],
  "thai-cucumber-peapod": ["Ajat cucumber salad", "plate: fishsauce sugar"],
  "thai-mango-pineapple": ["Thai fruit cup", "plate: sugar mint"],
  "thai-chicken-branch": ["Thai basil chicken", "wok: oil | sugar | fishsauce oyster"],
  "thai-aromatic-batch-a": ["Pad krapow gai", "wok: oil | | fishsauce oyster"],
  "thai-aromatic-batch-b": ["Thai basil salmon", "pan: oil | pepper | fishsauce"],
  "thai-aromatic-batch-c": ["Tam ponlamai", "plate: fishsauce sugar chilliflakes"],
  "thai-salmon-mango": [
    "Salmon with yam mamuang",
    "pan: oil | salt; plate: fishsauce sugar chilliflakes",
  ],
  // ───── Korean
  "korean-steak-cabbage": ["Bulgogi", "wok: oil | sugar pepper | soy sesameoil; plate: sesame"],
  "korean-chicken-spinach": [
    "Dak bulgogi with spinach",
    "wok: oil | sugar | soy sesameoil; plate: sesame",
  ],
  "korean-garlic-onion-base": ["Yangnyeom base", "pan: oil | sugar | soy sesameoil"],
  "korean-steak-julienne-carrot": [
    "Bulgogi",
    "wok: oil | sugar pepper | soy sesameoil; plate: sesame",
  ],
  "pear-radish-side": ["Mu saengchae with pear", "plate: vinegar sugar salt"],
  "korean-steak-batch-a": ["Bulgogi", "wok: oil | sugar | soy sesameoil; plate: sesame"],
  "korean-steak-batch-b": [
    "Bulgogi with spinach",
    "wok: oil | sugar | soy sesameoil; plate: sesame",
  ],
  "korean-chicken-branch": [
    "Dak bulgogi",
    "wok: oil | sugar pepper | soy sesameoil; plate: sesame",
  ],
  "korean-grand-service-plate": ["Korean barbecue plate", "pan: oil; grill: | salt |"],
  // ───── Italian
  "italian-artichoke-fennel": ["Insalata di carciofi", "plate: oil salt parmesan"],
  "italian-lettuce-tomato": ["Insalata mista", "plate: vinegar oil salt"],
  "italian-chicken-artichoke": ["Pollo e carciofi", "pan: oil; grill: | salt oregano |"],
  "italian-caprese-lettuce": ["Insalata caprese", "plate: oil salt pepper"],
  "italian-basil-batch-a": ["Insalata di pomodoro", "plate: oil salt"],
  "italian-basil-batch-b": ["Mozzarella e basilico", "plate: oil salt pepper"],
  "italian-chicken-branch": ["Pollo alla griglia", "grill: | salt oregano |; plate: oil pepper"],
  "italian-mozzarella-3way-a": ["Insalata tricolore", "plate: oil salt pepper"],
  "italian-mozzarella-3way-b": ["Insalata caprese", "plate: oil salt oregano"],
  "italian-mozzarella-3way-c": ["Mozzarella and orange salad", "plate: oil salt pepper"],
  // ───── French
  "french-turnip-carrot": ["Navets et carottes glacés", "pot: water | salt sugar; plate: butter"],
  "french-steak-turnip": ["Steak aux navets", "pan: oil | thyme | butter; grill: | salt pepper |"],
  "french-salmon-asparagus": [
    "Salmon with asparagus and lemon butter",
    "pan: oil | salt pepper | butter",
  ],
  "french-peach-garnish": ["Peach and fennel salad", "plate: oil salt pepper"],
  "peach-cheddar-board": ["Cheese and fruit board", "plate: honey"],
  "french-carrot-batch-a": [
    "Carottes Vichy with turnips",
    "pot: water | salt sugar; plate: butter thyme",
  ],
  "french-carrot-batch-b": [
    "Spring vegetables, vinaigrette",
    "pot: water | salt; plate: mustard oil",
  ],
  "french-steak-branch": [
    "Steak aux champignons",
    "grill: | salt pepper thyme |; plate: butter mustard",
  ],
  "asparagus-persillade-cup": ["Asperges en persillade", "pan: oil | salt pepper | butter"],
  "salmon-persillade": ["Saumon en persillade", "pan: oil | salt pepper | butter"],
  "turnip-persillade-bowl": ["Navets en persillade", "pan: oil | salt pepper | butter"],
  // ───── Fusion
  "fusion-salmon-cabbage": ["Chan chan yaki", "pan: oil | sugar | miso butter"],
  "fusion-steak-spinach": [
    "Beef and spinach stir-fry",
    "wok: oil | pepper | soy oyster; plate: sesame",
  ],
  "radish-pear-fusion-cup": ["~Radish and pear slaw", "plate: vinegar sugar sesame"],
  "fusion-mushroom-batch-a": [
    "Salmon with mushrooms in soy butter",
    "pan: oil | pepper | soy butter",
  ],
  "fusion-mushroom-batch-b": [
    "Steak and mushrooms in soy butter",
    "grill: | salt pepper |; plate: butter soy sesame",
  ],
  "fusion-salmon-branch": [
    "Salmon with sesame cabbage",
    "pan: oil | salt | soy sesameoil; plate: sesame",
  ],
  "fusion-carrot-3way-a": ["Salmon teriyaki", "pan: oil | salt | soy honey; plate: sesame"],
  "fusion-carrot-3way-b": [
    "Sesame steak with carrots",
    "pan: oil | | honey; grill: | salt pepper |; plate: soy sesame",
  ],
  "fusion-carrot-3way-c": ["Asian slaw", "plate: vinegar sugar sesameoil sesame"],
  "fusion2-chicken-broccoli": [
    "Chicken and broccoli",
    "wok: oil | pepper | soy oyster; plate: sesameoil",
  ],
  "fusion2-salmon-basil": ["Salmon with basil garlic butter", "pan: oil | salt pepper | butter"],
  "green-bean-tofu-wok-bowl": [
    "Dry-fried green beans with tofu",
    "wok: oil | chilliflakes sugar | soy",
  ],
  "fusion2-pepper-batch-a": ["Ginger chicken with peppers", "wok: oil | sugar | soy oyster"],
  "fusion2-pepper-batch-b": ["Sweet chilli salmon", "pan: oil | salt | soy honey"],
  "fusion2-steak-branch": ["Black pepper steak", "grill: | salt pepper |; plate: soy sesameoil"],
  "fusion2-garlic-3way-a": ["Honey garlic chicken", "wok: oil | pepper | soy honey"],
  "fusion2-garlic-3way-b": ["Honey garlic salmon", "pan: oil | pepper | soy honey"],
  "fusion2-garlic-3way-c": ["Garlic butter steak bites", "wok: oil | pepper | soy butter"],
  // ───── the finale
  "finale-nine-cuisine-sampler": ["~Chopped salad of the house", "plate: vinegar oil"],
  "finale-chicken-grand": [
    "Grilled chicken with glazed carrots",
    "pan: oil | | butter honey; grill: | salt thyme |",
  ],
  "finale-steak-salmon-batch-a": [
    "Steak with glazed carrots",
    "pan: oil | thyme | butter honey; grill: | salt pepper |",
  ],
  "finale-steak-salmon-batch-b": [
    "Salmon with glazed carrots",
    "pan: oil | salt pepper | butter honey",
  ],
  "finale-apple-cheddar": ["Ploughman's cheese and apple", "plate: honey mustard"],
  "finale-onion-rings-smash": [
    "Onion rings with fried garlic",
    "fryer: batter; plate: salt pepper",
  ],
  "finale-chicken-branch-grand": [
    "Roast-style grilled chicken",
    "grill: | salt paprika thyme |; plate: butter",
  ],
  "finale-kiwi-lemon-plate": ["Fruit plate with honey", "plate: honey mint"],
  "finale-garlic-grand-a": [
    "Steak aux navets, garlic butter",
    "pan: oil | thyme | butter; grill: | salt pepper |",
  ],
  "finale-garlic-grand-b": [
    "Salmon with asparagus, garlic butter",
    "pan: oil | salt pepper | butter",
  ],
  "finale-garlic-grand-c": [
    "Chicken with basil oil",
    "grill: | salt pepper |; plate: oil parmesan",
  ],
  "ribeye-herb-butter": ["Entrecôte maître d'hôtel", "pan: oil; grill: | salt pepper |"],
  // ───── the real dishes of 2027-01-01 that are made at the stove, in the fryer or on the cold board (the others: stationDishes.ts)
  "greek-salad": ["Horiatiki", "plate: oil vinegar oregano olives feta"],
  "kachumber-salad": ["Kachumber", "plate: lemonjuice cumin salt mint"],
  "insalata-tricolore": ["Insalata tricolore", "plate: oil salt pepper"],
  "salmon-florentine": [
    "Saumon à la florentine",
    "pan: butter | salt pepper | cream; plate: lemonjuice",
  ],
  "steak-frites": ["Steak frites", "grill: | salt pepper |; fryer: ; plate: butter"],
  "fried-zucchini-sticks": ["Zucchine fritte", "fryer: batter; plate: salt pepper"],
  "salmon-fish-chips": ["Fish and chips", "fryer: batter; plate: salt mayo"],
  "onion-bhaji": ["Kanda bhaji", "fryer: batter; plate: salt spice yogurt mint"],
  "zucchini-tzatziki": [
    "Kolokithakia tiganita with tzatziki",
    "fryer: batter; plate: salt yogurt mint",
  ],
  churros: ["Churros con chocolate", "plate: sugar chocolate"],
  "sweet-potato-fries": ["Sweet potato fries", "plate: salt paprika mayo"],
  "apple-bunuelos": ["Buñuelos de manzana", "fryer: batter; plate: sugar honey"],
  "vegetable-tempura": ["Yasai tempura", "fryer: batter; plate: salt soy"],
  "carne-asada-tacos": ["Tacos de carne asada", "grill: | salt cumin |"],
  "chicken-tacos": ["Tacos de pollo con salsa de piña", "grill: | salt paprika |"],
  "chicken-burrito-bowl": ["Burrito bowl", "grill: | salt cumin |; plate: rice beans"],
  // (the six long pots of the second plan)
  "pot-au-feu": ["Pot-au-feu", "pot: oil | salt thyme | stock; plate: mustard"],
  "chili-con-carne": ["Chili con carne", "pot: oil | cumin | beans"],
  "tom-kha-gai": ["Tom kha gai", "pot: stock | fishsauce | coconutmilk"],
  massaman: ["Kaeng massaman", "pot: oil | spice fishsauce | coconutmilk peanut"],
  "thai-green-curry": ["Kaeng khiao wan gai", "pot: oil | greencurry | coconutmilk"],
  "japanese-beef-curry": ["Kare raisu", "pot: oil | | stock curryblock; plate: rice"],
};

const WARES: ReadonlySet<string> = new Set(["grill", "pan", "wok", "pot", "oven", "fryer"]);
const words = (s: string | undefined) => (s ?? "").trim().split(/\s+/).filter(Boolean) as BasicId[];

/** Every dish with a line of its own (camp-…). */
export const PANTRY_IDS: readonly string[] = Object.keys(DISHES).map((id) => `camp-${id}`);

export function pantryOf(recipeId: string): Pantry {
  const [real, basics] = DISHES[recipeId.replace(/^camp-/, "")] ?? ["~", ""];
  const on: Pantry["on"] = {};
  let plate: readonly BasicId[] = [];
  for (const part of basics.split(";").filter((p) => p.trim())) {
    const [where, list] = part.split(":").map((x) => x.trim()) as [string, string];
    if (where === "plate") plate = words(list);
    else if (WARES.has(where)) {
      const [first, season, last] = list.split("|");
      on[where as WareId] = [words(first), words(season), words(last)];
    } else throw new Error(`${recipeId}: no such cookware: ${where}`);
  }
  return { real: real.startsWith("~") ? null : real, on, plate };
}
