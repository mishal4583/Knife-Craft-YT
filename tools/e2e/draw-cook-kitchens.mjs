/**
 * THE SIX COOKING KITCHENS (developer 2026-12-24: "design different kitchens for 6 different types of kitchens gradually developing to premium ... reduce the count of
 * stoves"; "more cartoonish, matching the festival and its ingredients") -> public/cook/k<1-6>-*.webp
 *
 * One kitchen a restaurant upgrade (kitchenUpgradeDefinitions.ts skin-01 .. skin-06). Everything is drawn here as clean vector shapes with one ink outline, in the
 * kitchen's own colours; the things standing about are the festival's and the Sauce Station's painted props (trimmed first by make-cook-kitchens.py, which runs this).
 * A painted picture from Codex wins: Cook Assets/kitchens/k<n>-<part>.png (see make-cook-kitchens.py).
 * Run: py -3 scripts/make-cook-kitchens.py [part or kitchen ...]
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const [propsDir, outDir, ...only] = process.argv.slice(2);
const INK = "#43210f";
const prop = (name) => pathToFileURL(path.join(propsDir, `${name}.png`)).href;
const size = JSON.parse(fs.readFileSync(path.join(propsDir, "sizes.json"), "utf8"));

/** wall, lower wall, back ledge, range body and its light and shade, trim, worktop of the range, iron, counter, tray, pan, mat. */
const KITCHENS = [
  {
    wall: "plaster",
    w: ["#fbe9c0", "#f1d59b"],
    low: ["#d99a57", "#b97637"],
    body: ["#fff0cd", "#f0d49b", "#d1a765"],
    trim: ["#c98d4e", "#94592a", "#efc189"],
    top: ["#c9ced6", "#a7aeb9"],
    iron: ["#4b464e", "#2c282f"],
    knob: ["#ef5a3c", "#b7301c"],
    counter: "planks",
    c: ["#eeb56c", "#dc9a4e", "#b8752f"],
    tray: ["#dfe5ec", "#aab3bf", "#7f8996"],
    pan: ["#5a5660", "#37333c", "#8d8a94"],
    mat: ["#f7ecd2", "#d98b6a"],
    burners: 1,
  },
  {
    wall: "tiles",
    w: ["#d9efc9", "#b9dda4"],
    low: ["#8cbf72", "#6aa152"],
    body: ["#a5d487", "#7fb965", "#558e42"],
    trim: ["#f0c04e", "#b57f1e", "#ffe49a"],
    top: ["#ccd6d8", "#a9b6ba"],
    iron: ["#48484f", "#2a2a30"],
    knob: ["#f6c851", "#b98420"],
    counter: "planks",
    c: ["#e0a05a", "#c9823c", "#9e5d24"],
    tray: ["#e2e8ee", "#adb7c2", "#808b98"],
    pan: ["#565560", "#33323b", "#93919c"],
    mat: ["#fdf3dc", "#6aa152"],
    burners: 1,
  },
  {
    wall: "bricks",
    w: ["#fff6e4", "#f1dfbf"],
    low: ["#e4573e", "#bb3522"],
    body: ["#f0674c", "#dc432c", "#a52a18"],
    trim: ["#e9eef3", "#9aa5b1", "#ffffff"],
    top: ["#d4dae0", "#b0b9c3"],
    iron: ["#46464d", "#28282e"],
    knob: ["#f4f7fa", "#a5afba"],
    counter: "block",
    c: ["#d8894a", "#bd6b30", "#8d4a1c"],
    tray: ["#e6ecf2", "#b3bdc9", "#84909d"],
    pan: ["#53525c", "#302f38", "#a5a7b2"],
    mat: ["#fff6e8", "#dc432c"],
    burners: 2,
  },
  {
    wall: "diamonds",
    w: ["#c5ecec", "#94d4d6"],
    low: ["#2f8fa6", "#1f6f88"],
    body: ["#4299b4", "#26768f", "#165266"],
    trim: ["#f3a566", "#b9622a", "#ffd2a4"],
    top: ["#d2dade", "#aeb9c0"],
    iron: ["#43454e", "#25272f"],
    knob: ["#f5ab6d", "#b9622a"],
    counter: "stone",
    c: ["#f8ead0", "#ead3ac", "#c9a877"],
    tray: ["#f0b98d", "#cd8450", "#9b5a2f"],
    pan: ["#4f505b", "#2d2e37", "#f0a366"],
    mat: ["#eefafa", "#26768f"],
    burners: 2,
  },
  {
    wall: "marble",
    w: ["#fffaf2", "#efe4d5"],
    low: ["#23845f", "#146247"],
    body: ["#2f9a70", "#177252", "#0c4d36"],
    trim: ["#ffcf57", "#c08a1c", "#fff0b4"],
    top: ["#4d5a5c", "#364244"],
    iron: ["#3c3d45", "#212229"],
    knob: ["#ffd566", "#bd8519"],
    counter: "marble",
    c: ["#fffdf8", "#f0e8dc", "#cfc1ae"],
    tray: ["#ffdf8e", "#dba73a", "#a57518"],
    pan: ["#4b4c57", "#292a33", "#ffcf57"],
    mat: ["#177252", "#ffcf57"],
    burners: 2,
  },
  {
    wall: "marble",
    w: ["#6d6475", "#4d4556"],
    low: ["#3b3542", "#28232e"],
    body: ["#4a4650", "#302d36", "#1b191f"],
    trim: ["#ffc83f", "#b8780f", "#fff0ae"],
    top: ["#45434d", "#2c2b33"],
    iron: ["#38363e", "#1d1c21"],
    knob: ["#ffd45c", "#b8780f"],
    counter: "marble",
    c: ["#575162", "#3c3746", "#241f2c"],
    tray: ["#ffdc82", "#dda22c", "#9c6710"],
    pan: ["#48464f", "#26252c", "#ffc83f"],
    mat: ["#b3202c", "#ffc83f"],
    burners: 2,
    dark: true,
  },
];

const rnd = (seed) => {
  let s = seed * 7919 + 13;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};
