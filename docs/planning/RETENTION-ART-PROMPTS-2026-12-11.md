# Codex prompts: art for the retention roadmap (Batches 3, 4 and 5)

**Status 2026-12-11: ALL of it was generated and is built into the game** (7 emblems + 28 mementos; `scripts/make-badge-assets.py` and `scripts/make-collection-assets.py` read them). This file is kept as the record of what was asked.

What needs new pictures, why, and what the game does until they exist. Nothing here is required to play: the game shows a reused emblem or a plain emoji
until a picture is approved and built in.

| Part | What | Count | Used by | Until it exists |
|---|---|---|---|---|
| A | Skill-badge emblems for the seven mini-game mastery badges | 7 | Achievements > Skill badges, the Wall of Fame, the badge card | Each badge borrows an existing emblem (`MASTERY_LOOK` in `skillBadges.ts`) |
| B | Collection mementos: seven objects in bronze, silver and gold | 21 | Collection Book > Mementos | An emoji in a plain card (`mementoList.ts` `icon`) |
| C | Collection mementos for the journey (services finished), plus the two festival champion mementos | 5 + 2 | the same | An emoji |

**Attach as the style reference** (they are in the repo): `public/badges/frame-3.webp`, `public/badges/emblem-mise-en-place.webp`,
`public/badges/emblem-inventory-master.webp` for Part A; `public/collection/splash-berry.webp` and `public/collection/tile-collection.webp` for Parts B and C.
The first prompt of 2026-11-29 (`SKILL-BADGES-CODEX-PROMPT-2026-11-29.md`) already taught the style; these continue it.

---

## Part A: the seven emblems (paste into Codex with the pictures attached)

```
You are making game art for KnifeCraft, a cozy cooking and restaurant game. I have attached finished badge pieces from the same game.
Match them exactly: warm painted 2D art, rich gold metal with soft bevels, cream, wood and warm kitchen colours, gentle light from the top
left, soft shading, crisp clean edges, hand-painted and polished (not flat vector, not 3D render, not photographic).

IMPORTANT: ART ONLY. Do not write any code and do not edit any game file.

Make SEVEN emblems. An emblem is only the objects that sit in the middle of a badge: no shield, no frame, no ribbon, no laurel wreath
around it. The game puts the emblem on its own bronze, silver or gold frame, so it must look right on all three.

RULES FOR EVERY PICTURE
- PNG with REAL transparency (alpha channel). No checkerboard painted in, no white or coloured background.
- 1024 x 1024, the objects filling about 85% of the canvas, centred, nothing cropped, at least 24 px of empty margin on every side.
- NO text, letters or numbers anywhere. The game writes every name itself.
- No drop shadow outside the object (the game adds shadows).
- The same light, gold colour, outline weight and level of detail as the attached emblems, so they sit with the existing nineteen.
- Must stay readable at 96 px wide: big clear shapes, no tiny clutter.
- Save into the folder "Skill Badge Assets/" with exactly these file names.

- E20-shelf-master.png        : a tidy wooden pantry shelf with two rows of filled glass jars (no labels with writing) and one small
                                gold star above it
- E21-delivery-master.png     : an open cardboard delivery box with fresh vegetables inside and a gold tick on a hanging tag (a tick
                                shape only, no words)
- E22-fridge-sort-master.png  : a small open fridge with neatly sorted shelves (milk, eggs, greens) and cool pale-blue light inside
- E23-sauce-master.png        : a glass sauce bottle with a red sauce and a ladle with a gold drip falling from it
- E24-freshness-master.png    : a sprig of fresh basil with one dewdrop and a small round gold thermometer (a plain dial with a pointer,
                                no numbers)
- E25-parking-master.png      : a small cream delivery van seen from the front three-quarter side with a gold star on the roof and one
                                orange traffic cone beside it (no letters, no signs with writing)
- E26-game-master.png         : a golden game controller (a simple rounded pad with two round buttons and a plus-shaped pad, no
                                letters) with a small red chef hat sitting on top

Show me all seven in one preview sheet first so I can check they look like one set, then save the separate files.
```

Built into the game by `scripts/make-badge-assets.py` (add the seven names to `EMBLEMS` and point `MASTERY_LOOK` at them: a code change made after approval).

---

## Part B: the 21 mastery mementos

A memento is a small keepsake object shown in the Collection Book next to the badge tier that earned it. Each of the seven objects comes in three tiers, so a
player can tell the tier at a glance.

