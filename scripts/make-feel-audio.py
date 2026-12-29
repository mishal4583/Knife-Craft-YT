"""
Builds the cut-feel sounds (developer 2026-12-06, plan docs/planning/CUTTING-FEEL-BRAINROT-PLAN-2026-12-06.md) from RECORDED, CC0 sources: the cast's voices
(voice-<mood>-<n>). Nothing is made in code. The sources are Freesound CC0 uploads fetched by
scripts/fetch-audio-sources.py into scripts/.audio-src/feel/ (credits and licence pages: docs/AUDIO-CREDITS.md).

    python scripts/fetch-audio-sources.py
    python scripts/make-feel-audio.py        (needs ffmpeg on the PATH)

Each recording is cut out of its file, its silence trimmed, its first and last milliseconds rounded (no click), levelled to a peak and encoded as mono mp3.
Writes public/audio/<name>.mp3 and src/game/audio/feelAudioFiles.ts (the same shape as audioFiles.ts; AudioManager merges the lists).
"""

import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / ".audio-src" / "feel"
OUT = ROOT / "public" / "audio"
TS = ROOT / "src" / "game" / "audio" / "feelAudioFiles.ts"
SR = 44100

# name: (Freesound id, longest length in seconds, peak level)
SOUNDS = {
    "voice-hype-1": (323703, 1.0, 0.8),
    "voice-hype-2": (879568, 1.0, 0.8),
    "voice-wow-1": (323438, 1.1, 0.8),
    "voice-wow-2": (323707, 1.0, 0.8),
    "voice-wince-1": (445964, 1.2, 0.8),
    "voice-wince-2": (457341, 1.0, 0.8),
    # developer 2026-12-21 ("instead of repeating only the yay sound add more sounds to the side characters"): twelve more recordings (Freesound CC0, docs/AUDIO-CREDITS.md),
    # so a mood has 6 / 5 / 7 voices and a character does not always say the same thing.
    "voice-hype-3": (162395, 1.1, 0.8),
    "voice-hype-4": (274510, 1.1, 0.8),
    "voice-hype-5": (620397, 1.0, 0.95),
    "voice-hype-6": (161340, 0.8, 0.8),
    "voice-wow-3": (398933, 1.2, 0.8),
    "voice-wow-4": (801213, 0.9, 0.8),
    "voice-wow-5": (558849, 0.5, 0.8),
    "voice-wince-3": (170765, 0.8, 0.8),
    "voice-wince-4": (88460, 0.8, 0.8),
    "voice-wince-5": (457909, 1.1, 0.6),
    "voice-wince-6": (124996, 1.1, 0.8),
    "voice-wince-7": (801098, 0.8, 0.8),
}


