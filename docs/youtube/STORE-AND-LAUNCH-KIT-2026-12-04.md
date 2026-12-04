# YouTube build: store text, preview, screenshots and the thumbnail brief (2026-12-04)

Checklist 9.1 and 9.2. Everything here is a DRAFT for the developer to edit; nothing was sent anywhere.
Rules: no logos in thumbnails (YouTube), English only, no claim the game cannot keep (YouTube treats a misleading description as a policy breach), no price or ad promises.

## Store text (draft)
**Title:** KnifeCraft: Restaurant
**Short line (under 80 characters):** Slice, serve and grow your own restaurant.
**Description:**
Pick a name for your restaurant and start cutting right away. Swipe through tomatoes, onions and more, plate the dish and serve your first guest in about a minute.
Then build your kitchen, hire a team and cook your way to the top of the city ranking.
Want a quick break? Play Quick Cut: 30 seconds on the belt, no fails, and find chests with juice splashes, belt colours and silly guests like Sir Slice and Judge Onion.
Touch or mouse. Plays in a minute, saves your progress for you.
**Not in the text on purpose:** "free", prices, ad words, ratings, "best", other platforms, accessibility tags (only the three in `ACCESSIBILITY-TAGS.md`, after a manual pass).

## Screenshots (made, in `youtube/screenshots/`, by `tools/e2e/ytshots.mjs`)
Phone 1080 x 1920 and wide 1920 x 1080: 1 name the restaurant, 2 the first cut (the order and Start Cooking), 3 Quick Cut with a worn belt and splash, 4 the chest, 5 the Collection Book.
Re-run the script after any art change. Check each by eye before upload: no debug text, no test name, the right language.

## Preview video (15 to 20 s) shot list
0-2 s the name card, a tap. 2-6 s the first cut, a clean swipe with the falling pieces. 6-9 s the served plate and the coin. 9-15 s Quick Cut: combo climbing, one slow-motion beat, a golden fruit.
15-18 s the chest opening and a guest card. 18-20 s the Kitchen, no end card. No voice, no music that is not in the game (the game's own sound only), no logo, no price.
Record on a phone-sized window with `KC_YOUTUBE_STANDIN=1` so the stand-in SDK shows nothing on screen. Screen-record at 60 fps, export 1080 x 1920 and 1920 x 1080.

## Thumbnail brief (the developer's research comes FIRST; no prompts are written yet)
Constraints: no logo or text in the picture, readable at 120 px wide, one clear subject. Questions for the research:
1. Which thumbnails of kitchen and cooking Playables get the most plays: close food, a character, a hand with a knife? (Look at the top rows in YouTube Playables.)
2. Does a face (Sir Slice, Judge Onion once painted) lift taps? Compare character against food.
3. Which colours stand out against YouTube's dark and light pages: warm orange and gold against a blue-green background?
4. Do thumbnails with motion cues (flying pieces, a splash) beat still ones?
Bring the answers back and prompts get written then (reminder is open in the project memory).

## Update rhythm
YouTube reviews each change: a bundle every 2 to 4 weeks (build, thumbnail and store text together). Keep the three-line change note ready each time.
