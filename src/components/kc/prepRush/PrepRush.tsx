import { useEffect, useRef, useState } from "react";
import { PrepRushBridge, type PrepRushEvent } from "@/game/PrepRushBridge";
import { PauseManager } from "@/game/PauseManager";
import { AudioManager } from "@/game/AudioManager";
import {
  EMPTY_STATS,
  PREP_RUSH,
  QUICK_CUT,
  durationOf,
  quickCutStars,
  recordRushScore,
  rushSessionBest,
  type RushMode,
  type RushStats,
} from "@/game/prepRush";
import { IconButton } from "../common/Buttons";
import { KButton, Panel } from "../common/primitives";
import type { ScreenId } from "../data";
import { NO_GAME_ADS, type GameAdsApi } from "@/game/ads/gameAds";
import type { CollectionItem, QuickLook } from "@/game/collection/collection";
import { collectionArt, itemArt } from "@/game/collection/art";
import { CAST } from "@/game/collection/cast";
import { CardPicture } from "../collection/CardPicture";

type Phase = "intro" | "playing" | "results";

/** Quick Cut's best of this browser session (memory only, like Prep Rush's). */
let quickBest = 0;

/**
 * PREP_RUSH screen — Phase 3 (B). Intro → run → results, with Replay and
 * Back to Orders; a pause panel mid-run. It owns one PrepRushBridge for
 * its lifetime and leaves nothing behind: leaving stops the run, resumes
 * PauseManager (a paused exit must never leave the next screen frozen —
 * the same rule as Preparation's pause menu) and tears the game down.
 * No save, no money: only this session's best score (prepRush.ts).
 */
