import Phaser from "phaser";
import { AudioManager } from "../AudioManager";
import { buzz } from "../haptics";
import { PauseManager } from "../PauseManager";
import {
  CARROT_GEOMETRY,
  ONION_GEOMETRY,
  ORANGE_GEOMETRY,
  POTATO_GEOMETRY,
  TOMATO_GEOMETRY,
} from "../definitions";
import { POT_ART_FILES, POT_SPLASH_FRAMES, potBackdropFor, potOn } from "../config/potMode";
import { CHAOS_ICON_FILES } from "../collection/art";
import type { QuickLook } from "../collection/collection";
import {
  boundsOf,
  ellipsePolygon,
  polygonArea,
  polygonCentroid,
  rectPolygon,
  sliceOf,
  type Pt,
} from "../quickCut/slice";
import { paintTomatoTexture } from "../textures/tomatoTexture";
import { paintOnionTexture } from "../textures/onionTexture";
import { paintOrangeTexture } from "../textures/orangeTexture";
import { paintPotatoTexture } from "../textures/potatoTexture";
import { paintCarrotTexture } from "../textures/carrotTexture";
import {
  EMPTY_STATS,
  PREP_RUSH,
  POT_KINDS,
  starsAtFor,
  QUICK_JUICE,
  QUICK_CHAOS,
  CHAOS_KINDS,
  CHAOS_NAMES,
  chaosAt,
  QUICK_TASTER,
  type ChaosKind,
  intervalAt,
  isCleanCut,
  rushOver,
  durationOf,
  type RushMode,
  rushSequence,
  segmentNear,
  scoreCut,
  scoreMiss,
  speedAt,
  type RushKind,
  type RushStats,
} from "../prepRush";

/** Scene → bridge events and bridge → scene commands (the bus in the registry, like the Preparation scene's). */
export const RUSH_EVT = { READY: "rush:ready", STATS: "rush:stats", ENDED: "rush:ended" } as const;
export const RUSH_CMD = { START: "rush:start", STOP: "rush:stop", EXTEND: "rush:extend" } as const;
export type RushStatsPayload = { stats: RushStats; msLeft: number; onBelt: number };

type Item = {
  img: Phaser.GameObjects.Image;
  kind: RushKind;
  x: number;
  r: number;
  /** "belt" until it is scored — exactly once — as cut or missed; "free" when back in the pool. */
  state: "belt" | "done" | "free";
  /** Quick Cut chaos: a golden ingredient (extra points) and a giant one's size. */
  golden?: boolean;
  scale?: number;
  /** The golden ingredient's sparkle (collection art), made on first use. */
  spark?: Phaser.GameObjects.Image;
};

/**
 * A cut piece of a food in the pot version (developer 2026-12-17): a polygon in its food's own picture (origin = the picture's centre), drawn from a
 * small canvas clipped to that polygon, that flies in an arc toward the pot. A swipe through it slices it again (quickCut/slice.ts), so a food can be
 * halved, sliced and diced into pieces of different sizes. `group` is the food it came from: the pot's fill counts the food once.
 */
type Piece = {
  img: Phaser.GameObjects.Image;
  key: string;
  kind: RushKind;
  poly: Pt[];
  /** the polygon's centroid (picture coordinates): the image's origin and its turning point */
  c: Pt;
  x: number;
  y: number;
  rot: number;
  s: number;
  spin: number;
  x0: number;
  y0: number;
  tx: number;
  ty: number;
  hop: number;
  t: number;
  T: number;
  bornAt: number;
  /** how many cuts deep this piece is (the first cut makes depth 1) */
  depth: number;
  golden: boolean;
  group: { landed: boolean };
  landing: boolean;
};

/** Limits that keep the slicing cheap on a mid phone: pieces alive at once, and how many times one food can be cut. */
const MAX_PIECES = 40;
const MAX_DEPTH = 4;
/** A piece cannot be cut again for this long after it was made (one swipe must not cut the same piece twice). */
const RECUT_MS = 140;
const FLIGHT_MS = 760;

const GEOMETRY: Record<RushKind, { RX_FRAC: number; RY_FRAC: number }> = {
  tomato: TOMATO_GEOMETRY,
  onion: ONION_GEOMETRY,
  orange: ORANGE_GEOMETRY,
  potato: POTATO_GEOMETRY,
  // the carrot (pot version only): a long taper, so its "height" is its thick end
  carrot: { RX_FRAC: CARROT_GEOMETRY.RX_FRAC * 1.05, RY_FRAC: CARROT_GEOMETRY.R_BIG_FRAC * 1.8 },
};

const PAINT: Record<
  RushKind,
  (ctx: CanvasRenderingContext2D, rx: number, ry: number, m: number) => void
> = {
  tomato: (ctx, rx, ry, m) => paintTomatoTexture(ctx, rx, ry, m),
  onion: (ctx, rx, ry, m) => paintOnionTexture(ctx, rx, ry, m, false),
  orange: (ctx, rx, ry, m) => paintOrangeTexture(ctx, rx, ry, m),
  potato: (ctx, rx, ry, m) => paintPotatoTexture(ctx, rx, ry, m, false),
  carrot: (ctx, rx, ry, m) =>
    paintCarrotTexture(
      ctx,
      rx,
      ry,
      (CARROT_GEOMETRY.R_SMALL_FRAC / CARROT_GEOMETRY.R_BIG_FRAC) * ry * 1.4,
      CARROT_GEOMETRY.BUTT_ROUND,
      CARROT_GEOMETRY.TIP_ROUND,
      m,
    ),
};

/** The painted stove (1.1 pot-widths wide, 467 x 388): the pot's bottom edge lands this far down its height, on the grate over the burner. */
const STOVE_UNDER_POT = 0.32;
const STOVE_ASPECT = 388 / 467;
const FONT = '"Nunito", ui-rounded, system-ui, sans-serif';

/**
 * PREP_RUSH_SCENE — Phase 3 (B): the conveyor challenge (rules in
 * prepRush.ts). Everything it makes is bounded and owned here: at most
 * MAX_ON_BELT ingredient images (pooled), two short-lived halves per cut,
 * one Graphics for the belt and one for the bins. A run ends on time or
 * misses; START resets every piece of state for a replay; the scene dies
 * with its game when the screen unmounts. It obeys PauseManager like the
 * Preparation scene (a pause stops its clock, belt and tweens).
 */
export class PrepRushScene extends Phaser.Scene {
  private bus!: Phaser.Events.EventEmitter;
  private beltGfx!: Phaser.GameObjects.Graphics;
  private binGfx!: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.Text[] = [];
  private items: Item[] = [];
  private stats: RushStats = EMPTY_STATS;
  private running = false;
  private mode: RushMode = "rush";
  private assist = false;
  /** Seconds added by the rewarded ad (Quick Cut only), in ms. */
  private extraMs = 0;
  /** Real milliseconds of slow motion still to go (Quick Cut juice). */
  private slowLeftMs = 0;
  /** The chaos moment whose banner was shown and whose golden ingredient was queued (-1 = none yet). */
  private chaosShown = -1;
  private goldenNext = false;
  private banner: Phaser.GameObjects.Container | null = null;
  /** The belt and juice colours the player switched on (Quick Cut only; empty = the plain look). */
  private look: QuickLook = {};
  private playedMs = 0;
  private sinceSpawn = 0;
  private sinceStats = 0;
  private slatOffset = 0;
  private next: () => RushKind = rushSequence();
  private swipe: {
    start: { x: number; y: number };
    last: { x: number; y: number };
    moved: number;
  } | null = null;
  private unsubscribePause?: () => void;
  // ── the pot version (config/potMode.ts): a soup pot under the belt, a bucket under its end; looks only ──
  private pot = false;
  private potGfx!: Phaser.GameObjects.Graphics; // stove, chute, the pot's inside, the bucket's inside
  private brothGfx!: Phaser.GameObjects.Graphics;
  private potFrontGfx!: Phaser.GameObjects.Graphics; // pot body and rim, bucket body: pieces that dropped in hide behind them
  private potFx: Phaser.GameObjects.GameObject[] = []; // steam, bubbles, flame, stars (rebuilt with the layout)
  private flame: Phaser.GameObjects.Ellipse[] = [];
  private bubbles: (Phaser.GameObjects.Arc | Phaser.GameObjects.Image)[] = [];
  private starObjs: Phaser.GameObjects.Star[] = [];
  /** The painted pieces (public/quick-cut-pot) arrive after the first touch; until then, and if one fails, the plain shapes above are drawn. */
  /** The scene has been shut down (the player left): late callbacks (the art finishing its download) must do nothing. */
  private gone = false;
  private artRequested = false;
  private artReady = false;
  private beltTile: Phaser.GameObjects.TileSprite | null = null;
  private stoveImg: Phaser.GameObjects.Image | null = null;
  private brothImg: Phaser.GameObjects.Image | null = null;
  private starImgs: Phaser.GameObjects.Image[] = [];
  /** Cuts whose first half has landed in the pot, the broth level shown now (0..1), the stars lit. */
  private landed = 0;
  private brothShown = 0;
  private starsLit = 0;
  private lastSplashAt = -1000;
  /** The pot version's cut pieces in flight toward the pot (each one can be sliced again, Fruit-Ninja style). */
  private pieces: Piece[] = [];
  private pieceSeq = 0;
  private faces = new Map<RushKind, HTMLCanvasElement>();
  /** Cuts made on pieces already in flight this run (test state, `data-reslices`: tools/e2e/potslice.mjs). */
  private reslices = 0;

