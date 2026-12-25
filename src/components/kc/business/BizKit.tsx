import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PIcon } from "../progress/ProgressKit";

/**
 * BUSINESS KIT (developer 2026-11-25, docs/planning/BUSINESS-UI-REDESIGN-PLAN-2026-11-25.md): the few pieces the Business pages need on top of the Restaurant
 * Progress kit (kc/progress/ProgressKit.tsx: cards, ribbons, pills, bars, `Art`, `PIcon`). Drawn by code; pictures come through `Art` / `PIcon` ("biz:<sheet>/<slug>").
 * Display and buttons only: nothing here buys or changes anything by itself.
 */

/** Painted pictures the Business pages name more than once (the picture files keep their sheet names). */
export const BIZ_ART = {
  /** The gold stack drawn beside a profit or earnings figure. */
  profit: "icons-a/coins",
} as const;

/** The big call-to-action button: gold ("View Restaurant Progress →") or wood ("Open Service →"). ≥ 48 px tall. */
export function GoldButton({
  icon,
  children,
  className,
  tone = "gold",
  ...rest
}: {
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: "gold" | "wood";
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "toon-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 py-2 font-display text-[17px] leading-tight",
        tone === "gold"
          ? "[--tb-top:#ffe17a] [--tb-bot:#f4b02a] [--tb-slab:#b9740f] [--tb-ink:#4a2610]"
          : "[--tb-top:#6e4120] [--tb-bot:#40230a] [--tb-slab:#341a08] [--tb-ink:#fff4dc] [--tb-stroke:#241204]",
        rest.disabled && "opacity-45",
        className,
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** A small round-cornered cream tile with an icon beside its words (the four "One restaurant" tiles). */
export function IconTile({
  icon,
  children,
  className,
}: {
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("toon-row min-h-[72px] !items-center", className)}>
      <span className="grid w-11 shrink-0 place-items-center">{icon}</span>
      <span className="min-w-0 font-display text-[15px] leading-snug text-[var(--toon-ink)]">
        {children}
      </span>
    </div>
  );
}

/** "One restaurant | one wallet": the footer of the Business pages (pictures 01 and 11). */
export function OneWalletFooter() {
  return (
    <p
      className="flex items-center justify-center gap-2 px-6 pb-2 pt-5 text-center font-hand text-[16px] text-walnut/90"
      data-testid="one-wallet-footer"
    >
      <PIcon name="biz:icons-a/plate-cutlery" fallback="🍽️" size={26} />
      One restaurant
      <span aria-hidden className="mx-1 h-5 w-px bg-walnut/25" />
      <PIcon name="biz:icons-a/wallet-cash" fallback="💵" size={26} />
      one wallet
    </p>
  );
}
