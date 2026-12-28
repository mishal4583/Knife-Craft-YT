/**
 * THE TEST PAGE'S PAUSE SIGNAL (developer 2026-12-28: "the game audio is playing after tab switching and browser minimizing").
 *
 * Inside YouTube the platform tells the game when to stop (`ytgame.system.onPause` / `onResume`), and certification (Integration 6) forbids using the
 * Page Visibility API there. The GitHub Pages test page has no YouTube round it, so nothing ever told the game that its tab was hidden. Here, and ONLY in that
 * page's build (`VITE_WEB_TEST_PAGE=1`, set in .github/workflows/deploy.yml), a hidden page sends the same pause YouTube would send.
 * The normal build (`npm run build`, the one uploaded to YouTube) has none of this file: the YouTube preflight fails a build that does.
 */
import { hostPause } from "./PlayablesSDK";

/** Written on <html> so that a build with this file in it can be recognised (preflight, tests). */
const MARK = "kc-web-test-page";

export function installWebTestPage(): void {
  document.documentElement.dataset["host"] = MARK;
  const tell = () => hostPause(document.hidden);
  document.addEventListener("visibilitychange", tell);
  if (document.hidden) tell();
}
