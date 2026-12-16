# Reputation bar on the City Ranking card: plan and design (2026-12-16)

Request (developer 2026-12-16, with a reference picture): "plan and design for a reputation bar to see the reputation; it is the points that
determine going up in the restaurant ranking". PLAN ONLY: nothing is built until the developer picks the options in section 6.

## 1. What the game has today

| Where | What it shows | Gap |
|---|---|---|
| Kitchen, top-left card (`Kitchen.tsx` `CityRankBadge`) | "CITY RANKING", `#32 of 50`, title, a 96 x 4 px bar, "5 to pass The Copper Pan", the rival chef's line on a tall window | The bar has NO numbers, is decorative, and is removed under 600 px of height. The word "reputation" does not appear, so the player does not know the points are the thing to raise. |
| Restaurant Progress hero (`CityRanking.tsx` `CityRankHero`) | `#32`, name and points, a gloss bar, "rep / next+1 reputation", an (i) with the ways to earn | Good, but buried one screen away from where the player lives (the Kitchen). |
| After a gain (`ReputationNews.tsx`) | a "+N reputation" pill, a Congratulations card on a climb | The pill does not say where the bar stands afterwards. |

The numbers already exist and are right: `cityRanking(save)` gives `reputation`, `next` (the rival to pass), `fraction` (0 to 1 from the last rival
passed to the next), `needsCampaign`, and `toPass(c)`. A rank goes up only when `reputation` beats the next rival's, so ONE number is the target.

## 2. The idea in one sentence

The bar is the player's REPUTATION points filling toward the NEXT RIVAL's points; when it fills, the rank goes up by one, the bar empties toward the
next rival, and the Congratulations card says who was passed.

## 3. One target, not two (a correction to the reference picture)

The reference shows "2,710 / 3,000 ... +290 to rank up" AND "5 to pass The Copper Pan". In this game those would be two different goals, and a player
cannot tell which one raises the rank. Recommended: ONE goal, the next rival:

- the bar: `2,710 / 2,715` (reputation / the points that beat the rival, `next.reputation + 1`);
- the chip: `+5 to rank up` with an up arrow;
- the line under it: `Next: The Copper Pan`, then the chef's line.

