/**
 * WHAT IS WET ON THE STOVE (developer 2026-12-27, "fix the oil, water and everything in the pot properly"): the water, stock, sauce or frying oil that fills a pot, the film of oil, butter
 * or sauce on the bottom of a pan, and the stream that pours in. Looks only; drawn by stoveDraw.ts.
 *
 * A pot's liquid is the pot's own round, lower down: it touches the wall all round, and the front rim hides its near edge. (Before, a smaller oval floated in the middle of the pot.)
 */
import type { BasicId, Liquid } from "@/game/cooking/cookLine";

export type Oval = { cx: number; cy: number; rx: number; ry: number };
type Rgb = readonly [number, number, number];
type Ctx = CanvasRenderingContext2D;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (p: number) => 1 - (1 - p) ** 3;
const css = (c: Rgb, a: number, lift = 0) =>
  `rgba(${c.map((v) => Math.round(clamp(v + lift, 0, 255))).join(",")},${clamp(a)})`;
export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
/** The same "random" number for the same thing every time (0-1). */
const noise = (a: number, b: number, c = 0): number => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** `body`: its colour; `solid`: how little of the pot shows through it; `thick`: a sauce, which moves and bubbles slowly and looks the same cold. */
const LIQUIDS: Readonly<Record<Liquid, { body: Rgb; solid: number; thick?: true }>> = {
  water: { body: [150, 180, 186], solid: 0.5 },
  broth: { body: [206, 138, 44], solid: 0.82 },
  oil: { body: [222, 160, 30], solid: 0.74 },
  tomato: { body: [198, 52, 24], solid: 1, thick: true },
  curry: { body: [222, 142, 30], solid: 1, thick: true },
  green: { body: [164, 178, 84], solid: 1, thick: true },
  carrot: { body: [236, 128, 24], solid: 1, thick: true },
  cream: { body: [240, 218, 170], solid: 1, thick: true },
};

const path = (ctx: Ctx, o: Oval, k = 1) => {
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, o.rx * k, o.ry * k, 0, 0, Math.PI * 2);
};

/** The liquid's surface in a pot with this inside, filled up to `level` (0-1): the same round as the rim, further down. */
export function surfaceOf(mouth: Oval, level: number): Oval {
  const down = mouth.ry * (0.98 - 0.6 * level);
  // (a little smaller further down: the pot is seen from above)
  const k = 0.95 + 0.04 * level;
  return { cx: mouth.cx, cy: mouth.cy + down, rx: mouth.rx * k, ry: mouth.ry * k };
}
/** Where food floats: the part of the surface that is not behind the front rim. */
export const afloat = (mouth: Oval, level: number): Oval => ({
  cx: mouth.cx,
  cy: mouth.cy + mouth.ry * (0.42 - 0.2 * level),
  rx: mouth.rx * (0.66 + 0.06 * level),
  ry: mouth.ry * (0.36 + 0.1 * level),
});

/** One bubble: a clear dome with a light rim and a glint; in a sauce a blister of the sauce itself. */
function bubble(ctx: Ctx, x: number, y: number, r: number, c: Rgb, thick: boolean, a: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = css(c, a * (thick ? 0.85 : 0.28), thick ? 16 : 60);
  ctx.fill();
  ctx.lineWidth = Math.max(0.7, r * 0.16);
  ctx.strokeStyle = css(c, a * (thick ? 0.6 : 0.5), thick ? -60 : -70);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.72, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255,253,244,${a * (thick ? 0.45 : 0.85)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.86, r * 0.6, 0, Math.PI * 1.08, Math.PI * 1.62);
  ctx.stroke();
}

