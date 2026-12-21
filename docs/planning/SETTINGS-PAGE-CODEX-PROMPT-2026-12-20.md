# Settings page: what was built and the Codex art prompts (developer 2026-12-20)

Request: "[mock-up] make the settings page like this add the required assets also in the prompt".

## 1. What is built now (plain CSS and line icons, no new art needed to run)

`Settings` in `src/components/kc/Journal.tsx` now follows the mock-up; the parts are in `src/components/kc/settings/` (`SettingsParts.tsx`, `settingsPage.css`, every class `stg-`).

- Head: round back button, brown "Settings" ribbon with a chef hat, "Customize your game experience".
- **Sound** card (green ribbon): Sound (note "Game actions, cuts and interactions"), Music ("Background music in menus and gameplay"), Music volume slider with the % pill.
- **Gameplay** card (green ribbon): Vibration, Calm cuts, Reduced motion, each with its one-line note.
- **Restaurant name** card (brown ribbon): the current name in a gold pill, the 8+ names in two columns, the chosen one green with a tick. **A tap on a name now saves it at once** (no Save button: the mock-up has none); `RestaurantNameField` got an `instant` flag for this, the naming card at the start keeps its Save button.
- Also kept (not in the mock-up): **Weights** (lb / kg) as a brown card, the credit line, Reset Progress.
- Wide window: Sound and Gameplay side by side. Upright phone: stacked, bottom nav kept. Esc still closes it.
- **Not built, on purpose:** the mock-up's pencil "edit name" button. YouTube Privacy 4.2 forbids typing a name; the names are picked, so a pencil would be a button that does nothing.
- Labels keep the old wording ("Sound", "Calm cuts", "Reduced motion") because several QA suites read them; the notes under them are new. RULE CHANGE notes: `audio-qa` V3 (slider is now `stg-range`, 48 px in the CSS) and `tools/e2e/restaurantname.mjs` step 4 (no Save button in Settings). New `tools/e2e/settingsshot.mjs` (reachable, every setting present, no text field, no sideways scroll, six window sizes).

## 2. Art to order (everything below is optional polish; the page already works without it)

Rules for every picture: painted soft-3D cartoon kitchen look, warm cream / walnut brown / leaf green / gold, the same hand as the existing Codex pieces (`public/business/dessertrun/*.webp`, the result-card frames). **No text, no letters and no numbers inside any picture** (the game draws every word, % and name itself). PNG with a transparent background unless said otherwise. No emoji, no logos, no real brands. Deliver each item as its own file named as below; I build the webp, wire it and add the QA.

### S1. Backdrop (2 files, opaque)

- `settings-bg-wide.png` 1920 x 1080 and `settings-bg-portrait.png` 1080 x 1920.

```
A warm, softly blurred cartoon kitchen interior used as a calm background behind a menu. Pans and ladles hang from a rail at the top left, a leafy plant on a shelf at the top right, glass jars and a checkered tablecloth at the bottom edge. Cream and honey wall, walnut wood, a little green. Soft window light. The whole centre of the picture (about 70 % of it) is quiet, low contrast and empty so cards can sit on it. No text, no characters, no UI.
```

### S2. Ribbons (3 files; the middle must be flat so the game can stretch them)

- `settings-ribbon-title.png` 1200 x 220: brown, rounded, gold rim, a small leaf sprig on each end. The chef-hat badge is a separate file (S6).
- `settings-ribbon-green.png` 1000 x 180: green card ribbon, left end square, right end a notched swallow-tail, a thin darker shadow underneath. Blank.
- `settings-ribbon-brown.png` 1000 x 180: same shape in walnut brown with a gold rim. Blank.

```
A blank painted game-UI ribbon banner, <colour>, soft 3D with a gentle highlight along the top edge and a darker rim, <shape>. The long middle part is perfectly flat and uniform so it can be stretched sideways. Empty, no text, no icon. Transparent background.
```

### S3. Card frame (1 file, 9-slice friendly)

- `settings-card.png` 640 x 640: a cream paper card with a double edge, an outer thin gold line and an inner pale line, rounded corners about 56 px, a soft drop shadow. The inside is plain warm cream with a faint paper grain. Corners are the only detailed part, so the game can stretch the middle.

```
A blank cream paper card for a game menu, rounded corners (about 56 px), a double edge made of a thin gold outer line and a pale inner line, a soft shadow below, a faint paper grain inside. Plain and empty in the middle so it can be stretched. Transparent background, no text.
```

### S4. Row icon discs and icons (11 files, 256 x 256 each)

- `settings-icon-disc.png`: a tan, slightly glossy circular disc with a pale rim and a small inner shadow, blank.
- Icons, each centred with 20 % margin, a dark walnut line-and-fill style, no disc: `settings-icon-sound.png` (speaker with waves), `settings-icon-music.png` (two eighth notes), `settings-icon-volume.png` (speaker, one wave), `settings-icon-vibration.png` (phone with small shake lines), `settings-icon-calm.png` (one leaf), `settings-icon-motion.png` (two footprints), `settings-icon-gamepad.png`, `settings-icon-store.png` (small shop with a striped awning), `settings-icon-scale.png` (kitchen scale, for Weights), `settings-icon-chef-hat.png`.

