# Cartoon-look audit and fix plan (2026-12-23)

Why: playtesters said the whole game must be **more cartoonish**, with **less text and more pictures**, **better, more cartoonish fonts** and **beige shades instead of pure white**. They pointed at the "Served" card (Garden Tomato & Cucumber Plate, "Hire Server").

This file is the REPORT (issues first). No game code was changed. The fix plan is at the end.

## 0. How this was audited, and what was NOT seen

- A script walked the real game in headless Chrome at **390 x 844 (a phone, portrait)** and took ~130 screenshots of ~60 screens, cards and sheets. Scroll pages were captured in parts. The pictures are in `D:\Cache\Temp\scratch\audit\shots\` (scratch, not in the repo; the script is `tour*.mjs` beside it).
- Pixels were measured on the screenshots (card colours, grey and white share), and every screen file was measured in code (painted pictures vs emoji characters, tiny uppercase labels, Caveat lines, long text).
- **Seen live:** name card, first cut flow (order card, cutting, knife report, order ready, served, hire Server, hire Cashier, level complete, Paige's cards), Kitchen home, Restaurant map, Market (all 9 tabs), Inventory, Fridge, Staff, Business (Overview, Equipment, Upgrades, Staff, Menu, Cleanliness), Restaurant Progress / Achievements, Kitchen Upgrades, Settings, Paige's Notebook, Mini-games sheet, Collection, Recipe Book, Today's Board, Today's Special, Prep Rush card, Daily Maintenance, "Finish the delivery first", Pre-Service Check, Second Floor, Festival list / intro / round / result, the 8 mini-games (poster, how-to, tour, board), mini-game result cards.
- **Judged from code and older screenshots only (not opened live this time):** Health Inspector card, Closing Time, Delivery Routine, Cleaning game / Wash-up sink / Sink wash, Dare popup and Dare-won card, Skill Badges tab and Wall of Fame, Suppliers / Finance / History / Inspections tabs, Endless Restaurant, Leaderboard and City Ranking detail, Reputation news, story intro / finale / milestone banners, loading screen, Sauce Shelf, the error fallback page (seen once by accident), the daily-gift sheet.
- **Not re-audited:** landscape / tablet layouts (the game has its own wide layouts and art; they need the same pass after the phone version).
- Not seen: any real phone (colours look different on a bright phone screen: see G2).

## 1. The root causes (they explain most of the per-screen issues)

**G1. The fonts are refined, not cartoon.** Titles are Fraunces (an elegant serif, "wedding invitation"), UI text Nunito (clean, corporate), sub-lines Caveat (thin handwriting). Use count in the code: Nunito 979, Fraunces 264, Caveat 235. Cartoon games use ONE heavy, rounded, bouncy display face for titles, buttons and numbers, usually with a dark outline and a drop shadow. Only the tour labels ("Tap to Continue") and the cut words ("CHOP CHOP!") look that way today.

**G2. The cards read as white.** The card fill is a very light cream: Knife Report `#fefbf4` (98 % light), Achievements rows `#fdf8eb`, Prep Rush `#fdf6e7`, Next Customer `#fff7e2`. On a bright phone that is white. The benchmark result card is `#f7e1ae` (83 %), which reads as warm parchment. Where a cream card sits on a dark overlay with transparency, it turns **muddy grey-brown** (the served card measures `#a99888`, 16 % saturation; the Market strip `#e3e3d4`, 21 %): this is the "dirty" look in the testers' screenshot.

**G3. Two games in one.** The benchmark cartoon look exists already: Mini-games sheet and posters, mini-game result cards ("The lot is clear!", "Stage 1 won!"), Settings, Paige's Notebook, Collection header, Festival, Market tab tiles. Next to it, most of the rest is a flat "app" look: Kitchen cards, Served / Order Ready / Knife Report, Business, Achievements, Inventory, Daily Maintenance, Pre-Service Check, Recipe Book. The player feels the jump.

