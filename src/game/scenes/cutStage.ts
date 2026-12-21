import Phaser from "phaser";
import { STAGE_LOOKS, type CutThemeId } from "../config/cutThemes";
import { PREMIUM, type SigTier } from "../config/signatureFx";
import { boardSlab, type BoardQuad } from "../textures/boardTexture";

/**
 * THE CUTTING STAGE (developer 2026-12-07; colours and timing in config/cutThemes.ts): the dressed-up board of a good run. A dark tint over the player's
 * own board, a glowing edge, two light swirls round the food, twinkles and leaf sprigs. (The milestone word is the scene's own, above the board.) Everything is painted once into small canvases and then only faded, scaled and moved. Presentation only: no input, no rule reads it.
 */

/** Behind the food (20) and the guides (15). */
const DEPTH = { SHADE: 0.5, RIM: 3, SWIRL: 13, LEAF: 13.5, SPARK: 14 } as const;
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
  /** Premium boards (config/signatureFx.ts): a fine second line inside the edge, and glints gliding round it. */
  private rimInner: Phaser.GameObjects.Image | null = null;
  private glints: Phaser.GameObjects.Image[] = [];
  private perim: Pt[] = [];
  private swirls: Phaser.GameObjects.Image | null = null;
  private sprigs: Phaser.GameObjects.Image[] = [];
  private sparks: Phaser.GameObjects.Image[] = [];
  private moteAt: Pt[] = [];
  private moteRise = 0;
  private moteSize = 0;
  private size = "";
  /** The leaf colours the sprigs are painted in (the board's light). */
  private leafColors: readonly [string, string] = ["#f0c75a", "#77ab45"];
  private alpha = { shade: 0, rim: 0, swirl: 0, leaf: 0 };
  private kick = 0;

  constructor(private scene: Phaser.Scene) {}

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
    // The glow runs round the WHOLE board, the front slab included (developer 2026-12-19, "the cutting board bottom edge have some issues": it used to stop at the top of the slab and
    // leave a dull band of wood under the light). `slab` is what the board's picture measured (boardTexture.ts).
    const slab = boardSlab();
    const key = [q.xt0, q.xt1, q.yt, q.xb0, q.xb1, q.yb, slab.dy, slab.dl, slab.dr]
      .map(Math.round)
      .join("-");
    if (key === this.size) return;
    this.clearBoardLayers();
    this.size = key;
    const xb0 = q.xb0 + slab.dl;
    const xb1 = q.xb1 + slab.dr;
    const left = Math.min(q.xt0, xb0);
    const bw = Math.max(q.xt1, xb1) - left;
    const bh = q.yb - q.yt;
    const fh = bh + slab.dy;
    const w = bw + PAD * 2;
    const h = fh + PAD * 2;
    const x = (v: number) => v - left + PAD;
    const corner = bw * 0.045;
    const face: Pt[] = [
      [x(q.xt0), PAD],
      [x(q.xt1), PAD],
      [x(xb1), PAD + fh],
      [x(xb0), PAD + fh],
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
      const g = ctx.createRadialGradient(w / 2, PAD + bh / 2, 0, w / 2, PAD + bh / 2, bw * 0.55);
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
      const cy = PAD + bh / 2; // (the playing face's middle, not the slab's)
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

    const innerKey = this.paint(`kc-stage-inner-${key}`, w, h, (ctx) => {
      // the face shrunk a little towards its middle: one fine line of light
      const cx = face.reduce((n, p) => n + p[0], 0) / 4;
      const cy = face.reduce((n, p) => n + p[1], 0) / 4;
      const inset = face.map((p): Pt => [cx + (p[0] - cx) * 0.955, cy + (p[1] - cy) * 0.94]);
      ctx.strokeStyle = "#fff";
      ctx.shadowColor = "#fff";
      ctx.shadowBlur = 8;
      ctx.lineWidth = Math.max(1.6, bw * 0.0035);
      roundedPath(ctx, inset, corner * 0.8);
      ctx.stroke();
    });
    this.perim = [
      [q.xt0, q.yt],
      [q.xt1, q.yt],
      [xb1, q.yt + fh],
      [xb0, q.yt + fh],
    ];

    this.shade = at(this.scene.add.image(0, 0, shadeKey), DEPTH.SHADE);
    this.rimInner = at(this.scene.add.image(0, 0, innerKey), DEPTH.RIM + 0.05);
    this.rim = at(this.scene.add.image(0, 0, rimKey), DEPTH.RIM);
    this.rimCore = at(this.scene.add.image(0, 0, coreKey), DEPTH.RIM + 0.1);
    this.swirls = this.scene.add
      .image((q.xt0 + q.xt1) / 2, q.yt + bh / 2, swirlKey)
      .setOrigin(0.5, (PAD + bh / 2) / h)
      .setDepth(DEPTH.SWIRL)
      .setAlpha(0)
      .setVisible(false);

    // The light motes (developer 2026-12-19, "remove the ai logo type effect and add something better": the four-pointed twinkles looked like an AI logo): soft round orbs of
    // light, a bright pinpoint inside a warm halo, that drift up the board and fade in and out like embers or fireflies (`update`). No points, no rays.
    const sparkKey = this.paint("kc-stage-mote", 64, 64, (ctx) => {
      const halo = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      halo.addColorStop(0, "rgba(255,255,255,0.55)");
      halo.addColorStop(0.3, "rgba(255,255,255,0.22)");
      halo.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, 64, 64);
      const core = ctx.createRadialGradient(32, 32, 0, 32, 32, 9);
      core.addColorStop(0, "rgba(255,255,255,1)");
      core.addColorStop(0.55, "rgba(255,255,255,0.85)");
      core.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, 64, 64);
    });
    this.moteAt = SPARK_AT.slice(0, SPARKS).map(([u, v]) => [left + bw * u, q.yt + bh * v]);
    this.moteRise = bh * 0.09;
    this.moteSize = bw * 0.1;
    this.sparks = SPARK_AT.slice(0, SPARKS).map(([, , s], i) =>
      this.scene.add
        .image(this.moteAt[i]![0], this.moteAt[i]![1], sparkKey)
        .setDisplaySize(bw * 0.07 * s, bw * 0.07 * s)
        .setDepth(DEPTH.SPARK)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false),
    );
    this.glints = [0, 1].map(() =>
      this.scene.add
        .image(0, 0, sparkKey)
        .setDisplaySize(bw * 0.11, bw * 0.11)
        .setDepth(DEPTH.RIM + 0.2)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false),
    );
  }

  /** A point a share of the way round the board's edge (0 to 1, from the top left, clockwise). */
  private onEdge(u: number): Pt {
    const pts = this.perim;
    const len = pts.map((p, i) => {
      const n = pts[(i + 1) % 4]!;
      return Math.hypot(n[0] - p[0], n[1] - p[1]);
    });
    const total = len.reduce((a, b) => a + b, 0);
    let d = (((u % 1) + 1) % 1) * total;
    for (let i = 0; i < 4; i++) {
      if (d <= len[i]!) {
        const a = pts[i]!;
        const b = pts[(i + 1) % 4]!;
        const k = len[i]! ? d / len[i]! : 0;
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
      d -= len[i]!;
    }
    return pts[0] ?? [0, 0];
  }

  private sprigKey(): string {
    const [a, b] = this.leafColors;
    return this.paint(`kc-stage-sprig-${a}-${b}`, 150, 260, (ctx) => {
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
      /** The equipped board's and knife's own light (config/signatureFx.ts). */
      board: {
        glow: number;
        core: number;
        shade: number;
        accent: number;
        tier: SigTier;
      };
      knife: { mote: number; accent: number; tier: SigTier };
    },
  ): void {
    const lit = s.strength > 0 && (s.tier > 0 || s.ahead > 0);
    if (!this.shade && !lit) return;
    if (s.quad.yb <= s.quad.yt) return;
    this.build(s.quad);
    if (lit && s.tier > 0) {
      // the sprigs are leaves of the board's own light: a lighter and a deeper shade of it
      const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
      const want: [string, string] = [hex(s.board.accent), hex(s.board.glow)];
      if (want[0] !== this.leafColors[0] || want[1] !== this.leafColors[1]) {
        this.leafColors = want;
        for (const sp of this.sprigs) sp.setTexture(this.sprigKey());
      }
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

    const now = this.scene.time.now;
    const breathe = 0.93 + 0.07 * Math.sin(now / 240);
    const show = (img: Phaser.GameObjects.Image, alpha: number) =>
      img.setAlpha(Math.min(1, alpha)).setVisible(alpha > 0.01);

    show(this.shade!, a.shade);
    // The edge, its inner line and the board's tint are the BOARD's own light (config/signatureFx.ts, developer 2026-12-21); the swirls and sprigs below stay the food's colour.
    const b = s.board;
    this.shade!.setTint(b.shade);
    const edge = s.tier === 0 ? s.aheadColor : (s.glow ?? b.glow);
    show(this.rim!, a.rim * breathe + this.kick * 0.2);
    this.rim!.setTint(edge);
    show(this.rimCore!, s.tier > 0 ? a.rim : 0);
    this.rimCore!.setTint(b.core);
    // Premium boards: a fine second line, and glints gliding slowly round the edge.
    const lit2 = s.tier > 0 && s.strength > 0;
    show(this.rimInner!, PREMIUM.innerLine[b.tier] && lit2 ? a.rim * 0.7 * breathe : 0);
    this.rimInner!.setTint(b.accent);
    this.glints.forEach((gl, i) => {
      const on = lit2 && i < PREMIUM.glints[b.tier]!;
      gl.setVisible(on);
      if (!on) return;
      const [gx, gy] = this.onEdge(now / (PREMIUM.glintLoop * 1000) + i * 0.5);
      gl.setPosition(gx, gy)
        .setAlpha(0.8 * a.rim)
        .setTint(b.accent);
    });

    const swirl = this.swirls!;
    show(swirl, a.swirl + this.kick * 0.3 * (a.swirl > 0.05 ? 1 : 0));
    swirl.setScale(1 + this.kick * 0.06).setAngle(Math.sin(now / 700) * 1.6);
    // the knife's own sweep of light: its two colours, pale to deep
    swirl.setTint(s.knife.accent, s.knife.accent, s.knife.mote, s.knife.mote);

    const kt = s.knife.tier;
    this.sparks.forEach((sp, i) => {
      const on = i < look.sparkles && s.strength > 0;
      sp.setVisible(on);
      if (!on) return;
      // each mote climbs slowly from where it sits and fades in and out as it goes (its own pace and phase)
      const life = (now / ((3200 + i * 260) * PREMIUM.moteSlow[kt]!) + i * 0.37) % 1;
      const home = this.moteAt[i];
      if (home)
        sp.setPosition(home[0] + Math.sin(life * 6.28 + i) * 4, home[1] - life * this.moteRise);
      sp.setAlpha(Math.sin(Math.PI * life) * (0.55 + 0.45 * Math.sin(now / 210 + i * 1.9))).setTint(
        PREMIUM.twoTone[kt] && i % 2 ? s.knife.accent : s.knife.mote,
      );
      const mote = this.moteSize * PREMIUM.moteSize[kt]!;
      sp.setDisplaySize(mote * SPARK_AT[i]![2], mote * SPARK_AT[i]![2]);
    });

    if (a.leaf > 0.01 && !this.sprigs.length) {
      const q = s.quad;
      const bw = q.xb1 - q.xb0;
      const bh = q.yb - q.yt;
      const key = this.sprigKey();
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

  private clearBoardLayers(): void {
    const painted = this.size;
    for (const o of [this.shade, this.rim, this.rimCore, this.rimInner, this.swirls]) o?.destroy();
    for (const o of [...this.sprigs, ...this.sparks, ...this.glints]) o.destroy();
    this.shade = this.rim = this.rimCore = this.rimInner = this.swirls = null;
    this.sprigs = [];
    this.sparks = [];
    this.glints = [];
    if (painted)
      for (const part of ["shade", "rim", "core", "inner", "swirl"])
        this.scene.textures.remove(`kc-stage-${part}-${painted}`);
    this.size = "";
  }

  /** The order restarted or the scene ended. */
  destroy(): void {
    this.clearBoardLayers();
    this.alpha = { shade: 0, rim: 0, swirl: 0, leaf: 0 };
    this.kick = 0;
  }
}
