# Retention design: from 14/20 to 20/20 (plan, 2026-12-12)

Status: PLAN. Nothing in section 4 is built yet. It builds on `RETENTION-ROADMAP-2026-12-10.docx` (Batches 0-6), `RETENTION-AUDIT-2026-12-11.md` and today's Quick Cut work
(`QUICK-CUT-PROPER-PLAN-2026-12-12.md`). Outside figures are vendor or tracker claims unless marked otherwise.

## 1. Why it is 14/20, and a fairer re-score
The 14 was my overall judgement. A finer rubric (five criteria, 4 points each) gives **13/20 today**:

| Criterion | Now | What is there | What is missing |
|---|---|---|---|
| A. Measured | 1/4 | Metric definitions written (audit). | No number from the live YouTube build; no analytics channel; baseline empty. Everything below is unproven. |
| B. Same session (the next 60 s) | 3/4 | Next-goal line, comeback preview, Quick Cut "Cut again", mastery steps. | Unproven that players take them. |
| C. Next day | 3/4 | Daily gift, dares, comeback preview, and (today, unreleased) Quick Cut daily challenge + streak. | The streak shows only on the Quick Cut card; nothing at the end of a session says what waits tomorrow. |
| D. Next week | 3/4 | Mastery badges, mementos, festival champion, customer stories, Collection. | No weekly rhythm (no themed week, no set to complete in a week). |
| E. The early valley (services 5-10) | 3/4 | Dares that fit a one-plate day (Batch 2), required mini-games, unlock beats. | Only one activity there (cutting one dish); the valley is not proven shorter. |

20/20 means: **every row 4/4**, and for A that means a real number for each feature, not a belief.

## 2. Hard limits (checked, not assumed)
- **No analytics channel** on this build (`youtubeBridge.ts`; audit finding 11). The game keeps no analytics of its own (project rule).
- **What the platform reports is thin.** Mediacube's own post says publishers had one metric per game, total plays over 7 days, 28 days and all time, until mid-2026; it then added age and country breakdowns, and lists DAU/MAU, unique players, retention curves and crash reports as wanted, not shipped ([Mediacube](https://mediacube.io/en/blog/youtube-playables-updates)). I found no official Google page describing a Playables dashboard, so **day-1 return may simply not be available**.
- **No way to message a player who left** (no push). Every return reason must be found by the player on the platform's own surfaces, so the game's job is to make leaving feel unfinished in a good way, never to nag.
- **Audience may include children.** No timers that punish, no money for streaks, nothing needed from an ad (existing rules: ads optional, no soft-lock).

