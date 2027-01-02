/**
 * COOKED MEAT ON THE BOARD (developer 2026-12-25: meat that is cooked whole is cut afterwards, and must look cooked while it is cut).
 * RULE CHANGE (bug document 2026-12-29, issue 7, "make the grilled chicken more realistic"): the cooked meat is a painting (public/board/cooked-*.webp, scripts/make-cooked-meat-art.py), laid
 * inside the raw food's own shape; every piece is cut from that canvas, so the slices and the plate carry the crust. Until the painting is here the raw picture is browned by code.
 * A cut opens the cooked inside: white chicken, a rosy steak, pale flaky salmon. Looks only: no cut rule, score or price reads this.
 */
import type { InPastry } from "../events";
import type { IngredientDefinition, IngredientId } from "../definitions";
import { BOARD_PHOTOS, boardPhoto, type BoardPhoto } from "./boardPhotos";

type Stops = [number, string][];
type Cooked = {
  /** What the raw colours are multiplied by first, so the grain and the fat of the raw picture stay in the crust. */
  sear: string;
  /** The crust laid over it: its light and its dark side. */
  crust: [string, string];
  /** The grill's bars, or a pan's browned patches. */
  marks: "bars" | "patches";
  mark: string;
  face: { px: number; stops: Stops };
  depth: { lit: string; mid: string; low: string; rim: string };
  /** What falls on the board: brown crumbs instead of raw juice. */
  crumb: number;
};
const COOKED: Partial<Record<IngredientId, Cooked>> = {
  chicken: {
    sear: "rgb(236,176,104)",
    crust: ["rgba(250,180,70,0.6)", "rgba(208,112,26,0.68)"],
    marks: "bars",
    mark: "rgba(92,42,14,0.66)",
    face: {
      px: 4.5,
      stops: [
        [0, "#FFF3E0"],
        [0.6, "#F8DDB6"],
        [1, "rgba(226,158,78,0)"],
      ],
    },
    depth: { lit: "#E9B566", mid: "#C98436", low: "#8A4E1A", rim: "rgba(110,58,18,0.35)" },
    crumb: 0xc98a44,
  },
  steak: {
    sear: "rgb(196,150,104)",
    crust: ["rgba(192,108,54,0.62)", "rgba(116,56,24,0.66)"],
    marks: "bars",
    mark: "rgba(38,18,10,0.72)",
    face: {
      px: 5.5,
      stops: [
        [0, "#DB8672"],
        [0.55, "#C06E54"],
        [0.85, "#8E5438"],
        [1, "rgba(110,60,34,0)"],
      ],
    },
    depth: { lit: "#8E4C2A", mid: "#6A351C", low: "#3E1D0E", rim: "rgba(48,22,12,0.4)" },
    crumb: 0x7a4526,
  },
  salmon: {
    sear: "rgb(250,206,150)",
    crust: ["rgba(250,160,70,0.64)", "rgba(206,92,24,0.72)"],
    marks: "patches",
    mark: "rgba(120,48,12,0.62)",
    face: {
      px: 5,
      stops: [
        [0, "#FFD9C0"],
        [0.7, "#FBB994"],
        [1, "rgba(232,130,70,0)"],
      ],
    },
    depth: { lit: "#F9BE98", mid: "#E08E58", low: "#A85A2A", rim: "rgba(130,60,22,0.32)" },
    crumb: 0xd9864a,
  },
};

/** Baked whole in its pastry (developer 2027-01-01): golden crust, and inside the meat, the mushrooms or the spinach, and the pale layers of the pastry. */
const PASTRY: Readonly<Record<InPastry, Cooked>> = {
  wellington: {
    sear: "rgb(240,190,110)",
    crust: ["rgba(246,188,90,0.8)", "rgba(190,110,34,0.84)"],
    marks: "patches",
    mark: "rgba(120,60,16,0.5)",
    face: {
      px: 9,
      stops: [
        [0, "#D9707C"],
        [0.5, "#C8606A"],
        [0.62, "#5E4028"],
        [0.76, "#F1D79C"],
        [0.92, "#D99A44"],
        [1, "rgba(190,110,34,0)"],
      ],
    },
    depth: { lit: "#E8AE58", mid: "#C98436", low: "#8A4E1A", rim: "rgba(110,58,18,0.35)" },
    crumb: 0xdca050,
  },
  croute: {
    sear: "rgb(244,200,120)",
    crust: ["rgba(250,196,96,0.8)", "rgba(200,120,38,0.84)"],
    marks: "patches",
    mark: "rgba(130,66,16,0.5)",
    face: {
      px: 9,
      stops: [
        [0, "#FFC3A0"],
        [0.5, "#F9AE86"],
        [0.62, "#4E7A34"],
        [0.76, "#F3DCA4"],
        [0.92, "#DDA04A"],
        [1, "rgba(200,120,38,0)"],
      ],
    },
    depth: { lit: "#EEB660", mid: "#D08C3A", low: "#92541C", rim: "rgba(110,58,18,0.32)" },
    crumb: 0xe0a654,
  },
};
/** How it was cooked: on its own (PrepStep.cooked true), or in which pastry. */
type How = true | InPastry;
const cookedOf = (id: IngredientId, how: How): Cooked | undefined =>
  how === true ? COOKED[id] : PASTRY[how];

