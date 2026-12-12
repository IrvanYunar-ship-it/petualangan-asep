#!/usr/bin/env python3
"""Helper CLI untuk generate BG sound (ambience) dan SFX lewat ElevenLabs Sound Effects API.

Membaca ELEVENLABS_API_KEY dari file .env di root repo
(atau dari environment variable sistem jika sudah diset).

Contoh pemakaian:
  python tools/gen_elevenlabs_sfx.py --list-presets
  python tools/gen_elevenlabs_sfx.py --preset amb_desa_pagi
  python tools/gen_elevenlabs_sfx.py --prompt "Seamless loop of gentle tropical village wind and distant birds" --duration 15 --loop --output src/assets/audio/amb_desa.mp3
  python tools/gen_elevenlabs_sfx.py --prompt "Sharp metallic keris sword slash with air whoosh" --duration 0.8 --output src/assets/audio/sfx_tebasan.mp3
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any


REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ENV_PATH = REPO_ROOT / ".env"
ELEVENLABS_SFX_URL = "https://api.elevenlabs.io/v1/sound-generation"
DEFAULT_MODEL = "eleven_text_to_sound_v3"
DEFAULT_OUTPUT_FORMAT = "mp3_44100_128"

# Katalog preset opsional untuk aset audio Petualangan Asep.
# Bisa dijalankan langsung dengan: --preset <id>
PRESETS: dict[str, dict[str, Any]] = {
    "amb_desa_pagi": {
        "prompt": "Seamless looping ambience of a peaceful Indonesian tropical village morning, gentle breeze through bamboo leaves, distant birds chirping, calm natural atmosphere, no music",
        "duration": 20.0,
        "loop": True,
        "output": "src/assets/audio/amb_desa_pagi.mp3",
    },
    "amb_pasar_keraton": {
        "prompt": "Seamless looping ambience of a lively traditional Javanese town square market, soft distant crowd chatter, wooden carts, gentle wind, no music",
        "duration": 20.0,
        "loop": True,
        "output": "src/assets/audio/amb_pasar_keraton.mp3",
    },
    "amb_malam_tegang": {
        "prompt": "Seamless looping dark tense night ambience, cold wind howling softly, distant crickets, subtle ominous low atmospheric drone, no music",
        "duration": 20.0,
        "loop": True,
        "output": "src/assets/audio/amb_malam_tegang.mp3",
    },
    "sfx_tebasan_keris": {
        "prompt": "Fast sharp steel blade slash whoosh, crisp melee sword swing sound effect, clean single one-shot",
        "duration": 0.8,
        "loop": False,
        "output": "src/assets/audio/sfx_tebasan_keris.mp3",
    },
    "sfx_parry_logam": {
        "prompt": "Sharp metallic sword parry clang, resonant steel clash impact, crisp single one-shot",
        "duration": 1.0,
        "loop": False,
        "output": "src/assets/audio/sfx_parry_logam.mp3",
    },
    "sfx_hantaman_berat": {
        "prompt": "Heavy physical melee impact thud with punchy low end, dramatic martial arts hit sound effect, single one-shot",
        "duration": 1.0,
        "loop": False,
        "output": "src/assets/audio/sfx_hantaman_berat.mp3",
    },
}


def load_dotenv(env_path: Path) -> None:
    """Muat pasangan KEY=VALUE dari .env ke os.environ tanpa menimpa env yang sudah ada."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def list_presets() -> None:
    """Tampilkan daftar preset audio yang tersedia."""
    print(f"Ditemukan {len(PRESETS)} preset audio:")
    for preset_id, cfg in PRESETS.items():
        mode = "LOOP" if cfg["loop"] else "SFX"
        print(f"  - {preset_id} [{mode}, {cfg['duration']}s] -> {cfg['output']}")


def generate_sfx(
    api_key: str,
    prompt: str,
    output_path: Path,
    *,
    duration: float | None = None,
    loop: bool = False,
    prompt_influence: float = 0.3,
    model_id: str = DEFAULT_MODEL,
    output_format: str = DEFAULT_OUTPUT_FORMAT,
    timeout: int = 120,
) -> Path:
    """Panggil ElevenLabs Sound Effects API dan simpan audio ke output_path."""
    if duration is not None and not (0.1 <= duration <= 30.0):
        raise ValueError("--duration harus di antara 0.1 hingga 30.0 detik.")
    if not (0.0 <= prompt_influence <= 1.0):
        raise ValueError("--prompt-influence harus di antara 0.0 hingga 1.0.")

    query = urllib.parse.urlencode({"output_format": output_format})
    url = f"{ELEVENLABS_SFX_URL}?{query}"

    payload: dict[str, Any] = {
        "text": prompt,
        "model_id": model_id,
        "loop": loop,
        "prompt_influence": prompt_influence,
    }
    if duration is not None:
        payload["duration_seconds"] = duration

    headers = {
        "xi-api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
        "User-Agent": "PetualanganAsep-ElevenLabsSFX/1.0",
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")

    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            audio_bytes = resp.read()
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} dari {ELEVENLABS_SFX_URL}: {err_body}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Gagal terhubung ke {ELEVENLABS_SFX_URL}: {exc.reason}") from exc

    if not audio_bytes:
        raise RuntimeError("Response ElevenLabs kosong (0 bytes).")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_bytes(audio_bytes)
    return output_path


