"""
Contact-sheet preview + visual QA sprite battle (Tahap 4, PLAN.md).

Membaca SHEET_MANIFEST dari tools/gen_battle_sprites.py (single source of
truth) dan strip PNG di src/assets/sprites/battle/, lalu menyusun contact
sheet per halaman dengan:
  - zoom 3x/4x piksel (NEAREST, tanpa interpolasi),
  - label nama sheet + metadata (dimensi/fps/loop/facing/seam),
  - nomor frame (f0..fN) di bawah tiap sel (* = frame identik berturut),
  - garis baseline y=61 melintasi seluruh baris,
  - border sel: kuning = allow_edge (utang framing Tahap 1b),
                merah = LANGGAR / frame kosong, abu = aman,
  - ringkasan tools/qa_report.txt di header tiap halaman.

Output HANYA ke folder dev tools/preview/ (tidak pernah ke src/assets/).
Pemakaian (dari root repo):
  python tools/preview_sheets.py [--zoom 4] [--filter asep]
Exit code 1 bila ada PNG hilang/berukuran salah atau frame LANGGAR.
"""

from __future__ import annotations

import argparse
import datetime
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

# Repo root sebagai cwd relatif di tools/gen_battle_sprites.py (OUT_DIR dst.)
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO_ROOT)
sys.path.insert(0, os.path.join(REPO_ROOT, "tools"))

import gen_battle_sprites as gen  # noqa: E402  (setelah chdir ke repo root)

PREVIEW_DIR = os.path.join(REPO_ROOT, "tools", "preview")
SHEET_DIR = os.path.join(REPO_ROOT, gen.OUT_DIR)
QA_REPORT_PATH = os.path.join(REPO_ROOT, gen.QA_REPORT_PATH)

# ---- Layout -----------------------------------------------------------------
PAGE_MAX_H = 4000   # batas tinggi halaman (di luar header halaman)
PAD = 10
GAP = 8             # jarak antar sel frame
ROW_GAP = 14        # jarak antar baris sheet
PAGE_BG = (24, 24, 30)
ROW_BG = (32, 32, 40)
BAR_BG = (46, 46, 58)
TEXT = (235, 235, 240)
MUTED = (170, 170, 185)
OK_BORDER = (140, 140, 152)
ALLOW_BORDER = (255, 196, 48)
BAD_BORDER = (255, 64, 64)
BASELINE_CLR = (255, 84, 84)
DUP_CLR = (255, 170, 60)
CHECK_A = (96, 96, 106)
CHECK_B = (120, 120, 130)

_FONT_CACHE: dict[int, ImageFont.FreeTypeFont] = {}
_FONT_CANDIDATES = (
    os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", "arialbd.ttf"),
    os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", "segoeuib.ttf"),
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
)


def _font(size: int) -> ImageFont.FreeTypeFont:
    if size not in _FONT_CACHE:
        face = None
        for path in _FONT_CANDIDATES:
            if os.path.exists(path):
                face = ImageFont.truetype(path, size)
                break
        if face is None:
            try:
                face = ImageFont.load_default(size=size)  # Pillow >= 10.1
            except TypeError:
                face = ImageFont.load_default()
        _FONT_CACHE[size] = face
    return _FONT_CACHE[size]


def _checker(w: int, h: int, block: int) -> Image.Image:
    """Papan catur transparansi (abu) untuk latar sel sprite."""
    sw = (w + block - 1) // block
    sh = (h + block - 1) // block
    small = Image.new("RGB", (sw, sh))
    px = small.load()
    for y in range(sh):
        for x in range(sw):
            px[x, y] = CHECK_A if (x + y) % 2 == 0 else CHECK_B
    return small.resize((w, h), Image.Resampling.NEAREST)


def _qa_summary_lines() -> list[str]:
    """Baris `waktu`/`ringkasan` dari tools/qa_report.txt untuk header halaman."""
    lines: list[str] = []
    try:
        with open(QA_REPORT_PATH, encoding="utf-8") as fh:
            for line in fh:
                stripped = line.rstrip("\n")
                if stripped.startswith(("waktu", "ringkasan")):
                    lines.append(stripped)
                if stripped.startswith("ringkasan"):
                    break
    except OSError:
        lines.append(
            "ringkasan: (tools/qa_report.txt belum ada — jalankan "
            "python tools/gen_battle_sprites.py dulu)"
        )
    return lines