**G4. Too much text.** The project's own rule (CLAUDE.md section 10: "a few words, icons and numbers; longer text behind an info button") is broken in many places: 172 tiny UPPERCASE tracked labels (9-11 px), a Caveat sentence under almost every heading, explanation paragraphs inside cards. Worst: Pre-Service Check, Daily Maintenance, Restaurant Progress, Business Overview, Closing Time.

**G5. Buttons are flat.** The main action is a desaturated olive-sage rectangle ("Hire Server", "Collect $200", "Open for service", "Keep going"), the secondary ones are near-white pills with thin borders, and the brown "wood" buttons ("Continue", "Got it", "Prepare Order") carry thin text. The benchmark button (glossy green, gold rim, thick outline, bottom shadow) is used in the mini-games and Welcome-back only.

**G6. Painted icons are used as tiny text bullets.** CORRECTION (2026-12-23, found while writing the fix plan): the game already swaps every emoji character for a painted icon (`EmojiIcon`, `lib/emojiIcons.ts`, 254 files in `public/icons`; the 2026-12-20 asset audit counted 284 of 319 emoji painted). So the screens do NOT show system emoji; the per-file "emoji" counts in this report are source characters (Pre-Service Check 113, Restaurant Progress 102, Business Dashboard 79, Second Floor view 54, Kitchen 52 ...) that render as painted icons. The real issue is the SIZE and ROLE: they are drawn at 1.1 em (about 14-18 px), as bullets in front of a sentence, at the same weight as the text, in a mixed set (some line icons with a coloured rim, some paintings, some plain dots). A cartoon UI uses few, BIG pictures (48-96 px) that carry the meaning, and the words shrink to a label.

**G7. Sub-screens have no scenery.** Achievements, Business, Inventory, Daily Maintenance, Recipe Book, Today's Board are a flat beige gradient with list rows. The cartoon screens each have a painted header or backdrop.

**G8. Small, low-contrast secondary text.** Caveat lines at 11-13 px brown on beige ("ready · about +$2,789.00", "prepared already · replay pays nothing", "Not found yet") are hard to read and look thin; labels like "EXCEPTIONAL!" are tiny pills.

**G9. Numbers and money are plain.** Money is set in the same serif as the prose. Cartoon games set money and scores in the big outlined display face with a coin icon.

**G10. The error page is unstyled** ("The game hit a snag": white page, system font, brown rectangle button).

## 2. Screen-by-screen report

Priority: **P1** = seen by every player in the first minutes or every day; **P2** = seen often; **P3** = occasional.

