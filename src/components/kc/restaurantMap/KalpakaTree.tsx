import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { AudioManager } from "@/game/AudioManager";
import {
  KALPAKA_BED,
  KALPAKA_LAMPS,
  KALPAKA_LAMP_SPOTS,
  KALPAKA_TASSEL_SPOTS,
  kalpakaPlace,
  type KalpakaState,
} from "@/game/restaurant/kalpaka";
import { useLandscape } from "@/components/kc/game/layoutMode";
import { useEscapeClose } from "../common/useEscapeClose";
import "./kalpaka.css";

const art = (name: string) => `${import.meta.env.BASE_URL}kalpaka/${name}.webp`;

/** The tree itself: the painting, its thirteen lamps (`lit` of them glowing) and four tassels, all placed in % so it is right at any size. */
function Tree({ lit, picture }: { lit: number; picture: "tree" | "tree-map" }) {
  return (
    <span className="kalp-tree" aria-hidden="true">
      <img className="kalp-pic" src={art(picture)} alt="" draggable={false} />
      {KALPAKA_TASSEL_SPOTS.map(([x, y], i) => (
        <img
          key={`t${x}`}
          className="kalp-tassel"
          src={art("tassel")}
          alt=""
          draggable={false}
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -1.3}s` }}
        />
      ))}
      {KALPAKA_LAMP_SPOTS.map(([x, y], i) => (
        <span
          key={`l${x}`}
          className="kalp-lamp"
          data-lit={i < lit ? "1" : "0"}
          style={{ left: `${x}%`, top: `${y}%`, "--kalp-d": `${i * -0.7}s` } as CSSProperties}
        >
          <img src={art(i < lit ? "lamp-lit" : "lamp-dark")} alt="" draggable={false} />
        </span>
      ))}
    </span>
  );
}

/**
 * THE KALPAKA TREE on the Restaurant map (developer 2026-12-28; rules and lamps: game/restaurant/kalpaka.ts). It stands on the paving beside the entrance on every map (left of the door upright, right of it on the wide plan; `kalpakaPlace`); a tap opens it on its
 * terrace. Looks: kalpaka.css (every class `kalp-`), pictures `public/kalpaka/` (scripts/make-kalpaka-art.py).
 */
export function KalpakaTree({
  state,
  wide,
  stage,
}: {
  state: KalpakaState;
  wide: boolean;
  /** The kitchen whose map this is. */
  stage: string;
}) {
  const place = kalpakaPlace(wide, stage);
  const [open, setOpen] = useState(false);
  // the close view's pictures, once the map itself is in: the tap then opens a painted terrace, not a plain colour
  useEffect(() => {
    const id = setTimeout(() => {
      for (const name of ["tree", wide ? "terrace-wide" : "terrace-tall"])
        new Image().src = art(name);
    }, 1500);
    return () => clearTimeout(id);
  }, [wide]);
  return (
    <>
      <button
        type="button"
        className="kalp-spot"
        style={{ left: `${place.left}%`, bottom: `${place.bottom}%`, width: `${place.width}%` }}
        data-testid="kalpaka-tree"
        aria-label={`Kalpaka Tree, ${state.lit} of ${KALPAKA_LAMPS} lamps lit`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => {
          AudioManager.playSfx("tap");
          setOpen(true);
        }}
      >
        <img
          className="kalp-bed"
          src={art("tree-bed")}
          alt=""
          draggable={false}
          style={{
            left: `${KALPAKA_BED.left}%`,
            top: `${KALPAKA_BED.top}%`,
            width: `${KALPAKA_BED.width}%`,
          }}
        />
        <Tree lit={state.lit} picture="tree-map" />
      </button>
      {open ? <KalpakaTerrace state={state} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** The close view: the tree on its sunset terrace, how many lamps are lit and how far the next one is. */
function KalpakaTerrace({ state, onClose }: { state: KalpakaState; onClose: () => void }) {
  useEscapeClose(onClose);
  const wide = useLandscape();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  const host = document.querySelector<HTMLElement>("[data-game-content]");
  const view = (
    <div
      className="kalp-terrace"
      data-wide={wide ? "1" : "0"}
      data-testid="kalpaka-terrace"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kalp-title"
      style={{ backgroundImage: `url("${art(wide ? "terrace-wide" : "terrace-tall")}")` }}
    >
      <header className="kalp-head">
        <h2 id="kalp-title">Kalpaka Tree</h2>
        <p>The tree of good wishes</p>
      </header>
      <div className="kalp-stage">
        <Tree lit={state.lit} picture="tree" />
        {[0, 1, 2].map((i) => (
          <img key={i} className={`kalp-flower kalp-flower-${i}`} src={art("flower")} alt="" />
        ))}
      </div>
      <p className="kalp-count" data-testid="kalpaka-count">
        <img src={art("lamp-lit")} alt="" aria-hidden="true" />
        <strong>
          {state.lit} / {KALPAKA_LAMPS}
        </strong>
        <span>
          {state.toNext
            ? `Next lamp: ${state.toNext} ${state.toNext === 1 ? "service" : "services"}`
            : "Every lamp is lit!"}
        </span>
      </p>
      <button
        ref={closeRef}
        type="button"
        className="kalp-close press"
        aria-label="Close"
        data-testid="kalpaka-close"
        onClick={() => {
          AudioManager.playSfx("tap");
          onClose();
        }}
      >
        <X aria-hidden="true" strokeWidth={3.2} />
      </button>
    </div>
  );
  return host ? createPortal(view, host) : view;
}
