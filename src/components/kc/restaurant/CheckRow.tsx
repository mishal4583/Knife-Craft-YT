import type { ReactNode } from "react";
import { AudioManager } from "@/game/AudioManager";
import { cn } from "@/lib/utils";
import { toonArt } from "@/components/kc/toon/Toon";
import "./preServiceCheck.css";

/**
 * THE PRE-SERVICE CHECK'S ROWS (developer 2026-12-26, their mock-up: "improve the preservice list properly like this"): a big picture, the name, one small line, a bar
 * that says have / need, then a green tick or a gold Restock button. Ingredients, tools, supplies and the two bottles all use this one row. The bar stands between the words
 * and the button on a wide sheet and under the name on a phone, where it replaces the small "📦 have / need" (the number is never shown twice).
 * Looks only: `preServiceCheck.css`, every class `psc-`.
 */
export function CheckRow({
  as: Tag = "li",
  status,
  pic,
  name,
  bar,
  count,
  sub,
  action,
  ...data
}: {
  as?: "li" | "div";
  status: "ok" | "missing" | "warning";
  pic: ReactNode;
  name: ReactNode;
  /** `value` 0 to 1 (more than enough is a full bar); `label` stands on the bar. */
  bar: { value: number; label: string };
  /** "📦 0 / 2": beside the size on a wide sheet, only for screen readers on a phone. */
  count?: string;
  sub?: ReactNode;
  /** The button (or mark) of a row that is not ready; a ready row shows the tick. */
  action?: ReactNode;
} & { [key: `data-${string}`]: string | undefined }) {
  const v = Math.max(0, Math.min(1, Number.isFinite(bar.value) ? bar.value : 0));
  return (
    <Tag {...data} className="psc-row" data-look={status}>
      <span className="psc-pic" aria-hidden>
        {pic}
      </span>
      <div className="psc-words">
        <p className="psc-name">{name}</p>
        <p className="psc-sub">
          {count ? <span className="psc-count">{count}</span> : null}
          {sub ? <span className="psc-size">{sub}</span> : null}
        </p>
      </div>
      <div className="psc-bar" aria-hidden>
        <span className="psc-fill" style={{ width: `${v * 100}%` }} />
        <span className="psc-bar-text">{bar.label}</span>
      </div>
      <div className="psc-end">
        {action ?? (
          <>
            <img src={toonArt("tick")} alt="" aria-hidden="true" className="psc-tick" />
            <span className="sr-only">✓</span>
          </>
        )}
      </div>
    </Tag>
  );
}

/** The gold pill with the cart. `quiet` = the cream one, for what never blocks the start. */
export function RestockButton({
  onClick,
  quiet = false,
  label,
  price,
  children,
}: {
  onClick: () => void;
  /** Beside the words on a wide sheet, on its own line under them on a phone. */
  price?: string;
  quiet?: boolean;
  /** What a screen reader says when the words are short. */
  label?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn("psc-buy", quiet && "psc-buy-quiet")}
      aria-label={label}
      onClick={() => {
        AudioManager.playSfx("tap");
        onClick();
      }}
    >
      <img src={toonArt("psc-cart")} alt="" aria-hidden="true" draggable={false} />
      <span>
        {children}
        {price ? (
          <>
            <span className="psc-dot"> · </span>
            <span className="psc-price">{price}</span>
          </>
        ) : null}
      </span>
    </button>
  );
}

/** A section's name on its own small tag, in the middle of the sheet. */
export function CheckHeading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="psc-heading">
      <span className="psc-heading-tag">
        <span className="psc-heading-pic" aria-hidden>
          {icon}
        </span>
        <span>{children}</span>
      </span>
    </p>
  );
}
