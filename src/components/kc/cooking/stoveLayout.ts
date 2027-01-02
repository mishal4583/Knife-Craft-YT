import { GRILL_SPOTS, type CookRecipe, type WareId } from "@/game/cooking/cookLine";

export type Box = { x: number; y: number; w: number; h: number };
type Oval = { cx: number; cy: number; rx: number; ry: number };
export type WareBox = {
  /** The grill, pan or wok picture. */
  art: Box;
  /** The burner it stands on (the grill has its own coals, the oven its own heat). */
  ring: Box | null;
  /** Where a heap of food lies. */
  bed: Oval;
  /** The inside of the pan: food is clipped to it. */
  mouth: Oval;
  /** Where it stands on the burner: a long handle reaches lower, down to the chef's hand. */
  foot: number;
  /** The end of its long handle, where the hand holds it (a pot and the grill have none: their middle). */
  grip: { x: number; y: number };
  /**
   * The lowest place inside, where oil and sauce gather. The pans are seen at a slant, so it lies near the front, and the front rim hides its near edge
   * (developer 2026-12-29: "it is not in the depth of the pot": it lay in the middle of the opening, that is, up on the back wall).
   */
  floor: Oval;
};
/**
 * The cooking line, back to front: the wall, the hob's flat top, its front with the knobs, the counter. They are the lines of the kitchen's painted picture
 * (scripts/make-cook-kitchens.py LINES), which is stretched a little between them to fit the window.
 */
export type Line = {
  /** The hob's far edge and near edge; then its front, down to its foot on the worktop. */
  back: number;
  edge: number;
  counter: number;
  /** The worktop's front edge: everything stands behind it, and the cabinets show under it (developer 2026-12-30: with no edge it looked like a floor). */
  front: number;
  /** The painted picture: how much it is scaled across, and where its left side is. */
  scale: number;
  left: number;
  /** The unlit burners beside the one in use: one or two a side, never a row of them (developer 2026-12-24, "reduce the count of stoves"). */
  spare: Box[];
};
export type StoveLayout = {
  guide: Box;
  wares: Partial<Record<WareId, WareBox>>;
  plate: Box;
  bell: Box;
  /** Where the buttons of the last touches stand, once the trays are empty (finishing.ts). */
  finish: Box;
  trays: Box[];
  /** The cloth under the plate. */
  mat: Box;
  line: Line;
  /** The grill and the oven stand on the worktop itself, with no hob in the room (developer 2026-12-28: "when grill is needed remove the stove"). */
  table: boolean;
  /** Beside the grill, a dish that needs a pan too has a small hob with one burner. */
  solo: Box | null;
};

/** Does this dish cook on the worktop (grill, oven), not on the kitchen's hob? */
export const onTable = (recipe: CookRecipe): boolean =>
  recipe.wares.some((w) => w === "grill" || w === "oven" || w === "fryer");
/** The painted room a dish is cooked in (public/cook/k<n>-...): with the kitchen's hob, or without it for the grill. */
export const roomOf = (recipe: CookRecipe, wide: boolean) =>
  `${onTable(recipe) ? "bare-" : ""}${wide ? "wide" : "tall"}` as const;
/** The small hob's picture (public/cook/k<n>-solo.webp): its shape, and its far edge, near edge and foot (scripts/make-cook-kitchens.py SOLO). */
export const SOLO = { ratio: 300 / 640, far: 0.03, near: 0.56, foot: 0.95 } as const;

/** The kitchens' pictures (public/cook/k<n>-wide, -tall): their size, their four lines (parts of the height), and how much of the width is hob. */
export const STATION = {
  wide: { w: 2200, h: 1188, lines: [0.4634, 0.5734, 0.6667, 0.9228], hob: [0.245, 0.775] },
  tall: { w: 1080, h: 2340, lines: [0.426, 0.545, 0.61, 0.9487], hob: [0, 1] },
} as const;
/** The finished dish's picture (scripts/make-cook-dishes.py): its size and where the plate's rim is in it. */
export const DISH = { w: 460, h: 400, cx: 230, cy: 226, rx: 214, ry: 158 } as const;
const PLATE_RATIO = DISH.ry / DISH.rx;
/** The cloth round the plate: how far it shows at each side and at the top, and its height (parts of the plate). */
const MAT = { side: 0.16, top: 0.06, h: 1.2 } as const;

