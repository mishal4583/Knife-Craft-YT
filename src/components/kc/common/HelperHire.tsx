import { useContext, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatUsd } from "@/game/money";
import type { CleanArea } from "@/game/restaurant/cleanliness";
import { cleanerOffer, cookJobOffer } from "@/game/restaurant/helperHire";
import { ToonDialog, ToonDlgButton, ToonPill } from "@/components/kc/toon/ToonDialog";
import { posterUrl } from "@/components/kc/poster/posterArt";
import { HelperContext, type Helpers } from "./helperContext";
import "./helperHire.css";

/**
 * THE HIRE BUTTONS IN THE GAMES AND THE CLEANING (developer 2026-12-27; rules `game/restaurant/helperHire.ts`). App gives the save and its one hire
 * function; a game only says where the button stands and what his job is there. Outside App (a preview) there is no button.
 */
export function HelperProvider({
  value,
  children,
}: {
  value: Helpers | null;
  children: ReactNode;
}) {
  return <HelperContext.Provider value={value}>{children}</HelperContext.Provider>;
}

/** "$40", not "$40.00": the button is small. */
const price = (amount: number) => formatUsd(amount).replace(/\.00$/, "");

function HelperButton({
  who,
  title,
  sub,
  onClick,
  testId,
  disabled,
  className,
}: {
  who: "prep-cook" | "floor-cleaner";
  title: string;
  sub: string;
  onClick: () => void;
  testId: string;
  disabled?: boolean;
  className?: string | undefined;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={cn("hh-btn press", "hh-orange", className)}
    >
      <img
        src={`${import.meta.env.BASE_URL}business/staff-portraits/${who}.webp`}
        alt=""
        draggable={false}
      />
      <span className="hh-words">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
    </button>
  );
}

/**
 * The Prep Cook in a mini-game (RULE CHANGE, developer 2026-12-27: $40 a job, hired again for the next one): one tap pays him and he does this job at once.
 * Shown only while there is something to do (`onDo`).
 */
export function CookHelp({
  onDo,
  testId = "hire-prep-cook",
  off = false,
  className,
}: {
  /** Does this game's job; the app takes the pay with it. Leave it out when nothing waits (an extra round). */
  onDo?: (() => void) | undefined;
  testId?: string;
  /** The first play is the player's own (business/requiredPlays.ts). */
  off?: boolean;
  className?: string;
}) {
  const h = useContext(HelperContext);
  const offer = h && !off && onDo ? cookJobOffer(h.save) : null;
  if (!offer) return null;
  return (
    <HelperButton
      who="prep-cook"
      testId={testId}
      title={`Hire a Prep Cook · ${price(offer.fee)}`}
      sub={offer.affordable ? "Does this job for you · no stars" : "Not enough money yet"}
      disabled={!offer.affordable}
      onClick={onDo!}
      className={className}
    />
  );
}

/** The Cleaner in a cleaning screen: hired for good (one fee), cleans at once, then after every service. `onHired` closes the game that has just been done. */
export function CleanerHelp({
  area,
  onHired,
  className,
}: {
  area: CleanArea;
  onHired: () => void;
  className?: string;
}) {
  const h = useContext(HelperContext);
  const offer = h ? cleanerOffer(h.save, area) : null;
  if (!h || !offer) return null;
  return (
    <HelperButton
      who="floor-cleaner"
      testId="hire-cleaner"
      title={`Hire a Cleaner · ${price(offer.fee)}`}
      sub={offer.affordable ? "Cleans every day · paid daily" : "Not enough money yet"}
      disabled={!offer.affordable}
      onClick={() => {
        if (h.hire("cleaner")) onHired();
      }}
      className={className}
    />
  );
}

/**
 * The card a game without a start screen opens on once the Prep Cook can be hired (Unload the Van, Dessert Run): Start, or let the Prep Cook do it. The
 * clock waits behind it.
 */
export function HelperReadyCard({
  title,
  emblem,
  line,
  onStart,
  onLeave,
  children,
}: {
  title: string;
  emblem: string;
  line: string;
  onStart: () => void;
  onLeave: () => void;
  /** The `CookHelp` of the game. */
  children: ReactNode;
}) {
  return (
    <div className="hh-veil" data-testid="helper-ready">
      <ToonDialog
        inline
        title={title}
        emblem={<img className="td-emblem-img" src={posterUrl(emblem)} alt="" draggable={false} />}
        maxWidth={330}
        onClose={onLeave}
        className="hh-ready"
      >
        <ToonPill>{line}</ToonPill>
        <div className="td-buttons">
          <ToonDlgButton look="green" play onClick={onStart} testId="helper-start">
            Start
          </ToonDlgButton>
          {children}
        </div>
      </ToonDialog>
    </div>
  );
}