_ENTRY_RE = re.compile(r"([a-z]+):f(\d+)")


def _frame_states(stats: dict) -> tuple[set[int], set[int]]:
    """Indeks frame (edge_bad, edge_ok) dari hasil _qa_analyze_png."""
    bad: set[int] = set()
    allow: set[int] = set()
    for entry in stats["edge_bad"]:
        m = _ENTRY_RE.match(entry)
        if m:
            bad.add(int(m.group(2)))
    for entry in stats["edge_ok"]:
        m = _ENTRY_RE.match(entry)
        if m:
            allow.add(int(m.group(2)))
    return bad, allow


def _allow_summary(entries: list[str]) -> str:
    """Ringkasan allow_edge per sisi, mis. 'topx2, rightx5'."""
    sides: dict[str, int] = {}
    for entry in entries:
        m = _ENTRY_RE.match(entry)
        if m:
            sides[m.group(1)] = sides.get(m.group(1), 0) + 1
    return ", ".join(f"{side}\u00d7{count}" for side, count in sides.items())


def _error_row(name: str, message: str) -> Image.Image:
    font = _font(16)
    text = f"[{name}] {message}"
    width = max(640, int(ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(text, font=font)) + 2 * PAD)
    height = font.size + 4 * PAD
    img = Image.new("RGB", (width, height), ROW_BG)
    ImageDraw.Draw(img).text((PAD, 2 * PAD), text, font=font, fill=BAD_BORDER)
    return img


