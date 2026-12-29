import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  DONENESS_LINE,
  OVEN,
  bakeStage,
  donenessAt,
  donenessLabel,
  type Doneness,
  type OvenBread,
} from "@/game/cooking/ovenStep";
import { AudioManager } from "@/game/AudioManager";
import { PauseManager } from "@/game/PauseManager";
import { basicUrl, cookUrl, stepArt } from "../cooking/stoveDraw";
import { useLandscape } from "./layoutMode";
import "./oven.css";

/** Nothing is drawn before all its pictures are in; a line that is too slow gets the oven anyway after this long. */
const ART_WAIT_MS = 6000;

/** The pictures of one bake: the open oven and the slices (garlic bread also as plain bread, before the butter). */
const ovenArt = (bread: OvenBread, wide: boolean): string[] => [
  cookUrl(`room-oven-${wide ? "wide" : "tall"}`),
  cookUrl(`slice-${bread}`),
  ...(bread === "garlic" ? [cookUrl("slice-bread")] : []),
];
/** Fetched while the player is still cutting (Preparation.tsx). */
export function warmOvenArt(bread: OvenBread, wide: boolean): void {
  for (const url of ovenArt(bread, wide)) new Image().src = url;
}

/** Where the slices lie on the tray (across, towards the viewer) and how broad each is, in parts of the tray; by how many there are. */
const LIE: Readonly<Record<number, { w: number; at: readonly (readonly [number, number])[] }>> = {
  1: { w: 0.5, at: [[0.5, 0.5]] },
  2: {
    w: 0.42,
    at: [
      [0.27, 0.42],
      [0.73, 0.58],
    ],
  },
  3: {
    w: 0.32,
    at: [
      [0.17, 0.4],
      [0.5, 0.62],
      [0.83, 0.4],
    ],
  },
  4: {
    w: 0.29,
    at: [
      [0.2, 0.22],
      [0.68, 0.22],
      [0.34, 0.78],
      [0.83, 0.78],
    ],
  },
};
/** The empty tray in each painted oven, in parts of the picture: its far edge and its near edge (left, right, y). */
const TRAY = {
  wide: { far: [0.225, 0.79, 0.47], near: [0.135, 0.875, 0.77] },
  tall: { far: [0.19, 0.82, 0.555], near: [0.1, 0.91, 0.668] },
} as const;

/**
 * "TAKE IT OUT" (bug report 2026-11-29: "sometimes it does not respond to a touch at the edge of the button and the bread becomes late"). Two things
 * did that: it answered only when the finger LIFTED, and the shared press effect shrank and dropped the button under a finger on its edge, so the
 * lift landed outside it and the tap was lost. This button answers the moment it is TOUCHED, never moves, is taller, and its touch area reaches
 * 10 px past what is drawn. A keyboard (a click with no pointer) still works; the oven takes only the first answer.
 */
function TakeItOut({
  ready,
  onTake,
  id = "oven-take",
  children,
}: {
  ready: boolean;
  onTake: () => void;
  id?: string;
  children: React.ReactNode;
}) {
  const take = () => {
    if (!ready) return;
    AudioManager.playSfx("tap");
    onTake();
  };
  return (
    <button
      type="button"
      data-testid={id}
      disabled={!ready}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        take();
      }}
      onClick={(e) => {
        // (a pointer's click has already been answered on its way down)
        if (e.detail === 0) take();
      }}
      className={cn("ov-take", !ready && "opacity-45")}
    >
      {children}
    </button>
  );
}

/**
 * The oven (Transformation Phase C, ovenStep.ts): the player's slices go in, brown, and the player takes them out, ideally in the golden window.
 * Presentation only: `onDone` hands back to Preparation, which goes on to the stove. The doneness picks a line and how brown the bread lies on the plate,
 * never the grade, the score or the pay.
 *
 *  - placing (the slices slide onto the tray) → for garlic bread, butter (the player spreads the garlic butter) → baking (doneness rises) → done (the line);
 *  - "Take it out" (or the bake ending by itself) finishes once; a second tap does nothing;
 *  - Reduced Motion: no sliding, steam or flicker, the same bake and button.
 *
 * RULE CHANGE (developer 2026-12-29, bug document 1): painted pictures, no film. The slices are the bread that was cut (country loaf or baguette), as many as the
 * served dish has, in four paintings that fade into each other by the bake clock: what is seen IS the clock, so the golden bread is there exactly in the golden window.
 */
