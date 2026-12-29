import { ResultCard } from "@/components/kc/common/ResultCard";
import { toonArt } from "../toon/Toon";
import { ToonDialog, ToonDlgButton } from "../toon/ToonDialog";
import { fitCard } from "../common/useFitScale";
import { useEscapeClose } from "../common/useEscapeClose";
import { FestivalMark } from "../poster/FestivalMark";
import { formatUsd } from "@/game/money";
import type { FestivalReward } from "@/game/festival/rewards";
import { GameAdButton } from "@/components/kc/ads/GameAdButton";
import { NO_GAME_ADS, keepGoingDue, PASS_AFTER_TRIES, type GameAdsApi } from "@/game/ads/gameAds";
import { REQUIRED_FESTIVAL } from "@/game/business/requiredPlays";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { AudioManager } from "@/game/AudioManager";
import { PauseManager } from "@/game/PauseManager";
import { useBoxSize } from "@/components/kc/restaurantMap/restaurantMapWide";
import { useLandscape } from "@/components/kc/game/layoutMode";
import { rivalPortraitPath } from "@/game/chefArt";
import { rivalChefOf } from "@/game/restaurant/rivalChefs";
import { RIVALS } from "@/game/restaurant/cityRanking";
import {
  FESTIVAL_STAGES,
  festivalRound,
  stageIndex,
  stageNews,
  stageWithBurners,
  stageWithFood,
  stageWithPlates,
  type FestivalEvent,
} from "@/game/festival/events";
import {
  accuracyOf,
  act,
  buildingFor,
  cookerOf,
  isRush,
  missingFrom,
  openDishes,
  plateTaker,
  resultOf,
  burnsSoon,
  slotPhase,
  slotProgress,
  addPowerCharge,
  startState,
  tick,
  type RoundResult,
  queueOf,
} from "@/game/festival/kitchen";
import { nextAction } from "@/game/festival/bot";
import { rivalAt, rivalPlan } from "@/game/festival/rival";
import { RESCUE_GAP_MS, RESCUE_MAX, rescueNeeded, type Rescue } from "@/game/festival/rescue";
import type {
  Action,
  CookerId,
  Customer,
  FoodId,
  OrderItem,
  GameEvent,
  Pace,
  PowerId,
  RoundState,
} from "@/game/festival/types";
import { foodAt, placeOf, sortParts } from "@/game/festival/menu";
import { menuOf, type FestivalMenu } from "@/game/festival/menus";
import { FESTIVAL_BAKE_STEPS } from "@/game/howto/gameGuides";
import { festivalProgress, onFestivalProgress, warmFestival } from "./festivalPreload";
import {
  Basket,
  CookwarePicture,
  DishStack,
  DrinkMachine,
  FoodPicture,
  Meat,
  OPEN_SPREAD,
  TrayPicture,
} from "./FestivalFood";
import { machinePicture, mainOf } from "./festivalFoodParts";
import { FOOD_LOOKS } from "./foodLooks";
import {
  FOOD_NAMES,
  PEOPLE,
  OVEN_ART,
  backdropArt,
  STATION_ART,
  TALL_COUNTER_EDGE,
  UI_ART,
  festivalUrl,
  gameUrl,
  moodFor,
  personUrl,
  type Mood,
} from "./festivalArt";
import {
  portraitHeight,
  portraitLayout,
  wideLayout,
  wideWidth,
  type LockedSlot,
  type Rect,
} from "./festivalLayout";
import { StallBack, StallCounter, StallSides } from "./FestivalStall";
import "./festival.css";
import { GameGuide } from "../howto/GameGuide";
import { HelpDisc } from "../howto/HelpDisc";
import { festivalGuideScenes } from "./FestivalGuideScenes";

type Phase = "intro" | "play" | "result";
/** A customer who has just left, drawn for a moment: happily served, or walking off. */
type Ghost = {
  key: number;
  /** Where in the line they stood when they left. */
  place: number;
  id: number;
  look: number;
  mood: Mood;
  text: string;
  sad: boolean;
};

const PAINT_MS = 80;
const GHOST_MS = 1500;
const HINT_MS = 1600;
const SAY_MS = 3200;
const RUSH_BANNER_MS = 2200;
const COACH_ORDERS = 2;

const at = ([x, y, w, h]: Rect): CSSProperties => ({
  position: "absolute",
  left: x,
  top: y,
  width: w,
  height: h,
});

const POWERS: { id: PowerId; name: string; picture: string }[] = [
  { id: "patience", name: "Patience", picture: UI_ART.patience },
  { id: "instant", name: "Cook now", picture: UI_ART.instant },
  { id: "freeze", name: "Freeze", picture: UI_ART.freeze },
];

/** The upright painting is wider than it must be, so its counter's edge can always meet the stage's, with no gap above or below. */
const TALL_MIN_SCALE = 1.11;
function tallBackdrop(counter: number, stage: number): CSSProperties {
  // (big enough that the picture reaches the top of the stage above its counter edge and the foot of it below)
  const k = Math.max(
    TALL_MIN_SCALE,
    counter / (960 * TALL_COUNTER_EDGE),
    (stage - counter) / (960 * (1 - TALL_COUNTER_EDGE)),
  );
  const width = 540 * k;
  const height = 960 * k;
  return { left: (540 - width) / 2, top: counter - TALL_COUNTER_EDGE * height, width, height };
}

/** What a stage adds to the one before, in a few words. */
function newsLine(event: FestivalEvent, stage: number, count = true): string {
  const news = stageNews(event, stage);
  const hot = menuOf(event.id)?.hot ?? "Grill";
  const room = [
    ...(news.grill
      ? [hot === "Grill" ? "another burner" : `more room in the ${hot.toLowerCase()}`]
      : []),
    ...(news.plate ? ["another plate"] : []),
    ...(news.atOnce ? ["a longer queue"] : []),
  ];
  return [
    ...(count ? [`${news.customers} customers`] : []),
    ...(news.foods.length ? [news.foods.map((f) => FOOD_NAMES[f]).join(", ")] : []),
    ...(room.length ? [room.join(", ")] : []),
  ].join(" · ");
}

/** A stage's rival: the chef's first name, the restaurant, the portrait. */
const rivalOf = (id: string) => {
  const chef = rivalChefOf(id);
  return {
    chefName: chef ? `Chef ${chef.chef.split(" ")[0]}` : "The rival",
    stallName: RIVALS.find((r) => r.id === id)?.name ?? "Rival stall",
    portrait: rivalPortraitPath(id),
  };
};

/** One to three kit stars before a goal line (the goal's star count, drawn; never an emoji). */
function Stars({ n }: { n: 1 | 2 | 3 }) {
  return (
    <span className="fest-gstars" aria-label={`${n} star${n > 1 ? "s" : ""}`}>
      {Array.from({ length: n }, (_, k) => (
        <img key={k} src={toonArt("star-sm-gold")} alt="" aria-hidden="true" draggable={false} />
      ))}
    </span>
  );
}

/** A drawn arrow for the stage picker (a text arrow turns into an emoji on some phones). */
function Chevron({ right = false }: { right?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="fest-chevron" aria-hidden="true">
      <path d={right ? "M9 5 L16 12 L9 19" : "M15 5 L8 12 L15 19"} />
    </svg>
  );
}

/** A chef's white hat, beside each stall's score. */
function ChefHat() {
  return (
    <svg viewBox="0 0 24 22" className="fest-hat" aria-hidden="true">
      <path d="M6 12 C1 12 1 4 7 5 C8 0 16 0 17 5 C23 4 23 12 18 12 L18 16 L6 16 Z" fill="#fff" />
      <rect x="6" y="16.5" width="12" height="4" rx="1" fill="#fff" />
    </svg>
  );
}

/** What the coach says about the tap the simulated player would make (the first play only). */
function coachText(action: Action, state: RoundState, menu: FestivalMenu): string {
  if (action.kind === "tray")
    return action.item === menu.base.id
      ? `Tap the ${menu.base.name.toLowerCase()}`
      : menu.mains.some((m) => m.id === action.item)
        ? `Tap ${FOOD_NAMES[action.item]!.toLowerCase()} to ${menu.hot === "Grill" ? "grill" : "cook"} it`
        : action.item === menu.side.id
          ? `Tap ${menu.side.name.toLowerCase()} to cook them`
          : `Add ${FOOD_NAMES[action.item]!.toLowerCase()}`;
  if (action.kind === "cooker") {
    const slot = state.cookers[action.cooker]?.[action.slot];
    if (!slot) return action.cooker === "drink" ? "Tap to pour the drink" : "Tap to start cooking";
    if (action.cooker === "grill") return `Ready! Tap it onto the ${menu.base.name.toLowerCase()}`;
    return `Ready! Tap to serve the ${FOOD_NAMES[slot.item]!.toLowerCase()}`;
  }
  if (action.kind === "plate")
    return plateTaker(state, action.plate) ? `Tap the ${menu.dish} to serve it` : "Tap this plate";
  return "Bin it";
}

/**
 * ONE FESTIVAL ROUND (developer 2026-11-27): the customers and what they want, our stall's kitchen, the rival's score beside ours. All the rules are
 * `game/festival`; this draws them, reads the taps and counts the time. The round waits while paused, while the platform or an ad pauses the game
 * (PauseManager) and until Start. It moves no money.
 */