let ids = 0;
const lin = (stops, dir = "v") => {
  const id = `g${++ids}`;
  const at =
    dir === "v"
      ? 'x1="0" y1="0" x2="0" y2="1"'
      : dir === "h"
        ? 'x1="0" y1="0" x2="1" y2="0"'
        : 'x1="0" y1="0" x2="1" y2="1"';
  return [
    `<linearGradient id="${id}" ${at}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`,
    `url(#${id})`,
  ];
};
const rad = (stops, at = "cx='.5' cy='.5' r='.5'") => {
  const id = `g${++ids}`;
  return [
    `<radialGradient id="${id}" ${at}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`,
    `url(#${id})`,
  ];
};
const svg = (w, h, body) => ({
  w,
  h,
  body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
});
const E = (cx, cy, rx, ry, fill, more = "") =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const R = (x, y, w, h, r, fill, more = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
const ink = (w = 5) =>
  `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
/** A painted prop standing on `foot`, `h` high, its middle at `x`. */
const stand = (name, x, foot, h, shade = true) => {
  const [pw, ph] = size[name];
  const w = (h * pw) / ph;
  return `${shade ? E(x, foot - 1, w * 0.46, h * 0.05, "#2b1206", 'opacity=".28"') : ""}<image href="${prop(name)}" x="${x - w / 2}" y="${foot - h}" width="${w}" height="${h}"/>`;
};

// ------------------------------------------------------------------ the wall
const WALLS = {
  plaster: (k, W, H) => {
    const r = rnd(3);
    let s = "";
    for (let i = 0; i < W / 70; i++)
      s += P(
        `M${r() * W} ${r() * H} q${20 + r() * 40} -${6 + r() * 8} ${50 + r() * 60} 0`,
        "none",
        `stroke="${k.w[1]}" stroke-width="7" stroke-linecap="round" opacity=".7"`,
      );
    return s;
  },
  tiles: (k, W, H) => grid(k, W, H, 78, 78, false),
  bricks: (k, W, H) => grid(k, W, H, 116, 52, true),
  diamonds: (k, W, H) => {
    let s = "";
    const a = 56;
    for (let y = (H % (a * 2)) - a * 2, row = 0; y < H + a; y += a, row++)
      for (let x = (row % 2 ? a : 0) - a; x < W + a; x += a * 2)
        s +=
          P(
            `M${x} ${y - a + 5} L${x + a - 5} ${y} L${x} ${y + a - 5} L${x - a + 5} ${y} Z`,
            (row + Math.round(x / a / 2)) % 3 ? "#e9f9f8" : k.w[1],
            `opacity=".8"`,
          ) + E(x, y, 9, 9, "#f3a566", 'opacity=".85"');
    return s;
  },
  marble: (k, W, H) => {
    const r = rnd(k.dark ? 8 : 5);
    let s = "";
    for (let x = 0; x <= W; x += 400)
      s += `<path d="M${x} 0 V${H}" stroke="${k.dark ? "#2f2936" : "#ddcdb8"}" stroke-width="5"/>`;
    for (let i = 0; i < W / 85; i++) {
      const x = r() * W;
      const y = r() * H;
      s += P(
        `M${x} ${y} q${40 + r() * 40} ${-50 + r() * 100} ${100 + r() * 70} ${-20 + r() * 60} t${70 + r() * 60} ${-40 + r() * 80}`,
        "none",
        `stroke="${k.dark ? (i % 3 ? "#8d8398" : "#d8a640") : i % 3 ? "#d9cbbb" : "#e9bf62"}" stroke-width="${2 + r() * 4}" stroke-linecap="round" opacity="${k.dark ? 0.55 : 0.75}"`,
      );
    }
    return s;
  },
};
function grid(k, W, H, a, b, shift) {
  let s = "";
  for (let y = (H % b) - b, row = 0; y < H; y += b, row++)
    for (let x = shift && row % 2 ? -a / 2 : 0; x < W; x += a)
      s +=
        R(x + 3, y + 3, a - 6, b - 6, 9, k.w[0]) +
        `<path d="M${x + 13} ${y + 12} h${a * 0.36}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`;
  return s;
}

