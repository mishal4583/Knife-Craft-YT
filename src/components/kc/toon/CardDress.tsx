import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toonArt } from "./Toon";
import "./cardDress.css";

/**
 * THE CARD DRESS (developer 2026-12-25, two mock-ups: "design these cards properly just like in the image"): the painted pieces that dress a card over the game: an arched ribbon
 * with a chef's hat on it, leaves on the frame, laurels, shine marks and a thick coloured frame. The pictures are `public/toon/dress-*.webp`
 * (`scripts/make-card-dress-art.py`, cut out of the mock-ups). Looks only: every class is `cd-`, the words and numbers stay the card's own.
 *
 * `cd-frame` goes on a card that does NOT scroll or clip, with `DressRibbon` inside it as a direct child; the ribbon stands half over the card's top edge.
 */
function Dress({ art, className }: { art: string; className: string }) {
  return (
    <img
      src={toonArt(`dress-${art}`)}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={className}
    />
  );
}

export function DressRibbon({
  tone,
  stars,
  shine,
  picture,
  children,
}: {
  tone: "green" | "orange" | "gold";
  /** A gold star each side of the words. */
  stars?: boolean;
  /** Shine marks over the ribbon's shoulders. */
  shine?: boolean;
  /** Another ribbon's picture, of the same shape (the recipe card's red one). */
  picture?: string;
  children: ReactNode;
}) {
  return (
    <div className="cd-top" data-tone={tone}>
      <Dress art="sprig" className="cd-sprig" />
      <Dress art="sprig" className="cd-sprig cd-flip" />
      {shine ? (
        <>
          <Dress art="shine" className="cd-shine" />
          <Dress art="shine" className="cd-shine cd-flip" />
        </>
      ) : null}
      <h2 className="cd-ribbon">
        {picture ? (
          <img
            src={picture}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="cd-ribbon-img"
          />
        ) : (
          <Dress art={`ribbon-${tone}`} className="cd-ribbon-img" />
        )}
        <span className="cd-ribbon-text">
          {stars ? (
            <img src={toonArt("star-gold")} alt="" aria-hidden="true" className="cd-star" />
          ) : null}
          {children}
          {stars ? (
            <img src={toonArt("star-gold")} alt="" aria-hidden="true" className="cd-star" />
          ) : null}
        </span>
      </h2>
      <Dress art="hat" className="cd-hat" />
    </div>
  );
}

/** A green laurel twig, for the sides of a picture or the corners of a card. */
export function DressLaurel({ flip, className }: { flip?: boolean; className?: string }) {
  return <Dress art="laurel" className={cn("cd-laurel", flip && "cd-flip", className)} />;
}

export function DressShine({ flip, className }: { flip?: boolean; className?: string }) {
  return <Dress art="shine" className={cn(flip && "cd-flip", className)} />;
}
