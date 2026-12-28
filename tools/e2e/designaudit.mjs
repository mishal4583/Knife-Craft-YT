/**
 * DESIGN AUDIT (developer 2026-12-25, "deep check for bugs and issues and make sure these are not repeated"): visits every page, tab and mini-game card and MEASURES the
 * faults of the "Bugs and Issues" document, so that none of them can come back unseen:
 *   CONTRAST  text that is hard to read on what is really painted behind it (WCAG AA: 4.5, or 3 for large text)
 *   CUT       text cut off by its box          SPILL   text running out of its card or button
 *   TIGHT     text closer than 4 px to the side of its card       TOUCH   two cards with no space between them
 *   UNEVEN    cards of one row that are not one height            BEIGE   a big flat beige surface
 *   OFFSCREEN a card that runs out of the window and cannot be scrolled
 *   COVERED   words with something lying over them
 *   OVERLAP   two texts on top of each other                      BROKEN  a picture that did not load, or an error in the console
 * Run: KC_YOUTUBE_STANDIN=1 KC_SIZE=1520x760 LV=60 node tools/e2e/designaudit.mjs [--only=market,kitchen] [--shots]     (one size a run; run several at once on one server)
 * Exit 1 when anything is found. Pictures: tools/e2e/out/da-<width>-<page>.png
 */
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  boot,
  launch,
  openSection,
  openShortcut,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

const [W, H] = (process.env.KC_SIZE || "1520x760").split("x").map(Number);
const LEVEL = Number(process.env.LV || 60);
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? "").slice(n.length + 3);
const ONLY = arg("only").split(",").filter(Boolean);
const SHOTS = process.argv.includes("--shots");
const CRATE = ["tomato", "carrot", "lettuce", "apple", "onion", "basil"];
const SEEN =
  "shop,inventory,rack,business,staff,equipment,second-floor,restaurant,menu,progress".split(",");
