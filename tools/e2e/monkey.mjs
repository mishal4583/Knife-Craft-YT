// A player who taps everything (deep check 2026-12-28), KC_YOUTUBE_STANDIN=1: random real taps, drags, Esc and platform pauses from a seeded dice (KC_SEED), starting with
// KC_DONE services finished (0 = a new player), for KC_SECS seconds at KC_SIZE. Nothing is held back: posters, guides, Paige, gates and ads (the stand-in answers) all show.
//   FAIL on: a crash or console error, a picture or file that does not load, "undefined" / "NaN" / "[object" / "−$0.00" on screen, a wallet that is not whole cents or that
//   does not match its ledger, or a screen where nothing the player taps changes anything any more (stuck). Each kind is told once, with the last taps and a screenshot.
import { contrast, measure } from "./designmeasure.mjs";
import { boot, freshPlayer, launch, readSave, seedSave, shot, sleep } from "./harness.mjs";

const LOOK = process.env.KC_LOOK === "1"; // also measure how every new state looks, with the design audit's own rules (a fault counts when it is seen twice)
const DONE = Number(process.env.KC_DONE || 0);
const SEED = Number(process.env.KC_SEED || 1);
const SECS = Number(process.env.KC_SECS || 50);
const [width, height] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
let dice = (SEED * 7919 + DONE * 104729 + 13) >>> 0;
const rnd = () => {
  dice = (dice + 0x6d2b79f5) >>> 0;
  let t = dice;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const { browser, page, logs } = await launch({
  nameCard: true,
  poster: true,
  coach: true,
  guides: true,
  helperCard: true,
  pushPosters: true,
});
const missing = [];
page.on("response", (r) => {
  const type = r.headers()["content-type"] || "";
  if (
    r.status() >= 400 ||
    (/\.(webp|png|mp3|webm|mp4|svg)(\?|$)/.test(r.url()) && /html/.test(type))
  )
    missing.push(`${r.status()} ${r.url()}`);
});
await page.setViewport({ width, height });
if (DONE > 0) {
  const all = Array.from({ length: DONE }, (_, i) => `level-${i + 1}`);
  await boot(
    page,
    seedSave({
      credits: Number(process.env.KC_MONEY || 400 + DONE * 400),
      economyLedger: [],
      business: {
        restaurantMigration: { version: 2, atLevel: 1, kit: [], seen: true },
        assistant: undefined,
        chefRecord: {},
        healthInspector: undefined,
        expansion: undefined,
      },
      levelProgress: {
        currentLevelId: `level-${Math.min(91, DONE + 1)}`,
        highestUnlockedLevelId: `level-${Math.min(91, DONE + 1)}`,
        completedLevelIds: all,
      },
    }),
  );
} else {
  await freshPlayer(page);
}
await sleep(2500);

const trail = [];
const told = new Set();
let bad = 0;
async function tell(kind, detail) {
  const key = `${kind} ${String(detail).slice(0, 90)}`;
  if (told.has(key)) return;
  told.add(key);
  bad++;
  console.log(`FAIL ${kind}: ${detail} | after: ${trail.slice(-7).join(" > ")}`);
  await shot(page, `monkey-${DONE}-${SEED}-${bad}`).catch(() => {});
}
const seen = new Map();
const look = () =>
  page.evaluate(() => {
    const W = innerWidth;
    const H = innerHeight;
    const list = [];
    for (const b of document.querySelectorAll('button, [role="button"], a[href], input')) {
      const r = b.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || b.disabled || b.getAttribute("aria-disabled") === "true")
        continue;
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > W || y > H) continue;
      const hit = document.elementFromPoint(x, y);
      if (!hit || !(b.contains(hit) || hit.contains(b))) continue;
      const name = (b.getAttribute("aria-label") || b.textContent || b.dataset.testid || "")
        .trim()
        .replace(/\s+/g, " ");
      list.push({ x, y, name: name.slice(0, 40) });
    }
    const words = document.body.innerText;
    const wrong = words.match(
      /.{0,30}(\bundefined\b|\bNaN\b|\[object |\bInfinity\b|\bnull\b|[-−]\$0\.00).{0,20}/,
    )?.[0];
    const pics = [...document.images]
      .filter(
        (i) => i.complete && !i.naturalWidth && i.getAttribute("src") && i.getClientRects().length,
      )
      .map((i) => i.src);
    const canvas = [...document.querySelectorAll("canvas")].find((c) => {
      const r = c.getBoundingClientRect();
      return r.width > 100 && r.height > 100 && getComputedStyle(c).visibility !== "hidden";
    });
    const c = canvas?.getBoundingClientRect();
    return {
      list,
      wrong,
      pics,
      canvas: c ? { l: c.left, t: c.top, w: c.width, h: c.height } : null,
      // one kind of state = the same named parts and headings on screen
      kind: [...document.querySelectorAll("[data-testid], h1, h2, h3")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 40 && r.height > 14 && r.top < H && r.bottom > 0;
        })
        .map((e) => (e.dataset.testid ?? e.textContent).replace(/\d+/g, "#").slice(0, 24))
        .join("|"),
      sign: `${document.querySelectorAll("*").length}|${words.length}|${words.slice(0, 1500)}`,
    };
  });
