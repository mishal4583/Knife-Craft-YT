import { festivalPrize, NO_REWARD, prizePaid, type FestivalReward } from "@/game/festival/rewards";
import { formatUsd } from "@/game/money";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { SaveData } from "@/game/SaveManager";
import {
  FESTIVAL_EVENTS,
  FESTIVAL_STAGES,
  festivalEvent,
  paceOfStage,
  type FestivalEvent,
} from "@/game/festival/events";
import { festivalStatus } from "@/game/festival/schedule";
import { assistSteps, assistedPace, boostedPace } from "@/game/festival/assist";
import { NO_GAME_ADS, festivalLosses, type GameAdsApi } from "@/game/ads/gameAds";
import { festivalsOf, stageToPlay } from "@/game/festival/state";
import { paceFor } from "@/game/festival/tiers";
import type { Pace } from "@/game/festival/types";
import { FestivalSelect } from "./FestivalSelect";
import { FestivalGame } from "./FestivalGame";
import { warmFestivalById } from "./festivalPreload";
import { festivalListCoach, festivalPoster, festivalPosterDue } from "@/game/poster/posterData";
import { CoachMarks } from "../poster/lazyPoster";
import { offerPoster, warmPoster } from "../poster/posterBus";

/** Whether the list's tutorial overlay was shown this session (session memory only; nothing is saved). */
let coachSeen = false;

/** The developer's preview link: ?festival=<event number> opens its round at once; &stage=<1-3>, or &pace=<1-15> for a row of the pace table. */
export type FestivalPreview = { eventId: string; stage: number; pace: number | null } | null;

type Playing = {
  event: FestivalEvent;
  pace: Pace;
  /** null: a preview at a row of the pace table. */
  stage: number | null;
  attempt: number;
  coach: boolean;
  /** The start card's rewarded helper was taken: this round runs at the boosted pace (once a round). */
  helped?: boolean;
};

/**
 * THE FESTIVAL COMPETITION (developer 2026-11-27; plan: docs/planning/FESTIVAL-COMPETITION-PHASE0-2026-11-27.md): the list of the fifteen festivals,
 * and the round of the one chosen. A finished round is recorded (stars, best score); it pays no money and uses no stock.
 */
