"""
Upgrades Kisah Asep battle & ending sprite sheets using high-detail pixel art
key-poses (referencing CGs and ref_*.png) + process_sprites.py normalization.
"""

from __future__ import annotations

import os
from typing import List
from PIL import Image, ImageEnhance

from process_sprites import (
    add_shadow,
    extract_horizontal_poses,
    fit_pose_to_frame,
    make_collapse_cycle,
    make_idle_cycle,
    make_slash_cycle,
    remove_solid_bg,
    save_strip,
    shift_frame,
    slice_strip,
)

ARTIFACT_DIR = r"C:\Users\Acer\.gemini\antigravity\brain\f8adaf6b-16d2-47e2-8ece-16b49f70167e"
BATTLE_DIR = os.path.join("src", "assets", "sprites", "battle")


def load_poses_from_jpg(filename: str, expected: int, min_gap: int = 4) -> List[Image.Image]:
    path = os.path.join(ARTIFACT_DIR, filename)
    raw = Image.open(path)
    clean = remove_solid_bg(raw, tolerance=9)
    poses = extract_horizontal_poses(clean, min_gap=min_gap, min_width=24, expected_count=expected)
    print(f"{filename}: extracted {len(poses)} poses -> {[p.size for p in poses]}")
    if len(poses) != expected:
        raise RuntimeError(f"Expected {expected} poses in {filename}, got {len(poses)}")
    return poses


def make_run_cycle(base: Image.Image, count: int = 8, shadow_rx: int = 12) -> List[Image.Image]:
    bobs = [0, -1, -2, -1, 0, -1, -2, -1]
    shifts = [0, 1, 2, 1, 0, -1, -1, 0]
    frames = []
    for i in range(count):
        f = shift_frame(base, shifts[i % len(shifts)], bobs[i % len(bobs)])
        frames.append(add_shadow(f, shadow_rx))
    return frames


def make_tremble_cycle(base: Image.Image, count: int = 8, shadow_rx: int = 14) -> List[Image.Image]:
    frames = []
    for i in range(count):
        dx = (-1 if i % 2 == 0 else 1) if i in (2, 3, 4, 5) else 0
        f = shift_frame(base, dx, 0)
        if i == 2:
            f = ImageEnhance.Brightness(f).enhance(1.16)
        frames.append(add_shadow(f, shadow_rx))
    return frames


