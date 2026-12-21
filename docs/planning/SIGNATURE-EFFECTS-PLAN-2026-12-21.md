# Signature glow: one colour of light per cutting board and knife (2026-12-21)

**Developer's words:** "add one unique effect to each and every cutting board and knife ... when expensive ones are used the effect is premium and distinguished"; then,
after the first (particle) version: "these effects are too much and don't match the premium feel ... I just meant the glowing yellow lights on the cutting board, with unique
colors." The particle version was removed; this is the design that replaced it.

## What it is

The cutting stage (`scenes/cutStage.ts`) already lights the board when clean cuts build up (x4, x7, x10): a dark tint, a glowing edge with a bright line inside it, two light
swirls, leaf sprigs and drifting light motes. Until now that light was the food's colour (gold, sage, wine) and at x10 always gold. Now:

- the **board** decides the colour of the edge, the line inside it, the board's tint and the leaf sprigs;
- the **knife** decides the colour of the two sweeping swirls round the food (pale to deep), the drifting motes and (tier 2 and 3) its afterimage;
- **premium** (by price) makes the light finer, never louder.

Nothing else is added: no bursts, no shapes, no sound. Looks only; off at the calm feel level and under Reduced motion.

## Colours

| Board | Price | Tier | Light | Edge | Line | Tint | Accent |
|---|---|---|---|---|---|---|---|
| Walnut (starter) | $0 | 1 | Amber Gold (the old gold) | `#FF9D1C` | `#FFE9A8` | `#2A1604` | `#FFD36A` |
| Maple | $300 | 1 | Maple Red | `#FF4D3A` | `#FFCFBF` | `#3A1008` | `#FFA07A` |
| Herb Garden | $500 | 1 | Fresh Green | `#7DDF4F` | `#EAFFC8` | `#12260A` | `#C6F58F` |
| Marble | $750 | 1 | Pearl Silver | `#D9E4FF` | `#FFFFFF` | `#1A2236` | `#B9C8F0` |
| Dark Oak | $1,000 | 2 | Deep Amethyst | `#7F45E8` | `#EADCFF` | `#14082E` | `#D9B45A` (antique gold) |
| Copper | $1,500 | 2 | Deep Emerald | `#0E9F74` | `#D2FBE9` | `#03201A` | `#D9B45A` |
| Butcher's Block | $1,800 | 3 | Garnet | `#C4126A` | `#FFD0E2` | `#2A0616` | `#D9B45A` |
| Seafood Slate | $2,000 | 3 | Deep Sapphire | `#1F5FE0` | `#D6E4FF` | `#040F2A` | `#D9B45A` |

Why these: each board gets one hue far from the others (no two within 25 degrees; silver is the one colourless light), bright on its own dark tint so it reads as light on every
board. Walnut keeps the gold every new player already knows. The expensive boards get the rich jewel colours (violet, verdigris, ruby, aqua).

| Knife | Price | Tier | Swirls and motes (deep) | Pale end / second colour |
|---|---|---|---|---|
| Chef's | $0 | 1 | Warm White `#FFF1C9` | `#FFD98A` |
| Santoku | $350 | 1 | Sky Blue `#8FD0FF` | `#C9E9FF` |
| Nakiri | $700 | 1 | Jade `#4FE3A0` | `#A6F5CF` |
| Paring | $500 | 1 | Rose `#FF7FB0` | `#FFC2D9` |
| Bread | $850 | 2 | Deep Amber `#C8801A` | `#F2CC6B` |
| Cleaver | $1,100 | 2 | Deep Ember `#D2441A` | `#FFA86A` |
| Damascus | $1,800 | 3 | Deep Indigo Steel `#5B6EE1` | `#CFD8FF` |
| Obsidian | $2,200 | 3 | Plum `#8A1FD0` | Garnet `#E0233F` |

**Premium = deep jewel colours (developer 2026-12-21, "for the premium ones use premium dark colours").** The four premium boards (tier 2 and 3) are deep amethyst, emerald, garnet and sapphire with an antique-gold second line and gold glints; the four premium knives are deep amber, ember, indigo steel and plum. The cheaper ones keep the bright colours. `signature-fx-qa` B7/B8 hold this (premium is darker on average; premium boards' accent is gold).

## Premium by price (cents; `signatureTier`)

| Tier | Price | Board | Knife |
|---|---|---|---|
| 1 | under $800 | one clean edge line | plain motes |
| 2 | $800 to $1,799 | + a fine antique-gold second line just inside the edge, + one slow gold glint gliding round the edge (9 s a lap) | motes alternate with a second colour |
| 3 | $1,800 and up | + a second glint | + motes 30 % larger and 25 % slower |

## Rules kept

Looks only (no save, money, grade or stat), none under Reduced motion, no four-pointed stars, no sound, text and touch rules untouched. A new board or knife needs its colour
in `config/signatureFx.ts` (`signature-fx-qa` fails without it).

## Assets

None needed: the light is drawn in code like the rest of the stage. (The optional Codex sprite-sheet prompt of the first version is dropped with the particles.)

## Tests and pictures

- `scripts/signature-fx-qa.mts`: one light per item, distinct hues, bright-on-dark, walnut and chef keep their gold, tier thresholds and premium numbers, no particle system left,
  wiring, old layers still there.
- `scripts/cut-feel-qa.mts` J1: RULE CHANGE note, the edge reads the board's colour (was the food's).
- Lab: `?stageTier=0..3` holds the stage at a combo tier (looks only).
- `tools/e2e/signaturefx.mjs` shoots every board and knife at the top look: `out/sigfx-<board|knife>-<id>-{1,2,3}.png` (1 and 2 a few seconds apart so the glint has moved, 3 just after a cut).