function windowAt(k, x, foot, w, h) {
  const [d1, sky] = lin([
    [0, "#8fd9ff"],
    [0.55, "#e2f7c8"],
    [1, "#8fd05a"],
  ]);
  const r = rnd(4);
  const cid = `c${++ids}`;
  let leaves = "";
  for (let i = 0; i < 26; i++)
    leaves += E(
      x + r() * w,
      foot - 20 - r() * h * 0.5,
      18 + r() * 24,
      16 + r() * 18,
      ["#6fbf3f", "#8fd651", "#57a835", "#b4e567"][i % 4],
      'opacity=".95"',
    );
  const t = k.trim;
  const frame = k.dark || k.wall === "marble" ? [t[0], t[1]] : ["#fff4dc", "#d9b37c"];
  const shape = `M${x} ${foot} V${foot - h * 0.68} Q${x} ${foot - h} ${x + w / 2} ${foot - h} T${x + w} ${foot - h * 0.68} V${foot} Z`;
  return `<defs>${d1}<clipPath id="${cid}"><path d="${shape}"/></clipPath></defs>
  <g clip-path="url(#${cid})"><rect x="${x}" y="${foot - h}" width="${w}" height="${h}" fill="${sky}"/>${leaves}
  <path d="M${x - 20} ${foot - h * 0.2} L${x + w * 0.5} ${foot - h} h${w * 0.22} L${x + w * 0.2} ${foot} Z" fill="#fff" opacity=".22"/></g>
  <path d="M${x + w / 2} ${foot} V${foot - h} M${x} ${foot - h * 0.4} H${x + w} M${x} ${foot - h * 0.72} H${x + w}" stroke="${INK}" stroke-width="15" fill="none"/>
  <path d="M${x + w / 2} ${foot} V${foot - h} M${x} ${foot - h * 0.4} H${x + w} M${x} ${foot - h * 0.72} H${x + w}" stroke="${frame[0]}" stroke-width="8" fill="none"/>
  <path d="${shape}" fill="none" stroke="${INK}" stroke-width="27"/><path d="${shape}" fill="none" stroke="${frame[1]}" stroke-width="18"/><path d="${shape}" fill="none" stroke="${frame[0]}" stroke-width="10"/>`;
}
function shelf(k, x, y, w, things) {
  const c = k.wall === "marble" ? k.trim : ["#d3914c", "#9b5c26", "#f1bd80"];
  let s = "";
  for (const bx of [x + w * 0.12, x + w * 0.88])
    s += P(`M${bx - 8} ${y + 10} h16 v30 q-8 12 -16 0 Z`, c[1], ink(4));
  const step = w / things.length;
  things.forEach(([n, h], i) => (s += stand(n, x + step * (i + 0.5), y + 1, h)));
  return (
    s +
    R(x, y, w, 17, 6, c[0], ink(4)) +
    `<path d="M${x + 9} ${y + 5} H${x + w - 9}" stroke="${c[2]}" stroke-width="4" stroke-linecap="round"/>`
  );
}
/** Pans hanging from a rail: copper, and gold in the grand kitchen. */
function rail(k, x, y, sizes) {
  const [d, metal] = rad(
    [
      [0, k.dark ? "#fff0ae" : "#ffd0a0"],
      [0.45, k.dark ? "#f5bd3f" : "#ee9356"],
      [1, k.dark ? "#b8780f" : "#b85a26"],
    ],
    "cx='.38' cy='.34' r='.75'",
  );
  const gap = 84;
  const w = sizes.length * gap;
  let s = `<defs>${d}</defs>` + R(x - 14, y, w + 28, 11, 5, k.trim[0], ink(4));
  sizes.forEach((r, i) => {
    const cx = x + gap * (i + 0.5);
    const long = 58 + (i % 2) * 10;
    s +=
      R(cx - 6, y + 9, 12, long, 5, "#7a4522", ink(4)) +
      E(cx, y + long + r, r, r, metal, ink(5)) +
      E(
        cx,
        y + long + r,
        r * 0.74,
        r * 0.74,
        "none",
        `stroke="${k.dark ? "#a86d0c" : "#a64f20"}" stroke-width="3" opacity=".7"`,
      ) +
      `<path d="M${cx - r * 0.5} ${y + long + r * 0.75} q${r * 0.1} -${r * 0.35} ${r * 0.42} -${r * 0.42}" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>`;
  });
  return s;
}
const emblem = (cx, cy, s, c) =>
  `<g transform="translate(${cx} ${cy}) scale(${s})"><path d="M-24 20 V4 C-44 0 -44 -28 -22 -27 C-16 -45 16 -45 22 -27 C44 -28 44 0 24 4 V20 Z M-24 11 H24" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
  ${[-1, 1].map((m) => `<g transform="scale(${m} 1)">${[0, 1, 2, 3].map((i) => `<ellipse cx="${50 + i * 6}" cy="${18 - i * 14}" rx="9" ry="4.6" transform="rotate(${-30 - i * 12} ${50 + i * 6} ${18 - i * 14})" fill="${c}"/>`).join("")}</g>`).join("")}</g>`;
function sign(k, x, y, w, h) {
  return (
    R(x, y, w, h, 12, k.trim[1], ink(5)) +
    R(x + 6, y + 6, w - 12, h - 12, 8, k.trim[0]) +
    R(x + 14, y + 14, w - 28, h - 28, 5, k.dark ? "#1f1b24" : "#3d3430", ink(3)) +
    emblem(x + w / 2, y + h / 2 + 8, h / 130, k.trim[0])
  );
}

/** What stands in each kitchen, from the left: [prop, height]; more and better things with every upgrade. */
const LIFE = [
  {
    left: [["decorative_barrel_leaves", 150]],
    mid: [
      ["garlic", 62],
      ["olive-oil", 104],
    ],
    right: [
      ["soup_stockpot", 122],
      ["produce_crate", 136],
    ],
    shelf: [
      ["salt", 62],
      ["honey", 70],
      ["cumin", 62],
    ],
    pans: [30, 26],
  },
  {
    left: [["leafy_flower_planter", 126]],
    mid: [
      ["basil", 74],
      ["olive-oil", 106],
      ["honey", 74],
    ],
    right: [
      ["two_slot_toaster", 116],
      ["produce_crate", 138],
    ],
    shelf: [
      ["salt", 62],
      ["passata", 82],
      ["curry-powder", 62],
      ["honey", 70],
    ],
    pans: [32, 28, 24],
  },
  {
    left: [["leafy_flower_planter", 128]],
    mid: [
      ["basil", 76],
      ["olive-oil", 108],
      ["wine-vinegar", 108],
    ],
    right: [
      ["rice_cooker", 134],
      ["two_slot_toaster", 114],
      ["produce_crate", 134],
    ],
    shelf: [
      ["passata", 84],
      ["salt", 62],
      ["paprika", 62],
      ["honey", 72],
      ["mustard", 74],
    ],
    pans: [34, 30, 26, 24],
  },
  {
    left: [["prop_flower_planter", 158]],
    mid: [
      ["countertop_blender", 146],
      ["olive-oil", 108],
      ["honey", 74],
    ],
    right: [
      ["citrus_juicer", 144],
      ["microwave", 116],
      ["leafy_flower_planter", 122],
    ],
    shelf: [
      ["passata", 84],
      ["sesame-oil", 90],
      ["paprika", 62],
      ["turmeric", 62],
      ["honey", 72],
    ],
    pans: [34, 30, 28, 26],
  },
  {
    left: [["prop_flower_planter", 164]],
    mid: [
      ["countertop_blender", 148],
      ["wine-vinegar", 110],
      ["olive-oil", 110],
    ],
    right: [
      ["cloche", 118],
      ["rice_cooker", 136],
      ["prop_flower_planter", 150],
    ],
    shelf: [
      ["olive-oil", 92],
      ["passata", 84],
      ["paprika", 62],
      ["turmeric", 62],
      ["cumin", 62],
      ["honey", 72],
    ],
    pans: [36, 32, 28, 26],
  },
  {
    left: [["prop_flower_planter", 168]],
    mid: [
      ["wine-vinegar", 112],
      ["olive-oil", 112],
      ["sesame-oil", 104],
    ],
    right: [
      ["cloche", 128],
      ["trophy", 134],
      ["cloche", 128],
    ],
    shelf: [
      ["olive-oil", 94],
      ["honey", 74],
      ["paprika", 64],
      ["turmeric", 64],
      ["cumin", 64],
      ["passata", 86],
    ],
    pans: [38, 34, 30, 28],
  },
];

