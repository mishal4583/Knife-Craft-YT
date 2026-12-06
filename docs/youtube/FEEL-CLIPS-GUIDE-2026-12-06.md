# Clips of the new cutting moments (cut feel Step 6, 2026-12-06)

For the free channel: Shorts, the 15 to 20 s store preview and the trailer. **Nothing is added to the game** for this: YouTube forbids in-game share prompts, so every clip is cut from a recording.

## What is worth filming (all from `?feel=spicy` or `unhinged`)

1. **The ladder climbing:** the edge glow turning gold, orange, then pink, with the words (NICE CHOP!, SHARP!, BLADE LEGEND!) and the music swelling. About 10 seconds of one steady run.
2. **The last cut's slow beat and white flash,** then the pieces landing on the plate. This is the best two seconds of the game: use it as the clip's ending or its loop point.
3. **A golden cut** (GOLDEN CUT!, a gold burst). It happens in about half of the steps: cut a few dishes and keep the one that has it.
4. **A cast reaction** (the character's card and line in the corner), at most once or twice in a clip.
5. **A chest and a blade trail:** the Collection Book's "Open a chest", then wearing a trail and cutting with it.

## Two ways to record

**A. A real phone screen recording (best: it has the game's own sound).** Set the phone to 60 fps if it can, open the game in the YouTube test tool or from the GitHub Pages build with `?feel=unhinged`, and record 3 to 4 dishes. Keep the game's sound on and no other audio (no voice, no music that is not the game's own). Export 1080 x 1920 for Shorts and the portrait preview.

**B. A silent clip made by the repo (good for B-roll, thumbnails and checking the look).**

```
npm run build; npx vite preview            # serves dist/ on :4173
KC_YOUTUBE_STANDIN=1 FFMPEG_PATH=<path to ffmpeg.exe> node tools/e2e/feelclip.mjs portrait unhinged
KC_YOUTUBE_STANDIN=1 FFMPEG_PATH=<path to ffmpeg.exe> node tools/e2e/feelclip.mjs wide spicy
```

It plays one whole first dish (the solver's taps are exactly on the guide, so there are no perfect-cut thunks) and writes `releases/clips/feel-<portrait|wide>-<level>.mp4` (1080 x 1920 or 1920 x 1080, 25 fps, no sound, git-ignored). The first seconds are the Kitchen and the last seconds the cooking film and the report: trim them.

## Cutting a Short from a clip

```
ffmpeg -ss 6 -to 24 -i feel-portrait-unhinged.mp4 -c:v libx264 -crf 18 -pix_fmt yuv420p short.mp4
```

Change `-ss` and `-to` to the moments above. To add the game's own sound to a silent clip, record the same dish by way A and take its audio. No logo, no price, no text that is not in the game, no end card (the same rules as the preview shot list in `STORE-AND-LAUNCH-KIT-2026-12-04.md`).

## Do not

- Add music or voices that are not in the game, or any meme clip.
- Put a "share" or "follow" prompt inside the game or the clip.
- Show a debug panel: record WITHOUT `?feelHud`.
