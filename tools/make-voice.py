"""Makes the seven station voice clips in audio/ with Kokoro (Apache 2.0).

Each clip is one voice saying "Next stop, <city>." The website plays them in
voyage mode (see js/voice.js). Not part of the website: run it only to make
the clips again, for example with another voice.

Needs Python 3.12, ffmpeg on the PATH, and Kokoro in its own environment:
    py -3.12 -m venv .venv
    .venv\\Scripts\\python -m pip install --index-url https://download.pytorch.org/whl/cpu torch
    .venv\\Scripts\\python -m pip install kokoro soundfile
Then, from the repo root:
    path\\to\\.venv\\Scripts\\python tools\\make-voice.py [voice]     (default: af_heart)
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

RATE = 24000      # Kokoro's own rate
PEAK = 0.45       # loudest point, as the earlier clips (0.35 to 0.55); js/voice.js sets the level on top
LEAD = 0.05       # seconds of silence before the voice, so it starts at once
TAIL = 0.15       # and after it

# Must match VOICE_SCENES in js/voice.js: file name -> the words said.
CITIES = {
    "sydney": "Sydney", "tokyo": "Tokyo", "hongkong": "Hong Kong", "dubai": "Dubai",
    "paris": "Paris", "london": "London", "newyork": "New York",
}


def main():
    voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
    out = Path(__file__).resolve().parent.parent / "audio"
    pipe = KPipeline(lang_code=voice[0], repo_id="hexgrad/Kokoro-82M")
    with tempfile.TemporaryDirectory() as tmp:
        for scene, city in CITIES.items():
            speech = np.concatenate([np.asarray(a) for _, _, a in pipe(f"Next stop, {city}.", voice=voice)])
            # Kokoro leaves a little silence at each end: cut it, then add our own.
            loud = np.flatnonzero(np.abs(speech) > 0.01)
            speech = speech[max(0, loud[0] - int(0.02 * RATE)):loud[-1] + int(0.05 * RATE)]
            audio = np.concatenate([np.zeros(int(LEAD * RATE)), speech, np.zeros(int(TAIL * RATE))])
            audio *= PEAK / float(np.abs(audio).max())
            wav = Path(tmp) / f"{scene}.wav"
            sf.write(wav, audio.astype(np.float32), RATE)
            mp3 = out / f"next-stop-{scene}.mp3"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "64k", str(mp3)], check=True)
            print(f"{mp3.name}: {len(audio) / RATE:.2f} s, {mp3.stat().st_size} bytes")


if __name__ == "__main__":
    main()
