import type { CSSProperties, ReactNode } from "react";
import pointerHand from "@/assets/ui/pointer-hand.webp";

/** The pieces a picture guide's scenes are made of (howto.css). A scene is 100 wide and 68 high; every place and size is in those units. */

export const pub = (path: string) => `${import.meta.env.BASE_URL}${path}.webp`;

/** What a piece does in the scene's one 3.6 s loop. */
export type Move =
  | "go" // is taken along dx, dy and stays
  | "leave" // is taken along dx, dy and is gone
  | "late" // leaves after the piece in its way
  | "drag" // the hand that drags
  | "tap" // the hand that taps
  | "ring" // the ripple of a tap
  | "pop" // appears at the end
  | "soon" // appears right after the tap
  | "gone" // disappears after the tap
  | "lift" // is picked up
  | "shake"
  | "glow"
  | "circle"
  | "scrub"
  | "fade"
  | "fill"
  | "drain";

export function P({
  src,
  x,
  y,
  w,
  h,
  a,
  dx = 0,
  dy = 0,
  r = 0,
  style,
  children,
}: {
  src?: string;
  /** The middle of the piece. */
  x: number;
  y: number;
  w: number;
  /** Only for a piece that is not a picture. */
  h?: number;
  a?: Move;
  dx?: number;
  dy?: number;
  r?: number;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <span
      className="kc-gg-p"
      style={{
        left: `${x}cqw`,
        top: `${y}cqw`,
        width: `${w}cqw`,
        ...(h ? { height: `${h}cqw` } : {}),
        transform: `translate(-50%, -50%) rotate(${r}deg)`,
      }}
    >
      <i
        data-a={a}
        style={
          { "--dx": dx, "--dy": dy, ...(h ? { height: "100%" } : {}), ...style } as CSSProperties
        }
      >
        {src ? <img src={pub(src)} alt="" draggable={false} /> : null}
        {children}
      </i>
    </span>
  );
}

/** The game's own tutorial hand; x, y is where its fingertip touches. */
export function Hand({
  x,
  y,
  a = "tap",
  dx = 0,
  dy = 0,
}: {
  x: number;
  y: number;
  a?: Move;
  dx?: number;
  dy?: number;
}) {
  const w = 15;
  const h = (w * 176) / 89;
  return (
    <>
      {a === "tap" ? (
        <P x={x} y={y} w={13} a="ring">
          <span className="kc-gg-ripple" style={{ display: "block" }} />
        </P>
      ) : null}
      <P x={x + w * 0.15} y={y + h * 0.49} w={w} a={a} dx={dx} dy={dy}>
        <img
          src={pointerHand}
          alt=""
          draggable={false}
          style={{ filter: "drop-shadow(0 0.8cqw 0.8cqw rgb(20 8 0 / .55))" }}
        />
      </P>
    </>
  );
}

export const Tick = ({
  x,
  y,
  w = 18,
  a = "pop",
}: {
  x: number;
  y: number;
  w?: number;
  a?: Move;
}) => <P src="toon/tick" x={x} y={y} w={w} a={a} />;
export const Cross = ({ x, y, w = 18, a }: { x: number; y: number; w?: number; a?: Move }) => (
  <P src="toon/cross" x={x} y={y} w={w} {...(a ? { a } : {})} />
);

/** A word on the board itself (a pile's name, a number of days). */
export function Word({
  x,
  y,
  w,
  size = 7,
  bg,
  color = "#fff",
  a,
  children,
}: {
  x: number;
  y: number;
  w: number;
  size?: number;
  bg?: string;
  color?: string;
  a?: Move;
  children: ReactNode;
}) {
  return (
    <P x={x} y={y} w={w} {...(a ? { a } : {})}>
      <span
        style={{
          display: "block",
          padding: "1.2cqw 0",
          borderRadius: "3cqw",
          background: bg,
          color,
          fontSize: `${size}cqw`,
          lineHeight: 1,
        }}
      >
        {children}
      </span>
    </P>
  );
}

/** One picture of the guide. `bg` is a CSS background (a colour, a gradient or the game's own room). */
export function Scene({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <div className="kc-gg-scene" style={{ background: bg }} aria-hidden="true">
      {children}
    </div>
  );
}