function wall(n, W, H) {
  const k = KITCHENS[n];
  const life = LIFE[n];
  const LEDGE = 34;
  const foot = H - LEDGE;
  const [d1, paint] = lin([
    [0, k.w[1]],
    [0.5, k.w[0]],
    [1, k.w[0]],
  ]);
  const [d2, ledge] = lin([
    [0, k.c[0]],
    [1, k.c[1]],
  ]);
  const [d3, lamp] = lin([
    [0, "#ffe9a8", k.dark ? 0.5 : 0.35],
    [1, "#ffe9a8", 0],
  ]);
  const tall = W < 1200;
  let s =
    `<defs>${d1}${d2}${d3}</defs>` +
    R(0, 0, W, H, 0, k.wall === "tiles" || k.wall === "bricks" ? k.w[1] : paint) +
    WALLS[k.wall](k, W, H);
  // a warm light from above, and a painted border over the ledge
  s += R(0, 0, W, H, 0, lamp);
  s +=
    R(0, foot - 30, W, 32, 0, k.low[0], ink(4)) +
    `<path d="M0 ${foot - 22} H${W}" stroke="#fff" stroke-width="4" opacity=".35"/>`;
  const line = (things, x0, x1) => {
    const step = (x1 - x0) / things.length;
    return things.map(([name, h], i) => stand(name, x0 + step * (i + 0.5), foot + 9, h)).join("");
  };
  if (tall) {
    s += windowAt(k, 40, foot - 28, 210, 330);
    s += rail(k, 330, foot - 330, life.pans.slice(0, 3));
    s += shelf(k, 620, foot - 210, 250, life.shelf.slice(0, 3));
    if (n > 2) s += shelf(k, 620, foot - 350, 250, life.shelf.slice(-3));
    if (n > 4) s += sign(k, 385, foot - 520, 160, 130);
    s +=
      line(life.left, 60, 230) +
      line(life.mid.slice(0, 2), 300, 560) +
      line(life.right.slice(0, 2), 590, 880);
  } else {
    s += windowAt(k, 46, foot - 28, 230, 330);
    s += rail(k, 520, foot - 300, life.pans);
    if (n > 3) s += windowAt(k, W - 270, foot - 28, 220, 330);
    s += shelf(k, n > 3 ? 960 : 1100, foot - 196, n > 3 ? 330 : 400, life.shelf);
    if (n > 1)
      s += shelf(k, n > 3 ? 960 : 1100, foot - 332, n > 3 ? 330 : 400, [...life.shelf].reverse());
    if (n > 4) s += sign(k, 330, foot - 330, 160, 128);
    s +=
      line(life.left, 60, 260) +
      line(life.mid, 310, 640) +
      line(life.right, 980, n > 3 ? 1560 : 1540);
  }
  s +=
    R(-6, foot, W + 12, LEDGE + 8, 0, ledge, ink(5)) +
    `<path d="M0 ${foot + 7} H${W}" stroke="#fff" stroke-width="5" opacity="${k.dark ? 0.35 : 0.6}"/>`;
  return svg(W, H, s);
}

