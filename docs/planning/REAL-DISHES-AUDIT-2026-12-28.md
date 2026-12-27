# Are these real dishes? (audit of all 222, 2026-12-28)

Developer 2026-12-28: "Is this actually a real dish? check if it is yes then check the realistic ingredients and add that. Check for all the levels in the game including optional guests and implement the cooking properly and add proper ingredients and proper cooking steps."

**The Steak & Carrot Plate is real.** Steak with butter-glazed carrots is a classic plate; in the game's Japanese chapter it is wafu steak (soy and butter) with carrot glacé. At the stove it used only oil and salt. Now: oil, steak, salt, black pepper, carrots, butter, honey, soy sauce.

**Of the 222 dishes, 217 are a real dish or a simple version of one; 5 are the kitchen's own** (marked below), dressed the way their cuisine would. "Real" is generous for the plainest ones: some real recipes have more in them (a bulgur, a pasta, a cotija cheese) than the game sells.

## What was wrong
- Every stir-fry got soy sauce, every pan only oil and salt, every salad only oil. Butter, pepper, sugar, vinegar, herbs, cream, coconut milk, fish and oyster sauce, sesame, cheese did not exist.
- Twelve were cooked the wrong way: fajita vegetables in soy sauce; courgette plates, onions two ways and peppers laid raw; beetroot and greens raw; the spiced cauliflower boiled; kachumber and laccha pyaaz (raw salads) cooked.
- Garlic went in before a whole fillet, where it would burn; in a persillade too. It now goes in near the end.
- Chutney was made with stock: now vinegar and sugar.

## How it works now
- `src/game/cooking/dishPantry.ts` has one line for each dish: its real dish, and the free basics it needs, in order. They are free: no price, pay, stock or knife grade changes.
- At most 8 steps (what fits a small phone), so the longest dishes leave out the least important thing: the pepper stir-fries keep soy sauce but no oyster sauce.
- While a seasoning is still missing the flame is low, so a richer dish is not a harder one (`LOW_RATE`, measured with simulated beginners).

## Checked on the web
Wafu steak, namasu, pad krapow gai, carottes Vichy, duxelles, celeri remoulade, bulgogi, mango chutney, chan chan yaki, pad prik king, chicken do pyaza, tam ponlamai, laccha pyaaz and kachumber, esquites and ciambotta. The others are from general cooking knowledge, not looked up one by one.

Known simplifications: feta stands for cotija, a spice jar for curry pastes, ginger is in our namasu because the level cuts it, celery stands for celeriac.

## All dishes
*Slanted* = a free basic from the pantry; the rest is what the player cuts.

