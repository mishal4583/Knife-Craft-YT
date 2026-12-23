# Cartoon fix + visual psychological hooks: the plan (2026-12-23)

Status: **PLAN. Nothing here is built.** Follows the audit `CARTOON-LOOK-AUDIT-2026-12-23.md` (the list of problems per screen). Requested by the developer 2026-12-23: "find how to fix this issue and find all the psychological hooks that we can add in the game to just get from viewing the visual representation of the game ... a detailed and good plan ... and for required assets give codex prompt."

The Codex prompts are in `CARTOON-KIT-CODEX-PROMPTS-2026-12-23.md` (same folder). The reference pictures for Codex are in `Kit Assets/_references/` (DO-1..5 = the target look, NOT-1..5 = what the testers disliked; not committed).

## 1. Short answer

1. **The fix is one kit, not 60 screen redraws.** The game already funnels its look through a few shared things: 3 font files, the colour tokens (`--color-ivory` / `--color-cream` used in 166 places), `KButton` (61 files), `Panel` (30 files), `ResultCard` (9), `CelebrationCard`. Change those once and most screens change at once. Then the worst screens get a proper rebuild on the new kit.
2. **The target look already exists in the game.** The Mini-games sheet, the result cards ("The lot is clear!"), Settings and the Market product cards are what the testers want everywhere. So "make it cartoon" means "spread the look we already own", and the Codex art needed is small: a UI kit sheet (cards, ribbons, buttons, chips, coins, stars, stamps), 24 big tile icons, 7 header pictures, one reaction-sticker sheet.
3. **The hooks that work from looking alone** are mostly *readability and reward-feel* hooks: one focal point, a colour language, size = importance, proportional juice, progress drawn as an object, a visible growing restaurant, a name on the sign, silhouettes of what comes next. 28 are listed in section 4 with the honest strength of the evidence for each, where it goes, and the guardrail.
4. **Order of work:** decide the font and palette on real screens first (a "look lab" screenshot sheet, no shipped change) -> tokens + font + `KButton` + `Panel` (biggest visible change for the least code) -> the kit components -> the tester's screens (served, order ready, knife report, hire) -> Kitchen -> Pre-Service Check -> lists -> mini-game cards -> landscape.

## 2. Ground truth that changes the plan (what already exists)

| Found | Consequence |
|---|---|
| Emoji are NOT drawn as emoji: `EmojiIcon` swaps each for a painted icon (254 files in `public/icons`). | Correction to the audit's G6 (already marked there). The problem is icon SIZE (about 14-18 px, as bullets) not emoji. No "replace all emoji" project. |
| The four Health Inspector faces exist (`public/portraits/inspector`: arrival, neutral, pleased, disappointed). | No inspector art to order. The card only needs a full-width layout and a big grade stamp. |
| All 11 result heroes exist (`public/business/resultheroes`, including the three that were missing on 2026-12-21). | Nothing to order for result cards. |
| Business banners (equipment, menu, operations, staff, suppliers, overview), the Market banners, storefronts, medals, trophy and plaque pieces exist (`public/business`, `public/progress`). | Header pictures are only needed for the screens that have none: Achievements, Recipe Book, Today's Board, Pre-Service Check, Closing Time, Daily Maintenance. |
| `public/fx` holds coin, confetti, burst sprites. `public/icons` holds coin, star, crown, trophy, medals. | Celebration art is mostly there; the Served card needs layout, not new sprites. |
| Settings art (`src/components/kc/settings/art/`: card, three ribbons, switches, pills, check) is a finished mini-kit. | It is the starting point for the kit. Codex's kit batch only has to match and extend it. |
| Silhouettes (locked dish, next guest) can be made in CSS from existing art (`filter: brightness(0)`). | No assets needed for the "curiosity" hooks. |
| `KButton` has variants `wood / copper / cream / sage / green / ghost`; `sage` (the olive) is the dull primary the testers see. | The fix is a new set of button faces, mapped once. |

## 3. The target look: the "Toon Kit" spec

The rule for every screen: **one big picture, one big number, one big button, 2-4 words.** Anything longer goes behind the existing info button (`InfoTip`).

**3.1 Palette (proposal, tuned in the look lab before it is final)**