def _resolve_ffmpeg() -> str | None:
    """Cari binary ffmpeg: PATH dulu, lalu bundle imageio-ffmpeg bila tersedia."""
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def trim_and_normalize(
    input_path: Path,
    *,
    output_format: str = DEFAULT_OUTPUT_FORMAT,
    silence_threshold: str = "-50dB",
    target_lufs: float = -16.0,
    timeout: int = 120,
) -> bool:
    """Auto-trim keheningan awal/akhir + normalisasi volume memakai ffmpeg.

    Mengganti file input secara in-place (re-encode ke MP3). Mengembalikan
    True jika berhasil, False bila ffmpeg tidak tersedia atau proses gagal.
    """
    ffmpeg = _resolve_ffmpeg()
    if not ffmpeg or not input_path.is_file():
        return False

    bitrate = "64k" if "64" in output_format else "128k"
    af = (
        f"silenceremove=start_periods=1:start_duration=0:start_threshold={silence_threshold}"
        f":start_silence=0.03:stop_periods=-1:stop_threshold={silence_threshold}"
        f":stop_silence=0.03,loudnorm=I={target_lufs}:TP=-1.5:LRA=11"
    )

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_out = Path(tmp_dir) / input_path.name
        cmd = [
            ffmpeg,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(input_path),
            "-af",
            af,
            "-ar",
            "44100",
            "-c:a",
            "libmp3lame",
            "-b:a",
            bitrate,
            str(tmp_out),
        ]
        try:
            proc = subprocess.run(cmd, capture_output=True, timeout=timeout)
        except (OSError, subprocess.TimeoutExpired):
            return False
        if proc.returncode != 0 or not tmp_out.is_file() or tmp_out.stat().st_size == 0:
            return False
        shutil.copyfile(tmp_out, input_path)
    return True


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate BG sound (ambience) & SFX game via ElevenLabs API."
    )
    parser.add_argument(
        "--env-file",
        type=Path,
        default=DEFAULT_ENV_PATH,
        help="Path file .env (default: .env di root repo).",
    )
    parser.add_argument(
        "--list-presets",
        action="store_true",
        help="Tampilkan daftar preset audio bawaan lalu keluar.",
    )
    parser.add_argument(
        "--preset",
        choices=sorted(PRESETS.keys()),
        help="Gunakan konfigurasi preset bawaan (bisa di-override dengan argumen lain).",
    )
    parser.add_argument(
        "--prompt",
        help="Deskripsi suara dalam bahasa Inggris (wajib jika tidak memakai --preset).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        help="Path file output audio, mis. src/assets/audio/sfx_tebasan.mp3.",
    )
    parser.add_argument(
        "--duration",
        type=float,
        default=None,
        help="Durasi audio dalam detik (0.1 - 30.0). Kosongkan agar otomatis.",
    )
    parser.add_argument(
        "--loop",
        action="store_true",
        help="Aktifkan seamless loop (cocok untuk BG sound / ambience latar).",
    )
    parser.add_argument(
        "--prompt-influence",
        type=float,
        default=0.3,
        help="Seberapa ketat mengikuti prompt (0.0 - 1.0, default: 0.3).",
    )
    parser.add_argument(
        "--model",
        default=DEFAULT_MODEL,
        help=f"Model ID ElevenLabs SFX (default: {DEFAULT_MODEL}).",
    )
    parser.add_argument(
        "--output-format",
        default=DEFAULT_OUTPUT_FORMAT,
        help=f"Format output audio (default: {DEFAULT_OUTPUT_FORMAT}, mis. mp3_44100_64 untuk ukuran lebih kecil).",
    )
    parser.add_argument(
        "--no-trim",
        action="store_true",
        help="Lewati auto-trim keheningan awal/akhir & normalisasi volume (default: aktif via ffmpeg).",
    )
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    if args.list_presets:
        list_presets()
        return 0

    load_dotenv(args.env_file)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        print(
            "Error: ELEVENLABS_API_KEY tidak ditemukan di .env atau environment.",
            file=sys.stderr,
        )
        return 1

    preset_cfg = PRESETS.get(args.preset) if args.preset else None
    prompt = args.prompt or (preset_cfg["prompt"] if preset_cfg else None)
    output = args.output or (Path(preset_cfg["output"]) if preset_cfg else None)
    duration = args.duration if args.duration is not None else (preset_cfg["duration"] if preset_cfg else None)
    loop = args.loop or (bool(preset_cfg["loop"]) if preset_cfg else False)

    if not prompt:
        parser.error("--prompt atau --preset wajib diisi.")
    if not output:
        parser.error("--output atau --preset wajib diisi.")

    resolved_output = output if output.is_absolute() else (REPO_ROOT / output)
    print(f"Generating audio ({'LOOP' if loop else 'SFX'}, model={args.model}) -> {resolved_output} ...")
    saved = generate_sfx(
        api_key=api_key,
        prompt=prompt,
        output_path=resolved_output,
        duration=duration,
        loop=loop,
        prompt_influence=args.prompt_influence,
        model_id=args.model,
        output_format=args.output_format,
    )
    size_kb = saved.stat().st_size / 1024.0
    print(f"Selesai! Tersimpan di {saved} ({size_kb:.1f} KB)")

    auto_trim = not args.no_trim and not loop
    if auto_trim:
        if trim_and_normalize(saved, output_format=args.output_format):
            size_kb = saved.stat().st_size / 1024.0
            print(f"Auto-trim & normalisasi selesai -> {saved} ({size_kb:.1f} KB)")
        else:
            print(
                "Peringatan: auto-trim dilewati (ffmpeg tidak tersedia/gagal).",
                file=sys.stderr,
            )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