/** The faults of the state on screen that are still there 0.7 s later. */
async function looks() {
  const once = async () => {
    const m = await page.evaluate(measure);
    return [...m.out, ...(await contrast(page, m.texts))];
  };
  const name = (x) => x.replace(/ [\d.]+ of .*/, "");
  const first = await once();
  if (!first.length) return;
  await sleep(700);
  const again = new Set((await once()).map(name));
  for (const f of first) if (again.has(name(f))) await tell("look", f.replace("|", " "));
}
const measured = new Set();
const money = async () => {
  const s = await readSave(page).catch(() => null);
  if (!s) return null;
  const ledger = s.economyLedger ?? [];
  return {
    credits: s.credits,
    n: ledger.length,
    sum: ledger.reduce((a, e) => a + e.amount, 0),
    first: ledger[0]?.id,
  };
};
// (the stand-in keeps the save under its own key, read through the game's bridge)
let base = await money();
const end = Date.now() + SECS * 1000;
let taps = 0;
let same = 0;
let was = "";
while (Date.now() < end) {
  const s = await look().catch((e) => ({ error: e.message }));
  if (s.error) {
    await sleep(400);
    continue;
  }
  if (s.wrong) await tell("words", s.wrong);
  for (const p of s.pics) await tell("picture", p);
  for (const m of missing.splice(0)) await tell("file", m);
  for (const l of logs.splice(0))
    if (/^(error|pageerror)/.test(l) || (/^requestfailed/.test(l) && !/ERR_ABORTED/.test(l)))
      await tell("console", l.slice(0, 300));
  same = s.sign === was ? same + 1 : 0;
  was = s.sign;
  if (same === 45)
    await tell(
      "stuck",
      `nothing changes; buttons: ${s.list
        .map((b) => b.name)
        .join(", ")
        .slice(0, 300)}`,
    );
  if (LOOK && !measured.has(s.kind)) {
    measured.add(s.kind);
    await sleep(500);
    await looks().catch(() => {});
  }
  const r = rnd();
  const pick = s.list.filter((b) => !/reset|erase|delete|start over/i.test(b.name));
  if (s.canvas && r < 0.45) {
    // the cutting board and the canvas games: a stroke down, or any drag
    const x = s.canvas.l + s.canvas.w * (0.15 + rnd() * 0.7);
    const y = s.canvas.t + s.canvas.h * (0.25 + rnd() * 0.3);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + (rnd() - 0.5) * 60, y + s.canvas.h * 0.35 * rnd(), { steps: 4 });
    await page.mouse.up();
    trail.push("stroke");
  } else if (r > 0.985) {
    await page.keyboard.press("Escape");
    trail.push("Esc");
  } else if (r > 0.975) {
    await page.evaluate(() => window.__yt?.pause?.());
    await sleep(700);
    await page.evaluate(() => window.__yt?.resume?.());
    trail.push("platform pause");
  } else if (pick.length) {
    // the least tapped first, so that the whole game is seen
    const w = pick.map((b) => 1 / (1 + (seen.get(b.name) ?? 0)) ** 1.6);
    let at = rnd() * w.reduce((a, b) => a + b, 0);
    let k = 0;
    while (k < w.length - 1 && (at -= w[k]) > 0) k++;
    const b = pick[k];
    seen.set(b.name, (seen.get(b.name) ?? 0) + 1);
    trail.push(b.name);
    if (rnd() < 0.12) {
      await page.mouse.move(b.x, b.y);
      await page.mouse.down();
      await page.mouse.move(width * rnd(), height * rnd(), { steps: 6 });
      await page.mouse.up();
    } else await page.mouse.click(b.x, b.y);
  }
  taps++;
  await sleep(110);
  if (taps % 12 === 0) {
    const now = await money();
    if (now) {
      if (!Number.isInteger(now.credits) || now.credits < 0) await tell("wallet", now.credits);
      if (base && now.first === base.first && now.n >= base.n) {
        const off = now.credits - base.credits - (now.sum - base.sum);
        if (off) await tell("ledger", `the wallet moved ${off} cents without an entry`);
      }
      base = now;
    }
  }
}
await shot(page, `monkey-${DONE}-${SEED}-end`).catch(() => {});
const s = await readSave(page).catch(() => null);
console.log(
  `${bad ? "" : "PASS "}monkey from ${DONE} seed ${SEED} ${width}x${height}: ${taps} taps, ${seen.size} different buttons, ${bad} problem(s), services ${s?.levelProgress?.completedLevelIds?.length}`,
);
await browser.close();
process.exit(bad ? 1 : 0);
