"""Record Sage's spoken prompts with Kokoro, an open-source neural voice.

Reads every prompt from mindful.js and writes voice/<hash>.mp3 for each one. The hash is the same
FNV-1a hash mindful.js uses to find a clip, so a prompt whose wording changes needs re-recording
(until then the app falls back to the phone's own voice for that line).

One-time setup (no GPU needed):
  python3 -m venv .venv && . .venv/bin/activate
  pip install kokoro-onnx soundfile
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
Needs ffmpeg on the PATH for the mp3 encoding.

Run from the repo root:
  python scripts/voice.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin
"""
import argparse
import pathlib
import re
import subprocess
import tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parent.parent


def voice_id(text: str) -> str:
    h = 0x811C9DC5
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def prompts() -> list[str]:
    src = (ROOT / "mindful.js").read_text(encoding="utf-8")
    lines = re.findall(r"\[\d+, '[^']*', '([^']+)'\]", src)
    lines += re.findall(r"done: '([^']+)'", src)
    return list(dict.fromkeys(lines))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="kokoro-v1.0.onnx")
    ap.add_argument("--voices", default="voices-v1.0.bin")
    ap.add_argument("--voice", default="af_heart", help="Kokoro voice, e.g. af_heart, af_bella, bf_emma")
    ap.add_argument("--speed", type=float, default=0.88)
    ap.add_argument("--force", action="store_true", help="re-record clips that already exist")
    args = ap.parse_args()

    out = ROOT / "voice"
    out.mkdir(exist_ok=True)
    tts = Kokoro(args.model, args.voices)
    wanted = set()
    for text in prompts():
        name = voice_id(text) + ".mp3"
        wanted.add(name)
        dest = out / name
        if dest.exists() and not args.force:
            continue
        samples, rate = tts.create(text, voice=args.voice, speed=args.speed, lang="en-us")
        with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
            sf.write(wav.name, samples, rate)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav.name, "-af", "adelay=150,apad=pad_dur=0.2",
                            "-ac", "1", "-ar", "24000", "-b:a", "48k", str(dest)], check=True)
        print(f"{name}  {text}")
    for old in out.glob("*.mp3"):
        if old.name not in wanted:
            old.unlink()
            print(f"removed unused {old.name}")
    print(f"{len(wanted)} clips in {out.relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
