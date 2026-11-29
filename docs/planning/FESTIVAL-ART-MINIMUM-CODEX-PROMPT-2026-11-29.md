# Codex art prompt: ONLY the festival pictures still needed (47) (2026-11-29)

> **DELIVERED and in the game (2026-11-29): all 47 pictures.** Nothing here needs generating again.

Written for a nearly used-up Codex month. **Use this file. Do NOT run the two older festival prompt files:** the long one still lists about 278
pictures that are already made and in the game.

**Where things stand (checked file by file):**
- Festivals 1 to 11 (Burger to Bakery) are fully painted. **They need no new pictures at all.** The four pictures on the repaint list are solved from
  art already made: the flatbread and garlic-butter stand-ins look right, the lychee cup is the plain milk cup tinted pink (no writing), and the BBQ
  board has its lettered tab cut off.
- Festivals 12 to 15 had 140 pictures missing. 28 foods now borrow a look-alike already painted (wagyu = the steak, golden fries = fries, the new
  sauces = bottles of the same colour, the new drinks = cups of the same colour), which saves 93. These 47 have no honest look-alike. Until they
  arrive the game draws them, so nothing is broken if the month runs out first.

**Order:** festivals unlock one after another, so make Batch 1 first and stop wherever the quota ends. Inside a batch the foods are listed in order
of how much the player sees them. Each food appears in the game as soon as ALL of its own pictures are in. After any delivery, run
`python scripts/make-festival-assets.py` (or ask Claude to).

## Batch 1: Indian Street Food (festival 12), 23 pictures

Copy this whole block into Codex:

```
KnifeCraft Festival art: Indian Street Food. ART ONLY. Do not write or change any code.
Save into: D:\WORKS\GAMES\Knife Craft\Festival competition assets\gameplay\indian\
Make ONLY the pictures listed, in this order. If your quota is nearly gone, finish the food you are on (all of its pictures) and stop.

RULES (they matter more than speed)
1. ONE picture per generation, one file at a time. NEVER make a sheet or grid and cut it up. Never rename or move other files.
2. Right after saving each file, OPEN it and write one line: "<file name> : <what I actually see in it>". If what you see is not what the list asks
   for, or does not match the file name, make it again before going to the next one.
3. Exactly the file name and pixel size given. PNG with a TRUE transparent background: every pixel outside the object is fully clear. NO glow, haze,
   soft light cloud, grey box, backdrop, checkerboard or coloured edge. Only a very small soft shadow touching the object is allowed.
4. Only the object described. No extra plate, pan, speech bubble, frame, badge, leaves, fruit beside a cup, smoke, flames, text or logo.
5. Centred, not cut off, filling about 85 % of the canvas on its longest side.
6. COOKING PICTURES (meat_*): FOOD ONLY. No pan, no grill, no griddle, no plate, no skewer rack. The game draws the stove itself.
   Make the COOKED picture first. Make raw, cooking and burnt by EDITING that same picture: identical outline, size, angle and position; change only
   colour and surface. Check the order: raw is the palest and wettest, then cooking, then cooked, then burnt (black).
7. FRYER BASKETS (basket_*): make ONE basket picture first, then make the other two by editing it: same basket, red handle pointing up to the right,
   same size, same place; change only the food.
8. Same glossy 3D cartoon style as the Burger kit, seen from the same camera: looking down about 50 degrees from the front, soft light from the
   top left. Style and framing references: D:\WORKS\GAMES\Knife Craft\public\festival\burger\meat-patty-cooked.webp (cooking food), and any tray_*.png in D:\WORKS\GAMES\Knife Craft\Festival competition assets\gameplay\pizza\.
9. Make no files that are not on the list. When the list is done, give the full list of "file name : what I see" lines and stop.
10. Before saving, check that the FILE NAME matches what the picture shows. An earlier delivery saved some pictures under each other's names.

PICTURES
 1. tray_dosa.png  (400 x 266)  a metal kitchen pan holding RAW dosa: a pale wet round of dosa batter
 2. layer_dosa.png  (400 x 400)  ONLY the COOKED dosa as it sits on a Indian plate: one crisp golden folded dosa. Nothing under it: no bread, plate or bowl
 3. chip_dosa.png  (144 x 110)  one small bold picture of ONLY one crisp golden folded dosa. No bubble, no plate, no frame, no bottle, no background
 4. meat_dosa_raw.png  (400 x 310)  RAW (not cooked at all): a pale wet round of dosa batter. FOOD ONLY
 5. meat_dosa_cooking.png  (400 x 310)  HALF COOKED: between raw and cooked, just starting to brown. FOOD ONLY
 6. meat_dosa_cooked.png  (400 x 310)  COOKED and ready to eat: one crisp golden folded dosa. FOOD ONLY
 7. meat_dosa_burnt.png  (400 x 310)  BURNT: the same food charred black. FOOD ONLY
 8. tray_paratha.png  (400 x 266)  a metal kitchen pan holding RAW paratha: one pale uncooked round paratha dough
 9. layer_paratha.png  (400 x 400)  ONLY the COOKED paratha as it sits on a Indian plate: one golden spotted paratha. Nothing under it: no bread, plate or bowl
10. chip_paratha.png  (144 x 110)  one small bold picture of ONLY one golden spotted paratha. No bubble, no plate, no frame, no bottle, no background
11. meat_paratha_raw.png  (400 x 310)  RAW (not cooked at all): one pale uncooked round paratha dough. FOOD ONLY
12. meat_paratha_cooking.png  (400 x 310)  HALF COOKED: between raw and cooked, just starting to brown. FOOD ONLY
13. meat_paratha_cooked.png  (400 x 310)  COOKED and ready to eat: one golden spotted paratha. FOOD ONLY
14. meat_paratha_burnt.png  (400 x 310)  BURNT: the same food charred black. FOOD ONLY
15. basket_samosa_raw.png  (394 x 440)  a wire fryer basket with a red handle holding samosa, raw (uncooked, pale)
16. basket_samosa_golden.png  (394 x 440)  a wire fryer basket with a red handle holding samosa, golden and ready
17. basket_samosa_burnt.png  (394 x 440)  a wire fryer basket with a red handle holding samosa, burnt black
18. side_samosa.png  (302 x 360)  one serving of cooked samosa in a paper carton or small dish, as handed to a customer
19. tray_thali.png  (400 x 266)  a short stack of 3 EMPTY round steel thali plates (no metal pan, no food)
20. layer_thali.png  (400 x 400)  ONE empty round steel thali plate, seen from the camera angle, filling 90% of the canvas WIDTH
21. tray_potato-masala.png  (400 x 266)  a metal kitchen pan holding yellow spiced potato masala, ready to use
22. layer_potato-masala.png  (400 x 400)  ONLY yellow spiced potato masala, spread as a loose flat layer the way it sits on a Indian plate. Nothing under it
23. chip_potato-masala.png  (144 x 110)  one small bold picture of ONLY yellow spiced potato masala. No bubble, no plate, no frame, no bottle, no background
```

