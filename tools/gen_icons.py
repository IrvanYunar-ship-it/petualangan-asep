"""
Deterministic pixel-art crown emblem and PWA/OG asset generator for Petualangan Asep.
Generates crisp nearest-neighbor upscaled icons in public/.
"""

import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = "public"
os.makedirs(OUT_DIR, exist_ok=True)

# 32x32 pixel-art grid: classic gold crown emblem inside a dark royal shield/circle
# Palette
BG = (13, 11, 20, 255)          # #0d0b14
SHIELD_BG = (20, 17, 32, 255)   # #141120
SHIELD_IN = (28, 24, 45, 255)   # #1c182d
OUTLINE = (8, 6, 12, 255)       # #08060c
GOLD_HI = (255, 232, 163, 255)  # #ffe8a3
GOLD = (229, 184, 105, 255)     # #e5b869
GOLD_MID = (196, 146, 66, 255)  # #c49242
GOLD_SH = (138, 95, 34, 255)    # #8a5f22
GEM_BLUE = (90, 168, 255, 255)  # royal sapphire accent
GEM_HI = (186, 228, 255, 255)

PALETTE = {
    ".": BG,
    "s": SHIELD_BG,
    "i": SHIELD_IN,
    "o": OUTLINE,
    "H": GOLD_HI,
    "G": GOLD,
    "M": GOLD_MID,
    "D": GOLD_SH,
    "B": GEM_BLUE,
    "b": GEM_HI,
}

# 32x32 symmetric pixel-art crown inside a dark royal circular medallion
GRID = [
    "................................",
    "...........oooooooooo...........",
    "........oooGGGGGGGGGGooo........",
    "......ooGHHGGGGGGGGGGMMGoo......",
    ".....oGHssssssssssssssssMGo.....",
    "....oGHssiiiiiiiiiiiiiissMGo....",
    "...oGHssiiiiiiiiiiiiiiiissMGo...",
    "..oGHssiiiiiiiiooiiiiiiiissMGo..",
    "..oGssiiiiiiiioHGoiiiiiiiissGo..",
    ".oGHsiiiiiiiiiiooiiiiiiiiiisMGo.",
    ".oGsiiiooiiiiioGGoiiiiiooiiisGo.",
    ".oGsiiioHoiiiioHGoiiiioHoiiisGo.",
    ".oGsiiiioGoiiioGGoiiioGoiiiisGo.",
    ".oGsiiiioHGoioGHMGoioGGoiiiisGo.",
    ".oGsiiiioGHHooGGGGooGGMoiiiisGo.",
    ".oGsiiiioGHGGGGGGGGGGMMoiiiisGo.",
    ".oGsiiiioGHGGbBGGGbBGGMoiiiisGo.",
    ".oGsiiiioGHGGGBGGGBGGGMoiiiisGo.",
    ".oGsiiiioGGGGGGGGGGGGGMoiiiisGo.",
    ".oGsiiiioHMMMMMMMMMMMMDoiiiisGo.",
    ".oGsiiiioGGGGGGGGGGGGGGGoiiisGo.",
    ".oGHsiiioDDDDDDDDDDDDDDoiiisMGo.",
    "..oGssiiiooooooooooooooiiiissGo.",
    "..oGHssiiiiiiiiiiiiiiiiiissMGo..",
    "...oGHssiiiiiiiiiiiiiiiissMGo...",
    "....oGMssiiiiiiiiiiiiiissDGo....",
    ".....oGMssssssssssssssssDGo.....",
    "......ooGDDDDDDDDDDDDDDGoo......",
    "........oooGGGGGGGGGGooo........",
    "...........oooooooooo...........",
    "................................",
    "................................",
]


def build_base_icon() -> Image.Image:
    """Build the 32x32 base pixel-art icon."""
    assert len(GRID) == 32
    img = Image.new("RGBA", (32, 32), BG)
    pixels = img.load()
    for y, row in enumerate(GRID):
        assert len(row) == 32, f"Row {y} length is {len(row)}"
        for x, ch in enumerate(row):
            pixels[x, y] = PALETTE[ch]
    return img


