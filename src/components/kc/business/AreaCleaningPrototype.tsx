import { CleanerHelp } from "@/components/kc/common/HelperHire";
import { useEscapeClose } from "../common/useEscapeClose";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import type { CleanArea, TaskKind } from "@/game/restaurant/cleanliness";
import type { KitchenMapArtStage } from "@/game/kitchen/kitchenMapArt";
import {
  BRUSH_RADIUS,
  CLEAN_THRESHOLD,
  ROOM_TASKS,
  cleanScene,
  cleanedShare,
  landscapeCleaningSupports,
  makeStains,
  strengthOpacity,
  milestoneCrossed,
  nextStreak,
  scrubAmount,
  stainMarks,
  toolForTask,
  type CleaningToolId,
  type Point,
} from "@/game/restaurant/cleaningDirt";
import { AudioManager, type WashKind } from "@/game/AudioManager";
import { reducedMotionOn } from "@/game/cashBurst";
import { KButton } from "../common/primitives";
import { paintStain, stainReach } from "./cleaning/dirtArt";
import { CleaningFx } from "./cleaning/cleaningFx";
import { CleaningToolIcon } from "./cleaning/CleaningToolIcon";
import { TOOL_LOOK } from "./cleaning/toolLook";
import { useLandscape } from "../game/layoutMode";
import { landscapeCleaningArt } from "@/game/landscapeArt";

export type { CleaningToolId } from "@/game/restaurant/cleaningDirt";

const TASK_COPY: Partial<Record<TaskKind, { title: string; instruction: string }>> = {
  equipment: {
    title: "Clean the cooking equipment",
    instruction: "Scrub the sauce and splashes off the cooking line.",
  },
  grease: {
    title: "Degrease the stove and fryer",
    instruction: "Scrape the grease off the cooktop. It takes a few rubs.",
  },
  degrease: {
    title: "Degrease the hot equipment",
    instruction: "Scrape the cooktop until the grease is gone.",
  },
  "deep-kitchen": {
    title: "Deep clean the kitchen",
    instruction: "Clean the cooking line, worktop and service equipment.",
  },
  "sweep-line": {
    title: "Sweep the kitchen line",
    instruction: "Sweep the crumbs from the floor between the equipment.",
  },
  "wipe-boards": {
    title: "Wipe down the boards and counters",
    instruction: "Wipe the day's juice and crumbs off every worktop.",
  },
  "clear-tables": {
    title: "Clear and reset the dining room",
    instruction: "Wipe every table clean for tomorrow.",
  },
  tables: {
    title: "Wipe and sanitize the tables",
    instruction: "Wipe the rings and food off the tables.",
  },
  floor: {
    title: "Sweep and mop the dining floor",
    instruction: "Mop the scuffs and footprints off the walkways.",
  },
  spill: { title: "Clean up the spill", instruction: "Mop up the spilled drink and the splashes." },
  "mop-all": {
    title: "Mop the dining area",
    instruction: "Mop every scuff and footprint off the floor.",
  },
  "deep-dining": {
    title: "Deep clean the dining area",
    instruction: "Clean the tables, floor edges and guest walkways.",
  },
  toilet: {
    title: "Clean the toilet and urinal",
    instruction: "Brush the limescale out of the bowls.",
  },
  "restroom-floor": {
    title: "Mop the restroom floor",
    instruction: "Mop the grime out of the tiles.",
  },
  "restroom-disinfect": {
    title: "Disinfect the restroom",
    instruction: "Polish the water spots off the mirror and taps.",
  },
  "deep-restroom": {
    title: "Deep clean the restroom",
    instruction: "Scrub the fixtures, floor and tile edges.",
  },
};

export const ROOM_CLEANING_TESTS: readonly {
  area: CleanArea;
  task: TaskKind;
  title: string;
  subtitle: string;
  dirtCount: number;
  toolCount: number;
}[] = [
  {
    area: "kitchen",
    task: "equipment",
    title: "Kitchen close-down",
    subtitle: "Grease · food splashes · prep crumbs",
    dirtCount: 3,
    toolCount: 5,
  },
  {
    area: "dining",
    task: "tables",
    title: "Dining reset",
    subtitle: "Crumbs · drink spill · floor marks",
    dirtCount: 3,
    toolCount: 4,
  },
  {
    area: "restroom",
    task: "toilet",
    title: "Restroom refresh",
    subtitle: "Fixture scale · sink spots · floor grime",
    dirtCount: 3,
    toolCount: 4,
  },
];