export function OvenStep({
  name,
  bread,
  count,
  reducedMotion,
  onDone,
}: {
  name: string;
  bread: OvenBread;
  count: number;
  reducedMotion: boolean;
  /** `doneness`: 0-1, as the bread came out. */
  onDone: (doneness: number) => void;
}) {
  const wide = useLandscape();
  const [artIn, setArtIn] = useState(false);
  const [buttered, setButtered] = useState(bread !== "garlic");
  const [state, setState] = useState<"placing" | "butter" | "baking" | "done">("placing");
  const [doneness, setDoneness] = useState(0);
  const [result, setResult] = useState<Doneness | null>(null);
  const finished = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // All the pictures together, then the oven is shown and the slices go in.
  useEffect(() => {
    let on = true;
    const show = () => on && setArtIn(true);
    void Promise.all(
      ovenArt(bread, wide).map((url) => {
        const im = new Image();
        im.src = url;
        return im.decode().catch(() => {});
      }),
    ).then(show);
    const late = window.setTimeout(show, ART_WAIT_MS);
    return () => {
      on = false;
      window.clearTimeout(late);
    };
  }, [bread, wide]);

  const takeOut = (d: number) => {
    if (finished.current) return;
    finished.current = true;
    const label = donenessLabel(d);
    setResult(label);
    setState("done");
    AudioManager.playSfx("bell");
    doneTimer.current = window.setTimeout(() => onDoneRef.current(d), OVEN.RESULT_MS);
  };
  const doneTimer = useRef<number | null>(null);
  const takeOutRef = useRef(takeOut);
  takeOutRef.current = takeOut;
  // the bake as of this very frame, for a tap that lands between two renders
  const donenessRef = useRef(0);

  useEffect(() => {
    if (!artIn) return;
    // A fresh bake per mount (React StrictMode mounts twice in development).
    finished.current = false;
    let raf = 0;
    const placed = window.setTimeout(
      () => {
        if (!buttered) {
          setState("butter");
          return;
        }
        setState("baking");
        // Only unpaused time bakes (deep check 2026-11-27: Playgama asks gameplay to stop during its pause: an ad, the player switching away).
        let baked = 0;
        let last = performance.now();
        const tick = (now: number) => {
          if (finished.current) return;
          const away = PauseManager.isPaused();
          if (!away) baked += Math.max(0, now - last);
          last = now;
          const d = donenessAt(baked);
          donenessRef.current = d;
          setDoneness(d);
          if (d >= 1) return takeOutRef.current(1);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      // (the butter was spread on slices that are in already)
      reducedMotion ? 0 : buttered && bread === "garlic" ? 700 : OVEN.PLACE_MS,
    );
    return () => {
      // Interrupted (a restart, leaving): nothing fires afterwards.
      finished.current = true;
      window.clearTimeout(placed);
      cancelAnimationFrame(raf);
      if (doneTimer.current !== null) window.clearTimeout(doneTimer.current);
    };
    // One bake per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artIn, buttered]);

  const zone = donenessLabel(doneness);
  const stage = bakeStage(doneness);
  const { far, near } = TRAY[wide ? "wide" : "tall"];
  const lie = LIE[count] ?? LIE[3]!;
  const spots = lie.at.map(([u, v]) => {
    const l = far[0] + (near[0] - far[0]) * v;
    const r = far[1] + (near[1] - far[1]) * v;
    return { x: l + (r - l) * u, y: far[2] + (near[2] - far[2]) * v, w: (r - l) * lie.w };
  });
  const layers = (from: OvenBread, at: number, look: number) => {
    const low = Math.min(3, Math.floor(at));
    const part = at - low;
    return [0, 1, 2, 3].map((s) => (
      <i
        key={s}
        style={{
          backgroundImage: `url("${cookUrl(`slice-${from}`)}")`,
          backgroundPosition: `${look * 100}% ${(s * 100) / 3}%`,
          opacity: s === low ? 1 : s === low + 1 ? part : 0,
        }}
      />
    ));
  };

  return (
    <div
      className="ov-root absolute inset-0 z-[55]"
      data-testid="oven-step"
      data-state={artIn ? state : "loading"}
      data-zone={result ?? zone}
      data-bread={bread}
      data-stage={stage.toFixed(2)}
      data-wide={wide ? "on" : "off"}
      data-calm={reducedMotion ? "on" : "off"}
      role="dialog"
      aria-label={`Baking ${name}`}
    >
      {artIn ? (
        <div className={wide ? "ov-pic ov-wide" : "ov-pic ov-tall"} aria-hidden="true">
          <img
            src={cookUrl(`room-oven-${wide ? "wide" : "tall"}`)}
            alt=""
            draggable={false}
            data-testid="oven-room"
          />
          {spots.map(({ x, y, w }, i) => (
            <div
              key={i}
              className="ov-slice"
              data-testid="oven-slice"
              style={{
                left: `${x * 100}%`,
                top: `${y * 100}%`,
                width: `${w * 100}%`,
                animationDelay: `${i * 170}ms`,
              }}
            >
              {bread === "garlic" ? (
                <>
                  <span style={{ opacity: buttered ? 0 : 1 }}>{layers("bread", 0, i % 2)}</span>
                  <span style={{ opacity: buttered ? 1 : 0 }}>
                    {layers("garlic", stage, i % 2)}
                  </span>
                </>
              ) : (
                <span>{layers(bread, stage, i % 2)}</span>
              )}
              {state === "baking" && !reducedMotion && stage > 0.7 ? (
                <img
                  className="ov-steam"
                  src={cookUrl(stage > 2.35 ? "smoke" : "steam")}
                  alt=""
                  draggable={false}
                  style={{
                    opacity: Math.min(0.75, (stage - 0.7) * 0.6),
                    animationDelay: `${-i * 700}ms`,
                  }}
                />
              ) : null}
            </div>
          ))}
          <div className="ov-glow" />
        </div>
      ) : null}
      <div className="ov-head">
        <img src={stepArt("timer")} alt="" draggable={false} />
        <p>
          <small>Into the oven</small>
          <b>{name}</b>
        </p>
      </div>
      <div className="ov-panel" data-testid="oven-panel">
        <div className="relative h-4 w-full overflow-hidden rounded-full bg-ivory/20">
          <div
            className="absolute inset-y-0 bg-[#5a1f10]/70"
            style={{ left: `${OVEN.BURNT_FROM * 100}%`, right: 0 }}
          />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#f5deb3,#d99a3a,#7a3e12)]"
            style={{ width: `${Math.round(doneness * 1000) / 10}%` }}
            data-testid="oven-doneness"
          />
          <div
            className="absolute inset-y-0 border-x-2 border-[#fff3c4] bg-gold/70"
            style={{
              left: `${OVEN.GOLDEN_FROM * 100}%`,
              width: `${(OVEN.GOLDEN_TO - OVEN.GOLDEN_FROM) * 100}%`,
            }}
            data-testid="oven-window"
          />
        </div>
        <div className="relative mb-1 mt-1 h-4 w-full font-ui text-[12px] font-bold text-ivory">
          <span className="absolute left-0">Pale</span>
          <span
            className="absolute -translate-x-1/2 text-gold"
            style={{ left: `${((OVEN.GOLDEN_FROM + OVEN.GOLDEN_TO) / 2) * 100}%` }}
          >
            Golden
          </span>
          <span className="absolute right-0">Burnt</span>
        </div>
        {state === "done" && result ? (
          <p className="ov-line anim-pop" data-testid="oven-result">
            {DONENESS_LINE[result]}
          </p>
        ) : !buttered ? (
          <TakeItOut id="oven-butter" ready={state === "butter"} onTake={() => setButtered(true)}>
            <img src={basicUrl("butter")} alt="" draggable={false} />
            Spread the garlic butter
          </TakeItOut>
        ) : (
          <TakeItOut
            ready={state === "baking"}
            onTake={() => takeOutRef.current(donenessRef.current)}
          >
            <img src={stepArt("out")} alt="" draggable={false} />
            Take it out
          </TakeItOut>
        )}
      </div>
    </div>
  );
}
