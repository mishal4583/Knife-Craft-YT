import type { ReactNode } from "react";
import type { FlowStep, FlowStepId } from "@/game/business/deliveryFlow";
import { cn } from "@/lib/utils";
import { mgUrl } from "../minigamesArt";
import { toonArt } from "../toon/Toon";
import "../toon/cardDress.css";
import "./routineCard.css";

/**
 * The look of "Before you open" (developer 2026-12-26, their mock-up "design these cards exactly like this and when there are multiple minigames, make space for it"): a gold-rimmed
 * cream card, a green ribbon with a clipboard and gold laurels, one row a game with its number and its own picture. The Kitchen's card and the Inventory's are both this.
 * Pictures: `public/toon/gate-*.webp` (`scripts/make-gate-card-art.py`) and the Mini-games screen's own game pictures. Looks only.
 */
const STEP_ART: Readonly<Record<FlowStepId, string>> = {
  inspect: "icon-inspection",
  unpack: "icon-fridge-sort",
  shelves: "icon-stockroom",
  "fridge-check": "icon-fridge-check",
  "fridge-trial": "icon-fridge-check",
  sauce: "icon-sauce",
  carpark: "icon-car-park",
  festival: "festival-trophy",
  van: "icon-kitchen-dispatch",
  dessert: "icon-dessert-run",
};

export function StepPic({ id, className }: { id: FlowStepId; className?: string }) {
  return (
    <img
      src={mgUrl(STEP_ART[id])}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-step-pic={id}
      className={className}
    />
  );
}

/** A thin gold scroll for a corner of the card. */
function Scroll({ at }: { at: "tl" | "tr" | "bl" | "br" }) {
  return (
    <svg className="rt-scroll" data-at={at} viewBox="0 0 60 60" fill="none" aria-hidden="true">
      <path
        d="M5 56c2-15 5-24 12-27 6-2 8 5 14 3 7-3 3-11 2-17M32 32c2-8-2-13 6-18 5-3 11-2 19-7"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RoutineCard({
  sheet,
  onClose,
  children,
}: {
  /** Over the Kitchen (with a close button); otherwise a card on a page. */
  sheet?: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  const pic = (name: string, className: string) => (
    <img
      src={toonArt(`gate-${name}`)}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={className}
    />
  );
  return (
    <div className={cn("cd-frame rt-card", sheet && "rt-card--sheet")}>
      <div className="rt-head">
        {pic("clipboard", "rt-clip")}
        {pic("laurel", "rt-laurel")}
        {pic("laurel", "rt-laurel rt-flip")}
        {pic("ribbon", "rt-ribbon")}
        <h2 className="rt-title">Before You Open</h2>
      </div>
      {(["tl", "tr", "bl", "br"] as const).map((at) => (
        <Scroll key={at} at={at} />
      ))}
      {onClose ? (
        <button
          type="button"
          className="rt-close press"
          aria-label="Close"
          data-testid="gate-x"
          onClick={onClose}
        >
          {pic("close", "")}
        </button>
      ) : null}
      {children}
    </div>
  );
}

/** What the card is about: the delivery's crate or the next game's picture, one line and a smaller one. */
export function RoutineHero({
  pic,
  title,
  sub,
  subTestId,
  tip,
}: {
  pic: FlowStepId | "crate";
  title: string;
  sub: string;
  subTestId?: string | undefined;
  tip: ReactNode;
}) {
  return (
    <div className="rt-hero">
      <span className="rt-hero-pic">
        {pic === "crate" ? (
          <img src={toonArt("gate-crate")} alt="" aria-hidden="true" draggable={false} />
        ) : (
          <StepPic id={pic} />
        )}
        <svg className="rt-hero-shine" viewBox="0 0 80 90" aria-hidden="true">
          <g strokeLinecap="round" fill="none">
            <path d="M62 10 74 42M22 38 50 62M10 82 44 82" stroke="#a5620f" strokeWidth="14" />
            <path d="M62 10 74 42M22 38 50 62M10 82 44 82" stroke="#f9b92c" strokeWidth="9" />
          </g>
        </svg>
      </span>
      <div className="rt-hero-words">
        <p className="rt-hero-title" data-testid="gate-title">
          {title}
        </p>
        <p className="rt-hero-sub" data-testid={subTestId}>
          {sub}
        </p>
      </div>
      <span className="rt-hero-tip">{tip}</span>
    </div>
  );
}

export function StepRow({
  step,
  active,
  onGo,
}: {
  step: FlowStep;
  active: boolean;
  onGo: (to: string) => void;
}) {
  const locked = !!step.lockedBy;
  return (
    <button
      type="button"
      disabled={locked}
      data-testid={`flow-step-${step.id}`}
      data-state={locked ? "locked" : active ? "next" : "waiting"}
      onClick={() => onGo(step.to)}
      className="press rt-row"
    >
      <span aria-hidden className="rt-n">
        {step.n}
      </span>
      <StepPic id={step.id} className="rt-pic" />
      <span className="rt-words">
        <span className="rt-name">{step.label}</span>
        <span className="rt-detail">
          {locked
            ? step.lockedBy
            : step.required
              ? `⭐ Must play · ${step.detail}`
              : step.detail.charAt(0).toUpperCase() + step.detail.slice(1)}
        </span>
      </span>
      {locked ? (
        <img src={toonArt("lock")} alt="Locked" draggable={false} className="rt-lock" />
      ) : (
        <svg className="rt-go" viewBox="0 0 12 20" fill="none" aria-hidden="true">
          <path
            d="M2.5 2.5 9.5 10l-7 7.5"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}

/** The games in order. `data-count` is what the stylesheet lays them out by. */
export function StepList({
  steps,
  nextId,
  onGo,
}: {
  steps: readonly FlowStep[];
  nextId: string | undefined;
  onGo: (to: string) => void;
}) {
  return (
    <div className="rt-list" data-count={steps.length}>
      {steps.map((s) => (
        <StepRow key={s.id} step={s} active={s.id === nextId} onGo={onGo} />
      ))}
    </div>
  );
}