type ToolEntry = { id: CleaningToolId; name: string; use: string };
const tool = (id: CleaningToolId, use: string): ToolEntry => ({
  id,
  name: TOOL_LOOK[id].name,
  use,
});
const TOOLS: Record<CleanArea, readonly ToolEntry[]> = {
  kitchen: [
    tool("sponge", "food splashes"),
    tool("cloth", "worktops"),
    tool("scraper", "baked-on grease"),
    tool("broom", "dry crumbs"),
    tool("mop", "wet floor marks"),
  ],
  dining: [
    tool("cloth", "table rings and smears"),
    tool("scraper", "stuck-on food"),
    tool("broom", "dry crumbs"),
    tool("mop", "spills and scuffs"),
  ],
  restroom: [
    tool("toilet-brush", "toilet bowls"),
    tool("sponge", "sinks and taps"),
    tool("glass-cloth", "the mirror"),
    tool("mop", "floor grime"),
  ],
};

const MILESTONE_COPY = ["Looking better!", "Halfway there!", "Almost spotless!"] as const;

/** What each tool sounds like: one soft, recorded bed that follows the hand (developer 2026-11-22). */
const TOOL_SOUND: Record<CleaningToolId, WashKind> = {
  sponge: "scrub",
  cloth: "wipe",
  scraper: "scrape",
  broom: "sweep",
  mop: "mop",
  "toilet-brush": "brush",
  "glass-cloth": "glass",
};

/** How wide each tool works. */
function toolRadius(tool: CleaningToolId): number {
  if (tool === "mop" || tool === "broom") return BRUSH_RADIUS * 1.25;
  if (tool === "scraper" || tool === "toilet-brush") return BRUSH_RADIUS * 0.85;
  return BRUSH_RADIUS;
}

function distanceToSegmentSquared(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = dx * dx + dy * dy;
  if (!length) return (point.x - start.x) ** 2 + (point.y - start.y) ** 2;
  const t = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / length),
  );
  return (point.x - start.x - t * dx) ** 2 + (point.y - start.y - t * dy) ** 2;
}