// ------------------------------------------------------------------ the range
function top(n) {
  const k = KITCHENS[n];
  const [W, H] = [1600, 340];
  const [d1, metal] = lin([
    [0, k.top[1]],
    [0.35, k.top[0]],
    [1, k.top[1]],
  ]);
  const [d2, shine] = lin(
    [
      [0, "#fff", 0],
      [0.5, "#fff", k.dark ? 0.16 : 0.42],
      [1, "#fff", 0],
    ],
    "h",
  );
  const [d3, gold] = lin([
    [0, k.trim[2]],
    [0.5, k.trim[0]],
    [1, k.trim[1]],
  ]);
  let s = `<defs>${d1}${d2}${d3}</defs>` + R(0, 0, W, H, 0, metal);
  for (const [x, w] of [
    [120, 170],
    [330, 60],
    [900, 210],
    [1330, 120],
  ])
    s += P(`M${x} 0 h${w} l${-H * 0.32} ${H} h${-w} Z`, shine);
  s +=
    R(0, 0, W, 20, 0, gold) + `<path d="M0 20 H${W} M0 2 H${W}" stroke="${INK}" stroke-width="5"/>`;
  return svg(W, H, s);
}
function front(n) {
  const k = KITCHENS[n];
  const [W, H] = [2600, 130];
  const [d1, body] = lin([
    [0, k.body[0]],
    [0.45, k.body[1]],
    [1, k.body[2]],
  ]);
  const [d2, gold] = lin([
    [0, k.trim[2]],
    [0.45, k.trim[0]],
    [1, k.trim[1]],
  ]);
  const mid = W / 2;
  let s = `<defs>${d1}${d2}</defs>` + R(0, 0, W, H, 0, body);
  s +=
    R(0, 0, W, 17, 0, gold) +
    R(0, H - 13, W, 13, 0, gold) +
    `<path d="M0 18 H${W} M0 ${H - 14} H${W} M0 2 H${W}" stroke="${INK}" stroke-width="4.5"/>`;
  if (n > 1)
    for (const [a, b] of [
      [20, mid - 150],
      [mid + 150, W - 20],
    ])
      s += R(
        a,
        29,
        b - a,
        H - 54,
        12,
        "none",
        `stroke="${k.trim[0]}" stroke-width="4" opacity=".95"`,
      );
  s += `<path d="M0 26 H${W}" stroke="#fff" stroke-width="5" opacity="${k.dark ? 0.18 : 0.4}"/>`;
  if (n > 0) {
    s +=
      P(`M${mid - 112} 26 h224 l12 12 v56 l-12 12 h-224 l-12 -12 v-56 Z`, gold, ink(4.5)) +
      P(
        `M${mid - 102} 34 h204 l8 8 v46 l-8 8 h-204 l-8 -8 v-46 Z`,
        k.dark ? "#1b191f" : k.body[2],
        ink(3),
      ) +
      emblem(mid, 68, 0.6, k.trim[0]);
  }
  return svg(W, H, s);
}
function knob(n) {
  const k = KITCHENS[n];
  const [d1, face] = rad(
    [
      [0, k.trim[2]],
      [0.5, k.knob[0]],
      [1, k.knob[1]],
    ],
    "cx='.4' cy='.32' r='.8'",
  );
  return svg(
    100,
    100,
    `<defs>${d1}</defs>` +
      E(50, 57, 42, 40, "#1c0d05", 'opacity=".35"') +
      E(50, 50, 43, 43, k.trim[1], ink(5)) +
      E(50, 50, 34, 34, face, ink(4)) +
      R(43, 17, 14, 48, 6, k.knob[1], ink(4)) +
      `<path d="M50 23 V36" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M27 42 q4 -13 14 -17" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`,
  );
}
function ring(n, lit) {
  const k = KITCHENS[n];
  const [W, H] = [578, 334];
  const cx = W / 2;
  const cy = 176;
  const [d1, iron] = lin([
    [0, "#6d6872"],
    [0.25, k.iron[0]],
    [1, k.iron[1]],
  ]);
  const [d2, tin] = lin([
    [0, k.iron[0]],
    [1, k.iron[1]],
  ]);
  const [d3, gold] = lin([
    [0, k.trim[2]],
    [0.5, k.trim[0]],
    [1, k.trim[1]],
  ]);
  const [d4, fire] = lin([
    [0, "#c9f4ff", 0.95],
    [0.35, "#4fb4ff"],
    [1, "#1b4fe8"],
  ]);
  const [d5, glow] = rad([
    [0, "#59b9ff", 0.75],
    [0.6, "#3a7dff", 0.35],
    [1, "#3a7dff", 0],
  ]);
  const frameC = n > 2 ? gold : iron;
  let s = `<defs>${d1}${d2}${d3}${d4}${d5}</defs>`;
  s += E(cx, H - 22, 272, 20, "#1c0d05", 'opacity=".3"');
  // the drip tray, then the burner
  s += P(
    `M88 66 H${W - 88} L${W - 22} 292 Q${W - 20} 312 ${W - 42} 312 H42 Q20 312 22 292 Z`,
    tin,
    ink(7),
  );
  s += P(
    `M100 80 H${W - 100} L${W - 46} 288 H46 Z`,
    "none",
    'stroke="#fff" stroke-width="4" opacity=".13"',
  );
  if (lit) s += E(cx, cy + 8, 220, 104, glow);
  s +=
    E(cx, cy + 22, 112, 54, k.iron[1], ink(5)) +
    E(cx, cy + 10, 106, 50, gold, ink(5)) +
    E(cx, cy, 78, 36, tin, ink(5)) +
    E(cx - 12, cy - 9, 42, 12, "#fff", 'opacity=".22"');
  // round, overlapping tongues of gas flame: a light blue heart in a deep blue body
  const tongues = (from, to) => {
    let body = "";
    let heart = "";
    const N = 22;
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * Math.PI * 2;
      if (Math.sin(a) < from || Math.sin(a) >= to) continue;
      const x = cx + Math.cos(a) * 132;
      const y = cy + 34 + Math.sin(a) * 60;
      const h = 74 + (i % 2) * 12;
      const lean = Math.cos(a) * 16;
      const drop = (w, t) =>
        `M${x} ${y} C${x - w * 1.5} ${y - 2} ${x - w * 1.2 + lean * 0.4} ${y - t * 0.55} ${x + lean} ${y - t} C${x + w * 1.2 + lean * 0.4} ${y - t * 0.55} ${x + w * 1.5} ${y - 2} ${x} ${y} Z`;
      body += P(drop(19, h), fire, 'stroke="#1740c4" stroke-width="4"');
      heart += P(drop(9, h * 0.55), "#e6fbff");
    }
    return body + heart;
  };
  if (lit) s += tongues(-1.1, 0);
  // the star grate: four arms to the frame, over the burner
  const arm = (x1, y1, x2, y2, w) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${INK}" stroke-width="${w + 9}" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${k.iron[0]}" stroke-width="${w}" stroke-linecap="round"/><path d="M${x1} ${y1 - w * 0.24} L${x2} ${y2 - w * 0.24}" stroke="${n > 2 ? k.trim[0] : "#8a8590"}" stroke-width="${w * 0.26}" stroke-linecap="round"/>`;
  s += arm(98, 62, 236, 142, 17) + arm(W - 98, 62, W - 236, 142, 17);
  s += P(
    `M92 40 H${W - 92} Q${W - 78} 40 ${W - 75} 54 L${W - 71} 72 H71 L75 54 Q78 40 92 40 Z`,
    frameC,
    ink(6),
  );
  if (lit) s += tongues(0, 1.1);
  s += arm(42, 262, 214, 186, 21) + arm(W - 42, 262, W - 214, 186, 21) + arm(cx, 280, cx, 214, 21);
  s +=
    P(
      `M24 262 H${W - 24} Q${W - 10} 262 ${W - 8} 276 L${W - 7} 294 Q${W - 7} 308 ${W - 22} 308 H22 Q7 308 7 294 L8 276 Q10 262 24 262 Z`,
      frameC,
      ink(6),
    ) +
    `<path d="M34 273 H${W - 34}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${n > 2 ? 0.75 : 0.35}"/>`;
  return svg(W, H, s);
}

// ------------------------------------------------------------------ the pans: their insides are where stoveLayout.ts says (ART)
const metal = (c) =>
  lin(
    [
      [0, c[1]],
      [0.18, c[0]],
      [0.34, "#fff", 0.55],
      [0.42, c[0]],
      [0.75, c[1]],
      [1, c[1]],
    ],
    "h",
  );