const save = seedSave({
  credits: 742_000,
  business: {
    ...MOVED_IN_BUSINESS,
    assistant: PAIGE_QUIET,
    sectionsSeen: SEEN,
    inventory: Object.fromEntries(
      [...CRATE, "potato"].map((id) => [
        id,
        { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 },
      ]),
    ),
    // a delivery waits, so that every mini-game opens
    fridgeSort: {
      crate: CRATE,
      counts: Object.fromEntries(CRATE.map((id) => [id, 1])),
      seed: 1,
    },
    stockroomSort: {
      crate: [
        { id: "tongs", sets: 1 },
        { id: "ladles", sets: 1 },
        { id: "whisks", sets: 1 },
      ],
      seed: 1,
    },
  },
  levelProgress: {
    currentLevelId: `level-${LEVEL}`,
    highestUnlockedLevelId: `level-${LEVEL}`,
    completedLevelIds: Array.from({ length: LEVEL - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});

/** Runs in the page: everything but the contrast, and the boxes the contrast needs. */
function measure() {
  const out = [];
  const say = (kind, what) => out.push(`${kind}|${what}`);
  const shown = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return (
      r.width > 3 &&
      r.height > 3 &&
      r.bottom > 0 &&
      r.top < innerHeight &&
      r.right > 0 &&
      r.left < innerWidth
    );
  };
  const id = (el) => {
    const t = el.closest("[data-testid]")?.getAttribute("data-testid");
    return `${t ? `(${t}) ` : ""}"${el.textContent.trim().replace(/\s+/g, " ").slice(0, 34)}"`;
  };
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const rgba = (c) => {
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = "#000";
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  // everything answers to elementFromPoint, so that what is on top is what is painted on top
  const probe = document.createElement("style");
  probe.textContent = "*{pointer-events:auto!important}";
  document.head.append(probe);
  const onTop = (el, x, y) => {
    const t = document.elementFromPoint(x, y);
    return !!t && (t === el || el.contains(t) || t.contains(el));
  };

  // the empty part of a 48 px touch area, or of a picture's box, covers nothing
  const painted = (t) => {
    if (/^(img|svg|canvas|path|video)$/i.test(t.tagName)) return true;
    const s = getComputedStyle(t);
    if (s.backgroundImage !== "none" || rgba(s.backgroundColor)[3] > 0.2) return true;
    return [...t.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
  };
  // under an open card the page is only background: judge the card
  const modal = [
    ...document.querySelectorAll('[role="dialog"], [aria-modal="true"], .td-card:not(.td-inline)'),
  ]
    .filter((d) => {
      const b = d.getBoundingClientRect();
      const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return b.width > 150 && b.height > 100 && t && d.contains(t);
    })
    .at(-1);

  // a card that runs out of the window with no way to scroll to the rest of it
  if (modal) {
    const b = modal.getBoundingClientRect();
    let scrolls = false;
    for (let p = modal; p && p !== document.body; p = p.parentElement)
      scrolls ||=
        /(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 2;
    if (
      !scrolls &&
      (b.top < -3 || b.bottom > innerHeight + 3 || b.left < -3 || b.right > innerWidth + 3)
    )
      say(
        "OFFSCREEN",
        `${modal.getAttribute("aria-label") ?? modal.className.slice(0, 40)} ${Math.round(b.top)}..${Math.round(b.bottom)} of ${innerHeight}`,
      );
  }

  // looked at by eye: the van's Paige is a cut-out in a wide box, her corner beside the title is empty
  const EMPTY_CORNER = '[data-testid="kd-mascot"]';

  const texts = [];
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("svg,script,style,.sr-only,option")) continue;
    const nodes = [...el.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim());
    if (!nodes.length || !shown(el)) continue;
    if (modal && !modal.contains(el)) continue;
    if (el.closest('[data-testid="scroll-cue"]')) continue; // floats over a list on purpose
    const range = document.createRange();
    range.setStart(nodes[0], 0);
    range.setEnd(nodes.at(-1), nodes.at(-1).length);
    const r = range.getBoundingClientRect();
    if (r.width < 3 || r.height < 3) continue;
    // a clamped text ends where its box ends; what the clamp takes away is cut text
    const lines = getComputedStyle(el).webkitLineClamp;
    const clamped = lines !== "none" && lines !== "";
    if (clamped && el.scrollHeight > el.clientHeight + 3) say("CUT", id(el));
    const mx = r.left + r.width / 2;
    const my = r.top + r.height / 2;
    if (mx < 0 || my < 0 || mx > innerWidth || my > innerHeight || !onTop(el, mx, my)) continue;
    // something lies over part of the words: a sticky heading or the menu bar scrolls past them on purpose, anything else is a fault
    const corners = [
      [0.04, 0.28],
      [0.96, 0.28],
      [0.04, 0.72],
      [0.96, 0.72],
    ]
      .map(([x, y]) => [r.left + r.width * x, r.top + r.height * y])
      .filter(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight && !onTop(el, x, y))
      .map(([x, y]) => document.elementFromPoint(x, y));
    // the round "more below" arrow floats over a list on purpose
    if (corners.some((t) => t?.closest('[data-testid="scroll-cue"]'))) continue;
    const over = corners.filter(
      (t) =>
        t && !t.closest('[data-testid="scroll-cue"]') && painted(t) && !t.closest(EMPTY_CORNER),
    );
    // (words half scrolled out of their list are not covered, and a round badge has no corners)
    const half = (() => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const b = p.getBoundingClientRect();
        if (/(auto|scroll)/.test(getComputedStyle(p).overflowY))
          return r.top < b.top + 1 || r.bottom > b.bottom - 1;
      }
      return false;
    })();
    if (half) continue;
    if (over.length && !clamped && r.height < 80 && el.textContent.trim().length > 3) {
      const passing = over.some((t) => {
        for (let p = t; p && !p.contains(el); p = p.parentElement)
          if (/fixed/.test(getComputedStyle(p).position) || p.matches("[data-bottom-nav]"))
            return true;
          else if (/sticky/.test(getComputedStyle(p).position)) {
            // only in a list that really scrolls: in a card that does not, a sticky bar just lies on the words (the Served card, 2026-12-25)
            let box = p.parentElement;
            while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY))
              box = box.parentElement;
            return !!box && box.contains(el) && box.scrollHeight > box.clientHeight + 1;
          }
        return false;
      });
      if (!passing) say("COVERED", `${id(el)} by ${id(over[0])}`);
      continue;
    }
    // its lower or upper edge is already behind a bar: the pixels there are the bar's
    const edgeUnder = [r.top + 1, r.bottom - 1].some((y) => {
      const t = y > 0 && y < innerHeight ? document.elementFromPoint(mx, y) : null;
      return t && !onTop(el, mx, y) && t.closest('[data-bottom-nav], [data-testid="scroll-cue"]');
    });
    if (edgeUnder) continue;
    const cs = getComputedStyle(el);
    let op = 1;
    let off = false;
    for (let p = el; p; p = p.parentElement) {
      op *= Number(getComputedStyle(p).opacity);
      off ||= p.disabled === true || p.getAttribute("aria-disabled") === "true";
    }
    // the box that cuts it, and the card or button it stands on
    let cut = false;
    let gone = false;
    let card = null;
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      const b = p.getBoundingClientRect();
      const scrolls =
        /(auto|scroll)/.test(s.overflowX + s.overflowY) &&
        (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2);
      if (scrolls && (my < b.top || my > b.bottom || r.bottom > b.bottom || r.top < b.top))
        gone = true;
      if (/(hidden|clip)/.test(s.overflowX) && (r.right > b.right + 2 || r.left < b.left - 2))
        cut = !clamped;
      if (!card && s.position !== "absolute" && s.display !== "inline") {
        const edge = parseFloat(s.borderLeftWidth) > 0 && rgba(s.borderLeftColor)[3] > 0.2;
        const face = s.backgroundImage !== "none" || rgba(s.backgroundColor)[3] > 0.3;
        if (parseFloat(s.borderTopLeftRadius) >= 8 && (edge || face)) card = b;
      }
      if (scrolls) break;
    }
    if (gone) continue;
    if (cut) say("CUT", id(el));
    if (card && !cut) {
      const side = Math.min(r.left - card.left, card.right - r.right);
      if (side < -1 || (r.bottom > card.bottom + 2 && r.top < card.bottom - 4 && r.height < 60))
        say("SPILL", id(el));
      else if (side < 4 && card.width > 56 && el.textContent.trim().length > 3)
        say("TIGHT", id(el));
    }
    const px = parseFloat(cs.fontSize);
    const heavy = Number(cs.fontWeight) >= 700 || /Lilita/.test(cs.fontFamily);
    // the kit's light words on a deep face carry a dark outline or a hard dark edge: they read like large text
    const edge = `${cs.webkitTextStrokeWidth} ${cs.textShadow}`;
    // a thick drawn outline IS the background of its letters
    const ring = parseFloat(cs.webkitTextStrokeWidth) >= 2 ? rgba(cs.webkitTextStrokeColor) : null;
    const outlined =
      parseFloat(cs.webkitTextStrokeWidth) > 0 ||
      (/ 0px [12](\.\d+)?px 0px/.test(edge) &&
        rgba(cs.textShadow.replace(/ -?[\d.]+px.*/, ""))[3] > 0.7);
    const word = /[\p{L}\p{N}]/u.test(nodes.map((n) => n.textContent).join(""));
    texts.push({
      el,
      name: id(el),
      word,
      inline: cs.display === "inline",
      ring,
      clamped,
      off,
      color: rgba(cs.color),
      op,
      px,
      need: px >= 24 || (px >= 18.66 && heavy) || (outlined && px >= 11) ? 3 : 4.5,
      r: [
        Math.max(0, r.left),
        Math.max(0, r.top),
        Math.min(innerWidth, r.right),
        Math.min(innerHeight, clamped ? el.getBoundingClientRect().bottom : r.bottom),
      ],
    });
  }
  for (let i = 0; i < texts.length; i++)
    for (let j = i + 1; j < texts.length; j++) {
      const [a, b] = [texts[i], texts[j]];
      if (
        !a.word ||
        !b.word ||
        a.clamped ||
        b.clamped ||
        // two words of one sentence share its lines
        (a.inline && b.inline && a.el.parentElement === b.el.parentElement) ||
        a.el.contains(b.el) ||
        b.el.contains(a.el)
      )
        continue;
      const w = Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0]);
      const h = Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]);
      if (w > 4 && h > 0.35 * Math.min(a.r[3] - a.r[1], b.r[3] - b.r[1]))
        say("OVERLAP", `${a.name} + ${b.name}`);
    }

  // cards beside and under each other
  const isCard = (el) => {
    const s = getComputedStyle(el);
    const b = el.getBoundingClientRect();
    return (
      s.position !== "absolute" &&
      s.position !== "fixed" &&
      b.width > 90 &&
      b.height > 40 &&
      parseFloat(s.borderTopLeftRadius) >= 8 &&
      parseFloat(s.borderLeftWidth) > 0 &&
      rgba(s.borderLeftColor)[3] > 0.2
    );
  };
  for (const box of document.querySelectorAll("body *")) {
    if (box.children.length < 2 || !shown(box)) continue;
    // a list item that only wraps its card counts as the card
    const cards = [...box.children]
      .map((c) =>
        isCard(c) ? c : c.children.length === 1 && isCard(c.children[0]) ? c.children[0] : null,
      )
      .filter((c) => c && shown(c));
    for (let i = 1; i < cards.length; i++) {
      const a = cards[i - 1].getBoundingClientRect();
      const b = cards[i].getBoundingClientRect();
      const row = Math.abs(a.top - b.top) < 4 && b.left > a.left;
      const gap = row ? b.left - a.right : b.top - a.bottom;
      const same = row || Math.abs(a.left - b.left) < 4;
      if (same && gap > -20 && gap < 4)
        say("TOUCH", `${id(cards[i - 1])} + ${id(cards[i])} gap ${Math.round(gap)}`);
      if (row && Math.abs(a.height - b.height) > 4 && cards[i].tagName === cards[i - 1].tagName)
        say("UNEVEN", `${id(cards[i - 1])} ${Math.round(a.height)} / ${Math.round(b.height)}`);
    }
  }
  // flat beige: a big plain surface, darker than cream and not wood
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("svg") || !shown(el)) continue;
    const s = getComputedStyle(el);
    if (s.backgroundImage !== "none") continue;
    const [r, g, b, a] = rgba(s.backgroundColor);
    const q = el.getBoundingClientRect();
    const seen =
      Math.max(0, Math.min(innerWidth, q.right) - Math.max(0, q.left)) *
      Math.max(0, Math.min(innerHeight, q.bottom) - Math.max(0, q.top));
    if (a < 0.6 || seen < innerWidth * innerHeight * 0.04) continue;
    if (r > 215 && r < 250 && r - b > 55 && g > 190 && g < 232)
      if (onTop(el, q.left + 6, q.top + q.height / 2))
        say("BEIGE", `rgb(${r},${g},${b}) ${id(el)}`);
  }
  for (const i of document.querySelectorAll("img"))
    if (i.complete && !i.naturalWidth && i.getAttribute("src") && shown(i))
      say("BROKEN", i.getAttribute("src"));
  if (document.documentElement.scrollWidth > innerWidth + 1)
    say("SPILL", "the page scrolls sideways");
  probe.remove();
  return {
    out: [...new Set(out)],
    texts: texts.filter((t) => t.word && !t.off).map(({ el: _el, ...t }) => t),
  };
}