## Batch 2: Mexican (festival 13), 11 pictures

Copy this whole block into Codex:

```
KnifeCraft Festival art: Mexican. ART ONLY. Do not write or change any code.
Save into: D:\WORKS\GAMES\Knife Craft\Festival competition assets\gameplay\mexican\
Make ONLY the pictures listed, in this order. If your quota is nearly gone, finish the food you are on (all of its pictures) and stop.

RULES (they matter more than speed)
1. ONE picture per generation, one file at a time. NEVER make a sheet or grid and cut it up. Never rename or move other files.
2. Right after saving each file, OPEN it and write one line: "<file name> : <what I actually see in it>". If what you see is not what the list asks
   for, or does not match the file name, make it again before going to the next one.
3. Exactly the file name and pixel size given. PNG with a TRUE transparent background: every pixel outside the object is fully clear. NO glow, haze,
   soft light cloud, grey box, backdrop, checkerboard or coloured edge. Only a very small soft shadow touching the object is allowed.
4. Only the object described. No extra plate, pan, speech bubble, frame, badge, leaves, fruit beside a cup, smoke, flames, text or logo.
5. Centred, not cut off, filling about 85 % of the canvas on its longest side.
6. COOKING PICTURES (meat_*): FOOD ONLY. No pan, no grill, no griddle, no plate, no skewer rack. The game draws the stove itself.
   Make the COOKED picture first. Make raw, cooking and burnt by EDITING that same picture: identical outline, size, angle and position; change only
   colour and surface. Check the order: raw is the palest and wettest, then cooking, then cooked, then burnt (black).
7. FRYER BASKETS (basket_*): make ONE basket picture first, then make the other two by editing it: same basket, red handle pointing up to the right,
   same size, same place; change only the food.
8. Same glossy 3D cartoon style as the Burger kit, seen from the same camera: looking down about 50 degrees from the front, soft light from the
   top left. Style and framing references: D:\WORKS\GAMES\Knife Craft\public\festival\burger\meat-patty-cooked.webp (cooking food), and any tray_*.png in D:\WORKS\GAMES\Knife Craft\Festival competition assets\gameplay\pizza\.
9. Make no files that are not on the list. When the list is done, give the full list of "file name : what I see" lines and stop.
10. Before saving, check that the FILE NAME matches what the picture shows. An earlier delivery saved some pictures under each other's names.

PICTURES
 1. tray_fajita-veg.png  (400 x 266)  a metal kitchen pan holding RAW fajita vegetables (pepper and onion strips): crisp raw pepper and onion strips
 2. layer_fajita-veg.png  (400 x 400)  ONLY the COOKED fajita vegetables (pepper and onion strips) as it sits on a taco: soft lightly charred fajita vegetables. Nothing under it: no bread, plate or bowl
 3. chip_fajita-veg.png  (144 x 110)  one small bold picture of ONLY soft lightly charred fajita vegetables. No bubble, no plate, no frame, no bottle, no background
 4. meat_fajita-veg_raw.png  (400 x 310)  RAW (not cooked at all): crisp raw pepper and onion strips. FOOD ONLY
 5. meat_fajita-veg_cooking.png  (400 x 310)  HALF COOKED: between raw and cooked, just starting to brown. FOOD ONLY
 6. meat_fajita-veg_cooked.png  (400 x 310)  COOKED and ready to eat: soft lightly charred fajita vegetables. FOOD ONLY
 7. meat_fajita-veg_burnt.png  (400 x 310)  BURNT: the same food charred black. FOOD ONLY
 8. basket_nachos_raw.png  (394 x 440)  a wire fryer basket with a red handle holding nachos, raw (uncooked, pale)
 9. basket_nachos_golden.png  (394 x 440)  a wire fryer basket with a red handle holding nachos, golden and ready
10. basket_nachos_burnt.png  (394 x 440)  a wire fryer basket with a red handle holding nachos, burnt black
11. side_nachos.png  (302 x 360)  one serving of cooked nachos in a paper carton or small dish, as handed to a customer
```

