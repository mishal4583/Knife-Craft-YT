import Phaser from "phaser";
import { CUT_THEMES, NEON_BLUE, STAGE_LOOKS, stageHat, type CutThemeId } from "../config/cutThemes";
import type { BoardQuad } from "../textures/boardTexture";

/**
 * THE CUTTING STAGE (developer 2026-12-07; colours and timing in config/cutThemes.ts): the dressed-up board of a good run. A dark tint over the player's
 * own board, a glowing edge, two light swirls round the food, twinkles, leaf sprigs, and a ribbon behind the milestone word (with a chef's hat for a
 * main course). Everything is painted once into small canvases and then only faded, scaled and moved. Presentation only: no input, no rule reads it.
 */

/** Behind the food (20) and the guides (15); the ribbon sits over the knife (30). */
const DEPTH = { SHADE: 0.5, RIM: 3, SWIRL: 13, LEAF: 13.5, SPARK: 14, RIBBON: 36 } as const;
/** Room round the board for the edge light's blur, in scene px. */
const PAD = 40;
const SPARKS = 10;
/** Where the twinkles sit, as shares of the board (round the food, never on it). */
const SPARK_AT: readonly (readonly [number, number, number])[] = [
  [0.1, 0.22, 1],
  [0.9, 0.2, 0.9],
  [0.07, 0.68, 0.6],
  [0.93, 0.72, 1],
  [0.2, 0.9, 0.5],
  [0.8, 0.92, 0.6],
  [0.16, 0.46, 0.45],
  [0.85, 0.48, 0.55],
  [0.3, 0.08, 0.5],
  [0.7, 0.07, 0.45],
];

type Pt = readonly [number, number];

function roundedPath(ctx: CanvasRenderingContext2D, p: readonly Pt[], r: number): void {
  ctx.beginPath();
  ctx.moveTo((p[0]![0] + p[1]![0]) / 2, p[0]![1]);
  for (let i = 0; i < 4; i++) {
    const a = p[(i + 1) % 4]!;
    const b = p[(i + 2) % 4]!;
    ctx.arcTo(a[0], a[1], b[0], b[1], r);
  }
  ctx.closePath();
}

/** A pointed leaf from the origin along +x. */
function leaf(ctx: CanvasRenderingContext2D, len: number, wide: number, fill: string): void {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wide, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wide, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(60,35,10,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.08, 0);
  ctx.lineTo(len * 0.82, 0);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.stroke();
}

export class CutStage {
  private shade: Phaser.GameObjects.Image | null = null;
  private rim: Phaser.GameObjects.Image | null = null;
  private rimCore: Phaser.GameObjects.Image | null = null;
  private swirls: Phaser.GameObjects.Image | null = null;
  private sprigs: Phaser.GameObjects.Image[] = [];
  private sparks: Phaser.GameObjects.Image[] = [];
  private ribbon: Phaser.GameObjects.Container | null = null;
  private size = "";
  private theme: CutThemeId = "garden";
  private alpha = { shade: 0, rim: 0, swirl: 0, leaf: 0 };
  private kick = 0;

  /** `onRibbon` tells the screen when a ribbon is up, so the cut-progress dashes can step aside. */
  constructor(
    private scene: Phaser.Scene,
    private onRibbon: (up: boolean) => void = () => {},
  ) {}