/** Each picture's shape and where its inside is (parts of the picture, measured on public/cook). */
const ART: Record<
  WareId,
  {
    ratio: number;
    bed: number[];
    mouth: number[];
    floor?: number[];
    foot?: number;
    grip?: number[];
  }
> = {
  grill: { ratio: 460 / 720, bed: [0.5, 0.3, 0.32, 0.22], mouth: [0.5, 0.3, 0.36, 0.27] },
  // the pan and the wok have their long handle at the front, down to the chef (developer 2026-12-31; scripts/make-cook-hand-art.py)
  pan: {
    ratio: 392 / 612,
    bed: [0.3765, 0.43, 0.225, 0.136],
    mouth: [0.371, 0.321, 0.345, 0.294],
    // (the painted bottom: its far edge is the bright line)
    floor: [0.3765, 0.493, 0.277, 0.263],
    foot: 0.786,
    grip: [0.9, 0.86],
  },
  wok: {
    ratio: 380 / 712,
    bed: [0.4355, 0.465, 0.196, 0.107],
    mouth: [0.4355, 0.329, 0.344, 0.306],
    // (a bowl as deep as its outside shows, and oil that stands this wide reaches this far up)
    floor: [0.4355, 0.622, 0.261, 0.238],
    foot: 0.895,
    grip: [0.91, 0.84],
  },
  pot: {
    ratio: 392 / 620,
    bed: [0.5, 0.475, 0.24, 0.085],
    mouth: [0.5, 0.303, 0.365, 0.28],
    // (the painted bottom's far edge is the bright line at 0.34)
    floor: [0.5, 0.6, 0.32, 0.255],
  },
  // (its bath of oil; the basket hangs in it, its handle out over the front)
  fryer: {
    ratio: 0.9339,
    bed: [0.486, 0.4326, 0.2624, 0.0934],
    mouth: [0.486, 0.4178, 0.3741, 0.1868],
    grip: [0.486, 0.845],
  },
  oven: { ratio: 470 / 640, bed: [0.43, 0.6, 0.19, 0.05], mouth: [0.43, 0.52, 0.3, 0.25] },
};
const BURNER_RATIO = 250 / 520;
/** The flattest a burner may lie. */
const FLAT = 0.36;
/** Room over a pan for its dials: part of the pan's width, and never less than the smallest dial is high. */
const DIALS = 0.13;
const DIALS_MIN = 34;
/** A dial's radius over a pan `w` wide; its pill reaches 2.27 of them over the pan (stoveDraw). */
export const dialSize = (w: number) => Math.max(14, w * 0.036);

const inside = (art: Box, p: number[]): Oval => ({
  cx: art.x + art.w * p[0]!,
  cy: art.y + art.h * p[1]!,
  rx: art.w * p[2]!,
  ry: art.h * p[3]!,
});
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** One station, `x` to `x + w` on the worktop between `back` and `edge`; a pan may stand up over the back, as far as `top`. */
function station(
  ware: WareId,
  x: number,
  w: number,
  top: number,
  back: number,
  edge: number,
  wide: boolean,
): WareBox {
  const { ratio, bed, mouth, floor = bed, foot = 1, grip = mouth } = ART[ware];
  /** How high it stands over its foot, in its own widths. */
  const tall = ratio * foot;
  const depth = edge - back;
  const box = !(ware === "pan" || ware === "wok" || ware === "pot");
  const base = edge - depth * (box ? 0.08 : wide ? 0.3 : 0.22);
  // (the grill's dials lie on its food, every other one's over it)
  const pw =
    ware === "grill"
      ? Math.min(w, (base - top) / ratio)
      : Math.min(w, (base - top) / (tall + DIALS), (base - top - DIALS_MIN) / tall);
  const art = { x: x + (w - pw) / 2, y: base - pw * tall, w: pw, h: pw * ratio };
  const place = {
    art,
    foot: base,
    grip: { x: art.x + art.w * grip[0]!, y: art.y + art.h * grip[1]! },
    bed: inside(art, bed),
    mouth: inside(art, mouth),
    floor: inside(art, floor),
  };
  if (box) return { ...place, ring: null };
  // the burner shows all round the pan's foot; on a shallow hob it lies flatter
  const rw = Math.min(pw * (ware === "wok" ? 0.62 : 0.76), (depth * 0.88) / FLAT);
  const rh = Math.min(rw * BURNER_RATIO, depth * 0.88);
  const cx = art.x + art.w * mouth[0]!;
  const y = Math.min(base - rh * 0.6, edge - rh - depth * 0.04);
  return { ...place, ring: { x: cx - rw / 2, y, w: rw, h: rh } };
}

