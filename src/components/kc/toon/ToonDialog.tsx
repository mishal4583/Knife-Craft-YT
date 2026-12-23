import type { ReactNode, Ref } from "react";
import { AudioManager } from "@/game/AudioManager";
import { cn } from "@/lib/utils";
import { posterUrl } from "../poster/posterArt";
import { GestureRow, toonArt, type ToonGesture } from "./Toon";
import "./toonDialog.css";

/**
 * THE TOON DIALOG (developer 2026-12-23: "make these cards and all more cartoonish ... use proper assets for decorations", reference mock-ups
 * `Daily Gift` and `Delivery Inspection`): one shell for every card that sits over a game or a screen: a gold-framed parchment card, a picture
 * standing on a green leaf ribbon, laurel sprigs, a round red close button, pills, picture rows and chunky buttons. Every class is `td-` so no
 * other screen is styled (css-scope-qa). The words, numbers and rules of a card stay its own; this is only the look.
 */
export function ToonDialog({
  title,
  emblem,
  onClose,
  children,
  className,
  testId,
  maxWidth = 330,
  closeLabel = "Close",
  closeTestId,
  inline,
  ref,
}: {
  title: string;
  /** The picture on the ribbon: a kit piece name (`public/toon/<name>.webp`) or any node. */
  emblem?: string | ReactNode;
  /** When given, the round red X shows and closes the card. */
  onClose?: () => void;
  children: ReactNode;
  className?: string;
  testId?: string;
  maxWidth?: number;
  closeLabel?: string;
  closeTestId?: string;
  /** The picture stands inside the card's top instead of over its edge: for a card the game scales or scrolls to fit (`kc-fit`), which would cut an overhang. */
  inline?: boolean;
  /** For `fitCard` (common/useFitScale.ts). */
  ref?: Ref<HTMLElement> | undefined;
}) {
  return (
    <section
      ref={ref}
      className={cn("td-card", emblem ? "td-has-emblem" : null, inline && "td-inline", className)}
      style={{ maxWidth }}
      data-testid={testId}
      role="group"
      aria-label={title}
    >
      {emblem ? (
        <span className="td-emblem" aria-hidden="true">
          <img src={posterUrl("rays")} alt="" className="td-glow" draggable={false} />
          {typeof emblem === "string" ? (
            <img className="td-emblem-img" src={toonArt(emblem)} alt="" draggable={false} />
          ) : (
            emblem
          )}
        </span>
      ) : null}
      <h2 className="td-ribbon">
        <span className="td-leaf td-leaf-l" aria-hidden="true" />
        <span className="td-ribbon-text">{title}</span>
        <span className="td-leaf td-leaf-r" aria-hidden="true" />
      </h2>
      {onClose ? (
        <button
          type="button"
          className="td-x"
          aria-label={closeLabel}
          data-testid={closeTestId}
          onClick={onClose}
        >
          <img src={posterUrl("close")} alt="" draggable={false} />
        </button>
      ) : null}
      <div className="td-body">{children}</div>
    </section>
  );
}

/** The cream pill: a line of facts between two laurel sprigs. `big` is the amount style (outlined, large). */
export function ToonPill({
  children,
  icon,
  big,
  className,
}: {
  children: ReactNode;
  /** A kit piece name shown before the words (the coin for money). */
  icon?: string;
  big?: boolean;
  className?: string;
}) {
  return (
    <p className={cn("td-pill", big && "td-pill-big", className)}>
      <span className="td-laurel td-laurel-l" aria-hidden="true" />
      {icon ? <img src={toonArt(icon)} alt="" aria-hidden="true" draggable={false} /> : null}
      <span className="td-pill-text">{children}</span>
      <span className="td-laurel td-laurel-r" aria-hidden="true" />
    </p>
  );
}

/** A row on a card: a picture tile and one short line (the "how to" lines). */
export function ToonDlgRow({ pic, children }: { pic: ReactNode; children: ReactNode }) {
  return (
    <li className="td-row">
      <span className="td-row-pic">{pic}</span>
      <span className="td-row-text">{children}</span>
    </li>
  );
}

/** A picture from the kit as a row picture. */
export function ToonDlgPic({ art }: { art: string }) {
  return <img src={toonArt(art)} alt="" aria-hidden="true" draggable={false} />;
}

/** The card's chunky button. green = go, gold = reward, orange = spend, cream = the quiet choice. */
export function ToonDlgButton({
  look = "green",
  icon,
  play,
  onClick,
  testId,
  disabled,
  children,
}: {
  look?: "green" | "gold" | "orange" | "cream";
  icon?: string;
  /** A play triangle after the words (Start). */
  play?: boolean;
  onClick: () => void;
  testId?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn("td-btn press", `td-btn-${look}`)}
      data-testid={testId}
      disabled={disabled}
      onClick={() => {
        AudioManager.playSfx("tap");
        onClick();
      }}
    >
      {icon ? <img src={toonArt(icon)} alt="" aria-hidden="true" draggable={false} /> : null}
      <span>{children}</span>
      {play ? <span className="td-play" aria-hidden="true" /> : null}
    </button>
  );
}

/**
 * The "how to play" card of a mini-game: a picture on the ribbon, the hand pictures (GestureRow), one picture row per rule, a small note and one
 * green button. The sentences are the game's own (instructions are never a difficulty, CLAUDE.md section 10).
 */
export function ToonGuide({
  title,
  emblem,
  gestures,
  rows,
  note,
  okLabel = "Got it",
  okTestId,
  onOk,
  maxWidth = 340,
  fitRef,
}: {
  title: string;
  emblem: string;
  gestures?: ReadonlyArray<{ g: ToonGesture; word: string }>;
  rows: ReadonlyArray<{ pic: ReactNode; text: ReactNode }>;
  note?: ReactNode;
  okLabel?: string;
  okTestId: string;
  onOk: () => void;
  maxWidth?: number;
  fitRef?: Ref<HTMLElement>;
}) {
  return (
    <ToonDialog
      ref={fitRef}
      inline
      title={title}
      emblem={emblem}
      maxWidth={maxWidth}
      className="kc-fit m-auto land:!max-w-[640px]"
    >
      {gestures ? <GestureRow steps={gestures} /> : null}
      <ul className="td-rows land:grid-cols-2">
        {rows.map((r, i) => (
          <ToonDlgRow key={i} pic={r.pic}>
            {r.text}
          </ToonDlgRow>
        ))}
      </ul>
      {note ? <p className="td-note">{note}</p> : null}
      <div className="td-buttons">
        <ToonDlgButton look="green" onClick={onOk} testId={okTestId}>
          {okLabel}
        </ToonDlgButton>
      </div>
    </ToonDialog>
  );
}

/** The pause card: a timer on the ribbon, the game's own buttons below (first green, the rest cream). */
export function ToonPause({
  fitRef,
  children,
}: {
  fitRef?: Ref<HTMLElement>;
  children: ReactNode;
}) {
  return (
    <ToonDialog
      ref={fitRef}
      inline
      title="Paused"
      emblem="timer"
      maxWidth={300}
      className="kc-fit m-auto"
    >
      <div className="td-buttons">{children}</div>
    </ToonDialog>
  );
}
