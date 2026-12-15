/**
 * THE CUT EFFECT SPRITES (developer 2026-12-15, "add more effects if possible ... to make cutting less boring"): 57 painted frames in 13 effects (Codex art in `FX Assets/cut-fx/`,
 * turned into `public/cut-fx/*.webp` by `scripts/make-cut-fx-assets.py`). Each effect is a few frames of one animation (small, big, fading) that the scene plays in order at a place.
 *
 * Looks only: no cut, grade, pay, Reputation or save reads any of it, and none runs under Calm, Reduced motion or once the dish is plated (the callers check the same gates as the
 * effects they sit beside). The frames are fetched in the background, on first use, a set at a time; an effect whose frames have not arrived yet is simply skipped, never waited for.
 * No random: the frame set, angle and side come from the cut count, so the same run looks the same.
 */
import Phaser from "phaser";
import { CUT_SPRITES, type CutSpriteSet } from "../config/cutSpriteList";

export {
  CUT_SPRITES,
  JUICE_SETS,
  juiceSetFor,
  juiceStyleFor,
  type CutSpriteSet,
} from "../config/cutSpriteList";

const base = (): string =>
  (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";

/** The file name (without folder or extension) of a frame, 1-based. */
export const cutSpriteName = (set: CutSpriteSet, frame: number): string => `${set}-${frame}`;
export const cutSpriteUrl = (set: CutSpriteSet, frame: number): string =>
  `${base()}cut-fx/${cutSpriteName(set, frame)}.webp`;
const textureKey = (set: CutSpriteSet, frame: number): string => `cutfx-${set}-${frame}`;

export type PlayOpts = {
  /** The sprite's width on screen, in scene pixels. */
  size: number;
  /** Degrees; the picture's own direction when 0. */
  angle?: number;
  /** Mirror left to right. */
  flip?: boolean;
  /** Milliseconds for the whole animation (default 360). */
  ms?: number;
  /** How much bigger it is at the end than the start (default 1.25). */
  grow?: number;
  /** The depth (default 25: above the food, under the cast and the words). */
  depth?: number;
  /** Peak opacity (default 1). */
  alpha?: number;
  /** A drift while it plays, in scene pixels. */
  dx?: number;
  dy?: number;
  /** Add the light on top of the board instead of covering it (default true: these are glows). */
  add?: boolean;
  /** Colours the picture (multiplied, so use it on the white splash only). */
  tint?: number;
};

export class CutSprites {
  private readonly pending = new Set<CutSpriteSet>();
  /** The effects on screen: a hard ceiling, so a fast run can never pile them up (a destroyed one, e.g. after a restart, is dropped from the count). */
  private readonly alive = new Set<Phaser.GameObjects.Image>();
  static readonly MAX_LIVE = 10;

  constructor(private readonly scene: Phaser.Scene) {}

  /** Starts fetching these sets in the background (once each). */
  request(sets: readonly CutSpriteSet[]): void {
    const todo: [string, string][] = [];
    for (const set of sets) {
      if (this.has(set) || this.pending.has(set)) continue;
      this.pending.add(set);
      for (let f = 1; f <= CUT_SPRITES[set]; f++)
        todo.push([textureKey(set, f), cutSpriteUrl(set, f)]);
    }
    if (!todo.length) return;
    const loader = this.scene.load;
    for (const [key, url] of todo) if (!this.scene.textures.exists(key)) loader.image(key, url);
    loader.once(Phaser.Loader.Events.COMPLETE, () => {
      for (const s of [...this.pending]) if (this.has(s)) this.pending.delete(s);
    });
    if (!loader.isLoading()) loader.start();
  }

  /** Every frame of the set is a texture. */
  has(set: CutSpriteSet): boolean {
    for (let f = 1; f <= CUT_SPRITES[set]; f++)
      if (!this.scene.textures.exists(textureKey(set, f))) return false;
    return true;
  }

  /**
   * Plays an effect at a place: its frames in order, a little bigger each time, fading out over the last third. Returns false (and starts the fetch) when the frames are not
   * here yet, or when too many effects are already showing.
   */
  play(set: CutSpriteSet, x: number, y: number, o: PlayOpts): boolean {
    if (!this.has(set)) {
      this.request([set]);
      return false;
    }
    for (const img of this.alive) if (!img.scene) this.alive.delete(img);
    if (this.alive.size >= CutSprites.MAX_LIVE) return false;
    const n = CUT_SPRITES[set];
    const first = this.scene.add
      .image(x, y, textureKey(set, 1))
      .setDepth(o.depth ?? 25)
      .setAngle(o.angle ?? 0)
      .setFlipX(!!o.flip)
      .setAlpha(0);
    if (o.add ?? true) first.setBlendMode(Phaser.BlendModes.ADD);
    if (o.tint !== undefined) first.setTint(o.tint);
    const w0 = first.width || 256;
    const k0 = o.size / w0;
    const grow = o.grow ?? 1.25;
    first.setScale(k0 * 0.7);
    this.alive.add(first);
    let shown = 0;
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: o.ms ?? 360,
      ease: Phaser.Math.Easing.Cubic.Out,
      onUpdate: (tw) => {
        if (!first.scene) return;
        const p = tw.getValue() ?? 0;
        const frame = Math.min(n - 1, Math.floor(p * n));
        if (frame !== shown) {
          shown = frame;
          first.setTexture(textureKey(set, frame + 1));
        }
        const wanted = o.size / (first.width || w0);
        first.setScale(wanted * (0.7 + (grow - 0.7) * p));
        first.setAlpha(
          (o.alpha ?? 1) *
            (p < 0.15 ? p / 0.15 : p > 0.66 ? Math.max(0, 1 - (p - 0.66) / 0.34) : 1),
        );
        first.setPosition(x + (o.dx ?? 0) * p, y + (o.dy ?? 0) * p);
      },
      onComplete: () => {
        this.alive.delete(first);
        first.destroy();
      },
    });
    return true;
  }
}