| Dish | The real one | Cooked | Steps at the stove |
|---|---|---|---|
| Sliced Tomato Plate | Tomato carpaccio | cold | tomato, *oil*, *salt*, *black pepper* |
| Fresh Cucumber Plate | Cucumber salad | cold | cucumber, *vinegar*, *oil*, *salt* |
| Carrot Chop Bowl | Honey butter carrots | boil | *water*, *salt*, carrots, *pan butter*, *honey* |
| Garden Tomato & Cucumber Plate | Tomato cucumber salad | cold | tomato, cucumber, *oil*, *vinegar*, *salt* |
| Onion Prep | Golden butter onions | pan | *oil*, onion, *salt*, *sugar*, *pan butter* |
| Diced Tomato Cup | Tomato concassé | cold | tomato, *oil*, *salt* |
| Garden Tomato Cup | Shepherd's salad | cold | tomato, cucumber, *oil*, *vinegar*, *salt* |
| Peeled Potato Bowl | Buttered boiled potatoes | boil | *water*, *salt*, potato, *pan butter*, *black pepper* |
| Potato & Carrot Bowl | Buttered potatoes and carrots | boil | *water*, *salt*, potato, carrots, *pan butter*, *thyme* |
| Smashed Garlic Prep | Garlic paste | cold | garlic, *salt*, *oil* |
| Simple Garden Salad | Garden salad, vinaigrette | cold | tomato, cucumber, carrots, *vinegar*, *mustard*, *oil* |
| Garlic Bread | Garlic bread | toast | toast, garlic, *pan butter*, *salt* |
| Bruschetta Trio | Bruschetta al pomodoro | toast | toast, tomato, garlic, basil, *oil*, *salt* |
| Tomato Basil Toast | Bruschetta al pomodoro | toast | toast, tomato, basil, *oil*, *salt* |
| Mushroom Bruschetta | Bruschetta ai funghi | toast | toast, *oil*, garlic, mushrooms, *salt*, *thyme*, *pan butter* |
| Zucchini Garden Plate | Zucchini trifolate | pan | *oil*, carrots, zucchini, *salt*, *oregano*, *parmesan* |
| Caprese Plate | Insalata caprese | cold | tomato, mozzarella, basil, *oil*, *salt*, *black pepper* |
| Onion Rings Basket | Battered onion rings | fry | *batter*, *oil*, onion, *salt*, *paprika*, tomato |
| Garden Minestrone Base | Minestrone | pot | *oil*, onion, *salt*, carrots, zucchini, tomato, *stock*, *white beans* |
| Bruschetta for the House | Bruschetta caprese | toast | toast, tomato, mozzarella, garlic, basil, *oil*, *salt* |
| Mozzarella & Tomato Skewers | Caprese skewers | cold | tomato, mozzarella, *oil*, *salt*, *oregano* |
| Italian Garden Plate | Ciambotta | pan | *oil*, onion, zucchini, tomato, *salt*, *oregano*, basil, *parmesan* |
| Julienne Carrot Garnish | Carottes râpées | cold | carrots, *vinegar*, *mustard*, *oil* |
| Julienne Pepper Ribbons | Pepper salad | cold | peppers, *vinegar*, *oil*, *salt* |
| Orange Rose Garnish | Moroccan orange plate | cold | orange, *honey*, *mint* |
| Eggplant Antipasto | Melanzane grigliate | grill | eggplant, *salt*, *oregano*, basil, garlic, *vinegar*, *oil* |
| Caprese Skewers Batch | Caprese skewers | cold | tomato, mozzarella, basil, *oil*, *salt*, *black pepper* |
| Julienne Vegetable Medley | Rainbow slaw | cold | carrots, peppers, cucumber, *vinegar*, *sugar*, *oil* |
| Zucchini & Fennel with Lemon | Zucchini carpaccio | cold | zucchini, fennel, lemon, *oil*, *salt*, *parmesan* |
| Onion Two Ways | Caramelised onions and carrots | pan | *oil*, onion, carrots, *salt*, *sugar*, *pan butter* |
| Family Antipasto for Two | Antipasto della casa | toast | toast, tomato, mozzarella, *oil*, *oregano* |
| Baguette Rounds | Crostini | toast | toast, *oil*, *salt*, *oregano* |
| French Onion Base | French onion soup | pot | *pan butter*, onion, celery, *salt*, *thyme*, *stock*, *parmesan* |
| Potato Veloute Base | Potage Parmentier | pot | *pan butter*, onion, *salt*, *black pepper*, potato, *stock*, *cream* |
| Rock Minced Garlic | Pan con tomate topping | cold | tomato, garlic, *oil*, *salt* |
| Chiffonade Herb Garnish | Tomato and basil salad | cold | tomato, basil, *oil*, *salt* |
| Mushroom & Garlic Saute Prep | Champignons à l'ail | pan | *oil*, garlic, mushrooms, *salt*, *black pepper*, *thyme*, *pan butter* |
| Spinach & Fennel Chiffonade Plate | Spinach and fennel salad | cold | spinach, fennel, *vinegar*, *oil*, *parmesan* |
| Asparagus & Carrot Precision Plate | Butter-glazed spring vegetables | pan | *oil*, carrots, asparagus, *salt*, *black pepper*, *pan butter* |
| Celery & Potato Prep | Potato and celery, garlic butter | boil | *water*, *salt*, potato, celery, garlic, *pan butter*, *black pepper* |
| Julienne Vegetable Trio & Potato | Buttered jardinière | boil | *water*, *salt*, potato, carrots, celery, *pan butter*, *thyme* |
| Parsley Chiffonade Garnish | Parsley salad | cold | parsley, *vinegar*, *oil*, *salt* |
| Mushroom Duxelles Prep | Duxelles | pan | *pan butter*, onion, garlic, mushrooms, *salt*, *black pepper*, *thyme* |
| Potato & Onion Gratin Prep | Gratin of potato and onion | oven | potato, onion, *salt*, *black pepper*, *cream*, *parmesan* |
| Herb Butter Vegetable Plate | Vegetables in herb butter | boil | *water*, *salt*, potato, carrots, butter, basil, *black pepper* |
| Celery & Apple Remoulade Prep | Céleri rémoulade | cold | celery, apple, lemon, *mayonnaise*, *mustard*, *salt* |
| Fennel & Celery Julienne | Fennel and celery salad | cold | fennel, celery, *oil*, *salt*, *parmesan* |
| Herb & Garlic Garnish | Persillade | cold | basil, parsley, garlic, *oil*, *salt* |
| Baguette & Cheddar Rounds | Cheddar and apple crostini | toast | toast, cheddar, apple, *honey*, *black pepper* |
| Baguette Crostini Prep | Tomato crostini | toast | toast, tomato, *oil*, *salt*, *oregano* |
| Potato Curry Base | Aloo curry | pot | *oil*, onion, *spice*, *salt*, potato, tomato, *stock* |
| Onion Tomato Masala Base | Bhuna masala | pot | *oil*, onion, garlic, ginger, *spice*, *salt*, tomato, *stock* |
| Cauliflower Chop Bowl | Gobi masala fry | pan | *oil*, cauliflower, *cumin*, *spice*, *salt* |
| Garlic & Ginger Curry Paste | Vindaloo paste | pot | *oil*, garlic, ginger, *spice*, *cumin*, *salt*, *vinegar* |
| Spinach & Pea Pod Bowl | Blanched greens with sesame | boil | *water*, *salt*, pea pods, spinach, *sesame oil*, *soy sauce*, *sesame* |
| Coconut Prep | Fresh coconut | cold | coconut |
| Mango Chutney Base | Mango chutney | pot | *oil*, chilli, *spice*, *sugar*, *salt*, mango, *vinegar* |
| Pumpkin Curry Dice | Kaddu curry | pot | *oil*, onion, *cumin*, *spice*, *salt*, pumpkin, *coconut milk* |
| Aromatic Garlic & Onion Base | Tadka | pan | *oil*, onion, garlic, ginger, *cumin*, *spice*, *salt* |
| Spinach Curry | Saag | pot | *oil*, onion, ginger, *spice*, *salt*, spinach, *stock*, *cream* |
| Cauliflower Curry | Gobi curry | pot | *oil*, onion, ginger, *spice*, *salt*, cauliflower, tomato, *stock* |
| Mango Onion Relish | Mango kachumber | cold | onion, mango, chilli, *lemon juice*, *salt*, *cumin* |
| Potato Tomato Curry | Aloo tamatar | pot | *oil*, ginger, *cumin*, *spice*, *salt*, potato, tomato, *stock* |
| Pea Tomato Curry | Matar curry | pot | *oil*, ginger, *spice*, *salt*, pea pods, tomato, *stock*, *cream* |
| Pumpkin & Coconut Curry | Pumpkin coconut curry | pot | *oil*, ginger, *spice*, *salt*, pumpkin, coconut, *coconut milk* |
| Pumpkin Garlic Curry | Khatta meetha kaddu | pot | *oil*, garlic, *cumin*, *spice*, *sugar*, pumpkin, *stock* |
| Mango Garlic Chutney | Mango chutney | pot | *oil*, garlic, chilli, *spice*, *sugar*, mango, *vinegar* |
| Cucumber & Tomato Mezze | Çoban salatası | cold | cucumber, tomato, onion, parsley, lemon, *oil*, *salt* |
| Eggplant Mezze Plate | Grilled eggplant with tahini | grill | eggplant, *salt*, *cumin*, parsley, garlic, *tahini*, *oil* |
| Lemon Garnish | Lemon with sugar | cold | lemon, *sugar* |
| Avocado Baguette Toast | Avocado toast | toast | toast, avocado, lemon, *oil*, *salt*, *chilli flakes* |
| Pomegranate & Parsley Garnish | *the kitchen's own* | cold | pomegranate, parsley, *oil*, *salt* |
| Herb & Tomato Base | Tabbouleh, without the bulgur | cold | tomato, onion, parsley, garlic, *lemon juice*, *oil*, *salt* |
| Shared Mezze for Two | Shepherd's salad | cold | cucumber, tomato, parsley, *lemon juice*, *oil*, *salt* |
| Pickled Onion Rings | Quick pickled onions | cold | onion, lemon, *vinegar*, *sugar*, *salt* |
| Corn & Tomato Salsa | Corn salsa | cold | corn, tomato, onion, chilli, garlic, *lemon juice*, *salt* |
| Avocado & Lime Plate | Avocado with lime | cold | avocado, lime, *oil*, *salt*, *chilli flakes* |
| Pepper Fajita Julienne | Fajita vegetables | pan | *oil*, onion, peppers, *salt*, *cumin*, *paprika* |
| Pineapple & Mango Fresh Cup | Fruit cup with chilli | cold | pineapple, mango, lime, *sugar*, *chilli flakes* |
| Sweet Potato Hash | Sweet potato hash | pan | *oil*, onion, sweet potato, peppers, *salt*, *cumin*, *paprika* |
| Beetroot & Orange Plate | Beetroot and orange salad | boil | *water*, *salt*, beetroot, orange, *vinegar*, *oil*, *feta* |
| Pineapple Salsa | Pineapple salsa | cold | pineapple, tomato, onion, chilli, coriander, *lemon juice*, *salt* |
| Latin Garden Plate | Mexican corn salad | cold | corn, peppers, avocado, lime, *oil*, *salt*, *paprika* |
| Fresh Tomato Salsa | Pico de gallo | cold | tomato, onion, chilli, coriander, lime, garlic, *salt* |
| Pepper Two Ways | Peperonata | pan | *oil*, onion, peppers, *salt*, *sugar*, *vinegar* |
| Sliced Chicken Plate | Teriyaki chicken | grill | chicken, *salt*, cucumber, *soy sauce*, *honey*, *sesame* |
| Halved & Sliced Chicken | Yakitori with salt and lemon | grill | chicken, *salt*, *black pepper*, lemon, *sesame oil*, *sesame* |
| Halved & Diced Chicken | Yakitori with tare | grill | chicken, *salt*, *soy sauce*, *honey*, *sesame* |
| Chicken Garden Plate | Teriyaki chicken plate | grill | *oil*, chicken, *salt*, carrots, cucumber, *soy sauce*, *honey*, *sesame* |
| Chicken & Cabbage Julienne | Yasai itame with chicken | wok | *oil*, ginger, chicken, cabbage, *black pepper*, *soy sauce*, *sesame oil* |
| Sliced Ribeye Plate | Wafu steak | grill | steak, *salt*, *black pepper*, mushrooms, *pan butter*, *soy sauce* |
| Sliced & Diced Steak | Wafu steak with onion | grill | steak, *salt*, *black pepper*, onion, *pan butter*, *soy sauce* |
| Steak, Mushroom & Cabbage | Teppanyaki steak | grill | *oil*, steak, *salt*, *black pepper*, mushrooms, cabbage, *soy sauce*, *pan butter* |
| Sliced Salmon Plate | Salmon sashimi | cold | salmon, lemon, *soy sauce*, *sesame* |
| Salmon & Avocado Plate | Salmon poke | cold | salmon, avocado, lemon, *soy sauce*, *sesame oil*, *sesame* |
| Salmon, Cucumber & Radish | Salmon sunomono | cold | salmon, cucumber, radish, *vinegar*, *soy sauce*, *sesame* |
| Chicken, Cabbage & Carrot | Teriyaki chicken, cabbage and carrot | grill | *oil*, chicken, *salt*, carrots, cabbage, *soy sauce*, *honey*, *sesame* |
| Salmon, Tofu & Spinach | Salmon and tofu itame | pan | *oil*, salmon, tofu, spinach, *soy sauce*, *sesame oil*, *sesame* |
| Radish & Cucumber Namasu | Namasu | cold | radish, cucumber, ginger, *vinegar*, *sugar*, *salt*, *sesame* |
| Chicken Julienne Bowl | Kinpira with chicken | wok | *oil*, chicken, carrots, *sugar*, *soy sauce*, *sesame oil*, *sesame* |
| Chicken Julienne Cup | Chinjao rosu with chicken | wok | *oil*, chicken, peppers, *sugar*, *soy sauce*, *oyster sauce* |
| Chicken Two Cuts | Yakitori plate | grill | chicken, *salt*, peppers, *soy sauce*, *honey*, *sesame* |
| Chicken & Carrot Plate | Teriyaki chicken stir-fry | wok | *oil*, chicken, carrots, *soy sauce*, *honey*, *sesame* |
| Salmon & Carrot Plate | Salmon teriyaki | pan | *oil*, carrots, salmon, *salt*, *soy sauce*, *honey*, *sesame* |
| Steak & Carrot Plate | Wafu steak with carrot glacé | grill | *oil*, steak, *salt*, *black pepper*, carrots, *pan butter*, *honey*, *soy sauce* |
| Tofu & Broccoli Bowl | Broccoli tofu in oyster sauce | wok | *oil*, broccoli, tofu, *black pepper*, *soy sauce*, *oyster sauce*, *sesame oil* |
| Cabbage & Cauliflower Bowl | Dry-fried cauliflower and cabbage | wok | *oil*, cauliflower, cabbage, *chilli flakes*, *salt*, *soy sauce*, *vinegar* |
| Chicken Pepper Stir-Fry Prep | Chicken and pepper stir-fry | wok | *oil*, garlic, ginger, chicken, carrots, peppers, *soy sauce*, spring onion |
| Steak Pepper Stir-Fry Prep | Pepper steak | wok | *oil*, garlic, ginger, steak, carrots, peppers, *soy sauce*, spring onion |
| Carrot & Pea Pod Wok Plate | Stir-fried snow peas | wok | *oil*, carrots, pea pods, *salt*, *soy sauce*, *sesame oil* |
| Carrot & Pepper Wok Plate | Sweet and sour vegetables | wok | *oil*, carrots, peppers, *sugar*, *soy sauce*, *vinegar* |
| Mushroom & Spinach Bowl | Mushrooms and spinach in butter | pan | *oil*, mushrooms, spinach, *salt*, *black pepper*, *pan butter* |
| Eggplant & Green Onion Wok Bowl | Yuxiang eggplant | wok | *oil*, garlic, eggplant, *sugar*, *soy sauce*, *vinegar*, spring onion |
| Chicken & Broccoli Plate | Chicken and broccoli | wok | *oil*, chicken, broccoli, *black pepper*, *soy sauce*, *oyster sauce*, spring onion |
| Tofu & Cauliflower Bowl | Tofu and cauliflower stir-fry | wok | *oil*, cauliflower, tofu, *black pepper*, *soy sauce*, *sesame oil* |
| Chicken Wok Bowl (Pepper) | Black pepper chicken | wok | *oil*, chicken, peppers, *black pepper*, *soy sauce*, *oyster sauce* |
| Chicken Wok Bowl (Pea Pod) | Chicken with snow peas | wok | *oil*, chicken, pea pods, *black pepper*, *soy sauce*, *oyster sauce* |
| Chicken Wok Bowl (Cabbage) | Chicken and cabbage stir-fry | wok | *oil*, onion, chicken, cabbage, *black pepper*, *soy sauce*, *vinegar* |
| Steak Two Cuts | Steak with spring onion and sesame | grill | steak, *salt*, *black pepper*, spring onion, *soy sauce*, *sesame* |
| Full Wok Plate | Subgum stir-fry | wok | *oil*, chicken, steak, carrots, mushrooms, *soy sauce*, *oyster sauce*, spring onion |
| Thai Basil Garlic Base | Pounded basil and garlic | cold | basil, garlic, *fish sauce*, *chilli flakes*, *oil* |
| Thai Basil Chicken | Pad krapow gai | wok | *oil*, onion, garlic, chilli, chicken, *fish sauce*, *oyster sauce*, basil |
| Salmon & Coconut | Salmon choo chee | pan | *oil*, salmon, coconut, *spice*, *coconut milk*, *fish sauce* |
| Green Bean & Pepper | Pad prik king | wok | *oil*, green beans, peppers, *spice*, *sugar*, *fish sauce* |
| Cucumber & Pea Pod Salad | Ajat cucumber salad | cold | cucumber, pea pods, lime, chilli, coriander, *fish sauce*, *sugar* |
| Mango & Pineapple Fresh Cup | Thai fruit cup | cold | mango, pineapple, lime, *sugar*, *mint* |
| Chicken Two Ways, Thai Style | Thai basil chicken | wok | *oil*, chicken, *sugar*, *fish sauce*, *oyster sauce*, basil |
| Basil Garlic Chicken | Pad krapow gai | wok | *oil*, garlic, chilli, chicken, *fish sauce*, *oyster sauce*, basil |
| Basil Garlic Salmon | Thai basil salmon | pan | *oil*, salmon, garlic, *black pepper*, *fish sauce*, basil |
| Basil Garlic Pineapple | Tam ponlamai | cold | pineapple, basil, garlic, *fish sauce*, *sugar*, *chilli flakes* |
| Salmon & Mango Plate | Salmon with yam mamuang | pan | *oil*, salmon, *salt*, mango, lime, *fish sauce*, *sugar*, *chilli flakes* |
| Steak & Cabbage | Bulgogi | wok | *oil*, steak, cabbage, *sugar*, *black pepper*, *soy sauce*, *sesame oil*, *sesame* |
| Chicken & Spinach | Dak bulgogi with spinach | wok | *oil*, chicken, spinach, *sugar*, *soy sauce*, *sesame oil*, *sesame* |
| Korean Garlic Onion Base | Yangnyeom base | pan | *oil*, onion, garlic, ginger, *sugar*, *soy sauce*, *sesame oil*, spring onion |
| Steak & Carrot Julienne | Bulgogi | wok | *oil*, steak, carrots, *sugar*, *black pepper*, *soy sauce*, *sesame oil*, *sesame* |
| Pear & Radish Side | Mu saengchae with pear | cold | pear, radish, spring onion, *vinegar*, *sugar*, *salt* |
| Steak Plate (Cabbage) | Bulgogi | wok | *oil*, steak, cabbage, *sugar*, *soy sauce*, *sesame oil*, spring onion, *sesame* |
| Steak Bowl (Spinach) | Bulgogi with spinach | wok | *oil*, steak, spinach, *sugar*, *soy sauce*, *sesame oil*, spring onion, *sesame* |
| Chicken, Thin & Fine | Dak bulgogi | wok | *oil*, chicken, *sugar*, *black pepper*, *soy sauce*, *sesame oil*, *sesame* |
| Korean Grand Service Plate | Korean barbecue plate | grill | *oil*, steak, chicken, *salt*, mushrooms, carrots, pear, lemon |
| Artichoke & Fennel Plate | Insalata di carciofi | cold | artichoke, fennel, lemon, *oil*, *salt*, *parmesan* |
| Lettuce & Tomato Salad | Insalata mista | cold | lettuce, tomato, *vinegar*, *oil*, *salt* |
| Chicken & Artichoke | Pollo e carciofi | grill | *oil*, chicken, *salt*, *oregano*, artichoke, garlic, lemon |
| Caprese, Extra Greens | Insalata caprese | cold | mozzarella, tomato, lettuce, basil, *oil*, *salt*, *black pepper* |
| Basil Tomato Plate | Insalata di pomodoro | cold | tomato, basil, *oil*, *salt* |
| Basil Mozzarella Bowl | Mozzarella e basilico | cold | mozzarella, basil, *oil*, *salt*, *black pepper* |
| Chicken, Italian Two Ways | Pollo alla griglia | grill | chicken, *salt*, *oregano*, *oil*, *black pepper* |
| Insalata Tricolore | Insalata tricolore | cold | mozzarella, lettuce, basil, *oil*, *salt*, *black pepper* |
| Mozzarella & Tomato Bowl | Insalata caprese | cold | mozzarella, tomato, basil, *oil*, *salt*, *oregano* |
| Mozzarella & Lettuce Cup | Mozzarella and orange salad | cold | mozzarella, lettuce, orange, *oil*, *salt*, *black pepper* |
| Turnip & Carrot Plate | Navets et carottes glacés | boil | *water*, *salt*, *sugar*, turnip, carrots, *pan butter* |
| Steak & Turnip | Steak aux navets | grill | *oil*, steak, *salt*, *black pepper*, turnip, *thyme*, *pan butter* |
| Salmon & Asparagus | Salmon with asparagus and lemon butter | pan | *oil*, salmon, asparagus, *salt*, *black pepper*, *pan butter*, lemon |
| Peach & Fennel Plate | Peach and fennel salad | cold | peach, fennel, lemon, *oil*, *salt*, *black pepper* |
| Peach & Cheddar Board | Cheese and fruit board | cold | toast, peach, cheddar, *honey* |
| Carrot Turnip Plate | Carottes Vichy with turnips | boil | *water*, *salt*, *sugar*, turnip, carrots, *pan butter*, *thyme* |
| Carrot Asparagus Bowl | Spring vegetables, vinaigrette | boil | *water*, *salt*, carrots, asparagus, *mustard*, *oil* |
| Steak, French Two Ways | Steak aux champignons | grill | steak, *salt*, *black pepper*, *thyme*, mushrooms, *pan butter*, *mustard* |
| Asparagus Persillade Cup | Asperges en persillade | pan | *oil*, asparagus, garlic, *salt*, *black pepper*, *pan butter*, parsley |
| Salmon Persillade | Saumon en persillade | pan | *oil*, salmon, garlic, *salt*, *black pepper*, *pan butter*, parsley |
| Turnip Persillade Bowl | Navets en persillade | pan | *oil*, turnip, garlic, *salt*, *black pepper*, *pan butter*, parsley |
| Onion Rings & Garlic | Onion bhaji | fry | *batter*, *oil*, onion, garlic, *spice*, *salt* |
| Steak Curry Bowl | Beef bhuna | pot | *oil*, onion, ginger, *spice*, *salt*, steak, tomato, *stock* |
| Chicken with Onion Rings | Chicken do pyaza | pot | *oil*, onion, garlic, ginger, *spice*, chicken, *stock*, *yogurt* |
| Eggplant Masala Prep | Baingan masala | pot | *oil*, onion, ginger, chilli, *spice*, *salt*, eggplant, *stock* |
| Onion Rings Bowl (Tomato) | Kachumber | cold | onion, tomato, chilli, *lemon juice*, *cumin*, *salt* |
| Onion Rings Cup (Garlic) | Laccha pyaaz | cold | onion, garlic, *lemon juice*, *paprika*, *salt* |
| Potato, Two Ways | Buttered potatoes, cumin | boil | *water*, *salt*, potato, *pan butter*, *cumin* |
| Tomato Chicken Bowl | Murgh makhani | pot | *oil*, ginger, *spice*, *salt*, chicken, tomato, *cream*, *pan butter* |
| Tomato Steak Cup | Beef in tomato masala | pot | *oil*, steak, *spice*, *cumin*, *salt*, tomato, *stock* |
| Tomato Onion Plate | Kachumber | cold | tomato, onion, *lemon juice*, *cumin*, *salt* |
| Kiwi & Watermelon Fresh Plate | Fruit plate with mint | cold | kiwi, watermelon, *honey*, *mint* |
| Salmon & Lemon | Greek lemon salmon | pan | *oil*, salmon, *salt*, *black pepper*, *oregano*, lemon |
| Chicken & Watermelon | Grilled chicken, watermelon and feta | grill | chicken, *salt*, *oregano*, watermelon, parsley, *feta*, *mint* |
| Beetroot & Pomegranate Plate | Beetroot and feta salad | boil | *water*, *salt*, beetroot, pomegranate, parsley, *vinegar*, *oil*, *feta* |
| Pomegranate & Apple Plate | Fruit plate with honey | cold | pomegranate, apple, lemon, *honey*, *mint* |
| Cucumber Tomato Plate | Greek salad | cold | cucumber, tomato, *oil*, *oregano*, *feta* |
| Cucumber Watermelon Bowl | Watermelon and feta salad | cold | cucumber, watermelon, *oil*, *feta*, *mint* |
| Salmon, Two Ways | Salmon with lemon butter | pan | *oil*, salmon, *salt*, *black pepper*, *pan butter*, lemon |
| Lemon Salmon Plate | Greek lemon salmon | pan | *oil*, salmon, *salt*, *oregano*, lemon |
| Lemon Chicken Bowl | Greek lemon chicken | grill | chicken, *salt*, *oregano*, lemon, *oil* |
| Lemon Cucumber Cup | Cucumber, pomegranate and mint | cold | cucumber, pomegranate, lemon, *yogurt*, *salt*, *mint* |
| Grapes & Strawberry Cup | Macedonia of fruit | cold | grapes, strawberry, *sugar*, *mint* |
| Steak & Corn | Carne asada with elote | grill | steak, *salt*, *cumin*, corn, *pan butter*, *paprika* |
| Chicken, Avocado & Grapes | Pollo asado, avocado and grapes | grill | chicken, *salt*, *cumin*, avocado, grapes, lime, *oil* |
| Sweet Potato & Strawberry Plate | *the kitchen's own* | boil | *water*, *salt*, sweet potato, strawberry, lime, *honey*, *feta* |
| Pepper Onion Plate | Peppers and onions | pan | *oil*, onion, peppers, *salt*, *cumin*, *vinegar* |
| Pepper Corn Bowl | Esquites | pan | *oil*, corn, peppers, *salt*, *paprika*, *pan butter*, *feta* |
| Chicken, Latin Two Ways | Pollo asado | grill | chicken, *salt*, *cumin*, *paprika*, *oil* |
| Avocado Corn Plate | Corn and avocado salad | cold | avocado, corn, lime, *oil*, *salt*, *feta* |
| Avocado Pepper Bowl | Avocado and pepper salad | cold | avocado, peppers, lime, *oil*, *salt*, *chilli flakes* |
| Avocado Grapes Cup | *the kitchen's own* | cold | avocado, grapes, lime, *oil*, *salt*, *black pepper* |
| Salmon & Cabbage | Chan chan yaki | pan | *oil*, salmon, cabbage, *sugar*, *miso*, *pan butter* |
| Steak & Spinach | Beef and spinach stir-fry | wok | *oil*, steak, spinach, *black pepper*, *soy sauce*, *oyster sauce*, spring onion, *sesame* |
| Radish & Pear Fusion Cup | *the kitchen's own* | cold | radish, pear, ginger, *vinegar*, *sugar*, *sesame* |
| Mushroom Salmon Plate | Salmon with mushrooms in soy butter | pan | *oil*, mushrooms, salmon, *black pepper*, *soy sauce*, *pan butter* |
| Mushroom Steak Bowl | Steak and mushrooms in soy butter | grill | steak, *salt*, *black pepper*, mushrooms, *pan butter*, *soy sauce*, *sesame* |
| Salmon, Fusion Two Ways | Salmon with sesame cabbage | pan | *oil*, salmon, cabbage, *salt*, *soy sauce*, *sesame oil*, *sesame* |
| Carrot Salmon Plate | Salmon teriyaki | pan | *oil*, carrots, salmon, *salt*, *soy sauce*, *honey*, *sesame* |
| Carrot Steak Bowl | Sesame steak with carrots | grill | *oil*, steak, *salt*, *black pepper*, carrots, *honey*, *soy sauce*, *sesame* |
| Carrot Cabbage Cup | Asian slaw | cold | carrots, cabbage, *vinegar*, *sugar*, *sesame oil*, *sesame* |
| Chicken & Broccoli, Wok Style | Chicken and broccoli | wok | *oil*, chicken, broccoli, *black pepper*, *soy sauce*, *oyster sauce*, spring onion, *sesame oil* |
| Salmon Basil Garlic | Salmon with basil garlic butter | pan | *oil*, salmon, garlic, *salt*, *black pepper*, *pan butter*, basil |
| Green Bean & Tofu Wok Bowl | Dry-fried green beans with tofu | wok | *oil*, green beans, tofu, *chilli flakes*, *sugar*, *soy sauce*, spring onion |
| Pepper Chicken Plate | Ginger chicken with peppers | wok | *oil*, ginger, chicken, peppers, *sugar*, *soy sauce*, *oyster sauce* |
| Pepper Salmon Bowl | Sweet chilli salmon | pan | *oil*, chilli, salmon, peppers, *salt*, *soy sauce*, *honey* |
| Steak, Wok Two Ways | Black pepper steak | grill | steak, *salt*, *black pepper*, spring onion, *soy sauce*, *sesame oil* |
| Garlic Chicken Plate | Honey garlic chicken | wok | *oil*, garlic, chicken, *black pepper*, *soy sauce*, *honey*, spring onion |
| Garlic Salmon Bowl | Honey garlic salmon | pan | *oil*, garlic, salmon, *black pepper*, *soy sauce*, *honey* |
| Garlic Steak Cup | Garlic butter steak bites | wok | *oil*, garlic, steak, *black pepper*, *soy sauce*, *pan butter* |
| Nine-Kitchen Sampler | *the kitchen's own* | cold | tomato, carrots, onion, orange, basil, garlic, *vinegar*, *oil* |
| Chicken, the Full Kitchen | Grilled chicken with glazed carrots | grill | *oil*, chicken, *salt*, *thyme*, carrots, *pan butter*, *honey* |
| Grand Carrot Plate (Steak) | Steak with glazed carrots | grill | *oil*, steak, *salt*, *black pepper*, carrots, *thyme*, *pan butter*, *honey* |
| Grand Carrot Bowl (Salmon) | Salmon with glazed carrots | pan | *oil*, carrots, salmon, *salt*, *black pepper*, *pan butter*, *honey* |
| Apple & Cheddar Plate | Ploughman's cheese and apple | cold | apple, cheddar, *honey*, *mustard* |
| Onion Rings & Smashed Garlic | Onion rings with fried garlic | fry | *batter*, *oil*, onion, garlic, *salt*, *black pepper* |
| Chicken, The Last Branch | Roast-style grilled chicken | grill | chicken, *salt*, *paprika*, *thyme*, *pan butter* |
| Kiwi & Lemon Plate | Fruit plate with honey | cold | kiwi, pomegranate, lemon, *honey*, *mint* |
| The Last Service, Table One | Steak aux navets, garlic butter | grill | *oil*, steak, *salt*, *black pepper*, turnip, garlic, *thyme*, *pan butter* |
| The Last Service, Table Two | Salmon with asparagus, garlic butter | pan | *oil*, salmon, asparagus, garlic, *salt*, *black pepper*, *pan butter* |
| The Last Service, Table Three | Chicken with basil oil | grill | chicken, *salt*, *black pepper*, basil, *oil*, *parmesan* |
| Ribeye with Parsley Butter | Entrecôte maître d'hôtel | grill | *oil*, steak, *salt*, *black pepper*, garlic, butter, parsley |
