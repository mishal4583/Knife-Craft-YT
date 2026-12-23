# Card cartoon pass (developer 2026-12-23)

Request: "make these cards and all more cartoonish ... use proper assets for decorations, not just emojis that don't look good; if an emoji looks good use it". References: the Codex mock-ups
**Daily Gift** and **Delivery Inspection** (gold-framed parchment, picture standing on a green leaf ribbon, round red X, cream pill with a coin, picture rows, chunky green button with a coin / play arrow).

## The one shell

`src/components/kc/toon/ToonDialog.tsx` + `toonDialog.css` (classes `td-`, css-scope safe). Parts: `ToonDialog` (frame, ribbon with leaves, emblem with rays, X), `ToonPill` (coin / timer pill with laurel sprigs),
`ToonDlgRow` + `ToonDlgPic` (a how-to row with a picture tile), `ToonDlgButton` (green / gold / orange / cream, optional coin or play arrow), `ToonGuide` (a mini-game's how-to card), `ToonPause` (the pause card).
`inline` puts the emblem inside the card for cards the game scales or scrolls to fit (`kc-fit`). The old `ab-` card (income / ad bonuses) keeps its own CSS and shares the look.

## Converted in this pass

| Card                                                                                                 | File                                                                                                                   |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Daily gift (chef hat + coins on a checked cloth, calendar, coin in the pill and on Take, flame chip) | `ads/AdBonusSheet.tsx`, `adBonusSheet.css`                                                                             |
| Delivery Inspection start, guide, pause                                                              | `inventory/DeliveryInspectionGame.tsx`                                                                                 |
| Fridge Sort guide, pause                                                                             | `inventory/FridgeSortGame.tsx`                                                                                         |
| Stock the shelves guide, pause                                                                       | `inventory/StockroomSortGame.tsx`                                                                                      |
| Unload the van guide                                                                                 | `inventory/KitchenDispatchGame.tsx`                                                                                    |
| Sauce Station start, pause                                                                           | `sauce/SauceStationGame.tsx`                                                                                           |
| Fridge Check pause                                                                                   | `restaurant/FridgeCheckGame.tsx`                                                                                       |
| Daily gift "Added / Continue" card                                                                   | gone: the tap on Take IS the claim, the sheet closes (RULE CHANGE, `phase5` G3). A streak reward still shows its card. |

## Converted in the second batch (developer 2026-12-24, "convert the remaining cards too")

Sauce Station how-to (`ToonGuide`), Fridge Check how-to tour (`ToonDialog`, the page picture on the ribbon, rows are `td-row`), Car Park how-to and pause (`ToonGuide`, `ToonPause`; "Let's go!" testid `carpark-howto-ok`), Dessert Run pause,
Prep Rush pause, `TimeUpCard`, `RestaurantNameCard`, `GuideCard` (the non-Paige card; Paige's own speech-bubble version stays), `DeliveryRoutine` "Before you open" gate, `TurnUprightCard`, `LevelPicker` (a `td-sheet`: the list scrolls under the ribbon;
kit lock / unlock pictures instead of the lock emoji), `DeliverySlip` (kit van and the red X), Second Floor zone detail card + fanfare (CSS re-skin, kit trophy instead of party emoji), the coach marks' labels (Lilita One with a brown outline), and the Festival intro / pause cards
(`festival.css`: gold frame, green Start, kit stars on the goal lines).

## Left as they are on purpose

`DarePopup` (already the developer's own mock-up: painted red ribbon, rival chef, spoons, props), `OrderArrivalCard` (the developer's 2026-11-21 mock-up: wooden banner, laurels, corner flourishes), `MiniGamesSheet`, `PaigeNotebook`, `Poster` and the Served card
(already kit pieces and Codex art), `BadgesPanel`, `ServiceHireSheet` (kit already), the cleaning game's tool column, the wash-up sink, the inventory item detail bottom sheet (`InventoryScreen`) and the first-machine hint strip on the Second Floor (not converted yet).

## Art still to be painted by Codex (the shell draws stand-ins in CSS / SVG now)

Each: transparent PNG, thick dark-brown outline, same warm cartoon style as `Kit Assets/`, no text, no sparkle stars.

1. **Laurel sprig pair** (left and right, mirrored), gold leaves, 220 x 340, for beside pills and the card's lower corners.
2. **Leaf pair** (two glossy green leaves, one big one small), 300 x 220, tucked behind the ribbon's ends and behind the emblem.
3. **Gingham cloth**, red and white checks, a small folded square seen from a slight angle, 400 x 260 (stands under the hat / coins / calendar).
4. **Chef hat with coin stack on the cloth**, one piece, 420 x 360 (Daily Gift left side).
5. **Calendar with a gift and a green tick on the cloth**, one piece, 420 x 360 (Daily Gift right side).
6. **Magnifying glass**, blue lens, wooden handle, 300 x 300 (Inspection row and header, with the clipboard).
7. **Clipboard with magnifier**, one piece, 420 x 360 (the Delivery Inspection emblem).
8. **Scalloped gold card frame** (the notched corners of the mock-up), a 9-slice friendly PNG 900 x 700 with a transparent middle, to replace the CSS frame.
9. **Row pictures for the how-to cards**: a rotten apple with a red cross and a pointing hand; a tomato being dragged with a green arrow (Delivery Inspection rows 1 and 2).

When a piece lands: cut it through `scripts/make-toon-art.py`, name it in `toon-art-qa`, and swap the stand-in in `toonDialog.css` / `AdBonusSheet.tsx`.
