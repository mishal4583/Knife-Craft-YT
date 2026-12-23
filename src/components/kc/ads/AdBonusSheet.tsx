import { useRef, type ReactNode } from "react";
import { AudioManager } from "@/game/AudioManager";
import { formatUsd, formatUsdChange } from "@/game/money";
import type { AdBonusKind } from "@/game/ads/adBonuses";
import { cn } from "@/lib/utils";
import { FitInBox } from "../common/FitInBox";
import { useEscapeClose } from "../common/useEscapeClose";
import { posterUrl } from "../poster/posterArt";
import { toonArt } from "../toon/Toon";
import "../toon/toonDialog.css";
import { KIND_ICON, SIDE_PIECE, hasIncomeArt, iconUrl, incomeArtUrl } from "./incomeArt";
import "./adBonusSheet.css";

/** Where the sheet is in its flow (App.tsx runs it; this only shows it). */
export type AdBonusPhase = "offer" | "waiting" | "done" | "failed";

/** One ad-bonus sheet's state, held by App. */
export type AdBonusSheetState = {
  kind: AdBonusKind;
  /** What the ad pays (cents); 0 when only the free gift is on offer (no ads). */
  amount: number;
  /** The daily gift's free part (cents). */
  free?: number;
  /** What the "Short by" offer is for. */
  item?: string;
  phase: AdBonusPhase;
  /** What landed in the wallet, once done. */
  granted?: number;
  failure?: "notRewarded" | "unavailable" | "capReached";
  /** Phase 5 (B): the daily gift's streak day, and the fixed reward today's gift brings (daily/giftStreak.ts). */
  streakDay?: number;
  streakReward?: number;
  /** Phase 5 (B): the streak reward that landed with the gift, once done. */
  streak?: { day: number; amount: number } | null;
  /** Welcome back (idle phase 5C): what the Second Floor and the tables already hold, free to collect (cents). */
  floorWaiting?: number;
  tableWaiting?: number;
};

/** A tap that lands within this time of the sheet opening is ignored (never an ad by accident). */
export const ARM_MS = 600;

/** The ribbon's title and the line under the amount, per kind. */
const COPY: Record<AdBonusKind, { title: string; line: string }> = {
  floating_cash: { title: "Found cash", line: "Watch a short ad to keep it" },
  level_double: { title: "Level bonus", line: "+50% on this level's reward" },
  shortfall: { title: "Almost there", line: "Get what you're missing" },
  floor_double: { title: "Second Floor ×2", line: "Collect it twice" },
  daily_gift: { title: "Daily gift", line: "A little something for today" },
  welcome_back: { title: "Welcome back", line: "Earned while you were away" },
  flood: { title: "Guests flood in!", line: "Even more on the Pickup Counter" },
  golden: { title: "VIP guest", line: "Tips three times as much" },
  skip: { title: "Skip ahead", line: "Two hours of earnings, now" },
  rush: { title: "Rush hour", line: "Ten minutes at ×3, paid now" },
};

/** One button of the card: green (the main one), gold (an ad) or cream (Later). A rewarded-ad button (`adRep`) also says the Reputation it gives. */
function AbButton({
  look,
  icon,
  art,
  adRep,
  disabled,
  onClick,
  children,
}: {
  look: "green" | "gold" | "cream";
  icon?: string;
  /** A kit picture (public/toon) before the label. */
  art?: string;
  adRep?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn("ab-btn press", `ab-btn-${look}`)}
      data-ad-rep={adRep ? "" : undefined}
      disabled={disabled}
      onClick={() => {
        AudioManager.playSfx("tap");
        onClick();
      }}
    >
      {icon ? <img src={iconUrl(icon)} alt="" aria-hidden="true" draggable={false} /> : null}
      {art ? <img src={toonArt(art)} alt="" aria-hidden="true" draggable={false} /> : null}
      <span>{children}</span>
    </button>
  );
}

/** The pile of gold (left) or the sack (right) beside the amount: the painted piece when it exists, otherwise small icons from public/icons. */
function Side({ piece }: { piece: "pile" | "bag" }) {
  const art = SIDE_PIECE[piece];
  if (hasIncomeArt(art)) {
    return (
      <span className="ab-side ab-side-art" aria-hidden="true">
        <img src={incomeArtUrl(art)} alt="" draggable={false} />
      </span>
    );
  }
  const url = incomeArtUrl(art);
  return piece === "pile" ? (
    <span className="ab-side ab-side-pile" aria-hidden="true">
      <img className="ab-pile-a" src={url} alt="" draggable={false} />
      <img className="ab-pile-b" src={url} alt="" draggable={false} />
      <img className="ab-pile-c" src={url} alt="" draggable={false} />
    </span>
  ) : (
    <span className="ab-side ab-side-bag" aria-hidden="true">
      <img src={url} alt="" draggable={false} />
    </span>
  );
}