  /** A canvas texture painted once (and again only when the board's size changes). */
  private paint(
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D) => void,
  ): string {
    const t = this.scene.textures;
    if (!t.exists(key)) {
      const tex = t.createCanvas(key, Math.ceil(w), Math.ceil(h));
      const ctx = tex?.getContext();
      if (ctx) {
        draw(ctx);
        tex?.refresh();
      }
    }
    return key;
  }

  /** The layers that follow the board's shape. */
  private build(q: BoardQuad): void {
    const key = [q.xt0, q.xt1, q.yt, q.xb0, q.xb1, q.yb].map(Math.round).join("-");
    if (key === this.size) return;
    this.clearBoardLayers();
    this.size = key;
    const left = Math.min(q.xt0, q.xb0);
    const bw = Math.max(q.xt1, q.xb1) - left;
    const bh = q.yb - q.yt;
    const w = bw + PAD * 2;
    const h = bh + PAD * 2;
    const x = (v: number) => v - left + PAD;
    const corner = bw * 0.045;
    const face: Pt[] = [
      [x(q.xt0), PAD],
      [x(q.xt1), PAD],
      [x(q.xb1), PAD + bh],
      [x(q.xb0), PAD + bh],
    ];
    const at = (img: Phaser.GameObjects.Image, depth: number) =>
      img
        .setOrigin(0, 0)
        .setPosition(left - PAD, q.yt - PAD)
        .setDepth(depth)
        .setAlpha(0)
        .setVisible(false);

    const shadeKey = this.paint(`kc-stage-shade-${key}`, w, h, (ctx) => {
      roundedPath(ctx, face, corner);
      ctx.fillStyle = "#fff";
      ctx.fill();
      // the middle stays a little lighter, under the food
      ctx.globalCompositeOperation = "destination-out";
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, bw * 0.55);
      g.addColorStop(0, "rgba(0,0,0,0.45)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    const rimKey = this.paint(`kc-stage-rim-${key}`, w, h, (ctx) => {
      ctx.shadowColor = "#fff";
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      for (const [blur, line] of [
        [30, 9],
        [14, 7],
        [6, 5],
      ] as const) {
        ctx.shadowBlur = blur;
        ctx.lineWidth = line;
        roundedPath(ctx, face, corner);
        ctx.stroke();
      }
    });
    const coreKey = this.paint(`kc-stage-core-${key}`, w, h, (ctx) => {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(2.5, bw * 0.007);
      roundedPath(ctx, face, corner);
      ctx.stroke();
    });
    const swirlKey = this.paint(`kc-stage-swirl-${key}`, w, h, (ctx) => {
      const cx = w / 2;
      const cy = h / 2;
      const rx = bw * 0.4;
      const ry = bh * 0.43;
      ctx.fillStyle = "#fff";
      ctx.shadowColor = "#fff";
      // a crescent: thick in the middle of its sweep, a point at both ends
      const crescent = (from: number, to: number, grow: number, thick: number, alpha: number) => {
        ctx.globalAlpha = alpha;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        const n = 40;
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          const a = from + (to - from) * k;
          const px = cx + Math.cos(a) * rx * grow;
          const py = cy + Math.sin(a) * ry * grow;
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        for (let i = n; i >= 0; i--) {
          const k = i / n;
          const a = from + (to - from) * k;
          const t = (thick * Math.sin(Math.PI * k)) / rx;
          ctx.lineTo(cx + Math.cos(a) * rx * (grow - t), cy + Math.sin(a) * ry * (grow - t));
        }
        ctx.closePath();
        ctx.fill();
      };
      const d = Math.PI / 180;
      crescent(110 * d, 255 * d, 1, bw * 0.022, 1);
      crescent(-70 * d, 75 * d, 1, bw * 0.022, 1);
      crescent(150 * d, 300 * d, 1.09, bw * 0.007, 0.7);
      crescent(-30 * d, 120 * d, 1.09, bw * 0.007, 0.7);
    });

    this.shade = at(this.scene.add.image(0, 0, shadeKey), DEPTH.SHADE);
    this.rim = at(this.scene.add.image(0, 0, rimKey), DEPTH.RIM);
    this.rimCore = at(this.scene.add.image(0, 0, coreKey), DEPTH.RIM + 0.1);
    this.swirls = this.scene.add
      .image((q.xt0 + q.xt1) / 2, q.yt + bh / 2, swirlKey)
      .setDepth(DEPTH.SWIRL)
      .setAlpha(0)
      .setVisible(false);

    const sparkKey = this.paint("kc-stage-spark", 64, 64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 18);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.quadraticCurveTo(35, 29, 64, 32);
      ctx.quadraticCurveTo(35, 35, 32, 64);
      ctx.quadraticCurveTo(29, 35, 0, 32);
      ctx.quadraticCurveTo(29, 29, 32, 0);
      ctx.fill();
    });
    this.sparks = SPARK_AT.slice(0, SPARKS).map(([u, v, s]) =>
      this.scene.add
        .image(left + bw * u, q.yt + bh * v, sparkKey)
        .setDisplaySize(bw * 0.075 * s, bw * 0.075 * s)
        .setDepth(DEPTH.SPARK)
        .setVisible(false),
    );
  }

  private sprigKey(theme: CutThemeId): string {
    const [a, b] = CUT_THEMES[theme].leaves;
    return this.paint(`kc-stage-sprig-${theme}`, 150, 260, (ctx) => {
      // a stem curving up and inwards, leaves either side of it
      ctx.strokeStyle = a;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(110, 250);
      ctx.quadraticCurveTo(20, 170, 52, 30);
      ctx.stroke();
      const along = (t: number): Pt => [
        (1 - t) * (1 - t) * 110 + 2 * (1 - t) * t * 20 + t * t * 52,
        (1 - t) * (1 - t) * 250 + 2 * (1 - t) * t * 170 + t * t * 30,
      ];
      const put = (t: number, angle: number, len: number, fill: string) => {
        const [px, py] = along(t);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate((angle * Math.PI) / 180);
        leaf(ctx, len, len * 0.34, fill);
        ctx.restore();
      };
      put(0.18, -165, 58, a);
      put(0.3, -40, 62, b);
      put(0.46, -170, 62, b);
      put(0.6, -45, 60, a);
      put(0.76, -150, 54, a);
      put(0.86, -50, 50, b);
      put(1, -80, 46, a);
    });
  }

  private ribbonKey(theme: CutThemeId): string {
    const t = CUT_THEMES[theme];
    return this.paint(`kc-stage-ribbon-${theme}`, 600, 190, (ctx) => {
      const grad = (top: number, bottom: number) => {
        const g = ctx.createLinearGradient(0, top, 0, bottom);
        g.addColorStop(0, t.ribbon[0]);
        g.addColorStop(0.55, t.ribbon[1]);
        g.addColorStop(1, t.ribbon[2]);
        return g;
      };
      ctx.lineJoin = "round";
      ctx.strokeStyle = t.trim;
      // the two tails, behind and lower
      for (const side of [1, -1]) {
        ctx.save();
        ctx.translate(300, 0);
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(-196, 62);
        ctx.lineTo(-292, 82);
        ctx.lineTo(-258, 116);
        ctx.lineTo(-288, 158);
        ctx.lineTo(-190, 150);
        ctx.closePath();
        ctx.fillStyle = t.ribbon[2];
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }
      // the arched band
      const band = (inset: number) => {
        ctx.beginPath();
        ctx.moveTo(56 + inset, 52 + inset);
        ctx.quadraticCurveTo(300, 4 + inset * 2, 544 - inset, 52 + inset);
        ctx.lineTo(550 - inset, 150 - inset);
        ctx.quadraticCurveTo(300, 108 - inset * 0.4, 50 + inset, 150 - inset);
        ctx.closePath();
      };
      ctx.shadowColor = "rgba(30,12,0,0.55)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 7;
      band(0);
      ctx.fillStyle = grad(28, 150);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.8;
      band(10);
      ctx.stroke();
    });
  }

  private hatKey(): string {
    return this.paint("kc-stage-hat", 160, 140, (ctx) => {
      const puff = ctx.createLinearGradient(0, 10, 0, 100);
      puff.addColorStop(0, "#ffffff");
      puff.addColorStop(1, "#e9ddc8");
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#8a5b22";
      ctx.fillStyle = puff;
      const puffs = () => {
        ctx.beginPath();
        ctx.arc(48, 62, 32, 0, Math.PI * 2);
        ctx.moveTo(150, 62);
        ctx.arc(112, 62, 32, 0, Math.PI * 2);
        ctx.moveTo(122, 48);
        ctx.arc(80, 48, 40, 0, Math.PI * 2);
      };
      puffs();
      ctx.stroke();
      puffs();
      ctx.fill();
      ctx.fillRect(46, 62, 68, 44);
      ctx.beginPath();
      ctx.roundRect(40, 92, 80, 38, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f3c55c";
      ctx.fillRect(44, 108, 72, 9);
    });
  }

  /** A cut landed while the stage is lit: the swirls and edge swell for a moment. */
  pulse(big = false): void {
    this.kick = Math.max(this.kick, big ? 1 : 0.45);
  }

  /**
   * Every frame: eases the layers towards the tier's look. `strength` is the feel level's own (0 = no stage), `glow` overrides the edge's colour
   * (a worn blade trail), `ahead` is a faint edge light one cut before a tier.
   */
  update(
    delta: number,
    s: {
      quad: BoardQuad;
      tier: 0 | 1 | 2 | 3;
      theme: CutThemeId;
      strength: number;
      glow: number | null;
      ahead: number;
      aheadColor: number;
    },
  ): void {
    const lit = s.strength > 0 && (s.tier > 0 || s.ahead > 0);
    if (!this.shade && !lit) return;
    if (s.quad.yb <= s.quad.yt) return;
    this.build(s.quad);
    if (lit && s.tier > 0 && s.theme !== this.theme) {
      this.theme = s.theme;
      for (const sp of this.sprigs) sp.setTexture(this.sprigKey(s.theme));
    }
    const look = STAGE_LOOKS[s.strength > 0 ? s.tier : 0]!;
    const boost = Math.min(1.25, s.strength);
    const ease = Math.min(1, delta / 170);
    const a = this.alpha;
    a.shade += (look.shade * boost - a.shade) * ease;
    a.rim += (Math.max(look.rim * boost, s.strength > 0 ? s.ahead * 2 : 0) - a.rim) * ease;
    a.swirl += (look.swirl * boost - a.swirl) * ease;
    a.leaf += ((look.leaves ? 1 : 0) - a.leaf) * ease;
    this.kick *= Math.pow(0.5, delta / 130);

    const t = CUT_THEMES[this.theme];
    const now = this.scene.time.now;
    const breathe = 0.93 + 0.07 * Math.sin(now / 240);
    const show = (img: Phaser.GameObjects.Image, alpha: number) =>
      img.setAlpha(Math.min(1, alpha)).setVisible(alpha > 0.01);

    show(this.shade!, a.shade);
    this.shade!.setTint(t.shade);
    const edge = s.tier === 0 ? s.aheadColor : (s.glow ?? t.glow);
    show(this.rim!, a.rim * breathe + this.kick * 0.2);
    if (this.theme === "neon" && s.tier > 0 && s.glow === null)
      this.rim!.setTint(t.glow, NEON_BLUE, t.glow, NEON_BLUE);
    else this.rim!.setTint(edge);
    show(this.rimCore!, s.tier > 0 ? a.rim : 0);
    this.rimCore!.setTint(t.core);

    const swirl = this.swirls!;
    show(swirl, a.swirl + this.kick * 0.3 * (a.swirl > 0.05 ? 1 : 0));
    swirl.setScale(1 + this.kick * 0.06).setAngle(Math.sin(now / 700) * 1.6);
    if (this.theme === "neon") swirl.setTint(t.glow, NEON_BLUE, NEON_BLUE, t.glow);
    else swirl.setTint(t.core, t.core, s.glow ?? t.glow, s.glow ?? t.glow);

    this.sparks.forEach((sp, i) => {
      const on = i < look.sparkles && s.strength > 0;
      sp.setVisible(on);
      if (!on) return;
      const tw = 0.5 + 0.5 * Math.sin(now / 180 + i * 1.9);
      sp.setAlpha(0.35 + 0.65 * tw)
        .setTint(t.core)
        .setAngle(tw * 14);
    });

    if (a.leaf > 0.01 && !this.sprigs.length) {
      const q = s.quad;
      const bw = q.xb1 - q.xb0;
      const bh = q.yb - q.yt;
      const key = this.sprigKey(this.theme);
      this.sprigs = [-1, 1].map((side) =>
        this.scene.add
          .image(side < 0 ? q.xb0 + bw * 0.1 : q.xb1 - bw * 0.1, q.yt + bh * 0.62, key)
          .setDisplaySize(bw * 0.12, bw * 0.208)
          .setFlipX(side > 0)
          .setDepth(DEPTH.LEAF),
      );
    }
    for (const sp of this.sprigs) show(sp, a.leaf);
  }

  /** The milestone word on its ribbon at the board's top edge: one at a time, popping in, holding a beat and floating off. */
  say(
    word: string,
    s: {
      quad: BoardQuad;
      tier: 0 | 1 | 2 | 3;
      theme: CutThemeId;
      room: { x0: number; x1: number; y0: number; w: number };
    },
  ): void {
    this.ribbon?.destroy();
    const t = CUT_THEMES[s.theme];
    const q = s.quad;
    const look = STAGE_LOOKS[s.tier]!;
    const hat = stageHat(s.tier, s.theme);
    const w = Math.min((q.xt1 - q.xt0) * (s.tier >= 2 ? 0.74 : 0.68), s.room.w * 0.86);
    const h = (w * 190) / 600;
    // the ribbon straddles the board's far edge, and stays on screen (its hat too) however the window is shaped
    const y = Math.max(q.yt + h * 0.12, s.room.y0 + h * (hat ? 1.15 : 0.6));
    const x = Phaser.Math.Clamp((q.xt0 + q.xt1) / 2, s.room.x0 + w / 2, s.room.x1 - w / 2);
    const parts: Phaser.GameObjects.GameObject[] = [];
    if (look.leaves) {
      const key = this.sprigKey(s.theme);
      for (const side of [-1, 1])
        parts.push(
          this.scene.add
            .image(side * w * 0.44, -h * 0.28, key)
            .setDisplaySize(h * 0.72, h * 1.25)
            .setFlipX(side > 0)
            .setAngle(side * 24),
        );
    } else {
      // the first tier: three little bursts of light off each end
      const burst = this.scene.add.graphics();
      burst.fillStyle(0xffd23f, 1);
      for (const side of [-1, 1])
        for (const [deg, len] of [
          [-150, 0.2],
          [-120, 0.27],
          [-92, 0.2],
        ] as const) {
          const a = Phaser.Math.DegToRad(side < 0 ? deg : -180 - deg);
          const ox = side * w * 0.43;
          const oy = -h * 0.26;
          const c = Math.cos(a);
          const sn = Math.sin(a);
          const r0 = h * 0.14;
          const r1 = r0 + h * len;
          const half = h * 0.035;
          burst.fillTriangle(
            ox + c * r0,
            oy + sn * r0,
            ox + c * r1 - sn * half,
            oy + sn * r1 + c * half,
            ox + c * r1 + sn * half,
            oy + sn * r1 - c * half,
          );
        }
      parts.push(burst);
    }
    parts.push(this.scene.add.image(0, 0, this.ribbonKey(s.theme)).setDisplaySize(w, h));
    if (hat)
      parts.push(
        this.scene.add.image(0, -h * 0.62, this.hatKey()).setDisplaySize(h * 0.82, h * 0.72),
      );
    const text = this.scene.add
      .text(0, -h * 0.05, word, {
        fontFamily: "Fraunces, Nunito, sans-serif",
        fontSize: `${Math.round(h * 0.44)}px`,
        fontStyle: "900",
        color: t.word,
        stroke: t.wordEdge,
        strokeThickness: Math.max(3, Math.round(h * 0.07)),
        padding: { x: 6, y: 4 },
      })
      .setOrigin(0.5)
      .setShadow(0, Math.round(h * 0.045), "rgba(0,0,0,0.45)", 0);
    text.setScale(Math.min(1, (w * 0.74) / text.width));
    parts.push(text);
    const ribbon = this.scene.add
      .container(x, y, parts)
      .setDepth(DEPTH.RIBBON)
      .setScale(0.55)
      .setAlpha(0);
    this.ribbon = ribbon;
    this.onRibbon(true);
    this.scene.tweens.add({
      targets: ribbon,
      alpha: 1,
      scale: 1,
      duration: 170,
      ease: Phaser.Math.Easing.Back.Out,
    });
    this.scene.tweens.add({
      targets: ribbon,
      alpha: 0,
      y: y - h * 0.3,
      delay: 760,
      duration: 260,
      onComplete: () => {
        ribbon.destroy();
        if (this.ribbon !== ribbon) return;
        this.ribbon = null;
        this.onRibbon(false);
      },
    });
  }

  private clearBoardLayers(): void {
    const painted = this.size;
    for (const o of [this.shade, this.rim, this.rimCore, this.swirls]) o?.destroy();
    for (const o of [...this.sprigs, ...this.sparks]) o.destroy();
    this.shade = this.rim = this.rimCore = this.swirls = null;
    this.sprigs = [];
    this.sparks = [];
    if (painted)
      for (const part of ["shade", "rim", "core", "swirl"])
        this.scene.textures.remove(`kc-stage-${part}-${painted}`);
    this.size = "";
  }

  /** The order restarted or the scene ended. */
  destroy(): void {
    this.clearBoardLayers();
    if (this.ribbon) this.onRibbon(false);
    this.ribbon?.destroy();
    this.ribbon = null;
    this.alpha = { shade: 0, rim: 0, swirl: 0, leaf: 0 };
    this.kick = 0;
  }
}
