import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  BAKE_TEXT,
  DONENESS_LINE,
  OVEN,
  TRAY_MS,
  TRAY_TEXT,
  bakeStage,
  donenessAt,
  donenessLabel,
  plainBread,
  type Doneness,
  type OvenBread,
  type TrayStep,
} from "@/game/cooking/ovenStep";
import { AudioManager } from "@/game/AudioManager";
import { PauseManager } from "@/game/PauseManager";
import { basicUrl, cookUrl, kitchenUrl, stepArt } from "../cooking/stoveDraw";
import { useLandscape } from "./layoutMode";
import "./oven.css";

/** Nothing is drawn before all its pictures are in; a line that is too slow gets the oven anyway after this long. */
const ART_WAIT_MS = 6000;

const counterUrl = (kitchen: number, wide: boolean) =>
  kitchenUrl(kitchen, `bare-${wide ? "wide" : "tall"}`);
const PROPS: Readonly<Record<TrayStep, readonly string[]>> = {
  mash: ["bowl-butter", "bowl-garlicbutter", "spoon-butter", "spoon-garlicbutter"],
  spread: [],
  oil: ["basic-oil"],
  cheddar: ["tray-cheddar"],
};
/** The pictures of one bake: the open oven and the slices, and for bread that is dressed first the kitchen's counter with the tray and what goes on. */
const ovenArt = (
  bread: OvenBread,
  before: readonly TrayStep[],
  kitchen: number,
  wide: boolean,
): string[] => [
  cookUrl(`room-oven-${wide ? "wide" : "tall"}`),
  ...[...new Set([bread, plainBread(bread)])].map((b) => cookUrl(`slice-${b}`)),
  ...(before.length
    ? [counterUrl(kitchen, wide), cookUrl("oven-tray"), kitchenUrl(kitchen, "tray")]
    : []),
  ...(before.includes("mash") ? [cookUrl("tray-garlic-smashed")] : []),
  ...before.flatMap((s) => PROPS[s].map(cookUrl)),
];
/** Fetched while the player is still cutting (Preparation.tsx). */
export function warmOvenArt(
  bread: OvenBread,
  before: readonly TrayStep[],
  kitchen: number,
  wide: boolean,
): void {
  for (const url of ovenArt(bread, before, kitchen, wide)) new Image().src = url;
}
const TRAY_ICON: Readonly<Record<TrayStep, string>> = {
  mash: stepArt("stir"),
  spread: cookUrl("bowl-garlicbutter"),
  oil: basicUrl("oil"),
  cheddar: cookUrl("tray-cheddar"),
};
const iconOf = (step: TrayStep | undefined) => (step ? TRAY_ICON[step] : stepArt("in"));
/** The same step on its button, in two or three words. */
const TRAY_BUTTON: Readonly<Record<TrayStep, string>> = {
  mash: "Mash it in",
  spread: "Spread the butter",
  oil: "Pour the oil",
  cheddar: "Add the cheddar",
};
const TRAY_SOUND = {
  mash: "sauceProduce",
  spread: "crateSlide",
  oil: "sauceLiquid",
  cheddar: "sortPlace",
} as const satisfies Record<TrayStep, string>;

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
  /** The tray by itself on the counter (oven-tray.webp). */
  counter: { far: [0.161, 0.855, 0.18], near: [0.05, 0.96, 0.84] },
} as const;
/** The middle and the breadth of every slice on a tray, in parts of its picture. */
function spotsOn(tray: keyof typeof TRAY, count: number) {
  const { far, near } = TRAY[tray];
  const lie = LIE[count] ?? LIE[3]!;
  return lie.at.map(([u, v]) => {
    const l = far[0] + (near[0] - far[0]) * v;
    const r = far[1] + (near[1] - far[1]) * v;
    return { x: l + (r - l) * u, y: far[2] + (near[2] - far[2]) * v, w: (r - l) * lie.w };
  });
}

