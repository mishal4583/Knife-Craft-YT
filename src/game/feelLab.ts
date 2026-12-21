/**
 * THE FEEL LAB (developer 2026-12-06, plan Step 0): a small panel on the cutting screen, opened with `?feelHud` (a developer preview; nobody sees it
 * otherwise). It switches the cut-feel level while playing (config/cutFeel.ts) and measures what each level does to a session: frames per second, the slowest frames, cuts, perfect
 * cuts and cuts a minute, and the JS heap where the browser tells it. Per level, so two levels played back to back can be compared on a phone.
 *
 * Presentation only. It reads the scene's cut and frame counts; it never touches the game's state, the save, the ledger or any rule. No storage and no network: the numbers
 * stay in memory (`window.__feel.report()` returns them for the browser tests). Developer words, English only.
 */
import {
  FEEL_LEVELS,
  feelLevel,
  onFeelLevel,
  setFeelLevel,
  type FeelLevel,
} from "./config/cutFeel";

type Stats = {
  /** Seconds spent cutting at this level. */
  seconds: number;
  frames: number;
  /** Frame times, ms (a ring of the latest 600). */
  ring: number[];
  cuts: number;
  perfects: number;
  maxCombo: number;
};

const empty = (): Stats => ({ seconds: 0, frames: 0, ring: [], cuts: 0, perfects: 0, maxCombo: 0 });
const stats: Record<FeelLevel, Stats> = { 0: empty(), 1: empty(), 2: empty(), 3: empty() };

export const feelHudWanted = (): boolean =>
  typeof location !== "undefined" && /[?&]feelHud\b/.test(location.search);

/**
 * `?stageTier=1..3` (a lab and screenshot aid, like `?feelHud`): holds the cutting stage at that combo tier so a board's and a knife's light can be seen without ten clean cuts.
 * Looks only: no rule, grade or save reads the tier. Null (the usual case) = the real combo.
 */
export function feelStageTier(): 0 | 1 | 2 | 3 | null {
  if (typeof location === "undefined") return null;
  const m = /[?&]stageTier=([0-3])\b/.exec(location.search);
  return m ? (Number(m[1]) as 0 | 1 | 2 | 3) : null;
}

/** One frame of the cutting scene (`delta` ms). */
export function feelFrame(delta: number): void {
  const s = stats[feelLevel()];
  // A pause or a background gap is not a slow frame: skip anything over a second.
  if (!(delta > 0) || delta > 1000) return;
  s.seconds += delta / 1000;
  s.frames++;
  s.ring.push(delta);
  if (s.ring.length > 600) s.ring.shift();
}

/** One cut landed. */
export function feelCut(perfect: boolean, combo: number): void {
  const s = stats[feelLevel()];
  s.cuts++;
  if (perfect) s.perfects++;
  if (combo > s.maxCombo) s.maxCombo = combo;
}

export type FeelRow = {
  level: FeelLevel;
  name: string;
  seconds: number;
  fps: number;
  /** The 95th-percentile frame time, ms (the stutter, not the average). */
  p95: number;
  cuts: number;
  perfectPct: number;
  cutsPerMin: number;
  maxCombo: number;
};

export function feelReport(): FeelRow[] {
  return FEEL_LEVELS.map(({ level, name }) => {
    const s = stats[level];
    const sorted = [...s.ring].sort((a, b) => a - b);
    const avg = s.ring.length ? s.ring.reduce((a, b) => a + b, 0) / s.ring.length : 0;
    return {
      level,
      name,
      seconds: Math.round(s.seconds),
      fps: avg > 0 ? Math.round(1000 / avg) : 0,
      p95: sorted.length ? Math.round(sorted[Math.floor(sorted.length * 0.95)]!) : 0,
      cuts: s.cuts,
      perfectPct: s.cuts ? Math.round((100 * s.perfects) / s.cuts) : 0,
      cutsPerMin: s.seconds > 5 ? Math.round((s.cuts * 60) / s.seconds) : 0,
      maxCombo: s.maxCombo,
    };
  });
}

