import { lazy } from "react";

/**
 * The poster is its own chunk (like lazyPrepRush.ts): it, its stylesheet and its painted pieces load the first time a poster is due and never join
 * the first load (the YouTube load gate, `tools/e2e/loadtime.mjs`).
 */
export const Poster = lazy(() => import("./Poster").then((m) => ({ default: m.Poster })));

/** The tutorial overlay (CoachMarks.tsx): its own chunk too, for the same reason. */
export const CoachMarks = lazy(() =>
  import("./CoachMarks").then((m) => ({ default: m.CoachMarks })),
);