/** One picture of the page with its words taken away; every word's colour is judged against the pixels where it stood. */
async function contrast(page, texts) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("body *")) {
      if (!(el instanceof HTMLElement)) continue;
      if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
      // (inline and important: the one place that beats an important utility class)
      el.dataset.daStyle = el.getAttribute("style") ?? "";
      for (const [k, v] of [
        ["transition", "none"],
        ["color", "transparent"],
        ["text-shadow", "none"],
        ["-webkit-text-stroke-color", "transparent"],
      ])
        el.style.setProperty(k, v, "important");
    }
  });
  const b64 = await page.screenshot({ encoding: "base64", type: "jpeg", quality: 92 });
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("[data-da-style]")) {
      if (el.dataset.daStyle) el.setAttribute("style", el.dataset.daStyle);
      else el.removeAttribute("style");
      delete el.dataset.daStyle;
    }
  });
  return page.evaluate(
    async (png, list) => {
      const img = new Image();
      img.src = `data:image/jpeg;base64,${png}`;
      await img.decode();
      const cv = document.createElement("canvas");
      cv.width = img.width;
      cv.height = img.height;
      const cx = cv.getContext("2d", { willReadFrequently: true });
      cx.drawImage(img, 0, 0);
      const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const lum = (r, g, b) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      const bad = [];
      for (const t of list) {
        const [x0, y0, x1, y1] = t.r.map(Math.round);
        if (x1 - x0 < 3 || y1 - y0 < 3) continue;
        const d = t.ring
          ? new Uint8ClampedArray([...t.ring.slice(0, 3), 255])
          : cx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
        const a = t.color[3] * t.op;
        const ratios = [];
        for (let i = 0; i < d.length; i += 12) {
          const mix = (k) => t.color[k] * a + d[i + k] * (1 - a);
          const p = lum(mix(0), mix(1), mix(2));
          const q = lum(d[i], d[i + 1], d[i + 2]);
          ratios.push((Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05));
        }
        ratios.sort((m, n) => m - n);
        const got = ratios[Math.floor(ratios.length * 0.25)];
        if (got < t.need) bad.push(`CONTRAST|${t.name} ${got.toFixed(1)} of ${t.need} (${t.px}px)`);
      }
      return [...new Set(bad)];
    },
    b64,
    texts,
  );
}

