/**
 * HAPTICS (YouTube Playables Design 2: "if the game includes haptic feedback, game MUST provide a way to toggle
 * haptic feedback on and off"; developer 2026-12-04). The ONE place that calls `navigator.vibrate`: the knife's
 * cut and the peeler (PreparationScene, knifeFx) and the wash-up sink go through `buzz`. Settings → Vibration
 * (`settings.haptics`, absent = on) feeds `applyHapticSettings`; Reduced motion also turns it off.
 */
let enabled = true;

/** Settings → Vibration and Reduced motion. Called when a save loads and whenever either changes. */
export function applyHapticSettings(s: {
  haptics?: boolean | undefined;
  reducedMotion?: boolean | undefined;
}): void {
  enabled = s.haptics !== false && s.reducedMotion !== true;
}

export function hapticsEnabled(): boolean {
  return enabled;
}

/** A short buzz of `ms` milliseconds, only when the player has vibration on and the device can do it. */
export function buzz(ms: number): void {
  if (!enabled || ms <= 0) return;
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(ms);
  } catch {
    /* no vibration on this device */
  }
}
