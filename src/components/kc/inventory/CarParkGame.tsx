import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AudioManager } from "@/game/AudioManager";
import { GameAdButton } from "@/components/kc/ads/GameAdButton";
import { NO_GAME_ADS, keepGoingDue, PASS_AFTER_TRIES, type GameAdsApi } from "@/game/ads/gameAds";
import {
  carParkStateOf,
  carParkTowAdAvailable,
  CAR_PARK_STRIKES,
  canLeave,
  isLotCleared,
  leave,
  lotFor,
  nearestBlocker,
  starsFor,
  towVehicle,
  turnedLot,
  type CarParkAction,
  type CarParkLot,
  type CarParkVehicle,
} from "@/game/business/carPark";
import { CAR_PARK_THEMES, kindOf } from "@/game/business/carParkVehicles";
import type { SaveData } from "@/game/SaveManager";
import { isRequiredNow } from "@/game/business/requiredPlays";
import { useLandscape } from "@/components/kc/game/layoutMode";
import { landscapeGameArt } from "@/game/landscapeArt";
import { GameGuide } from "../howto/GameGuide";
import { HelpDisc } from "../howto/HelpDisc";
import { fitCard } from "../common/useFitScale";
import { ToonDlgButton, ToonPause } from "../toon/ToonDialog";
import { KButton } from "../common/primitives";
import { ResultCard } from "../common/ResultCard";
import { resultHero } from "../common/resultHeroes";
import { toonArt } from "../toon/Toon";
import "./CarPark.css";

type Phase = "playing" | "paused" | "failed" | "cleared" | "won";
const art = (name: string) => `${import.meta.env.BASE_URL}business/carpark/${name}.webp`;
/** The biggest a cell gets (a big window would make a moped as large as a hand). */
const MAX_CELL = 118;
/** How long a vehicle takes to be gone, by its length: a scooter zips off, a bus is heavier. */
const DRIVE_MS = [0, 560, 680, 800, 920];
const LIFT_MS = 1000;
/** How the vehicle is turned: its picture has its front up. */
const turnOf = (v: CarParkVehicle) =>
  v.axis === "v" ? (v.dir < 0 ? 0 : 180) : v.dir < 0 ? -90 : 90;

/** Where a vehicle stands in the lot, in pixels (every cell is a square). */
function vehicleBox(v: CarParkVehicle, cell: number) {
  return {
    left: v.x * cell,
    top: v.y * cell,
    width: (v.axis === "h" ? v.length : 1) * cell,
    height: (v.axis === "v" ? v.length : 1) * cell,
  };
}

/** The kinds whose picture has arrived once (a vehicle that drives off is drawn anew: it must not blink). */
const arrived = new Set<string>();

