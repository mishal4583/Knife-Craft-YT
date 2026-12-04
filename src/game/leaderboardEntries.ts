/**
 * THE PLATFORM LEADERBOARD'S ROWS (developer 2026-12-04, a Playgama certification run: "there was no option to trigger leaderboard"). Where the platform gives the game its entries
 * (Bridge `leaderboards.type` = "in_game": Yandex, Y8, and a SaaS board), the game draws them itself. Pure: no window, no Bridge, no clock; tested by leaderboard-qa.
 *
 * What is kept of an entry: its rank, a CLEAN name, its score and whether it is the player's own row (`you`, from comparing ids once). NEVER the photo (a platform picture is an external resource; Playgama 1.2.5) and the id is never kept (no personal data
 * is stored or sent anywhere). Other players' nicknames are shown, so they are filtered (Playgama 4.1.12): a name with an obscene word shows as "Chef".
 */

export type LeaderboardEntry = { rank: number; name: string; score: number; you: boolean };

/** The most rows the game draws (the platform sends the top of the board; a phone shows no more than this usefully). */
export const LEADERBOARD_ROWS = 25;
/** The name shown for a player with no usable name, and for a name the filter refused. */
export const FALLBACK_NAME = "Chef";
const NAME_MAX = 22;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

/** Plainly obscene or hateful words, matched inside a name after look-alike digits and symbols are read as letters. Deliberately short: a word that is also a common surname or place is left out. */
const BLOCKED = [
  "fuck",
  "shit",
  "bitch",
  "cunt",
  "pussy",
  "asshole",
  "nigg",
  "slut",
  "whore",
] as const;

/** Real names and places that contain a blocked run of letters: read out of the name before it is checked ("Scunthorpe"). Words that clash with many real names (Nazim, Dickens, Pornthip) are not blocked at all: the platform filters its own names too. */
const INNOCENT = ["scunthorpe"] as const;

const LOOK_ALIKE: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "@": "a",
  $: "s",
  "!": "i",
};

/** The letters of a name as a reader would see them: lower case, look-alikes read as letters, everything else dropped. */
function letters(name: string): string {
  let out = "";
  for (const ch of name.toLowerCase()) {
    const l = LOOK_ALIKE[ch] ?? ch;
    if (l >= "a" && l <= "z") out += l;
  }
  return out;
}

/** A nickname that is safe to show: trimmed, no control characters, at most 22 characters; the fallback for an empty or obscene one. */
export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return FALLBACK_NAME;
  const name = raw.replace(CONTROL_CHARS, "").replace(/\s+/g, " ").trim();
  if (!name) return FALLBACK_NAME;
  let read = letters(name);
  for (const word of INNOCENT) read = read.split(word).join("");
  if (BLOCKED.some((w) => read.includes(w))) return FALLBACK_NAME;
  return name.length > NAME_MAX ? `${name.slice(0, NAME_MAX - 1)}…` : name;
}

/** Rows from whatever the Bridge answered: anything that is not a list of scored entries gives none; rows are in rank order, at most LEADERBOARD_ROWS, scores whole and never negative. */
export function normalizeEntries(raw: unknown, myId = ""): LeaderboardEntry[] {
  if (!Array.isArray(raw)) return [];
  const rows: LeaderboardEntry[] = [];
  raw.forEach((item, index) => {
    if (typeof item !== "object" || item === null) return;
    const e = item as Record<string, unknown>;
    const score = Number(e["score"]);
    if (!Number.isFinite(score)) return;
    const rank = Number(e["rank"]);
    rows.push({
      rank: Number.isFinite(rank) && rank >= 1 ? Math.floor(rank) : index + 1,
      name: cleanName(e["name"]),
      score: Math.max(0, Math.floor(score)),
      // the id is only compared with the player's own and then forgotten
      you: myId !== "" && String(e["id"] ?? "") === myId,
    });
  });
  rows.sort((a, b) => a.rank - b.rank);
  return rows.slice(0, LEADERBOARD_ROWS);
}