const heapMb = (): number | null => {
  const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return m ? Math.round(m.usedJSHeapSize / 1048576) : null;
};

let panel: HTMLDivElement | null = null;
let timer = 0;
let unsub: (() => void) | null = null;

function paint(): void {
  if (!panel) return;
  const now = feelLevel();
  const rows = feelReport()
    .filter((r) => r.seconds > 0 || r.level === now)
    .map(
      (r) =>
        `${r.level === now ? "▶" : " "} ${r.name}: ${r.fps} fps, p95 ${r.p95} ms, ${r.cuts} cuts (${r.perfectPct}% perfect), ${r.cutsPerMin}/min, x${r.maxCombo}`,
    )
    .join("\n");
  const heap = heapMb();
  const chip = panel.querySelector<HTMLButtonElement>("[data-feel-chip]");
  if (chip) chip.textContent = `feel ${now}`;
  const out = panel.querySelector<HTMLPreElement>("[data-feel-out]");
  if (out) out.textContent = `${rows}${heap === null ? "" : `\nheap ${heap} MB`}`;
  for (const b of panel.querySelectorAll<HTMLButtonElement>("button[data-feel]"))
    b.style.background = Number(b.dataset["feel"]) === now ? "#c9962e" : "#3b2a1a";
}

/** Show the panel (the scene calls this when a cutting session starts). A no-op without `?feelHud`. A small chip (48 px) opens it, so it never covers the game. */
export function feelHudShow(): void {
  if (!feelHudWanted() || typeof document === "undefined" || panel) return;
  panel = document.createElement("div");
  panel.setAttribute("data-testid", "feel-lab");
  panel.style.cssText =
    "position:fixed;right:6px;top:64px;z-index:9999;max-width:calc(100vw - 12px);display:flex;flex-direction:column;align-items:flex-end;gap:4px;font:11px/1.3 ui-monospace,monospace;color:#f6e7c8;pointer-events:none";
  const chip = document.createElement("button");
  chip.type = "button";
  chip.setAttribute("data-feel-chip", "");
  chip.style.cssText =
    "min-width:48px;min-height:48px;padding:0 8px;border:1px solid #c9962e;border-radius:24px;background:rgba(20,12,6,.82);color:#f6e7c8;font:inherit;pointer-events:auto";
  const body = document.createElement("div");
  body.setAttribute("data-feel-body", "");
  body.style.cssText =
    "display:none;padding:6px;border-radius:10px;background:rgba(20,12,6,.9);pointer-events:none";
  chip.onclick = () => {
    body.style.display = body.style.display === "none" ? "block" : "none";
  };
  const row = document.createElement("div");
  row.style.cssText = "display:flex;gap:6px;pointer-events:auto;margin-bottom:4px";
  for (const { level, name } of FEEL_LEVELS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset["feel"] = String(level);
    b.textContent = `${level} ${name}`;
    // 48 px targets (the project rule), even in a developer panel
    b.style.cssText =
      "min-width:48px;min-height:48px;padding:0 6px;border:1px solid #c9962e;border-radius:8px;color:#f6e7c8;font:inherit";
    b.onclick = () => setFeelLevel(level);
    row.appendChild(b);
  }
  const out = document.createElement("pre");
  out.setAttribute("data-feel-out", "");
  out.style.cssText = "margin:0;white-space:pre-wrap";
  body.append(row, out);
  panel.append(chip, body);
  document.body.appendChild(panel);
  unsub = onFeelLevel(paint);
  timer = window.setInterval(paint, 700);
  paint();
}

/** Hide the panel (the scene calls this when the session ends). */
export function feelHudHide(): void {
  if (timer) window.clearInterval(timer);
  timer = 0;
  unsub?.();
  unsub = null;
  panel?.remove();
  panel = null;
}

if (typeof window !== "undefined") {
  (window as unknown as { __feel?: unknown }).__feel = {
    report: feelReport,
    level: feelLevel,
    set: (l: FeelLevel) => setFeelLevel(l),
  };
}
