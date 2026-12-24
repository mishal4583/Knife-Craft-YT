import { useState, useId, type ReactNode } from "react";
import { requestGameLeaveBreak } from "@/game/ads/adBreaks";
import { cn } from "@/lib/utils";
import { useLandscape } from "@/components/kc/game/layoutMode";
import { posterUrl } from "@/components/kc/poster/posterArt";
import { PaigeCutout } from "../assistant/PaigeArt";
import type { PaigePose } from "@/game/restaurant/assistant";
import { FitInBox } from "./FitInBox";
import "./resultCard.css";

/**
 * THE RESULT CARD (developer 2026-12-19, from their mock-up of Unload the Van's "All dispatched!": "design the level completion card of all the mini game and festivals look like this"):
 * ONE card for the end of every mini-game round and festival stage. A gold-framed cream card; the game's own painted medallion on its top edge; a picture (the game's win picture, or
 * Paige cheering over a sunburst); a green ribbon with the title (red when the round was lost); the level line in a pill; three painted stars; the numbers in one rounded bar; a short
 * note; a green main button; cream buttons below. Every game gives its own words, numbers and buttons (and keeps its own test ids); this only dresses them the same way.
 *
 * It sits in a veil that fills the game's stage and is always fitted whole into the room (FitInBox: never scrolls, never cut off). A wide window lays the picture beside the rest.
 * No emoji pictures and no sparkle stars: the stars, the icons and the ribbon are drawn here. Presentation only: it moves no money and saves nothing.
 */

export type ResultIcon =
  | "clock"
  | "moves"
  | "play"
  | "retry"
  | "list"
  | "exit"
  | "info"
  | "people"
  | "bolt"
  | "combo"
  | "plate"
  | "coin"
  | "target"
  | "check";

const PATHS: Record<ResultIcon, ReactNode> = {
  clock: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 8.5V13l3 2M9.5 2.5h5M12 2.5v3" />
    </>
  ),
  moves: (
    <>
      <path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" />
    </>
  ),
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />,
  retry: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5" />
      <path d="M19.5 3.5v4.5H15" />
    </>
  ),
  list: <path d="M8 6.5h12M8 12h12M8 17.5h12M3.8 6.5h.4M3.8 12h.4M3.8 17.5h.4" />,
  exit: (
    <>
      <path d="M10 4H5.5v16H10M9 12h11M16.5 8.5 20 12l-3.5 3.5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.2" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19c0-3.4 2.7-5.5 6-5.5s6 2.1 6 5.5M16 6a3 3 0 0 1 0 5.6M17.5 14c2.2.5 3.5 2.3 3.5 5" />
    </>
  ),
  bolt: <path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z" fill="currentColor" stroke="none" />,
  combo: (
    <>
      <path d="M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .2 1.5 1 2.2 2 2.4C11 9 11 5.5 12 3z" />
    </>
  ),
  plate: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.8" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v10M14.8 9.4c-.6-.9-1.6-1.2-2.8-1.2-1.5 0-2.6.7-2.6 1.9 0 2.6 5.6 1.3 5.6 3.9 0 1.2-1.2 2-2.9 2-1.2 0-2.3-.4-2.9-1.3" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
};

