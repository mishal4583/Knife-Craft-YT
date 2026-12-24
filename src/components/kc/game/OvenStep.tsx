import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  DONENESS_LINE,
  OVEN,
  breadFilter,
  donenessAt,
  donenessLabel,
  type Doneness,
  type TrayItem,
} from "@/game/cooking/ovenStep";
import { AudioManager } from "@/game/AudioManager";
import { PauseManager } from "@/game/PauseManager";
import { useLandscape } from "./layoutMode";
import ovenWebm from "@/assets/video/oven-bread.webm";
import ovenMp4 from "@/assets/video/oven-bread.mp4";
import ovenPoster from "@/assets/video/oven-bread-poster.webp";
// Both films are the CARTOON loaf since 2026-12-24 (developer: "the previous video looked very realistic and not suitable for a game"), cut from one clip by
// scripts/make-oven-bread-cartoon-video.py: this one 16:9, the upright one its middle 3:2; 8.0 s, silent, 1.5 s going in, then the 6.5 s bake from pale through golden to burnt.
import ovenWideWebm from "@/assets/video/oven-bread-wide.webm";
import ovenWideMp4 from "@/assets/video/oven-bread-wide.mp4";
import ovenWidePoster from "@/assets/video/oven-bread-wide-poster.webp";

/** The film runs on its own clock; if it drifts further than this from the bake, it is moved back (seconds). */
const FILM_DRIFT_S = 0.25;
/** No film frame played this long after the oven opened: show the painted oven instead (the bake never waits for it). */
const FILM_START_TIMEOUT_MS = 3000;

/**
 * "TAKE IT OUT" (bug report 2026-11-29: "sometimes it does not respond to a touch at the edge of the button and the bread becomes late"). Two things
 * did that: it answered only when the finger LIFTED, and the shared press effect shrank and dropped the button under a finger on its edge, so the
 * lift landed outside it and the tap was lost. This button answers the moment it is TOUCHED, never moves, is taller, and its touch area reaches
 * 10 px past what is drawn. A keyboard (a click with no pointer) still works; the oven takes only the first answer.
 */
function TakeItOut({ ready, onTake }: { ready: boolean; onTake: () => void }) {
  const take = () => {
    if (!ready) return;
    AudioManager.playSfx("tap");
    onTake();
  };
  return (
    <button
      type="button"
      data-testid="oven-take"
      disabled={!ready}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        take();
      }}
      onClick={(e) => {
        // (a pointer's click has already been answered on its way down)
        if (e.detail === 0) take();
      }}
      className={cn(
        "relative min-h-16 w-full touch-manipulation select-none rounded-2xl border border-walnut-dark/40 px-6 font-ui text-[16px] font-extrabold tracking-wide text-ivory shadow-soft",
        "bg-[linear-gradient(170deg,var(--color-gold),var(--color-copper))] after:absolute after:-inset-2.5 after:content-[''] active:brightness-90",
        !ready && "opacity-45",
      )}
    >
      🧤 Take it out
    </button>
  );
}

/**
 * The oven (Transformation Phase C, ovenStep.ts): the tray slides in, the
 * bread browns, and the player takes it out — ideally in the golden window.
 * Presentation only: `onDone` hands back to Preparation, which shows the Knife
 * Report exactly as after the cooking film. The doneness picks a line, never
 * the grade, the score or the pay.
 *
 *  - placing (the tray slides in) → baking (doneness rises) → done (the line);
 *  - "Take it out" (or the bake ending by itself) finishes once; a second tap
 *    does nothing;
 *  - Reduced Motion: no sliding or glow, the same bake and button.
 *
 * Developer 2026-11-03: the oven window is a FILM of the bread baking (oven-bread.*): raw at first, gradually cooking, golden, and at the end
 * burnt, with the meter and "Take it out" under it. The film follows the bake clock (it is moved back if it drifts), so the golden frame
 * is on screen exactly while the golden window is open. No skip button, no tap-to-skip. If the film cannot play (an error, no frame in 3 s)
 * or the player prefers reduced motion, the painted oven with the emoji tray is shown instead and the bake plays the same.
 */
