# KnifeCraft: making the cutting fun, with a "brainrot" streak (research and plan, 2026-12-06)

Asked by the developer on 2026-12-06: "the cutting feels a little boring; research how to enhance it, in a brainrot way players would like; a proper web search; make a plan and show me".
Status (2026-12-06): Step 0 (the feel lab) is BUILT (`config/cutFeel.ts`, `game/feelLab.ts`, `cut-feel-qa`, `feellab.mjs`); Steps 1 to 6 are not. The developer chose the recommendations: both Quick Cut and the normal cutting, default spicy with a Calm toggle later, original recorded voices, an original catchphrase list written for approval, reuse the six cast pictures first.
Step 1 BUILT (2026-12-06) in part: parting, hop, a layered combo hit and perfect thunk from the existing recordings, longer perfect hit-stop, last-cut slow beat and flash. NOT built: per-material layered sounds and rolling or falling pieces (new recordings and art needed).
Step 2 BUILT (2026-12-06): the ladder at 4 / 7 / 10 (not x5/x10/x20: a step has 12 cuts at most), edge glow, music swell (same recording, louder and slightly faster), 12 original words. Words await the developer's approval.
Step 3 BUILT in part (2026-12-06): the cast peeks in with three reactions on its own cards and 18 lines for approval. NOT built: voices and the ingredient's face (recordings and art). The wince hangs on the avalanche: the cutting has no real miss.
Step 4 BUILT as a smaller thing (2026-12-06): the plan's golden ingredient, giant and rush beats already exist (special variants, Kitchen Chaos, early surprises) and the belt does not exist in the normal cutting, so only a seeded GOLDEN CUT inside a dish was added.
Step 5 BUILT in part (2026-12-06): a Masterful dish earns the chest and four blade trails are collectible. NOT built: cut-sound packs (new recordings) and knife skins.
Step 6 BUILT (2026-12-06) as tooling and a guide only: `tools/e2e/feelclip.mjs` and `docs/youtube/FEEL-CLIPS-GUIDE-2026-12-06.md`. All six steps are now built; none has had a phone test.
AUDIO BUILT (2026-12-06): cast voices and three cut-sound packs from fifteen CC0 recordings. STILL NEEDS ART: the ingredient's face and the cast's reaction heads (prompts in `CUT-FEEL-ART-PROMPTS-2026-12-06.md`).
Correction after reading `knifeFeel.ts`: the blade already has a motion trail and three tiers (x5, x10, x15), so Step 1 builds no trail and Step 2 escalates the board, tint, music layer and words rather than the blade.
Original status line: Every step below needs the developer's yes first, and each new mode or screen keeps the project rules (economy frozen, recorded sound only, English only, never fail, Reduced motion respected, touch targets 48 px, YouTube build only unless said otherwise).

## 1. What the game already has (read from the code, 2026-12-06)

The main cutting scene (`PreparationScene.ts`) already has: a combo that raises the cut sound's pitch, Fever at x10, blade tiers, a glint, a star and a flash on a perfect or last cut, the metallic "shing" and a juice flick on the last cut, haptics, hit-stop on a Perfect Slice and light particles (`knifeFeel.ts` `cutMoment`). Quick Cut (YouTube build, a mode of Prep Rush) adds falling pieces, juice dots, slow motion at combo milestones, chaos moments (fruit storm, double speed, giant fruit, golden fruit) and the cast and chests.

So "boring" is probably NOT a missing sound or flash. My reading, to be checked (section 6):
1. **The feel lives in the side mode.** The juice, slow motion, chaos and cast are in Quick Cut; the cutting a player does in every restaurant level is the quiet version.
2. **The task is exact, not playful.** Guide lines, grades and tolerances are a skill test. Every level asks the same shape of action with no surprise.
3. **No personality and no stakes.** The ingredient is inert, nobody reacts, nothing escalates inside one dish, and a miss only lowers a score.
4. **No rhythm of moments.** Fever happens once per order. Nothing makes a cut feel like "the one worth recording".

## 2. What the research says

Each line carries a reliability note. Most sources are blogs, interviews and vendors; none is a controlled study, and I found NO data that brainrot features raise retention on YouTube Playables.

