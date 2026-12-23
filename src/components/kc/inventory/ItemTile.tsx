import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TileTone = "urgent" | "low" | "ok" | "none";

// The toon colour language: red = out / blocked, orange = low, green = fine, dim = not used.
const PLATE: Record<TileTone, string> = {
  urgent: "bg-[radial-gradient(circle_at_50%_30%,#ffe3dc,#f5a79a)]",
  low: "bg-[radial-gradient(circle_at_50%_30%,#fff0d2,#fbc27f)]",
  ok: "bg-[radial-gradient(circle_at_50%_30%,#fff1cf,#f3dcab)]",
  none: "bg-[radial-gradient(circle_at_50%_30%,#f3e8cf,#dcc9a0)] opacity-70",
};

const AMOUNT: Record<TileTone, string> = {
  urgent: "bg-[#ea6a58] text-[#ffe9c8] [text-shadow:0_1.5px_0_#5a1810]",
  low: "bg-[#ffb347] text-[var(--toon-ink)]",
  ok: "bg-[#b8e08a] text-[#23440f]",
  none: "bg-[#dcc9a0] text-[var(--toon-ink)]/65",
};

const TILE: Record<TileTone, string> = {
  urgent: "bg-[linear-gradient(180deg,#fff0eb,#fbd5cc)]",
  low: "bg-[linear-gradient(180deg,#ffe9c8,#fde3bd)]",
  ok: "bg-[linear-gradient(180deg,#fdf0cf,#f3dcab)]",
  none: "bg-[linear-gradient(180deg,#f3e8cf,#e6d6ae)]",
};

/**
 * An item's picture for Inventory (developer 2026-10-23: "show pictures of
 * what needs restocking"): the item's emoji on a warm round plate, with an
 * optional corner badge (⛔ / 🟠 / 🗑️ …). The game has no per-item art; the
 * same emoji are the Market cards' pictures.
 */
export function ItemPic({
  icon,
  tone = "ok",
  badge,
  size = 56,
}: {
  icon: ReactNode;
  tone?: TileTone;
  badge?: string | undefined;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full border-[3px] border-[var(--toon-outline)] shadow-[0_3px_0_var(--toon-outline)]",
        PLATE[tone],
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.56) }}
    >
      <span className="leading-none drop-shadow-[0_2px_1px_rgba(60,30,10,0.25)]">{icon}</span>
      {badge ? (
        <span className="absolute -right-1.5 -top-1.5 grid h-[24px] min-w-[24px] place-items-center rounded-full border-[3px] border-[var(--toon-outline)] bg-ivory px-0.5 text-[12px] leading-none">
          {badge}
        </span>
      ) : null}
    </span>
  );
}

/** The amount chip under a tile's name: "0 / 0.3 lb", "Empty", "12". */
export function AmountChip({ tone = "ok", children }: { tone?: TileTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-block max-w-full break-words rounded-full border-2 border-[var(--toon-outline)] px-2 py-[1px] font-display text-[13.5px] tabular-nums leading-tight",
        AMOUNT[tone],
      )}
    >
      {children}
    </span>
  );
}

/**
 * A picture tile: plate, short name (two lines at most), amount chip and an
 * optional action word ("Restock ›"). The whole tile is one button (≥ 48 px);
 * `label` is its full accessible name (the long sentence lives there).
 */
export function ItemTile({
  icon,
  name,
  amount,
  tone = "ok",
  badge,
  action,
  label,
  onClick,
  className,
  children,
}: {
  icon: ReactNode;
  name: string;
  amount?: ReactNode;
  tone?: TileTone;
  badge?: string | undefined;
  action?: string | undefined;
  label: string;
  onClick: () => void;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "press flex min-h-[124px] w-full min-w-0 flex-col items-center gap-1 rounded-[18px] border-[3px] border-[var(--toon-outline)] px-1.5 pb-1.5 pt-2 text-center shadow-[0_3px_0_var(--toon-outline)]",
        TILE[tone],
        className,
      )}
    >
      <ItemPic icon={icon} tone={tone} badge={badge} />
      <span className="line-clamp-2 w-full font-display text-[14px] leading-tight text-[var(--toon-ink)]">
        {name}
      </span>
      {amount !== undefined ? <AmountChip tone={tone}>{amount}</AmountChip> : null}
      {children}
      {action ? (
        <span className="mt-auto font-display text-[13px] text-[#b5550f]">{action}</span>
      ) : null}
    </button>
  );
}