function pan(n) {
  const k = KITCHENS[n];
  const [d1, side] = lin(
    [
      [0, k.pan[1]],
      [0.3, k.pan[0]],
      [0.55, k.pan[1]],
      [1, "#17151a"],
    ],
    "h",
  );
  const [d2, floor] = rad(
    [
      [0, k.pan[0]],
      [0.75, k.pan[1]],
      [1, "#1d1b21"],
    ],
    "cx='.42' cy='.35' r='.75'",
  );
  const [d3, wood] = lin([
    [0, "#e39a55"],
    [0.5, "#b7672b"],
    [1, "#7c3f16"],
  ]);
  const [d4, rim] = lin([
    [0, "#fff"],
    [0.3, k.pan[2]],
    [1, n > 2 ? k.trim[1] : k.pan[1]],
  ]);
  return svg(
    640,
    385,
    `<defs>${d1}${d2}${d3}${d4}</defs>
  ${P("M448 104 L516 62 L532 92 L470 134 Z", n > 2 ? k.trim[0] : "#c7ccd4", ink(6))}
  ${P("M506 58 L590 12 Q620 0 632 22 Q640 44 616 58 L530 102 Q512 106 506 90 Z", wood, ink(6.5))}
  <path d="M528 62 L594 26" stroke="#ffd7a3" stroke-width="7" stroke-linecap="round" opacity=".85"/>${E(609, 32, 9, 7, "#5a2a0d", ink(3))}
  ${P("M6 184 C10 300 96 378 258 378 C420 378 506 300 510 184 Z", side, ink(7))}
  <path d="M40 262 C74 326 146 356 236 360" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".28"/>
  ${E(258, 183, 252, 166, rim, ink(6.5))}${E(258, 185, 236, 151, k.pan[1], ink(4))}${E(258, 214, 192, 110, floor)}
  <path d="M62 150 C92 92 156 60 226 54" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round" opacity=".38"/>
  ${E(196, 186, 62, 24, "#fff", 'opacity=".10" transform="rotate(-18 196 186)"')}
  ${[
    [436, 118],
    [452, 142],
  ]
    .map(([x, y]) => E(x, y, 8, 7, n > 2 ? k.trim[0] : "#dfe3e9", ink(3)))
    .join("")}`,
  );
}
function wok(n) {
  const k = KITCHENS[n];
  const [d1, side] = lin(
    [
      [0, k.pan[1]],
      [0.3, k.pan[0]],
      [0.55, k.pan[1]],
      [1, "#17151a"],
    ],
    "h",
  );
  const [d2, floor] = rad(
    [
      [0, k.pan[0]],
      [0.7, k.pan[1]],
      [1, "#19171c"],
    ],
    "cx='.45' cy='.55' r='.7'",
  );
  const [d4, rim] = lin([
    [0, "#fff"],
    [0.3, k.pan[2]],
    [1, n > 2 ? k.trim[1] : k.pan[1]],
  ]);
  const loop = (m) =>
    `<g transform="translate(${m < 0 ? 620 : 0} 0) scale(${m} 1)"><path d="M84 124 C30 86 8 118 14 158 C18 194 50 196 82 186" fill="none" stroke="${INK}" stroke-width="29" stroke-linecap="round"/><path d="M84 124 C30 86 8 118 14 158 C18 194 50 196 82 186" fill="none" stroke="${n > 2 ? k.trim[0] : "#b56a2f"}" stroke-width="17" stroke-linecap="round"/><path d="M66 112 C38 98 22 112 20 138" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>`;
  return svg(
    620,
    358,
    `<defs>${d1}${d2}${d4}</defs>${loop(1)}${loop(-1)}
  ${P("M64 158 C78 280 190 351 308 351 C426 351 538 280 552 158 Z", side, ink(7))}
  <path d="M104 246 C140 304 196 330 262 336" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".28"/>
  ${E(308, 158, 246, 154, rim, ink(6.5))}${E(308, 160, 230, 140, floor, ink(4))}
  <path d="M116 130 C144 76 206 46 276 40" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round" opacity=".38"/>${E(300, 236, 104, 40, "#fff", 'opacity=".08"')}`,
  );
}
function pot(n) {
  const k = KITCHENS[n];
  const c =
    n > 3
      ? [k.trim[0], k.trim[1], k.trim[2]]
      : n === 3
        ? ["#f3a566", "#b9622a", "#ffd2a4"]
        : ["#dfe5ec", "#98a3b0", "#ffffff"];
  const [d1, side] = lin(
    [
      [0, c[1]],
      [0.14, c[0]],
      [0.26, c[2]],
      [0.36, c[0]],
      [0.8, c[1]],
      [1, c[1]],
    ],
    "h",
  );
  const [d2, inner] = lin([
    [0, c[1]],
    [1, c[0]],
  ]);
  const [d3, floor] = rad([
    [0, c[2]],
    [0.7, c[0]],
    [1, c[1]],
  ]);
  const band = n < 3 ? ["#f0935a", "#b85a26"] : [k.body[0], k.body[2]];
  const [d4, base] = lin(
    [
      [0, band[1]],
      [0.25, band[0]],
      [1, band[1]],
    ],
    "h",
  );
  const loop = (m) =>
    `<g transform="translate(${m < 0 ? 620 : 0} 0) scale(${m} 1)"><path d="M84 196 C20 176 6 200 12 242 C16 276 50 284 86 268" fill="none" stroke="${INK}" stroke-width="31" stroke-linecap="round"/><path d="M84 196 C20 176 6 200 12 242 C16 276 50 284 86 268" fill="none" stroke="${c[0]}" stroke-width="19" stroke-linecap="round"/><path d="M60 188 C32 184 20 198 20 222" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>`;
  const cid = `c${++ids}`;
  return svg(
    620,
    472,
    `<defs>${d1}${d2}${d3}${d4}<clipPath id="${cid}"><path d="M66 160 C70 300 78 380 104 412 C160 480 460 480 516 412 C542 380 550 300 554 160 Z"/></clipPath></defs>${loop(1)}${loop(-1)}
  <g clip-path="url(#${cid})">${R(0, 0, 620, 472, 0, side)}<path d="M60 366 C140 448 480 448 560 366 V480 H60 Z" fill="${base}" ${ink(5)}/></g>
  ${P("M66 160 C70 300 78 380 104 412 C160 480 460 480 516 412 C542 380 550 300 554 160 Z", "none", ink(7))}
  ${E(310, 160, 248, 157, c[2], ink(6.5))}${E(310, 162, 232, 143, inner, ink(4))}
  ${E(310, 246, 178, 56, floor, 'opacity=".95"')}<path d="M118 132 C148 76 214 44 288 40" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round" opacity=".6"/>`,
  );
}
function oven(n) {
  const k = KITCHENS[n];
  const [d1, body] = lin([
    [0, k.body[0]],
    [0.4, k.body[1]],
    [1, k.body[2]],
  ]);
  const [d2, heat] = lin([
    [0, "#ff9a2e"],
    [0.4, "#a83a10"],
    [1, "#4a1a0b"],
  ]);
  const [d3, tray] = lin([
    [0, "#5d5964"],
    [1, "#35323b"],
  ]);
  const [d4, gold] = lin([
    [0, k.trim[2]],
    [0.5, k.trim[0]],
    [1, k.trim[1]],
  ]);
  return svg(
    640,
    452,
    `<defs>${d1}${d2}${d3}${d4}</defs>${R(4, 4, 632, 444, 28, body, ink(7))}<path d="M34 19 H606" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/>
  ${R(24, 34, 592, 396, 20, gold, ink(5))}${R(36, 46, 568, 372, 13, heat, ink(5))}
  ${[62, 86].map((y) => R(58, y, 524, 15, 7, "#ff7a1f", ink(4)) + `<path d="M70 ${y + 6} H570" stroke="#ffe79a" stroke-width="5" stroke-linecap="round"/>`).join("")}
  ${P("M106 152 H534 Q548 152 552 166 L590 396 Q592 414 574 414 H66 Q48 414 50 396 L88 166 Q92 152 106 152 Z", tray, ink(6))}
  ${P("M124 172 H516 L552 384 H88 Z", "#2b2930", ink(4))}${P("M132 180 H330 L250 376 H100 Z", "#fff", 'opacity=".09"')}<path d="M104 160 H530" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>`,
  );
}
function grill(n, H) {
  const k = KITCHENS[n];
  const W = 760;
  const [d1, frame] = lin([
    [0, k.trim[2]],
    [0.3, k.trim[0]],
    [1, k.trim[1]],
  ]);
  const [d2, fire] = lin([
    [0, "#e2571a"],
    [0.5, "#ff8a26"],
    [1, "#e2571a"],
  ]);
  const cid = `c${++ids}`;
  const at = (u, v) => [44 + 26 * (1 - v) + u * (W - 88 - 52 * (1 - v)), 40 + v * (H - 96)];
  const bed = `M${at(0, 0)} L${at(1, 0)} L${at(1, 1)} L${at(0, 1)} Z`;
  const r = rnd(9);
  let coals = "";
  // rows of round charcoals, glowing between and under them: calm enough for the food to be seen on it
  const rows = Math.round(H / 62);
  for (let v = 0; v <= rows; v++)
    for (let u = 0; u <= 11; u++) {
      const [x, y] = at(
        (u + (v % 2 ? 0.5 : 0) + (r() - 0.5) * 0.3) / 11,
        (v + (r() - 0.5) * 0.25) / rows,
      );
      coals +=
        E(x, y, 34 + r() * 7, 25 + r() * 5, r() > 0.72 ? "#b5411a" : "#5b2a22") +
        E(x - 5, y - 6, 20, 11, "#8a3d2a", 'opacity=".75"');
    }
  let bars = "";
  for (let i = 0; i <= 13; i++) {
    const [x0, y0] = at(i / 13, 0);
    const [x1, y1] = at(i / 13, 1);
    bars += `<path d="M${x0} ${y0} L${x1} ${y1}" stroke="${INK}" stroke-width="19"/><path d="M${x0} ${y0} L${x1} ${y1}" stroke="${k.iron[0]}" stroke-width="11"/><path d="M${x0 - 2} ${y0} L${x1 - 2} ${y1}" stroke="#9a949e" stroke-width="3" opacity=".8"/>`;
  }
  const [a0, b0] = at(0, 0.5);
  const [a1] = at(1, 0.5);
  bars += `<path d="M${a0} ${b0} H${a1}" stroke="${INK}" stroke-width="17"/><path d="M${a0} ${b0} H${a1}" stroke="${k.iron[0]}" stroke-width="9"/>`;
  return svg(
    W,
    H,
    `<defs>${d1}${d2}<clipPath id="${cid}"><path d="${bed}"/></clipPath></defs>${P(`M50 8 H${W - 50} Q${W - 34} 8 ${W - 30} 24 L${W - 6} ${H - 30} Q${W - 4} ${H - 6} ${W - 28} ${H - 6} H28 Q4 ${H - 6} 6 ${H - 30} L30 24 Q34 8 50 8 Z`, frame, ink(7))}
  <path d="M56 19 H${W - 56} M30 ${H - 25} H${W - 30}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".65"/><g clip-path="url(#${cid})"><rect width="${W}" height="${H}" fill="${fire}"/>${coals}${bars}</g>${P(bed, "none", ink(7))}`,
  );
}

