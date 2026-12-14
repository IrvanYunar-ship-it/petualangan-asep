#!/usr/bin/env python3
"""Helper CLI untuk generate CG / gambar game lewat Pollinations.ai.

Membaca opsi dari file .env di root repo (atau environment variable sistem).
Default memakai backend *classic* gratis (tanpa key). Bila tersedia
POLLINATIONS_API_KEY dan memakai --backend enter, arahkan ke gen.pollinations.ai
(resolusi tinggi, tanpa logo).

Contoh pemakaian:
  python tools/generate_cg.py --list-presets
  python tools/generate_cg.py --prompt "16:9 anime visual novel CG, Nusantara keraton hall, dramatic torchlight, no text" --output src/assets/cg/cg_preview.png
  python tools/generate_cg.py --prompt-file .tmp/prompt.txt --seed 42
"""

from __future__ import annotations

import argparse
import json
import os
import random
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any


REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ENV_PATH = REPO_ROOT / ".env"
CLASSIC_URL = "https://image.pollinations.ai/prompt"
ENTER_URL = "https://gen.pollinations.ai/image"
DEFAULT_MODEL = "flux"
DEFAULT_WIDTH = 1280
DEFAULT_HEIGHT = 720
DEFAULT_TIMEOUT = 120
DEFAULT_RETRIES = 3
NO_TEXT_SUFFIX = "no text, no watermark, no logo, no UI"