| Token | Value | Use |
|---|---|---|
| `--toon-paper` | `#F8E8C4` | page / inner highlight only (never a big card fill) |
| `--toon-card` | `#F1D9A5` | the card fill (replaces ivory / cream, about 83 % light like the good result card) |
| `--toon-well` | `#E3C28A` | inset areas, list rows, input wells |
| `--toon-outline` | `#4A2610` | every outline (3 px on cards, 4 px on buttons) |
| `--toon-ink` | `#4A2610` | text on parchment (contrast about 9:1) |
| green / gold / orange / red / blue | `#4FB52E` `#FFC83D` `#F28A2E` `#E5533D` `#3F8FDB`, each with a light top and a dark bottom | the colour language (4.2) |

Rules: no fill lighter than about 92 % lightness on anything bigger than a chip; pure white only for tiny highlights and for text on dark; no translucent white over a dark overlay (it turns grey-brown, the served card's problem). A card on a dark overlay gets a solid parchment fill.

**3.2 Type**
- One bundled, rounded, heavy display face for titles, buttons, numbers: shortlist **Baloo 2, Fredoka, Lilita One, Titan One** (Google Fonts, bundled locally, Latin subset only because the game is English only: about 15-30 KB each as woff2). Licences: Baloo 2 is SIL OFL 1.1 (Google Fonts lists Ek Type as designer); **I could not confirm Fredoka, Lilita One or Titan One from the search, so check each font's Google Fonts page before bundling.**
- Body: keep Nunito but only ExtraBold/Black at 13+ px. Caveat: only a speech line at 15+ px, never information. Fraunces: story and finale pages only.
- Numbers (money, scores, counts) always in the display face, with a dark outline and a soft shadow, with the coin icon.
- Selection method: the look lab (7.1) puts each candidate on the same five real screens; you pick by eye.

**3.3 Pieces** (each is one component under `src/components/kc/toon/`, CSS-only fallback first, art swapped in later like Settings did):
`ToonCard` (parchment, 3 px outline, inner highlight, 6 px bottom slab) - `ToonRibbon` (title banner, five colours) - `ToonButton` (green go, gold reward, orange spend, red warning, blue neutral, cream cancel; normal / pressed / disabled; icon slot; squash on press) - `ToonChip` (icon + number, no sentence) - `ToonNum` (outlined number + coin) - `ToonStars` - `ToonStamp` (round blank stamp, the game draws the letter) - `ToonTile` (big icon + one word + status tick or cross) - `ToonMeter` (a bar or a jar that fills).

**3.4 Reading-load budget** (measured, not a feeling): a card has at most one title (3 words), one line of 6 words, and chips; no uppercase tracked label under 11 px; no more than 4 buttons on a screen, one of them primary. Everything else is behind an info button. The measurement runs in the screenshot tour (7.2).

## 4. The visual psychological hooks (the catalogue)

Evidence tags: **[study]** = peer-reviewed or an experiment; **[theory]** = established theory, thin evidence for games; **[craft]** = designer practice, no controlled test found; **[extrapolated]** = a study of something else (faces, pain, web pages) applied here by judgement. I did not find a retention figure for any of these in a game like this one, so each is a bet to be checked (section 8), not a promise.

### A. First glance (the testers' complaint is here)

| # | Hook | Why | In this game | Guardrail |
|---|---|---|---|---|
| 1 | **The first impression is visual and fast.** People judge a screen's appeal within about 50 ms ([Lindgaard et al. 2006](https://tandfonline.com/doi/abs/10.1080/01449290500330448)) | [study, but of web pages and of appeal, not of staying] | name card, Kitchen home, the first order card: one painting, big, warm, 7 words or fewer | the paper says nothing on whether people stay; it is the cheapest first test (7.4) |
| 2 | **Looks easy = feels easy** (aesthetic-usability) | [craft / theory] | a coherent look makes the game feel trustworthy and simple; today two looks sit side by side | do not trade away readability for decoration |
| 3 | **One focal point** (isolation / von Restorff) | [theory] | only the primary button is saturated; everything else is calm parchment | one saturated button per screen; the second action is cream |
| 4 | **Warm, saturated, high contrast** reads as friendly, toy-like | [craft] | beige parchment + brown outline + 5 action colours (3.1) | contrast 4.5:1 stays (`contrast.mjs`) |

### B. Readable without reading

| # | Hook | Why | In this game | Guardrail |
|---|---|---|---|---|
| 5 | **A colour language learnt once**: green = go, gold = reward / ad / collect, orange = spend / hire, red = blocked / warning, blue = info | [craft; processing fluency, theory] | every button and chip; today olive does go, hire and collect alike | never colour alone: a tick, cross or icon too (colour-blind) |
| 6 | **Icon + number replaces a sentence** (chunking, fewer words) | [craft] | "Hiring fee once · ½ pay in 3 services..." becomes a coin chip + a "3" chip + info | the sentence stays behind the info button |
| 7 | **Show the state in the world** | [craft] | an empty fridge icon looks empty, a full one full; a stock tile shows 0/3 as three jars, two empty | exact numbers still shown |
| 8 | **Size = importance** | [craft] | money biggest, dish picture second, label third | nothing below 8.5 px; aim 12+ |
| 9 | **A tick or cross token** per requirement | [craft] | Pre-Service Check: 8 big tiles with a green tick or a red cross instead of 12 text boxes | blockers never hidden |

### C. Reward feel

| # | Hook | Why | In this game | Guardrail |
|---|---|---|---|---|
| 10 | **Proportional juice**: a small win gets a small pop, a big win a full card | [study, mixed: [Hicks et al. 2019](https://bibtex.github.io/CHI-PLAY-2019-HicksGDA.html) is the CHI PLAY paper on juicy visual embellishment (I could not retrieve its results); an earlier 46-player study (Juul and Begy) found no significant difference] | tip float, coin burst on a plate, full-screen card on a title or Masterful | juice is a bet, not a sure win: keep it proportional, cap particles, none under Reduced motion |
| 11 | **Peak-end**: people remember the intense point and the end ([Kahneman et al. 1993](https://ius.uzh.ch/dam/jcr:5ae9adc9-61ec-4174-b37c-4b752f36c23b/Kahnemann%20et%20al.%20-%20When%20More%20Pain%20is%20Preferred%20to%20Less%20(1993).pdf)) | [study, in pain experiments; extrapolated; Miron-Shatz found day-long experiences do not follow it] | spend art on two moments: the Knife Report (the peak) and the Served / service-end card (the end) | the end must be true: never a happy card after a fail |
| 12 | **Cause and effect you can see**: the +$110 flies into the wallet chip, which bounces | [craft] | Served card, cash sweep, Market purchase | at most 1 second; skippable by tapping |
| 13 | **Anticipation before the reveal**: a chest wobbles and glows before it opens | [theory: reward-prediction] | guest chest, daily gift, Golden Guest | opened by the player's tap; contents are cosmetics or already-promised pay; nothing is bought; never a chance for money |
| 14 | **A rarity ladder**: bronze, silver, gold, rainbow frames | [craft] | dishes, knives, boards, badges, titles share five frames | the colour must be true (a Masterful dish is gold, always) |

### D. Progress and completion

| # | Hook | Why | In this game | Guardrail |
|---|---|---|---|---|
| 15 | **Goal gradient**: effort rises near a goal ([Kivetz et al. 2006](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)) | [study, loyalty cards] | bars are objects (a jar filling, a stamp card, a plate stack); from 80 % the object glows and the next prize peeks out | only true progress |
| 16 | **Endowed progress**: a head start persists more ([Nunes and Dreze 2006](https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf)) | [study, loyalty cards] | the daily gift card opens with today's stamp already pressed; Achievements opens with the first earned one on top | only things really earned |
| 17 | **Collection and silhouettes** (completion drive) | [theory] | Collection: each "?" shows the dark silhouette of its guest and a colour hint, and "6 of 30" on a ribbon | silhouettes are made in CSS from real art; no fake "rare" claims |
| 18 | **One open loop** at the end of a service | [craft; too many open loops frustrate] | the end card shows tomorrow's guest or dish as a silhouette | exactly one, always true (`levelTeasers.ts`) |
| 19 | **The restaurant visibly grows** | [craft] | the storefront (painted tiers already exist) on the Kitchen home and the end card, with the previous tier faintly behind it | no fake tiers |

### E. Status, identity and ownership

| # | Hook | Why | In this game | Guardrail |
|---|---|---|---|---|
| 20 | **My name on the sign** (ownership, endowment) | [theory] | the picked restaurant name painted on the storefront, receipts, result cards, rank card | names stay picked from the list (YouTube Privacy 4.2) |
| 21 | **A trophy shelf you can see** | [craft] | the Kitchen home shows the three latest medals on a small shelf; tap opens Achievements | shows only earned items |
| 22 | **The next rival, with a face** | [study: a low leaderboard place can lower felt competence, [Velez 2018](https://Www.Gwern.net/doc/psychology/2018-velez.pdf); so show a beatable one] | City Ranking card: the next rival's portrait with an expression (smug when ahead, rueful when beaten) | never a bare "#33 of 50"; no population claims; the ego plan's rules apply (`PLAYER-HOOKS-EGO-PLAN-2026-12-19.md`) |
| 23 | **Title plates** beside the name | [craft] | "Lightning Chef" as a painted plate on the Kitchen avatar | earned only |

### F. Faces and characters

| # | Hook | Why | In this game | Guardrail |
|---|---|---|---|---|
| 24 | **Big eyes, round heads** read as cute and draw care ([Glocker et al. 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC3260535)) | [study, of infant faces; extrapolated to cartoon characters] | guests on the Served card, the cast, empty states (the sleepy cast character waiting in an empty Market list) | do not pile on: a few characters per screen |
| 25 | **A reaction you can read at once** | [craft] | the guest's face (delighted / fine / unhappy) on the Served card; painted reaction stickers (heart, thumbs-up, "yum" steam) beside the tip | no emoji, no four-pointed sparkles (project rule) |
| 26 | **Locked = a silhouette of the future**, not a grey padlock row | [theory: information-gap curiosity] | festival rows, Recipe Book "Upcoming", Market locked tabs | what is shown is the real next unlock |

### G. Return and anticipation

| # | Hook | Why | In this game | Guardrail |
|---|---|---|---|---|
| 27 | **Notification dots only for real things**, one bounce when first seen, then calm | [craft] | nav badges, shortcut column | never a permanent pulse (nagging) |
| 28 | **Honest scarcity drawn as slots** | [craft] | "2 ad bonuses left today" as two lit coins and a dim one | the numbers are the real caps (`adPacing`) |

### H. What we will NOT use (and why)

Fake countdowns or fake crowd numbers (the project's honesty rule); guilt faces ("your chef is sad you left"); chances to win money; any chest you can buy; red-dot spam; flashing or strobing effects (accessibility); a bigger reward for watching more ads than the real one; anything that blocks progress. Where the Chef Pride and ego plans already set a rule, that rule wins.

## 5. The fix plan, phase by phase

Sizes are relative (S, M, L). Every phase ends with the screenshot tour (7.2), the gates in CLAUDE.md section 5, and a note of any test whose expected value changed by the developer's decision (never silently).

### Phase 0: decide on real screens (no change for players) - S
- Build the **look lab** (7.1): five real screens (Served card, Kitchen home, Market list, Pre-Service Check, Achievements) rendered with each font candidate and with the new palette overriding the CSS variables.
- You choose the font and approve the palette from the pictures.
- Order the **style anchor** (Codex K0) at the same time, so art is approved before the rest is made.

### Phase 1: the global wash (fonts, tokens, `KButton`, `Panel`) - M
- Bundle the chosen font (woff2, Latin subset, preload like the others); set `--font-display` to it; Fraunces only for story. Caveat demoted to speech lines.
- New tokens (3.1); alias the old `--color-ivory` / `--color-cream` large fills to `--toon-card` so the 166 uses move together; keep `--color-ivory` only as a highlight.
- `KButton`: new faces (green, gold, orange, red, blue, cream) with outline, gloss, bottom slab and a squash press; map `sage` -> green, `wood` -> orange or cream by role (a one-line table in the component, reviewed by eye on every screen that uses it); keep the tap sound.
- `Panel`: parchment fill, 3 px outline, inner highlight, bottom slab.
- Re-check: `contrast.mjs`, `ui-copy-qa`, `css-scope-qa`, layout suites at 320 / 360 / 390 / 430 / 768 and the wide layouts (a heavier font is wider: expect some clipping to fix), `npm run preflight` (bundle size; today 99 of 250 MiB).
- Expected result: every screen already looks warmer and chunkier, before any screen is rebuilt.

### Phase 2: the kit components - M
- `src/components/kc/toon/` with the nine pieces in 3.3, CSS-only fallbacks, tokens only. Art slots follow the `settings/art` pattern so the Codex pieces drop in with no code change.
- A QA suite `cartoon-kit-qa.mts`: every piece has pressed and disabled states, text >= 12 px, targets >= 48 px, no pure-white large fill, and the per-card text budget on the pieces.

### Phase 3: the tester's screens (the service flow) - L
In this order: **Served card** (rebuilt on `ToonCard`: guest face, outlined `+$110` rolling up with the coin flying to the wallet, three icon chips for Tip / Bill / On the table, one green Continue, settlement behind the info button) -> **Order Ready** -> **Knife Report** (on the result-card layout: ribbon, three stars, three icon stats) -> **Hire Server / Hire Cashier** (large portrait, one line, one orange "Hire" button) -> order arrival card -> name card -> level-complete / title / badge cards -> Paige's bubble buttons.
Hooks used: 1, 3, 5, 6, 10, 11, 12, 25.

### Phase 4: the hub and the end of the day - M
Kitchen home (City Ranking with the next rival's face, Daily Gift as a stamp card, Next Customer with a real dish picture and a green "Open" button, trophy shelf, storefront with the name, nav labels), map chips, Second Floor card, **Closing Time** (a scene with the storefront and an end card).
Hooks: 15, 16, 18, 19, 20, 21, 22, 23, 27.

### Phase 5: the routines - M
**Pre-Service Check** -> a grid of eight `ToonTile`s (ticks and crosses) with one fix button per red tile; **Health Inspector** (the existing four portraits, a big grade stamp); Daily Maintenance; Delivery routine; "Finish the delivery first".
Hooks: 5, 6, 7, 9.

### Phase 6: Market, Inventory, Business - L
Plan-ahead and supply rows become picture tiles with one number and one Buy button (the "Buy 5 / Buy 10" rows become a quantity stepper); Menu cards (**fix the clipped "$20.6" price**, Market "Stock pot" name clipping, the Kitchen quote truncation); Business Overview and Staff crew cards; Inventory attention grid.
Hooks: 5, 6, 7, 8, 14.

### Phase 7: lists, cards and mini-games - L
Achievements (medals, section banners, big Collect, header picture), Skill Badges, Recipe Book, Today's Board / Special (chalkboard), Prep Rush, Progress, Collection (silhouettes, "6 of 30" ribbon); the **how-to cards** (picture-led, three icon steps, kit button); Car Park (painted lot); Sauce Station controls; Festival list with silhouettes for locked rows; the "game hit a snag" page (styled).
Hooks: 14, 15, 16, 17, 26, 28.

### Phase 8: wide layouts, tablets, hardening - M
Landscape and tablet pass of everything above; Reduced motion check; low-end phone frame-rate check with the particles; re-run every suite; testers' re-test.

## 6. The art needed (Codex), by batch

Full prompts: `CARTOON-KIT-CODEX-PROMPTS-2026-12-23.md`.

| Batch | What | Count | When it is needed |
|---|---|---|---|
| K0 | Style anchor sheet (approve first; every later prompt attaches it) | 1 | Phase 0 |
| K1-K6 | Kit: cards, ribbons, buttons (6 colours x 3 states), chips and bars, stars / coins / cash, status tokens, blank stamps, rarity frames | 6 sheets | Phase 2 (CSS fallbacks cover Phases 1-2) |
| T1-T3 | 24 big tile icons for routines, business and Market | 3 sheets | Phase 5 |
| S1-S7 | Header pictures and scenes: trophy shelf, recipe book, chalkboard, kitchen pass, closing time, supply room, Car Park lot | 7 | Phases 4-7 |
| C1 | Reaction stickers (painted, no emoji) | 1 sheet | Phase 3 |
| none | silhouettes, empty states, error page, locked rows | CSS and existing art | - |

## 7. Measuring it (YouTube gives us almost no analytics)

1. **Look lab** (`tools/e2e/looklab.mjs`, new): overrides the CSS variables and shoots the five real screens for every font / palette candidate, so you choose from pictures.
2. **The screenshot tour** (kept from this audit, moved from scratch into `tools/e2e/`): the same 60 screens before and after each phase, with the contact sheets, plus automatic numbers per screen: largest card fill lightness, share of grey-brown pixels, words per card, smallest icon, smallest text, number of buttons.
3. **`cartoon-look-qa.mts`**: no large fill above the lightness limit, font files present and within a size budget, the text budget on the converted screens.
4. **Players:** the same testers get the same three questions (more cartoon? less text? better fonts?) plus a 5-second glance test of the served card ("what is this and what do you do next?"). There is no per-screen retention number on this build (no analytics channel; Mediacube's reports are thin), so say so when judging success.

## 8. Risks

| Risk | Handling |
|---|---|
| A wider, heavier font clips text (it will at 320 px) | Phase 1 runs the layout suites first; fix by size tokens, not per screen |
| Codex art in a different hand from the existing pieces | K0 anchor approved first; every prompt attaches it and the DO references; reject on sight any four-pointed sparkle, emoji or text |
| Too much juice: frame rate on weak phones, photosensitivity, habituation | cap particles, Reduced motion respected, no flashing, proportional (hook 10) |
| The painted Kitchen and map backdrops are semi-realistic and dark | frame the UI strongly over them (solid parchment cards); repaint later only if wanted |
| Hooks claimed to raise retention without proof | each is tagged by evidence; the plan ships them in the small, testable form |
| Tests that read old wording or colours fail | update to the new rule and say so in the commit (CLAUDE.md section 8); never weaken |
| One huge change | phases are separate releases; each can be reviewed on a phone before the next |

## 9. Decisions needed from the developer

1. Font: pick from the look lab (Phase 0). Until then, no font is bundled.
2. Palette: approve the card colour `#F1D9A5` (or choose a warmer or lighter one) from the look lab.
3. Keep the semi-realistic painted Kitchen and map backdrops for now? (Recommended: yes.)
4. Is the colour language in hook 5 right (green go, gold reward / ad, orange spend / hire, red blocked, blue info)?
5. Which hooks to skip? Candidates I would defer: 13 (chest wobble) if the guest chest is rarely met, 23 (title plates), 28 (ad slots).
6. Order: confirm Phase 1 (the global wash) before Phase 3 (the tester's cards), or the other way round if you want the Served card first.

## 10. Sources (and what was and was not verified)

- Lindgaard, Fernandes, Dudek, Brown 2006, "Attention web designers: you have 50 milliseconds..." ([abstract](https://tandfonline.com/doi/abs/10.1080/01449290500330448)); read only the abstract and press coverage. It concerns judgements of web-page appeal, not staying.
- Glocker et al. 2009, baby schema ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3260535)): infant faces, ratings of cuteness and wish to care. Applied to cartoon characters by judgement.
- Kahneman, Fredrickson, Schreiber, Redelmeier 1993 ([paper](https://ius.uzh.ch/dam/jcr:5ae9adc9-61ec-4174-b37c-4b752f36c23b/Kahnemann%20et%20al.%20-%20When%20More%20Pain%20is%20Preferred%20to%20Less%20(1993).pdf)), peak-end, from cold-water and medical experiments; Miron-Shatz notes limits for whole-day experiences (via [behavioural summary pages](https://en.wikipedia.org/wiki/Peak%E2%80%93end_rule); not the original).
- Hicks et al. 2019, "Juicy Game Design" ([CHI PLAY](https://bibtex.github.io/CHI-PLAY-2019-HicksGDA.html)): I found the citation, not the results. The earlier Juul and Begy study (46 players) found no significant difference between juicy and plain versions of a tile-matching game.
- Kivetz et al. 2006 goal gradient and Nunes and Dreze 2006 endowed progress, Velez 2018 on leaderboards: carried from `PLAYER-HOOKS-EGO-PLAN-2026-12-19.md`, which cites them with links.
- Fonts: Baloo 2 listed as SIL OFL 1.1 (Google Fonts, designer Ek Type); the other three licences are unconfirmed from my search.
- Nothing here was tested on a real phone or on the YouTube test tool.