export function OvenStep({
  dish,
  tray,
  reducedMotion,
  onDone,
}: {
  dish: { emoji: string; name: string };
  /** What sits on the tray (`trayItemFor`): bread slices or a baguette. */
  tray: TrayItem;
  reducedMotion: boolean;
  onDone: () => void;
}) {
  const [state, setState] = useState<"placing" | "baking" | "done">(
    reducedMotion ? "baking" : "placing",
  );
  const [doneness, setDoneness] = useState(0);
  const [result, setResult] = useState<Doneness | null>(null);
  const filmRef = useRef<HTMLVideoElement | null>(null);
  const [filmFailed, setFilmFailed] = useState(false);
  const useFilm = !reducedMotion && !filmFailed;
  // A landscape window (developer 2026-11-23, replacing the 2026-11-20 portrait film in the middle of a painted oven picture): the 16:9 oven film IS the picture,
  // covering the window, with the title top left and the meter and "Take it out" in a panel at the top right, over the flames: the cartoon loaf (2026-12-24) fills the lower half and must not be covered.
  const wide = useLandscape();
  const finished = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const takeOut = (d: number) => {
    if (finished.current) return;
    finished.current = true;
    filmRef.current?.pause(); // the bread stays as it was when the player took it out
    const label = donenessLabel(d);
    setResult(label);
    setState("done");
    AudioManager.playSfx("bell");
    doneTimer.current = window.setTimeout(() => onDoneRef.current(), OVEN.RESULT_MS);
  };
  const doneTimer = useRef<number | null>(null);
  const takeOutRef = useRef(takeOut);
  takeOutRef.current = takeOut;
  // the bake as of this very frame, for a tap that lands between two renders
  const donenessRef = useRef(0);

  useEffect(() => {
    // A fresh bake per mount (React StrictMode mounts twice in development).
    finished.current = false;
    let raf = 0;
    const placed = window.setTimeout(
      () => {
        setState((s) => (s === "placing" ? "baking" : s));
        // Only unpaused time bakes (deep check 2026-11-27: Playgama asks gameplay to stop during its pause: an ad, the player switching away),
        // and the film waits with it.
        let baked = 0;
        let filmHeld = false;
        let last = performance.now();
        const tick = (now: number) => {
          if (finished.current) return;
          const away = PauseManager.isPaused();
          if (!away) baked += Math.max(0, now - last);
          last = now;
          const d = donenessAt(baked);
          donenessRef.current = d;
          setDoneness(d);
          // The film's own time for this doneness: the way in, then the bake.
          const film = filmRef.current;
          if (film && !film.error) {
            if (away && !film.paused) {
              film.pause();
              filmHeld = true;
            } else if (!away && filmHeld) {
              filmHeld = false;
              void film.play().catch(() => {});
            }
            const want = (OVEN.PLACE_MS + d * OVEN.BAKE_MS) / 1000;
            if (Math.abs(film.currentTime - want) > FILM_DRIFT_S) film.currentTime = want;
          }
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
  }, []);

  // The film starts with the oven; if it cannot play, the painted oven takes over (nothing else changes).
  useEffect(() => {
    if (reducedMotion) return;
    const film = filmRef.current;
    if (!film) return;
    let playing = false;
    const onPlaying = () => {
      playing = true;
    };
    const onError = () => setFilmFailed(true);
    film.addEventListener("playing", onPlaying);
    film.addEventListener("error", onError);
    film.muted = true;
    void film.play().catch(() => setFilmFailed(true));
    const giveUp = window.setTimeout(() => {
      if (!playing) setFilmFailed(true);
    }, FILM_START_TIMEOUT_MS);
    return () => {
      window.clearTimeout(giveUp);
      film.removeEventListener("playing", onPlaying);
      film.removeEventListener("error", onError);
    };
    // The wide and the upright film are different <video> elements: a window turned while baking starts the other one from the bake clock.
  }, [reducedMotion, wide]);

  const filmVideo = wide ? (
    <video
      ref={filmRef}
      className="h-full w-full object-cover object-[50%_75%]"
      muted
      playsInline
      preload="auto"
      poster={ovenWidePoster}
      disablePictureInPicture
      controlsList="nodownload noremoteplayback"
      data-testid="oven-film-wide"
    >
      <source src={ovenWideWebm} type="video/webm" />
      <source src={ovenWideMp4} type="video/mp4" />
    </video>
  ) : (
    <video
      ref={filmRef}
      className="h-full w-full object-cover"
      muted
      playsInline
      preload="auto"
      poster={ovenPoster}
      disablePictureInPicture
      controlsList="nodownload noremoteplayback"
    >
      <source src={ovenWebm} type="video/webm" />
      <source src={ovenMp4} type="video/mp4" />
    </video>
  );
  const zone = donenessLabel(doneness);
  const glow = state === "baking" && !reducedMotion ? 0.25 + doneness * 0.55 : 0.2;
  const meter = (
    <div className="w-full">
      <div className="relative h-4 overflow-hidden rounded-full bg-ivory/15">
        <div
          className="absolute inset-y-0 bg-[#5a1f10]/55"
          style={{ left: `${OVEN.BURNT_FROM * 100}%`, right: 0 }}
        />
        <div
          className="absolute inset-y-0 bg-gold/80"
          style={{
            left: `${OVEN.GOLDEN_FROM * 100}%`,
            width: `${(OVEN.GOLDEN_TO - OVEN.GOLDEN_FROM) * 100}%`,
          }}
          data-testid="oven-window"
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#f5deb3,#d99a3a,#7a3e12)]"
          style={{ width: `${Math.round(doneness * 1000) / 10}%` }}
          data-testid="oven-doneness"
        />
      </div>
      <div className="relative mt-1 h-4 font-ui text-[11px] font-bold text-ivory/80">
        <span className="absolute left-0">Pale</span>
        <span
          className="absolute -translate-x-1/2 text-gold"
          style={{ left: `${((OVEN.GOLDEN_FROM + OVEN.GOLDEN_TO) / 2) * 100}%` }}
        >
          Golden
        </span>
        <span className="absolute right-0">Burnt</span>
      </div>
    </div>
  );
  if (wide && useFilm)
    return (
      <div
        className="absolute inset-0 z-[55] overflow-hidden bg-walnut-dark text-center"
        data-testid="oven-step"
        data-state={state}
        data-zone={result ?? zone}
        data-film="on"
        data-film-wide="on"
        role="dialog"
        aria-label={`Baking ${dish.name}`}
      >
        <div className="absolute inset-0" aria-hidden="true" data-testid="oven-film">
          {filmVideo}
        </div>
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-walnut-dark/80 to-transparent px-6 pb-8 pt-5 text-left">
          <p className="font-ui text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold">
            🔥 Into the oven
          </p>
          <p className="font-display text-[20px] font-extrabold leading-tight text-ivory">
            {dish.emoji} {dish.name}
          </p>
        </div>
        <div
          className="absolute right-5 top-5 flex w-[clamp(200px,24vw,320px)] flex-col items-center gap-2 rounded-[20px] border-2 border-[#e0a63a]/60 bg-walnut-dark/75 p-3 shadow-lift backdrop-blur-sm"
          data-testid="oven-panel"
        >
          {meter}
          {state === "done" && result ? (
            <p className="anim-pop font-hand text-[22px] text-ivory" data-testid="oven-result">
              {DONENESS_LINE[result]}
            </p>
          ) : (
            <TakeItOut
              ready={state === "baking"}
              onTake={() => takeOutRef.current(donenessRef.current)}
            />
          )}
        </div>
      </div>
    );
  return (
    <div
      className="absolute inset-0 z-[55] flex flex-col items-center justify-center gap-4 bg-walnut-dark/[0.97] px-5 backdrop-blur-sm text-center"
      data-testid="oven-step"
      data-state={state}
      data-zone={result ?? zone}
      data-film={useFilm ? "on" : "off"}
      role="dialog"
      aria-label={`Baking ${dish.name}`}
    >
      <p className="font-ui text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold">
        🔥 Into the oven
      </p>
      <p className="font-display text-[20px] font-extrabold leading-tight text-ivory">
        {dish.emoji} {dish.name}
      </p>
      {useFilm ? (
        // The film of the bread baking (3:2, so the whole loaf is in view to the end; no controls, no skip).
        <div
          className="relative w-full max-w-[420px] overflow-hidden rounded-[22px] border-4 border-[#2b211b] bg-[#1d1410] shadow-lift"
          style={{ aspectRatio: "3 / 2", maxHeight: "44vh" }}
          aria-hidden="true"
          data-testid="oven-film"
        >
          {filmVideo}
        </div>
      ) : (
        /* The painted oven (when the film cannot play, or Reduced Motion): its window, the glow, the tray and the bread. */
        <div
          className="relative w-full max-w-[300px] overflow-hidden rounded-[22px] border-4 border-[#2b211b] bg-[#3a2a20] p-3 shadow-lift"
          aria-hidden="true"
        >
          <div className="relative h-[130px] overflow-hidden rounded-[14px] border-2 border-black/40 bg-[#1d1410]">
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse at 50% 85%, rgba(255,140,40,${glow}), transparent 70%)`,
                transition: reducedMotion ? undefined : "background 300ms linear",
              }}
            />
            <div
              className="absolute inset-x-4 bottom-4 flex h-[46px] items-center justify-center gap-2 rounded-[6px] border-2 border-[#8c8c8c] bg-[#5b5b5b]"
              style={{
                transform: state === "placing" && !reducedMotion ? "translateX(-120%)" : "none",
                transition: reducedMotion ? undefined : `transform ${OVEN.PLACE_MS}ms ease-out`,
              }}
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="text-[28px] leading-none"
                  style={{ filter: breadFilter(doneness) }}
                  data-testid="oven-tray-item"
                >
                  {tray}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Doneness: the bar, its very thin golden window and the burnt tail. */}
      <div className="w-full max-w-[300px]">
        <div className="relative h-4 overflow-hidden rounded-full bg-ivory/15">
          <div
            className="absolute inset-y-0 bg-[#5a1f10]/55"
            style={{ left: `${OVEN.BURNT_FROM * 100}%`, right: 0 }}
          />
          <div
            className="absolute inset-y-0 bg-gold/80"
            style={{
              left: `${OVEN.GOLDEN_FROM * 100}%`,
              width: `${(OVEN.GOLDEN_TO - OVEN.GOLDEN_FROM) * 100}%`,
            }}
            data-testid="oven-window"
          />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#f5deb3,#d99a3a,#7a3e12)]"
            style={{ width: `${Math.round(doneness * 1000) / 10}%` }}
            data-testid="oven-doneness"
          />
        </div>
        <div className="relative mt-1 h-4 font-ui text-[11px] font-bold text-ivory/70">
          <span className="absolute left-0">Pale</span>
          <span
            className="absolute -translate-x-1/2 text-gold"
            style={{ left: `${((OVEN.GOLDEN_FROM + OVEN.GOLDEN_TO) / 2) * 100}%` }}
          >
            Golden
          </span>
          <span className="absolute right-0">Burnt</span>
        </div>
      </div>
      {state === "done" && result ? (
        <p className="anim-pop font-hand text-[22px] text-ivory" data-testid="oven-result">
          {DONENESS_LINE[result]}
        </p>
      ) : (
        <div className="w-full max-w-[300px]">
          <TakeItOut
            ready={state === "baking"}
            onTake={() => takeOutRef.current(donenessRef.current)}
          />
        </div>
      )}
    </div>
  );
}
