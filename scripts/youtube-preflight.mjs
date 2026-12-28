#!/usr/bin/env node
/**
 * Local, best-effort preflight for the YouTube Playables build (Mediacube). Run after `npm run build`.
 * It catches the MECHANICAL certification mistakes only (YouTube Playables technical requirements, 2026): it is not YouTube's own test suite.
 * Sections it follows: Integration 1, Design 6, Privacy 3 / 5 / 7 / 8, Stability 1-4 / 8-10.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { gzipSync } from "node:zlib";

const DIST = join(process.cwd(), "dist");
const SRC = join(process.cwd(), "src");
const SDK_SRC = "https://www.youtube.com/game_api/v1";
const KIB = 1024;
const MIB = KIB * 1024;

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass, detail });

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

let indexHtml = "";
let files = [];
try {
  indexHtml = readFileSync(join(DIST, "index.html"), "utf8");
  check("dist/index.html exists at the build root", true);
} catch {
  check("dist/index.html exists at the build root", false, "run `npm run build` first");
}

if (indexHtml) {
  files = walk(DIST);

  // Integration 1: the SDK before any game code
  const scriptTags = [...indexHtml.matchAll(/<script\b[^>]*>/gi)];
  const sdkPos = scriptTags.findIndex((m) => m[0].includes(SDK_SRC));
  check("YouTube Playables SDK <script> is in index.html", sdkPos !== -1, SDK_SRC);
  check(
    "the SDK is the first <script> tag (before any game code)",
    sdkPos === 0,
    `position ${sdkPos} of ${scriptTags.length}`,
  );
  const external = scriptTags
    .map((m) => /src=["']([^"']+)["']/.exec(m[0])?.[1])
    .filter((src) => src && /^https?:\/\//.test(src) && src !== SDK_SRC);
  check(
    "no other external <script> (Privacy 3: no calls except Google / YouTube APIs)",
    external.length === 0,
    external.join(", "),
  );
  check(
    "no Playgama Bridge script or config left in the build",
    !/playgama/i.test(indexHtml) && !files.some((f) => /playgama-bridge/i.test(f)),
  );

  // Stability 8: relative paths only
  const absoluteRefs = [...indexHtml.matchAll(/\b(?:src|href)=["'](\/[^"'/][^"']*)["']/gi)].map(
    (m) => m[1],
  );
  check(
    "only relative paths in index.html (Stability 8)",
    absoluteRefs.length === 0,
    absoluteRefs.slice(0, 5).join(", "),
  );

  // Stability 9: file names
  const badNames = files
    .map((f) => relative(DIST, f).replace(/\\/g, "/"))
    .filter((r) => r.split("/").some((part) => !/^[A-Za-z0-9_.-]+$/.test(part)));
  check(
    "file and folder names use only letters, digits, _ - . (Stability 9)",
    badNames.length === 0,
    badNames.slice(0, 5).join(", "),
  );

  // Stability 10, 3, 2: counts and sizes
  check("at most 8,000 files (Stability 10)", files.length <= 8000, `${files.length} files`);
  const sizes = files.map((f) => ({ f, n: statSync(f).size }));
  const total = sizes.reduce((a, b) => a + b.n, 0);
  check(
    "total bundle under 250 MiB (Stability 2)",
    total < 250 * MIB,
    `${(total / MIB).toFixed(1)} MiB`,
  );
  const huge = sizes.filter((x) => x.n >= 30 * MIB);
  check(
    "every file under 30 MiB (Stability 3)",
    huge.length === 0,
    huge.map((x) => relative(DIST, x.f)).join(", "),
  );
  const big = sizes.filter((x) => x.n >= 512 * KIB).length;
  console.log(`info: ${big} files are over 512 KiB (a SHOULD, not a MUST)`);

  // Stability 1: initial bundle (an estimate: what index.html loads directly, gzipped, plus modulepreloads)
  const refs = new Set(
    [...indexHtml.matchAll(/\b(?:src|href)=["']\.?\/?([^"':#?]+\.[a-z0-9]+)["']/gi)]
      .map((m) => m[1])
      .filter((r) => !r.startsWith("http")),
  );
  let initial = 0;
  for (const r of refs) {
    try {
      const data = readFileSync(join(DIST, r));
      initial += [".js", ".css", ".html", ".json", ".svg"].includes(extname(r))
        ? gzipSync(data).length
        : data.length;
    } catch {}
  }
  check(
    "initial bundle under 30 MiB (Stability 1, MUST)",
    initial < 30 * MIB,
    `${(initial / MIB).toFixed(2)} MiB (estimate)`,
  );
  check(
    "initial bundle under 15 MiB (Stability 1, SHOULD)",
    initial < 15 * MIB,
    `${(initial / MIB).toFixed(2)} MiB (estimate)`,
  );

  // Privacy 7: language features YouTube may decline
  const jsFiles = files.filter((f) => f.endsWith(".js"));
  const jsText = jsFiles.map((f) => readFileSync(f, "utf8")).join("\n");
  const count = (re) => (jsText.match(re) ?? []).length;
  check(
    "no cooking test section in the build (config/cookTest.ts, testing only)",
    !/["'`]cook-test["'`]/.test(jsText),
  );
  check(
    "the test page's pause signal is not in the build (webTestPage.ts, Page Visibility: Integration 6)",
    !/kc-web-test-page/.test(jsText),
  );
  check(
    "no WebAssembly, eval() or web workers in the build (Privacy 7)",
    count(/WebAssembly\./g) +
      count(/\beval\(/g) +
      count(/new Worker\(/g) +
      count(/new Function\(/g) ===
      0,
  );
  check(
    "no clickable links to other sites in the build's HTML (Design 6.2)",
    !/<a\b[^>]*href=["']https?:/i.test(indexHtml),
  );
}

// Source rules
let src = "";
try {
  src = walk(SRC)
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/[\\/]webTestPage\.ts$/.test(f))
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");
} catch {}
if (src) {
  // RULE CHANGE (developer 2026-12-28): src/game/webTestPage.ts may read it, because that file is only in the GitHub test page's build; the check on the build itself is below.
  const none = (re) => !re.test(src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""));
  check(
    "no Page Visibility API in our source (Integration 6)",
    none(/document\.hidden|visibilityState|addEventListener\(\s*["']visibilitychange/),
  );
  check("no navigator.language(s) (Internationalization 1)", none(/navigator\.languages?\b/));
  check(
    "no sessionStorage or cookies (progress only through saveData; Integration 4)",
    none(/sessionStorage|document\.cookie/),
  );
  check(
    "no window.open or location redirects to other sites (Design 6.2)",
    none(/window\.open\(|location\.(href|assign|replace)\s*=\s*["']https?:/),
  );
  check("no clipboard access (Privacy 4.1)", none(/navigator\.clipboard/));
  check(
    "the game never overrides `ytgame` (SDK rule)",
    none(/window\.ytgame\s*=[^=]|ytgame\s*=\s*\{/),
  );
}

let failed = 0;
for (const c of checks) {
  if (!c.pass) failed++;
  console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail ? `  (${c.detail})` : ""}`);
}
console.log(
  failed === 0 ? "\nYOUTUBE PREFLIGHT: ALL PASS" : `\nYOUTUBE PREFLIGHT: ${failed} FAILED`,
);
process.exit(failed === 0 ? 0 : 1);
