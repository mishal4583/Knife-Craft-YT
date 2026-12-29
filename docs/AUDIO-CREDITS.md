# Audio credits and licences

The game's sound is **recorded audio**, not sound made in code (Playgama requirement 3.3.2, developer 2026-11-19). Every source below is **CC0** (Creative Commons
Zero, a public-domain dedication): free for any use, commercial included, with no attribution required. The credits are kept anyway. Each licence was read on
the source's own page on 2026-11-19, and read again on all nine pages (author and licence field) in a browser on 2026-11-19 after the audit: all CC0.

`scripts/fetch-audio-sources.py` downloads the originals into `scripts/.audio-src/` (git-ignored); `scripts/make-audio-assets.py` cuts, levels and encodes them
into `public/audio/*.mp3` and writes `src/game/audio/audioFiles.ts`. Nothing is played from anywhere but the game's own folder.

## Music (four moods, each a seamless loop)

| Mood    | File                | Source           | Author           | Licence page                               |
| ------- | ------------------- | ---------------- | ---------------- | ------------------------------------------ |
| loading | `music-loading.mp3` | Morning Sky      | Centurion_of_war | https://opengameart.org/node/179462        |
| kitchen | `music-kitchen.mp3` | Etirwer (looped) | Kistol           | https://opengameart.org/content/etirwer    |
| cutting | `music-cutting.mp3` | JRPG Piano       | Joth             | https://opengameart.org/content/jrpg-piano |
| night   | `music-night.mp3`   | Sunset Plains    | Yoiyami          | https://opengameart.org/node/182253        |

Each was cut to its loop length, its end crossfaded into the material before its start, and levelled to the same loudness.

## Sound effects

