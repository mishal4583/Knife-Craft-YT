import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A card that always fits the room it is given, whole, in ONE frame: never scrollable and never cut off (developer 2026-12-15, a Congratulations card whose "Share this"
 * button was cut off above Paige). The box fills the space it is placed in; the card is centred in it at its own width and, when it is taller (or wider) than the box,
 * scaled down to fit (a transform only, so nothing reflows). `compact` is true when even a mild shrink is not enough, so the card can drop its decoration first.
 * The card's own height is measured unscaled (an `offsetHeight` ignores transforms), so the box and the card never feed each other.
 */
export function FitInBox({
  maxWidth,
  className,
  testId,
  children,
}: {
  /** The card's natural width in px (it is narrower where the box is). */
  maxWidth: number;
  className?: string;
  testId?: string;
  children: (compact: boolean) => ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, compact: false });

  const measure = useCallback(() => {
    const box = boxRef.current;
    const card = cardRef.current;
    if (!box || !card || !card.offsetHeight || !box.clientHeight) return;
    const pad = 4;
    const s = Math.min(
      1,
      (box.clientHeight - pad) / card.offsetHeight,
      (box.clientWidth - pad) / card.offsetWidth,
    );
    const scale = Math.max(0.2, Math.floor(s * 100) / 100);
    setFit((f) => (Math.abs(f.scale - scale) < 0.005 ? f : { ...f, scale }));
  }, []);

  // A milder shrink than this drops the decoration instead (a smaller card reads better than a tiny one). Decided from the box size only, so toggling it never re-triggers itself.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => {
      setFit((f) => (f.compact ? { scale: 1, compact: false } : f));
      requestAnimationFrame(measure);
    });
    ro.observe(box);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  // After every render of the card: measure; if it only fits by a big shrink, go compact once and measure again.
  useLayoutEffect(() => {
    measure();
    if (!fit.compact && fit.scale < 0.8) setFit({ scale: 1, compact: true });
  }, [fit.compact, fit.scale, measure]);

  return (
    <div
      ref={boxRef}
      className={cn("relative min-h-0 w-full flex-1", className)}
      data-testid={testId}
      data-fit={fit.scale}
      data-compact={fit.compact || undefined}
    >
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          width: `min(${maxWidth}px, 100%)`,
          transform: `translate(-50%, -50%) scale(${fit.scale})`,
          transformOrigin: "center",
        }}
      >
        <div ref={cardRef}>{children(fit.compact)}</div>
      </div>
    </div>
  );
}