// ------------------------------------------------------------------ the counter and what lies on it
function counter(n) {
  const k = KITCHENS[n];
  const [W, H] = [1600, 460];
  const c = k.c;
  const r = rnd(n + 21);
  const [d1, paint] = lin([
    [0, c[0]],
    [1, c[1]],
  ]);
  let s = `<defs>${d1}</defs>` + R(0, 0, W, H, 0, paint);
  if (k.counter === "planks" || k.counter === "block") {
    const rows = k.counter === "planks" ? 4 : 6;
    const h = H / rows;
    for (let i = 0; i < rows; i++) {
      s += R(0, i * h, W, h, 0, i % 2 ? c[1] : c[0], 'opacity=".75"');
      for (let j = 0; j < 7; j++)
        s += P(
          `M${r() * W} ${i * h + 14 + r() * (h - 28)} q${60 + r() * 60} ${-9 + r() * 18} ${150 + r() * 170} 0`,
          "none",
          `stroke="${c[2]}" stroke-width="${3 + r() * 3}" stroke-linecap="round" opacity=".38"`,
        );
      const joint = (i * 517 + 240) % W;
      s += `<path d="M0 ${i * h} H${W} M${joint} ${i * h} v${h} M${(joint + 820) % W} ${i * h} v${h}" stroke="${c[2]}" stroke-width="5" opacity=".85"/><path d="M0 ${i * h + 6} H${W}" stroke="#fff" stroke-width="4" opacity=".28"/>`;
    }
  } else {
    for (let i = 0; i < (k.counter === "stone" ? 120 : 26); i++) {
      const x = r() * W;
      const y = r() * H;
      s +=
        k.counter === "stone"
          ? E(x, y, 4 + r() * 7, 3 + r() * 4, i % 3 ? c[2] : "#f3a566", 'opacity=".55"')
          : P(
              `M${x} ${y} q${50 + r() * 50} ${-60 + r() * 120} ${120 + r() * 90} ${-20 + r() * 50} t${90 + r() * 80} ${-50 + r() * 100}`,
              "none",
              `stroke="${k.dark ? (i % 4 ? "#948aa0" : "#e0ab3e") : i % 4 ? "#d5c8b8" : "#ecc268"}" stroke-width="${2 + r() * 4}" stroke-linecap="round" opacity=".6"`,
            );
    }
    for (const x of [180, 760, 1240])
      s += P(`M${x} 0 h120 l-190 ${H} h-120 Z`, "#fff", `opacity="${k.dark ? 0.06 : 0.35}"`);
  }
  const [d2, edge] = lin(
    k.counter === "planks" || k.counter === "block"
      ? [
          [0, "#fff", 0.5],
          [1, c[0]],
        ]
      : [
          [0, k.trim[2]],
          [1, k.trim[0]],
        ],
  );
  return svg(
    W,
    H,
    s +
      `<defs>${d2}</defs>` +
      R(0, 0, W, 13, 0, edge) +
      `<path d="M0 14 H${W}" stroke="${INK}" stroke-width="5"/>`,
  );
}
function tray(n) {
  const c = KITCHENS[n].tray;
  const [d1, side] = lin([
    [0, c[0]],
    [0.5, c[1]],
    [1, c[2]],
  ]);
  const [d2, floor] = lin([
    [0, c[2]],
    [1, c[1]],
  ]);
  return svg(
    280,
    191,
    `<defs>${d1}${d2}</defs>${E(140, 178, 120, 10, "#1c0d05", 'opacity=".28"')}
  ${P("M16 112 H264 L252 166 Q249 178 236 178 H44 Q31 178 28 166 Z", side, ink(5))}<path d="M36 128 H150" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/>
  ${P("M34 8 H246 Q258 8 261 19 L276 108 Q278 122 264 122 H16 Q2 122 4 108 L19 19 Q22 8 34 8 Z", c[0], ink(5))}
  ${P("M46 21 H234 Q241 21 243 28 L256 98 Q257 106 248 106 H32 Q23 106 24 98 L37 28 Q39 21 46 21 Z", floor, ink(4))}
  ${P("M52 27 H112 L82 100 H34 Z", "#fff", 'opacity=".22"')}<path d="M24 114 H200" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
  );
}
function bell(n) {
  const k = KITCHENS[n];
  const c = n === 0 ? ["#f4c561", "#bd7d20", "#fff0b8"] : ["#ffcf4a", "#c4830f", "#fff3bd"];
  const [d1, dome] = rad(
    [
      [0, c[2]],
      [0.45, c[0]],
      [1, c[1]],
    ],
    "cx='.35' cy='.3' r='.85'",
  );
  const [d2, foot] = lin([
    [0, k.body[0]],
    [1, k.body[2]],
  ]);
  return svg(
    200,
    200,
    `<defs>${d1}${d2}</defs>${E(100, 180, 84, 12, "#1c0d05", 'opacity=".3"')}${P("M14 152 H186 L178 172 Q174 182 160 182 H40 Q26 182 22 172 Z", foot, ink(6))}
  ${R(93, 34, 14, 24, 4, c[1], ink(5))}${E(100, 28, 16, 13, c[0], ink(6))}${E(95, 23, 5, 3.5, "#fff")}
  ${P("M22 152 C22 84 60 52 100 52 C140 52 178 84 178 152 Z", dome, ink(7))}${R(12, 143, 176, 17, 8, c[0], ink(6))}<path d="M44 122 C48 94 64 78 84 72" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" opacity=".9"/><path d="M26 149 H110" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
  );
}
function mat(n) {
  const [cloth, line] = KITCHENS[n].mat;
  const folds =
    n < 2
      ? Array.from(
          { length: 5 },
          (_, i) =>
            `<path d="M${64 + i * 82} 22 L${40 + i * 92} 268" stroke="${line}" stroke-width="${i % 2 ? 6 : 12}" opacity=".55"/>`,
        ).join("")
      : R(0, 0, 0, 0, 0, "none");
  const inner =
    n < 2
      ? ""
      : P("M62 36 H418 L444 254 H36 Z", "none", `stroke="${line}" stroke-width="7"`) +
        (n > 3 ? P("M74 47 H406 L429 243 H51 Z", "none", `stroke="${line}" stroke-width="3"`) : "");
  return svg(
    480,
    290,
    `${P("M44 24 H436 L470 276 H10 Z", "#1c0d05", 'opacity=".25"')}${P("M46 14 H434 Q440 14 441 20 L470 262 Q471 270 462 270 H18 Q9 270 10 262 L39 20 Q40 14 46 14 Z", cloth, ink(5))}${folds}${inner}`,
  );
}