| What the game uses                                                                                                                                                                                                                                                                                            | Source                                                                             | Author                                                                                              | Licence page                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Knife cuts (`slice1-3`), peeling (`peel1-5`)                                                                                                                                                                                                                                                                  | cut & peel a pumpkin                                                               | TinyWorlds                                                                                          | https://opengameart.org/content/cut-peel-a-pumpkin                                                                                                         |
| Chimes, glass pings, taps, drops, clicks, error thud, switch, scrapes, pluck (the tonal ones are the game's recorded "voices")                                                                                                                                                                                | Interface Sounds 1.0                                                               | Kenney (www.kenney.nl)                                                                              | https://kenney.nl/assets/interface-sounds (CC0 text in the pack)                                                                                           |
| Coins, bubble, cloth wipes, knock, blade ring, story sting                                                                                                                                                                                                                                                    | RPG Sound Pack                                                                     | artisticdude                                                                                        | https://opengameart.org/content/rpg-sound-pack                                                                                                             |
| Washing, wiping and tool beds (`wash-wipe`, `wash-scrub`, `wash-rinse`, `wash-mop`, `wash-sweep`, `wash-scrape`, `wash-brush`, `wash-glass`, `wash-stir`, `wash-whisk`; developer 2026-11-22): the peel recordings' real friction (not in `wash-wipe` since 2026-11-25: that loop is the two cloth recordings `cloth-heavy` and `cloth` only, so the cutting-board cloth has no cutting or peeling texture under it), `cloth-heavy`, the water recordings and Kenney's `scratch_004/005`, band-limited, levelled and looped | cut & peel a pumpkin; RPG Sound Pack; 6 Short water splashes; Interface Sounds 1.0 | TinyWorlds; artisticdude; ezwa (cut by qubodup, from pdsounds.org public-domain recordings); Kenney | https://opengameart.org/content/cut-peel-a-pumpkin, https://opengameart.org/content/rpg-sound-pack, https://opengameart.org/content/6-short-water-splashes |
| Car horn (`horn`)                                                                                                                                                                                                                                                                                             | Bicycle Horn                                                                       | AntumDeluge                                                                                         | https://opengameart.org/content/bicycle-horn                                                                                                               |
| Mini-games (Unload the Van, Dessert Run, Sauce Station, Car Park; developer 2026-11-22): `whoosh` (swing2), `clank` (metal-small2), `door`, `pop` (bubble2), `beads`, `bottle`                                                                                                                                | RPG Sound Pack                                                                     | artisticdude                                                                                        | https://opengameart.org/content/rpg-sound-pack                                                                                                             |
| Mini-games: `slide` (scroll_002), `back` (back_002)                                                                                                                                                                                                                                                           | Interface Sounds 1.0                                                               | Kenney (www.kenney.nl)                                                                              | https://kenney.nl/assets/interface-sounds (CC0 text in the pack)                                                                                           |

## How the game uses them

- A tonal recording (chime, chime2, bell, glass) is a **voice**: its real pitch is measured when the files are built (`rootHz` in `audioFiles.ts`), and the game plays
  it at the note it wants by changing its playback rate, like a sampler. Level-complete, sparkle, tip, fever, combo, plate chime and the others are notes played from
  these voices.
- Nothing in the code makes a sound: no oscillator, no generated noise, no reverb (`audio-qa` Y1).
- The earlier score, written note by note in code (`music/relaxComposer.ts`), is deleted.

## The mini-games' sounds (developer 2026-11-22)

Eight more recordings (all from the two CC0 packs above, already downloaded by `scripts/fetch-audio-sources.py`: nothing new was fetched) and 19 named effects built from them
and from the existing voices (`SFX` in `AudioManager.ts`):

- **Unload the Van:** a crate lifted (`crateGrab`, the wood knock), gliding (`crateSlide`), out through its door (`crateOut`: the door and two bell notes), the rocket (`crateRocket`),
  the hammer (`crateSmash`: a clank and a thud), the frozen clock (`crateFreeze`: three glass notes), Undo (`crateUndo`), the last ten seconds (the existing tick), the win and the loss.
- **Dessert Run:** a waiter sent off (`runSend`), a cube picked off the dessert (`runPick`), dropped on the cart (`runDrop`), a guest served (`runServe`), all spots busy (the existing wrong).
- **Sauce Station:** liquids, spices, jars and chopped heaps each sound like themselves going into the bowl (`sauceLiquid`, `sauceSpice`, `sauceJar`, `sauceProduce`), the whisk (`sauceWhisk`), the bottle (`sauceBottle`).
- **Every round:** `gameWin` (four rising notes) and `gameLose` (the error and a low bong): Car Park, Dessert Run and Unload the Van.

## Cutting sounds: knife on a wooden board (developer 2026-11-22)

Real recordings of knives cutting food, one family per kind of ingredient (`cut-<family>1..4.mp3`, `boardtap.mp3`; the ingredient-to-family table is `src/game/audio/cutSounds.ts`).
All are **CC0** uploads on Freesound (each page was opened and its licence read as "Creative Commons 0" on 2026-11-22). Freesound only lets a logged-in user download the original, so the build uses the
site's own public high-quality preview file of each sound (`scripts/fetch-audio-sources.py`); each is cut to single cuts, aligned to the blade's attack, filtered above 120 Hz and levelled.

| Family    | Recording                                  | Author            | Licence page                                                  |
| --------- | ------------------------------------------ | ----------------- | ------------------------------------------------------------- |
| crunch    | Cutting Zucchini                           | qubodup           | https://freesound.org/people/qubodup/sounds/163275/           |
| crunch    | Cutting Cucumber                           | CarikaDarvall     | https://freesound.org/people/CarikaDarvall/sounds/764468/     |
| crunch    | cutting apple with knife                   | OutbreakProtocol  | https://freesound.org/people/OutbreakProtocol/sounds/755233/  |
| crunch    | cutting apple with knife (2)               | OutbreakProtocol  | https://freesound.org/people/OutbreakProtocol/sounds/755234/  |
| juicy     | Cutting Tomato.flac                        | qubodup           | https://freesound.org/people/qubodup/sounds/87508/            |
| juicy     | cutting tomato                             | frodeims          | https://freesound.org/people/frodeims/sounds/812387/          |
| leaf      | Chopping Lettuce on a Cutting Board        | Colonnades        | https://freesound.org/people/Colonnades/sounds/760374/        |
| leaf      | chopping-lettuce.wav                       | krissyeliot       | https://freesound.org/people/krissyeliot/sounds/125521/       |
| bulb      | Garlic Cut, Single                         | lexjharold        | https://freesound.org/people/lexjharold/sounds/718595/        |
| bulb      | FOODCook-Onion Chopping_CRB_OwSfx          | Christiaan_Bot00+ | https://freesound.org/people/Christiaan_Bot00+/sounds/766124/ |
| bulb      | FOODCook_onion chop two_MPA_FCS2           | miguelperezang    | https://freesound.org/people/miguelperezang/sounds/826735/    |
| bread     | cuttingBread.flac                          | qubodup           | https://freesound.org/people/qubodup/sounds/87506/            |
| bread     | Bread Knife Cutting Sourdough Bread        | RobertWedderburn  | https://freesound.org/people/RobertWedderburn/sounds/487030/  |
| melon     | Cutting Ripe Watermelon                    | qubodup           | https://freesound.org/people/qubodup/sounds/752214/           |
| citrus    | Cutting Lemon Or Orange                    | IENBA             | https://freesound.org/people/IENBA/sounds/703058/             |
| mushroom  | A real chef cuts mushrooms into thin slice | MisterJohnson69   | https://freesound.org/people/MisterJohnson69/sounds/828969/   |
| mushroom  | snijden_champignons_1.wav                  | dutchlady         | https://freesound.org/people/dutchlady/sounds/360795/         |
| cheese    | cuttingMozarella.flac                      | qubodup           | https://freesound.org/people/qubodup/sounds/87507/            |
| meat      | CUTTING MEAT WITH DULL KNIFE               | levypeck          | https://freesound.org/people/levypeck/sounds/593682/          |
| board tap | Kitchen Cutting Board 01                   | bernhoftbret      | https://freesound.org/people/bernhoftbret/sounds/847873/      |

## The festival stall's sounds (developer 2026-11-29, completed 2026-12-02)

Nothing new was fetched. Every festival sound is built (`SFX` in `AudioManager.ts`) from recordings already listed above, all CC0: cooking (`festGrill`, `festFry`, `festPour`), the round starting (`festGo`),
the Patience and Cook-now powers (`festPatience`, `festInstant`; Freeze keeps `crateFreeze`), a plate picked (`festSelect`), a streak of five (`festHot`), the prize and a first champion (`festPrize`,
`festChampion`), the rival taking the lead (`festRivalAhead`). Not in the game: a crowd bed and festival music (they would need new CC0 recordings, each licence read on its own page first). The looped sizzle was added on 2026-12-07 (below).

## Quick Cut's pitched hits (YouTube build, developer 2026-12-04)

Nothing new was fetched. `scripts/make-combo-hits.py` re-pitches two recordings already listed above, offline, with ffmpeg (only the playback speed changes, then it is encoded to mp3):
`combo-hit-1` to `combo-hit-8` are the CC0 plucked-string recording behind `pluck.mp3` moved up a major scale (0, 2, 4, 5, 7, 9, 11, 12 semitones), and `perfect-thunk` is the CC0
knife-on-board recording behind `thud.mp3` five semitones lower. Their list is `src/game/audio/comboHitFiles.ts` (generated). No sound is made in code (`audio-qa` Y1).

## The cut feel's voices (YouTube build, developer 2026-12-06)

Six new recordings, all **Freesound CC0 uploads** (the site's own high-quality preview files; a download needs a login). Each sound's page was opened on 2026-12-06 and carries the
public-domain-zero link (the same check on a CC-BY page returns nothing, so it tells the licences apart) and the author named below. `scripts/fetch-audio-sources.py` fetches them into
`scripts/.audio-src/feel/`; `scripts/make-feel-audio.py` trims, levels and encodes them into `public/audio/` and writes `src/game/audio/feelAudioFiles.ts`.

| Game file | Freesound sound | Author | Licence page |
| --- | --- | --- | --- |
| `voice-hype-1` | funny yay.wav | Reitanna | https://freesound.org/people/Reitanna/sounds/323703/ |
| `voice-hype-2` | Short Woohoo - High Pitched Male Cheer SFX - 01 | boynet | https://freesound.org/people/boynet/sounds/879568/ |
| `voice-wow-1` | wow/whoa | Alivvie | https://freesound.org/people/Alivvie/sounds/323438/ |
| `voice-wow-2` | ooh!.wav | Reitanna | https://freesound.org/people/Reitanna/sounds/323707/ |
| `voice-wince-1` | Cartoon - Uh-Oh! | Breviceps | https://freesound.org/people/Breviceps/sounds/445964/ |
| `voice-wince-2` | High Pitch Oops.wav | travississimo | https://freesound.org/people/travississimo/sounds/457341/ |

How the game uses them: the six cast characters share the six voice recordings and each plays them at its own pitch (`CAST_VOICE_RATE`, only the playback speed changes). They are human vocal sounds:
none is a recognisable person, a brand or a meme clip. No sound is made in code (`audio-qa` Y1).

## More voices for the side characters (developer 2026-12-21)

Twelve more recordings, all **Freesound CC0 uploads** (the site's own high-quality preview files). Each page was opened on 2026-12-21 and carries the public-domain-zero link and the author named below (the pages of the other candidates that were CC BY or CC BY-NC were left out). `scripts/fetch-audio-sources.py` fetches them, `scripts/make-feel-audio.py` trims, levels and encodes them. A cast mood now has 6 cheers, 5 wows and 7 oops; a character leans to its own recording and never plays the same one twice in a row (`AudioManager.playCastVoice`). Human vocal sounds only, no recognisable person, brand or meme clip. No sound is made in code (`audio-qa` Y1).

| Game file | Freesound sound | Author | Licence page |
| --- | --- | --- | --- |
| `voice-hype-3` | yay.mp3 | zut50 | https://freesound.org/people/zut50/sounds/162395/ |
| `voice-hype-4` | 3 Men Cheering | jbeetle | https://freesound.org/people/jbeetle/sounds/274510/ |
| `voice-hype-5` | little girl saying woo hoo | LadyImperatrix | https://freesound.org/people/LadyImperatrix/sounds/620397/ |
| `voice-hype-6` | US Military Soldier Shouting "Whoo!" | qubodup | https://freesound.org/people/qubodup/sounds/161340/ |
| `voice-wow-3` | WOW male voice | ahab2000 | https://freesound.org/people/ahab2000/sounds/398933/ |
| `voice-wow-4` | Surprised - Wowahh | Sadiquecat | https://freesound.org/people/Sadiquecat/sounds/801213/ |
| `voice-wow-5` | wow.mp3 | Feed_ | https://freesound.org/people/Feed_/sounds/558849/ |
| `voice-wince-3` | Oh-disappointed.wav | esperar | https://freesound.org/people/esperar/sounds/170765/ |
| `voice-wince-4` | E-oh.wav | davidou | https://freesound.org/people/davidou/sounds/88460/ |
| `voice-wince-5` | funny kids 10 uuhhh | phantastonia | https://freesound.org/people/phantastonia/sounds/457909/ |
| `voice-wince-6` | aww.wav | phmiller42 | https://freesound.org/people/phmiller42/sounds/124996/ |
| `voice-wince-7` | Displeasure - Urrr | Sadiquecat | https://freesound.org/people/Sadiquecat/sounds/801098/ |

## The Car Park's engines (developer 2026-12-27)

Three recordings, all **Freesound CC0 uploads** (the site's own high-quality preview files); each page was read on 2026-12-27 for its public-domain-zero link and author. Cut and levelled by `scripts/make-feel-audio.py`. The bump, the crane and a bus's deeper engine are recordings the game already had, played at another rate.

| Game file | Freesound sound | Author | Licence page |
| --- | --- | --- | --- |
| `car-go` | Car starting up and pulling away.wav | amthomas101 | https://freesound.org/people/amthomas101/sounds/175836/ |
| `scooter-go` | scooters pass by slow and medium speed.flac | kyles | https://freesound.org/people/kyles/sounds/450702/ |
| `siren-hello` | WaHi Siren Blast short.mp3 | chripei | https://freesound.org/people/chripei/sounds/393662/ |

## The festival's kitchen timer (developer 2026-12-29)

One recording, a **Freesound CC0 upload** (the site's own high-quality preview file); the page was read on 2026-12-29 for its public-domain-zero link and author. Cut by `scripts/make-feel-audio.py`.

| Game file | Freesound sound | Author | Licence page |
| --- | --- | --- | --- |
| `timer-beep`, `timer-fast` | microwave beep.wav (a kitchen microwave's timer) | photogtony | https://freesound.org/people/photogtony/sounds/242006/ |

## Stings and effects of the cut feel (developer 2026-12-22)

Fifteen files from **Freesound CC0 uploads** (the site's own high-quality preview files), each page read on 2026-12-22 for its public-domain-zero link and author; candidates that were CC BY, CC BY-NC or synthesised by code (Qvantor's packs, Assetsmith's generated swing) were left out, so every one is a real recording. `scripts/fetch-audio-sources.py` fetches them and `scripts/make-feel-audio.py` cuts, layers (the two wood knocks are one recording twice, the second a little higher; the two bell notes are two recordings in a row), levels and encodes them; the Fever loop is crossfaded at its seam. Played by `AudioManager` (`playWordSting`, `playPerfectTing`, `playGoldenJackpot`, `playSlash`, `playImpact`, `playPeek`, `startFeverLoop`, and the recorded rise under `playFeverStart`), all quiet, never over the knife's own sound. No sound is made in code (`audio-qa` Y1).

| Game file | Freesound sound | Author | Licence page |
| --- | --- | --- | --- |
| `word-1` | Wood block hit (twice, the second a little higher) | thomasjaunism | https://freesound.org/people/thomasjaunism/sounds/218460/ |
| `word-2` | Thin bell ding 1 and Thin bell ding 2 (two notes in a row) | Khrinx | https://freesound.org/people/Khrinx/sounds/333696/ and https://freesound.org/people/Khrinx/sounds/333695/ |
| `word-3` | Cymbal Swell 1.wav (the rise) | rubberduckie | https://freesound.org/people/rubberduckie/sounds/219834/ |
| `perfect-ting` | Glass Ting.wav | LuttoAudio | https://freesound.org/people/LuttoAudio/sounds/170237/ |
| `golden-jackpot` | Cha Ching.wav | deleted_user_96253 | https://freesound.org/people/deleted_user_96253/sounds/351304/ |
| `slash-1` | Sword or Bullet Swish/Swosh 12.flac | qubodup | https://freesound.org/people/qubodup/sounds/59999/ |
| `slash-2` | swosh swinging sword 37.flac | qubodup | https://freesound.org/people/qubodup/sounds/60024/ |
| `slash-3` | swing.mp3 | GaussTheWizard | https://freesound.org/people/GaussTheWizard/sounds/367182/ |
| `impact-1` | Wooden Thud (Mono) | Breviceps | https://freesound.org/people/Breviceps/sounds/449955/ |
| `impact-2` | wood_hit.wav (the first hit) | j1987 | https://freesound.org/people/j1987/sounds/79391/ |
| `impact-3` | Wood Knocking (one knock) | altfuture | https://freesound.org/people/altfuture/sounds/174635/ |
| `fever-start` | Orch 006 cymbal roll.wav (the rise) | Karma-Ron | https://freesound.org/people/Karma-Ron/sounds/151819/ |
| `fever-loop` | Seamless Shimmer Loop.wav (4.4 s, crossfaded again at the seam) | BaDoink | https://freesound.org/people/BaDoink/sounds/567938/ |
| `peek-in` | Cartoon Pop (Clean) | unfa | https://freesound.org/people/unfa/sounds/245645/ |
| `peek-out` | Woosh (one soft swish) | florianreichelt | https://freesound.org/people/florianreichelt/sounds/683096/ |

## The sizzle, the applause and the smoother cloth (developer 2026-12-07)

Two new recordings, both **Freesound CC0 uploads** (the site's own high-quality preview files). Each page was read on 2026-12-07: it carries the public-domain-zero link and the author named here.

| Game file | Freesound sound | Author | Licence page |
| --- | --- | --- | --- |
| `wash-sizzle` (loop) | Frying Bacon, Seamless Loop | HECKFRICKER | https://freesound.org/people/HECKFRICKER/sounds/753538/ |
| `applause` | Small applause | Breviceps | https://freesound.org/people/Breviceps/sounds/462362/ |

- The sizzle plays only while something is on a festival's grill, griddle, wok, tawa, pan or fryer (never an oven, a pot, a smoker or a drink machine); a pause or the round's end stops it.
- The applause plays once when an achievement card opens (`CelebrationCard`: a dare won, the city ranking, a title, a prestige tier).
- The cutting board's cloth (`wash-wipe`) is the same two CC0 cloth recordings, filtered steeper and evened out so it no longer sounds like sand paper.

**Site licences, read 2026-12-07** (use only per-file CC0 unless the developer decides otherwise):
- **Freesound:** each sound has its own licence (CC0, CC BY 4.0 or CC BY-NC 4.0). CC0 needs no credit; CC BY needs one; **CC BY-NC is not allowed** in this game (it earns money).
- **Pixabay:** its own Content License (free for commercial use, no credit), not CC0 for uploads since 2019, and it forbids distributing a file "on a Standalone basis" in the form it was downloaded. A game's mp3s are easy to extract, so **nothing is taken from Pixabay**.
- **OpenGameArt:** licences differ per asset (its FAQ page refused the automated read); take only an asset whose own page says CC0.
- Raw sound effects can be wrongly matched by YouTube's Content ID (Freesound's FAQ says so); a claim on a CC0 recording is disputed with the licence page above.