/** The brown crumbs of a cooked meat, for the board and the blade. */
export const cookedCrumb = (id: IngredientId, how: How = true): number | undefined =>
  cookedOf(id, how)?.crumb;

/** The same meat, cooked inside: only the colours of its cut faces and sides change. */
export function asCooked(food: IngredientDefinition, how: How = true): IngredientDefinition {
  const c = cookedOf(food.id, how);
  if (!c || !food.depth || !food.face) return food;
  return {
    ...food,
    face: { ...food.face, ...c.face },
    depth: { ...food.depth, ...c.depth },
  };
}

/** The painting of this meat when it is cooked. */
export const cookedPhoto = (id: IngredientId, how: How = true): BoardPhoto | undefined =>
  BOARD_PHOTOS.find((p) => p === `cooked-${how === true ? id : how}`);
/** How far the paintings reach past the food's outline, above and below (`SPARE` in scripts/make-cooked-meat-art.py). */
const PHOTO_SPARE = 1.06;

/** Turns the raw picture on its canvas into the cooked one. `rx`, `ry`: the food's half width and half height there, round the canvas's middle. */
export function paintCookedOverlay(
  ctx: CanvasRenderingContext2D,
  id: IngredientId,
  rx: number,
  ry: number,
  how: How = true,
): void {
  const c = cookedOf(id, how);
  if (!c) return;
  const { width: w, height: h } = ctx.canvas;
  const name = cookedPhoto(id, how);
  const im = name && boardPhoto(name);
  if (im) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    ctx.imageSmoothingQuality = "high";
    // (the food's own colour under the painting's edge, so no raw pink shows there)
    ctx.fillStyle = c.depth.mid;
    ctx.fillRect(0, 0, w, h);
    const x = rx * 1.004;
    const y = ry * PHOTO_SPARE;
    ctx.drawImage(im, w / 2 - x, h / 2 - y, x * 2, y * 2);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // (only where the food is)
  const shape = document.createElement("canvas");
  shape.width = w;
  shape.height = h;
  shape.getContext("2d")!.drawImage(ctx.canvas, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = c.sear;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(shape, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  const crust = ctx.createLinearGradient(w * 0.2, 0, w * 0.75, h);
  crust.addColorStop(0, c.crust[0]);
  crust.addColorStop(1, c.crust[1]);
  ctx.fillStyle = crust;
  ctx.fillRect(0, 0, w, h);
  // the raw picture's own grain shows through as a mottled sear: fixed spots, never random
  for (let n = 0; n < 60; n++) {
    const u = (Math.sin(n * 12.9898) * 43758.5453) % 1;
    const v = (Math.sin(n * 78.233 + 1.7) * 24634.6345) % 1;
    const r = w * (0.012 + 0.03 * Math.abs((u * 7) % 1));
    ctx.fillStyle = n % 3 ? "rgba(70,30,10,0.09)" : "rgba(255,226,160,0.13)";
    ctx.beginPath();
    ctx.ellipse(Math.abs(u) * w, Math.abs(v) * h, r * 1.5, r, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (c.marks === "bars") {
    ctx.lineCap = "round";
    for (const [width, colour] of [
      [0.036, c.mark],
      [0.014, "rgba(20,8,4,0.35)"],
    ] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = w * width;
      for (let i = 0; i < 7; i++) {
        const x = w * (0.04 + i * 0.15);
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h * 0.5, 0);
        ctx.stroke();
      }
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const x = w * (0.16 + i * 0.115);
      const y = h * (0.42 + 0.16 * Math.sin(i * 2.4));
      const g = ctx.createRadialGradient(x, y, 0, x, y, w * 0.085);
      g.addColorStop(0, c.mark);
      g.addColorStop(1, "rgba(120,48,12,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 0.1, y - w * 0.1, w * 0.2, w * 0.2);
    }
  }
  // browner towards the edge, where the pan and the bars press
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 2, h / 2);
  const rim = ctx.createRadialGradient(0, 0, 0.35, 0, 0, 0.98);
  rim.addColorStop(0, "rgba(120,52,12,0)");
  rim.addColorStop(1, "rgba(120,52,12,0.5)");
  ctx.fillStyle = rim;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  // a little hot shine
  const shine = ctx.createRadialGradient(w * 0.36, h * 0.32, 0, w * 0.36, h * 0.32, w * 0.24);
  shine.addColorStop(0, "rgba(255,236,196,0.34)");
  shine.addColorStop(1, "rgba(255,236,196,0)");
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