const { browser, page } = await launch({
  helperCard: true,
  nameCard: process.env.KC_PART === "name",
});
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
let errors = [];
page.on("pageerror", (e) => errors.push(`BROKEN|page error ${String(e).slice(0, 120)}`));
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(`BROKEN|${r.status()} ${new URL(r.url()).pathname}`);
});
page.on("console", (m) => {
  if (m.type() === "error" && !/favicon|Failed to load resource/i.test(m.text()))
    errors.push(`BROKEN|console ${m.text().slice(0, 120)}`);
});
let found = 0;
let pages = 0;
const press = (sel) =>
  page.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 0);
    el?.click();
    return !!el;
  }, sel);
const word = (re) =>
  page.evaluate((src) => {
    const r = new RegExp(src);
    const b = [...document.querySelectorAll("button, [role=tab]")].find(
      (x) => r.test(x.textContent.trim()) && x.getBoundingClientRect().width > 0,
    );
    b?.click();
    return !!b;
  }, re.source);
const scroller = (to) =>
  page.evaluate((n) => {
    const el = [...document.querySelectorAll("body *")]
      .filter((e) => {
        const s = getComputedStyle(e);
        return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 40;
      })
      .sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
    if (!el) return false;
    const was = el.scrollTop;
    el.scrollTop = n * el.clientHeight * 0.85;
    return n === 0 || el.scrollTop > was + 8;
  }, to);