  constructor() {
    super("PrepRush");
  }

  /** The Collection's small pictures for the chaos moments (public/collection, made by scripts/make-collection-assets.py). */
  preload(): void {
    const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";
    this.load.setPath(`${base}collection/`);
    for (const kind of CHAOS_KINDS)
      this.load.image(`kc-chaos-${kind}`, `${CHAOS_ICON_FILES[kind]}.webp`);
    this.load.image("kc-golden-sparkle", "golden-sparkle.webp");
  }

  create(): void {
    this.bus = this.registry.get("rushBus") as Phaser.Events.EventEmitter;
    this.beltGfx = this.add.graphics().setDepth(1);
    this.binGfx = this.add.graphics().setDepth(2);
    this.potGfx = this.add.graphics().setDepth(2);
    this.brothGfx = this.add.graphics().setDepth(2.2);
    this.potFrontGfx = this.add.graphics().setDepth(3);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.onUp, this);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.unsubscribePause = PauseManager.subscribe((paused) => {
      if (paused) {
        this.tweens.pauseAll();
        this.scene.pause();
      } else {
        this.scene.resume();
        this.tweens.resumeAll();
      }
    });
    const gone = (): void => {
      this.gone = true;
      this.unsubscribePause?.();
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, gone);
    this.events.once(Phaser.Scenes.Events.DESTROY, gone);
    this.bus.on(RUSH_CMD.START, this.start, this);
    this.bus.on(RUSH_CMD.STOP, () => this.end(false));
    this.bus.on(RUSH_CMD.EXTEND, this.extend, this);
    this.layout();
    this.bus.emit(RUSH_EVT.READY);
  }

  // ── geometry ──────────────────────────────────────────────────────────
  private get w(): number {
    return this.scale.width;
  }
  private get h(): number {
    return this.scale.height;
  }
  /**
   * The size unit: the width on a portrait canvas (exactly as before), the height on a
   * landscape one, so a phone on its side keeps the food, belt and bins in proportion
   * instead of scaling them by the long side (developer 2026-10-22, landscape).
   */
  private get u(): number {
    return Math.min(this.w, this.h);
  }
  /**
   * The pot version on a wide window (aspect 1.15 and over) lifts the belt and slims it, so the pot and stove get the height the tall belt used to take;
   * the foods keep their size (they follow the size unit, not the belt), and the swipe tests only need the belt inside the middle of the screen.
   */
  private wide(): boolean {
    return this.pot && this.w >= this.h * 1.15;
  }
  private beltY(): number {
    return this.h * (this.wide() ? 0.34 : 0.42);
  }
  private beltH(): number {
    if (this.wide()) return Math.max(56, this.h * 0.2);
    return Math.max(56, this.h * 0.17, this.u * 0.24);
  }
  private beltStart(): number {
    return this.w * 0.04;
  }
  private beltEnd(): number {
    return this.w * 0.78;
  }
  private bowl(): { x: number; y: number } {
    return { x: this.w * 0.36, y: this.h * 0.8 };
  }
  private bin(): { x: number; y: number } {
    if (this.pot && this.artOn()) {
      // the painted bucket stands on the counter, on the stove's line, under the chute's mouth (never in the air)
      const c = this.chuteBox();
      return { x: c.mouthX, y: this.standY() - this.bucketSize().h / 2 };
    }
    if (this.pot) {
      const c = this.chuteBox();
      return { x: c.mouthX, y: c.mouthY + this.bucketSize().h * 0.55 };
    }
    return { x: this.w * 0.88, y: this.h * 0.7 };
  }
  /**
   * The pot version's stack, all in units of the pot's width: the pot's rim top is 0.151 above its opening's centre, its base 0.585 below it, and the painted
   * stove (1.1 wide) is placed so the pot's base rests on its grate, over the burner (`STOVE_UNDER_POT`); the stove ends 1.22 below the centre.
   * The pot is as wide as the room under the belt allows.
   */
  private potW(): number {
    const beltBottom = this.beltY() + this.beltH() / 2;
    const room = (this.h * 0.97 - beltBottom - 6) / (1.22 + 0.151);
    return Math.max(60, Math.min(this.u * 0.5, this.w * 0.8, room));
  }
  /** The pot's opening (its centre): between the belt and the stove's bottom, centred in what is left. */
  private potPos(): { x: number; y: number } {
    const pw = this.potW();
    const lo = this.beltY() + this.beltH() / 2 + 6 + 0.151 * pw;
    const hi = this.h * 0.97 - 1.22 * pw;
    return { x: this.w * 0.5, y: hi > lo ? (lo + hi) / 2 : lo };
  }
  /** The counter line the painted stove and bucket stand on: the stove's bottom edge. */
  private standY(): number {
    return this.potPos().y + this.potW() * (0.5847 + (1 - STOVE_UNDER_POT) * 1.1 * STOVE_ASPECT);
  }
  private potRy(): number {
    return this.potW() * 0.14;
  }
  private potBodyH(): number {
    return this.potW() * 0.585;
  }
  /** The belt's end chute and the bucket under its mouth, sized by the belt so they read as one machine. */
  private chuteBox(): {
    x: number;
    y: number;
    w: number;
    h: number;
    mouthX: number;
    mouthY: number;
  } {
    const ch = this.beltH() * 0.6;
    const cw = ch * 1.294;
    const x = this.beltEnd() + 14 - cw * 0.3;
    const y = this.beltY() - ch * 0.55;
    return { x, y, w: cw, h: ch, mouthX: x + cw * 0.75, mouthY: y + ch * 0.84 };
  }
  private bucketSize(): { w: number; h: number } {
    const k = this.beltH() * (this.artOn() ? 0.52 : 0.62);
    return { w: k, h: k };
  }
  /** Where a missed food vanishes: into the bucket's opening. */
  private bucketMouthY(): number {
    return this.bin().y - this.bucketSize().h * 0.28;
  }
  private radiusOf(kind: RushKind): number {
    return GEOMETRY[kind].RX_FRAC * this.u * PREP_RUSH.SIZE_FRAC;
  }

  /** (Re)paints the ingredient textures at this size and redraws the belt and bins. */
  private layout(): void {
    if (this.gone || this.w <= 1 || this.h <= 1) return;
    this.faces.clear();
    for (const kind of Object.keys(PAINT) as RushKind[]) {
      const rx = this.radiusOf(kind);
      const ry = GEOMETRY[kind].RY_FRAC * this.u * PREP_RUSH.SIZE_FRAC;
      const m = Math.ceil(rx * 0.12);
      const key = `rush-${kind}`;
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, Math.ceil(2 * (rx + m)), Math.ceil(2 * (ry + m)));
      if (!tex) continue;
      const art = this.pot && this.artReady ? this.artImage(kind) : null;
      if (art) {
        // the painted food, fitted inside the same box the plain one is drawn in (the hit size never moves)
        const k = Math.min((2 * rx) / art.width, (2 * ry) / art.height);
        tex.context.drawImage(
          art,
          rx + m - (art.width * k) / 2,
          ry + m - (art.height * k) / 2,
          art.width * k,
          art.height * k,
        );
      } else PAINT[kind](tex.context, rx, ry, m);
      tex.refresh();
    }
    for (const it of this.items) {
      if (it.state === "free") continue;
      it.r = this.radiusOf(it.kind);
      it.img.setTexture(`rush-${it.kind}`).setY(this.beltY());
    }
    this.drawBelt();
    this.drawBins();
  }

  private drawBelt(): void {
    const g = this.beltGfx;
    g.clear();
    if (this.beltTile) {
      // the painted belt: the same tile scrolls with the same offset the slats use
      this.beltTile.tilePositionX = -this.slatOffset / this.beltTile.tileScaleX;
      return;
    }
    const y = this.beltY();
    const bh = this.beltH();
    const x0 = this.beltStart() - 14;
    const x1 = this.beltEnd() + 14;
    g.fillStyle(this.look.belt ?? 0x2f2a26, 1);
    g.fillRoundedRect(x0, y - bh / 2, x1 - x0, bh, bh / 2);
    g.lineStyle(2, this.look.slat ?? 0x524a43, 1);
    const gap = 26;
    for (let x = x0 + bh / 2 + (this.slatOffset % gap); x < x1 - bh / 2; x += gap)
      g.lineBetween(x, y - bh / 2 + 5, x, y + bh / 2 - 5);
    for (const rx of [x0 + bh / 2, x1 - bh / 2]) {
      g.fillStyle(0x4a423b, 1);
      g.fillCircle(rx, y, bh * 0.3);
      g.fillStyle(0x6d645b, 1);
      g.fillCircle(rx, y, bh * 0.12);
    }
  }

  private drawBins(): void {
    const g = this.binGfx;
    g.clear();
    for (const t of this.labels) t.destroy();
    this.labels = [];
    // the pot version has no plate and no labels: the pot and the bucket take their place
    this.drawPot();
    this.drawBelt();
    if (this.pot) return;
    const bw = this.u * 0.24;
    const bowl = this.bowl();
    g.fillStyle(0xf3ead9, 1);
    g.fillEllipse(bowl.x, bowl.y, bw * 1.25, bw * 0.42);
    g.lineStyle(3, 0xb88b5a, 1);
    g.strokeEllipse(bowl.x, bowl.y, bw * 1.25, bw * 0.42);
    const bin = this.bin();
    g.fillStyle(0x6f5a43, 1);
    g.fillRoundedRect(bin.x - bw * 0.32, bin.y - bw * 0.25, bw * 0.64, bw * 0.55, 8);
    g.fillStyle(0x4e3f30, 1);
    g.fillRect(bin.x - bw * 0.34, bin.y - bw * 0.27, bw * 0.68, 6);
    const style = {
      fontFamily: FONT,
      fontStyle: "800",
      fontSize: `${Math.max(12, this.u * 0.032)}px`,
      color: "#6b4a2f",
    };
    this.labels.push(
      this.add
        .text(bowl.x, bowl.y + bw * 0.3, "PREPARED", style)
        .setOrigin(0.5, 0)
        .setDepth(3),
      this.add
        .text(bin.x, bin.y + bw * 0.34, "MISSED", style)
        .setOrigin(0.5, 0)
        .setDepth(3),
    );
  }

  // ── the pot version (config/potMode.ts) ───────────────────────────────
  private clearPotFx(): void {
    for (const o of this.potFx) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    this.potFx = [];
    this.flame = [];
    this.bubbles = [];
    this.starObjs = [];
    this.starImgs = [];
    this.beltTile = null;
    this.stoveImg = null;
    this.brothImg = null;
  }

  // ── the painted pieces (public/quick-cut-pot) ─────────────────────────
  /** Starts fetching the pieces once, in the background: the first touch never waits for them. */
  private requestArt(): void {
    if (this.artRequested) return;
    this.artRequested = true;
    const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";
    this.load.setPath("");
    // (the backdrop of the other orientation waits until the window turns: `ensureBackdrop`)
    const skip = potBackdropFor(this.w, this.h) === "backdrop" ? "backdrop-wide" : "backdrop";
    for (const name of POT_ART_FILES)
      if (name !== skip && !this.textures.exists(`qcp-${name}`))
        this.load.image(`qcp-${name}`, `${base}quick-cut-pot/${name}.webp`);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      // the player may have left (Skip, Back) while the pieces were still arriving: nothing to repaint then
      if (this.gone) return;
      this.artReady = true;
      this.layout();
    });
    if (!this.load.isLoading()) this.load.start();
  }

  /** A window that turned (or opened the other way round) needs the other backdrop: fetched once, then the picture is drawn again. */
  private ensureBackdrop(): void {
    const name = potBackdropFor(this.w, this.h);
    const key = `qcp-${name}`;
    if (this.textures.exists(key) || this.load.isLoading() || !this.artReady) return;
    const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";
    this.load.setPath("");
    this.load.image(key, `${base}quick-cut-pot/${name}.webp`);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      if (!this.gone) this.layout();
    });
    this.load.start();
  }

  /** The pieces the pot version cannot look right without: if one failed to load, the plain shapes stay. */
  private artOn(): boolean {
    return (
      this.pot &&
      this.artReady &&
      ["pot", "broth", "stove-1", "stove-2", "stove-3", "chute", "bucket", "star-lit"].every((n) =>
        this.textures.exists(`qcp-${n}`),
      )
    );
  }

  private artImage(kind: RushKind): HTMLImageElement | null {
    const key = `qcp-${kind}`;
    return this.textures.exists(key)
      ? (this.textures.get(key).getSourceImage() as HTMLImageElement)
      : null;
  }

  /**
   * What a cut piece is made of: the food's flat CUT FACE (the inside: onion rings, tomato seeds, potato flesh) stretched over the same box the whole
   * food is drawn in, so every piece shows the inside, never the skin side. A carrot (a long taper, cut across) keeps its own body. Without the art it
   * is the plain food's own picture. Cached per food; layout() drops the cache.
   */
  private faceOf(kind: RushKind): HTMLCanvasElement | null {
    const cached = this.faces.get(kind);
    if (cached) return cached;
    const whole = this.textures.exists(`rush-${kind}`)
      ? (this.textures.get(`rush-${kind}`).getSourceImage() as HTMLCanvasElement)
      : null;
    if (!whole) return null;
    const faceKey = `qcp-${kind}-face`;
    const art = this.artImage(kind);
    if (kind === "carrot" || !art || !(this.artOn() && this.textures.exists(faceKey))) return whole;
    const face = this.textures.get(faceKey).getSourceImage() as HTMLImageElement;
    const c = document.createElement("canvas");
    c.width = whole.width;
    c.height = whole.height;
    const ctx = c.getContext("2d");
    if (!ctx) return whole;
    const rx = this.radiusOf(kind);
    const ry = GEOMETRY[kind].RY_FRAC * this.u * PREP_RUSH.SIZE_FRAC;
    // the rectangle the whole food's picture occupies (as layout() fits it), which the face is stretched to fill
    const k = Math.min((2 * rx) / art.width, (2 * ry) / art.height);
    const w = art.width * k;
    const h = art.height * k;
    ctx.drawImage(face, whole.width / 2 - w / 2, whole.height / 2 - h / 2, w, h);
    this.faces.set(kind, c);
    return c;
  }

  /** Draws the pot version from the painted pieces (what drawPot draws in plain shapes). */
  private drawPotArt(x: number, y: number, pw: number, ry: number): void {
    const quiet = this.reduced();
    const q = (n: string): string => `qcp-${n}`;
    const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.potFx.push(o);
      return o;
    };
    const frameOf = (n: string): { w: number; h: number } => {
      const f = this.textures.get(q(n)).getSourceImage() as HTMLImageElement;
      return { w: f.width, h: f.height };
    };
    const beltBottom = this.beltY() + this.beltH() / 2;

    // the kitchen behind everything (the wide picture on a wide window), cover-fitted
    const bd = potBackdropFor(this.w, this.h);
    this.ensureBackdrop();
    if (this.textures.exists(q(bd))) {
      const f = frameOf(bd);
      put(
        this.add
          .image(this.w / 2, this.h / 2, q(bd))
          .setScale(Math.max(this.w / f.w, this.h / f.h))
          .setDepth(-10),
      );
    }
    // the belt (a belt colour the player equipped keeps the plain belt, which wears it)
    if (!this.look.belt && this.textures.exists(q("belt"))) {
      const sc = this.beltH() / frameOf("belt").h;
      const x0 = this.beltStart() - 14;
      this.beltTile = put(
        this.add
          .tileSprite(x0, this.beltY(), this.beltEnd() + 14 - x0, this.beltH(), q("belt"))
          .setOrigin(0, 0.5)
          .setTileScale(sc, sc)
          .setDepth(1),
      );
    }
    // the chute at the belt's end and the bucket under its mouth
    const c = this.chuteBox();
    put(
      this.add.image(c.x, c.y, q("chute")).setOrigin(0, 0).setDisplaySize(c.w, c.h).setDepth(1.5),
    );
    const bin = this.bin();
    const bk = this.bucketSize();
    put(this.add.image(bin.x, bin.y, q("bucket")).setDisplaySize(bk.w, bk.h).setDepth(2));

    // the stove under the pot (its flame follows the combo), then the pot
    const pf = frameOf("pot");
    const k = pw / pf.w;
    const centreFrac = 75 / pf.h; // the opening's centre, as a fraction of the picture's height
    const potBottom = y + (1 - centreFrac) * pf.h * k;
    const sf = frameOf("stove-1");
    const ks = (1.1 * pw) / sf.w;
    // the pot's base rests on the grate: its bottom edge lands STOVE_UNDER_POT of the way down the stove, so the burner's flame still shows under the pot
    const stoveTop = potBottom - STOVE_UNDER_POT * sf.h * ks;
    const standY = stoveTop + sf.h * ks;
    // contact shadows on the counter: the stove's, then the bucket's
    put(this.add.ellipse(x, standY - pw * 0.02, pw * 1.2, pw * 0.1, 0x2a1608, 0.32).setDepth(1.8));
    put(
      this.add
        .ellipse(bin.x, standY - pw * 0.015, bk.w * 1.05, bk.w * 0.2, 0x2a1608, 0.32)
        .setDepth(1.8),
    );
    this.stoveImg = put(
      this.add.image(x, stoveTop, q("stove-1")).setOrigin(0.5, 0).setScale(ks).setDepth(1.9),
    );
    put(this.add.image(x, y, q("pot")).setOrigin(0.5, centreFrac).setScale(k).setDepth(2));
    this.brothImg = put(this.add.image(x, y, q("broth")).setDepth(2.2));
    // the fill gauge: a lit star over each of the three stars pressed into the pot's front (the lowest lights first)
    const lf = frameOf("star-lit");
    for (const dy of [0.429, 0.316, 0.196]) {
      const sk = (0.125 * pw) / lf.w;
      const star = put(
        this.add
          .image(x, y + dy * pw, q("star-lit"))
          .setScale(sk)
          .setDepth(3.1)
          .setVisible(false)
          .setData("b", sk),
      );
      this.starImgs.push(star);
    }
    this.paintStars(false);

    // bubbles on the broth and steam that rises and fades before it reaches the belt
    if (this.textures.exists(q("bubble-2"))) {
      const bf = frameOf("bubble-2");
      for (let i = 0; i < 3; i++) {
        const base = (pw * 0.05) / bf.w;
        const b = put(this.add.image(x, y, q("bubble-2")).setScale(base).setDepth(2.4));
        this.bubbles.push(b);
        if (!quiet)
          this.tweens.add({
            targets: b,
            scale: { from: base * 0.3, to: base * 1.2 },
            alpha: { from: 1, to: 0 },
            duration: 900 + i * 260,
            delay: i * 420,
            repeat: -1,
          });
      }
    }
    if (!quiet && this.textures.exists(q("steam-1")) && this.textures.exists(q("steam-3"))) {
      const topY = Math.max(y - pw * 0.42, beltBottom + 10);
      for (let i = 0; i < 4; i++) {
        const name = i % 2 ? "steam-3" : "steam-1";
        const base = (pw * 0.2) / frameOf(name).w;
        const puff = put(
          this.add
            .image(x + (i - 1.5) * pw * 0.14, y, q(name))
            .setScale(base)
            .setAlpha(0)
            .setDepth(2.3),
        );
        this.tweens.add({
          targets: puff,
          y: { from: y - ry * 0.4, to: topY },
          alpha: { from: 0.5, to: 0 },
          scale: { from: base * 0.6, to: base * 1.5 },
          duration: 2300,
          delay: i * 560,
          repeat: -1,
        });
      }
    }
    this.paintBroth(this.brothShown);
    this.setFlame(this.stats.combo);
  }

  /** Paints the pot version (stove, chute, bucket, pot, steam, bubbles, flame, stars) at the current size; with the version off it only clears it. */
  private drawPot(): void {
    const g = this.potGfx;
    const f = this.potFrontGfx;
    g.clear();
    f.clear();
    this.clearPotFx();
    if (!this.pot) {
      this.brothGfx.clear();
      return;
    }
    const { x, y } = this.potPos();
    const pw = this.potW();
    const rx = pw / 2;
    const ry = this.potRy();
    const bh = this.potBodyH();
    const quiet = this.reduced();
    if (this.artOn()) {
      this.drawPotArt(x, y, pw, ry);
      return;
    }

    // stove, with its gold knob
    g.fillStyle(0x3b3935, 1);
    g.fillRoundedRect(x - pw * 0.66, y + bh * 0.92, pw * 1.32, pw * 0.2, 10);
    g.fillStyle(0x5a5650, 1);
    g.fillRoundedRect(x - pw * 0.66, y + bh * 0.92, pw * 1.32, pw * 0.05, 8);
    g.fillStyle(0xd9a441, 1);
    g.fillCircle(x, y + bh * 0.92 + pw * 0.125, pw * 0.05);

    // the belt's end chute (a copper ramp) and the bucket under it: what gets past falls in here
    const bin = this.bin();
    const bk = this.bucketSize();
    const beltBottom = this.beltY() + this.beltH() / 2;
    const x1 = this.beltEnd() + 14;
    const mouthY = bin.y - bk.h / 2 - 6;
    g.fillStyle(0xc4772e, 1);
    g.fillPoints(
      [
        { x: x1 - this.beltH() * 0.5, y: beltBottom - 6 },
        { x: x1 + this.beltH() * 0.05, y: beltBottom - 6 },
        { x: bin.x + bk.w * 0.22, y: mouthY },
        { x: bin.x - bk.w * 0.22, y: mouthY },
      ],
      true,
    );
    g.fillStyle(0xe0954a, 0.9);
    g.fillPoints(
      [
        { x: x1 - this.beltH() * 0.5, y: beltBottom - 6 },
        { x: x1 - this.beltH() * 0.38, y: beltBottom - 6 },
        { x: bin.x - bk.w * 0.1, y: mouthY },
        { x: bin.x - bk.w * 0.22, y: mouthY },
      ],
      true,
    );
    g.fillStyle(0x3a2616, 1);
    g.fillEllipse(bin.x, bin.y - bk.h / 2, bk.w, bk.w * 0.24);
    f.fillStyle(0xa8743d, 1);
    f.fillPoints(
      [
        { x: bin.x - bk.w / 2, y: bin.y - bk.h / 2 },
        { x: bin.x + bk.w / 2, y: bin.y - bk.h / 2 },
        { x: bin.x + bk.w * 0.41, y: bin.y + bk.h / 2 },
        { x: bin.x - bk.w * 0.41, y: bin.y + bk.h / 2 },
      ],
      true,
    );
    f.lineStyle(3, 0x6e4a26, 1);
    for (const t of [0.12, 0.78]) {
      const yy = bin.y - bk.h / 2 + bk.h * t;
      const half = bk.w * (0.5 - 0.09 * t);
      f.lineBetween(bin.x - half, yy, bin.x + half, yy);
    }
    f.fillStyle(0x6fb04e, 1);
    const lr = bk.w * 0.2;
    f.fillPoints(
      [
        { x: bin.x, y: bin.y - lr + bk.h * 0.05 },
        { x: bin.x + lr * 0.75, y: bin.y + bk.h * 0.05 },
        { x: bin.x, y: bin.y + lr + bk.h * 0.05 },
        { x: bin.x - lr * 0.75, y: bin.y + bk.h * 0.05 },
      ],
      true,
    );

    // the pot: its inside (dark), then the broth (brothGfx), then the front body and rim over the pieces that drop in
    g.fillStyle(0x4a2a17, 1);
    g.fillEllipse(x, y, pw, ry * 2);
    const body: { x: number; y: number }[] = [{ x: x - rx, y }];
    const cr = pw * 0.12;
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      body.push({ x: x - rx + cr - Math.cos(a) * cr, y: y + bh - cr + Math.sin(a) * cr });
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      body.push({ x: x + rx - cr + Math.sin(a) * cr, y: y + bh - cr + Math.cos(a) * cr });
    }
    body.push({ x: x + rx, y });
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI; // the lower half of the opening, right to left
      body.push({ x: x + Math.cos(a) * rx, y: y + Math.sin(a) * ry });
    }
    f.fillStyle(0xc4772e, 1);
    f.fillPoints(body, true);
    f.fillStyle(0xe0954a, 0.85);
    f.fillRoundedRect(x - rx * 0.84, y + ry * 0.9, rx * 0.14, (bh - ry) * 0.62, 5);
    f.lineStyle(Math.max(3, pw * 0.03), 0xd7dadf, 1);
    f.strokeEllipse(x, y, pw, ry * 2);
    f.lineStyle(Math.max(4, pw * 0.035), 0xe3b04a, 1);
    f.strokeEllipse(x - rx - pw * 0.04, y + bh * 0.22, pw * 0.12, pw * 0.1);
    f.strokeEllipse(x + rx + pw * 0.04, y + bh * 0.22, pw * 0.12, pw * 0.1);

    // the fill gauge: three stars on the pot's front (the first lights at the first piece, the others at the star counts)
    const span = bh - ry;
    for (const t of [0.78, 0.5, 0.22]) {
      const star = this.add
        .star(x, y + ry + span * t, 5, pw * 0.017, pw * 0.04, 0xffd24a, 1)
        .setDepth(3.1);
      this.potFx.push(star);
      this.starObjs.push(star);
    }
    this.paintStars(false);

    // the flame under the pot (it grows with the combo)
    for (let i = 0; i < 5; i++) {
      const fl = this.add
        .ellipse(x + (i - 2) * pw * 0.11, y + bh + 4, pw * 0.07, pw * 0.1, 0x4aa8ff, 0.95)
        .setDepth(2.6);
      this.potFx.push(fl);
      this.flame.push(fl);
      if (!quiet)
        this.tweens.add({
          targets: fl,
          alpha: 0.6,
          duration: 180 + i * 40,
          yoyo: true,
          repeat: -1,
        });
    }
    // bubbles on the broth, and steam that rises and fades before it reaches the belt
    for (let i = 0; i < 3; i++) {
      const b = this.add.circle(x, y, Math.max(2, pw * 0.02), 0xffffff, 0).setDepth(2.4);
      b.setStrokeStyle(1.5, 0xffffff, 0.75);
      this.potFx.push(b);
      this.bubbles.push(b);
      if (!quiet)
        this.tweens.add({
          targets: b,
          scale: { from: 0.3, to: 1.2 },
          alpha: { from: 1, to: 0 },
          duration: 900 + i * 260,
          delay: i * 420,
          repeat: -1,
        });
    }
    if (!quiet) {
      const topY = Math.max(y - pw * 0.42, beltBottom + 10);
      for (let i = 0; i < 4; i++) {
        const puff = this.add
          .circle(x + (i - 1.5) * pw * 0.12, y, pw * 0.055, 0xffffff, 0)
          .setDepth(2.3);
        this.potFx.push(puff);
        this.tweens.add({
          targets: puff,
          y: { from: y - ry * 0.4, to: topY },
          alpha: { from: 0.3, to: 0 },
          scale: { from: 0.6, to: 1.6 },
          duration: 2300,
          delay: i * 560,
          repeat: -1,
        });
      }
    }
    this.paintBroth(this.brothShown);
  }

  /** The broth: a warm ellipse that fills the pot's opening as pieces land (`level` 0..1), with herb flecks and the bubbles riding on it. */
  private paintBroth(level: number): void {
    const g = this.brothGfx;
    g.clear();
    if (!this.pot) return;
    const { x, y } = this.potPos();
    const pw = this.potW();
    const ry = this.potRy();
    if (this.brothImg) {
      // the painted broth: squashed to the pot's opening, it swells and rises as pieces land
      const kk = 0.62 + 0.38 * level;
      this.brothImg
        .setPosition(x, y + pw * 0.012 + pw * 0.045 * (1 - level))
        .setDisplaySize(pw * 0.74 * kk, pw * 0.17 * kk);
      this.bubbles.forEach((b, i) =>
        b.setPosition(x + (i - 1) * pw * 0.18 * kk, y + pw * 0.03 + (i % 2 ? 0.02 : -0.01) * pw),
      );
      return;
    }
    const k = 0.5 + 0.47 * level;
    const cy = y + ry * (1 - level) * 0.55;
    g.fillStyle(0xe59a2f, 1);
    g.fillEllipse(x, cy, pw * k, ry * 2 * k);
    g.fillStyle(0xf2b24a, 0.9);
    g.fillEllipse(x, cy - ry * 0.1 * k, pw * k * 0.8, ry * 2 * k * 0.6);
    g.fillStyle(0x6fa84a, 1);
    for (const [dx, dy] of [
      [-0.18, 0],
      [0.12, -0.06],
      [0.2, 0.08],
      [-0.05, 0.1],
    ] as const)
      g.fillCircle(x + dx * pw * k, cy + dy * ry * 2 * k, Math.max(1.5, pw * 0.008));
    this.bubbles.forEach((b, i) =>
      b.setPosition(x + (i - 1) * pw * 0.2 * k, cy + (i % 2 ? 0.2 : -0.1) * ry * k),
    );
  }

  /** Lights the gauge stars for the pieces that have landed; `pop` makes a newly lit star swell once. */
  private paintStars(pop: boolean): void {
    const [two, three] = starsAtFor(this.assist);
    const lit = this.landed >= three ? 3 : this.landed >= two ? 2 : this.landed >= 1 ? 1 : 0;
    this.starImgs.forEach((s, i) => {
      const on = i < lit;
      s.setVisible(on);
      const b = (s.getData("b") as number | undefined) ?? s.scale;
      if (pop && on && i >= this.starsLit && !this.reduced()) {
        s.setScale(b * 1.9);
        this.tweens.add({ targets: s, scale: b, duration: 320, ease: Phaser.Math.Easing.Back.Out });
      }
    });
    this.starObjs.forEach((s, i) => {
      const on = i < lit;
      s.setFillStyle(on ? 0xffd24a : 0x000000, on ? 1 : 0);
      s.setStrokeStyle(on ? 2 : 1.5, on ? 0xfff0b0 : 0xf5c96a, on ? 1 : 0.7);
      if (pop && on && i >= this.starsLit && !this.reduced()) {
        s.setScale(1.9);
        this.tweens.add({ targets: s, scale: 1, duration: 320, ease: Phaser.Math.Easing.Back.Out });
      }
    });
    this.starsLit = lit;
  }

  /** The flame grows with the combo (0 = low, 10 in a row = full); looks only. */
  private setFlame(combo: number): void {
    const k = 0.8 + 0.6 * Math.min(1, combo / 10);
    for (const fl of this.flame) fl.setScale(1, k);
    // the painted stove: a low flame, a middle one from 3 in a row, a full one from 7
    this.stoveImg?.setTexture(`qcp-stove-${combo >= 7 ? 3 : combo >= 3 ? 2 : 1}`);
  }

  /** A piece has landed in the pot: the broth and the stars move on (once per cut: `first` is the first half) and a small splash rises. */
  private potLanded(tx: number, ty: number, first: boolean): void {
    if (first) {
      this.landed++;
      this.paintStars(true);
      // one splash a cut (the first half to land), never closer than 90 ms to the last (a fast swipe must not stack them)
      if (this.time.now - this.lastSplashAt > 90) {
        this.lastSplashAt = this.time.now;
        AudioManager.playPotSplash(this.stats.combo);
      }
    }
    if (this.reduced()) return;
    if (!first) {
      // a diced food lands in many pieces: they splash no closer than 140 ms apart
      if (this.time.now - this.lastSplashAt < 140) return;
      this.lastSplashAt = this.time.now;
    }
    if (this.artOn() && this.textures.exists(`qcp-splash-${POT_SPLASH_FRAMES}`)) {
      // the painted splash: six frames from the surface, rising from the broth
      const sp = this.add
        .image(tx, ty + this.potRy() * 0.35, "qcp-splash-1")
        .setOrigin(0.5, 1)
        .setDepth(2.6);
      const sk = (this.potW() * 0.3) / 200;
      const ms = 420;
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: ms,
        onUpdate: (tween) => {
          const f = Math.min(
            POT_SPLASH_FRAMES,
            1 + Math.floor((tween.getValue() ?? 0) * POT_SPLASH_FRAMES),
          );
          if (sp.active) sp.setTexture(`qcp-splash-${f}`).setScale(sk);
        },
        onComplete: () => sp.destroy(),
      });
      return;
    }
    for (let i = 0; i < 4; i++) {
      const dot = this.add.circle(tx, ty, 3, 0xf2b24a, 1).setDepth(2.5);
      const a = -Math.PI / 2 + (i - 1.5) * 0.5;
      this.tweens.add({
        targets: dot,
        x: tx + Math.cos(a) * this.potW() * 0.14,
        y: ty + Math.sin(a) * this.potW() * 0.14,
        alpha: 0,
        duration: 340,
        onComplete: () => dot.destroy(),
      });
    }
    const ring = this.add
      .ellipse(tx, ty, this.potW() * 0.1, this.potRy() * 0.5)
      .setStrokeStyle(2, 0xfff0b0, 0.9)
      .setDepth(2.5);
    this.tweens.add({
      targets: ring,
      scaleX: 2.4,
      scaleY: 2.4,
      alpha: 0,
      duration: 380,
      onComplete: () => ring.destroy(),
    });
  }

  // ── the pot version's slicing (developer 2026-12-17) ───────────────────
  /** The whole food's outline in its own picture (origin at the centre): an ellipse, or a rectangle for the long carrot. */
  private wholePoly(kind: RushKind): Pt[] {
    const rx = this.radiusOf(kind);
    const ry = GEOMETRY[kind].RY_FRAC * this.u * PREP_RUSH.SIZE_FRAC;
    return kind === "carrot" ? rectPolygon(rx, ry) : ellipsePolygon(rx, ry);
  }

  /** Makes a piece (a small canvas of the food clipped to `poly`) at world (x, y) = its centroid, and starts it flying toward the pot. */
  private makePiece(
    kind: RushKind,
    poly: Pt[],
    p: {
      x: number;
      y: number;
      rot: number;
      s: number;
      spin: number;
      sideX: number;
      hop: number;
      depth: number;
      golden: boolean;
      group: { landed: boolean };
      T: number;
    },
  ): Piece | null {
    const src = this.faceOf(kind);
    if (!src) return null;
    const pad = 2;
    const bb = boundsOf(poly);
    const w = Math.max(2, Math.ceil(bb.maxX - bb.minX) + pad * 2);
    const h = Math.max(2, Math.ceil(bb.maxY - bb.minY) + pad * 2);
    const key = `qcp-piece-${this.pieceSeq++}`;
    const tex = this.textures.createCanvas(key, w, h);
    if (!tex) return null;
    const ctx = tex.context;
    ctx.save();
    ctx.translate(pad - bb.minX, pad - bb.minY);
    ctx.beginPath();
    poly.forEach((q, i) => (i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(src, -src.width / 2, -src.height / 2);
    ctx.restore();
    // a pale edge along the knife's cut (not the food's own rim), drawn only over the food's pixels
    const whole = this.wholePoly(kind);
    const onRim = (q: Pt): boolean => {
      if (kind === "carrot") {
        const hw = Math.max(...whole.map((z) => z.x));
        const hh = Math.max(...whole.map((z) => z.y));
        return Math.abs(Math.abs(q.x) - hw) < 0.5 || Math.abs(Math.abs(q.y) - hh) < 0.5;
      }
      const rx = Math.max(...whole.map((z) => z.x));
      const ry = Math.max(...whole.map((z) => z.y));
      return Math.abs((q.x / rx) ** 2 + (q.y / ry) ** 2 - 1) < 0.03;
    };
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.translate(pad - bb.minX, pad - bb.minY);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,250,235,0.7)";
    for (let i = 0; i < poly.length; i++) {
      const q0 = poly[i]!;
      const q1 = poly[(i + 1) % poly.length]!;
      if (onRim(q0) && onRim(q1)) continue;
      ctx.beginPath();
      ctx.moveTo(q0.x, q0.y);
      ctx.lineTo(q1.x, q1.y);
      ctx.stroke();
    }
    ctx.restore();
    tex.refresh();
    const c = polygonCentroid(poly);
    const img = this.add
      .image(p.x, p.y, key)
      .setOrigin((c.x - bb.minX + pad) / w, (c.y - bb.minY + pad) / h)
      .setDepth(6)
      .setRotation(p.rot)
      .setScale(p.s);
    if (p.golden) img.setTint(0xffd24a);
    const pos = this.potPos();
    const piece: Piece = {
      img,
      key,
      kind,
      poly,
      c,
      x: p.x,
      y: p.y,
      rot: p.rot,
      s: p.s,
      spin: p.spin,
      x0: p.x,
      y0: p.y,
      tx: pos.x + p.sideX * this.potW() * 0.07,
      ty: pos.y + this.potRy() * 0.1,
      hop: p.hop,
      t: 0,
      T: p.T,
      bornAt: this.time.now,
      depth: p.depth,
      golden: p.golden,
      group: p.group,
      landing: false,
    };
    this.pieces.push(piece);
    this.noteTest();
    return piece;
  }

  /** Every flying piece (and its small texture) goes: a new run, the end of a run. */
  private clearPieces(): void {
    for (const pc of [...this.pieces]) this.destroyPiece(pc);
    this.pieces = [];
  }

  private destroyPiece(pc: Piece): void {
    this.tweens.killTweensOf(pc.img);
    pc.img.destroy();
    if (this.textures.exists(pc.key)) this.textures.remove(pc.key);
    this.pieces = this.pieces.filter((q) => q !== pc);
    this.noteTest();
  }

  /** Test state on the canvas: the pieces alive and the cuts made in the air. */
  private noteTest(): void {
    const d = this.game.canvas.dataset;
    d["pieces"] = String(this.pieces.length);
    d["reslices"] = String(this.reslices);
    d["landed"] = String(this.landed);
    d["prepared"] = String(this.stats.prepared);
    d["piecetex"] = String(
      this.textures.getTextureKeys().filter((k) => k.startsWith("qcp-piece-")).length,
    );
  }

  /**
   * Splits a piece (or a whole food: c = (0,0), rot 0) by the line through world point `at` with world direction `dir`. The two children come back with
   * their world centroids; null when the line misses it or a side would be a sliver.
   */
  private sliceGeometry(
    parent: { poly: Pt[]; c: Pt; x: number; y: number; rot: number; s: number; kind: RushKind },
    at: Pt,
    dir: Pt,
  ): { poly: Pt[]; x: number; y: number; side: number }[] | null {
    const cos = Math.cos(parent.rot);
    const sin = Math.sin(parent.rot);
    // world -> the picture's own coordinates
    const dx = (at.x - parent.x) / parent.s;
    const dy = (at.y - parent.y) / parent.s;
    const lat: Pt = { x: dx * cos + dy * sin + parent.c.x, y: -dx * sin + dy * cos + parent.c.y };
    const ldir: Pt = { x: dir.x * cos + dir.y * sin, y: -dir.x * sin + dir.y * cos };
    const whole = polygonArea(this.wholePoly(parent.kind));
    const parts = sliceOf(parent.poly, lat, ldir, whole);
    if (!parts) return null;
    return parts.map((poly, i) => {
      const cc = polygonCentroid(poly);
      const ox = (cc.x - parent.c.x) * parent.s;
      const oy = (cc.y - parent.c.y) * parent.s;
      return {
        poly,
        x: parent.x + ox * cos - oy * sin,
        y: parent.y + ox * sin + oy * cos,
        side: i === 0 ? 1 : -1,
      };
    });
  }

  /** A food just cut on the belt: its two (or, off the middle, unequal) pieces rise into an arc toward the pot, where a swipe can slice them again. */
  private potSplit(it: Item, at: Pt, dir: Pt): void {
    const group = { landed: false };
    const parent = {
      poly: this.wholePoly(it.kind),
      c: { x: 0, y: 0 },
      x: it.x,
      y: this.beltY(),
      rot: 0,
      s: it.scale ?? 1,
      kind: it.kind,
    };
    // a carrot is cut ACROSS (never turned to the swipe); a tap, or a swipe that would leave a sliver, halves it through the middle
    const d: Pt = it.kind === "carrot" ? { x: 0, y: 1 } : dir;
    const useAt: Pt = it.kind === "carrot" ? { x: at.x, y: parent.y } : at;
    const kids =
      this.sliceGeometry(parent, useAt, d) ??
      this.sliceGeometry(parent, { x: parent.x, y: parent.y }, d);
    if (!kids) {
      // (cannot happen for a centred cut, but a food that was scored must still fill the pot)
      this.potLanded(this.potPos().x, this.potPos().y, true);
      return;
    }
    const reduced = this.reduced();
    let landedOnce = false;
    kids.forEach((k) => {
      const pc = this.makePiece(it.kind, k.poly, {
        x: k.x,
        y: k.y,
        rot: 0,
        s: parent.s,
        spin: (k.side * 2.2) / FLIGHT_MS,
        sideX: k.side === 1 ? 1 : -1,
        hop: it.r * 1.1,
        depth: 1,
        golden: !!it.golden,
        group,
        T: FLIGHT_MS,
      });
      if (!pc) {
        if (!landedOnce && !reduced) {
          landedOnce = true;
          this.potLanded(this.potPos().x, this.potPos().y, true);
        }
        return;
      }
      if (reduced) {
        // Reduced motion: no flight, the piece fades where it was cut and the pot still fills
        this.tweens.add({
          targets: pc.img,
          alpha: 0,
          duration: 200,
          onComplete: () => {
            this.destroyPiece(pc);
            if (!landedOnce) {
              landedOnce = true;
              this.potLanded(this.potPos().x, this.potPos().y, true);
            }
          },
        });
        pc.landing = true;
      }
    });
  }

  /** A swipe segment (a to b) through a flying piece slices it again. Returns whether it did. */
  private sliceFlying(pc: Piece, a: Pt, b: Pt, start: Pt): boolean {
    if (pc.landing || pc.depth >= MAX_DEPTH || this.pieces.length >= MAX_PIECES) return false;
    if (this.time.now - pc.bornAt < RECUT_MS) return false;
    const bb = boundsOf(pc.poly);
    const reach = Math.hypot(bb.maxX - bb.minX, bb.maxY - bb.minY) * 0.5 * pc.s;
    if (!segmentNear(a, b, pc.x, pc.y, reach)) return false;
    // the line of the segment that crosses the piece (a curved swipe is cut where it really crosses), through the point nearest the piece's middle
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const slen = Math.hypot(sx, sy);
    let dir: Pt;
    let at: Pt;
    if (slen > 1.5) {
      dir = { x: sx / slen, y: sy / slen };
      const t = Math.max(0, Math.min(1, ((pc.x - a.x) * sx + (pc.y - a.y) * sy) / (slen * slen)));
      at = { x: a.x + sx * t, y: a.y + sy * t };
    } else {
      const len = Math.hypot(b.x - start.x, b.y - start.y);
      dir = len > 1e-6 ? { x: (b.x - start.x) / len, y: (b.y - start.y) / len } : { x: 1, y: 0 };
      at = b;
    }
    const kids = this.sliceGeometry(pc, at, dir);
    if (!kids) return false;
    const left = Math.max(320, pc.T - pc.t);
    const group = pc.group;
    const depth = pc.depth + 1;
    const made = kids.map((k) =>
      this.makePiece(pc.kind, k.poly, {
        x: k.x,
        y: k.y,
        rot: pc.rot,
        s: pc.s,
        spin: pc.spin * -k.side * 1.3,
        sideX: k.side === 1 ? 1 : -1,
        hop: this.radiusOf(pc.kind) * 0.5,
        depth,
        golden: pc.golden,
        group,
        T: left,
      }),
    );
    this.destroyPiece(pc);
    this.reslices++;
    this.noteTest();
    if (made.every((m) => !m) && !group.landed) {
      group.landed = true;
      this.potLanded(pc.tx, pc.ty, true);
    }
    if (made.some((m) => !m)) return true;
    AudioManager.playIngredientSlice(pc.kind, 0.45, 70);
    buzz(6);
    if (!this.reduced()) {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.4;
        const dot = this.add.circle(at.x, at.y, 2.6, this.look.dot ?? 0xd8a03d, 1).setDepth(7);
        this.tweens.add({
          targets: dot,
          x: at.x + Math.cos(ang) * 22,
          y: at.y + Math.sin(ang) * 22,
          alpha: 0,
          duration: 300,
          onComplete: () => dot.destroy(),
        });
      }
    }
    return true;
  }

  /** Advances every flying piece (an arc toward the pot) and lands it behind the pot's front rim. */
  private flyPieces(dt: number): void {
    for (const pc of [...this.pieces]) {
      if (pc.landing) continue;
      pc.t += dt;
      const p = Math.min(1, pc.t / pc.T);
      pc.x = pc.x0 + (pc.tx - pc.x0) * p;
      pc.y = pc.y0 + (pc.ty - pc.y0) * p - 4 * pc.hop * p * (1 - p);
      pc.rot += pc.spin * dt;
      pc.img.setPosition(pc.x, pc.y).setRotation(pc.rot);
      if (p >= 1) {
        pc.landing = true;
        pc.img.setDepth(2.5);
        const first = !pc.group.landed;
        pc.group.landed = true;
        this.potLanded(pc.tx, pc.ty, first);
        this.tweens.add({
          targets: pc.img,
          y: pc.ty + this.potRy() * 0.6,
          alpha: 0,
          duration: 200,
          onComplete: () => this.destroyPiece(pc),
        });
      }
    }
  }

  // ── run lifecycle ─────────────────────────────────────────────────────
  /** A fresh run (also Replay): every item, half and number back to the start. */
  private start(cfg?: {
    mode?: RushMode;
    look?: QuickLook;
    seed?: number;
    assist?: boolean;
  }): void {
    this.mode = cfg?.mode === "quick" ? "quick" : "rush";
    // The first-screen taster's assist (QUICK_TASTER): only Quick Cut, only when asked.
    this.assist = this.mode === "quick" && cfg?.assist === true;
    // Collection cosmetics (collection/collection.ts): only Quick Cut wears them.
    this.look = this.mode === "quick" ? (cfg?.look ?? {}) : {};
    // The pot version (config/potMode.ts): only Quick Cut, only when it is switched on.
    this.pot = this.mode === "quick" && potOn();
    this.game.canvas.dataset["pot"] = this.pot ? "1" : "0"; // test state (tools/e2e/potmode.mjs), like the screens' data-phase
    this.landed = 0;
    this.reslices = 0;
    this.brothShown = 0;
    this.starsLit = 0;
    for (const it of this.items) {
      this.tweens.killTweensOf(it.img);
      it.img.destroy();
      it.spark?.destroy();
    }
    this.items = [];
    this.clearPieces();
    this.stats = EMPTY_STATS;
    this.playedMs = 0;
    this.extraMs = 0;
    this.slowLeftMs = 0;
    this.chaosShown = -1;
    this.goldenNext = false;
    this.banner?.destroy();
    this.banner = null;
    this.tweens.timeScale = 1;
    this.sinceSpawn = intervalAt(0, this.mode) * 0.6;
    this.sinceStats = 0;
    // Quick Cut's daily challenge brings its own seed; every other run uses the fixed one.
    this.next = rushSequence(
      this.mode === "quick" && cfg?.seed ? cfg.seed : undefined,
      this.pot ? POT_KINDS : undefined,
    );
    this.swipe = null;
    this.running = true;
    if (this.pot) this.requestArt();
    this.drawBins(); // the pot or the plate, for this run
    this.emitStats();
  }

  /** Quick Cut's rewarded "extra seconds": the ended run goes on with the same score and combo, on a fresh belt. */
  private extend(ms: number): void {
    if (this.running || this.mode !== "quick" || !(ms > 0)) return;
    this.extraMs += ms;
    this.sinceSpawn = intervalAt(this.playedMs, this.mode) * 0.6;
    this.running = true;
    this.emitStats();
  }

  /** Ends the run once: belt cleared, final stats out. `natural` is a real finish (time or misses), not the screen leaving. */
  private end(natural: boolean): void {
    if (!this.running) return;
    this.running = false;
    this.slowLeftMs = 0;
    this.tweens.timeScale = 1;
    for (const it of this.items) {
      this.tweens.killTweensOf(it.img);
      it.img.destroy();
      it.spark?.destroy();
    }
    this.items = [];
    // foods whose pieces were still in the air when the run ended count as in the pot (the gauge follows what the player cut)
    if (this.pot) {
      const open = new Set(this.pieces.filter((q) => !q.group.landed).map((q) => q.group));
      for (const g of open) {
        g.landed = true;
        this.landed++;
      }
      if (open.size) this.paintStars(false);
    }
    this.clearPieces();
    this.noteTest();
    if (natural) {
      AudioManager.playChime();
      this.bus.emit(RUSH_EVT.ENDED, {
        stats: this.stats,
        msLeft: 0,
        onBelt: 0,
      } satisfies RushStatsPayload);
    }
  }

  override update(_time: number, delta: number): void {
    if (!this.running) return;
    // Quick Cut's slow-motion beat (a combo milestone): the belt and the pieces run slow for a moment, in real time, then come back.
    const slow = this.slowLeftMs > 0;
    if (slow) {
      this.slowLeftMs = Math.max(0, this.slowLeftMs - delta);
      if (this.slowLeftMs === 0) this.tweens.timeScale = 1;
    }
    const dt = Math.min(delta, 100) * (slow ? QUICK_JUICE.SLOW_FACTOR : 1); // a long frame (tab switch) can't teleport the belt
    this.playedMs += dt;
    const chaos = this.mode === "quick" ? chaosAt(this.playedMs) : null;
    this.noteChaos(chaos);
    const doubled = chaos?.kind === "double" ? QUICK_CHAOS.DOUBLE_SPEED : 1;
    const speedPx =
      speedAt(this.playedMs, this.mode) * doubled * (this.beltEnd() - this.beltStart());
    const step = (speedPx * dt) / 1000;
    this.slatOffset += step;
    this.drawBelt();
    if (this.pieces.length) this.flyPieces(dt);
    if (this.pot) {
      // the broth rises smoothly to the level the landed pieces give (three-star count = a full pot)
      const target = Math.min(1, this.landed / starsAtFor(this.assist)[1]);
      if (Math.abs(target - this.brothShown) > 0.002) {
        this.brothShown += (target - this.brothShown) * Math.min(1, dt / 220);
        this.paintBroth(this.brothShown);
      }
    }
    for (const it of this.items) {
      if (it.state !== "belt") {
        it.spark?.setVisible(false);
        continue;
      }
      it.x += step;
      it.img.setX(it.x);
      if (it.spark?.visible) {
        it.spark.setPosition(it.x, it.img.y);
        if (!this.reduced()) it.spark.setAngle(it.spark.angle + dt * 0.06);
      }
      if (it.x - it.r > this.beltEnd()) this.miss(it);
    }
    this.sinceSpawn += dt;
    const onBelt = this.items.filter((i) => i.state === "belt").length;
    const gap =
      intervalAt(this.playedMs, this.mode) *
      (chaos?.kind === "storm" ? QUICK_CHAOS.STORM_INTERVAL : 1);
    if (this.sinceSpawn >= gap && onBelt < PREP_RUSH.MAX_ON_BELT) {
      this.sinceSpawn = 0;
      this.spawn();
    }
    this.sinceStats += dt;
    if (this.sinceStats >= 250) {
      this.sinceStats = 0;
      this.emitStats();
    }
    if (rushOver(this.playedMs - this.extraMs, this.stats, this.mode)) this.end(true);
  }

  /** A golden ingredient is tinted gold; every other one is drawn as it is. */
  private tint(it: Item): void {
    if (it.golden) {
      it.img.setTint(0xffd24a);
      // the sparkle picture lies over the golden ingredient and turns slowly (still when Reduced motion is on)
      if (this.textures.exists("kc-golden-sparkle")) {
        const size = it.r * 2.6;
        it.spark ??= this.add.image(it.x, it.img.y, "kc-golden-sparkle").setDepth(6);
        it.spark.setDisplaySize(size, size).setPosition(it.x, it.img.y).setVisible(true);
      }
    } else {
      it.img.clearTint();
      it.spark?.setVisible(false);
    }
  }

  /** A new chaos moment: say what it is (a short banner) and, for the golden one, queue a golden ingredient. */
  private noteChaos(chaos: { index: number; kind: ChaosKind } | null): void {
    if (!chaos || chaos.index === this.chaosShown) return;
    this.chaosShown = chaos.index;
    if (chaos.kind === "golden") this.goldenNext = true;
    this.banner?.destroy();
    const size = Math.round(Math.max(22, this.u * 0.1));
    const label = this.add
      .text(0, 0, CHAOS_NAMES[chaos.kind], {
        fontFamily: "Fraunces, serif",
        fontSize: `${size}px`,
        fontStyle: "900",
        // on the painted kitchen the dark brown vanishes: cream with a dark outline reads on any picture
        color: this.artOn() ? "#fff4d6" : "#7a3f12",
        ...(this.artOn() ? { stroke: "#4a2a10", strokeThickness: Math.round(size * 0.16) } : {}),
      })
      .setOrigin(0.5);
    const parts: Phaser.GameObjects.GameObject[] = [label];
    const iconKey = `kc-chaos-${chaos.kind}`;
    if (this.textures.exists(iconKey)) {
      // the moment's own little picture sits before its name
      const icon = this.add
        .image(-(label.width / 2) - size * 0.75, 0, iconKey)
        .setDisplaySize(size * 1.5, size * 1.5);
      parts.push(icon);
      label.setX(size * 0.75);
    }
    const banner = this.add.container(this.w / 2, this.h * 0.2, parts).setDepth(25);
    this.banner = banner;
    this.tweens.add({
      targets: banner,
      alpha: 0,
      y: banner.y - (this.reduced() ? 0 : 24),
      delay: 1100,
      duration: 500,
      onComplete: () => {
        banner.destroy();
        if (this.banner === banner) this.banner = null;
      },
    });
  }

  private spawn(): void {
    const kind = this.next();
    const chaos = this.mode === "quick" ? chaosAt(this.playedMs) : null;
    const assisted = this.assist && this.playedMs < QUICK_TASTER.ASSIST_MS ? QUICK_TASTER.SCALE : 1;
    const big = chaos?.kind === "giant" ? QUICK_CHAOS.GIANT_SCALE : assisted;
    const golden = this.goldenNext;
    this.goldenNext = false;
    const r = this.radiusOf(kind) * big;
    const x = this.beltStart() - r;
    const free = this.items.find((i) => i.state === "free");
    if (free) {
      free.kind = kind;
      free.r = r;
      free.x = x;
      free.state = "belt";
      free.golden = golden;
      free.scale = big;
      free.img
        .setTexture(`rush-${kind}`)
        .setPosition(x, this.beltY())
        .setAlpha(1)
        .setScale(big)
        .setAngle(0)
        .setVisible(true);
      this.tint(free);
      return;
    }
    const img = this.add.image(x, this.beltY(), `rush-${kind}`).setDepth(5).setScale(big);
    const item: Item = { img, kind, x, r, state: "belt", golden, scale: big };
    this.items.push(item);
    this.tint(item);
  }

  private emitStats(): void {
    this.bus.emit(RUSH_EVT.STATS, {
      stats: this.stats,
      msLeft: Math.max(0, durationOf(this.mode) + this.extraMs - this.playedMs),
      onBelt: this.items.filter((i) => i.state === "belt").length,
    } satisfies RushStatsPayload);
  }

  private reduced(): boolean {
    return (
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("kc-reduced-motion")
    );
  }

  // ── scoring: exactly once per item ───────────────────────────────────
  private cut(it: Item, clean: boolean, angle: number, at?: Pt): void {
    if (it.state !== "belt") return;
    it.state = "done";
    const before = this.stats.combo;
    this.stats = scoreCut(this.stats, clean, it.golden ? QUICK_CHAOS.GOLDEN_BONUS : 0);
    if (it.golden) AudioManager.playPerfectThunk();
    AudioManager.playIngredientSlice(it.kind, clean ? 0.9 : 0.5, 90);
    if (this.mode === "quick") {
      // Quick Cut sound: the combo hit climbs one note a cut (recorded files, pre-pitched offline), a clean cut adds the deeper thunk.
      AudioManager.playComboHit(this.stats.combo);
      if (clean) AudioManager.playPerfectThunk();
    }
    if (this.mode === "quick") buzz(clean ? 14 : 8); // Quick Cut: a tick under the finger (game/haptics.ts: off with Reduced motion or the toggle)
    if (this.stats.combo > before && this.stats.combo % PREP_RUSH.POINTS.COMBO_EVERY === 0) {
      AudioManager.playComboMilestone(
        Math.min(4, this.stats.combo / PREP_RUSH.POINTS.COMBO_EVERY - 1),
      );
      if (this.mode === "quick") this.milestoneBeat();
    }
    this.splitIntoBowl(it, angle, clean, at);
    if (this.pot) this.setFlame(this.stats.combo);
    this.emitStats();
  }

  /** Quick Cut juice: a short slow-motion dip and a soft white flash (the freeze-frame) on every combo milestone. Skipped with Reduced motion. */
  private milestoneBeat(): void {
    if (this.reduced()) return;
    this.slowLeftMs = QUICK_JUICE.SLOW_MS;
    this.tweens.timeScale = QUICK_JUICE.SLOW_FACTOR;
    const flash = this.add
      .rectangle(
        0,
        0,
        this.scale.width * 2,
        this.scale.height * 2,
        0xffffff,
        QUICK_JUICE.FLASH_ALPHA,
      )
      .setOrigin(0, 0)
      .setDepth(20);
    // the flash fades on the real clock: tweens run slow while the beat lasts, so it is timed against that
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: QUICK_JUICE.FLASH_MS * QUICK_JUICE.SLOW_FACTOR,
      onComplete: () => flash.destroy(),
    });
  }

  private miss(it: Item): void {
    if (it.state !== "belt") return;
    it.state = "done";
    this.stats = scoreMiss(this.stats);
    AudioManager.playSfx("plate");
    const bin = this.bin();
    if (this.pot) {
      // into the bucket: it drops behind the bucket's front (the bucket body is drawn over it)
      this.setFlame(0);
      it.img.setDepth(2.5);
    }
    this.tweens.add({
      targets: it.img,
      x: bin.x,
      y: this.pot ? this.bucketMouthY() : bin.y,
      alpha: 0.2,
      scale: 0.6,
      duration: this.reduced() ? 120 : 420,
      ease: Phaser.Math.Easing.Quadratic.In,
      onComplete: () => this.release(it),
    });
    this.emitStats();
  }

  /** The cut food: the pot version slices it by polygon (potSplit); the plain versions split the texture in two halves that hop into the bowl. */
  private splitIntoBowl(it: Item, angle: number, clean: boolean, at?: Pt): void {
    if (this.pot) {
      // the pot version: the food is sliced where the knife went, and its pieces fly on (can be sliced again)
      this.potSplit(it, at ?? { x: it.x, y: this.beltY() }, {
        x: Math.cos(angle),
        y: Math.sin(angle),
      });
      this.cutBurst(it, clean);
      this.release(it);
      return;
    }
    const key = `rush-${it.kind}`;
    const src = this.textures.get(key).getSourceImage() as HTMLCanvasElement;
    const tw = src.width;
    const th = src.height;
    // a carrot is cut ACROSS (never turned to the swipe, which would stand it on its end)
    const rot = it.kind === "carrot" ? 0 : angle - Math.PI / 2;
    const bowl = this.bowl();
    const nx = Math.cos(rot);
    const ny = Math.sin(rot);
    [0, 1].forEach((side) => {
      const half = this.add
        .image(it.x, this.beltY(), key)
        .setDepth(6)
        .setRotation(rot)
        .setScale(it.scale ?? 1);
      if (it.golden) half.setTint(0xffd24a);
      half.setCrop(side === 0 ? 0 : tw / 2, 0, tw / 2, th);
      const dir = side === 0 ? -1 : 1;
      if (this.reduced()) {
        this.tweens.add({
          targets: half,
          alpha: 0,
          duration: 200,
          onComplete: () => half.destroy(),
        });
        return;
      }
      if (this.mode === "quick") {
        this.fallingHalf(half, it, dir, nx, ny, rot);
        return;
      }
      this.tweens.add({
        targets: half,
        x: { from: it.x, to: bowl.x + dir * it.r * 0.5 },
        y: { from: this.beltY(), to: bowl.y - it.r * 0.2 },
        rotation: rot + dir * 0.6,
        scale: 0.8,
        alpha: { from: 1, to: 0.85 },
        duration: 520,
        ease: Phaser.Math.Easing.Back.In,
        onStart: () => half.setPosition(it.x + nx * dir * 6, this.beltY() + ny * dir * 6),
        onComplete: () =>
          this.tweens.add({
            targets: half,
            alpha: 0,
            duration: 260,
            onComplete: () => half.destroy(),
          }),
      });
    });
    this.cutBurst(it, clean);
    this.release(it);
  }

  /** The juice dots that fly out of a cut (Quick Cut every cut, Prep Rush a clean one). */
  private cutBurst(it: Item, clean: boolean): void {
    const dots = this.mode === "quick" ? (clean ? QUICK_JUICE.DOTS_CLEAN : QUICK_JUICE.DOTS) : 5;
    if (!((clean || this.mode === "quick") && !this.reduced())) return;
    for (let i = 0; i < dots; i++) {
      const a = (i / dots) * Math.PI * 2;
      const dot = this.add
        .circle(it.x, this.beltY(), this.mode === "quick" ? 3.2 : 2.4, this.look.dot ?? 0xd8a03d, 1)
        .setDepth(7);
      this.tweens.add({
        targets: dot,
        x: it.x + Math.cos(a) * it.r * 0.9,
        y: this.beltY() + Math.sin(a) * it.r * 0.9,
        alpha: 0,
        duration: 360,
        onComplete: () => dot.destroy(),
      });
    }
  }

  /**
   * Quick Cut juice: a half hops up and away from the cut, falls, bounces once on the board and rolls on a little before it fades. A few tweens per half
   * (the halves are one-off images, destroyed at the end), so the frame rate holds on a mid phone.
   */
  private fallingHalf(
    half: Phaser.GameObjects.Image,
    it: Item,
    dir: number,
    nx: number,
    ny: number,
    rot: number,
  ): void {
    const x0 = it.x + nx * dir * 6;
    const y0 = this.beltY() + ny * dir * 6;
    const hop = it.r * QUICK_JUICE.HOP;
    const floorY = this.beltY() + it.r * 1.6;
    const drift = dir * it.r * 0.9;
    half.setPosition(x0, y0);
    this.tweens.add({
      targets: half,
      x: x0 + drift * 1.6,
      rotation: rot + dir * 2.4,
      duration: 700,
      ease: Phaser.Math.Easing.Quadratic.Out,
    });
    this.tweens.add({
      targets: half,
      y: y0 - hop,
      duration: 180,
      ease: Phaser.Math.Easing.Quadratic.Out,
      onComplete: () =>
        this.tweens.add({
          targets: half,
          y: floorY,
          duration: 520,
          ease: Phaser.Math.Easing.Bounce.Out,
          onComplete: () =>
            this.tweens.add({
              targets: half,
              alpha: 0,
              x: half.x + drift * 0.5,
              duration: 260,
              onComplete: () => half.destroy(),
            }),
        }),
    });
  }

  /** Back to the pool, hidden until the next spawn. */
  private release(it: Item): void {
    it.state = "free";
    this.tweens.killTweensOf(it.img);
    it.img.setDepth(5).setVisible(false);
    it.spark?.setVisible(false);
  }

  // ── input: one swipe (or tap) cuts what it crosses ───────────────────
  private onDown(p: Phaser.Input.Pointer): void {
    if (!this.running) return;
    this.swipe = { start: { x: p.x, y: p.y }, last: { x: p.x, y: p.y }, moved: 0 };
  }

  private onMove(p: Phaser.Input.Pointer): void {
    const s = this.swipe;
    if (!this.running || !s || !p.isDown) return;
    const now = { x: p.x, y: p.y };
    s.moved += Math.hypot(now.x - s.last.x, now.y - s.last.y);
    if (s.moved > 12) {
      for (const it of this.items) {
        if (it.state !== "belt") continue;
        if (segmentNear(s.last, now, it.x, this.beltY(), it.r)) {
          const clean = isCleanCut(s.start, now, it.x, this.beltY(), it.r);
          this.cut(it, clean, Math.atan2(now.y - s.start.y, now.x - s.start.x), now);
        }
      }
      // the pot version: the same swipe slices the pieces already flying (Fruit-Ninja style)
      if (this.pot) for (const pc of [...this.pieces]) this.sliceFlying(pc, s.last, now, s.start);
    }
    s.last = now;
  }

  private onUp(p: Phaser.Input.Pointer): void {
    const s = this.swipe;
    this.swipe = null;
    if (!this.running || !s || s.moved > 12) return;
    // A tap: cuts the ingredient under the finger (never a clean cut — tap is the relaxed way).
    const hit = this.items.find(
      (it) => it.state === "belt" && Math.hypot(p.x - it.x, p.y - this.beltY()) <= it.r,
    );
    if (hit) {
      this.cut(hit, false, Math.PI / 2);
      return;
    }
    // a tap on a flying piece slices it across its middle
    if (this.pot) {
      const pt = { x: p.x, y: p.y };
      const pc = this.pieces.find((q) => !q.landing && Math.hypot(p.x - q.x, p.y - q.y) <= 30);
      if (pc)
        this.sliceFlying(
          pc,
          { x: pt.x - 4, y: pt.y },
          { x: pt.x + 4, y: pt.y },
          { x: pt.x - 4, y: pt.y },
        );
    }
  }
}