# Katalog preset opsional untuk CG Petualangan Asep.
# Bisa dijalankan langsung dengan: --preset <id>
PRESETS: dict[str, dict[str, Any]] = {
    "cg_ending_d_standoff": {
        "prompt": (
            "16:9 HD anime visual novel CG illustration, clean lineart, dramatic "
            "semi-painterly cel-shading, Nusantara Majapahit-Javanese royal timber "
            "hall (dark carved teakwood pillars with gold reliefs, glowing fire "
            "braziers/torches, wooden royal throne dais, red-gold banners, white "
            "jasmine garlands, rose petals on red-gold carpet). Brama standing over "
            "Asep with raised golok, tense standoff. No European stone pillars, "
            "NO crystal chandeliers, NO Western dining tables or modern suits."
        ),
        "output": "src/assets/cg/cg_ending_d_standoff.png",
    },
    "cg_ending_c_arrest": {
        "prompt": (
            "16:9 anime visual novel CG, HD, bold ink lineart and cel-shaded "
            "coloring, carved dark teak Balairung Keraton Nusantara, dim flickering "
            "torchlight, red-gold throne in background. Commander Brama forced down "
            "on both knees, wrists locked by heavy iron shackles, furious despair; "
            "guards pinning him with steel spears; disarmed gold-hilted royal sword "
            "on polished stone floor; unfurled forged parchment accusation with red "
            "wax seal; Princess Surni near throne. No text, no watermark, no UI."
        ),
        "output": "src/assets/cg/cg_ending_c_arrest.png",
    },
    "cg_ending_c_embrace": {
        "prompt": (
            "16:9 anime visual novel CG, HD, romantic shot on stone balcony, carved "
            "wooden pillars, frangipani (kamboja) flowers, golden sunrise over "
            "valley. Princess Surni leaning against Asep's chest, happy tearful "
            "smile; Asep gently wrapping arms around her with warm smile. Floating "
            "frangipani petals, warm golden rim light. No text, no watermark, no UI."
        ),
        "output": "src/assets/cg/cg_ending_c_embrace.png",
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
    """Tampilkan daftar preset CG yang tersedia."""
    print(f"Ditemukan {len(PRESETS)} preset CG:")
    for preset_id, cfg in PRESETS.items():
        print(f"  - {preset_id} -> {cfg['output']}")


def build_url(
    prompt: str,
    *,
    backend: str,
    width: int,
    height: int,
    seed: int,
    model: str,
    api_key: str = "",
) -> str:
    """Bangun URL request Pollinations untuk backend yang dipilih."""
    encoded = urllib.parse.quote(prompt.strip(), safe="")

    if backend == "enter":
        query: dict[str, str] = {"model": model}
        url = f"{ENTER_URL}/{encoded}?{urllib.parse.urlencode(query)}"
        return url

    query = {
        "width": str(width),
        "height": str(height),
        "seed": str(seed),
        "safe": "false",
    }
    return f"{CLASSIC_URL}/{encoded}?{urllib.parse.urlencode(query)}"


def request_image(url: str, *, api_key: str = "", timeout: int) -> bytes:
    """Ambil bytes gambar dari Pollinations dengan retry sederhana."""
    headers = {"User-Agent": "PetualanganAsep-PollinationsCG/1.0"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    req = urllib.request.Request(url, headers=headers, method="GET")
    last_error: Exception | None = None

    for attempt in range(1, DEFAULT_RETRIES + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")
            last_error = RuntimeError(f"HTTP {exc.code}: {err_body}")
            if exc.code in (402, 429) and attempt < DEFAULT_RETRIES:
                retry_after = exc.headers.get("Retry-After")
                wait = int(retry_after) if retry_after and retry_after.isdigit() else 45
                print(f"  Retry {attempt}/{DEFAULT_RETRIES} setelah {wait}s ...")
                time.sleep(wait)
            elif attempt < DEFAULT_RETRIES:
                time.sleep(5)
            else:
                raise last_error
        except urllib.error.URLError as exc:
            last_error = RuntimeError(f"Gagal terhubung: {exc.reason}")
            if attempt < DEFAULT_RETRIES:
                time.sleep(5)
            else:
                raise last_error

    raise RuntimeError(str(last_error))


def maybe_resize(path: Path, width: int, height: int) -> bool:
    """Resize gambar ke resolusi target bila berbeda (butuh Pillow)."""
    try:
        from PIL import Image
    except ImportError:
        print("Peringatan: Pillow tidak tersedia, resize dilewati.", file=sys.stderr)
        return False

    with Image.open(path) as img:
        if img.size == (width, height):
            return False
        resized = img.resize((width, height), Image.LANCZOS)
        resized.save(path, format=img.format or "PNG")
    return True


def generate_image(
    prompt: str,
    output_path: Path,
    *,
    backend: str = "classic",
    width: int = DEFAULT_WIDTH,
    height: int = DEFAULT_HEIGHT,
    seed: int = 42,
    model: str = DEFAULT_MODEL,
    api_key: str = "",
    timeout: int = DEFAULT_TIMEOUT,
    resize: bool = True,
) -> Path:
    """Generate satu gambar dan simpan ke output_path."""
    full_prompt = f"{prompt.strip()}, {NO_TEXT_SUFFIX}"
    url = build_url(
        full_prompt,
        backend=backend,
        width=width,
        height=height,
        seed=seed,
        model=model,
        api_key=api_key,
    )

    print(f"Backend: {backend} | Model: {model} | Size: {width}x{height} | Seed: {seed}")
    data = request_image(url, api_key=api_key, timeout=timeout)

    if not data:
        raise RuntimeError("Response kosong (0 bytes).")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_bytes(data)

    if resize:
        if maybe_resize(output_path, width, height):
            print(f"Resized ke {width}x{height}.")

    return output_path


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate CG & gambar game via Pollinations.ai (default: classic gratis)."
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
        help="Tampilkan daftar preset CG bawaan lalu keluar.",
    )
    parser.add_argument(
        "--preset",
        choices=sorted(PRESETS.keys()),
        help="Gunakan konfigurasi preset bawaan (bisa di-override dengan argumen lain).",
    )
    parser.add_argument(
        "--prompt",
        help="Deskripsi gambar dalam bahasa Inggris (wajib jika tidak memakai --preset/--prompt-file).",
    )
    parser.add_argument(
        "--prompt-file",
        type=Path,
        help="File teks berisi prompt (satu baris / paragraf panjang).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        help="Path file output gambar, mis. src/assets/cg/cg_foo.png.",
    )
    parser.add_argument(
        "--backend",
        choices=("classic", "enter"),
        default="classic",
        help="Backend Pollinations: 'classic' (gratis, tanpa key) atau 'enter' (butuh POLLINATIONS_API_KEY).",
    )
    parser.add_argument(
        "--width",
        type=int,
        default=DEFAULT_WIDTH,
        help=f"Lebar output dalam px (default: {DEFAULT_WIDTH}).",
    )
    parser.add_argument(
        "--height",
        type=int,
        default=DEFAULT_HEIGHT,
        help=f"Tinggi output dalam px (default: {DEFAULT_HEIGHT}).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=None,
        help="Seed untuk reproducibility (default: random).",
    )
    parser.add_argument(
        "--model",
        default=DEFAULT_MODEL,
        help=f"Model ID (default: {DEFAULT_MODEL}).",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=DEFAULT_TIMEOUT,
        help=f"Timeout request dalam detik (default: {DEFAULT_TIMEOUT}).",
    )
    parser.add_argument(
        "--no-resize",
        action="store_true",
        help="Jangan resize hasil ke dimensi target (butuh Pillow).",
    )
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    if args.list_presets:
        list_presets()
        return 0

    load_dotenv(args.env_file)

    preset_cfg = PRESETS.get(args.preset) if args.preset else None

    # Resolve prompt
    if args.prompt_file:
        prompt = args.prompt_file.read_text(encoding="utf-8").strip()
    elif args.prompt:
        prompt = args.prompt
    elif preset_cfg:
        prompt = preset_cfg["prompt"]
    else:
        parser.error("--prompt, --prompt-file, atau --preset wajib diisi.")

    # Resolve output
    if args.output:
        output = args.output
    elif preset_cfg and preset_cfg.get("output"):
        output = Path(preset_cfg["output"])
    else:
        parser.error("--output atau --preset wajib diisi.")

    resolved_output = output if output.is_absolute() else (REPO_ROOT / output)

    # Resolve backend & key
    backend = args.backend
    api_key = os.environ.get("POLLINATIONS_API_KEY", "").strip()
    if backend == "enter" and not api_key:
        print(
            "Peringatan: --backend enter butuh POLLINATIONS_API_KEY; fallback ke classic.",
            file=sys.stderr,
        )
        backend = "classic"

    seed = args.seed if args.seed is not None else random.randint(1, 999999)
    resize = not args.no_resize

    print(f"Generating CG ({backend}) -> {resolved_output} ...")
    try:
        saved = generate_image(
            prompt,
            resolved_output,
            backend=backend,
            width=args.width,
            height=args.height,
            seed=seed,
            model=args.model,
            api_key=api_key,
            timeout=args.timeout,
            resize=resize,
        )
    except RuntimeError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    size_kb = saved.stat().st_size / 1024.0
    print(f"Selesai! Tersimpan di {saved} ({size_kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())