/** The page as it opens, and each screenful below it. */
async function look(name) {
  if (ONLY.length && !ONLY.some((o) => name.startsWith(o))) return;
  const all = [];
  for (let n = 0; n < 5; n++) {
    if (n && !(await scroller(n))) break;
    await sleep(n ? 150 : 700);
    // the pictures in the window arrive first; one that never does is reported as broken
    await page
      .waitForFunction(
        () =>
          [...document.images].every((i) => {
            const b = i.getBoundingClientRect();
            return i.complete || b.width < 4 || b.bottom < 0 || b.top > innerHeight;
          }),
        { timeout: 12000 },
      )
      .catch(() => all.push("BROKEN|a picture did not arrive in 12 s"));
    const m = await page.evaluate(measure);
    let pale = await contrast(page, m.texts);
    if (pale.length) {
      // a card that was still fading in is not a pale card: only what is pale twice counts
      await sleep(700);
      const again = await contrast(page, (await page.evaluate(measure)).texts);
      const key = (x) => x.replace(/ [\d.]+ of .*/, "");
      const both = new Set(again.map(key));
      pale = pale.filter((x) => both.has(key(x)));
    }
    all.push(...m.out, ...pale);
    if (SHOTS) await shot(page, `da-${W}-${name}${n ? `-${n}` : ""}`);
  }
  await scroller(0);
  all.push(...errors);
  errors = [];
  pages += 1;
  const list = [...new Set(all)];
  found += list.length;
  console.log(`${list.length ? "FAIL" : "PASS"} ${W}x${H} ${name}`);
  for (const l of list) console.log(`     ${l.replace("|", "  ")}`);
}
const go = async (name, act) => {
  try {
    if ((await act()) === false) return console.log(`---- ${W}x${H} ${name}: not there`);
    await look(name);
  } catch (e) {
    found += 1;
    console.log(`FAIL ${W}x${H} ${name} ERROR ${String(e).slice(0, 140)}`);
  }
};
const home = async () => {
  await boot(page, save);
  await sleep(1100);
  for (let i = 0; i < 3; i++) {
    await word(/^(Later|Not now)$/);
    await sleep(250);
  }
};
const PART = process.env.KC_PART || "all";
// KC_PART=name: the restaurant name card alone (developer 2026-12-28; launch leaves it on screen only for this part)
if (PART === "name") {
  save.settings.restaurantNameByGame = true;
  await home();
  await page.waitForSelector('[data-testid="restaurant-name-card"]', { timeout: 15000 });
  await go("name-card", async () => {});
}
// KC_PART=kalpaka: the Restaurant map with the Kalpaka tree, and the tree's own view (developer 2026-12-28)
if (PART === "kalpaka") {
  await home();
  await go("restaurant", () => press('[data-nav="restaurant-map"]'));
  await go("kalpaka", () => press('[data-testid="kalpaka-tree"]'));
}
if (PART === "all" || PART === "pages") {
  await home();
  await go("kitchen", async () => {});
  await go("kitchen-order", () => press('[aria-controls="kitchen-order-details"]'));
  await go("orders", () => word(/^See all orders/));
  await home();
  await go("market", () => openSection(page, "Market"));
  for (const t of "Knives,Cutting Boards,Ingredients,Blacksmith,Smallwares,Tableware,Takeaway,Cleaning,Second Floor".split(
    ",",
  ))
    await go(`market-${t.replace(/\W/g, "")}`, () => word(new RegExp(`^\\S*\\s*${t}`)));
  await go("business", () => openShortcut(page, "business"));
  for (const t of "Equipment,Upgrades,Staff,Suppliers,Menu,Operations".split(","))
    await go(`business-${t}`, () => word(new RegExp(`^\\S*\\s*${t}`)));
  await go("inventory", () => openShortcut(page, "inventory"));
  for (const t of "Supplies".split(","))
    await go(`inventory-${t}`, () => word(new RegExp(`^\\S*\\s*${t}`)));
  await home();
  await go("achievements", () => press('[data-testid="kitchen-rank"]'));
  await go("badges", () => word(/^\S*\s*(Skill )?[Bb]adges/));
  await home();
  await go("service-check", () => word(/^Open for service$/));
  await home();
  await go("restaurant", () => press('[data-nav="restaurant-map"]'));
  await go("second-floor", () => word(/2nd Floor|Second Floor|Upstairs/));
}
/** The how-to cards of a game, closed as a player closes them. */
const play = () =>
  page.evaluate(() => {
    let any = false;
    for (let i = 0; i < 8; i++) {
      const b =
        document.querySelector("[data-game-guide] .kc-gg-tap") ??
        [...document.querySelectorAll("button")].find((x) =>
          /^(Got it|Let.s go!?|Skip|OK|Start.*|Play)$/i.test(x.textContent.trim()),
        );
      if (!b) break;
      b.click();
      any = true;
    }
    return any;
  });