### 2.1 First run and the service flow

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Name card ("Name your restaurant") | cream card, small plate icon, 12 beige chips, brown button, tiny "Keep ..." link | tiny icon hero; chips are thin text on beige with no picture; button plain; looks like a form (G1, G5, G6) | P1 |
| Opening challenge banner ("Golden Ladle opens today") | cream paper on the map, Caveat quote | paragraph of text; no rival face; bold orange line only (G4) | P1 |
| Order arrival card ("Noah's Order", Start Cooking) | cream plaque with leaf ribbon, orange button | closest to good; dish title in a thin serif, quote in tiny Caveat, no dish picture large; text small | P1 |
| Cutting screen HUD (order ticket top-left, pause, Start) | paper ticket with tiny text, round pause | ticket text 10-11 px, truncated ("Garden Tomato & Cucu..."); cast / words are good (keep) | P1 |
| Knife Report card | white-cream card, tiny label, "Masterful" serif, 3 grey stat rows with bars, small wooden chart box, 2 brown buttons | the key reward moment looks like a report sheet: no stars, no ribbon, no confetti art, numbers tiny; compare the result card (G2, G3, G4, G5) | P1 |
| Order Ready card | white-cream, tracked label "ORDER READY · GRANDMA'S SIGNATURE", paragraph box "THE RECIPE BOOK REMEMBERS", green + 2 cream buttons | text-heavy, three stacked label styles; the dish picture is small; only one button has weight (G4, G5) | P1 |
| **Served card (testers' screenshot)** | dark-translucent sheet with cream tint (grey-beige), tracked label, big serif title, Caveat quote, plate picture, lines "+$110.00", "TIP", "BILL", "ON THE TABLE", chip, "SETTLEMENT BREAKDOWN", Caveat line, brown button | muddy grey; money lines are text rows with 10-12 px icons; the plate is the only picture; nothing celebrates (no stars, coins fly, reaction face); the hand/ rows text-only (G2, G4, G9) | P1 |
| Hire Server / Hire Cashier ask card | cream bubble, round portrait, bold serif sentence, Caveat sentence, flat olive button | the olive button is the dullest in the game on the most important decision; sentence is long; portrait small (G5, G4) | P1 |
| Service floor (guests walking, "Noah heads out") | painted map, small reaction icon, dark bottom strip with Caveat text | good picture; the bottom strip and "Special Dish" dark pill are tiny glass UI; "Tap or swipe the cash to collect it" is a tiny Caveat line on a busy map | P1 |
| Cash on the table ($127.00 chip) | small white pill | tiny; should be a big coin stack with a pulsing hand | P2 |
| Level complete / title / badges cards ("New title: Lightning Chef!", "2 new badges!") | cream cards with ribbons and small art | art is fine but small; text lines under; same cream; "CONGRATULATIONS" tiny | P1 |
| Paige guide bubble (all guide steps) | cream bubble, green name tab, olive button | the character is good; the bubble + olive "Keep going ›" are flat | P1 |
| Guide hand pointer | cartoon hand | good, keep | - |

### 2.2 Kitchen home (hub)

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Background (copper pots, stove) | painted, semi-realistic, dark | beautiful but realistic and dark: cards over it need to pop more (G3) | P2 |
| City Ranking card | dark glass walnut, "#33 of 50", progress bar, "+118", rival chip, truncated quote, gold "$2,700.00 to collect" | 10-11 px text, truncated quote, low-contrast chips; looks like a dashboard | P1 |
| Daily Gift card | translucent glass, tiny "Taken today", 7 tiny day circles | the 7-day streak could be a big chest row; tiny and dim when taken | P2 |
| Right shortcut column (Daily check, Inventory, Business, Mini-games, Cleaning, Settings) | round cream buttons with small icons, red badges | icons small, unlabelled until second tap; OK shape, needs bolder icons, outline, bounce | P2 |
| Paige avatar chip | round portrait | fine | - |
| Kitchen-stage pill ("Established Kitchen $12,000 Needed now") | glass pill, tiny text | tiny; the next-kitchen picture exists and is not used here | P2 |
| Day banner ("Day 1 · Mon · Opening: Breakfast first (3 services)") | cream pill with emoji | text sentence in a pill (G4) | P2 |
| Next Customer card | cream card, tracked label, huge serif dish name, Caveat "ready · about +$2,789.00", olive "Open for service", brown "View Details" | the dish picture is a tiny garlic icon; the primary button is the flat olive; reward is a thin Caveat line (G5, G8, G9) | P1 |
| View Details expanded + dare strip ("CHEF NOK DARES YOU · KITCHEN CHAOS") | cream, Caveat quote, gold "Take the dare", cream "Not today", "See all orders →" | text, near-white buttons | P2 |
| "Ways to earn reputation" tooltip | cream rounded box with 9 lines of text | wall of text on top of the Kitchen (rule G4: should be an icon grid) | P3 |
| Bottom navigation | dark wood bar, 3 tabs, tiny labels, red "!" badges | labels 11 px; good wood idea, icons small; badges fine | P2 |
| Floating "More" pill (scroll cue) | dark round pill | fine | - |

### 2.3 Restaurant map and Second Floor

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Restaurant map (11 areas) | painted overhead map, wooden signboards, round icon bubbles with red badges | signboards good; bubbles small; top chips ("Service 24", "Restaurant Hub", zoom +/-) are plain cream pills; "2nd Floor · Buy a machine" is the right idea (gold button) | P2 |
| Area sheets opened from the map (Inventory, Fridge, Staff, Knife & Equipment, Kitchen, Cleaning, Take-away, Restroom, Office, Service Counter, Dining) | each opens the Market / Business / Inventory screens below | the map is cartoon-ish painted; the sheets it opens are the flat ones (G3) | P2 |
| Second Floor view | painted map with grey lock pills ($1,500 ...), "Buy the Coffee machine" card with Buy | lock pills tiny; the card has a paragraph; Buy brown plain | P2 |
| Second Floor hall card in Market ("AUTOMATED FOOD HALL") | cream card, 3 text lines with emoji, "Earning now" | list of sentences | P2 |

### 2.4 Market

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Header (back, title, subtitle, avatar, wallet chip) | cream | subtitle in thin Caveat; wallet chip good but small | P3 |
| Banner (Market shop-keeper, changes per tab) | painted, good | keep | - |
| 9 category tiles (Knives, Boards, Ingredients, Blacksmith, Smallwares, Tableware, Takeaway, Cleaning, Second Floor) | cream tiles, small icons, brown selected state, count badges | close to good; icons 24 px and look like emoji; tiles are cream-on-cream | P2 |
| Product cards (knives, boards, machines) | wooden frames, leaf ribbon names, price coin, green Buy | the best card in the game; keep and reuse. The stats table ("Style / Best for / Blacksmith") is tiny grey text; names clip in two columns ("Stock pot · 20 qt") | P2 |
| Ingredients tab: "Hire your team" card | cream card, tracked label, 2 rows with portraits, olive Hire buttons | flat olive buttons, text | P2 |
| Ingredients tab: "Plan ahead" list | white-cream card, Today / 2 days / 3 days chips, rows with tiny icons, "TODAY" chips, outlined Buy pills, "Show all 15", gold "Buy all" | spreadsheet rows; each row is name + 2 lines + outlined pill; the ingredient pictures are 20 px | P1 |
| Ingredients tab: fridge cards ("Basic Refrigerator 0 / 40") | cream card, progress bar, green Upgrade | text-heavy | P2 |
| Sauce Station pill | salmon bar | fine | - |
| Blacksmith tab | banner, chip strip ("Permanent / Per knife / Score unchanged") | chip strip = text | P3 |
| Smallwares / Tableware / Takeaway / Cleaning | section card ("BACK OF HOUSE / FRONT OF HOUSE / PACKAGING / HOUSEKEEPING") with 3 text chips, "N needed / Buy everything needed" gold bar, rows with 3-4 buttons ("Fewer / More / Buy 5, 3 % off / Buy 10, 5 % off / Buy") | very text-heavy; 4 buttons per row; wholesale discount text | P1 |
| Second Floor tab: machine cards | wooden frames with big painted food, income chips, green Buy | good; chips tiny | P3 |

### 2.5 Inventory (stock)

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Header + "Restaurant stockroom" banner | painted | good | - |
| "BEFORE YOU OPEN" list | cream card, numbered brown circles, salmon / gold rows, text link "Skip ... with an ad" | rows text; the skip link is a long sentence | P2 |
| "NEEDS ATTENTION" grid | white-cream card, round ingredient icons, red "no" badges, "0 / 3 bunches", "Restock ›" | decent; counters tiny; the red badge icon is a generic circle | P2 |
| Ingredients / Supplies switch | two painted photo tiles | good | - |
| Fridge bar, 4 stat tiles (stock value, running low, expire soon, dishes ready) | cream tiles with painted icons | good idea, small numerals | P3 |
| "NEEDS ATTENTION · All fresh" Caveat line, Fridge Check (blue), Sauce Station (salmon), Basic Refrigerator card | buttons with a small icon | small icons, thin text | P3 |
| Supplies list (dinner plates 0 / 2 ...) | tiles | same style | P3 |

### 2.6 Business (office)

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Tab tiles (Overview, Equipment, Upgrades, Staff, Suppliers, Menu, Operations) | cream tiles with painted icons | good; keep | - |
| Overview: "YOUR RESTAURANT TODAY" card | dark painted card with 3 glass chips and two buttons | text and chips over a dark photo, low contrast | P2 |
| Overview: "PACE · PER HOUR" card | gold-flag title, Caveat line, text row with emoji, 2 chips | text statements ("Guests next · Breakfast 2 · 1 turned away") | P2 |
| Overview: "RESTAURANT RANK" card | medal picture, "Working Kitchen", bar, gold button | medal is good; the rest is text | P2 |
| Overview: "ONE RESTAURANT" list | 4 plain rows with small icon + sentence | pure text list | P2 |
| Equipment: banner, "YOUR REFRIGERATOR" card, "Space / Condition" meters, wrench / cost line, "REFRIGERATORS" list | painted banner, fridge picture, bars | repair prices as tiny grey text; list cards fine | P2 |
| Upgrades: Established Kitchen card, tier cards (Humble, Growing ...) | painted kitchen thumbnails, laurels, gold Build button | one of the better ones; text under each tier | P3 |
| Staff: Paige card, Notebook / Tips: Off buttons | cream card | OK | P3 |
| Staff: "Kitchen Upgrades" helper grid | portrait cards with gold Hire buttons | good idea; description lines tiny | P3 |
| Staff: "Restaurant Team / RESTAURANT CREW" card | huge "$0.00 / day", paragraph "Hiring fee once · ½ pay in 3 services · full in 17 services" | accounting language; the crew list below is rows | P1 |
| Suppliers tab | code only: 0 painted pictures, 20 emoji, Caveat lines | list of supplier rows (not seen live) | P3 |
| Menu tab ("Menu Management") | ribbon title, "Active today" card, category chips, dish cards: framed dish picture, name, category chip, 3 ingredient chips, green "On" toggle, minus / plus price with laurel wreath, then rows "Customer pays / Food cost / Kept per plate" | the laurel price is a nice idea but **the big price clips ("$20.6")**; each dish card is 8 lines tall; money rows are text | P1 |
| Operations: Daily Maintenance | see 2.9 | | |
| Operations: Cleanliness & Maintenance | brown glass header card, 3 "Ready" pills, green banner, Dishwashing photo card, area cards (Kitchen, Dining, Restroom) with icon rows | has painted headers (good); "Ready" pills and the "Three areas" tour card are plain cream / white | P2 |
| Finance, History, Inspections tabs | code only: 0 painted pictures | tables of numbers (not seen live) | P3 |

### 2.7 Progress, ranking, collection, recipes

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Achievements (header, "YOUR COLLECTION 6 of 96", "READY TO COLLECT", Collect all, per-achievement rows with progress bars, filters All / In progress / Earned) | wood trophy header, then flat cream rows each with a title, an info dot, a price tag and a thin bar; olive Collect buttons | a 96-row list of text; icons are 20 px; olive buttons; no medals / cups drawn big; no sections with banners | P1 |
| Skill Badges tab and Wall of Fame | code: painted badges exist (`public/badges`) | not opened live; check badge sheet and names | P2 |
| Restaurant Progress (City ranking, rival chefs, leaderboard) | code: 102 emoji, 1 painted picture, 15 Caveat lines | text and emoji heavy (not opened live) | P1 |
| Kitchen Upgrades (Established Kitchen card, tier row) | painted kitchen thumbnails | good base | P3 |
| Collection (guest cards + mementos) | painted book header, dark "?" cards on beige | good art; flat beige page, "Not found yet" in tiny Caveat, 30 identical "?" cards | P3 |
| Recipe Book | cream paper list, "READY" pills, "Upcoming Recipe" locked row, chapter tabs | thin list, dish pictures 28 px; the book metaphor is not drawn | P2 |
| Today's Board (orders list, "Replay" buttons) | cream rows, Caveat "prepared already · replay pays nothing" | long list, 60 rows, no pictures bigger than 24 px | P2 |
| Today's Special | tilted cream card with salmon picture, 3 text lines, brown button | picture good; the rest is a receipt | P3 |
| Prep Rush card | cream modal, two small icons as the hero (runner, knife), 4 icon bullet lines | the hero is text-sized icons, not a picture; text bullets; plain brown button | P2 |
| Endless Restaurant | locked row | not seen unlocked | P3 |
| Settings | painted wood page, ribbons, toggles with round icons, name chips | the benchmark; chips for the restaurant name repeat (12 big buttons); footer text tiny | P3 |
| Paige's Notebook | painted notebook, orange ribbons, green Close | benchmark; text blocks inside | P3 |

### 2.8 Mini-games and festival

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Mini-games sheet (striped awning, 3 tabs, Festival banner, 8 game cards) | benchmark cartoon | pills under each game are grey ("Nothing to stock") and tiny; top tab icons small | P3 |
| Posters (per game, "Play now") | benchmark: painted scene, ribbon, glossy green button | keep; stat strip ("Mastery: not started / 0/1 3-star boards / 6 sets wait") is tiny text | P3 |
| How-to cards (Stock the shelves, Delivery Inspection, Fridge Sort, Sauce Station, Car Park, Fridge Check "Fresh or spoiled?") | plain cream card, list of 4-5 text rows each with a small icon, brown wood "Got it" | text list in plain cream cards on top of rich boards: the biggest style drop inside the mini-games; Car Park's card has no picture | P1 |
| First-play tours (white outlined text + yellow rings + arrows) | good cartoon feel | keep | - |
| Game boards: Stock the shelves, Delivery Inspection, Fridge Sort, Van, Dessert Run, Festival round | painted, good | top bars brown wood good; the "Find 5 that are NOT FRESH" strip is a dark low-contrast pill; "Pick a piece from the basket." Caveat line | P3 |
| Sauce Station board | painted bowl, pantry shelves with labelled jars | bottom controls (gauge, "Auto whisk", undo, restart) are dim ghost buttons; step ladder strip "1 Pour - 2 Blend - 3 Bottle" tiny | P2 |
| Car Park board | flat top-down cars on a brown plain lot, dark purple / black screen | the only mini-game without a painted scene; top bars plain dark pills; how-to has no picture | P1 |
| Fridge Check | painted clipboard cards | good; "Bin / Use next / Keep" buttons fine | P3 |
| Festival list ("Festival Competition") | orange gradient, 15 cream rows with medals, locked rows grey with a padlock and a sentence ("Win the Burger Festival") | locked rows are grey and text; rows have 3 tiny face icons | P2 |
| Festival intro card ("Stage 1 of 3", Beat 564 points ...) | plain cream card with star lines, green Start | text list; no rival art large (a small face) | P2 |
| Festival round | painted stall, order tickets (cream with ingredient icons), grill, power-ups | good; the "Oops. That one was charcoal." chip is tiny; ticket labels tiny | P3 |
| Mini-game result cards ("Stage 1 won!", "Delivery checked!", "Spotless fridge!", "The lot is clear!") | **benchmark**: character art, green ribbon, big stars, green buttons | this is the target look for the cards above; stat strip is small | - |

### 2.9 Pre-service, daily and closing routines

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| "Finish the delivery first" card (BEFORE YOU OPEN) | cream modal on blurred Kitchen, 2 coloured rows, long skip link, brown button, "Not now" | blur makes the game look dirty; text | P2 |
| **Pre-Service Check** (Before opening, Health inspector at the door, To hire, Bigger fridge needed, Coming up, Today's shifts, Today's tickets, Ingredients, Staff for this service, Fridge full, Culinary tools ...) | tall sheet of 12+ pale boxes, tiny tracked labels, 113 emoji icons, 0 painted pictures, chips, outlined Buy buttons | the most text-heavy screen: reads as an admin checklist; a single "Restock to start" brown button at the bottom; same pale beige on every box so nothing stands out | P1 |
| Health Inspector card | code: 209 lines, 18 emoji, 0 painted pictures | a card with a small portrait and a list (seen only inside Pre-Service Check: "Health inspector at the door, Now: Grade B"); the four expression portraits already exist (`public/portraits/inspector`); needs a full-width layout with the portrait large and a big A / B / C grade stamp | P1 |
| Daily Maintenance | dark photo header "Needs a look" with chips, "SERVICE BLOCKERS" cards (Server / Cashier portraits with red "Needed" and Hire), "INGREDIENTS FOR THE FULL DAY" ... | text sections; portraits are nice; red / olive buttons | P1 |
| Delivery routine rows | code: 306 lines, 0 painted pictures | step list | P2 |
| Closing Time | code: 550 lines, 33 emoji, 0 painted pictures, 7 text blocks | end-of-day summary as text (not seen live) | P1 |
| Cleaning game / Wash-up sink / Sink wash | code: Wash-up has painted art (6 + 30 image uses); Cleaning game 1 | the sink game is painted; its menus and result are plain | P2 |

### 2.10 Pop-ups, rewards, ads and system

| Section / card | Now | Issues | Pri |
|---|---|---|---|
| Income / Welcome-back card (new) | gold frame, green ribbon, moon, coins, sack | the right direction; art for house / coins / bag still stand-ins | P3 |
| Other ad cards (Found cash, Level bonus, Short by, Second Floor x2, Daily gift, Flood, VIP guest, Skip ahead, Rush hour) | same sheet | uses the same new frame (good); header icons are the small stand-ins | P3 |
| Dare popup / Dare-won card | painted pieces exist (2-3 images) | check after the new kit | P2 |
| Level-up / milestone banner, achievement unlocked, new-title cards | cream cards with ribbon art | small; centre art | P2 |
| Daily Gift card (7-day streak) | tiny circles | | P2 |
| Reputation news, leaderboard card | text rows | | P3 |
| "The game hit a snag" fallback page | white page, system font, brown button | unstyled and the only page outside the game's look | P3 |
| Story intro / finale / milestone | painted (CinematicIntro 8 images) | not re-checked | P3 |
| Loading screen | painted (Codex art) | not re-checked | P3 |

## 3. Small defects found on the way (not style)

- Menu Management: the laurel price "$20.6..." is cut off by the + and - buttons.
- Market two-column product names clip ("Stock pot · 20 qt").
- Kitchen City Ranking: the chef quote is cut off ("Sweet, sour, hot, so...").
- "Tap or swipe the cash to collect it" is hard to read over the busy map.

## 4. The fix plan

The idea: **fix the kit once, then re-skin screens with it**, never screen by screen from scratch.

### Phase 0: decisions and foundations (before any screen)
1. **Font.** Pick ONE chunky rounded display font for titles, buttons and numbers (candidates, all open-licence, bundled locally per the no-external-fonts rule: Baloo 2, Fredoka, Lilita One, Titan One; I'd test Baloo 2 / Fredoka for headings and Nunito ExtraBold for body). Add an outline + soft shadow style (`.kc-title`, `.kc-num`). Caveat shrinks to one accent role (a speech line) at 15 px or more, never for information.
2. **Palette.** Replace ivory / white with a beige scale: paper `#F6E4BD`, card `#F0D9A8`, inner highlight `#FBEFD0` (as a highlight only), border brown `#6B3410`, shadow brown 35 % . No translucent white on dark; solid parchment fills only. Saturated action colours: green `#4FA82B`, gold `#F2B134`, orange `#E8761C`, red `#D8432E`, blue `#3E86D4`.
3. **The kit** (one folder, used everywhere): `KitCard` (parchment, thick brown outline, inner highlight, bottom thickness), `KitRibbon` (leaf title banner, from the result card), `KitButton` (green go / gold reward / orange hire / cream cancel; icon slot; press squash), `KitChip` (icon + number, no sentence), `KitStat` (big outlined number + coin), `KitStars`, `KitHeader` (painted strip).
4. **Icons.** No replacement of the icon system (it works). Instead: a rule "a card has ONE big picture (64 px or more) and icons are 28 px or more where they carry meaning"; add the missing BIG tile icons (Batch I in the fix plan). The small text-bullet icons can stay in info text.
5. **Rule:** a card shows an icon, a number or 2-4 words; anything longer goes behind the info button (the existing InfoTip). Add this to `ui-copy-qa` as a measured limit (words per card).
6. **A screenshot tour kept in `tools/e2e/`** (the script used here) so every phase is checked by eye against the same 60 screens.

### Phase 1: the first minutes (P1 service flow)
Served card (rebuild: stars, flying coins, big outlined `+$110`, reaction face, 3 icon chips for Tip / Bill / On the table, one big green Continue; settlement behind an info dot), Order Ready, Knife Report (use the result-card layout: ribbon, 3 stars, 3 icon stats), Hire Server / Hire Cashier cards (big portrait, 1 line, orange glossy button), Order arrival, cutting ticket, name card, opening banner, level-complete / title / badge cards, Paige bubble.

### Phase 2: the daily hubs
Kitchen home (City Ranking, Daily Gift, Next Customer, Day banner, nav bar), Restaurant map chips, Second Floor card.

### Phase 3: Market, Inventory, Business
Plan-ahead and supply rows -> picture tiles with a number and one Buy button (bulk packs into a stepper); Menu cards (fix the clipped price; 8 lines -> picture, price stepper, 3 icon chips); Business Overview / Staff crew cards; Inventory attention grid; Fridge cards.

### Phase 4: routines
Pre-Service Check -> a row of big icon tiles with green tick / red cross, one "fix it" button each, details behind info; Health Inspector -> full-width layout with the existing inspector portraits and a big grade stamp; Daily Maintenance; Closing Time; Delivery routine; "Finish the delivery first".

### Phase 5: lists and progress
Achievements (medals, section banners, big Collect), Skill Badges, Recipe Book, Today's Board, Today's Special, Prep Rush card, Progress / ranking / leaderboard, Collection page background.

### Phase 6: mini-games and pop-ups
How-to cards (picture-led, 3 icon steps, kit button), Car Park (painted lot + header), Sauce Station controls, Festival list and intro, mini-game pill strips; dare, daily gift, error page; landscape / tablet pass for everything above.

### Art needed (Codex prompts to write after the font / palette decision)
Kit pieces sheet (card frame, ribbon, button states, chips, star, coin), big tile icons for the routines, header strips for the plain sub-screens (Achievements, Business, Inventory, Routines), a Car Park lot, a Closing Time scene, a Served-card celebration set (coin burst, reaction faces), Kitchen home panel frames.

### Checks for each phase
`ui-copy-qa`, `css-scope-qa`, `usd-currency-qa`, text sizes >= 8.5 px (aim 12+), touch targets >= 48 px, 320 / 360 / 390 / 430 / 768 widths and the wide layouts, the screenshot tour before / after.

## 5. Decisions for the developer

1. Which display font? (I'd preview 3 on the Served card and the Market before choosing.)
2. Keep the semi-realistic painted Kitchen and map backdrops, or repaint them in the cartoon style later? (Recommend keep; frame the UI strongly over them.)
3. (withdrawn: emoji are already painted icons; the question is only icon SIZE.)
4. Phase order: confirm that the service flow (Phase 1) goes first.
