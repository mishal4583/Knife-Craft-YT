import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { startPlatform } from "@/game/PlayablesSDK";
import { inPlayables, installYouTubeBridge } from "@/game/youtubeBridge";
import { isChunkLoadError, reloadFresh } from "@/lib/freshReload";
import { armBootFailsafe, finishBoot, setBootProgress, warmBootFonts } from "@/lib/bootSplash";
import { hasFloatingBar, startUnderBar } from "@/lib/underBar";
import { startSceneCurtain } from "@/components/kc/common/sceneCurtain";
import { installWebTestPage } from "@/game/webTestPage";
import { App } from "./App";
import "./styles.css";
import "@/components/kc/common/sceneCurtain.css";

declare const __WEB_TEST_PAGE__: boolean | undefined; // vite.config.ts

class GameErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("The game screen failed to render.", error, info.componentStack);
    // The loading screen must never cover the snag screen.
    finishBoot();
    // A screen's file could not be fetched (a new version went out under a phone that still holds the old index.html): start fresh once.
    if (isChunkLoadError(error)) reloadFresh();
  }

  override render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main
        role="alert"
        style={{
          boxSizing: "border-box",
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "#f6e9cf",
          color: "#4a2610",
          fontFamily: '"Lilita One", system-ui, sans-serif',
          textAlign: "center",
        }}
      >
        {/* The toon look (cartoon plan 2026-12-23), inline so it never depends on a stylesheet that may be the thing that failed. */}
        <section
          style={{
            maxWidth: 340,
            padding: "22px 20px 24px",
            border: "3px solid #4a2610",
            borderRadius: 24,
            background: "linear-gradient(180deg, #fef9e9, #fcf4dd)",
            boxShadow: "0 5px 0 #4a2610",
          }}
        >
          <img
            src={`${import.meta.env.BASE_URL}toon/oops.webp`}
            alt=""
            aria-hidden="true"
            width={120}
            height={120}
            style={{ width: 120, height: 120, objectFit: "contain" }}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <h1 style={{ margin: "12px 0 8px", fontSize: 28, fontWeight: 400, lineHeight: 1.1 }}>
            The game hit a snag
          </h1>
          <p style={{ margin: "0 0 20px", fontSize: 17, lineHeight: 1.35, color: "#8a5a24" }}>
            This screen could not load. Reload the game to continue.
          </p>
          <button
            type="button"
            onClick={() => reloadFresh(true)}
            style={{
              minHeight: 52,
              border: "3px solid #4a2610",
              borderRadius: 18,
              padding: "10px 28px",
              background: "linear-gradient(180deg, #9be25a, #4fb52a)",
              color: "#4a2610",
              font: "inherit",
              fontSize: 20,
              cursor: "pointer",
              boxShadow: "0 4px 0 #4a2610",
            }}
          >
            Reload game
          </button>
        </section>
      </main>
    );
  }
}

// Vite reports a lazy chunk's file that could not be fetched here before the screen's own error does.
window.addEventListener("vite:preloadError", (event) => {
  if (reloadFresh()) event.preventDefault();
});

// Start the Playgama Bridge right away (it must finish initializing before any
// SDK call). `game_ready` is sent later, once the Kitchen/Preparation is interactive.
// The failsafe first: if anything below throws, the loading screen still goes away after 20 s.
armBootFailsafe();
// YouTube Playables build: present `ytgame` as the platform BEFORE anything asks for it (no-op outside Playables).
installYouTubeBridge();
startPlatform();
// The GitHub test page only (never in the YouTube build): a hidden tab pauses the game as YouTube's own pause would.
if (typeof __WEB_TEST_PAGE__ !== "undefined" && __WEB_TEST_PAGE__) installWebTestPage();
// The loading screen (index.html) is already on screen; the game's own code has arrived: the bar moves on (src/lib/bootSplash.ts).
setBootProgress(0.3);
// A browser tab on an iPhone: the screen's bottom edge runs on under Safari's floating address bar (looks only).
if (hasFloatingBar() && !inPlayables()) startUnderBar();
// No room, board or backdrop ever shows its things before its own picture.
startSceneCurtain();
warmBootFonts();

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("#root element missing from index.html");

createRoot(rootEl).render(
  <StrictMode>
    <GameErrorBoundary>
      <App />
    </GameErrorBoundary>
  </StrictMode>,
);