def main() -> None:
    # 1. Surni Climax & Battle
    surni_poses = load_poses_from_jpg("raw_surni_climax_1796934553734.jpg", 4)
    s_idle = fit_pose_to_frame(surni_poses[0], 64, 64, target_h=45, max_w=42)
    s_run = fit_pose_to_frame(surni_poses[1], 64, 64, target_h=45, max_w=48)
    # Trim tiny overlap of pose 3's hairpin in bottom-right corner of pose 2
    s_int_clean = surni_poses[2].copy()
    spx = s_int_clean.load()
    sw, sh = s_int_clean.size
    for yy in range(max(0, sh - 135), sh):
        for xx in range(max(0, sw - 85), sw):
            spx[xx, yy] = (0, 0, 0, 0)
    s_intercept = fit_pose_to_frame(s_int_clean, 64, 64, target_h=46, max_w=54)
    s_down = fit_pose_to_frame(surni_poses[3], 64, 64, target_h=24, max_w=58)

    save_strip("surni_idle_battle", make_idle_cycle(s_idle, 8, 10))
    save_strip("surni_run", make_run_cycle(s_run, 8, 11))
    save_strip("surni_intercept", make_tremble_cycle(s_intercept, 6, 12))
    save_strip("surni_dying", make_collapse_cycle(s_intercept, s_down, 6, 14))
    save_strip("surni_down", make_collapse_cycle(s_intercept, s_down, 6, 14))

    # 2. Ending B Mutual Impale & Deaths
    end_b_poses = load_poses_from_jpg("raw_ending_b_clash_1796934561113.jpg", 4)
    a_p3_clash = fit_pose_to_frame(end_b_poses[0], 64, 64, target_h=46, max_w=58)
    mutual_impale = fit_pose_to_frame(end_b_poses[1], 112, 64, target_h=54, max_w=104)
    a_death = fit_pose_to_frame(end_b_poses[2], 64, 64, target_h=22, max_w=58)
    r_death = fit_pose_to_frame(end_b_poses[3], 80, 64, target_h=24, max_w=72)

    save_strip("asep_p3_clash", make_slash_cycle(shift_frame(a_p3_clash, -2, 0), a_p3_clash, 6, shadow_rx=13))
    save_strip("mutual_impale_clash", make_tremble_cycle(mutual_impale, 8, 28))

    # 3. Ending A & C + Unarmed Asep
    end_ac_poses = load_poses_from_jpg("raw_ending_ac_1796934563913.jpg", 4)
    a_unarmed = fit_pose_to_frame(end_ac_poses[0], 64, 64, target_h=50, max_w=42)
    r_surni_hug = fit_pose_to_frame(end_ac_poses[1], 96, 64, target_h=52, max_w=86)
    a_surni_reunion = fit_pose_to_frame(end_ac_poses[2], 96, 64, target_h=52, max_w=84)
    s_kneel_cry = fit_pose_to_frame(end_ac_poses[3], 64, 64, target_h=38, max_w=52)

    save_strip("asep_unarmed_idle", make_idle_cycle(a_unarmed, 4, 11))
    save_strip("asep_unarmed_pause", make_idle_cycle(a_unarmed, 6, 11))
    save_strip("asep_gaze_castle", make_idle_cycle(a_unarmed, 4, 11))
    save_strip("raphael_surni_hug", make_idle_cycle(r_surni_hug, 12, 22))
    save_strip("asep_surni_reunion", make_idle_cycle(a_surni_reunion, 10, 20))
    save_strip("surni_kneel_cry", make_idle_cycle(s_kneel_cry, 8, 13))

    # 4. Asep HD Combo -> core battle sheets
    asep_hd = slice_strip(os.path.join(BATTLE_DIR, "asep_hd_combo.png"), 80, 64)
    a_idle = fit_pose_to_frame(asep_hd[0], 64, 64, target_h=50, max_w=52)
    a_atk1 = fit_pose_to_frame(asep_hd[1], 64, 64, target_h=50, max_w=60)
    a_atk2 = fit_pose_to_frame(asep_hd[2], 64, 64, target_h=52, max_w=60)
    a_atk3 = fit_pose_to_frame(asep_hd[3], 64, 64, target_h=54, max_w=60)
    a_parry = fit_pose_to_frame(asep_hd[4], 64, 64, target_h=50, max_w=54)
    a_run = fit_pose_to_frame(asep_hd[5], 64, 64, target_h=48, max_w=58)

    save_strip("asep_idle_battle", make_idle_cycle(a_idle, 8, 12))
    save_strip("asep_atk1", make_slash_cycle(a_idle, a_atk1, 8, shadow_rx=13))
    save_strip("asep_atk2", make_slash_cycle(a_atk1, a_atk2, 8, shadow_rx=13))
    save_strip("asep_atk3", make_slash_cycle(a_atk2, a_atk3, 10, shadow_rx=14))
    save_strip("asep_parry", make_tremble_cycle(a_parry, 8, 12))
    save_strip("asep_run", make_run_cycle(a_run, 8, 12))
    save_strip("asep_p3_death", make_collapse_cycle(a_idle, a_death, 8, 14))
    save_strip("asep_down", make_collapse_cycle(a_idle, a_death, 5, 14))

    # 5. Raphael HD Attacks -> core boss sheets
    raph_hd = slice_strip(os.path.join(BATTLE_DIR, "raphael_hd_attacks.png"), 96, 64)
    r_p1_idle = fit_pose_to_frame(raph_hd[0], 80, 64, target_h=55, max_w=64)
    r_p1_wind = fit_pose_to_frame(raph_hd[1], 80, 64, target_h=56, max_w=72)
    r_p1_cleave = fit_pose_to_frame(raph_hd[2], 80, 64, target_h=56, max_w=76)
    r_p2_lunge = fit_pose_to_frame(raph_hd[3], 80, 64, target_h=52, max_w=76, flip_x=False)
    r_p2_slam = fit_pose_to_frame(raph_hd[4], 80, 64, target_h=56, max_w=76)
    r_p2_down = fit_pose_to_frame(raph_hd[5], 80, 64, target_h=44, max_w=70)

    save_strip("raphael_p1_idle", make_idle_cycle(r_p1_idle, 8, 15))
    save_strip("raphael_p1_cleave", make_slash_cycle(r_p1_wind, r_p1_cleave, 8, shadow_rx=16))
    save_strip("raphael_p2_lunge", make_slash_cycle(r_p1_wind, r_p2_lunge, 8, shadow_rx=16))
    save_strip("raphael_p2_slam", make_slash_cycle(r_p1_wind, r_p2_slam, 10, shadow_rx=16))
    save_strip("raphael_p2_down", make_idle_cycle(r_p2_down, 5, 16))
    save_strip("raphael_p3_death", make_collapse_cycle(r_p2_down, r_death, 6, 18))

    # 6. Battle Extra (Asep dash/riposte/hurt + Raphael frenzy/stagger/combo1)
    extra_clean = remove_solid_bg(
        Image.open(os.path.join(ARTIFACT_DIR, "raw_battle_extra_v3_1796934680405.jpg")),
        tolerance=9,
    )
    extra_cuts = [(0, 443), (443, 628), (668, 1015), (1015, extra_clean.width)]
    battle_extra = []
    for x0, x1 in extra_cuts:
        sub = extra_clean.crop((x0, 0, x1, extra_clean.height))
        bbox = sub.getbbox()
        if not bbox:
            raise RuntimeError(f"Empty crop in battle_extra {(x0, x1)}")
        battle_extra.append(sub.crop(bbox))
    print(f"raw_battle_extra_v3_1796934680405.jpg: sliced 4 poses -> {[p.size for p in battle_extra]}")
    a_dash = fit_pose_to_frame(battle_extra[0], 64, 64, target_h=46, max_w=60)
    a_hurt = fit_pose_to_frame(battle_extra[1], 64, 64, target_h=48, max_w=56)
    r_frenzy = fit_pose_to_frame(battle_extra[2], 80, 64, target_h=52, max_w=76, flip_x=True)
    r_stagger = fit_pose_to_frame(battle_extra[3], 80, 64, target_h=52, max_w=70, flip_x=True)

    save_strip("asep_dash", make_run_cycle(a_dash, 8, 13))
    save_strip("asep_riposte", make_slash_cycle(a_parry, a_dash, 8, shadow_rx=13))
    save_strip("asep_hurt", make_tremble_cycle(a_hurt, 6, 12))
    save_strip("asep_special", make_slash_cycle(a_idle, a_atk3, 12, shadow_rx=14))
    save_strip("raphael_p2_combo1", make_slash_cycle(r_stagger, r_frenzy, 8, shadow_rx=16))
    save_strip("raphael_p3_frenzy", make_slash_cycle(r_p2_lunge, r_frenzy, 12, shadow_rx=17))
    save_strip("raphael_p2_stagger", make_tremble_cycle(r_stagger, 6, 15))
    save_strip("raphael_p3_leap", make_slash_cycle(r_stagger, r_p2_slam, 10, shadow_rx=16))

    # 7. Unmasked Raphael Idle from ref_raphael_unmasked.png (left pose)
    ref_raph_raw = Image.open(os.path.join("src", "assets", "sprites", "refs", "ref_raphael_unmasked.png"))
    ref_raph_clean = remove_solid_bg(ref_raph_raw, tolerance=9)
    ref_raph_poses = extract_horizontal_poses(ref_raph_clean, min_gap=8, min_width=40, expected_count=2)
    r_p2_idle = fit_pose_to_frame(ref_raph_poses[0], 80, 64, target_h=54, max_w=72, flip_x=True)
    save_strip("raphael_p2_idle", make_idle_cycle(r_p2_idle, 8, 16))

    print("Core sprite upgrade complete!")


if __name__ == "__main__":
    main()