## 3. What the research supports
- Streaks work through loss aversion ([Mobbin, 859 streak designs](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs)). Duolingo reports that lowering the bar to ONE lesson kept over 40 % more people on a 7-day streak, and that streak freezes were framed as "slack" that motivates ([Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit/)). Those are the company's own tests, not independent studies.
- Critics warn streaks raise today's activity while making tomorrow's drop-out more likely, and suit short bursts better than long-term play ([LogRocket](https://blog.logrocket.com/product-management/streaks-user-retention/), [Yu-kai Chou](https://yukaichou.com/gamification-study/master-the-art-of-streak-design-for-short-term-engagement-and-long-term-success/)).
- Benchmarks (mobile, not Playables): day-1 median about 22 %, top 10 % about 40 %; day-7 about 4 % / 12 %; day-30 about 0.7 % / 4 % (GameAnalytics summary, [gamedevreports](https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game)). Cooking Fever's retention is attributed to daily bonuses, a collection profile and events (App Store changelog, unverified sheet).
- Consequence for us: **the streak must be gentle** (one run keeps it alive; a missed day costs nothing but the number), and it must sit beside a week-scale reason, not replace it.

## 4. The plan, in order

### Phase A. Make retention readable (criterion A) — nothing else is provable without it
1. (YOURS, one message to Mediacube) Ask exactly: do you give per-game day-1 / day-7 / day-30 return, daily active players, unique players, session length, crash reports? Since when? Can you give a level funnel? Write each answer in the audit's baseline table; where the answer is "no", write "not available".
2. (YOURS) Record the baseline from the live build before the next release: plays per day for 28 days, and whatever else answer 1 gives.
3. **One change per release from now on** (the roadmap's own rule, broken on 2026-12-11). With only plays-per-day available, this is the only way to read an effect at all. Each release note names the one change and the date.
4. (NEEDS YOUR APPROVAL, nested save field, rule D7) A **local retention journal** read only through a developer URL (`?journal`): days played, sessions, longest session, services reached, which return hooks were tapped (daily challenge, comeback card, streak). It never leaves the device (no network, no ids, no analytics channel). Use: the five-player watch and your own test phone, so a hook that nobody taps is found before launch. Not a replacement for real numbers.
5. (YOURS) Run a small private test (5-10 people) through YouTube's test tool; fill the watch sheet (where they hesitated, what they did on a second visit the next day).

### Phase B. Next day (criterion C)
1. **Show the streak where the player lives** (Kitchen header chip, "N days"), not only on the Quick Cut card; one chip, short copy (`ui-copy-qa`).
2. **A "tomorrow" line at the end of a session** (closing card or last result): the next unlock, today's daily challenge still open, or the daily gift. Pure function over existing sources (`journey.ts`, `servicesToGo.ts`, `quickCut/progress.ts`); no new save field.
3. **Gentle streak** (needs your decision): one rest day per week that keeps the streak (a "rest day" is earned by playing 3 days in the week), cosmetic only, no money, never bought, never an ad. If you prefer no rest day, the streak simply restarts at 1; nothing is taken away either way.
4. Quick Cut daily challenge: a second reward beyond the number: the day's best stars give the existing once-a-day chest (already the rule); show "chest ready" on the Kitchen tile.

### Phase C. Next week (criterion D)
1. A **weekly theme** every 7 days: a themed week (for example "Soup week") that re-skins Quick Cut's belt and the dares, with a small cosmetic set to complete across the week (Collection items only; the Collection already exists). Content cost is art, not code; reuse the Collection's chest rules (no money, no Reputation).
2. **Set completion** in the Collection Book: "3 of 4 pieces" with the next piece's hint, so a week's play has an end.
3. Mementos for the week (existing memento path): a given item for finishing the theme.

### Phase D. The early valley (criterion E)
1. Put the daily challenge and the weekly theme where services 5-10 feel empty: a Quick Cut card on the Kitchen from Level 5 (not required, never blocks).
2. After release, read the numbers for Levels 5-10 from the funnel answer in Phase A1; if there is no funnel, use the journal (A4) and the watch (A5).
3. Only if the valley still shows a drop: shorten it (fewer required plays before Level 10) as a separate decision; economy rules apply.

### Phase E. Rules that stay
No push or nagging, no streak for sale, no timers that end a game, no ad needed for any return hook, English only, no personal data, the Level Complete card unchanged. Every new hook gets a QA check and a browser check like today's Quick Cut work.

## 5. Targets and gates (my proposals, from the benchmarks above; mark each as unavailable if the platform cannot report it)
| Gate | Target | If missed |
|---|---|---|
| Day-1 return | 30 % or more (median 22 %, top 10 % 40 %) | Fix Phase B before anything else |
| Day-7 return | 10 % or more (median about 4 %, top 12 %) | Fix Phase C |
| Median first session | over 3 minutes | Go back to the first-minute plan |
| Plays per day after a release vs the 28-day baseline | up, and not down on the next release | Roll the release's one change back |
Gate order: A done -> B shipped alone -> read 14 days -> C shipped alone -> read 14 days.

## 6. What I need from you
1. Approve or refuse the nested journal field (A4). Refusing leaves A as "ask Mediacube + private test" only.
2. Decide the rest-day question (B3): yes / no.
3. Send Mediacube the A1 question and write down the answer.
4. Confirm the weekly theme idea (C1) is worth the art cost before I plan its content.

## 7. Open point about today's work
`business.quickCut` (saved best, daily best, streak) is a NEW nested save field. Rule D7 of the retention roadmap says any nested field needs your approval first; the Quick Cut plan listed it, but you did not approve it by name. If you do not want it, it is removed from `progress.ts` and the daily challenge and streak go with it.