# name: (layers, peak, fade-out ms, fade-in ms, kbps); a layer is (Freesound id, start s, length s, playback rate, placed at s, gain).
# developer 2026-12-22 ("fetch and wire them yourself": the word stings, perfect, golden, slash, impact, Fever and peek sounds of docs/planning/CUT-FEEL-V2-CODEX-PROMPTS-2026-12-15.md section 5):
# real recordings, cut and layered offline (never made in code). A pair of knocks is the same recording twice, the second a little higher.
EXTRA = {
    "word-1": ([(218460, 0.0, 0.25, 1.0, 0.0, 1.0), (218460, 0.0, 0.25, 1.18, 0.17, 0.85)], 0.8, 60, 2, 96),
    "word-2": ([(333696, 0.0, 0.5, 1.0, 0.0, 1.0), (333695, 0.0, 0.7, 1.0, 0.16, 1.0)], 0.8, 200, 2, 96),
    "word-3": ([(219834, 5.1, 0.9, 1.0, 0.0, 1.0)], 0.8, 220, 40, 96),
    "perfect-ting": ([(170237, 0.0, 1.0, 1.0, 0.0, 1.0)], 0.8, 220, 2, 96),
    "golden-jackpot": ([(351304, 0.0, 1.3, 1.0, 0.0, 1.0)], 0.8, 260, 2, 96),
    "slash-1": ([(59999, 0.0, 0.3, 1.0, 0.0, 1.0)], 0.95, 60, 2, 96),
    "slash-2": ([(60024, 0.0, 0.3, 1.0, 0.0, 1.0)], 0.5, 90, 2, 96),
    "slash-3": ([(367182, 0.12, 0.3, 1.0, 0.0, 1.0)], 0.62, 80, 2, 96),
    "impact-1": ([(449955, 0.0, 0.3, 1.0, 0.0, 1.0)], 0.45, 80, 2, 96),
    "impact-2": ([(79391, 0.05, 0.3, 1.0, 0.0, 1.0)], 0.6, 80, 2, 96),
    "impact-3": ([(174635, 1.72, 0.3, 1.0, 0.0, 1.0)], 0.95, 80, 2, 96),
    "fever-start": ([(151819, 0.8, 1.2, 1.0, 0.0, 1.0)], 0.8, 260, 40, 96),
    "peek-in": ([(245645, 0.0, 0.2, 1.0, 0.0, 1.0)], 0.8, 30, 1, 96),
    # developer 2026-12-27, the Car Park: an engine pulling away, a scooter going by, two chirps of a siren
    "car-go": ([(175836, 6.2, 1.3, 1.0, 0.0, 1.0)], 0.8, 700, 60, 64),
    "scooter-go": ([(450702, 23.9, 1.1, 1.0, 0.0, 1.0)], 0.8, 500, 80, 64),
    "siren-hello": ([(393662, 0.0, 1.1, 1.0, 0.0, 1.0)], 0.7, 300, 10, 64),
    # developer 2026-12-29 (bug list 2, 4: "add alert sound when the fries or patty is about to burn"): a microwave's timer, two beeps, and three quicker and higher ones
    "timer-beep": ([(242006, 0.45, 0.13, 1.0, 0.0, 1.0), (242006, 0.45, 0.13, 1.0, 0.2, 1.0)], 0.6, 20, 4, 96),
    "timer-fast": ([(242006, 0.45, 0.09, 1.18, k * 0.12, 1.0) for k in range(4)], 0.6, 20, 4, 96),
    "peek-out": ([(683096, 0.3, 0.3, 1.0, 0.0, 1.0)], 0.8, 160, 60, 96),
}
# (the slash and impact peaks differ on purpose: the three recordings sat about 6-7 dB apart in loudness, so each is levelled to the same loudness, not the same peak)
# the Fever loop: a seamless shimmer, cut from a recording that already loops and crossfaded again at the seam (a loop is never trimmed or faded)
LOOPS = {"fever-loop": (567938, 0.6, 4.4, 0.45, 0.6)}  # id, start s, length s, crossfade s, peak


