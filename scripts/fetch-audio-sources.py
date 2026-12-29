"""
Downloads the RECORDED AUDIO the game ships (developer 2026-11-19, Playgama 3.3.2: sound must be recorded or made with audio tools and shipped as
compressed files, never synthesized in code). Every source is CC0 (public domain dedication): no attribution is required, and the lines are still kept
in docs/AUDIO-CREDITS.md. The raw files go to scripts/.audio-src/ (git-ignored); scripts/make-audio-assets.py turns them into public/audio/*.mp3.

    python scripts/fetch-audio-sources.py
"""

import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / ".audio-src"
OGA = "https://opengameart.org/sites/default/files/"
GH = "https://github.com/Calinou/{}/archive/refs/heads/master.zip"

# (folder, file name, url, what it is, licence page)
FILES = [
    ("music", "morning_sky.ogg", OGA + "morning_2d.2_0.ogg", "Morning Sky, Centurion_of_war", "https://opengameart.org/node/179462"),
    ("music", "etirwer.ogg", OGA + "Etirwer%20%28Looped%29_0.ogg", "Etirwer (looped), Kistol", "https://opengameart.org/content/etirwer"),
    ("music", "jrpg_piano.mp3", OGA + "JRPG%20Piano.mp3", "JRPG Piano, Joth", "https://opengameart.org/content/jrpg-piano"),
    ("music", "sunset_plains.wav", OGA + "sunset_plains.wav", "Sunset Plains, Yoiyami", "https://opengameart.org/node/182253"),
    ("foley", "cut_pumpkin_01.ogg", OGA + "cut_pumpkin_01.ogg", "cut & peel a pumpkin (cuts)", "https://opengameart.org/content/cut-peel-a-pumpkin"),
    ("foley", "cut_pumpkin_02.ogg", OGA + "cut_pumpkin_02.ogg", "cut & peel a pumpkin (cuts)", "https://opengameart.org/content/cut-peel-a-pumpkin"),
    ("foley", "cut_pumpkin_03.ogg", OGA + "cut_pumpkin_03.ogg", "cut & peel a pumpkin (cuts)", "https://opengameart.org/content/cut-peel-a-pumpkin"),
    *[
        ("foley", f"peel_pumpkin_0{i}.ogg", OGA + f"peel_pumpkin_0{i}.ogg", "cut & peel a pumpkin (peels)", "https://opengameart.org/content/cut-peel-a-pumpkin")
        for i in range(1, 6)
    ],
    ("foley", "bicycle-horn-1.wav", OGA + "bicycle-horn-1.wav", "Bicycle Horn", "https://opengameart.org/content/bicycle-horn"),
    # Knife-and-ingredient recordings (developer 2026-11-22: realistic cutting sounds, one family per kind of ingredient): Freesound CC0 uploads, the site's own
    # high-quality preview files (a download needs a login; the preview is the public file), each page read for its CC0 licence on 2026-11-22.
    ("cuts", "163275.mp3", "https://cdn.freesound.org/previews/163/163275_71257-hq.mp3", "Cutting Zucchini, qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/163275/"),
    ("cuts", "764468.mp3", "https://cdn.freesound.org/previews/764/764468_15688439-hq.mp3", "Cutting Cucumber, CarikaDarvall (Freesound, CC0)", "https://freesound.org/people/CarikaDarvall/sounds/764468/"),
    ("cuts", "755233.mp3", "https://cdn.freesound.org/previews/755/755233_15607324-hq.mp3", "cutting apple with knife, OutbreakProtocol (Freesound, CC0)", "https://freesound.org/people/OutbreakProtocol/sounds/755233/"),
    ("cuts", "755234.mp3", "https://cdn.freesound.org/previews/755/755234_15607324-hq.mp3", "cutting apple with knife (2), OutbreakProtocol (Freesound, CC0)", "https://freesound.org/people/OutbreakProtocol/sounds/755234/"),
    ("cuts", "87508.mp3", "https://cdn.freesound.org/previews/87/87508_71257-hq.mp3", "Cutting Tomato.flac, qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/87508/"),
    ("cuts", "812387.mp3", "https://cdn.freesound.org/previews/812/812387_3755886-hq.mp3", "cutting tomato, frodeims (Freesound, CC0)", "https://freesound.org/people/frodeims/sounds/812387/"),
    ("cuts", "760374.mp3", "https://cdn.freesound.org/previews/760/760374_11666191-hq.mp3", "Chopping Lettuce on a Cutting Board, Colonnades (Freesound, CC0)", "https://freesound.org/people/Colonnades/sounds/760374/"),
    ("cuts", "125521.mp3", "https://cdn.freesound.org/previews/125/125521_2273305-hq.mp3", "chopping-lettuce.wav, krissyeliot (Freesound, CC0)", "https://freesound.org/people/krissyeliot/sounds/125521/"),
    ("cuts", "718595.mp3", "https://cdn.freesound.org/previews/718/718595_11826169-hq.mp3", "Garlic Cut, Single, lexjharold (Freesound, CC0)", "https://freesound.org/people/lexjharold/sounds/718595/"),
    ("cuts", "766124.mp3", "https://cdn.freesound.org/previews/766/766124_16546121-hq.mp3", "FOODCook-Onion Chopping_CRB_OwSfx, Christiaan_Bot00+ (Freesound, CC0)", "https://freesound.org/people/Christiaan_Bot00+/sounds/766124/"),
    ("cuts", "826735.mp3", "https://cdn.freesound.org/previews/826/826735_14170171-hq.mp3", "FOODCook_onion chop two_MPA_FCS2, miguelperezang (Freesound, CC0)", "https://freesound.org/people/miguelperezang/sounds/826735/"),
    ("cuts", "87506.mp3", "https://cdn.freesound.org/previews/87/87506_71257-hq.mp3", "cuttingBread.flac, qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/87506/"),
    ("cuts", "487030.mp3", "https://cdn.freesound.org/previews/487/487030_4969501-hq.mp3", "Bread Knife Cutting Sourdough Bread, RobertWedderburn (Freesound, CC0)", "https://freesound.org/people/RobertWedderburn/sounds/487030/"),
    ("cuts", "752214.mp3", "https://cdn.freesound.org/previews/752/752214_71257-hq.mp3", "Cutting Ripe Watermelon, qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/752214/"),
    ("cuts", "703058.mp3", "https://cdn.freesound.org/previews/703/703058_9616576-hq.mp3", "Cutting Lemon Or Orange, IENBA (Freesound, CC0)", "https://freesound.org/people/IENBA/sounds/703058/"),
    ("cuts", "828969.mp3", "https://cdn.freesound.org/previews/828/828969_14003208-hq.mp3", "A real chef cuts mushrooms into thin slice, MisterJohnson69 (Freesound, CC0)", "https://freesound.org/people/MisterJohnson69/sounds/828969/"),
    ("cuts", "360795.mp3", "https://cdn.freesound.org/previews/360/360795_6606253-hq.mp3", "snijden_champignons_1.wav, dutchlady (Freesound, CC0)", "https://freesound.org/people/dutchlady/sounds/360795/"),
    ("cuts", "87507.mp3", "https://cdn.freesound.org/previews/87/87507_71257-hq.mp3", "cuttingMozarella.flac, qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/87507/"),
    ("cuts", "593682.mp3", "https://cdn.freesound.org/previews/593/593682_10763995-hq.mp3", "CUTTING MEAT WITH DULL KNIFE, levypeck (Freesound, CC0)", "https://freesound.org/people/levypeck/sounds/593682/"),
    ("cuts", "847873.mp3", "https://cdn.freesound.org/previews/847/847873_12637308-hq.mp3", "Kitchen Cutting Board 01, bernhoftbret (Freesound, CC0)", "https://freesound.org/people/bernhoftbret/sounds/847873/"),
    # Cut feel (developer 2026-12-06): the cast's voices and the three cut-sound packs. Freesound CC0 uploads, the site's own high-quality preview files; each page was read for its
    # CC0 licence (the page carries the public-domain-zero link) and its author on 2026-12-06. Made into public/audio by scripts/make-feel-audio.py.
    ("feel", "323703.mp3", "https://cdn.freesound.org/previews/323/323703_950925-hq.mp3", "funny yay.wav, Reitanna (Freesound, CC0)", "https://freesound.org/people/Reitanna/sounds/323703/"),
    ("feel", "879568.mp3", "https://cdn.freesound.org/previews/879/879568_15111623-hq.mp3", "Short Woohoo - High Pitched Male Cheer SFX - 01, boynet (Freesound, CC0)", "https://freesound.org/people/boynet/sounds/879568/"),
    ("feel", "323438.mp3", "https://cdn.freesound.org/previews/323/323438_4347097-hq.mp3", "wow/whoa, Alivvie (Freesound, CC0)", "https://freesound.org/people/Alivvie/sounds/323438/"),
    ("feel", "323707.mp3", "https://cdn.freesound.org/previews/323/323707_950925-hq.mp3", "ooh!.wav, Reitanna (Freesound, CC0)", "https://freesound.org/people/Reitanna/sounds/323707/"),
    ("feel", "445964.mp3", "https://cdn.freesound.org/previews/445/445964_9159316-hq.mp3", "Cartoon - Uh-Oh!, Breviceps (Freesound, CC0)", "https://freesound.org/people/Breviceps/sounds/445964/"),
    ("feel", "457341.mp3", "https://cdn.freesound.org/previews/457/457341_9549305-hq.mp3", "High Pitch Oops.wav, travississimo (Freesound, CC0)", "https://freesound.org/people/travississimo/sounds/457341/"),
    # developer 2026-12-21: twelve more voices for the cast (CC0 checked on each sound's page on 2026-12-21, the public-domain-zero link and the author).
    ("feel", "162395.mp3", "https://cdn.freesound.org/previews/162/162395_2645723-hq.mp3", "yay.mp3, zut50 (Freesound, CC0)", "https://freesound.org/people/zut50/sounds/162395/"),
    ("feel", "274510.mp3", "https://cdn.freesound.org/previews/274/274510_3029356-hq.mp3", "3 Men Cheering, jbeetle (Freesound, CC0)", "https://freesound.org/people/jbeetle/sounds/274510/"),
    ("feel", "620397.mp3", "https://cdn.freesound.org/previews/620/620397_10089976-hq.mp3", "little girl saying woo hoo, LadyImperatrix (Freesound, CC0)", "https://freesound.org/people/LadyImperatrix/sounds/620397/"),
    ("feel", "161340.mp3", "https://cdn.freesound.org/previews/161/161340_71257-hq.mp3", "US Military Soldier Shouting \"Whoo!\", qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/161340/"),
    ("feel", "398933.mp3", "https://cdn.freesound.org/previews/398/398933_909016-hq.mp3", "WOW male voice, ahab2000 (Freesound, CC0)", "https://freesound.org/people/ahab2000/sounds/398933/"),
    ("feel", "801213.mp3", "https://cdn.freesound.org/previews/801/801213_5287430-hq.mp3", "Surprised - Wowahh, Sadiquecat (Freesound, CC0)", "https://freesound.org/people/Sadiquecat/sounds/801213/"),
    ("feel", "558849.mp3", "https://cdn.freesound.org/previews/558/558849_10119156-hq.mp3", "wow.mp3, Feed_ (Freesound, CC0)", "https://freesound.org/people/Feed_/sounds/558849/"),
    ("feel", "170765.mp3", "https://cdn.freesound.org/previews/170/170765_377731-hq.mp3", "Oh-disappointed.wav, esperar (Freesound, CC0)", "https://freesound.org/people/esperar/sounds/170765/"),
    ("feel", "88460.mp3", "https://cdn.freesound.org/previews/88/88460_1254234-hq.mp3", "E-oh.wav, davidou (Freesound, CC0)", "https://freesound.org/people/davidou/sounds/88460/"),
    ("feel", "457909.mp3", "https://cdn.freesound.org/previews/457/457909_5137631-hq.mp3", "funny kids 10 uuhhh, phantastonia (Freesound, CC0)", "https://freesound.org/people/phantastonia/sounds/457909/"),
    ("feel", "124996.mp3", "https://cdn.freesound.org/previews/124/124996_687791-hq.mp3", "aww.wav, phmiller42 (Freesound, CC0)", "https://freesound.org/people/phmiller42/sounds/124996/"),
    ("feel", "801098.mp3", "https://cdn.freesound.org/previews/801/801098_5287430-hq.mp3", "Displeasure - Urrr, Sadiquecat (Freesound, CC0)", "https://freesound.org/people/Sadiquecat/sounds/801098/"),
    # developer 2026-12-22: the cut feel's stings and effects (word stings, perfect, golden, slash, impact, Fever, the character's peek). Freesound CC0 (each page read for its public-domain-zero link and author on 2026-12-22).
    ("feel", "218460.mp3", "https://cdn.freesound.org/previews/218/218460_3344538-hq.mp3", "Wood block hit, thomasjaunism (Freesound, CC0)", "https://freesound.org/people/thomasjaunism/sounds/218460/"),
    ("feel", "333696.mp3", "https://cdn.freesound.org/previews/333/333696_1187042-hq.mp3", "Thin bell ding 1, Khrinx (Freesound, CC0)", "https://freesound.org/people/Khrinx/sounds/333696/"),
    ("feel", "333695.mp3", "https://cdn.freesound.org/previews/333/333695_1187042-hq.mp3", "Thin bell ding 2, Khrinx (Freesound, CC0)", "https://freesound.org/people/Khrinx/sounds/333695/"),
    ("feel", "219834.mp3", "https://cdn.freesound.org/previews/219/219834_1610257-hq.mp3", "Cymbal Swell 1.wav, rubberduckie (Freesound, CC0)", "https://freesound.org/people/rubberduckie/sounds/219834/"),
    ("feel", "170237.mp3", "https://cdn.freesound.org/previews/170/170237_3147897-hq.mp3", "Glass Ting.wav, LuttoAudio (Freesound, CC0)", "https://freesound.org/people/LuttoAudio/sounds/170237/"),
    ("feel", "351304.mp3", "https://cdn.freesound.org/previews/351/351304_96253-hq.mp3", "Cha Ching.wav, deleted_user_96253 (Freesound, CC0)", "https://freesound.org/people/deleted_user_96253/sounds/351304/"),
    ("feel", "59999.mp3", "https://cdn.freesound.org/previews/59/59999_71257-hq.mp3", "Sword or Bullet Swish/Swosh 12.flac, qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/59999/"),
    ("feel", "60024.mp3", "https://cdn.freesound.org/previews/60/60024_71257-hq.mp3", "swosh swinging sword 37.flac, qubodup (Freesound, CC0)", "https://freesound.org/people/qubodup/sounds/60024/"),
    ("feel", "367182.mp3", "https://cdn.freesound.org/previews/367/367182_5065048-hq.mp3", "swing.mp3, GaussTheWizard (Freesound, CC0)", "https://freesound.org/people/GaussTheWizard/sounds/367182/"),
    ("feel", "449955.mp3", "https://cdn.freesound.org/previews/449/449955_9159316-hq.mp3", "Wooden Thud (Mono), Breviceps (Freesound, CC0)", "https://freesound.org/people/Breviceps/sounds/449955/"),
    ("feel", "79391.mp3", "https://cdn.freesound.org/previews/79/79391_367313-hq.mp3", "wood_hit.wav, j1987 (Freesound, CC0)", "https://freesound.org/people/j1987/sounds/79391/"),
    ("feel", "174635.mp3", "https://cdn.freesound.org/previews/174/174635_3015949-hq.mp3", "Wood Knocking, altfuture (Freesound, CC0)", "https://freesound.org/people/altfuture/sounds/174635/"),
    ("feel", "151819.mp3", "https://cdn.freesound.org/previews/151/151819_16058-hq.mp3", "Orch 006 cymbal roll.wav, Karma-Ron (Freesound, CC0)", "https://freesound.org/people/Karma-Ron/sounds/151819/"),
    ("feel", "567938.mp3", "https://cdn.freesound.org/previews/567/567938_2019171-hq.mp3", "Seamless Shimmer Loop.wav, BaDoink (Freesound, CC0)", "https://freesound.org/people/BaDoink/sounds/567938/"),
    ("feel", "245645.mp3", "https://cdn.freesound.org/previews/245/245645_1038806-hq.mp3", "Cartoon Pop (Clean), unfa (Freesound, CC0)", "https://freesound.org/people/unfa/sounds/245645/"),
    ("feel", "683096.mp3", "https://cdn.freesound.org/previews/683/683096_6253486-hq.mp3", "Woosh, florianreichelt (Freesound, CC0)", "https://freesound.org/people/florianreichelt/sounds/683096/"),
    ("feel", "242006.mp3", "https://cdn.freesound.org/previews/242/242006_4363393-hq.mp3", "microwave beep.wav, photogtony (Freesound, CC0)", "https://freesound.org/people/photogtony/sounds/242006/"),
    # developer 2026-12-27: the Car Park's engine, scooter and siren. Freesound CC0 (each page read for its public-domain-zero link and author on 2026-12-27).
    ("feel", "175836.mp3", "https://cdn.freesound.org/previews/175/175836_2507638-hq.mp3", "Car starting up and pulling away.wav, amthomas101 (Freesound, CC0)", "https://freesound.org/people/amthomas101/sounds/175836/"),
    ("feel", "450702.mp3", "https://cdn.freesound.org/previews/450/450702_612689-hq.mp3", "scooters pass by slow and medium speed.flac, kyles (Freesound, CC0)", "https://freesound.org/people/kyles/sounds/450702/"),
    ("feel", "393662.mp3", "https://cdn.freesound.org/previews/393/393662_1617412-hq.mp3", "WaHi Siren Blast short.mp3, chripei (Freesound, CC0)", "https://freesound.org/people/chripei/sounds/393662/"),
    # developer 2026-12-07: the festival's sizzle and the applause of the achievement cards. Freesound CC0 (each page read for its public-domain-zero link and author on 2026-12-07).
    ("fx", "753538.mp3", "https://cdn.freesound.org/previews/753/753538_12863902-hq.mp3", "Frying Bacon, Seamless Loop, HECKFRICKER (Freesound, CC0)", "https://freesound.org/people/HECKFRICKER/sounds/753538/"),
    ("fx", "462362.mp3", "https://cdn.freesound.org/previews/462/462362_9159316-hq.mp3", "Small applause, Breviceps (Freesound, CC0)", "https://freesound.org/people/Breviceps/sounds/462362/"),
    # (Creative Commons 0 link) and its author on 2026-12-16.
]
ZIPS = [
    ("rpg", "rpg_sound_pack.zip", OGA + "rpg_sound_pack.zip", "RPG Sound Pack, artisticdude", "https://opengameart.org/content/rpg-sound-pack"),
    ("water", "ezwa-water_splash.7z", OGA + "ezwa-water_splash.7z", "6 Short water splashes, ezwa", "https://opengameart.org/content/6-short-water-splashes"),
    ("kif", "kenney-interface-sounds.zip", GH.format("kenney-interface-sounds"), "Interface Sounds 1.0, Kenney", "https://kenney.nl/assets/interface-sounds"),
]


def get(url: str, dest: Path):
    if dest.exists() and dest.stat().st_size > 0:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    print("fetch", url)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=300) as r, open(dest, "wb") as f:
        f.write(r.read())


for folder, name, url, _what, _page in FILES:
    get(url, SRC / folder / name)
for folder, name, url, _what, _page in ZIPS:
    dest = SRC / name
    get(url, dest)
    out = SRC / folder
    if not out.exists() or not any(out.iterdir()):
        out.mkdir(parents=True, exist_ok=True)
        if name.endswith(".7z"):
            import py7zr  # pip install py7zr

            py7zr.SevenZipFile(dest).extractall(out)
        else:
            zipfile.ZipFile(dest).extractall(out)
print("sources ready in", SRC)
