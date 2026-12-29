import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { posterUrl } from "../poster/posterArt";
import { giftCardPictures, giftPiece, type GiftLook } from "./giftCardArt";
import "./giftCard.css";

/**
 * THE DAILY GIFT CARD AND THE ADDED CARD (developer 2026-12-29, two mock-ups: "design these two cards exactly like this"): the look only, drawn round what AdBonusSheet gives it.
 * The painted pieces are `public/toon/gift-*.webp`, cut out of the mock-ups by `scripts/make-gift-card-art.py`; every word and number is the game's own. Every class is `gf-`.
 */
function Art({ name, className }: { name: string; className: string }) {
  return (
    <img src={giftPiece(name)} alt="" aria-hidden="true" draggable={false} className={className} />
  );
}

/** The card is shown once all its pictures are here (they are fetched ahead by App), or after this long on a bad line. */
const WAIT_MS = 900;

function usePictures(look: GiftLook): boolean {
  const [ready, setReady] = useState<GiftLook | null>(null);
  useEffect(() => {
    let on = true;
    const show = () => on && setReady(look);
    const late = window.setTimeout(show, WAIT_MS);
    void Promise.allSettled(
      giftCardPictures(look).map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode();
      }),
    ).then(show);
    return () => {
      on = false;
      window.clearTimeout(late);
    };
  }, [look]);
  return ready === look;
}

/** The bits of light in the mock-ups: four-pointed on the gift, little gold diamonds on the Added card. Still, never animated. */
const BITS = {
  gift: ["a", "b", "c", "d"],
  added: ["a", "b", "c", "d", "e", "f", "g"],
} as const;

export function GiftCard({
  look,
  title,
  wide,
  compact,
  canClose,
  onClose,
  testId,
  kind,
  children,
}: {
  look: GiftLook;
  title: string;
  /** A wide window: the gift's money on the left, its buttons on the right. */
  wide?: boolean;
  /** Little height: a smaller picture and no line under the amount. */
  compact?: boolean;
  canClose: boolean;
  onClose: () => void;
  testId: string;
  kind: string;
  children: ReactNode;
}) {
  const ready = usePictures(look);
  return (
    <div
      className={cn("gf-wrap", ready && "gf-in", compact && "gf-compact", wide && "gf-wide")}
      data-look={look}
      data-testid={testId}
      data-ad-bonus={kind}
    >
      <img src={posterUrl("rays")} alt="" aria-hidden="true" className="gf-rays" />
      {BITS[look].map((b) => (
        <i key={b} className="gf-bit" data-bit={b} aria-hidden="true" />
      ))}
      <section className="gf-card">
        {(["tl", "tr", "bl", "br"] as const).map((c) => (
          <Art
            key={c}
            name={look === "gift" ? "corner" : "corner-soft"}
            className={`gf-corner gf-${c}`}
          />
        ))}
        {look === "gift" && !wide ? (
          <>
            <Art name="drape" className="gf-drape" />
            <Art name="drape" className="gf-drape gf-flip" />
          </>
        ) : (
          <>
            <Art name="leaf" className="gf-leaf" />
            <Art name="leaf" className="gf-leaf gf-flip" />
          </>
        )}
        <Art name={look === "gift" ? "hero" : "cloche"} className="gf-hero" />
        <h2 className="gf-ribbon">
          <Art name="ribbon" className="gf-ribbon-img" />
          <span className="gf-title">
            <Art name="twig" className="gf-twig" />
            {title}
            <Art name="twig" className="gf-twig gf-flip" />
          </span>
        </h2>
        <button
          type="button"
          className="gf-x"
          aria-label="Close"
          disabled={!canClose}
          onClick={onClose}
        >
          <Art name="close" className="gf-x-img" />
        </button>
        <div className="gf-body">{children}</div>
      </section>
    </div>
  );
}

/** The gold pill with the pile of coins standing at its left end. */
export function GiftAmount({ children }: { children: string }) {
  return (
    <p
      className="gf-amount"
      data-long={children.length > 15 ? "2" : children.length > 9 ? "1" : undefined}
    >
      <Art name="pile" className="gf-pile" />
      <span>{children}</span>
    </p>
  );
}

/** Today's place in the gift streak: the flame, the day inside a wreath, and the reward that lands today (if one does). */
export function GiftStreakPanel({
  day,
  reward,
  testId,
}: {
  day: number;
  reward?: string | undefined;
  testId: string;
}) {
  return (
    <div className="gf-streak" data-testid={testId}>
      <span className="gf-streak-name">
        <Art name="flame" className="gf-flame" />
        <span>Gift Streak</span>
      </span>
      <span className="gf-day">
        Day {day} of{" "}
        <b>
          <Art name="wreath" className="gf-wreath" />7
        </b>
      </span>
      {reward ? (
        <span className="gf-reward">
          <b>
            +<em>{reward}</em>
          </b>{" "}
          streak reward today
        </span>
      ) : null}
    </div>
  );
}

/** What the streak added, on the Added card. */
export function GiftStreakPaid({ children, testId }: { children: ReactNode; testId: string }) {
  return (
    <p className="gf-paid" data-testid={testId}>
      <Art name="flame" className="gf-flame" />
      <span>{children}</span>
    </p>
  );
}
