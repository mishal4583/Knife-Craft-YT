import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BASICS, COOK_FOODS, type CookFoodId, type CookResult } from "@/game/cooking/cookLine";
import { HAND, HAND_HINT, basicHand, isSpooned, type StepHand } from "@/game/cooking/hands";
import {
  WORK,
  actStation,
  ZONES,
  currentMove,
  flameReach,
  lineDone,
  mayAdd,
  sidePhase,
  startStation,
  stationGuide,
  stationLines,
  stationLook,
  stationResult,
  tickStation,
  type AddMove,
  type StationAction,
  type StationDish,
  type StationEvent,
  type StationMove,
  type StationState,
} from "@/game/cooking/stationLine";
import { finishText } from "@/game/cooking/finishing";
import { helpOf, type CrewMember } from "@/game/cooking/crew";
import { AudioManager } from "@/game/AudioManager";
import { PauseManager } from "@/game/PauseManager";
import { buzz } from "@/game/haptics";
import { useLandscape } from "@/components/kc/game/layoutMode";
import { cn } from "@/lib/utils";
import type { CookRecipe } from "@/game/cooking/cookLine";
import { holdPointer } from "../common/holdPointer";
import { GuideStrip } from "./GuideStrip";
import { RecipeCard } from "./RecipeCard";
import { StationPicture } from "./StationPicture";
import { StoveCrew } from "./StoveCrew";
import { FinishPics, HeldThing, PaintedHand, Served, type Held, type Show } from "./StoveParts";
import {
  BADGE,
  HINT_MS,
  LIFT,
  PAINT_MS,
  SERVE_MS,
  box,
  grab,
  grow,
  inBox,
  middle,
  press,
} from "./stoveHand";
import {
  addWord,
  openLate,
  bareUrl,
  basicUrl,
  cookUrl,
  drawRoom,
  finishDish,
  finishedUrl,
  inHand,
  isPoured,
  kitchenUrl,
  loadPictures,
  moveHand,
  pourMs,
  spoonBowl,
  spoonSize,
  touch,
  type StoveArt,
} from "./stoveDraw";
import {
  drawStation,
  flameBox,
  hasLid,
  inOwnDish,
  isOven,
  newStationMotion,
  placeOf,
  roomName,
  stationPictures,
  type Place,
} from "./stationDraw";
import type { Box } from "./stoveLayout";
import "./cook.css";

const NOBODY: readonly CrewMember[] = [];
/** How long the torch burns by itself after a tap. */
const BURST_MS = 620;
/** A push, a pull, a turn: this far counts. */
const SWIPE_PX = 34;
/** How many trays stand on the worktop at once: the next ones come when these are used. */
const TRAYS = { wide: 6, tall: 5 } as const;

/** The dish's ingredients, in groups that fit the worktop, as even as can be. */
function groupsOf(dish: StationDish, most: number): readonly (readonly number[])[] {
  const adds = dish.moves.flatMap((m, i) => (m.do === "add" ? [i] : []));
  const n = Math.max(1, Math.ceil(adds.length / most));
  const out: number[][] = [];
  for (let i = 0, from = 0; i < n; i++) {
    const to = Math.round(((i + 1) * adds.length) / n);
    out.push(adds.slice(from, to));
    from = to;
  }
  return out;
}
const handOf = (m: AddMove): StepHand => ("basic" in m.thing ? basicHand(m.thing.basic) : "drop");
const nameOf = (m: AddMove): string =>
  m.name ??
  ("basic" in m.thing ? BASICS[m.thing.basic].name : COOK_FOODS[m.thing.food as CookFoodId].name);

type Hold = {
  /** An ingredient out of its tray, or the work at the station itself. */
  what: { kind: "step"; move: number; hand: StepHand } | { kind: "station"; move: number };
  from: { x: number; y: number };
  x: number;
  y: number;
  gone: number;
  aim: Box | null;
  over: boolean;
  part: number;
  made: boolean;
  shookAt: number;
  spoon: number;
  stop: () => void;
};
type Picked = { kind: "step"; move: number } | { kind: "station" };

/**
 * THE OTHER STATIONS (developer 2027-01-01: "add any new kind of equipment ... to increase players engagement"): the pizza oven, the coals, the mortar, the blender, the steamer, the
 * stone bowl, the paella pan, the torch and the baking dish. The rules are game/cooking/stationLine.ts, what is seen is stationDraw.ts; this is the player's hand. It works as
 * the stove does (CookGame.tsx): drag, or tap and tap, a key press makes the whole move; the strip always says the next step. It moves no money, reads no stock and saves nothing.
 */
