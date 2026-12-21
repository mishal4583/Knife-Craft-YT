import Phaser from "phaser";
import {
  BOARD_SIGNATURES,
  KNIFE_SIGNATURES,
  MAX_PARTICLES,
  MOMENT,
  TIER,
  VISUAL,
  signatureTier,
  type SigAmbient,
  type SigLayer,
  type SigTex,
  type SigTier,
  type Signature,
} from "../config/signatureFx";
import type { BoardQuad } from "../textures/boardTexture";

/**
 * THE SIGNATURE EFFECTS' RENDERER (developer 2026-12-21; the data, tiers and colours are in config/signatureFx.ts, the plan in
 * docs/planning/SIGNATURE-EFFECTS-PLAN-2026-12-21.md). Each cut draws the equipped board's signature and the equipped knife's signature as small pieces that fly, fall,
 * rise or widen, ON TOP of the old effects (knifeFx.ts, cutStage.ts), which are untouched. Premium boards also let their own light drift along the board's edge while you cut.
 * The shapes are painted once into white canvases and tinted per piece. Presentation only: nothing here moves a knife, a cut or the save, and a reduced-motion player gets none of it
 * (like the other effects). At most MAX_PARTICLES live at once.
 */

/** Above the food (20) and the stage's swirls (13), under the knife's own glow (31). */
const DEPTH = { PIECE: 29, AMBIENT: 13.4 } as const;

type Piece = {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  rot: number;
  vr: number;
  age: number;
  life: number;
  delay: number;
  s0: number;
  grow: number;
  a0: number;
  sway: number;
  phase: number;
  face: boolean;
};

const R = (a: number, b: number) => Phaser.Math.FloatBetween(a, b);

/** Base size of each painted shape (its longest side, px); a piece is scaled from this to its own `size`. */
const BASE: Record<SigTex, number> = {
  chip: 32,
  leaf: 48,
  slab: 64,
  orb: 64,
  bubble: 48,
  ring: 128,
  wave: 128,
  shard: 48,
  streak: 96,
  line: 96,
  seed: 24,
  cloud: 96,
  drop: 24,
};