const formatTime = (ms: number) => {
  const s = Math.max(1, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function AreaCleaningPrototype({
  area,
  task,
  stage,
  image,
  roomWide = false,
  previewOnly = false,
  variant = 0,
  onClose,
  onComplete,
}: {
  area: CleanArea;
  task: TaskKind;
  stage: KitchenMapArtStage;
  image: string;
  roomWide?: boolean | undefined;
  previewOnly?: boolean | undefined;
  /** Which dirt layout (cleaningVariant): a new one after every clean. */
  variant?: number | undefined;
  onClose: () => void;
  onComplete: () => void;
}) {
  useEscapeClose(onClose);
  const canvasRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const fxRef = useRef<CleaningFx | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const lastPointRef = useRef<Point | null>(null);
  const completeRef = useRef(false);
  const finishedRef = useRef(false);
  const progressRef = useRef(0);
  const timersRef = useRef(new Set<number>());
  const pctTimerRef = useRef(0);
  const cursorRafRef = useRef(0);
  const cursorAtRef = useRef({ x: 0, y: 0 });
  const rectRef = useRef<{
    left: number;
    top: number;
    width: number;
    height: number;
    kx: number;
    ky: number;
  } | null>(null);
  const movesRef = useRef(0);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [gameViewport, setGameViewport] = useState({ width: 540, height: 960 });
  const [progress, setProgress] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [toolHint, setToolHint] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null);
  const [phase, setPhase] = useState<"play" | "finale" | "spotless">("play");
  const [result, setResult] = useState<{ time: number; best: number } | null>(null);
  /** A tool the player should switch to (its button glows). */
  const [suggest, setSuggest] = useState<CleaningToolId | null>(null);
  /** Where to rub next: shown at the start and after a few idle seconds (scene coordinates). */
  const [guide, setGuide] = useState<{ x: number; y: number; tool: CleaningToolId } | null>(null);
  const idleRef = useRef(0);
  const [activeTool, setActiveTool] = useState<CleaningToolId>(() =>
    roomWide ? TOOLS[area][0]!.id : toolForTask(area, task),
  );
  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;
  const reduced = useMemo(() => reducedMotionOn(), []);
  // Phone landscape (developer 2026-10-22): the room's 16:9 painting with its own dirt, when
  // that painting shows the job (cleaningDirt.ts LAND_GEO). Chosen once per cleaning, so
  // turning the phone mid-scrub keeps the dirt and the progress.
  const landscape = useLandscape();
  const [orient] = useState<"portrait" | "landscape">(() =>
    landscape &&
    (roomWide ? ROOM_TASKS[area] : [task]).every((t) => landscapeCleaningSupports(area, t, stage))
      ? "landscape"
      : "portrait",
  );
  const roomImage = orient === "landscape" ? landscapeCleaningArt(area, stage) : image;
  const stains = useMemo(
    () => makeStains(area, task, stage, roomWide, variant, orient),
    [area, roomWide, stage, task, variant, orient],
  );
  const marks = useMemo(() => stainMarks(stains, area, orient), [area, stains, orient]);
  // Everything that changes per stroke lives here, outside React state.
  const play = useMemo(
    () => ({
      wear: new Float64Array(marks.length),
      pointsLeft: stains.map((s) => marks.filter((m) => m.stain === s.id).length),
      cleared: new Uint8Array(stains.length),
      sprites: [] as HTMLCanvasElement[],
      streak: { count: 0, at: -Infinity },
      best: 0,
      startedAt: 0,
    }),
    [marks, stains],
  );
  const [stainsLeft, setStainsLeft] = useState(stains.length);
  const copy = TASK_COPY[task];
  const dimensions = cleanScene(area, orient);
  const roomTitle = area === "kitchen" ? "Kitchen" : area === "dining" ? "Dining area" : "Restroom";
  const stageHeightLimit = Math.max(320, gameViewport.height);
  const availableTools = roomWide
    ? TOOLS[area]
    : TOOLS[area].filter((tool) => marks.some((mark) => mark.tool === tool.id));
  const cleaningTool = availableTools.find((tool) => tool.id === activeTool) ?? availableTools[0]!;
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  };

  useEffect(() => {
    const target = document.querySelector<HTMLElement>("[data-game-content]");
    setPortalTarget(target);
    if (!target) return;
    const measure = () => {
      setGameViewport({ width: target.clientWidth || 540, height: target.clientHeight || 960 });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    // The screen under this one is not painted while the room is cleaned (styles.css `data-covered`): the Kitchen's steam, lamps and slow zoom went on behind it, and in Firefox
    // that took most of every frame (developer 2026-12-29; measured with tools/e2e/wipesmooth.mjs: the slowest frames 99 ms, now 13).
    target.dataset["covered"] = "";
    return () => {
      observer.disconnect();
      delete target.dataset["covered"];
    };
  }, []);

  // Paint the stains once, set up the effects layer; clean everything up on close.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!portalTarget || !canvas) return;
    // Every stain is its own small picture lying on the room (developer 2026-12-29, bug list 2, 3: "frame drop while wiping the dirt", Firefox): a stroke repaints only the stain
    // under the sponge. They used to be drawn together on one canvas as big as the room, and Firefox painted and sent all of it again on every move.
    play.sprites = stains.map((s) => {
      const sprite = paintStain(s);
      const reach = stainReach(s);
      const at = (v: number, total: number) => `${(v / total) * 100}%`;
      sprite.style.cssText = `position:absolute;pointer-events:none;left:${at(s.x - reach, dimensions.width)};top:${at(s.y - reach, dimensions.height)};width:${at(reach * 2, dimensions.width)};height:${at(reach * 2, dimensions.height)};opacity:${strengthOpacity(s.strength)}`;
      if (!reduced) sprite.style.transition = "opacity 260ms linear";
      return sprite;
    });
    canvas.replaceChildren(...play.sprites);
    canvas.dataset["cleared"] = "0";
    setGuide(nextGuide(activeToolRef.current));
    const fxCanvas = fxCanvasRef.current;
    if (fxCanvas && !reduced)
      fxRef.current = new CleaningFx(fxCanvas, dimensions.width, dimensions.height);
    const timers = timersRef.current;
    return () => {
      fxRef.current?.dispose();
      fxRef.current = null;
      cancelAnimationFrame(cursorRafRef.current);
      cursorRafRef.current = 0;
      window.clearTimeout(pctTimerRef.current);
      pctTimerRef.current = 0;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      window.clearTimeout(idleRef.current);
    };
    // the stains are fixed for this cleaning.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portalTarget, stains, play, reduced]);

  /** The next stain to point at: one the current tool cleans if any, else any left. */
  function nextGuide(toolNow: CleaningToolId) {
    const left = stains.filter((st) => !play.cleared[st.id]);
    const pickOne = left.find((st) => st.tool === toolNow) ?? left[0];
    return pickOne ? { x: pickOne.x, y: pickOne.y, tool: pickOne.tool } : null;
  }
  /** After 3.5 s without a scrub, point at a stain that's left (and its tool). */
  function armIdleGuide() {
    window.clearTimeout(idleRef.current);
    idleRef.current = window.setTimeout(() => {
      if (completeRef.current) return;
      const g = nextGuide(activeToolRef.current);
      setGuide(g);
      if (g && g.tool !== activeToolRef.current) setSuggest(g.tool);
    }, 3500);
  }

  /** Wear a stain where the brush passed: it fades there in proportion to the scrub. */
  function carve(index: number, from: Point, to: Point, radius: number, strength: number) {
    const s = stains[index]!;
    const ctx = play.sprites[index]?.getContext("2d");
    if (!ctx) return;
    const reach = stainReach(s);
    const ox = s.x - reach;
    const oy = s.y - reach;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = Math.min(1, strength * 0.9);
    ctx.lineCap = "round";
    ctx.lineWidth = radius * 1.5;
    ctx.beginPath();
    if (from.x === to.x && from.y === to.y) {
      ctx.arc(to.x - ox, to.y - oy, radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(from.x - ox, from.y - oy);
      ctx.lineTo(to.x - ox, to.y - oy);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A stain is gone: it fades and sparkles (no ping: the tool's own soft sound carries on); quick clears build a streak. */
  function clearStain(index: number) {
    if (play.cleared[index]) return;
    play.cleared[index] = 1;
    const t = performance.now();
    const sprite = play.sprites[index];
    if (sprite) sprite.style.opacity = "0"; // (it fades by its own transition)
    if (canvasRef.current)
      canvasRef.current.dataset["cleared"] = String(play.cleared.reduce((n, c) => n + c, 0));
    play.streak = nextStreak(play.streak, t);
    play.best = Math.max(play.best, play.streak.count);
    setStreak(play.streak.count);
    const s = stains[index]!;
    fxRef.current?.sparkle(s.x, s.y, play.streak.count);
    setStainsLeft(stains.length - play.cleared.reduce((n, c) => n + c, 0));
  }

  function setPct(pct: number) {
    const from = progressRef.current;
    if (pct === from) return;
    progressRef.current = pct;
    // the bar and its number follow five times a second: a new picture of the whole screen for every percent cost more than the wiping itself
    if (pct >= 100) setProgress(pct);
    else if (!pctTimerRef.current)
      pctTimerRef.current = window.setTimeout(() => {
        pctTimerRef.current = 0;
        setProgress(progressRef.current);
      }, 200);
    const m = milestoneCrossed(from, pct);
    // No cheer once the finale has started: "Spotless!" is the last word.
    if (m != null && pct < 100 && !completeRef.current) {
      const key = performance.now();
      setToast({ text: MILESTONE_COPY[m]!, key });
      AudioManager.playComboMilestone(m);
      later(() => setToast((current) => (current?.key === key ? null : current)), 1100);
    }
  }

  function finish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  }

  /** The way out. A room already clean (the ending is playing) keeps its clean: leaving only skips the ending (deep check 2026-11-28). */
  const leave = () => (completeRef.current ? finish() : onClose());

  /** Past the threshold: the last stains wipe themselves in a quick cascade, then "Spotless!". */
  function finale() {
    completeRef.current = true;
    window.clearTimeout(idleRef.current);
    setGuide(null);
    setSuggest(null);
    setToast(null);
    setToolHint(null);
    setPhase("finale");
    setScrubbing(false);
    if (cursorRef.current) cursorRef.current.style.opacity = "0";
    const left = stains.filter((s) => !play.cleared[s.id]);
    const step = reduced ? 0 : 55;
    left.forEach((s, k) =>
      later(
        () => {
          marks.forEach((m, i) => {
            if (m.stain === s.id) play.wear[i] = s.toughness;
          });
          clearStain(s.id);
        },
        step * (k + 1),
      ),
    );
    later(
      () => {
        setPct(100);
        setResult({
          time: performance.now() - (play.startedAt || performance.now()),
          best: play.best,
        });
        setPhase("spotless");
        AudioManager.playSpotless();
        later(finish, reduced ? 1100 : 2400);
      },
      step * (left.length + 1) + (reduced ? 0 : 200),
    );
  }

  /** Where the room lies on the screen. */
  const measure = (canvas: HTMLElement) => {
    const r = canvas.getBoundingClientRect();
    return (rectRef.current = {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      kx: r.width > 0 ? canvas.offsetWidth / r.width : 1,
      ky: r.height > 0 ? canvas.offsetHeight / r.height : 1,
    });
  };

  const scrubAt = (event: PointerEvent<HTMLDivElement>, from: Point | null) => {
    const canvas = canvasRef.current;
    if (!canvas || completeRef.current) return;
    // (measured once a stroke: asking the page for it on every move made it lay itself out again each time)
    const rect = (from && rectRef.current) || measure(canvas);
    const current = {
      x: ((event.clientX - rect.left) / rect.width) * dimensions.width,
      y: ((event.clientY - rect.top) / rect.height) * dimensions.height,
    };
    // The tool sits in the stage's own (layout) pixels, but the pointer is in screen pixels: when GameShell scales the whole game to the window (a wide or a big window) the two differ,
    // and the sponge drifted away from the finger by the scale (developer 2026-12-07). Convert by the canvas' layout size over its drawn size.
    moveCursor((event.clientX - rect.left) * rect.kx, (event.clientY - rect.top) * rect.ky);
    const start = from ?? current;
    const stroke = from ? Math.hypot(current.x - from.x, current.y - from.y) : null;
    const amount = scrubAmount(stroke);
    const radius = toolRadius(activeTool);
    const touched = new Set<number>();
    marks.forEach((mark, index) => {
      if (mark.tool !== activeTool || play.cleared[mark.stain]) return;
      const tough = stains[mark.stain]!.toughness;
      if (play.wear[index]! >= tough) return;
      if (distanceToSegmentSquared(mark.point, start, current) > radius ** 2) return;
      play.wear[index] = Math.min(tough, play.wear[index]! + amount);
      if (play.wear[index]! >= tough) play.pointsLeft[mark.stain]!--;
      touched.add(mark.stain);
    });
    lastPointRef.current = current;
    // The tool's sound follows the hand while it rubs (developer 2026-11-22): one soft recorded bed, a little fuller on dirt than on a clean spot.
    AudioManager.washStroke(
      TOOL_SOUND[activeTool],
      (stroke === null ? 0.35 : Math.min(1, stroke / 18)) * (touched.size ? 1 : 0.6),
    );
    if (touched.size) {
      if (!play.startedAt) play.startedAt = performance.now();
      for (const index of touched) {
        carve(index, start, current, radius, amount / stains[index]!.toughness);
        if (play.pointsLeft[index]! <= 0) clearStain(index);
      }
      fxRef.current?.scrub(
        activeTool,
        current.x,
        current.y,
        Math.min(3, 1 + Math.floor((stroke ?? 0) / 14)),
      );
      setToolHint((hint) => (hint === null ? hint : null));
      setSuggest((t) => (t === null ? t : null));
      setGuide((g) => (g === null ? g : null));
      armIdleGuide();
    } else {
      // Rubbing a mark with the wrong tool: say which tool it needs and light that button.
      const wrongTool = marks.find(
        (mark) =>
          mark.tool !== activeTool &&
          !play.cleared[mark.stain] &&
          distanceToSegmentSquared(mark.point, start, current) <= radius ** 2,
      );
      if (wrongTool) {
        const hint = `Use the ${TOOL_LOOK[wrongTool.tool].name.toLowerCase()} here`;
        setToolHint((h) => (h === hint ? h : hint));
        setSuggest((t) => (t === wrongTool.tool ? t : wrongTool.tool));
      }
    }
    const share = cleanedShare(play.wear, marks, stains);
    setPct(Math.min(99, Math.round(share * 100)));
    if (share >= CLEAN_THRESHOLD && !completeRef.current) finale();
  };

  /** The tool follows the finger, rocking as it scrubs. */
  function moveCursor(x: number, y: number) {
    cursorAtRef.current = { x, y };
    // once a frame, however many moves a quick mouse sends
    if (cursorRafRef.current) return;
    const show = () => {
      cursorRafRef.current = 0;
      const el = cursorRef.current;
      if (!el || completeRef.current) return;
      // it rocks while it scrubs, and lies still while the mouse only carries it
      if (activePointerRef.current !== null) movesRef.current++;
      const tilt = reduced ? -12 : -12 + Math.sin(movesRef.current * 0.9) * 14;
      const p = cursorAtRef.current;
      el.style.opacity = "1";
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-35%, -75%) rotate(${tilt}deg)`;
    };
    if (cursorRef.current?.style.opacity === "1")
      cursorRafRef.current = requestAnimationFrame(show);
    else show();
  }

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || completeRef.current) return;
    event.preventDefault();
    activePointerRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    lastPointRef.current = null;
    setScrubbing(true);
    scrubAt(event, null);
  };
  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    // The tool is always in the hand (developer 2026-12-29, bug list 2, 3): with a mouse it goes along before and after the rub as well.
    if (activePointerRef.current === null && event.pointerType === "mouse" && canvasRef.current) {
      const rect = rectRef.current ?? measure(canvasRef.current);
      moveCursor((event.clientX - rect.left) * rect.kx, (event.clientY - rect.top) * rect.ky);
      return;
    }
    if (activePointerRef.current !== event.pointerId) return;
    event.preventDefault();
    scrubAt(event, lastPointRef.current);
  };
  const handleUp = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return;
    activePointerRef.current = null;
    lastPointRef.current = null;
    setScrubbing(false);
    // (lifted, it lies where it was: it does not vanish between two rubs)
  };
  const handleOut = () => {
    if (activePointerRef.current === null && cursorRef.current)
      cursorRef.current.style.opacity = "0";
  };
  /** The mouse came back, or the window changed while it was away: the room is measured again. */
  const handleOver = () => {
    if (activePointerRef.current === null) rectRef.current = null;
  };

  const selectTool = (next: CleaningToolId) => {
    setActiveTool(next);
    setToolHint(null);
    setSuggest(null);
    setGuide((g) => (g ? nextGuide(next) : g));
  };

  const roomTest = ROOM_CLEANING_TESTS.find((entry) => entry.area === area);
  // in four steps: this lies over the whole room, so every change of it paints the whole room again
  const shine = phase === "play" ? Math.floor(progress / 25) / 4 : 1;
  const pctOf = (v: number, total: number) => `${(v / total) * 100}%`;
  const modal = (
    <div
      className="absolute inset-0 z-[100] flex min-h-0 items-stretch justify-stretch overflow-hidden bg-[#1b100a] p-0"
      data-covers=""
      style={{ touchAction: "none", overscrollBehavior: "contain" }}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) leave();
      }}
    >
      <section
        // Landscape: the room on the left at full height; the title, tools and progress in a
        // column on the right.
        className="relative mx-auto flex h-full w-full max-w-[560px] min-h-0 flex-col overflow-hidden bg-[#fff3d9] shadow-[0_24px_90px_rgba(0,0,0,.5)] ring-1 ring-[#d5a65a] land:grid land:max-w-none land:grid-cols-[minmax(0,1fr)_clamp(232px,15.2%,300px)] land:grid-rows-[auto_minmax(0,1fr)]"
        data-orient-scene={orient}
        style={{ maxHeight: stageHeightLimit }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`clean-title-${area}`}
        data-testid={`${area}-cleaning-prototype`}
      >
        {/* Header: what this cleaning is, and the way out. */}
        <header className="relative z-20 flex shrink-0 items-center gap-2.5 border-b border-[#dfc79e]/70 bg-[linear-gradient(135deg,rgba(255,249,233,.97),rgba(240,215,169,.94))] px-2.5 py-1 shadow-sm land:col-start-2 land:row-start-1 land:gap-2 land:border-l land:px-2.5">
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#6b3d20] text-[20px] text-[#fff2d5] shadow land:hidden"
            aria-hidden
          >
            {area === "kitchen" ? "🍳" : area === "dining" ? "🍽️" : "🚻"}
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id={`clean-title-${area}`}
              className="line-clamp-2 font-display text-[16px] font-black leading-[1.15] text-walnut-dark"
            >
              {roomWide ? roomTest?.title : (copy?.title ?? `Clean the ${roomTitle.toLowerCase()}`)}
            </h2>
            {/* The instruction is the status line under the room in portrait (one place, so the room gets the height); the side column has room for it. */}
            <p className="mt-0.5 hidden font-ui text-[12.5px] font-semibold leading-snug text-walnut/90 land:line-clamp-3">
              {roomWide
                ? roomTest?.subtitle
                : (copy?.instruction ?? `Scrub the dirt in the ${roomTitle.toLowerCase()}.`)}
            </p>
            {previewOnly ? (
              <span className="mt-1 inline-flex rounded-full bg-[#788a70]/15 px-2 py-0.5 font-display text-[13px] uppercase tracking-wide text-olive">
                Practice · no save or supplies
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={leave}
            aria-label={`Close ${roomTitle.toLowerCase()} cleaning`}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-walnut/15 bg-white/70 font-ui text-xl font-black text-walnut-dark"
          >
            ×
          </button>
        </header>
        {previewOnly ? (
          <span className="sr-only" data-testid="cleaning-test-mode">
            Practice only. Progress and supplies are not saved.
          </span>
        ) : null}

        {/* The room, fitted whole between the header and the tools (nothing covers the dirt). */}
        <div
          className="relative grid min-h-0 flex-1 place-items-center bg-[#2a1b12] land:col-start-1 land:row-span-2 land:row-start-1"
          style={{ containerType: "size" }}
        >
          {/* Whatever the room does not cover (a tall or a short phone) is the same painting, enlarged and darkened (no blur: YouTube Playables Design 1), so the screen
              is full with no empty bars (developer 2026-11-16). It is a still layer BEHIND the room: nothing filters the room itself. */}
          <img
            src={roomImage}
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover"
            decoding="async"
            draggable={false}
            data-testid="cleaning-backdrop"
          />
          <span className="pointer-events-none absolute inset-0 bg-[#1b100a]/35" aria-hidden />
          {/* Centred by layout, on its own still layer, with no filter or blur over the painting: on an iPhone a
              half-pixel transform and a live filter made the room shiver while the guide pulsed (developer 2026-11-06). */}
          <div
            className="kc-clean-stage relative overflow-hidden bg-[#38261b] ring-1 ring-[#89603e]"
            style={{
              width: `min(100cqw, calc(100cqh * ${dimensions.width} / ${dimensions.height}))`,
              aspectRatio: `${dimensions.width} / ${dimensions.height}`,
              touchAction: "none",
              overscrollBehavior: "contain",
            }}
            data-testid="cleaning-stage"
          >
            <img
              src={roomImage}
              alt={`${roomTitle} from the current restaurant map`}
              className="block h-full w-full select-none object-fill"
              decoding="sync"
              draggable={false}
            />
            {/* The room brightens as it gets clean. */}
            <span
              className="pointer-events-none absolute inset-0 bg-[#2a1b12] transition-opacity duration-300"
              style={{ opacity: 0.16 * (1 - shine) }}
              data-testid="cleaning-dim"
              aria-hidden
            />
            <div
              ref={canvasRef}
              role="img"
              className="absolute inset-0 h-full w-full touch-none overflow-hidden overscroll-contain"
              style={{ touchAction: "none", overscrollBehavior: "contain" }}
              onPointerDown={handleDown}
              onPointerMove={handleMove}
              onPointerUp={handleUp}
              onPointerCancel={handleUp}
              onPointerEnter={handleOver}
              onPointerLeave={handleOut}
              onLostPointerCapture={handleUp}
              data-testid="cleaning-dirt"
              data-stains={stains.length}
              aria-label={`Drag the ${cleaningTool.name.toLowerCase()} over the dirt in the ${roomTitle.toLowerCase()}`}
            />
            <canvas
              ref={fxCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
              data-testid="cleaning-fx"
              aria-hidden
            />
            {/* Where to rub: a pulsing ring and the tool rubbing over it. */}
            {guide && phase === "play" && !scrubbing ? (
              <span
                className="pointer-events-none absolute"
                style={{
                  left: pctOf(guide.x, dimensions.width),
                  top: pctOf(guide.y, dimensions.height),
                }}
                data-testid="cleaning-guide"
                data-tool={guide.tool}
                aria-hidden
              >
                <span className="kc-clean-ring absolute -left-7 -top-7 h-14 w-14 rounded-full border-[3px] border-white/90 shadow-[0_0_14px_rgba(255,236,170,.9)]" />
                <span className="kc-clean-ghost absolute -left-2 -top-9">
                  <CleaningToolIcon tool={guide.tool} size={38} />
                </span>
              </span>
            ) : null}
            {/* The tool in the hand follows the finger, rocking as it scrubs. */}
            <span
              ref={cursorRef}
              // (while the pulsing guide shows its own tool at rest, the lifted one is not drawn a second time)
              className={`pointer-events-none absolute left-0 top-0 leading-none opacity-0 [will-change:transform] ${guide && phase === "play" && !scrubbing ? "invisible" : ""}`}
              aria-hidden
            >
              <CleaningToolIcon tool={cleaningTool.id} size={orient === "landscape" ? 64 : 52} />
            </span>
            {streak >= 2 && phase === "play" ? (
              <span
                key={streak}
                className="kc-clean-pop pointer-events-none absolute right-2 top-2 rounded-full border border-white/80 bg-[#6b3d20]/90 px-3 py-1 font-display text-[15px] text-[#ffe9b0] shadow"
                data-testid="cleaning-streak"
                data-streak={streak}
              >
                ✨ Streak ×{streak}
              </span>
            ) : null}
            {toast ? (
              <div className="pointer-events-none absolute inset-x-0 top-[12%] flex justify-center">
                <span
                  key={toast.key}
                  className="kc-clean-toast rounded-full bg-white/95 px-4 py-1.5 font-display text-[17px] font-black text-walnut-dark shadow"
                  data-testid="cleaning-milestone"
                >
                  {toast.text}
                </span>
              </div>
            ) : null}
            {phase === "spotless" ? (
              <div
                className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle,rgba(255,250,230,.6),rgba(255,250,230,0)_70%)]"
                data-testid="cleaning-spotless"
              >
                <span className="kc-clean-sheen" aria-hidden />
                <div className="kc-clean-banner rounded-2xl border-2 border-[#e7c37a] bg-[#fffaf0]/95 px-5 py-3 text-center shadow-lg">
                  <p className="font-display text-[28px] font-black leading-none text-walnut-dark">
                    ✨ Spotless! ✨
                  </p>
                  {result ? (
                    <p className="mt-1 font-ui text-[13px] font-bold text-walnut/90">
                      ⏱ {formatTime(result.time)}
                      {result.best >= 2 ? ` · 🔥 best streak ×${result.best}` : ""}
                    </p>
                  ) : null}
                  <KButton variant="sage" className="mt-2 min-h-12 px-6" onClick={finish}>
                    Done ✓
                  </KButton>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Tools and progress, below the room. */}
        <div className="relative z-20 shrink-0 border-t border-[#dfc79e]/80 bg-[linear-gradient(0deg,rgba(255,243,217,1),rgba(255,247,230,.98))] px-2.5 pb-[max(.375rem,env(safe-area-inset-bottom))] pt-1.5 land:col-start-2 land:row-start-2 land:flex land:min-h-0 land:flex-col land:justify-end land:overflow-y-auto land:border-l land:border-t-0">
          {/* Wide: the tool in the hand, large, in the free middle of the column. */}
          <div
            className="hidden min-h-0 flex-1 place-items-center land:grid [@media(max-height:519px)]:!hidden"
            data-testid="cleaning-tool-large"
            aria-hidden
          >
            <span className="grid h-40 w-40 place-items-center rounded-full border-[3px] border-[#e0a63a] bg-[radial-gradient(circle,#fffdf6_35%,#ffeec4)] shadow-[0_4px_0_#cf9d62,0_10px_18px_-4px_rgba(34,18,8,.4)]">
              <CleaningToolIcon tool={cleaningTool.id} size={104} />
            </span>
          </div>
          {availableTools.length > 1 ? (
            <div
              className="mb-1.5 flex justify-center gap-1.5"
              role="group"
              aria-label="Cleaning tools"
            >
              {availableTools.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTool(t.id)}
                  aria-pressed={activeTool === t.id}
                  data-tool={t.id}
                  data-suggested={suggest === t.id || undefined}
                  title={`${t.name} · ${t.use}`}
                  className={`relative flex min-h-12 min-w-12 flex-1 basis-0 flex-col items-center justify-center rounded-xl border px-1 py-1 shadow-sm transition ${
                    activeTool === t.id
                      ? "border-[#a3602c] bg-[#6b3d20] text-[#fff4dc] ring-2 ring-[#d7a85a]"
                      : "border-[#d9c39a] bg-[#fffaf0] text-walnut-dark"
                  } ${suggest === t.id ? "kc-clean-suggest" : ""}`}
                >
                  <CleaningToolIcon tool={t.id} size={26} />
                  <span className="mt-0.5 max-w-full truncate font-display text-[13px] leading-tight">
                    {t.name}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
          <div className="mb-1 flex items-center justify-between font-display text-[14px] text-walnut-dark">
            <span data-testid="cleaning-stains-left">
              {stainsLeft > 0
                ? `🫧 ${stainsLeft} ${stainsLeft === 1 ? "stain" : "stains"} left`
                : "✨ All clean"}
            </span>
            <span className="flex items-center gap-1 text-walnut/90">
              <CleaningToolIcon tool={cleaningTool.id} size={18} />
              {cleaningTool.name}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="h-3 flex-1 overflow-hidden rounded-full bg-[#d9c5a5]"
              role="progressbar"
              aria-label={`${roomTitle} cleaning progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="kc-clean-bar h-full rounded-full transition-[width] duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="w-11 text-right font-display text-[15px] text-walnut-dark">
              {progress}%
            </span>
          </div>
          {/* ONE fixed line for the status and for the "use the other tool" hint (developer 2026-11-13: the hint had its own empty 32 px row, which
              took height from the room). Its height never changes, so the room above never resizes or shifts when wiping starts
              (developer 2026-11-08: "the restroom image still shakes"). */}
          <p
            className="mt-1 flex h-5 items-center justify-center overflow-hidden whitespace-nowrap text-center land:h-10 land:whitespace-normal font-hand text-[14px] leading-tight text-walnut/90"
            data-testid="cleaning-hint-slot"
            {...(toolHint ? { role: "status", "aria-live": "polite" as const } : {})}
          >
            {toolHint ? (
              <span className="flex min-w-0 items-center gap-1 font-display text-[14.5px] text-[#8e5423]">
                {suggest ? <CleaningToolIcon tool={suggest} size={16} /> : null}
                <span className="truncate">{toolHint}</span>
              </span>
            ) : phase !== "play" ? (
              "✨ Sparkling!"
            ) : scrubbing ? (
              "Keep scrubbing · tough stains take a few rubs"
            ) : progress === 0 ? (
              <span className="truncate land:whitespace-normal">
                Drag the {cleaningTool.name.toLowerCase()} over the dirt
              </span>
            ) : (
              `${cleaningTool.name} · ${cleaningTool.use}`
            )}
          </p>
          {previewOnly ? null : (
            <CleanerHelp
              area={area}
              onHired={onClose}
              className="hh-column mx-auto mt-1.5 w-full max-w-[340px]"
            />
          )}
        </div>
      </section>
    </div>
  );

  return portalTarget ? createPortal(modal, portalTarget) : null;
}
