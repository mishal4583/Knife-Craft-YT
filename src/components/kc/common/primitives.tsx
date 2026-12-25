import { AudioManager } from "@/game/AudioManager";
import { formatUsd } from "@/game/money";
import { useRef, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useFitScale } from "./useFitScale";
import { cn } from "@/lib/utils";
import { CashStackIcon } from "./CashStackIcon";

/* ── Buttons ─────────────────────────────────────────────── */

type BtnProps = {
  children: ReactNode;
  onClick?: () => void;
  variant?:
    | "wood"
    | "cream"
    | "sage"
    | "green"
    | "ghost"
    | "copper"
    | "gold"
    | "orange"
    | "red"
    | "blue"
    | "walnut";
  size?: "sm" | "md" | "lg";
  full?: boolean;
  disabled?: boolean;
  className?: string;
  "data-testid"?: string;
  /** The button still acts, but what it stands for is not available yet (the Pre-Service Check's START while something blocks it). */
  "aria-disabled"?: boolean;
  /** A rewarded-ad button: while an ad still counts today it also says the Reputation it gives (styles.css `[data-ad-rep]`). */
  adRep?: boolean;
};

export function KButton({
  children,
  onClick,
  variant = "wood",
  size = "md",
  full,
  disabled,
  className,
  "data-testid": testId,
  "aria-disabled": ariaDisabled,
  adRep,
}: BtnProps) {
  // THE TOON BUTTON (cartoon plan 2026-12-23): one chunky face per ROLE. green = go, gold = reward / collect / ad, orange = spend / hire, red = blocked, blue = info,
  // cream = the quiet second choice, walnut = dark brown. The old names stay as aliases so no caller changes: sage -> green, copper -> gold, ghost -> cream.
  const base =
    "toon-btn relative inline-flex items-center justify-center gap-2 rounded-2xl font-display select-none";
  const sizes = {
    sm: "h-10 px-4 text-[14px]",
    md: "h-12 px-6 text-[16.5px]",
    lg: "h-14 px-7 text-[19px]",
  }[size];
  const FACES = {
    green: "",
    gold: "[--tb-top:#ffe17a] [--tb-bot:#f4b02a] [--tb-slab:#b9740f] [--tb-ink:#4a2610]",
    orange: "[--tb-top:#ffc47c] [--tb-bot:#f48f33] [--tb-slab:#b5550f] [--tb-ink:#4a2610]",
    red: "[--tb-top:#d94a32] [--tb-bot:#b02a17] [--tb-slab:#8a2010] [--tb-ink:#fffaf0] [--tb-stroke:#5a140a]",
    blue: "[--tb-top:#3b86cc] [--tb-bot:#1f5690] [--tb-slab:#173f6a] [--tb-ink:#fffaf0] [--tb-stroke:#102c4c]",
    cream: "[--tb-top:#fffaf0] [--tb-bot:#fbe3b6] [--tb-slab:#b88f52] [--tb-ink:#4a2610]",
    walnut:
      "[--tb-top:#6e4120] [--tb-bot:#40230a] [--tb-slab:#341a08] [--tb-ink:#fffaf0] [--tb-stroke:#241204]",
  } as const;
  const face = (
    {
      wood: "walnut",
      copper: "gold",
      cream: "cream",
      sage: "green",
      green: "green",
      ghost: "cream",
      gold: "gold",
      orange: "orange",
      red: "red",
      blue: "blue",
      walnut: "walnut",
    } as const
  )[variant];
  // Dark text on the bright faces (gold, orange, cream: WCAG AA, `tools/e2e/contrast.mjs`); cream text with a dark outline on the deep ones (green since 2026-12-25, red, blue, walnut).
  const lightFace = face !== "green" && face !== "red" && face !== "blue" && face !== "walnut";
  const variants = FACES[face];
  return (
    <button
      data-ad-rep={adRep ? "" : undefined}
      type="button"
      data-testid={testId}
      aria-disabled={ariaDisabled || undefined}
      onClick={
        onClick
          ? () => {
              // A soft wood click on every button (W3; same gate as every sound).
              AudioManager.playSfx("tap");
              onClick();
            }
          : undefined
      }
      disabled={disabled}
      className={cn(base, sizes, variants, full && "w-full", disabled && "opacity-45", className)}
    >
      <span
        className={cn(
          "relative",
          lightFace
            ? "[text-shadow:0_1px_0_rgb(255_248_224/0.7)]"
            : "[-webkit-text-stroke:3px_var(--tb-stroke)] [paint-order:stroke_fill] [text-shadow:0_2px_0_var(--tb-stroke)]",
        )}
      >
        {children}
      </span>
    </button>
  );
}

/* ── Panels & cards ──────────────────────────────────────── */

