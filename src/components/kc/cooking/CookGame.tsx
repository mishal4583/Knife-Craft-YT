import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BASICS,
  COOK_FOODS,
  STICK_MS,
  act,
  cookedThrough,
  downPhase,
  guideOf,
  isBurnt,
  isWet,
  portionsOf,
  readyPan,
  foodName,
  foodOnPlate,
  trayPictureOf,
  resultOf,
  startCooking,
  tick,
  type CookAction,
  type CookEvent,
  type CookRecipe,
  type CookResult,
  type CookState,
  type WareId,
} from "@/game/cooking/cookLine";
import {
  HAND,
  TAP_HINT,
  stepHand,
  touchHand,
  type StepHand,
  type TouchHand,
} from "@/game/cooking/hands";
import { AudioManager } from "@/game/AudioManager";
import { PauseManager } from "@/game/PauseManager";
import { buzz } from "@/game/haptics";
import { useLandscape } from "@/components/kc/game/layoutMode";
import { recipeSteps, stepDone, stepNow } from "@/game/cooking/cookSteps";
import {
  finishLabel,
  finishText,
  finishTool,
  garnishOf,
  garnishPicture,
} from "@/game/cooking/finishing";
import { cn } from "@/lib/utils";
import { holdPointer } from "../common/holdPointer";
import { toonArt } from "../toon/Toon";
import { RecipeCard } from "./RecipeCard";
import { StepPicture } from "./StepPicture";
import { pictureOfGuide } from "./stepPic";
import { grillSpot, stoveLayout, type Box, type StoveLayout } from "./stoveLayout";
import {
  addWord,
  basicUrl,
  cookUrl,
  drawRoom,
  drawStove,
  finishDish,
  touch,
  TOSS_PLATE_MS,
  atWork,
  moveHand,
  finishedUrl,
  isPoured,
  kitchenUrl,
  loadStoveArt,
  newMotion,
  sizzleOf,
  stepArt,
  type StoveArt,
} from "./stoveDraw";
import "./cook.css";

const BASE = import.meta.env.BASE_URL;
/** The painted wooden number badge, for the style sheet (cook.css `.ck-num`). */
const BADGE = `url("${new URL(stepArt("badge"), document.baseURI).href}")`;
const PAINT_MS = 90;
const HINT_MS = 1700;
/** From the bell to the result. */
const SERVE_MS = 1900;
const TOSS_LABEL: Record<WareId, string> = {
  grill: "The grill",
  pan: "Shake the pan",
  wok: "Toss the wok",
  pot: "Stir the pot",
  oven: "The oven",
};
/** What one finger is doing. Points are in the stove's own px. */
type Hold = {
  what:
    | { kind: "step"; step: number; hand: StepHand }
    | { kind: "ware"; ware: WareId }
    | { kind: "item"; id: number }
    | { kind: "touch"; hand: TouchHand };
  from: { x: number; y: number };
  x: number;
  y: number;
  /** How far it has gone in all. */
  gone: number;
  /** Where it has to go. */
  aim: Box | null;
  over: boolean;
  /** 0-1: how much of the pour, the shake, the stirring is done. */
  part: number;
  /** The step is made already; the hand only finishes its move. */
  made: boolean;
  tossedAt: number;
  /** How far since the last toss. */
  since: number;
  stop: () => void;
};
/** The picture under the finger. */
type Held = {
  src: string;
  size: number;
  aim: Box | null;
  hand: StepHand | TouchHand | "stir";
};
const grow = (b: Box, by: number): Box => ({
  x: b.x - b.w * by,
  y: b.y - b.h * by,
  w: b.w * (1 + 2 * by),
  h: b.h * (1 + 2 * by),
});
const inBox = (b: Box, x: number, y: number) =>
  x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
/** The picture is held a little above the finger, so it can be seen. */
const LIFT = 26;

const box = (b: Box) => ({ left: b.x, top: b.y, width: b.w, height: b.h });
const middle = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Taken hold of the moment it is touched; a keyboard's or a switch's click does the whole step at once. */
const grab = (hold: (e: React.PointerEvent) => void, key: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button === 0) hold(e);
  },
  onClick: (e: React.MouseEvent) => {
    if (e.detail === 0) key();
  },
});
/** The bell is rung with a tap, as a real one is. */
const press = (fn: () => void) => grab(fn, fn);

/**
 * THE STOVE (real cooking, developer 2026-12-24; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md, step 1). One dish cooked by hand: the cut food waits in
 * its trays, goes on the heat in the right order, is flipped, tossed, stirred and seasoned, and is served on the plate; a dish that is not cooked is arranged and dressed.
 * Every one of these is done by hand (RULE CHANGE, developer 2026-12-30; game/cooking/hands.ts): nothing but the bell is tapped. The rules are game/cooking/cookLine.ts; this
 * is their screen. It moves no money, reads no stock and saves nothing.
 */