Option B (needs the developer's yes): keep a long bar to the next "Top N" line (`TOP_LINES` 40 / 25 / 10 / 5 / 1) as a second, thin bar
("Top 25 in 7 places"). More to read; not recommended on the Kitchen card, fine on Restaurant Progress.

## 4. Design

### 4.1 Wide layout (landscape Kitchen, Restaurant Progress hero, windows 1.3:1 and wider): the reference picture

```
+------------------------------------------------------------------------------+
| CITY RANKING                                                                 |
| [trophy] #32 of 50  Lightning Chef | (star)  [#### 2,710 / 2,715 ####]  ^ +5 |
|                                    | medal   REPUTATION                to rank up |
| 5 to pass The Copper Pan  |  Chef Etienne: "The Copper Pan has many newcomers..."  |
+------------------------------------------------------------------------------+
```

- Left block: trophy, `#rank of total`, the leading chef title (Caveat, as now).
- Middle block: a round gold medallion with a star (the reputation badge), the bar (the existing `GlossBar`, green fill as in the picture, a number
  inside it), a tiny caption `REPUTATION` so the points have a name.
- Right block: the arrow chip `+N to rank up`.
- Bottom line: the rival to pass and the chef's line (the existing `rivalChefOf`), cut to one line with an ellipsis.

### 4.2 Portrait Kitchen card (the card is about 276 px wide at 360 px; 320 px must also work)

```
CITY RANKING
[trophy] #32 of 50  Lightning Chef
(star) [#### 2,710 / 2,715 ###]
^ +5 to rank up . The Copper Pan
```

- Four short lines, bar full width of the card, number inside the bar, 12 px minimum for the number.
- The rival's chef line only on windows at least 700 px high (as today).
- Under 600 px high (320 x 568): the title and the chef line go; trophy + rank, then the bar with its number, then the chip. Never hide the bar any
  more: it is the point of the card.
- The whole card stays ONE button of at least 48 px (it opens Restaurant Progress / Achievements as now).

### 4.3 States

| State | Bar | Text |
|---|---|---|
| Normal | green, `reputation / next+1` | `+N to rank up`, `Next: <rival>` |
| Very close (N <= 10 % of the gap, or N <= 10) | the fill pulses softly (opacity/transform only, off under reduced motion) | `Only +N to rank up!` |
| Campaign not finished and the next rival is the city's best | gold, full | `Finish all 91 levels to take #1` (points keep counting; no arrow chip) |
| #1 | gold, full, no number to chase | `The city's best restaurant` |
| Before the ranking is news (`RANKING_NEWS_FROM_LEVEL`) | same bar, no chef line | same text; the first services must not announce a climb |
| Just gained points | the fill animates from the old value to the new one while the "+N reputation" pill shows | the pill keeps its text |
| Just passed a rival | the bar fills, flashes, then empties toward the next rival | the existing Congratulations card (unchanged) |

### 4.4 Explaining it

The (i) on the card (the existing `InfoTip` with `REPUTATION_WAYS`) moves onto the Kitchen card as well, so a player who wonders "how do I get
more?" gets the list without leaving the Kitchen. Short game copy rule: the card has numbers and icons only; the explanation stays behind the (i).

### 4.5 Art

- The star medallion: a CSS / SVG gold ring and star, no new image file (no art prompts needed). A painted medallion can replace it later through
  the usual art flow (the developer's Codex pictures); the trophy and laurel emblem already exist (`pieces/trophy`, `pieces/emblem`).
- No emoji as the hero element (the posters quality bar); the trophy stays a painted `PIcon`.

## 5. Build plan

1. `src/game/restaurant/reputationBar.ts` (NEW, pure, no save access): `reputationBar(c: CityRanking, campaignDone: boolean)` returns
   `{ state, fraction, have, goal, toGo, nextName, close }` from `cityRanking(save)`. One place for every card; no duplicated maths.
2. `src/components/kc/common/ReputationBar.tsx` (NEW): the bar, the medallion and the chip, with `variant: "wide" | "compact"`. Uses `GlossBar`.
3. `Kitchen.tsx` `CityRankBadge`: replace the 4 px decorative bar and the "to pass" line with `ReputationBar`; keep the rank, the title and the chef line.
4. `CityRanking.tsx` `CityRankHero`: use the same component so the two cards never disagree.
5. Animation: an in-memory "last shown reputation" (module-level, per session) so the bar animates from the previous value after a gain and does not
   animate on a plain reload. **No save field** (rule D7: nothing is added to the save).
6. Landscape: the wide variant in the Kitchen's landscape HUD (the card is `landx:min-w-[236px]` today; it grows to about 420 px; check it against the
   wallet, gift and kitchen cards).
7. Copy: English only; "Reputation" everywhere (never "Hype").

## 6. Tests

- NEW `scripts/reputation-bar-qa.mts`: the helper for every state in 4.3, `have/goal/toGo` equal `toPass`, the bar never leaves 0..1, #1 and the
  unfinished campaign never show a chip, every level from 1 to 91 on the typical player's curve gives a goal above the points.
- NEW `tools/e2e/reputationbar.mjs`: the card at 320x568, 360x640, 390x844, 430x900, 768x1024 and landscape (844x390, 1280x720): the bar and its number
  are visible and inside the card, no sideways scroll, the card is at least 48 px high, the number matches `toPass`, no console errors.
- UPDATED: the 27 existing tests that read the Kitchen rank card (`kitchen-rank`, "to pass", `rank-next`); the rule changed (the Kitchen card now says
  "+N to rank up"), so they are updated to the new text with the reason in each file, never weakened (rule 8). Known list: `rivals.mjs`,
  `titles.mjs`, `kitchenhud.mjs`, `kitchenfit.mjs`, `restaurantmeasures.mjs`, `restaurantfirstlevels.mjs`, `rival-chefs-qa`,
  `restaurant-city-ranking-qa`, `restaurant-progress-qa` and the others from `grep`.
- Gates: tsc, eslint, prettier on changed files, build, preflight, `layout-fit-qa`, `ui-copy-qa`, `css-scope-qa`.

## 7. What it does NOT change

No reputation value, source, limit or rival threshold (`reputation.ts`, `cityRanking.ts` stay as they are); no money, ledger, wallet or save field;
no new ad. It only shows what is already counted.

## 8. Decisions for the developer

1. One goal (the next rival, recommended) or the two numbers of the reference picture (a Top-N line as a second bar)?
2. The star medallion drawn in code now (recommended) or wait for a painted one?
3. Should the Kitchen card tap open Restaurant Progress (reputation sources and the city guide) instead of Achievements when no money waits?
4. Also show the bar on the Level Complete screen, under the "#50 to #48" row? (a bar that fills right after a service is the strongest "one more
   level" hook; not in the first build unless asked)