/**
 * The one sheet for every ad bonus (ads/adBonuses.ts): it says what the ad
 * gives BEFORE the ad, the player chooses, and "added" shows only once App
 * has committed the reward. Closable unless an ad is on screen.
 *
 * Dressed like the Second Floor Income mock-up (developer 2026-12-21): the welcome-back card
 * is titled "Second Floor Income" when the floor holds money, with the moon, "Welcome back!",
 * the amount between the coins and the money sack, a green Collect button and a cream Later.
 * Presentation only: every amount, button, test id and rule is the sheet's own as before.
 */
export function AdBonusSheet({
  state,
  canClose,
  onWatch,
  onTakeFree,
  onCollectFloor,
  onCollectTables,
  onClose,
}: {
  state: AdBonusSheetState;
  canClose: boolean;
  onWatch: () => void;
  /** The daily gift's free "Take" button. */
  onTakeFree?: () => void;
  /** Welcome back: the free rows. */
  onCollectFloor?: () => void;
  onCollectTables?: () => void;
  onClose: () => void;
}) {
  const openedAt = useRef(performance.now());
  const armed = (fn: () => void) => () => {
    if (performance.now() - openedAt.current < ARM_MS) return;
    fn();
  };
  useEscapeClose(canClose ? onClose : undefined);
  const copy = COPY[state.kind];
  const busy = state.phase === "waiting";
  const done = state.phase === "done";
  const welcome = state.kind === "welcome_back";
  const floorOn = welcome && (state.floorWaiting ?? 0) > 0 && !!onCollectFloor;
  const tablesOn = welcome && (state.tableWaiting ?? 0) > 0 && !!onCollectTables;
  const giftOn = state.kind === "daily_gift" && !!onTakeFree;
  // the daily gift is dressed like its mock-up (developer 2026-12-23): chef hat and coins on a checked cloth, the calendar on another, a coin in the pill and on the button
  const giftLook = state.kind === "daily_gift" && !done;
  const adOn = state.amount > 0 && state.failure !== "capReached";
  const freeRows = floorOn || tablesOn || giftOn;
  // welcome back: what the floor and the tables already hold is the card's amount (free); the ad's extra is only on its own button
  const freeTotal =
    (floorOn ? (state.floorWaiting ?? 0) : 0) + (tablesOn ? (state.tableWaiting ?? 0) : 0);
  const headline = done
    ? `${formatUsdChange(state.granted ?? 0)} added`
    : state.kind === "daily_gift"
      ? formatUsd(state.free ?? 0)
      : state.kind === "shortfall"
        ? `Short by ${formatUsd(state.amount)}`
        : welcome && (freeTotal > 0 || state.amount <= 0)
          ? formatUsd(freeTotal)
          : formatUsdChange(state.amount);
  const title = done
    ? "Added"
    : welcome && (state.floorWaiting ?? 0) > 0
      ? "Second Floor Income"
      : copy.title;
  const line = done
    ? null
    : welcome && freeTotal > 0
      ? floorOn
        ? "Your second floor has earned income while you were away!"
        : "Your tables kept some cash for you while you were away!"
      : welcome && state.amount <= 0
        ? "Waiting for you"
        : `${state.item ? `${state.item} · ` : ""}${copy.line}`;
  const emblemIcon = done ? KIND_ICON.done : KIND_ICON[state.kind];
  // the painted house stands on the welcome-back card's ribbon; every other card shows its own small picture
  const painted = welcome && !done && hasIncomeArt("house");

  return (
    <div className="ab-veil" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        className="ab-scrim"
        onClick={canClose ? onClose : undefined}
      />
      <FitInBox maxWidth={380} className="ab-fit" testId="ab-fit">
        {(compact) => (
          <section
            className={cn("ab-card", compact && "ab-compact")}
            data-testid={done ? "ad-bonus-done" : "ad-bonus-sheet"}
            data-ad-bonus={state.kind}
          >
            {compact ? null : (
              <span className="ab-emblem" aria-hidden="true">
                <img src={posterUrl("rays")} alt="" className="ab-glow" draggable={false} />
                <img
                  key={painted ? "house" : emblemIcon}
                  src={painted ? incomeArtUrl("house") : iconUrl(emblemIcon)}
                  alt=""
                  draggable={false}
                  className={cn("ab-emblem-img", !painted && "ab-emblem-icon")}
                />
              </span>
            )}
            <h2 className="ab-ribbon">
              <span className="ab-leaf ab-leaf-l" aria-hidden="true" />
              <span className="ab-ribbon-text">{title}</span>
              <span className="ab-leaf ab-leaf-r" aria-hidden="true" />
            </h2>
            <button
              type="button"
              className="ab-x"
              aria-label="Close"
              disabled={!canClose}
              onClick={onClose}
            >
              <img src={posterUrl("close")} alt="" draggable={false} />
            </button>
            {welcome && !done ? (
              <img className="ab-moon" src={iconUrl("moon")} alt="" aria-hidden="true" />
            ) : null}
            <div className={cn("ab-mid", !(welcome && !done) && !giftLook && "ab-mid-plain")}>
              {welcome && !done ? <Side piece="pile" /> : null}
              {giftLook ? (
                <span className="ab-side ab-gift-side" aria-hidden="true">
                  <i className="ab-cloth" />
                  <img className="ab-gs-coins" src={toonArt("coins-3")} alt="" draggable={false} />
                  <img className="ab-gs-hat" src={toonArt("chef-hat")} alt="" draggable={false} />
                </span>
              ) : null}
              <div>
                {welcome && !done && title !== copy.title ? (
                  <p className="ab-kicker">Welcome back!</p>
                ) : null}
                <p
                  className={cn(
                    "ab-amount",
                    headline.length > 12 && "ab-amount-long",
                    giftLook && "ab-amount-deco",
                  )}
                >
                  {giftLook ? (
                    <>
                      <img src={toonArt("coin")} alt="" aria-hidden="true" draggable={false} />
                    </>
                  ) : null}
                  <span>{headline}</span>
                </p>
                {line ? <p className="ab-line">{line}</p> : null}
              </div>
              {welcome && !done ? <Side piece="bag" /> : null}
              {giftLook ? (
                <span className="ab-side ab-gift-side" aria-hidden="true">
                  <i className="ab-cloth" />
                  <img className="ab-gs-cal" src={toonArt("calendar")} alt="" draggable={false} />
                </span>
              ) : null}
            </div>
            {done && state.streak ? (
              <p className="ab-note" data-testid="gift-streak-paid">
                🔥 incl. the Day {state.streak.day} streak reward ·{" "}
                {formatUsdChange(state.streak.amount)}
              </p>
            ) : null}
            {!done && state.kind === "daily_gift" && state.streakDay ? (
              <p className="ab-note ab-chip" data-testid="gift-streak-offer">
                🔥 Gift streak · <b>Day {state.streakDay} of 7</b>
                {state.streakReward
                  ? ` · +${formatUsd(state.streakReward)} streak reward today`
                  : ""}
              </p>
            ) : null}
            {!done && state.phase === "failed" ? (
              <p className="ab-failed" data-testid="ad-bonus-failed">
                {state.failure === "notRewarded"
                  ? "🎬 The ad didn't finish · nothing added"
                  : state.failure === "capReached"
                    ? "That's all for today · back tomorrow"
                    : "Ad unavailable · nothing added"}
              </p>
            ) : null}
            <div className="ab-buttons">
              {done ? (
                <AbButton look="green" onClick={onClose}>
                  Continue
                </AbButton>
              ) : (
                <>
                  {floorOn ? (
                    <div data-testid="away-floor">
                      <AbButton
                        look="green"
                        icon="department-store"
                        disabled={busy}
                        onClick={armed(onCollectFloor!)}
                      >
                        {`Collect Second Floor · ${formatUsd(state.floorWaiting ?? 0)}`}
                      </AbButton>
                    </div>
                  ) : null}
                  {tablesOn ? (
                    <div data-testid="away-tables">
                      <AbButton
                        look="green"
                        icon="banknote"
                        disabled={busy}
                        onClick={armed(onCollectTables!)}
                      >
                        {`Collect from the tables · ${formatUsd(state.tableWaiting ?? 0)}`}
                      </AbButton>
                    </div>
                  ) : null}
                  {giftOn ? (
                    <AbButton look="green" art="coin" disabled={busy} onClick={armed(onTakeFree!)}>
                      {`Take ${formatUsd(state.free ?? 0)}`}
                    </AbButton>
                  ) : null}
                  {adOn ? (
                    <AbButton
                      look={freeRows ? "gold" : "green"}
                      adRep
                      disabled={busy}
                      onClick={armed(onWatch)}
                    >
                      {busy
                        ? "Waiting for the ad…"
                        : state.kind === "daily_gift"
                          ? `📺 Watch · take ${formatUsd((state.free ?? 0) + state.amount)}`
                          : `📺 Watch · +${formatUsd(state.amount)}`}
                    </AbButton>
                  ) : null}
                  <AbButton look="cream" disabled={!canClose} onClick={onClose}>
                    {busy
                      ? "Keep playing"
                      : state.kind === "daily_gift" || welcome
                        ? "Later"
                        : "No thanks"}
                  </AbButton>
                </>
              )}
            </div>
          </section>
        )}
      </FitInBox>
    </div>
  );
}