export function CookGame({
  recipe,
  name = recipe.name,
  kitchen,
  toast,
  reducedMotion,
  onDone,
}: {
  recipe: CookRecipe;
  /** How brown the slices came out of the oven (ovenStep.ts `servedStage`): so they lie on the plate. */
  toast?: number;
  /** What the guest calls it, when that is not the recipe's own name. */
  name?: string;
  /** Which of the six kitchens it is cooked in (1-6): the restaurant's own. Looks only. */
  kitchen: number;
  reducedMotion: boolean;
  onDone: (result: CookResult) => void;
}) {
  const wide = useLandscape();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 540, h: 960 });
  const layout = useMemo(
    () => stoveLayout(size.w, size.h, wide, recipe, kitchen),
    [size.w, size.h, wide, recipe, kitchen],
  );
  const layoutRef = useRef<StoveLayout>(layout);
  layoutRef.current = layout;

  const stateRef = useRef<CookState>(startCooking(recipe));
  const [view, setView] = useState<CookState>(stateRef.current);
  const motion = useRef(newMotion());
  const artRef = useRef<StoveArt>({});
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  /** Counts the pictures that came after the dish was opened (a slow connection): the room is painted again with each. */
  const [pictures, setPictures] = useState(0);
  const [hint, setHint] = useState("");
  const hintTimer = useRef(0);
  const [served, setServed] = useState(false);
  const pausedRef = useRef(false);
  /** The recipe card is open: the stove stands still. */
  const [book, setBook] = useState(false);
  const bookRef = useRef(false);
  bookRef.current = book;
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const holdRef = useRef<Hold | null>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const heldRef = useRef<HTMLDivElement>(null);
  /** Where the finger let the food go: it falls from there. */
  const dropped = useRef<{ x: number; y: number } | null>(null);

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
    artRef.current = loadStoveArt(recipe, kitchen, wide, go, () => {
      if (alive && readyRef.current) setPictures((n) => n + 1);
    });
    // a picture that never comes must not hold the dish up
    const late = window.setTimeout(go, 6000);
    return () => {
      alive = false;
      window.clearTimeout(late);
    };
  }, [recipe, kitchen, wide]);

  const take = useCallback(
    (events: readonly CookEvent[], before: CookState, after: CookState) => {
      const m = motion.current;
      const L = layoutRef.current;
      for (const e of events) {
        switch (e.type) {
          case "in":
            m.born.set(e.item.id, {
              at: m.t,
              from: dropped.current ?? middle(L.trays[e.item.step]!),
            });
            AudioManager.playSfx("festGrill");
            buzz(12);
            break;
          case "basic":
            // (out of the player's own hand it is running already)
            if (!m.pouring) m.pours.push({ id: e.id, ware: e.ware, at: m.t });
            if (e.id !== "batter")
              m.added.set(e.ware, [...(m.added.get(e.ware) ?? []), { id: e.id, at: m.t }]);
            // the pot fills with its water, stock or frying oil
            if (
              e.ware === "pot" &&
              m.filled === null &&
              (isWet(recipe, after, "pot") || (e.id === "oil" && recipe.liquid === "oil"))
            )
              m.filled = m.t;
            if (e.ware === "grill")
              for (const h of after.hot) if (h.on === "grill") m.salted.set(h.id, m.t);
            AudioManager.playSfx(isPoured(e.id) ? "festPour" : "sauceSpice");
            break;
          case "flip":
            m.flips.set(e.item.id, m.t);
            AudioManager.playSfx("festGrill");
            buzz(16);
            break;
          case "toss": {
            const n = (m.tosses.get(e.ware)?.n ?? 0) + 1;
            m.tosses.set(e.ware, { at: m.t, n });
            AudioManager.playSfx("festFry");
            buzz(18);
            const w = L.wares[e.ware];
            if (w && e.saved) addWord(m, "Nice toss!", w.mouth.cx, w.art.y + w.art.h * 0.95, true);
            break;
          }
          case "stuck": {
            const w = L.wares[e.ware];
            if (w) addWord(m, "It's sticking!", w.mouth.cx, w.art.y + w.art.h * 0.95, false);
            AudioManager.playSfx("sortWrong");
            break;
          }
          case "golden":
            AudioManager.playSfx("sortTick");
            break;
          case "burnt":
            AudioManager.playSfx("sortWrong");
            buzz(40);
            break;
          case "plated": {
            const w = L.wares[e.ware];
            // drained or poured out: the pot is empty (frying oil stays in it)
            if (e.ware === "pot" && recipe.liquid !== "oil") m.filled = null;
            // what was sprinkled in the pan goes onto the plate with the food
            if (e.ware !== "grill") {
              const loose = (m.added.get(e.ware) ?? []).filter(
                (a) => !isPoured(a.id) && a.id !== "butter",
              );
              m.added.set("plate", [...(m.added.get("plate") ?? []), ...loose]);
              m.added.delete(e.ware);
            }
            e.items.forEach((item, k) => {
              const from = dropped.current
                ? dropped.current
                : !w
                  ? middle(L.plate)
                  : e.ware === "grill"
                    ? grillSpot(w, item.spot)
                    : { x: w.bed.cx, y: w.bed.cy };
              m.plated.set(before.plate.length + k, { at: m.t, from });
            });
            const golden = after.plate.slice(before.plate.length).every((p) => p.quality >= 1);
            const p = middle(L.plate);
            addWord(
              m,
              golden ? "Perfect!" : e.ware === "pot" ? "A bit too soft" : "A bit too brown",
              p.x,
              L.plate.y + 10,
              golden,
            );
            AudioManager.playSfx("sortPlace");
            break;
          }
          case "fresh":
            m.plated.set(before.plate.length, {
              at: m.t,
              from: dropped.current ?? middle(L.trays[e.step]!),
              ...(dropped.current ? { by: "hand" as const } : {}),
            });
            AudioManager.playSfx("sortPlace");
            break;
          case "binned":
            AudioManager.playSfx("crateUndo");
            break;
          case "finish":
            touch(m, e.move, reducedMotion);
            AudioManager.playSfx("sortPlace");
            buzz(14);
            break;
          case "served":
            setHint("");
            AudioManager.playSfx("bell");
            setServed(true);
            window.setTimeout(() => onDoneRef.current(resultOf(after)), SERVE_MS);
            break;
          case "hint":
            setHint(e.text);
            window.clearTimeout(hintTimer.current);
            hintTimer.current = window.setTimeout(() => setHint(""), HINT_MS);
            AudioManager.playSfx("tap");
            break;
        }
      }
      // the last touch is on it: it becomes the dish the guest will get
      if (finishedUrl(recipe) && !after.done && guideOf(recipe, after).target.kind === "bell")
        finishDish(m, L.plate, reducedMotion, recipe.wares.length > 0 || !!recipe.plated);
    },
    [recipe, reducedMotion],
  );
  useEffect(() => () => window.clearTimeout(hintTimer.current), []);

  const tap = useCallback(
    (action: CookAction) => {
      if (pausedRef.current || bookRef.current || !readyRef.current) return;
      const before = stateRef.current;
      const move = act(recipe, before, action);
      stateRef.current = move.state;
      take(move.events, before, move.state);
      setView(move.state);
    },
    [recipe, take],
  );

  const say = useCallback((text: string) => {
    setHint(text);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(""), HINT_MS);
  }, []);

  /** The picture under the finger follows it without a render. */
  const place = useCallback((h: Hold) => {
    const el = heldRef.current;
    if (!el) return;
    el.style.transform = `translate(${h.x}px, ${h.y - LIFT}px)`;
    el.dataset["over"] = h.over ? "1" : "0";
    el.style.setProperty("--part", String(Math.min(1, h.part)));
  }, []);
  // (it is mounted a moment after the touch)
  useLayoutEffect(() => {
    if (held && holdRef.current) place(holdRef.current);
  }, [held, place]);

  /** The hand is empty again. */
  const letGo = useCallback(() => {
    const h = holdRef.current;
    if (!h) return;
    h.stop();
    holdRef.current = null;
    const m = motion.current;
    if (m.hand) m.hand.to = { x: 0, y: 0 };
    m.pouring = null;
    setHeld(null);
  }, []);
  useEffect(() => letGo, [letGo]);
  // a pause, an open recipe card, a new window size: what is held goes back
  useEffect(() => {
    if (book) letGo();
  }, [book, letGo]);
  useEffect(() => PauseManager.subscribe((p) => p && letGo()), [letGo]);
  useEffect(() => letGo(), [layout, letGo]);

  /** Does the step from where the finger is. */
  const make = useCallback(
    (action: CookAction, at?: { x: number; y: number }) => {
      dropped.current = at ?? null;
      tap(action);
      dropped.current = null;
    },
    [tap],
  );

  /** More of a pour, a shake or the stirring is done. */
  const further = useCallback(
    (h: Hold, by: number) => {
      const m = motion.current;
      if (h.what.kind !== "step" && h.what.kind !== "touch") return;
      h.part += by;
      const { hand } = h.what;
      if (hand === "mix" || hand === "lay") {
        const move = recipe.finish?.[stateRef.current.finished];
        if (!move || move === "garnish") return;
        if (!m.finish.length && !reducedMotion) m.finish.push({ move, at: m.t });
        if (!reducedMotion) m.work = Math.min(1, h.part);
      }
      const enough = hand === "pour" || hand === "shake" ? HAND.COUNTS_AT : 1;
      if (!h.made && h.part >= enough) {
        h.made = true;
        make(h.what.kind === "step" ? { kind: "step", step: h.what.step } : { kind: "finish" });
      }
      if (h.part >= 1) letGo();
    },
    [recipe, reducedMotion, make, letGo],
  );

  const follow = useCallback(
    (x: number, y: number) => {
      const h = holdRef.current;
      if (!h) return;
      const L = layoutRef.current;
      const m = motion.current;
      const step = Math.hypot(x - h.x, y - h.y);
      h.gone += step;
      h.x = x;
      h.y = y;
      const [dx, dy] = [x - h.from.x, y - h.from.y];
      const { what } = h;
      if (what.kind === "step" || what.kind === "touch") {
        const was = h.over;
        h.over = !!h.aim && (inBox(h.aim, x, y) || inBox(h.aim, x, y - LIFT));
        if (h.over && !was) {
          buzz(6);
          // (not its turn yet: say so at once, before anything is poured)
          if (what.kind === "step" && what.hand !== "drop") {
            const asked = act(recipe, stateRef.current, { kind: "step", step: what.step });
            if (!h.made && asked.events.every((e) => e.type === "hint")) {
              make({ kind: "step", step: what.step });
              return letGo();
            }
          }
        }
        place(h);
        if (!h.over || !was) return;
        const { hand } = what;
        if (hand === "shake") further(h, step / HAND.SHAKE_PX);
        else if (hand === "strew" && what.kind === "step") {
          // a few pieces fall, then a few more further on
          h.since += step;
          if (h.made && h.since < L.plate.w * HAND.STREW) return;
          h.since = 0;
          h.made = true;
          make({ kind: "step", step: what.step }, { x, y: y - LIFT });
          const left = stateRef.current.left[what.step] ?? 0;
          h.part = 1 - left / portionsOf(recipe.steps[what.step]!);
          place(h);
          if (left === 0) letGo();
        } else if (hand === "rub") further(h, step / (L.plate.w * HAND.RUB));
        else if (hand === "mix" || hand === "lay") {
          AudioManager.washStroke("stir", Math.min(1, 0.3 + step / 40));
          further(h, step / (L.plate.w * (hand === "mix" ? HAND.MIX : HAND.LAY)));
        }
        return;
      }
      if (what.kind === "item") {
        const item = stateRef.current.hot.find((i) => i.id === what.id);
        if (!item) return letGo();
        m.hand = { ...(m.hand ?? { x: 0, y: 0 }), item: what.id, to: { x: dx, y: dy } };
        const far = Math.hypot(dx, dy);
        const action: CookAction = { kind: "item", id: what.id };
        const raw = downPhase(item) === "raw";
        if (isBurnt(item) ? far > HAND.BIN_PX : !cookedThrough(item) && far > HAND.FLIP_PX) {
          make(action);
          letGo();
        } else if (cookedThrough(item) && raw && far > HAND.FLIP_PX) {
          make(action);
          letGo();
        } else if (cookedThrough(item) && !raw && inBox(grow(L.plate, 0.14), x, y)) {
          make(action, { x, y });
          m.hand = null;
          letGo();
        }
        return;
      }
      const { ware } = what;
      const pan = L.wares[ware]!.art;
      const ready = readyPan(recipe, stateRef.current) === ware;
      if (ready && inBox(grow(L.plate, 0.14), x, y)) {
        make({ kind: "plate" }, { x, y: y - LIFT });
        return letGo();
      }
      // a pan is shaken in the hand and a pot stirred with the spoon; full and ready, it is carried to the plate
      if (ware !== "pot" && ware !== "oven") {
        const most = pan.w * 0.14;
        const near = (v: number, by: number) => Math.max(-by, Math.min(by, v));
        m.hand = {
          ...(m.hand ?? { x: 0, y: 0 }),
          ware,
          to: ready ? { x: dx, y: dy } : { x: near(dx, most), y: near(dy, most * 0.5) },
        };
      } else if (ready) {
        m.hand = {
          ...(m.hand ?? { x: 0, y: 0 }),
          ...(ware === "pot" ? { ware } : {}),
          to: { x: dx, y: dy },
        };
      }
      h.over = inBox(pan, x, y);
      place(h);
      if (!h.over) return;
      h.since += step;
      if (ware === "pot") AudioManager.washStroke("stir", Math.min(1, 0.25 + step / 40));
      if (h.since >= pan.w * HAND.TOSS && performance.now() - h.tossedAt > HAND.TOSS_GAP_MS) {
        h.since = 0;
        h.tossedAt = performance.now();
        h.made = true;
        make({ kind: "toss", ware });
      }
    },
    [recipe, place, make, letGo, further],
  );

  /** A finger takes hold of something. */
  const hold = useCallback(
    (e: React.PointerEvent, what: Hold["what"], look: Held | null, aim: Box | null) => {
      const root = rootRef.current;
      if (!root || holdRef.current || !readyRef.current || pausedRef.current || bookRef.current)
        return;
      const at = (ev: { clientX: number; clientY: number }) => {
        const r = root.getBoundingClientRect();
        const k = r.width / (root.clientWidth || r.width) || 1;
        return { x: (ev.clientX - r.left) / k, y: (ev.clientY - r.top) / k };
      };
      const from = at(e);
      // (what was let go before is home already)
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
        tossedAt: 0,
        since: 0,
        stop: () => {},
      };
      h.stop = holdPointer(e, {
        move: (ev) => {
          const p = at(ev);
          follow(p.x, p.y);
        },
        end: (_, lost) => {
          if (holdRef.current !== h) return;
          const { what: w } = h;
          if (!lost && h.gone < HAND.TAP_PX && !h.made) {
            AudioManager.playSfx("tap");
            const s = stateRef.current;
            if (w.kind === "step" || w.kind === "touch") say(TAP_HINT[w.hand]);
            else if (w.kind === "item") {
              const item = s.hot.find((i) => i.id === w.id);
              say(
                !item || downPhase(item) === "raw"
                  ? "Not golden underneath yet"
                  : isBurnt(item)
                    ? "Swipe it off the grill"
                    : cookedThrough(item)
                      ? "Drag it onto the plate"
                      : "Swipe it to flip it",
              );
            } else
              say(
                readyPan(recipe, s) === w.ware
                  ? "Drag it over to the plate"
                  : w.ware === "pot"
                    ? "Drag round and round to stir"
                    : w.ware === "oven"
                      ? "It bakes by itself"
                      : "Drag it to and fro to shake",
              );
          } else if (!lost && h.over && !h.made && (w.kind === "step" || w.kind === "touch")) {
            if (w.hand === "drop" || w.hand === "strew")
              make(w.kind === "step" ? { kind: "step", step: w.step } : { kind: "finish" }, {
                x: h.x,
                y: h.y - LIFT,
              });
            else say(TAP_HINT[w.hand]);
          }
          letGo();
        },
      });
      holdRef.current = h;
      if (what.kind === "step" || what.kind === "touch") AudioManager.playSfx("sortPick");
      buzz(8);
      setHeld(look);
      // (stirring goes on from where it was left)
      if (what.kind === "touch" && motion.current.work !== null) h.part = motion.current.work;
    },
    [recipe, follow, letGo, make, say],
  );

  // the room stands still: drawn again only when the window or the dish changes
  useEffect(() => {
    const canvas = roomRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !ready) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = "high";
    drawRoom(ctx, artRef.current, layout, size.w, size.h, wide);
  }, [ready, pictures, layout, size.w, size.h, wide]);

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
      if (!pausedRef.current && !bookRef.current && readyRef.current) {
        const m = motion.current;
        m.t += dt;
        moveHand(m, dt);
        const h = holdRef.current;
        m.pouring = null;
        if (
          h?.over &&
          h.what.kind === "step" &&
          (h.what.hand === "pour" || h.what.hand === "shake")
        ) {
          const s = recipe.steps[h.what.step];
          const w = Math.max(76, (layoutRef.current.wares.pan?.art.w ?? 320) * 0.24);
          if (s?.kind === "basic" && s.id !== "batter")
            m.pouring = { id: s.id, ware: s.on, x: h.x, y: h.y - LIFT, w };
          else if (s?.kind === "basic" && h.aim)
            m.pouring = {
              id: s.id,
              ware: s.on,
              x: h.x,
              y: h.y - LIFT,
              w,
              ground: h.aim.y + h.aim.h * 0.45,
            };
          further(h, dt / (h.what.hand === "pour" ? HAND.POUR_MS : HAND.TRICKLE_MS));
          if (holdRef.current === h) place(h);
        }
        // (a hand at work: the food waits for it a little)
        const before = stateRef.current;
        const move = tick(recipe, before, h ? dt * HAND.HEAT_RATE : dt);
        stateRef.current = move.state;
        if (move.events.length) take(move.events, before, move.state);
        if (move.events.length || now - painted > PAINT_MS) {
          painted = now;
          setView(move.state);
        }
        const loud = sizzleOf(move.state);
        // the spoon through the food on the plate
        const spoon = m.finish.at(-1);
        if (
          m.work === null &&
          spoon &&
          spoon.move !== "garnish" &&
          m.t >= spoon.at &&
          m.t < spoon.at + TOSS_PLATE_MS
        )
          AudioManager.washStroke("stir", 0.6);
        // (boiling water is quieter than a hot pan)
        if (loud > 0)
          AudioManager.washStroke("sizzle", loud * (recipe.liquid === "water" ? 0.4 : 1));
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStove(
        {
          ctx,
          art: artRef.current,
          layout: layoutRef.current,
          recipe,
          state: stateRef.current,
          m: motion.current,
          calm: reducedMotion,
          toast: toastRef.current,
        },
        size.w,
        size.h,
      );
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [recipe, reducedMotion, size.w, size.h, take, further, place]);

  /** The spoon is still going round: the guide stays with it, and asks for the garnish when it is done (a tap before that is kept). */
  const busy = !reducedMotion && !view.done && view.finished > 0 && atWork(motion.current);
  const shown = busy ? { ...view, finished: 0 } : view;
  const guide = guideOf(recipe, shown);
  const at = guide.target;
  const steps = recipeSteps(recipe);
  const now = stepNow(recipe, shown, guide);
  const pic = pictureOfGuide(recipe, shown, guide, steps[now]!);
  const battered = recipe.steps.some(
    (s, i) => s.kind === "basic" && s.id === "batter" && view.used.includes(i),
  );
  const moves = recipe.finish ?? [];
  /** All the food is on the plate: the empty trays make room for the last touches. */
  const finishing = moves.length > 0 && foodOnPlate(recipe, view);
  const touchBoxes = moves.map((_, i): Box => {
    const { x, y, w, h } = layout.finish;
    const gap = 12;
    const bw = Math.min(230, (w - gap * (moves.length - 1)) / moves.length);
    const bh = Math.min(h, 118);
    const all = bw * moves.length + gap * (moves.length - 1);
    return { x: x + (w - all) / 2 + i * (bw + gap), y: y + (h - bh) / 2, w: bw, h: bh };
  });
  /** Where a step's food or bottle goes: its pan, the plate, or (batter) the food in its tray. */
  const aimOf = (step: number): Box => {
    const s = recipe.steps[step]!;
    if (s.kind === "basic" && s.id === "batter") {
      const dip = recipe.steps.findIndex((x) => x.kind === "food" && x.on === s.on);
      if (dip >= 0) return layout.trays[dip]!;
    }
    return s.kind === "fresh" || s.on === "plate" ? layout.plate : layout.wares[s.on]!.art;
  };
  /** A pan's own middle (its picture has the handle on the right). */
  const heart = (w: WareId) => {
    const b = layout.wares[w]!;
    return { x: b.mouth.cx, y: b.mouth.cy };
  };
  const gripStep = (i: number) => (e: React.PointerEvent) => {
    const s = recipe.steps[i]!;
    const b = layout.trays[i]!;
    const aim = aimOf(i);
    const hand = stepHand(s);
    hold(
      e,
      { kind: "step", step: i, hand },
      {
        src: s.kind === "basic" ? basicUrl(s.id) : cookUrl(`tray-${trayPictureOf(s, battered)}`),
        size: Math.max(76, Math.min(b.w, b.h) * (s.kind === "basic" ? 0.95 : 1.1)),
        aim,
        hand,
      },
      aim,
    );
  };
  const gripTouch = (i: number) => (e: React.PointerEvent) => {
    const move = moves[i]!;
    const g = garnishOf(recipe.id);
    if (i !== view.finished || busy) return;
    const hand = touchHand(recipe.id, move);
    hold(
      e,
      { kind: "touch", hand },
      {
        src: cookUrl(move === "garnish" && g ? garnishPicture(g) : finishTool(move)),
        size: move === "garnish" ? 84 : Math.max(120, layout.plate.w * 0.62),
        aim: layout.plate,
        hand,
      },
      layout.plate,
    );
  };
  const gripWare = (w: WareId) => (e: React.PointerEvent) => {
    const ready = readyPan(recipe, stateRef.current) === w;
    const b = layout.wares[w]!.art;
    const inside = stateRef.current.hot.some((h) => h.on === w);
    hold(
      e,
      { kind: "ware", ware: w },
      w === "oven" && ready
        ? {
            src: kitchenUrl(kitchen, "tray"),
            size: 110,
            aim: layout.plate,
            hand: "drop",
          }
        : ready
          ? { src: "", size: 0, aim: layout.plate, hand: "drop" }
          : w === "pot" && inside
            ? {
                src: cookUrl("tool-spoon"),
                size: Math.max(120, b.w * 0.46),
                aim: null,
                hand: "stir",
              }
            : null,
      null,
    );
  };
  /** What the painted hand shows: from where to where, and how it moves there. */
  type Show = {
    from: { x: number; y: number };
    to?: { x: number; y: number };
    move: "drag" | "swipe" | "shake" | "circle" | "tap";
  };
  const show = ((): Show | null => {
    if (!ready || busy) return null;
    switch (at.kind) {
      case "step": {
        const s = recipe.steps[at.step]!;
        const aim = aimOf(at.step);
        return {
          from: middle(layout.trays[at.step]!),
          to:
            s.kind !== "fresh" && s.on !== "plate" && aim === layout.wares[s.on]!.art
              ? heart(s.on)
              : middle(aim),
          move: "drag",
        };
      }
      case "finish": {
        const hand = touchHand(recipe.id, moves[view.finished]!);
        // (once the spoon has started, the hand shows where it goes on)
        return {
          from: middle(touchBoxes[view.finished]!),
          to: middle(layout.plate),
          move: hand === "mix" ? "circle" : "drag",
        };
      }
      case "plate": {
        const w = readyPan(recipe, view);
        return w ? { from: heart(w), to: middle(layout.plate), move: "drag" } : null;
      }
      case "bell":
        return { from: middle(layout.bell), move: "tap" };
      case "ware":
        return { from: heart(at.ware), move: at.ware === "pot" ? "circle" : "shake" };
      case "item": {
        const item = view.hot.find((h) => h.id === at.id);
        const w = layout.wares.grill;
        if (!item || !w) return null;
        const from = grillSpot(w, item.spot);
        return cookedThrough(item) && !isBurnt(item)
          ? { from, to: middle(layout.plate), move: "drag" }
          : { from, to: { x: from.x, y: from.y - 58 }, move: "swipe" };
      }
      default:
        return null;
    }
  })();

  return (
    <div
      ref={rootRef}
      className={cn("ck-root", wide && "ck-wide")}
      style={{ ["--ck-badge" as string]: BADGE }}
      data-testid="cook-game"
      data-recipe={recipe.id}
      data-ready={ready ? "1" : "0"}
      data-target={at.kind}
      data-target-id={at.kind === "item" ? at.id : at.kind === "ware" ? at.ware : undefined}
      data-hot={view.hot.length}
      data-tip={readyPan(recipe, view) ?? undefined}
      data-plate={view.plate.length}
      data-binned={view.binned}
      data-served={served ? "1" : "0"}
      data-dish={motion.current.dish !== null ? "1" : "0"}
    >
      <canvas ref={roomRef} className="ck-canvas ck-room" aria-hidden="true" />
      <canvas ref={canvasRef} className="ck-canvas" aria-hidden="true" />

      {/* what to do now, always: its picture, its words and how far the dish is; a tap opens the whole recipe */}
      <button
        type="button"
        className={cn("ck-guide", guide.urgent && "ck-urgent")}
        style={box(layout.guide)}
        data-testid="cook-guide"
        data-step={now + 1}
        data-steps={steps.length}
        aria-haspopup="dialog"
        disabled={served}
        onClick={() => setBook(true)}
      >
        <img src={stepArt("leaves")} alt="" className="ck-leaf" />
        <img src={stepArt("leaves")} alt="" className="ck-leaf ck-leaf-right" />
        <b className="ck-num" aria-hidden="true">
          {now + 1}
        </b>
        <StepPicture
          key={`${now}-${pic.move}`}
          kitchen={kitchen}
          move={pic.move}
          into={pic.into}
          food={pic.food}
          liquid={pic.liquid}
        />
        <span className="ck-guide-text" role="status">
          {hint || guide.text}
        </span>
        <span className="ck-progress">
          <span className="ck-steps" aria-hidden="true">
            {steps.map((s, i) => (
              <i
                key={i}
                className={cn(
                  "ck-dot",
                  i === now ? "ck-dot-now" : stepDone(recipe, shown, s) && "ck-dot-done",
                )}
              />
            ))}
          </span>
          <span className="ck-pill">
            Step {now + 1} of {steps.length}
          </span>
        </span>
        <img src={stepArt("book")} alt="See the whole recipe" className="ck-book-icon" />
      </button>

      {/* the trays and the basics */}
      {(finishing ? [] : recipe.steps).map((s, i) => {
        const left = s.kind === "basic" ? (view.used.includes(i) ? 0 : 1) : (view.left[i] ?? 0);
        const name = s.kind === "basic" ? BASICS[s.id].name : foodName(s);
        const now = at.kind === "step" && at.step === i;
        return (
          <button
            key={i}
            type="button"
            className={cn(
              "ck-tray",
              left === 0 && "ck-tray-empty",
              now && "ck-now",
              held && holdRef.current?.what.kind === "step" && holdRef.current.what.step === i
                ? "ck-lifted"
                : null,
            )}
            style={box(layout.trays[i]!)}
            data-testid={`cook-step-${i}`}
            data-left={left}
            aria-label={left > 0 ? `${name}, ${left} left` : `${name}, used`}
            disabled={left === 0}
            data-hand={stepHand(s)}
            data-into={s.kind === "fresh" ? "plate" : s.on}
            {...grab(gripStep(i), () => {
              // (a key press empties the tray in one go)
              const goes = s.kind === "fresh" ? Math.max(1, left) : 1;
              for (let n = 0; n < goes; n++) tap({ kind: "step", step: i });
            })}
          >
            {s.kind === "basic" ? (
              <img src={basicUrl(s.id)} alt="" draggable={false} className="ck-basic" />
            ) : (
              <span className="ck-food">
                <img src={kitchenUrl(kitchen, "tray")} alt="" draggable={false} />
                {left > 0 ? (
                  <img
                    src={cookUrl(`tray-${trayPictureOf(s, battered)}`)}
                    alt=""
                    draggable={false}
                    style={
                      s.kind === "fresh" && left < portionsOf(s)
                        ? { scale: `${0.55 + (0.45 * left) / portionsOf(s)}` }
                        : undefined
                    }
                  />
                ) : null}
              </span>
            )}
            <span className="ck-name">{name}</span>
            {s.kind === "food" && s.count > 1 && left > 0 ? (
              <span className="ck-count">{left}</span>
            ) : null}
          </button>
        );
      })}

      {/* the last touches: toss or arrange, then the garnish (developer 2026-12-29) */}
      {finishing && !served
        ? moves.map((move, i) => {
            const done = i < view.finished;
            const g = garnishOf(recipe.id);
            return (
              <button
                key={move}
                type="button"
                className={cn(
                  "ck-touch toon-card press",
                  i === shown.finished && "ck-touch-now",
                  i < shown.finished && "ck-touch-done",
                )}
                style={box(touchBoxes[i]!)}
                data-testid={`cook-touch-${move}`}
                data-done={done ? "1" : "0"}
                aria-label={finishText(recipe.id, move)}
                data-hand={touchHand(recipe.id, move)}
                {...grab(gripTouch(i), () =>
                  i <= view.finished && !done ? tap({ kind: "finish" }) : undefined,
                )}
              >
                <img
                  src={cookUrl(move === "garnish" && g ? garnishPicture(g) : finishTool(move))}
                  alt=""
                  draggable={false}
                />
                <b>{finishLabel(move)}</b>
                {i < shown.finished ? (
                  <img src={stepArt("ready")} alt="" className="ck-touch-tick" />
                ) : null}
              </button>
            );
          })
        : null}

      {/* the pans */}
      {recipe.wares.map((w) => {
        const b = layout.wares[w]!;
        if (w === "grill")
          return view.hot
            .filter((h) => h.on === "grill")
            .map((h) => {
              const p = grillSpot(b, h.spot);
              const W = Math.max(56, b.art.w * 0.33);
              const H = Math.max(48, b.art.h * 0.26);
              const what = isBurnt(h)
                ? "Throw away the burnt"
                : downPhase(h) === "raw"
                  ? "Cooking:"
                  : cookedThrough(h)
                    ? "Take off the"
                    : "Flip the";
              return (
                <button
                  key={h.id}
                  type="button"
                  className="ck-hit"
                  style={box({ x: p.x - W / 2, y: p.y - H / 2, w: W, h: H })}
                  data-testid={`cook-item-${h.id}`}
                  data-phase={downPhase(h)}
                  aria-label={`${what} ${COOK_FOODS[h.food].name.toLowerCase()}`}
                  {...grab(
                    (e) => hold(e, { kind: "item", id: h.id }, null, null),
                    () => tap({ kind: "item", id: h.id }),
                  )}
                />
              );
            });
        const stuck = (view.still[w] ?? 0) >= STICK_MS;
        return (
          <button
            key={w}
            type="button"
            className="ck-hit"
            style={box(b.art)}
            data-testid={`cook-ware-${w}`}
            data-stuck={stuck ? "1" : undefined}
            aria-label={TOSS_LABEL[w]}
            {...grab(gripWare(w), () => tap({ kind: "toss", ware: w }))}
          />
        );
      })}

      <button
        type="button"
        className={cn("ck-hit ck-plate", at.kind === "plate" && "ck-now-plate")}
        style={box(layout.plate)}
        data-testid="cook-plate"
        aria-label={recipe.wares.length ? "Tip the food onto the plate" : "The plate"}
        {...grab(
          () =>
            say(
              finishing
                ? TAP_HINT[touchHand(recipe.id, moves[view.finished] ?? "garnish")]
                : readyPan(recipe, stateRef.current)
                  ? "Drag the pan over to the plate"
                  : "The plate waits for the food",
            ),
          () => tap({ kind: "plate" }),
        )}
      />
      <button
        type="button"
        className={cn("ck-bell", at.kind === "bell" ? "ck-bell-on" : "ck-bell-off")}
        style={box(layout.bell)}
        data-testid="cook-bell"
        aria-label={recipe.carve ? "Ring the bell: to the board" : "Ring the bell: serve the dish"}
        {...press(() => tap({ kind: "bell" }))}
      >
        <img src={kitchenUrl(kitchen, "bell")} alt="" draggable={false} />
      </button>

      {held?.aim ? (
        <i
          className={cn("ck-aim", held.aim === layout.plate && "ck-aim-plate")}
          style={box(held.aim)}
          aria-hidden="true"
        />
      ) : null}
      {held?.src ? (
        <div
          ref={heldRef}
          className="ck-held"
          data-testid="cook-held"
          data-hand={held.hand}
          data-over="0"
          aria-hidden="true"
          style={{ ["--size" as string]: `${held.size}px` }}
        >
          <img src={held.src} alt="" draggable={false} />
          {["drop", "strew", "stir"].includes(held.hand) ? null : <b />}
        </div>
      ) : null}
      {show && !held && !served ? (
        <img
          key={`${at.kind}-${show.move}-${show.from.x.toFixed(0)}-${show.from.y.toFixed(0)}`}
          src={`${BASE}festival/ui/hand.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="ck-hand"
          data-move={show.move}
          data-calm={reducedMotion ? "1" : "0"}
          style={{
            left: show.from.x,
            top: show.from.y,
            ["--dx" as string]: `${(show.to ?? show.from).x - show.from.x}px`,
            ["--dy" as string]: `${(show.to ?? show.from).y - show.from.y}px`,
          }}
        />
      ) : null}

      {book && !served ? (
        <RecipeCard
          recipe={recipe}
          state={view}
          now={now}
          kitchen={kitchen}
          onClose={() => setBook(false)}
        />
      ) : null}

      {served ? (
        <div className="ck-served" data-testid="cook-served">
          {finishedUrl(recipe) ? (
            <img src={finishedUrl(recipe)!} alt="" className="ck-served-dish" />
          ) : null}
          <b className="ck-served-name">{recipe.carve ? "Cooked! Now cut the meat" : name}</b>
          {recipe.real && recipe.real.toLowerCase() !== name.toLowerCase() ? (
            <span className="ck-served-real" data-testid="cook-real">
              Real dish: {recipe.real}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
