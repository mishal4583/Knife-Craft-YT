// A stylesheet stays in the page once its screen has been opened, so a rule written for one screen can break another one for the rest of the session. That is what made the dining
// room's guests invisible (developer 2026-12-07, "still no customer is visible"): the Restaurant map's stylesheet had a bare `.guest-sitting-pose { opacity: 0 }`.
//   A every rule that names a shared figure class is limited to its own screen;
//   B no component stylesheet HIDES, by a bare class selector, a class that code outside the files importing it also uses;
//   C two component stylesheets never both style the same bare class.
// Run: npx tsx scripts/css-scope-qa.mts
import fs from "node:fs";
import path from "node:path";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p.replace(/\\/g, "/")];
  });
const files = walk("src");
const read = (p: string) => fs.readFileSync(p, "utf8");
const code = files.filter((f) => /\.tsx?$/.test(f)).map((f) => ({ file: f, text: read(f) }));
const sheets = files.filter((f) => f.endsWith(".css"));

type Rule = { sheet: string; selector: string; body: string };
/** Every style rule of a stylesheet, one selector at a time (inside @media / @supports too; keyframes are not rules). */
function rulesOf(sheet: string): Rule[] {
  const css = read(sheet).replace(/\/\*[\s\S]*?\*\//g, "");
  const out: Rule[] = [];
  const read1 = (from: number, to: number) => {
    let start = from;
    for (let i = from; i < to; i++) {
      if (css[i] === ";") start = i + 1;
      if (css[i] !== "{") continue;
      let depth = 1;
      let j = i + 1;
      for (; depth > 0 && j < css.length; j++)
        depth += css[j] === "{" ? 1 : css[j] === "}" ? -1 : 0;
      const prelude = css.slice(start, i).trim();
      if (/^@(media|supports|container|layer)/.test(prelude)) read1(i + 1, j - 1);
      else if (!prelude.startsWith("@"))
        for (const selector of prelude.split(",").map((s) => s.trim()))
          out.push({ sheet, selector, body: css.slice(i + 1, j - 1) });
      i = j - 1;
      start = j;
    }
  };
  read1(0, css.length);
  return out;
}
const rules = sheets.flatMap(rulesOf);
const nameOf = (f: string) => path.posix.basename(f);
const importersOf = (sheet: string) =>
  code.filter((c) =>
    new RegExp(`["'][^"']*/${nameOf(sheet).replace(".", "\\.")}["']`).test(c.text),
  );
/** A component's own stylesheet (the app-wide one under src/ itself is meant to apply everywhere). */
const own = sheets.filter((s) => s.startsWith("src/components/"));

console.log("A. Shared figure classes are always limited to a screen");
{
  const FIGURE = /\.guest-(pose|walking-pose|sitting-pose|leg-swing|arm-swing)(?![\w-])/;
  const SCOPE = /^\.(sf|floor-life|floor-pose-walk|floor-pose-sit|guest-sprite)(?![\w-])/;
  const loose = rules.filter((r) => FIGURE.test(r.selector) && !SCOPE.test(r.selector));
  assert(
    rules.some((r) => FIGURE.test(r.selector)) && loose.length === 0,
    "A1: no rule reaches a guest's pose from outside its own screen",
    loose.map((r) => `${nameOf(r.sheet)} ${r.selector}`),
  );
}

console.log("B. A component stylesheet never hides what another screen draws");
{
  const HIDES = /(^|;)\s*(opacity\s*:\s*0\s*(;|$)|display\s*:\s*none|visibility\s*:\s*hidden)/;
  const bare = rules.filter(
    (r) => own.includes(r.sheet) && /^\.[\w-]+$/.test(r.selector) && HIDES.test(r.body.trim()),
  );
  const leaks = bare.flatMap((r) => {
    const name = r.selector.slice(1);
    // the screen = the files that import the stylesheet, and the parts in its folder that nothing outside the folder imports (GuestPoses is imported outside, so it is not one)
    const dir = path.posix.dirname(r.sheet);
    const outsideCode = code.filter((c) => path.posix.dirname(c.file) !== dir);
    const parts = code.filter((c) => {
      if (path.posix.dirname(c.file) !== dir) return false;
      const stem = nameOf(c.file).replace(/\.tsx?$/, "");
      return !outsideCode.some((o) => new RegExp(`from\\s+["'][^"']*/${stem}["']`).test(o.text));
    });
    const inside = [...importersOf(r.sheet), ...parts].map((c) => c.file);
    const used = new RegExp(`(?<![\\w-])${name}(?![\\w-])`);
    return code
      .filter((c) => !inside.includes(c.file) && used.test(c.text))
      .map((c) => `${nameOf(r.sheet)} ${r.selector} -> ${nameOf(c.file)}`);
  });
  assert(leaks.length === 0, "B1: no bare hiding rule is used outside its importers", leaks);
}

console.log("C. One stylesheet per bare class");
{
  const owners = new Map<string, Set<string>>();
  for (const r of rules) {
    if (!own.includes(r.sheet) || !/^\.[\w-]+$/.test(r.selector)) continue;
    (owners.get(r.selector) ?? owners.set(r.selector, new Set()).get(r.selector)!).add(r.sheet);
  }
  const shared = [...owners].filter(([, s]) => s.size > 1);
  assert(
    own.length > 3 && shared.length === 0,
    "C1: no bare class is styled by two component stylesheets",
    shared.map(([k, s]) => `${k}: ${[...s].map(nameOf).join(", ")}`),
  );
}

console.log(failures ? `\nCSS SCOPE QA: ${failures} FAILED` : "\nCSS SCOPE QA: ALL PASS");
process.exit(failures ? 1 : 0);