export function PrepRush({
  go,
  mode = "rush",
  ads = NO_GAME_ADS,
  onQuickDone,
  look,
  chests = 0,
  onOpenChest,
  onBook,
}: {
  go: (s: ScreenId) => void;
  mode?: RushMode;
  /** Quick Cut's optional "+10 seconds" ad (ads/gameAds.ts: a daily cap, no money, works with no ad). */
  ads?: GameAdsApi;
  /** Quick Cut finished with this many stars (the app decides what that is worth). */
  onQuickDone?: (stars: number) => void;
  /** Collection cosmetics switched on (collection/collection.ts), and the chest stash: a 3-star run earns one, opening it reveals a cosmetic. No money. */
  look?: QuickLook;
  chests?: number;
  onOpenChest?: () => CollectionItem | null;
  onBook?: () => void;
}) {
  const quick = mode === "quick";
  const [bridge] = useState(() => new PrepRushBridge());
  // the subscription below is made once; it calls whatever the app handed over last
  const onQuickDoneRef = useRef(onQuickDone);
  onQuickDoneRef.current = onQuickDone;
  const containerRef = useRef<HTMLDivElement>(null);
  // Quick Cut (YouTube build): no intro card, the first tap cuts; a run starts as soon as the scene is ready.
  const [phase, setPhase] = useState<Phase>(quick ? "playing" : "intro");
  const [stats, setStats] = useState<RushStats>(EMPTY_STATS);
  /** Consecutive perfect (clean) cuts, read from the stats the scene sends after every cut. */
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const lastStats = useRef<RushStats>(EMPTY_STATS);
  const [msLeft, setMsLeft] = useState<number>(durationOf(mode));
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<{ stats: RushStats; best: number; isNew: boolean } | null>(
    null,
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    bridge.mount(el);
    const unsubscribe = bridge.subscribe((event: PrepRushEvent) => {
      if (event.type === "STATS") {
        const was = lastStats.current;
        const now = event.payload.stats;
        lastStats.current = now;
        const cuts = now.prepared - was.prepared;
        if (now.prepared < was.prepared)
          setStreak(0); // a fresh run
        else if (now.missed > was.missed || (cuts > 0 && now.clean - was.clean < cuts))
          setStreak(0);
        else if (cuts > 0)
          setStreak((s) => {
            const next = s + cuts;
            setBestStreak((b) => Math.max(b, next));
            return next;
          });
        setStats(now);
        setMsLeft(event.payload.msLeft);
      } else if (event.type === "ENDED") {
        setStats(event.payload.stats);
        setMsLeft(0);
        if (quick) {
          const isNew = event.payload.stats.score > quickBest;
          if (isNew) quickBest = event.payload.stats.score;
          setResult({ stats: event.payload.stats, best: quickBest, isNew });
          onQuickDoneRef.current?.(quickCutStars(event.payload.stats));
        } else
          setResult({ stats: event.payload.stats, ...recordRushScore(event.payload.stats.score) });
        setPhase("results");
      }
    });
    const unsubscribePause = PauseManager.subscribe(setPaused);
    return () => {
      unsubscribe();
      unsubscribePause();
      bridge.stop();
      PauseManager.resume();
      bridge.destroy();
    };
  }, [bridge, quick]);

  // Quick Cut's rewarded "+10 seconds": the same run goes on (score and combo kept). Granted only when the platform says the ad was rewarded; with no ad the
  // button is not shown, and a refused ad just says so: "Cut again" is always there.
  const [revealed, setRevealed] = useState<CollectionItem | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [adNote, setAdNote] = useState("");
  async function extraSeconds() {
    if (adBusy) return;
    setAdBusy(true);
    setAdNote("");
    try {
      const answer = await ads.watch("quick_cut_extra");
      if (answer === "ok") {
        setResult(null);
        setMsLeft(QUICK_CUT.EXTRA_MS);
        setPhase("playing");
        bridge.extend(QUICK_CUT.EXTRA_MS);
      } else setAdNote("No ad right now. Cut again!");
    } finally {
      setAdBusy(false);
    }
  }

  function startRun() {
    setAdNote("");
    setRevealed(null);
    PauseManager.resume();
    setResult(null);
    setStats(EMPTY_STATS);
    lastStats.current = EMPTY_STATS;
    setStreak(0);
    setBestStreak(0);
    setMsLeft(durationOf(mode));
    setPhase("playing");
    AudioManager.playSfx("tap");
    bridge.start(mode, look);
  }

  // Quick Cut begins on its own: the scene queues the start until it is ready.
  useEffect(() => {
    if (quick) startRun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function exit() {
    bridge.stop();
    PauseManager.resume();
    go(quick ? "kitchen" : "board");
  }

  const seconds = Math.ceil(msLeft / 1000);
  const missesLeft = PREP_RUSH.MAX_MISSES - stats.missed;

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[linear-gradient(180deg,#f3e3c4,#e6cc9f)]"
      style={
        quick && look?.bgTop && look.bgBottom
          ? { background: `linear-gradient(180deg, ${look.bgTop}, ${look.bgBottom})` }
          : undefined
      }
      data-testid={quick ? "quick-cut" : "prep-rush"}
      data-phase={phase}
    >
      <div
        ref={containerRef}
        className="absolute inset-x-0 top-[13%] z-10 h-[80%] touch-none"
        data-testid="prep-rush-viewport"
      />

      {/* HUD: always laid out so nothing jumps when the run starts. */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-start gap-2 px-3 pt-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 font-ui text-[12.5px] font-extrabold text-walnut-dark">
          <span
            className="rounded-full bg-ivory/85 px-2.5 py-1 shadow-soft"
            data-testid="rush-score"
          >
            ⭐ {stats.score}
          </span>
          <span
            className="rounded-full bg-ivory/85 px-2.5 py-1 shadow-soft"
            data-testid="rush-time"
          >
            ⏱ {seconds}s
          </span>
          {quick ? null : (
            <span
              className="rounded-full bg-ivory/85 px-2.5 py-1 shadow-soft"
              data-testid="rush-misses"
              aria-label={`${missesLeft} misses left`}
            >
              {"❤️".repeat(Math.max(0, missesLeft))}
              {"🤍".repeat(Math.min(PREP_RUSH.MAX_MISSES, stats.missed))}
            </span>
          )}
          {quick && streak >= 2 ? (
            <span
              className="rounded-full bg-sage/90 px-2.5 py-1 text-walnut-dark shadow-soft"
              data-testid="quick-streak"
            >
              ✨ {streak} perfect
            </span>
          ) : null}
          {stats.combo >= 2 ? (
            <span
              className="rounded-full bg-gold/90 px-2.5 py-1 text-walnut-dark shadow-soft"
              data-testid="rush-combo"
            >
              ×{stats.combo}
            </span>
          ) : null}
        </div>
        {phase === "playing" ? (
          <IconButton label="Pause" tone="dark" onClick={() => PauseManager.pause()}>
            <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden>
              <rect x="6" y="4" width="4" height="16" rx="1.6" fill="currentColor" />
              <rect x="14" y="4" width="4" height="16" rx="1.6" fill="currentColor" />
            </svg>
          </IconButton>
        ) : null}
      </div>

      {phase === "intro" ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-walnut-dark/35 px-4 backdrop-blur-[2px]">
          <Panel
            tone="cream"
            className="anim-pop w-full max-w-[340px] p-5 text-center"
            data-testid="rush-intro"
          >
            <p className="text-[40px] leading-none">🏃‍♂️🔪</p>
            <p className="mt-2 font-display text-[24px] font-black leading-tight text-walnut-dark">
              Prep Rush
            </p>
            <p className="mt-1 font-hand text-[16px] leading-snug text-walnut/70">
              Ingredients ride the belt — swipe through them before they fall off the end.
            </p>
            <ul className="mt-3 space-y-1 text-left font-ui text-[12.5px] font-bold text-walnut/80">
              <li>🔪 Swipe through the middle for a clean cut (+{PREP_RUSH.POINTS.CLEAN})</li>
              <li>👆 A tap cuts too, just not cleanly</li>
              <li>
                🔥 Every {PREP_RUSH.POINTS.COMBO_EVERY} in a row: +{PREP_RUSH.POINTS.COMBO_BONUS}
              </li>
              <li>
                ⏱ {PREP_RUSH.DURATION_MS / 1000}s, or {PREP_RUSH.MAX_MISSES} misses and it's over
              </li>
            </ul>
            <p className="mt-3 font-hand text-[14px] text-walnut/55">
              Just for fun — no money, no stock, no progress.
            </p>
            <div className="mt-4 space-y-2">
              <KButton full size="lg" onClick={startRun}>
                Start Rush
              </KButton>
              <KButton full variant="ghost" onClick={exit}>
                Back to Orders
              </KButton>
            </div>
          </Panel>
        </div>
      ) : null}

      {phase === "playing" && paused ? (
        <div className="absolute inset-0 z-40 grid place-items-center bg-walnut-dark/40 backdrop-blur-[3px]">
          <Panel
            tone="cream"
            className="anim-pop w-[74%] max-w-[320px] p-5 text-center"
            data-testid="rush-paused"
          >
            <p className="font-display text-[22px] font-black text-walnut-dark">Paused</p>
            <p className="mt-1 font-hand text-[17px] text-walnut/70">the belt will wait</p>
            <div className="mt-4 space-y-2">
              <KButton full onClick={() => PauseManager.resume()}>
                Resume
              </KButton>
              <KButton full variant="cream" onClick={startRun}>
                {quick ? "Restart" : "Restart Rush"}
              </KButton>
              <KButton full variant="ghost" onClick={exit}>
                {quick ? "Back to the kitchen" : "Back to Orders"}
              </KButton>
            </div>
          </Panel>
        </div>
      ) : null}

      {phase === "results" && result ? (
        <div className="absolute inset-0 z-30 grid place-items-center overflow-hidden bg-walnut-dark/35 px-4 py-2 backdrop-blur-[2px]">
          <Panel
            tone="cream"
            className="anim-pop max-h-full w-full max-w-[340px] overflow-y-auto p-4 text-center"
            data-testid="rush-results"
          >
            <p className="font-display text-[22px] font-black text-walnut-dark">
              {quick
                ? "Nice cutting!"
                : result.stats.missed >= PREP_RUSH.MAX_MISSES
                  ? "Belt overflow!"
                  : "Time's up!"}
            </p>
            <p
              className="mt-1 font-display text-[40px] font-black leading-none text-copper"
              data-testid="rush-final-score"
            >
              {result.stats.score}
            </p>
            <p className="font-hand text-[15px] text-walnut-dark" data-testid="rush-best">
              {result.isNew ? "🏆 New best this session!" : `Best this session: ${result.best}`}
            </p>
            {quick ? (
              <p
                className="mt-1 leading-none"
                data-testid="quick-stars"
                data-stars={quickCutStars(result.stats)}
                role="img"
                aria-label={`${quickCutStars(result.stats)} of 3 stars`}
              >
                {[0, 1, 2].map((i) => (
                  <img
                    key={i}
                    src={collectionArt(
                      i < quickCutStars(result.stats) ? "star-full" : "star-empty",
                    )}
                    alt=""
                    width={96}
                    height={96}
                    className="mx-0.5 inline-block h-9 w-9 align-middle"
                  />
                ))}
              </p>
            ) : null}
            <div className="mt-3 grid grid-cols-2 gap-1.5 font-ui text-[12.5px] font-bold text-walnut-dark">
              <span className="rounded-xl bg-ivory/70 py-1.5">
                🥗 {result.stats.prepared} prepared
              </span>
              <span className="rounded-xl bg-ivory/70 py-1.5">✨ {result.stats.clean} clean</span>
              {quick ? (
                <span className="rounded-xl bg-ivory/70 py-1.5">✨ best {bestStreak} perfect</span>
              ) : (
                <span className="rounded-xl bg-ivory/70 py-1.5">
                  🗑️ {result.stats.missed} missed
                </span>
              )}
              <span className="rounded-xl bg-ivory/70 py-1.5">
                🔥 best ×{result.stats.bestCombo}
              </span>
            </div>
            {quick && revealed ? (
              <div
                className="mt-3 flex items-center gap-3 rounded-2xl bg-ivory/80 px-3 py-2 text-left font-ui text-[13px] font-bold text-walnut-dark"
                data-testid="chest-reveal"
              >
                <div className="relative h-[92px] w-[92px] shrink-0">
                  <img
                    src={collectionArt("chest-glow")}
                    alt=""
                    width={256}
                    height={256}
                    className="kc-chest-glow absolute inset-0 h-full w-full"
                  />
                  <img
                    src={collectionArt("chest-open")}
                    alt=""
                    width={256}
                    height={256}
                    className="kc-chest-pop absolute inset-0 h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="relative inline-block">
                    <img
                      src={collectionArt("new-ribbon")}
                      alt=""
                      width={192}
                      height={72}
                      className="block h-7 w-auto"
                    />
                    <span className="absolute inset-0 flex items-center justify-center pb-0.5 text-[11px] font-black uppercase tracking-[0.12em] text-walnut-dark">
                      New!
                    </span>
                  </p>
                  <p className="mt-0.5 text-[16px] font-black">{revealedTitle(revealed)}</p>
                  <p className="font-hand text-[15px] font-normal text-walnut-dark">
                    {revealedLine(revealed)}
                  </p>
                  {revealed.kind === "splash" ? (
                    <img
                      src={itemArt(revealed.id)}
                      alt=""
                      width={128}
                      height={128}
                      className="mt-1 h-11 w-11"
                    />
                  ) : null}
                  {revealed.kind === "belt" ? (
                    <img
                      src={itemArt(revealed.id)}
                      alt=""
                      width={600}
                      height={150}
                      className="mt-1 h-auto w-full max-w-[200px]"
                    />
                  ) : null}
                  {revealed.kind === "card" && revealed.cast ? (
                    <CardPicture
                      castId={revealed.cast}
                      name={revealed.name}
                      className="mt-1 w-[116px] landx:w-[190px]"
                    />
                  ) : null}
                </div>
              </div>
            ) : null}
            <div className="mt-4 space-y-2">
              {quick && chests > 0 && onOpenChest ? (
                <KButton
                  full
                  variant="sage"
                  onClick={() => setRevealed(onOpenChest())}
                  data-testid="chest-open"
                >
                  <img
                    src={collectionArt("chest-badge")}
                    alt=""
                    width={96}
                    height={96}
                    className="mr-1.5 inline-block h-6 w-6 align-middle"
                  />
                  <span>{`Open a chest${chests > 1 ? ` · ${chests}` : ""}`}</span>
                </KButton>
              ) : null}
              {quick && ads.offer("quick_cut_extra") ? (
                <KButton
                  full
                  adRep
                  disabled={adBusy}
                  onClick={() => void extraSeconds()}
                  data-testid="quick-extra"
                >
                  {adBusy ? "Waiting for the ad…" : "📺 Watch · +10 seconds"}
                </KButton>
              ) : null}
              {adNote ? (
                <p className="font-hand text-[15px] text-walnut-dark" data-testid="quick-ad-note">
                  {adNote}
                </p>
              ) : null}
              <KButton
                full
                size="lg"
                onClick={startRun}
                data-testid={quick ? "quick-again" : "rush-replay"}
              >
                {quick ? "Cut again" : "Replay"}
              </KButton>
              {quick && onBook ? (
                <KButton full variant="ghost" onClick={onBook} data-testid="quick-book">
                  <img
                    src={collectionArt("tile-collection")}
                    alt=""
                    width={96}
                    height={96}
                    className="mr-1.5 inline-block h-6 w-6 align-middle"
                  />
                  <span>Collection</span>
                </KButton>
              ) : null}
              <KButton
                full
                variant="ghost"
                onClick={exit}
                data-testid={quick ? "quick-back" : "rush-back"}
              >
                {quick ? "Back to the kitchen" : "Back to Orders"}
              </KButton>
            </div>
          </Panel>
        </div>
      ) : null}

      {phase === "intro" && rushSessionBest() > 0 ? (
        <p className="absolute inset-x-0 bottom-3 z-30 text-center font-hand text-[15px] text-ivory">
          Best this session: {rushSessionBest()}
        </p>
      ) : null}
    </div>
  );
}

const KIND_TITLE = {
  splash: "Juice splash",
  belt: "Belt theme",
  card: "Guest card",
  trail: "Blade trail",
  sound: "Cut sound",
} as const;
const castOf = (item: CollectionItem) => CAST.find((c) => c.id === item.cast);
/** The reveal's headline: the cast member's emoji and name for a card, the item's name otherwise. */
const revealedTitle = (item: CollectionItem): string => item.name;
/** The reveal's second line: what the character says, or what the cosmetic is. */
const revealedLine = (item: CollectionItem): string =>
  item.kind === "card"
    ? `“${castOf(item)?.line ?? ""}” Order: ${castOf(item)?.order ?? ""}.`
    : `${KIND_TITLE[item.kind]}: now in your Collection.`;
