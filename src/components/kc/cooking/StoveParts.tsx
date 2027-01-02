import type { Ref } from "react";
import {
  finishLabel,
  finishTool,
  garnishOf,
  garnishPicture,
  type FinishMove,
} from "@/game/cooking/finishing";
import type { StepHand } from "@/game/cooking/hands";
import { cookUrl, stepArt } from "./stoveDraw";
import type { Box } from "./stoveLayout";

/** The pieces that look the same at the stove (CookGame.tsx) and at the other stations (StationGame.tsx). */
const HAND_PICTURE = `${import.meta.env.BASE_URL}festival/ui/hand.webp`;

/** The picture under the finger. */
export type Held = {
  src: string;
  size: number;
  aim: Box | null;
  hand: StepHand | "stir";
  /** A spoonful: the spoon under it, as it empties. */
  spoon?: true;
};
export function HeldThing({ held, at }: { held: Held; at: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={at}
      className="ck-held"
      data-testid="cook-held"
      data-hand={held.hand}
      data-spoon={held.spoon ? "1" : undefined}
      data-over="0"
      aria-hidden="true"
      style={{ ["--size" as string]: `${held.size}px` }}
    >
      {held.spoon ? <img src={cookUrl("spoon")} alt="" draggable={false} /> : null}
      <img src={held.src} alt="" draggable={false} className="ck-spoonful" />
      {["drop", "strew", "stir"].includes(held.hand) ? null : <b />}
    </div>
  );
}

/** What the painted hand shows: from where to where, and how it moves there. */
export type Show = {
  from: { x: number; y: number };
  to?: { x: number; y: number };
  move: "drag" | "swipe" | "shake" | "circle" | "tap";
};
export function PaintedHand({ show, id, calm }: { show: Show; id: string; calm: boolean }) {
  const { from, to = from, move } = show;
  return (
    <img
      key={`${id}-${move}-${from.x.toFixed(0)}-${from.y.toFixed(0)}`}
      src={HAND_PICTURE}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="ck-hand"
      data-move={move}
      data-calm={calm ? "1" : "0"}
      style={{
        left: from.x,
        top: from.y,
        ["--dx" as string]: `${to.x - from.x}px`,
        ["--dy" as string]: `${to.y - from.y}px`,
      }}
    />
  );
}

/** What is on the button that finishes the plate: the tool, the garnish and its words. */
export function FinishPics({
  dish,
  move,
  done,
}: {
  dish: string;
  move: FinishMove;
  done: boolean;
}) {
  const herb = garnishOf(dish);
  return (
    <>
      <span className="ck-touch-pics">
        <img src={cookUrl(finishTool(move))} alt="" draggable={false} />
        {herb ? <img src={cookUrl(garnishPicture(herb))} alt="" draggable={false} /> : null}
      </span>
      <b>{finishLabel(dish, move)}</b>
      {done ? <img src={stepArt("ready")} alt="" className="ck-touch-tick" /> : null}
    </>
  );
}

/** The bell was rung: the finished dish, its name and the real dish it is. */
export function Served({
  picture,
  title,
  name,
  real,
}: {
  picture: string | null;
  title: string;
  name: string;
  real: string | undefined;
}) {
  return (
    <div className="ck-served" data-testid="cook-served">
      {picture ? <img src={picture} alt="" className="ck-served-dish" /> : null}
      <b className="ck-served-name">{title}</b>
      {real && real.toLowerCase() !== name.toLowerCase() ? (
        <span className="ck-served-real" data-testid="cook-real">
          Real dish: {real}
        </span>
      ) : null}
    </div>
  );
}
