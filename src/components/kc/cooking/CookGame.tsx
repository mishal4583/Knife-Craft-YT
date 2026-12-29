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

const box = (b: Box) => ({ left: b.x, top: b.y, width: b.w, height: b.h });
const middle = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Answers the moment it is touched (food does not wait for a finger to lift); a keyboard's click still works. */
const press = (fn: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button === 0) fn();
  },
  onClick: (e: React.MouseEvent) => {
    if (e.detail === 0) fn();
  },
});

/**
 * THE STOVE (real cooking, developer 2026-12-24; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md, step 1). One dish cooked by hand: the cut food waits in
 * its trays, goes on the heat in the right order, is flipped, tossed, stirred and seasoned, and is served on the plate; a dish that is not cooked is arranged and dressed. The rules are game/cooking/cookLine.ts; this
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
            m.born.set(e.item.id, { at: m.t, from: middle(L.trays[e.item.step]!) });
            AudioManager.playSfx("festGrill");
            buzz(12);
            break;
          case "basic":
            m.pours.push({ id: e.id, ware: e.ware, at: m.t });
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
              const from = !w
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
            m.plated.set(before.plate.length, { at: m.t, from: middle(L.trays[e.step]!) });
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
        const before = stateRef.current;
        const move = tick(recipe, before, dt);
        stateRef.current = move.state;
        if (move.events.length) take(move.events, before, move.state);
        if (move.events.length || now - painted > PAINT_MS) {
          painted = now;
          setView(move.state);
        }
        const loud = sizzleOf(move.state);
        // the spoon through the food on the plate
        const spoon = m.finish.at(-1);
        if (spoon && spoon.move !== "garnish" && m.t >= spoon.at && m.t < spoon.at + TOSS_PLATE_MS)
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
  }, [recipe, reducedMotion, size.w, size.h, take]);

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
  const pointAt: Box | null =
    !ready || busy
      ? null
      : at.kind === "step"
        ? layout.trays[at.step]!
        : at.kind === "finish"
          ? touchBoxes[view.finished]!
          : at.kind === "plate"
            ? layout.plate
            : at.kind === "bell"
              ? layout.bell
              : at.kind === "ware"
                ? layout.wares[at.ware]!.art
                : at.kind === "item"
                  ? (() => {
                      const item = view.hot.find((h) => h.id === at.id);
                      const w = layout.wares.grill;
                      if (!item || !w) return null;
                      const p = grillSpot(w, item.spot);
                      return { x: p.x - 30, y: p.y - 30, w: 60, h: 60 };
                    })()
                  : null;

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
            className={cn("ck-tray", left === 0 && "ck-tray-empty", now && "ck-now")}
            style={box(layout.trays[i]!)}
            data-testid={`cook-step-${i}`}
            data-left={left}
            aria-label={left > 0 ? `${name}, ${left} left` : `${name}, used`}
            disabled={left === 0}
            {...press(() => tap({ kind: "step", step: i }))}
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
                {...press(() =>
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
                  {...press(() => tap({ kind: "item", id: h.id }))}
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
            {...press(() => tap({ kind: "toss", ware: w }))}
          />
        );
      })}

      <button
        type="button"
        className={cn("ck-hit ck-plate", at.kind === "plate" && "ck-now-plate")}
        style={box(layout.plate)}
        data-testid="cook-plate"
        aria-label={recipe.wares.length ? "Tip the food onto the plate" : "The plate"}
        {...press(() => tap({ kind: "plate" }))}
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

      {pointAt && !served ? (
        <img
          key={`${at.kind}-${pointAt.x.toFixed(0)}-${pointAt.y.toFixed(0)}`}
          src={`${BASE}festival/ui/hand.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="ck-hand"
          style={
            at.kind === "step" || at.kind === "finish"
              ? // (over the food in the tray: its name stays free)
                {
                  left: pointAt.x + pointAt.w * (at.kind === "finish" ? 0.72 : 0.54),
                  top: pointAt.y + pointAt.h - 20 - Math.min(58, pointAt.h * 0.6),
                  width: Math.min(58, pointAt.h * 0.6),
                }
              : { left: pointAt.x + pointAt.w * 0.52, top: pointAt.y + pointAt.h * 0.46 }
          }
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
