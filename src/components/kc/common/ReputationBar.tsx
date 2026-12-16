import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { GlossBar } from "../progress/ProgressKit";
import { InfoTip } from "./InfoTip";
import { REPUTATION_WAYS } from "@/game/restaurant/reputation";
import { LAST_CAMPAIGN_LEVEL } from "@/game/restaurant/restaurantProgression";
import type { ReputationBar as Bar } from "@/game/restaurant/reputationBar";

/**
 * THE REPUTATION BAR (developer 2026-12-16; `game/restaurant/reputationBar.ts` has the numbers, the plan is
 * `docs/planning/REPUTATION-BAR-PLAN-2026-12-16.md`): a gold star medal and a green bar that fills toward the next rival's points, the number written in
 * it ("2,710 / 2,715"). When it is full the rank goes up. Read-only; no save, no money.
 *
 * The fill slides from where the bar was last drawn (kept in memory for the session, never saved) to where it is now, so points earned in a game show
 * up as the bar moving when the player is back in the Kitchen; a plain reload does not animate.
 */
let lastDrawn: { have: number; fraction: number } | null = null;

export function ReputationBar({
  bar,
  size = "sm",
  className,
}: {
  bar: Bar;
  /** sm: the Kitchen card; lg: the Progress card. */
  size?: "sm" | "lg";
  className?: string;
}) {
  const [shown, setShown] = useState(() => {
    const was = lastDrawn;
    if (!was || was.have === bar.have) return bar.fraction;
    // A rival was passed since (the bar restarts toward the next one): grow from empty, never run backwards.
    return bar.fraction >= was.fraction ? was.fraction : 0;
  });
  useEffect(() => {
    lastDrawn = { have: bar.have, fraction: bar.fraction };
    const id = requestAnimationFrame(() => setShown(bar.fraction));
    return () => cancelAnimationFrame(id);
  }, [bar.have, bar.fraction]);
  const tone = bar.state === "campaign" || bar.state === "top" ? "gold" : "green";
  return (
    <span
      data-testid="reputation-bar"
      data-state={bar.state}
      data-have={bar.have}
      data-goal={bar.goal ?? undefined}
      className={cn("flex w-full items-center", className)}
    >
      <span
        aria-hidden
        className={cn(
          "relative z-10 -mr-3 grid shrink-0 place-items-center rounded-full border-2 border-[#c98a1f] bg-[radial-gradient(circle_at_35%_28%,#fff1b8,#f0b73f_60%,#d58f1c)] shadow-[0_2px_5px_rgba(40,20,5,0.45)]",
          // lg: the Progress card. sm: the Kitchen card, a little smaller again on a short window (under 700 px high) where every pixel counts (kitchenfit).
          size === "lg"
            ? "h-10 w-10"
            : "h-[30px] w-[30px] [@media(max-height:699px)]:h-6 [@media(max-height:699px)]:w-6",
          bar.state === "close" && "kc-rep-close",
        )}
      >
        <img
          src={`${import.meta.env.BASE_URL}icons/star.webp`}
          alt=""
          className="h-[62%] w-[62%]"
        />
      </span>
      <GlossBar
        fraction={shown}
        tone={tone}
        height={size === "lg" ? 26 : 20}
        label={`Reputation ${bar.label}`}
        animated
        className={cn("min-w-0 flex-1", size === "sm" && "[@media(max-height:699px)]:h-4!")}
      >
        <span
          data-testid="reputation-label"
          className={cn(
            "pl-3",
            size === "lg" && "text-[14px]",
            size === "sm" && "[@media(max-height:699px)]:text-[11px]",
          )}
        >
          {bar.label}
        </span>
      </GlossBar>
    </span>
  );
}

/** "↑ +5 to rank up" (or just "↑ +5"): nothing when there is no number to chase. */
export function RankUpChip({
  bar,
  className,
  short,
}: {
  bar: Bar;
  className?: string;
  /** Just "+44" (no arrow): for a short window, where the card has no room for the words. */
  short?: boolean;
}) {
  if (!bar.chip) return null;
  return (
    <span
      data-testid={short ? "rank-up-chip-short" : "rank-up-chip"}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#9bd061]/70 bg-[#233a14]/85 py-[3px] font-ui text-[11px] font-extrabold leading-none text-[#d8f3ae]",
        bar.state === "close" && "kc-rep-close",
        short ? "px-1.5" : "px-2",
        className,
      )}
    >
      {short ? null : <span aria-hidden>↑</span>}
      {short ? bar.chipShort : bar.chip}
    </span>
  );
}

/** The (i) with the ways to earn reputation (it sits beside a card that is itself a button, never inside it). */
export function ReputationWaysTip({
  needsCampaign,
  tone = "light",
  className,
}: {
  needsCampaign: boolean;
  tone?: "light" | "copper";
  className?: string;
}) {
  return (
    <InfoTip label="Ways to earn reputation" tone={tone} {...(className ? { className } : {})}>
      <ul className="space-y-0.5">
        {REPUTATION_WAYS.map((way) => (
          <li key={way}>{way}</li>
        ))}
        {needsCampaign ? <li>#1 also needs all {LAST_CAMPAIGN_LEVEL} levels finished</li> : null}
      </ul>
    </InfoTip>
  );
}