/** A soft patch of light. */
function glint(ctx: Ctx, x: number, y: number, rx: number, ry: number, a: number) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(255,251,234,${a})`);
  g.addColorStop(0.45, `rgba(255,248,222,${a * 0.5})`);
  g.addColorStop(1, "rgba(255,248,222,0)");
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** Two paintings of one liquid, cold and hot: the one runs into the other as it warms up (0-1). */
export type Looks = {
  cold?: HTMLImageElement | undefined;
  hot?: HTMLImageElement | undefined;
  /** Butter's foam, over whatever is in the pan already. */
  foam?: HTMLImageElement | undefined;
};

export type Surface = {
  picture: HTMLImageElement | undefined;
  /** Clear liquids (water, frying oil): only the light on them is painted, and the liquid shows through. */
  looks?: Looks;
  liquid: Liquid;
  /** The inside of the pot at its rim, and how full it is (0-1). */
  mouth: Oval;
  level: number;
  t: number;
  /** 0 cold, 1 on the boil. */
  heat: number;
  /** How far it has been stirred round. */
  stir: number;
  calm: boolean;
  /** Fading in over another (stock that becomes a cream soup). */
  alpha?: number;
  /** Not in a pot: exactly this round (the soup on the plate). */
  at?: Oval;
};

/** The window on clear oil: clean curved strokes that follow its far edge, thin at both ends; they slide a little as it heats. */
function windowLight(
  ctx: Ctx,
  o: Oval,
  k: number,
  a: number,
  t: number,
  heat: number,
  calm: boolean,
) {
  for (const [from, to, r, wide, light] of [
    [-2.62, -1.86, 0.8, 0.075, 0.8],
    [-1.74, -1.6, 0.8, 0.055, 0.6],
    [-0.98, -0.6, 0.78, 0.05, 0.5],
  ] as const) {
    const slide = calm ? 0 : Math.sin(t / (2600 - 1200 * heat) + from) * (0.03 + 0.05 * heat);
    ctx.beginPath();
    for (let n = 0; n <= 32; n++) {
      const side = n <= 16 ? n / 16 : (32 - n) / 16;
      const at = from + slide + (to - from) * side;
      const q = k * (r + (n <= 16 ? 0.5 : -0.5) * wide * Math.sin(side * Math.PI) ** 0.7);
      ctx.lineTo(o.cx + Math.cos(at) * o.rx * q, o.cy + Math.sin(at) * o.ry * q);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(255,252,232,${light * a})`;
    ctx.fill();
  }
}