/** The grill or the oven, `w` wide at most, its feet on the worktop at `foot`. */
function standing(
  ware: "grill" | "oven" | "fryer",
  x: number,
  w: number,
  top: number,
  foot: number,
): WareBox {
  const { ratio, bed, mouth, grip } = ART[ware];
  const most =
    ware === "grill"
      ? (foot - top - 8) / ratio
      : Math.min((foot - top) / (ratio + DIALS), (foot - top - DIALS_MIN) / ratio);
  const aw = Math.min(w, most);
  const art = { x: x + (w - aw) / 2, y: foot - aw * ratio, w: aw, h: aw * ratio };
  const at = inside(art, mouth);
  return {
    art,
    foot,
    grip: grip
      ? { x: art.x + art.w * grip[0]!, y: art.y + art.h * grip[1]! }
      : { x: at.cx, y: at.cy },
    bed: inside(art, bed),
    mouth: at,
    floor: inside(art, bed),
    ring: null,
  };
}

/** The pan on its small hob: together `SOLO_PAN` pans wide (the hob reaches out a little on the left, the handle on the right). */
const SOLO_PAN = 1.145;
function panOnSolo(x: number, w: number, top: number, foot: number): { pan: WareBox; hob: Box } {
  const { mouth } = ART.pan;
  const tall = ART.pan.ratio * ART.pan.foot!;
  // hob as wide as the pan with its handle; its front and a part of its top are under the pan
  const deep = SOLO.near - SOLO.far;
  const under = SOLO.ratio * (SOLO.foot - SOLO.near + deep * 0.3);
  const pw = Math.min(
    w / SOLO_PAN,
    (foot - top) / (tall + DIALS + under),
    (foot - top - DIALS_MIN) / (tall + under),
  );
  const h = pw * SOLO.ratio;
  const hob = { x: x + (w - pw * SOLO_PAN) / 2, y: foot - h * SOLO.foot, w: pw, h };
  const back = hob.y + h * SOLO.far;
  const edge = hob.y + h * SOLO.near;
  return { hob, pan: station("pan", hob.x + pw * (0.5 - mouth[0]!), pw, top, back, edge, true) };
}

/** The unlit burners, `each` a side, spread evenly over the hob (`from` to `to`) left and right of the pans; none where there is no room for a whole one. */
function spareRings(
  hob: readonly [number, number],
  taken: Box[],
  back: number,
  edge: number,
  each: number,
): Box[] {
  const left = Math.min(...taken.map((b) => b.x));
  const right = Math.max(...taken.map((b) => b.x + b.w));
  const depth = edge - back;
  const out: Box[] = [];
  const sides = [
    [hob[0], left],
    [right, hob[1]],
  ] as const;
  // (never a tiny one squeezed in beside a pan)
  const fits = sides.map(([from, to]) =>
    Math.min(each, Math.floor(((to - from) * 0.86) / Math.max(90, depth * 0.76))),
  );
  // one pan in the middle: as many on its left as on its right
  const same = taken.length === 1 ? Math.min(...fits) : each;
  for (const [i, [from, to]] of sides.entries()) {
    const room = to - from;
    const n = Math.min(same, fits[i]!);
    if (n < 1) continue;
    const w = Math.min((room / n) * 0.86, (depth * 0.74) / FLAT, 190);
    const h = Math.min(w * BURNER_RATIO, depth * 0.74);
    for (let j = 0; j < n; j++)
      out.push({ x: from + (room * (j + 0.5)) / n - w / 2, y: edge - h - depth * 0.13, w, h });
  }
  return out;
}

/** Rings on each side of the pan, by kitchen: the first three stoves are small. */
export const ringsASide = (kitchen: number) => (kitchen > 3 ? 2 : 1);