/** One slice: its picture at this stage of the bake (0 as cut), one stage fading into the next. `look`: which of the two slices it is. */
function layers(from: OvenBread, at: number, look: number) {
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
}

/**
 * THE TRAY ON THE COUNTER (RULE CHANGE, developer 2026-12-29: bread is dressed before it goes into the oven, not inside it): the player's own kitchen, the slices on the
 * tray, and what goes on them beside it. `done`: how many of `before` have been done; the last one done is the one that is moving.
 */
function CounterScene({
  bread,
  before,
  done,
  count,
  kitchen,
  wide,
}: {
  bread: OvenBread;
  before: readonly TrayStep[];
  done: number;
  count: number;
  kitchen: number;
  wide: boolean;
}) {
  const has = (s: TrayStep) => before.includes(s) && before.indexOf(s) < done;
  const now = before[done - 1];
  const mashed = has("mash");
  const plain = plainBread(bread);
  const topped = has("spread") || has("cheddar");
  const heap = before.includes("mash")
    ? { food: "garlic-smashed", gone: mashed }
    : before.includes("cheddar")
      ? { food: "cheddar", gone: has("cheddar") }
      : null;
  return (
    <div className={wide ? "ov-counter ov-wide" : "ov-counter ov-tall"} aria-hidden="true">
      <img className="ov-room" src={counterUrl(kitchen, wide)} alt="" draggable={false} />
      <div className="ov-tray" data-testid="oven-tray">
        <img src={cookUrl("oven-tray")} alt="" draggable={false} />
        {spotsOn("counter", count).map(({ x, y, w }, i) => (
          <div
            key={i}
            className={cn("ov-slice", has("oil") && "ov-oiled")}
            data-testid="oven-slice"
            style={{
              left: `${x * 100}%`,
              top: `${y * 100}%`,
              width: `${w * 100}%`,
              animationDelay: `${i * 130}ms`,
            }}
          >
            <span style={{ transitionDelay: `${250 + i * 220}ms`, opacity: topped ? 0 : 1 }}>
              {layers(plain, 0, i % 2)}
            </span>
            {plain !== bread ? (
              <span style={{ transitionDelay: `${150 + i * 220}ms`, opacity: topped ? 1 : 0 }}>
                {layers(bread, 0, i % 2)}
              </span>
            ) : null}
          </div>
        ))}
      </div>
      {heap ? (
        <div className={cn("ov-prop ov-heap", !before.includes("mash") && "ov-cheese")}>
          <img src={kitchenUrl(kitchen, "tray")} alt="" draggable={false} />
          <img
            className="ov-food"
            data-gone={heap.gone ? "on" : "off"}
            src={cookUrl(`tray-${heap.food}`)}
            alt=""
            draggable={false}
          />
        </div>
      ) : null}
      {before.includes("mash") ? (
        <div className="ov-prop ov-crock">
          <img src={cookUrl("bowl-butter")} alt="" draggable={false} />
          <img
            className="ov-mixed"
            style={{ opacity: mashed ? 1 : 0 }}
            src={cookUrl("bowl-garlicbutter")}
            alt=""
            draggable={false}
          />
          <div className="ov-spoon" data-now={now ?? "none"}>
            <img src={cookUrl("spoon-butter")} alt="" draggable={false} />
            <img
              className="ov-mixed"
              style={{ opacity: mashed ? 1 : 0 }}
              src={cookUrl("spoon-garlicbutter")}
              alt=""
              draggable={false}
            />
          </div>
        </div>
      ) : null}
      {before.includes("oil") ? (
        <div className="ov-prop ov-crock ov-bottle" data-now={now === "oil" ? "oil" : "none"}>
          <b />
          <img src={basicUrl("oil")} alt="" draggable={false} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * "TAKE IT OUT" (bug report 2026-11-29: "sometimes it does not respond to a touch at the edge of the button and the bread becomes late"). Two things
 * did that: it answered only when the finger LIFTED, and the shared press effect shrank and dropped the button under a finger on its edge, so the
 * lift landed outside it and the tap was lost. This button answers the moment it is TOUCHED, never moves, is taller, and its touch area reaches
 * 10 px past what is drawn. A keyboard (a click with no pointer) still works; the oven takes only the first answer.
 *
 * 2026-12-29 (bug list 2, 8: "had to click twice to work"): it stood there, dead, for the 1.5 s the tray takes to slide in, and every tap in that time was lost. Now "Take it
 * out" is there only when it works, no button on this screen is ever disabled, and it says WHEN it was touched (`at`, the page's own clock): a browser that is late with the
 * event does not make golden bread toasty.
 */
function TakeItOut({
  dim = false,
  onTake,
  id = "oven-take",
  children,
}: {
  /** The last step is still moving. */
  dim?: boolean;
  onTake: (at: number) => void;
  id?: string;
  children: React.ReactNode;
}) {
  const take = (at: number) => {
    AudioManager.playSfx("tap");
    onTake(at);
  };
  return (
    <button
      type="button"
      data-testid={id}
      data-moving={dim ? "1" : "0"}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        take(e.timeStamp);
      }}
      onClick={(e) => {
        // (a pointer's click has already been answered on its way down)
        if (e.detail === 0) take(e.timeStamp);
      }}
      className={cn("ov-take", dim && "opacity-60")}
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
 *  - for bread that is dressed first (ovenStep.ts `beforeBaking`), tray: on the counter, one button a step, then "Into the oven";
 *  - placing (the tray goes in) → baking (doneness rises) → done (the line);
 *  - "Take it out" (or the bake ending by itself) finishes once; a second tap does nothing;
 *  - Reduced Motion: no sliding, steam or flicker, the same bake and button.
 *
 * RULE CHANGE (developer 2026-12-29, bug document 1): painted pictures, no film. The slices are the bread that was cut (country loaf or baguette), as many as the
 * served dish has, in four paintings that fade into each other by the bake clock: what is seen IS the clock, so the golden bread is there exactly in the golden window.
 */
export function OvenStep({
  name,
  bread,
  before,
  kitchen,
  count,
  reducedMotion,
  onDone,
}: {
  name: string;
  bread: OvenBread;
  /** What goes on the slices before they bake. */
  before: readonly TrayStep[];
  kitchen: number;
  count: number;
  reducedMotion: boolean;
  /** `doneness`: 0-1, as the bread came out. */
  onDone: (doneness: number) => void;
}) {
  const wide = useLandscape();
  const [artIn, setArtIn] = useState(false);
  const [state, setState] = useState<"tray" | "placing" | "baking" | "done">(
    before.length ? "tray" : "placing",
  );
  /** How many of the steps before the oven are done, and whether the last one is still moving. */
  const [dressed, setDressed] = useState(0);
  const [busy, setBusy] = useState(false);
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
      ovenArt(bread, before, kitchen, wide).map((url) => {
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
  }, [bread, before, kitchen, wide]);

  /** A tap while the last step is still moving: kept, and done as soon as that step has ended (only a tap near its end, so that a double tap is not two steps). */
  const early = useRef(false);
  const busySince = useRef(0);
  const moving = reducedMotion ? 200 : TRAY_MS;
  useEffect(() => {
    if (!busy) return;
    busySince.current = performance.now();
    early.current = false;
    const t = window.setTimeout(() => {
      setBusy(false);
      if (early.current) dressRef.current();
    }, moving);
    return () => window.clearTimeout(t);
  }, [busy, dressed, moving]);
  const next = before[dressed];
  const dress = () => {
    if (!next) return setState("placing");
    AudioManager.playSfx(TRAY_SOUND[next]);
    setDressed(dressed + 1);
    setBusy(true);
  };
  const dressRef = useRef(dress);
  dressRef.current = dress;
  const tapTray = () => {
    if (!busy) dress();
    else if (performance.now() - busySince.current > moving * 0.35) early.current = true;
  };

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
  /** The bake's own clock as of the last frame: how long it has baked, and when that was. */
  const clock = useRef({ baked: 0, last: 0 });
  /** How done the bread was at the moment of the touch: the frame it was seen in, not the one in which the browser got round to it. */
  const donenessWhen = (at: number) => {
    const { baked, last } = clock.current;
    return donenessAt(baked + Math.min(50, Math.max(-400, at - last)));
  };

  const inOven = artIn && state !== "tray";
  useEffect(() => {
    if (!inOven) return;
    // A fresh bake per mount (React StrictMode mounts twice in development).
    finished.current = false;
    let raf = 0;
    const placed = window.setTimeout(
      () => {
        setState("baking");
        // Only unpaused time bakes (deep check 2026-11-27: Playgama asks gameplay to stop during its pause: an ad, the player switching away).
        let baked = 0;
        let last = performance.now();
        const tick = (now: number) => {
          if (finished.current) return;
          const away = PauseManager.isPaused();
          if (!away) baked += Math.max(0, now - last);
          last = now;
          clock.current = { baked, last };
          const d = donenessAt(baked);
          setDoneness(d);
          if (d >= 1) return takeOutRef.current(1);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      reducedMotion ? 0 : OVEN.PLACE_MS,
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
  }, [inOven]);

  const zone = donenessLabel(doneness);
  const stage = bakeStage(doneness);
  const onTray = state === "tray";
  // (the step whose tap has just been answered stays in the header while it moves)
  const at = Math.min(before.length, busy ? dressed - 1 : dressed);
  const doing = !onTray
    ? BAKE_TEXT[bread]
    : at < before.length
      ? TRAY_TEXT[before[at]!]
      : "Into the oven now";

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
      {artIn && onTray ? (
        <CounterScene {...{ bread, before, count, kitchen, wide }} done={dressed} />
      ) : null}
      {inOven ? (
        <div className={wide ? "ov-pic ov-wide" : "ov-pic ov-tall"} aria-hidden="true">
          <img
            src={cookUrl(`room-oven-${wide ? "wide" : "tall"}`)}
            alt=""
            draggable={false}
            data-testid="oven-room"
          />
          {spotsOn(wide ? "wide" : "tall", count).map(({ x, y, w }, i) => (
            <div
              key={i}
              className={cn("ov-slice", before.includes("oil") && "ov-oiled")}
              data-testid="oven-slice"
              style={{
                left: `${x * 100}%`,
                top: `${y * 100}%`,
                width: `${w * 100}%`,
                animationDelay: `${i * 170}ms`,
              }}
            >
              <span>{layers(bread, stage, i % 2)}</span>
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
        <img src={onTray ? iconOf(before[at]) : stepArt("timer")} alt="" draggable={false} />
        <p data-testid="oven-guide">
          <small>
            {name}
            {before.length
              ? ` · Step ${(onTray ? at : before.length) + 1} of ${before.length + 1}`
              : null}
          </small>
          <b>{doing}</b>
        </p>
      </div>
      <div className="ov-panel" data-testid="oven-panel">
        {onTray ? null : (
          <>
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
          </>
        )}
        {state === "done" && result ? (
          <p className="ov-line anim-pop" data-testid="oven-result">
            {DONENESS_LINE[result]}
          </p>
        ) : onTray ? (
          <TakeItOut key="tray" id="oven-next" dim={busy} onTake={tapTray}>
            <img src={iconOf(next)} alt="" draggable={false} />
            {next ? TRAY_BUTTON[next] : "Into the oven"}
          </TakeItOut>
        ) : state === "placing" ? (
          <p className="ov-line" data-testid="oven-wait">
            In it goes…
          </p>
        ) : (
          <TakeItOut onTake={(at) => takeOutRef.current(donenessWhen(at))}>
            <img src={stepArt("out")} alt="" draggable={false} />
            Take it out
          </TakeItOut>
        )}
      </div>
    </div>
  );
}
