import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  BAKE_TEXT,
  HAND_TEXT,
  DONENESS_LINE,
  OVEN,
  TRAY_TEXT,
  bakeStage,
  donenessAt,
  donenessLabel,
  plainBread,
  type Doneness,
  type OvenBread,
  type TrayStep,
} from "@/game/cooking/ovenStep";
import { HAND, SPREAD, covered, type Dab } from "@/game/cooking/hands";
import { AudioManager } from "@/game/AudioManager";
import { PauseManager } from "@/game/PauseManager";
import { buzz } from "@/game/haptics";
import { holdPointer } from "../common/holdPointer";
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
  cookUrl("oven-tray"),
  ...[...new Set([bread, plainBread(bread)])].map((b) => cookUrl(`slice-${b}`)),
  ...(before.length ? [counterUrl(kitchen, wide), kitchenUrl(kitchen, "tray")] : []),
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
/** The same step for a key or a switch, and for a screen reader. */
const TRAY_LABEL: Readonly<Record<TrayStep, string>> = {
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
/** The tray (oven-tray.webp), in parts of its picture: its far edge and its near edge (left, right, y). */
const TRAY = { far: [0.161, 0.855, 0.18], near: [0.05, 0.96, 0.84] } as const;
/** The middle and the breadth of every slice on the tray, in parts of its picture. */
function spotsOn(count: number) {
  const { far, near } = TRAY;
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

/** Where the spoon has been on a slice: only there the butter is seen. */
function spreadMask(dabs: readonly Dab[]): React.CSSProperties {
  const r = SPREAD.reach * 100 + 5;
  const maskImage = dabs.length
    ? dabs
        .map(
          ([x, y]) =>
            `radial-gradient(ellipse ${r}% ${r}% at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, #000 68%, transparent)`,
        )
        .join(",")
    : "linear-gradient(transparent, transparent)";
  return { maskImage, WebkitMaskImage: maskImage };
}

/** What one finger is doing at the counter or the oven. */
type Grip = "garlic" | "mash" | "spread" | "oil" | "cheddar" | "tray" | "pull";
type Hold = {
  grip: Grip;
  /** Where it was taken, and when (the page's own clock); where it is now. In the window's px. */
  x0: number;
  y0: number;
  at: number;
  x: number;
  y: number;
  gone: number;
  /** The slice the bottle is over. */
  over: number;
  /** How far under its place in the oven the tray was, in the screen's own px. */
  far: number;
  stop: () => void;
};
/** What only the hand can do says how; everything else is done by a tap as well (RULE CHANGE, developer 2026-12-31). */
const TAP_SAYS: Readonly<Partial<Record<Grip, string>>> = {
  mash: "Rub the spoon round and round",
  spread: "Drag the spoon over the bread",
  oil: "Hold the bottle over each slice",
};
/** How long the oil runs over one slice. */
const OIL_MS = 420;
const inside = (el: Element | null | undefined, x: number, y: number, by = 0): boolean => {
  const r = el?.getBoundingClientRect();
  return (
    !!r &&
    x >= r.left - r.width * by &&
    x <= r.right + r.width * by &&
    y >= r.top - r.height * by &&
    y <= r.bottom + r.height * by
  );
};

/**
 * The oven (Transformation Phase C, ovenStep.ts): the player's slices go in, brown, and the player takes them out, ideally in the golden window.
 * Presentation only: `onDone` hands back to Preparation, which goes on to the stove. The doneness picks a line and how brown the bread lies on the plate,
 * never the grade, the score or the pay.
 *
 *  - for bread that is dressed first (ovenStep.ts `beforeBaking`), on the counter: mashed, spread, oiled, topped;
 *  - tray (the loaded tray in the player's hands, in front of the oven) → placing → baking (doneness rises) → done (the line);
 *  - pulling the tray out (or the bake ending by itself) finishes once;
 *  - Reduced Motion: no sliding, steam or flicker, the same bake and the same moves.
 *
 * RULE CHANGE (developer 2026-12-29, bug document 1): painted pictures, no film. The slices are the bread that was cut (country loaf or baguette), as many as the
 * served dish has, in four paintings that fade into each other by the bake clock: what is seen IS the clock, so the golden bread is there exactly in the golden window.
 *
 * RULE CHANGE (developer 2026-12-30, a picture of the "Into the oven" button: "ask players to mash it or mix it by themselves ... spread it themselves, not just buttons"):
 * no step is a button any more. What is to be moved is taken hold of where it lies (`ov-grip`, a button only for keys, switches and screen readers: a key press does the
 * whole step). Nothing here is ever disabled. The bread is as done as it was when the tray was TOUCHED, not when the pull ended (bug report 2026-11-29: a late answer
 * must not make golden bread toasty), as long as the pull is one quick move.
 */
export function OvenStep({
  name,
  bread,
  before,
  kitchen,
  count,
  reducedMotion,
  showHand,
  onDone,
}: {
  name: string;
  bread: OvenBread;
  /** What goes on the slices before they bake. */
  before: readonly TrayStep[];
  kitchen: number;
  count: number;
  reducedMotion: boolean;
  /** The painted hand shows the moves (the first levels only: hands.ts `handShownAt`). */
  showHand: boolean;
  /** `doneness`: 0-1, as the bread came out. */
  onDone: (doneness: number) => void;
}) {
  const wide = useLandscape();
  const [artIn, setArtIn] = useState(false);
  const [state, setState] = useState<"tray" | "placing" | "baking" | "done">("tray");
  /** How many of the steps before the oven are done, and whether the dressed tray has left the counter. */
  const [dressed, setDressed] = useState(0);
  const [atOven, setAtOven] = useState(before.length === 0);
  /** The garlic is in the butter; how far it is mashed (0-1). */
  const [garlicIn, setGarlicIn] = useState(false);
  const [mashed, setMashed] = useState(0);
  /** By slice: where the butter is, how long oil has run over it, whether the cheddar is on. */
  const [dabs, setDabs] = useState<readonly (readonly Dab[])[]>([]);
  const [oiled, setOiled] = useState<readonly number[]>([]);
  const [cheesed, setCheesed] = useState<readonly boolean[]>([]);
  const [held, setHeld] = useState<Grip | null>(null);
  const [say, setSay] = useState("");
  const [doneness, setDoneness] = useState(0);
  const [result, setResult] = useState<Doneness | null>(null);
  const finished = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const rootRef = useRef<HTMLDivElement>(null);
  const crockRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef<Hold | null>(null);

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

  const next = before[dressed];
  /** What there is to take hold of now. */
  const grip: Grip | null = atOven
    ? state === "tray"
      ? "tray"
      : state === "baking"
        ? "pull"
        : null
    : next === "mash"
      ? garlicIn
        ? "mash"
        : "garlic"
      : (next ?? null);

  // the dressed tray is looked at for a moment, then carried to the oven
  useEffect(() => {
    if (atOven || dressed < before.length) return;
    const t = window.setTimeout(() => setAtOven(true), reducedMotion ? 150 : 650);
    return () => window.clearTimeout(t);
  }, [atOven, dressed, before.length, reducedMotion]);
  useEffect(() => {
    if (!say) return;
    const t = window.setTimeout(() => setSay(""), 1900);
    return () => window.clearTimeout(t);
  }, [say]);

  // (what was said about a move is over once it is made)
  useEffect(() => setSay(""), [grip]);

  /** Moves what is held, without a render. */
  const shift = (x: number, y: number) => {
    const el = rootRef.current;
    el?.style.setProperty("--dx", `${x}px`);
    el?.style.setProperty("--dy", `${y}px`);
  };
  const letGo = () => {
    holdRef.current?.stop();
    holdRef.current = null;
    setHeld(null);
    shift(0, 0);
  };
  const letGoRef = useRef(letGo);
  letGoRef.current = letGo;
  useEffect(() => () => holdRef.current?.stop(), []);
  useEffect(() => PauseManager.subscribe((p) => p && letGoRef.current()), []);

  /** The step is made. */
  const dress = () => {
    if (!next) return;
    AudioManager.playSfx("sortPlace");
    buzz(14);
    setDressed((n) => Math.min(before.length, n + 1));
    letGo();
  };
  const slideIn = () => {
    AudioManager.playSfx("crateSlide");
    buzz(18);
    letGo();
    setState("placing");
  };

  const takeOut = (d: number) => {
    if (finished.current) return;
    finished.current = true;
    const label = donenessLabel(d);
    setResult(label);
    setState("done");
    letGo();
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
    return donenessAt(baked + Math.min(50, Math.max(-HAND.PULL_MS, at - last)));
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

  const slices = () => [...(trayRef.current?.querySelectorAll('[data-testid="oven-slice"]') ?? [])];
  /** The butter goes where the spoon is: on every slice it touches. */
  const spreadAt = (x: number, y: number) => {
    const at = slices().map((el): Dab | null => {
      const r = el.getBoundingClientRect();
      const p: Dab = [(x - r.left) / r.width, (y - r.top) / r.height];
      return Math.hypot(p[0] - 0.5, p[1] - 0.5) < 0.62 ? p : null;
    });
    setDabs((was) => {
      const now = at.map((p, i) => {
        const have = was[i] ?? [];
        const near = p && have.some((d) => Math.hypot(d[0] - p[0], d[1] - p[1]) < 0.09);
        return p && !near && covered(have) < SPREAD.enough ? [...have, p] : have;
      });
      return now.some((d, i) => d !== was[i]) ? now : was;
    });
  };
  // buttered, oiled or topped all over: the step is done
  const dressRef = useRef(dress);
  dressRef.current = dress;
  const full = (i: number): boolean =>
    next === "spread"
      ? covered(dabs[i] ?? []) >= SPREAD.enough
      : next === "oil"
        ? (oiled[i] ?? 0) >= OIL_MS
        : next === "cheddar"
          ? !!cheesed[i]
          : false;
  const allFull =
    !atOven && !!next && next !== "mash" && Array.from({ length: count }, (_, i) => i).every(full);
  const mashedThrough = next === "mash" && mashed >= 1;
  useEffect(() => {
    if (allFull || mashedThrough) dressRef.current();
  }, [allFull, mashedThrough]);
  // while the bottle is over a slice, the oil runs
  const [pouring, setPouring] = useState(-1);
  useEffect(() => {
    if (pouring < 0) return;
    AudioManager.playSfx("sauceLiquid");
    let raf = 0;
    let last = performance.now();
    const run = (now: number) => {
      const dt = Math.min(60, now - last);
      last = now;
      setOiled((was) =>
        Array.from({ length: count }, (_, i) => (was[i] ?? 0) + (i === pouring ? dt : 0)),
      );
      raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [pouring, count]);

  const follow = (h: Hold, x: number, y: number) => {
    const step = Math.hypot(x - h.x, y - h.y);
    h.gone += step;
    h.x = x;
    h.y = y;
    const root = rootRef.current!;
    const k = root.getBoundingClientRect().width / (root.clientWidth || 1) || 1;
    const [dx, dy] = [(x - h.x0) / k, (y - h.y0) / k];
    switch (h.grip) {
      case "garlic":
      case "cheddar":
        return shift(dx, dy);
      case "mash": {
        const r = crockRef.current?.getBoundingClientRect();
        if (!r) return;
        // (the spoon stays in the crock)
        const most = r.width / k / 5;
        const far = Math.max(1, Math.hypot(dx, dy) / most);
        shift(dx / far, dy / far);
        if (!inside(crockRef.current, x, y, 0.35)) return;
        AudioManager.washStroke("stir", Math.min(1, 0.3 + step / 30));
        return setMashed((m) => Math.min(1, m + step / (r.width * 3.6)));
      }
      case "spread":
        shift(dx, dy);
        if (inside(trayRef.current, x, y, 0.05)) {
          AudioManager.washStroke("stir", Math.min(1, 0.2 + step / 40));
          spreadAt(x, y);
        }
        return;
      case "oil": {
        shift(dx, dy);
        const over = slices().findIndex((el) => inside(el, x, y, 0.06));
        if (over !== h.over) {
          h.over = over;
          setPouring(over);
        }
        return;
      }
      case "tray": {
        // it is pushed up into the oven, and slips in by itself over the last bit
        const down = h.far;
        shift(dx * 0.6, Math.max(-down, Math.min(30, dy)));
        if (-dy >= down * 0.7) slideIn();
        return;
      }
      case "pull":
        shift(dx * 0.3, Math.max(-6, dy));
        if (dy >= HAND.PULL_PX) {
          const quick = performance.now() - h.at <= HAND.PULL_MS;
          takeOutRef.current(donenessWhen(quick ? h.at : performance.now()));
        }
    }
  };
  const mashIn = () => {
    AudioManager.playSfx("sauceProduce");
    setGarlicIn(true);
  };
  /** Cheddar on these slices. */
  const top = (on: readonly number[]) => {
    AudioManager.playSfx("sortPlace");
    buzz(12);
    setCheesed((was) => Array.from({ length: count }, (_, i) => !!was[i] || on.includes(i)));
  };
  const drop = (h: Hold, lost: boolean) => {
    setPouring(-1);
    if (!lost && h.gone < HAND.TAP_PX) {
      const says = TAP_SAYS[h.grip];
      if (says) {
        AudioManager.playSfx("tap");
        setSay(says);
      } else if (h.grip === "garlic") mashIn();
      else if (h.grip === "tray") return slideIn();
      else if (h.grip === "pull") {
        const d = donenessWhen(h.at);
        // (the second tap of a quick double tap on the tray must not take it straight out again)
        if (donenessLabel(d) !== "pale") return takeOutRef.current(d);
        AudioManager.playSfx("tap");
        setSay("Not golden yet: wait a little");
      } else if (h.grip === "cheddar") top(Array.from({ length: count }, (_, i) => i));
    } else if (!lost && h.grip === "garlic" && inside(crockRef.current, h.x, h.y, 0.25)) mashIn();
    else if (!lost && h.grip === "cheddar") {
      const free = (i: number) => !cheesed[i];
      const on = slices().findIndex((el, i) => free(i) && inside(el, h.x, h.y, 0.12));
      if (on >= 0) top([on]);
    }
    letGo();
  };
  const live = useRef({ follow, drop });
  live.current = { follow, drop };
  const take = (e: React.PointerEvent) => {
    if (e.button !== 0 || !grip || holdRef.current || PauseManager.isPaused()) return;
    const h: Hold = {
      grip,
      x0: e.clientX,
      y0: e.clientY,
      at: e.timeStamp,
      x: e.clientX,
      y: e.clientY,
      gone: 0,
      over: -1,
      far:
        (trayRef.current &&
          parseFloat(getComputedStyle(trayRef.current).translate.split(" ")[1]!)) ||
        160,
      stop: () => {},
    };
    h.stop = holdPointer(e, {
      move: (ev) => holdRef.current === h && live.current.follow(h, ev.clientX, ev.clientY),
      end: (_, lost) => holdRef.current === h && live.current.drop(h, lost),
    });
    holdRef.current = h;
    setHeld(grip);
    AudioManager.playSfx("sortPick");
    buzz(8);
  };
  /** A key or a switch does the whole step. */
  const key = (e: React.MouseEvent) => {
    if (e.detail !== 0) return;
    if (grip === "tray") slideIn();
    else if (grip === "pull") takeOutRef.current(donenessWhen(e.timeStamp));
    else if (dressed >= before.length) setAtOven(true);
    else dress();
  };

  const zone = donenessLabel(doneness);
  const stage = bakeStage(doneness);
  const onTray = state === "tray";
  const doing =
    say ||
    (state === "baking"
      ? BAKE_TEXT[bread]
      : !onTray
        ? BAKE_TEXT[bread]
        : atOven || !next
          ? HAND_TEXT.tray
          : grip === "garlic"
            ? HAND_TEXT.garlic
            : TRAY_TEXT[next]);
  const plain = plainBread(bread);
  const has = (s: TrayStep) => before.includes(s) && before.indexOf(s) < dressed;
  const mixed = has("mash") ? 1 : mashed;
  const topping = before.includes("spread") ? "spread" : "cheddar";
  /** The slices on the tray, on the counter and in the oven alike. */
  const loaf = spotsOn(count).map(({ x, y, w }, i) => {
    const oil = has("oil") ? 1 : Math.min(1, (oiled[i] ?? 0) / OIL_MS);
    const topped = has(topping) || (topping === "cheddar" && !!cheesed[i]);
    const parts = topping === "spread" && !topped && covered(dabs[i] ?? []) < SPREAD.enough;
    return (
      <div
        key={i}
        className={cn("ov-slice", oil >= 1 && "ov-oiled")}
        data-testid="oven-slice"
        data-done={onTray && !atOven && full(i) ? "1" : "0"}
        style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%` }}
      >
        {plain !== bread && !topped ? <span>{layers(plain, 0, i % 2)}</span> : null}
        {plain === bread || topped || (topping === "spread" && dabs[i]?.length) ? (
          <span style={parts && plain !== bread ? spreadMask(dabs[i] ?? []) : undefined}>
            {layers(bread, stage, i % 2)}
          </span>
        ) : null}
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
    );
  });
  /** The painted hand shows the move, until the player makes it. */
  const hand = (move: Grip) =>
    showHand && grip === move && !held ? (
      <img
        className="ov-hand"
        data-move={move}
        src={`${import.meta.env.BASE_URL}festival/ui/hand.webp`}
        alt=""
        aria-hidden="true"
        draggable={false}
      />
    ) : null;
  const handle = (label: string, id = "oven-next") => (
    <button
      type="button"
      className="ov-grip"
      data-testid={id}
      data-moving="0"
      data-grip={grip ?? "none"}
      aria-label={label}
      onPointerDown={take}
      onClick={key}
    >
      <span className="sr-only">{label}</span>
    </button>
  );
  const stepLabel = next ? TRAY_LABEL[next] : "Into the oven";

  return (
    <div
      ref={rootRef}
      className="ov-root absolute inset-0 z-[55]"
      data-testid="oven-step"
      data-state={artIn ? state : "loading"}
      data-zone={result ?? zone}
      data-bread={bread}
      data-stage={stage.toFixed(2)}
      data-wide={wide ? "on" : "off"}
      data-calm={reducedMotion ? "on" : "off"}
      data-grip={grip ?? "none"}
      data-held={held ?? "none"}
      role="dialog"
      aria-label={`Baking ${name}`}
    >
      {artIn && !atOven ? (
        <div className={wide ? "ov-counter ov-wide" : "ov-counter ov-tall"}>
          <img className="ov-room" src={counterUrl(kitchen, wide)} alt="" draggable={false} />
          <div
            ref={trayRef}
            className="ov-tray"
            data-testid="oven-tray"
            data-aim={held === "spread" || held === "oil" || held === "cheddar" ? "on" : "off"}
          >
            <img src={cookUrl("oven-tray")} alt="" draggable={false} />
            {loaf}
            {dressed >= before.length ? handle("Into the oven") : null}
          </div>
          {before.includes("mash") || before.includes("cheddar") ? (
            <div className="ov-prop ov-heap">
              <img src={kitchenUrl(kitchen, "tray")} alt="" draggable={false} />
              {before.includes("mash") ? (
                garlicIn || has("mash") ? null : (
                  <img
                    className="ov-carried"
                    data-held={held === "garlic" ? "on" : "off"}
                    src={cookUrl("tray-garlic-smashed")}
                    alt=""
                    draggable={false}
                  />
                )
              ) : has("cheddar") ? null : (
                <img
                  className="ov-carried"
                  data-held={held === "cheddar" ? "on" : "off"}
                  src={cookUrl("tray-cheddar")}
                  alt=""
                  draggable={false}
                />
              )}
              {grip === "garlic" || grip === "cheddar" ? handle(stepLabel) : null}
              {hand("garlic")}
              {hand("cheddar")}
            </div>
          ) : null}
          {before.includes("mash") ? (
            <div
              ref={crockRef}
              className="ov-prop ov-crock"
              data-testid="oven-crock"
              data-aim={held === "garlic" ? "on" : "off"}
            >
              <img src={cookUrl("bowl-butter")} alt="" draggable={false} />
              <img
                style={{ opacity: mixed }}
                src={cookUrl("bowl-garlicbutter")}
                alt=""
                draggable={false}
              />
              {garlicIn && mixed < 1 ? (
                <img
                  className="ov-cloves"
                  style={{ opacity: 1 - mixed }}
                  src={cookUrl("tray-garlic-smashed")}
                  alt=""
                  draggable={false}
                />
              ) : null}
              <div
                className="ov-spoon"
                data-held={held === "mash" || held === "spread" ? "on" : "off"}
              >
                <img src={cookUrl("spoon-butter")} alt="" draggable={false} />
                <img
                  style={{ opacity: mixed }}
                  src={cookUrl("spoon-garlicbutter")}
                  alt=""
                  draggable={false}
                />
              </div>
              {grip === "mash" || grip === "spread" ? handle(stepLabel) : null}
              {hand("mash")}
              {hand("spread")}
            </div>
          ) : null}
          {before.includes("oil") ? (
            <div
              className="ov-prop ov-crock ov-bottle"
              data-held={held === "oil" ? "on" : "off"}
              data-pour={pouring >= 0 ? "on" : "off"}
            >
              <b />
              <img src={basicUrl("oil")} alt="" draggable={false} />
              {grip === "oil" ? handle(stepLabel) : null}
              {hand("oil")}
            </div>
          ) : null}
        </div>
      ) : null}
      {/* (the oven is there behind the counter from the start, so nothing goes dark on the way to it) */}
      {artIn ? (
        <div
          className={wide ? "ov-pic ov-wide" : "ov-pic ov-tall"}
          style={atOven ? undefined : { visibility: "hidden" }}
        >
          <img
            src={cookUrl(`room-oven-${wide ? "wide" : "tall"}`)}
            alt=""
            draggable={false}
            data-testid="oven-room"
          />
          <div className="ov-glow" />
          {atOven ? (
            <div
              ref={trayRef}
              className="ov-tray ov-load"
              data-in={state === "tray" ? "off" : state === "done" ? "out" : "on"}
              data-held={held === "tray" || held === "pull" ? "on" : "off"}
            >
              <img src={cookUrl("oven-tray")} alt="" draggable={false} />
              {loaf}
              {grip === "tray" ? handle("Into the oven") : null}
              {grip === "pull" ? handle("Take it out", "oven-take") : null}
              {hand("tray")}
              {zone === "golden" ? hand("pull") : null}
            </div>
          ) : null}
        </div>
      ) : null}
      {/* (words come with the pictures) */}
      {artIn ? (
        <>
          <div className="ov-head">
            <img
              src={onTray ? iconOf(atOven ? undefined : next) : stepArt("timer")}
              alt=""
              draggable={false}
            />
            <p data-testid="oven-guide" role="status">
              <small>
                {name}
                {before.length
                  ? ` · Step ${(onTray ? dressed : before.length) + 1} of ${before.length + 1}`
                  : null}
              </small>
              <b>{doing}</b>
            </p>
          </div>
          {onTray ? null : (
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
              ) : (
                <p className="ov-line" data-testid="oven-wait">
                  {state === "placing" ? "In it goes…" : HAND_TEXT.out}
                </p>
              )}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