export function stoveLayout(
  W: number,
  H: number,
  wide: boolean,
  recipe: CookRecipe,
  kitchen = 1,
): StoveLayout {
  const n = recipe.steps.length;
  const small = H < 680;
  /** Nothing to cook: the plate is the whole job, so it is big and in the middle. */
  const cold = recipe.wares.length === 0;
  const guide = wide
    ? {
        x: W / 2 - Math.min(W - 176, 960) / 2,
        y: 8,
        w: Math.min(W - 176, 960),
        h: H < 480 ? 62 : 80,
      }
    : { x: 10, y: small ? 58 : 66, w: W - 20, h: small ? 68 : 86 };
  const top = guide.y + guide.h + 6;

  // the worktop's front edge with a strip of the cabinets under it: as painted, less of them on a short window
  const pic = STATION[wide ? "wide" : "tall"];
  const [far, near, end, lip] = pic.lines;
  const front = Math.round(
    H - Math.min((1 - lip) * pic.h * (W / pic.w), H * (wide ? 0.085 : 0.05), 72),
  );

  // the worktop in front of the hob: the plate, the bell and the trays
  let trays: Box[];
  let plate: Box;
  let bell: Box;
  let counter: number;
  if (wide) {
    const deep = cold ? clamp(H * 0.48, 160, 410) : clamp(H * 0.29, 112, 250);
    counter = front - deep;
    const plateW = Math.min(W * (cold ? 0.38 : 0.22), (deep - 16) / (PLATE_RATIO * MAT.h));
    plate = {
      // (its cloth lies whole on the worktop)
      x: W - plateW * (1 + MAT.side) - 10,
      y: counter + (deep - plateW * PLATE_RATIO * MAT.h) / 2 + plateW * PLATE_RATIO * MAT.top,
      w: plateW,
      h: plateW * PLATE_RATIO,
    };
    const bw = clamp(deep * (cold ? 0.3 : 0.5), 60, 96);
    bell = { x: plate.x - plateW * MAT.side - bw - 6, y: counter + (deep - bw) / 2, w: bw, h: bw };
    const room = bell.x - 28;
    const trayW = Math.min(176, room / n);
    const trayH = Math.min(deep - 12, trayW * 0.95);
    const x0 = 14 + (room - trayW * n) / 2;
    trays = recipe.steps.map((_, i) => ({
      x: x0 + i * trayW,
      y: counter + (deep - trayH) / 2 + 2,
      w: trayW,
      h: trayH,
    }));
  } else {
    const cols = n <= 5 ? n : 4;
    const rows = Math.ceil(n / cols);
    const trayH = clamp(H * 0.1, 68, 100);
    const trayW = (W - 16) / cols;
    const y0 = front - rows * trayH - 4;
    trays = recipe.steps.map((_, i) => ({
      x: 8 + (i % cols) * trayW,
      y: y0 + Math.floor(i / cols) * trayH,
      w: trayW,
      h: trayH,
    }));
    const plateW = cold ? Math.min(W * 0.7, H * 0.4) : Math.min(W * 0.5, H * 0.22);
    const plateH = plateW * PLATE_RATIO;
    const px = cold ? Math.max(6, W * 0.42 - plateW / 2) : W * 0.44 - plateW / 2;
    plate = { x: px, y: y0 - plateH - (cold ? 26 : 8), w: plateW, h: plateH };
    const bw = clamp(plateH * 0.72, 64, 88);
    bell = {
      x: W - bw - (cold ? 8 : 18),
      y: plate.y + plateH * (cold ? 0.72 : 0.5) - bw * 0.45,
      w: bw,
      h: bw,
    };
    counter = plate.y - (cold ? 26 : 8);
  }

  // the painted kitchen behind it: its picture is as wide as the window, or wider when the wall would not reach the top; its lines follow
  const room = counter - top;
  let scale = W / pic.w;
  let edge = counter;
  let back = counter;
  for (let i = 0; i < 4; i++) {
    edge = counter - clamp((end - near) * pic.h * scale, 34, room * (small ? 0.2 : 0.24));
    // (a little deeper than painted: a pan needs room to stand)
    back =
      edge -
      clamp((near - far) * pic.h * scale * (wide ? 1.5 : 1.25), 60, room * (wide ? 0.42 : 0.6));
    scale = Math.max(W / pic.w, back / (far * pic.h));
  }
  const left = (W - pic.w * scale) / 2;
  const hob = [
    Math.max(4, left + pic.hob[0] * pic.w * scale),
    Math.min(W - 4, left + pic.hob[1] * pic.w * scale),
  ] as const;
  const across = hob[1] - hob[0];
  const wares: StoveLayout["wares"] = {};
  const [one, two] = recipe.wares;
  const table = onTable(recipe);
  let solo: Box | null = null;
  if (table) {
    // in the hob's place, their feet where its foot was
    const foot = edge + (counter - edge) * (wide ? 0.86 : 0.5);
    const box = recipe.wares.includes("grill")
      ? "grill"
      : recipe.wares.includes("fryer")
        ? "fryer"
        : "oven";
    if (two === "fryer") {
      const gap = wide ? W * 0.025 : 4;
      const a = standing("grill", 0, wide ? W * 0.31 : (W - gap - 8) * 0.56, top, foot);
      const b = standing("fryer", 0, wide ? W * 0.2 : (W - gap - 8) * 0.44, top, foot);
      const x = (W - a.art.w - gap - b.art.w) / 2;
      wares.grill = standing("grill", x, a.art.w, top, foot);
      wares.fryer = standing("fryer", x + a.art.w + gap, b.art.w, top, foot);
    } else if (!two) {
      const w = wide ? Math.min(W * 0.36, 640) : W * (box === "fryer" ? 0.66 : 0.88);
      wares[box] = standing(box, (W - w) / 2, w, top, foot);
    } else {
      const gap = wide ? W * 0.025 : 4;
      const gw = wide ? W * 0.31 : (W - gap - 8) * 0.49;
      const a = standing(box, 0, gw, top, foot);
      const b = panOnSolo(0, wide ? W * 0.33 : (W - gap - 8) * 0.51, top, foot);
      const bw = b.hob.w * SOLO_PAN;
      const x = (W - a.art.w - gap - bw) / 2;
      wares[box] = standing(box, x, a.art.w, top, foot);
      const set = panOnSolo(x + a.art.w + gap, bw, top, foot);
      wares.pan = set.pan;
      solo = set.hob;
    }
  } else if (one && !two) {
    const w = wide
      ? Math.min(W * 0.5, across * 0.72)
      : W * (one === "pot" ? 0.8 : one === "wok" ? 0.96 : 0.9);
    wares[one] = station(one, (W - w) / 2, w, top, back, edge, wide);
  } else if (one && two) {
    if (wide) {
      const gap = W * 0.02;
      const each = Math.min(W * 0.4, (across - gap) / 2);
      const a = station(one, 0, each, top, back, edge, wide);
      const b = station(two, 0, each, top, back, edge, wide);
      const x = (W - a.art.w - gap - b.art.w) / 2;
      wares[one] = station(one, x, a.art.w, top, back, edge, wide);
      wares[two] = station(two, x + a.art.w + gap, b.art.w, top, back, edge, wide);
    } else {
      // the pan's handle may reach over the edge of the screen's last few pixels, never its food
      const a = W * 0.5;
      wares[one] = station(one, 4, a, top, back, edge, wide);
      wares[two] = station(two, a + 1, W - a - 5, top, back, edge, wide);
    }
  }
  const pans = Object.values(wares).map((b) => b.art);
  const spare = table
    ? []
    : spareRings(
        hob,
        pans.length ? pans : [{ x: W / 2, y: 0, w: 0, h: 0 }],
        back,
        edge,
        wide ? ringsASide(kitchen) : 1,
      );
  const first = trays[0]!;
  const finish = wide
    ? { x: 14, y: counter + 6, w: bell.x - 28, h: front - counter - 10 }
    : { x: 8, y: first.y, w: W - 16, h: front - first.y - 2 };
  const mat = {
    x: plate.x - plate.w * MAT.side,
    y: plate.y - plate.h * MAT.top,
    w: plate.w * (1 + 2 * MAT.side),
    h: plate.h * MAT.h,
  };
  return {
    guide,
    wares,
    plate,
    bell,
    finish,
    trays,
    mat,
    line: { back, edge, counter, front, scale, left, spare },
    table,
    solo,
  };
}

/** The middle of a grill spot (two rows of two). */
export function grillSpot(box: WareBox, spot: number): { x: number; y: number } {
  const i = spot % GRILL_SPOTS;
  const row = Math.floor(i / 2);
  return {
    x: box.art.x + box.art.w * (0.5 + (i % 2 ? 1 : -1) * (row ? 0.175 : 0.165)),
    y: box.art.y + box.art.h * (row ? 0.425 : 0.2),
  };
}
