import { useEffect, useState } from "react";
import { KButton } from "./common/primitives";
import { InfoTip } from "./common/InfoTip";
import { PIcon, ProgressCard, ValuePill } from "./progress/ProgressKit";
import { cn } from "@/lib/utils";
import type { SaveData } from "@/game/SaveManager";
import { cityRanking } from "@/game/restaurant/cityRanking";
import {
  canSignInForLeaderboard,
  leaderboardMode,
  leaderboardPlayerId,
  loadLeaderboardEntries,
  platformReady,
  sendAnalyticsEvent,
  showLeaderboardPopup,
  signInForLeaderboard,
  type LeaderboardMode,
} from "@/game/PlayablesSDK";
import { normalizeEntries, type LeaderboardEntry } from "@/game/leaderboardEntries";
import { ToonSticker } from "@/components/kc/toon/Toon";

/**
 * THE PLAYERS' LEADERBOARD (developer 2026-12-04, a Playgama certification run: the game sent its score but offered nothing to press). The game sends the restaurant's Reputation as its
 * score (App.tsx `sendScore`); this card is how the player SEES the board, and it exists only where the platform has one for the game to open or draw (Bridge `leaderboards.type`):
 *   native_popup  one button opens the platform's own overlay
 *   in_game       one button shows the top players, drawn here from `getEntries` (names and scores only; a failed load says so and can be tried again)
 *   native / not_available  NOTHING is shown (the platform draws its own, or there is none; a button that does nothing is a certification failure)
 * It is separate from the City restaurant guide next to it, which is the game's own ranking against the city's restaurants.
 */
export function PlayerLeaderboard({ save }: { save: SaveData }) {
  const [mode, setMode] = useState<LeaderboardMode>(() => leaderboardMode());
  const [canSignIn, setCanSignIn] = useState(() => canSignInForLeaderboard());
  useEffect(() => {
    let live = true;
    void platformReady().then(() => {
      if (!live) return;
      setMode(leaderboardMode());
      setCanSignIn(canSignInForLeaderboard());
    });
    return () => {
      live = false;
    };
  }, []);
  const [phase, setPhase] = useState<"closed" | "loading" | "ready" | "failed">("closed");
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (mode === "none") return null;
  const mine = cityRanking(save).reputation;

  const load = () => {
    setPhase("loading");
    void loadLeaderboardEntries().then((raw) => {
      if (raw === null) {
        setPhase("failed");
        return;
      }
      setRows(normalizeEntries(raw, leaderboardPlayerId()));
      setPhase("ready");
    });
  };

  return (
    <div data-testid="player-leaderboard" data-mode={mode}>
      <ProgressCard
        title="Leaderboard"
        icon={<PIcon name="icons-a/star" fallback="🏆" size={26} />}
        right={
          <InfoTip label="About the leaderboard">
            Players are ranked by their restaurant's Reputation.
          </InfoTip>
        }
      >
        <p className="font-hand text-[15px] leading-snug text-walnut/90">
          Your Reputation: <b data-testid="player-leaderboard-mine">{mine}</b>
        </p>
        {canSignIn ? (
          // Only where it can help (a board for signed-in players) and only from this tap: the game never asks at launch and never needs it to play.
          <div className="mt-2" data-testid="player-leaderboard-signin">
            <KButton
              size="sm"
              variant="ghost"
              full
              className="min-h-12"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setNote(null);
                sendAnalyticsEvent("leaderboard_sign_in", { mode });
                void signInForLeaderboard().then((ok) => {
                  setBusy(false);
                  if (ok) {
                    setCanSignIn(false);
                    if (phase !== "closed") load();
                  } else setNote("Sign-in didn't work. You can keep playing.");
                });
              }}
            >
              Sign in to join the board
            </KButton>
          </div>
        ) : null}
        {mode === "popup" ? (
          <KButton
            size="sm"
            variant="copper"
            full
            className="mt-2 min-h-12"
            data-testid="player-leaderboard-open"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setNote(null);
              sendAnalyticsEvent("leaderboard_opened", { mode });
              void showLeaderboardPopup().then((ok) => {
                setBusy(false);
                if (!ok) setNote("The leaderboard isn't available right now.");
              });
            }}
          >
            🏆 Open leaderboard
          </KButton>
        ) : (
          <KButton
            size="sm"
            variant={phase === "closed" ? "copper" : "ghost"}
            full
            className="mt-2 min-h-12"
            data-testid="player-leaderboard-open"
            onClick={() => {
              if (phase === "closed") {
                sendAnalyticsEvent("leaderboard_opened", { mode });
                load();
              } else {
                setPhase("closed");
              }
            }}
          >
            {phase === "closed" ? "🏆 Show top players" : "Hide"}
          </KButton>
        )}
        {note ? (
          <p role="status" className="mt-2 font-ui text-[13px] font-bold text-[#a33b22]">
            {note}
          </p>
        ) : null}
        {mode === "in_game" && phase === "loading" ? (
          <p role="status" className="mt-2 font-ui text-[13px] font-bold text-walnut/90">
            Loading…
          </p>
        ) : null}
        {mode === "in_game" && phase === "failed" ? (
          <div className="mt-2" role="status" data-testid="player-leaderboard-failed">
            <p className="font-ui text-[13px] font-bold text-[#a33b22]">
              Couldn't load the leaderboard.
            </p>
            <KButton size="sm" variant="ghost" full className="mt-1 min-h-12" onClick={load}>
              Try again
            </KButton>
          </div>
        ) : null}
        {mode === "in_game" && phase === "ready" ? (
          rows.length === 0 ? (
            <div className="mt-2 text-center">
              <ToonSticker art="come-back" size={64} />
              <p className="font-ui text-[13px] font-bold text-walnut/90">
                No scores yet. Yours can be the first.
              </p>
            </div>
          ) : (
            <ol className="mt-2 space-y-1" data-testid="player-leaderboard-rows">
              {rows.map((r) => (
                <li
                  key={`${r.rank}-${r.name}`}
                  className={cn(
                    "flex min-h-12 items-center gap-2 rounded-2xl px-2 py-1.5",
                    r.you ? "pg-you" : r.rank <= 3 ? "border border-[#ecd9b3] bg-[#fbf1e0]" : "",
                  )}
                  data-leaderboard-rank={r.rank}
                  data-leaderboard-you={r.you || undefined}
                >
                  <span className="grid w-9 shrink-0 place-items-center font-display text-[16px] font-black text-caramel">
                    {r.rank}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-display text-[15px] text-walnut-dark">
                    {r.name}
                    {r.you ? (
                      <span className="ml-1.5 font-hand text-[15px] italic text-caramel">You</span>
                    ) : null}
                  </span>
                  <ValuePill className="shrink-0 px-2.5">
                    <PIcon name="icons-a/star" fallback="⭐" size={16} />
                    {r.score}
                  </ValuePill>
                </li>
              ))}
            </ol>
          )
        ) : null}
      </ProgressCard>
    </div>
  );
}