/** The liquid in a pot. The pot's mouth must be the clip already: it is what hides the near edge. */
export function drawSurface(ctx: Ctx, s: Surface) {
  const look = LIQUIDS[s.liquid];
  const o = s.at ?? surfaceOf(s.mouth, s.level);
  const { body, thick = false } = look;
  const seen = clamp(s.level * 4) * (s.alpha ?? 1);
  ctx.save();
  // the wall is a little darker just over the waterline
  ctx.strokeStyle = `rgba(28,16,6,${0.32 * seen})`;
  ctx.lineWidth = o.ry * 0.09;
  path(ctx, { ...o, cy: o.cy - o.ry * 0.035 });
  ctx.stroke();

  path(ctx, o);
  ctx.clip();
  // deeper at the back, where the wall is mirrored in it, lighter towards the cook
  const depth = ctx.createLinearGradient(0, o.cy - o.ry, 0, s.mouth.cy + s.mouth.ry);
  depth.addColorStop(0, css(body, look.solid + 0.1, -62));
  depth.addColorStop(0.3, css(body, look.solid, -18));
  depth.addColorStop(1, css(body, look.solid, 14));
  ctx.globalAlpha = seen;
  ctx.fillStyle = depth;
  ctx.fillRect(o.cx - o.rx, o.cy - o.ry, o.rx * 2, o.ry * 2);
  // frying oil is the same clear gold as a spoon of oil: calm while it is cold, and the painted froth only plays on it once it is hot
  const gold = s.liquid === "oil";
  if (gold) {
    const deep = ctx.createRadialGradient(0, 0.15, 0.1, 0, 0, 1.05);
    deep.addColorStop(0, "rgba(204,118,6,.62)");
    deep.addColorStop(0.6, "rgba(224,146,14,.5)");
    deep.addColorStop(1, "rgba(250,190,52,.4)");
    ctx.save();
    ctx.translate(o.cx, o.cy);
    ctx.scale(o.rx, o.ry);
    ctx.fillStyle = deep;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  if (s.looks) {
    const { cold, hot } = s.looks;
    const fry = clamp((s.heat - 0.35) / 0.6);
    for (const [im, show] of [
      [cold, (hot ? 1 - fry : 1) * (gold ? 0.14 : 1)],
      [hot, fry * (gold ? 0.42 : 1)],
    ] as const) {
      if (!im || show <= 0) continue;
      ctx.save();
      ctx.globalAlpha = seen * show;
      ctx.translate(o.cx, o.cy);
      ctx.scale(o.rx, o.ry);
      if (!s.calm) ctx.rotate(Math.sin(s.t / 1900) * 0.05 * s.heat + s.stir);
      ctx.drawImage(im, -1, -1, 2, 2);
      ctx.restore();
    }
  }
  if (s.picture) {
    // the painting (it is painted on the boil: a thin liquid shows it only as it heats up), turned in its own plane by the heat and the spoon
    const show = thick ? 1 : 0.16 + 0.74 * s.heat;
    const sway = s.calm ? 0 : Math.sin(s.t / 2300) * 0.07 * s.heat;
    ctx.save();
    ctx.globalAlpha = seen * show;
    ctx.translate(o.cx, o.cy);
    ctx.scale(o.rx * 1.05, o.ry * 1.05);
    ctx.rotate(sway + s.stir);
    ctx.drawImage(s.picture, -1, -1, 2, 2);
    ctx.restore();
  }
  // the light of the room on it
  ctx.globalAlpha = s.looks ? 0 : seen; // (it is in the painting)
  for (const [u, v, w, h, a] of [
    [-0.5, -0.36, 0.3, 0.09, 0.42],
    [0.34, -0.5, 0.26, 0.07, 0.26],
    [0.1, 0.12, 0.3, 0.06, 0.14],
  ] as const) {
    const slide = s.calm ? 0 : Math.sin(s.t / 1500 + u * 7) * 0.03;
    glint(
      ctx,
      o.cx + (u + slide) * o.rx,
      o.cy + v * o.ry,
      w * o.rx,
      h * o.ry * 1.5,
      thick ? a * 0.5 : a,
    );
  }
  ctx.globalAlpha = seen;
  if (gold) windowLight(ctx, o, 1, 0.9, s.t, s.heat, s.calm);
  // on the boil: bubbles rise, swell and burst
  if (s.heat > 0.55 && !s.calm) {
    const strong = (s.heat - 0.55) / 0.45;
    const n = Math.round((thick ? 9 : 26) * strong);
    const beat = thick ? 1500 : 760;
    for (let i = 0; i < n; i++) {
      const p = s.t / beat + noise(i, 31) * 7;
      const life = p % 1;
      const turn = Math.floor(p);
      const a = noise(i, turn, 32) * Math.PI * 2;
      const r = Math.sqrt(noise(i, turn, 33)) * 0.86;
      const size = o.rx * (0.014 + noise(i, turn, 34) * (thick ? 0.03 : 0.026));
      bubble(
        ctx,
        o.cx + Math.cos(a) * r * o.rx,
        o.cy - o.ry * 0.16 + Math.sin(a) * r * o.ry * 0.8,
        size * ease(clamp(life * 1.7)),
        body,
        thick,
        life > 0.86 ? (1 - life) / 0.14 : 1,
      );
    }
  }
  // where it meets the wall: a thin bright line, and the shade of the wall inside it
  ctx.globalAlpha = seen;
  ctx.strokeStyle = `rgba(24,12,4,${thick ? 0.3 : 0.24})`;
  ctx.lineWidth = o.ry * 0.17;
  path(ctx, o);
  ctx.stroke();
  ctx.strokeStyle = css(body, thick ? 0.6 : 0.42, 74);
  ctx.lineWidth = Math.max(1, o.ry * 0.028);
  path(ctx, o, 0.992);
  ctx.stroke();
  ctx.restore();
  if (s.at) return;
  // the front rim's own shade on it
  ctx.save();
  ctx.strokeStyle = `rgba(24,12,4,${0.3 * seen})`;
  ctx.lineWidth = s.mouth.ry * 0.12;
  ctx.beginPath();
  ctx.ellipse(s.mouth.cx, s.mouth.cy, s.mouth.rx, s.mouth.ry, 0, Math.PI * 0.06, Math.PI * 0.94);
  ctx.stroke();
  ctx.restore();
}

/** The colour of a pot's liquid, for what is half under it. */
export const bodyOf = (liquid: Liquid): Rgb => LIQUIDS[liquid].body;
/** How much of a piece's foot the liquid hides. */
export const hides = (liquid: Liquid): number =>
  LIQUIDS[liquid].thick ? 0.95 : liquid === "water" ? 0.62 : 0.8;

/** A piece `w` wide at (x, y) lies IN the liquid: its foot is under, with a light line where it comes out. */
export function sink(ctx: Ctx, x: number, y: number, w: number, c: Rgb, hide: number) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, css(c, hide));
  g.addColorStop(0.62, css(c, hide * 0.8));
  g.addColorStop(1, css(c, 0));
  ctx.save();
  ctx.translate(x, y + w * 0.34);
  ctx.scale(w * 0.6, w * 0.24);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  ctx.strokeStyle = css(c, hide * 0.55, 90);
  ctx.lineWidth = Math.max(0.8, w * 0.022);
  ctx.beginPath();
  ctx.ellipse(x, y + w * 0.2, w * 0.36, w * 0.12, 0, 0.35, Math.PI - 0.35);
  ctx.stroke();
}