export function StationGame({
  dish,
  name = dish.name,
  kitchen,
  reducedMotion,
  showHand,
  crew = NOBODY,
  onDone,
}: {
  dish: StationDish;
  name?: string;
  /** Which of the six kitchens it is made in (1-6). Looks only. */
  kitchen: number;
  reducedMotion: boolean;
  /** The painted hand shows every move. */
  showHand: boolean;
  crew?: readonly CrewMember[];
  onDone: (result: CookResult) => void;
}) {
  const help = useRef(helpOf(crew));
  help.current = useMemo(() => helpOf(crew), [crew]);
  const wide = useLandscape();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRef = useRef<HTMLCanvasElement>(null);
  const ghostRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 540, h: 960 });
  const stateRef = useRef<StationState>(startStation());
  const [view, setView] = useState(stateRef.current);
  const motion = useRef(newStationMotion());
  const artRef = useRef<StoveArt>({});
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const [pictures, setPictures] = useState(0);
  const [hint, setHint] = useState("");
  const hintTimer = useRef(0);
  const [served, setServed] = useState(false);
  const pausedRef = useRef(false);
  const [book, setBook] = useState(false);
  const bookRef = useRef(false);
  bookRef.current = book;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const holdRef = useRef<Hold | null>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const heldRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const pickedRef = useRef<Picked | null>(null);
  pickedRef.current = picked;
  const dropped = useRef<{ x: number; y: number } | null>(null);

  const look = stationLook(dish, view);
  const groups = useMemo(() => groupsOf(dish, TRAYS[wide ? "wide" : "tall"]), [dish, wide]);
  const group =
    groups.find((g) => g.some((i) => !view.done.includes(i))) ?? groups[groups.length - 1]!;
  const own = look.station === "counter" && inOwnDish(look.body);
  const place = useMemo(
    () =>
      placeOf(
        look.station,
        look.stand,
        own ? look.body : null,
        size.w,
        size.h,
        wide,
        group.length,
        kitchen,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `own` says all that the picture changes
    [look.station, look.stand, own, size.w, size.h, wide, group.length, kitchen],
  );
  const { layout } = place;
  const placeRef = useRef<Place>(place);
  placeRef.current = place;
  const traysRef = useRef(new Map<number, Box>());
  traysRef.current = new Map(group.map((move, i) => [move, layout.trays[i]!]));
  const oven = isOven(look.station);

  useEffect(() => PauseManager.subscribe((p) => (pausedRef.current = p)), []);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fit = () => setSize({ w: el.clientWidth || 540, h: el.clientHeight || 960 });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    let alive = true;
    const go = () => {
      if (!alive) return;
      readyRef.current = true;
      setReady(true);
    };
    artRef.current = loadPictures(stationPictures(dish, kitchen, wide), go, () => {
      if (alive && readyRef.current) setPictures((n) => n + 1);
    });
    // (a picture that never comes must not hold the dish up; the room itself is waited for longer, or the dish would stand on a bare brown page)
    const late = openLate(() => !!artRef.current[roomName(placeRef.current)], go);
    return () => {
      alive = false;
      late();
    };
  }, [dish, kitchen, wide]);

  const say = useCallback((text: string) => {
    setHint(text);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(""), HINT_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(hintTimer.current), []);

  const take = useCallback(
    (events: readonly StationEvent[], before: StationState, after: StationState) => {
      const m = motion.current;
      const p = placeRef.current;
      const word = (text: string, good: boolean) => {
        const y = Math.max(p.layout.guide.y + p.layout.guide.h + 92, p.dial.y - 34);
        // (the word rises 46: beside the clock where it would pass behind it)
        const behind =
          Math.abs(p.dial.x - p.mouth.cx) < 60 && y > p.dial.y - 34 && y - 70 < p.dial.y + 21;
        addWord(m, text, p.mouth.cx + (behind ? 104 : 0), y, good);
      };
      const was = stationLook(dish, before);
      const is = stationLook(dish, after);
      if (was.body !== is.body || was.top !== is.top) m.bodyAt = m.t;
      // (what still falls from a spoon stays with the dish it was for)
      const emptied = events.some((e) => e.type === "out");
      if (emptied || was.station !== is.station || was.stand !== is.stand) {
        m.pours = m.pours.filter((x) => x.ware === "plate");
        // (and its grains: the salt for the dish never falls in front of it in the oven)
        const { plate } = p.layout;
        m.puffs = m.puffs.filter(
          (x) => x.kind !== "fleck" || (x.to !== undefined && x.to.x > plate.x && x.to.y > plate.y),
        );
      }
      for (const e of events) {
        const move = "move" in e && typeof e.move === "number" ? dish.moves[e.move] : undefined;
        switch (e.type) {
          case "added": {
            if (move?.do !== "add") break;
            const tray = traysRef.current.get(e.move);
            m.born.set(e.move, {
              at: m.t,
              from:
                dropped.current ?? (tray ? middle(tray) : { x: p.mouth.cx, y: p.mouth.cy - 120 }),
            });
            if ("basic" in move.thing) {
              const { basic } = move.thing;
              if (handOf(move) !== "drop" && !m.pouring)
                m.pours.push({ id: basic, ware: move.on === "plate" ? "plate" : "pan", at: m.t });
              AudioManager.playSfx(
                handOf(move) === "drop" ? "sortPlace" : isPoured(basic) ? "festPour" : "sauceSpice",
              );
            } else AudioManager.playSfx(p.ring ? "festGrill" : "sortPlace");
            buzz(12);
            break;
          }
          case "worked":
            AudioManager.playSfx(
              move?.do === "work" && move.how === "push" ? "crateSlide" : "sortPlace",
            );
            buzz(14);
            break;
          case "golden":
            AudioManager.playSfx("sortTick");
            break;
          case "burnt":
            AudioManager.playSfx("sortWrong");
            buzz(40);
            break;
          case "turned": {
            const how = move?.do === "heat" ? move.sides[e.side]!.how : "toss";
            m.turn = { how, at: m.t };
            if (how === "toss")
              m.tosses.set("pan", { at: m.t, n: (m.tosses.get("pan")?.n ?? 0) + 1 });
            word(e.good ? "Perfect!" : "A bit too dark", e.good);
            AudioManager.playSfx(
              how === "toss" ? "festFry" : how === "pull" ? "crateSlide" : "festGrill",
            );
            buzz(18);
            break;
          }
          case "flamed":
            word(e.good ? "Golden!" : "A bit too dark", e.good);
            AudioManager.playSfx("sortTick");
            buzz(18);
            break;
          case "cleared":
            AudioManager.playSfx("crateUndo");
            break;
          case "out":
            m.outAt = m.t;
            m.outFrom = dropped.current ?? { x: p.mouth.cx, y: p.mouth.cy };
            AudioManager.playSfx("sortPlace");
            buzz(14);
            break;
          case "finish":
            touch(m, reducedMotion);
            AudioManager.playSfx("sortPlace");
            buzz(14);
            break;
          case "served":
            setHint("");
            AudioManager.playSfx("bell");
            setServed(true);
            window.setTimeout(() => onDoneRef.current(stationResult(dish, after)), SERVE_MS);
            break;
          case "hint":
            say(e.text);
            AudioManager.playSfx("tap");
            break;
          case "over":
            break;
        }
      }
      if (!after.served && stationGuide(dish, after).target.kind === "bell")
        finishDish(m, p.layout.plate, reducedMotion, after.marks.length > 0);
    },
    [dish, reducedMotion, say],
  );

  const tap = useCallback(
    (action: StationAction) => {
      if (pausedRef.current || bookRef.current || !readyRef.current) return;
      const before = stateRef.current;
      const step = actStation(dish, before, action);
      stateRef.current = step.state;
      take(step.events, before, step.state);
      setView(step.state);
    },
    [dish, take],
  );
  const make = useCallback(
    (action: StationAction, at?: { x: number; y: number }) => {
      dropped.current = at ?? null;
      tap(action);
      dropped.current = null;
    },
    [tap],
  );

  const place_ = useCallback((h: Hold) => {
    const el = heldRef.current;
    if (!el) return;
    const x = Math.max(h.x, h.spoon * 0.72);
    el.style.transform = `translate(${x}px, ${h.y - LIFT}px)`;
    el.dataset["over"] = h.over ? "1" : "0";
    el.style.setProperty("--part", String(Math.min(1, h.part)));
  }, []);
  useLayoutEffect(() => {
    if (held && holdRef.current) place_(holdRef.current);
  }, [held, place_]);
  const letGo = useCallback(() => {
    const h = holdRef.current;
    if (!h) return;
    h.stop();
    holdRef.current = null;
    const m = motion.current;
    if (m.hand) m.hand.to = { x: 0, y: 0 };
    m.pouring = null;
    m.tool = null;
    setHeld(null);
  }, []);
  useEffect(() => letGo, [letGo]);
  useEffect(() => {
    if (!book) return;
    letGo();
    setPicked(null);
  }, [book, letGo]);
  useEffect(() => PauseManager.subscribe((p) => p && letGo()), [letGo]);
  useEffect(() => letGo(), [size, letGo]);

  /** The move that the station itself waits for. */
  const moveNow = (): { at: number; m: StationMove } | null => {
    const at = currentMove(dish, stateRef.current);
    const m = at < 0 ? undefined : dish.moves[at];
    return m ? { at, m } : null;
  };

  const further = useCallback(
    (h: Hold, by: number) => {
      if (h.what.kind !== "step") return;
      h.part += by;
      if (!h.made && h.part >= HAND.COUNTS_AT) {
        h.made = true;
        make({ kind: "move", move: h.what.move });
      }
      if (h.part >= 1) letGo();
    },
    [make, letGo],
  );

  /** The flame is over this point. */
  const burn = useCallback(
    (x: number, y: number, ms: number) => {
      const set = stationLook(dish, stateRef.current).body;
      if (!set) return;
      const b = flameBox(set, placeRef.current);
      const reach = flameReach(b.w, b.h);
      make({ kind: "flame", x: (x - b.x) / b.w, y: (y - b.y) / b.h, ms, reach });
      AudioManager.washStroke("sizzle", 0.5);
    },
    [dish, make],
  );

  const follow = useCallback(
    (x: number, y: number) => {
      const h = holdRef.current;
      if (!h) return;
      const p = placeRef.current;
      const m = motion.current;
      const step = Math.hypot(x - h.x, y - h.y);
      h.gone += step;
      h.x = x;
      h.y = y;
      const [dx, dy] = [x - h.from.x, y - h.from.y];
      if (h.what.kind === "step") {
        const { what } = h;
        const was = h.over;
        const bowl = spoonBowl(Math.max(x, h.spoon * 0.72), y - LIFT, h.spoon);
        h.over = !!h.aim && (inBox(h.aim, x, y - LIFT) || inBox(h.aim, bowl.x, bowl.y));
        if (h.over && !was) {
          buzz(6);
          if (what.hand !== "drop" && !h.made && !mayAdd(dish, stateRef.current, what.move)) {
            make({ kind: "move", move: what.move });
            return letGo();
          }
        }
        place_(h);
        if (h.over && was && what.hand === "shake") {
          const t = performance.now();
          further(h, Math.min(step / HAND.SHAKE_PX, (t - (h.shookAt || t)) / HAND.SHAKE_MS));
          h.shookAt = t;
        }
        return;
      }
      const now = moveNow();
      // (what this hand began is done: the next thing wants a new touch)
      if (!now || now.at !== h.what.move) return letGo();
      const { m: move, at } = now;
      const wide = p.mouth.rx * 2;
      if (move.do === "work") {
        if (move.how === "rub" || move.how === "pound") {
          m.tool = { x, y, on: true };
          if (!inBox(grow(p.hit, 0.1), x, y)) return;
          make({ kind: "work", by: step / (wide * (move.how === "rub" ? WORK.RUB : 3.4)) });
          AudioManager.washStroke("stir", Math.min(1, 0.25 + step / 40));
          return;
        }
        if (move.how === "hold") return;
        m.hand = { ...(m.hand ?? { x: 0, y: 0 }), to: { x: dx, y: dy } };
        if (Math.hypot(dx, dy) > SWIPE_PX) {
          make({ kind: "move", move: at });
          if (m.hand) m.hand = null;
          letGo();
        }
        return;
      }
      if (move.do === "flame") {
        m.tool = { x, y, on: true };
        return;
      }
      if (move.do === "out") {
        m.hand = { ...(m.hand ?? { x: 0, y: 0 }), to: { x: dx, y: dy } };
        if (inBox(grow(p.layout.plate, 0.14), x, y)) {
          make({ kind: "move", move: at }, { x, y: y - LIFT });
          m.hand = null;
          letGo();
        }
        return;
      }
      if (move.do !== "heat") return;
      const side = move.sides[stateRef.current.side]!;
      const raw = sidePhase(side, stateRef.current.heat) === "raw";
      const most = raw ? 10 : 90;
      const near = (v: number) => Math.max(-most, Math.min(most, v));
      m.hand = { ...(m.hand ?? { x: 0, y: 0 }), to: { x: near(dx), y: near(dy) } };
      if (!raw && Math.hypot(dx, dy) > SWIPE_PX) {
        make({ kind: "move", move: at });
        letGo();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moveNow reads only refs and the dish
    [dish, further, make, letGo, place_],
  );

  const tapped = useCallback(
    (what: Hold["what"], at: { x: number; y: number }) => {
      const pick = (p: Picked) => {
        AudioManager.playSfx("sortPick");
        setHint("");
        const had = pickedRef.current;
        setPicked(
          had?.kind === p.kind &&
            (p.kind === "station" || (had.kind === "step" && had.move === p.move))
            ? null
            : p,
        );
      };
      if (what.kind === "step") {
        if (!mayAdd(dish, stateRef.current, what.move))
          return make({ kind: "move", move: what.move });
        return pick({ kind: "step", move: what.move });
      }
      setPicked(null);
      const now = moveNow();
      if (!now) return say(stationGuide(dish, stateRef.current).text);
      const m = motion.current;
      const { m: move, at: n } = now;
      if (move.do === "add") return say(move.text);
      if (move.do === "out") return pick({ kind: "station" });
      if (move.do === "flame") {
        m.burst = { ...at, until: m.t + BURST_MS };
        return;
      }
      if (
        move.do === "work" &&
        (move.how === "rub" || move.how === "hold" || move.how === "pound")
      ) {
        if (move.how === "hold") m.runUntil = m.t + 520;
        // (a pound was counted when the finger came down)
        else if (move.how === "rub") make({ kind: "work", by: WORK.TAP });
        if (move.how === "hold") make({ kind: "work", by: WORK.TAP });
        return;
      }
      make({ kind: "move", move: n });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moveNow reads only refs and the dish
    [dish, make, say],
  );
  const putHere = (at: { x: number; y: number } | undefined) => {
    const p = pickedRef.current;
    setPicked(null);
    if (!p) return;
    const move = p.kind === "step" ? p.move : currentMove(dish, stateRef.current);
    if (move >= 0) make({ kind: "move", move }, at);
  };

  const spotOf = (e: { clientX: number; clientY: number }) => {
    const root = rootRef.current!;
    const r = root.getBoundingClientRect();
    const k = r.width / (root.clientWidth || r.width) || 1;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  };
  const hold = (e: React.PointerEvent, what: Hold["what"], seen: Held | null, aim: Box | null) => {
    if (
      !rootRef.current ||
      holdRef.current ||
      !readyRef.current ||
      pausedRef.current ||
      bookRef.current
    )
      return;
    const from = spotOf(e);
    motion.current.hand = null;
    const h: Hold = {
      what,
      from,
      ...from,
      gone: 0,
      aim: aim && grow(aim, 0.12),
      over: false,
      part: 0,
      made: false,
      shookAt: 0,
      spoon: seen?.spoon ? seen.size : 0,
      stop: () => {},
    };
    h.stop = holdPointer(e, {
      move: (ev) => {
        const p = spotOf(ev);
        follow(p.x, p.y);
      },
      end: (_, lost) => {
        if (holdRef.current !== h) return;
        if (!lost && h.gone < HAND.TAP_PX && !h.made) {
          letGo();
          return tapped(h.what, { x: h.x, y: h.y });
        }
        if (!lost && h.over && !h.made && h.what.kind === "step") {
          if (h.what.hand === "drop")
            make({ kind: "move", move: h.what.move }, { x: h.x, y: h.y - LIFT });
          else say(HAND_HINT[h.what.hand]);
        }
        setPicked(null);
        letGo();
      },
    });
    holdRef.current = h;
    buzz(8);
    setHeld(seen);
    if (what.kind === "step") return AudioManager.playSfx("sortPick");
    const m = motion.current;
    const move = dish.moves[what.move];
    if (move?.do === "work" && (move.how === "pound" || move.how === "rub"))
      m.tool = { ...from, on: true };
    if (move?.do === "work" && move.how === "pound") {
      m.poundAt = m.t;
      AudioManager.playSfx("sauceProduce");
      buzz(20);
      make({ kind: "work", by: 1 / WORK.POUNDS });
    }
    if (move?.do === "flame") m.tool = { ...from, on: true };
  };
  const gripStation = (e: React.PointerEvent) => {
    const at = currentMove(dish, stateRef.current);
    hold(e, { kind: "station", move: at }, null, null);
  };
  const aimOf = (i: number): Box => {
    const m = dish.moves[i]!;
    return m.do === "add" && m.on === "plate" ? layout.plate : place.hit;
  };
  const gripStep = (i: number) => (e: React.PointerEvent) => {
    const m = dish.moves[i] as AddMove;
    const b = traysRef.current.get(i)!;
    const aim = aimOf(i);
    const hand = handOf(m);
    const basic = "basic" in m.thing ? m.thing.basic : null;
    const spoon = basic !== null && isSpooned(basic);
    hold(
      e,
      { kind: "step", move: i, hand },
      {
        src: cookUrl("basic" in m.thing ? inHand(m.thing.basic) : `tray-${m.thing.look}`),
        size: spoon ? spoonSize(aim.w) : Math.max(76, Math.min(b.w, b.h) * (basic ? 0.95 : 1.1)),
        aim,
        hand,
        ...(spoon ? { spoon } : {}),
      },
      aim,
    );
  };

  // the room behind it; another station: the last picture fades away over it
  const room = roomName(place);
  const roomWas = useRef(room);
  useEffect(() => {
    const canvas = roomRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !ready) return;
    const ghost = ghostRef.current;
    if (ghost && roomWas.current !== room && canvas.width && !reducedMotion) {
      ghost.width = canvas.width;
      ghost.height = canvas.height;
      const g = ghost.getContext("2d");
      g?.drawImage(canvas, 0, 0);
      if (canvasRef.current?.width === canvas.width) g?.drawImage(canvasRef.current, 0, 0);
      ghost.classList.remove("st-away");
      void ghost.offsetWidth;
      ghost.classList.add("st-away");
    }
    roomWas.current = room;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = "high";
    const art = artRef.current;
    if (place.room) {
      const im = art[room];
      ctx.fillStyle = "#3a2214";
      ctx.fillRect(0, 0, size.w, size.h);
      if (im) ctx.drawImage(im, place.room.x, place.room.y, place.room.w, place.room.h);
    } else
      drawRoom(ctx, { ...art, room: art[room] }, { ...layout, wares: {} }, size.w, size.h, wide);
  }, [ready, pictures, room, place, layout, size.w, size.h, wide, reducedMotion]);

  // the clock and the picture
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    let frame = 0;
    let last = performance.now();
    let painted = 0;
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const m = motion.current;
      if (!pausedRef.current && !bookRef.current && readyRef.current) {
        m.t += dt;
        moveHand(m, dt);
        const h = holdRef.current;
        m.pouring = null;
        if (h?.what.kind === "step" && h.over && h.what.hand !== "drop") {
          const s = dish.moves[h.what.move] as AddMove;
          const x = Math.max(h.x, h.spoon * 0.72);
          if ("basic" in s.thing) {
            const ware = s.on === "plate" ? "plate" : "pan";
            m.pouring = h.spoon
              ? {
                  id: s.thing.basic,
                  ware,
                  ...spoonBowl(x, h.y - LIFT, h.spoon),
                  w: h.spoon,
                  spoon: true,
                }
              : { id: s.thing.basic, ware, x: h.x, y: h.y - LIFT, w: 86 };
          }
          further(h, dt / (h.what.hand === "pour" ? HAND.POUR_MS : HAND.TRICKLE_MS));
          if (holdRef.current === h) place_(h);
        }
        const nowMove = moveNow()?.m;
        if (nowMove?.do === "work" && nowMove.how === "hold") {
          const on = h?.what.kind === "station";
          if (on) {
            m.tool = { x: h.x, y: h.y, on: true };
            h.made = true;
            make({ kind: "work", by: dt / WORK.HOLD_MS });
          }
          if (on || m.t < m.runUntil) AudioManager.washStroke("whisk", 1);
        } else if (nowMove?.do === "flame") {
          if (h?.what.kind === "station" && h.gone >= HAND.TAP_PX) burn(h.x, h.y, dt);
          else if (m.burst && m.t < m.burst.until) burn(m.burst.x, m.burst.y, dt * 1.6);
        } else if (h?.what.kind === "station" && nowMove === undefined) letGo();
        const before = stateRef.current;
        const step = tickStation(dish, before, h ? dt * HAND.HEAT_RATE : dt, help.current);
        stateRef.current = step.state;
        if (step.events.length) take(step.events, before, step.state);
        if (step.events.length || now - painted > PAINT_MS) {
          painted = now;
          setView(step.state);
        }
        if (nowMove?.do === "heat" && !isOven(placeRef.current.station))
          AudioManager.washStroke("sizzle", placeRef.current.station === "steamer" ? 0.3 : 0.7);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStation({
        ctx,
        art: artRef.current,
        dish,
        state: stateRef.current,
        place: placeRef.current,
        m,
        calm: reducedMotion,
        W: size.w,
        H: size.h,
      });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moveNow reads only refs and the dish
  }, [dish, reducedMotion, size.w, size.h, take, further, place_, make, burn, letGo]);

  const guide = stationGuide(dish, view);
  const target = guide.target;
  const lines = useMemo(() => stationLines(dish), [dish]);
  const at = currentMove(dish, view);
  const move = at < 0 ? undefined : dish.moves[at];
  const now =
    at >= 0 ? at : lines.findIndex((l) => l.move === (target.kind === "bell" ? "serve" : "finish"));
  const last = dish.finish[0];
  const finishing = at < 0;
  const touchBox = ((): Box => {
    const { x, y, w, h } = layout.finish;
    const [bw, bh] = [Math.min(300, w), Math.min(h, 118)];
    return { x: x + (w - bw) / 2, y: y + (h - bh) / 2, w: bw, h: bh };
  })();
  const heart = { x: place.mouth.cx, y: place.mouth.cy };
  // (the steamer's lid waits beside it on the stove, and is taken from there)
  const lidWaits = move?.do === "work" && move.how === "drop" && hasLid(place.station);
  // (a meringue or a souffle stands higher than its board: it is taken, and browned, where it is seen)
  const tall = look.body && place.station === "counter" ? flameBox(look.body, place) : null;
  /** The palest place under the flame, where a player would hold it next (read by tools/e2e/hands.mjs). */
  const pale = (() => {
    if (move?.do !== "flame" || !look.body) return undefined;
    const b = flameBox(look.body, place);
    const i = view.zones.indexOf(Math.min(...view.zones));
    const x = b.x + (b.w * ((i % ZONES.cols) + 0.5)) / ZONES.cols;
    const y = b.y + (b.h * (Math.floor(i / ZONES.cols) + 0.5)) / ZONES.rows;
    return `${Math.round(x)},${Math.round(y)}`;
  })();
  const around = (a: Box, b: Box): Box => {
    const x = Math.max(0, Math.min(a.x, b.x));
    const y = Math.max(0, Math.min(a.y, b.y));
    return {
      x,
      y,
      w: Math.min(size.w, Math.max(a.x + a.w, b.x + b.w)) - x,
      h: Math.max(a.y + a.h, b.y + b.h) - y,
    };
  };
  const hit =
    look.waits || lidWaits
      ? (() => {
          const [a, b] = [place.hit, place.side];
          const x = Math.min(a.x, b.x);
          const y = Math.min(a.y, b.y);
          return {
            x,
            y,
            w: Math.max(a.x + a.w, b.x + b.w) - x,
            h: Math.max(a.y + a.h, b.y + b.h) - y,
          };
        })()
      : oven
        ? (() => {
            const b = grow(place.hit, 0.15);
            const x = Math.max(0, b.x);
            const y = Math.max(0, b.y);
            const right = Math.min(size.w, b.x + b.w);
            const foot = Math.min(size.h, b.y + b.h);
            return { x, y, w: right - x, h: foot - y };
          })()
        : tall
          ? around(place.hit, tall)
          : place.hit;
  const show = ((): Show | null => {
    if (!ready || !showHand) return null;
    if (target.kind === "step")
      return {
        from: middle(traysRef.current.get(target.move)!),
        to: middle(aimOf(target.move)),
        move: "drag",
      };
    if (target.kind === "finish") return { from: middle(touchBox), move: "tap" };
    if (target.kind === "bell") return { from: middle(layout.bell), move: "tap" };
    if (target.kind === "plate") return { from: heart, to: middle(layout.plate), move: "drag" };
    if (target.kind === "wait" || !move) return null;
    if (move.do === "work") {
      if (move.how === "rub") return { from: heart, move: "circle" };
      if (move.how === "push")
        return {
          from: look.waits ? middle(place.side) : heart,
          to: look.waits ? heart : { x: heart.x, y: heart.y - 70 },
          move: "swipe",
        };
      if (move.how === "hold" && place.art)
        return {
          from: { x: place.art.x + place.art.w * 0.45, y: place.art.y + place.art.h * 0.82 },
          move: "tap",
        };
      if (lidWaits) return { from: middle(place.side), to: heart, move: "drag" };
      return { from: heart, move: "tap" };
    }
    if (move.do === "flame") return { from: heart, move: "circle" };
    if (move.do !== "heat") return null;
    const { how } = move.sides[view.side]!;
    return how === "toss"
      ? { from: heart, move: "shake" }
      : {
          from: heart,
          to: { x: heart.x, y: heart.y + (how === "pull" ? 64 : -60) },
          move: "swipe",
        };
  })();

  const waiting = ((): { aim: Box; text: string } | null => {
    if (!picked) return null;
    if (picked.kind === "station")
      return move?.do === "out" ? { aim: layout.plate, text: "Now tap the plate" } : null;
    if (view.done.includes(picked.move)) return null;
    const aim = aimOf(picked.move);
    return {
      aim,
      text: `Now tap the ${aim === layout.plate ? "plate" : WHERE[look.stand && look.station === "counter" ? look.stand : look.station]}`,
    };
  })();

  return (
    <div
      ref={rootRef}
      className={cn("ck-root", wide && "ck-wide")}
      style={{ ["--ck-badge" as string]: BADGE }}
      data-testid="cook-game"
      data-recipe={dish.id}
      data-station={look.station}
      data-ready={ready ? "1" : "0"}
      data-target={target.kind === "station" ? "ware" : target.kind}
      data-target-id={target.kind === "station" ? "station" : undefined}
      data-how={
        move?.do === "work" ? move.how : move?.do === "heat" ? move.sides[view.side]!.how : move?.do
      }
      data-tip={target.kind === "plate" ? "station" : undefined}
      data-pale={pale}
      data-part={view.part.toFixed(2)}
      data-binned={view.binned}
      data-served={served ? "1" : "0"}
      data-dish={motion.current.dish !== null ? "1" : "0"}
    >
      <canvas ref={roomRef} className="ck-canvas ck-room" aria-hidden="true" />
      <canvas ref={canvasRef} className="ck-canvas" aria-hidden="true" />
      <canvas ref={ghostRef} className="ck-canvas st-ghost" aria-hidden="true" />

      <StoveCrew crew={crew} top={layout.guide.y + layout.guide.h + 8} />
      <GuideStrip
        at={layout.guide}
        text={hint || waiting?.text || guide.text}
        picture={<StationPicture key={now} dish={dish} line={lines[now]!} kitchen={kitchen} />}
        done={lines.map((l) => lineDone(view, l))}
        now={now}
        urgent={!!guide.urgent}
        disabled={served}
        onOpen={() => setBook(true)}
      />

      {/* the trays and the basics of this part of the dish */}
      {(oven || finishing ? [] : group).map((i) => {
        const m = dish.moves[i] as AddMove;
        const used = view.done.includes(i);
        const basic = "basic" in m.thing ? m.thing.basic : null;
        const lifted =
          !!held && holdRef.current?.what.kind === "step" && holdRef.current.what.move === i;
        const spooned = basic !== null && (isSpooned(basic) || basic === "thyme");
        const spoonOut =
          spooned &&
          (lifted ||
            (used &&
              motion.current.pours.some(
                (p) => p.id === basic && motion.current.t - p.at < pourMs(p.id) * 0.9,
              )));
        return (
          <button
            key={i}
            type="button"
            className={cn(
              "ck-tray",
              used && "ck-tray-empty",
              target.kind === "step" && target.move === i && "ck-now",
              waiting && picked?.kind === "step" && picked.move === i && "ck-picked",
              lifted && !spooned && "ck-lifted",
            )}
            style={box(traysRef.current.get(i)!)}
            data-testid={`cook-step-${i}`}
            data-left={used ? 0 : 1}
            aria-label={used ? `${nameOf(m)}, used` : nameOf(m)}
            disabled={used}
            data-hand={handOf(m)}
            data-into={m.on === "plate" ? "plate" : "station"}
            aria-pressed={picked?.kind === "step" && picked.move === i}
            {...grab(gripStep(i), () => tap({ kind: "move", move: i }))}
          >
            {basic !== null ? (
              <img
                src={spoonOut ? bareUrl(basic) : basicUrl(basic)}
                alt=""
                draggable={false}
                className="ck-basic"
              />
            ) : (
              <span className="ck-food">
                <img src={kitchenUrl(kitchen, "tray")} alt="" draggable={false} />
                {used || !("look" in m.thing) ? null : (
                  <img src={cookUrl(`tray-${m.thing.look}`)} alt="" draggable={false} />
                )}
              </span>
            )}
            <span className={cn("ck-name", nameOf(m).length > 8 && "ck-name-long")}>
              {nameOf(m)}
            </span>
          </button>
        );
      })}

      {finishing && !served && last ? (
        <button
          type="button"
          className={cn(
            "ck-touch toon-card press",
            view.finished ? "ck-touch-done" : "ck-touch-now",
          )}
          style={box(touchBox)}
          data-testid="cook-finish"
          data-done={view.finished ? "1" : "0"}
          disabled={view.finished > 0}
          aria-label={finishText(dish.id, last)}
          {...press(() => tap({ kind: "finish" }))}
        >
          <FinishPics dish={dish.id} move={last} done={view.finished > 0} />
        </button>
      ) : null}

      {finishing ? null : (
        <button
          type="button"
          className="ck-hit"
          style={box(hit)}
          data-testid="cook-ware-station"
          aria-label={
            target.kind === "station" || target.kind === "plate" ? guide.text : "The dish"
          }
          {...grab(gripStation, () => {
            if (guide.action && target.kind !== "step") tap(guide.action);
          })}
        />
      )}
      {oven ? null : (
        <>
          <button
            type="button"
            className={cn("ck-hit ck-plate", target.kind === "plate" && "ck-now-plate")}
            style={box(layout.plate)}
            data-testid="cook-plate"
            aria-label={target.kind === "plate" ? guide.text : "The plate"}
            {...grab(
              (e) => {
                if (target.kind === "plate") make({ kind: "move", move: at }, spotOf(e));
                else say(guide.text);
              },
              () => (target.kind === "plate" ? tap({ kind: "move", move: at }) : undefined),
            )}
          />
          <button
            type="button"
            className={cn("ck-bell", target.kind === "bell" ? "ck-bell-on" : "ck-bell-off")}
            style={box(layout.bell)}
            data-testid="cook-bell"
            aria-label="Ring the bell: serve the dish"
            {...press(() => tap({ kind: "bell" }))}
          >
            <img src={kitchenUrl(kitchen, "bell")} alt="" draggable={false} />
          </button>
        </>
      )}

      {waiting && !held && !served ? (
        <button
          type="button"
          className={cn("ck-aim ck-put", waiting.aim === layout.plate && "ck-aim-plate")}
          style={box(waiting.aim)}
          data-testid="cook-put"
          aria-label={waiting.text}
          onClick={(e) => putHere(e.detail === 0 ? undefined : spotOf(e))}
        />
      ) : null}
      {held?.aim ? (
        <i
          className={cn("ck-aim", held.aim === layout.plate && "ck-aim-plate")}
          style={box(held.aim)}
          aria-hidden="true"
        />
      ) : null}
      {held?.src ? <HeldThing held={held} at={heldRef} /> : null}
      {move?.do === "work" && view.part > 0 && !served ? (
        <i className="st-part" style={{ left: place.dial.x, top: place.dial.y }} aria-hidden="true">
          <b style={{ width: `${Math.round(view.part * 100)}%` }} />
        </i>
      ) : null}
      {show && !held && !waiting && !served ? (
        <PaintedHand show={show} id={`${target.kind}-${at}`} calm={reducedMotion} />
      ) : null}

      {book && !served ? (
        <RecipeCard
          steps={lines.map((l) => ({
            text: l.text,
            done: lineDone(view, l),
            picture: <StationPicture dish={dish} line={l} kitchen={kitchen} />,
          }))}
          now={now}
          onClose={() => setBook(false)}
        />
      ) : null}
      {served ? (
        <Served
          picture={finishedUrl({ id: dish.id } as CookRecipe)}
          title={name}
          name={name}
          real={dish.real}
        />
      ) : null}
    </div>
  );
}
const WHERE: Readonly<Record<string, string>> = {
  counter: "dish",
  board: "board",
  peel: "peel",
  tartpan: "tin",
  dish: "dish",
  bowl: "bowl",
  ramekin: "pie dish",
  pizzaoven: "oven",
  oven: "oven",
  pan: "pan",
  wok: "wok",
  paella: "pan",
  coals: "coals",
  mortar: "mortar",
  blender: "jug",
  steamer: "steamer",
  stone: "bowl",
  pot: "pot",
  fryer: "fryer",
  hotpot: "pot",
  handi: "pot",
  sizzle: "hot plate",
  mat: "mat",
  paper: "paper",
};