def build_row(
    name: str, meta: dict, zoom: int
) -> tuple[Image.Image | None, list[str], int, int]:
    """Susun satu baris contact-sheet untuk sheet `name`.

    Mengembalikan (baris, daftar masalah, jumlah frame LANGGAR, jumlah frame
    allow_edge). Baris `None` = PNG hilang/ukuran salah (diganti _error_row
    oleh pemanggil).
    """
    problems: list[str] = []
    fw, fh = meta["frame_w"], meta["frame_h"]
    count = meta["frame_count"]
    path = os.path.join(SHEET_DIR, f"{name}.png")

    if not os.path.exists(path):
        problems.append(f"{name}: PNG tidak ditemukan")
        return None, problems, 0, 0
    with Image.open(path) as raw:
        sheet = raw.convert("RGBA")
    expected = (count * fw, fh)
    if sheet.size != expected:
        problems.append(f"{name}: ukuran PNG {sheet.size} != {expected}")
        return None, problems, 0, 0

    stats = gen._qa_analyze_png(name, meta, sheet)
    bad_idx, allow_idx = _frame_states(stats)
    dup_idx: set[int] = set(stats["dups"])
    empty_idx: set[int] = set(stats["empty"])
    seam = stats["seam"]

    # ---- segmen teks header bar (multi-warna) ------------------------------
    fps = f"{meta['fps']:g}"
    head = (
        f"[{name}] {fw}x{fh} x{count} fps={fps} "
        f"loop={'yes' if meta['loop'] else 'no'} facing={meta['facing']}"
    )
    if meta.get("bpm"):
        head += f" bpm={meta['bpm']:g}"
    head += " seam=n/a (non-loop)" if seam is None else f" seam={seam:.2f}%"
    segments: list[tuple[str, tuple[int, int, int]]] = [(head, TEXT)]
    if stats["edge_ok"]:
        segments.append(
            (f"  allow: {_allow_summary(stats['edge_ok'])}", ALLOW_BORDER)
        )
    if stats["edge_bad"]:
        segments.append(
            ("  <-- LANGGAR: " + ", ".join(stats["edge_bad"]), BAD_BORDER)
        )
    if empty_idx:
        segments.append((f"  EMPTY: {sorted(empty_idx)}", BAD_BORDER))
    if dup_idx:
        segments.append((f"  dups: {sorted(dup_idx)}", DUP_CLR))

    hdr_font = _font(max(12, 4 * zoom))
    lbl_font = _font(max(12, 4 * zoom))
    measure = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    seg_widths = [measure.textlength(text, font=hdr_font) for text, _ in segments]
    text_w = int(sum(seg_widths))

    cell_w, cell_h = fw * zoom, fh * zoom
    row_w = PAD * 2 + count * cell_w + (count - 1) * GAP
    bar_h = int(hdr_font.size * 1.6)
    lbl_area = lbl_font.size + 8
    row_h = PAD + bar_h + cell_h + lbl_area + PAD
    width = max(row_w, text_w + 2 * PAD)

    img = Image.new("RGB", (width, row_h), ROW_BG)
    draw = ImageDraw.Draw(img)

    # ---- bar header --------------------------------------------------------
    draw.rectangle([0, 0, width, PAD + bar_h], fill=BAR_BG)
    x = PAD
    baseline = PAD + (bar_h - hdr_font.size) // 2
    for (text, color), seg_w in zip(segments, seg_widths):
        draw.text((x, baseline), text, font=hdr_font, fill=color)
        x += seg_w

    # ---- sel frame ---------------------------------------------------------
    y0 = PAD + bar_h
    border_w = max(1, zoom // 2)
    for i in range(count):
        cx = PAD + i * (cell_w + GAP)
        frame = sheet.crop((i * fw, 0, (i + 1) * fw, fh))
        cell = _checker(cell_w, cell_h, block=max(4, 2 * zoom))
        up = frame.resize((cell_w, cell_h), Image.Resampling.NEAREST)
        cell.paste(up, (0, 0), up)
        if i in bad_idx or i in empty_idx:
            border = BAD_BORDER
        elif i in allow_idx:
            border = ALLOW_BORDER
        else:
            border = OK_BORDER
        cell_draw = ImageDraw.Draw(cell)
        cell_draw.rectangle(
            [0, 0, cell_w - 1, cell_h - 1], outline=border, width=border_w
        )
        img.paste(cell, (cx, y0))

        # nomor frame di bawah sel
        label = f"f{i}" + ("*" if i in dup_idx else "")
        color = DUP_CLR if i in dup_idx else TEXT
        lbl_w = draw.textlength(label, font=lbl_font)
        draw.text(
            (cx + (cell_w - lbl_w) // 2, y0 + cell_h + 4),
            label,
            font=lbl_font,
            fill=color,
        )

    # ---- garis baseline (di atas sprite agar terlihat) ---------------------
    bl = meta.get("baseline_y", 61)
    bl_y = y0 + bl * zoom + (zoom - 1) // 2
    draw.line([PAD, bl_y, width - PAD, bl_y], fill=BASELINE_CLR, width=max(1, zoom // 2))
    return img, problems, len(stats["edge_bad"]), len(stats["edge_ok"])


def _page_header(
    page_no: int,
    names: list[str],
    zoom: int,
    stamp: str,
    qa_lines: list[str],
    width: int,
) -> Image.Image:
    title_font = _font(max(16, 5 * zoom))
    info_font = _font(max(12, 4 * zoom))
    lines = [
        (
            f"PREVIEW SPRITE BATTLE — tools/preview — zoom {zoom}x — "
            f"halaman {page_no} — {stamp}",
            TEXT,
            title_font,
        )
    ]
    for qa_line in qa_lines:
        lines.append((qa_line, MUTED, info_font))
    lines.append(
        (
            "legenda: border kuning = allow_edge (utang framing Tahap 1b) · "
            "merah = LANGGAR/kosong · abu = aman | garis merah = baseline y=61 | "
            "f* = frame identik berturut-turut",
            MUTED,
            info_font,
        )
    )
    if names:
        tail = names[-1] if len(names) <= 3 else f"\u2026 {names[-1]}"
        lines.append(
            (
                f"isi halaman: {len(names)} sheet — {names[0]} \u2026 {tail}",
                MUTED,
                info_font,
            )
        )

    measure = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    text_w = int(max(measure.textlength(t, font=f) for t, _, f in lines))
    width = max(width, text_w + 2 * PAD)
    line_h = [f.size + 6 for _, _, f in lines]
    height = PAD + sum(line_h)
    img = Image.new("RGB", (width, height), PAGE_BG)
    draw = ImageDraw.Draw(img)
    y = PAD
    for (text, color, font), lh in zip(lines, line_h):
        draw.text((PAD, y), text, font=font, fill=color)
        y += lh
    return img


def _save_page(
    page_no: int,
    rows: list[Image.Image],
    names: list[str],
    zoom: int,
    stamp: str,
    qa_lines: list[str],
) -> tuple[str, int]:
    page_w = max(row.width for row in rows)
    header = _page_header(page_no, names, zoom, stamp, qa_lines, page_w)
    body_h = sum(row.height for row in rows) + ROW_GAP * (len(rows) - 1)
    page = Image.new("RGB", (max(page_w, header.width), header.height + body_h), PAGE_BG)
    page.paste(header, (0, 0))
    y = header.height
    for row in rows:
        page.paste(row, (0, y))
        y += row.height + ROW_GAP
    filename = f"page_{page_no:02d}.png"
    page.save(os.path.join(PREVIEW_DIR, filename))
    return filename, page_no


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Contact-sheet preview + QA sprite battle (output ke tools/preview/)."
    )
    parser.add_argument(
        "--zoom", type=int, choices=(3, 4), default=4,
        help="faktor zoom piksel (default 4)",
    )
    parser.add_argument(
        "--filter", default="",
        help="hanya sheet yang namanya mengandung teks ini (case-insensitive)",
    )
    args = parser.parse_args()

    stamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    qa_lines = _qa_summary_lines()

    os.makedirs(PREVIEW_DIR, exist_ok=True)
    for fname in os.listdir(PREVIEW_DIR):
        if fname.startswith("page_") and fname.endswith(".png"):
            os.remove(os.path.join(PREVIEW_DIR, fname))

    selected = [
        (name, meta)
        for name, meta in gen.SHEET_MANIFEST.items()
        if args.filter.lower() in name.lower()
    ]
    if not selected:
        print(f"Tidak ada sheet cocok dengan filter '{args.filter}'.")
        return 1

    problems: list[str] = []
    n_bad = n_allow = 0
    index_entries: list[tuple[str, list[str]]] = []
    rows: list[Image.Image] = []
    names: list[str] = []
    rows_h = 0
    page_no = 0

    def flush() -> None:
        nonlocal rows, names, rows_h, page_no
        if not rows:
            return
        page_no += 1
        filename, _ = _save_page(page_no, rows, names, args.zoom, stamp, qa_lines)
        index_entries.append((filename, list(names)))
        print(f"  {filename}: {len(names)} sheet ({names[0]} \u2026 {names[-1]})")
        rows, names, rows_h = [], [], 0

    for name, meta in selected:
        row, row_problems, bad_count, allow_count = build_row(name, meta, args.zoom)
        problems.extend(row_problems)
        if row is None:
            row = _error_row(name, row_problems[0])
        n_bad += bad_count
        n_allow += allow_count

        extra = ROW_GAP if rows else 0
        if rows and rows_h + extra + row.height > PAGE_MAX_H:
            flush()
            extra = 0
        rows.append(row)
        names.append(name)
        rows_h += extra + row.height
    flush()

    with open(
        os.path.join(PREVIEW_DIR, "index.txt"), "w", encoding="utf-8", newline="\n"
    ) as fh:
        fh.write(
            "# tools/preview/index.txt — auto-generated oleh tools/preview_sheets.py\n"
            f"# zoom {args.zoom}x | {stamp}\n"
            + "\n".join(qa_lines)
            + "\n"
        )
        for filename, page_names in index_entries:
            fh.write(f"{filename}: {', '.join(page_names)}\n")

    print(f"Preview selesai: {page_no} halaman di {PREVIEW_DIR}")
    print(f"  ringkasan : {qa_lines[-1] if qa_lines else '-'}")
    print(f"  LANGGAR   : {n_bad} frame | allow_edge: {n_allow} frame")
    if problems:
        print("  MASALAH   :")
        for problem in problems:
            print(f"    - {problem}")
    return 1 if problems or n_bad else 0


if __name__ == "__main__":
    sys.exit(main())