/** Rings where something falls in; `age` 0-1. */
export function drawRipple(ctx: Ctx, x: number, y: number, r: number, age: number, c: Rgb) {
  if (age <= 0 || age >= 1) return;
  for (const lag of [0, 0.24]) {
    const p = clamp((age - lag) / (1 - lag));
    if (p <= 0) continue;
    ctx.strokeStyle = css(c, 0.7 * (1 - p), 84);
    ctx.lineWidth = Math.max(1, r * 0.07 * (1 - p * 0.5));
    ctx.beginPath();
    ctx.ellipse(x, y, r * (0.2 + p * 0.8), r * (0.2 + p * 0.8) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Cream, coconut milk or yogurt poured into a sauce: a swirl that is slowly stirred in and leaves the sauce paler. `age` in ms. */
export function drawSwirl(
  ctx: Ctx,
  mouth: Oval,
  level: number,
  c: Rgb,
  age: number,
  calm: boolean,
) {
  const o = afloat(mouth, level);
  const grow = ease(clamp(age / 900));
  if (grow <= 0) return;
  const left = 1 - 0.72 * clamp((age - 1200) / 3600);
  ctx.save();
  // what is stirred in already
  const veil = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  veil.addColorStop(0, css(c, 0.58 * grow));
  veil.addColorStop(0.7, css(c, 0.44 * grow));
  veil.addColorStop(1, css(c, 0));
  ctx.save();
  ctx.translate(o.cx, o.cy);
  ctx.scale(o.rx * 1.45, o.ry * 2);
  ctx.fillStyle = veil;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const spin = calm ? 0 : age / 5200;
  for (const [wide, alpha] of [
    [0.2, 0.3],
    [0.11, 0.85],
  ] as const) {
    ctx.strokeStyle = css(c, alpha * left);
    ctx.beginPath();
    for (let n = 0; n <= 60; n++) {
      const p = (n / 60) * grow;
      const a = spin + p * Math.PI * 3.6;
      const r = 0.12 + p * 1.14;
      const x = o.cx + Math.cos(a) * r * o.rx;
      const y = o.cy + Math.sin(a) * r * o.ry;
      if (n) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.lineWidth = o.ry * wide;
    ctx.stroke();
  }
  ctx.restore();
}

/** What lies on the bottom of a pan: its colour, how solid it is, and how much of the bottom it covers. */
const FILMS: Partial<Record<BasicId, { c: Rgb; solid: number; size: number }>> = {
  oil: { c: [214, 148, 22], solid: 0.33, size: 0.96 },
  butter: { c: [246, 200, 92], solid: 0.62, size: 0.84 },
  sesameoil: { c: [168, 86, 22], solid: 0.6, size: 0.9 },
  soy: { c: [78, 36, 14], solid: 0.8, size: 0.94 },
  oyster: { c: [92, 44, 18], solid: 0.86, size: 0.94 },
  fishsauce: { c: [158, 88, 32], solid: 0.62, size: 0.92 },
  honey: { c: [226, 144, 30], solid: 0.72, size: 0.9 },
  vinegar: { c: [206, 168, 96], solid: 0.4, size: 0.92 },
  lemonjuice: { c: [240, 214, 110], solid: 0.4, size: 0.92 },
  miso: { c: [176, 114, 52], solid: 0.86, size: 0.94 },
  stock: { c: [206, 138, 44], solid: 0.8, size: 1 },
  cream: { c: [250, 234, 200], solid: 0.96, size: 1.02 },
  coconutmilk: { c: [252, 245, 228], solid: 0.97, size: 1.04 },
  yogurt: { c: [252, 248, 236], solid: 0.96, size: 1 },
};
export type Film = { c: Rgb; solid: number; size: number };

/** What has been poured into the pan so far, run together: the last thing in shows the most. */
export function filmOf(
  added: readonly { id: BasicId; at: number }[],
  t: number,
): (Film & { fresh: number }) | null {
  let film: (Film & { fresh: number }) | null = null;
  for (const { id, at } of added) {
    const f = FILMS[id];
    if (!f) continue;
    // (it runs out over the pan while the bottle is tipped; butter has to melt first)
    const p = id === "butter" ? clamp((t - at - 900) / 2600) : clamp((t - at - 220) / 720);
    if (p <= 0) continue;
    if (!film) film = { c: f.c, solid: f.solid, size: f.size * (0.35 + 0.65 * ease(p)), fresh: p };
    else
      film = {
        // (a dash of sauce only tints a pan full of milk)
        c: mix(film.c, f.c, p * f.solid * 0.95 * (film.solid > 0.9 ? 0.25 : 1)),
        solid: film.solid + (Math.max(film.solid, f.solid) - film.solid) * p,
        size: film.size + (Math.max(film.size, f.size) - film.size) * p,
        fresh: film.fresh,
      };
  }
  return film;
}

/** A puddle's outline: a round that runs a little further here and there. */
function puddle(ctx: Ctx, o: Oval, k: number, sway: number) {
  const at = (a: number) => {
    const r = k * (1 + 0.045 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 3 + 2.1 + sway));
    return [o.cx + Math.cos(a) * o.rx * r, o.cy + Math.sin(a) * o.ry * r] as const;
  };
  ctx.beginPath();
  for (let n = 0; n <= 48; n++) {
    const [x, y] = at((n / 48) * Math.PI * 2);
    if (n) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

/**
 * Oil, melted butter or sauce on the bottom of a pan (`floor`; the front rim hides its near edge). Oil is a POOL of clear gold: the pan shows through it, it is deepest and darkest in the
 * middle, it has the thin bright edge a liquid has where it meets the metal, the lit kitchen lies on it, and it shimmers once it is hot. (Two versions of 2026-12-29 were wrong: a yellow
 * disc of boiling oil, then loose streaks of light with no body and no edge, which "just float around".) A sauce covers the pan.
 */
export function drawFilm(
  ctx: Ctx,
  floor: Oval,
  film: Film,
  t: number,
  heat: number,
  calm: boolean,
  looks: Looks = {},
) {
  const { c, solid } = film;
  const sway = calm ? 0 : Math.sin(t / 1300) * 0.35 * heat;
  /** 0 clear oil, 1 a sauce that covers. */
  const covers = clamp((solid - 0.5) / 0.4);
  const clear = 1 - covers;
  const size = film.size;
  const milky = solid > 0.9;
  ctx.save();
  if (clear > 0) {
    // the metal is darker where the pool meets it
    ctx.lineWidth = floor.rx * 0.045;
    ctx.strokeStyle = `rgba(22,10,0,${0.34 * clear})`;
    puddle(ctx, floor, size * 1.012, sway);
    ctx.stroke();
  }
  puddle(ctx, floor, size, sway);
  ctx.clip();
  ctx.save();
  ctx.translate(floor.cx, floor.cy);
  ctx.scale(floor.rx * size, floor.ry * size);
  if (clear > 0) {
    // clear gold: thin at the edge, deep in the middle, and the pan is seen through it
    // (first the metal under it turns warm: gold over grey iron looks green)
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = `rgba(255,176,84,${0.85 * clear})`;
    ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
    ctx.restore();
    const deep = ctx.createRadialGradient(0, 0.1, 0.1, 0, 0, 1.05);
    deep.addColorStop(0, css(mix(c, [206, 118, 4], 0.7), solid * 1.6 * clear));
    deep.addColorStop(0.6, css(mix(c, [226, 148, 14], 0.7), solid * 1.5 * clear));
    deep.addColorStop(1, css(mix(c, [250, 190, 52], 0.7), solid * 1.3 * clear));
    ctx.fillStyle = deep;
    ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
    // the lit wall behind the stove lies on its far side
    const wall = ctx.createLinearGradient(0, -1, 0, 0.1);
    wall.addColorStop(0, `rgba(255,222,120,${0.4 * clear})`);
    wall.addColorStop(1, "rgba(255,212,100,0)");
    ctx.fillStyle = wall;
    ctx.fillRect(-1.1, -1.1, 2.2, 1.2);
  }
  if (covers > 0) {
    const g = ctx.createRadialGradient(-0.1, -0.16, 0.05, 0, 0, 1);
    const body = solid * covers;
    g.addColorStop(0, css(c, body, milky ? 4 : 20));
    g.addColorStop(0.7, css(c, body, 0));
    g.addColorStop(1, css(c, body * 0.9, -24));
    ctx.fillStyle = g;
    ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  }
  const { cold, hot, foam } = looks;
  if ((cold || hot || foam) && covers < 1) {
    const warm = clamp((heat - 0.25) / 0.6);
    for (const [im, show] of [
      // (the painted light only plays on the pool: it is not the pool)
      [cold, 0.2 * (1 - warm)],
      [hot, 0.42 * warm],
      [foam, cold ? 0.55 : 0.95],
    ] as const) {
      if (!im || show <= 0) continue;
      ctx.save();
      ctx.globalAlpha *= 0.88 * show * (1 - covers);
      // (the light slides over the oil as it heats)
      if (!calm) {
        ctx.rotate(Math.sin(t / 2100) * 0.07 * heat);
        ctx.scale(1 + 0.015 * Math.sin(t / 380) * heat, 1 + 0.03 * Math.sin(t / 460) * heat);
      }
      ctx.drawImage(im, -1, -1, 2, 2);
      ctx.restore();
    }
  }
  ctx.restore();
  if (clear > 0) {
    // the thin bright edge where it meets the metal, brightest on the far side
    const edge = ctx.createLinearGradient(
      0,
      floor.cy - floor.ry * size,
      0,
      floor.cy + floor.ry * 0.4,
    );
    edge.addColorStop(0, `rgba(255,240,178,${0.85 * clear})`);
    edge.addColorStop(1, `rgba(255,214,110,${0.35 * clear})`);
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(1.6, floor.rx * 0.026);
    puddle(ctx, floor, size * 0.995, sway);
    ctx.stroke();
    windowLight(ctx, floor, size, clear, t, heat, calm);
  }
  // the window's light on it: soft, and it slides as it heats
  {
    for (const [u, v, w, h, a] of [
      [-0.42, -0.4, 0.34, 0.13, 0.5],
      [0.3, -0.52, 0.24, 0.09, 0.3],
      [0.46, 0.3, 0.2, 0.08, 0.2],
    ] as const) {
      const slide = calm ? 0 : Math.sin(t / (2400 - 1100 * heat) + u * 5) * (0.02 + 0.05 * heat);
      glint(
        ctx,
        floor.cx + (u + slide) * floor.rx * size,
        floor.cy + v * floor.ry * size,
        w * floor.rx * size,
        h * floor.ry * size * 1.4,
        clear * a * 0.4 + covers * (milky ? a * 0.6 : a),
      );
    }
  }
  // hot: a few tiny bubbles, most of them near its edge
  if (heat >= 1 && !calm)
    for (let n = 0; n < 12; n++) {
      const p = t / 620 + noise(n, 51) * 5;
      const life = p % 1;
      const a = noise(n, Math.floor(p), 52) * Math.PI * 2;
      const r = size * (0.56 + noise(n, Math.floor(p), 53) * 0.3);
      bubble(
        ctx,
        floor.cx + Math.cos(a) * r * floor.rx,
        floor.cy + Math.sin(a) * r * floor.ry,
        floor.rx * (0.008 + 0.012 * noise(n, 54)) * ease(clamp(life * 2)),
        c,
        false,
        life > 0.8 ? (1 - life) * 5 : 1,
      );
    }
  ctx.restore();
}

/** The stream from the tipped bottle down to (x, y): round and clear, thinner as it falls. */
export function drawStream(
  ctx: Ctx,
  from: { x: number; y: number },
  to: { x: number; y: number },
  width: number,
  colour: string,
  clear: boolean,
  t: number,
) {
  const n = 18;
  const at = (p: number) => ({
    // (it leaves the bottle sideways and falls straight)
    x: from.x + (to.x - from.x) * (1 - (1 - p) ** 2.4),
    y: from.y + (to.y - from.y) * p ** 1.15,
    w: width * (0.5 - 0.2 * p + 0.05 * Math.sin(p * 11 - t / 60)),
  });
  const body = (k: number, side: number) => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const q = at(i / n);
      ctx.lineTo(q.x - q.w * k + q.w * side, q.y);
    }
    for (let i = n; i >= 0; i--) {
      const q = at(i / n);
      ctx.lineTo(q.x + q.w * k + q.w * side, q.y);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha *= clear ? 0.72 : 1;
  body(1, 0);
  ctx.fill();
  // dark on one side, light on the other: it is round
  ctx.fillStyle = "rgba(60,30,6,.24)";
  body(0.26, 0.7);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,248,.75)";
  body(0.2, -0.42);
  ctx.fill();
  ctx.restore();
}
