import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./settingsPage.css";
import badgeChef from "./art/badge-chef.webp";
import badgeGamepad from "./art/badge-gamepad.webp";
import badgeNote from "./art/badge-note.webp";
import decoChef from "./art/deco-chef-sparkle.webp";
import decoWave from "./art/deco-wave.webp";
import iconCalm from "./art/icon-calm.webp";
import iconMotion from "./art/icon-motion.webp";
import iconMusic from "./art/icon-music.webp";
import iconScale from "./art/icon-scale.webp";
import iconSound from "./art/icon-sound.webp";
import iconStore from "./art/icon-store.webp";
import iconVibration from "./art/icon-vibration.webp";
import iconVolume from "./art/icon-volume.webp";

/**
 * THE SETTINGS PAGE'S PARTS (developer 2026-12-20, the Settings mock-up): a ribbon title, two cream cards with a green ribbon, rows with a round icon,
 * a label and a one-line note, a green switch, and the restaurant-name picker. Presentation only: Journal.tsx's `Settings` owns every label, test id and callback.
 * The pictures are Codex's (developer 2026-12-21, ordered in docs/planning/SETTINGS-PAGE-CODEX-PROMPT-2026-12-20.md; built by scripts/make-settings-art.py into ./art): the backdrop,
 * ribbons, card, pills, switch, slider and back button are CSS backgrounds in settingsPage.css; the icons and badges are the <img>s here.
 */

/** The painted row icons. `music` has no picture yet and falls back to the line icon given by the row. */
const ROW_ART = {
  sound: iconSound,
  music: iconMusic,
  volume: iconVolume,
  vibration: iconVibration,
  calm: iconCalm,
  motion: iconMotion,
} as const;
export type RowArt = keyof typeof ROW_ART;

/** The ribbon's lead: a green medallion for the two green cards, a cream disc with a brown icon for the two brown ones. */
const CARD_LEAD = {
  sound: { src: badgeNote, medallion: true },
  gameplay: { src: badgeGamepad, medallion: true },
  name: { src: iconStore, medallion: false },
  weights: { src: iconScale, medallion: false },
} as const;
export type CardLead = keyof typeof CARD_LEAD;

/** The faint ornament at a card's top right. */
export function SettingsOrnament({ kind }: { kind: "wave" | "chef" }) {
  return (
    <img
      className="stg-ornament"
      src={kind === "wave" ? decoWave : decoChef}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}

export function SettingsPage({ wide, children }: { wide: boolean; children: ReactNode }) {
  return <div className={cn("stg-page", wide && "stg-wide")}>{children}</div>;
}

/** The brown ribbon with the page's name, and the line under it. */
export function SettingsHead({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  return (
    <header className="stg-head">
      <button type="button" className="stg-back press" aria-label="Back" onClick={onBack} />
      <div className="stg-head-text">
        <h1 className="stg-ribbon stg-ribbon-title">
          <img className="stg-badge" src={badgeChef} alt="" aria-hidden="true" draggable={false} />
          {title}
        </h1>
        <p className="stg-sub">{subtitle}</p>
      </div>
    </header>
  );
}

/** A cream card with its green (or brown) ribbon hanging over the top-left corner. */
export function SettingsCard({
  title,
  lead,
  tone = "green",
  right,
  className,
  testId,
  children,
}: {
  title: string;
  lead: CardLead;
  tone?: "green" | "brown";
  right?: ReactNode;
  className?: string;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("stg-card", className)} data-testid={testId}>
      <h2
        className={cn(
          "stg-ribbon",
          "stg-card-ribbon",
          tone === "green" ? "stg-ribbon-green" : "stg-ribbon-brown",
        )}
      >
        <span
          className={cn("stg-lead", CARD_LEAD[lead].medallion ? "stg-lead-medal" : "stg-lead-disc")}
          aria-hidden="true"
        >
          <img src={CARD_LEAD[lead].src} alt="" draggable={false} />
        </span>
        <span>{title}</span>
      </h2>
      {right ? <div className="stg-card-right">{right}</div> : null}
      <div className="stg-card-body">{children}</div>
    </section>
  );
}

/** The round disc with a row's icon on it (also used by the music-volume row in Journal.tsx). */
export function SettingsChip({ art }: { art: RowArt }) {
  return (
    <span className="stg-chip" aria-hidden="true">
      <img src={ROW_ART[art]} alt="" draggable={false} />
    </span>
  );
}

/** One row: a round icon, the label with its note, and the control on the right. */
export function SettingsRow({
  art,
  label,
  note,
  children,
  as = "div",
  onClick,
  pressed,
  testId,
}: {
  art: RowArt;
  label: string;
  note?: string;
  children?: ReactNode;
  as?: "div" | "button";
  onClick?: () => void;
  pressed?: boolean;
  testId?: string;
}) {
  const inner = (
    <>
      <SettingsChip art={art} />
      <span className="stg-row-text">
        <span className="stg-row-label">{label}</span>
        {note ? <span className="stg-row-note">{note}</span> : null}
      </span>
      {children}
    </>
  );
  if (as === "button")
    return (
      <button
        type="button"
        className="stg-row stg-row-button press"
        onClick={onClick}
        aria-pressed={pressed}
        data-testid={testId}
      >
        {inner}
      </button>
    );
  return (
    <div className="stg-row" data-testid={testId}>
      {inner}
    </div>
  );
}

/** The green pill that slides; decoration only, the row's button carries the state. */
export function SettingsSwitch({ on }: { on: boolean }) {
  return (
    <span className={cn("stg-switch", on && "stg-switch-on")} aria-hidden="true">
      <span className="stg-knob" />
    </span>
  );
}