const GAMES =
  "inspection,fridge-sort,sauce,stockroom,fridge-check,car-park,dessert-run,kitchen-dispatch,festival".split(
    ",",
  );
if (PART !== "pages" && PART !== "sheet" && PART !== "name" && PART !== "kalpaka")
  for (const [n, id] of GAMES.entries()) {
    if (ONLY.length && !ONLY.some((o) => `game-${id}`.startsWith(o))) continue;
    // KC_PART=games1 / games2: half of them each
    if (/[12]$/.test(PART) && (n % 2) + 1 !== Number(PART.at(-1))) continue;
    // (Fridge Sort opens once the delivery has been checked)
    if (id === "fridge-sort")
      save.business.deliveryInspection = { seed: 1, inspected: 99, howto: 1 };
    else delete save.business.deliveryInspection;
    await home();
    await go(`game-${id}`, async () => {
      await press('[data-testid="minigames-shortcut"]');
      await sleep(800);
      if (!(await press(`[data-testid="${id === "festival" ? "mg-festival" : `minigame-${id}`}"]`)))
        return false;
      // the game's own code arrives
      await page.waitForFunction(
        () =>
          !document.querySelector('[data-testid="minigames-sheet"]') &&
          document.body.innerText.trim().length > 20,
        { timeout: 20000 },
      );
      await sleep(900);
    });
    if (await play()) {
      await sleep(900);
      await go(`game-${id}-play`, async () => {});
    }
  }
if (PART !== "pages" && PART !== "name" && PART !== "kalpaka" && !/^games/.test(PART)) {
  await home();
  for (const t of ["games", "cleaning", "collection"])
    await go(`sheet-${t}`, async () => {
      await press('[data-testid="minigames-shortcut"]');
      await sleep(700);
      return t === "games" ? undefined : press(`[data-testid="minigames-tab-${t}"]`);
    });
  await home();
  await go("settings", () => press('[aria-label="Settings"]'));
}
await browser.close();
console.log(
  `DESIGN AUDIT ${W}x${H} level ${LEVEL}: ${pages} pages, ${found ? `${found} finding(s)` : "ALL PASS"}`,
);
process.exit(found ? 1 : 0);
