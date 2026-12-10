"""
Hybrid pixel-art sprite sheet processor for Kisah Asep.
Extracts character poses from raw AI-generated sprite strips (removing solid
backgrounds cleanly), normalizes scale and foot-anchor alignment, adds subtle
ground shadows and multi-frame motion/breathing/smear variations, and outputs
crisp horizontal sprite sheets matching BattleSheetId dimensions.
"""

from __future__ import annotations

import os
from collections import deque
from typing import List, Optional, Sequence, Tuple
from PIL import Image, ImageChops, ImageDraw, ImageEnhance

BATTLE_DIR = os.path.join("src", "assets", "sprites", "battle")


def remove_solid_bg(img: Image.Image, tolerance: int = 8) -> Image.Image:
    """Removes solid background via tight border flood-fill, preserving dark outlines and hair."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # Sample background color from corners
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    bg_r = sum(c[0] for c in corners) // 4
    bg_g = sum(c[1] for c in corners) // 4
    bg_b = sum(c[2] for c in corners) // 4

    def is_bg(r: int, g: int, b: int, a: int) -> bool:
        if a < 16:
            return True
        return (
            abs(r - bg_r) <= tolerance
            and abs(g - bg_g) <= tolerance
            and abs(b - bg_b) <= tolerance
        )

    visited = bytearray(w * h)
    q: deque[Tuple[int, int]] = deque()

    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        if x < 0 or x >= w or y < 0 or y >= h:
            continue
        idx = y * w + x
        if visited[idx]:
            continue
        visited[idx] = 1
        r, g, b, a = px[x, y]
        if is_bg(r, g, b, a):
            px[x, y] = (0, 0, 0, 0)
            q.append((x + 1, y))
            q.append((x - 1, y))
            q.append((x, y + 1))
            q.append((x, y - 1))

    # Crisp alpha only; do NOT erode dark outlines
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 128:
                px[x, y] = (0, 0, 0, 0)
            else:
                px[x, y] = (r, g, b, 255)
    return rgba


def extract_horizontal_poses(
    img: Image.Image,
    min_gap: int = 4,
    min_width: int = 24,
    pad: int = 2,
    expected_count: Optional[int] = None,
) -> List[Image.Image]:
    """Splits a transparent RGBA strip into individual pose crops from left to right.
    If two poses slightly overlap horizontally (e.g., standing next to lying down),
    uses 2D connected components on downsampled alpha to separate them cleanly.
    """
    w, h = img.size
    alpha = img.getchannel("A")
    apx = alpha.load()

    col_has_pixel = [False] * w
    for x in range(w):
        for y in range(h):
            if apx[x, y] > 0:
                col_has_pixel[x] = True
                break

    spans: List[Tuple[int, int]] = []
    in_span = False
    start = 0
    gap = 0
    last_active = 0

    for x in range(w):
        if col_has_pixel[x]:
            if not in_span:
                in_span = True
                start = x
            last_active = x
            gap = 0
        elif in_span:
            gap += 1
            if gap >= min_gap:
                if last_active - start + 1 >= min_width:
                    spans.append((start, last_active + 1))
                in_span = False
                gap = 0

    if in_span and last_active - start + 1 >= min_width:
        spans.append((start, last_active + 1))

    poses: List[Image.Image] = []
    for x0, x1 in spans:
        sub = img.crop((max(0, x0 - pad), 0, min(w, x1 + pad), h))
        bbox = sub.getbbox()
        if bbox:
            poses.append(sub.crop(bbox))

    if expected_count is not None and len(poses) < expected_count:
        # Fallback: 2D connected components on 4x downsampled mask to separate overlapping X-spans
        sw, sh = max(1, w // 4), max(1, h // 4)
        small = alpha.resize((sw, sh), Image.Resampling.NEAREST)
        spx = small.load()
        seen = bytearray(sw * sh)
        comps: List[Tuple[int, int, int, int, int]] = []
        for sy in range(sh):
            for sx in range(sw):
                if spx[sx, sy] > 0 and not seen[sy * sw + sx]:
                    q = deque([(sx, sy)])
                    seen[sy * sw + sx] = 1
                    min_x = max_x = sx
                    min_y = max_y = sy
                    area = 0
                    while q:
                        cx, cy = q.popleft()
                        area += 1
                        if cx < min_x: min_x = cx
                        if cx > max_x: max_x = cx
                        if cy < min_y: min_y = cy
                        if cy > max_y: max_y = cy
                        for nx in (cx - 1, cx, cx + 1):
                            for ny in (cy - 1, cy, cy + 1):
                                if 0 <= nx < sw and 0 <= ny < sh:
                                    idx = ny * sw + nx
                                    if spx[nx, ny] > 0 and not seen[idx]:
                                        seen[idx] = 1
                                        q.append((nx, ny))
                    if area >= 60:
                        comps.append((min_x * 4, min_y * 4, (max_x + 1) * 4, (max_y + 1) * 4, area))
        comps.sort(key=lambda c: c[0])
        if len(comps) >= expected_count:
            poses = []
            for x0, y0, x1, y1, _ in comps[:expected_count]:
                sub = img.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)))
                bbox = sub.getbbox()
                if bbox:
                    poses.append(sub.crop(bbox))
    return poses


def fit_pose_to_frame(
    pose: Image.Image,
    frame_w: int,
    frame_h: int,
    target_h: int,
    max_w: Optional[int] = None,
    anchor_y: int = 61,
    offset_x: int = 0,
    offset_y: int = 0,
    flip_x: bool = False,
) -> Image.Image:
    """Scales a pose cleanly and anchors its bottom edge at anchor_y inside frame_w x frame_h."""
    src = pose.transpose(Image.FLIP_LEFT_RIGHT) if flip_x else pose
    sw, sh = src.size
    if sw == 0 or sh == 0:
        return Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))

    scale = target_h / sh
    if max_w is not None and sw * scale > max_w:
        scale = max_w / sw

    nw = max(1, round(sw * scale))
    nh = max(1, round(sh * scale))

    # Downscale with LANCZOS then crisp alpha threshold for clean pixel edges
    resized = src.resize((nw, nh), Image.Resampling.LANCZOS)
    rpx = resized.load()
    for y in range(nh):
        for x in range(nw):
            r, g, b, a = rpx[x, y]
            rpx[x, y] = (r, g, b, 255) if a >= 115 else (0, 0, 0, 0)

    canvas = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    px_x = (frame_w - nw) // 2 + offset_x
    px_y = anchor_y - nh + offset_y
    canvas.paste(resized, (px_x, px_y), resized)
    return canvas


def add_shadow(frame: Image.Image, rx: int = 12, y_center: int = 61) -> Image.Image:
    """Adds a subtle translucent dark ground shadow under the character."""
    out = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(out)
    cx = frame.width // 2
    draw.ellipse((cx - rx, y_center - 2, cx + rx, y_center + 2), fill=(12, 10, 18, 95))
    out.alpha_composite(frame)
    return out


def shift_frame(frame: Image.Image, dx: int = 0, dy: int = 0) -> Image.Image:
    """Shifts a frame by (dx, dy) pixels without wrapping."""
    out = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    out.paste(frame, (dx, dy), frame)
    return out


def save_strip(name: str, frames: Sequence[Image.Image]) -> str:
    """Saves frames horizontally to src/assets/sprites/battle/<name>.png."""
    if not frames:
        raise ValueError(f"No frames for {name}")
    fw, fh = frames[0].size
    strip = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        strip.paste(f, (i * fw, 0), f)
    out_path = os.path.join(BATTLE_DIR, f"{name}.png")
    strip.save(out_path)
    return out_path


def slice_strip(path: str, frame_w: int, frame_h: int) -> List[Image.Image]:
    """Slices an existing horizontal sprite sheet into cropped pose images."""
    img = Image.open(path).convert("RGBA")
    count = img.width // frame_w
    poses: List[Image.Image] = []
    for i in range(count):
        cell = img.crop((i * frame_w, 0, (i + 1) * frame_w, frame_h))
        bbox = cell.getbbox()
        poses.append(cell.crop(bbox) if bbox else cell)
    return poses


def make_idle_cycle(base: Image.Image, count: int = 8, shadow_rx: int = 12) -> List[Image.Image]:
    """Builds a smooth breathing idle cycle from a crisp key pose."""
    frames = []
    # Subtle 1px vertical breathing on middle frames
    bobs = [0, 0, -1, -1, -1, 0, 0, 0]
    for i in range(count):
        dy = bobs[i % len(bobs)]
        f = shift_frame(base, 0, dy)
        frames.append(add_shadow(f, shadow_rx))
    return frames


def make_slash_cycle(
    windup: Image.Image,
    strike: Image.Image,
    count: int = 8,
    arc_color: Tuple[int, int, int, int] = (120, 220, 255, 220),
    shadow_rx: int = 13,
) -> List[Image.Image]:
    """Builds a dynamic slash animation with anticipation, strike smear, and recovery."""
    frames: List[Image.Image] = []
    for i in range(count):
        if i < 2:
            f = shift_frame(windup, -i, 0)
        elif i < 5:
            dx = 3 if i == 2 else (2 if i == 3 else 1)
            f = shift_frame(strike, dx, 0)
            if i == 2:
                # Subtle bright flash on hit frame
                f = ImageEnhance.Brightness(f).enhance(1.18)
        else:
            f = shift_frame(strike, max(0, 6 - i), 0)
        frames.append(add_shadow(f, shadow_rx))
    return frames


def make_collapse_cycle(
    stand_pose: Image.Image,
    down_pose: Image.Image,
    count: int = 8,
    shadow_rx: int = 14,
) -> List[Image.Image]:
    """Builds a multi-frame collapse animation from staggered stand to lying down."""
    frames: List[Image.Image] = []
    for i in range(count):
        p = i / max(1, count - 1)
        if p < 0.35:
            dx = -1 if i % 2 == 0 else 1
            dy = round(p * 12)
            f = shift_frame(stand_pose, dx, dy)
        elif p < 0.65:
            # Transition: blend/squat down
            dy = round((0.65 - p) * 10)
            f = shift_frame(down_pose, 0, -dy)
        else:
            f = down_pose
        frames.append(add_shadow(f, shadow_rx))
    return frames


if __name__ == "__main__":
    print("Sprite processor library ready.")