## Batch 3: Gourmet and World Championship (festivals 14 and 15), 13 pictures

Copy this whole block into Codex:

```
KnifeCraft Festival art: Gourmet and World Championship. ART ONLY. Do not write or change any code.
Save into: D:\WORKS\GAMES\Knife Craft\Festival competition assets\gameplay\gourmet\
Make ONLY the pictures listed, in this order. If your quota is nearly gone, finish the food you are on (all of its pictures) and stop.

RULES (they matter more than speed)
1. ONE picture per generation, one file at a time. NEVER make a sheet or grid and cut it up. Never rename or move other files.
2. Right after saving each file, OPEN it and write one line: "<file name> : <what I actually see in it>". If what you see is not what the list asks
   for, or does not match the file name, make it again before going to the next one.
3. Exactly the file name and pixel size given. PNG with a TRUE transparent background: every pixel outside the object is fully clear. NO glow, haze,
   soft light cloud, grey box, backdrop, checkerboard or coloured edge. Only a very small soft shadow touching the object is allowed.
4. Only the object described. No extra plate, pan, speech bubble, frame, badge, leaves, fruit beside a cup, smoke, flames, text or logo.
5. Centred, not cut off, filling about 85 % of the canvas on its longest side.
6. COOKING PICTURES (meat_*): FOOD ONLY. No pan, no grill, no griddle, no plate, no skewer rack. The game draws the stove itself.
   Make the COOKED picture first. Make raw, cooking and burnt by EDITING that same picture: identical outline, size, angle and position; change only
   colour and surface. Check the order: raw is the palest and wettest, then cooking, then cooked, then burnt (black).
7. FRYER BASKETS (basket_*): make ONE basket picture first, then make the other two by editing it: same basket, red handle pointing up to the right,
   same size, same place; change only the food.
8. Same glossy 3D cartoon style as the Burger kit, seen from the same camera: looking down about 50 degrees from the front, soft light from the
   top left. Style and framing references: D:\WORKS\GAMES\Knife Craft\public\festival\burger\meat-patty-cooked.webp (cooking food), and any tray_*.png in D:\WORKS\GAMES\Knife Craft\Festival competition assets\gameplay\pizza\.
9. Make no files that are not on the list. When the list is done, give the full list of "file name : what I see" lines and stop.
10. Before saving, check that the FILE NAME matches what the picture shows. An earlier delivery saved some pictures under each other's names.

PICTURES
 1. tray_scallops.png  (400 x 266)  a metal kitchen pan holding RAW scallops: three raw white translucent scallops
 2. layer_scallops.png  (400 x 400)  ONLY the COOKED scallops as it sits on a fine-dining course: three golden seared scallops. Nothing under it: no bread, plate or bowl
 3. chip_scallops.png  (144 x 110)  one small bold picture of ONLY three golden seared scallops. No bubble, no plate, no frame, no bottle, no background
 4. meat_scallops_raw.png  (400 x 310)  RAW (not cooked at all): three raw white translucent scallops. FOOD ONLY
 5. meat_scallops_cooking.png  (400 x 310)  HALF COOKED: between raw and cooked, just starting to brown. FOOD ONLY
 6. meat_scallops_cooked.png  (400 x 310)  COOKED and ready to eat: three golden seared scallops. FOOD ONLY
 7. meat_scallops_burnt.png  (400 x 310)  BURNT: the same food charred black. FOOD ONLY
 8. tray_mash.png  (400 x 266)  a metal kitchen pan holding creamy mashed potato, ready to use
 9. layer_mash.png  (400 x 400)  ONLY creamy mashed potato, spread as a loose flat layer the way it sits on a fine-dining course. Nothing under it
10. chip_mash.png  (144 x 110)  one small bold picture of ONLY creamy mashed potato. No bubble, no plate, no frame, no bottle, no background
11. tray_asparagus.png  (400 x 266)  a metal kitchen pan holding asparagus, ready to use
12. layer_asparagus.png  (400 x 400)  ONLY asparagus, spread as a loose flat layer the way it sits on a fine-dining course. Nothing under it
13. chip_asparagus.png  (144 x 110)  one small bold picture of ONLY asparagus. No bubble, no plate, no frame, no bottle, no background
```