const PARTS = {
  "wall-wide": (n) => wall(n, 1600, 560),
  "wall-tall": (n) => wall(n, 900, 760),
  top,
  front,
  knob,
  ring: (n) => ring(n, true),
  "ring-off": (n) => ring(n, false),
  pan,
  wok,
  pot,
  oven,
  "grill-top": (n) => grill(n, 434),
  "grill-deep": (n) => grill(n, 631),
  counter,
  tray,
  bell,
  mat,
};
const jobs = KITCHENS.flatMap((_, n) =>
  Object.keys(PARTS).map((p) => [`k${n + 1}-${p}`, p, n]),
).filter(
  ([id, p]) =>
    !only.length || only.includes(p) || only.includes(id.slice(0, 2)) || only.includes(id),
);
const browser = await puppeteer.launch({
  executablePath:
    process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: ["--allow-file-access-from-files"],
});
const page = await browser.newPage();
const sheet = path.join(propsDir, "sheet.html");
let done = 0;
for (let i = 0; i < jobs.length; i += 17) {
  const some = jobs.slice(i, i + 17).map(([id, p, n]) => [id, PARTS[p](n)]);
  fs.writeFileSync(
    sheet,
    `<body style="margin:0;background:transparent">${some.map(([id, s]) => `<div id="${id}" style="width:${s.w}px;height:${s.h}px;overflow:hidden">${s.body}</div>`).join("")}`,
  );
  await page.goto(pathToFileURL(sheet).href, { waitUntil: "load" });
  await page.setViewport({ width: 2600, height: 900 });
  for (const [id, s] of some) {
    const box = await (await page.$(`#${id}`)).boundingBox();
    await page.screenshot({
      path: path.join(outDir, `${id}.png`),
      clip: { x: box.x, y: box.y, width: s.w, height: s.h },
      omitBackground: true,
      captureBeyondViewport: true,
    });
    done++;
  }
}
await browser.close();
console.log(`${done} pictures drawn`);