export function FestivalGame({
  event,
  pace,
  stage,
  openStage,
  nextNote,
  seed,
  coach,
  onResult,
  onAgain,
  onStage,
  onList,
  onExit,
  ads = NO_GAME_ADS,
  losses = 0,
  reward,
  prizeLine = "",
  onBoost,
  onHelp,
  helped = false,
  eased = false,
}: {
  /** The optional rewarded offers on a lost round (ads/gameAds.ts), the required festival's failed rounds, and the boosted replay. */
  ads?: GameAdsApi;
  losses?: number;
  /** What the finished round paid, and the stage's prize line for the card before it. */
  reward?: FestivalReward;
  prizeLine?: string;
  onBoost?: () => void;
  /** The start card's "start with a helper" (ads/gameAds.ts `festival_helper`): this round at the boosted pace. `helped`: it already is. */
  onHelp?: () => void;
  helped?: boolean;
  /** The free help after a lost round is on for this stage (festival/assist.ts). */
  eased?: boolean;
  event: FestivalEvent;
  /** The pace it is played at (the stage's, or the developer's preview). */
  pace: Pace;
  /** The stage being played (null: a preview at a row of the pace table), and the highest one the player may choose. */
  stage: number | null;
  openStage: number;
  /** Shown when the third stage is won: when the next festival opens. */
  nextNote: string;
  /** Plays another stage (an earlier one again, or the next one just opened). */
  onStage: (stage: number) => void;
  seed: number;
  /** The first play of the first festival: point at what to tap for the first customers. */
  coach: boolean;
  onResult: (result: RoundResult) => void;
  onAgain: () => void;
  onList: () => void;
  onExit: () => void;
}) {
  const round = useMemo(() => festivalRound(event, seed, pace)!, [event, seed, pace]);
  const menu = menuOf(event.id)!;
  const rival = useMemo(() => rivalPlan(round, seed), [round, seed]);
  const rivalId = event.rivals[stageIndex(stage)];
  const { chefName, stallName, portrait } = rivalOf(rivalId);
  const lines = event.lines![stageIndex(stage)];
  /** The stage after this one, when there is one. */
  const after = stage !== null && stage < FESTIVAL_STAGES ? stage + 1 : null;

  const wide = useLandscape();
  const boxRef = useRef<HTMLDivElement>(null);
  const box = useBoxSize(boxRef, true);
  const counts = {
    atOnce: round.pace.atOnce,
    grill: cookerOf(round.kitchen, "grill")!.slots,
    plates: round.kitchen.plates,
    trays: round.kitchen.trays.length,
    // (the layouts know the counter's places by the Burger Festival's foods: each menu's food stands in its role's place)
    trayItems: round.kitchen.trays.map((t) => placeOf(menu, t.item)),
    drinks: cookerOf(round.kitchen, "drink")!.slots,
    oven: menu.hot === "Oven",
  };
  /** The festival's own background. */
  const place = backdropArt(menu.id);
  const layout = wide
    ? wideLayout(counts, wideWidth(box.w, box.h))
    : portraitLayout(counts, portraitHeight(box.w, box.h));
  const scale = box.w > 0 ? Math.min(box.w / layout.w, box.h / layout.h) : 0;
  /** How far the window reaches past each side of the stage, in stage units: the stall's edges and corner things go out there. */
  const margin = scale > 0 ? Math.max(0, (box.w / scale - layout.w) / 2) : 0;

  const [phase, setPhase] = useState<Phase>("intro");
  /**
   * The picture guide: over the board when the very first festival round starts, and from the ? button (the intro and the pause card). A round that is running is
   * held by PauseManager meanwhile, and only a hold the guide took is lifted by it.
   */
  const [guide, setGuide] = useState(false);
  const guideHeld = useRef(false);
  const openGuide = () => {
    if (phaseRef.current === "play" && !PauseManager.isPaused()) {
      guideHeld.current = true;
      PauseManager.pause();
    }
    setGuide(true);
  };
  const closeGuide = () => {
    setGuide(false);
    if (guideHeld.current) PauseManager.resume();
    guideHeld.current = false;
  };
  const openGuideRef = useRef(openGuide);
  openGuideRef.current = openGuide;
  const guideAsked = useRef(false);
  useEffect(() => {
    if (phase !== "play" || !coach || guideAsked.current) return;
    guideAsked.current = true;
    openGuideRef.current();
  }, [phase, coach]);
  useEffect(
    () => () => {
      if (guideHeld.current) PauseManager.resume();
      guideHeld.current = false;
    },
    [],
  );
  const [view, setView] = useState<RoundState>(() => startState(round));
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(() => PauseManager.isPaused());
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [hint, setHint] = useState("");
  const [says, setSays] = useState("");
  /** The final rush has just begun: its banner. */
  const [rushOn, setRushOn] = useState(false);
  /** The star saver (festival/rescue.ts): the round waits while its card is up. */
  const [rescue, setRescue] = useState<(Rescue & { ad: boolean; first: boolean }) | null>(null);
  const rescueRef = useRef({ shown: 0, at: -Infinity, adShown: false });
  const [shake, setShake] = useState(0);
  const [result, setResult] = useState<RoundResult | null>(null);

  const stateRef = useRef(view);
  const phaseRef = useRef<Phase>("intro");
  const stoppedRef = useRef(true);
  const looksRef = useRef(new Map<number, number>());
  const timers = useRef<number[]>([]);
  const hintTimer = useRef(0);
  const sayTimer = useRef(0);
  const ghostKey = useRef(0);
  const rivalSaidRef = useRef({ ahead: false, passed: false, slipAt: -1, wasBehind: false });
  const reportedRef = useRef(false);

  const later = useCallback((run: () => void, ms: number) => {
    const id = window.setTimeout(run, ms);
    timers.current.push(id);
    return id;
  }, []);
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  useEffect(() => PauseManager.subscribe(setHeld), []);
  useEffect(() => {
    stoppedRef.current = paused || held || rescue !== null || phase !== "play";
  }, [paused, held, rescue, phase]);
  // The pictures come before the first customer (festivalPreload.ts: usually already fetched while the list and the poster were open): the start card waits for them,
  // for 20 seconds at most, so a slow line never keeps the player out of a round.
  const [artDone, setArtDone] = useState(() => festivalProgress(menu) >= 1);
  const [artLeft, setArtLeft] = useState(() => 1 - festivalProgress(menu));
  const [startWanted, setStartWanted] = useState(false);
  useEffect(() => {
    let live = true;
    const settle = () => {
      if (live) {
        setArtDone(true);
        setArtLeft(0);
      }
    };
    const cap = window.setTimeout(settle, 20000);
    const tick = () => live && setArtLeft(1 - festivalProgress(menu));
    const off = onFestivalProgress(menu, tick);
    void warmFestival(menu).then(() => {
      window.clearTimeout(cap);
      settle();
    });
    return () => {
      live = false;
      window.clearTimeout(cap);
      off();
    };
  }, [menu]);

  const say = useCallback(
    (text: string) => {
      setSays(text);
      window.clearTimeout(sayTimer.current);
      sayTimer.current = later(() => setSays(""), SAY_MS);
    },
    [later],
  );

  /** A face no waiting customer is wearing. */
  const lookFor = useCallback((id: number, present: readonly Customer[]) => {
    const worn = new Set(present.map((c) => looksRef.current.get(c.id)));
    let look = id % PEOPLE.length;
    for (let k = 0; k < PEOPLE.length && worn.has(look); k++) look = (look + 1) % PEOPLE.length;
    looksRef.current.set(id, look);
    return look;
  }, []);

  const take = useCallback(
    (events: readonly GameEvent[], state: RoundState) => {
      for (const e of events) {
        if (e.type === "arrive") {
          lookFor(
            e.id,
            state.customers.filter((c) => c.id !== e.id),
          );
          if (isRush(round, e.id) && !isRush(round, e.id - 1)) {
            setRushOn(true);
            later(() => setRushOn(false), RUSH_BANNER_MS);
            AudioManager.playSfx("festGo");
          } else AudioManager.playSfx("bell");
        } else if (e.type === "served" || e.type === "left") {
          const key = ++ghostKey.current;
          const sad = e.type === "left";
          // those who came before them are still ahead of that spot
          const place = state.customers.filter((c) => c.id < e.id).length;
          setGhosts((g) => [
            ...g.filter((x) => x.id !== e.id),
            {
              key,
              place,
              id: e.id,
              look: looksRef.current.get(e.id) ?? 0,
              mood: sad ? "impatient" : "excited",
              text:
                e.type === "left" ? "Too slow!" : `${e.close ? "Just in time! " : ""}+${e.points}`,
              sad,
            },
          ]);
          later(() => setGhosts((g) => g.filter((x) => x.key !== key)), GHOST_MS);
          AudioManager.playSfx(
            sad ? "sortWrong" : e.combo >= 5 ? "festHot" : e.combo > 1 ? "sortCombo" : "coin",
          );
        } else if (e.type === "delivered") AudioManager.playSfx("sortPlace");
        else if (e.type === "ready") AudioManager.playSfx("sortTick");
        else if (e.type === "warn") AudioManager.playSfx(e.last ? "festTimerFast" : "festTimer");
        else if (e.type === "burnt") AudioManager.playSfx("sortWrong");
        else if (e.type === "placed") AudioManager.playSfx("sortPick");
        else if (e.type === "cooking")
          AudioManager.playSfx(
            e.cooker === "grill" ? "festGrill" : e.cooker === "fryer" ? "festFry" : "festPour",
          );
        else if (e.type === "binned") AudioManager.playSfx("crateUndo");
        else if (e.type === "power")
          AudioManager.playSfx(
            e.power === "patience"
              ? "festPatience"
              : e.power === "instant"
                ? "festInstant"
                : "crateFreeze",
          );
        else if (e.type === "hint") {
          setHint(e.text);
          setShake((n) => n + 1);
          window.clearTimeout(hintTimer.current);
          hintTimer.current = later(() => setHint(""), HINT_MS);
          AudioManager.playSfx("tap");
        }
      }
    },
    [later, lookFor, round],
  );

  const finish = useCallback(
    (state: RoundState) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      const done = resultOf(round, state, rival.final);
      onResult(done);
      // the last customer's thanks first, then the result
      later(() => {
        phaseRef.current = "result";
        setPhase("result");
        setResult(done);
        AudioManager.playSfx(done.won ? "gameWin" : "gameLose");
      }, 900);
    },
    [later, onResult, rival.final, round],
  );

  // the clock
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let painted = 0;
    const loop = (now: number) => {
      // a slow or hidden tab never makes the food jump
      const dt = Math.min(100, now - last);
      last = now;
      if (!stoppedRef.current && !stateRef.current.done) {
        const step = tick(round, stateRef.current, dt);
        stateRef.current = step.state;
        if (step.events.length) take(step.events, step.state);
        if (step.events.length || now - painted > PAINT_MS) {
          painted = now;
          setView(step.state);
        }
        if (step.state.done) finish(step.state);
        else saveStarRef.current(step.state);
        // food on the heat sizzles (developer 2026-12-07): the bed lives only while this is called, so a pause or the round's end stops it by itself
        const heating = sizzlingOn(menu, step.state);
        if (heating > 0) AudioManager.washStroke("sizzle", Math.min(1, 0.35 + heating * 0.2));
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [round, take, finish, menu]);

  // what the rival says as the race goes
  const rivalNow = view.done
    ? { score: rival.final, orders: round.orders.length, at: 0, slip: false }
    : rivalAt(rival, view.now);
  useEffect(() => {
    if (phase !== "play") return;
    const said = rivalSaidRef.current;
    if (rivalNow.slip && said.slipAt !== rivalNow.at) {
      said.slipAt = rivalNow.at;
      say(lines.slip);
      AudioManager.playSfx("festSelect");
    } else if (rivalNow.score > view.score) {
      said.wasBehind = true;
      if (!said.ahead && view.now > 8000) {
        said.ahead = true;
        say(lines.ahead);
        AudioManager.playSfx("festRivalAhead");
      }
    } else if (said.wasBehind && !said.passed && view.score > rivalNow.score) {
      said.passed = true;
      say(lines.passed);
      AudioManager.playSfx("sortCombo");
    }
  }, [phase, rivalNow.at, rivalNow.score, rivalNow.slip, view.score, view.now, say, lines]);

  // The prize and Hype of a won round are heard once, after the win sound (a first champion gets the fanfare).
  const paidRef = useRef(false);
  useEffect(() => {
    if (phase !== "result") {
      paidRef.current = false;
      return;
    }
    if (paidRef.current || !result?.won || !reward || !(reward.prize || reward.hype)) return;
    paidRef.current = true;
    const champion = reward.hype >= 20;
    later(() => AudioManager.playSfx(champion ? "festChampion" : "festPrize"), 700);
  }, [phase, result, reward, later]);

  const tap = useCallback(
    (action: Action) => {
      if (stoppedRef.current) return;
      const before = stateRef.current;
      const step = act(round, stateRef.current, action);
      stateRef.current = step.state;
      take(step.events, step.state);
      if (!step.events.length && action.kind === "plate" && step.state.selected !== before.selected)
        AudioManager.playSfx("festSelect");
      setView(step.state);
      if (step.state.done) finish(step.state);
    },
    [round, take, finish],
  );

  /**
   * A used-up power-up bought back with an ad (developer 2026-12-20, `festival_power`): once per power-up a round, never in the coached first round
   * nor on the required festival's first try (no ad for the first play of a required game). The ad gives the charge; the player taps it as usual.
   */
  const refilledRef = useRef<Set<PowerId>>(new Set());
  const [refilling, setRefilling] = useState(false);
  const refillOpen = (id: PowerId): boolean =>
    phase === "play" &&
    stage !== null &&
    !coach &&
    !refilling &&
    !refilledRef.current.has(id) &&
    (event.id !== REQUIRED_FESTIVAL.id || losses > 0) &&
    ads.offer("festival_power");
  const refill = async (id: PowerId) => {
    if (refilling) return;
    setRefilling(true);
    const result = await ads.watch("festival_power");
    setRefilling(false);
    if (result !== "ok") return;
    refilledRef.current.add(id);
    stateRef.current = addPowerCharge(stateRef.current, id);
    setView(stateRef.current);
  };

  // THE STAR SAVER (developer 2026-12-24): as a customer about to leave would take the third star, the round pauses and shows what a booster can do. With none left it
  // offers an ad for one (opt-in, once a round, the same rules as a refill: never the coached round or the required festival's first try).
  const saveStar = (state: RoundState) => {
    const past = rescueRef.current;
    if (state.now - past.at < RESCUE_GAP_MS) return;
    const need = rescueNeeded(round, state);
    // (with no booster left only the ad could help, and that has its own one pause a round)
    if (!need || (need.powers.length > 0 ? past.shown >= RESCUE_MAX : past.adShown)) return;
    const ad =
      need.powers.length === 0 &&
      stage !== null &&
      !coach &&
      !refilling &&
      (event.id !== REQUIRED_FESTIVAL.id || losses > 0) &&
      ads.offer("festival_rescue");
    if (!need.powers.length && !ad) return;
    rescueRef.current = {
      shown: past.shown + (ad ? 0 : 1),
      at: state.now,
      adShown: past.adShown || ad,
    };
    stoppedRef.current = true;
    setView(state);
    setRescue({ ...need, ad, first: past.shown === 0 && !ad });
    AudioManager.playSfx("festRivalAhead");
  };
  const saveStarRef = useRef(saveStar);
  saveStarRef.current = saveStar;
  const spendPower = (power: PowerId) => {
    const step = act(round, stateRef.current, { kind: "power", power });
    stateRef.current = step.state;
    take(step.events, step.state);
    setView(step.state);
    setRescue(null);
  };

  const start = () => {
    refilledRef.current = new Set();
    rescueRef.current = { shown: 0, at: -Infinity, adShown: false };
    // a Start tapped while the pictures are still arriving begins the round the moment they are here
    if (!artDone) {
      setStartWanted(true);
      return;
    }
    phaseRef.current = "play";
    stoppedRef.current = held || paused;
    setPhase("play");
    AudioManager.playSfx("festGo");
  };
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (startWanted && artDone) {
      setStartWanted(false);
      startRef.current();
    }
  }, [startWanted, artDone]);
  /** A button press, heard (the stage list, pause and result buttons were silent). */
  const ui = (fn: () => void) => () => {
    AudioManager.playSfx("tap");
    fn();
  };

  const coachAction =
    coach && phase === "play" && view.served < COACH_ORDERS ? nextAction(round, view) : null;
  const coached = (a: Action) =>
    !!coachAction &&
    coachAction.kind === a.kind &&
    (a.kind === "bin" ||
      (a.kind === "tray" && coachAction.kind === "tray" && coachAction.item === a.item) ||
      (a.kind === "plate" && coachAction.kind === "plate" && coachAction.plate === a.plate) ||
      (a.kind === "cooker" &&
        coachAction.kind === "cooker" &&
        coachAction.cooker === a.cooker &&
        coachAction.slot === a.slot));
  /** The coach's ring and pointing hand, over the box the next tap should go to. */
  const ring = (a: Action) =>
    coached(a) ? (
      <>
        <span aria-hidden="true" className="fest-coach" data-testid="fest-coach" />
        <img src={festivalUrl(UI_ART.hand)} alt="" className="fest-hand" />
      </>
    ) : null;

  const stopped = paused || held || rescue !== null;
  // whose dish is on which plate, and what the plate in hand (else the front customer) still needs: the ticks, the plates' numbers and the glowing trays
  const builds = buildingFor(round.kitchen, view);
  const waitingDishes = openDishes(round.kitchen, view);
  const focus = waitingDishes.find((d) =>
    builds.some(
      (b) => b.plate === view.selected && b.customer.id === d.customer.id && b.at === d.at,
    ),
  );
  const focusDish =
    focus ?? waitingDishes.find((d) => d.customer.id === queueOf(view.customers)[0]?.id);
  const focusBuild = builds.find(
    (b) => b.customer.id === focusDish?.customer.id && b.at === focusDish?.at,
  );
  const cookingNow = Object.values(view.cookers).flatMap((slots) =>
    slots.flatMap((s) => (s && !s.dish ? [s.item] : [])),
  );
  const glowing = new Set<FoodId>();
  if (focusDish && phase === "play" && !coach) {
    // (one on the heat covers one of what is missing, not all of it: a double patty still glows while the first cooks)
    const onHeat = [...cookingNow];
    for (const item of missingFrom(
      focusBuild ? view.plates[focusBuild.plate]! : [],
      focusDish.parts,
    )) {
      const k = onHeat.indexOf(item);
      if (k >= 0) onHeat.splice(k, 1);
      else glowing.add(item);
    }
  }
  /** What is already made of a customer's dish: on its plate, or all of it when it is baking. */
  const madeOf = (customer: Customer, k: number): readonly FoodId[] | "all" => {
    const build = builds.find((b) => b.customer.id === customer.id && b.at === k);
    if (build) return view.plates[build.plate]!.map((p) => p.item);
    return waitingDishes.some((d) => d.customer.id === customer.id && d.at === k) ? [] : "all";
  };
  const accuracy = Math.round(accuracyOf(view) * 100);
  const best = Math.max(1, view.score, rival.final);

  // THE LINE (bug report 2026-11-29): everyone comes in from the RIGHT, stands in the order they came (the first at the left) and leaves to the
  // LEFT. How far off screen each walk starts or ends, in stage units.
  const enterFrom = ([x]: Rect) => layout.w + margin - x + 8;
  const exitTo = ([x, , w]: Rect) => -(x + w + margin + 8);
  const line = queueOf(view.customers);
  const walking = (style: CSSProperties, from: number) =>
    ({ ...style, "--walk": `${Math.round(from)}px` }) as CSSProperties;

  /** One place on a cooker: what is in it, how far it is, and the badge that says what to do. */
  const spot = (cooker: CookerId, i: number, rect: Rect, food?: Rect) => {
    const def = cookerOf(round.kitchen, cooker)!;
    const slot = view.cookers[cooker]?.[i] ?? null;
    const phaseNow = slot ? slotPhase(def, slot) : null;
    const progress = slot ? slotProgress(def, slot) : 0;
    const last = !!slot && burnsSoon(def, slot);
    const machine = cooker === "drink" ? def.perSlot![i]! : null;
    const name = machine
      ? `${FOOD_NAMES[machine]} machine`
      : cooker === "fryer"
        ? `${menu.fry} ${i + 1}`
        : `${menu.hot} ${i + 1}`;
    const stateText = !slot
      ? "empty"
      : `${slot.dish ? menu.dish : FOOD_NAMES[slot.item]} ${phaseNow === "over" ? "overcooked" : phaseNow}`;
    const press = () => tap({ kind: "cooker", cooker, slot: i });
    const marks = (
      <>
        {slot && phaseNow === "cooking" ? (
          <span aria-hidden="true" className="fest-meter">
            <span style={{ transform: `scaleX(${progress})` }} />
          </span>
        ) : null}
        {slot && phaseNow === "ready" && Number.isFinite(def.readyMs) ? (
          <span aria-hidden="true" className="fest-meter fest-meter-ready">
            <span style={{ transform: `scaleX(${progress})` }} />
          </span>
        ) : null}
        {slot && phaseNow === "over" ? (
          <span aria-hidden="true" className="fest-meter fest-meter-over">
            <span style={{ transform: `scaleX(${progress})` }} />
          </span>
        ) : null}
        {slot && phaseNow === "ready" ? (
          <img src={festivalUrl(UI_ART.ready)} alt="" className="fest-badge fest-badge-ready" />
        ) : null}
        {last ? <span aria-hidden="true" className="fest-alarm" data-testid="fest-alarm" /> : null}
        {slot && phaseNow === "over" ? (
          <img
            src={festivalUrl(UI_ART.warning)}
            alt=""
            className={`fest-badge fest-badge-over${last ? " fest-badge-last" : ""}`}
          />
        ) : null}
        {slot && phaseNow === "burnt" ? (
          <>
            <img src={festivalUrl(UI_ART.smoke)} alt="" className="fest-smoke" />
            <img src={festivalUrl(UI_ART.trash)} alt="" className="fest-badge fest-badge-burnt" />
          </>
        ) : null}
        {ring({ kind: "cooker", cooker, slot: i })}
      </>
    );
    return (
      <button
        key={`${cooker}-${i}`}
        type="button"
        data-testid={`fest-${cooker}-${i}`}
        data-phase={phaseNow ?? "empty"}
        data-item={slot?.item}
        data-dish={slot?.dish?.map((p) => p.item).join("+")}
        aria-label={`${name}: ${stateText}`}
        onPointerDown={(e) => {
          e.preventDefault();
          press();
        }}
        onClick={(e) => e.detail === 0 && press()}
        className={`fest-station fest-${cooker}`}
        style={at(rect)}
      >
        {food ? (
          // the grill: the box is a quarter of the grill's picture, the meat lies on its painted ring
          <span
            className="fest-onring"
            style={at([food[0] - rect[0], food[1] - rect[1], food[2], food[3]])}
          >
            {slot?.dish ? (
              // a pizza in the oven: pale going in, golden when it is ready, charred if it is left
              <DishStack
                parts={sortParts(
                  slot.dish.map((p) => p.item),
                  menu,
                )}
                className={`fest-inoven fest-inoven-${phaseNow}`}
              />
            ) : slot ? (
              <>
                {COOKWARE[menu.hot] ? <CookwarePicture kind={COOKWARE[menu.hot]!} /> : null}
                <Meat item={slot.item} phase={phaseNow!} progress={progress} />
              </>
            ) : null}
            {marks}
          </span>
        ) : machine ? (
          <>
            <DrinkMachine
              drink={machine}
              place={i}
              pouring={!!slot}
              phase={phaseNow}
              progress={progress}
            />
            <span className="fest-tray-name">{FOOD_NAMES[machine]}</span>
            {marks}
          </>
        ) : (
          <>
            <img src={festivalUrl(STATION_ART.fryer)} alt="" className="fest-fryer-pic" />
            {slot ? (
              <Basket
                item={slot.item}
                phase={phaseNow!}
                progress={progress}
                className="fest-basket"
              />
            ) : (
              <span className="fest-tray-name">{menu.fry}</span>
            )}
            {marks}
          </>
        )}
      </button>
    );
  };

  return (
    <div
      ref={boxRef}
      className="fest-root"
      data-testid="festival-game"
      data-event={event.id}
      data-tier={pace.tier}
      data-stage={stage ?? undefined}
      data-rival-id={rivalId}
      data-phase={phase}
      data-paused={stopped || undefined}
      data-served={view.served}
      data-lost={view.lost}
      data-score={view.score}
      data-rival={rivalNow.score}
    >
      <img
        src={festivalUrl(layout.wide ? place.wide : place.tall)}
        alt=""
        className={`fest-backdrop ${layout.wide ? "fest-backdrop-wide" : ""}`}
      />
      {scale > 0 ? (
        <div
          className={`fest-stage ${layout.wide ? "fest-wide" : "fest-tall"}${!layout.wide && counts.trays > 9 ? " fest-crowded" : ""}`}
          data-testid="fest-stage"
          style={{
            width: layout.w,
            height: layout.h,
            transform: `translate(-50%, -50%) scale(${scale})`,
          }}
        >
          {layout.wide ? null : (
            <img
              src={festivalUrl(place.tall)}
              alt=""
              className="fest-scene"
              style={tallBackdrop(layout.counter, layout.h)}
              data-testid="fest-scene"
            />
          )}
          <StallBack layout={layout} margin={margin} />

          {/* the customers, behind the counter, in the order they came: in from the right, up the line, out to the left */}
          {line.map((customer, place) => {
            const seat = layout.seats[place];
            if (!seat) return null;
            const left = customer.patience / customer.max;
            const shape = needShape(
              needsOf(customer.wants).map((c) => FOOD_NAMES[c.item]!),
              seat.bubble[2],
              seat.bubble[3],
              layout.wide,
              customer.wants.filter((w) => w.item.kind === "side").length,
            );
            return (
              <div key={`customer-${customer.id}`}>
                <img
                  src={personUrl(looksRef.current.get(customer.id) ?? customer.id, moodFor(left))}
                  alt=""
                  draggable={false}
                  className="fest-person fest-arrive fest-inline"
                  data-testid="fest-customer"
                  data-id={customer.id}
                  style={walking(at(seat.person), enterFrom(seat.person))}
                />
                <div
                  key={`bubble-${customer.id}`}
                  className={`fest-bubble fest-pop fest-order ${customer.wants.length > 1 ? "fest-multi" : ""} ${place === 0 ? "fest-first" : ""}`}
                  data-testid="fest-bubble"
                  data-seat={place}
                  data-id={customer.id}
                  data-order={customer.wants
                    .map(
                      (w) =>
                        `${w.done ? "done:" : ""}${w.item.kind === "dish" ? w.item.parts.join("+") : w.item.item}`,
                    )
                    .join(",")}
                  aria-label={`Customer ${place + 1} in line wants ${customer.wants
                    .filter((w) => !w.done)
                    .map((w) =>
                      w.item.kind === "dish"
                        ? `a ${menu.dish} with ${w.item.parts
                            .slice(1)
                            .map((p) => FOOD_NAMES[p]!.toLowerCase())
                            .join(", ")}`
                        : FOOD_NAMES[w.item.item]!.toLowerCase(),
                    )
                    .join(" and ")}`}
                  role="img"
                  data-rows={shape.rows}
                  data-dense={shape.dense || undefined}
                  data-roomy={shape.roomy || undefined}
                  data-tight={shape.tight || undefined}
                  data-narrow={shape.big?.narrow || undefined}
                  style={
                    {
                      ...at(seat.bubble),
                      "--pw": Math.round(shape.panel),
                      "--cols": shape.cols,
                      ...(shape.big
                        ? {
                            "--pic": `${shape.big.pic}px`,
                            "--pich": `${shape.big.picH}px`,
                            "--nf": `${shape.big.nameFont}px`,
                            "--cf": `${shape.big.countFont}px`,
                            "--dh": `${shape.big.dishH}px`,
                            "--dw": `${shape.big.dishW}px`,
                            "--sw": `${shape.big.sideW}px`,
                          }
                        : {}),
                    } as CSSProperties
                  }
                >
                  {/* the place in line, and the main in words (the same word as on its pan) */}
                  <b className="fest-place" data-testid="fest-place" aria-hidden="true">
                    {place + 1}
                  </b>
                  {customer.wants.map((w, k) => {
                    const main = w.item.kind === "dish" ? mainOf(menu, w.item.parts) : null;
                    return main ? (
                      <span
                        key={k}
                        className={`fest-mainname ${w.done ? "fest-mainname-done" : ""}`}
                        data-testid="fest-main"
                        data-main={main.id}
                      >
                        {main.label}
                      </span>
                    ) : null;
                  })}
                  {/* the dish (and any side) as the pictures they are, then what to put in it: each ingredient's picture, name and count */}
                  <div
                    className={`fest-wants fest-wants-${customer.wants.filter((w) => w.item.kind === "side").length}`}
                  >
                    {customer.wants.map((w, k) =>
                      w.item.kind === "dish" ? (
                        <div
                          key={k}
                          className={`fest-want fest-want-dish ${w.done ? "fest-done" : ""}`}
                        >
                          <DishStack parts={w.item.parts} lid className="fest-want-burger" />
                        </div>
                      ) : (
                        <div
                          key={k}
                          className={`fest-want fest-want-side ${w.done ? "fest-done" : ""}`}
                        >
                          <FoodPicture item={w.item.item} className="fest-want-pic" />
                        </div>
                      ),
                    )}
                  </div>
                  <div className="fest-need" data-testid="fest-need">
                    <span className="fest-need-title">Ingredients Required</span>
                    <div className="fest-need-grid" data-rows={shape.rows}>
                      {needsOf(customer.wants, (k) => madeOf(customer, k)).map(
                        (need, cellIndex) => (
                          <span
                            key={need.key}
                            className={`fest-need-cell ${need.done ? "fest-done" : ""}`}
                            data-testid="fest-need-cell"
                            data-item={need.item}
                            data-made={need.made || undefined}
                            style={
                              shape.widths
                                ? { width: Math.floor(shape.widths[cellIndex]!) }
                                : undefined
                            }
                          >
                            <FoodPicture item={need.item} className="fest-need-pic" />
                            <FitName name={FOOD_NAMES[need.item]!} />
                            <b className="fest-need-n">×{need.left || need.n}</b>
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                  <Hearts left={left} />
                  {view.frozenMs > 0 ? (
                    <span aria-hidden="true" className="fest-frozen">
                      ❄
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
          {ghosts.map((ghost) => {
            const seat = layout.seats[ghost.place] ?? layout.seats[0]!;
            return (
              <div
                key={ghost.key}
                className="fest-ghost"
                style={at(seat.person)}
                aria-hidden="true"
              >
                <img
                  src={personUrl(ghost.look, ghost.mood)}
                  alt=""
                  className="fest-person fest-leaving"
                  data-testid="fest-leaving"
                  style={walking({}, exitTo(seat.person))}
                />
                <span className={`fest-float ${ghost.sad ? "sad" : ""}`}>{ghost.text}</span>
              </div>
            );
          })}

          <StallSides layout={layout} margin={margin} name={event.name} menu={menu} />
          <StallCounter layout={layout} margin={margin} />

          {/* the kitchen */}
          {layout.drink.map((rect, i) => spot("drink", i, rect))}
          {layout.fryer.map((rect, i) => spot("fryer", i, rect))}
          <button
            type="button"
            data-testid="fest-bin"
            aria-label="Bin the chosen plate"
            onPointerDown={(e) => {
              e.preventDefault();
              tap({ kind: "bin" });
            }}
            onClick={(e) => e.detail === 0 && tap({ kind: "bin" })}
            className="fest-station fest-binbtn"
            style={at(layout.bin)}
          >
            <img src={festivalUrl(STATION_ART.bin)} alt="" className="fest-bin-pic" />
            <span className="fest-tray-name">Bin</span>
            {ring({ kind: "bin" })}
          </button>
          {layout.ovenArt ? (
            <img
              src={festivalUrl(OVEN_ART)}
              alt=""
              className="fest-base fest-ovenpic"
              style={at(layout.ovenArt)}
              data-testid="fest-oven"
            />
          ) : (
            <img
              src={festivalUrl(STATION_ART.grill)}
              alt=""
              className="fest-base"
              style={at(layout.grillArt)}
            />
          )}
          {layout.locked.map(([x, y, w, h], i) => {
            // a ring this stage does not use yet: it says which stage turns it on
            const opens = stageWithBurners(event, counts.grill + i + 1);
            return (
              <span
                key={`locked-${i}`}
                aria-hidden="true"
                className="fest-locked"
                style={at([x, y - 4, w, h + 8])}
                data-testid="fest-ring-locked"
              >
                <img src={festivalUrl(UI_ART.lock)} alt="" />
                {opens ? <b>Stage {opens}</b> : null}
              </span>
            );
          })}
          {layout.grill.map((place, i) => spot("grill", i, place.tap, place.food))}
          <img
            src={festivalUrl(STATION_ART.board)}
            alt=""
            className="fest-base"
            style={at(layout.board)}
          />
          {layout.plates.map((rect, i) => {
            const plate = view.plates[i] ?? [];
            const wanted = !!plateTaker(view, i, round.kitchen);
            const parts = plate.map((p) => p.item);
            return (
              <button
                key={`plate-${i}`}
                type="button"
                data-testid={`fest-plate-${i}`}
                data-parts={parts.join("+")}
                data-serve={wanted || undefined}
                data-selected={view.selected === i || undefined}
                aria-label={`Plate ${i + 1}: ${
                  parts.length ? parts.map((p) => FOOD_NAMES[p]).join(", ") : "empty"
                }${wanted ? (menu.bake ? ", ready to bake" : ", ready to serve") : ""}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap({ kind: "plate", plate: i });
                }}
                onClick={(e) => e.detail === 0 && tap({ kind: "plate", plate: i })}
                className="fest-station fest-plate"
                style={at(rect)}
              >
                <span className="fest-face" style={within(layout.plateFaces[i]!, rect)}>
                  <span aria-hidden="true" className="fest-halo" />
                  <img src={festivalUrl(STATION_ART.plate)} alt="" className="fest-dish" />
                  {parts.length ? (
                    // drawn in a burger's order however they were tapped, so nothing is hidden under the meat; held apart until it is right
                    <DishStack
                      parts={sortParts(parts, menu)}
                      spread={wanted || menu.bake ? 1 : OPEN_SPREAD}
                      lid={wanted}
                      over={plate.some((p) => p.quality === "over")}
                      className="fest-onplate"
                    />
                  ) : null}
                  {builds.some((b) => b.plate === i) ? (
                    <b
                      className="fest-plate-no"
                      data-testid={`fest-plate-no-${i}`}
                      aria-hidden="true"
                    >
                      {line.findIndex(
                        (c) => c.id === builds.find((b) => b.plate === i)!.customer.id,
                      ) + 1}
                    </b>
                  ) : null}
                  {wanted ? (
                    <span className="fest-serve">{menu.bake ? "Bake" : "Serve"}</span>
                  ) : null}
                  {ring({ kind: "plate", plate: i })}
                </span>
              </button>
            );
          })}
          {round.kitchen.trays.map((tray, i) => {
            const rect = layout.trays[i]!;
            return (
              <button
                key={tray.item}
                type="button"
                data-testid={`fest-tray-${tray.item}`}
                aria-label={FOOD_NAMES[tray.item]}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap({ kind: "tray", item: tray.item });
                }}
                onClick={(e) => e.detail === 0 && tap({ kind: "tray", item: tray.item })}
                className={`fest-station fest-tray ${layout.sauces && SAUCE_PLACES.includes(placeOf(menu, tray.item)) ? "fest-saucebottle" : ""}`}
                data-place={placeOf(menu, tray.item)}
                data-needed={glowing.has(tray.item) || undefined}
                style={at(rect)}
              >
                <TrayPicture item={tray.item} className="fest-tray-food" />
                <span className="fest-tray-name">{FOOD_NAMES[tray.item]}</span>
                {ring({ kind: "tray", item: tray.item })}
              </button>
            );
          })}
          {/* landscape: what this stage has not got yet waits in its own place, so nothing ever moves */}
          {layout.lockedSlots.map((slot) => {
            const food = slot.kind === "plate" ? "" : foodAt(menu, slot.item);
            return (
              <LockedPlace
                key={slot.kind === "plate" ? `plate-${slot.number}` : slot.item}
                slot={slot}
                food={food}
                opens={
                  slot.kind === "plate"
                    ? stageWithPlates(event, slot.number)
                    : stageWithFood(event, food)
                }
                sauce={slot.kind === "tray" && SAUCE_PLACES.includes(slot.item)}
              />
            );
          })}
          {POWERS.map((power, i) => (
            <button
              key={power.id}
              type="button"
              data-testid={`fest-power-${power.id}`}
              aria-label={
                view.powers[power.id] <= 0 && refillOpen(power.id)
                  ? `${power.name}, used up. Watch an ad for one more`
                  : `${power.name}, ${view.powers[power.id]} left`
              }
              disabled={view.powers[power.id] <= 0 && !refillOpen(power.id)}
              data-ad-rep={view.powers[power.id] <= 0 && refillOpen(power.id) ? "" : undefined}
              onClick={() =>
                view.powers[power.id] <= 0
                  ? void refill(power.id)
                  : tap({ kind: "power", power: power.id })
              }
              className="fest-power"
              style={at(layout.powers[i]!)}
            >
              <img src={festivalUrl(power.picture)} alt="" draggable={false} />
              <span className="fest-power-name">
                {view.powers[power.id] <= 0 && refillOpen(power.id) ? "Watch ad" : power.name}
              </span>
              <span className="fest-power-count" data-testid={`fest-power-count-${power.id}`}>
                {view.powers[power.id] <= 0 && refillOpen(power.id) ? "▶" : view.powers[power.id]}
              </span>
            </button>
          ))}

          {/* the top bar */}
          <button
            type="button"
            data-testid="fest-back"
            aria-label="Leave the round"
            onClick={ui(() => (phase === "play" ? setPaused(true) : onList()))}
            className="fest-round-btn"
            style={at(layout.back)}
          >
            ←
          </button>
          <div className="fest-scores" style={at(layout.scores)} data-testid="fest-scores">
            <div className="fest-score-row us">
              <span className="fest-who">
                <ChefHat />
                Our stall
              </span>
              <span className="fest-bar">
                <span style={{ transform: `scaleX(${view.score / best})` }} />
              </span>
              <span className="fest-num" data-testid="fest-score">
                {view.score}
              </span>
            </div>
            <div className="fest-score-row them">
              <span className="fest-who">
                <ChefHat />
                {chefName}
              </span>
              <span className="fest-bar">
                <span style={{ transform: `scaleX(${rivalNow.score / best})` }} />
              </span>
              <span className="fest-num" data-testid="fest-rival-score">
                {rivalNow.score}
              </span>
            </div>
          </div>
          <button
            type="button"
            data-testid="fest-pause"
            aria-label={paused ? "Resume" : "Pause"}
            onClick={ui(() => setPaused((p) => !p))}
            disabled={phase !== "play"}
            className="fest-round-btn"
            style={at(layout.pause)}
          >
            <span aria-hidden="true" className="fest-pause-bars" />
          </button>
          <div className="fest-status" style={at(layout.status)} data-testid="fest-status">
            <span>
              👥 {view.served + view.lost}/{round.orders.length}
            </span>
            <span className={view.combo > 1 ? "fest-combo" : ""}>
              {view.combo > 1 ? `Combo x${view.combo}` : `⭐ ${accuracy}%`}
            </span>
          </div>
          {says && phase === "play" ? (
            <div
              className="fest-says fest-pop"
              style={at(layout.rivalSays)}
              data-testid="fest-says"
            >
              {portrait ? <img src={gameUrl(portrait)} alt="" /> : null}
              <span>{says}</span>
            </div>
          ) : null}

          {rushOn && phase === "play" ? (
            <div className="fest-rush" role="status" data-testid="fest-rush">
              <b>Final rush!</b>
              <span>Combos count double</span>
            </div>
          ) : null}

          {coachAction ? (
            <div
              className="fest-hint fest-hint-coach"
              style={at(layout.hint)}
              role="status"
              data-testid="fest-coach-text"
            >
              👉 {coachText(coachAction, view, menu)}
            </div>
          ) : hint ? (
            <div
              key={shake}
              className="fest-hint fest-shake"
              style={at(layout.hint)}
              role="status"
              data-testid="fest-hint"
            >
              {hint}
            </div>
          ) : null}
        </div>
      ) : null}

      {phase === "intro" ? (
        <div className="fest-veil" data-testid="fest-intro">
          <section className="fest-card fest-split">
            <div className="fest-col">
              <p className="fest-kicker">Event {event.number}</p>
              <h1 className="fest-title">
                <FestivalMark event={event} size={34} /> {event.name}
              </h1>
              {stage !== null ? (
                <div className="fest-stagepick" data-testid="fest-stage-pick">
                  <button
                    type="button"
                    aria-label="The stage before"
                    data-testid="fest-stage-down"
                    disabled={stage <= 1}
                    onClick={ui(() => onStage(stage - 1))}
                  >
                    <Chevron />
                  </button>
                  <span data-testid="fest-stage-number">
                    Stage {stage} of {FESTIVAL_STAGES}
                  </span>
                  <button
                    type="button"
                    aria-label="The next stage"
                    data-testid="fest-stage-up"
                    disabled={stage >= openStage}
                    onClick={ui(() => onStage(stage + 1))}
                  >
                    <Chevron right />
                  </button>
                </div>
              ) : null}
              {stage !== null && stage > 1 ? (
                <p className="fest-new" data-testid="fest-new">
                  New: {newsLine(event, stage, false)}
                </p>
              ) : null}
              {prizeLine ? (
                <p className="fest-prize" data-testid="fest-prize">
                  {prizeLine}
                </p>
              ) : null}
              <div className="fest-vs">
                {portrait ? <img src={gameUrl(portrait)} alt="" /> : null}
                <div>
                  <p className="fest-vs-name">
                    {chefName} · {stallName}
                  </p>
                  <p className="fest-quote">“{lines.start}”</p>
                </div>
              </div>
            </div>
            <div className="fest-col">
              <ul className="fest-goals">
                <li>
                  <Stars n={1} /> Beat {rival.final} points
                </li>
                <li>
                  <Stars n={2} /> And cook {Math.round(round.pace.accuracyGoal * 100)}% perfectly
                </li>
                <li>
                  <Stars n={3} /> And{" "}
                  {(round.pace.lostAllowed ?? 0) > 0
                    ? `let at most ${round.pace.lostAllowed} leave`
                    : "let no one leave"}
                </li>
              </ul>
              <p className="fest-line">
                👥 {round.orders.length} customers
                <button
                  type="button"
                  data-testid="fest-help"
                  aria-label="How to play"
                  onClick={ui(openGuide)}
                  className="press -my-3 ml-1 inline-grid h-12 w-12 place-items-center align-middle"
                >
                  <HelpDisc size={30} />
                </button>
              </p>
              <p className="fest-line" data-testid="fest-any-order">
                {round.kitchen.words.base} first, then any order
              </p>
              {eased && !helped ? (
                <p className="fest-line" data-testid="fest-eased">
                  🤝 A little easier now: customers wait longer
                </p>
              ) : null}
              {helped ? (
                <p className="fest-line" data-testid="fest-helped">
                  🤝 Helper on: customers wait longer, the rival is slower
                </p>
              ) : stage !== null &&
                !coach &&
                onHelp &&
                (event.id !== REQUIRED_FESTIVAL.id || losses > 0) ? (
                // not the required festival's first try (no ad for the first play of a required game), not the coached first round
                <GameAdButton
                  ads={ads}
                  spot="festival_helper"
                  title="start with a helper"
                  note="Customers wait longer · rival slower"
                  onRewarded={onHelp}
                />
              ) : null}
              <button
                type="button"
                className="fest-primary"
                onClick={start}
                data-testid="fest-start"
                aria-busy={!artDone || undefined}
              >
                {artDone ? "Start" : `Loading… ${Math.round((1 - artLeft) * 100)}%`}
              </button>
              <button type="button" className="fest-secondary" onClick={ui(onList)}>
                All festivals
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {guide ? (
        <GameGuide
          id="festival"
          testId="fest-guide"
          title={event.name}
          emblem={`fest-${event.id}`}
          scenes={festivalGuideScenes(menu, COOKWARE[menu.hot])}
          {...(menu.bake ? { steps: FESTIVAL_BAKE_STEPS } : {})}
          onDone={closeGuide}
        />
      ) : null}

      {rescue && phase === "play" && !guide ? (
        <StarSaver
          rescue={rescue}
          ads={ads}
          onUse={spendPower}
          onAd={() => {
            stateRef.current = addPowerCharge(stateRef.current, "patience");
            spendPower("patience");
          }}
          onClose={ui(() => setRescue(null))}
        />
      ) : null}

      {stopped && !rescue && !guide && phase === "play" ? (
        <div className="fest-veil" data-testid="fest-paused">
          <section className="fest-card">
            <h2 className="fest-title">
              <img src={toonArt("timer")} alt="" aria-hidden="true" draggable={false} />
              Paused
            </h2>
            <button
              type="button"
              className="fest-primary"
              onClick={ui(() => {
                setPaused(false);
                PauseManager.resume();
              })}
              data-testid="fest-resume"
            >
              Resume
            </button>
            <button
              type="button"
              className="fest-secondary"
              onClick={ui(openGuide)}
              data-testid="fest-pause-help"
            >
              How to play
            </button>
            <button
              type="button"
              className="fest-secondary"
              onClick={ui(onAgain)}
              data-testid="fest-restart"
            >
              Restart
            </button>
            <button
              type="button"
              className="fest-secondary"
              onClick={ui(onExit)}
              data-testid="fest-leave"
            >
              Leave
            </button>
          </section>
        </div>
      ) : null}

      {phase === "result" && result ? (
        <>
          {result.won ? (
            // (clipped, so the falling picture never makes the cards' layer scroll)
            <span className="fest-confetti-box" style={{ zIndex: 31 }}>
              <img src={festivalUrl(UI_ART.confetti)} alt="" className="fest-confetti" />
            </span>
          ) : null}
          <ResultCard
            testId="fest-result"
            // a finished festival (its last stage won) that is not the required first one may run the one ad break (ads/adBreaks.ts)
            {...(result.won && after === null && event.id !== REQUIRED_FESTIVAL.id
              ? { adGame: "festival" }
              : {})}
            data={{ won: result.won }}
            tone={result.won ? "win" : "fail"}
            emblem={`fest-${event.id}`}
            hero={
              result.won && after === null
                ? { kind: "picture", src: festivalUrl(UI_ART.firstTrophy) }
                : { kind: "paige", pose: result.won ? "cheer" : "oops" }
            }
            title={
              !result.won
                ? "So close!"
                : after !== null
                  ? `Stage ${stage} won!`
                  : "You win the festival!"
            }
            sub={
              <span data-testid="fest-result-scores">
                {result.score} <span className="rc-vs">vs</span> {result.rival}
              </span>
            }
            stars={result.stars}
            reward={
              result.won && reward && (reward.prize || reward.hype || reward.reputation)
                ? [
                    reward.prize ? `+${formatUsd(reward.prize)} prize` : "",
                    reward.hype ? `+${reward.hype} Hype` : "",
                    reward.reputation ? `+${reward.reputation} reputation` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : null
            }
            rewardTestId="fest-reward"
            stats={[
              { label: "Served", text: `${result.served}/${result.orders}` },
              { label: "Perfect", text: `${Math.round(result.accuracy * 100)}%` },
              { label: "Best combo", text: `x${result.bestCombo}` },
              { label: "Wasted", text: result.wasted },
            ]}
            notes={[
              <span key="q">
                {chefName}: “{result.won ? lines.beaten : lines.won}”
              </span>,
              result.won ? null : (
                <span key="t" data-testid="fest-tip">
                  {result.lost > 0
                    ? "Serve whoever has waited longest first."
                    : result.wasted > 0
                      ? "Take food off as soon as the bell shows."
                      : "Serve one after another to build a combo."}
                </span>
              ),
              // what kept the stars away, said plainly (developer 2026-12-24)
              result.won && result.stars < 3 ? (
                <span key="m" data-testid="fest-missed-star">
                  {result.stars === 1
                    ? `Star 2: cook ${Math.round(round.pace.accuracyGoal * 100)}% perfectly. You had ${Math.floor(result.accuracy * 100)}%.`
                    : `Star 3: ${result.lost} ${result.lost === 1 ? "customer" : "customers"} left. Serve number 1 first, or use Patience.`}
                </span>
              ) : null,
              result.won && after !== null ? (
                <span key="u" data-testid="fest-unlocked">
                  Stage {after}: {rivalOf(event.rivals[stageIndex(after)]).chefName} ·{" "}
                  {newsLine(event, after)}
                </span>
              ) : null,
              result.won && stage === FESTIVAL_STAGES && nextNote ? (
                <span key="n" data-testid="fest-next-festival">
                  {nextNote}
                </span>
              ) : null,
            ].filter(Boolean)}
            extra={
              result.won && stage !== null && reward && reward.prize > 0 ? (
                // a WIN-side offer (developer 2026-12-19, ads/gameAds.ts `festival_double`): only on the card of the round that just earned this stage's prize
                <FestivalDoubleOffer
                  ads={ads}
                  eventId={event.id}
                  stage={stage}
                  prize={reward.prize}
                />
              ) : !result.won && stage !== null && onBoost ? (
                <>
                  {/* the "try again with help" is every festival's (developer 2026-12-17); only the PASS stays the required festival's */}
                  {keepGoingDue(losses, event.id === REQUIRED_FESTIVAL.id) ? (
                    <GameAdButton
                      ads={ads}
                      spot="festival_boost"
                      title="try again with help"
                      note="Customers wait longer · rival slower"
                      onRewarded={onBoost}
                    />
                  ) : null}
                  {event.id === REQUIRED_FESTIVAL.id &&
                  losses >= PASS_AFTER_TRIES &&
                  stage === openStage ? (
                    <GameAdButton
                      ads={ads}
                      spot="festival_pass"
                      stage={stage}
                      title="pass this stage"
                      note="Opens the next step · no stars"
                      onRewarded={() => (after !== null ? onStage(after) : onList())}
                    />
                  ) : null}
                </>
              ) : null
            }
            primary={
              result.won && after !== null
                ? {
                    label: "Next rival",
                    onClick: ui(() => onStage(after)),
                    testId: "fest-next",
                    icon: "play",
                  }
                : {
                    label: result.won ? "Play again" : "Try again",
                    onClick: ui(onAgain),
                    testId: "fest-again",
                    icon: "retry",
                  }
            }
            actions={[
              {
                label: "Play again",
                onClick: ui(onAgain),
                testId: "fest-again",
                icon: "retry",
                hidden: !(result.won && after !== null),
              },
            ]}
            row={[
              {
                label: "All festivals",
                onClick: ui(onList),
                testId: "fest-to-list",
                icon: "list",
                leaves: true,
              },
              {
                label: "Kitchen",
                onClick: ui(onExit),
                testId: "fest-to-kitchen",
                icon: "exit",
                leaves: true,
              },
            ]}
          />
        </>
      ) : null}
    </div>
  );
}

/** The power-ups the star saver can offer, and what each does. */
const SAVER_TEXT: Partial<Record<PowerId, string>> = {
  patience: "Everyone waits longer",
  freeze: "Waiting stops for 8 seconds",
};

/**
 * THE STAR SAVER's card (developer 2026-12-24: "when players are about to lose the three star, pause the game and show them a hint to use those boosters ... and watch an ad to
 * refill"). The round is stopped behind it; "Keep cooking" (and the X and Esc) always goes on without one.
 */
function StarSaver({
  rescue,
  ads,
  onUse,
  onAd,
  onClose,
}: {
  rescue: Rescue & { ad: boolean; first: boolean };
  ads: GameAdsApi;
  onUse: (power: PowerId) => void;
  onAd: () => void;
  onClose: () => void;
}) {
  useEscapeClose(onClose);
  const offers = POWERS.filter((p) => rescue.powers.includes(p.id));
  const wide = useLandscape();
  return (
    <div className="fest-veil" data-testid="fest-saver" role="dialog" aria-label="Save your star">
      <ToonDialog
        ref={fitCard}
        inline
        title="Save your star!"
        emblem="star-gold"
        maxWidth={wide ? 460 : 330}
        className="kc-fit m-auto"
        onClose={onClose}
      >
        <p className="td-note !text-[15px]">
          Customer {rescue.place} is about to leave, and your third star with them.
        </p>
        {offers.length ? (
          <div className="fest-saver-offers">
            {offers.map((p) => (
              <button
                key={p.id}
                type="button"
                className="fest-saver-offer"
                data-testid={`fest-saver-${p.id}`}
                onClick={() => onUse(p.id)}
              >
                <img src={festivalUrl(p.picture)} alt="" draggable={false} />
                <b>Use {p.name}</b>
                <span>{SAVER_TEXT[p.id]}</span>
              </button>
            ))}
          </div>
        ) : null}
        {rescue.ad ? (
          <GameAdButton
            ads={ads}
            spot="festival_rescue"
            title="Patience"
            note="Everyone waits longer · used at once"
            onRewarded={onAd}
          />
        ) : null}
        <div className="td-buttons">
          <ToonDlgButton look="cream" onClick={onClose} testId="fest-saver-close">
            Keep cooking
          </ToonDlgButton>
        </div>
        {rescue.first && offers.length ? (
          <p className="td-note fest-saver-tip">You can tap your boosters at any time.</p>
        ) : null}
      </ToonDialog>
    </div>
  );
}

/** "Watch an ad: the prize again" on the win card of a stage whose prize was just paid; afterwards a line says it was paid. Lives and dies with the card. */
function FestivalDoubleOffer({
  ads,
  eventId,
  stage,
  prize,
}: {
  ads: GameAdsApi;
  eventId: string;
  stage: number;
  prize: number;
}) {
  const [paid, setPaid] = useState(false);
  if (paid)
    return (
      <p className="mt-2 font-display text-[15px] text-walnut-dark" data-testid="fest-doubled">
        Prize doubled: +{formatUsd(prize)} more
      </p>
    );
  return (
    <GameAdButton
      ads={ads}
      spot="festival_double"
      stage={stage}
      target={`${eventId}:${stage}`}
      title="double the prize"
      note={`+${formatUsd(prize)} more`}
      onRewarded={() => {
        AudioManager.playSfx("coin");
        setPaid(true);
      }}
    />
  );
}

/** A box given in stage units, placed inside another one (its parent). */
const within = ([x, y, w, h]: Rect, [px, py]: Rect): CSSProperties => at([x - px, y - py, w, h]);

const DRINK_PLACES: readonly FoodId[] = ["cola", "lemonade", "milkshake"];
/** The two places in the Sauce Station (landscape). */
const SAUCE_PLACES: readonly FoodId[] = ["ketchup", "mustard"];
/** The hot stations that show their own cookware under the food (the grill's rings need none). */
const COOKWARE: Readonly<Record<string, "pot" | "wok" | "pan" | "tawa">> = {
  Pot: "pot",
  Wok: "wok",
  Pan: "pan",
  Tawa: "tawa",
};

/** A pan, a drink machine or a plate this stage has not got yet: greyed in its own place, with the stage that brings it. Never tapped. */
function LockedPlace({
  slot,
  food,
  opens,
  sauce,
}: {
  slot: LockedSlot;
  /** This festival's food for the place ("" for a plate). */
  food: FoodId;
  opens: number;
  sauce: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`fest-slot-locked fest-slot-${slot.kind} ${sauce ? "fest-slot-sauce" : ""}`}
      style={at(slot.kind === "plate" ? slot.face : slot.rect)}
      data-testid="fest-slot-locked"
      data-item={slot.kind === "plate" ? `plate-${slot.number}` : slot.item}
    >
      {slot.kind === "tray" ? (
        <TrayPicture item={food} className="fest-slot-pic" />
      ) : (
        <img
          src={festivalUrl(
            slot.kind === "plate"
              ? STATION_ART.plate
              : machinePicture(food, DRINK_PLACES.indexOf(slot.item)),
          )}
          alt=""
          className="fest-slot-pic"
        />
      )}
      <span className="fest-slot-lock">
        <img src={festivalUrl(UI_ART.lock)} alt="" />
        {opens ? <b>Stage {opens}</b> : null}
      </span>
    </span>
  );
}

/** The stations that sizzle by name; an oven, a pot, a smoker and a drink machine do not. */
const SIZZLES = ["Grill", "Griddle", "Wok", "Tawa", "Pan", "Fryer"];
/** How many things are sizzling right now (a pizza in an oven carries a `dish` and never counts). */
const sizzlingOn = (menu: FestivalMenu, state: RoundState): number =>
  (
    [
      ["grill", menu.hot],
      ["fryer", menu.fry],
    ] as const
  ).reduce(
    (n, [id, name]) =>
      n +
      (SIZZLES.includes(name)
        ? (state.cookers[id] ?? []).filter((slot) => slot && !slot.dish).length
        : 0),
    0,
  );

/**
 * How an order's ingredient cells stand on a card: how many in a row, how many rows, how wide the panel is, and whether the dish's own picture is left out to give them room.
 * Upright cards stack their rows (a roomy card draws two rows fully, a short one draws them compactly); landscape cards are low, so a card with up to three ingredients keeps the
 * dish picture and the title and shows one row, and any other card gives its whole face to the ingredients, in one or two rows.
 */
const needShape = (
  names: readonly string[],
  width: number,
  height: number,
  wide: boolean,
  sides = 0,
): {
  cols: number;
  rows: number;
  panel: number;
  dense: boolean;
  roomy: boolean;
  widths?: number[];
  /** Not every name fits whole: the pictures give up a little height so a wrapped name stays above the hearts. */
  tight?: boolean;
  /** An upright card's sizes (developer 2026-12-17): the biggest pictures its width and height allow. */
  big?: TallPlan;
} => {
  const n = names.length;
  /** The widest word at 10 px (a two-word name counts by its widest word: it may wrap). */
  const longest = Math.max(...names.flatMap((name) => name.split(" ").map(wordWidth)));
  // 1) equal cells: the fewest rows in which the longest name still fits whole, if need be drawn at 8.5 px, within the rows the card has room for
  // 2) otherwise cells as wide as their own names (short names give room to long ones), packed row after row, if that fits in those rows
  const fit = (panel: number, most: number, maxRows: number) => {
    for (let rows = Math.ceil(n / most); rows <= maxRows; rows++) {
      const cols = Math.ceil(n / rows);
      if (panel / cols >= longest * 0.85 + 3) return { cols, rows };
    }
    // (a two-word name may wrap, so it is as wide as its widest word)
    const widths = names.map((name) =>
      Math.min(
        58,
        Math.max(n >= 5 ? 27 : 30, Math.max(...name.split(" ").map(wordWidth)) * 0.88 + 6),
      ),
    );
    const wraps = names.some((name) => name.includes(" "));
    let rows = 1;
    let x = 0;
    for (const w of widths) {
      if (x + w > panel + 0.5) {
        rows += 1;
        x = 0;
      }
      x += w;
    }
    if (rows <= maxRows)
      return { cols: Math.ceil(n / rows), rows, widths, ...(wraps ? { tight: true } : {}) };
    const rowsEqual = Math.ceil(n / most);
    return { cols: Math.ceil(n / rowsEqual), rows: rowsEqual, tight: true };
  };
  if (wide) {
    // room for the dish's picture and the title only on a wide card with up to three ingredients; otherwise the ingredients get the whole card, in one or two rows
    const dense = n > 3 || width < 170;
    if (!dense) return { cols: n, rows: 1, panel: width - 70, dense, roomy: false };
    const panel = width - 14;
    return {
      ...fit(panel, Math.max(1, Math.min(n, Math.floor(panel / 30))), 2),
      panel,
      dense,
      roomy: false,
    };
  }
  const big = tallPlan(names, width, height, sides);
  return {
    cols: big.cols,
    rows: big.rows,
    panel: width - 24,
    dense: false,
    roomy: true,
    widths: big.widths,
    big,
  };
};

/** What an upright card's parts measure, in stage units (set on the card as style variables; the stylesheet draws them). */
type TallPlan = {
  cols: number;
  rows: number;
  /** each cell's width (a cell is as wide as its own name needs, and never narrower than its picture), packed row after row */
  widths: number[];
  /** a cell's picture width and height, the name's and the count's font size */
  pic: number;
  picH: number;
  nameFont: number;
  countFont: number;
  /** the dish picture's height and width, and a side's (a drink or a side dish standing beside it) */
  dishH: number;
  dishW: number;
  sideW: number;
  /** a card under 150 wide: thinner border and padding */
  narrow: boolean;
};

/**
 * THE UPRIGHT CARD, BIG (developer 2026-12-17, "the ingredients required are not properly visible and hard to see even in big phones"): the pictures and names are as large as the card's own width and
 * height allow. The dish takes about a fifth of the card; the rest is the panel. For every name size (13.5 down to 9) and picture size (60 down to 16) it packs the cells, each as wide as its own name
 * (a two-word name may wrap, so it counts by its widest word) and never narrower than its picture, row after row, and keeps the pair whose rows fit the panel's height; the pair with the biggest
 * picture and name wins (picture up to 44 twice + the name's size twice). `FitName` still keeps its 8.5 floor and wraps a name that does not fit.
 */
function tallPlan(names: readonly string[], width: number, height: number, sides = 0): TallPlan {
  const n = Math.max(1, names.length);
  // (a narrow card, four guests across, uses thinner borders and padding: `data-narrow`, so its cells are wider)
  const narrow = width < 150;
  const inner = width - (narrow ? 16 : 24);
  // the dish: a fifth of the card, never under 38 or over 62; with sides it shrinks to leave them room; it may shrink further (down to 30) when the ingredients need the height
  const dishMax = Math.max(
    30,
    Math.min(
      Math.max(38, Math.min(62, Math.round(height * 0.21))),
      Math.floor((inner - 4 * sides) / (1.65 + 0.85 * sides)),
    ),
  );
  const words = names.map((name) => name.split(" ").map(wordWidth));
  let best: {
    value: number;
    pic: number;
    font: number;
    widths: number[];
    rows: number;
    cols: number;
    dishH: number;
  } | null = null;
  for (let dishH = dishMax; dishH >= Math.min(30, dishMax); dishH -= 4) {
    // card = border 3 + 16 top padding ... 5 bottom padding + border 3; hearts 20 + 4; the panel has its margin (6) and the title's half (6)
    const panelH = height - 27 - dishH - 24 - 6 - 6 - 4;
    for (let font = 13.5; font >= 9; font -= 0.5) {
      for (let pic = 60; pic >= 16; pic -= 2) {
        const widths = words.map((w) =>
          Math.min(inner, Math.max(Math.max(...w) * (font / 10) + 3, pic + 6)),
        );
        let rows = 1;
        let x = 0;
        let perRow = 0;
        let cols = 0;
        for (const w of widths) {
          if (x + w > inner + 0.5) {
            rows += 1;
            x = 0;
            perRow = 0;
          }
          x += w;
          perRow += 1;
          cols = Math.max(cols, perRow);
        }
        // a name wider than its cell wraps onto two lines
        const lines = names.some(
          (name, i) =>
            name.includes(" ") &&
            words[i]!.reduce((a, c) => a + c, 0) * (font / 10) + 3 > widths[i]!,
        )
          ? 2
          : 1;
        const rowH = pic * 0.88 + font * 1.1 * lines + 3;
        if (rows * rowH <= panelH) {
          // the picture (up to 44, counted twice) and the name's size count most; the dish picture counts for half a unit per unit of height up to 50
          const value = Math.min(pic, 44) * 2 + font * 2 + 0.5 * Math.min(dishH, 50);
          if (!best || value > best.value || (value === best.value && rows < best.rows))
            best = { value, pic, font, widths, rows, cols, dishH };
          break;
        }
      }
    }
  }
  const b = best ?? {
    dishH: Math.min(30, dishMax),
    value: 0,
    pic: 16,
    font: 9,
    widths: names.map(() => Math.floor(inner / Math.min(n, 4))),
    rows: Math.ceil(n / Math.min(n, 4)),
    cols: Math.min(n, 4),
  };
  return {
    cols: b.cols,
    rows: b.rows,
    widths: b.widths.map((w) => Math.floor(w)),
    pic: b.pic,
    picH: Math.round(b.pic * 0.88),
    nameFont: Math.round(b.font * 2) / 2,
    countFont: Math.max(11, Math.min(15, Math.round(b.pic * 0.27))),
    dishH: b.dishH,
    dishW: Math.round(b.dishH * 1.65),
    sideW: Math.round(b.dishH * 0.85),
    narrow,
  };
}

let measurer: CanvasRenderingContext2D | null | undefined;
const measured = new Map<string, number>();
/** How wide a word is at the cards' name size (10 px, as the stylesheet draws it), in stage units: measured with the page's own font, estimated where there is no canvas. */
const wordWidth = (word: string): number => {
  const known = measured.get(word);
  if (known !== undefined) return known;
  if (measurer === undefined && typeof document !== "undefined") {
    measurer = document.createElement("canvas").getContext("2d");
    if (measurer)
      measurer.font = `900 10px ${getComputedStyle(document.documentElement).getPropertyValue("--font-ui").trim() || "sans-serif"}`;
  }
  const width = measurer ? measurer.measureText(word).width : word.length * 5.6;
  // (the font may still be loading the first time: only a measured width is kept)
  if (measurer && document.fonts?.status === "loaded") measured.set(word, width);
  return width;
};
/**
 * An ingredient's name, drawn at the stylesheet's size and, if its cell is too narrow for it, a half pixel smaller at a time down to 8.5 px; a two-word name that still does not fit wraps onto two
 * lines. It measures itself in the page (the real font, the real cell), again whenever its cell changes width or the fonts finish loading.
 */
function FitName({ name }: { name: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      el.style.whiteSpace = "";
      el.style.lineHeight = "";
      // an upright card has the height for a second line (tallPlan counts it): a two-word name wraps first and only a word that still does not fit is drawn smaller
      if (name.includes(" ") && el.closest(".fest-tall")) {
        el.style.whiteSpace = "normal";
        el.style.lineHeight = "1.05";
      }
      let px = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth + 0.5 && px > 8.5) {
        px = Math.max(8.5, px - 0.5);
        el.style.fontSize = `${px}px`;
      }
      if (el.scrollWidth > el.clientWidth + 0.5 && name.includes(" ")) {
        el.style.whiteSpace = "normal";
        el.style.lineHeight = "1";
      }
    };
    fit();
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    // (the cell's width is what can change: watching the name itself would answer its own font changes)
    if (el.parentElement) watch?.observe(el.parentElement);
    void document.fonts?.ready.then(fit);
    return () => watch?.disconnect();
  }, [name]);
  return (
    <span ref={ref} className="fest-need-name">
      {name}
    </span>
  );
}

/** What an order needs, one cell per ingredient with its count: the dish's parts (the base and the main too, as the pans are), then each side or drink. A cell is done with its own item. */
const needsOf = (
  wants: readonly { item: OrderItem; done: boolean }[],
  /** The parts already made of the k-th thing (its plate's, or "all"): ticked off at once, so nothing has to be remembered (developer 2026-12-24). */
  made: (k: number) => readonly FoodId[] | "all" = () => [],
): { key: string; item: FoodId; n: number; left: number; done: boolean; made: boolean }[] =>
  wants.flatMap((w, k) => {
    if (w.item.kind !== "dish")
      return [
        {
          key: `${k}-${w.item.item}`,
          item: w.item.item,
          n: 1,
          left: 1,
          done: w.done,
          made: false,
        },
      ];
    const have = w.done ? [] : made(k);
    return countParts(w.item.parts).map(([item, n]) => {
      const left = have === "all" ? 0 : Math.max(0, n - have.filter((p) => p === item).length);
      return { key: `${k}-${item}`, item, n, left, done: w.done, made: !w.done && left === 0 };
    });
  });

const countParts = (parts: readonly FoodId[]): [FoodId, number][] => [
  ...parts.reduce((seen, p) => seen.set(p, (seen.get(p) ?? 0) + 1), new Map<FoodId, number>()),
];

/** A customer's patience as five hearts, emptying from the right. */
function Hearts({ left }: { left: number }) {
  return (
    <span
      aria-hidden="true"
      className={`fest-hearts ${left <= 0.3 ? "low" : ""}`}
      data-testid="fest-hearts"
      data-left={Math.max(0, left).toFixed(4)}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="fest-heart">
          <img src={festivalUrl(UI_ART.heartEmpty)} alt="" />
          <img
            src={festivalUrl(UI_ART.heartFull)}
            alt=""
            style={{
              clipPath: `inset(0 ${(1 - Math.max(0, Math.min(1, left * 5 - i))) * 100}% 0 0)`,
            }}
          />
        </span>
      ))}
    </span>
  );
}
