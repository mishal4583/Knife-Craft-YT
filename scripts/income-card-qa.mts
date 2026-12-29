// THE INCOME / AD-BONUS CARD (developer 2026-12-21, from their Second Floor Income mock-up): the one sheet of every ad bonus (welcome back, daily gift, found cash...) is a gold-framed
// cream card: a picture over a green ribbon, a red close button, the amount in a gold pill, a green main button and a cream "Later". This reads the source:
//   A the card keeps what the old sheet did (test ids, the arming delay, the Reputation line, every button and its words) and follows the build's rules
//   B the welcome-back card is the mock-up: "Second Floor Income", the moon, "Welcome back!", the free total, the coins and the sack, Collect buttons
//   C its art: every painted piece in the manifest has its file, every stand-in icon exists, the CSS is scoped, buttons and the close button are >= 48 px
// Run: npx tsx scripts/income-card-qa.mts
import fs from "node:fs";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const read = (p: string) => fs.readFileSync(p, "utf8");

const sheet = read("src/components/kc/ads/AdBonusSheet.tsx");
const css = read("src/components/kc/ads/adBonusSheet.css");
const art = read("src/components/kc/ads/incomeArt.ts");

console.log("A. the sheet keeps its behaviour");
for (const id of [
  "ad-bonus-sheet",
  "ad-bonus-done",
  "ad-bonus-failed",
  "away-floor",
  "away-tables",
  "gift-streak-offer",
  "gift-streak-paid",
]) {
  assert(
    sheet.includes(`data-testid="${id}"`) || sheet.includes(`"${id}"`),
    `A1 keeps the test id ${id}`,
  );
}
assert(
  /data-ad-bonus=\{state\.kind\}/.test(sheet),
  "A2 the kind is still on the card (data-ad-bonus)",
);
assert(
  /ARM_MS/.test(sheet) && /performance\.now\(\) - openedAt\.current < ARM_MS/.test(sheet),
  "A3 a tap within 600 ms of opening is still ignored (never an ad by accident)",
);
assert(
  /adRep/.test(sheet) && /data-ad-rep/.test(sheet),
  "A4 the ad button still says the Reputation it gives",
);
assert(
  /📺 Watch · take/.test(sheet) && /📺 Watch · \+/.test(sheet),
  "A5 the ad button words are unchanged (tests tap them)",
);
assert(
  /"Later"/.test(sheet) &&
    /"No thanks"/.test(sheet) &&
    /"Keep playing"/.test(sheet) &&
    />\s*Continue\s*</.test(sheet),
  "A6 Later / No thanks / Keep playing / Continue are all still there",
);
assert(
  /useEscapeClose\(canClose \? onClose : undefined\)/.test(sheet) && !/preventDefault/.test(sheet),
  "A7 Esc closes it through useEscapeClose, only when an ad is not on screen, and never preventDefault",
);
assert(
  /disabled=\{!canClose\}/.test(sheet) && /onClick=\{canClose \? onClose : undefined\}/.test(sheet),
  "A8 neither the close button nor the veil closes the card while an ad is on screen",
);
assert(
  /<FitInBox/.test(sheet),
  "A9 the card is fitted whole into its room (FitInBox: never cut off)",
);
assert(
  !/text-\[3\dpx\] leading-none/.test(sheet) && !/>\s*🎉|>\s*💰|>\s*🌙|>\s*🏬/.test(sheet),
  "A10 no emoji is the card's picture (the pictures are drawn icons)",
);
assert(
  !/useState|setTimeout|Date\.now|economy|ledger|saveRef/i.test(
    sheet.replace(/\/\*[\s\S]*?\*\//g, ""),
  ),
  "A11 presentation only: the sheet holds no state, timer, money or save (App runs the flow)",
);

console.log("B. the welcome-back card is the mock-up");
assert(
  /"Second Floor Income"/.test(sheet),
  "B1 titled Second Floor Income when the floor holds money",
);
assert(
  /Welcome back!/.test(sheet) && /iconUrl\("moon"\)/.test(sheet),
  "B2 the moon and 'Welcome back!' sit under the ribbon",
);
assert(
  /freeTotal/.test(sheet) && /welcome && \(freeTotal > 0 \|\| state\.amount <= 0\)/.test(sheet),
  "B3 the amount in the pill is the free money waiting (the ad's extra is only on its own button)",
);
assert(
  /Your second floor has earned income while you were away!/.test(sheet),
  "B4 the line under the amount is the mock-up's",
);
assert(
  /Collect Second Floor · /.test(sheet) && /Collect from the tables · /.test(sheet),
  "B5 the Collect buttons say what they collect and how much",
);
assert(
  /<Side piece="pile" \/>/.test(sheet) && /<Side piece="bag" \/>/.test(sheet),
  "B6 the coins stand on the left, the sack on the right",
);
assert(
  /posterUrl\("close"\)/.test(sheet) && /posterUrl\("rays"\)/.test(sheet),
  "B7 the red close button and the glow behind the picture are the game's own poster pieces",
);

console.log("C. art and CSS");
const manifest = (art.match(/INCOME_ART_FILES: readonly string\[\] = \[([^\]]*)\]/)?.[1] ?? "")
  .split(",")
  .map((x) => x.replace(/["'\s]/g, ""))
  .filter(Boolean);
const missing = manifest.filter((n) => !fs.existsSync(`public/business/incomecard/${n}.webp`));
assert(missing.length === 0, "C1 every painted piece in the manifest has its file", missing);
const icons = [...art.matchAll(/^\s+\w+: "([a-z-]+)",?$/gm)].map((m) => m[1]!);
const noIcon = icons.filter((n) => !fs.existsSync(`public/icons/${n}.webp`));
assert(
  icons.length >= 10 && noIcon.length === 0,
  "C2 every stand-in icon exists in public/icons",
  noIcon,
);
for (const f of ["close", "rays"]) {
  assert(fs.existsSync(`public/poster/${f}.webp`), `C3 public/poster/${f}.webp exists`);
}
const classes = [
  ...css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/url\([^)]*\)/g, "")
    .matchAll(/\.([a-zA-Z_][\w-]*)/g),
].map((m) => m[1]!);
const stray = [
  ...new Set(classes.filter((c) => !c.startsWith("ab-") && c !== "kc-reduced-motion")),
];
assert(
  classes.length > 20 && stray.length === 0,
  "C4 every class in the stylesheet is `ab-` (css-scope-qa)",
  stray,
);
assert(
  /\.ab-x\s*\{[^}]*width:\s*5[6-9]px[^}]*height:\s*5[6-9]px/.test(css) &&
    /\.ab-btn\s*\{[^}]*min-height:\s*5\dpx/.test(css),
  "C5 the close button is 56 px (48 px even after the card shrinks a little) and every button at least 52 px tall",
);
assert(
  /kc-reduced-motion \.ab-card/.test(css) && /prefers-reduced-motion: reduce/.test(css),
  "C6 the card's entrance and the glow's turn stop under Reduced motion",
);
const fonts = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
assert(Math.min(...fonts) >= 12.5, "C7 no text under 12.5 px", Math.min(...fonts));

