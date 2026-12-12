/**
 * YOUTUBE_OPENING: the short first minute of the YouTube Playables build (developer 2026-12-04: "choose the name for the restaurant and
 * then just go right in to the cutting, then serving, and after serving do not let another customer come and ask the player to buy the
 * groceries and other things like the previous build"; growth research §6.3, "compress the first minute").
 *
 * A brand-new player: NO story intro -> the restaurant is PICKED from a list -> straight into Level 1's cutting (its food is bought
 * for them from the opening cash, exactly the Market's "Buy all", so the ledger and the economy are unchanged) -> serve (the cook
 * carries the plate; the game asks to hire the Server when the plate is ready and the Cashier when the guest has eaten, from the opening cash: developer 2026-12-05) -> Level 1 pays and ends. Level 1 is ONE order, so no other guest comes;
 * the player is back on the Kitchen where the guide's hand leads them, step by step (Market -> Ingredients -> Buy the next order's food -> Kitchen -> Open for service -> Start), into Level 2, as in the other build (`restaurant/firstRunGuide.ts` `isSecondRun`; the opening itself buys ONLY the first order's food, so the Market never says "stocked for today" to a player who bought nothing).
 *
 * Only wiring (App) reads it. ON in every build of this folder; `VITE_YT_OPENING=0` builds the longer opening (intro, Market first,
 * Pre-Service Check, hires inside the service) for the browser tests that walk it. Outside Vite (tsx QA scripts) it is off.
 * Never a player-facing setting.
 */
export const YOUTUBE_OPENING: boolean =
  typeof import.meta.env !== "undefined" && import.meta.env.VITE_YT_OPENING !== "0";

/**
 * YOUTUBE_FRONT_DOOR (RULE CHANGE, developer 2026-12-12, "Quick Cut first"): a brand-new player's FIRST screen is a 30 s Quick Cut taster (a coach hand, nothing to read or type), and only
 * then "Open your restaurant" leads to the name card and Level 1 as before. The taster pays nothing (no Reputation, no chest). Needs the short opening; `VITE_YT_FRONTDOOR=0` (or
 * `VITE_YT_OPENING=0`) builds the name-first opening of 2026-12-04, which the older browser tests walk. Plan: docs/planning/QUICK-CUT-PROPER-PLAN-2026-12-12.md.
 */
export const YOUTUBE_FRONT_DOOR: boolean =
  YOUTUBE_OPENING && import.meta.env.VITE_YT_FRONTDOOR !== "0";