function paintShape(tex: SigTex, ctx: CanvasRenderingContext2D, s: number, h: number): void {
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  const cx = s / 2;
  const cy = h / 2;
  switch (tex) {
    case "chip": {
      ctx.beginPath();
      ctx.moveTo(2, h * 0.3);
      ctx.lineTo(s * 0.72, 2);
      ctx.lineTo(s - 2, h * 0.62);
      ctx.lineTo(s * 0.34, h - 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(30,15,5,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.moveTo(2, h * 0.3);
      ctx.lineTo(s * 0.34, h - 2);
      ctx.lineTo(s - 2, h * 0.62);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "leaf": {
      ctx.beginPath();
      ctx.moveTo(2, cy);
      ctx.quadraticCurveTo(s * 0.45, 0, s - 2, cy);
      ctx.quadraticCurveTo(s * 0.45, h, 2, cy);
      ctx.fill();
      ctx.strokeStyle = "rgba(30,15,5,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, cy);
      ctx.lineTo(s * 0.86, cy);
      ctx.stroke();
      break;
    }
    case "slab": {
      const r = h / 2;
      ctx.beginPath();
      ctx.roundRect(1, 1, s - 2, h - 2, r);
      ctx.fill();
      ctx.strokeStyle = "rgba(30,15,5,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(r, h * 0.55, s - r * 2, h * 0.3);
      break;
    }
    case "orb":
    case "cloud": {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, s / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(tex === "orb" ? 0.35 : 0.2, "rgba(255,255,255,0.7)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, h);
      break;
    }
    case "bubble": {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, s / 2 - 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath();
      ctx.ellipse(cx - s * 0.17, cy - s * 0.2, s * 0.1, s * 0.06, -0.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "ring": {
      const g = ctx.createRadialGradient(cx, cy, s * 0.38, cx, cy, s / 2 - 1);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.55, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, h);
      break;
    }
    case "wave": {
      // a rippled ring, like the pattern in watered steel
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        const rr = s * 0.4 + Math.sin(a * 7) * s * 0.035;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        const rr = s * 0.3 + Math.sin(a * 7 + 1.4) * s * 0.03;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
    case "shard": {
      ctx.beginPath();
      ctx.moveTo(cx, 1);
      ctx.lineTo(s - 6, h * 0.78);
      ctx.lineTo(cx - 3, h - 1);
      ctx.lineTo(6, h * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.moveTo(cx, 1);
      ctx.lineTo(cx - 3, h - 1);
      ctx.lineTo(6, h * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, 1);
      ctx.lineTo(s - 6, h * 0.78);
      ctx.stroke();
      break;
    }
    case "streak": {
      const g = ctx.createLinearGradient(0, 0, s, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.7, "rgba(255,255,255,0.9)");
      g.addColorStop(1, "rgba(255,255,255,1)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(s * 0.8, 0);
      ctx.lineTo(s, cy);
      ctx.lineTo(s * 0.8, h);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "line": {
      const g = ctx.createLinearGradient(0, 0, s, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(0, h * 0.2, s, h * 0.6, h * 0.3);
      ctx.fill();
      break;
    }
    case "seed": {
      ctx.beginPath();
      ctx.ellipse(cx, cy, s / 2 - 1, h / 2 - 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(30,15,5,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();

      break;
    }
    case "drop": {
      ctx.beginPath();
      ctx.arc(cx, cy, s / 2 - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(30,15,5,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(cx - s * 0.18, cy - s * 0.18, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

/** A short height for shapes that are not square. */
const HEIGHT: Partial<Record<SigTex, number>> = {
  chip: 20,
  leaf: 26,
  slab: 10,
  shard: 64,
  streak: 12,
  line: 8,
  seed: 14,
};

export class SignatureFx {
  private pieces: Piece[] = [];
  private board: Signature | null = null;
  private knife: Signature | null = null;
  private boardTier: SigTier = 1;
  private knifeTier: SigTier = 1;
  private ambientDebt = 0;

  constructor(
    private scene: Phaser.Scene,
    private reduced: () => boolean,
  ) {}

  /** The equipped board and knife (their ids and prices; an unknown id has no signature, never an error). */
  setItems(board: { id: string; price: number }, knife: { id: string; price: number }): void {
    this.board = (BOARD_SIGNATURES as Record<string, Signature>)[board.id] ?? null;
    this.knife = (KNIFE_SIGNATURES as Record<string, Signature>)[knife.id] ?? null;
    this.boardTier = signatureTier(board.price);
    this.knifeTier = signatureTier(knife.price);
  }

  /** The knife's three colours for its afterimage (null = the old plain ones). */
  knifeGhostColor(): number | null {
    return this.knife && this.knifeTier >= 2 ? this.knife.palette[1] : null;
  }

  /** A painted shape, made once per scene. */
  private texture(tex: SigTex): string {
    const key = `kc-sig-${tex}`;
    const t = this.scene.textures;
    if (!t.exists(key)) {
      const s = BASE[tex];
      const h = HEIGHT[tex] ?? s;
      const canvas = t.createCanvas(key, s, h);
      const ctx = canvas?.getContext();
      if (ctx) {
        paintShape(tex, ctx, s, h);
        canvas?.refresh();
      }
    }
    return key;
  }

  private spawn(
    layer: Pick<SigLayer, "tex" | "colors" | "add" | "face" | "grow" | "sway" | "spin">,
    x: number,
    y: number,
    o: {
      speed: number;
      angle: number;
      g: number;
      life: number;
      size: number;
      alpha: number;
      delay: number;
      depth?: number;
    },
  ): void {
    if (this.pieces.length >= MAX_PARTICLES) return;
    const key = this.texture(layer.tex);
    const img = this.scene.add
      .image(x, y, key)
      .setDepth(o.depth ?? DEPTH.PIECE)
      .setVisible(false);
    const color = layer.colors[Math.floor(Math.random() * layer.colors.length)]!;
    img.setTint(color);
    if (layer.add) img.setBlendMode(Phaser.BlendModes.ADD);
    const a = Phaser.Math.DegToRad(o.angle);
    const s0 = o.size / BASE[layer.tex];
    img.setScale(s0);
    this.pieces.push({
      img,
      x,
      y,
      vx: Math.cos(a) * o.speed,
      vy: Math.sin(a) * o.speed,
      g: o.g,
      rot: layer.face ? a : R(0, Math.PI * 2),
      vr: Phaser.Math.DegToRad(R(-(layer.spin ?? 0), layer.spin ?? 0)),
      age: -o.delay,
      life: o.life,
      delay: o.delay,
      s0,
      grow: layer.grow ?? 1,
      a0: o.alpha,
      sway: layer.sway ?? 0,
      phase: R(0, Math.PI * 2),
      face: !!layer.face,
    });
  }

  private emit(
    sig: Signature,
    tier: SigTier,
    at: { x: number; y: number },
    mult: number,
    last: boolean,
    turn: number,
  ): void {
    const T = TIER[tier];
    // the impact: a soft bloom of the material's own colour, so each item is told apart at once
    this.spawn({ tex: "orb", colors: [sig.palette[0]], add: true, grow: 1.5 }, at.x, at.y, {
      speed: 0,
      angle: 0,
      g: 0,
      life: 380,
      size: tier >= 3 ? 170 : tier >= 2 ? 140 : 115,
      alpha: 0.3,
      delay: 0,
    });
    for (const L of sig.layers) {
      if ((L.minTier ?? 1) > tier) continue;
      const n = L.n <= 1 ? 1 : Math.max(1, Math.round(L.n * T.count * mult));
      for (let i = 0; i < n; i++) {
        const sp = (L.spread ?? 0) * VISUAL.spread;
        const ang = R(L.angle[0], L.angle[1]) + (L.alongCut ? turn : 0);
        this.spawn(L, at.x + R(-sp, sp), at.y + R(-sp * 0.6, sp * 0.6), {
          speed: R(L.speed[0], L.speed[1]) * VISUAL.speed,
          angle: ang,
          g: L.gravity,
          life: R(L.life[0], L.life[1]) * T.life,
          size: R(L.size[0], L.size[1]) * VISUAL.size,
          alpha: L.alpha ?? 1,
          delay: L.delay ?? 0,
        });
      }
    }
    // A premium item rings once more on a step's last cut.
    if (last && T.lastRing) {
      this.spawn({ tex: "ring", colors: [sig.palette[2]], add: true, grow: 3.4 }, at.x, at.y, {
        speed: 0,
        angle: 0,
        g: 0,
        life: 720,
        size: 44,
        alpha: 0.75,
        delay: 90,
      });
    }
  }

  /** One cut landed at `at` (scene px): both signatures answer it. A perfect cut and a step's last cut draw more. */
  onCut(
    at: { x: number; y: number },
    m: { perfect: boolean; last: boolean; axis: "h" | "v" },
  ): void {
    if (this.reduced()) return;
    const mult = m.last ? MOMENT.last : m.perfect ? MOMENT.perfect : 1;
    // a seam across the food is vertical for a "v" cut: pieces that run ALONG the cut turn to follow it
    const turn = m.axis === "v" ? -90 : 0;
    if (this.board) this.emit(this.board, this.boardTier, at, mult, m.last, turn);
    if (this.knife) this.emit(this.knife, this.knifeTier, at, mult, m.last, turn);
  }

  /** Every frame while cutting: moves the pieces and, on a premium board, lets its own light drift along the edge. */
  update(delta: number, quad: BoardQuad): void {
    const dt = Math.min(delta, 50) / 1000;
    if (!this.reduced()) this.ambient(dt, quad);
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i]!;
      p.age += dt * 1000;
      if (p.age < 0) continue;
      if (p.age >= p.life) {
        p.img.destroy();
        this.pieces.splice(i, 1);
        continue;
      }
      const k = p.age / p.life;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const sway = p.sway ? Math.sin(p.phase + p.age / 260) * p.sway : 0;
      p.rot = p.face ? (p.vx || p.vy ? Math.atan2(p.vy, p.vx) : p.rot) : p.rot + p.vr * dt;
      const fadeIn = Math.min(1, p.age / 60);
      const fadeOut = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
      p.img
        .setVisible(true)
        .setPosition(p.x + sway, p.y)
        .setRotation(p.rot)
        .setScale(p.s0 * (1 + (p.grow - 1) * k))
        .setAlpha(p.a0 * fadeIn * fadeOut);
    }
  }

  /** A premium board's own light along the board's edge: tier 3 plenty, tier 2 a little, tier 1 none. */
  private ambient(dt: number, q: BoardQuad): void {
    const A: SigAmbient | undefined = this.board?.ambient;
    const rate = A ? A.rate * TIER[this.boardTier].ambient : 0;
    if (!A || rate <= 0 || q.xt1 <= q.xt0) return;
    this.ambientDebt += rate * dt;
    while (this.ambientDebt >= 1) {
      this.ambientDebt -= 1;
      // a point along the board's rim: its sides or its front edge
      const side = Math.random();
      let x: number;
      let y: number;
      if (side < 0.34) {
        const u = Math.random();
        x = q.xt0 + (q.xb0 - q.xt0) * u;
        y = q.yt + (q.yb - q.yt) * u;
      } else if (side < 0.68) {
        const u = Math.random();
        x = q.xt1 + (q.xb1 - q.xt1) * u;
        y = q.yt + (q.yb - q.yt) * u;
      } else {
        x = q.xb0 + (q.xb1 - q.xb0) * Math.random();
        y = q.yb - R(0, 8);
      }
      this.spawn({ tex: A.tex, colors: A.colors, add: true, grow: 0.7, sway: 6, spin: 0 }, x, y, {
        speed: A.rise,
        angle: -90,
        g: 0,
        life: R(A.life[0], A.life[1]),
        size: R(A.size[0], A.size[1]) * VISUAL.size,
        alpha: A.alpha,
        delay: 0,
        depth: DEPTH.AMBIENT,
      });
    }
  }

  reset(): void {
    for (const p of this.pieces) p.img.destroy();
    this.pieces = [];
    this.ambientDebt = 0;
  }

  destroy(): void {
    this.reset();
  }
}