export function ResultIconSvg({ name, className }: { name: ResultIcon; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("rc-icon", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  );
}

/** One painted star (a rounded five-pointed one, drawn): gold when earned, a dull cream hollow when not. */
function Star({ on, big, n }: { on: boolean; big?: boolean; n: number }) {
  // its own gradient id: two cards, or a hidden first star, never leave another star without a fill
  const gid = `rc-g-${useId().replace(/\W/g, "")}`;
  return (
    <svg
      viewBox="0 0 48 46"
      aria-hidden="true"
      className={cn("rc-star", big && "rc-star-big", on ? "rc-star-on" : "rc-star-off")}
      style={{ animationDelay: `${0.18 + n * 0.14}s` }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={on ? "#fff08a" : "#efe3c4"} />
          <stop offset="1" stopColor={on ? "#f2a81d" : "#d3c19a"} />
        </linearGradient>
      </defs>
      <polygon
        points="24,3.5 30,16.5 44.5,18 33.5,27.8 36.8,42 24,34.6 11.2,42 14.5,27.8 3.5,18 18,16.5"
        fill={`url(#${gid})`}
        stroke={on ? "#b8741a" : "#bda97e"}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {on ? (
        <path
          d="M24 9.5 27.6 17.4l7.6 1"
          fill="none"
          stroke="#fffbe0"
          strokeOpacity=".75"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}

export type ResultAction = {
  label: string;
  onClick: () => void;
  testId?: string;
  icon?: ResultIcon;
  hidden?: boolean;
  disabled?: boolean;
  /** The tap LEAVES this result for another screen (never a retry, never "Next ..."): after a win it may run the game's one ad break (`ads/adBreaks.ts`). */
  leaves?: boolean;
};

export type ResultStat = {
  icon?: ResultIcon;
  text: ReactNode;
  /** A small caption (the number stands above it on screen; in the page it comes first, so it reads "Served 5/5"). */
  label?: string;
  testId?: string;
};

export type ResultHero =
  | { kind: "picture"; src: string; testId?: string | undefined }
  | { kind: "paige"; pose: PaigePose }
  | { kind: "none" };

function Btn({
  action,
  kind,
  onLeave,
}: {
  action: ResultAction;
  kind: "primary" | "secondary";
  onLeave?: (() => void) | undefined;
}) {
  if (action.hidden) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (action.leaves) onLeave?.();
        action.onClick();
      }}
      disabled={action.disabled}
      data-testid={action.testId}
      className={cn("rc-btn press", kind === "primary" ? "rc-btn-primary" : "rc-btn-secondary")}
    >
      {kind === "secondary" && action.icon ? <ResultIconSvg name={action.icon} /> : null}
      <span>{action.label}</span>
      {kind === "primary" && action.icon ? <ResultIconSvg name={action.icon} /> : null}
    </button>
  );
}

/** The card opens over the board the player is still tapping: a press this soon after it appears was meant for the game, not for a button. */
const TAP_GUARD_MS = 500;

export function ResultCard({
  testId,
  data,
  tone = "win",
  emblem,
  hero,
  title,
  sub,
  stars,
  stats,
  reward,
  rewardTestId,
  statsTestId,
  notes,
  extra,
  primary,
  actions,
  row,
  adGame,
}: {
  testId: string;
  /** Extra data-* attributes (the game's own: phase, stars, ...). */
  data?: Record<string, string | number | boolean | undefined> | undefined;
  tone?: "win" | "fail" | undefined;
  /** The medallion's file name in public/poster (`mg-kitchen-dispatch`, `fest-burger`). */
  emblem?: string | undefined;
  hero?: ResultHero | undefined;
  title: string;
  /** The level line under the ribbon. */
  sub?: ReactNode | undefined;
  /** 0-3, or null/undefined for no stars (a lost round, a game with none). */
  stars?: number | null | undefined;
  stats?: readonly ResultStat[] | undefined;
  /** A line in gold under the stars (a prize, Hype). */
  reward?: ReactNode | undefined;
  /** The reward line's test id (the card's own `<testId>-reward` when absent). */
  rewardTestId?: string | undefined;
  /** The number bar's test id (the card's own `<testId>-stats` when absent). */
  statsTestId?: string | undefined;
  /** Notes (an ⓘ line, a first-win line...). Each is a node with its own test id if it needs one. */
  notes?: readonly ReactNode[] | undefined;
  /** Anything else between the notes and the buttons (a rewarded-ad button). */
  extra?: ReactNode | undefined;
  primary?: ResultAction | undefined;
  /** Full-width cream buttons under the main one. */
  actions?: readonly ResultAction[] | undefined;
  /** Two small cream buttons side by side at the foot. */
  row?: readonly ResultAction[] | undefined;
  /** Names the game when its `leaves` buttons may run an ad break after a WIN (ads/adBreaks.ts). Absent: this card never asks for one (a routine game, a required first play). */
  adGame?: string | undefined;
}) {
  const wide = useLandscape();
  const [openedAt] = useState(() => performance.now());
  const onLeave = adGame && tone === "win" ? () => requestGameLeaveBreak(adGame) : undefined;
  const attrs: Record<string, string | number | boolean | undefined> = {};
  for (const [k, v] of Object.entries(data ?? {})) attrs[`data-${k}`] = v;
  const picture =
    hero && hero.kind === "picture" ? (
      <img
        src={hero.src}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="rc-hero-img"
        data-testid={hero.testId}
      />
    ) : hero && hero.kind === "paige" ? (
      <PaigeCutout pose={hero.pose} className="rc-hero-paige" />
    ) : null;

  return (
    <div
      className="rc-veil"
      data-testid={testId}
      data-tone={tone}
      {...attrs}
      onClickCapture={(e) => {
        if (performance.now() - openedAt < TAP_GUARD_MS) e.stopPropagation();
      }}
    >
      <FitInBox maxWidth={wide ? 760 : 380} testId={`${testId}-fit`} className="rc-fit">
        {(compact) => (
          <section
            className={cn("rc-card", wide && "rc-card-wide", compact && "rc-compact")}
            data-tone={tone}
            aria-label={title}
          >
            {emblem ? (
              <span className="rc-emblem" aria-hidden="true">
                <img src={posterUrl(emblem)} alt="" draggable={false} />
              </span>
            ) : null}
            {picture && !compact ? (
              <div className="rc-hero" data-kind={hero?.kind}>
                <img
                  src={posterUrl("rays")}
                  alt=""
                  aria-hidden="true"
                  className="rc-rays"
                  draggable={false}
                />
                {picture}
              </div>
            ) : null}
            <div className="rc-left">
              <h2 className="rc-ribbon" data-testid={`${testId}-title`}>
                <span className="rc-leaf rc-leaf-l" aria-hidden="true" />
                <span className="rc-ribbon-text">{title}</span>
                <span className="rc-leaf rc-leaf-r" aria-hidden="true" />
              </h2>
              {sub ? (
                <p className="rc-pill" data-testid={`${testId}-sub`}>
                  {sub}
                </p>
              ) : null}
              {typeof stars === "number" ? (
                <p
                  className="rc-stars"
                  role="img"
                  aria-label={`${stars} of 3 stars`}
                  data-testid={`${testId}-stars`}
                  data-stars={stars}
                >
                  <Star on={stars >= 1} n={0} />
                  <Star on={stars >= 2} big n={1} />
                  <Star on={stars >= 3} n={2} />
                </p>
              ) : null}
            </div>
            <div className="rc-right">
              {reward ? (
                <p className="rc-reward" data-testid={rewardTestId ?? `${testId}-reward`}>
                  {reward}
                </p>
              ) : null}
              {stats && stats.length ? (
                <div className="rc-stats" data-testid={statsTestId ?? `${testId}-stats`}>
                  {stats.map((s, i) => (
                    <span key={i} className="rc-stat" data-testid={s.testId}>
                      {s.icon ? <ResultIconSvg name={s.icon} /> : null}
                      {s.label ? (
                        <span className="rc-stat-col">
                          <small>{s.label}</small>
                          <b>{s.text}</b>
                        </span>
                      ) : (
                        <span>{s.text}</span>
                      )}
                    </span>
                  ))}
                </div>
              ) : null}
              {notes && notes.length ? (
                <div className="rc-notes">
                  {notes.map((n, i) => (
                    <div key={i} className="rc-note">
                      <ResultIconSvg name="info" />
                      <div>{n}</div>
                    </div>
                  ))}
                </div>
              ) : null}
              {extra}
              <div className="rc-buttons">
                {primary ? <Btn action={primary} kind="primary" onLeave={onLeave} /> : null}
                {actions?.map((a, i) => (
                  <Btn key={i} action={a} kind="secondary" onLeave={onLeave} />
                ))}
                {row && row.some((a) => !a.hidden) ? (
                  <div className="rc-row">
                    {row.map((a, i) => (
                      <Btn key={i} action={a} kind="secondary" onLeave={onLeave} />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        )}
      </FitInBox>
    </div>
  );
}
