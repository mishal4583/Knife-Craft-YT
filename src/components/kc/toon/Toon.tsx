import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./toon.css";

/**
 * THE TOON KIT (cartoon plan 2026-12-23, Phase 2; `docs/planning/CARTOON-FIX-AND-VISUAL-HOOKS-PLAN-2026-12-23.md`).
 *
 * One chunky, outlined, beige look for every card: a parchment card, a ribbon, a chip (picture + number), an outlined number, stars, a stamp, a tile (one big picture, one word,
 * a tick or a cross) and a meter. The rule behind them: one big picture, one big number, one big button, 2-4 words; anything longer goes behind an InfoTip.
 *
 * The colour language, learnt once: green = go, gold = reward / collect / ad, orange = spend / hire, red = blocked, blue = info. Never colour alone: a tick, a cross or a picture too.
 * Buttons are `KButton` (primitives.tsx); the card surface is the `toon-card` utility (styles.css).
 */

export type ToonTone = "green" | "gold" | "orange" | "red" | "blue" | "walnut";

/** A painted icon from public/icons (the same pictures EmojiIcon uses), by file name without the extension. */
export function toonIcon(name: string): string {
  return `${import.meta.env.BASE_URL}icons/${name}.webp`;
}

/** A picture cut from the Codex kit sheets (`scripts/make-toon-art.py` -> `public/toon/<name>.webp`). */
export function toonArt(name: string): string {
  return `${import.meta.env.BASE_URL}toon/${name}.webp`;
}

/** An empty state: a painted sticker (kit sheet E1) over one short line. */
export function ToonSticker({
  art,
  size = 84,
  className,
}: {
  art: "oops" | "empty-basket" | "empty-tray" | "come-back";
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={toonArt(art)}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      width={size}
      height={size}
      className={cn("mx-auto block select-none object-contain", className)}
      style={{ width: size, height: size }}
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
    />
  );
}

export type ToonGesture = "tap" | "swipe" | "hold" | "drag" | "stir" | "timer" | "honk" | "aim";

/** One painted gloved-hand gesture (kit sheet H1), decorative. */
export function ToonGestureIcon({
  g,
  size = 56,
  className,
}: {
  g: ToonGesture;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={toonArt(g)}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={size}
      height={size}
      className={cn("shrink-0 select-none object-contain", className)}
      style={{ width: size, height: size }}
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
    />
  );
}

/**
 * The how-to cards' first line: two or three painted hands, each with ONE word ("Tap", "Drag", "Hold"), so a player knows the moves before reading a sentence.
 * The sentences below stay as they were; this only adds the pictures (instructions are never a difficulty, CLAUDE.md section 10).
 */
export function GestureRow({
  steps,
  size = 56,
  className,
}: {
  steps: ReadonlyArray<{ g: ToonGesture; word: string }>;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("toon-gesture-row", className)}
      data-testid="gesture-row"
      style={{ ["--gr-size" as string]: `${size}px` }}
    >
      {steps.map((s) => (
        <span key={s.g + s.word} className="toon-gesture" data-gesture={s.g}>
          <ToonGestureIcon g={s.g} size={size} />
          <span>{s.word}</span>
        </span>
      ))}
    </div>
  );
}

/** `url(...)` for a CSS custom property: a variable's url() resolves against the STYLESHEET, not the page, so a relative base (`./`) needs the full address. */
export function toonCssUrl(name: string): string {
  return `url("${new URL(toonArt(name), document.baseURI).href}")`;
}

/** The painted headers and scenes (`public/toon/scenes/<name>-wide|tall.webp`). */
export type ToonSceneName = "trophy" | "recipe" | "pass" | "supply" | "closing" | "carpark";

/**
 * A painted header or scene behind a card's top (Achievements, Recipe Book, Pre-Service Check, Daily Maintenance, Closing Time). The centre 60 % of every picture is
 * quiet, so a title or a number can sit on it. A wide picture is used from 700 px of window width, the tall one below. If the picture fails to load the box
 * stays a plain parchment strip. Decorative: no alt text.
 */