console.log("D. the Daily Gift and the Added card are the mock-ups of 2026-12-29 (GiftCard.tsx)");
const gift = read("src/components/kc/ads/GiftCard.tsx");
const giftCss = read("src/components/kc/ads/giftCard.css");
const giftArt = read("src/components/kc/ads/giftCardArt.ts");
assert(
  /giftLook = state\.kind === "daily_gift" && !done/.test(sheet) &&
    /dressed = giftLook \|\| done/.test(sheet) &&
    /title: "Daily Gift"/.test(sheet),
  "D1 the daily gift and every Added card wear the new dress; the other offers keep the income card",
);
const pieces = [...new Set([...giftArt.matchAll(/"([a-z-]+)"/g)].map((m) => m[1]!))].filter(
  (n) => n !== "rays",
);
const noPiece = pieces.filter((n) => !fs.existsSync(`public/toon/gift-${n}.webp`));
assert(pieces.length === 13 && noPiece.length === 0, "D2 all 13 painted pieces exist", noPiece);
const drawn = [...gift.matchAll(/name="([a-z-]+)"/g)].map((m) => m[1]!);
assert(
  drawn.length > 8 && drawn.every((n) => pieces.includes(n)),
  "D3 every piece the cards draw is on the list that is fetched ahead (nothing pops in)",
  drawn.filter((n) => !pieces.includes(n)),
);
assert(
  !/\p{Extended_Pictographic}/u.test(gift.replace(/\/\*[\s\S]*?\*\//g, "")),
  "D4 no emoji on the two cards: the flame, the coins and the present are painted",
);
const giftClasses = [
  ...giftCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[}\n,])\s*\.([a-zA-Z_][\w-]*)/g),
].map((m) => m[1]!);
assert(
  giftClasses.length > 40 &&
    giftClasses.every((c) => c.startsWith("gf-") || c === "kc-reduced-motion"),
  "D5 every rule starts at a `gf-` class (css-scope-qa)",
  giftClasses.filter((c) => !c.startsWith("gf-")),
);
assert(
  /\.gf-x\s*\{[^}]*width:\s*5[6-9]px[^}]*height:\s*5[6-9]px/.test(giftCss) &&
    /\.gf-card \.ab-btn\s*\{[^}]*min-height:\s*5[6-9]px/.test(giftCss) &&
    /kc-reduced-motion \.gf-in/.test(giftCss) &&
    /prefers-reduced-motion: reduce/.test(giftCss),
  "D6 big buttons and close button; nothing moves under Reduced motion",
);
const giftFonts = [...giftCss.matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
assert(Math.min(...giftFonts) >= 12.5, "D7 no text under 12.5 px", Math.min(...giftFonts));

console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
