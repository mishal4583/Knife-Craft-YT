import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import viteReact from "@vitejs/plugin-react";

// Plain static Vite + React SPA — no server framework, no SSR, no Nitro
// worker build. YouTube Playables ships as a static ZIP (index.html +
// assets/, no backend), so `vite build` here produces exactly that in
// dist/. See the migration report for why TanStack Start (a server
// framework) was removed in favour of this.
export default defineConfig({
  // Relative, not root-absolute, asset URLs — the Playables ZIP can be
  // mounted at any path once uploaded, so "/assets/..." would 404 off
  // of a subpath while "./assets/..." always resolves (§39/§41).
  base: "./",
  resolve: {
    // "emoji-jsx" is the game's own JSX runtime (src/lib/emoji-jsx): React's, plus a drawn icon in place of an emoji (Playgama 4.3.2).
    alias: { "@": `${process.cwd()}/src`, "emoji-jsx": `${process.cwd()}/src/lib/emoji-jsx` },
  },
  // The cooking test section (src/game/config/cookTest.ts) is left out of every build but a `VITE_COOK_TEST=1` one.
  // The test page's own pause signal (src/game/webTestPage.ts) is only in a `VITE_WEB_TEST_PAGE=1` build: the GitHub page's (deploy.yml), never YouTube's.
  define: {
    __COOK_TEST__: JSON.stringify(process.env["VITE_COOK_TEST"] === "1"),
    __WEB_TEST_PAGE__: JSON.stringify(process.env["VITE_WEB_TEST_PAGE"] === "1"),
  },
  server: { host: "::", port: 8080 },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    viteReact({ jsxImportSource: "emoji-jsx" }),
  ],
  build: {
    outDir: "dist",
    assetsDir: "assets",
    // Keep individual chunks under the Playables per-file guidance (§31).
    chunkSizeWarningLimit: 512,
  },
});