export function ToonScene({
  name,
  className,
  children,
}: {
  name: ToonSceneName;
  className?: string;
  children?: ReactNode;
}) {
  const base = `${import.meta.env.BASE_URL}toon/scenes/${name}`;
  return (
    <div className={cn("toon-scene", className)} data-scene={name}>
      <picture>
        <source media="(min-width: 700px)" srcSet={`${base}-wide.webp`} />
        <img
          src={`${base}-tall.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="toon-scene-img"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      </picture>
      {children ? <div className="toon-scene-body">{children}</div> : null}
    </div>
  );
}

function Pic({ src, className }: { src: string; className?: string }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className={className}
    />
  );
}

/** The parchment card (`well` = a deeper inset area inside one). */
export function ToonCard({
  tone = "card",
  className,
  children,
  ...rest
}: { tone?: "card" | "well"; children?: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(tone === "well" ? "toon-well" : "toon-card rounded-[22px]", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

/** A title banner with folded tails. Text is short: 1-3 words. */
export function ToonRibbon({
  tone = "green",
  className,
  children,
}: {
  tone?: ToonTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("toon-ribbon", className)} data-tone={tone}>
      {children}
    </div>
  );
}

/** A picture and a number: the unit that replaces a sentence. `icon` is a painted icon name (public/icons) or your own node. */
export function ToonChip({
  icon,
  tone = "paper",
  className,
  children,
}: {
  icon?: string | ReactNode;
  tone?: "paper" | "dark";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span className={cn("toon-chip", className)} data-tone={tone}>
      {icon ? (
        <span className="toon-chip-icon">
          {typeof icon === "string" ? <Pic src={toonIcon(icon)} /> : icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}

/** Money, scores and counts: the big outlined number, optionally with the coin. */
export function ToonNum({
  size = "lg",
  tone = "gold",
  coin,
  className,
  children,
}: {
  size?: "md" | "lg" | "xl";
  tone?: "gold" | "green" | "cream" | "red";
  coin?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn("toon-num", className)} data-size={size} data-tone={tone}>
      {coin ? <Pic src={toonArt("coin")} className="toon-num-coin" /> : null}
      {children}
    </span>
  );
}

/** Rounded five-point stars (never four-pointed twinkles). They pop in one after the other unless motion is reduced. */
export function ToonStars({
  n,
  max = 3,
  size = 44,
  className,
}: {
  n: number;
  max?: number;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn("toon-stars", className)}
      role="img"
      aria-label={`${n} of ${max} stars`}
      style={{ ["--ts-size" as string]: `${size}px` }}
    >
      {Array.from({ length: max }).map((_, i) => (
        <img
          key={i}
          src={toonArt(i < n ? "star-gold" : "star-empty")}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="toon-star"
          data-on={i < n}
          style={{ ["--ts-i" as string]: i, marginBottom: i === 1 && max === 3 ? 6 : 0 }}
        />
      ))}
    </span>
  );
}

/** A round ink seal. The game draws the letter or number (a grade, a rank). `land` stamps it down with a thump. */
export function ToonStamp({
  tone = "gold",
  size = 84,
  land,
  className,
  children,
}: {
  tone?: "gold" | "green" | "orange" | "red";
  size?: number;
  land?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span
      className={cn("toon-stamp", className)}
      data-tone={tone}
      data-land={land ? "true" : undefined}
      style={{
        ["--st-size" as string]: `${size}px`,
        ["--st-img" as string]: toonCssUrl(`stamp-${tone}`),
      }}
    >
      {children}
    </span>
  );
}

const TOKEN: Record<"ok" | "bad" | "warn" | "locked", string> = {
  ok: "tick",
  bad: "cross",
  warn: "warning",
  locked: "lock",
};

/**
 * One big picture, one word and a status token (a tick, a cross, a bang, a lock). It is a button when `onClick` is given, else a plain tile.
 * The tick and the cross are the same size and shape on every tile, so a row of them reads at a glance.
 */
export function ToonTile({
  icon,
  label,
  status,
  onClick,
  className,
  "data-testid": testId,
}: {
  icon: string;
  label: string;
  status?: "ok" | "bad" | "warn" | "locked";
  onClick?: () => void;
  className?: string;
  "data-testid"?: string;
}) {
  const inner = (
    <>
      <Pic src={toonIcon(icon)} className="toon-tile-pic" />
      <span>{label}</span>
      {status ? (
        <span className="toon-tile-token" data-status={status} aria-hidden="true">
          <Pic src={toonArt(TOKEN[status])} />
        </span>
      ) : null}
    </>
  );
  const statusText =
    status === "ok"
      ? ", ready"
      : status === "bad"
        ? ", needs attention"
        : status === "warn"
          ? ", check"
          : status === "locked"
            ? ", locked"
            : "";
  return onClick ? (
    <button
      type="button"
      className={cn("toon-tile", className)}
      data-status={status}
      data-testid={testId}
      onClick={onClick}
      aria-label={label + statusText}
    >
      {inner}
    </button>
  ) : (
    <div
      className={cn("toon-tile", className)}
      data-status={status}
      data-testid={testId}
      role="group"
      aria-label={label + statusText}
    >
      {inner}
    </div>
  );
}

/** A bar that fills. From 80 % it glows (the goal gradient: the nearer the goal, the harder the pull). Only ever true progress. */
export function ToonMeter({
  value,
  tone = "green",
  label,
  className,
}: {
  /** 0 to 1 */
  value: number;
  tone?: "green" | "gold" | "orange" | "blue";
  /** a short text over the bar, e.g. "3 / 5" */
  label?: string;
  className?: string;
}) {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <div
      className={cn("toon-meter", className)}
      data-tone={tone}
      data-near={v >= 0.8 && v < 1 ? "true" : undefined}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
    >
      <div className="toon-meter-fill" style={{ width: `${v * 100}%` }} />
      {label ? <span className="toon-meter-label">{label}</span> : null}
    </div>
  );
}
