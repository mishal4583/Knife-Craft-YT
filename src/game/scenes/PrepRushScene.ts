import Phaser from "phaser";
import { AudioManager } from "../AudioManager";
import { buzz } from "../haptics";
import { PauseManager } from "../PauseManager";
import { ONION_GEOMETRY, ORANGE_GEOMETRY, POTATO_GEOMETRY, TOMATO_GEOMETRY } from "../definitions";
import { CHAOS_ICON_FILES } from "../collection/art";
import type { QuickLook } from "../collection/collection";
import { paintTomatoTexture } from "../textures/tomatoTexture";
import { paintOnionTexture } from "../textures/onionTexture";
import { paintOrangeTexture } from "../textures/orangeTexture";
import { paintPotatoTexture } from "../textures/potatoTexture";
import {
  EMPTY_STATS,
  PREP_RUSH,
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

const GEOMETRY: Record<RushKind, { RX_FRAC: number; RY_FRAC: number }> = {
  tomato: TOMATO_GEOMETRY,
  onion: ONION_GEOMETRY,
  orange: ORANGE_GEOMETRY,
  potato: POTATO_GEOMETRY,
};

const PAINT: Record<
  RushKind,
  (ctx: CanvasRenderingContext2D, rx: number, ry: number, m: number) => void
> = {
  tomato: (ctx, rx, ry, m) => paintTomatoTexture(ctx, rx, ry, m),
  onion: (ctx, rx, ry, m) => paintOnionTexture(ctx, rx, ry, m, false),
  orange: (ctx, rx, ry, m) => paintOrangeTexture(ctx, rx, ry, m),
  potato: (ctx, rx, ry, m) => paintPotatoTexture(ctx, rx, ry, m, false),
};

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
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribePause?.());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.unsubscribePause?.());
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
  private beltY(): number {
    return this.h * 0.42;
  }
  private beltH(): number {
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
    return { x: this.w * 0.88, y: this.h * 0.7 };
  }
  private radiusOf(kind: RushKind): number {
    return GEOMETRY[kind].RX_FRAC * this.u * PREP_RUSH.SIZE_FRAC;
  }

  /** (Re)paints the ingredient textures at this size and redraws the belt and bins. */
  private layout(): void {
    if (this.w <= 1 || this.h <= 1) return;
    for (const kind of PREP_RUSH.KINDS) {
      const rx = this.radiusOf(kind);
      const ry = GEOMETRY[kind].RY_FRAC * this.u * PREP_RUSH.SIZE_FRAC;
      const m = Math.ceil(rx * 0.12);
      const key = `rush-${kind}`;
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, Math.ceil(2 * (rx + m)), Math.ceil(2 * (ry + m)));
      if (!tex) continue;
      PAINT[kind](tex.context, rx, ry, m);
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
    for (const it of this.items) {
      this.tweens.killTweensOf(it.img);
      it.img.destroy();
      it.spark?.destroy();
    }
    this.items = [];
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
    this.next = rushSequence(this.mode === "quick" && cfg?.seed ? cfg.seed : undefined);
    this.swipe = null;
    this.running = true;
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
        color: "#7a3f12",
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
  private cut(it: Item, clean: boolean, angle: number): void {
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
    this.splitIntoBowl(it, angle, clean);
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
    this.tweens.add({
      targets: it.img,
      x: bin.x,
      y: bin.y,
      alpha: 0.2,
      scale: 0.6,
      duration: this.reduced() ? 120 : 420,
      ease: Phaser.Math.Easing.Quadratic.In,
      onComplete: () => this.release(it),
    });
    this.emitStats();
  }

  /** The two halves (crops of the item's own texture, split along the cut) hop into the bowl. */
  private splitIntoBowl(it: Item, angle: number, clean: boolean): void {
    const key = `rush-${it.kind}`;
    const src = this.textures.get(key).getSourceImage() as HTMLCanvasElement;
    const tw = src.width;
    const th = src.height;
    const rot = angle - Math.PI / 2;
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
    const dots = this.mode === "quick" ? (clean ? QUICK_JUICE.DOTS_CLEAN : QUICK_JUICE.DOTS) : 5;
    if ((clean || this.mode === "quick") && !this.reduced()) {
      for (let i = 0; i < dots; i++) {
        const a = (i / dots) * Math.PI * 2;
        const dot = this.add
          .circle(
            it.x,
            this.beltY(),
            this.mode === "quick" ? 3.2 : 2.4,
            this.look.dot ?? 0xd8a03d,
            1,
          )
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
    this.release(it);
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
    it.img.setVisible(false);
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
          this.cut(it, clean, Math.atan2(now.y - s.start.y, now.x - s.start.x));
        }
      }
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
    if (hit) this.cut(hit, false, Math.PI / 2);
  }
}