```
You are making game art for KnifeCraft, a cozy cooking and restaurant game. I have attached two finished pictures from the same game
(a juice-splash icon and the Collection tile). Match their style exactly: warm painted 2D art, soft shading, gentle light from the top
left, crisp clean edges, a thin darker outline, hand-painted and polished (not flat vector, not 3D render, not photographic).

IMPORTANT: ART ONLY. Do not write any code and do not edit any game file.

Make 21 small keepsake icons: seven objects, each in three tiers. Every icon is the object resting on a small round medallion disc, and
the disc's metal tells the tier:
- tier 1 (Apprentice): a BRONZE disc and one small star on its rim
- tier 2 (Sous Chef):  a SILVER disc and two small stars
- tier 3 (Master Chef): a rich GOLD disc and three small stars
The object itself is IDENTICAL in all three tiers (same drawing), only the disc and its stars change.

RULES FOR EVERY PICTURE
- PNG with REAL transparency (alpha channel), 512 x 512, the whole icon (disc included) centred and filling about 80% of the canvas, at
  least 24 px of empty margin on every side.
- NO text, letters or numbers anywhere. No drop shadow outside the icon.
- Same light, outline weight and level of detail in all 21, so they look like one set.
- Must stay readable at 44 px wide: big clear shapes.
- Save into the folder "Collection Assets/mementos/" with exactly these file names.

THE SEVEN OBJECTS (file name pattern: memento-<name>-1.png, -2.png, -3.png for the three tiers)
- memento-shelf-master-N     : a small wooden pantry shelf with three filled glass jars (no labels with writing)
- memento-delivery-master-N  : a small cardboard delivery box, flaps open, with a green leaf poking out
- memento-fridge-sort-master-N : a tiny open fridge with neat shelves and pale-blue light inside
- memento-sauce-master-N     : a sauce bottle with a red sauce and one drip
- memento-freshness-master-N : a basil sprig with one dewdrop
- memento-parking-master-N   : a small toy delivery van (no letters or signs with writing)
- memento-game-master-N      : a small game controller (rounded pad, two round buttons, a plus-shaped pad, no letters)

Show me the seven objects at tier 1 in one preview sheet first, then the tier 2 and tier 3 versions, then save the 21 separate files.
```

---

## Part C: the five journey mementos (services finished)

```
Same style, same rules and the same 512 x 512 transparent format as the 21 mementos above (a small keepsake on a round medallion disc),
but these five are NOT tiered: they all sit on a warm GOLD disc with no stars. Save into "Collection Assets/mementos/".

- memento-services-10.png : a round dinner plate with a silver serving cloche, lid slightly lifted, a little steam
- memento-services-25.png : two clinking glasses of golden drink with tiny sparkles
- memento-services-50.png : a gold trophy cup with two handles (no engraving, no text)
- memento-services-75.png : a small gold crown resting on a red velvet cushion
- memento-services-91.png : a cozy little restaurant front with a lantern and a red heart in the window (the family restaurant; no signboard
                            text)

Show all five in one preview sheet first, then save the separate files.
```

### Part C2: the two festival champion mementos (Batch 5)

```
Same style, same rules and the same 512 x 512 transparent format as the mementos above (a small keepsake on a round medallion disc),
on a warm GOLD disc with no stars. Save into "Collection Assets/mementos/".

- memento-champion-burger.png        : a golden burger-shaped trophy (bun, patty and lettuce all gold) with a small red ribbon
- memento-champion-championship.png  : a tall gold world-cup trophy with a small globe on top and two small red ribbons (no text,
                                       no engraving)

Show both in one preview sheet first, then save the separate files.
```

---

## After the pictures are approved (a code step, not for Codex)

1. Part A: copy the PNGs into `Skill Badge Assets/`, add `E20`–`E26` to `EMBLEMS` in `scripts/make-badge-assets.py`, run it, point `MASTERY_LOOK` and the
   `game-master` badge at the new emblems, run `skill-badges-qa` and `tools/e2e/badgewall.mjs`.
2. Parts B and C: add them to `scripts/make-collection-assets.py` as `public/collection/memento-<id>.webp` (256 px), show them in `CollectionBook.tsx` in
   place of the emoji (a `mementoArt` function in `collection/art.ts`), and extend `collection-qa` A (the art check: every picture the code names is in
   `public/collection`, none unused).
3. Show the Book and the badge wall on a real phone before the next release.
