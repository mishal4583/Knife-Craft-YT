# YouTube Playables: accessibility tags (AGI), honest audit (2026-12-04)

YouTube Design/Accessibility 2.1: tags are a SHOULD, but a tag that misrepresents the game is a MUST NOT (Spam and Misleading Metadata policy).
So: when in doubt, do NOT tick it. Source of the 24 tags: Microsoft's archived "Accessibility Feature Tags 2.0.1" page (12 read word for word,
12 from a summary); the authority is the ESA's accessiblegames.com criteria, which the developer should open before ticking anything.

## Safe to claim (after the developer has played every screen once with only that input)
| Tag | Why | What still has to be checked by a person |
|---|---|---|
| Playable without Motion Controls | no `devicemotion` / `deviceorientation` / gyro API anywhere in `src` (grep, 2026-12-04) | nothing |
| Playable with Touch Only | the game is touch-first; certification Design 2 requires touch for every interaction | a pass through all screens and mini-games with a finger only |
| Playable with Mouse Only | pointer input; certification requires mouse for every interaction; left button and drag only | a pass through all screens with a mouse only |

## Do NOT claim
| Tag | Why not |
|---|---|
| Multiple Volume Controls | needs a control per sound type AND one for all sound; the game has Sound on/off, Music on/off and a music volume, no effects volume, and YouTube asks games not to add an overall mute |
| Mono / Stereo / Surround Sound | no positional audio; no mono option inside the game |
| Narrated Menus | no narration or screen-reader support |
| Difficulty Levels | no difficulty setting (tiers follow the level) |
| Save Anytime | automatic saves only, no manual slot |
| Basic / Full Input Remapping, Stick Inversion | no remapping, no sticks |
| Playable with Keyboard Only / Buttons Only | cutting, sorting and every mini-game need a pointer; keyboard only closes dialogs (Esc) |
| Playable without Touch Controls | needs a pointer |
| Playable without Button Holds / Rapid Presses | not audited: some mini-games are timed taps and drags |
| Clear Text / Large Text | secondary text is 11 to 14.5 px and badges 8.5 to 11 px (CLAUDE.md section 10), below the tags' minimum heights (17 px at 720p for Clear Text, 25 px for Large Text) |
| Large and Clear Subtitles | no spoken content, so nothing to subtitle (N/A) |
| Color Alternatives | not audited: some states use colour (freshness, stock status) |
| Camera Comfort | "Reduced motion" exists but there is no camera and the festival shakes its screen; not audited against the criteria |
| Chat Speech-to-Text | no chat |

## Work that would earn more tags (not planned)
Large-text option (Large Text), a colour-independent status audit (Color Alternatives), an effects volume (Multiple Volume Controls needs an
overall control YouTube discourages), keyboard play (a big job: the cutting board is a swipe).


## Re-check with the new screens (2026-12-04, Quick Cut, Collection Book, chaos moments)
- Motion controls: still none (no devicemotion, deviceorientation or gyro in `src`; preflight and the grep above). Playable without Motion Controls stays safe.
- Touch only and Mouse only: Quick Cut is a swipe or a tap, the chest, the book and the "+10 seconds" button are plain buttons; nothing needs a key, a hover or a right click. Still to be passed by a person.
- Flashes: the slow-motion beat's white flash is 35 % strong, 160 ms, at most once per 5 clean cuts (never more than 3 a second) and is off with Reduced motion (`quick-cut-qa` J5). No new strobing.
- Contrast: `tools/e2e/contrast.mjs` measures the drawn pixels (WCAG AA 4.5:1, 3:1 for large text) on Quick Cut and the Collection Book: PASS after the 2026-12-04 fixes. It does not make Clear Text or Large Text claimable (texts are still 11 to 15 px).
- No tag changes: the three safe tags stay the only ones to tick, and only after the manual pass.