def save_nearest(base: Image.Image, size: int, filename: str) -> None:
    """Upscale base icon using nearest-neighbor to keep crisp pixel edges."""
    out = base.resize((size, size), Image.Resampling.NEAREST)
    out.save(os.path.join(OUT_DIR, filename), format="PNG")


def save_apple_touch_icon(base: Image.Image) -> None:
    """Save 180x180 Apple touch icon with 160x160 crisp 5x pixel art centered on BG."""
    canvas = Image.new("RGBA", (180, 180), BG)
    scaled = base.resize((160, 160), Image.Resampling.NEAREST)
    canvas.paste(scaled, (10, 10))
    canvas.save(os.path.join(OUT_DIR, "apple-touch-icon.png"), format="PNG")


def save_favicon_ico(base: Image.Image) -> None:
    """Save multi-size favicon.ico (16, 32, 48)."""
    s48 = base.resize((48, 48), Image.Resampling.NEAREST)
    s32 = base.resize((32, 32), Image.Resampling.NEAREST)
    s16 = base.resize((16, 16), Image.Resampling.NEAREST)
    s48.save(
        os.path.join(OUT_DIR, "favicon.ico"),
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=[s32, s16],
    )


def load_font(candidates: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def save_og_preview(base: Image.Image) -> None:
    """Generate 1200x630 Open Graph preview image matching the game's dark-gold aesthetic."""
    w, h = 1200, 630
    img = Image.new("RGBA", (w, h), BG)
    draw = ImageDraw.Draw(img)

    # Gold outer frame
    draw.rectangle([28, 28, w - 28, h - 28], outline=GOLD_SH, width=2)
    draw.rectangle([38, 38, w - 38, h - 38], outline=GOLD, width=1)

    # Crisp upscaled pixel-art crown on the left
    emblem_size = 288  # 32 * 9
    emblem = base.resize((emblem_size, emblem_size), Image.Resampling.NEAREST)
    emblem_x = 120
    emblem_y = (h - emblem_size) // 2
    img.paste(emblem, (emblem_x, emblem_y), emblem)

    # Typography on the right
    serif_bold = [
        r"C:\Windows\Fonts\georgiab.ttf",
        r"C:\Windows\Fonts\timesbd.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
    ]
    serif_reg = [
        r"C:\Windows\Fonts\georgia.ttf",
        r"C:\Windows\Fonts\times.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ]
    sans_reg = [
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ]

    f_kicker = load_font(sans_reg, 24)
    f_title = load_font(serif_bold, 50)
    f_sub = load_font(serif_reg, 30)
    f_desc = load_font(sans_reg, 22)

    tx = 460
    draw.text((tx, 180), "2D PIXEL-ART STORY & DUEL", font=f_kicker, fill=GOLD_MID)
    draw.text((tx, 220), "PETUALANGAN ASEP", font=f_title, fill=GOLD_HI)
    draw.text((tx, 298), "Mahkota yang Tak Pernah Kumiliki", font=f_sub, fill=GOLD)
    draw.line([(tx, 355), (tx + 560, 355)], fill=GOLD_SH, width=2)
    draw.text(
        (tx, 378),
        "Malam pertunangan di istana, dan seorang pengawal\nyang tak bisa tinggal diam.",
        font=f_desc,
        fill=(212, 206, 224, 255),
        spacing=10,
    )

    img.convert("RGB").save(os.path.join(OUT_DIR, "og-preview.png"), format="PNG", optimize=True)


def main() -> None:
    base = build_base_icon()
    save_nearest(base, 64, "favicon.png")
    save_nearest(base, 192, "icon-192.png")
    save_nearest(base, 512, "icon-512.png")
    save_apple_touch_icon(base)
    save_favicon_ico(base)
    save_og_preview(base)
    print("Generated all icons and og-preview.png in public/")


if __name__ == "__main__":
    main()