def read(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def env(x: np.ndarray, ms: float = 4.0) -> np.ndarray:
    w = max(1, int(SR * ms / 1000))
    return np.sqrt(np.convolve(x**2, np.ones(w) / w, "same"))


def trim(x: np.ndarray, lead_db: float = -40.0, tail_db: float = -45.0, pre_ms: float = 3.0) -> np.ndarray:
    e = env(x)
    pk = e.max()
    a = np.where(e > pk * 10 ** (lead_db / 20))[0]
    b = np.where(e > pk * 10 ** (tail_db / 20))[0]
    return x[max(0, a[0] - int(SR * pre_ms / 1000)) : b[-1] + 1]


def resample(x: np.ndarray, rate: float) -> np.ndarray:
    if rate == 1.0:
        return x
    idx = np.arange(0, len(x) - 1, rate)
    return np.interp(idx, np.arange(len(x)), x).astype(np.float32)


def encode(name: str, x: np.ndarray, kbps: int) -> None:
    subprocess.run(
        ["ffmpeg", "-v", "quiet", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", f"{kbps}k", str(OUT / f"{name}.mp3")],
        input=np.clip(x, -1, 1).astype(np.float32).tobytes(),
        check=True,
    )


def extra(name: str, spec) -> tuple[np.ndarray, bool]:
    layers, peak, out_ms, in_ms, kbps = spec
    total = max(at + length / rate for (_s, _st, length, rate, at, _g) in layers)
    mix = np.zeros(int(SR * (total + 0.05)), dtype=np.float32)
    for sid, start, length, rate, at, gain in layers:
        src = read(SRC / f"{sid}.mp3")
        seg = resample(src[int(SR * start) : int(SR * (start + length))], rate) * gain
        o = int(SR * at)
        mix[o : o + len(seg)] += seg
    x = trim(mix)
    n_in, n_out = min(int(SR * in_ms / 1000), len(x) // 2), min(int(SR * out_ms / 1000), len(x) // 2)
    x[:n_in] *= np.linspace(0, 1, n_in)
    x[-n_out:] *= np.linspace(1, 0, n_out)
    return x * (peak / max(1e-6, float(np.abs(x).max()))), False


def seamless(sid: int, start: float, length: float, xfade: float, peak: float) -> np.ndarray:
    src = read(SRC / f"{sid}.mp3")
    a, n, f = int(SR * start), int(SR * length), int(SR * xfade)
    seg = src[a : a + n].copy()
    pre = src[a - f : a]  # the material that came right before the start
    t = np.linspace(0, 1, f)
    seg[-f:] = seg[-f:] * np.cos(t * np.pi / 2) + pre * np.sin(t * np.pi / 2)  # equal power: the end melts into what led into the start
    return seg * (peak / max(1e-6, float(np.abs(seg).max())))


def main() -> None:
    rows = []
    for name, (sid, longest, peak) in SOUNDS.items():
        x = trim(read(SRC / f"{sid}.mp3"))
        x = x[: int(SR * longest)]
        n_in, n_out = int(SR * 0.002), min(int(SR * 0.06), len(x) // 2)
        x[:n_in] *= np.linspace(0, 1, n_in)
        x[-n_out:] *= np.linspace(1, 0, n_out)
        x = x * (peak / max(1e-6, float(np.abs(x).max())))
        subprocess.run(
            ["ffmpeg", "-v", "quiet", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "96k", str(OUT / f"{name}.mp3")],
            input=np.clip(x, -1, 1).astype(np.float32).tobytes(),
            check=True,
        )
        rows.append((name, round(len(x) / SR, 2)))
        print(name, rows[-1][1], "s")
    loops = set()
    for name, spec in EXTRA.items():
        x, _ = extra(name, spec)
        encode(name, x, spec[4])
        rows.append((name, round(len(x) / SR, 2)))
        print(name, rows[-1][1], "s")
    for name, (sid, start, length, xfade, peak) in LOOPS.items():
        x = seamless(sid, start, length, xfade, peak)
        encode(name, x, 48)
        loops.add(name)
        rows.append((name, round(len(x) / SR, 2)))
        print(name, rows[-1][1], "s (loop)")
    lines = [
        "/**",
        " * The cut feel's recorded sounds: the cast's voices (generated by scripts/make-feel-audio.py from CC0 recordings; credits: docs/AUDIO-CREDITS.md).",
        " * Do not edit by hand. The same shape as audioFiles.ts; AudioManager merges the lists.",
        " */",
        "export const FEEL_AUDIO_FILES = {",
    ]
    for name, seconds in rows:
        loop = ", loop: true" if name in loops else ""
        lines.append(f'  "{name}": {{ file: "audio/{name}.mp3", seconds: {seconds}{loop} }},')
    lines.append("} as const;")
    TS.write_text("\n".join(lines) + "\n", encoding="utf8", newline="\n")
    print("wrote", TS.name, len(rows), "files")


main()