/** The painted vehicle, turned the way it will drive, with its arrow. A plain shape stands in until its picture is there, so a slow line never shows an arrow on nothing. */
function VehicleArt({ v, cell, lit }: { v: CarParkVehicle; cell: number; lit?: boolean }) {
  const light = kindOf(v.kind).light;
  const [here, setHere] = useState(() => arrived.has(v.kind));
  const [again, setAgain] = useState(0);
  return (
    <span
      className="cpk-turn"
      data-waiting={here ? undefined : ""}
      style={{
        width: cell,
        height: v.length * cell,
        transform: `translate(-50%, -50%) rotate(${turnOf(v)}deg)`,
      }}
    >
      <img
        src={art(`v-${v.kind}`) + (again ? `?again=${again}` : "")}
        alt=""
        draggable={false}
        onLoad={() => {
          arrived.add(v.kind);
          setHere(true);
        }}
        onError={() => {
          if (again < 3) window.setTimeout(() => setAgain(again + 1), 700 * 3 ** again);
        }}
      />
      {lit && light !== undefined ? (
        <span className="cpk-light" style={{ top: `${light * 100}%` }} />
      ) : null}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={
          {
            "--arrow": v.length === 1 ? 0.36 : 0.42,
            top: cell * (v.length === 1 ? -0.02 : 0.05),
          } as CSSProperties
        }
      >
        <path
          d="M12 2.5 21.5 13h-5.2v8.5H7.7V13H2.5z"
          fill="#fff"
          stroke="#3a2110"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** What lies on the ground: a painted bay under every vehicle (open to the side it drives off), and a drain and a few leaves where nobody stands. */
function Ground({ lot, cell }: { lot: CarParkLot; cell: number }) {
  const taken = new Set(
    lot.vehicles.flatMap((v) =>
      Array.from({ length: v.length }, (_, i) =>
        v.axis === "h" ? `${v.x + i},${v.y}` : `${v.x},${v.y + i}`,
      ),
    ),
  );
  const free = Array.from({ length: lot.cols * lot.rows }, (_, i) => ({
    x: i % lot.cols,
    y: Math.floor(i / lot.cols),
  })).filter((c) => !taken.has(`${c.x},${c.y}`));
  const inset = cell * 0.04;
  return (
    <>
      {lot.vehicles.map((v) => {
        const b = vehicleBox(v, cell);
        return (
          <span
            key={v.id}
            className="cpk-bay"
            data-open={
              v.axis === "v" ? (v.dir < 0 ? "top" : "bottom") : v.dir < 0 ? "left" : "right"
            }
            style={{
              left: b.left + inset,
              top: b.top + inset,
              width: b.width - inset * 2,
              height: b.height - inset * 2,
            }}
          />
        );
      })}
      {["drain", "leaves"].map((name, i) => {
        const at = free[(lot.seed + i * 5) % Math.max(1, free.length)];
        if (!at || free.length < 3) return null;
        const size = cell * (i ? 0.5 : 0.42);
        return (
          <img
            key={name}
            src={art(name)}
            alt=""
            draggable={false}
            className="cpk-ground"
            style={{
              width: size,
              height: size,
              left: at.x * cell + (cell - size) / 2,
              top: at.y * cell + (cell - size) / 2,
            }}
          />
        );
      })}
    </>
  );
}

export function CarParkGame({
  save,
  playerLevel,
  reducedMotion,
  ads = NO_GAME_ADS,
  onAction,
  onExit,
  towAdAvailable = false,
  onTowAd,
}: {
  save: SaveData;
  playerLevel: number;
  reducedMotion: boolean;
  ads?: GameAdsApi;
  onAction: (action: CarParkAction) => { ok: boolean };
  onExit: () => void;
  towAdAvailable?: boolean;
  onTowAd?: () => Promise<"ok" | "no">;
}) {
  // The lot is built ONCE for this visit (audit 2026-11-18). It used to be rebuilt whenever `save` changed (a finished round, a tow ad, any autosave):
  // a hitch of up to a few hundred ms on a hard tier, and "Try again" could land on a different lot because the seed includes the rounds played.
  const [initial] = useState(() => lotFor(save, playerLevel));
  const [lot, setLot] = useState<CarParkLot>(initial);
  const [phase, setPhase] = useState<Phase>("playing");
  const [honks, setHonks] = useState(0);
  const [towMode, setTowMode] = useState(false);
  const [freeTowUsed, setFreeTowUsed] = useState(false);
  // an ad's tow that was never used waits in the save (developer 2026-11-28)
  const [bonusTowAvailable, setBonusTowAvailable] = useState(
    () => carParkStateOf(save).towHeld === true,
  );
  const [bonusTowUsed, setBonusTowUsed] = useState(false);
  const [hintId, setHintId] = useState<string | null>(null);
  /** The last blocked tap: who drove, into whom, and how many free cells lay between them. */
  const [bump, setBump] = useState<{ id: string; into: string; gap: number } | null>(null);
  const [showHowto, setShowHowto] = useState(!carParkStateOf(save).howto);
  const [showWhy, setShowWhy] = useState(false);
  /** Vehicles that are driving off the lot right now (they are already gone from the lot itself). */
  const [leaving, setLeaving] = useState<(CarParkVehicle & { towed?: boolean })[]>([]);
  const [honkId, setHonkId] = useState<string | null>(null);
  const stage = useRef<HTMLElement | null>(null);
  const screen = useRef<HTMLElement | null>(null);
  /**
   * One square cell, whether the lot lies on its side (whichever way shows bigger vehicles; the same puzzle), and how far a vehicle drives until it is off the screen.
   */
  const [fit, setFit] = useState({ cell: 0, turned: false, reachX: 0, reachY: 0 });
  const { cell, turned } = fit;
  /** The emergency vehicle: out in time (a golden heart, or a lost one back), and whether that golden heart is still there. */
  const [saved, setSaved] = useState(false);
  const [gold, setGold] = useState(false);
  const timers = useRef<number[]>([]);
  const idleTimer = useRef<number | null>(null);
  const sentResult = useRef(false);
  // rewarded offers (ads/gameAds.ts): one "three more honks" a lot; a pass only after two failed tries
  const [fails, setFails] = useState(0);
  const [continued, setContinued] = useState(false);
  const [passed, setPassed] = useState(false);
  const onActionRef = useRef(onAction);
  onActionRef.current = onAction;
  const canTow = !freeTowUsed || (bonusTowAvailable && !bonusTowUsed);
  const towUsed = freeTowUsed || bonusTowUsed;
  const outBefore = initial.vehicles.length - lot.vehicles.length;

  useEffect(() => {
    onActionRef.current({ kind: "start" });
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth * 0.94;
      const h = el.clientHeight;
      const up = Math.min(w / initial.cols, h / initial.rows);
      const side = Math.min(w / initial.rows, h / initial.cols);
      const turned = side > up;
      const cell = Math.max(0, Math.floor(Math.min(MAX_CELL, turned ? side : up)));
      const all = screen.current ?? el;
      setFit({
        cell,
        turned,
        reachX: (all.clientWidth + (turned ? initial.rows : initial.cols) * cell) / 2 + cell,
        reachY: (all.clientHeight + (turned ? initial.cols : initial.rows) * cell) / 2 + cell * 2,
      });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [initial.cols, initial.rows]);
  useEffect(() => {
    if (idleTimer.current !== null) window.clearTimeout(idleTimer.current);
    if (phase !== "playing" || hintId) return;
    idleTimer.current = window.setTimeout(
      () => setHintId(lot.vehicles.find((v) => canLeave(lot, v.id))?.id ?? null),
      4000,
    );
    return () => {
      if (idleTimer.current !== null) window.clearTimeout(idleTimer.current);
    };
  }, [phase, lot, hintId]);

  function touchActivity() {
    setHintId(null);
  }
  /** A vehicle has gone (driven or towed): was it the emergency vehicle, and early enough? Returns the honks that still count. */
  function rescued(id: string): number {
    const sos = initial.emergency;
    if (!sos || sos.id !== id || saved || outBefore >= sos.within) return honks;
    setSaved(true);
    AudioManager.playSfx("carSiren");
    if (honks > 0) {
      setHonks(honks - 1);
      return honks - 1;
    }
    setGold(true);
    return 0;
  }
  function hitVehicle(id: string) {
    if (phase !== "playing") return;
    const v = lot.vehicles.find((x) => x.id === id);
    if (!v) return;
    touchActivity();
    if (towMode && canTow) {
      const next = towVehicle(lot, id);
      sendOff({ ...v, towed: true }, LIFT_MS);
      setLot(next);
      if (freeTowUsed) {
        setBonusTowUsed(true);
        onAction({ kind: "adTowSpent" });
      } else setFreeTowUsed(true);
      setTowMode(false);
      AudioManager.playSfx("carTow");
      const misses = rescued(id);
      if (isLotCleared(next)) win(misses, true, LIFT_MS);
      return;
    }
    if (canLeave(lot, id)) {
      const next = leave(lot, id);
      sendOff(v, DRIVE_MS[v.length]!);
      setLot(next);
      AudioManager.playSfx(v.length === 1 ? "carScoot" : v.length >= 4 ? "carHeavy" : "carDrive");
      const misses = rescued(id);
      if (isLotCleared(next)) win(misses, towUsed, DRIVE_MS[v.length]!);
      return;
    }
    const inWay = nearestBlocker(lot, v)!;
    setBump({ id, into: inWay.id, gap: inWay.gap });
    setHonkId(id);
    // the one in the way stays lit for a moment, so the player sees what to move first
    later(1500, () => setBump((b) => (b?.id === id ? null : b)));
    later(900, () => setHonkId((h) => (h === id ? null : h)));
    AudioManager.playSfx("carHorn");
    AudioManager.playSfx("carBump");
    if (gold) {
      setGold(false);
      return;
    }
    const next = honks + 1;
    setHonks(next);
    if (next >= CAR_PARK_STRIKES) {
      setFails((n) => n + 1);
      setPhase("failed");
      AudioManager.playSfx("gameLose");
      onAction({ kind: "failed", honks: next });
    }
  }
  function sendOff(v: CarParkVehicle & { towed?: boolean }, ms: number) {
    if (reducedMotion) return;
    setLeaving((old) => [...old, v]);
    later(ms, () => setLeaving((old) => old.filter((x) => x.id !== v.id)));
  }
  /** The round counts at once; the card waits until the last vehicle has honked goodbye and is gone. */
  function win(misses: number, towed: boolean, ms: number) {
    if (sentResult.current) return;
    sentResult.current = true;
    const stars = starsFor(misses, towed);
    onAction({ kind: "finish", honks: misses, towUsed: towed, stars });
    const show = () => {
      setPhase("won");
      AudioManager.playSfx("gameWin");
    };
    if (reducedMotion) return show();
    setPhase("cleared");
    AudioManager.playSfx("carHorn");
    later(Math.min(ms, 700), show);
  }
  /** The ad's three more honks: the same lot, as it stands. */
  function keepGoing() {
    setContinued(true);
    setHonks(0);
    setPhase("playing");
  }
  function retry() {
    setContinued(false);
    sentResult.current = false;
    setLot(initial);
    setHonks(0);
    setTowMode(false);
    setFreeTowUsed(false);
    // the ad's tow is not lost by starting over while it is still unused
    if (bonusTowUsed) setBonusTowAvailable(false);
    setBonusTowUsed(false);
    setPhase("playing");
    setHintId(null);
    setLeaving([]);
    setHonkId(null);
    setBump(null);
    setSaved(false);
    setGold(false);
  }
  function closeHowto() {
    setShowHowto(false);
    onAction({ kind: "howto" });
  }
  const hearts = [0, 1, 2].map((n) => n < CAR_PARK_STRIKES - honks);

  const wide = useLandscape();
  const mood =
    honks === 0
      ? "happy"
      : honks === 1
        ? "worried"
        : honks >= CAR_PARK_STRIKES
          ? "angry"
          : "annoyed";
  const adTow = towAdAvailable && carParkTowAdAvailable(save) && !!onTowAd;
  const asSeen = (of: CarParkVehicle[]) =>
    turned ? turnedLot({ ...lot, vehicles: of }).vehicles : of;
  const sos = initial.emergency;
  const sosVehicle = sos && initial.vehicles.find((v) => v.id === sos.id);
  const sosWaits = !!sos && lot.vehicles.some((v) => v.id === sos.id);
  const sosLeft = sos ? sos.within - outBefore : 0;
  const sosOn = sosWaits && sosLeft > 0;
  // LANDSCAPE (developer 2026-11-20, redone 2026-12-27): the neighbour left, the tow right, the lot between them, on its side when that makes the vehicles bigger.
  return (
    <main
      ref={screen}
      className="cpk"
      data-testid="car-park-game"
      data-wide={wide ? "" : undefined}
      data-still={reducedMotion ? "" : undefined}
    >
      {/* An open street, never a walled lot (developer 2026-12-26): cars drive off on every side. */}
      <img
        data-testid="carpark-room"
        src={wide ? landscapeGameArt("car-park") : art("car-park-backdrop")}
        alt=""
        draggable={false}
        className="cpk-room"
      />
      <header className="cpk-top">
        <div className="cpk-hud toon-card">
          <img src={art(`neighbour-${mood}`)} alt="Neighbour" className="cpk-face" />
          <div className="cpk-day">{CAR_PARK_THEMES[lot.theme ?? "city"]}</div>
          <div
            className="cpk-hearts"
            data-testid="carpark-honks"
            role="img"
            aria-label={`${3 - honks} patience hearts left`}
          >
            {hearts.map((full, i) => (
              <img key={i} src={art(`heart-${full ? "full" : "empty"}`)} alt="" />
            ))}
            {gold ? (
              <img src={art("heart-gold")} alt="" data-gold="" data-testid="carpark-gold" />
            ) : null}
          </div>
          <div className="cpk-left">
            <b>{lot.vehicles.length}</b>
            <span>left</span>
          </div>
        </div>
        <div className="cpk-discs">
          <button
            type="button"
            data-testid="carpark-help"
            onClick={() => setShowHowto(true)}
            disabled={phase !== "playing"}
            aria-label="How to play"
            className="cpk-disc h-12 w-12"
          >
            <HelpDisc size={42} />
          </button>
          <button
            type="button"
            onClick={() => setPhase(phase === "paused" ? "playing" : "paused")}
            disabled={phase !== "playing" && phase !== "paused"}
            aria-label="Pause"
            className="cpk-disc h-12 w-12"
          >
            <i className="toon-card" />
          </button>
        </div>
      </header>

      {sosVehicle && (sosOn || saved) ? (
        <div
          className="cpk-sos toon-card"
          data-testid="carpark-emergency"
          data-state={saved ? "saved" : "waiting"}
          data-left={sosLeft}
          role="status"
        >
          <span className="cpk-sos-pic">
            <img src={art(`v-${sosVehicle.kind}`)} alt="" draggable={false} />
          </span>
          {saved ? (
            <span>One honk forgiven!</span>
          ) : (
            <span>
              Get the {kindOf(sosVehicle.kind).name} out in the next <b>{sosLeft}</b>
            </span>
          )}
          <img src={art("heart-gold")} alt="for a golden heart" draggable={false} />
        </div>
      ) : null}

      <section ref={stage} className="cpk-stage" aria-label="Shared car park puzzle">
        {cell > 0 ? (
          <div
            data-testid="carpark-board"
            data-turned={turned ? "" : undefined}
            className="cpk-board"
            style={
              {
                "--cell": `${cell}px`,
                width: cell * (turned ? lot.rows : lot.cols),
                height: cell * (turned ? lot.cols : lot.rows),
              } as CSSProperties
            }
          >
            <Ground lot={turned ? turnedLot(initial) : initial} cell={cell} />
            {asSeen(lot.vehicles).map((v) => {
              const bumping = bump?.id === v.id;
              const hit = bump?.into === v.id;
              const glow = hit ? "block" : hintId === v.id ? "hint" : towMode ? "tow" : null;
              const push = bumping ? v.dir * (bump.gap * cell + cell * 0.12) : 0;
              const from = hit ? asSeen(lot.vehicles).find((x) => x.id === bump.id) : undefined;
              return (
                <button
                  key={v.id}
                  type="button"
                  data-kind={v.kind}
                  data-act={bumping ? "bump" : hit ? "hit" : undefined}
                  aria-label={`${v.neighbor ? "Neighbour's" : "Guest's"} ${kindOf(v.kind).name}, ${canLeave(lot, v.id) ? "can move" : "blocked"}`}
                  onClick={() => hitVehicle(v.id)}
                  className="cpk-car"
                  style={
                    {
                      ...vehicleBox(v, cell),
                      "--bx": `${v.axis === "h" ? push : 0}px`,
                      "--by": `${v.axis === "v" ? push : 0}px`,
                      "--hx": from?.axis === "h" ? from.dir : 0,
                      "--hy": from?.axis === "v" ? from.dir : 0,
                    } as CSSProperties
                  }
                >
                  {glow ? <span className="cpk-ring" data-glow={glow} /> : null}
                  <span className="cpk-body">
                    <VehicleArt v={v} cell={cell} lit={sosOn} />
                  </span>
                  {honkId === v.id ? (
                    <img src={art("honk")} alt="" draggable={false} className="cpk-honk" />
                  ) : null}
                </button>
              );
            })}
            {asSeen(leaving).map((v, i) => {
              const towed = leaving[i]!.towed;
              return (
                <div
                  key={`leaving-${v.id}`}
                  data-testid={towed ? "carpark-towed" : "carpark-departing"}
                  data-axis={v.axis}
                  data-direction={v.dir}
                  aria-hidden="true"
                  className={`cpk-car ${towed ? "cpk-towed" : "cpk-gone"}`}
                  style={
                    {
                      ...vehicleBox(v, cell),
                      "--dur": `${DRIVE_MS[v.length]}ms`,
                      "--up": `${-fit.reachY}px`,
                      "--dx": `${v.axis === "h" ? v.dir * fit.reachX : 0}px`,
                      "--dy": `${v.axis === "v" ? v.dir * fit.reachY : 0}px`,
                    } as CSSProperties
                  }
                >
                  {towed ? <span className="cpk-shade" /> : null}
                  <span className="cpk-body">
                    <VehicleArt v={v} cell={cell} />
                  </span>
                  {towed ? (
                    <img src={art("hook")} alt="" draggable={false} className="cpk-hook" />
                  ) : null}
                </div>
              );
            })}
            {asSeen(leaving).map((v, i) => {
              if (leaving[i]!.towed) return null;
              // the dust stays where the back of the vehicle stood
              const b = vehicleBox(v, cell);
              const size = cell * 0.75;
              const back = v.dir > 0 ? -size * 0.35 : v.length * cell - size * 0.65;
              const middle = (cell - size) / 2;
              return (
                <img
                  key={`dust-${v.id}`}
                  src={art("puff")}
                  alt=""
                  draggable={false}
                  className="cpk-dust"
                  style={{
                    left: b.left + (v.axis === "h" ? back : middle),
                    top: b.top + (v.axis === "v" ? back : middle),
                  }}
                />
              );
            })}
          </div>
        ) : null}
        {hintId && phase === "playing" ? (
          <div className="cpk-hint toon-card">Tap the glowing one</div>
        ) : null}
      </section>

      <footer className="cpk-foot">
        <KButton
          data-testid="carpark-tow"
          variant={towMode ? "red" : canTow || !adTow ? "cream" : "gold"}
          adRep={!canTow && !towMode && adTow}
          disabled={phase !== "playing" || (!canTow && !adTow)}
          onClick={async () => {
            touchActivity();
            if (canTow) {
              setTowMode((v) => !v);
              return;
            }
            if (adTow && (await onTowAd!()) === "ok") {
              setBonusTowUsed(false);
              setBonusTowAvailable(true);
              setTowMode(true);
            }
          }}
        >
          <span>
            <img src={art("tow-truck")} alt="" />
            {towMode
              ? "Choose a vehicle"
              : canTow
                ? `${freeTowUsed ? "Bonus tow" : bonusTowAvailable ? "Tow ×2" : "Tow"} · costs 1★`
                : adTow
                  ? "Watch for extra tow"
                  : "Tow used"}
          </span>
        </KButton>
      </footer>

      {showHowto ? (
        <GameGuide
          id="car-park"
          testId="carpark-howto"
          okTestId="carpark-howto-ok"
          onDone={closeHowto}
        />
      ) : null}
      {phase === "paused" ? (
        <Veil>
          <ToonPause fitRef={fitCard}>
            <ToonDlgButton look="green" onClick={() => setPhase("playing")}>
              Resume
            </ToonDlgButton>
            <ToonDlgButton look="cream" onClick={retry}>
              Restart this lot
            </ToonDlgButton>
            <ToonDlgButton look="cream" onClick={onExit}>
              Leave
            </ToonDlgButton>
          </ToonPause>
        </Veil>
      ) : null}
      {phase === "failed" && passed ? (
        <ResultCard
          testId="carpark-result"
          data={{ phase: "passed" }}
          emblem="mg-car-park"
          hero={{ kind: "paige", pose: "thumbs" }}
          title="Lot cleared!"
          notes={["The ad cleared it for you. No stars this time."]}
          primary={{ label: "Back to the kitchen", onClick: onExit, icon: "exit" }}
        />
      ) : null}
      {phase === "failed" && !passed ? (
        <ResultCard
          testId="carpark-result"
          data={{ phase: "failed" }}
          tone="fail"
          emblem="mg-car-park"
          hero={{ kind: "picture", src: art("neighbour-angry") }}
          title="The neighbour called a tow truck!"
          notes={["Three honks. Take a breath and try the same lot again."]}
          extra={
            <>
              {continued ||
              !keepGoingDue(fails, isRequiredNow(save, playerLevel + 1, "car-park")) ? null : (
                <GameAdButton
                  key={`continue-${fails}`}
                  ads={ads}
                  spot="car_park_continue"
                  title="3 more honks"
                  note="Keep this lot as it is now"
                  onRewarded={keepGoing}
                />
              )}
              {fails >= PASS_AFTER_TRIES ? (
                <GameAdButton
                  key={`pass-${fails}`}
                  ads={ads}
                  spot="car_park_pass"
                  title="clear this lot"
                  note="Counts as done · no stars"
                  onRewarded={() => setPassed(true)}
                />
              ) : null}
            </>
          }
          primary={{ label: "Try again", onClick: retry, icon: "retry" }}
          actions={[{ label: "Leave", onClick: onExit, icon: "exit" }]}
        />
      ) : null}
      {phase === "won" ? (
        <ResultCard
          testId="carpark-result"
          data={{ phase: "won" }}
          emblem="mg-car-park"
          hero={resultHero("carpark", true, "cheer")}
          title="The lot is clear!"
          stars={starsFor(honks, towUsed)}
          stats={[
            {
              icon: "bolt",
              text:
                honks === 0 && !towUsed
                  ? "No honks"
                  : `${honks} honk${honks === 1 ? "" : "s"}${towUsed ? " · tow used" : ""}`,
            },
          ]}
          notes={[
            honks === 0 && !towUsed ? "The neighbour is happy!" : null,
            showWhy ? "Three stars need a clean lot with no honks and no tow." : null,
          ].filter(Boolean)}
          extra={
            honks || towUsed ? (
              <button
                onClick={() => setShowWhy((v) => !v)}
                className="mt-2 min-h-12 w-full text-sm font-bold text-[#98612d]"
              >
                Why not 3 stars?
              </button>
            ) : null
          }
          primary={{ label: "Back to the kitchen", onClick: onExit, icon: "exit" }}
        />
      ) : null}
    </main>
  );
}

function Veil({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-[#21160f]/60 p-5 backdrop-blur-sm land:p-2">
      {children}
    </div>
  );
}