export function Panel({
  children,
  className,
  tone = "paper",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  tone?: "paper" | "cream" | "dark";
  ref?: Ref<HTMLDivElement>;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "className">) {
  // Parchment, outline and a slab (the toon card); "dark" stays the walnut board, now outlined too.
  const tones = {
    paper: "toon-card",
    cream: "toon-card",
    dark: "wood text-ivory border-[3px] border-[#2a1406] shadow-[0_5px_0_#2a1406,0_12px_20px_-6px_rgba(42,20,6,0.4)]",
  }[tone];
  return (
    <div className={cn("rounded-[22px]", tones, className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-3">
      <h2 className="font-display text-[19px] font-black leading-tight tracking-tight text-walnut-dark">
        {children}
      </h2>
      {sub ? <p className="font-ui text-[12px] text-walnut/90">{sub}</p> : null}
    </div>
  );
}

export function Stars({ n, max = 5, size = 12 }: { n: number; max?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-[2px]" aria-label={`${n} of ${max}`}>
      {Array.from({ length: max }).map((_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
          <path
            d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"
            fill={i < n ? "var(--color-gold)" : "transparent"}
            stroke={
              i < n
                ? "var(--color-copper)"
                : "color-mix(in oklab, var(--color-walnut) 35%, transparent)"
            }
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

export function Badge({
  children,
  tone = "cream",
}: {
  children: ReactNode;
  tone?: "cream" | "sage" | "copper" | "locked";
}) {
  // The toon chip (cartoon plan 2026-12-23): outlined, display font, one solid colour per role.
  const tones = {
    cream: "bg-[#fff8e4] text-[var(--toon-ink)]",
    sage: "bg-[#b8e08a] text-[#23440f]",
    copper: "bg-[#ffd868] text-[var(--toon-ink)]",
    locked: "bg-[#dcc9a0] text-[var(--toon-ink)]/90",
  }[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border-2 border-[var(--toon-outline)] px-2.5 py-[1px] font-display text-[12.5px] uppercase tracking-[0.05em] shadow-[0_2px_0_var(--toon-outline)]",
        tones,
      )}
    >
      {children}
    </span>
  );
}

/** The shared wallet chip, used by screen headers across Campaign and Business. `gold` is the Kitchen's golden frame (developer 2026-11-18). */
export function Coin({ n, gold = false }: { n: number; gold?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-ivory/80 px-2.5 py-1 font-display text-[14.5px] text-walnut-dark shadow-soft",
        gold ? "border-2 border-[#e0a63a] px-[9px] py-[2px]" : "border border-copper/30",
      )}
    >
      <CashStackIcon className="h-[21px] w-[25px] shrink-0 drop-shadow-sm" />
      {formatUsd(n)}
    </span>
  );
}

/* ── Screen chrome ───────────────────────────────────────── */

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
  wrapTitle,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  /** Let a long title wrap to a second line instead of truncating (narrow phones). */
  wrapTitle?: boolean;
}) {
  return (
    // flex-wrap + a title column that never shrinks below its own text: on a
    // narrow phone, when the title can't fit beside `right` (the wallet
    // chip), the chip drops to its own right-aligned row instead of the
    // title truncating or running underneath it. Wide screens are unchanged.
    <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 pb-2 pt-4">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          // Playables touch-target minimum is 48x48dp (§2.17/§2.8) — this
          // was 40x40, undershooting it like every other icon button this
          // pass audited (see IconButton/Kitchen's own Settings button).
          // Grown here, not via a separate invisible hit-rect, since this
          // is real DOM: the button's own box IS the hit box, so making it
          // 48px also draws it 48px — the icon glyph inside stays the same
          // 16x16 visual size via place-items-center, unaffected.
          className="toon-btn [--tb-top:#fffaf0] [--tb-bot:#fbe3b6] [--tb-slab:#b88f52] [--tb-ink:#4a2610] mb-1 grid h-12 w-12 shrink-0 place-items-center rounded-full p-0"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M15 5l-7 7 7 7"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ) : null}
      <div className="min-w-min flex-1">
        <h1
          className={cn(
            "font-display text-[26px] tracking-tight text-[var(--toon-ink)] [text-shadow:0_2px_0_rgb(255_246_220/0.9)]",
            wrapTitle ? "leading-[1.05]" : "truncate leading-none",
          )}
        >
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 font-display text-[14px] leading-none text-[#8a5a24]">{subtitle}</p>
        ) : null}
      </div>
      {right ? <div className="ml-auto shrink-0">{right}</div> : null}
    </header>
  );
}

export function Modal({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  useFitScale(cardRef, open, 28);
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-walnut-dark/45 backdrop-blur-[2px]"
      />
      <div
        ref={cardRef}
        style={{ transformOrigin: "50% 100%" }}
        className="kc-fit anim-up relative m-3 w-[calc(100%-24px)] rounded-[26px] border border-walnut/20 bg-[linear-gradient(170deg,var(--color-ivory),var(--color-cream))] p-5 shadow-lift land:max-w-[620px]"
      >
        <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-walnut/20" />
        {children}
      </div>
    </div>
  );
}

export function Divider() {
  return (
    <div className="my-3 h-px w-full bg-[repeating-linear-gradient(90deg,color-mix(in_oklab,var(--color-walnut)_28%,transparent)_0_6px,transparent_6px_12px)]" />
  );
}

/* ── Ambience ────────────────────────────────────────────── */

export function DustMotes({ count = 14 }: { count?: number }) {
  return (
    <div className="kc-ambient pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="absolute block rounded-full bg-[var(--color-gold)]"
          style={{
            left: `${(i * 37) % 96}%`,
            top: `${20 + ((i * 53) % 70)}%`,
            width: 2 + (i % 3),
            height: 2 + (i % 3),
            opacity: 0,
            animation: `kc-drift ${9 + (i % 6)}s linear ${i * 0.9}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

export function Steam({ className }: { className?: string }) {
  return (
    <div className={cn("kc-ambient pointer-events-none absolute", className)} aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="absolute bottom-0 block h-10 w-[10px] rounded-full bg-ivory blur-[6px]"
          style={{
            left: i * 14,
            opacity: 0,
            animation: `kc-steam ${3.4 + i * 0.6}s ease-out ${i * 0.8}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