**A. Juice and game feel (general craft, consistent across sources)**
- Juice is feedback that changes feel without changing the rules; it is multi-sensory (eyes, ears, hands at once). [Game Developer, itch.io guides](https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects), [Slime Road breakdown](https://www.gamedeveloper.com/design/3-game-juice-techniques-from-slime-road)
- Hit-stop of about 0.2 s on a big hit and slow motion used sparingly add weight; the last item of a combo breaking in slow motion amplifies it. Too much shake overwhelms. (same sources)
- The classic recipe is additive: kick, shake that decays fast, particles, bigger payoff. [Vlambeer "The Art of Screenshake" and Jonasson and Purho "Juice it or lose it", as summarised](https://gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design-)

**B. What makes slicing feel good (Fruit Ninja and ASMR Slicing)**
- Collision is "gamey, not realistic": the fruit's hit area is much bigger than the fruit, so a swipe nearly always counts; combos for several fruit in one swipe; waves designed so combos are fun; the fruit's two halves are turned to line up with the swipe. [Luke Muscat interview](https://readwrite.com/lessons-from-fruit-ninja/), [Halfbrick on Vision Pro](https://developer.apple.com/news/?id=455tez3y)
- ASMR Slicing (Crazy Labs) reached 42 million installs in about two months by gamifying a YouTube trend and adding haptics to the slicing; reviewers praise the sound and stress relief and complain about ads and repeated levels. Company-reported. [PocketGamer.biz](https://www.pocketgamer.biz/pgc-digital-crazy-labs-explains-why-asmr-slicing-is-successful-after-launch)
- Slice Master reviewers credit combo scoring, slow motion and rewards for perfect slices (impression, not analysis).

**C. Sound (the biggest lever for "satisfying")**
- Strong effects are stacks: a sharp transient, a body and a tail, each in its own frequency lane. Pitch variation of about plus or minus 0.1 stops repetition; pitch that rises with intensity reads as escalation. Different impacts per material. Knife foley is built from slicing vegetables for skin and jelly or rice for the wet layer. [pitch-shifting article](https://gamedeveloper.com/audio/the-power-of-pitch-shifting), [Utrecht pitch-variation note](https://babel.speldesign.uu.se/2018/03/01/2018-03-01-maximizing-your-audio-budget-using-pitch-variation/), [layering guide](https://violetrecording.com/how-to-design-sound-effects-for-games/)

**D. What "brainrot" means as a design style**
- Absurd, not edgy: nonsense is the appeal; the humour crosses languages; simple familiar loops (merge, clicker, runner) in a meme-flavoured shell; most hits are solid loops with a joke skin, not meme-only. [FoxData on hyper-casual](https://foxdata.com/en/blogs/how-tiktoks-italian-brainrot-trend-revived-hypercasual-mobile-games-in-2025/), [GameDistribution](https://blog.gamedistribution.com/italian-brainrot-turns-meme-culture-into-gameplay/), [Trend Hunter](https://www.trendhunter.com/trends/italian-brainrot)
- Form: a hook in the first half-second, sensory density in the first seconds (zooms, quick cuts, bright colour, layered audio, goofy voices, sudden cuts), a name that is fun to say, a loop short enough to repeat. [Gen Alpha explainer](https://screenwiseapp.com/guides/understanding-gen-alpha-humor-and-why-everything-is-brainrot)
- Collect-and-generate loops (characters you own) drive the Roblox versions. [BlueStacks roundup](https://www.bluestacks.com/blog/bluestacks-roundups/top-ten-italian-brainrot-games-en.html)
- Caveats: the sources are marketing and parenting pages; the trend may be fading; some early Italian brainrot carried hidden offensive layers, so absurd must stay clean.

**E. The legal edge (this decides the plan)**
- Tung Tung Sahur and other brainrot characters are in a live US federal case over whether a viral, AI-made meme character can be owned by copyright or trademark; no ruling yet, and the licensor also objects to look-alikes. Do not use or imitate existing meme characters or names. Our cast is original, which also answers Google's duplicate-content rule. [NPR](https://www.npr.org/2026/08/19/nx-s1-5867638/artificial-intelligence-brainrot-memes-spyder-tung-tung-sahur), [OPB](https://www.opb.org/article/2026/08/22/a-battle-over-italian-brainrot-could-shape-who-owns-ai-art/), [Plagiarism Today](https://www.plagiarismtoday.com/2026/10/07/who-owns-this-brainrot-character/). Not legal advice.
- Also: no meme AUDIO clips (copyrighted). Our rule already says recorded, licensed sound only.

**F. Retention frame**
- Hybrid-casual hits pair a simple, satisfying arcade core with a progression layer; onboarding matters. [GameAnalytics on meta mechanics](https://www.gameanalytics.com/blog/six-games-that-successfully-layer-in-meta-mechanics), [Udonis on Burger Please](https://blog.udonis.co/mobile-marketing/mobile-games/burger-please). Reported numbers are vendor claims.

## 3. Design principles drawn from it

1. **Every cut is a hit, every last cut is a moment.** Forgiving, loud, layered, never failing.
2. **Escalation, not decoration.** Feedback grows with the combo (calm, spicy, unhinged) so a long streak looks and sounds different from the first cut.
3. **Absurd and clean.** Original characters and catchphrases in a few words; nothing edgy; no existing meme names, looks or audio.
4. **Dense in the first three seconds, readable always.** Fast and loud, but the guide lines and the grade stay legible (Mini-game instructions are never a difficulty).
5. **Opt-out and safe.** Reduced motion turns the movement off; a "Calm cuts" toggle in Settings keeps the old quiet cutting; no flashing faster than 3 times a second.
6. **Cosmetic only.** No money, no change to grades or pay, so every economy baseline stays green.

## 4. The plan, in order (each step ends with the gates and your phone test)

**Step 0: a "feel lab" and a baseline (small).** A hidden switch (`?feel=0|1|2|3`) so the same dish can be played at calm, juicy, spicy and unhinged, for you to compare on your phone, and for me to measure cuts per session, perfect rate and frame time (budget: 60 fps on a mid phone, particle cap kept). Nothing ships until you pick a level.

**Step 1: make the normal cut juicier (feel, biggest evidence).**
- A short fading blade trail, so a fast swipe is easy to follow.
- Layered cut sounds: transient + body + tail, per material (crisp vegetable, juicy fruit, soft protein, bread), plus plus or minus 0.1 pitch variation; all rendered offline from the recordings the game already ships (`make-combo-hits.py` pattern), credit lines added.
- The pieces of a cut hop, fall, bounce and roll in the main cutting too (Quick Cut already has `fallingHalf`), halves turned to the swipe.
- A short hit-stop on every perfect cut and a slow-motion beat on the dish's last cut, then a freeze-frame flash (the Quick Cut versions, brought over).
- Forgiving catch: confirm the grade tolerance already feels generous; do NOT widen scoring (the rules are frozen), only the visual hit area.

**Step 2: escalation tiers (the brainrot rhythm).** Combo tiers at x5, x10, x20: the board border, the background tint, the music layer and the cut sound step up (calm, spicy, unhinged); a milestone word pops in a few words from a short original list ("CRUNCH!", "SLICE OF LIFE!", "CERTIFIED CHOP", "BONK"). Fever already exists at x10; this builds a visible ladder around it.

**Step 3: personality (the cast reacts).** The six original guest-card characters (Sir Slice and the others from `collection/cast.ts`) peek in a corner of the cutting screen and react with a face and a short line (a few words), and the ingredient gets an optional cartoon face that squeaks as it is cut (recorded, original voice or CC0 sounds only; no meme sound bites). Reuses the Codex art workflow; new art is the biggest cost, so start with 3 reactions (hype, wince, wow).

**Step 4: surprise moments in a dish.** Seeded, score-only, never failing: a golden ingredient (extra points on the screen's score only), a "double speed" belt beat, a giant ingredient; the Quick Cut chaos list (`QUICK_CHAOS`) brought into a few normal steps, off by default in the first 10 levels. No effect on pay or grades.

**Step 5: collect it.** Perfect runs add to the existing chest and Collection Book (cosmetic; splashes, belt themes, guest cards); new here: blade trails and cut-sound packs as chest items. Knife skins stay out (a knife is drawn for the whole game by `knifeProfile.ts`).

**Step 6: look good on camera (the free channel).** The last-cut slow motion and the plating reveal are the clip: no in-game share prompts (YouTube forbids them), but a trailer and Shorts cut from the new moments.

## 5. Guards each step needs

`knife-feel` and `cut-moment` style QA for new tiers; `audio-qa` Y1 (recorded files only) and `AUDIO-CREDITS.md`; `ui-copy-qa` and `task-gating-qa` for every word; `reputation-qa` untouched (no new Reputation); a Reduced-motion and "Calm cuts" browser check; `aspectgames.mjs` and the five phone sizes; `contrast.mjs`; frame time and heap probes (`memprobe.mjs`); preflight; `economy-v2-final-qa` stays green.

## 6. Check the diagnosis first (cheap)

Before building, watch five new players (or yourself with a fresh profile), or run `?feel=` levels back to back, and note: did they cut with energy or with care; when did they look away; which moment made them smile. If the answer is "the cutting is fine but the dishes repeat", Steps 3 to 5 matter more than Step 1.

## 7. Decisions for the developer

1. **Where:** the normal restaurant cutting as well as Quick Cut (my recommendation), or Quick Cut only?
2. **How loud:** default "spicy" for everyone with a "Calm cuts" toggle (recommended), or off by default with an opt-in?
3. **Voices:** original recorded voices and goofy squeaks (commissioned or CC0 and credited), or visual-only reactions? Meme sound clips are out.
4. **Catchphrases:** a short original list written for your approval (I will not use Gen Alpha trademarks or existing meme names).
5. **Cost:** Step 3's new art through Codex, or reuse the six existing cast pictures only.
6. **Build scope:** the YouTube folder only (as the project rules say); the Playgama folder is not touched.

## 8. What this research could not establish

No source measures retention for brainrot features, for slicing games on YouTube Playables, or for sound layering in slicing games. The Fruit Ninja details come from one interview and reviews; the hit-stop and pitch figures are craft advice from blogs. Treat every number as a starting value to tune on a real phone, not a fact.