```
A set of ten matching game-UI icons, dark walnut brown with a thin warm highlight, soft rounded shapes, simple and readable at 26 px: speaker with waves, two music notes, speaker with one small wave, phone with shake lines, a single leaf, two footprints, a game controller, a small shop with striped awning, a kitchen scale, a chef hat. Each on its own square canvas, transparent background, no text.
```

### S5. Switch and slider (6 files)

- `settings-switch-on.png` and `settings-switch-off.png` 264 x 144: the track only (on = glossy leaf green with a dark green rim, off = sand with a tan rim and an inner shadow).
- `settings-switch-knob.png` 112 x 112: a cream round knob with a soft shadow.
- `settings-slider-track.png` 1000 x 56 (empty, sand with an inner shadow), `settings-slider-fill.png` 1000 x 56 (green), `settings-slider-thumb.png` 120 x 120 (a gold coin knob with a pale highlight).

```
Game-UI toggle pieces, drawn separately so they can be moved by code: a leaf-green glossy switch track, a sand-coloured empty switch track, a cream round knob with a soft shadow. All soft 3D, rounded, transparent background, no icons, no text.
```

### S6. Badges and decoration (7 files)

- `settings-badge-chef.png` 160 x 160: a white chef hat on a round brown medallion with a gold rim (sits at the left of the title ribbon).
- `settings-badge-gamepad.png`, `settings-badge-note.png` 128 x 128: the same medallion in green with a controller / a music note (left of the card ribbons; I may use them instead of the line icons).
- `settings-deco-wave.png` 240 x 120: a faint gold sound waveform, 50 % opacity look.
- `settings-deco-chef-sparkle.png` 200 x 160: a small chef hat with two sparkles, 50 % opacity look. **No sparkle stars** as the main subject (posters rule); keep it a hat with tiny glints.
- `settings-deco-laurel-left.png` and `settings-deco-laurel-right.png` 200 x 200: a small gold laurel sprig, mirrored.
- `settings-deco-leaves.png` 300 x 160: two small leaf sprigs for the title ribbon's ends.

```
Small game-UI decorations in a painted cartoon style, warm gold and leaf green, transparent background, no text: a round brown medallion with a white chef hat and a gold rim; the same medallion in green with a game controller; the same in green with a music note; a faint gold sound waveform; a small chef hat with tiny glints; a gold laurel sprig (and its mirror image); two small leaf sprigs.
```

### S7. Pills (4 files, stretchable like the ribbons)

- `settings-pill-name.png` 1000 x 140: the current-name plate: cream with a thick gold border, a pale inner line. Blank.
- `settings-pill-choice.png` 600 x 120: a cream pill with a thin tan border and a soft bottom edge. Blank.
- `settings-pill-chosen.png` 600 x 120: a leaf-green pill with a gold outer ring and a dark green bottom edge. Blank.
- `settings-check.png` 96 x 96: a white tick on a transparent background with a thin dark-green outline.

```
Blank painted game-UI pills for a name picker, soft 3D, the middle perfectly flat so they stretch sideways: a cream plate with a thick gold border, a cream choice pill with a thin tan border, a leaf-green selected pill with a gold ring, and a white check mark. Transparent background, no text.
```

### S8. Back button (1 file)

- `settings-back.png` 160 x 160: a round honey button with a brown rim and a brown chevron pointing left.

## 3. Where the files go and what I do with them

`public/settings/` for all of S2 to S8, `public/landscape-art/true/settings.webp` for the wide backdrop and `public/settings/bg-portrait.webp` for the portrait one. Wiring (when the files arrive): `settingsPage.css` swaps each gradient for the picture (ribbons and pills with `border-image`, the switch built from three layers, the slider thumb as a background), the line icons give way to the painted ones, `settings-qa` (new) checks every file exists and the page stays within the budget, and `tools/e2e/settingsshot.mjs` is re-run at all sizes. Say "integrate settings art" with the files in a folder.

## 4. Delivered and integrated (2026-12-21)

Codex painted the set; it is wired. Pictures: `src/components/kc/settings/art/*.webp` (Vite bundles them; the build base is "./", so a /public path in CSS would not work), built by `scripts/make-settings-art.py` from the originals in `Settings Assets/` (not committed). Guard: `scripts/settings-art-qa.mts`; look: `tools/e2e/settingsshot.mjs`. Differences from the order above: the ribbons and pills are used with `border-image` (the middle stretches, the caps keep their shape); the title ribbon carries its own leaf sprigs, so `settings-deco-leaves` is unused; the two laurel sprigs came as different drawings, not mirrors, and are unused; the green and brown card ribbons take a medallion or a cream disc at their left end.
