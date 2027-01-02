import { useEffect, type ReactNode } from "react";
import { AudioManager } from "@/game/AudioManager";
import { cn } from "@/lib/utils";
import { fitCard } from "../common/useFitScale";
import { toonArt } from "./Toon";
import "./pauseCard.css";

/**
 * THE PAUSE CARD (developer 2027-01-01, their mock-up: "Design the pause card for the whole game, including for all minigames"): the ONE pause card of the whole game,
 * with its own dark, blurred veil: a gold-framed card, the red "Paused" plaque with the chef's hat, a copper pot on the left, an hourglass and cookery books on the right.
 * The pictures are `public/toon/pause-*.webp` (`scripts/make-pause-card-art.py`, cut out of the mock-up). A new game pauses with this and brings only its buttons.
 *
 * Mount it all the time and pass `open`: it loads its pictures while the game is played, so the card is never drawn half empty (developer 2026-12-29).
 */
const ART = ["plaque", "pot", "books", "frame", "leaf"] as const;
const art = (name: (typeof ART)[number]) => toonArt(`pause-${name}`);

export function PauseCard({
  open,
  testId,
  line = "the kitchen will wait",
  note,
  noteTestId,
  many,
  children,
}: {
  open: boolean;
  /** On the veil: the tests look for it, and it is there only while the game is paused. */
  testId?: string;
  /** What waits meanwhile. */
  line?: string;
  /** One small line of facts (the van's level). */
  note?: ReactNode;
  noteTestId?: string;
  /** More than three buttons: in a window on its side they stand two and two, so the card stays as low as the others. */
  many?: boolean;
  /** `PauseButton`s: Resume first; two short ones may share a `PauseRow`. */
  children: ReactNode;
}) {
  useEffect(() => {
    for (const name of ART) new Image().src = art(name);
  }, []);
  if (!open) return null;
  return (
    <div className="pz-veil" data-testid={testId} data-phase="paused">
      <section
        ref={fitCard}
        className="pz-card kc-fit kc-fit-split"
        role="group"
        aria-label="Paused"
        data-testid="pause-card"
      >
        <div className="pz-band" aria-hidden="true">
          <img src={art("pot")} alt="" className="pz-pot" draggable={false} />
          <img src={art("books")} alt="" className="pz-books" draggable={false} />
        </div>
        <img src={art("leaf")} alt="" className="pz-leaf" aria-hidden="true" draggable={false} />
        <img
          src={art("leaf")}
          alt=""
          className="pz-leaf pz-leaf-r"
          aria-hidden="true"
          draggable={false}
        />
        <span
          className="pz-frame"
          aria-hidden="true"
          style={{ borderImageSource: `url("${art("frame")}")` }}
        />
        <h2 className="pz-plaque">
          <img src={art("plaque")} alt="" aria-hidden="true" draggable={false} />
          <span>Paused</span>
        </h2>
        <p className="pz-line">
          <span>{line}</span>
        </p>
        {note ? (
          <p className="pz-note" data-testid={noteTestId}>
            {note}
          </p>
        ) : null}
        <div className={cn("pz-body", many && "pz-many")}>{children}</div>
      </section>
    </div>
  );
}

/** Two short buttons side by side. */
export function PauseRow({ children }: { children: ReactNode }) {
  return <div className="pz-row">{children}</div>;
}

const ICONS = {
  resume: (
    <path d="M6 3.6c0-1.3 1.4-2 2.500-1.400l12 8.300c1 .7 1 2.200 0 2.900l-12 8.300c-1.100.7-2.500 0-2.500-1.400z" />
  ),
  restart: (
    <>
      <path
        d="M4.300 13.300a7.900 7.900 0 0 0 14 3.700M19.700 10.700a7.900 7.900 0 0 0-14-3.700"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.200"
        strokeLinecap="round"
      />
      <path d="M22.600 5.200v7.400l-6.900-2.500zM1.400 18.800v-7.400l6.900 2.500z" />
    </>
  ),
  home: (
    <path d="M12.900 2.300a1.400 1.400 0 0 0-1.800 0L1.600 10.500c-.9.8-.4 2.200.8 2.200h1.500v7.500c0 .9.6 1.500 1.500 1.500h4v-5.300c0-.7.5-1.200 1.200-1.200h2.800c.7 0 1.200.5 1.200 1.200v5.300h4c.9 0 1.500-.6 1.500-1.500v-7.500h1.500c1.200 0 1.700-1.400.8-2.200l-2.500-2.200V4.700c0-.6-.4-1-1-1h-1.300c-.6 0-1 .4-1 1v1z" />
  ),
  skip: (
    <path d="M2.500 5.600c0-1.200 1.300-1.900 2.300-1.200l7.700 5.700V5.600c0-1.200 1.300-1.900 2.300-1.200l7.900 6c1.100.8 1.100 2.400 0 3.200l-7.900 6c-1 .7-2.300 0-2.300-1.200v-4.500l-7.700 5.700c-1 .7-2.300 0-2.300-1.200z" />
  ),
  help: (
    <path
      d="M7.200 8.300c0-2.800 2.200-4.700 4.900-4.700 2.800 0 4.900 1.800 4.900 4.300 0 3.600-4.700 3.700-4.700 7M12.300 20v.1"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.800"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  levels: (
    <>
      <rect x="2.500" y="2.500" width="8.400" height="8.400" rx="2.200" />
      <rect x="13.100" y="2.500" width="8.400" height="8.400" rx="2.200" />
      <rect x="2.500" y="13.100" width="8.400" height="8.400" rx="2.200" />
      <rect x="13.100" y="13.100" width="8.400" height="8.400" rx="2.200" />
    </>
  ),
} as const;

/** A button of the pause card: `resume` is the green one, every other choice is cream. It plays its own tap. */
export function PauseButton({
  icon,
  onClick,
  testId,
  children,
}: {
  icon: keyof typeof ICONS;
  onClick: () => void;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn("pz-btn press", icon === "resume" && "pz-go")}
      data-testid={testId}
      onClick={() => {
        AudioManager.playSfx("tap");
        onClick();
      }}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {ICONS[icon]}
      </svg>
      <span>{children}</span>
    </button>
  );
}