export function FestivalScreen({
  save,
  preview,
  onExit,
  onResult,
  ads = NO_GAME_ADS,
}: {
  ads?: GameAdsApi;
  save: SaveData;
  preview: FestivalPreview;
  onExit: () => void;
  onResult: (result: {
    eventId: string;
    score: number;
    stars: number;
    won: boolean;
    stage: number;
  }) => FestivalReward | void;
}) {
  // what the last finished round paid (festival/rewards.ts), for its result card
  const [reward, setReward] = useState<FestivalReward>(NO_REWARD);
  const day = save.business.calendar.businessDay;
  const openStage = (event: FestivalEvent) => stageToPlay(save, event.id, FESTIVAL_STAGES);
  /** After the third stage: when the next festival can be played. */
  const nextNote = (event: FestivalEvent): string => {
    const next = FESTIVAL_EVENTS[event.number];
    if (!next) return "";
    const status = festivalStatus(save, next);
    if (status.state === "services")
      return `${next.name} unlocked! Play it in ${status.left} more ${status.left === 1 ? "service" : "services"}.`;
    return status.state === "open" ? `${next.name} is unlocked.` : "";
  };
  /** The coach teaches the very first stage of the first festival, the first time it is played. */
  const first = (event: FestivalEvent, stage: number | null) =>
    event.number === 1 && stage === 1 && !festivalsOf(save).record[event.id];
  const atStage = (event: FestivalEvent, stage: number): Playing => ({
    event,
    stage,
    // the festival that must be completed gets gentler after a lost round (festival/assist.ts)
    pace: assistedPace(save, event.id, stage, paceOfStage(event, stage)),
    attempt: 0,
    coach: first(event, stage),
  });
  const [playing, setPlaying] = useState<Playing | null>(() => {
    const event = preview ? festivalEvent(preview.eventId) : undefined;
    if (!event?.round) return null;
    if (preview!.pace !== null)
      return { event, pace: paceFor(preview!.pace), stage: null, attempt: 0, coach: false };
    return { ...atStage(event, preview!.stage) };
  });
  // The list's tutorial overlay: due until the player has entered any festival (the festival record), shown once a session. A festival never played shows its
  // poster when its Play is tapped (the poster bus); the first festival's picture is fetched while the list is idle so the poster opens with it.
  const coachMarks = useMemo(() => festivalListCoach(save), [save]);
  const [coachOn, setCoachOn] = useState(() => !coachSeen && coachMarks.length > 0);
  useEffect(() => {
    const first = FESTIVAL_EVENTS.find((e) => festivalPosterDue(save, e));
    if (first) warmPoster(festivalPoster(save, first).hero.file);
  }, [save]);
  // The round's pictures are fetched from the moment the list opens (the festival the player most likely plays next: the first open one never played, else the last
  // open one), and again from the Play tap, so they are here by the time the start card is (developer 2026-12-17: 12 seconds on the live page).
  useEffect(() => {
    const open = FESTIVAL_EVENTS.filter((e) => e.round && festivalStatus(save, e).state === "open");
    const next = open.find((e) => !festivalsOf(save).record[e.id]) ?? open[open.length - 1];
    if (next) void warmFestivalById(next.id);
  }, [save]);
  // a new round gets new customers; the same day and attempt always the same ones
  const rounds = useRef(0);
  const seedFor = (p: Playing) =>
    p.event.number * 100003 +
    (p.pace.tier * 977 + (p.stage ?? 0) * 7919) +
    day * 9176 +
    ((festivalsOf(save).record[p.event.id]?.plays ?? 0) + p.attempt) * 31;
  const [seed, setSeed] = useState(() => (playing ? seedFor(playing) : 0));

  const play = (next: Playing) => {
    rounds.current += 1;
    setSeed(seedFor(next));
    setPlaying(next);
  };

  const go = (event: FestivalEvent) => play(atStage(event, openStage(event)));
  if (!playing)
    return (
      <>
        <FestivalSelect
          save={save}
          onExit={onExit}
          onPlay={(event) => {
            void warmFestivalById(event.id);
            // a festival never played shows its poster once; the button goes on to the start card, the X steps back to the list
            if (
              festivalPosterDue(save, event) &&
              offerPoster({
                data: festivalPoster(save, event),
                kind: "tap",
                onGo: () => go(event),
              })
            )
              return;
            go(event);
          }}
        />
        {coachOn ? (
          <Suspense fallback={null}>
            <CoachMarks
              id="festivals"
              marks={coachMarks}
              onDone={() => {
                coachSeen = true;
                setCoachOn(false);
              }}
            />
          </Suspense>
        ) : null}
      </>
    );
  return (
    <FestivalGame
      // a new round is a new game: nothing of the last one is left over
      key={`${playing.event.id}-${playing.stage}-${playing.pace.tier}-${rounds.current}`}
      event={playing.event}
      pace={playing.pace}
      stage={playing.stage}
      openStage={openStage(playing.event)}
      nextNote={nextNote(playing.event)}
      seed={seed}
      coach={playing.coach}
      reward={reward}
      prizeLine={
        playing.stage === null
          ? ""
          : prizePaid(save, playing.event.id, playing.stage)
            ? "Prize collected"
            : `Prize ${formatUsd(festivalPrize(playing.event.id, playing.stage))}`
      }
      onResult={(r) => {
        const paid = onResult({
          eventId: playing.event.id,
          score: r.score,
          stars: r.stars,
          won: r.won,
          // a stage counts only when it was open (a preview link never skips ahead)
          stage:
            playing.stage !== null && playing.stage <= openStage(playing.event) ? playing.stage : 0,
        });
        setReward(paid ?? NO_REWARD);
      }}
      ads={ads}
      losses={festivalLosses(save, playing.event.id)}
      helped={!!playing.helped}
      eased={playing.stage !== null && assistSteps(save, playing.event.id, playing.stage) > 0}
      onHelp={() =>
        play({
          ...playing,
          // the pace the card showed (with the free help) with the ad's help on top, before the first customer
          pace: boostedPace(playing.pace),
          helped: true,
          coach: false,
        })
      }
      onBoost={() =>
        play({
          ...playing,
          // the stage's pace as it stands now (with the free help), plus the ad's help for this one round
          pace: boostedPace(
            assistedPace(
              save,
              playing.event.id,
              playing.stage ?? 1,
              paceOfStage(playing.event, playing.stage ?? 1),
            ),
          ),
          attempt: playing.attempt + 1,
          coach: false,
          helped: true,
        })
      }
      onAgain={() =>
        play(
          playing.stage === null
            ? { ...playing, attempt: playing.attempt + 1, coach: false }
            : {
                ...atStage(playing.event, playing.stage),
                attempt: playing.attempt + 1,
                coach: false,
              },
        )
      }
      onStage={(stage) => play(atStage(playing.event, stage))}
      onList={() => setPlaying(null)}
      onExit={onExit}
    />
  );
}
