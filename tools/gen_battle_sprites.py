"""
Deterministic pixel-art battle sprite sheet generator for Kisah Asep.
Generates crisp 1-pixel outlined, palette-matched horizontal sprite sheets in
src/assets/sprites/battle/ for Asep (64x64, Katana ZERO agile style) and
Brama Phase 1 & Phase 2 (80x64, Blasphemous heavy/intimidating style).
"""

import datetime
import math
import os
from PIL import Image, ImageDraw

OUT_DIR = os.path.join("src", "assets", "sprites", "battle")
os.makedirs(OUT_DIR, exist_ok=True)
# Tahap 2: QA report output (dev-only file, never shipped with the game assets).
QA_REPORT_PATH = os.path.join("tools", "qa_report.txt")

# ------------------------------------------------------------------ Palettes
# Sampled & 4-tone expanded from Master Pixel References (Katana ZERO + Sea of Stars style):
# src/assets/sprites/refs/ref_asep.png, ref_surni.png, ref_brama_helm.png, ref_brama_unmasked.png

ASEP_PAL = {
    "outline": (22, 19, 32, 255),
    "hair": (26, 25, 36, 255),
    "hair_hi": (56, 58, 78, 255),
    "hair_rim": (86, 94, 118, 255),
    "skin": (235, 184, 142, 255),
    "skin_hi": (250, 210, 174, 255),
    "skin_sh": (188, 132, 94, 255),
    "glass_frame": (18, 18, 26, 255),
    "glass_lens": (168, 224, 252, 255),
    "tunic": (46, 68, 112, 255),
    "tunic_hi": (68, 97, 148, 255),
    "tunic_rim": (106, 144, 196, 255),
    "tunic_sh": (31, 45, 79, 255),
    "leather": (102, 65, 43, 255),
    "leather_hi": (142, 93, 60, 255),
    "leather_sh": (64, 39, 27, 255),
    "buckle": (228, 184, 92, 255),
    "batik": (158, 108, 52, 255),
    "batik_hi": (196, 146, 72, 255),
    "batik_sh": (104, 66, 36, 255),
    "batik_dot": (236, 198, 112, 255),
    "sash": (38, 42, 54, 255),
    "sash_hi": (60, 66, 82, 255),
    "pants": (34, 39, 54, 255),
    "pants_hi": (52, 60, 82, 255),
    "boots": (92, 58, 38, 255),
    "boots_hi": (128, 84, 54, 255),
    "blade": (204, 224, 240, 255),
    "blade_hi": (250, 254, 255, 255),
    "blade_sh": (122, 144, 174, 255),
    "hilt": (214, 168, 78, 255),
    "scab": (52, 38, 44, 255),
    "scab_hi": (84, 62, 68, 255),
}

BRAMA_PAL = {
    "outline": (20, 13, 24, 255),
    "armor_red": (118, 26, 46, 255),
    "armor_red_hi": (166, 38, 62, 255),
    "armor_red_sh": (70, 18, 32, 255),
    "armor_dark": (33, 28, 40, 255),
    "armor_dark_hi": (56, 48, 66, 255),
    "armor_dark_rim": (88, 76, 100, 255),
    "gold": (198, 146, 62, 255),
    "gold_hi": (248, 212, 118, 255),
    "gold_sh": (132, 92, 38, 255),
    "cape": (34, 16, 26, 255),
    "cape_hi": (64, 24, 40, 255),
    "cape_inner": (124, 24, 44, 255),
    "skin": (206, 146, 104, 255),
    "skin_hi": (232, 174, 130, 255),
    "skin_sh": (154, 102, 72, 255),
    "hair": (20, 18, 28, 255),
    "hair_hi": (52, 48, 68, 255),
    "eye_p2": (255, 68, 82, 255),
    "eye_p2_core": (255, 224, 220, 255),
    "blade": (192, 206, 226, 255),
    "blade_hi": (250, 252, 255, 255),
    "blade_sh": (118, 130, 156, 255),
    "blade_p2": (242, 66, 82, 255),
    "blade_p2_core": (255, 232, 228, 255),
}

SURNI_PAL = {
    "outline": (34, 22, 38, 255),
    "hair": (28, 24, 36, 255),
    "hair_hi": (64, 58, 82, 255),
    "skin": (248, 214, 188, 255),
    "skin_hi": (255, 234, 214, 255),
    "skin_sh": (210, 162, 134, 255),
    "blush": (236, 142, 148, 255),
    "kebaya": (238, 228, 210, 255),
    "kebaya_hi": (252, 246, 234, 255),
    "kebaya_sh": (204, 190, 170, 255),
    "shawl": (222, 178, 204, 255),
    "shawl_hi": (246, 220, 234, 255),
    "shawl_sh": (176, 134, 162, 255),
    "batik": (148, 100, 58, 255),
    "batik_hi": (186, 134, 76, 255),
    "batik_sh": (102, 66, 42, 255),
    "gold": (198, 150, 68, 255),
    "gold_hi": (246, 212, 118, 255),
    "blood": (174, 24, 42, 255),
    "blood_dark": (118, 14, 28, 255),
    "shadow": (14, 10, 20, 110),
}

SURNI_WEDDING_PAL = {
    **SURNI_PAL,
    "kebaya": (246, 244, 240, 255),
    "kebaya_hi": (255, 255, 255, 255),
    "kebaya_sh": (212, 208, 202, 255),
    "shawl": (240, 202, 214, 255),
    "shawl_hi": (254, 232, 240, 255),
    "shawl_sh": (196, 152, 168, 255),
    "batik": (236, 231, 220, 255),
    "batik_hi": (252, 249, 242, 255),
    "batik_sh": (190, 182, 168, 255),
    "jasmine": (255, 252, 244, 255),
}

ELIT_PAL = {
    "outline": (22, 16, 26, 255),
    "armor_red": (116, 28, 42, 255),
    "armor_red_hi": (158, 42, 58, 255),
    "armor_red_sh": (72, 18, 28, 255),
    "iron": (44, 42, 56, 255),
    "iron_hi": (72, 70, 90, 255),
    "iron_sh": (28, 26, 36, 255),
    "gold": (196, 148, 66, 255),
    "gold_hi": (242, 204, 116, 255),
    "wood": (112, 72, 44, 255),
    "wood_hi": (148, 98, 62, 255),
    "blade": (202, 216, 234, 255),
    "blade_hi": (250, 252, 255, 255),
    "blade_sh": (124, 138, 162, 255),
    "tassel": (192, 34, 48, 255),
    "tassel_hi": (236, 68, 82, 255),
}


# ------------------------------------------------------------------ Sheet Manifest
# Single source of truth for sprite-sheet dimensions & playback timing.
#
# Every sheet emitted by save_sheet() MUST be declared in SHEET_MANIFEST. The
# manifest drives save_sheet() validation and is mirrored to the generated
# TypeScript module src/game/battleSheetMeta.ts so gameplay never has to
# hardcode frame dimensions/timing again.
#
# Tuple layout: (frame_w, frame_h, frame_count, fps, loop, facing)
#   - Asep / Surni / NPC  : 64x64
#   - Brama / Elite / Cat : 80x64
#   - Duo romance sheets  : 96x64
#   - Mutual impale clash : 112x64
# baseline_y is the logical foot line used by add_ground_shadow() (y = 61).
_MANIFEST_SEED = {
    "asep_idle_battle": (64, 64, 8, 8.0, True, "right"),
    "asep_explore_idle": (64, 64, 8, 8.0, True, "right"),
    "asep_scuba_dance": (64, 64, 16, 8.67, True, "front"),
    "asep_explore_walk": (64, 64, 8, 8.0, True, "right"),
    "asep_draw": (64, 64, 6, 12.0, False, "right"),
    "asep_unarmed_idle": (64, 64, 4, 8.0, True, "right"),
    "asep_drop_golok": (64, 64, 8, 12.0, False, "right"),
    "asep_turn_shock": (64, 64, 4, 12.0, False, "right"),
    "asep_unarmed_walk": (64, 64, 8, 8.0, True, "right"),
    "asep_unarmed_pause": (64, 64, 6, 8.0, True, "right"),
    "asep_unarmed_walk_resolve": (64, 64, 8, 8.0, True, "right"),
    "asep_gaze_castle": (64, 64, 4, 12.0, False, "right"),
    "asep_hill_walk": (64, 64, 6, 8.0, True, "right"),
    "asep_hill_walk_front": (64, 64, 6, 8.0, True, "front"),
    "asep_sprint_swing": (64, 64, 6, 12.0, False, "right"),
    "asep_run": (64, 64, 8, 8.0, True, "right"),
    "asep_atk1": (64, 64, 8, 12.0, False, "right"),
    "asep_atk2": (64, 64, 8, 12.0, False, "right"),
    "asep_atk3": (64, 64, 10, 12.0, False, "right"),
    "asep_dash": (64, 64, 8, 12.0, False, "right"),
    "asep_parry": (64, 64, 8, 12.0, False, "right"),
    "asep_riposte": (64, 64, 8, 12.0, False, "right"),
    "asep_special": (64, 64, 12, 12.0, False, "right"),
    "asep_hurt": (64, 64, 6, 12.0, False, "right"),
    "asep_down": (64, 64, 5, 12.0, False, "right"),
    "asep_kneel": (64, 64, 6, 12.0, False, "right"),
    "asep_pickup_parry": (64, 64, 7, 12.0, False, "right"),
    "asep_p3_clash": (64, 64, 6, 12.0, False, "right"),
    "asep_p3_death": (64, 64, 8, 12.0, False, "right"),
    "asep_p3_idle": (64, 64, 8, 8.0, True, "right"),
    "asep_p3_critical_idle": (64, 64, 8, 8.0, True, "right"),
    "asep_p3_atk4": (64, 64, 8, 12.0, False, "right"),
    "asep_p3_followup": (64, 64, 7, 12.0, False, "right"),
    "asep_p3_ult_duka": (64, 64, 10, 12.0, False, "right"),
    "asep_skill_kilat": (64, 64, 10, 12.0, False, "right"),
    "asep_skill_wave": (64, 64, 8, 12.0, False, "right"),
    "asep_ult_surya": (64, 64, 14, 12.0, False, "right"),
    "asep_wedding_guard": (64, 64, 8, 8.0, True, "right"),
    "asep_wedding_breach_slash": (64, 64, 8, 12.0, False, "right"),
    "asep_wedding_clash": (64, 64, 10, 12.0, False, "right"),
    "asep_wedding_rush": (64, 64, 8, 12.0, False, "right"),
    "asep_wedding_multipary": (64, 64, 8, 12.0, False, "right"),
    "asep_wedding_run_lower": (64, 64, 8, 8.0, True, "right"),
    "asep_wedding_run": (64, 64, 6, 8.0, True, "right"),
    "asep_wedding_turn_shock": (64, 64, 4, 12.0, False, "right"),
    "asep_wedding_death": (64, 64, 8, 12.0, False, "right"),
    "brama_p1_idle": (80, 64, 8, 8.0, True, "right"),
    "brama_p1_walk": (80, 64, 8, 8.0, True, "right"),
    "brama_p1_cleave": (80, 64, 8, 12.0, False, "right"),
    "brama_p1_stagger": (80, 64, 6, 12.0, False, "right"),
    "brama_p2_idle": (80, 64, 8, 8.0, True, "right"),
    "brama_p2_walk": (80, 64, 8, 8.0, True, "right"),
    "brama_p2_combo1": (80, 64, 8, 12.0, False, "right"),
    "brama_p2_combo2": (80, 64, 8, 12.0, False, "right"),
    "brama_p2_slam": (80, 64, 10, 12.0, False, "right"),
    "brama_p2_lunge": (80, 64, 8, 12.0, False, "right"),
    "brama_p2_down": (80, 64, 5, 12.0, False, "right"),
    "brama_p2_stagger": (80, 64, 6, 12.0, False, "right"),
    "brama_p2_enrage": (80, 64, 6, 12.0, False, "right"),
    "brama_p3_pickup": (80, 64, 8, 12.0, False, "right"),
    "brama_p3_leap": (80, 64, 10, 12.0, False, "right"),
    "brama_p3_frenzy": (80, 64, 12, 12.0, False, "right"),
    "brama_skill_crescent": (80, 64, 8, 12.0, False, "right"),
    "brama_skill_eruption": (80, 64, 10, 12.0, False, "right"),
    "brama_ult_eclipse": (80, 64, 14, 12.0, False, "right"),
    "brama_p3_death": (80, 64, 6, 12.0, False, "right"),
    "brama_p3_idle": (80, 64, 8, 8.0, True, "right"),
    "brama_p3_drag": (80, 64, 8, 12.0, False, "right"),
    "brama_p3_slam_chain": (80, 64, 8, 12.0, False, "right"),
    "brama_p3_desperation": (80, 64, 10, 12.0, False, "right"),
    "brama_unarmed_rise": (80, 64, 8, 12.0, False, "right"),
    "brama_injured_walk": (80, 64, 6, 8.0, True, "right"),
    "brama_arrest_struggle": (80, 64, 8, 8.0, True, "right"),
    "brama_arrest_escort": (80, 64, 6, 8.0, True, "right"),
    "brama_surni_hug": (96, 64, 12, 12.0, False, "right"),
    "brama_wedding_idle": (80, 64, 8, 8.0, True, "right"),
    "brama_wedding_cleave": (80, 64, 8, 12.0, False, "right"),
    "brama_wedding_clash": (80, 64, 8, 12.0, False, "right"),
    "brama_wedding_arrogant": (80, 64, 8, 12.0, False, "right"),
    "brama_wedding_crown_clash": (80, 64, 8, 12.0, False, "right"),
    "brama_wedding_unmasked_idle": (80, 64, 8, 8.0, True, "right"),
    "brama_wedding_frenzy": (80, 64, 8, 12.0, False, "right"),
    "brama_wedding_rabid": (80, 64, 8, 12.0, False, "right"),
    "brama_wedding_kneel_stagger": (80, 64, 6, 12.0, False, "right"),
    "brama_wedding_kneel_turn": (80, 64, 4, 12.0, False, "right"),
    "brama_wedding_ambush": (80, 64, 8, 12.0, False, "right"),
    "brama_wedding_stomp": (80, 64, 6, 12.0, False, "right"),
    "surni_idle_battle": (64, 64, 8, 8.0, True, "right"),
    "surni_scuba_dance": (64, 64, 16, 8.67, True, "front"),
    "cat_scuba_bubble": (80, 64, 16, 8.67, True, "front"),
    "surni_run": (64, 64, 8, 8.0, True, "right"),
    "surni_down": (64, 64, 6, 12.0, False, "right"),
    "surni_intercept": (64, 64, 6, 12.0, False, "right"),
    "surni_dying": (64, 64, 6, 12.0, False, "right"),
    "surni_kneel_cry": (64, 64, 8, 12.0, False, "right"),
    "surni_stand_cry": (64, 64, 8, 12.0, False, "right"),
    "surni_wedding_idle": (64, 64, 8, 8.0, True, "right"),
    "surni_wedding_scream": (64, 64, 6, 12.0, False, "right"),
    "surni_wedding_run": (64, 64, 8, 8.0, True, "right"),
    "surni_wedding_kneel_cry": (64, 64, 8, 12.0, False, "right"),
    "pengawal_elit_idle": (80, 64, 8, 8.0, True, "right"),
    "pengawal_elit_windup": (80, 64, 8, 12.0, False, "right"),
    "pengawal_elit_thrust": (80, 64, 8, 12.0, False, "right"),
    "pengawal_elit_stagger": (80, 64, 6, 12.0, False, "right"),
    "pengawal_elit_down": (80, 64, 5, 12.0, False, "right"),
    "pengawal_elit_walk": (80, 64, 8, 8.0, True, "right"),
    "warga_idle": (64, 64, 8, 8.0, True, "right"),
    "penjaga_idle": (64, 64, 8, 8.0, True, "right"),
    "penjaga_walk": (64, 64, 8, 8.0, True, "right"),
    "penjaga_grab": (64, 64, 4, 12.0, False, "right"),
    "pelayan_idle": (64, 64, 8, 8.0, True, "right"),
    "bangsawan_pria_idle": (64, 64, 8, 8.0, True, "right"),
    "bangsawan_wanita_idle": (64, 64, 8, 8.0, True, "right"),
    "bangsawan_pria_shock": (64, 64, 8, 8.0, True, "right"),
    "bangsawan_wanita_shock": (64, 64, 8, 8.0, True, "right"),
    "asep_surni_reunion": (96, 64, 10, 12.0, False, "right"),
    "asep_surni_dawn_romance": (96, 64, 12, 12.0, False, "right"),
    "asep_surni_kiss": (96, 64, 12, 8.0, True, "right"),
    "mutual_impale_clash": (112, 64, 8, 12.0, False, "right"),
}

# Optional musical timing (beats per minute) for musically-synced loops.
_SHEET_BPM_OVERRIDES = {
    "asep_scuba_dance": 130.0,
    "surni_scuba_dance": 130.0,
    "cat_scuba_bubble": 130.0,
}

# Tahap 2 (validator keras): sheet yang boleh menyentuh tepi kanvas top/left/right.
# Nilai per sisi: "all" (semua frame) atau daftar index frame yang disengaja.
# Bottom selalu diabaikan (baseline tanah y=61). Sisanya = AssertionError.
#
# === UTANG FRAMING (Tahap 1b, ditunda user) ===
# 187 kontak tepi di 39 sheet, semuanya berasal dari BADAN/PEDANG menembus
# kanvas 64/80px (pauldron, lengan, rambut, tip pedang) - BUKAN FX, karena
# smear/spark/debris/speed-line/aura sudah di-auto-fit di Tahap 1.
# Daftar ini LEDGER utang, bukan tanda aman:
#   - frame BARU yang menyentuh tepi -> AssertionError (regresi tetap ketangkap);
#   - setiap entri WAJIB dihapus begitu framing sheet itu beres;
#   - progres terlihat di tools/qa_report.txt (baris `allow` per sheet).
_ALLOW_EDGE_OVERRIDES: dict[str, dict[str, object]] = {
    "asep_atk1": {"left": [1], "right": [2, 3, 4, 5]},
    "asep_atk3": {"right": [3, 4, 5, 7]},
    "asep_riposte": {"right": [1, 2, 3, 4, 5]},
    "asep_special": {"right": [1, 3, 5, 8, 9, 10], "top": [7]},
    "asep_p3_clash": {"right": [2, 3, 4]},
    "asep_p3_atk4": {"right": [3, 4]},
    "asep_p3_followup": {"right": [1, 2, 5]},
    "asep_p3_ult_duka": {"right": [1, 4, 6, 8]},
    "asep_skill_kilat": {"right": [4, 6, 7]},
    "asep_skill_wave": {"right": [2, 3]},
    "asep_ult_surya": {"right": [4, 6, 8, 10, 11, 12]},
    "asep_wedding_breach_slash": {"right": [1, 2, 5]},
    "asep_wedding_clash": {"right": [4, 5, 7, 8, 9]},
    "asep_wedding_rush": {"top": [2], "right": [3, 4]},
    "asep_wedding_multipary": {"right": [5, 6, 7]},
    "brama_p1_cleave": {"left": [1], "right": [3, 4, 5, 6]},
    # Brama melompat/koreng keluar atas kanvas memang disengaja (dramatic exit).
    "brama_p1_stagger": {"top": [0, 1, 2]},
    "brama_p2_combo1": {"left": [1], "right": [3, 4, 5, 6]},
    "brama_p2_combo2": {"top": [3, 4, 5], "right": [6]},
    "brama_p2_slam": {"top": [0, 1, 2], "right": [3, 4, 5, 6, 7, 8]},
    "brama_p2_lunge": {"right": [3, 4, 5, 6]},
    "brama_p2_stagger": {"top": [0, 1, 2]},
    "brama_p3_pickup": {"right": [4, 5]},
    "brama_p3_leap": {"top": [3, 4], "right": [5, 6, 7, 8, 9]},
    "brama_p3_frenzy": {"right": [1, 2, 7, 8, 9, 10], "top": [4, 5]},
    "brama_skill_crescent": {"left": [1], "right": [3, 4, 5, 6], "top": [4]},
    "brama_skill_eruption": {"top": [0, 1, 2]},
    "brama_ult_eclipse": {"right": [4, 5, 7, 8, 11, 12], "top": [6, 10], "left": [10]},
    "brama_p3_drag": {"top": [4, 5]},
    "brama_p3_slam_chain": {"top": [1, 2, 4], "right": [3, 5]},
    "brama_p3_desperation": {"top": [0, 1, 4, 5, 6, 7], "right": [2, 3, 8]},
    "brama_wedding_cleave": {"left": [1], "right": [3, 4, 5, 6, 7]},
    "brama_wedding_clash": {"right": [2, 3, 4, 5, 6, 7]},
    "brama_wedding_arrogant": {"right": [3, 4, 5, 6]},
    "brama_wedding_crown_clash": {"right": [2, 3, 4, 5, 6, 7]},
    "brama_wedding_frenzy": {"left": [0], "right": [1, 2, 6, 7], "top": [3, 4]},
    "brama_wedding_rabid": {"left": [0], "right": [1, 2, 3, 6, 7], "top": [2, 4]},
    "brama_wedding_ambush": {"left": [0], "right": [3, 4, 5]},
    "pengawal_elit_thrust": {"right": [1, 2, 3, 4]},
}


def _character_for(name: str) -> str:
    if name in ("asep_surni_reunion", "asep_surni_dawn_romance", "asep_surni_kiss"):
        return "asep_surni"
    if name == "brama_surni_hug":
        return "brama_surni"
    if name == "mutual_impale_clash":
        return "asep_brama"
    if name == "cat_scuba_bubble":
        return "cat"
    if name.startswith("pengawal_elit"):
        return "pengawal_elit"
    if name.startswith("asep"):
        return "asep"
    if name.startswith("brama"):
        return "brama"
    if name.startswith("surni"):
        return "surni"
    if name.startswith("penjaga"):
        return "penjaga"
    if name.startswith("bangsawan"):
        return "bangsawan"
    if name.startswith("warga"):
        return "warga"
    if name.startswith("pelayan"):
        return "pelayan"
    return "npc"


def _palette_for(name: str, character: str) -> str:
    if character == "surni" and "wedding" in name:
        return "SURNI_WEDDING_PAL"
    return {
        "asep": "ASEP_PAL",
        "brama": "BRAMA_PAL",
        "surni": "SURNI_PAL",
        "pengawal_elit": "ELIT_PAL",
        "asep_surni": "ASEP_PAL+SURNI_PAL",
        "brama_surni": "BRAMA_PAL+SURNI_PAL",
        "asep_brama": "ASEP_PAL+BRAMA_PAL",
        "cat": "ASEP_PAL+SURNI_PAL",
    }.get(character, "NPC_PAL")


def _builder_for(name: str) -> str:
    if name.startswith("pengawal_elit"):
        return "build_pengawal_elit_sheets"
    if (
        name.startswith("asep_surni")
        or name.startswith("warga")
        or name.startswith("penjaga")
        or name.startswith("pelayan")
        or name.startswith("bangsawan")
        or name == "mutual_impale_clash"
    ):
        return "build_npc_sheets"
    if name.startswith("asep"):
        return "build_asep_sheets"
    if name.startswith("brama"):
        return "build_brama_sheets"
    if name.startswith("surni") or name == "cat_scuba_bubble":
        return "build_surni_sheets"
    return "build_npc_sheets"


def _build_sheet_manifest() -> dict[str, dict]:
    manifest: dict[str, dict] = {}
    for name, (fw, fh, count, fps, loop, facing) in _MANIFEST_SEED.items():
        character = _character_for(name)
        manifest[name] = {
            "name": name,
            "character": character,
            "frame_w": fw,
            "frame_h": fh,
            "frame_count": count,
            "fps": fps,
            "bpm": _SHEET_BPM_OVERRIDES.get(name),
            "loop": loop,
            "baseline_y": 61,
            "anchor_x": fw // 2,
            "facing": facing,
            "palette": _palette_for(name, character),
            "builder": _builder_for(name),
            "allow_edge": {s: list(v) if isinstance(v, list) else v
                           for s, v in _ALLOW_EDGE_OVERRIDES.get(name, {}).items()},
        }
    return manifest


SHEET_MANIFEST: dict[str, dict] = _build_sheet_manifest()


# ------------------------------------------------------------------ Drawing helpers

def add_outline(img: Image.Image, outline_color=(20, 16, 28, 255)) -> Image.Image:
    """
    Sea of Stars / Katana ZERO colored selective 1px outline:
    Computes a rich, hue-shifted darkened border color from adjacent opaque pixels
    blended with the base outline tint so sprites feel lush instead of harsh flat black.
    """
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    br, bg, bb = outline_color[0], outline_color[1], outline_color[2]
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                r_sum = g_sum = b_sum = cnt = 0
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        px = src[nx, ny]
                        if px[3] > 200:
                            r_sum += px[0]
                            g_sum += px[1]
                            b_sum += px[2]
                            cnt += 1
                if cnt > 0:
                    ar = r_sum / cnt
                    ag = g_sum / cnt
                    ab = b_sum / cnt
                    # Darken & subtly hue-shift toward cool plum/indigo shadow
                    cr = max(12, min(72, int(ar * 0.24 + br * 0.58)))
                    cg = max(10, min(64, int(ag * 0.20 + bg * 0.56)))
                    cb = max(16, min(86, int(ab * 0.26 + bb * 0.64)))
                    dst[x, y] = (cr, cg, cb, 255)
    return out


def draw_thick_line(draw: ImageDraw.ImageDraw, p0, p1, width: int, color):
    x0, y0 = p0
    x1, y1 = p1
    steps = max(1, int(math.hypot(x1 - x0, y1 - y0) * 2))
    r = width / 2.0
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        ix, iy = int(round(x)), int(round(y))
        if width <= 1:
            draw.point((ix, iy), fill=color)
        elif width == 2:
            draw.rectangle([ix - 1, iy - 1, ix, iy], fill=color)
        else:
            ri = int(round(r))
            draw.rectangle([ix - ri, iy - ri, ix + ri - 1, iy + ri - 1], fill=color)


def draw_poly_limb(draw: ImageDraw.ImageDraw, p0, p1, thickness: float, color, hi_color=None):
    x0, y0 = p0
    x1, y1 = p1
    dx, dy = x1 - x0, y1 - y0
    length = math.hypot(dx, dy)
    if length < 0.01:
        r = max(1, int(thickness / 2))
        draw.rectangle([int(x0 - r), int(y0 - r), int(x0 + r), int(y0 + r)], fill=color)
        return
    nx, ny = -dy / length * (thickness / 2.0), dx / length * (thickness / 2.0)
    pts = [
        (round(x0 + nx), round(y0 + ny)),
        (round(x1 + nx), round(y1 + ny)),
        (round(x1 - nx), round(y1 - ny)),
        (round(x0 - nx), round(y0 - ny)),
    ]
    draw.polygon(pts, fill=color)
    if hi_color:
        draw.line([(round(x0 + nx * 0.4), round(y0 + ny * 0.4)), (round(x1 + nx * 0.4), round(y1 + ny * 0.4))], fill=hi_color, width=1)


def draw_smear_arc(
    img: Image.Image,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    start_deg: float,
    end_deg: float,
    thickness: float,
    outer_col,
    core_col,
    steps: int = 40,
    rim_col=None,
):
    """Draws a Katana ZERO multi-layered pixel-art smear arc with trailing velocity streaks & sparks.

    A hard 1px rim is stamped behind the smear so the effect reads as part of the
    same pixel-art world as the sprites (dark outline) instead of a pale sticker.
    Derived from the outer colour when no explicit rim is supplied.

    Auto-fit (Tahap 1): every band point (rim/outer/core/streak) is measured
    before compositing and shrunk about the pivot (cx, cy) — pivot clamped first,
    then radial scale — until the whole effect fits inside the frame with a 1px
    margin. Final point clamping guarantees nothing is silently cut by the edge.
    """
    if rim_col is None:
        rim_alpha = min(255, int(outer_col[3] * 0.95))
        rim_col = (
            int(outer_col[0] * 0.24),
            int(outer_col[1] * 0.24),
            int(outer_col[2] * 0.24),
            rim_alpha,
        )

    fw, fh = img.size
    margin = 1

    def _build(cx, cy, rx, ry, thickness):
        pts_rim_outer = []
        pts_rim_inner = []
        pts_outer = []
        pts_inner = []
        core_outer = []
        core_inner = []
        streak_pts = []
        for i in range(steps + 1):
            u = i / steps
            ang = math.radians(start_deg + (end_deg - start_deg) * u)
            # Taper: razor-thin tail (u=0), thickest near leading edge (u=0.80), sharp point at tip (u=1)
            taper = math.sin(min(1.0, u * 1.15) * math.pi) if u < 0.92 else (1.0 - u) / 0.08
            w = max(0.8, thickness * (0.12 + 0.88 * taper))
            ox = cx + math.cos(ang) * (rx + w * 0.55)
            oy = cy + math.sin(ang) * (ry + w * 0.55)
            ix = cx + math.cos(ang) * max(2, rx - w * 0.45)
            iy = cy + math.sin(ang) * max(2, ry - w * 0.45)
            pts_outer.append((round(ox), round(oy)))
            pts_inner.append((round(ix), round(iy)))

            # Hard pixel rim, 1px larger on both sides of the band
            rim_w = w + 2.6
            rox = cx + math.cos(ang) * (rx + rim_w * 0.55)
            roy = cy + math.sin(ang) * (ry + rim_w * 0.55)
            rix = cx + math.cos(ang) * max(2, rx - rim_w * 0.45)
            riy = cy + math.sin(ang) * max(2, ry - rim_w * 0.45)
            pts_rim_outer.append((round(rox), round(roy)))
            pts_rim_inner.append((round(rix), round(riy)))

            # Leading-edge shifted bright core
            cw = w * 0.45
            cox = cx + math.cos(ang) * (rx + w * 0.48)
            coy = cy + math.sin(ang) * (ry + w * 0.48)
            cix = cx + math.cos(ang) * max(2, rx + w * 0.48 - cw)
            ciy = cy + math.sin(ang) * max(2, ry + w * 0.48 - cw)
            core_outer.append((round(cox), round(coy)))
            core_inner.append((round(cix), round(ciy)))

            if 0.15 <= u <= 0.85:
                sx = cx + math.cos(ang) * (rx + w * 0.85)
                sy = cy + math.sin(ang) * (ry + w * 0.85)
                streak_pts.append((round(sx), round(sy)))
        return (
            pts_rim_outer,
            pts_rim_inner,
            pts_outer,
            pts_inner,
            core_outer,
            core_inner,
            streak_pts,
        )

    def _clamp(pts):
        return [
            (
                min(max(p[0], margin), fw - 1 - margin),
                min(max(p[1], margin), fh - 1 - margin),
            )
            for p in pts
        ]

    # --- Auto-fit loop: pivot clamp -> radial shrink -> repeat, then hard clamp.
    groups = _build(cx, cy, rx, ry, thickness)
    for _ in range(4):
        xs = [p[0] for g in groups for p in g]
        ys = [p[1] for g in groups for p in g]
        if not xs:
            break
        ncx = min(max(cx, margin), fw - 1 - margin)
        ncy = min(max(cy, margin), fh - 1 - margin)
        if (ncx, ncy) != (cx, cy):
            cx, cy = float(ncx), float(ncy)
            groups = _build(cx, cy, rx, ry, thickness)
            continue
        ratios = [
            avail / need
            for need, avail in (
                (cx - min(xs), cx - margin),
                (max(xs) - cx, (fw - 1 - margin) - cx),
                (cy - min(ys), cy - margin),
                (max(ys) - cy, (fh - 1 - margin) - cy),
            )
            if need > 0
        ]
        scale = min([1.0] + ratios)
        if scale >= 1.0:
            break
        step = max(0.2, scale)
        rx *= step
        ry *= step
        thickness *= step
        groups = _build(cx, cy, rx, ry, thickness)

    (
        pts_rim_outer,
        pts_rim_inner,
        pts_outer,
        pts_inner,
        core_outer,
        core_inner,
        streak_pts,
    ) = _build(cx, cy, rx, ry, thickness)
    pts_rim_outer, pts_rim_inner = _clamp(pts_rim_outer), _clamp(pts_rim_inner)
    pts_outer, pts_inner = _clamp(pts_outer), _clamp(pts_inner)
    core_outer, core_inner = _clamp(core_outer), _clamp(core_inner)
    streak_pts = _clamp(streak_pts)

    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rim_poly = pts_rim_outer + list(reversed(pts_rim_inner))
    if len(rim_poly) >= 3:
        d.polygon(rim_poly, fill=rim_col)
    poly = pts_outer + list(reversed(pts_inner))
    if len(poly) >= 3:
        d.polygon(poly, fill=outer_col)
    cpoly = core_outer + list(reversed(core_inner))
    if len(cpoly) >= 3:
        d.polygon(cpoly, fill=core_col)

    # Secondary thin Katana ZERO outer speed-streak & spark flecks
    if len(streak_pts) >= 4:
        streak_col = (outer_col[0], outer_col[1], outer_col[2], min(255, int(outer_col[3] * 0.72)))
        d.line(streak_pts[::2], fill=streak_col, width=1)
        for idx in (len(streak_pts) // 3, (2 * len(streak_pts)) // 3, len(streak_pts) - 1):
            px, py = streak_pts[idx]
            d.point((px, py), fill=core_col)

    img.alpha_composite(layer)


def _spark_rng(seed: int, i: int, salt: float = 0.0) -> float:
    """Deterministic pseudo-random in [0,1) for spark/stone scattering (no RNG drift)."""
    h = math.sin(seed * 12.9898 + i * 78.233 + salt) * 43758.5453
    return h - math.floor(h)


def draw_spark_burst(img: Image.Image, spec) -> None:
    """
    Deterministic fan of hot metallic sparks radiating from a contact point:
    golok scraping marble (Charge-Release), steel-on-steel clash, or an earth-shatter impact.
    spec = (cx, cy, seed, count, length, start_deg, end_deg, core_col, glow_col)
    """
    cx, cy, seed, count, length, start_deg, end_deg, core_col, glow_col = spec
    fw, fh = img.size
    m = 2  # width-1 line + antialias-free padding so no pixel lands on row/col 0
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def _clamp(x, y):
        return (min(max(x, m), fw - 1 - m), min(max(y, m), fh - 1 - m))

    for i in range(count):
        r1 = _spark_rng(seed, i, 0.0)
        r2 = _spark_rng(seed, i, 7.31)
        r3 = _spark_rng(seed, i, 19.7)
        ang = math.radians(start_deg + (end_deg - start_deg) * r1)
        ln = max(2.0, length * (0.30 + 0.70 * r2))
        sx = cx + math.cos(ang) * (1.0 + r3 * 1.5)
        sy = cy + math.sin(ang) * (0.5 + r3 * 1.0)
        ex = cx + math.cos(ang) * ln
        ey = cy + math.sin(ang) * ln
        sx, sy = _clamp(sx, sy)
        ex, ey = _clamp(ex, ey)
        d.line([(round(sx), round(sy)), (round(ex), round(ey))], fill=glow_col, width=1)
        d.point((round(sx), round(sy)), fill=core_col)
        d.point((round(ex), round(ey)), fill=core_col)
    img.alpha_composite(layer)


def draw_rock_debris(img: Image.Image, spec) -> None:
    """
    Deterministic marble/stone chunks kicked up by a heavy ground-shatter.
    spec = (cx, cy, seed, count, spread_x, spread_y, color_a, color_b)
    """
    cx, cy, seed, count, spread_x, spread_y, color_a, color_b = spec
    fw, fh = img.size
    m = 2
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(count):
        r1 = _spark_rng(seed, i, 3.7)
        r2 = _spark_rng(seed, i, 11.2)
        r3 = _spark_rng(seed, i, 23.9)
        px = round(cx + (r1 - 0.5) * spread_x * 2)
        py = round(cy - r2 * spread_y)
        size = 1 if r3 < 0.45 else 2
        px = min(max(px, m), fw - 1 - m - size)
        py = min(max(py, m), fh - 1 - m - size)
        d.rectangle([px, py, px + size, py + size], fill=color_a if r2 > 0.4 else color_b)
        if size == 2:
            d.point((px, py), fill=color_b)
    img.alpha_composite(layer)


def draw_sword(
    draw: ImageDraw.ImageDraw,
    hand_pos,
    angle_deg: float,
    length: float,
    width: float,
    blade_col,
    hi_col,
    hilt_col,
    guard_w: float = 3.5,
):
    hx, hy = hand_pos
    rad = math.radians(angle_deg)
    dx, dy = math.cos(rad), math.sin(rad)
    px, py = -dy, dx

    # Pommel / handle
    p_back = (hx - dx * 4, hy - dy * 4)
    draw_poly_limb(draw, p_back, (hx, hy), 2.0, hilt_col)

    # Crossguard
    g1 = (hx + dx * 1 + px * guard_w, hy + dy * 1 + py * guard_w)
    g2 = (hx + dx * 1 - px * guard_w, hy + dy * 1 - py * guard_w)
    draw_poly_limb(draw, g1, g2, 2.0, hilt_col)

    # Blade body + tapered tip
    b_start = (hx + dx * 2, hy + dy * 2)
    b_mid = (hx + dx * (length * 0.82), hy + dy * (length * 0.82))
    b_tip = (hx + dx * length, hy + dy * length)
    pts = [
        (round(b_start[0] + px * width * 0.5), round(b_start[1] + py * width * 0.5)),
        (round(b_mid[0] + px * width * 0.45), round(b_mid[1] + py * width * 0.45)),
        (round(b_tip[0]), round(b_tip[1])),
        (round(b_mid[0] - px * width * 0.45), round(b_mid[1] - py * width * 0.45)),
        (round(b_start[0] - px * width * 0.5), round(b_start[1] - py * width * 0.5)),
    ]
    draw.polygon(pts, fill=blade_col)
    # Bright edge highlight
    draw.line(
        [
            (round(b_start[0] + px * width * 0.3), round(b_start[1] + py * width * 0.3)),
            (round(b_tip[0]), round(b_tip[1])),
        ],
        fill=hi_col,
        width=1,
    )


def draw_scabbard(
    draw: ImageDraw.ImageDraw,
    hip_pos,
    angle_deg: float,
    length: float,
    with_hilt: bool,
    P: dict,
):
    """Draws Asep's waist scabbard angled back-downward, optionally with the sheathed ~15px straight sword hilt."""
    mx, my = hip_pos
    rad = math.radians(angle_deg)
    dx, dy = math.cos(rad), math.sin(rad)
    px, py = -dy, dx

    tip = (mx + dx * length, my + dy * length)
    # Main scabbard body + subtle upper highlight
    draw_poly_limb(draw, (mx, my), tip, 2.8, P["scab"], P["scab_hi"])
    # Gold chape at rear tip & collar at scabbard mouth
    chape_start = (mx + dx * (length - 2.2), my + dy * (length - 2.2))
    draw_poly_limb(draw, chape_start, tip, 2.8, P["hilt"])
    collar_end = (mx + dx * 2.0, my + dy * 2.0)
    draw_poly_limb(draw, (mx, my), collar_end, 3.0, P["hilt"])

    if with_hilt:
        # Crossguard & wrapped grip extending forward-upward from the scabbard mouth
        g1 = (mx + px * 2.4, my + py * 2.4)
        g2 = (mx - px * 2.4, my - py * 2.4)
        draw_poly_limb(draw, g1, g2, 1.8, P["hilt"])
        grip_end = (mx - dx * 4.0, my - dy * 4.0)
        draw_poly_limb(draw, (mx, my), grip_end, 2.0, P["leather_hi"])
        d_pom = (mx - dx * 4.5, my - dy * 4.5)
        draw.rectangle([round(d_pom[0] - 1), round(d_pom[1] - 1), round(d_pom[0] + 1), round(d_pom[1] + 1)], fill=P["hilt"])


# ------------------------------------------------------------------ Asep Rig (64x64)

def render_asep_frame(pose: dict) -> Image.Image:
    """
    Renders a single 64x64 pixel-art frame of Asep facing RIGHT.
    Feet anchor around y = 62, center x = 32.
    """
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = ASEP_PAL

    cx = 30 + pose.get("ox", 0)
    cy = 62 + pose.get("oy", 0)  # Ground line
    crouch = pose.get("crouch", 0)  # positive = lower hips
    lean = pose.get("lean", 0)  # horizontal torso lean in px
    hip_x = cx
    hip_y = cy - 17 + crouch

    sh_x = hip_x + lean
    sh_y = hip_y - 13

    head_x = sh_x + pose.get("head_ox", lean * 0.25)
    head_y = sh_y - 8 + pose.get("head_oy", 0)

    # Legs (stride)
    fl_x = cx + pose.get("fl_x", 5)
    fl_y = cy + pose.get("fl_y", 0)
    bl_x = cx + pose.get("bl_x", -5)
    bl_y = cy + pose.get("bl_y", 0)

    # Back leg
    bk_x = (hip_x + bl_x) * 0.5 + pose.get("bk_bend", 1)
    bk_y = (hip_y + bl_y) * 0.5
    draw_poly_limb(d, (hip_x - 1, hip_y), (bk_x, bk_y), 3.6, P["pants"])
    draw_poly_limb(d, (bk_x, bk_y), (bl_x, bl_y - 2), 3.4, P["pants"])
    d.rectangle([round(bl_x - 2), round(bl_y - 3), round(bl_x + 3), round(bl_y)], fill=P["boots"])

    # Back arm (if behind torso)
    ba_ang = math.radians(pose.get("ba_ang", 115))
    ba_len = pose.get("ba_len", 10)
    ba_end = (sh_x - 2 + math.cos(ba_ang) * ba_len, sh_y + 2 + math.sin(ba_ang) * ba_len)
    draw_poly_limb(d, (sh_x - 2, sh_y + 2), ba_end, 3.2, P["tunic_sh"])
    d.rectangle([round(ba_end[0] - 1), round(ba_end[1] - 1), round(ba_end[0] + 1), round(ba_end[1] + 1)], fill=P["skin_sh"])

    # Front leg
    fk_x = (hip_x + fl_x) * 0.5 + pose.get("fk_bend", 2)
    fk_y = (hip_y + fl_y) * 0.5
    draw_poly_limb(d, (hip_x + 1, hip_y), (fk_x, fk_y), 3.8, P["pants_hi"])
    draw_poly_limb(d, (fk_x, fk_y), (fl_x, fl_y - 2), 3.5, P["pants"])
    d.rectangle([round(fl_x - 2), round(fl_y - 3), round(fl_x + 3), round(fl_y)], fill=P["boots"])

    # Batik waist cloth (golden-ochre Nusantara motif + dark flowing sash from ref_asep.png)
    flow = pose.get("cloth_flow", -2)
    batik_pts = [
        (round(hip_x - 5), round(hip_y - 2)),
        (round(hip_x + 5), round(hip_y - 2)),
        (round(hip_x + 6 + flow * 0.25), round(hip_y + 7)),
        (round(hip_x - 6 + flow), round(hip_y + 7)),
    ]
    d.polygon(batik_pts, fill=P["batik"])
    # Batik shading & warm golden highlight panel
    d.line([(round(hip_x - 5 + flow * 0.6), round(hip_y + 6)), (round(hip_x + 5 + flow * 0.2), round(hip_y + 6))], fill=P["batik_sh"], width=1)
    d.line([(round(hip_x + 1), round(hip_y)), (round(hip_x + 3 + flow * 0.2), round(hip_y + 5))], fill=P["batik_hi"], width=2)
    # Batik woven gold diamond dots
    for dx, dy in ((-3, 1), (0, 2), (3, 1), (-2, 4), (2, 4), (0, 5)):
        d.point((round(hip_x + dx + flow * 0.28), round(hip_y + dy)), fill=P["batik_dot"])
    # Dark waist sash + trailing sash tail reacting to motion
    d.rectangle([round(hip_x - 5), round(hip_y - 2), round(hip_x + 5), round(hip_y)], fill=P["sash"])
    d.line([(round(hip_x - 4), round(hip_y - 2)), (round(hip_x + 4), round(hip_y - 2))], fill=P["sash_hi"], width=1)
    sash_tail = [
        (round(hip_x - 1), round(hip_y)),
        (round(hip_x + 1), round(hip_y)),
        (round(hip_x + flow * 0.85), round(hip_y + 8)),
        (round(hip_x - 2 + flow * 0.95), round(hip_y + 7)),
    ]
    d.polygon(sash_tail, fill=P["sash"])

    # Slim 4-tone indigo torso (matched to ref_asep.png)
    torso_pts = [
        (round(sh_x - 4), round(sh_y)),
        (round(sh_x + 5), round(sh_y)),
        (round(hip_x + 4), round(hip_y - 1)),
        (round(hip_x - 4), round(hip_y - 1)),
    ]
    d.polygon(torso_pts, fill=P["tunic"])
    # Deep back shadow + front chest highlight + cool rim-light
    d.line([(round(sh_x - 3), round(sh_y + 1)), (round(hip_x - 3), round(hip_y - 2))], fill=P["tunic_sh"], width=2)
    d.line([(round(sh_x + 2), round(sh_y + 2)), (round(hip_x + 2), round(hip_y - 2))], fill=P["tunic_hi"], width=2)
    d.line([(round(sh_x + 4), round(sh_y + 1)), (round(hip_x + 3), round(hip_y - 3))], fill=P["tunic_rim"], width=1)
    # Collar V-neck detail
    d.point((round(sh_x + 1), round(sh_y + 1)), fill=P["skin_sh"])
    # Diagonal cross-chest leather strap + gold buckle (signature detail from ref_asep.png!)
    d.line([(round(sh_x - 3), round(sh_y + 2)), (round(hip_x + 3), round(hip_y - 3))], fill=P["leather_sh"], width=2)
    d.line([(round(sh_x - 2), round(sh_y + 2)), (round(hip_x + 3), round(hip_y - 4))], fill=P["leather"], width=1)
    d.rectangle([round((sh_x + hip_x) * 0.5), round((sh_y + hip_y) * 0.5 - 1), round((sh_x + hip_x) * 0.5 + 1), round((sh_y + hip_y) * 0.5)], fill=P["buckle"])
    # Layered brown leather shoulder pauldron
    d.rectangle([round(sh_x - 5), round(sh_y - 1), round(sh_x + 1), round(sh_y + 4)], fill=P["leather"])
    d.rectangle([round(sh_x - 5), round(sh_y + 2), round(sh_x + 1), round(sh_y + 4)], fill=P["leather_sh"])
    d.rectangle([round(sh_x - 4), round(sh_y - 1), round(sh_x), round(sh_y + 1)], fill=P["leather_hi"])
    d.point((round(sh_x - 1), round(sh_y)), fill=P["buckle"])

    # Ending D downhill variant: worn indigo tunic + leather hip satchel & extra cross-strap
    if pose.get("wedding", False):
        # Frayed, travel-worn tunic patches
        for wx, wy in ((1, 5), (-1, 7), (3, 9), (0, 11)):
            d.point((round(sh_x + wx), round(sh_y + wy)), fill=P["tunic_sh"])
        d.point((round(hip_x - 5 + flow), round(hip_y + 7)), fill=P["outline"])
        # Small leather satchel slung on the back hip
        sat_x = round(hip_x + 5)
        sat_y = round(hip_y + 1)
        d.rectangle([sat_x, sat_y, sat_x + 4, sat_y + 5], fill=P["leather"])
        d.rectangle([sat_x, sat_y + 3, sat_x + 4, sat_y + 5], fill=P["leather_sh"])
        d.rectangle([sat_x + 1, sat_y + 1, sat_x + 3, sat_y + 2], fill=P["leather_hi"])
        d.point((sat_x + 2, sat_y + 3), fill=P["buckle"])
        # Second strap running over the chest into the satchel
        d.line([(round(sh_x - 2), round(sh_y + 3)), (sat_x, sat_y)], fill=P["leather_sh"], width=1)

    # Neck & Head
    d.rectangle([round(sh_x - 1), round(sh_y - 3), round(sh_x + 2), round(sh_y)], fill=P["skin_sh"])
    hx, hy = round(head_x), round(head_y)
    # Face
    d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
    # Ending-only true side profile: a single lens at the leading edge of the face so the
    # character reads as looking along the ground plane instead of straight at the camera.
    profile_face = pose.get("profile_face", False)
    gaze_up = 1 if pose.get("gaze_up", False) else 0
    if profile_face:
        bow = 1 if pose.get("head_bow", 0) >= 1 else 0
        ly = hy - 2 + bow - gaze_up
        profile_lens = P["skin_sh"] if pose.get("blink", False) else P["glass_lens"]
        if pose.get("look_back", False):
            # Head turned fully backwards (toward the sprite's rear): face on the left edge
            d.rectangle([hx + 1, hy - 2, hx + 5, hy + 4], fill=P["skin_sh"])
            d.rectangle([hx - 5, hy - 9, hx + 5, hy - 4], fill=P["hair"])
            d.rectangle([hx + 3, hy - 7, hx + 6, hy + 1], fill=P["hair"])
            d.rectangle([hx - 4, hy - 11, hx - 1, hy - 8], fill=P["hair"])
            d.rectangle([hx + 1, hy - 11, hx + 4, hy - 8], fill=P["hair"])
            d.point((hx - 2, hy - 9), fill=P["hair_hi"])
            d.point((hx + 2, hy - 9), fill=P["hair_hi"])
            d.rectangle([hx - 5, ly - 1, hx - 2, ly + 3], fill=P["glass_frame"])
            d.rectangle([hx - 4, ly, hx - 3, ly + 2], fill=profile_lens)
            d.line([(hx - 2, ly), (hx + 2, ly)], fill=P["glass_frame"], width=1)
            d.point((hx - 5, ly + 4), fill=P["skin_sh"])
        else:
            d.rectangle([hx - 4, hy - 2, hx - 1, hy + 4], fill=P["skin_sh"])
            d.rectangle([hx - 5, hy - 9, hx + 5, hy - 4], fill=P["hair"])
            d.rectangle([hx - 6, hy - 7, hx - 2, hy + 1], fill=P["hair"])
            d.rectangle([hx - 4, hy - 11, hx - 1, hy - 8], fill=P["hair"])
            d.rectangle([hx + 1, hy - 11, hx + 4, hy - 8], fill=P["hair"])
            d.point((hx - 2, hy - 9), fill=P["hair_hi"])
            d.point((hx + 2, hy - 9), fill=P["hair_hi"])
            d.rectangle([hx + 2, ly - 1, hx + 5, ly + 3], fill=P["glass_frame"])
            d.rectangle([hx + 3, ly, hx + 4, ly + 2], fill=profile_lens)
            d.line([(hx - 2, ly), (hx + 2, ly)], fill=P["glass_frame"], width=1)
            d.point((hx + 5, ly + 4), fill=P["skin_sh"])
    elif pose.get("look_back", False):
        d.rectangle([hx + 2, hy - 2, hx + 5, hy + 4], fill=P["skin_sh"])
        # Messy black hair (back of head shifted right)
        d.rectangle([hx - 5, hy - 9, hx + 5, hy - 4], fill=P["hair"])
        d.rectangle([hx + 3, hy - 7, hx + 6, hy + 1], fill=P["hair"])
        d.rectangle([hx - 4, hy - 11, hx - 1, hy - 8], fill=P["hair"])
        d.rectangle([hx + 1, hy - 11, hx + 4, hy - 8], fill=P["hair"])
        d.point((hx - 2, hy - 9), fill=P["hair_hi"])
        d.point((hx + 2, hy - 9), fill=P["hair_hi"])
        # Glasses facing back over shoulder
        bow = 1 if pose.get("head_bow", 0) >= 1 else 0
        d.rectangle([hx - 5, hy - 3 + bow, hx + 1, hy + 1 + bow], fill=P["glass_frame"])
        if pose.get("shocked", False):
            d.rectangle([hx - 4, hy - 2 + bow, hx - 3, hy + bow], fill=P["blade_hi"])
            d.rectangle([hx - 1, hy - 2 + bow, hx, hy + bow], fill=P["blade_hi"])
            d.point((hx - 4, hy - 1 + bow), fill=P["outline"])
            d.point((hx - 1, hy - 1 + bow), fill=P["outline"])
            d.point((hx - 2, hy + 3 + bow), fill=P["outline"])
        else:
            d.rectangle([hx - 4, hy - 2 + bow, hx - 3, hy + bow], fill=P["glass_lens"])
            d.rectangle([hx - 1, hy - 2 + bow, hx, hy + bow], fill=P["glass_lens"])
        d.line([(hx + 1, hy - 2 + bow), (hx + 4, hy - 2 + bow)], fill=P["glass_frame"], width=1)
    else:
        d.rectangle([hx - 4, hy - 2, hx - 2, hy + 4], fill=P["skin_sh"])
        # Messy black hair
        d.rectangle([hx - 5, hy - 9, hx + 5, hy - 4], fill=P["hair"])
        d.rectangle([hx - 6, hy - 7, hx - 3, hy + 1], fill=P["hair"])
        # Messy spikes on top
        d.rectangle([hx - 4, hy - 11, hx - 1, hy - 8], fill=P["hair"])
        d.rectangle([hx + 1, hy - 11, hx + 4, hy - 8], fill=P["hair"])
        d.point((hx - 2, hy - 9), fill=P["hair_hi"])
        d.point((hx + 2, hy - 9), fill=P["hair_hi"])
        # Iconic square black-framed glasses + optional blink!
        bow = 1 if pose.get("head_bow", 0) >= 1 else 0
        lens_col = P["skin_sh"] if pose.get("blink", False) else P["glass_lens"]
        d.rectangle([hx - 1, hy - 3 + bow, hx + 5, hy + 1 + bow], fill=P["glass_frame"])
        d.rectangle([hx, hy - 2 + bow, hx + 1, hy + bow], fill=lens_col)
        d.rectangle([hx + 3, hy - 2 + bow, hx + 4, hy + bow], fill=lens_col)
        if not pose.get("blink", False):
            d.point((hx + 1, hy - 2 + bow), fill=P["blade_hi"])
            d.point((hx + 4, hy - 2 + bow), fill=P["blade_hi"])
        d.line([(hx - 4, hy - 2 + bow), (hx - 1, hy - 2 + bow)], fill=P["glass_frame"], width=1)
        # Dynamic hair wind-tuft reacting to cloth_flow
        h_sway = max(-2, min(2, round(flow * 0.25)))
        d.rectangle([hx - 6 + h_sway, hy - 8, hx - 4 + h_sway, hy - 6], fill=P["hair"])
        d.point((hx + 1, hy - 10), fill=P["hair_rim"])

    # Scabbard at hip (drawn over batik, behind front arm)
    if pose.get("sword_sheathed", False):
        draw_scabbard(d, (hip_x - 1, hip_y + 1), 155, 13.0, True, P)
    elif pose.get("sword_visible", True) and pose.get("scabbard_empty", True):
        draw_scabbard(d, (hip_x - 2, hip_y + 1), 155, 13.0, False, P)

    # Sword + Front Arm
    fa_ang = math.radians(pose.get("fa_ang", 35))
    fa_len = pose.get("fa_len", 10)
    hand = (sh_x + 2 + math.cos(fa_ang) * fa_len, sh_y + 2 + math.sin(fa_ang) * fa_len)
    sword_ang = pose.get("sword_ang", -15)
    sword_len = pose.get("sword_len", 15)

    if pose.get("sword_visible", True):
        draw_sword(
            d,
            hand,
            sword_ang,
            sword_len,
            2.6,
            P["blade"],
            P["blade_hi"],
            P["hilt"],
            guard_w=2.5,
        )

    draw_poly_limb(d, (sh_x + 2, sh_y + 2), hand, 3.4, P["tunic_hi"])
    d.rectangle([round(hand[0] - 1), round(hand[1] - 1), round(hand[0] + 2), round(hand[1] + 2)], fill=P["skin"])

    # Outline character cleanly
    outlined = add_outline(body, P["outline"])

    # Optional smear arc(s) composited AFTER outline so glow stays razor-clean
    for sm in pose.get("smears", []):
        draw_smear_arc(outlined, *sm)

    # Optional speed/motion lines (clamped inside the frame, 1px margin)
    if pose.get("speed_lines"):
        sd = ImageDraw.Draw(outlined)
        sw, sh = outlined.size
        for lx, ly, llen, col in pose["speed_lines"]:
            y = min(max(ly, 1), sh - 2)
            x0 = min(max(lx, 1), sw - 2)
            x1 = min(max(lx + llen, 1), sw - 2)
            sd.line([(x0, y), (x1, y)], fill=col, width=1)

    # Optional physical contact sparks (golok scraping marble, steel clash, finisher impact)
    for sp in pose.get("sparks", []):
        draw_spark_burst(outlined, sp)

    return outlined


# ------------------------------------------------------------------ Brama Rig (80x64)

def render_brama_frame(pose: dict, phase2: bool = False) -> Image.Image:
    """
    Renders a single 80x64 pixel-art frame of Brama facing RIGHT.
    Broad-shouldered, heavy Blasphemous-style silhouette with billowing cape and long royal sword.
    Feet anchor around y = 62, center x = 38.
    """
    W, H = 80, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = BRAMA_PAL

    cx = 36 + pose.get("ox", 0)
    cy = 62 + pose.get("oy", 0)
    crouch = pose.get("crouch", 0)
    lean = pose.get("lean", 0)
    hip_x = cx
    hip_y = cy - 18 + crouch
    sh_x = hip_x + lean
    sh_y = hip_y - 16
    head_x = sh_x + pose.get("head_ox", lean * 0.25)
    head_y = sh_y - 8 + pose.get("head_oy", 0)

    # Heavy billowing cape (multi-node wave physics + tattered P2 hem from ref_brama_helm/unmasked)
    cape_billow = pose.get("cape_billow", -10)
    cape_lift = pose.get("cape_lift", 0)
    cape_wave = pose.get("cape_wave", 0)
    cape_pts = [
        (round(sh_x - 6), round(sh_y)),
        (round(sh_x + 3), round(sh_y + 2)),
        (round(hip_x + cape_billow * 0.35), round(cy - 5 - cape_lift * 0.4 + cape_wave)),
        (round(hip_x - 6 + cape_billow * 0.85), round(cy - 2 - cape_lift * 0.8 - cape_wave)),
        (round(hip_x - 13 + cape_billow), round(cy - 4 - cape_lift + cape_wave)),
        (round(sh_x - 10 + cape_billow * 0.65), round(hip_y - 3 - cape_lift * 0.5)),
    ]
    d.polygon(cape_pts, fill=P["cape"])
    # Cape fold highlight & deep crimson inner lining
    d.line(
        [(round(sh_x - 5), round(sh_y + 3)), (round(hip_x - 9 + cape_billow * 0.9), round(cy - 5 - cape_lift + cape_wave * 0.5))],
        fill=P["cape_inner"],
        width=2,
    )
    d.line(
        [(round(sh_x - 7), round(sh_y + 2)), (round(sh_x - 10 + cape_billow * 0.65), round(hip_y - 2 - cape_lift * 0.5))],
        fill=P["cape_hi"],
        width=1,
    )

    # Legs (broad armored boots)
    fl_x = cx + pose.get("fl_x", 7)
    fl_y = cy + pose.get("fl_y", 0)
    bl_x = cx + pose.get("bl_x", -7)
    bl_y = cy + pose.get("bl_y", 0)

    bk_x = (hip_x + bl_x) * 0.5 + pose.get("bk_bend", 1)
    bk_y = (hip_y + bl_y) * 0.5
    draw_poly_limb(d, (hip_x - 2, hip_y), (bk_x, bk_y), 4.6, P["armor_dark"])
    draw_poly_limb(d, (bk_x, bk_y), (bl_x, bl_y - 2), 4.4, P["armor_dark"])
    d.rectangle([round(bl_x - 3), round(bl_y - 4), round(bl_x + 4), round(bl_y)], fill=P["armor_dark_hi"])
    d.point((round(bl_x + 1), round(bl_y - 4)), fill=P["gold"])

    # Back arm
    ba_ang = math.radians(pose.get("ba_ang", 125))
    ba_len = pose.get("ba_len", 12)
    ba_end = (sh_x - 4 + math.cos(ba_ang) * ba_len, sh_y + 3 + math.sin(ba_ang) * ba_len)
    draw_poly_limb(d, (sh_x - 4, sh_y + 3), ba_end, 4.2, P["armor_red_sh"])

    # Front leg
    fk_x = (hip_x + fl_x) * 0.5 + pose.get("fk_bend", 2)
    fk_y = (hip_y + fl_y) * 0.5
    draw_poly_limb(d, (hip_x + 2, hip_y), (fk_x, fk_y), 4.8, P["armor_dark_hi"])
    draw_poly_limb(d, (fk_x, fk_y), (fl_x, fl_y - 2), 4.5, P["armor_dark"])
    d.rectangle([round(fl_x - 3), round(fl_y - 4), round(fl_x + 4), round(fl_y)], fill=P["armor_dark_hi"])
    d.point((round(fl_x + 1), round(fl_y - 4)), fill=P["gold"])

    # Broad Armored Torso (Maroon + Black + Gold Filigree from ref_brama_helm/unmasked)
    torso_pts = [
        (round(sh_x - 7), round(sh_y)),
        (round(sh_x + 7), round(sh_y)),
        (round(hip_x + 6), round(hip_y + 2)),
        (round(hip_x - 6), round(hip_y + 2)),
    ]
    d.polygon(torso_pts, fill=P["armor_red"])
    d.line([(round(sh_x - 6), round(sh_y + 1)), (round(hip_x - 5), round(hip_y + 1))], fill=P["armor_red_sh"], width=2)
    d.line([(round(sh_x + 5), round(sh_y + 2)), (round(hip_x + 5), round(hip_y))], fill=P["armor_red_hi"], width=1)
    # Crimson neck scarf
    d.rectangle([round(sh_x - 4), round(sh_y - 1), round(sh_x + 4), round(sh_y + 2)], fill=P["armor_red_hi"])
    # Dark chest plate center + gold filigree & trim
    d.rectangle([round(sh_x - 3), round(sh_y + 3), round(sh_x + 4), round(hip_y - 1)], fill=P["armor_dark"])
    d.line([(round(sh_x - 2), round(sh_y + 4)), (round(sh_x + 3), round(sh_y + 4))], fill=P["gold"], width=1)
    d.point((round(sh_x), round(sh_y + 6)), fill=P["gold_hi"])
    d.point((round(sh_x + 2), round(sh_y + 6)), fill=P["gold"])
    d.point((round(sh_x + 1), round(sh_y + 8)), fill=P["gold_hi"])
    d.point((round(sh_x), round(sh_y + 10)), fill=P["gold"])
    # Gold waist belt & royal tasset flaps
    d.rectangle([round(hip_x - 6), round(hip_y - 2), round(hip_x + 6), round(hip_y + 1)], fill=P["gold"])
    d.rectangle([round(hip_x - 1), round(hip_y - 2), round(hip_x + 2), round(hip_y + 1)], fill=P["gold_hi"])
    d.rectangle([round(hip_x - 6), round(hip_y + 1), round(hip_x + 6), round(hip_y + 4)], fill=P["armor_red"])
    d.line([(round(hip_x - 6), round(hip_y + 4)), (round(hip_x + 6), round(hip_y + 4))], fill=P["gold"], width=1)
    # Ending D bridal-armor: ivory-gold ceremonial sash crossing the breastplate
    if pose.get("wedding", False):
        d.line([(round(sh_x - 6), round(sh_y + 1)), (round(hip_x + 5), round(hip_y - 1))], fill=(238, 230, 206, 255), width=2)
        d.line([(round(sh_x - 5), round(sh_y + 1)), (round(hip_x + 5), round(hip_y - 2))], fill=P["gold_hi"], width=1)
        d.point((round((sh_x + hip_x) * 0.5), round((sh_y + hip_y) * 0.5)), fill=P["gold_hi"])
    # Heavy sculpted gilded pauldrons
    d.rectangle([round(sh_x - 9), round(sh_y - 2), round(sh_x - 2), round(sh_y + 4)], fill=P["gold_sh"])
    d.rectangle([round(sh_x - 8), round(sh_y - 2), round(sh_x - 2), round(sh_y + 2)], fill=P["gold"])
    d.rectangle([round(sh_x + 2), round(sh_y - 2), round(sh_x + 9), round(sh_y + 4)], fill=P["gold"])
    d.rectangle([round(sh_x + 3), round(sh_y - 2), round(sh_x + 8), round(sh_y + 1)], fill=P["gold_hi"])

    # Head: Phase 1 Crowned Full-Head Gold-Filigree Helm vs Phase 2 Unmasked w/ Crimson Eye Trail
    hx, hy = round(head_x), round(head_y)
    if pose.get("wedding", False):
        # Ending D bridal-armor Brama: OPEN face (no closed helm). Babak 1-3 wears the
        # gold keraton Jamang bridal crown; after the crown is cleaved he is bare-headed.
        d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 4, hy - 2, hx - 1, hy + 4], fill=P["skin_sh"])
        d.point((hx + 4, hy), fill=P["skin_hi"])
        # Slicked-back black hair; a touch looser & wilder once the crown is gone
        d.rectangle([hx - 6, hy - 8, hx + 5, hy - 4], fill=P["hair"])
        d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
        d.line([(hx - 3, hy - 7), (hx + 3, hy - 7)], fill=P["hair_hi"], width=1)
        if pose.get("disheveled", False):
            # Furious unbound strands flying loose after the crown shatters
            d.rectangle([hx - 8, hy - 9, hx - 5, hy - 3], fill=P["hair"])
            d.rectangle([hx + 5, hy - 10, hx + 8, hy - 4], fill=P["hair"])
            d.point((hx - 7, hy - 10), fill=P["hair_hi"])
            d.point((hx + 7, hy - 11), fill=P["hair_hi"])
        else:
            d.rectangle([hx + 3, hy - 5, hx + 5, hy - 3], fill=P["hair"])
        # Fierce eye — calm proud for Babak 1-3, crimson fury once unmasked
        if pose.get("crimson_eye", False):
            d.rectangle([hx + 1, hy - 2, hx + 4, hy - 1], fill=P["eye_p2"])
            d.point((hx + 3, hy - 2), fill=P["eye_p2_core"])
        else:
            d.rectangle([hx + 2, hy - 2, hx + 4, hy - 1], fill=P["outline"])
        if pose.get("crown", False):
            # Ornate gold keraton Jamang bridal crown across the brow (Babak 1-3)
            d.rectangle([hx - 7, hy - 7, hx + 6, hy - 4], fill=P["gold"])
            d.line([(hx - 6, hy - 7), (hx + 5, hy - 7)], fill=P["gold_hi"], width=1)
            d.rectangle([hx - 5, hy - 10, hx - 3, hy - 6], fill=P["gold"])
            d.rectangle([hx - 1, hy - 12, hx + 2, hy - 6], fill=P["gold_hi"])
            d.rectangle([hx + 3, hy - 10, hx + 5, hy - 6], fill=P["gold_hi"])
            d.point((hx - 4, hy - 11), fill=P["gold_hi"])
            d.point((hx + 4, hy - 11), fill=P["gold_hi"])
            # Dangling gold bead ornament on the temple
            d.point((hx - 6, hy - 2), fill=P["gold_hi"])
    elif not phase2:
        # Full dark-steel helmet with ornate gold crown & visor trim (ref_brama_helm.png)
        d.rectangle([hx - 5, hy - 6, hx + 5, hy + 4], fill=P["armor_dark_hi"])
        d.rectangle([hx - 5, hy - 6, hx - 2, hy + 4], fill=P["armor_dark"])
        d.line([(hx + 4, hy - 5), (hx + 4, hy + 3)], fill=P["armor_dark_rim"], width=1)
        # Gold visor rim & T-slit
        d.rectangle([hx - 1, hy - 2, hx + 5, hy + 1], fill=P["outline"])
        d.rectangle([hx + 1, hy - 2, hx + 2, hy + 3], fill=P["outline"])
        d.line([(hx - 2, hy - 3), (hx + 5, hy - 3)], fill=P["gold"], width=1)
        # Ornate 3-prong gold crown crest
        d.rectangle([hx - 6, hy - 8, hx + 6, hy - 5], fill=P["gold"])
        d.rectangle([hx - 5, hy - 10, hx - 3, hy - 7], fill=P["gold"])
        d.rectangle([hx - 1, hy - 12, hx + 2, hy - 7], fill=P["gold_hi"])
        d.rectangle([hx + 3, hy - 10, hx + 5, hy - 7], fill=P["gold_hi"])
    else:
        # Unmasked: Sawo matang skin, sharp jaw, slicked-back Superman hair + glowing crimson eye trail
        d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 4, hy - 2, hx - 1, hy + 4], fill=P["skin_sh"])
        d.point((hx + 4, hy), fill=P["skin_hi"])
        # Slicked-back black hair + iconic forehead curl
        d.rectangle([hx - 6, hy - 8, hx + 5, hy - 4], fill=P["hair"])
        d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
        d.line([(hx - 3, hy - 7), (hx + 3, hy - 7)], fill=P["hair_hi"], width=1)
        d.rectangle([hx + 3, hy - 5, hx + 5, hy - 3], fill=P["hair"])
        # Fierce glowing crimson eye + subtle trailing glint
        d.rectangle([hx + 1, hy - 2, hx + 4, hy - 1], fill=P["eye_p2"])
        d.point((hx + 3, hy - 2), fill=P["eye_p2_core"])
        d.line([(hx - 2, hy - 2), (hx, hy - 2)], fill=P["eye_p2"], width=1)

    # Front Arm + Long Royal Sword (27px!)
    fa_ang = math.radians(pose.get("fa_ang", 30))
    fa_len = pose.get("fa_len", 12)
    hand = (sh_x + 4 + math.cos(fa_ang) * fa_len, sh_y + 3 + math.sin(fa_ang) * fa_len)
    sword_ang = pose.get("sword_ang", -25)
    sword_len = pose.get("sword_len", 27)

    b_col = P["blade_p2"] if phase2 and pose.get("crimson_blade", False) else P["blade"]
    b_hi = P["blade_p2_core"] if phase2 and pose.get("crimson_blade", False) else P["blade_hi"]
    if pose.get("wedding", False) and not phase2:
        # The Agung bridal panglima carries a ceremonial GOLD keraton greatsword
        b_col = P["gold_hi"]
        b_hi = (255, 250, 218, 255)

    if pose.get("sword_visible", True):
        draw_sword(d, hand, sword_ang, sword_len, 4.0, b_col, b_hi, P["gold"], guard_w=4.2)
    if pose.get("sword_visible", True) and pose.get("blood_blade", False):
        tip_x = hand[0] + math.cos(math.radians(sword_ang)) * sword_len
        tip_y = hand[1] + math.sin(math.radians(sword_ang)) * sword_len
        blood = SURNI_PAL["blood"]
        blood_dk = SURNI_PAL["blood_dark"]
        for frac in (0.35, 0.52, 0.7, 0.86, 0.97):
            bx = round(hand[0] + (tip_x - hand[0]) * frac)
            by = round(hand[1] + (tip_y - hand[1]) * frac)
            d.point((bx, by), fill=blood)
        d.point((round(tip_x), round(tip_y)), fill=blood_dk)
    draw_poly_limb(d, (sh_x + 4, sh_y + 3), hand, 4.4, P["armor_red_hi"])
    d.rectangle([round(hand[0] - 2), round(hand[1] - 2), round(hand[0] + 2), round(hand[1] + 2)], fill=P["gold"])

    # Optional two-handed greatsword grip: trailing gauntlet braces the hilt
    if pose.get("two_hand", False):
        brace = (hand[0] - 2, hand[1] - 1)
        draw_poly_limb(d, (sh_x - 3, sh_y + 4), brace, 3.6, P["armor_red_sh"])
        d.rectangle([round(brace[0] - 1), round(brace[1] - 1), round(brace[0] + 1), round(brace[1] + 1)], fill=P["gold_sh"])

    outlined = add_outline(body, P["outline"])

    for sm in pose.get("smears", []):
        draw_smear_arc(outlined, *sm)

    # Optional heavy-motion speed lines
    if pose.get("speed_lines"):
        sd = ImageDraw.Draw(outlined)
        for lx, ly, llen, col in pose["speed_lines"]:
            sd.line([(lx, ly), (lx + llen, ly)], fill=col, width=1)

    # Optional ground-shatter sparks & marble debris
    for sp in pose.get("sparks", []):
        draw_spark_burst(outlined, sp)
    for db in pose.get("debris", []):
        draw_rock_debris(outlined, db)

    return outlined


# ------------------------------------------------------------------ Manifest validation
# Loop seam tolerance: pixel-difference (frame 0 vs last frame) allowed before a
# looping sheet is considered to "pop". Existing art stays under 14%, so 16% is
# a safe regression guard for Tahap 6 (visual polish happens in Tahap 7).
_LOOP_SEAM_MAX_PCT = 16.0
# Art intentionally bleeds slash/smear FX to the frame edge. Touching the bottom
# edge is the ground baseline and always fine. Top/left/right contact is a HARD
# failure (Tahap 2) unless the frame is whitelisted via manifest `allow_edge`
# (_ALLOW_EDGE_OVERRIDES) — clipped FX must be fixed, not tolerated.
_SAFE_EDGE_MARGIN = 0


def _alpha_bbox(img: Image.Image):
    return img.split()[3].getbbox()


def _edge_px_counts(
    frame: Image.Image, fw: int, fh: int, bbox
) -> dict[str, int]:
    """Opaque pixel count sitting on the top/left/right edge lines of a frame.

    Bottom edge is the ground baseline and is never reported. Only counts the
    sides whose alpha bbox already indicates contact (cheap short-circuit).
    """
    left, top, right, _bottom = bbox
    px = frame.split()[3].load()
    counts: dict[str, int] = {}
    if top <= _SAFE_EDGE_MARGIN:
        counts["top"] = sum(1 for x in range(fw) if px[x, 0] > 0)
    if left <= _SAFE_EDGE_MARGIN:
        counts["left"] = sum(1 for y in range(fh) if px[0, y] > 0)
    if right >= fw - _SAFE_EDGE_MARGIN:
        counts["right"] = sum(1 for y in range(fh) if px[fw - 1, y] > 0)
    return {s: n for s, n in counts.items() if n > 0}


def _allowed_edge_sides(meta: dict, frame_idx: int) -> set[str]:
    """Sides whitelisted for this frame via manifest `allow_edge`."""
    sides: set[str] = set()
    for side, spec in (meta.get("allow_edge") or {}).items():
        if spec == "all" or (isinstance(spec, list) and frame_idx in spec):
            sides.add(side)
    return sides


def _loop_seam_pct(first: Image.Image, last: Image.Image, fw: int, fh: int) -> float:
    """Pixel-difference percentage between the first and last frame of a loop."""
    a_img, b_img = first.load(), last.load()
    diff = 0
    for y in range(fh):
        for x in range(fw):
            a = a_img[x, y]
            b = b_img[x, y]
            if a[3] != b[3]:
                diff += 1
            elif a[3] > 0 and (
                abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) > 24
            ):
                diff += 1
    return 100.0 * diff / (fw * fh)


def _validate_sheet(name: str, frames: list[Image.Image]) -> list[str]:
    """Validate frames against SHEET_MANIFEST.

    Hard invariants (raise AssertionError): declared entry, frame count, frame
    size, non-empty content, baseline stability + loop seam for looping sheets,
    and — since Tahap 2 — content touching top/left/right edge unless the frame
    is whitelisted through manifest `allow_edge`.
    Soft hints (returned as warnings): duplicate consecutive loop frames.
    """
    meta = SHEET_MANIFEST.get(name)
    if meta is None:
        raise AssertionError(
            f"Sheet '{name}' tidak terdaftar di SHEET_MANIFEST. "
            "Tambahkan deklarasi sebelum generate."
        )

    fw, fh = meta["frame_w"], meta["frame_h"]
    count = meta["frame_count"]
    assert len(frames) == count, (
        f"{name}: frame_count {len(frames)} != manifest {count}"
    )
    assert frames, f"{name}: tidak ada frame"

    warnings: list[str] = []
    edge_hits: dict[str, list[tuple[int, int]]] = {"top": [], "left": [], "right": []}
    baselines: list[int] = []
    for i, frame in enumerate(frames):
        assert frame.size == (fw, fh), (
            f"{name}[{i}]: size {frame.size} != manifest {(fw, fh)}"
        )
        bbox = _alpha_bbox(frame)
        assert bbox is not None, f"{name}[{i}]: frame kosong (alpha bbox None)"
        left, top, right, bottom = bbox
        assert 0 <= left < right <= fw and 0 <= top < bottom <= fh, (
            f"{name}[{i}]: alpha bbox {bbox} di luar frame {(fw, fh)}"
        )
        baselines.append(bottom - 1)
        for side, px in _edge_px_counts(frame, fw, fh, bbox).items():
            edge_hits[side].append((i, px))

    # Baseline (lowest opaque row) must stay stable for looping idle/walk sheets.
    if meta["loop"]:
        span = max(baselines) - min(baselines)
        assert span <= 1, (
            f"{name}: baseline loop tidak stabil (span {span}px, target <=1px)"
        )

    # Loop seam: first vs last frame must be visually close enough to blend.
    if meta["loop"]:
        seam_pct = _loop_seam_pct(frames[0], frames[-1], fw, fh)
        assert seam_pct <= _LOOP_SEAM_MAX_PCT, (
            f"{name}: loop seam {seam_pct:.2f}% > {_LOOP_SEAM_MAX_PCT}%"
        )

    # Tahap 2: edge-contact keras. FX terpotong wajib diperbaiki, kecuali
    # frame yang di-whitelist lewat manifest `allow_edge`.
    violations: list[str] = []
    for side in ("top", "left", "right"):
        for i, px in edge_hits[side]:
            if side in _allowed_edge_sides(meta, i):
                continue
            violations.append(f"{side}:f{i}({px}px)")
    if violations:
        raise AssertionError(
            f"{name}: {len(violations)} frame menyentuh tepi kanvas (FX terpotong): "
            f"{', '.join(violations)}. Perbaiki FX (auto-fit / lebarkan kanvas sheet) "
            "atau whitelist via _ALLOW_EDGE_OVERRIDES bila memang disengaja."
        )

    # Duplicate consecutive frames on looping sheets read as stutter, not animation.
    if meta["loop"] and len(frames) > 1:
        dups = [
            i
            for i in range(1, len(frames))
            if frames[i - 1].tobytes() == frames[i].tobytes()
        ]
        if dups:
            warnings.append(
                f"{name}: frame identik berturut-turut di idx {dups} "
                "(loop terasa berhenti)"
            )
    return warnings


def save_sheet(name: str, frames: list[Image.Image]):
    assert frames, f"{name}: tidak ada frame"
    warnings = _validate_sheet(name, frames)
    for warning in warnings:
        print(f"  [warn] {warning}")

    fw, fh = frames[0].size
    sheet = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * fw, 0))
    path = os.path.join(OUT_DIR, f"{name}.png")
    sheet.save(path)
    print(f"Generated {name}.png ({len(frames)} frames, {sheet.size[0]}x{sheet.size[1]})")


def _qa_analyze_png(name: str, meta: dict, img: Image.Image) -> dict:
    """Per-frame QA stats re-read straight from a saved PNG (Tahap 2)."""
    fw, fh = meta["frame_w"], meta["frame_h"]
    count = meta["frame_count"]
    frames = [img.crop((i * fw, 0, (i + 1) * fw, fh)) for i in range(count)]
    edge_bad: list[str] = []
    edge_ok: list[str] = []
    empty: list[int] = []
    for i, frame in enumerate(frames):
        bbox = _alpha_bbox(frame)
        if bbox is None:
            empty.append(i)
            continue
        for side, px in _edge_px_counts(frame, fw, fh, bbox).items():
            entry = f"{side}:f{i}({px}px)"
            if side in _allowed_edge_sides(meta, i):
                edge_ok.append(entry)
            else:
                edge_bad.append(entry)
    dups = [
        i
        for i in range(1, count)
        if frames[i - 1].tobytes() == frames[i].tobytes()
    ]
    seam = (
        _loop_seam_pct(frames[0], frames[-1], fw, fh)
        if meta["loop"] and count > 1
        else None
    )
    return {
        "edge_bad": edge_bad,
        "edge_ok": edge_ok,
        "empty": empty,
        "dups": dups,
        "seam": seam,
    }


def validate_all() -> None:
    """Ensure every generated PNG is declared and matches the manifest.

    Also verifies sheet width == frame_count * frame_w (manifest contract).
    Tahap 2: every PNG is re-opened and each frame's alpha bbox is re-checked
    for top/left/right edge contact against the `allow_edge` whitelist; frame
    count, consecutive duplicate frames and loop seam are collected. A full
    per-sheet QA report is always written to QA_REPORT_PATH before any
    SystemExit so a failing run still leaves an audit trail.
    """
    errors: list[str] = []
    rows: list[str] = []
    n_edge_bad = n_edge_allow = n_dups = n_seam_bad = 0

    for name, meta in SHEET_MANIFEST.items():
        path = os.path.join(OUT_DIR, f"{name}.png")
        fw, fh = meta["frame_w"], meta["frame_h"]
        header = (
            f"[{name}] {fw}x{fh} x{meta['frame_count']} "
            f"loop={'yes' if meta['loop'] else 'no'}"
        )
        if not os.path.exists(path):
            errors.append(f"{name}: PNG tidak ditemukan di {OUT_DIR}")
            rows.append(f"{header}\n  status : MISSING")
            continue
        expected = (meta["frame_count"] * fw, fh)
        with Image.open(path) as img:
            if img.size != expected:
                errors.append(
                    f"{name}: ukuran PNG {img.size} != {expected} "
                    f"(frame_count*frame_w x frame_h)"
                )
                rows.append(
                    f"{header}\n  status : SIZE MISMATCH {img.size} != {expected}"
                )
                continue
            stats = _qa_analyze_png(name, meta, img.convert("RGBA"))

        lines = [header]
        if stats["edge_bad"]:
            n_edge_bad += len(stats["edge_bad"])
            errors.append(
                f"{name}: {len(stats['edge_bad'])} frame menyentuh tepi "
                f"(FX terpotong): {', '.join(stats['edge_bad'])}"
            )
            lines.append(f"  edge   : {', '.join(stats['edge_bad'])}  <-- LANGGAR")
        else:
            lines.append("  edge   : -")
        if stats["edge_ok"]:
            n_edge_allow += len(stats["edge_ok"])
            lines.append(
                f"  allow  : {', '.join(stats['edge_ok'])}  (whitelist allow_edge)"
            )
        if stats["empty"]:
            errors.append(f"{name}: frame kosong di idx {stats['empty']}")
            lines.append(f"  empty  : {stats['empty']}")
        if stats["dups"]:
            n_dups += len(stats["dups"])
            lines.append(
                f"  dups   : {stats['dups']}  (frame identik berturut-turut)"
            )
        else:
            lines.append("  dups   : -")
        seam = stats["seam"]
        if seam is None:
            lines.append("  seam   : n/a (non-loop)")
        else:
            flag = ""
            if seam > _LOOP_SEAM_MAX_PCT:
                n_seam_bad += 1
                errors.append(
                    f"{name}: loop seam {seam:.2f}% > {_LOOP_SEAM_MAX_PCT}%"
                )
                flag = "  <-- LANGGAR"
            lines.append(
                f"  seam   : {seam:.2f}% (max {_LOOP_SEAM_MAX_PCT}%){flag}"
            )
        rows.append("\n".join(lines))

    orphans: list[str] = []
    if os.path.isdir(OUT_DIR):
        for fname in sorted(os.listdir(OUT_DIR)):
            if not fname.lower().endswith(".png"):
                continue
            name = fname[:-4]
            if name not in SHEET_MANIFEST:
                orphans.append(fname)
                errors.append(f"{fname}: PNG tanpa entri SHEET_MANIFEST")

    stamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    report = [
        "QA SPRITE REPORT — tools/qa_report.txt (auto-generated, jangan diedit manual)",
        f"waktu    : {stamp}",
        f"sumber   : {OUT_DIR}",
        f"manifest : SHEET_MANIFEST ({len(SHEET_MANIFEST)} sheet)",
        (
            f"ringkasan: edge melanggar {n_edge_bad} frame | "
            f"allow_edge {n_edge_allow} frame | dups {n_dups} | "
            f"seam>max {n_seam_bad} | orphan {len(orphans)} | "
            f"errors {len(errors)}"
        ),
        "",
        *rows,
    ]
    if orphans:
        report += ["", "ORPHAN PNG (tanpa entri SHEET_MANIFEST):", *orphans]
    os.makedirs(os.path.dirname(QA_REPORT_PATH), exist_ok=True)
    with open(QA_REPORT_PATH, "w", encoding="utf-8") as fh_report:
        fh_report.write("\n".join(report) + "\n")

    print(f"QA report: {QA_REPORT_PATH}")
    if errors:
        raise SystemExit("Validasi manifest gagal:\n  - " + "\n  - ".join(errors))
    print(
        f"Manifest OK: {len(SHEET_MANIFEST)} sheet tervalidasi "
        f"({len(SHEET_MANIFEST)} PNG di {OUT_DIR})."
    )


_TS_META_PATH = os.path.join("src", "game", "battleSheetMeta.ts")


def _js_number(value) -> str:
    if value is None:
        return "null"
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return repr(value)


def emit_battle_sheet_meta_ts() -> None:
    """Emit src/game/battleSheetMeta.ts from SHEET_MANIFEST (single source)."""
    lines: list[str] = [
        "// AUTO-GENERATED by tools/gen_battle_sprites.py — do not edit by hand.",
        "// Regenerate with: python tools/gen_battle_sprites.py",
        "import type { BattleSheetId } from '../types';",
        "",
        "export interface BattleSheetMeta {",
        "  readonly frameWidth: number;",
        "  readonly frameHeight: number;",
        "  readonly frameCount: number;",
        "  readonly fps: number;",
        "  readonly bpm: number | null;",
        "  readonly loop: boolean;",
        "  readonly baselineY: number;",
        "  readonly anchorX: number;",
        "  readonly facing: 'left' | 'right' | 'front';",
        "  readonly character: string;",
        "  readonly palette: string;",
        "}",
        "",
        "export const BATTLE_SHEET_META = {",
    ]
    for name, meta in SHEET_MANIFEST.items():
        lines.append(
            f"  '{name}': {{ "
            f"frameWidth: {meta['frame_w']}, "
            f"frameHeight: {meta['frame_h']}, "
            f"frameCount: {meta['frame_count']}, "
            f"fps: {_js_number(meta['fps'])}, "
            f"bpm: {_js_number(meta['bpm'])}, "
            f"loop: {str(meta['loop']).lower()}, "
            f"baselineY: {meta['baseline_y']}, "
            f"anchorX: {meta['anchor_x']}, "
            f"facing: '{meta['facing']}', "
            f"character: '{meta['character']}', "
            f"palette: '{meta['palette']}' "
            "},"
        )
    lines.extend(
        [
            "} as const satisfies Record<string, BattleSheetMeta>;",
            "",
            "export type BattleSheetMetaName = keyof typeof BATTLE_SHEET_META;",
            "",
            "// Compile-time guards: metadata must cover exactly BattleSheetId",
            "// (fails typecheck if a sheet is added/removed in only one place).",
            "export const BATTLE_SHEET_META_COVERS_IDS:",
            "  BattleSheetId extends BattleSheetMetaName ? true : never = true;",
            "export const BATTLE_SHEET_META_MATCHES_IDS:",
            "  BattleSheetMetaName extends BattleSheetId ? true : never = true;",
        ]
    )

    os.makedirs(os.path.dirname(_TS_META_PATH), exist_ok=True)
    with open(_TS_META_PATH, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines) + "\n")
    print(f"Emitted {_TS_META_PATH} ({len(SHEET_MANIFEST)} entri).")


# ------------------------------------------------------------------ Build Asep Sheets

def build_asep_sheets():
    # 1. asep_idle_battle (8 frames): Fluid Katana ZERO combat stance w/ breathing, blink & batik wave
    idle_frames = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        bob = round(math.sin(phase) * 0.8 + 0.5)
        sway = round(math.sin(phase - 0.6) * 1.4)
        frame = render_asep_frame({
            "crouch": 2 + bob,
            "lean": 2,
            "fl_x": 6, "bl_x": -6,
            "fa_ang": 25 + math.sin(phase) * 3.5, "fa_len": 9,
            "ba_ang": 135 - math.sin(phase) * 2.5, "ba_len": 8,
            "sword_ang": -28 + math.sin(phase) * 2.5,
            "cloth_flow": -2 + sway,
            "blink": i == 5,
        })
        idle_frames.append(add_ground_shadow(frame, 20, 40, 61))
    save_sheet("asep_idle_battle", idle_frames)

    # 1a. asep_explore_idle (8 frames): Relaxed upright guard idle w/ smooth breathing & blink
    explore_idle_frames = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        bob = 1 if math.sin(phase) > 0.35 else 0
        sway = round(math.sin(phase - 0.5) * 1.2)
        frame = render_asep_frame({
            "crouch": bob,
            "lean": 0,
            "fl_x": 4, "bl_x": -4,
            "fa_ang": 82 + math.sin(phase) * 2.5, "fa_len": 9,
            "ba_ang": 102 - math.sin(phase) * 2.5, "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": True,
            "cloth_flow": -1 + sway,
            "blink": i == 6,
        })
        explore_idle_frames.append(add_ground_shadow(frame, 21, 39, 61))
    save_sheet("asep_explore_idle", explore_idle_frames)

    # 1a1b. asep_scuba_dance (16 frames): Smooth symmetrical left-right Cat Scuba / Juke Dance.
    save_sheet(
        "asep_scuba_dance",
        [render_asep_scuba_dance_frame(i) for i in range(16)],
    )

    # 1a2. asep_explore_walk (8 frames): True 8-frame contact/down/passing/up patrol walk cycle
    explore_strides = [(-6, 6), (-5, 5), (-1, 1), (4, -4), (6, -6), (5, -5), (1, -1), (-4, 4)]
    explore_bobs = [0, 1, -1, -1, 0, 1, -1, -1]
    explore_fa = [56, 66, 82, 102, 114, 104, 88, 68]
    explore_ba = [124, 114, 98, 78, 66, 76, 92, 112]
    explore_walk_frames = []
    for i, (fl, bl) in enumerate(explore_strides):
        bob = explore_bobs[i]
        frame = render_asep_frame({
            "oy": bob if bob < 0 else 0,
            "crouch": 1 if bob > 0 else 0,
            "lean": 1,
            "fl_x": fl, "bl_x": bl,
            "fk_bend": 2 if fl > 0 else 1,
            "bk_bend": 1 if bl < 0 else 2,
            "fa_ang": explore_fa[i], "fa_len": 9,
            "ba_ang": explore_ba[i], "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": True,
            "cloth_flow": -3 - round(math.sin((i / 8.0) * math.pi * 4) * 1.2),
        })
        explore_walk_frames.append(add_ground_shadow(frame, 20, 40, 61))
    save_sheet("asep_explore_walk", explore_walk_frames)

    # 1a2b. asep_draw (6 frames): Unsheathing straight sword from waist scabbard into battle idle
    draw_specs = [
        # f0: Reach across waist toward hilt
        {"crouch": 0, "lean": 0, "fl_x": 4, "bl_x": -4, "fa_ang": 112, "fa_len": 8, "ba_ang": 108, "ba_len": 9,
         "sword_visible": False, "sword_sheathed": True, "cloth_flow": -1},
        # f1: Grip hilt, anticipation coil
        {"crouch": 2, "lean": 1, "fl_x": 5, "bl_x": -5, "fa_ang": 122, "fa_len": 8, "ba_ang": 118, "ba_len": 9,
         "sword_visible": False, "sword_sheathed": True, "cloth_flow": -2},
        # f2: Pulling blade halfway out along scabbard axis (-28 deg)
        {"crouch": 2, "lean": 2, "fl_x": 5, "bl_x": -5, "fa_ang": 25, "fa_len": 9, "ba_ang": 128, "ba_len": 8,
         "sword_visible": True, "sword_len": 10, "sword_ang": -28, "scabbard_empty": True, "cloth_flow": -3},
        # f3: Blade pulled free with crisp silver unsheathe glint arc
        {"crouch": 3, "lean": 3, "fl_x": 6, "bl_x": -6, "fa_ang": -8, "fa_len": 10, "ba_ang": 138, "ba_len": 8,
         "sword_visible": True, "sword_len": 15, "sword_ang": -42, "scabbard_empty": True, "cloth_flow": -4,
         "smears": [(34, 37, 17, 13, 25, -55, 4, (190, 220, 255, 190), (255, 255, 255, 240))]},
        # f4: Settling forward into combat guard
        {"crouch": 3, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 18, "fa_len": 9, "ba_ang": 135, "ba_len": 8,
         "sword_visible": True, "sword_len": 15, "sword_ang": -32, "scabbard_empty": True, "cloth_flow": -3},
        # f5: Exact battle idle stance (f0)
        {"crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 25, "fa_len": 9, "ba_ang": 135, "ba_len": 8,
         "sword_visible": True, "sword_len": 15, "sword_ang": -28, "scabbard_empty": True, "cloth_flow": -2},
    ]
    draw_frames = [add_ground_shadow(render_asep_frame(p), 20, 40, 61) for p in draw_specs]
    save_sheet("asep_draw", draw_frames)

    # 1a3. asep_unarmed_idle (4 frames): Solemn, slightly downcast unarmed stance after dropping sword (no scabbard)
    unarmed_idle_frames = []
    for i in range(4):
        bob = [0, 0, 1, 0][i]
        frame = render_asep_frame({
            "crouch": 1 + bob,
            "lean": 1,
            "head_ox": 1,
            "head_oy": 1,
            "head_bow": 1,
            "fl_x": 4, "bl_x": -4,
            "fa_ang": 86 + bob * 2, "fa_len": 9,
            "ba_ang": 96 - bob, "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": False,
            "scabbard_empty": False,
            "cloth_flow": -2 - (i % 3),
        })
        unarmed_idle_frames.append(add_ground_shadow(frame, 21, 39, 61))
    save_sheet("asep_unarmed_idle", unarmed_idle_frames)

    # 1a3a. asep_drop_golok (8 frames): Surrender beat — lower the duel guard, release the golok,
    # clench a trembling empty fist, then bow the head heavily in grief.
    save_sheet("asep_drop_golok", [render_asep_drop_golok_frame(i) for i in range(8)])

    # 1a3b. asep_turn_shock (4 frames): Unarmed Asep whipping head/torso back in shock when Surni yells warning
    turn_shock_specs = [
        {"crouch": 1, "lean": 0, "head_ox": -1, "head_oy": 0, "fl_x": 4, "bl_x": -4, "fa_ang": 70, "ba_ang": 112, "cloth_flow": 0},
        {"crouch": 2, "lean": -1, "head_ox": -3, "head_oy": 0, "fl_x": 4, "bl_x": -4, "fa_ang": 42, "ba_ang": 122, "cloth_flow": 2},
        {"crouch": 2, "lean": -2, "head_ox": -3, "head_oy": 0, "fl_x": 4, "bl_x": -4, "fa_ang": 34, "ba_ang": 128, "cloth_flow": 2},
        {"crouch": 2, "lean": -1, "head_ox": -2, "head_oy": 1, "fl_x": 4, "bl_x": -4, "fa_ang": 32, "ba_ang": 138, "cloth_flow": 2},
    ]
    turn_shock_frames = []
    for p in turn_shock_specs:
        frame = render_asep_frame({
            **p,
            "look_back": True,
            "shocked": True,
            "fa_len": 9,
            "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": False,
            "scabbard_empty": False,
        })
        turn_shock_frames.append(add_ground_shadow(frame, 20, 40, 61))
    save_sheet("asep_turn_shock", turn_shock_frames)

    # 1a4. asep_unarmed_walk (8 frames): Melancholic sad walk with heavy shoulder/head bob,
    # full arm swing and living cloth motion through a true contact/down/passing/up cycle.
    sad_strides = [(-6, 6), (-4, 4), (-1, 1), (4, -4), (6, -6), (4, -4), (1, -1), (-4, 4)]
    sad_bobs = [0, 1, -1, -1, 0, 1, -1, -1]
    sad_fa = [64, 74, 86, 98, 108, 96, 84, 70]
    sad_ba = [114, 104, 92, 78, 68, 80, 94, 108]
    unarmed_walk_frames = []
    for i, (fl, bl) in enumerate(sad_strides):
        bob = sad_bobs[i]
        frame = render_asep_frame({
            "oy": bob if bob < 0 else 0,
            "crouch": 2 + (1 if bob > 0 else 0),
            "lean": 2,
            "head_ox": 1,
            "head_oy": 2 - bob,
            "head_bow": 1,
            "fl_x": fl, "bl_x": bl,
            "fk_bend": 2 if fl > 0 else 1,
            "bk_bend": 1 if bl < 0 else 2,
            "fa_ang": sad_fa[i], "fa_len": 9,
            "ba_ang": sad_ba[i], "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": False,
            "scabbard_empty": False,
            "cloth_flow": -2 - round(math.sin((i / 8.0) * math.pi * 4) * 1.4),
        })
        unarmed_walk_frames.append(add_ground_shadow(frame, 20, 40, 61))
    save_sheet("asep_unarmed_walk", unarmed_walk_frames)

    # 1a4b. asep_unarmed_pause (6 frames, ending A depart): Halt -> look back over shoulder at Surni
    # (true profile facing behind him) -> squeeze eyes shut holding back the ache -> head returns
    # forward -> upright deep breath in -> settle, resolved.
    pause_specs = [
        # f0: Halting mid-step, still slumped
        {"crouch": 1, "lean": 1, "head_ox": 1, "head_oy": 1, "head_bow": 1, "fl_x": 3, "bl_x": -4, "fa_ang": 86, "ba_ang": 98, "cloth_flow": -2, "profile_face": True},
        # f1: Turning head back toward Surni
        {"crouch": 2, "lean": 0, "head_ox": -2, "head_oy": 0, "head_bow": 0, "look_back": True, "profile_face": True, "fl_x": 3, "bl_x": -3, "fa_ang": 90, "ba_ang": 92, "cloth_flow": 1},
        # f2: Holding the backward gaze at Surni, eyes squeezing shut against the ache
        {"crouch": 2, "lean": -1, "head_ox": -3, "head_oy": 0, "head_bow": 0, "look_back": True, "profile_face": True, "blink": True, "fl_x": 3, "bl_x": -3, "fa_ang": 92, "ba_ang": 90, "cloth_flow": 1},
        # f3: Head swings back to face forward (travel direction), neutral level
        {"crouch": 2, "lean": 0, "head_ox": 0, "head_oy": 0, "head_bow": 0, "profile_face": True, "blink": True, "fl_x": 3, "bl_x": -3, "fa_ang": 90, "ba_ang": 92, "cloth_flow": -1},
        # f4: Upright, chest rising - deep breath in, eyes forward
        {"crouch": 0, "lean": 1, "head_ox": 1, "head_oy": -1, "head_bow": 0, "profile_face": True, "fl_x": 3, "bl_x": -3, "fa_ang": 88, "ba_ang": 94, "cloth_flow": -2},
        # f5: Exhale, resolved and upright, ready to step out
        {"crouch": 1, "lean": 1, "head_ox": 1, "head_oy": 0, "head_bow": 0, "profile_face": True, "fl_x": 4, "bl_x": -4, "fa_ang": 84, "ba_ang": 96, "cloth_flow": -2},
    ]
    pause_frames = []
    for p in pause_specs:
        frame = render_asep_frame({
            **p,
            "fa_len": 9,
            "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": False,
            "scabbard_empty": False,
        })
        pause_frames.append(add_ground_shadow(frame, 20, 40, 61))
    save_sheet("asep_unarmed_pause", pause_frames)

    # 1a4c. asep_unarmed_walk_resolve (8 frames): Same cycle but head upright, eyes forward (profile face)
    resolve_walk_frames = []
    for i, (fl, bl) in enumerate(sad_strides):
        bob = sad_bobs[i]
        frame = render_asep_frame({
            "oy": bob if bob < 0 else 0,
            "crouch": 1 + (1 if bob > 0 else 0),
            "lean": 1,
            "head_ox": 1,
            "head_oy": -bob,
            "head_bow": 0,
            "profile_face": True,
            "fl_x": fl, "bl_x": bl,
            "fk_bend": 2 if fl > 0 else 1,
            "bk_bend": 1 if bl < 0 else 2,
            "fa_ang": sad_fa[i], "fa_len": 9,
            "ba_ang": sad_ba[i], "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": False,
            "scabbard_empty": False,
            "cloth_flow": -2 - round(math.sin((i / 8.0) * math.pi * 4) * 1.4),
        })
        resolve_walk_frames.append(add_ground_shadow(frame, 20, 40, 61))
    save_sheet("asep_unarmed_walk_resolve", resolve_walk_frames)

    # 1a4d. asep_gaze_castle (4 frames): Standing upright, chin slightly raised toward the distant palace
    gaze_frames = []
    for i in range(4):
        breath = [0, 0, 1, 0][i]
        frame = render_asep_frame({
            "crouch": breath,
            "lean": 0,
            "head_ox": 1,
            "head_oy": -1 + breath,
            "head_bow": 0,
            "profile_face": True,
            "gaze_up": True,
            "blink": i == 3,
            "fl_x": 4, "bl_x": -4,
            "fa_ang": 88 - breath, "fa_len": 9,
            "ba_ang": 94 + breath, "ba_len": 9,
            "sword_visible": False,
            "sword_sheathed": False,
            "scabbard_empty": False,
            "cloth_flow": -3 - (i % 2),
        })
        gaze_frames.append(add_ground_shadow(frame, 21, 39, 61))
    save_sheet("asep_gaze_castle", gaze_frames)

    # 1a4e. asep_hill_walk (6 frames, 64x64): 3/4 back-view walking away up the misty hill path (cg_ending_a.png)
    # Blue tunic, diagonal leather strap, brown waist satchel, brown boots, NO golok/scabbard.
    hill_walk_frames = [render_asep_hill_walk_frame(i) for i in range(6)]
    save_sheet("asep_hill_walk", hill_walk_frames)

    # 1a4f. asep_hill_walk_front (6 frames, 64x64): FRONT-VIEW walking down toward the camera
    # (Ending A "accept" branch maghrib descent, matching cg_ending_a.png). Same costume,
    # NO golok/scabbard, with a subtle warm-magenta dusk rim light.
    save_sheet("asep_hill_walk_front", [render_asep_hill_walk_front_frame(i) for i in range(6)])

    # 1a5. asep_sprint_swing (6 frames): Full swinging-arm sprint for Ending B charge (sword arm swings back & forth like normal running)
    sprint_strides = [(-8, 8), (-4, 4), (2, -2), (8, -8), (4, -4), (-2, 2)]
    sprint_fa = [28, 68, 118, 148, 105, 52]
    sprint_sword = [-18, 25, 95, 145, 70, 5]
    sprint_ba = [150, 112, 65, 35, 85, 128]
    sprint_swing_frames = []
    for i, (fl, bl) in enumerate(sprint_strides):
        bob = -1 if i in (1, 4) else 0
        frame = render_asep_frame({
            "oy": bob,
            "crouch": 2 if bob == 0 else 1,
            "lean": 4,
            "fl_x": fl, "bl_x": bl,
            "fk_bend": 3 if fl > 0 else 1,
            "bk_bend": 1 if bl < 0 else 3,
            "fa_ang": sprint_fa[i], "fa_len": 9,
            "ba_ang": sprint_ba[i], "ba_len": 9,
            "sword_ang": sprint_sword[i],
            "sword_visible": True,
            "scabbard_empty": True,
            "cloth_flow": -5 - (i % 2) * 2,
        })
        sprint_swing_frames.append(add_ground_shadow(frame, 20, 42, 61))
    save_sheet("asep_sprint_swing", sprint_swing_frames)

    # 1b. asep_run (8 frames): Fluid Katana ZERO athletic swordsman sprint
    run_strides = [(-8, 8), (-6, 6), (-1, 1), (5, -5), (8, -8), (6, -6), (1, -1), (-5, 5)]
    run_bobs = [0, 1, -1, -1, 0, 1, -1, -1]
    run_ba = [150, 138, 116, 98, 90, 104, 126, 144]
    run_frames = []
    for i, (fl, bl) in enumerate(run_strides):
        bob = run_bobs[i]
        frame = render_asep_frame({
            "oy": bob if bob < 0 else 0,
            "crouch": 3 if bob > 0 else 2,
            "lean": 4,
            "fl_x": fl, "bl_x": bl,
            "fk_bend": 3 if fl > 0 else 1,
            "bk_bend": 1 if bl < 0 else 3,
            "fa_ang": 34 + math.sin((i / 8.0) * math.pi * 2) * 5, "fa_len": 9,
            "ba_ang": run_ba[i], "ba_len": 9,
            "sword_ang": -18 + math.sin((i / 8.0) * math.pi * 2) * 4,
            "cloth_flow": -6 - round(math.sin((i / 8.0) * math.pi * 4) * 1.5),
        })
        run_frames.append(add_ground_shadow(frame, 20, 42, 61))
    save_sheet("asep_run", run_frames)

    # 2. asep_atk1 (8 frames): Fast horizontal waist slash w/ Katana ZERO cyan-white smear (ref_asep.png)
    atk1 = [
        {"ox": -2, "crouch": 3, "lean": -2, "fl_x": 5, "bl_x": -6, "fa_ang": 135, "fa_len": 9, "ba_ang": 76, "ba_len": 8, "sword_ang": 152, "cloth_flow": 1},
        {"ox": -4, "crouch": 5, "lean": -4, "fl_x": 5, "bl_x": -8, "fa_ang": 155, "fa_len": 10, "ba_ang": 58, "ba_len": 8, "sword_ang": 170, "cloth_flow": 2},
        {"ox": 6, "crouch": 4, "lean": 7, "fl_x": 10, "bl_x": -9, "fa_ang": 22, "fa_len": 11, "ba_ang": 156, "ba_len": 9, "sword_ang": 18, "cloth_flow": -6,
         "speed_lines": [(4, 36, 12, (64, 204, 240, 175))],
         "smears": [(32, 39, 23, 12, -82, 38, 10, (44, 186, 228, 225), (236, 253, 255, 250))]},
        {"ox": 8, "crouch": 4, "lean": 7, "fl_x": 11, "bl_x": -9, "fa_ang": 8, "fa_len": 11, "ba_ang": 166, "ba_len": 9, "sword_ang": 4, "cloth_flow": -8,
         "smears": [(33, 39, 23, 11, -60, 52, 9, (68, 206, 240, 210), (255, 255, 255, 245))]},
        {"ox": 8, "crouch": 3, "lean": 6, "fl_x": 10, "bl_x": -8, "fa_ang": 26, "fa_len": 11, "ba_ang": 154, "ba_len": 9, "sword_ang": 24, "cloth_flow": -6,
         "smears": [(34, 40, 21, 9, -20, 58, 5, (44, 186, 228, 125), (236, 253, 255, 175))]},
        {"ox": 6, "crouch": 3, "lean": 5, "fl_x": 9, "bl_x": -7, "fa_ang": 38, "fa_len": 10, "ba_ang": 144, "ba_len": 8, "sword_ang": 34, "cloth_flow": -4},
        {"ox": 3, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -6, "fa_ang": 34, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": 6, "cloth_flow": -3},
        {"ox": 1, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 28, "fa_len": 9, "ba_ang": 135, "ba_len": 8, "sword_ang": -20, "cloth_flow": -2},
    ]
    save_sheet("asep_atk1", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in atk1])

    # 3. asep_atk2 (8 frames): Snappy upward backhand cut w/ cyan-white smear
    atk2 = [
        {"ox": -1, "crouch": 4, "lean": 0, "fl_x": 6, "bl_x": -7, "fa_ang": 80, "fa_len": 10, "ba_ang": 104, "ba_len": 8, "sword_ang": 120, "cloth_flow": -1},
        {"ox": -2, "crouch": 7, "lean": 1, "fl_x": 7, "bl_x": -9, "fa_ang": 96, "fa_len": 10, "ba_ang": 92, "ba_len": 8, "sword_ang": 138, "cloth_flow": -2},
        {"ox": 6, "crouch": 2, "lean": 6, "fl_x": 10, "bl_x": -8, "fa_ang": -42, "fa_len": 11, "ba_ang": 152, "ba_len": 9, "sword_ang": -52, "cloth_flow": -6,
         "speed_lines": [(4, 34, 11, (64, 204, 240, 175))],
         "smears": [(35, 36, 24, 21, 68, -78, 11, (44, 186, 228, 225), (236, 253, 255, 250))]},
        {"ox": 7, "crouch": 1, "lean": 6, "fl_x": 10, "bl_x": -8, "fa_ang": -60, "fa_len": 11, "ba_ang": 162, "ba_len": 9, "sword_ang": -72, "cloth_flow": -7,
         "smears": [(36, 35, 23, 20, 40, -92, 8, (88, 218, 246, 195), (255, 255, 255, 235))]},
        {"ox": 7, "crouch": 0, "lean": 5, "fl_x": 9, "bl_x": -7, "fa_ang": -70, "fa_len": 11, "ba_ang": 156, "ba_len": 9, "sword_ang": -82, "cloth_flow": -5,
         "smears": [(37, 34, 21, 17, 10, -98, 4, (44, 186, 228, 115), (236, 253, 255, 165))]},
        {"ox": 5, "crouch": 1, "lean": 4, "fl_x": 8, "bl_x": -7, "fa_ang": -48, "fa_len": 10, "ba_ang": 146, "ba_len": 8, "sword_ang": -60, "cloth_flow": -4},
        {"ox": 3, "crouch": 2, "lean": 3, "fl_x": 7, "bl_x": -6, "fa_ang": -15, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": -38, "cloth_flow": -3},
        {"ox": 1, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 18, "fa_len": 9, "ba_ang": 135, "ba_len": 8, "sword_ang": -24, "cloth_flow": -2},
    ]
    save_sheet("asep_atk2", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in atk2])

    # 4. asep_atk3 (10 frames): Heavy overhead cleave finisher (f3-f5 preserved as slash peak for cutscenes!)
    atk3 = [
        {"ox": -3, "crouch": 5, "lean": -3, "fl_x": 4, "bl_x": -6, "fa_ang": -125, "fa_len": 9, "ba_ang": 78, "ba_len": 8, "sword_ang": -150, "cloth_flow": 2},
        {"ox": -1, "oy": -4, "crouch": 2, "lean": -2, "fl_x": 5, "bl_x": -6, "fa_ang": -108, "fa_len": 11, "ba_ang": 62, "ba_len": 8, "sword_ang": -128, "cloth_flow": 3},
        {"ox": 2, "oy": -7, "crouch": 1, "lean": 1, "fl_x": 7, "bl_x": -7, "fa_ang": -88, "fa_len": 11, "ba_ang": 75, "ba_len": 8, "sword_ang": -108, "cloth_flow": -2},
        # f3: MASSIVE OVERHEAD CLEAVE SMEAR (cutscene clash anchor)
        {"ox": 7, "oy": 0, "crouch": 6, "lean": 8, "fl_x": 11, "bl_x": -10, "fa_ang": 30, "fa_len": 12, "ba_ang": 162, "ba_len": 9, "sword_ang": 35, "cloth_flow": -8,
         "smears": [
             (32, 36, 24, 23, -130, 52, 12, (255, 206, 94, 235), (255, 255, 255, 255)),
             (33, 37, 20, 18, -115, 42, 6, (52, 198, 238, 210), (236, 253, 255, 240)),
         ]},
        # f4: Impact follow-through (cutscene anchor)
        {"ox": 8, "oy": 0, "crouch": 7, "lean": 9, "fl_x": 11, "bl_x": -10, "fa_ang": 48, "fa_len": 12, "ba_ang": 166, "ba_len": 9, "sword_ang": 55, "cloth_flow": -9,
         "smears": [(34, 38, 22, 20, -60, 65, 7, (255, 206, 94, 150), (255, 255, 255, 195))]},
        # f5: Deep impact settle (cutscene anchor)
        {"ox": 8, "crouch": 7, "lean": 8, "fl_x": 11, "bl_x": -10, "fa_ang": 54, "fa_len": 11, "ba_ang": 158, "ba_len": 9, "sword_ang": 62, "cloth_flow": -7,
         "smears": [(35, 39, 20, 17, -25, 68, 4, (52, 198, 238, 100), (236, 253, 255, 140))]},
        {"ox": 7, "crouch": 6, "lean": 6, "fl_x": 10, "bl_x": -9, "fa_ang": 50, "fa_len": 11, "ba_ang": 148, "ba_len": 8, "sword_ang": 52, "cloth_flow": -5},
        {"ox": 5, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -7, "fa_ang": 40, "fa_len": 10, "ba_ang": 142, "ba_len": 8, "sword_ang": 22, "cloth_flow": -4},
        {"ox": 3, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -6, "fa_ang": 32, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": -4, "cloth_flow": -3},
        {"ox": 1, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 26, "fa_len": 9, "ba_ang": 135, "ba_len": 8, "sword_ang": -24, "cloth_flow": -2},
    ]
    save_sheet("asep_atk3", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in atk3])

    # 5. asep_dash (8 frames): Low Katana ZERO forward dash w/ aerodynamic burst & slide brake
    dash = [
        {"ox": 0, "crouch": 5, "lean": 6, "fl_x": 8, "bl_x": -9, "fa_ang": 145, "fa_len": 10, "ba_ang": 152, "ba_len": 9, "sword_ang": 160, "cloth_flow": -7},
        {"ox": 3, "crouch": 7, "lean": 10, "fl_x": 11, "bl_x": -12, "fa_ang": 158, "fa_len": 10, "ba_ang": 165, "ba_len": 9, "sword_ang": 172, "cloth_flow": -11,
         "speed_lines": [(4, 30, 15, (64, 204, 240, 200)), (2, 42, 17, (236, 253, 255, 190))]},
        {"ox": 5, "crouch": 7, "lean": 11, "fl_x": 12, "bl_x": -13, "fa_ang": 165, "fa_len": 11, "ba_ang": 170, "ba_len": 9, "sword_ang": 178, "cloth_flow": -13,
         "speed_lines": [(2, 26, 19, (64, 204, 240, 220)), (4, 38, 19, (255, 255, 255, 220)), (6, 50, 15, (64, 204, 240, 180))]},
        {"ox": 6, "crouch": 7, "lean": 11, "fl_x": 12, "bl_x": -13, "fa_ang": 166, "fa_len": 11, "ba_ang": 170, "ba_len": 9, "sword_ang": 178, "cloth_flow": -13,
         "speed_lines": [(1, 29, 20, (112, 232, 250, 225)), (3, 41, 18, (255, 255, 255, 210)), (5, 51, 14, (64, 204, 240, 170))]},
        {"ox": 5, "crouch": 6, "lean": 10, "fl_x": 11, "bl_x": -11, "fa_ang": 160, "fa_len": 10, "ba_ang": 162, "ba_len": 9, "sword_ang": 170, "cloth_flow": -10,
         "speed_lines": [(5, 34, 15, (64, 204, 240, 175)), (3, 45, 13, (236, 253, 255, 150))]},
        {"ox": 3, "crouch": 5, "lean": 7, "fl_x": 10, "bl_x": -9, "fa_ang": 135, "fa_len": 10, "ba_ang": 148, "ba_len": 9, "sword_ang": 140, "cloth_flow": -7,
         "speed_lines": [(7, 36, 11, (64, 204, 240, 120))]},
        {"ox": 2, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -7, "fa_ang": 55, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": 25, "cloth_flow": -4},
        {"ox": 0, "crouch": 3, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 30, "fa_len": 9, "ba_ang": 135, "ba_len": 8, "sword_ang": -20, "cloth_flow": -2},
    ]
    save_sheet("asep_dash", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 42 + p.get("ox", 0), 61) for p in dash])

    # 6. asep_parry (8 frames): Crisp defensive blade guard w/ golden parry glint & smooth settle
    parry = [
        {"ox": -1, "crouch": 3, "lean": -1, "fl_x": 7, "bl_x": -6, "fa_ang": -15, "fa_len": 9, "ba_ang": 10, "ba_len": 8, "sword_ang": -92, "cloth_flow": 1},
        {"ox": -2, "crouch": 4, "lean": -2, "fl_x": 8, "bl_x": -7, "fa_ang": -25, "fa_len": 9, "ba_ang": -8, "ba_len": 8, "sword_ang": -106, "cloth_flow": 2,
         "smears": [(40, 32, 11, 15, -125, 42, 5, (255, 224, 120, 210), (255, 255, 255, 245))]},
        {"ox": -3, "crouch": 5, "lean": -3, "fl_x": 9, "bl_x": -7, "fa_ang": -22, "fa_len": 9, "ba_ang": -5, "ba_len": 8, "sword_ang": -102, "cloth_flow": 3,
         "smears": [(40, 32, 10, 14, -100, 35, 3, (255, 224, 120, 130), (255, 255, 255, 180))]},
        {"ox": -3, "crouch": 5, "lean": -3, "fl_x": 9, "bl_x": -7, "fa_ang": -20, "fa_len": 9, "ba_ang": -2, "ba_len": 8, "sword_ang": -98, "cloth_flow": 3},
        {"ox": -2, "crouch": 4, "lean": -2, "fl_x": 8, "bl_x": -7, "fa_ang": -15, "fa_len": 9, "ba_ang": 35, "ba_len": 8, "sword_ang": -90, "cloth_flow": 2},
        {"ox": -1, "crouch": 3, "lean": -1, "fl_x": 7, "bl_x": -6, "fa_ang": -8, "fa_len": 9, "ba_ang": 85, "ba_len": 8, "sword_ang": -76, "cloth_flow": 1},
        {"ox": 0, "crouch": 2, "lean": 1, "fl_x": 6, "bl_x": -6, "fa_ang": 10, "fa_len": 9, "ba_ang": 118, "ba_len": 8, "sword_ang": -45, "cloth_flow": -1},
        {"ox": 0, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 22, "fa_len": 9, "ba_ang": 132, "ba_len": 8, "sword_ang": -30, "cloth_flow": -2},
    ]
    save_sheet("asep_parry", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in parry])

    # 7. asep_riposte (8 frames): Blistering counter-slash after Perfect Parry
    riposte = [
        {"ox": -3, "crouch": 5, "lean": -2, "fl_x": 6, "bl_x": -8, "fa_ang": 140, "fa_len": 9, "ba_ang": 68, "ba_len": 8, "sword_ang": 160, "cloth_flow": 2},
        {"ox": 4, "crouch": 5, "lean": 6, "fl_x": 10, "bl_x": -9, "fa_ang": 35, "fa_len": 11, "ba_ang": 158, "ba_len": 9, "sword_ang": 28, "cloth_flow": -6,
         "smears": [(35, 36, 26, 16, -100, 48, 12, (255, 218, 108, 240), (255, 255, 255, 255))]},
        {"ox": 9, "crouch": 4, "lean": 9, "fl_x": 12, "bl_x": -10, "fa_ang": -5, "fa_len": 12, "ba_ang": 168, "ba_len": 9, "sword_ang": -8, "cloth_flow": -9,
         "smears": [
             (36, 36, 27, 15, -85, 58, 11, (255, 218, 108, 230), (255, 255, 255, 255)),
             (37, 37, 22, 11, -70, 45, 5, (68, 212, 246, 210), (236, 253, 255, 240)),
         ]},
        {"ox": 10, "crouch": 4, "lean": 8, "fl_x": 12, "bl_x": -9, "fa_ang": 10, "fa_len": 12, "ba_ang": 162, "ba_len": 9, "sword_ang": 10, "cloth_flow": -8,
         "smears": [(38, 37, 25, 13, -40, 65, 6, (255, 218, 108, 145), (255, 255, 255, 195))]},
        {"ox": 8, "crouch": 3, "lean": 6, "fl_x": 10, "bl_x": -8, "fa_ang": 22, "fa_len": 11, "ba_ang": 152, "ba_len": 8, "sword_ang": 20, "cloth_flow": -6},
        {"ox": 6, "crouch": 3, "lean": 4, "fl_x": 8, "bl_x": -7, "fa_ang": 28, "fa_len": 10, "ba_ang": 144, "ba_len": 8, "sword_ang": 10, "cloth_flow": -4},
        {"ox": 3, "crouch": 2, "lean": 3, "fl_x": 7, "bl_x": -6, "fa_ang": 28, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": -8, "cloth_flow": -3},
        {"ox": 1, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 25, "fa_len": 9, "ba_ang": 135, "ba_len": 8, "sword_ang": -24, "cloth_flow": -2},
    ]
    save_sheet("asep_riposte", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in riposte])

    # 8. asep_special (12 frames): AMARAH PENGAWAL — Dash-In + 5-Hit Rapid Flurry + White-Gold Finisher!
    special = [
        # f0: Low silat dash-in with white-gold wind trail & skittering ground sparks
        {"ox": 4, "crouch": 8, "lean": 11, "fl_x": 13, "bl_x": -13, "fk_bend": 3,
         "fa_ang": 160, "fa_len": 10, "ba_ang": 165, "ba_len": 9, "sword_ang": 175, "cloth_flow": -11,
         "speed_lines": [(2, 28, 20, (255, 236, 156, 235)), (4, 42, 18, (255, 255, 255, 220))],
         "sparks": [(48, 61, 21, 4, 6, 160, 20, (255, 250, 212, 255), (255, 194, 76, 225))]},
        # f1: Hit 1 — White-gold horizontal tempered slash
        {"ox": 6, "crouch": 5, "lean": 8, "fl_x": 11, "bl_x": -9, "fa_ang": 5, "fa_len": 12, "ba_ang": 160, "ba_len": 9, "sword_ang": 0, "cloth_flow": -8,
         "smears": [(32, 38, 25, 12, -85, 50, 10, (255, 228, 138, 245), (255, 255, 255, 255))]},
        # f2: Hit 2 — Rising backhand gold crescent + steel glint
        {"ox": 6, "crouch": 2, "lean": 7, "fl_x": 11, "bl_x": -8, "fa_ang": -60, "fa_len": 12, "ba_ang": 152, "ba_len": 9, "sword_ang": -72, "cloth_flow": -7,
         "smears": [(33, 35, 24, 20, 70, -90, 10, (255, 218, 118, 245), (255, 255, 255, 255))]},
        # f3: Hit 3 — Downward white-gold cross-up cut
        {"ox": 7, "crouch": 5, "lean": 9, "fl_x": 12, "bl_x": -9, "fa_ang": 35, "fa_len": 12, "ba_ang": 162, "ba_len": 9, "sword_ang": 42, "cloth_flow": -8,
         "smears": [(33, 37, 25, 18, -110, 60, 10, (255, 232, 146, 248), (255, 255, 255, 255))]},
        # f4: Hit 4 — Reverse rising golden spin slash
        {"ox": 5, "oy": -3, "crouch": 2, "lean": 5, "fl_x": 9, "bl_x": -7, "fa_ang": -75, "fa_len": 12, "ba_ang": 148, "ba_len": 9, "sword_ang": -95, "cloth_flow": -6,
         "smears": [(32, 34, 24, 20, 85, -105, 10, (255, 214, 108, 245), (255, 255, 255, 255))]},
        # f5: Hit 5 — Blazing piercing thrust
        {"ox": 7, "crouch": 4, "lean": 10, "fl_x": 13, "bl_x": -10, "fa_ang": 0, "fa_len": 13, "ba_ang": 168, "ba_len": 9, "sword_ang": 0, "cloth_flow": -10,
         "smears": [(34, 37, 24, 8, -30, 30, 9, (255, 236, 158, 248), (255, 255, 255, 255))]},
        # f6: Finisher windup — high acrobatic coil
        {"ox": 2, "oy": -7, "crouch": 1, "lean": -2, "fl_x": 6, "bl_x": -6, "fa_ang": -110, "fa_len": 11, "ba_ang": 68, "ba_len": 8, "sword_ang": -135, "cloth_flow": 3},
        # f7: Finisher apex pause
        {"ox": 3, "oy": -8, "crouch": 0, "lean": 0, "fl_x": 7, "bl_x": -6, "fa_ang": -95, "fa_len": 12, "ba_ang": 76, "ba_len": 8, "sword_ang": -112, "cloth_flow": 1},
        # f8: FINISHER — Massive white-gold overhead cleave + floor sparks
        {"ox": 8, "oy": 0, "crouch": 8, "lean": 10, "fl_x": 13, "bl_x": -12, "fk_bend": 3,
         "fa_ang": 35, "fa_len": 13, "ba_ang": 166, "ba_len": 9, "sword_ang": 40, "cloth_flow": -10,
         "smears": [
             (32, 36, 25, 25, -135, 65, 13, (255, 226, 128, 250), (255, 255, 255, 255)),
             (32, 37, 21, 18, -120, 50, 7, (255, 244, 190, 232), (255, 255, 255, 250)),
         ],
         "sparks": [(48, 61, 22, 5, 7, 150, 25, (255, 252, 224, 255), (255, 198, 84, 235))]},
        # f9: Finisher follow-through kneel
        {"ox": 8, "crouch": 8, "lean": 8, "fl_x": 12, "bl_x": -11, "fk_bend": 3,
         "fa_ang": 50, "fa_len": 12, "ba_ang": 158, "ba_len": 9, "sword_ang": 58, "cloth_flow": -8,
         "smears": [(34, 39, 22, 18, -45, 70, 5, (255, 224, 132, 155), (255, 255, 255, 195))]},
        # f10: Rising exhale
        {"ox": 6, "crouch": 5, "lean": 5, "fl_x": 9, "bl_x": -8, "fa_ang": 38, "fa_len": 11, "ba_ang": 144, "ba_len": 8, "sword_ang": 25, "cloth_flow": -5},
        # f11: Heroic rise into Tekad Membara stance
        {"ox": 3, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -7, "fa_ang": 25, "fa_len": 10, "ba_ang": 135, "ba_len": 8, "sword_ang": -25, "cloth_flow": -3},
    ]
    save_sheet("asep_special", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 42 + p.get("ox", 0), 61) for p in special])

    # 9. asep_hurt (6 frames): Smooth recoil & stagger recovery
    hurt = [
        {"ox": -4, "crouch": 2, "lean": -5, "head_ox": -2, "head_oy": -1, "fl_x": 5, "bl_x": -7, "fa_ang": -30, "fa_len": 10, "ba_ang": 158, "ba_len": 9, "sword_ang": -60, "cloth_flow": 5,
         "speed_lines": [(42, 35, 10, (200, 226, 255, 130)), (40, 46, 8, (236, 253, 255, 150))]},
        {"ox": -6, "crouch": 3, "lean": -7, "head_ox": -3, "head_oy": -1, "fl_x": 3, "bl_x": -8, "fa_ang": -22, "fa_len": 10, "ba_ang": 168, "ba_len": 9, "sword_ang": -45, "cloth_flow": 7,
         "speed_lines": [(40, 37, 9, (200, 226, 255, 100))]},
        {"ox": -5, "crouch": 4, "lean": -6, "head_ox": -2, "fl_x": 4, "bl_x": -7, "fa_ang": -10, "fa_len": 10, "ba_ang": 158, "ba_len": 9, "sword_ang": -30, "cloth_flow": 6},
        {"ox": -3, "crouch": 4, "lean": -3, "fl_x": 5, "bl_x": -6, "fa_ang": 10, "fa_len": 9, "ba_ang": 146, "ba_len": 8, "sword_ang": -18, "cloth_flow": 3},
        {"ox": -2, "crouch": 3, "lean": -1, "fl_x": 6, "bl_x": -6, "fa_ang": 20, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": -20, "cloth_flow": 1},
        {"ox": 0, "crouch": 2, "lean": 1, "fl_x": 6, "bl_x": -6, "fa_ang": 25, "fa_len": 9, "ba_ang": 135, "ba_len": 8, "sword_ang": -26, "cloth_flow": -1},
    ]
    save_sheet("asep_hurt", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in hurt])

    # 10. asep_down (5 frames): Thrown backward -> falling -> impact -> flat supine on marble
    down = [render_asep_down_frame(i) for i in range(5)]
    save_sheet("asep_down", down)

    # 10b. asep_kneel (6 frames): Unarmed Asep sinking onto both knees in grief beside Surni
    kneel = [render_asep_kneel_frame(i) for i in range(6)]
    save_sheet("asep_kneel", kneel)

    # 10c. asep_pickup_parry (7 frames): Kneeling alarm -> snatching golok off marble -> counter-parry!
    save_sheet("asep_pickup_parry", [render_asep_pickup_parry_frame(i) for i in range(7)])

    # 10d. asep_p3_clash (6 frames): Desperate crouched mutual-kill dash-slash -> chest recoil
    clash_specs = [
        {"ox": -3, "crouch": 7, "lean": 9, "fl_x": 10, "bl_x": -11, "fa_ang": 150, "fa_len": 10, "sword_ang": 168, "cloth_flow": -10,
         "speed_lines": [(2, 32, 16, (120, 190, 255, 200)), (4, 44, 15, (255, 224, 120, 190))]},
        {"ox": 2, "crouch": 8, "lean": 11, "fl_x": 12, "bl_x": -12, "fa_ang": 160, "fa_len": 11, "sword_ang": 175, "cloth_flow": -12,
         "speed_lines": [(1, 28, 20, (140, 205, 255, 230)), (3, 39, 18, (255, 224, 120, 220))]},
        {"ox": 9, "crouch": 5, "lean": 10, "fl_x": 13, "bl_x": -10, "fa_ang": -5, "fa_len": 12, "sword_ang": -8, "cloth_flow": -11,
         "smears": [
             (35, 36, 26, 17, -100, 58, 12, (125, 200, 255, 240), (255, 255, 255, 255)),
             (37, 37, 22, 13, -80, 48, 6, (255, 212, 108, 220), (255, 230, 230, 240)),
         ]},
        {"ox": 10, "crouch": 4, "lean": 9, "fl_x": 13, "bl_x": -10, "fa_ang": 12, "fa_len": 12, "sword_ang": 15, "cloth_flow": -9,
         "smears": [(37, 38, 24, 14, -45, 65, 7, (255, 212, 108, 155), (255, 255, 255, 200))]},
        {"ox": 7, "crouch": 5, "lean": 4, "fl_x": 10, "bl_x": -8, "fa_ang": 28, "fa_len": 11, "sword_ang": 25, "cloth_flow": -5, "blood": True},
        {"ox": 3, "crouch": 5, "lean": -3, "head_ox": -2, "fl_x": 7, "bl_x": -7, "fa_ang": 55, "fa_len": 9, "sword_ang": 75, "cloth_flow": 4, "blood": True},
    ]
    save_sheet("asep_p3_clash", [add_ground_shadow(render_asep_p3_clash_frame(p), 16, 46, 61) for p in clash_specs])

    # 10e. asep_p3_death (8 frames): Stagger clutching chest -> kneel -> reach toward Surni -> flat lifeless
    save_sheet("asep_p3_death", [render_asep_p3_death_frame(i) for i in range(8)])

    # 10e-1. asep_p3_idle (8 frames): Aggressive hunched Amarah-Duka stance, golok gripped low & ready
    p3_idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        bob = round(math.sin(phase) * 1.2 + 1.0)
        sway = round(math.sin(phase - 0.6) * 1.2)
        frame = render_asep_frame({
            "crouch": 6 + bob,
            "lean": 6 + sway,
            "fl_x": 9, "bl_x": -9,
            "fa_ang": 118 + math.sin(phase) * 3.0, "fa_len": 9,
            "ba_ang": 78 - math.sin(phase) * 4.0, "ba_len": 8,
            "sword_ang": 152 + math.sin(phase) * 4.0, "sword_len": 15,
            "cloth_flow": -7 + sway,
            "blink": i == 5,
        })
        p3_idle.append(add_ground_shadow(frame, 19, 41, 61))
    save_sheet("asep_p3_idle", p3_idle)

    # 10e-2. asep_p3_critical_idle (8 frames): 1 HP last stand, shoulders heaving & body teetering
    p3_crit = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        heave = round(math.sin(phase) * 1.6 + 1.4)
        oleng = round(math.sin(phase * 0.5 - 0.4) * 2.0)
        frame = render_asep_frame({
            "crouch": 8 + heave,
            "lean": 4 + oleng,
            "head_ox": oleng * 0.7,
            "head_oy": 1 if heave > 2 else 0,
            "fl_x": 8 + (1 if oleng > 0 else 0), "bl_x": -8,
            "fa_ang": 132 - math.sin(phase) * 4.0, "fa_len": 9,
            "ba_ang": 92 + math.sin(phase) * 3.0, "ba_len": 8,
            "sword_ang": 158 + math.sin(phase) * 5.0, "sword_len": 15,
            "cloth_flow": -2 + oleng,
            "blink": i in (3, 7),
        })
        p3_crit.append(add_ground_shadow(frame, 19, 41, 61))
    save_sheet("asep_p3_critical_idle", p3_crit)

    # 10e-3. asep_p3_atk4 (8 frames): Heavy overhead finisher -> floor-crack impact crouch
    p3_atk4 = [
        {"ox": -3, "crouch": 7, "lean": -4, "fl_x": 5, "bl_x": -8, "fa_ang": -115, "fa_len": 10, "ba_ang": 84, "ba_len": 8, "sword_ang": -140, "cloth_flow": 2},
        {"ox": -1, "oy": -4, "crouch": 3, "lean": -5, "fl_x": 6, "bl_x": -8, "fa_ang": -102, "fa_len": 12, "ba_ang": 66, "ba_len": 8, "sword_ang": -125, "cloth_flow": 3},
        {"ox": 2, "oy": -6, "crouch": 2, "lean": 1, "fl_x": 8, "bl_x": -8, "fa_ang": -84, "fa_len": 12, "ba_ang": 78, "ba_len": 8, "sword_ang": -104, "cloth_flow": -2},
        {"ox": 8, "oy": 0, "crouch": 7, "lean": 9, "fl_x": 12, "bl_x": -11, "fa_ang": 32, "fa_len": 13, "ba_ang": 164, "ba_len": 9, "sword_ang": 38, "cloth_flow": -9,
         "smears": [
             (33, 35, 26, 25, -135, 55, 13, (255, 188, 92, 240), (255, 255, 255, 255)),
             (34, 36, 21, 19, -118, 44, 6, (255, 92, 72, 190), (255, 236, 220, 235)),
         ]},
        {"ox": 9, "oy": 0, "crouch": 10, "lean": 10, "fl_x": 13, "bl_x": -12, "fk_bend": 3, "fa_ang": 52, "fa_len": 13, "ba_ang": 168, "ba_len": 9, "sword_ang": 62, "cloth_flow": -10,
         "smears": [(35, 40, 24, 18, -55, 72, 7, (255, 196, 96, 175), (255, 255, 255, 220))],
         "sparks": [(48, 61, 46, 8, 10, 150, 30, (255, 246, 220, 255), (255, 176, 84, 240))]},
        {"ox": 9, "oy": 0, "crouch": 11, "lean": 9, "fl_x": 12, "bl_x": -12, "fk_bend": 3, "fa_ang": 58, "fa_len": 12, "ba_ang": 162, "ba_len": 9, "sword_ang": 70, "cloth_flow": -8,
         "sparks": [(47, 61, 48, 6, 8, 140, 22, (255, 240, 208, 255), (240, 150, 70, 230))]},
        {"ox": 7, "crouch": 8, "lean": 6, "fl_x": 10, "bl_x": -10, "fa_ang": 56, "fa_len": 12, "ba_ang": 150, "ba_len": 9, "sword_ang": 60, "cloth_flow": -6},
        {"ox": 3, "crouch": 7, "lean": 5, "fl_x": 8, "bl_x": -9, "fa_ang": 112, "fa_len": 9, "ba_ang": 86, "ba_len": 8, "sword_ang": 142, "cloth_flow": -5},
    ]
    save_sheet("asep_p3_atk4", [add_ground_shadow(render_asep_frame(p), 19 + p.get("ox", 0), 41 + p.get("ox", 0), 61) for p in p3_atk4])

    # 10e-4. asep_p3_followup (7 frames): Fast double cross-slash / spin follow-up
    p3_followup = [
        {"ox": -2, "crouch": 6, "lean": 1, "fl_x": 7, "bl_x": -8, "fa_ang": 128, "fa_len": 9, "ba_ang": 96, "ba_len": 8, "sword_ang": 156, "cloth_flow": -2},
        {"ox": 7, "crouch": 5, "lean": 9, "fl_x": 12, "bl_x": -10, "fa_ang": 12, "fa_len": 12, "ba_ang": 164, "ba_len": 9, "sword_ang": 8, "cloth_flow": -8,
         "smears": [(34, 36, 25, 15, -92, 58, 12, (255, 206, 110, 240), (255, 255, 255, 255)),
                    (36, 37, 20, 11, -70, 48, 6, (255, 92, 96, 190), (255, 236, 224, 235))]},
        {"ox": 9, "crouch": 5, "lean": 8, "fl_x": 12, "bl_x": -10, "fa_ang": 30, "fa_len": 12, "ba_ang": 158, "ba_len": 9, "sword_ang": 28, "cloth_flow": -6},
        {"ox": 4, "crouch": 3, "lean": 5, "fl_x": 10, "bl_x": -9, "fa_ang": -52, "fa_len": 12, "ba_ang": 146, "ba_len": 9, "sword_ang": -66, "cloth_flow": -5,
         "smears": [(35, 34, 24, 22, 72, -100, 12, (255, 196, 96, 235), (255, 255, 255, 255)),
                    (37, 35, 19, 17, 50, -86, 6, (255, 90, 100, 185), (255, 230, 220, 230))]},
        {"ox": 6, "crouch": 2, "lean": 6, "fl_x": 11, "bl_x": -9, "fa_ang": -66, "fa_len": 12, "ba_ang": 150, "ba_len": 9, "sword_ang": -82, "cloth_flow": -4,
         "smears": [(36, 33, 22, 18, 40, -96, 6, (255, 210, 120, 175), (255, 255, 255, 220))]},
        {"ox": 5, "crouch": 3, "lean": 6, "fl_x": 10, "bl_x": -9, "fa_ang": -30, "fa_len": 11, "ba_ang": 142, "ba_len": 9, "sword_ang": -44, "cloth_flow": -4},
        {"ox": 3, "crouch": 5, "lean": 5, "fl_x": 8, "bl_x": -9, "fa_ang": 112, "fa_len": 9, "ba_ang": 92, "ba_len": 8, "sword_ang": 144, "cloth_flow": -4},
    ]
    save_sheet("asep_p3_followup", [add_ground_shadow(render_asep_frame(p), 19 + p.get("ox", 0), 41 + p.get("ox", 0), 61) for p in p3_followup])

    # 10e-5. asep_p3_ult_duka (10 frames): Uncontrolled grief-fuelled butcher's flurry -> finisher
    p3_ult = [
        {"ox": 0, "crouch": 8, "lean": 8, "fl_x": 10, "bl_x": -11, "fa_ang": 142, "fa_len": 10, "ba_ang": 156, "ba_len": 9, "sword_ang": 160, "cloth_flow": -10,
         "speed_lines": [(3, 33, 16, (255, 196, 96, 210)), (5, 45, 14, (255, 96, 82, 190))]},
        {"ox": 8, "crouch": 6, "lean": 10, "fl_x": 13, "bl_x": -11, "fa_ang": 6, "fa_len": 13, "ba_ang": 166, "ba_len": 9, "sword_ang": 2, "cloth_flow": -11,
         "smears": [(35, 35, 27, 16, -100, 60, 13, (255, 202, 104, 245), (255, 255, 255, 255)),
                    (37, 36, 22, 12, -80, 50, 6, (255, 88, 90, 200), (255, 234, 222, 240))]},
        {"ox": 10, "crouch": 3, "lean": 8, "fl_x": 14, "bl_x": -10, "fa_ang": -58, "fa_len": 13, "ba_ang": 158, "ba_len": 9, "sword_ang": -74, "cloth_flow": -9,
         "smears": [(36, 33, 25, 23, 76, -104, 13, (255, 188, 92, 240), (255, 255, 255, 255)),
                    (38, 34, 20, 18, 54, -90, 6, (255, 86, 92, 190), (255, 230, 220, 235))]},
        {"ox": 2, "oy": -4, "crouch": 3, "lean": -3, "fl_x": 7, "bl_x": -9, "fa_ang": -108, "fa_len": 12, "ba_ang": 70, "ba_len": 8, "sword_ang": -132, "cloth_flow": 2},
        {"ox": 9, "crouch": 8, "lean": 10, "fl_x": 13, "bl_x": -12, "fa_ang": 40, "fa_len": 13, "ba_ang": 168, "ba_len": 9, "sword_ang": 48, "cloth_flow": -10,
         "smears": [(34, 37, 26, 24, -128, 64, 13, (255, 200, 100, 240), (255, 255, 255, 255))],
         "sparks": [(48, 61, 47, 7, 9, 145, 28, (255, 246, 220, 255), (255, 170, 80, 240))]},
        {"ox": 6, "crouch": 2, "lean": 7, "fl_x": 11, "bl_x": -9, "fa_ang": -70, "fa_len": 13, "ba_ang": 154, "ba_len": 9, "sword_ang": -86, "cloth_flow": -6,
         "smears": [(36, 32, 23, 20, 60, -100, 12, (255, 196, 96, 230), (255, 255, 255, 250))]},
        {"ox": 8, "crouch": 5, "lean": 9, "fl_x": 13, "bl_x": -11, "fa_ang": 18, "fa_len": 13, "ba_ang": 164, "ba_len": 9, "sword_ang": 24, "cloth_flow": -10,
         "smears": [(35, 36, 27, 17, -92, 62, 13, (255, 204, 108, 240), (255, 255, 255, 255))]},
        {"ox": 1, "oy": -5, "crouch": 2, "lean": -4, "fl_x": 7, "bl_x": -9, "fa_ang": -100, "fa_len": 12, "ba_ang": 68, "ba_len": 8, "sword_ang": -126, "cloth_flow": 3},
        {"ox": 10, "oy": 0, "crouch": 12, "lean": 11, "fl_x": 14, "bl_x": -13, "fk_bend": 3, "fa_ang": 54, "fa_len": 13, "ba_ang": 170, "ba_len": 9, "sword_ang": 64, "cloth_flow": -12,
         "smears": [(34, 38, 28, 27, -138, 70, 15, (255, 196, 96, 250), (255, 255, 255, 255)),
                    (36, 40, 22, 20, -60, 76, 7, (255, 82, 88, 205), (255, 236, 224, 245))],
         "sparks": [(48, 61, 51, 10, 12, 130, 52, (255, 250, 236, 255), (255, 176, 84, 245))]},
        {"ox": 3, "crouch": 9, "lean": 3, "head_ox": -2, "head_oy": 1, "fl_x": 8, "bl_x": -9, "fa_ang": 118, "fa_len": 10, "ba_ang": 98, "ba_len": 8, "sword_ang": 150, "cloth_flow": 4, "blink": True},
    ]
    save_sheet("asep_p3_ult_duka", [add_ground_shadow(render_asep_frame(p), 19 + p.get("ox", 0), 41 + p.get("ox", 0), 61) for p in p3_ult])

    # 10f. asep_skill_kilat (10 frames): Skill 1 — Kilat Golok (Low silat kuda-kuda -> ground-scrape sparks -> lightning dash-through -> white-gold cross-cut -> recovery)
    skill_kilat = [
        # f0: Low silat kuda-kuda, golok tip dragged along marble (charge scrape sparks)
        {"ox": -3, "crouch": 11, "lean": 7, "fl_x": 10, "bl_x": -12, "fk_bend": 3, "bk_bend": 0,
         "fa_ang": 150, "fa_len": 9, "ba_ang": 164, "ba_len": 8, "sword_ang": 176, "cloth_flow": -7,
         "sparks": [(43, 61, 1, 6, 7, 168, 28, (255, 246, 196, 255), (255, 196, 84, 235))]},
        # f1: Deeper coil, steel glint crackling along the edge
        {"ox": -4, "crouch": 12, "lean": 9, "fl_x": 11, "bl_x": -13, "fk_bend": 3, "bk_bend": 0,
         "fa_ang": 158, "fa_len": 9, "ba_ang": 168, "ba_len": 8, "sword_ang": 178, "cloth_flow": -9,
         "speed_lines": [(12, 43, 11, (255, 232, 150, 230)), (14, 49, 13, (206, 232, 246, 220))],
         "sparks": [(46, 61, 2, 7, 8, 165, 20, (255, 255, 255, 255), (255, 200, 90, 240))]},
        # f2: Blazing lightning dash-through blur
        {"ox": 5, "crouch": 8, "lean": 13, "fl_x": 14, "bl_x": -14, "fk_bend": 3, "bk_bend": 0,
         "fa_ang": 170, "fa_len": 11, "ba_ang": 172, "ba_len": 9, "sword_ang": 178, "cloth_flow": -13,
         "speed_lines": [(2, 26, 24, (255, 236, 158, 245)), (4, 38, 26, (255, 255, 255, 240)), (6, 48, 20, (206, 232, 246, 220))],
         "sparks": [(48, 61, 3, 6, 9, 160, 15, (255, 250, 210, 255), (255, 190, 72, 235))]},
        # f3: Cross-up mid-dash, blade slicing upward
        {"ox": 8, "crouch": 7, "lean": 12, "fl_x": 15, "bl_x": -13, "fk_bend": 3,
         "fa_ang": 150, "fa_len": 12, "ba_ang": 168, "ba_len": 9, "sword_ang": 155, "cloth_flow": -13,
         "speed_lines": [(1, 24, 26, (255, 240, 170, 245)), (3, 36, 28, (255, 255, 255, 245)), (5, 46, 22, (214, 238, 250, 225))]},
        # f4: Charge-Release cross-cut — white-gold wind pressure + steel glint
        {"ox": 9, "crouch": 6, "lean": 11, "fl_x": 14, "bl_x": -12,
         "fa_ang": 10, "fa_len": 13, "ba_ang": 164, "ba_len": 9, "sword_ang": 6, "cloth_flow": -11,
         "smears": [
             (35, 37, 27, 12, -72, 52, 11, (255, 226, 136, 245), (255, 255, 255, 255)),
             (36, 36, 22, 9, -60, 40, 5, (208, 234, 248, 225), (255, 255, 255, 240)),
         ],
         "sparks": [(49, 60, 4, 6, 8, 150, 20, (255, 252, 224, 255), (255, 196, 80, 240))]},
        # f5: Delayed cross-up rising flick
        {"ox": 8, "crouch": 5, "lean": 8, "fl_x": 12, "bl_x": -10,
         "fa_ang": -52, "fa_len": 12, "ba_ang": 156, "ba_len": 9, "sword_ang": -66, "cloth_flow": -8,
         "smears": [(33, 35, 23, 20, 66, -86, 9, (255, 224, 132, 242), (255, 255, 255, 255))]},
        # f6: Downward follow-through cross-cut
        {"ox": 7, "crouch": 6, "lean": 6, "fl_x": 11, "bl_x": -9,
         "fa_ang": 30, "fa_len": 11, "ba_ang": 148, "ba_len": 9, "sword_ang": 38, "cloth_flow": -6,
         "smears": [(32, 37, 21, 15, -42, 66, 5, (255, 230, 146, 175), (255, 255, 255, 210))]},
        # f7: Low stance settle, wind dissipating
        {"ox": 5, "crouch": 5, "lean": 4, "fl_x": 9, "bl_x": -8,
         "fa_ang": 42, "fa_len": 10, "ba_ang": 142, "ba_len": 8, "sword_ang": 22, "cloth_flow": -4},
        # f8: Crisp recovery rise
        {"ox": 3, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -7,
         "fa_ang": 32, "fa_len": 10, "ba_ang": 138, "ba_len": 8, "sword_ang": -12, "cloth_flow": -2},
        # f9: Return to guard stance
        {"ox": 1, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6,
         "fa_ang": 25, "fa_len": 10, "ba_ang": 135, "ba_len": 8, "sword_ang": -26, "cloth_flow": -1},
    ]
    save_sheet("asep_skill_kilat", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 42 + p.get("ox", 0), 61) for p in skill_kilat])

    # 10g. asep_skill_wave (8 frames): Skill 2 — Gelombang Tekad (Charge scrape -> windup -> white-gold crescent wave release -> recovery)
    skill_wave = [
        # f0: Charge-Release — low silat kuda-kuda, golok edge grinding the marble (spark shower)
        {"ox": -4, "crouch": 10, "lean": -2, "fl_x": 9, "bl_x": -12, "fk_bend": 3, "bk_bend": 0,
         "fa_ang": 154, "fa_len": 10, "ba_ang": 120, "ba_len": 8, "sword_ang": 174, "cloth_flow": -2,
         "sparks": [(42, 61, 11, 7, 8, 170, 30, (255, 246, 190, 255), (255, 188, 70, 235))]},
        # f1: Coil — blade scooped up, gold sparks crawling up the steel
        {"ox": -4, "crouch": 8, "lean": -4, "fl_x": 8, "bl_x": -11, "fk_bend": 2,
         "fa_ang": -120, "fa_len": 10, "ba_ang": 112, "ba_len": 8, "sword_ang": -148, "cloth_flow": 2,
         "speed_lines": [(15, 25, 12, (255, 232, 152, 225))],
         "sparks": [(38, 60, 12, 5, 6, 150, 20, (255, 250, 212, 255), (255, 194, 78, 225))]},
        # f2: Crescent release — white-gold wind pressure tears outward
        {"ox": 6, "crouch": 5, "lean": 8, "fl_x": 12, "bl_x": -10,
         "fa_ang": 10, "fa_len": 12, "ba_ang": 160, "ba_len": 9, "sword_ang": 12, "cloth_flow": -8,
         "smears": [(34, 36, 26, 24, -112, 66, 12, (255, 226, 134, 248), (255, 255, 255, 255))],
         "sparks": [(47, 60, 13, 5, 7, 145, 15, (255, 252, 224, 255), (255, 198, 82, 230))]},
        # f3: Full crescent wave bloom — white-gold pressure + steel glint edge
        {"ox": 7, "crouch": 5, "lean": 9, "fl_x": 13, "bl_x": -10,
         "fa_ang": 34, "fa_len": 12, "ba_ang": 164, "ba_len": 9, "sword_ang": 44, "cloth_flow": -9,
         "smears": [
             (35, 38, 27, 23, -66, 80, 11, (255, 214, 108, 225), (255, 255, 255, 250)),
             (36, 37, 21, 17, -50, 68, 6, (212, 236, 250, 220), (255, 255, 255, 240)),
         ]},
        # f4: Follow-through
        {"ox": 6, "crouch": 5, "lean": 7, "fl_x": 11, "bl_x": -9,
         "fa_ang": 46, "fa_len": 11, "ba_ang": 154, "ba_len": 9, "sword_ang": 56, "cloth_flow": -7,
         "smears": [(34, 39, 22, 17, -26, 72, 5, (255, 228, 150, 155), (255, 255, 255, 195))]},
        # f5: Settle
        {"ox": 4, "crouch": 5, "lean": 5, "fl_x": 9, "bl_x": -8,
         "fa_ang": 40, "fa_len": 10, "ba_ang": 146, "ba_len": 8, "sword_ang": 32, "cloth_flow": -4},
        # f6: Recovery
        {"ox": 2, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -7,
         "fa_ang": 32, "fa_len": 10, "ba_ang": 138, "ba_len": 8, "sword_ang": 0, "cloth_flow": -2},
        # f7: Return to guard
        {"ox": 1, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6,
         "fa_ang": 25, "fa_len": 10, "ba_ang": 135, "ba_len": 8, "sword_ang": -24, "cloth_flow": -1},
    ]
    save_sheet("asep_skill_wave", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 42 + p.get("ox", 0), 61) for p in skill_wave])

    # 10h. asep_ult_surya (14 frames): Ultimate — Tebasan Surya Pungkasan (Low kuda-kuda scrape -> Judgment Cut blitz -> white-gold finisher)
    ult_surya = [
        # f0-f1: Deep silat focus crouch, golok tip sparking on marble
        {"ox": -2, "crouch": 10, "lean": 6, "fl_x": 10, "bl_x": -12, "fk_bend": 3,
         "fa_ang": 136, "fa_len": 9, "ba_ang": 150, "ba_len": 8, "sword_ang": 172, "cloth_flow": -5,
         "sparks": [(42, 61, 31, 6, 7, 168, 28, (255, 246, 192, 255), (255, 190, 72, 235))]},
        {"ox": -3, "crouch": 11, "lean": 8, "fl_x": 11, "bl_x": -13, "fk_bend": 3,
         "fa_ang": 144, "fa_len": 9, "ba_ang": 156, "ba_len": 8, "sword_ang": 176, "cloth_flow": -7,
         "speed_lines": [(8, 36, 16, (255, 236, 152, 240)), (10, 46, 14, (212, 236, 250, 225))],
         "sparks": [(45, 61, 32, 7, 8, 165, 22, (255, 252, 224, 255), (255, 194, 78, 240))]},
        # f2-f3: Vanish blink dash
        {"ox": 8, "crouch": 7, "lean": 12, "fl_x": 15, "bl_x": -13, "fa_ang": 168, "fa_len": 11, "ba_ang": 172, "ba_len": 9, "sword_ang": 178, "cloth_flow": -13,
         "speed_lines": [(0, 26, 28, (255, 238, 162, 245)), (2, 38, 30, (255, 255, 255, 245))]},
        {"ox": 10, "crouch": 6, "lean": 12, "fl_x": 15, "bl_x": -12, "fa_ang": 162, "fa_len": 11, "ba_ang": 168, "ba_len": 9, "sword_ang": 165, "cloth_flow": -12,
         "speed_lines": [(0, 22, 30, (255, 255, 255, 245)), (2, 42, 28, (255, 236, 152, 245))]},
        # f4-f8: Multi-angle omnislash blitz (white-gold wind pressure)
        {"ox": 6, "crouch": 4, "lean": 9, "fl_x": 12, "bl_x": -9, "fa_ang": 0, "fa_len": 12, "ba_ang": 162, "ba_len": 9, "sword_ang": -4, "cloth_flow": -9,
         "smears": [(32, 36, 26, 14, -95, 55, 11, (255, 228, 138, 248), (255, 255, 255, 255))]},
        {"ox": 5, "oy": -4, "crouch": 2, "lean": 7, "fl_x": 11, "bl_x": -8, "fa_ang": -68, "fa_len": 12, "ba_ang": 150, "ba_len": 9, "sword_ang": -82, "cloth_flow": -7,
         "smears": [(32, 33, 25, 20, 75, -95, 11, (255, 218, 116, 248), (255, 255, 255, 255))]},
        {"ox": 7, "oy": -2, "crouch": 4, "lean": 10, "fl_x": 13, "bl_x": -10, "fa_ang": 38, "fa_len": 12, "ba_ang": 164, "ba_len": 9, "sword_ang": 45, "cloth_flow": -9,
         "smears": [(34, 37, 26, 18, -115, 65, 11, (255, 230, 142, 248), (255, 255, 255, 255))]},
        {"ox": 4, "oy": -6, "crouch": 1, "lean": 4, "fl_x": 9, "bl_x": -7, "fa_ang": -85, "fa_len": 12, "ba_ang": 144, "ba_len": 8, "sword_ang": -105, "cloth_flow": -6,
         "smears": [(31, 32, 25, 22, 85, -110, 11, (255, 216, 112, 248), (255, 255, 255, 255))]},
        {"ox": 8, "crouch": 4, "lean": 11, "fl_x": 14, "bl_x": -10, "fa_ang": 0, "fa_len": 13, "ba_ang": 168, "ba_len": 9, "sword_ang": 0, "cloth_flow": -10,
         "smears": [(35, 37, 26, 10, -35, 35, 10, (255, 238, 162, 248), (255, 255, 255, 255))]},
        # f9-f11: High apex & Surya Pungkasan finisher cleave
        {"ox": 2, "oy": -9, "crouch": 0, "lean": -2, "fl_x": 6, "bl_x": -6, "fa_ang": -112, "fa_len": 12, "ba_ang": 70, "ba_len": 8, "sword_ang": -138, "cloth_flow": 3},
        {"ox": 9, "oy": 0, "crouch": 9, "lean": 11, "fl_x": 14, "bl_x": -12, "fk_bend": 3,
         "fa_ang": 36, "fa_len": 13, "ba_ang": 168, "ba_len": 9, "sword_ang": 42, "cloth_flow": -11,
         "smears": [
             (33, 35, 27, 26, -140, 70, 14, (255, 222, 116, 252), (255, 255, 255, 255)),
             (33, 36, 22, 19, -125, 55, 8, (255, 244, 192, 238), (255, 255, 255, 250)),
         ],
         "sparks": [(50, 61, 33, 6, 8, 150, 25, (255, 252, 224, 255), (255, 196, 80, 240))]},
        {"ox": 9, "oy": 0, "crouch": 8, "lean": 9, "fl_x": 13, "bl_x": -11, "fk_bend": 3,
         "fa_ang": 48, "fa_len": 12, "ba_ang": 160, "ba_len": 9, "sword_ang": 56, "cloth_flow": -9,
         "smears": [(35, 38, 23, 18, -50, 75, 6, (255, 222, 122, 160), (255, 255, 255, 200))]},
        # f12-f13: Sheathe & heroic rise
        {"ox": 6, "crouch": 6, "lean": 5, "fl_x": 9, "bl_x": -8, "fa_ang": 40, "fa_len": 11, "ba_ang": 146, "ba_len": 8, "sword_ang": 28, "cloth_flow": -5},
        {"ox": 3, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -7, "fa_ang": 26, "fa_len": 10, "ba_ang": 136, "ba_len": 8, "sword_ang": -22, "cloth_flow": -2},
    ]
    save_sheet("asep_ult_surya", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 42 + p.get("ox", 0), 61) for p in ult_surya])

    # 10i. Ending D bridal-crash variants (64x64): downhill Asep in his worn indigo tunic,
    # cross-strap & leather hip satchel. Wary cornered guard, breach slash, and blade-lock clash.
    wedding_guard = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        bob = round(math.sin(phase) * 0.8 + 0.5)
        sway = round(math.sin(phase - 0.6) * 1.4)
        wedding_guard.append(add_ground_shadow(render_asep_frame({
            "wedding": True,
            "crouch": 3 + bob,
            "lean": 3,
            "fl_x": 7, "bl_x": -7,
            "fa_ang": 22 + math.sin(phase) * 4, "fa_len": 9,
            "ba_ang": 138 - math.sin(phase) * 3, "ba_len": 8,
            "sword_ang": -30 + math.sin(phase) * 3,
            "cloth_flow": -3 + sway,
            "blink": i == 5,
        }), 20, 40, 61))
    save_sheet("asep_wedding_guard", wedding_guard)

    wedding_breach = [
        # f0: Low charge coil bursting through the door
        {"wedding": True, "ox": -2, "crouch": 6, "lean": 7, "fl_x": 9, "bl_x": -10, "fa_ang": 150, "fa_len": 9, "ba_ang": 70, "ba_len": 8, "sword_ang": 168, "cloth_flow": -6,
         "speed_lines": [(4, 34, 14, (190, 220, 255, 190))]},
        # f1: Big forward horizontal sabetan through the doorway guards
        {"wedding": True, "ox": 6, "crouch": 4, "lean": 8, "fl_x": 11, "bl_x": -9, "fa_ang": 20, "fa_len": 11, "ba_ang": 158, "ba_len": 9, "sword_ang": 16, "cloth_flow": -7,
         "smears": [(33, 39, 24, 12, -82, 40, 10, (60, 196, 234, 225), (236, 253, 255, 250))]},
        {"wedding": True, "ox": 8, "crouch": 4, "lean": 8, "fl_x": 12, "bl_x": -9, "fa_ang": 6, "fa_len": 11, "ba_ang": 166, "ba_len": 9, "sword_ang": 2, "cloth_flow": -9,
         "smears": [(34, 40, 23, 11, -60, 54, 9, (72, 208, 242, 210), (255, 255, 255, 245))]},
        # f3: Spinning reversal — backhand carve opposite direction
        {"wedding": True, "ox": 5, "crouch": 3, "lean": 5, "fl_x": 10, "bl_x": -8, "fa_ang": -66, "fa_len": 11, "ba_ang": 152, "ba_len": 9, "sword_ang": -80, "cloth_flow": -7,
         "smears": [(35, 36, 23, 19, 68, -86, 10, (60, 196, 234, 230), (255, 255, 255, 255))]},
        {"wedding": True, "ox": 6, "crouch": 2, "lean": 6, "fl_x": 11, "bl_x": -8, "fa_ang": -78, "fa_len": 11, "ba_ang": 160, "ba_len": 9, "sword_ang": -92, "cloth_flow": -6,
         "smears": [(36, 35, 22, 18, 30, -96, 6, (44, 186, 228, 140), (236, 253, 255, 185))]},
        {"wedding": True, "ox": 4, "crouch": 4, "lean": 4, "fl_x": 9, "bl_x": -8, "fa_ang": 20, "fa_len": 10, "ba_ang": 144, "ba_len": 8, "sword_ang": 18, "cloth_flow": -4},
        {"wedding": True, "ox": 2, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -6, "fa_ang": 28, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": 0, "cloth_flow": -3},
        {"wedding": True, "ox": 1, "crouch": 2, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 26, "fa_len": 9, "ba_ang": 135, "ba_len": 8, "sword_ang": -24, "cloth_flow": -2},
    ]
    save_sheet("asep_wedding_breach_slash", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in wedding_breach])

    wedding_clash = [
        # f0-f1: Coil & brace into blade-lock
        {"wedding": True, "ox": -2, "crouch": 5, "lean": -2, "fl_x": 5, "bl_x": -7, "fa_ang": -20, "fa_len": 10, "ba_ang": 60, "ba_len": 8, "sword_ang": -95, "cloth_flow": 1},
        {"wedding": True, "ox": -1, "crouch": 6, "lean": 0, "fl_x": 6, "bl_x": -8, "fa_ang": -10, "fa_len": 10, "ba_ang": 48, "ba_len": 8, "sword_ang": -85, "cloth_flow": 2,
         "sparks": [(44, 33, 5, 5, 7, 150, 12, (255, 248, 208, 255), (255, 200, 90, 230))]},
        # f2-f3: Blade-lock — both hands straining, feet braced, sparks screaming off the edge
        {"wedding": True, "ox": 0, "crouch": 7, "lean": 2, "fl_x": 7, "bl_x": -9, "fa_ang": 0, "fa_len": 11, "ba_ang": 36, "ba_len": 9, "sword_ang": -70, "cloth_flow": 3,
         "smears": [(43, 33, 10, 12, -95, 30, 3, (255, 244, 190, 180), (255, 255, 255, 220))],
         "sparks": [(45, 34, 6, 6, 8, 155, 16, (255, 252, 224, 255), (255, 196, 80, 235))]},
        {"wedding": True, "ox": 1, "crouch": 7, "lean": 3, "fl_x": 7, "bl_x": -9, "fa_ang": 6, "fa_len": 11, "ba_ang": 30, "ba_len": 9, "sword_ang": -64, "cloth_flow": 3,
         "sparks": [(45, 34, 7, 6, 8, 150, 14, (255, 250, 212, 255), (255, 198, 82, 230))]},
        # f4-f5: Tangkis balik — breaking the lock with a snap
        {"wedding": True, "ox": 4, "crouch": 4, "lean": 6, "fl_x": 9, "bl_x": -8, "fa_ang": 30, "fa_len": 11, "ba_ang": 150, "ba_len": 9, "sword_ang": 24, "cloth_flow": -6,
         "smears": [(35, 36, 22, 14, -70, 55, 9, (255, 220, 118, 230), (255, 255, 255, 250))]},
        {"wedding": True, "ox": 6, "crouch": 3, "lean": 7, "fl_x": 10, "bl_x": -9, "fa_ang": 20, "fa_len": 11, "ba_ang": 156, "ba_len": 9, "sword_ang": 16, "cloth_flow": -7,
         "smears": [(36, 38, 23, 12, -40, 62, 6, (60, 198, 234, 190), (255, 255, 255, 235))]},
        # f6-f7: Rising upward crown-cleaving tebasan
        {"wedding": True, "ox": 4, "oy": -3, "crouch": 2, "lean": 5, "fl_x": 8, "bl_x": -7, "fa_ang": -70, "fa_len": 11, "ba_ang": 148, "ba_len": 9, "sword_ang": -88, "cloth_flow": -4,
         "smears": [(34, 34, 22, 19, 78, -92, 9, (255, 226, 132, 240), (255, 255, 255, 255))]},
        {"wedding": True, "ox": 6, "crouch": 3, "lean": 6, "fl_x": 9, "bl_x": -8, "fa_ang": 34, "fa_len": 11, "ba_ang": 156, "ba_len": 9, "sword_ang": 30, "cloth_flow": -5,
         "smears": [(35, 37, 23, 16, -105, 60, 7, (255, 220, 120, 165), (255, 255, 255, 210))]},
        # f8-f9: Sword-disarming downward finish & settle
        {"wedding": True, "ox": 7, "crouch": 4, "lean": 8, "fl_x": 11, "bl_x": -9, "fa_ang": 44, "fa_len": 11, "ba_ang": 160, "ba_len": 9, "sword_ang": 50, "cloth_flow": -8,
         "smears": [(36, 39, 22, 16, -30, 70, 5, (255, 226, 136, 150), (255, 255, 255, 195))]},
        {"wedding": True, "ox": 4, "crouch": 3, "lean": 4, "fl_x": 8, "bl_x": -7, "fa_ang": 30, "fa_len": 10, "ba_ang": 140, "ba_len": 8, "sword_ang": 6, "cloth_flow": -3},
    ]
    save_sheet("asep_wedding_clash", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in wedding_clash])

    # 10i2. asep_wedding_rush (8 frames): reckless leaping breach across the altar, golok
    # whipped from a deep coil into a flying diagonal sabetan and a hard landing.
    wedding_rush = [
        # f0: deep coil — hips loaded low and back, golok drawn far back at the hip,
        # with a short wind streak hugging the torso's trailing edge (no floating lines).
        {"wedding": True, "ox": -2, "crouch": 9, "lean": -4, "fl_x": 6, "bl_x": -12,
         "fk_bend": 4, "bk_bend": 3, "fa_ang": 158, "fa_len": 9, "ba_ang": 40, "ba_len": 8,
         "sword_ang": 174, "cloth_flow": 4,
         "smears": [(30, 42, 12, 11, 152, 230, 5, (120, 196, 255, 120), (226, 244, 255, 165))]},
        # f1: explosive launch — back leg fires, front knee drives up, torso spears forward,
        # golok whipping up and back while a long streak trails along the rear leg/hip.
        {"wedding": True, "ox": 2, "oy": -2, "crouch": 2, "lean": 9, "fl_x": 15, "bl_x": -15,
         "fk_bend": 5, "bk_bend": 1, "fa_ang": 190, "fa_len": 10, "ba_ang": 150, "ba_len": 9,
         "sword_ang": 218, "cloth_flow": -10,
         "smears": [(33, 43, 15, 12, 150, 228, 5, (140, 208, 255, 135), (232, 248, 255, 175))]},
        # f2: airborne full-body lunge apex, blade cocked diagonally overhead
        {"wedding": True, "ox": 3, "oy": -8, "crouch": 0, "lean": 12, "fl_x": 16, "bl_x": -15,
         "fk_bend": 5, "bk_bend": 2, "fa_ang": -70, "fa_len": 11, "ba_ang": 100, "ba_len": 9,
         "sword_ang": -100, "cloth_flow": -13},
        # f3: descending diagonal sabetan carving through the altar air
        {"wedding": True, "ox": 7, "oy": -2, "crouch": 3, "lean": 10, "fl_x": 15, "bl_x": -11,
         "fk_bend": 3, "bk_bend": 2, "fa_ang": 6, "fa_len": 11, "ba_ang": 158, "ba_len": 9,
         "sword_ang": 20, "cloth_flow": -11,
         "smears": [(38, 36, 26, 17, -112, 62, 11, (60, 200, 236, 238), (255, 255, 255, 255))]},
        # f4: low follow-through carve — blade rips down across the marble
        {"wedding": True, "ox": 9, "crouch": 7, "lean": 8, "fl_x": 13, "bl_x": -10,
         "fk_bend": 3, "bk_bend": 3, "fa_ang": 55, "fa_len": 11, "ba_ang": 150, "ba_len": 9,
         "sword_ang": 64, "cloth_flow": -8,
         "smears": [(40, 41, 21, 11, -28, 74, 6, (60, 200, 236, 175), (255, 255, 255, 215))]},
        # f5: hard landing crouch, blade planted into the marble, front-foot landing dust
        {"wedding": True, "ox": 5, "crouch": 10, "lean": 4, "fl_x": 11, "bl_x": -12,
         "fk_bend": 4, "bk_bend": 3, "fa_ang": 88, "fa_len": 10, "ba_ang": 130, "ba_len": 8,
         "sword_ang": 98, "cloth_flow": -3,
         "sparks": [(50, 61, 28, 7, 6, 150, 20, (255, 252, 224, 255), (255, 196, 80, 235))]},
        # f6: rise, blade sweeping back toward guard
        {"wedding": True, "ox": 3, "crouch": 5, "lean": 3, "fl_x": 9, "bl_x": -8,
         "fa_ang": 56, "fa_len": 10, "ba_ang": 128, "ba_len": 8, "sword_ang": 42, "cloth_flow": -3},
        # f7: settle into guard
        {"wedding": True, "ox": 1, "crouch": 3, "lean": 3, "fl_x": 7, "bl_x": -7,
         "fa_ang": 30, "fa_len": 9, "ba_ang": 138, "ba_len": 8, "sword_ang": -18, "cloth_flow": -2},
    ]
    save_sheet("asep_wedding_rush", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in wedding_rush])

    # 10i3. asep_wedding_multipary (8 frames): rapid consecutive tangkisan (f0-f3) flowing
    # straight into a heavy counter-finisher (f4-f6) and a settle (f7).
    wedding_multipary = [
        # f0: high deflection, sparks screaming off the blade
        {"wedding": True, "ox": -2, "crouch": 5, "lean": -3, "fl_x": 6, "bl_x": -8,
         "fa_ang": -60, "fa_len": 10, "ba_ang": 60, "ba_len": 8, "sword_ang": -78, "cloth_flow": 1,
         "sparks": [(44, 26, 7, 6, 8, 150, 16, (255, 250, 214, 255), (255, 196, 80, 235))]},
        # f1: cross-body tangkis
        {"wedding": True, "ox": 0, "crouch": 6, "lean": -1, "fl_x": 7, "bl_x": -9,
         "fa_ang": -18, "fa_len": 11, "ba_ang": 44, "ba_len": 8, "sword_ang": -54, "cloth_flow": 2,
         "sparks": [(46, 28, 7, 6, 8, 150, 14, (255, 250, 212, 255), (255, 198, 82, 230))]},
        # f2: low deflect
        {"wedding": True, "ox": 1, "crouch": 7, "lean": 1, "fl_x": 7, "bl_x": -9,
         "fa_ang": 26, "fa_len": 11, "ba_ang": 34, "ba_len": 8, "sword_ang": 8, "cloth_flow": 3,
         "sparks": [(46, 40, 7, 6, 8, 150, 14, (255, 248, 208, 255), (255, 196, 80, 230))]},
        # f3: rising parry snap
        {"wedding": True, "ox": -1, "crouch": 5, "lean": 2, "fl_x": 6, "bl_x": -8,
         "fa_ang": -70, "fa_len": 11, "ba_ang": 50, "ba_len": 8, "sword_ang": -88, "cloth_flow": 1,
         "smears": [(35, 34, 20, 18, 78, -92, 6, (255, 226, 132, 200), (255, 255, 255, 240))]},
        # f4: counter wind-up, coil down
        {"wedding": True, "ox": -3, "crouch": 7, "lean": -4, "fl_x": 6, "bl_x": -9,
         "fk_bend": 3, "bk_bend": 3, "fa_ang": 150, "fa_len": 10, "ba_ang": 70, "ba_len": 8,
         "sword_ang": 168, "cloth_flow": 2},
        # f5: heavy counter launch
        {"wedding": True, "ox": 6, "oy": -2, "crouch": 3, "lean": 9, "fl_x": 12, "bl_x": -10,
         "fk_bend": 3, "bk_bend": 2, "fa_ang": 4, "fa_len": 13, "ba_ang": 160, "ba_len": 9,
         "sword_ang": 12, "cloth_flow": -8,
         "smears": [(37, 36, 28, 16, -100, 58, 12, (255, 226, 132, 240), (255, 255, 255, 255))]},
        # f6: deep follow-through
        {"wedding": True, "ox": 9, "crouch": 6, "lean": 10, "fl_x": 13, "bl_x": -10,
         "fa_ang": 54, "fa_len": 12, "ba_ang": 156, "ba_len": 9, "sword_ang": 62, "cloth_flow": -8,
         "smears": [(40, 40, 24, 13, -40, 72, 7, (60, 200, 236, 180), (255, 255, 255, 220))]},
        # f7: recover guard
        {"wedding": True, "ox": 3, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -7,
         "fa_ang": 32, "fa_len": 10, "ba_ang": 140, "ba_len": 8, "sword_ang": 4, "cloth_flow": -3},
    ]
    save_sheet("asep_wedding_multipary", [add_ground_shadow(render_asep_frame(p), 20 + p.get("ox", 0), 40 + p.get("ox", 0), 61) for p in wedding_multipary])

    # 10j. asep_wedding_run_lower (8 frames): panicked downhill sprint toward Surni with the
    # golok deliberately lowered to his side so he does not threaten the wedding guests.
    run_lower_strides = [(-8, 8), (-6, 6), (-1, 1), (5, -5), (8, -8), (6, -6), (1, -1), (-5, 5)]
    run_lower_bobs = [0, 1, -1, -1, 0, 1, -1, -1]
    run_lower_frames = []
    for i, (fl, bl) in enumerate(run_lower_strides):
        bob = run_lower_bobs[i]
        run_lower_frames.append(add_ground_shadow(render_asep_frame({
            "wedding": True,
            "oy": bob if bob < 0 else 0,
            "crouch": 2 if bob > 0 else 1,
            "lean": 4,
            "fl_x": fl, "bl_x": bl,
            "fk_bend": 3 if fl > 0 else 1,
            "bk_bend": 1 if bl < 0 else 3,
            "fa_ang": 108 + round(math.sin((i / 8.0) * math.pi * 2) * 6), "fa_len": 9,
            "ba_ang": 150 - round(math.sin((i / 8.0) * math.pi * 2) * 8), "ba_len": 9,
            "sword_ang": 152 + round(math.sin((i / 8.0) * math.pi * 2) * 8),
            "cloth_flow": -5 - round(math.sin((i / 8.0) * math.pi * 4) * 1.4),
        }), 20, 42, 61))
    save_sheet("asep_wedding_run_lower", run_lower_frames)

    # 10j3. asep_wedding_run (6 frames): flat-ground breach sprint across the altar —
    # pure run cycle (no slash poses), golok held low at his side, sash & cloth trailing.
    run_strides = [(9, -9), (5, -3), (-1, 4), (8, -8), (3, -6), (-3, 2)]
    run_bobs = [0, -1, -1, -2, -1, 0]
    run_frames = []
    for i, (fl, bl) in enumerate(run_strides):
        bob = run_bobs[i]
        swing = math.sin((i / 6.0) * math.pi * 2)
        run_frames.append(add_ground_shadow(render_asep_frame({
            "wedding": True,
            "oy": bob,
            "crouch": 2,
            "lean": 6,
            "fl_x": fl, "bl_x": bl,
            "fk_bend": 3 if fl > 4 else 1,
            "bk_bend": 3 if bl < -4 else 1,
            "fa_ang": 104 + round(swing * 6), "fa_len": 9,
            "ba_ang": 148 - round(swing * 8), "ba_len": 9,
            "sword_ang": 150 + round(swing * 8),
            "cloth_flow": -6 - round(math.sin((i / 6.0) * math.pi * 4) * 1.5),
        }), 20, 42, 61))
    save_sheet("asep_wedding_run", run_frames)

    # 10k. asep_wedding_turn_shock (4 frames): Asep whips his head back over his shoulder in
    # shock as Surni screams, golok still hanging low from his running grip.
    turn_shock_wedding_specs = [
        {"crouch": 1, "lean": 0, "head_ox": -1, "head_oy": 0, "fl_x": 4, "bl_x": -4, "fa_ang": 78, "ba_ang": 112, "sword_ang": 150, "cloth_flow": 0},
        {"crouch": 2, "lean": -1, "head_ox": -3, "head_oy": 0, "fl_x": 4, "bl_x": -4, "fa_ang": 54, "ba_ang": 122, "sword_ang": 145, "cloth_flow": 2},
        {"crouch": 2, "lean": -2, "head_ox": -3, "head_oy": 0, "fl_x": 4, "bl_x": -4, "fa_ang": 44, "ba_ang": 128, "sword_ang": 140, "cloth_flow": 2},
        {"crouch": 3, "lean": -2, "head_ox": -3, "head_oy": 1, "fl_x": 4, "bl_x": -4, "fa_ang": 38, "ba_ang": 134, "sword_ang": 136, "cloth_flow": 3},
    ]
    turn_shock_wedding_frames = []
    for p in turn_shock_wedding_specs:
        frame = render_asep_frame({
            **p,
            "wedding": True,
            "look_back": True,
            "shocked": True,
            "fa_len": 9,
            "ba_len": 9,
            "sword_visible": True,
            "sword_sheathed": False,
            "scabbard_empty": True,
        })
        turn_shock_wedding_frames.append(add_ground_shadow(frame, 20, 40, 61))
    save_sheet("asep_wedding_turn_shock", turn_shock_wedding_frames)

    # 10l. asep_wedding_death (8 frames): stabbed in the back in his downhill satchel costume.
    save_sheet("asep_wedding_death", [render_asep_p3_death_frame(i, wedding=True) for i in range(8)])


def render_asep_hill_walk_frame(frame_idx: int) -> Image.Image:
    """
    Renders a 6-frame 64x64 3/4 back-view walking-away sprite for Asep on the misty hill (cg_ending_a.png):
    indigo-blue tunic, diagonal brown leather strap, brown waist satchel on right hip,
    dark pants, brown boots, messy black hair turned slightly 3/4 right, NO golok/scabbard.
    Natural contact/passing stride with knee bend, heel lift, opposing arm swing and wind-blown hair/hem.
    """
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = ASEP_PAL

    cx = 31
    cy = 62
    phase = (frame_idx / 6.0) * math.pi * 2
    stride = math.sin(phase)
    bob = -1 if abs(stride) < 0.35 else 0
    wind = round(math.sin(phase + 0.9) * 1.6)
    hem_flap = 1 if frame_idx in (1, 2) else (-1 if frame_idx in (4, 5) else 0)

    hip_y = cy - 17 + bob
    sh_y = hip_y - 13
    hx, hy = cx + 1, sh_y - 7

    # Natural alternating leg swing with knee bend, foot lift and heel roll
    left_x = cx - 3 + round(stride * 2.0)
    right_x = cx + 3 - round(stride * 2.0)
    left_lift = 2 if stride > 0.45 else 0
    right_lift = 2 if stride < -0.45 else 0
    left_knee = ((cx - 3 + left_x) // 2 - 1, (hip_y + cy) // 2 - 1 + (1 if stride > 0.45 else 0))
    right_knee = ((cx + 3 + right_x) // 2 + 1, (hip_y + cy) // 2 - 1 + (1 if stride < -0.45 else 0))

    # Left (back) leg
    draw_poly_limb(d, (cx - 3, hip_y), left_knee, 3.5, P["pants"])
    draw_poly_limb(d, left_knee, (left_x, cy - 2 - left_lift), 3.3, P["pants"])
    d.rectangle([left_x - 2, cy - 3 - left_lift, left_x + 2, cy - left_lift], fill=P["boots"])
    d.rectangle([left_x - 1, cy - 3 - left_lift, left_x + 1, cy - 2 - left_lift], fill=P["boots_hi"])

    # Right (front) leg
    draw_poly_limb(d, (cx + 3, hip_y), right_knee, 3.7, P["pants_hi"])
    draw_poly_limb(d, right_knee, (right_x, cy - 2 - right_lift), 3.5, P["pants"])
    d.rectangle([right_x - 2, cy - 3 - right_lift, right_x + 2, cy - right_lift], fill=P["boots"])
    d.rectangle([right_x - 1, cy - 3 - right_lift, right_x + 1, cy - 2 - right_lift], fill=P["boots_hi"])

    # Left & right arms swinging in opposition to the legs
    arm_swing = round(stride * 2.5)
    la_y = hip_y + 2 + arm_swing
    ra_y = hip_y + 2 - arm_swing
    draw_poly_limb(d, (cx - 5, sh_y + 2), (cx - 7, la_y), 2.8, P["tunic_sh"])
    d.rectangle([cx - 8, la_y - 1, cx - 6, la_y + 1], fill=P["skin_sh"])
    draw_poly_limb(d, (cx + 5, sh_y + 2), (cx + 7, ra_y), 2.8, P["tunic_hi"])
    d.rectangle([cx + 6, ra_y - 1, cx + 8, ra_y + 1], fill=P["skin"])

    # Indigo-blue tunic back + wind-blown hem & batik sash tail
    hem_l = cx - 6 + wind - hem_flap
    hem_r = cx + 6 + wind + hem_flap
    d.polygon([
        (cx - 5, sh_y), (cx + 5, sh_y),
        (hem_r, hip_y + 6), (hem_l, hip_y + 6),
    ], fill=P["tunic"])
    d.line([(cx + 3, sh_y + 1), (cx + 4 + round(stride), hip_y + 5)], fill=P["tunic_hi"], width=2)
    d.line([(cx - 4, sh_y + 1), (cx - 5 + round(stride), hip_y + 5)], fill=P["tunic_sh"], width=2)
    d.line([(hem_l, hip_y + 5), (hem_r, hip_y + 5)], fill=P["tunic_rim"], width=1)

    # Diagonal brown leather strap across back (top-left shoulder to bottom-right hip)
    d.line([(cx - 4, sh_y + 1), (cx + 4, hip_y - 1)], fill=P["leather_sh"], width=3)
    d.line([(cx - 4, sh_y + 1), (cx + 4, hip_y - 1)], fill=P["leather"], width=2)
    d.point((cx, sh_y + 6), fill=P["buckle"])

    # Waist belt & brown leather satchel on right hip (matching cg_ending_a.png)
    d.rectangle([cx - 5, hip_y - 2, cx + 5, hip_y], fill=P["leather_sh"])
    d.rectangle([cx + 2, hip_y - 1, cx + 8, hip_y + 5], fill=P["leather"])
    d.rectangle([cx + 3, hip_y - 1, cx + 7, hip_y + 2], fill=P["leather_hi"])
    d.point((cx + 5, hip_y + 2), fill=P["buckle"])

    # Trailing batik cloth accent on left hip (no scabbard / no golok) fluttering in the wind
    d.polygon([
        (cx - 5, hip_y), (cx - 2, hip_y + 1),
        (cx - 5 + wind - hem_flap, hip_y + 8), (cx - 7 + wind, hip_y + 6),
    ], fill=P["batik"])
    d.point((cx - 5 + wind, hip_y + 5), fill=P["batik_dot"])

    # Neck & 3/4 back-view head (turned slightly right toward distant palace)
    d.rectangle([cx - 1, sh_y - 2, cx + 2, sh_y], fill=P["skin_sh"])
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 4, hx + 2, hy + 4], fill=P["skin_sh"])
    # Messy black hair covering back of head + tousled top spikes
    d.rectangle([hx - 5, hy - 8, hx + 4, hy + 1], fill=P["hair"])
    d.rectangle([hx - 4, hy - 10, hx - 1, hy - 7], fill=P["hair"])
    d.rectangle([hx + 1, hy - 10, hx + 3, hy - 7], fill=P["hair"])
    # Wind-blown tufts streaming back off the crown
    d.polygon([
        (hx - 5, hy - 6),
        (hx - 5 + wind - 2, hy - 4),
        (hx - 5 + wind, hy - 1),
        (hx - 4, hy - 3),
    ], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["hair_hi"], width=1)
    d.point((hx + 1, hy - 9), fill=P["hair_rim"])
    # Slight sliver of glasses frame on right edge (3/4 turn)
    d.rectangle([hx + 3, hy - 2, hx + 4, hy], fill=P["glass_frame"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 21, 41, 61)


def render_asep_hill_walk_front_frame(frame_idx: int) -> Image.Image:
    """
    Renders a 6-frame 64x64 FRONT-VIEW sprite of Asep walking down toward the camera
    (Ending A "accept" branch hill descent / vertical-pan band 1):
    messy black hair, square black-frame glasses, indigo tunic, diagonal brown leather
    sling strap + waist satchel, dark pants, brown boots, NO golok/scabbard.
    Subtle warm-magenta dusk rim light keeps him grounded in the maghrib backdrop.
    """
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = ASEP_PAL
    RIM = (236, 158, 148, 255)  # warm dusk rim accent (senja hangat-magenta)

    cx = 32
    cy = 62
    phase = (frame_idx / 6.0) * math.pi * 2
    stride = math.sin(phase)
    bob = -1 if abs(stride) < 0.35 else 0  # rise on passing pose
    wind = round(math.sin(phase + 0.9) * 1.4)
    hem_flap = 1 if frame_idx in (1, 2) else (-1 if frame_idx in (4, 5) else 0)

    hip_y = cy - 17 + bob
    sh_y = hip_y - 13
    hx, hy = cx, sh_y - 7

    # --- Alternating stride toward the camera (front-view foreshortening) ---
    left_x = cx - 3 - round(stride * 1.6)
    right_x = cx + 3 + round(stride * 1.6)
    left_lift = 2 if stride < -0.45 else 0
    right_lift = 2 if stride > 0.45 else 0
    left_knee = (cx - 3 - round(stride * 0.8), (hip_y + cy) // 2 - 1 + (1 if stride < -0.45 else 0))
    right_knee = (cx + 3 - round(stride * 0.8), (hip_y + cy) // 2 - 1 + (1 if stride > 0.45 else 0))

    # Left (trailing) leg
    draw_poly_limb(d, (cx - 3, hip_y), left_knee, 3.5, P["pants"])
    draw_poly_limb(d, left_knee, (left_x, cy - 2 - left_lift), 3.3, P["pants"])
    d.rectangle([left_x - 2, cy - 3 - left_lift, left_x + 2, cy - left_lift], fill=P["boots"])
    d.rectangle([left_x - 1, cy - 3 - left_lift, left_x + 1, cy - 2 - left_lift], fill=P["boots_hi"])
    # Right (leading) leg
    draw_poly_limb(d, (cx + 3, hip_y), right_knee, 3.7, P["pants_hi"])
    draw_poly_limb(d, right_knee, (right_x, cy - 2 - right_lift), 3.5, P["pants"])
    d.rectangle([right_x - 2, cy - 3 - right_lift, right_x + 2, cy - right_lift], fill=P["boots"])
    d.rectangle([right_x - 1, cy - 3 - right_lift, right_x + 1, cy - 2 - right_lift], fill=P["boots_hi"])

    # Batik waist wrap fluttering below the tunic hem
    d.polygon([
        (cx - 5, hip_y - 1), (cx + 5, hip_y - 1),
        (cx + 5 + hem_flap, hip_y + 5), (cx - 5 + wind, hip_y + 5),
    ], fill=P["batik"])
    d.line([(cx - 4, hip_y + 4), (cx + 4 + hem_flap, hip_y + 4)], fill=P["batik_sh"], width=1)
    for bx in (-3, 0, 3):
        d.point((cx + bx, hip_y + 2), fill=P["batik_dot"])

    # Front-facing indigo tunic torso + shading & dusk rim
    d.polygon([
        (cx - 6, sh_y), (cx + 6, sh_y),
        (cx + 5, hip_y - 1), (cx - 5, hip_y - 1),
    ], fill=P["tunic"])
    d.line([(cx - 5, sh_y + 1), (cx - 5, hip_y - 2)], fill=P["tunic_sh"], width=2)
    d.line([(cx + 4, sh_y + 1), (cx + 4, hip_y - 2)], fill=P["tunic_hi"], width=2)
    d.line([(cx + 5, sh_y + 2), (cx + 5, hip_y - 3)], fill=RIM, width=1)
    # Collar V-neck
    d.point((cx - 1, sh_y), fill=P["skin_sh"])
    d.point((cx, sh_y + 1), fill=P["skin_sh"])
    d.point((cx + 1, sh_y), fill=P["skin_sh"])

    # Diagonal brown leather sling strap (left shoulder -> right hip) + gold buckle
    d.line([(cx - 5, sh_y + 1), (cx + 4, hip_y - 1)], fill=P["leather_sh"], width=3)
    d.line([(cx - 5, sh_y + 1), (cx + 4, hip_y - 1)], fill=P["leather"], width=2)
    d.point((cx, sh_y + 6), fill=P["buckle"])

    # Arms hanging at the sides, swinging subtly in opposition
    arm_swing = round(stride * 1.5)
    la_end = (cx - 7, hip_y + 3 + arm_swing)
    ra_end = (cx + 7, hip_y + 3 - arm_swing)
    draw_poly_limb(d, (cx - 6, sh_y + 2), la_end, 3.0, P["tunic_sh"])
    d.rectangle([la_end[0] - 1, la_end[1] - 1, la_end[0] + 1, la_end[1] + 2], fill=P["skin_sh"])
    draw_poly_limb(d, (cx + 6, sh_y + 2), ra_end, 3.0, P["tunic_hi"])
    d.rectangle([ra_end[0] - 1, ra_end[1] - 1, ra_end[0] + 1, ra_end[1] + 2], fill=P["skin"])

    # Brown leather waist satchel at the strap end (front layer, above the arm)
    sat_x = cx + 3
    sat_y = hip_y + 1
    d.rectangle([sat_x, sat_y, sat_x + 5, sat_y + 6], fill=P["leather"])
    d.rectangle([sat_x, sat_y + 3, sat_x + 5, sat_y + 6], fill=P["leather_sh"])
    d.rectangle([sat_x + 1, sat_y + 1, sat_x + 4, sat_y + 2], fill=P["leather_hi"])
    d.point((sat_x + 2, sat_y + 4), fill=P["buckle"])

    # Neck & front-view head
    d.rectangle([cx - 2, sh_y - 3, cx + 1, sh_y], fill=P["skin_sh"])
    d.rectangle([hx - 4, hy - 5, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 2, hx - 3, hy + 4], fill=P["skin_sh"])
    d.point((hx + 4, hy - 1), fill=RIM)

    # Messy black hair: crown, side tufts, tousled spikes & wind-blown tuft
    d.rectangle([hx - 5, hy - 8, hx + 5, hy - 3], fill=P["hair"])
    d.rectangle([hx - 6, hy - 6, hx - 4, hy + 1], fill=P["hair"])
    d.rectangle([hx + 4, hy - 6, hx + 6, hy + 1], fill=P["hair"])
    d.rectangle([hx - 4, hy - 10, hx - 1, hy - 6], fill=P["hair"])
    d.rectangle([hx + 1, hy - 10, hx + 4, hy - 6], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["hair_hi"], width=1)
    d.point((hx - 2, hy - 9), fill=P["hair_hi"])
    d.point((hx + 2, hy - 9), fill=P["hair_hi"])
    d.polygon([
        (hx - 5, hy - 6),
        (hx - 5 + wind - 2, hy - 4),
        (hx - 5 + wind, hy - 1),
        (hx - 4, hy - 3),
    ], fill=P["hair"])
    d.point((hx + 5, hy - 7), fill=RIM)

    # Bangs over the forehead
    d.rectangle([hx - 4, hy - 4, hx + 4, hy - 3], fill=P["hair"])

    # Iconic square black-frame glasses + optional blink
    blink = frame_idx == 3
    lens_col = P["skin_sh"] if blink else P["glass_lens"]
    d.rectangle([hx - 5, hy - 1, hx - 1, hy + 2], fill=P["glass_frame"])
    d.rectangle([hx + 1, hy - 1, hx + 5, hy + 2], fill=P["glass_frame"])
    d.line([(hx - 1, hy), (hx + 1, hy)], fill=P["glass_frame"], width=1)
    d.rectangle([hx - 4, hy, hx - 2, hy + 1], fill=lens_col)
    d.rectangle([hx + 2, hy, hx + 4, hy + 1], fill=lens_col)
    if not blink:
        d.point((hx - 3, hy), fill=P["blade_hi"])
        d.point((hx + 3, hy), fill=P["blade_hi"])
    # Faint nose/mouth
    d.point((hx, hy + 3), fill=P["skin_sh"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 22, 42, 61)


def render_asep_p3_clash_frame(pose: dict) -> Image.Image:
    """Renders an asep_p3_clash frame using the base Asep rig plus optional chest wound blood accent."""
    img = render_asep_frame(pose)
    if pose.get("blood"):
        d = ImageDraw.Draw(img)
        cx = 30 + pose.get("ox", 0)
        cy = 62 + pose.get("oy", 0)
        hip_y = cy - 17 + pose.get("crouch", 0)
        sh_x = cx + pose.get("lean", 0)
        sh_y = hip_y - 13
        d.rectangle([round(sh_x), round(sh_y + 4), round(sh_x + 3), round(sh_y + 8)], fill=SURNI_PAL["blood"])
        d.point((round(sh_x + 1), round(sh_y + 6)), fill=SURNI_PAL["blood_dark"])
    return img


def render_asep_pickup_parry_frame(frame_idx: int) -> Image.Image:
    """
    Renders 7-frame emergency snatch & counter-parry from kneeling grief (64x64):
    f0 kneeling -> f1 head snaps up in alarm -> f2-f3 lunging low to snatch golok from floor
    -> f4-f6 swinging blade up into braced emergency parry guard with azure-gold glint.
    """
    if frame_idx == 0:
        return render_asep_kneel_frame(4)

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = ASEP_PAL

    if frame_idx == 1:
        # Kneeling alarmed snap-up: torso twists slightly up, eyes wide behind glasses
        hip = (28, 53)
        sh = (30, 40)
        head = (32, 32)
        d.rectangle([16, 58, 31, 62], fill=P["pants"])
        d.rectangle([20, 56, 33, 61], fill=P["pants_hi"])
        d.rectangle([13, 57, 17, 62], fill=P["boots"])
        d.polygon([(23, 51), (34, 51), (36, 59), (22, 59)], fill=P["batik"])
        d.point((26, 54), fill=P["batik_dot"])
        draw_poly_limb(d, (sh[0] - 2, sh[1] + 2), (25, 51), 3.0, P["tunic_sh"])
        d.polygon([(sh[0] - 4, sh[1]), (sh[0] + 5, sh[1]), (hip[0] + 5, hip[1]), (hip[0] - 4, hip[1])], fill=P["tunic"])
        d.line([(sh[0] + 2, sh[1] + 2), (hip[0] + 2, hip[1] - 2)], fill=P["tunic_hi"], width=2)
        d.rectangle([sh[0] - 4, sh[1] - 1, sh[0] + 1, sh[1] + 3], fill=P["leather"])
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), (37, 46), 3.2, P["tunic_hi"])
        d.rectangle([36, 45, 38, 48], fill=P["skin"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 5, hy - 8, hx + 5, hy - 3], fill=P["hair"])
        d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
        d.rectangle([hx - 1, hy - 3, hx + 5, hy + 1], fill=P["glass_frame"])
        d.rectangle([hx, hy - 2, hx + 1, hy], fill=P["glass_lens"])
        d.rectangle([hx + 3, hy - 2, hx + 4, hy], fill=P["glass_lens"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 13, 41, 61)

    if frame_idx in (2, 3):
        # Lunging low left/down to snatch dropped golok off the floor!
        reach_x = 18 if frame_idx == 2 else 21
        reach_y = 57 if frame_idx == 2 else 54
        img = render_asep_frame({
            "ox": -3 if frame_idx == 2 else -1,
            "crouch": 7,
            "lean": 5 if frame_idx == 3 else 3,
            "fl_x": 8, "bl_x": -7,
            "fa_ang": 115 if frame_idx == 2 else 78,
            "fa_len": 11,
            "ba_ang": 145, "ba_len": 9,
            "sword_visible": frame_idx == 3,
            "sword_ang": 158 if frame_idx == 3 else 175,
            "sword_len": 15,
            "scabbard_empty": False,
            "cloth_flow": 3,
        })
        if frame_idx == 2:
            # Draw hand snatching hilt near floor
            sd = ImageDraw.Draw(img)
            sd.line([(reach_x, reach_y), (reach_x - 10, reach_y + 2)], fill=P["blade"], width=2)
            sd.rectangle([reach_x - 1, reach_y - 1, reach_x + 2, reach_y + 2], fill=P["hilt"])
        return add_ground_shadow(img, 16, 42, 61)

    # Frames 4..6: Whipping golok up into fierce emergency counter-parry stance!
    parry_poses = {
        4: {"ox": 1, "crouch": 5, "lean": -2, "fl_x": 9, "bl_x": -7, "fa_ang": -15, "fa_len": 10, "sword_ang": -95, "cloth_flow": 2,
            "smears": [(40, 34, 14, 18, 85, -105, 6, (125, 200, 255, 225), (255, 255, 255, 250))]},
        5: {"ox": 0, "crouch": 5, "lean": -3, "fl_x": 9, "bl_x": -8, "fa_ang": -22, "fa_len": 10, "sword_ang": -102, "cloth_flow": 3,
            "smears": [(41, 32, 12, 15, -120, 45, 5, (255, 224, 120, 210), (255, 255, 255, 245))]},
        6: {"ox": 1, "crouch": 3, "lean": 0, "fl_x": 8, "bl_x": -7, "fa_ang": -10, "fa_len": 9, "sword_ang": -85, "cloth_flow": 1},
    }
    img = render_asep_frame(parry_poses[frame_idx])
    return add_ground_shadow(img, 18, 42, 61)


def render_asep_p3_death_frame(frame_idx: int, wedding: bool = False) -> Image.Image:
    """
    Renders 8-frame tragic death sequence for Asep (64x64):
    f0-f2 staggering weak clutching chest wound -> f3-f4 collapsing to knees ->
    f5-f6 reaching trembling hand toward Surni -> f7 lying flat lifeless beside Surni.
    With wedding=True the downhill satchel & cross-strap stay visible throughout.
    """
    P = ASEP_PAL
    BLOOD = SURNI_PAL["blood"]
    BLOOD_DK = SURNI_PAL["blood_dark"]

    def draw_wedding_satchel(draw, hip_x, hip_y):
        if not wedding:
            return
        sx = round(hip_x + 2)
        sy = round(hip_y - 1)
        draw.rectangle([sx, sy, sx + 4, sy + 4], fill=P["leather"])
        draw.rectangle([sx, sy + 2, sx + 4, sy + 4], fill=P["leather_sh"])
        draw.point((sx + 2, sy + 1), fill=P["buckle"])

    if frame_idx in (0, 1, 2):
        ox = [-3, -1, 1][frame_idx]
        crouch = [3, 5, 6][frame_idx]
        lean = [-3, 1, 3][frame_idx]
        img = render_asep_frame({
            "wedding": wedding,
            "ox": ox, "crouch": crouch, "lean": lean,
            "head_ox": 0, "head_oy": 1 + frame_idx, "head_bow": 1,
            "fl_x": 5 - frame_idx, "bl_x": -5 + frame_idx,
            "fa_ang": 118, "fa_len": 7, "ba_ang": 95, "ba_len": 8,
            "sword_visible": False, "scabbard_empty": False,
            "cloth_flow": -1,
        })
        d = ImageDraw.Draw(img)
        cx = 30 + ox
        sh_y = 62 - 17 + crouch - 13
        sh_x = cx + lean
        d.rectangle([round(sh_x), round(sh_y + 4), round(sh_x + 3), round(sh_y + 8)], fill=BLOOD)
        d.point((round(sh_x + 1), round(sh_y + 6)), fill=BLOOD_DK)
        return add_ground_shadow(img, 18, 40, 61)

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)

    if frame_idx in (3, 4):
        # Falling onto knees clutching chest, slumping forward
        slump = 0 if frame_idx == 3 else 3
        hip = (27, 54)
        sh = (31 + slump, 42 + slump)
        head = (35 + slump, 35 + slump)
        d.rectangle([16, 58, 30, 62], fill=P["pants"])
        d.rectangle([20, 56, 32, 61], fill=P["pants_hi"])
        d.rectangle([13, 57, 17, 62], fill=P["boots"])
        d.polygon([(22, 52), (33, 52), (35, 59), (21, 59)], fill=P["batik"])
        d.point((26, 55), fill=P["batik_dot"])
        draw_wedding_satchel(d, hip[0], hip[1])
        d.polygon([(sh[0] - 4, sh[1]), (sh[0] + 5, sh[1]), (hip[0] + 5, hip[1]), (hip[0] - 4, hip[1])], fill=P["tunic"])
        d.rectangle([sh[0] - 4, sh[1] - 1, sh[0] + 1, sh[1] + 3], fill=P["leather"])
        d.rectangle([sh[0], sh[1] + 4, sh[0] + 3, sh[1] + 8], fill=BLOOD)
        # Arm clutching chest then sliding forward
        hand_pt = (sh[0] + 2, sh[1] + 5) if frame_idx == 3 else (40, 54)
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), hand_pt, 3.2, P["tunic_hi"])
        d.rectangle([hand_pt[0] - 1, hand_pt[1] - 1, hand_pt[0] + 1, hand_pt[1] + 1], fill=P["skin_sh"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 5, hy - 8, hx + 5, hy - 3], fill=P["hair"])
        d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
        d.rectangle([hx - 1, hy - 1, hx + 5, hy + 2], fill=P["glass_frame"])
        d.rectangle([hx, hy, hx + 1, hy + 1], fill=P["glass_lens"])
        d.rectangle([hx + 3, hy, hx + 4, hy + 1], fill=P["glass_lens"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 13, 44, 61)

    if frame_idx in (5, 6):
        # Collapsing forward onto elbows, reaching trembling hand out toward Surni on the right
        drop = 0 if frame_idx == 5 else 2
        hip = (24, 57)
        sh = (34, 50 + drop)
        head = (39, 46 + drop)
        d.rectangle([13, 58, 27, 62], fill=P["pants"])
        d.rectangle([10, 57, 14, 62], fill=P["boots"])
        d.rectangle([22, 54, 29, 61], fill=P["batik"])
        d.point((25, 57), fill=P["batik_dot"])
        draw_wedding_satchel(d, hip[0], hip[1])
        draw_poly_limb(d, hip, sh, 8.0, P["tunic"])
        d.rectangle([sh[0] - 3, sh[1] - 1, sh[0] + 2, sh[1] + 3], fill=P["leather"])
        d.rectangle([sh[0] - 2, sh[1] + 3, sh[0] + 1, sh[1] + 6], fill=BLOOD)
        # Trembling outstretched arm reaching toward Surni!
        reach_x = 49 if frame_idx == 5 else 51
        reach_y = 56 if frame_idx == 5 else 59
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), (reach_x, reach_y), 3.0, P["tunic_hi"])
        d.rectangle([reach_x - 1, reach_y - 1, reach_x + 2, reach_y + 1], fill=P["skin"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
        d.rectangle([hx - 5, hy - 6, hx + 3, hy - 2], fill=P["hair"])
        d.rectangle([hx, hy - 1, hx + 4, hy + 2], fill=P["glass_frame"])
        d.rectangle([hx + 1, hy, hx + 3, hy + 1], fill=P["glass_lens"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 10, 53, 61)

    # Frame 7: Collapsed flat lifeless face-down/sideways beside Surni, arm still reaching slightly toward her
    d.rectangle([9, 57, 23, 62], fill=P["pants"])
    d.rectangle([6, 56, 10, 62], fill=P["boots"])
    d.rectangle([22, 56, 28, 62], fill=P["batik"])
    d.point((24, 58), fill=P["batik_dot"])
    draw_wedding_satchel(d, 22, 56)
    d.rectangle([27, 55, 38, 62], fill=P["tunic"])
    d.line([(28, 56), (37, 56)], fill=P["tunic_hi"], width=1)
    d.rectangle([34, 55, 38, 58], fill=P["leather"])
    d.rectangle([30, 58, 34, 61], fill=BLOOD)
    # Outstretched lifeless hand resting on marble toward Surni
    draw_poly_limb(d, (37, 59), (50, 61), 2.8, P["tunic_hi"])
    d.rectangle([49, 60, 52, 62], fill=P["skin_sh"])
    # Head resting motionless on floor facing right
    d.rectangle([38, 55, 45, 61], fill=P["skin"])
    d.rectangle([39, 59, 45, 61], fill=P["skin_sh"])
    d.rectangle([37, 54, 43, 57], fill=P["hair"])
    d.rectangle([42, 56, 46, 59], fill=P["glass_frame"])
    d.rectangle([43, 57, 45, 58], fill=P["glass_lens"])

    outlined = add_outline(body, P["outline"])
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rectangle([6, 61, 53, 62], fill=SURNI_PAL["shadow"])
    sd.rectangle([29, 61, 35, 62], fill=BLOOD_DK)
    sd.rectangle([30, 60, 34, 61], fill=BLOOD)
    sh.alpha_composite(outlined)
    return sh


def render_surni_kneel_cry_frame(frame_idx: int, wedding: bool = False) -> Image.Image:
    """
    Renders 8-frame tragic kneel-and-weep sequence for Putri Surni facing RIGHT (64x64):
    f0 urgent pleading reach -> f1 braking -> f2 knees buckling halfway down ->
    f3 dropping onto knees -> f4 landed kneeling with first tear -> f5-f7 gentle sobbing loop.
    """
    if frame_idx == 0:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "crouch": 1, "lean": 5,
            "fl_x": 5, "bl_x": -4,
            "fa_ang": -20, "fa_len": 9,
            "ba_ang": -32, "reach_both": True,
            "flow": -6, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 1:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "oy": 1, "crouch": 3, "lean": 4,
            "fl_x": 4, "bl_x": -4,
            "fa_ang": -8, "fa_len": 9,
            "ba_ang": -20, "reach_both": True,
            "flow": -4, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 2:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 1, "oy": 4, "crouch": 6, "lean": 3,
            "fl_x": 3, "bl_x": -4,
            "fa_ang": 34, "fa_len": 7,
            "flow": -3, "skirt_flare": 3, "skirt_lift": 0,
        })

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = SURNI_WEDDING_PAL if wedding else SURNI_PAL
    tear = (208, 236, 255, 255)
    tear_hi = (242, 250, 255, 255)

    drop = -3 if frame_idx == 3 else 0
    sob = 1 if frame_idx == 5 else 0
    head_dip = 1 if frame_idx == 6 else 0

    cx = 32
    hip_y = 51 + drop + sob
    sh_x = cx + (2 if frame_idx == 3 else 1)
    sh_y = hip_y - 11
    head_x = sh_x + 1
    head_y = sh_y - 7 + head_dip

    # Flowing ponytail & shawl behind
    d.polygon([
        (head_x - 3, head_y - 3),
        (head_x - 1, head_y + 1),
        (head_x - 7, head_y + 8),
        (head_x - 9, head_y + 4),
    ], fill=P["hair"])
    d.polygon([
        (sh_x - 3, sh_y + 1),
        (sh_x + 1, sh_y + 3),
        (cx - 7, hip_y + 5),
        (cx - 10, hip_y + 1),
    ], fill=P["shawl_sh"])

    # Pooled batik skirt resting on marble floor (wider flare on initial drop f3)
    flare = 2 if frame_idx == 3 else 0
    d.polygon([
        (cx - 5, hip_y),
        (cx + 5, hip_y),
        (cx + 7 + flare, 62),
        (cx - 9 - flare, 62),
    ], fill=P["batik"])
    d.line([(cx - 8 - flare, 61), (cx + 6 + flare, 61)], fill=P["gold"], width=1)
    d.point((cx - 2, hip_y + 4), fill=P["gold_hi"])
    d.point((cx + 3, hip_y + 6), fill=P["gold_hi"])

    # Ivory kebaya & lavender shawl
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, hip_y], fill=P["kebaya"])
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, sh_y + 3], fill=P["shawl"])
    d.point((sh_x + 1, sh_y + 4), fill=P["gold"])

    # Hand lowering onto lap on drop (f3), then pressed weakly to chest (f4-f7)
    hand = (sh_x + 5, sh_y + 7) if frame_idx == 3 else (sh_x + 5, sh_y + 4 - sob)
    draw_poly_limb(d, (sh_x + 1, sh_y + 2), hand, 2.7, P["shawl"])
    d.rectangle([hand[0] - 1, hand[1] - 1, hand[0] + 1, hand[1] + 1], fill=P["skin"])

    # Head with glistening tears rolling progressively down cheek
    d.rectangle([sh_x - 1, sh_y - 2, sh_x + 1, sh_y], fill=P["skin_sh"])
    hx, hy = head_x, head_y
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["skin_sh"])
    d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
    d.point((hx + 1, hy + 2), fill=P["blush"])
    if frame_idx >= 4:
        tear_step = 0 if frame_idx == 4 else (frame_idx - 5) % 3
        d.point((hx + 2, hy + 1), fill=tear_hi)
        d.point((hx + 2, hy + 2 + tear_step), fill=tear)

    # Hair, 2 front side locks, gold hairpin
    d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["hair"])
    d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["hair_hi"], width=1)
    d.rectangle([hx - 2, hy - 4, hx - 1, hy + 4], fill=P["hair"])
    d.rectangle([hx + 3, hy - 4, hx + 4, hy + 3], fill=P["hair"])
    d.rectangle([hx - 5, hy - 7, hx - 3, hy - 6], fill=P["gold_hi"])
    if wedding:
        d.point((hx - 4, hy - 5), fill=P["jasmine"])
        d.point((hx - 5, hy - 4), fill=P["jasmine"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, cx - 9 - flare, cx + 8 + flare, 61)


def render_asep_kneel_frame(frame_idx: int) -> Image.Image:
    """
    Renders 6-frame unarmed kneeling grief animation for Asep (64x64):
    f0 shocked slump -> f1 dropping to one knee -> f2 both knees planted ->
    f3 reaching hand toward Surni -> f4-f5 head bowed sobbing gently.
    """
    if frame_idx == 0:
        img = render_asep_frame({
            "ox": -1, "crouch": 3, "lean": 1, "head_oy": 1,
            "fl_x": 5, "bl_x": -5,
            "fa_ang": 78, "fa_len": 9, "ba_ang": 100, "ba_len": 9,
            "sword_visible": False, "cloth_flow": -1,
        })
        return add_ground_shadow(img, 21, 39, 61)

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = ASEP_PAL

    if frame_idx == 1:
        # Dropping onto one knee
        hip = (29, 51)
        sh = (32, 39)
        head = (33, 31)
        # Back knee touching marble
        draw_poly_limb(d, hip, (23, 59), 3.6, P["pants"])
        draw_poly_limb(d, (23, 59), (17, 61), 3.4, P["pants"])
        d.rectangle([15, 58, 19, 62], fill=P["boots"])
        # Front leg bent planted forward
        draw_poly_limb(d, hip, (37, 52), 3.8, P["pants_hi"])
        draw_poly_limb(d, (37, 52), (37, 61), 3.5, P["pants"])
        d.rectangle([36, 59, 41, 62], fill=P["boots"])
        # Batik & torso
        d.polygon([(24, 49), (34, 49), (35, 56), (22, 56)], fill=P["batik"])
        d.point((27, 52), fill=P["batik_dot"])
        d.point((31, 54), fill=P["batik_dot"])
        draw_poly_limb(d, sh, hip, 8.5, P["tunic"])
        d.rectangle([sh[0] - 4, sh[1] - 1, sh[0] + 1, sh[1] + 3], fill=P["leather"])
        # Arms lowering toward thighs
        draw_poly_limb(d, (sh[0] + 1, sh[1] + 2), (38, 49), 3.2, P["tunic_hi"])
        d.rectangle([37, 48, 39, 51], fill=P["skin"])
        # Head dipping
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 5, hy - 8, hx + 5, hy - 3], fill=P["hair"])
        d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
        d.rectangle([hx - 1, hy - 2, hx + 5, hy + 1], fill=P["glass_frame"])
        d.rectangle([hx, hy - 1, hx + 1, hy], fill=P["glass_lens"])
        d.rectangle([hx + 3, hy - 1, hx + 4, hy], fill=P["glass_lens"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 15, 42, 61)

    # Frames 2..5: Both knees planted on marble floor
    heave = 1 if frame_idx == 5 else 0
    bow = {2: 1, 3: 2, 4: 3, 5: 3}[frame_idx]
    hip = (28, 53)
    sh = (31 + (1 if frame_idx >= 3 else 0), 41 + heave)
    head = (34 + (1 if frame_idx >= 4 else 0), 33 + bow + heave)

    # Kneeling lower legs flat along marble behind hips
    d.rectangle([16, 58, 31, 62], fill=P["pants"])
    d.rectangle([20, 56, 33, 61], fill=P["pants_hi"])
    d.rectangle([13, 57, 17, 62], fill=P["boots"])
    # Batik waist cloth draped over kneeling thighs
    d.polygon([(23, 51), (34, 51), (36, 59), (22, 59)], fill=P["batik"])
    d.point((26, 54), fill=P["batik_dot"])
    d.point((31, 56), fill=P["batik_dot"])
    # Back arm resting at knee/side
    draw_poly_limb(d, (sh[0] - 2, sh[1] + 2), (26, 52), 3.0, P["tunic_sh"])
    # Slim indigo torso leaning forward in grief
    d.polygon([
        (sh[0] - 4, sh[1]),
        (sh[0] + 5, sh[1]),
        (hip[0] + 5, hip[1]),
        (hip[0] - 4, hip[1]),
    ], fill=P["tunic"])
    d.line([(sh[0] + 2, sh[1] + 2), (hip[0] + 2, hip[1] - 2)], fill=P["tunic_hi"], width=2)
    d.rectangle([sh[0] - 4, sh[1] - 1, sh[0] + 1, sh[1] + 3], fill=P["leather"])

    # Right arm reaching out gently toward Surni (frames 3..5) or resting on lap (frame 2)
    if frame_idx == 2:
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), (36, 53), 3.2, P["tunic_hi"])
        d.rectangle([35, 52, 37, 55], fill=P["skin"])
    elif frame_idx == 3:
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), (43, 51), 3.2, P["tunic_hi"])
        d.rectangle([42, 50, 45, 53], fill=P["skin"])
    else:
        # Hand resting gently on fallen Surni's shoulder level
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), (45, 55 + heave), 3.2, P["tunic_hi"])
        d.rectangle([44, 54 + heave, 47, 57 + heave], fill=P["skin"])

    # Bowed head & square glasses angled down
    hx, hy = head
    d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["skin_sh"])
    d.rectangle([hx - 5, hy - 8, hx + 5, hy - 3], fill=P["hair"])
    d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.rectangle([hx + 1, hy - 9, hx + 4, hy - 7], fill=P["hair"])
    d.point((hx - 2, hy - 7), fill=P["hair_hi"])
    # Glasses angled down
    g_y = hy - 1 if frame_idx >= 4 else hy - 2
    d.rectangle([hx - 1, g_y, hx + 5, g_y + 3], fill=P["glass_frame"])
    d.rectangle([hx, g_y + 1, hx + 1, g_y + 2], fill=P["glass_lens"])
    d.rectangle([hx + 3, g_y + 1, hx + 4, g_y + 2], fill=P["glass_lens"])
    d.line([(hx - 4, g_y + 1), (hx - 1, g_y + 1)], fill=P["glass_frame"], width=1)

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 13, 47 if frame_idx >= 3 else 41, 61)


def render_asep_drop_golok_frame(frame_idx: int) -> Image.Image:
    """
    Renders 8-frame Ending A surrender beat for Asep facing RIGHT (64x64):
    f0-f1 eases out of the duel kuda-kuda -> f2 opens the grip as the golok tips away ->
    f3 blade fully released (synced with the falling asep_golok prop) ->
    f4-f5 clenches a trembling empty fist at the waist -> f6-f7 heavy bowed head grief loop.
    """
    if frame_idx <= 2:
        specs = [
            # f0: still in a low duel stance, breath escaping
            {"crouch": 3, "lean": 2, "head_ox": 0, "head_oy": 1, "head_bow": 1,
             "fl_x": 6, "bl_x": -6, "fa_ang": 36, "fa_len": 9,
             "ba_ang": 132, "ba_len": 8,
             "sword_visible": True, "sword_len": 15, "sword_ang": -18,
             "scabbard_empty": True, "cloth_flow": -2},
            # f1: guard lowers, wrist beginning to relax
            {"crouch": 3, "lean": 1, "head_ox": 0, "head_oy": 2, "head_bow": 1,
             "fl_x": 5, "bl_x": -5, "fa_ang": 62, "fa_len": 9,
             "ba_ang": 126, "ba_len": 8,
             "sword_visible": True, "sword_len": 15, "sword_ang": 34,
             "scabbard_empty": True, "cloth_flow": -3},
            # f2: fingers open, golok tipping out of the palm
            {"crouch": 2, "lean": 0, "head_ox": 0, "head_oy": 2, "head_bow": 1,
             "fl_x": 4, "bl_x": -4, "fa_ang": 92, "fa_len": 9,
             "ba_ang": 114, "ba_len": 8,
             "sword_visible": True, "sword_len": 11, "sword_ang": 84,
             "scabbard_empty": True, "cloth_flow": -4},
        ]
        return add_ground_shadow(render_asep_frame(specs[frame_idx]), 21, 39, 61)

    bow = {3: 1, 4: 2, 5: 3, 6: 3, 7: 2}[frame_idx]
    settle_crouch = {3: 2, 4: 3, 5: 3, 6: 4, 7: 3}[frame_idx]
    settle_lean = {3: 0, 4: 1, 5: 1, 6: 2, 7: 2}[frame_idx]
    specs = {
        # f3: hand snapped open, blade already falling away
        3: {"crouch": settle_crouch, "lean": settle_lean, "head_ox": 0, "head_oy": 2 + bow, "head_bow": 1,
            "fl_x": 4, "bl_x": -4, "fa_ang": 100, "fa_len": 9, "ba_ang": 108, "ba_len": 8,
            "sword_visible": False, "sword_sheathed": False, "scabbard_empty": False, "cloth_flow": -3},
        # f4: clenching an empty trembling fist near the waist, shoulders starting to sag
        4: {"crouch": settle_crouch, "lean": settle_lean, "head_ox": 0, "head_oy": 2 + bow, "head_bow": 1,
            "fl_x": 4, "bl_x": -4, "fa_ang": 116, "fa_len": 7, "ba_ang": 104, "ba_len": 8,
            "sword_visible": False, "sword_sheathed": False, "scabbard_empty": False, "cloth_flow": -2},
        5: {"crouch": settle_crouch, "lean": settle_lean, "head_ox": 0, "head_oy": 2 + bow, "head_bow": 1,
            "fl_x": 4, "bl_x": -4, "fa_ang": 120, "fa_len": 7, "ba_ang": 100, "ba_len": 8,
            "sword_visible": False, "sword_sheathed": False, "scabbard_empty": False, "cloth_flow": -3},
        # f6: heaviest bow — head sinks, fist trembling against the chest
        6: {"crouch": settle_crouch, "lean": settle_lean, "head_ox": 0, "head_oy": 2 + bow, "head_bow": 1,
            "fl_x": 4, "bl_x": -4, "fa_ang": 118, "fa_len": 7, "ba_ang": 102, "ba_len": 8,
            "sword_visible": False, "sword_sheathed": False, "scabbard_empty": False, "cloth_flow": -1},
        # f7: a slow breath settles the shoulders back up, eyes shut against the ache
        7: {"crouch": settle_crouch, "lean": settle_lean, "head_ox": 0, "head_oy": 2 + bow, "head_bow": 1,
            "blink": True, "fl_x": 4, "bl_x": -4, "fa_ang": 116, "fa_len": 7, "ba_ang": 104, "ba_len": 8,
            "sword_visible": False, "sword_sheathed": False, "scabbard_empty": False, "cloth_flow": -2},
    }
    return add_ground_shadow(render_asep_frame(specs[frame_idx]), 21, 39, 61)


def add_ground_shadow(outlined: Image.Image, x0: int, x1: int, y: int = 61) -> Image.Image:
    """Composites a soft translucent grounded contact shadow underneath an outlined frame."""
    sh = Image.new("RGBA", outlined.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rectangle([x0, y, x1, min(outlined.size[1] - 1, y + 1)], fill=SURNI_PAL["shadow"])
    sh.alpha_composite(outlined)
    return sh


def render_surni_kneel_cry_frame(frame_idx: int, wedding: bool = False) -> Image.Image:
    """
    Renders 8-frame tragic kneel-and-weep sequence for Putri Surni facing RIGHT (64x64):
    f0 urgent pleading reach -> f1 braking -> f2 knees buckling halfway down ->
    f3 dropping onto knees -> f4 landed kneeling with first tear -> f5-f7 gentle sobbing loop.
    """
    if frame_idx == 0:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "crouch": 1, "lean": 5,
            "fl_x": 5, "bl_x": -4,
            "fa_ang": -20, "fa_len": 9,
            "ba_ang": -32, "reach_both": True,
            "flow": -6, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 1:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "oy": 1, "crouch": 3, "lean": 4,
            "fl_x": 4, "bl_x": -4,
            "fa_ang": -8, "fa_len": 9,
            "ba_ang": -20, "reach_both": True,
            "flow": -4, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 2:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 1, "oy": 4, "crouch": 6, "lean": 3,
            "fl_x": 3, "bl_x": -4,
            "fa_ang": 34, "fa_len": 7,
            "flow": -3, "skirt_flare": 3, "skirt_lift": 0,
        })

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = SURNI_WEDDING_PAL if wedding else SURNI_PAL
    tear = (208, 236, 255, 255)
    tear_hi = (242, 250, 255, 255)

    drop = -3 if frame_idx == 3 else 0
    sob = 1 if frame_idx == 5 else 0
    head_dip = 1 if frame_idx == 6 else 0

    cx = 32
    hip_y = 51 + drop + sob
    sh_x = cx + (2 if frame_idx == 3 else 1)
    sh_y = hip_y - 11
    head_x = sh_x + 1
    head_y = sh_y - 7 + head_dip

    # Flowing ponytail & shawl behind
    d.polygon([
        (head_x - 3, head_y - 3),
        (head_x - 1, head_y + 1),
        (head_x - 7, head_y + 8),
        (head_x - 9, head_y + 4),
    ], fill=P["hair"])
    d.polygon([
        (sh_x - 3, sh_y + 1),
        (sh_x + 1, sh_y + 3),
        (cx - 7, hip_y + 5),
        (cx - 10, hip_y + 1),
    ], fill=P["shawl_sh"])

    # Pooled batik skirt resting on marble floor (wider flare on initial drop f3)
    flare = 2 if frame_idx == 3 else 0
    d.polygon([
        (cx - 5, hip_y),
        (cx + 5, hip_y),
        (cx + 7 + flare, 62),
        (cx - 9 - flare, 62),
    ], fill=P["batik"])
    d.line([(cx - 8 - flare, 61), (cx + 6 + flare, 61)], fill=P["gold"], width=1)
    d.point((cx - 2, hip_y + 4), fill=P["gold_hi"])
    d.point((cx + 3, hip_y + 6), fill=P["gold_hi"])

    # Ivory kebaya & lavender shawl
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, hip_y], fill=P["kebaya"])
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, sh_y + 3], fill=P["shawl"])
    d.point((sh_x + 1, sh_y + 4), fill=P["gold"])

    # Hand lowering onto lap on drop (f3), then pressed weakly to chest (f4-f7)
    hand = (sh_x + 5, sh_y + 7) if frame_idx == 3 else (sh_x + 5, sh_y + 4 - sob)
    draw_poly_limb(d, (sh_x + 1, sh_y + 2), hand, 2.7, P["shawl"])
    d.rectangle([hand[0] - 1, hand[1] - 1, hand[0] + 1, hand[1] + 1], fill=P["skin"])

    # Head with glistening tears rolling progressively down cheek
    d.rectangle([sh_x - 1, sh_y - 2, sh_x + 1, sh_y], fill=P["skin_sh"])
    hx, hy = head_x, head_y
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["skin_sh"])
    d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
    d.point((hx + 1, hy + 2), fill=P["blush"])
    if frame_idx >= 4:
        tear_step = 0 if frame_idx == 4 else (frame_idx - 5) % 3
        d.point((hx + 2, hy + 1), fill=tear_hi)
        d.point((hx + 2, hy + 2 + tear_step), fill=tear)

    # Hair, 2 front side locks, gold hairpin
    d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["hair"])
    d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["hair_hi"], width=1)
    d.rectangle([hx - 2, hy - 4, hx - 1, hy + 4], fill=P["hair"])
    d.rectangle([hx + 3, hy - 4, hx + 4, hy + 3], fill=P["hair"])
    d.rectangle([hx - 5, hy - 7, hx - 3, hy - 6], fill=P["gold_hi"])
    if wedding:
        d.point((hx - 4, hy - 5), fill=P["jasmine"])
        d.point((hx - 5, hy - 4), fill=P["jasmine"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, cx - 9 - flare, cx + 8 + flare, 61)


def render_asep_down_frame(frame_idx: int) -> Image.Image:
    """Renders 5-frame knocked-back flat-on-floor collapse for Asep (64x64)."""
    if frame_idx == 0:
        img = render_asep_frame({
            "ox": -4, "crouch": 4, "lean": -6, "head_ox": -3,
            "fl_x": 6, "bl_x": -5, "fl_y": -2,
            "fa_ang": -45, "fa_len": 10, "ba_ang": 150, "ba_len": 9,
            "sword_visible": False, "cloth_flow": 5,
        })
        return add_ground_shadow(img, 18, 38, 61)

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = ASEP_PAL

    if frame_idx == 1:
        # Mid-air backward fall (~55 deg tilt)
        hip = (29, 50)
        sh = (19, 39)
        head = (15, 32)
        fk, fl = (36, 51), (42, 57)
        bk, bl = (33, 55), (38, 60)
        draw_poly_limb(d, hip, bk, 3.6, P["pants"])
        draw_poly_limb(d, bk, bl, 3.4, P["pants"])
        d.rectangle([bl[0] - 1, bl[1] - 2, bl[0] + 3, bl[1] + 1], fill=P["boots"])
        draw_poly_limb(d, hip, fk, 3.8, P["pants_hi"])
        draw_poly_limb(d, fk, fl, 3.5, P["pants"])
        d.rectangle([fl[0] - 1, fl[1] - 2, fl[0] + 3, fl[1] + 1], fill=P["boots"])
        draw_poly_limb(d, sh, hip, 8.5, P["tunic"])
        draw_poly_limb(d, (27, 47), (31, 52), 7.5, P["batik"])
        d.point((28, 49), fill=P["batik_dot"])
        draw_poly_limb(d, sh, (24, 29), 3.2, P["tunic_hi"])
        draw_poly_limb(d, (sh[0] - 1, sh[1] + 1), (13, 47), 3.0, P["tunic_sh"])
        d.rectangle([sh[0] - 3, sh[1] - 2, sh[0] + 2, sh[1] + 2], fill=P["leather"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 6, hx + 2, hy - 1], fill=P["hair"])
        d.rectangle([hx - 1, hy - 2, hx + 4, hy + 1], fill=P["glass_frame"])
        d.rectangle([hx, hy - 1, hx + 1, hy], fill=P["glass_lens"])
        d.rectangle([hx + 2, hy - 1, hx + 3, hy], fill=P["glass_lens"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 16, 44, 61)

    if frame_idx == 2:
        # Back impacts marble floor (legs & head still slightly rebounding)
        hip = (32, 57)
        sh = (20, 54)
        head = (14, 51)
        draw_poly_limb(d, hip, (41, 52), 3.8, P["pants_hi"])
        draw_poly_limb(d, (41, 52), (48, 58), 3.5, P["pants"])
        d.rectangle([47, 56, 51, 60], fill=P["boots"])
        draw_poly_limb(d, hip, (39, 56), 3.6, P["pants"])
        draw_poly_limb(d, (39, 56), (45, 60), 3.4, P["pants"])
        d.rectangle([44, 58, 48, 61], fill=P["boots"])
        draw_poly_limb(d, sh, hip, 8.0, P["tunic"])
        draw_poly_limb(d, (29, 55), (34, 58), 7.5, P["batik"])
        d.point((31, 56), fill=P["batik_dot"])
        draw_poly_limb(d, sh, (23, 47), 3.2, P["tunic_hi"])
        d.rectangle([sh[0] - 2, sh[1] - 3, sh[0] + 2, sh[1] + 1], fill=P["leather"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 4, hx - 1, hy + 3], fill=P["hair"])
        d.rectangle([hx - 1, hy - 4, hx + 3, hy], fill=P["glass_frame"])
        d.rectangle([hx, hy - 3, hx + 2, hy - 1], fill=P["glass_lens"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 11, 52, 61)

    # Frame 3 (settling) & Frame 4 (completely flat supine on marble floor)
    dy = -1 if frame_idx == 3 else 0
    # Back arm resting behind/under shoulder
    d.rectangle([20, 58 + dy, 31, 61 + dy], fill=P["tunic_sh"])
    # Legs extended flat to the right
    d.rectangle([35, 57 + dy, 50, 60 + dy], fill=P["pants"])
    d.rectangle([35, 59 + dy, 51, 62 + dy], fill=P["pants_hi"])
    d.rectangle([50, 56 + dy, 54, 62 + dy], fill=P["boots"])
    # Batik waist cloth splayed on floor
    d.rectangle([30, 56 + dy, 36, 62 + dy], fill=P["batik"])
    d.point((32, 57 + dy), fill=P["batik_dot"])
    d.point((34, 60 + dy), fill=P["batik_dot"])
    # Indigo tunic torso lying horizontally
    d.rectangle([20, 56 + dy, 31, 62 + dy], fill=P["tunic"])
    d.line([(21, 57 + dy), (30, 57 + dy)], fill=P["tunic_hi"], width=1)
    # Leather shoulder guard at left shoulder
    d.rectangle([19, 55 + dy, 23, 59 + dy], fill=P["leather"])
    # Limp front arm resting along side
    draw_poly_limb(d, (22, 59 + dy), (33, 61 + dy), 3.0, P["tunic_hi"])
    d.rectangle([33, 60 + dy, 35, 62 + dy], fill=P["skin_sh"])
    # Head lying flat on back on left (face facing up, glasses & messy hair visible)
    d.rectangle([11, 55 + dy, 19, 62 + dy], fill=P["skin"])
    d.rectangle([12, 60 + dy, 19, 62 + dy], fill=P["skin_sh"])
    # Messy black hair splayed to left
    d.rectangle([8, 56 + dy, 13, 62 + dy], fill=P["hair"])
    d.rectangle([7, 58 + dy, 9, 61 + dy], fill=P["hair"])
    d.rectangle([10, 55 + dy, 14, 57 + dy], fill=P["hair"])
    d.point((10, 57 + dy), fill=P["hair_hi"])
    # Iconic square black-framed glasses facing upward
    d.rectangle([14, 54 + dy, 18, 58 + dy], fill=P["glass_frame"])
    d.rectangle([15, 55 + dy, 16, 57 + dy], fill=P["glass_lens"])
    d.line([(13, 58 + dy), (17, 58 + dy)], fill=P["glass_frame"], width=1)

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 8, 55, 61)


# ------------------------------------------------------------------ Build Brama Sheets

def build_brama_sheets():
    # 11. brama_p1_idle (8 frames): Heavy noble armored stance w/ billowing cape wave
    p1_idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = 1 if math.sin(phase) > 0.25 else 0
        wave = round(math.sin(phase) * 2.0)
        frame = render_brama_frame({
            "crouch": 1 + b, "lean": 1,
            "fl_x": 7, "bl_x": -7,
            "fa_ang": 35 + math.sin(phase) * 2.5, "fa_len": 11,
            "sword_ang": -35 + math.sin(phase) * 2.5,
            "cape_billow": -9 + round(math.sin(phase - 0.5) * 2.2),
            "cape_lift": 1 + b,
            "cape_wave": wave,
        }, phase2=False)
        p1_idle.append(add_ground_shadow(frame, 22, 48, 61))
    save_sheet("brama_p1_idle", p1_idle)

    # 12. brama_p1_walk (8 frames): Heavy deliberate armored march w/ trailing cape
    p1_walk = []
    strides = [(-7, 7), (-5, 5), (-1, 1), (4, -4), (7, -7), (5, -5), (1, -1), (-4, 4)]
    for i, (fl, bl) in enumerate(strides):
        phase = (i / 8.0) * math.pi * 2
        bob = 1 if i in (1, 5) else 0
        frame = render_brama_frame({
            "crouch": 1 + bob, "lean": 2,
            "fl_x": fl, "bl_x": bl,
            "fa_ang": 38 + math.sin(phase) * 4, "fa_len": 11,
            "sword_ang": -30 + math.sin(phase) * 3,
            "cape_billow": -12 - round(math.sin(phase * 2) * 2),
            "cape_lift": 2 + bob,
            "cape_wave": round(math.sin(phase) * 2),
        }, phase2=False)
        p1_walk.append(add_ground_shadow(frame, 22, 48, 61))
    save_sheet("brama_p1_walk", p1_walk)

    # 13. brama_p1_cleave (8 frames): Heavy overhead cleave w/ crimson wide arc smear (ref_brama_helm.png)
    p1_cleave = [
        {"ox": -3, "crouch": 2, "lean": -2, "fl_x": 6, "bl_x": -8, "fa_ang": -25, "fa_len": 12, "ba_ang": 92, "ba_len": 11, "sword_ang": -70, "cape_billow": -8, "cape_lift": 3},
        {"ox": -5, "crouch": 3, "lean": -6, "fl_x": 6, "bl_x": -9, "fa_ang": -128, "fa_len": 12, "ba_ang": 62, "ba_len": 11, "sword_ang": -148, "cape_billow": -5, "cape_lift": 4},
        {"ox": -5, "oy": -2, "crouch": 2, "lean": -6, "fl_x": 6, "bl_x": -10, "fa_ang": -118, "fa_len": 12, "ba_ang": 72, "ba_len": 11, "sword_ang": -138, "cape_billow": -4, "cape_lift": 6},
        # f3-f4: MASSIVE CRIMSON-GOLD OVERHEAD CLEAVE!
        {"ox": 7, "crouch": 6, "lean": 9, "fl_x": 13, "bl_x": -10, "fa_ang": 14, "fa_len": 13, "ba_ang": 162, "ba_len": 12, "sword_ang": 18, "cape_billow": -18, "cape_lift": 8,
         "smears": [
             (42, 35, 29, 22, -125, 55, 13, (176, 22, 46, 235), (255, 188, 192, 248)),
             (43, 36, 25, 18, -110, 48, 6, (238, 198, 112, 190), (255, 255, 255, 240)),
         ]},
        {"ox": 9, "crouch": 5, "lean": 8, "fl_x": 13, "bl_x": -10, "fa_ang": 34, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 42, "cape_billow": -19, "cape_lift": 7,
         "smears": [(44, 37, 27, 19, -52, 66, 7, (176, 22, 46, 145), (255, 198, 200, 195))]},
        {"ox": 8, "crouch": 5, "lean": 6, "fl_x": 11, "bl_x": -9, "fa_ang": 44, "fa_len": 12, "ba_ang": 152, "ba_len": 12, "sword_ang": 48, "cape_billow": -16, "cape_lift": 5},
        {"ox": 5, "crouch": 3, "lean": 4, "fl_x": 9, "bl_x": -8, "fa_ang": 42, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 18, "cape_billow": -13, "cape_lift": 3},
        {"ox": 0, "crouch": 1, "lean": 1, "fl_x": 7, "bl_x": -7, "fa_ang": 35, "fa_len": 11, "ba_ang": 125, "ba_len": 12, "sword_ang": -35, "cape_billow": -10, "cape_lift": 1},
    ]
    save_sheet("brama_p1_cleave", [add_ground_shadow(render_brama_frame(p, False), 22 + p.get("ox", 0), 48 + p.get("ox", 0), 61) for p in p1_cleave])

    # 14. brama_p1_stagger (6 frames): Knocked wide open after parry
    p1_stag = [
        {"ox": -6, "crouch": 3, "lean": -7, "fl_x": 5, "bl_x": -9, "fa_ang": -58, "fa_len": 12, "ba_ang": 162, "ba_len": 12, "sword_ang": -108, "cape_billow": 4, "cape_lift": 8},
        {"ox": -8, "crouch": 4, "lean": -9, "fl_x": 4, "bl_x": -10, "fa_ang": -48, "fa_len": 12, "ba_ang": 170, "ba_len": 12, "sword_ang": -98, "cape_billow": 7, "cape_lift": 7},
        {"ox": -7, "crouch": 4, "lean": -8, "fl_x": 4, "bl_x": -9, "fa_ang": -36, "fa_len": 12, "ba_ang": 158, "ba_len": 12, "sword_ang": -86, "cape_billow": 5, "cape_lift": 5},
        {"ox": -5, "crouch": 3, "lean": -5, "fl_x": 6, "bl_x": -8, "fa_ang": -20, "fa_len": 11, "ba_ang": 146, "ba_len": 12, "sword_ang": -70, "cape_billow": 0, "cape_lift": 3},
        {"ox": -3, "crouch": 2, "lean": -3, "fl_x": 6, "bl_x": -7, "fa_ang": 0, "fa_len": 11, "ba_ang": 135, "ba_len": 12, "sword_ang": -52, "cape_billow": -4, "cape_lift": 2},
        {"ox": 0, "crouch": 1, "lean": 1, "fl_x": 7, "bl_x": -7, "fa_ang": 35, "fa_len": 11, "ba_ang": 125, "ba_len": 12, "sword_ang": -35, "cape_billow": -10, "cape_lift": 1},
    ]
    save_sheet("brama_p1_stagger", [add_ground_shadow(render_brama_frame(p, False), 22 + p.get("ox", 0), 48 + p.get("ox", 0), 61) for p in p1_stag])

    # 15. brama_p2_idle (8 frames): Unmasked furious Dark Knight stance w/ billowing tattered cape
    p2_idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = round(math.sin(phase) * 0.9 + 0.9)
        wave = round(math.sin(phase) * 2.2)
        frame = render_brama_frame({
            "crouch": 3 + b, "lean": 4,
            "fl_x": 8, "bl_x": -8,
            "fa_ang": 48 + math.sin(phase) * 3, "fa_len": 12,
            "sword_ang": 25 - math.sin(phase) * 4,
            "cape_billow": -14 + round(math.sin(phase - 0.6) * 2.5),
            "cape_lift": 3 + b,
            "cape_wave": wave,
            "crimson_blade": True,
        }, phase2=True)
        p2_idle.append(add_ground_shadow(frame, 22, 49, 61))
    save_sheet("brama_p2_idle", p2_idle)

    # 16. brama_p2_walk (8 frames): Aggressive forward stalk
    p2_walk = []
    for i, (fl, bl) in enumerate(strides):
        phase = (i / 8.0) * math.pi * 2
        bob = 1 if i in (1, 5) else 0
        frame = render_brama_frame({
            "crouch": 3 + bob, "lean": 5,
            "fl_x": fl + 1, "bl_x": bl - 1,
            "fa_ang": 55 + math.sin(phase) * 3, "fa_len": 12,
            "sword_ang": 35 + math.sin(phase) * 3,
            "cape_billow": -17 - round(math.sin(phase * 2) * 2.5),
            "cape_lift": 4 + bob,
            "cape_wave": round(math.sin(phase) * 2.2),
            "crimson_blade": True,
        }, phase2=True)
        p2_walk.append(add_ground_shadow(frame, 22, 49, 61))
    save_sheet("brama_p2_walk", p2_walk)

    # 17. brama_p2_combo1 (8 frames): Brutal crimson horizontal cleave (ref_brama_unmasked.png)
    p2_c1 = [
        {"ox": -2, "crouch": 4, "lean": 0, "fl_x": 7, "bl_x": -9, "fa_ang": 100, "fa_len": 12, "ba_ang": 82, "ba_len": 11, "sword_ang": 112, "cape_billow": -10, "cape_lift": 4, "crimson_blade": True},
        {"ox": -4, "crouch": 5, "lean": -4, "fl_x": 8, "bl_x": -10, "fa_ang": 152, "fa_len": 12, "ba_ang": 56, "ba_len": 11, "sword_ang": 170, "cape_billow": -6, "cape_lift": 5, "crimson_blade": True},
        {"ox": -2, "crouch": 5, "lean": -2, "fl_x": 8, "bl_x": -10, "fa_ang": 136, "fa_len": 12, "ba_ang": 74, "ba_len": 11, "sword_ang": 150, "cape_billow": -8, "cape_lift": 6, "crimson_blade": True},
        {"ox": 10, "crouch": 5, "lean": 10, "fl_x": 14, "bl_x": -10, "fa_ang": 8, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 5, "cape_billow": -20, "cape_lift": 8, "crimson_blade": True,
         "smears": [(46, 37, 33, 17, -92, 56, 14, (218, 28, 48, 240), (255, 224, 226, 255))]},
        {"ox": 11, "crouch": 5, "lean": 9, "fl_x": 14, "bl_x": -10, "fa_ang": 22, "fa_len": 13, "ba_ang": 168, "ba_len": 12, "sword_ang": 22, "cape_billow": -19, "cape_lift": 7, "crimson_blade": True,
         "smears": [(48, 38, 30, 14, -35, 65, 8, (218, 28, 48, 150), (255, 224, 226, 195))]},
        {"ox": 8, "crouch": 4, "lean": 7, "fl_x": 12, "bl_x": -9, "fa_ang": 34, "fa_len": 12, "ba_ang": 150, "ba_len": 12, "sword_ang": 34, "cape_billow": -15, "cape_lift": 5, "crimson_blade": True},
        {"ox": 5, "crouch": 4, "lean": 5, "fl_x": 10, "bl_x": -8, "fa_ang": 42, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 30, "cape_billow": -13, "cape_lift": 4, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_p2_combo1", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in p2_c1])

    # 18. brama_p2_combo2 (8 frames): Savage upward crimson backhand
    p2_c2 = [
        {"ox": -2, "crouch": 5, "lean": 2, "fl_x": 7, "bl_x": -9, "fa_ang": 64, "fa_len": 12, "ba_ang": 100, "ba_len": 11, "sword_ang": 78, "cape_billow": -11, "cape_lift": 3, "crimson_blade": True},
        {"ox": -3, "crouch": 7, "lean": 1, "fl_x": 8, "bl_x": -10, "fa_ang": 92, "fa_len": 12, "ba_ang": 90, "ba_len": 11, "sword_ang": 132, "cape_billow": -11, "cape_lift": 4, "crimson_blade": True},
        {"ox": 1, "crouch": 7, "lean": 4, "fl_x": 9, "bl_x": -9, "fa_ang": 58, "fa_len": 12, "ba_ang": 82, "ba_len": 11, "sword_ang": 88, "cape_billow": -12, "cape_lift": 5, "crimson_blade": True},
        {"ox": 10, "crouch": 1, "lean": 8, "fl_x": 13, "bl_x": -9, "fa_ang": -54, "fa_len": 13, "ba_ang": 162, "ba_len": 12, "sword_ang": -70, "cape_billow": -19, "cape_lift": 10, "crimson_blade": True,
         "smears": [(46, 35, 32, 25, 76, -96, 14, (196, 22, 42, 240), (255, 224, 226, 255))]},
        {"ox": 10, "crouch": 1, "lean": 7, "fl_x": 12, "bl_x": -9, "fa_ang": -68, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": -85, "cape_billow": -18, "cape_lift": 8, "crimson_blade": True,
         "smears": [(47, 34, 29, 22, 15, -100, 7, (196, 22, 42, 145), (255, 224, 226, 195))]},
        {"ox": 7, "crouch": 2, "lean": 6, "fl_x": 11, "bl_x": -8, "fa_ang": -48, "fa_len": 12, "ba_ang": 152, "ba_len": 12, "sword_ang": -62, "cape_billow": -15, "cape_lift": 6, "crimson_blade": True},
        {"ox": 4, "crouch": 3, "lean": 5, "fl_x": 9, "bl_x": -8, "fa_ang": -12, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": -25, "cape_billow": -13, "cape_lift": 4, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_p2_combo2", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in p2_c2])

    # 19. brama_p2_slam (10 frames): Crushing overhead ground-slam (f3-f4 preserved as slam peak for cutscenes!)
    p2_slam = [
        {"ox": -3, "crouch": 4, "lean": -3, "fl_x": 7, "bl_x": -9, "fa_ang": -45, "fa_len": 12, "ba_ang": 88, "ba_len": 11, "sword_ang": -80, "cape_billow": -10, "cape_lift": 4, "crimson_blade": True},
        {"ox": -5, "oy": -2, "crouch": 1, "lean": -6, "fl_x": 6, "bl_x": -10, "fa_ang": -110, "fa_len": 13, "ba_ang": 62, "ba_len": 11, "sword_ang": -130, "cape_billow": -4, "cape_lift": 7, "crimson_blade": True},
        {"ox": -2, "oy": -4, "crouch": 0, "lean": -3, "fl_x": 8, "bl_x": -9, "fa_ang": -95, "fa_len": 13, "ba_ang": 78, "ba_len": 11, "sword_ang": -105, "cape_billow": -8, "cape_lift": 9, "crimson_blade": True},
        # f3-f4: CRUSHING OVERHEAD SLAM (cutscene anchor!)
        {"ox": 8, "oy": 0, "crouch": 8, "lean": 11, "fl_x": 14, "bl_x": -11, "fa_ang": 35, "fa_len": 13, "ba_ang": 168, "ba_len": 12, "sword_ang": 48, "cape_billow": -21, "cape_lift": 11, "crimson_blade": True,
         "smears": [(42, 36, 29, 26, -135, 65, 14, (176, 14, 34, 245), (255, 204, 208, 255))]},
        {"ox": 8, "oy": 0, "crouch": 9, "lean": 11, "fl_x": 14, "bl_x": -11, "fa_ang": 45, "fa_len": 13, "ba_ang": 170, "ba_len": 12, "sword_ang": 56, "cape_billow": -20, "cape_lift": 8, "crimson_blade": True,
         "smears": [(43, 39, 26, 22, -55, 72, 8, (176, 14, 34, 155), (255, 204, 208, 205))]},
        # f5-f9: Sword planted in marble, pulling free smoothly
        {"ox": 10, "crouch": 9, "lean": 10, "fl_x": 13, "bl_x": -10, "fa_ang": 48, "fa_len": 13, "ba_ang": 158, "ba_len": 12, "sword_ang": 58, "cape_billow": -17, "cape_lift": 6, "crimson_blade": True},
        {"ox": 9, "crouch": 7, "lean": 8, "fl_x": 12, "bl_x": -10, "fa_ang": 46, "fa_len": 12, "ba_ang": 148, "ba_len": 12, "sword_ang": 50, "cape_billow": -16, "cape_lift": 5, "crimson_blade": True},
        {"ox": 7, "crouch": 5, "lean": 6, "fl_x": 10, "bl_x": -9, "fa_ang": 45, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 38, "cape_billow": -14, "cape_lift": 4, "crimson_blade": True},
        {"ox": 4, "crouch": 4, "lean": 5, "fl_x": 9, "bl_x": -8, "fa_ang": 47, "fa_len": 12, "ba_ang": 130, "ba_len": 12, "sword_ang": 30, "cape_billow": -13, "cape_lift": 3, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_p2_slam", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in p2_slam])

    # 20. brama_p2_lunge (8 frames): Crimson piercing thrust!
    p2_lunge = [
        {"ox": -3, "crouch": 5, "lean": 1, "fl_x": 8, "bl_x": -9, "fa_ang": 108, "fa_len": 11, "ba_ang": 80, "ba_len": 11, "sword_ang": 8, "cape_billow": -11, "cape_lift": 3, "crimson_blade": True},
        {"ox": -5, "crouch": 7, "lean": 4, "fl_x": 9, "bl_x": -11, "fa_ang": 166, "fa_len": 10, "ba_ang": 58, "ba_len": 11, "sword_ang": 2, "cape_billow": -13, "cape_lift": 5, "crimson_blade": True},
        {"ox": -6, "crouch": 8, "lean": 5, "fl_x": 10, "bl_x": -12, "fa_ang": 172, "fa_len": 10, "ba_ang": 52, "ba_len": 11, "sword_ang": 0, "cape_billow": -15, "cape_lift": 6, "crimson_blade": True},
        {"ox": 12, "crouch": 7, "lean": 12, "fl_x": 15, "bl_x": -13, "fa_ang": 0, "fa_len": 14, "ba_ang": 170, "ba_len": 12, "sword_ang": 0, "cape_billow": -23, "cape_lift": 9, "crimson_blade": True,
         "smears": [(50, 39, 29, 8, -26, 26, 12, (218, 28, 48, 245), (255, 232, 234, 255))]},
        {"ox": 13, "crouch": 7, "lean": 12, "fl_x": 15, "bl_x": -13, "fa_ang": 2, "fa_len": 14, "ba_ang": 168, "ba_len": 12, "sword_ang": 2, "cape_billow": -22, "cape_lift": 7, "crimson_blade": True,
         "smears": [(52, 39, 26, 6, -20, 20, 6, (218, 28, 48, 150), (255, 232, 234, 200))]},
        {"ox": 9, "crouch": 6, "lean": 8, "fl_x": 13, "bl_x": -11, "fa_ang": 14, "fa_len": 13, "ba_ang": 152, "ba_len": 12, "sword_ang": 12, "cape_billow": -18, "cape_lift": 6, "crimson_blade": True},
        {"ox": 5, "crouch": 4, "lean": 6, "fl_x": 10, "bl_x": -9, "fa_ang": 30, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 18, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_p2_lunge", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 50 + p.get("ox", 0), 61) for p in p2_lunge])

    # 21. brama_p2_down (5 frames): Unmasked Brama thrown back & lying flat supine on marble (no sword)
    save_sheet("brama_p2_down", [render_brama_down_frame(i) for i in range(5)])

    # 21b. brama_p2_stagger (6 frames): Unmasked Phase 2 parry/hurt stagger
    p2_stag = [
        {"ox": -6, "crouch": 3, "lean": -7, "fl_x": 6, "bl_x": -9, "fa_ang": -58, "fa_len": 12, "ba_ang": 162, "ba_len": 12, "sword_ang": -112, "cape_billow": 5, "cape_lift": 9, "crimson_blade": True},
        {"ox": -8, "crouch": 4, "lean": -9, "fl_x": 5, "bl_x": -10, "fa_ang": -48, "fa_len": 12, "ba_ang": 170, "ba_len": 12, "sword_ang": -98, "cape_billow": 8, "cape_lift": 8, "crimson_blade": True},
        {"ox": -7, "crouch": 4, "lean": -7, "fl_x": 5, "bl_x": -9, "fa_ang": -35, "fa_len": 12, "ba_ang": 158, "ba_len": 12, "sword_ang": -82, "cape_billow": 4, "cape_lift": 6, "crimson_blade": True},
        {"ox": -5, "crouch": 4, "lean": -5, "fl_x": 7, "bl_x": -8, "fa_ang": -18, "fa_len": 12, "ba_ang": 146, "ba_len": 12, "sword_ang": -62, "cape_billow": -1, "cape_lift": 4, "crimson_blade": True},
        {"ox": -3, "crouch": 3, "lean": -1, "fl_x": 7, "bl_x": -8, "fa_ang": 10, "fa_len": 12, "ba_ang": 135, "ba_len": 12, "sword_ang": -28, "cape_billow": -6, "cape_lift": 3, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_p2_stagger", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in p2_stag])

    # 21c. brama_p2_enrage (6 frames): Helmet-shatter transformation -> furious roar -> crimson aura burst
    save_sheet("brama_p2_enrage", [render_brama_enrage_frame(i) for i in range(6)])

    # 21d. brama_p3_pickup (8 frames): Sneaky rise from flat supine -> crawl/reach -> snatch greatsword -> menacing crouch
    save_sheet("brama_p3_pickup", [render_brama_p3_pickup_frame(i) for i in range(8)])

    # 21e. brama_p3_leap (10 frames): Phase 3 airborne dark-crimson leap-slam
    p3_leap = [
        {"ox": -4, "crouch": 7, "lean": 4, "fl_x": 8, "bl_x": -10, "fa_ang": 148, "fa_len": 11, "ba_ang": 76, "ba_len": 11, "sword_ang": 168, "cape_billow": -12, "cape_lift": 4, "crimson_blade": True},
        {"ox": -3, "crouch": 9, "lean": 6, "fl_x": 10, "bl_x": -10, "fa_ang": 138, "fa_len": 11, "ba_ang": 68, "ba_len": 11, "sword_ang": 158, "cape_billow": -14, "cape_lift": 5, "crimson_blade": True},
        {"ox": -1, "oy": -5, "crouch": 4, "lean": 1, "fl_x": 7, "bl_x": -9, "fl_y": -1, "fa_ang": -125, "fa_len": 12, "ba_ang": 64, "ba_len": 11, "sword_ang": -148, "cape_billow": -16, "cape_lift": 9, "crimson_blade": True},
        {"ox": 2, "oy": -10, "crouch": 1, "lean": -2, "fl_x": 6, "bl_x": -9, "fl_y": -2, "fa_ang": -110, "fa_len": 13, "ba_ang": 56, "ba_len": 11, "sword_ang": -135, "cape_billow": -19, "cape_lift": 12, "crimson_blade": True},
        {"ox": 5, "oy": -12, "crouch": 0, "lean": 3, "fl_x": 8, "bl_x": -9, "fl_y": -1, "fa_ang": -85, "fa_len": 13, "ba_ang": 75, "ba_len": 11, "sword_ang": -98, "cape_billow": -22, "cape_lift": 14, "crimson_blade": True,
         "smears": [(46, 24, 24, 18, -145, -20, 8, (195, 18, 40, 210), (255, 200, 208, 235))]},
        {"ox": 8, "oy": -5, "crouch": 4, "lean": 8, "fl_x": 11, "bl_x": -10, "fa_ang": -20, "fa_len": 13, "ba_ang": 158, "ba_len": 12, "sword_ang": -12, "cape_billow": -23, "cape_lift": 12, "crimson_blade": True,
         "smears": [(45, 30, 28, 24, -140, 25, 12, (185, 14, 34, 235), (255, 204, 212, 250))]},
        {"ox": 9, "oy": 0, "crouch": 9, "lean": 11, "fl_x": 14, "bl_x": -11, "fa_ang": 34, "fa_len": 13, "ba_ang": 168, "ba_len": 12, "sword_ang": 46, "cape_billow": -22, "cape_lift": 10, "crimson_blade": True,
         "smears": [(44, 35, 31, 26, -135, 68, 14, (176, 12, 32, 245), (255, 200, 208, 255))]},
        {"ox": 9, "oy": 0, "crouch": 9, "lean": 10, "fl_x": 14, "bl_x": -11, "fa_ang": 46, "fa_len": 13, "ba_ang": 164, "ba_len": 12, "sword_ang": 56, "cape_billow": -19, "cape_lift": 7, "crimson_blade": True,
         "smears": [(45, 38, 27, 22, -55, 72, 7, (176, 12, 32, 150), (255, 200, 208, 200))]},
        {"ox": 6, "crouch": 6, "lean": 7, "fl_x": 11, "bl_x": -10, "fa_ang": 46, "fa_len": 12, "ba_ang": 146, "ba_len": 12, "sword_ang": 40, "cape_billow": -16, "cape_lift": 5, "crimson_blade": True},
        {"ox": 3, "crouch": 4, "lean": 5, "fl_x": 9, "bl_x": -8, "fa_ang": 46, "fa_len": 12, "ba_ang": 130, "ba_len": 12, "sword_ang": 28, "cape_billow": -14, "cape_lift": 3, "crimson_blade": True},
    ]
    save_sheet("brama_p3_leap", [
        render_brama_frame(p, True) if p.get("oy", 0) <= -5 else add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61)
        for p in p3_leap
    ])

    # 21f. brama_p3_frenzy (12 frames): Phase 3 wild close-range multi-slash flurry
    p3_frenzy = [
        {"ox": -3, "crouch": 5, "lean": 0, "fl_x": 8, "bl_x": -9, "fa_ang": 102, "fa_len": 12, "ba_ang": 82, "ba_len": 11, "sword_ang": 118, "cape_billow": -10, "cape_lift": 4, "crimson_blade": True},
        {"ox": 9, "crouch": 5, "lean": 10, "fl_x": 14, "bl_x": -10, "fa_ang": 6, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 4, "cape_billow": -20, "cape_lift": 8, "crimson_blade": True,
         "smears": [(46, 37, 33, 17, -95, 58, 14, (218, 24, 46, 245), (255, 224, 226, 255))]},
        {"ox": 10, "crouch": 5, "lean": 8, "fl_x": 13, "bl_x": -10, "fa_ang": 22, "fa_len": 13, "ba_ang": 164, "ba_len": 12, "sword_ang": 24, "cape_billow": -18, "cape_lift": 7, "crimson_blade": True,
         "smears": [(48, 38, 29, 13, -35, 65, 6, (218, 24, 46, 140), (255, 224, 226, 185))]},
        {"ox": 4, "crouch": 6, "lean": 3, "fl_x": 10, "bl_x": -9, "fa_ang": 72, "fa_len": 12, "ba_ang": 88, "ba_len": 11, "sword_ang": 108, "cape_billow": -13, "cape_lift": 5, "crimson_blade": True},
        {"ox": 10, "crouch": 2, "lean": 9, "fl_x": 13, "bl_x": -9, "fa_ang": -52, "fa_len": 13, "ba_ang": 162, "ba_len": 12, "sword_ang": -68, "cape_billow": -20, "cape_lift": 10, "crimson_blade": True,
         "smears": [(46, 34, 32, 25, 78, -96, 14, (195, 20, 40, 245), (255, 224, 226, 255))]},
        {"ox": 9, "crouch": 1, "lean": 7, "fl_x": 12, "bl_x": -9, "fa_ang": -68, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": -84, "cape_billow": -18, "cape_lift": 8, "crimson_blade": True,
         "smears": [(47, 33, 28, 21, 15, -100, 6, (195, 20, 40, 140), (255, 224, 226, 185))]},
        {"ox": 3, "crouch": 3, "lean": -2, "fl_x": 9, "bl_x": -9, "fa_ang": -115, "fa_len": 12, "ba_ang": 74, "ba_len": 11, "sword_ang": -135, "cape_billow": -10, "cape_lift": 7, "crimson_blade": True},
        {"ox": 11, "crouch": 7, "lean": 11, "fl_x": 15, "bl_x": -11, "fa_ang": 34, "fa_len": 13, "ba_ang": 168, "ba_len": 12, "sword_ang": 45, "cape_billow": -22, "cape_lift": 10, "crimson_blade": True,
         "smears": [(45, 36, 32, 25, -128, 62, 14, (176, 14, 32, 245), (255, 208, 214, 255))]},
        {"ox": 11, "crouch": 7, "lean": 10, "fl_x": 14, "bl_x": -11, "fa_ang": 45, "fa_len": 13, "ba_ang": 164, "ba_len": 12, "sword_ang": 54, "cape_billow": -20, "cape_lift": 8, "crimson_blade": True,
         "smears": [(46, 38, 28, 21, -50, 68, 7, (176, 14, 32, 145), (255, 208, 214, 190))]},
        {"ox": 8, "crouch": 6, "lean": 7, "fl_x": 11, "bl_x": -9, "fa_ang": 44, "fa_len": 12, "ba_ang": 150, "ba_len": 12, "sword_ang": 42, "cape_billow": -17, "cape_lift": 6, "crimson_blade": True},
        {"ox": 5, "crouch": 4, "lean": 5, "fl_x": 9, "bl_x": -8, "fa_ang": 46, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 32, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_p3_frenzy", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in p3_frenzy])

    # 21f-2. brama_skill_crescent (8 frames): Skill 1 — Gelombang Sabit Merah (Marble-scooping crescent)
    r_crescent = [
        # f0-f2: Blade tip driven low, scooping under the marble floor with scraping sparks
        {"ox": -2, "crouch": 5, "lean": 0, "fl_x": 8, "bl_x": -10, "fa_ang": 96, "fa_len": 12, "ba_ang": 82, "ba_len": 11, "sword_ang": 90, "cape_billow": -11, "cape_lift": 4, "crimson_blade": True},
        {"ox": -5, "crouch": 8, "lean": -5, "fl_x": 8, "bl_x": -12, "fk_bend": 3,
         "fa_ang": 164, "fa_len": 11, "ba_ang": 68, "ba_len": 11, "sword_ang": 174, "cape_billow": -11, "cape_lift": 6, "crimson_blade": True,
         "sparks": [(52, 61, 42, 7, 9, 160, 22, (255, 236, 224, 255), (236, 92, 70, 240))]},
        {"ox": -3, "crouch": 6, "lean": -2, "fl_x": 9, "bl_x": -11, "fk_bend": 2,
         "fa_ang": 132, "fa_len": 12, "ba_ang": 88, "ba_len": 11, "sword_ang": 142, "cape_billow": -13, "cape_lift": 7, "crimson_blade": True,
         "sparks": [(49, 60, 43, 5, 7, 150, 18, (255, 232, 218, 255), (230, 88, 66, 230))]},
        # f3-f5: Scooping arc tears out a sweeping crimson crescent wave
        {"ox": 8, "crouch": 5, "lean": 9, "fl_x": 14, "bl_x": -11,
         "fa_ang": -15, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": -20, "cape_billow": -21, "cape_lift": 10, "crimson_blade": True,
         "smears": [(46, 36, 33, 25, 96, -96, 13, (212, 26, 44, 248), (255, 226, 228, 255))],
         "debris": [(46, 60, 44, 4, 8, 6, (206, 196, 214, 235), (150, 140, 168, 220))]},
        {"ox": 10, "crouch": 4, "lean": 10, "fl_x": 15, "bl_x": -10,
         "fa_ang": -52, "fa_len": 13, "ba_ang": 168, "ba_len": 12, "sword_ang": -64, "cape_billow": -23, "cape_lift": 9, "crimson_blade": True,
         "smears": [(48, 34, 31, 23, 55, -105, 10, (186, 16, 36, 225), (255, 214, 218, 240))]},
        {"ox": 8, "crouch": 5, "lean": 7, "fl_x": 13, "bl_x": -9,
         "fa_ang": -32, "fa_len": 12, "ba_ang": 154, "ba_len": 12, "sword_ang": -40, "cape_billow": -18, "cape_lift": 6, "crimson_blade": True},
        # f6-f7: Heavy recovery, cape settling
        {"ox": 4, "crouch": 4, "lean": 5, "fl_x": 10, "bl_x": -8,
         "fa_ang": 12, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 0, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_skill_crescent", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in r_crescent])

    # 21f-3. brama_skill_eruption (10 frames): Skill 2 — Ledakan Pilar Gelap (Two-handed greatsword driven down to shatter marble)
    r_eruption = [
        # f0-f2: Raising the greatsword high, both gauntlets locking the grip
        {"ox": -2, "crouch": 4, "lean": -1, "fl_x": 8, "bl_x": -10, "fa_ang": -40, "fa_len": 12, "ba_ang": 88, "ba_len": 11, "sword_ang": -78, "cape_billow": -10, "cape_lift": 5, "crimson_blade": True, "two_hand": True},
        {"ox": -3, "oy": -3, "crouch": 1, "lean": -4, "fl_x": 8, "bl_x": -10,
         "fa_ang": -105, "fa_len": 13, "ba_ang": 64, "ba_len": 11, "sword_ang": -125, "cape_billow": -7, "cape_lift": 8, "crimson_blade": True, "two_hand": True},
        {"ox": -1, "oy": -5, "crouch": 0, "lean": -2, "fl_x": 9, "bl_x": -9,
         "fa_ang": -92, "fa_len": 13, "ba_ang": 78, "ba_len": 11, "sword_ang": -96, "cape_billow": -11, "cape_lift": 11, "crimson_blade": True, "two_hand": True},
        # f3-f5: Driving greatsword straight down into the floor (marble shatter)
        {"ox": 3, "oy": 0, "crouch": 10, "lean": 6, "fl_x": 12, "bl_x": -11, "fk_bend": 3,
         "fa_ang": 68, "fa_len": 13, "ba_ang": 148, "ba_len": 12, "sword_ang": 86, "cape_billow": -19, "cape_lift": 12, "crimson_blade": True, "two_hand": True,
         "smears": [(40, 38, 23, 28, -110, 80, 12, (182, 16, 34, 245), (255, 202, 208, 255))],
         "sparks": [(50, 61, 51, 7, 9, 155, 25, (255, 240, 226, 255), (232, 90, 68, 240))]},
        {"ox": 4, "oy": 0, "crouch": 12, "lean": 7, "fl_x": 13, "bl_x": -11, "fk_bend": 3,
         "fa_ang": 78, "fa_len": 13, "ba_ang": 152, "ba_len": 12, "sword_ang": 90, "cape_billow": -23, "cape_lift": 13, "crimson_blade": True, "two_hand": True,
         "smears": [(40, 42, 27, 18, -160, -20, 9, (182, 16, 34, 215), (255, 202, 208, 235))],
         "debris": [(50, 59, 52, 6, 11, 9, (210, 200, 218, 240), (152, 142, 170, 225))]},
        {"ox": 4, "oy": 0, "crouch": 12, "lean": 7, "fl_x": 13, "bl_x": -11, "fk_bend": 3,
         "fa_ang": 78, "fa_len": 13, "ba_ang": 150, "ba_len": 12, "sword_ang": 90, "cape_billow": -21, "cape_lift": 11, "crimson_blade": True, "two_hand": True,
         "sparks": [(50, 61, 53, 6, 8, 150, 30, (255, 244, 232, 255), (228, 86, 64, 235))]},
        # f6-f9: Holding planted blade while pillars erupt, then wrenching free
        {"ox": 4, "oy": 0, "crouch": 11, "lean": 6, "fl_x": 12, "bl_x": -11, "fk_bend": 3,
         "fa_ang": 74, "fa_len": 12, "ba_ang": 144, "ba_len": 12, "sword_ang": 84, "cape_billow": -19, "cape_lift": 8, "crimson_blade": True, "two_hand": True,
         "debris": [(50, 60, 54, 5, 9, 8, (206, 196, 214, 235), (148, 138, 166, 220))]},
        {"ox": 3, "oy": 0, "crouch": 8, "lean": 5, "fl_x": 11, "bl_x": -10,
         "fa_ang": 64, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 68, "cape_billow": -16, "cape_lift": 6, "crimson_blade": True, "two_hand": True},
        {"ox": 2, "oy": 0, "crouch": 6, "lean": 4, "fl_x": 10, "bl_x": -9,
         "fa_ang": 52, "fa_len": 12, "ba_ang": 132, "ba_len": 12, "sword_ang": 44, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_skill_eruption", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in r_eruption])

    # 21f-4. brama_ult_eclipse (14 frames): Ultimate — Gerhana Darah (Sword-drag charge -> 2 heavy swings -> Earthshatter Slam)
    r_eclipse = [
        # f0-f3: Loping charge, greatsword dragging the marble and throwing sparks
        {"ox": -1, "crouch": 5, "lean": 5, "fl_x": 10, "bl_x": -10, "fa_ang": 100, "fa_len": 12, "ba_ang": 118, "ba_len": 12, "sword_ang": 118, "cape_billow": -12, "cape_lift": 5, "crimson_blade": True},
        {"ox": 2, "crouch": 6, "lean": 11, "fl_x": 14, "bl_x": -12,
         "fa_ang": 156, "fa_len": 12, "ba_ang": 164, "ba_len": 12, "sword_ang": 172, "cape_billow": -17, "cape_lift": 9, "crimson_blade": True,
         "speed_lines": [(2, 28, 22, (186, 16, 36, 240)), (4, 42, 20, (255, 218, 222, 220))],
         "sparks": [(52, 61, 62, 7, 9, 155, 24, (255, 244, 232, 255), (232, 92, 70, 240))]},
        {"ox": 5, "crouch": 6, "lean": 12, "fl_x": 15, "bl_x": -12,
         "fa_ang": 160, "fa_len": 12, "ba_ang": 168, "ba_len": 12, "sword_ang": 174, "cape_billow": -20, "cape_lift": 10, "crimson_blade": True,
         "speed_lines": [(1, 26, 24, (190, 18, 38, 245)), (3, 40, 22, (255, 220, 224, 225))],
         "sparks": [(53, 61, 63, 8, 10, 150, 20, (255, 246, 236, 255), (234, 94, 72, 245))]},
        # f3: Plant & coil, both gauntlets locking the raised greatsword
        {"ox": 1, "crouch": 8, "lean": 3, "fl_x": 11, "bl_x": -11,
         "fa_ang": 118, "fa_len": 12, "ba_ang": 86, "ba_len": 11, "sword_ang": 130, "cape_billow": -14, "cape_lift": 10, "crimson_blade": True, "two_hand": True},
        # f4-f5: Heavy swing #1 — horizontal marble-rending cleave
        {"ox": 10, "crouch": 4, "lean": 11, "fl_x": 15, "bl_x": -11,
         "fa_ang": -8, "fa_len": 14, "ba_ang": 170, "ba_len": 12, "sword_ang": -12, "cape_billow": -25, "cape_lift": 12, "crimson_blade": True, "two_hand": True,
         "smears": [(48, 36, 34, 18, -92, 55, 14, (216, 24, 46, 250), (255, 228, 232, 255))],
         "debris": [(50, 60, 64, 4, 8, 6, (208, 198, 216, 240), (150, 140, 168, 225))]},
        {"ox": 11, "crouch": 4, "lean": 9, "fl_x": 14, "bl_x": -10,
         "fa_ang": 24, "fa_len": 14, "ba_ang": 166, "ba_len": 12, "sword_ang": 30, "cape_billow": -23, "cape_lift": 10, "crimson_blade": True, "two_hand": True,
         "smears": [(49, 39, 30, 23, -45, 70, 8, (196, 18, 38, 175), (255, 226, 230, 215))]},
        # f6-f8: Heavy swing #2 — reverse rising/overhead cleave and follow-through
        {"ox": 5, "oy": -4, "crouch": 1, "lean": 6, "fl_x": 11, "bl_x": -9,
         "fa_ang": -80, "fa_len": 14, "ba_ang": 156, "ba_len": 12, "sword_ang": -96, "cape_billow": -21, "cape_lift": 14, "crimson_blade": True, "two_hand": True,
         "smears": [(47, 32, 34, 26, 82, -102, 14, (216, 24, 46, 250), (255, 224, 228, 255))]},
        {"ox": 8, "crouch": 6, "lean": 11, "fl_x": 14, "bl_x": -12,
         "fa_ang": 40, "fa_len": 14, "ba_ang": 168, "ba_len": 12, "sword_ang": 50, "cape_billow": -25, "cape_lift": 12, "crimson_blade": True, "two_hand": True,
         "smears": [(47, 36, 35, 28, -138, 68, 15, (208, 20, 40, 250), (255, 226, 230, 255))],
         "sparks": [(52, 61, 65, 5, 7, 150, 28, (255, 240, 226, 255), (230, 90, 68, 240))]},
        {"ox": 11, "crouch": 6, "lean": 10, "fl_x": 15, "bl_x": -12,
         "fa_ang": 54, "fa_len": 13, "ba_ang": 160, "ba_len": 12, "sword_ang": 64, "cape_billow": -23, "cape_lift": 10, "crimson_blade": True,
         "smears": [(48, 40, 30, 22, -55, 76, 9, (188, 17, 37, 170), (255, 222, 226, 215))]},
        # f9-f11: Crouch load, airborne Earthshatter leap, then the slam
        {"ox": 2, "oy": 0, "crouch": 12, "lean": 4, "fl_x": 12, "bl_x": -12,
         "fa_ang": 116, "fa_len": 12, "ba_ang": 84, "ba_len": 11, "sword_ang": 132, "cape_billow": -15, "cape_lift": 6, "crimson_blade": True, "two_hand": True},
        {"ox": 3, "oy": -11, "crouch": 0, "lean": 1, "fl_x": 9, "bl_x": -10,
         "fa_ang": -92, "fa_len": 14, "ba_ang": 78, "ba_len": 11, "sword_ang": -112, "cape_billow": -25, "cape_lift": 18, "crimson_blade": True, "two_hand": True,
         "smears": [(46, 24, 22, 16, -150, -30, 8, (200, 20, 40, 215), (255, 212, 218, 240))]},
        {"ox": 11, "crouch": 13, "lean": 12, "fl_x": 15, "bl_x": -13, "fk_bend": 3,
         "fa_ang": 40, "fa_len": 14, "ba_ang": 172, "ba_len": 12, "sword_ang": 52, "cape_billow": -27, "cape_lift": 14, "crimson_blade": True, "two_hand": True,
         "smears": [(46, 36, 36, 31, -145, 72, 16, (216, 22, 44, 252), (255, 220, 226, 255))],
         "sparks": [(52, 61, 66, 9, 11, 130, 50, (255, 246, 236, 255), (234, 96, 74, 245))],
         "debris": [(52, 59, 67, 9, 16, 13, (212, 202, 220, 245), (154, 144, 172, 230))]},
        # f12: Shockwave settles under the planted blade
        {"ox": 11, "crouch": 12, "lean": 11, "fl_x": 14, "bl_x": -12, "fk_bend": 3,
         "fa_ang": 48, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 58, "cape_billow": -24, "cape_lift": 10, "crimson_blade": True,
         "smears": [(46, 39, 29, 22, -55, 75, 9, (192, 17, 35, 170), (255, 214, 220, 215))],
         "debris": [(48, 60, 68, 5, 14, 8, (200, 190, 208, 235), (144, 134, 162, 220))]},
        # f13: Heavy exhale recovery
        {"ox": 0, "crouch": 4, "lean": 4, "fl_x": 8, "bl_x": -8, "fa_ang": 48, "fa_len": 12, "ba_ang": 125, "ba_len": 12, "sword_ang": 25, "cape_billow": -15, "cape_lift": 4, "crimson_blade": True},
    ]
    save_sheet("brama_ult_eclipse", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in r_eclipse])

    # 21g. brama_p3_death (6 frames): Impaled chest recoil -> sword slips -> collapse flat lifeless
    save_sheet("brama_p3_death", [render_brama_p3_death_frame(i) for i in range(6)])

    # 21g-1. brama_p3_idle (8 frames): Berserk hunched stance, crimson eye, greatsword lowered
    p3_idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = round(math.sin(phase) * 1.2 + 1.2)
        wave = round(math.sin(phase) * 2.4)
        frame = render_brama_frame({
            "crouch": 6 + b, "lean": 7,
            "fl_x": 9, "bl_x": -9,
            "fa_ang": 122 + math.sin(phase) * 3, "fa_len": 12,
            "sword_ang": 150 + math.sin(phase) * 4,
            "cape_billow": -17 + round(math.sin(phase - 0.5) * 2.5),
            "cape_lift": 5 + b,
            "cape_wave": wave,
            "crimson_blade": True,
        }, phase2=True)
        p3_idle.append(add_ground_shadow(frame, 22, 49, 61))
    save_sheet("brama_p3_idle", p3_idle)

    # 21g-2. brama_p3_drag (8 frames): Drag-Slash — greatsword scraping marble -> upward brutal rip
    p3_drag = [
        {"ox": -2, "crouch": 7, "lean": 4, "fl_x": 8, "bl_x": -10, "fa_ang": 136, "fa_len": 11, "ba_ang": 96, "ba_len": 11, "sword_ang": 168, "cape_billow": -12, "cape_lift": 5, "crimson_blade": True,
         "sparks": [(50, 61, 41, 7, 9, 155, 25, (255, 240, 220, 255), (232, 92, 70, 240))]},
        {"ox": 3, "crouch": 7, "lean": 8, "fl_x": 12, "bl_x": -11, "fa_ang": 152, "fa_len": 11, "ba_ang": 160, "ba_len": 11, "sword_ang": 174, "cape_billow": -16, "cape_lift": 8, "crimson_blade": True,
         "speed_lines": [(3, 30, 20, (200, 20, 40, 230)), (5, 44, 18, (255, 220, 224, 210))],
         "sparks": [(52, 61, 43, 8, 10, 150, 22, (255, 244, 230, 255), (234, 96, 72, 245))]},
        {"ox": 5, "crouch": 6, "lean": 10, "fl_x": 14, "bl_x": -12, "fa_ang": 160, "fa_len": 11, "ba_ang": 168, "ba_len": 11, "sword_ang": 176, "cape_billow": -18, "cape_lift": 9, "crimson_blade": True,
         "sparks": [(53, 61, 44, 7, 9, 150, 20, (255, 246, 236, 255), (234, 94, 72, 245))]},
        {"ox": 2, "crouch": 9, "lean": 5, "fl_x": 10, "bl_x": -11, "fa_ang": 118, "fa_len": 12, "ba_ang": 84, "ba_len": 11, "sword_ang": 132, "cape_billow": -14, "cape_lift": 10, "crimson_blade": True, "two_hand": True},
        {"ox": 9, "crouch": 2, "lean": 10, "fl_x": 14, "bl_x": -10, "fa_ang": -60, "fa_len": 13, "ba_ang": 164, "ba_len": 12, "sword_ang": -78, "cape_billow": -22, "cape_lift": 12, "crimson_blade": True,
         "smears": [(46, 34, 32, 26, 82, -102, 14, (216, 24, 46, 250), (255, 228, 232, 255))],
         "sparks": [(48, 58, 46, 6, 9, 70, 120, (255, 240, 226, 255), (232, 90, 68, 240))]},
        {"ox": 7, "crouch": 1, "lean": 7, "fl_x": 12, "bl_x": -9, "fa_ang": -92, "fa_len": 13, "ba_ang": 156, "ba_len": 12, "sword_ang": -110, "cape_billow": -20, "cape_lift": 10, "crimson_blade": True,
         "smears": [(46, 31, 30, 24, 60, -105, 9, (196, 18, 38, 190), (255, 220, 226, 230))]},
        {"ox": 5, "crouch": 4, "lean": 6, "fl_x": 10, "bl_x": -9, "fa_ang": -44, "fa_len": 12, "ba_ang": 144, "ba_len": 12, "sword_ang": -58, "cape_billow": -16, "cape_lift": 6, "crimson_blade": True},
        {"ox": 1, "crouch": 6, "lean": 6, "fl_x": 9, "bl_x": -9, "fa_ang": 116, "fa_len": 12, "ba_ang": 96, "ba_len": 11, "sword_ang": 142, "cape_billow": -15, "cape_lift": 5, "crimson_blade": True},
    ]
    save_sheet("brama_p3_drag", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in p3_drag])

    # 21g-3. brama_p3_slam_chain (8 frames): Leap -> ground-shatter slam -> rebound -> second slam
    p3_slam = [
        {"ox": -3, "crouch": 10, "lean": 3, "fl_x": 9, "bl_x": -11, "fa_ang": 130, "fa_len": 12, "ba_ang": 92, "ba_len": 11, "sword_ang": 150, "cape_billow": -12, "cape_lift": 4, "crimson_blade": True, "two_hand": True},
        {"ox": -1, "oy": -7, "crouch": 3, "lean": -1, "fl_x": 8, "bl_x": -9, "fl_y": -1, "fa_ang": -122, "fa_len": 13, "ba_ang": 64, "ba_len": 11, "sword_ang": -146, "cape_billow": -18, "cape_lift": 13, "crimson_blade": True, "two_hand": True,
         "smears": [(46, 26, 24, 18, -150, -30, 8, (195, 18, 40, 205), (255, 204, 212, 235))]},
        {"ox": 3, "oy": -12, "crouch": 0, "lean": 2, "fl_x": 7, "bl_x": -9, "fl_y": -2, "fa_ang": -92, "fa_len": 13, "ba_ang": 76, "ba_len": 11, "sword_ang": -112, "cape_billow": -24, "cape_lift": 17, "crimson_blade": True, "two_hand": True},
        {"ox": 10, "crouch": 13, "lean": 12, "fl_x": 15, "bl_x": -13, "fk_bend": 3, "fa_ang": 44, "fa_len": 14, "ba_ang": 172, "ba_len": 12, "sword_ang": 54, "cape_billow": -28, "cape_lift": 13, "crimson_blade": True, "two_hand": True,
         "smears": [(46, 36, 37, 31, -145, 72, 16, (216, 22, 44, 252), (255, 220, 226, 255))],
         "sparks": [(52, 61, 66, 9, 11, 130, 50, (255, 246, 236, 255), (234, 96, 74, 245))],
         "debris": [(52, 59, 67, 9, 16, 13, (212, 202, 220, 245), (154, 144, 172, 230))]},
        {"ox": 4, "crouch": 6, "lean": 4, "fl_x": 11, "bl_x": -10, "fa_ang": -70, "fa_len": 13, "ba_ang": 90, "ba_len": 11, "sword_ang": -92, "cape_billow": -18, "cape_lift": 9, "crimson_blade": True, "two_hand": True},
        {"ox": 11, "crouch": 13, "lean": 11, "fl_x": 15, "bl_x": -13, "fk_bend": 3, "fa_ang": 50, "fa_len": 14, "ba_ang": 170, "ba_len": 12, "sword_ang": 60, "cape_billow": -26, "cape_lift": 11, "crimson_blade": True, "two_hand": True,
         "smears": [(47, 39, 35, 28, -138, 74, 15, (208, 20, 40, 250), (255, 224, 230, 255))],
         "sparks": [(52, 61, 69, 8, 10, 135, 50, (255, 244, 232, 255), (232, 92, 70, 240))],
         "debris": [(50, 59, 70, 8, 14, 11, (204, 194, 212, 240), (150, 140, 168, 225))]},
        {"ox": 9, "crouch": 10, "lean": 9, "fl_x": 13, "bl_x": -12, "fa_ang": 56, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 66, "cape_billow": -23, "cape_lift": 9, "crimson_blade": True,
         "debris": [(48, 60, 71, 5, 13, 8, (198, 188, 206, 230), (144, 134, 162, 215))]},
        {"ox": 2, "crouch": 7, "lean": 6, "fl_x": 9, "bl_x": -9, "fa_ang": 118, "fa_len": 12, "ba_ang": 96, "ba_len": 11, "sword_ang": 144, "cape_billow": -16, "cape_lift": 6, "crimson_blade": True},
    ]
    save_sheet("brama_p3_slam_chain", [
        render_brama_frame(p, True) if p.get("oy", 0) <= -5 else add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61)
        for p in p3_slam
    ])

    # 21g-4. brama_p3_desperation (10 frames): Roar + double cross-slash escalation (<50% HP)
    p3_desp = [
        {"ox": -3, "crouch": 6, "lean": -6, "head_ox": -2, "head_oy": -2, "fl_x": 8, "bl_x": -10, "fa_ang": -66, "fa_len": 13, "ba_ang": 120, "ba_len": 12, "sword_ang": -88, "cape_billow": -10, "cape_lift": 8, "cape_wave": -2, "crimson_blade": True,
         "speed_lines": [(4, 34, 12, (255, 80, 84, 200)), (2, 46, 10, (255, 210, 214, 180))]},
        {"ox": -2, "crouch": 4, "lean": -8, "head_ox": -3, "head_oy": -3, "fl_x": 8, "bl_x": -10, "fa_ang": -84, "fa_len": 13, "ba_ang": 134, "ba_len": 12, "sword_ang": -104, "cape_billow": -6, "cape_lift": 10, "cape_wave": 2, "crimson_blade": True,
         "speed_lines": [(3, 32, 14, (255, 70, 80, 220)), (2, 44, 12, (255, 224, 226, 200)), (6, 52, 10, (255, 70, 80, 180))]},
        {"ox": 8, "crouch": 6, "lean": 10, "fl_x": 14, "bl_x": -11, "fa_ang": 6, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 2, "cape_billow": -22, "cape_lift": 11, "crimson_blade": True,
         "smears": [(48, 36, 34, 18, -98, 58, 14, (218, 24, 46, 250), (255, 228, 232, 255))]},
        {"ox": 10, "crouch": 5, "lean": 9, "fl_x": 14, "bl_x": -11, "fa_ang": 24, "fa_len": 13, "ba_ang": 164, "ba_len": 12, "sword_ang": 32, "cape_billow": -20, "cape_lift": 9, "crimson_blade": True,
         "smears": [(49, 39, 30, 13, -38, 68, 7, (204, 20, 42, 165), (255, 224, 226, 205))]},
        {"ox": 6, "crouch": 3, "lean": 6, "fl_x": 11, "bl_x": -9, "fa_ang": -52, "fa_len": 13, "ba_ang": 154, "ba_len": 12, "sword_ang": -68, "cape_billow": -18, "cape_lift": 10, "crimson_blade": True,
         "smears": [(47, 34, 32, 25, 78, -94, 13, (216, 24, 46, 250), (255, 226, 230, 255))]},
        {"ox": 9, "crouch": 1, "lean": 9, "fl_x": 13, "bl_x": -10, "fa_ang": -70, "fa_len": 13, "ba_ang": 160, "ba_len": 12, "sword_ang": -86, "cape_billow": -20, "cape_lift": 9, "crimson_blade": True,
         "smears": [(48, 33, 28, 21, 44, -100, 7, (196, 18, 38, 165), (255, 222, 226, 210))]},
        {"ox": 2, "oy": -3, "crouch": 1, "lean": -4, "fl_x": 8, "bl_x": -9, "fa_ang": -110, "fa_len": 13, "ba_ang": 66, "ba_len": 11, "sword_ang": -134, "cape_billow": -12, "cape_lift": 12, "crimson_blade": True, "two_hand": True},
        {"ox": 4, "oy": -6, "crouch": 0, "lean": 0, "fl_x": 8, "bl_x": -9, "fa_ang": -96, "fa_len": 13, "ba_ang": 76, "ba_len": 11, "sword_ang": -116, "cape_billow": -18, "cape_lift": 15, "crimson_blade": True, "two_hand": True},
        {"ox": 11, "crouch": 13, "lean": 12, "fl_x": 15, "bl_x": -13, "fk_bend": 3, "fa_ang": 46, "fa_len": 14, "ba_ang": 172, "ba_len": 12, "sword_ang": 56, "cape_billow": -28, "cape_lift": 12, "crimson_blade": True, "two_hand": True,
         "smears": [(47, 37, 37, 32, -148, 74, 16, (220, 24, 46, 252), (255, 218, 224, 255))],
         "sparks": [(52, 61, 73, 10, 12, 130, 52, (255, 248, 238, 255), (236, 98, 76, 245))],
         "debris": [(52, 59, 74, 10, 17, 14, (214, 204, 222, 245), (156, 146, 174, 230))]},
        {"ox": 6, "crouch": 9, "lean": 8, "fl_x": 11, "bl_x": -10, "fa_ang": 108, "fa_len": 12, "ba_ang": 110, "ba_len": 11, "sword_ang": 132, "cape_billow": -20, "cape_lift": 8, "crimson_blade": True},
    ]
    save_sheet("brama_p3_desperation", [add_ground_shadow(render_brama_frame(p, True), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in p3_desp])

    # 21h. brama_unarmed_rise (8 frames): Severely injured unmasked Brama rising from floor WITHOUT sword
    save_sheet("brama_unarmed_rise", [render_brama_unarmed_rise_frame(i) for i in range(8)])

    # 21i. brama_injured_walk (6 frames): Wounded unarmed Brama limping forward clutching ribs
    save_sheet("brama_injured_walk", [render_brama_injured_walk_frame(i) for i in range(6)])

    # 21i2. brama_arrest_struggle (8 frames): Unmasked Brama kneeling, rising furious,
    # shoving a guard aside, then wrenched back and locked by iron shackles (Ending C arrest).
    save_sheet("brama_arrest_struggle", [render_brama_arrest_struggle_frame(i) for i in range(8)])

    # 21i3. brama_arrest_escort (6 frames): Brama walked out of the hall with wrists
    # cuffed behind his back, iron chain dragging on the marble (Ending C relief).
    save_sheet("brama_arrest_escort", [render_brama_arrest_escort_frame(i) for i in range(6)])

    # 21j. brama_surni_hug (12 frames, 96x64): Injured unarmed Brama dropping to knees & embracing weeping Surni
    save_sheet("brama_surni_hug", [render_brama_surni_hug_frame(i) for i in range(12)])

    # 21k. Ending D bridal-armor duel sheets (80x64): open-faced Brama in the Agung bridal armor.
    # Babak 1-3 wear the gold Jamang crown; Babak 4-5 are bare-headed & furious after the crown splits.
    wedding_idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = 1 if math.sin(phase) > 0.25 else 0
        wave = round(math.sin(phase) * 2.0)
        wedding_idle.append(add_ground_shadow(render_brama_frame({
            "wedding": True, "crown": True,
            "crouch": 1 + b, "lean": 1,
            "fl_x": 7, "bl_x": -7,
            "fa_ang": 35 + math.sin(phase) * 2.5, "fa_len": 11,
            "sword_ang": -35 + math.sin(phase) * 2.5,
            "cape_billow": -9 + round(math.sin(phase - 0.5) * 2.2),
            "cape_lift": 1 + b,
            "cape_wave": wave,
        }), 22, 48, 61))
    save_sheet("brama_wedding_idle", wedding_idle)

    wedding_cleave = [
        {"wedding": True, "crown": True, "ox": -3, "crouch": 2, "lean": -4, "fl_x": 6, "bl_x": -8, "fa_ang": -115, "fa_len": 12, "ba_ang": 76, "ba_len": 11, "sword_ang": -135, "cape_billow": -7, "cape_lift": 2},
        {"wedding": True, "crown": True, "ox": -5, "crouch": 3, "lean": -6, "fl_x": 6, "bl_x": -9, "fa_ang": -128, "fa_len": 12, "ba_ang": 62, "ba_len": 11, "sword_ang": -148, "cape_billow": -5, "cape_lift": 4},
        {"wedding": True, "crown": True, "ox": -5, "oy": -2, "crouch": 2, "lean": -6, "fl_x": 6, "bl_x": -10, "fa_ang": -118, "fa_len": 12, "ba_ang": 72, "ba_len": 11, "sword_ang": -138, "cape_billow": -4, "cape_lift": 6},
        {"wedding": True, "crown": True, "ox": 7, "crouch": 6, "lean": 9, "fl_x": 13, "bl_x": -10, "fa_ang": 14, "fa_len": 13, "ba_ang": 162, "ba_len": 12, "sword_ang": 18, "cape_billow": -18, "cape_lift": 8,
         "smears": [
             (42, 35, 29, 22, -125, 55, 13, (176, 22, 46, 235), (255, 188, 192, 248)),
             (43, 36, 25, 18, -110, 48, 6, (238, 198, 112, 190), (255, 255, 255, 240)),
         ]},
        {"wedding": True, "crown": True, "ox": 9, "crouch": 5, "lean": 8, "fl_x": 13, "bl_x": -10, "fa_ang": 34, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 42, "cape_billow": -19, "cape_lift": 7,
         "smears": [(44, 37, 27, 19, -52, 66, 7, (176, 22, 46, 145), (255, 198, 200, 195))]},
        {"wedding": True, "crown": True, "ox": 8, "crouch": 5, "lean": 6, "fl_x": 11, "bl_x": -9, "fa_ang": 44, "fa_len": 12, "ba_ang": 152, "ba_len": 12, "sword_ang": 48, "cape_billow": -16, "cape_lift": 5},
        {"wedding": True, "crown": True, "ox": 5, "crouch": 3, "lean": 4, "fl_x": 9, "bl_x": -8, "fa_ang": 42, "fa_len": 12, "ba_ang": 138, "ba_len": 12, "sword_ang": 18, "cape_billow": -13, "cape_lift": 3},
        {"wedding": True, "crown": True, "ox": 2, "crouch": 2, "lean": 2, "fl_x": 7, "bl_x": -7, "fa_ang": 36, "fa_len": 11, "ba_ang": 128, "ba_len": 12, "sword_ang": -22, "cape_billow": -10, "cape_lift": 1},
    ]
    save_sheet("brama_wedding_cleave", [add_ground_shadow(render_brama_frame(p), 22 + p.get("ox", 0), 48 + p.get("ox", 0), 61) for p in wedding_cleave])

    wedding_clash = [
        {"wedding": True, "crown": True, "ox": -2, "crouch": 4, "lean": -3, "fl_x": 7, "bl_x": -9, "fa_ang": 120, "fa_len": 12, "ba_ang": 66, "ba_len": 11, "sword_ang": 138, "cape_billow": -8, "cape_lift": 3},
        {"wedding": True, "crown": True, "ox": 1, "crouch": 5, "lean": 4, "fl_x": 9, "bl_x": -10, "fa_ang": 78, "fa_len": 12, "ba_ang": 92, "ba_len": 11, "sword_ang": 82, "cape_billow": -11, "cape_lift": 5},
        {"wedding": True, "crown": True, "ox": 3, "crouch": 6, "lean": 7, "fl_x": 11, "bl_x": -10, "fa_ang": 46, "fa_len": 13, "ba_ang": 120, "ba_len": 11, "sword_ang": 40, "cape_billow": -14, "cape_lift": 7,
         "sparks": [(52, 33, 8, 6, 8, 150, 14, (255, 250, 220, 255), (255, 196, 90, 235))]},
        {"wedding": True, "crown": True, "ox": 4, "crouch": 7, "lean": 8, "fl_x": 11, "bl_x": -11, "fa_ang": 38, "fa_len": 13, "ba_ang": 128, "ba_len": 11, "sword_ang": 32, "cape_billow": -15, "cape_lift": 7,
         "smears": [(51, 33, 8, 12, -60, 40, 3, (255, 244, 190, 170), (255, 255, 255, 210))],
         "sparks": [(52, 34, 9, 6, 9, 155, 18, (255, 252, 224, 255), (255, 198, 82, 235))]},
        {"wedding": True, "crown": True, "ox": 4, "crouch": 6, "lean": 7, "fl_x": 11, "bl_x": -10, "fa_ang": 42, "fa_len": 13, "ba_ang": 124, "ba_len": 11, "sword_ang": 36, "cape_billow": -14, "cape_lift": 6,
         "sparks": [(52, 34, 10, 5, 8, 150, 14, (255, 250, 212, 255), (255, 196, 80, 230))]},
        {"wedding": True, "crown": True, "ox": 5, "crouch": 5, "lean": 7, "fl_x": 11, "bl_x": -9, "fa_ang": 40, "fa_len": 12, "ba_ang": 140, "ba_len": 12, "sword_ang": 30, "cape_billow": -13, "cape_lift": 4},
        {"wedding": True, "crown": True, "ox": 3, "crouch": 3, "lean": 4, "fl_x": 9, "bl_x": -8, "fa_ang": 42, "fa_len": 12, "ba_ang": 132, "ba_len": 12, "sword_ang": 12, "cape_billow": -11, "cape_lift": 3},
        {"wedding": True, "crown": True, "ox": 2, "crouch": 2, "lean": 2, "fl_x": 7, "bl_x": -7, "fa_ang": 36, "fa_len": 11, "ba_ang": 128, "ba_len": 12, "sword_ang": -22, "cape_billow": -10, "cape_lift": 1},
    ]
    save_sheet("brama_wedding_clash", [add_ground_shadow(render_brama_frame(p), 22 + p.get("ox", 0), 48 + p.get("ox", 0), 61) for p in wedding_clash])

    # 21k2. brama_wedding_arrogant (8 frames): pre-crown-split one-handed showman's parry,
    # a contemptuous backhand sabetan, then a chin-up taunt while barely breaking posture.
    wedding_arrogant = [
        # f0: proud upright stance, blade low
        {"wedding": True, "crown": True, "ox": 1, "crouch": 1, "lean": 2, "fl_x": 7, "bl_x": -7,
         "fa_ang": 40, "fa_len": 11, "ba_ang": 118, "ba_len": 11, "sword_ang": -32,
         "cape_billow": -9, "cape_lift": 1},
        # f1: lazy one-handed high parry
        {"wedding": True, "crown": True, "ox": 0, "crouch": 2, "lean": -2, "fl_x": 7, "bl_x": -8,
         "fa_ang": 110, "fa_len": 12, "ba_ang": 66, "ba_len": 11, "sword_ang": 132,
         "cape_billow": -8, "cape_lift": 3,
         "sparks": [(50, 30, 8, 6, 8, 150, 16, (255, 250, 214, 255), (255, 196, 80, 235))]},
        # f2: deflect shimmer
        {"wedding": True, "crown": True, "ox": 1, "crouch": 3, "lean": 2, "fl_x": 8, "bl_x": -9,
         "fa_ang": 88, "fa_len": 12, "ba_ang": 84, "ba_len": 11, "sword_ang": 104,
         "cape_billow": -10, "cape_lift": 4,
         "sparks": [(51, 29, 9, 6, 8, 150, 14, (255, 252, 224, 255), (255, 200, 90, 235))]},
        # f3: elegant contemptuous backhand slash
        {"wedding": True, "crown": True, "ox": 6, "crouch": 5, "lean": 8, "fl_x": 11, "bl_x": -10,
         "fa_ang": 14, "fa_len": 13, "ba_ang": 158, "ba_len": 11, "sword_ang": 22,
         "cape_billow": -16, "cape_lift": 6,
         "smears": [(46, 37, 30, 20, -60, 66, 10, (176, 22, 46, 220), (255, 210, 214, 248))]},
        # f4: follow through
        {"wedding": True, "crown": True, "ox": 8, "crouch": 4, "lean": 8, "fl_x": 12, "bl_x": -9,
         "fa_ang": 40, "fa_len": 12, "ba_ang": 164, "ba_len": 11, "sword_ang": 46,
         "cape_billow": -18, "cape_lift": 6,
         "smears": [(47, 39, 26, 14, -40, 72, 6, (176, 22, 46, 140), (255, 214, 216, 195))]},
        # f5: recover proud
        {"wedding": True, "crown": True, "ox": 5, "crouch": 3, "lean": 4, "fl_x": 9, "bl_x": -8,
         "fa_ang": 44, "fa_len": 11, "ba_ang": 144, "ba_len": 11, "sword_ang": 20,
         "cape_billow": -14, "cape_lift": 4},
        # f6: chin-up taunt
        {"wedding": True, "crown": True, "ox": 3, "crouch": 2, "lean": 2, "fl_x": 8, "bl_x": -8,
         "fa_ang": 48, "fa_len": 11, "ba_ang": 132, "ba_len": 11, "sword_ang": -8,
         "cape_billow": -12, "cape_lift": 2, "head_oy": -1},
        # f7: settle
        {"wedding": True, "crown": True, "ox": 2, "crouch": 1, "lean": 1, "fl_x": 7, "bl_x": -7,
         "fa_ang": 38, "fa_len": 11, "ba_ang": 124, "ba_len": 11, "sword_ang": -30,
         "cape_billow": -10, "cape_lift": 1},
    ]
    save_sheet("brama_wedding_arrogant", [add_ground_shadow(render_brama_frame(p), 22 + p.get("ox", 0), 48 + p.get("ox", 0), 61) for p in wedding_arrogant])

    # 21k3. brama_wedding_crown_clash (8 frames): straining beam/blade lock with Asep,
    # golden sparks pouring off the seam while the Jamang crown hairline starts to fracture.
    wedding_crown_clash = [
        {"wedding": True, "crown": True, "ox": -2, "crouch": 4, "lean": -3, "fl_x": 7, "bl_x": -9,
         "fa_ang": 120, "fa_len": 12, "ba_ang": 66, "ba_len": 11, "sword_ang": 138,
         "cape_billow": -8, "cape_lift": 3,
         "sparks": [(50, 30, 6, 6, 7, 150, 10, (255, 248, 208, 255), (255, 196, 80, 230))]},
        {"wedding": True, "crown": True, "ox": 1, "crouch": 5, "lean": 4, "fl_x": 9, "bl_x": -10,
         "fa_ang": 78, "fa_len": 12, "ba_ang": 92, "ba_len": 11, "sword_ang": 82,
         "cape_billow": -11, "cape_lift": 5},
        {"wedding": True, "crown": True, "ox": 3, "crouch": 6, "lean": 7, "fl_x": 11, "bl_x": -10,
         "fa_ang": 46, "fa_len": 13, "ba_ang": 120, "ba_len": 11, "sword_ang": 40,
         "cape_billow": -14, "cape_lift": 7,
         "sparks": [(52, 33, 8, 6, 8, 150, 16, (255, 250, 220, 255), (255, 196, 90, 235))]},
        {"wedding": True, "crown": True, "ox": 4, "crouch": 7, "lean": 8, "fl_x": 11, "bl_x": -11,
         "fa_ang": 38, "fa_len": 13, "ba_ang": 128, "ba_len": 11, "sword_ang": 32,
         "cape_billow": -15, "cape_lift": 7,
         "smears": [(51, 33, 8, 12, -60, 40, 3, (255, 244, 190, 170), (255, 255, 255, 210))],
         "sparks": [(52, 34, 9, 6, 9, 155, 20, (255, 252, 224, 255), (255, 198, 82, 235))]},
        # f4: crown hairline crack flickers gold at the brow
        {"wedding": True, "crown": True, "ox": 4, "crouch": 6, "lean": 7, "fl_x": 11, "bl_x": -10,
         "fa_ang": 42, "fa_len": 13, "ba_ang": 124, "ba_len": 11, "sword_ang": 36,
         "cape_billow": -14, "cape_lift": 6,
         "sparks": [(52, 34, 10, 5, 8, 150, 16, (255, 250, 212, 255), (255, 196, 80, 230)),
                    (46, 22, 4, 4, 6, 150, 10, (255, 236, 160, 255), (255, 210, 100, 220))]},
        {"wedding": True, "crown": True, "ox": 5, "crouch": 5, "lean": 7, "fl_x": 11, "bl_x": -9,
         "fa_ang": 40, "fa_len": 12, "ba_ang": 140, "ba_len": 12, "sword_ang": 30,
         "cape_billow": -13, "cape_lift": 4,
         "sparks": [(52, 30, 7, 6, 8, 150, 12, (255, 250, 214, 255), (255, 198, 82, 230))]},
        {"wedding": True, "crown": True, "ox": 3, "crouch": 3, "lean": 4, "fl_x": 9, "bl_x": -8,
         "fa_ang": 42, "fa_len": 12, "ba_ang": 132, "ba_len": 12, "sword_ang": 12,
         "cape_billow": -11, "cape_lift": 3},
        {"wedding": True, "crown": True, "ox": 2, "crouch": 2, "lean": 2, "fl_x": 7, "bl_x": -7,
         "fa_ang": 36, "fa_len": 11, "ba_ang": 128, "ba_len": 12, "sword_ang": -22,
         "cape_billow": -10, "cape_lift": 1},
    ]
    save_sheet("brama_wedding_crown_clash", [add_ground_shadow(render_brama_frame(p), 22 + p.get("ox", 0), 48 + p.get("ox", 0), 61) for p in wedding_crown_clash])

    # Babak 4-5: crown cleaved off — bare head, loosened hair, crimson fury eye
    wedding_unmasked_idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = round(math.sin(phase) * 0.9 + 0.9)
        wave = round(math.sin(phase) * 2.2)
        wedding_unmasked_idle.append(add_ground_shadow(render_brama_frame({
            "wedding": True, "crown": False, "disheveled": True, "crimson_eye": True,
            "crouch": 3 + b, "lean": 4,
            "fl_x": 8, "bl_x": -8,
            "fa_ang": 48 + math.sin(phase) * 3, "fa_len": 12,
            "sword_ang": 25 - math.sin(phase) * 4,
            "cape_billow": -14 + round(math.sin(phase - 0.6) * 2.5),
            "cape_lift": 3 + b,
            "cape_wave": wave,
            "crimson_blade": True,
        }), 22, 49, 61))
    save_sheet("brama_wedding_unmasked_idle", wedding_unmasked_idle)

    wedding_frenzy = [
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": -3, "crouch": 5, "lean": -3, "fl_x": 8, "bl_x": -9, "fa_ang": 148, "fa_len": 12, "ba_ang": 66, "ba_len": 11, "sword_ang": 165, "cape_billow": -8, "cape_lift": 4, "crimson_blade": True},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 9, "crouch": 5, "lean": 10, "fl_x": 14, "bl_x": -10, "fa_ang": 6, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 4, "cape_billow": -20, "cape_lift": 8, "crimson_blade": True,
         "smears": [(46, 37, 33, 17, -95, 58, 14, (218, 24, 46, 245), (255, 224, 226, 255))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 10, "crouch": 5, "lean": 8, "fl_x": 13, "bl_x": -10, "fa_ang": 22, "fa_len": 13, "ba_ang": 164, "ba_len": 12, "sword_ang": 24, "cape_billow": -18, "cape_lift": 7, "crimson_blade": True,
         "smears": [(48, 38, 29, 13, -35, 65, 6, (218, 24, 46, 140), (255, 224, 226, 185))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 10, "crouch": 2, "lean": 9, "fl_x": 13, "bl_x": -9, "fa_ang": -52, "fa_len": 13, "ba_ang": 162, "ba_len": 12, "sword_ang": -68, "cape_billow": -20, "cape_lift": 10, "crimson_blade": True,
         "smears": [(46, 34, 32, 25, 78, -96, 14, (195, 20, 40, 245), (255, 224, 226, 255))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 9, "crouch": 1, "lean": 7, "fl_x": 12, "bl_x": -9, "fa_ang": -68, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": -84, "cape_billow": -18, "cape_lift": 8, "crimson_blade": True,
         "smears": [(47, 33, 28, 21, 15, -100, 6, (195, 20, 40, 140), (255, 224, 226, 185))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 3, "crouch": 3, "lean": -2, "fl_x": 9, "bl_x": -9, "fa_ang": -115, "fa_len": 12, "ba_ang": 74, "ba_len": 11, "sword_ang": -135, "cape_billow": -10, "cape_lift": 7, "crimson_blade": True},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 11, "crouch": 7, "lean": 11, "fl_x": 15, "bl_x": -11, "fa_ang": 34, "fa_len": 13, "ba_ang": 168, "ba_len": 12, "sword_ang": 45, "cape_billow": -22, "cape_lift": 10, "crimson_blade": True,
         "smears": [(45, 36, 32, 25, -128, 62, 14, (176, 14, 32, 245), (255, 208, 214, 255))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 8, "crouch": 6, "lean": 7, "fl_x": 11, "bl_x": -9, "fa_ang": 44, "fa_len": 12, "ba_ang": 150, "ba_len": 12, "sword_ang": 42, "cape_billow": -17, "cape_lift": 6, "crimson_blade": True},
    ]
    save_sheet("brama_wedding_frenzy", [add_ground_shadow(render_brama_frame(p), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in wedding_frenzy])

    # 21k4. brama_wedding_rabid (8 frames): post-crown-split blind rampage — a relentless
    # crimson-blade combination that keeps wrenching across both sides with no guard at all.
    wedding_rabid = [
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": -4, "crouch": 5, "lean": -4, "fl_x": 8, "bl_x": -9, "fa_ang": 150, "fa_len": 12, "ba_ang": 66, "ba_len": 11, "sword_ang": 168, "cape_billow": -8, "cape_lift": 4, "crimson_blade": True},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 9, "crouch": 5, "lean": 11, "fl_x": 14, "bl_x": -10, "fa_ang": 4, "fa_len": 13, "ba_ang": 166, "ba_len": 12, "sword_ang": 2, "cape_billow": -21, "cape_lift": 9, "crimson_blade": True,
         "smears": [(46, 37, 34, 17, -95, 58, 14, (218, 24, 46, 245), (255, 224, 226, 255))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 10, "crouch": 4, "lean": 9, "fl_x": 13, "bl_x": -10, "fa_ang": -50, "fa_len": 13, "ba_ang": 164, "ba_len": 12, "sword_ang": -66, "cape_billow": -20, "cape_lift": 10, "crimson_blade": True,
         "smears": [(46, 34, 32, 25, 78, -96, 14, (195, 20, 40, 245), (255, 224, 226, 255))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 11, "crouch": 6, "lean": 12, "fl_x": 15, "bl_x": -11, "fa_ang": 30, "fa_len": 14, "ba_ang": 168, "ba_len": 12, "sword_ang": 40, "cape_billow": -23, "cape_lift": 11, "crimson_blade": True,
         "smears": [(46, 38, 35, 18, -120, 66, 14, (176, 14, 32, 245), (255, 208, 214, 255))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 9, "crouch": 2, "lean": 8, "fl_x": 13, "bl_x": -9, "fa_ang": -72, "fa_len": 13, "ba_ang": 162, "ba_len": 12, "sword_ang": -88, "cape_billow": -19, "cape_lift": 9, "crimson_blade": True,
         "smears": [(47, 33, 28, 21, 15, -100, 6, (195, 20, 40, 140), (255, 224, 226, 185))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 4, "crouch": 6, "lean": -1, "fl_x": 10, "bl_x": -9, "fa_ang": 156, "fa_len": 12, "ba_ang": 72, "ba_len": 11, "sword_ang": 172, "cape_billow": -11, "cape_lift": 7, "crimson_blade": True},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 11, "crouch": 8, "lean": 12, "fl_x": 15, "bl_x": -12, "fk_bend": 4, "bk_bend": 3, "fa_ang": 36, "fa_len": 14, "ba_ang": 170, "ba_len": 12, "sword_ang": 46, "cape_billow": -24, "cape_lift": 11, "crimson_blade": True,
         "smears": [(45, 38, 34, 24, -128, 62, 14, (176, 14, 32, 245), (255, 208, 214, 255))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 7, "crouch": 5, "lean": 6, "fl_x": 11, "bl_x": -9, "fa_ang": 44, "fa_len": 12, "ba_ang": 150, "ba_len": 12, "sword_ang": 42, "cape_billow": -17, "cape_lift": 6, "crimson_blade": True},
    ]
    save_sheet("brama_wedding_rabid", [add_ground_shadow(render_brama_frame(p), 22 + p.get("ox", 0), 49 + p.get("ox", 0), 61) for p in wedding_rabid])

    wedding_kneel = []
    for i in range(6):
        p = i / 5.0
        drop = round(p * 14)
        wedding_kneel.append(add_ground_shadow(render_brama_frame({
            "wedding": True, "crown": False, "disheveled": True, "crimson_eye": False,
            "sword_visible": False,
            "crouch": 2 + drop,
            "lean": -3 - round(p * 4),
            "fl_x": 8 + round(p * 2), "bl_x": -8 - round(p * 2),
            "fl_y": round(p * 2), "bl_y": round(p * 3),
            "fk_bend": 3, "bk_bend": 3,
            "fa_ang": 74 + round(p * 20), "fa_len": 10,
            "ba_ang": 150, "ba_len": 10,
            "head_ox": -2, "head_oy": round(p * 2),
            "cape_billow": -6, "cape_lift": 2,
        }), 22, 48, 61))
    save_sheet("brama_wedding_kneel_stagger", wedding_kneel)

    # 21k5. brama_wedding_kneel_turn (4 frames): cinematic kneel-twist as Asep runs past —
    # f0 settle kneel (matches kneel_stagger f5) -> f1 coil/twist (deeper crouch, cape drawn in)
    # -> f2 cape-whip snap (billow, head snaps across, thin smear marks the flip point) ->
    # f3 settle kneel facing the new way, ready to ambush.
    wedding_kneel_turn = [
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": False,
         "sword_visible": False,
         "crouch": 16, "lean": -7,
         "fl_x": 10, "bl_x": -10, "fl_y": 2, "bl_y": 3,
         "fk_bend": 3, "bk_bend": 3,
         "fa_ang": 94, "fa_len": 10, "ba_ang": 150, "ba_len": 10,
         "head_ox": -2, "head_oy": 2,
         "cape_billow": -6, "cape_lift": 2},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": False,
         "sword_visible": False,
         "crouch": 18, "lean": -10,
         "fl_x": 9, "bl_x": -11, "fl_y": 2, "bl_y": 4,
         "fk_bend": 4, "bk_bend": 4,
         "fa_ang": 108, "fa_len": 9, "ba_ang": 138, "ba_len": 9,
         "head_ox": -5, "head_oy": 4,
         "cape_billow": -12, "cape_lift": 4, "cape_wave": -3},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": False,
         "sword_visible": False,
         "crouch": 17, "lean": -2,
         "fl_x": 11, "bl_x": -9, "fl_y": 2, "bl_y": 3,
         "fk_bend": 3, "bk_bend": 3,
         "fa_ang": 88, "fa_len": 10, "ba_ang": 156, "ba_len": 10,
         "head_ox": 4, "head_oy": 2,
         "cape_billow": -20, "cape_lift": 7, "cape_wave": 4,
         "smears": [(40, 26, 20, 14, -78, 64, 4, (240, 224, 172, 150), (255, 248, 214, 190))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": False,
         "sword_visible": False,
         "crouch": 16, "lean": -6,
         "fl_x": 10, "bl_x": -10, "fl_y": 2, "bl_y": 3,
         "fk_bend": 3, "bk_bend": 3,
         "fa_ang": 92, "fa_len": 10, "ba_ang": 150, "ba_len": 10,
         "head_ox": -1, "head_oy": 2,
         "cape_billow": -7, "cape_lift": 2},
    ]
    save_sheet("brama_wedding_kneel_turn", [add_ground_shadow(render_brama_frame(p), 22, 48, 61) for p in wedding_kneel_turn])

    # 21l. brama_wedding_ambush (8 frames): bare-headed bridal Brama snatches the fallen gold
    # greatsword and drives it into Asep's back, then wrenches it free.
    wedding_ambush = [
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": -4, "crouch": 13, "lean": -4, "fl_x": 6, "bl_x": -8, "fk_bend": 3, "bk_bend": 3, "fa_ang": 118, "fa_len": 11, "ba_ang": 74, "ba_len": 10, "sword_ang": 162, "cape_billow": -5, "cape_lift": 2},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": -2, "crouch": 8, "lean": -1, "fl_x": 7, "bl_x": -9, "fa_ang": 92, "fa_len": 11, "ba_ang": 96, "ba_len": 10, "sword_ang": 122, "cape_billow": -8, "cape_lift": 3},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 0, "crouch": 6, "lean": 3, "fl_x": 8, "bl_x": -10, "fa_ang": 154, "fa_len": 10, "ba_ang": 64, "ba_len": 10, "sword_ang": 10, "cape_billow": -11, "cape_lift": 4,
         "speed_lines": [(4, 34, 14, (210, 60, 70, 170))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 9, "crouch": 6, "lean": 11, "fl_x": 14, "bl_x": -11, "fa_ang": 0, "fa_len": 13, "ba_ang": 168, "ba_len": 11, "sword_ang": 0, "cape_billow": -20, "cape_lift": 7,
         "smears": [(50, 35, 28, 8, -22, 22, 12, (210, 34, 52, 235), (255, 236, 232, 250))]},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 11, "crouch": 6, "lean": 12, "fl_x": 15, "bl_x": -11, "fa_ang": 2, "fa_len": 14, "ba_ang": 170, "ba_len": 11, "sword_ang": 2, "cape_billow": -22, "cape_lift": 8,
         "blood_blade": True},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 10, "crouch": 7, "lean": 9, "fl_x": 13, "bl_x": -10, "fa_ang": 16, "fa_len": 13, "ba_ang": 160, "ba_len": 11, "sword_ang": 10, "cape_billow": -19, "cape_lift": 7, "blood_blade": True},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 6, "crouch": 5, "lean": 4, "fl_x": 10, "bl_x": -9, "fa_ang": 58, "fa_len": 12, "ba_ang": 144, "ba_len": 11, "sword_ang": 58, "cape_billow": -15, "cape_lift": 4, "blood_blade": True},
        {"wedding": True, "crown": False, "disheveled": True, "crimson_eye": True, "ox": 3, "crouch": 3, "lean": 2, "fl_x": 8, "bl_x": -8, "fa_ang": 78, "fa_len": 12, "ba_ang": 132, "ba_len": 11, "sword_ang": 92, "cape_billow": -12, "cape_lift": 3, "blood_blade": True},
    ]
    save_sheet("brama_wedding_ambush", [add_ground_shadow(render_brama_frame(p), 22 + p.get("ox", 0), 48 + p.get("ox", 0), 61) for p in wedding_ambush])

    # 21m. brama_wedding_stomp (6 frames): arrogant victory breathing, one boot grinding down on
    # Asep's back while the bloodied gold greatsword hangs in his grip.
    wedding_stomp = []
    for i in range(6):
        phase = (i / 6.0) * math.pi * 2
        breath = 1 if math.sin(phase) > 0.1 else 0
        wedding_stomp.append(add_ground_shadow(render_brama_frame({
            "wedding": True, "crown": False, "disheveled": True, "crimson_eye": True,
            "sword_visible": True,
            "blood_blade": True,
            "crouch": 3 + breath,
            "lean": 3,
            "fl_x": 15, "bl_x": -7,
            "fl_y": 0, "bl_y": 0,
            "fk_bend": 3, "bk_bend": 1,
            "fa_ang": 92 + round(math.sin(phase) * 3), "fa_len": 12,
            "ba_ang": 118 - round(math.sin(phase) * 3), "ba_len": 11,
            "sword_ang": 104 + round(math.sin(phase) * 4),
            "head_ox": 1, "head_oy": breath,
            "cape_billow": -15 + round(math.sin(phase - 0.5) * 2),
            "cape_lift": 4 + breath,
            "cape_wave": round(math.sin(phase) * 2),
        }), 22, 50, 61))
    save_sheet("brama_wedding_stomp", wedding_stomp)


def render_brama_p3_pickup_frame(frame_idx: int) -> Image.Image:
    """
    Renders 8-frame sneaky revival & sword pickup for Brama (80x64):
    f0 flat supine -> f1-f2 pushing up onto elbow/knee -> f3 reaching down to fallen sword ->
    f4-f5 gripping greatsword off marble floor -> f6-f7 rising into hunched Phase 3 menace.
    """
    if frame_idx == 0:
        return render_brama_down_frame(4)

    W, H = 80, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = BRAMA_PAL

    if frame_idx == 1:
        # Pushing torso halfway off marble on elbow, eyes snapping open crimson
        hip = (40, 56)
        sh = (28, 47)
        head = (24, 40)
        d.polygon([(12, 59), (44, 58), (43, 62), (10, 62)], fill=P["cape"])
        d.rectangle([42, 56, 62, 62], fill=P["armor_dark_hi"])
        d.rectangle([61, 55, 66, 62], fill=P["armor_dark"])
        draw_poly_limb(d, sh, hip, 11.5, P["armor_red"])
        d.rectangle([38, 53, 42, 60], fill=P["gold"])
        d.rectangle([sh[0] - 4, sh[1] - 3, sh[0] + 4, sh[1] + 2], fill=P["gold"])
        # Braced arm pushing against marble
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), (33, 59), 4.0, P["armor_red_hi"])
        d.rectangle([31, 58, 35, 61], fill=P["gold"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 6, hx + 3, hy - 2], fill=P["hair"])
        d.rectangle([hx + 1, hy - 2, hx + 4, hy - 1], fill=P["eye_p2"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 12, 65, 61)

    if frame_idx == 2:
        # Rising onto one knee, glaring forward toward his fallen sword on the right
        hip = (37, 50)
        sh = (33, 35)
        head = (33, 27)
        d.polygon([(sh[0] - 6, sh[1]), (hip[0], hip[1] + 2), (16, 60), (11, 52)], fill=P["cape"])
        d.line([(sh[0] - 4, sh[1] + 2), (14, 55)], fill=P["cape_inner"], width=2)
        d.rectangle([23, 57, 39, 62], fill=P["armor_dark"])
        d.rectangle([20, 56, 24, 62], fill=P["armor_dark_hi"])
        draw_poly_limb(d, hip, (46, 52), 4.6, P["armor_dark_hi"])
        draw_poly_limb(d, (46, 52), (46, 61), 4.4, P["armor_dark"])
        d.rectangle([43, 58, 50, 62], fill=P["armor_dark_hi"])
        draw_poly_limb(d, sh, hip, 12.0, P["armor_red"])
        d.rectangle([hip[0] - 5, hip[1] - 2, hip[0] + 6, hip[1] + 1], fill=P["gold"])
        d.rectangle([sh[0] - 6, sh[1] - 2, sh[0] + 6, sh[1] + 3], fill=P["gold_hi"])
        draw_poly_limb(d, (sh[0] + 3, sh[1] + 2), (45, 45), 4.2, P["armor_red_hi"])
        d.rectangle([44, 44, 48, 48], fill=P["gold"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 8, hx + 4, hy - 4], fill=P["hair"])
        d.rectangle([hx + 1, hy - 2, hx + 4, hy - 1], fill=P["eye_p2"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 14, 52, 61)

    if frame_idx == 3:
        # Crouching low and reaching gauntleted hand down to the fallen greatsword on floor
        img = render_brama_frame({
            "ox": 2, "crouch": 8, "lean": 7,
            "fl_x": 10, "bl_x": -8,
            "fa_ang": 68, "fa_len": 14,
            "sword_ang": 10, "sword_len": 0,
            "cape_billow": -12, "cape_lift": 3,
            "crimson_blade": False,
        }, phase2=True)
        sd = ImageDraw.Draw(img)
        # Fallen sword lying right under his reaching hand
        draw_sword(sd, (54, 59), 4, 24, 3.6, P["blade"], P["blade_hi"], P["gold"], guard_w=4.0)
        return add_ground_shadow(img, 20, 56, 61)

    if frame_idx in (4, 5):
        # Gripping hilt & hoisting heavy blade off the marble floor!
        crouch = 7 if frame_idx == 4 else 5
        fa_ang = 56 if frame_idx == 4 else 48
        sw_ang = 18 if frame_idx == 4 else 32
        img = render_brama_frame({
            "ox": 2, "crouch": crouch, "lean": 6,
            "fl_x": 9, "bl_x": -8,
            "fa_ang": fa_ang, "fa_len": 13,
            "sword_ang": sw_ang, "sword_len": 27,
            "cape_billow": -14, "cape_lift": 4,
            "crimson_blade": frame_idx == 5,
        }, phase2=True)
        return add_ground_shadow(img, 22, 52, 61)

    # Frames 6..7: Standing into hunched menacing Phase 3 stance with glowing crimson blade
    crouch = 4 if frame_idx == 6 else 3
    img = render_brama_frame({
        "ox": 1, "crouch": crouch, "lean": 4,
        "fl_x": 8, "bl_x": -8,
        "fa_ang": 48, "fa_len": 12,
        "sword_ang": 25,
        "cape_billow": -15, "cape_lift": 4,
        "crimson_blade": True,
    }, phase2=True)
    return add_ground_shadow(img, 22, 49, 61)


def render_brama_p3_death_frame(frame_idx: int) -> Image.Image:
    """
    Renders 6-frame fatal mutual-kill death for Brama (80x64):
    f0-f1 impaled chest recoil -> f2 sword slipping loose -> f3 stagger backward ->
    f4-f5 collapsed flat lifeless on marble with dark aura extinguished.
    """
    P = BRAMA_PAL
    BLOOD = SURNI_PAL["blood"]
    BLOOD_DK = SURNI_PAL["blood_dark"]

    if frame_idx in (0, 1):
        img = render_brama_frame({
            "ox": -4 - frame_idx * 2,
            "crouch": 3 + frame_idx,
            "lean": -5 - frame_idx * 2,
            "fl_x": 6, "bl_x": -9,
            "fa_ang": 70 + frame_idx * 15, "fa_len": 11,
            "sword_ang": 95 + frame_idx * 20,
            "cape_billow": -4, "cape_lift": 6,
            "crimson_blade": False,
        }, phase2=True)
        d = ImageDraw.Draw(img)
        # Chest slash & crimson blood burst, eyes dimmed out
        cx = 36 - 4 - frame_idx * 2
        d.rectangle([cx - 2, 31, cx + 4, 37], fill=BLOOD)
        d.point((cx + 1, 34), fill=BLOOD_DK)
        return add_ground_shadow(img, 18, 48, 61)

    if frame_idx in (2, 3):
        # Reuses heavy stagger/fall silhouette with bloodied chest & empty hand (sword dropped)
        base = render_brama_down_frame(0 if frame_idx == 2 else 1)
        d = ImageDraw.Draw(base)
        bx, by = (28, 34) if frame_idx == 2 else (27, 42)
        d.rectangle([bx, by, bx + 5, by + 4], fill=BLOOD)
        return base

    # Frames 4..5: Flat lifeless supine on marble, eyes shut, bloodied breastplate
    base = render_brama_down_frame(3 if frame_idx == 4 else 4)
    d = ImageDraw.Draw(base)
    dy = -1 if frame_idx == 4 else 0
    d.rectangle([28, 55 + dy, 35, 59 + dy], fill=BLOOD)
    d.rectangle([29, 60, 35, 62], fill=BLOOD_DK)
    return base


def render_brama_enrage_frame(frame_idx: int) -> Image.Image:
    """Renders 6-frame helmet-break unmasking & furious Dark Knight roar (80x64)."""
    if frame_idx == 0:
        # Reeling back clutching newly exposed face/brow
        img = render_brama_frame({
            "ox": -5, "crouch": 3, "lean": -5, "fl_x": 6, "bl_x": -9,
            "fa_ang": 68, "fa_len": 10, "sword_ang": 95,
            "ba_ang": -72, "ba_len": 13,
            "cape_billow": -4, "cape_lift": 6, "crimson_blade": False,
        }, phase2=True)
        return add_ground_shadow(img, 20, 48, 61)

    if frame_idx == 1:
        # Dropping hand from face, furious glare
        img = render_brama_frame({
            "ox": -4, "crouch": 4, "lean": -2, "fl_x": 7, "bl_x": -9,
            "fa_ang": 55, "fa_len": 11, "sword_ang": 75,
            "ba_ang": 135, "ba_len": 11,
            "cape_billow": -10, "cape_lift": 5, "crimson_blade": True,
        }, phase2=True)
        return add_ground_shadow(img, 22, 48, 61)

    if frame_idx == 2:
        # Deep furious coil before roar
        img = render_brama_frame({
            "ox": -1, "crouch": 6, "lean": 4, "fl_x": 9, "bl_x": -9,
            "fa_ang": 65, "fa_len": 11, "sword_ang": 55,
            "ba_ang": 150, "ba_len": 11,
            "cape_billow": -14, "cape_lift": 7, "crimson_blade": True,
        }, phase2=True)
        return add_ground_shadow(img, 24, 50, 61)

    if frame_idx == 5:
        # Slamming into Phase 2 menacing idle stance (matches Phase 2 idle frame 0)
        img = render_brama_frame({
            "crouch": 4, "lean": 4,
            "fl_x": 8, "bl_x": -8,
            "fa_ang": 48, "fa_len": 12,
            "sword_ang": 25,
            "cape_billow": -15, "cape_lift": 4,
            "crimson_blade": True,
        }, phase2=True)
        return add_ground_shadow(img, 22, 49, 61)

    # Frames 3 & 4: FURIOUS ROAR PEAK — chest puffed, head back, cape whipping wildly, crimson aura!
    W, H = 80, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = BRAMA_PAL
    wide = 2 if frame_idx == 4 else 0

    cx = 36
    cy = 62
    hip_x, hip_y = cx, cy - 17
    sh_x, sh_y = cx - 1, hip_y - 17
    hx, hy = sh_x - 2, sh_y - 8

    # Wildly billowing cape flying outward on both sides
    cape_pts = [
        (sh_x - 8, sh_y + 1),
        (sh_x + 4, sh_y + 2),
        (cx - 2, cy - 6),
        (cx - 22 - wide, cy - 12 - wide),
        (sh_x - 18 - wide, sh_y - 3 - wide),
    ]
    d.polygon(cape_pts, fill=P["cape"])
    d.line([(sh_x - 6, sh_y + 3), (cx - 19 - wide, cy - 12 - wide)], fill=P["cape_inner"], width=2)

    # Planted wide armored legs
    draw_poly_limb(d, (hip_x - 2, hip_y), (cx - 8, cy - 9), 4.6, P["armor_dark"])
    draw_poly_limb(d, (cx - 8, cy - 9), (cx - 10, cy - 2), 4.4, P["armor_dark"])
    d.rectangle([cx - 13, cy - 4, cx - 6, cy], fill=P["armor_dark_hi"])
    draw_poly_limb(d, (hip_x + 2, hip_y), (cx + 9, cy - 9), 4.8, P["armor_dark_hi"])
    draw_poly_limb(d, (cx + 9, cy - 9), (cx + 11, cy - 2), 4.5, P["armor_dark"])
    d.rectangle([cx + 8, cy - 4, cx + 15, cy], fill=P["armor_dark_hi"])

    # Back arm thrown back
    ba_end = (sh_x - 14 - wide, sh_y + 8)
    draw_poly_limb(d, (sh_x - 5, sh_y + 3), ba_end, 4.2, P["armor_red_sh"])
    d.rectangle([ba_end[0] - 2, ba_end[1] - 2, ba_end[0] + 2, ba_end[1] + 2], fill=P["gold"])

    # Broad chest thrust upright
    d.polygon([
        (sh_x - 7, sh_y), (sh_x + 7, sh_y),
        (hip_x + 6, hip_y + 2), (hip_x - 6, hip_y + 2),
    ], fill=P["armor_red"])
    d.rectangle([sh_x - 2, sh_y + 3, sh_x + 4, hip_y - 1], fill=P["armor_dark"])
    d.rectangle([hip_x - 6, hip_y - 2, hip_x + 6, hip_y + 1], fill=P["gold"])
    d.rectangle([sh_x - 8, sh_y - 2, sh_x - 2, sh_y + 3], fill=P["gold"])
    d.rectangle([sh_x + 2, sh_y - 2, sh_x + 8, sh_y + 3], fill=P["gold_hi"])

    # Head tilted up roaring + fierce crimson eyes + Superman curl
    d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
    d.rectangle([hx - 6, hy - 8, hx + 4, hy - 4], fill=P["hair"])
    d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 3, hy - 7)], fill=P["hair_hi"], width=1)
    d.rectangle([hx + 3, hy - 5, hx + 5, hy - 3], fill=P["hair"])
    d.rectangle([hx + 1, hy - 2, hx + 4, hy - 1], fill=P["eye_p2"])
    d.point((hx + 3, hy - 2), fill=P["eye_p2_core"])
    # Open roaring mouth
    d.rectangle([hx + 2, hy + 1, hx + 4, hy + 3], fill=P["outline"])

    # Front arm + crimson blade flung wide forward/down
    hand = (sh_x + 13 + wide, sh_y + 9)
    draw_sword(d, hand, 32 + wide * 3, 27, 4.0, P["blade_p2"], P["blade_p2_core"], P["gold"], guard_w=4.2)
    draw_poly_limb(d, (sh_x + 4, sh_y + 3), hand, 4.4, P["armor_red_hi"])
    d.rectangle([hand[0] - 2, hand[1] - 2, hand[0] + 2, hand[1] + 2], fill=P["gold"])

    outlined = add_outline(body, P["outline"])

    # Crimson aura eruption streaks around shoulders & blade
    ad = ImageDraw.Draw(outlined)
    aura_col = (217, 38, 56, 225)
    aura_core = (255, 195, 202, 235)
    streaks = [
        ((sh_x - 12 - wide, sh_y - 4), (sh_x - 20 - wide * 2, sh_y - 16 - wide)),
        ((sh_x + 10 + wide, sh_y - 5), (sh_x + 18 + wide * 2, sh_y - 17 - wide)),
        ((sh_x - 3, hy - 9), (sh_x - 4, hy - 19 - wide)),
        ((cx - 18, cy - 16), (cx - 25 - wide, cy - 28 - wide)),
        ((cx + 15, cy - 18), (cx + 23 + wide, cy - 30 - wide)),
    ]
    for p0, p1 in streaks:
        # Width-2 aura lines get a 2px margin so their stroke never hits row/col 0.
        c0 = (min(max(p0[0], 2), W - 3), min(max(p0[1], 3), H - 3))
        c1 = (min(max(p1[0], 2), W - 3), min(max(p1[1], 3), H - 3))
        ad.line([c0, c1], fill=aura_col, width=2)
        ad.line([(c0[0], c0[1] - 1), (c1[0], c1[1] - 1)], fill=aura_core, width=1)

    return add_ground_shadow(outlined, 16, 54, 61)


def render_brama_down_frame(frame_idx: int) -> Image.Image:
    """Renders 5-frame knocked-back flat-on-floor collapse for unmasked Brama (80x64)."""
    W, H = 80, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = BRAMA_PAL

    if frame_idx == 0:
        # Staggered back after clash, empty gauntlets flung wide
        hip = (35, 45)
        sh = (27, 30)
        head = (24, 22)
        d.polygon([(sh[0] - 6, sh[1]), (sh[0], sh[1] + 4), (16, 56), (10, 52)], fill=P["cape"])
        d.line([(sh[0] - 4, sh[1] + 2), (13, 54)], fill=P["cape_inner"], width=2)
        draw_poly_limb(d, hip, (28, 53), 4.6, P["armor_dark"])
        draw_poly_limb(d, (28, 53), (27, 61), 4.4, P["armor_dark"])
        d.rectangle([24, 58, 31, 62], fill=P["armor_dark_hi"])
        draw_poly_limb(d, hip, (41, 51), 4.8, P["armor_dark_hi"])
        draw_poly_limb(d, (41, 51), (44, 60), 4.5, P["armor_dark"])
        d.rectangle([41, 57, 48, 61], fill=P["armor_dark_hi"])
        draw_poly_limb(d, sh, hip, 12.0, P["armor_red"])
        draw_poly_limb(d, (sh[0] + 1, sh[1] + 3), (hip[0] + 1, hip[1] - 2), 5.0, P["armor_dark"])
        d.rectangle([hip[0] - 5, hip[1] - 2, hip[0] + 6, hip[1] + 1], fill=P["gold"])
        d.rectangle([sh[0] - 7, sh[1] - 2, sh[0] + 6, sh[1] + 3], fill=P["gold"])
        draw_poly_limb(d, (sh[0] + 4, sh[1] + 2), (39, 25), 4.2, P["armor_red_hi"])
        d.rectangle([38, 23, 42, 27], fill=P["gold"])
        draw_poly_limb(d, (sh[0] - 4, sh[1] + 2), (16, 36), 4.0, P["armor_red_sh"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 8, hx + 4, hy - 4], fill=P["hair"])
        d.rectangle([hx + 2, hy - 5, hx + 4, hy - 3], fill=P["hair"])
        d.rectangle([hx + 1, hy - 2, hx + 3, hy - 1], fill=P["outline"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 12, 49, 61)

    if frame_idx == 1:
        # Heavy backward fall (~55 deg tilt), boots lifting, cape billowing behind
        hip = (37, 50)
        sh = (24, 38)
        head = (19, 31)
        d.polygon([(sh[0] - 4, sh[1] + 2), (hip[0], hip[1] + 2), (12, 59), (8, 49)], fill=P["cape"])
        d.line([(sh[0] - 2, sh[1] + 4), (10, 52)], fill=P["cape_inner"], width=2)
        draw_poly_limb(d, hip, (47, 51), 4.6, P["armor_dark"])
        draw_poly_limb(d, (47, 51), (53, 57), 4.4, P["armor_dark"])
        d.rectangle([52, 55, 57, 60], fill=P["armor_dark_hi"])
        draw_poly_limb(d, hip, (44, 55), 4.8, P["armor_dark_hi"])
        draw_poly_limb(d, (44, 55), (49, 60), 4.4, P["armor_dark"])
        d.rectangle([48, 58, 53, 62], fill=P["armor_dark_hi"])
        draw_poly_limb(d, sh, hip, 12.0, P["armor_red"])
        draw_poly_limb(d, (sh[0] + 1, sh[1] + 2), (hip[0] + 1, hip[1] - 1), 5.0, P["armor_dark"])
        draw_poly_limb(d, (33, 46), (37, 51), 8.0, P["gold"])
        d.rectangle([sh[0] - 4, sh[1] - 4, sh[0] + 4, sh[1] + 3], fill=P["gold"])
        draw_poly_limb(d, sh, (31, 29), 4.2, P["armor_red_hi"])
        d.rectangle([30, 27, 34, 31], fill=P["gold"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 6, hx + 2, hy - 2], fill=P["hair"])
        d.rectangle([hx + 1, hy - 2, hx + 3, hy - 1], fill=P["outline"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 12, 57, 61)

    if frame_idx == 2:
        # Heavy armor impact on marble floor, legs & cape rebounding
        hip = (42, 57)
        sh = (26, 53)
        head = (19, 50)
        d.polygon([(11, 58), (44, 57), (43, 62), (10, 61)], fill=P["cape"])
        d.line([(12, 59), (38, 60)], fill=P["cape_inner"], width=1)
        draw_poly_limb(d, hip, (52, 52), 4.8, P["armor_dark_hi"])
        draw_poly_limb(d, (52, 52), (59, 58), 4.5, P["armor_dark"])
        d.rectangle([58, 56, 63, 60], fill=P["armor_dark_hi"])
        draw_poly_limb(d, hip, (50, 56), 4.5, P["armor_dark"])
        draw_poly_limb(d, (50, 56), (56, 60), 4.3, P["armor_dark"])
        draw_poly_limb(d, sh, hip, 11.0, P["armor_red"])
        draw_poly_limb(d, (27, 52), (40, 55), 4.5, P["armor_dark"])
        d.rectangle([38, 53, 42, 59], fill=P["gold"])
        d.rectangle([sh[0] - 3, sh[1] - 4, sh[0] + 3, sh[1] + 2], fill=P["gold"])
        draw_poly_limb(d, (sh[0] + 2, sh[1]), (31, 45), 4.2, P["armor_red_hi"])
        d.rectangle([30, 44, 34, 47], fill=P["gold"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 4, hx - 1, hy + 3], fill=P["hair"])
        d.rectangle([hx - 1, hy - 3, hx + 2, hy - 2], fill=P["outline"])
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 10, 63, 61)

    # Frame 3 (settling) & Frame 4 (completely flat defeated supine pose on marble)
    dy = -1 if frame_idx == 3 else 0
    # Dark maroon cape sprawled beneath back
    d.polygon([(11, 59 + dy), (46, 58 + dy), (45, 62), (10, 62)], fill=P["cape"])
    d.line([(12, 60 + dy), (42, 61)], fill=P["cape_inner"], width=1)
    # Armored legs stretched flat to the right
    d.rectangle([43, 56 + dy, 62, 60 + dy], fill=P["armor_dark"])
    d.rectangle([43, 58 + dy, 62, 62 + dy], fill=P["armor_dark_hi"])
    d.point((53, 57 + dy), fill=P["gold"])
    d.rectangle([62, 55 + dy, 67, 62 + dy], fill=P["armor_dark_hi"])
    d.point((64, 57 + dy), fill=P["gold"])
    # Broad maroon-gold armored chest lying horizontally
    d.rectangle([23, 54 + dy, 43, 62 + dy], fill=P["armor_red"])
    d.rectangle([26, 55 + dy, 39, 59 + dy], fill=P["armor_dark"])
    d.point((30, 56 + dy), fill=P["gold"])
    d.point((34, 56 + dy), fill=P["gold"])
    # Gold waist belt & broad pauldron
    d.rectangle([40, 54 + dy, 43, 62 + dy], fill=P["gold"])
    d.rectangle([22, 52 + dy, 28, 57 + dy], fill=P["gold_hi"])
    # Limp armored arm splayed across waist/floor
    draw_poly_limb(d, (26, 58 + dy), (38, 61 + dy), 3.8, P["armor_red_hi"])
    d.rectangle([37, 59 + dy, 41, 62 + dy], fill=P["gold"])
    # Unmasked head on left (Superman slicked-back hair + tan face facing up, eyes shut)
    d.rectangle([14, 54 + dy, 22, 61 + dy], fill=P["skin"])
    d.rectangle([15, 59 + dy, 22, 61 + dy], fill=P["skin_sh"])
    d.rectangle([10, 55 + dy, 15, 62 + dy], fill=P["hair"])
    d.rectangle([12, 53 + dy, 17, 56 + dy], fill=P["hair"])
    d.line([(11, 56 + dy), (14, 56 + dy)], fill=P["hair_hi"], width=1)
    # Forehead curl & closed grimacing eye
    d.rectangle([16, 54 + dy, 18, 55 + dy], fill=P["hair"])
    d.line([(17, 56 + dy), (19, 56 + dy)], fill=P["outline"], width=1)

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 10, 67, 61)


def render_brama_unarmed_frame(pose: dict) -> Image.Image:
    """
    Renders a single 80x64 pixel-art frame of severely injured, unmasked, UNARMED Brama facing RIGHT.
    No sword, no crimson eye glow; includes subtle battle scuffs/blood marks and tattered cape.
    """
    W, H = 80, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = BRAMA_PAL
    blood = (168, 24, 40, 255)
    blood_dark = (120, 14, 28, 255)

    cx = 36 + pose.get("ox", 0)
    cy = 62 + pose.get("oy", 0)
    crouch = pose.get("crouch", 3)
    lean = pose.get("lean", 4)
    hip_x = cx
    hip_y = cy - 18 + crouch
    sh_x = hip_x + lean
    sh_y = hip_y - 16
    head_x = sh_x + pose.get("head_ox", lean * 0.28)
    head_y = sh_y - 8 + pose.get("head_oy", 1)

    # Tattered heavy cape (behind body)
    cape_billow = pose.get("cape_billow", -9)
    cape_lift = pose.get("cape_lift", 0)
    cape_wave = pose.get("cape_wave", 0)
    cape_pts = [
        (round(sh_x - 6), round(sh_y)),
        (round(sh_x + 2), round(sh_y + 2)),
        (round(hip_x - 2 + cape_billow * 0.4), round(cy - 6 - cape_lift * 0.4 + cape_wave)),
        (round(hip_x - 10 + cape_billow), round(cy - 4 - cape_lift - cape_wave)),
        (round(sh_x - 10 + cape_billow * 0.6), round(hip_y - 2 - cape_lift * 0.5)),
    ]
    d.polygon(cape_pts, fill=P["cape"])
    d.line(
        [(round(sh_x - 5), round(sh_y + 3)), (round(hip_x - 8 + cape_billow * 0.9), round(cy - 6 - cape_lift + cape_wave * 0.5))],
        fill=P["cape_inner"],
        width=2,
    )

    # Legs (heavy boots, asymmetric limp support)
    fl_x = cx + pose.get("fl_x", 6)
    fl_y = cy + pose.get("fl_y", 0)
    bl_x = cx + pose.get("bl_x", -6)
    bl_y = cy + pose.get("bl_y", 0)

    bk_x = (hip_x + bl_x) * 0.5 + pose.get("bk_bend", 1)
    bk_y = (hip_y + bl_y) * 0.5
    draw_poly_limb(d, (hip_x - 2, hip_y), (bk_x, bk_y), 4.6, P["armor_dark"])
    draw_poly_limb(d, (bk_x, bk_y), (bl_x, bl_y - 2), 4.4, P["armor_dark"])
    d.rectangle([round(bl_x - 3), round(bl_y - 4), round(bl_x + 4), round(bl_y)], fill=P["armor_dark_hi"])
    d.point((round(bl_x + 1), round(bl_y - 4)), fill=P["gold"])

    # Back arm (empty gauntleted hand reaching slightly or hanging fatigued)
    ba_ang = math.radians(pose.get("ba_ang", 112))
    ba_len = pose.get("ba_len", 11)
    ba_end = (sh_x - 4 + math.cos(ba_ang) * ba_len, sh_y + 3 + math.sin(ba_ang) * ba_len)
    draw_poly_limb(d, (sh_x - 4, sh_y + 3), ba_end, 4.0, P["armor_red_sh"])
    d.rectangle([round(ba_end[0] - 1), round(ba_end[1] - 1), round(ba_end[0] + 2), round(ba_end[1] + 2)], fill=P["skin_sh"])

    # Front leg
    fk_x = (hip_x + fl_x) * 0.5 + pose.get("fk_bend", 2)
    fk_y = (hip_y + fl_y) * 0.5
    draw_poly_limb(d, (hip_x + 2, hip_y), (fk_x, fk_y), 4.8, P["armor_dark_hi"])
    draw_poly_limb(d, (fk_x, fk_y), (fl_x, fl_y - 2), 4.5, P["armor_dark"])
    d.rectangle([round(fl_x - 3), round(fl_y - 4), round(fl_x + 4), round(fl_y)], fill=P["armor_dark_hi"])
    d.point((round(fl_x + 1), round(fl_y - 4)), fill=P["gold"])

    # Broad Armored Torso with battle scuffs/cracks
    torso_pts = [
        (round(sh_x - 7), round(sh_y)),
        (round(sh_x + 7), round(sh_y)),
        (round(hip_x + 6), round(hip_y + 2)),
        (round(hip_x - 6), round(hip_y + 2)),
    ]
    d.polygon(torso_pts, fill=P["armor_red"])
    d.rectangle([round(sh_x - 2), round(sh_y + 3), round(sh_x + 4), round(hip_y - 1)], fill=P["armor_dark"])
    d.rectangle([round(sh_x), round(sh_y + 5), round(sh_x + 1), round(sh_y + 6)], fill=P["gold"])
    d.rectangle([round(sh_x), round(sh_y + 9), round(sh_x + 1), round(sh_y + 10)], fill=P["gold"])
    # Battle wound / crimson scratch across armor chest
    d.line([(round(sh_x - 2), round(sh_y + 4)), (round(sh_x + 4), round(sh_y + 8))], fill=blood_dark, width=1)
    d.point((round(sh_x + 2), round(sh_y + 6)), fill=blood)
    d.rectangle([round(hip_x - 6), round(hip_y - 2), round(hip_x + 6), round(hip_y + 1)], fill=P["gold"])
    d.rectangle([round(sh_x - 8), round(sh_y - 2), round(sh_x - 2), round(sh_y + 3)], fill=P["gold"])
    d.rectangle([round(sh_x + 2), round(sh_y - 2), round(sh_x + 8), round(sh_y + 3)], fill=P["gold_hi"])

    # Unmasked bruised head (exhausted dark eyes, messy strand, blood scrape on cheek)
    hx, hy = round(head_x), round(head_y)
    d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 2, hx - 1, hy + 4], fill=P["skin_sh"])
    d.rectangle([hx - 6, hy - 8, hx + 5, hy - 4], fill=P["hair"])
    d.rectangle([hx - 6, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 3, hy - 7)], fill=P["hair_hi"], width=1)
    # Messy forehead strand
    d.rectangle([hx + 3, hy - 5, hx + 5, hy - 2], fill=P["hair"])
    # Tired dark eye (no supernatural red glow) + cheek blood scrape
    d.rectangle([hx + 1, hy - 2, hx + 3, hy - 1], fill=P["outline"])
    d.point((hx + 2, hy + 1), fill=blood)
    d.point((hx + 1, hy + 2), fill=blood_dark)

    # Front Arm (NO SWORD — cradling injured ribs or reaching weakly)
    fa_ang = math.radians(pose.get("fa_ang", 128))
    fa_len = pose.get("fa_len", 10)
    elbow = (sh_x + 3 + math.cos(fa_ang) * (fa_len * 0.55), sh_y + 3 + math.sin(fa_ang) * (fa_len * 0.55))
    hand = pose.get("front_hand") or (
        sh_x + 3 + math.cos(fa_ang) * fa_len,
        sh_y + 3 + math.sin(fa_ang) * fa_len,
    )
    draw_poly_limb(d, (sh_x + 3, sh_y + 3), elbow, 4.3, P["armor_red_hi"])
    draw_poly_limb(d, elbow, hand, 3.8, P["armor_red"])
    d.rectangle([round(hand[0] - 2), round(hand[1] - 2), round(hand[0] + 2), round(hand[1] + 2)], fill=P["skin"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, round(cx - 14), round(cx + 14), 61)


def render_brama_unarmed_rise_frame(frame_idx: int) -> Image.Image:
    """
    Renders 8-frame wounded, unarmed rise from marble floor for Brama (80x64):
    f0 flat supine -> f1 propping on elbow -> f2 struggling onto one knee clutching ribs ->
    f3 pushing off knee -> f4 rising hunched -> f5 heavy stagger -> f6-f7 wounded unarmed standing.
    """
    if frame_idx == 0:
        return render_brama_down_frame(4)

    W, H = 80, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = BRAMA_PAL
    blood = (168, 24, 40, 255)

    if frame_idx == 1:
        # Propping weakly onto elbow on marble floor, bruised face looking forward
        hip = (40, 56)
        sh = (29, 48)
        head = (25, 41)
        d.polygon([(12, 59), (44, 58), (43, 62), (10, 62)], fill=P["cape"])
        d.rectangle([42, 56, 62, 62], fill=P["armor_dark_hi"])
        d.rectangle([61, 55, 66, 62], fill=P["armor_dark"])
        draw_poly_limb(d, sh, hip, 11.5, P["armor_red"])
        d.rectangle([38, 53, 42, 60], fill=P["gold"])
        d.rectangle([sh[0] - 4, sh[1] - 3, sh[0] + 4, sh[1] + 2], fill=P["gold"])
        draw_poly_limb(d, (sh[0] + 2, sh[1] + 2), (34, 59), 4.0, P["armor_red_hi"])
        d.rectangle([32, 58, 36, 61], fill=P["skin"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 6, hx + 3, hy - 2], fill=P["hair"])
        d.rectangle([hx + 1, hy - 2, hx + 3, hy - 1], fill=P["outline"])
        d.point((hx + 2, hy + 1), fill=blood)
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 12, 65, 61)

    if frame_idx == 2:
        # Pushing onto one knee, one hand braced on knee, other clutching ribs (NO sword)
        hip = (37, 50)
        sh = (34, 36)
        head = (35, 28)
        d.polygon([(sh[0] - 6, sh[1]), (hip[0], hip[1] + 2), (16, 60), (11, 52)], fill=P["cape"])
        d.line([(sh[0] - 4, sh[1] + 2), (14, 55)], fill=P["cape_inner"], width=2)
        d.rectangle([23, 57, 39, 62], fill=P["armor_dark"])
        d.rectangle([20, 56, 24, 62], fill=P["armor_dark_hi"])
        draw_poly_limb(d, hip, (46, 52), 4.6, P["armor_dark_hi"])
        draw_poly_limb(d, (46, 52), (46, 61), 4.4, P["armor_dark"])
        d.rectangle([43, 58, 50, 62], fill=P["armor_dark_hi"])
        draw_poly_limb(d, sh, hip, 12.0, P["armor_red"])
        d.rectangle([hip[0] - 5, hip[1] - 2, hip[0] + 6, hip[1] + 1], fill=P["gold"])
        d.rectangle([sh[0] - 6, sh[1] - 2, sh[0] + 6, sh[1] + 3], fill=P["gold_hi"])
        # Bracing on front knee
        draw_poly_limb(d, (sh[0] + 3, sh[1] + 2), (45, 50), 4.0, P["armor_red_hi"])
        d.rectangle([44, 49, 47, 52], fill=P["skin"])
        hx, hy = head
        d.rectangle([hx - 4, hy - 5, hx + 5, hy + 4], fill=P["skin"])
        d.rectangle([hx - 6, hy - 8, hx + 4, hy - 4], fill=P["hair"])
        d.rectangle([hx + 1, hy - 2, hx + 3, hy - 1], fill=P["outline"])
        d.point((hx + 2, hy + 1), fill=blood)
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 14, 52, 61)

    if frame_idx == 3:
        # Pushing upward from knee, hunched heavily
        return render_brama_unarmed_frame({
            "ox": -1, "crouch": 9, "lean": 7,
            "fl_x": 8, "bl_x": -7,
            "ba_ang": 98, "ba_len": 11,
            "front_hand": (44, 47),
            "cape_billow": -8, "cape_lift": 1,
        })

    if frame_idx == 4:
        # Half-risen stagger, clutching wounded ribs
        return render_brama_unarmed_frame({
            "ox": 0, "crouch": 6, "lean": 6,
            "fl_x": 7, "bl_x": -6,
            "ba_ang": 105, "ba_len": 11,
            "front_hand": (39, 40),
            "cape_billow": -10, "cape_lift": 2,
        })

    if frame_idx == 5:
        # Steadying himself upright, head bowed slightly in pain
        return render_brama_unarmed_frame({
            "ox": 0, "crouch": 4, "lean": 5, "head_oy": 1,
            "fl_x": 6, "bl_x": -5,
            "ba_ang": 100, "ba_len": 11,
            "front_hand": (38, 38),
            "cape_billow": -9, "cape_lift": 1,
        })

    # Frames 6..7: Wounded unarmed standing pose catching breath
    b = 1 if frame_idx == 6 else 0
    return render_brama_unarmed_frame({
        "ox": 0, "crouch": 3 + b, "lean": 4, "head_oy": b,
        "fl_x": 6, "bl_x": -6,
        "ba_ang": 96, "ba_len": 11,
        "front_hand": (37, 37 + b),
        "cape_billow": -9 - b, "cape_lift": 0,
    })


def render_brama_injured_walk_frame(frame_idx: int) -> Image.Image:
    """
    Renders 6-frame heavy limping walk for severely injured, UNARMED Brama (80x64).
    Smooth asymmetric cadence: heavily favors the right/front leg while the trailing leg drags,
    shoulders sag, the tattered cape sways on each lurch, and his gauntleted hand cradles the ribs.
    """
    # (ox, oy, crouch, lean, head_oy, fl_x, fl_y, bl_x, bl_y, ba_ang, cape_billow, cape_lift, cape_wave, hand_dy)
    limp_poses = [
        (0, 0, 4, 5, 1, 6, 0, -5, 0, 96, -9, 0, -1, 0),
        (1, -1, 3, 5, 1, 8, -1, -2, 0, 86, -11, 1, 1, -1),
        (1, 0, 4, 6, 1, 4, 0, 2, -1, 78, -10, 0, 1, 0),
        (0, 1, 5, 6, 2, -1, 0, 5, 0, 88, -9, 0, -1, 0),
        (-1, 0, 5, 6, 2, -4, 0, 3, 0, 96, -8, 0, 1, 1),
        (0, 0, 4, 5, 1, 2, -1, -3, 0, 94, -9, 1, 0, 0),
    ]
    ox, oy, crouch, lean, head_oy, fl_x, fl_y, bl_x, bl_y, ba_ang, cb, cl, cw, hand_dy = limp_poses[frame_idx % 6]
    cx = 36 + ox
    hip_y = 62 + oy - 18 + crouch
    sh_x = cx + lean
    sh_y = hip_y - 16
    return render_brama_unarmed_frame({
        "ox": ox, "oy": oy, "crouch": crouch, "lean": lean, "head_oy": head_oy,
        "fl_x": fl_x, "fl_y": fl_y, "bl_x": bl_x, "bl_y": bl_y,
        "ba_ang": ba_ang, "ba_len": 11,
        "front_hand": (sh_x + 1, sh_y + 11 + hand_dy),
        "cape_billow": cb, "cape_lift": cl, "cape_wave": cw,
    })


# 8-frame Ending C arrest sequence: Brama rises furious, shoves a guard aside, then
# gets wrenched & cuffed before being forced back down to his knees.
BRAMA_ARREST_POSES: list[dict] = [
    # f0: kneeling on both knees, spine coiled, chin up, gauntlet braced on his thigh
    {"ox": 0, "crouch": 13, "lean": 3, "head_oy": 3, "fl_x": 7, "bl_x": -7,
     "ba_ang": 96, "ba_len": 10, "front_hand": (46, 50), "cape_billow": -8, "cape_lift": 1},
    # f1: pushing off the knee to rise, shoulders driving forward
    {"ox": 0, "crouch": 11, "lean": 4, "head_oy": 2, "fl_x": 8, "bl_x": -6, "ba_ang": 92, "ba_len": 10,
     "front_hand": (49, 47), "cape_billow": -9, "cape_lift": 2},
    # f2: rising to full height, fury taking over
    {"ox": 1, "crouch": 9, "lean": 5, "fl_x": 7, "bl_x": -6, "ba_ang": 78, "ba_len": 11,
     "front_hand": (50, 43), "cape_billow": -11, "cape_lift": 2, "cape_wave": 1},
    # f3: throwing an arm to shove a guard aside
    {"ox": 1, "crouch": 7, "lean": 6, "fl_x": 7, "bl_x": -6, "ba_ang": 70, "ba_len": 11,
     "front_hand": (58, 40), "cape_billow": -12, "cape_lift": 2, "cape_wave": 1},
    # f4: guards seize his shoulders, torso wrenched backward
    {"ox": -1, "crouch": 5, "lean": 2, "head_ox": -1, "fl_x": 6, "bl_x": -7,
     "ba_ang": 118, "ba_len": 11, "front_hand": (40, 42),
     "cape_billow": -10, "cape_lift": 1, "cape_wave": -1},
    # f5: arms hauled behind his back, iron cuffs snapping shut
    {"ox": 0, "crouch": 4, "lean": -2, "head_oy": 1, "fl_x": 6, "bl_x": -6,
     "ba_ang": 130, "ba_len": 10, "front_hand": (24, 44), "cape_billow": -9},
    # f6: dragged down onto one knee, shoulders locked (bridge frame, anti-pop from f5)
    {"ox": 0, "crouch": 8, "lean": 3, "head_oy": 2, "fl_x": 8, "bl_x": -8,
     "ba_ang": 100, "ba_len": 10, "front_hand": (30, 52), "cape_billow": -8},
    # f7: head bowed under the chains, fury gutted into defeat
    {"ox": 0, "crouch": 12, "lean": 4, "head_oy": 3, "head_ox": 1, "fl_x": 8, "bl_x": -8,
     "ba_ang": 98, "ba_len": 10, "front_hand": (32, 54), "cape_billow": -8},
]


def draw_shackle_chain(d: ImageDraw.ImageDraw, front: tuple, back: tuple) -> None:
    """Iron cuffs + a short hanging chain linking both wrists behind the back (Ending C arrest)."""
    iron = ELIT_PAL["iron"]
    iron_hi = ELIT_PAL["iron_hi"]
    iron_sh = ELIT_PAL["iron_sh"]

    for wrist in (front, back):
        wx, wy = round(wrist[0]), round(wrist[1])
        d.rectangle([wx - 2, wy - 2, wx + 1, wy + 1], fill=iron)
        d.rectangle([wx - 2, wy - 2, wx, wy - 1], fill=iron_hi)
        d.point((wx + 1, wy + 1), fill=iron_sh)

    steps = 6
    for i in range(steps + 1):
        t = i / steps
        cx = round(front[0] + (back[0] - front[0]) * t)
        cy = round(front[1] + (back[1] - front[1]) * t + math.sin(t * math.pi) * 2.5)
        if i % 2 == 0:
            d.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=iron)
            d.point((cx, cy), fill=iron_hi)
        else:
            d.rectangle([cx - 1, cy - 1, cx, cy + 1], fill=iron_sh)


def render_brama_arrest_struggle_frame(frame_idx: int) -> Image.Image:
    """
    8-frame (80x64) unmasked Brama arrest struggle from cg_ending_c_arrest.png:
    kneel coiling -> rise -> shove a guard aside -> seized & wrenched -> cuffs locked ->
    forced down -> head bowed. Frames f5-f7 carry the iron shackle chain.
    """
    idx = max(0, min(7, frame_idx))
    pose = dict(BRAMA_ARREST_POSES[idx])
    img = render_brama_unarmed_frame(pose)

    d = ImageDraw.Draw(img)
    if idx == 3:
        # Short shove streaks hugging the leading fist (no floating lines).
        fx, fy = pose["front_hand"]
        for lx, ly, llen in ((fx + 3, fy - 3, 7), (fx + 3, fy + 3, 5)):
            d.line([(lx, ly), (lx + llen, ly)], fill=(255, 244, 214, 210), width=1)
    if idx >= 5:
        hand = (pose["front_hand"][0], pose["front_hand"][1])
        sh_x = 36 + pose.get("ox", 0) + pose.get("lean", 4)
        hip_y = 62 - 18 + pose.get("crouch", 4)
        sh_y = hip_y - 16
        back_hand = (
            sh_x - 4 + math.cos(math.radians(pose.get("ba_ang", 112))) * pose.get("ba_len", 10),
            sh_y + 3 + math.sin(math.radians(pose.get("ba_ang", 112))) * pose.get("ba_len", 10),
        )
        draw_shackle_chain(d, hand, back_hand)
    return img


BRAMA_ESCORT_STRIDES: list[tuple[int, int]] = [
    (6, -5), (4, -3), (0, 0), (5, -6), (7, -4), (2, -2),
]
BRAMA_ESCORT_BOBS: list[int] = [0, 1, 0, 1, 0, 1]


def render_brama_arrest_escort_frame(frame_idx: int) -> Image.Image:
    """
    Renders 6-frame (80x64) Brama escorted out of the hall: wrists cuffed behind his
    back, iron chain dragging across the marble floor, head bowed & shoulders heavy
    (matching cg_ending_c_arrest.png), slow dragged walk-in-place cycle.
    """
    idx = max(0, min(5, frame_idx))
    fl, bl = BRAMA_ESCORT_STRIDES[idx]
    bob = BRAMA_ESCORT_BOBS[idx]
    pose = {
        "ox": 0, "crouch": 5 + bob, "lean": 3, "head_oy": 3, "head_ox": 1,
        "fl_x": fl, "bl_x": bl,
        "ba_ang": 125, "ba_len": 9,
        "front_hand": (27, 51),
        "cape_billow": -6, "cape_lift": 0,
    }
    img = render_brama_unarmed_frame(pose)

    d = ImageDraw.Draw(img)
    # Cuffs locked behind the back + chain tail dragging down to and across the floor.
    hand = (27, 51)
    sh_x = 36 + pose.get("ox", 0) + pose.get("lean", 3)
    hip_y = 62 - 18 + pose.get("crouch", 5)
    sh_y = hip_y - 16
    back_hand = (
        sh_x - 4 + math.cos(math.radians(pose.get("ba_ang", 118))) * pose.get("ba_len", 9),
        sh_y + 3 + math.sin(math.radians(pose.get("ba_ang", 118))) * pose.get("ba_len", 9),
    )
    draw_shackle_chain(d, hand, back_hand)
    iron = ELIT_PAL["iron"]
    iron_hi = ELIT_PAL["iron_hi"]
    for s in range(5):
        tt = s / 4.0
        lx = round(hand[0] - 1 - tt * 7)
        ly = round(hand[1] + 1 + tt * (60 - hand[1]))
        d.rectangle([lx - 1, ly - 1, lx + 1, ly + 1], fill=iron)
        d.point((lx, ly - 1), fill=iron_hi)
    for lx in range(round(hand[0]) - 9, round(hand[0]) - 21, -2):
        d.rectangle([lx - 1, 59, lx + 1, 61], fill=iron)
        d.point((lx, 59), fill=iron_hi)
    return img


def render_brama_surni_hug_frame(frame_idx: int) -> Image.Image:
    """
    Renders 12-frame 96x64 dual-character STANDING embrace matching cg_ending_a_hug.png
    (drawn facing RIGHT, mirrored left in Balairung):
    f0 injured unarmed Brama stands behind weeping Surni -> f1-f2 Brama steps in & Surni
    turns/catches her breath -> f3-f5 Brama wraps both arms around Surni from behind (upper arm
    across chest/shoulders, lower arm around waist) while Surni surrenders & lifts her hand to
    touch his forearm -> f6-f11 6-frame breathing & sobbing loop.
    Alignment invariant: Surni stays centered at s_cx = 55 (+7px from center 48) and
    standing Brama in f0 has r_hip_x = 33 (-15px from center 48), matching limpTargetX = kneelX + 18.
    """
    W, H = 96, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    RP = BRAMA_PAL
    SP = SURNI_PAL
    tear = (208, 236, 255, 255)
    tear_hi = (242, 250, 255, 255)
    blood = (176, 22, 38, 255)
    blood_dark = (118, 12, 26, 255)

    # Frame choreography curves across 12 frames (both standing!)
    # f0: standing behind -> f1-f5: Brama steps in & wraps Surni while she tenses/stiffens,
    # holding back tears -> f6-f11: she finally melts and sobs in his arms (breathing loop).
    if frame_idx == 0:
        r_hip = (33, 44)
        r_sh = (37, 28)
        r_head = (39, 20)
        approach = 0.0
        sob = 0
        breath = 0
    elif frame_idx == 1:
        r_hip = (37, 44)
        r_sh = (41, 28)
        r_head = (43, 20)
        approach = 0.25
        sob = 0
        breath = 0
    elif frame_idx == 2:
        r_hip = (41, 44)
        r_sh = (45, 28)
        r_head = (47, 20)
        approach = 0.55
        sob = 0
        breath = 0
    else:
        approach_map = {3: 0.78, 4: 0.9, 5: 1.0}
        approach = approach_map.get(frame_idx, 1.0)
        sob = 1 if frame_idx in (6, 7, 8, 10) else 0
        breath = 1 if frame_idx in (7, 8, 9, 11) else 0
        r_hip = (round(42 + approach * 4), 44 + breath)
        r_sh = (round(46 + approach * 4), 28 + breath)
        r_head = (round(48 + approach * 4), 20 + breath)

    # ---- 1. Injured Unarmed Brama (standing behind Surni) ----
    # Dark tattered cloak draping behind standing Brama
    cape_top_x = r_sh[0] - 6
    cape_top_y = r_sh[1]
    d.polygon([
        (cape_top_x, cape_top_y),
        (r_sh[0] + 2, r_sh[1] + 4),
        (r_hip[0] - 4, 60),
        (r_hip[0] - 15, 59),
        (r_hip[0] - 11, 42),
    ], fill=RP["cape"])
    d.line([(r_sh[0] - 4, r_sh[1] + 3), (r_hip[0] - 11, 56)], fill=RP["cape_inner"], width=2)

    # Brama standing legs & dark armored boots
    if frame_idx == 0:
        b_foot, f_foot = (29, 60), (39, 60)
    elif frame_idx == 1:
        b_foot, f_foot = (33, 60), (43, 60)
    else:
        b_foot, f_foot = (r_hip[0] - 4, 60), (r_hip[0] + 4, 60)
    draw_poly_limb(d, (r_hip[0] - 2, r_hip[1]), (b_foot[0] + 1, 52), 4.6, RP["armor_dark"])
    draw_poly_limb(d, (b_foot[0] + 1, 52), b_foot, 4.4, RP["armor_dark"])
    d.rectangle([b_foot[0] - 3, 58, b_foot[0] + 3, 62], fill=RP["armor_dark_hi"])
    draw_poly_limb(d, (r_hip[0] + 2, r_hip[1]), (f_foot[0], 52), 4.8, RP["armor_dark_hi"])
    draw_poly_limb(d, (f_foot[0], 52), f_foot, 4.5, RP["armor_dark"])
    d.rectangle([f_foot[0] - 3, 58, f_foot[0] + 3, 62], fill=RP["armor_dark_hi"])

    # Brama far arm reaching behind Surni's far shoulder (visible from f2 onward)
    if frame_idx >= 2:
        far_arm_x = round(52 + approach * 6)
        draw_poly_limb(d, (r_sh[0] + 4, r_sh[1] + 2), (far_arm_x, 36 + sob), 3.6, RP["armor_red_sh"])

    # Brama broad red-gold armored torso & pauldrons (matching cg_ending_a_hug.png)
    draw_poly_limb(d, r_sh, r_hip, 11.5, RP["armor_red"])
    draw_poly_limb(d, (r_sh[0] + 2, r_sh[1] + 2), (r_hip[0] + 2, r_hip[1] - 2), 4.5, RP["armor_dark"])
    d.rectangle([r_hip[0] - 5, r_hip[1] - 2, r_hip[0] + 5, r_hip[1] + 1], fill=RP["gold"])
    d.rectangle([r_sh[0] - 6, r_sh[1] - 2, r_sh[0] + 6, r_sh[1] + 3], fill=RP["gold_hi"])
    d.point((r_sh[0] + 2, r_sh[1] + 6), fill=blood)
    d.point((r_sh[0] + 1, r_sh[1] + 8), fill=blood_dark)

    # Brama unmasked wounded/bloodied head leaning over Surni's shoulder
    rhx, rhy = r_head
    d.rectangle([r_sh[0] - 1, r_sh[1] - 2, r_sh[0] + 2, r_sh[1]], fill=RP["skin_sh"])
    d.rectangle([rhx - 4, rhy - 5, rhx + 5, rhy + 4], fill=RP["skin"])
    d.rectangle([rhx - 4, rhy - 2, rhx - 1, rhy + 4], fill=RP["skin_sh"])
    d.rectangle([rhx - 6, rhy - 8, rhx + 5, rhy - 4], fill=RP["hair"])
    d.rectangle([rhx - 6, rhy - 6, rhx - 3, rhy + 1], fill=RP["hair"])
    d.line([(rhx - 3, rhy - 7), (rhx + 3, rhy - 7)], fill=RP["hair_hi"], width=1)
    d.rectangle([rhx + 3, rhy - 5, rhx + 5, rhy - 3], fill=RP["hair"])
    d.rectangle([rhx + 1, rhy - 2, rhx + 3, rhy - 1], fill=RP["outline"])
    # Blood streaks on forehead, cheek & lip matching cg_ending_a_hug.png
    d.point((rhx + 2, rhy - 4), fill=blood)
    d.point((rhx + 2, rhy - 3), fill=blood_dark)
    d.point((rhx + 1, rhy + 1), fill=blood)
    d.point((rhx + 2, rhy + 2), fill=blood_dark)
    d.point((rhx + 3, rhy + 3), fill=blood)

    # ---- 2. Standing Weeping Putri Surni (center s_cx = 55) ----
    # Dramatic reaction: f1-f4 stiffens/trembles & holds her breath as she is first held ->
    # f5 she starts to break -> f6-f11 finally melts and sobs into the embrace.
    s_cx = 55
    s_tremble = -1 if frame_idx in (1, 3) else (1 if frame_idx in (2, 4) else 0)
    s_tense = -1 if frame_idx in (1, 2, 3, 4) else 0
    s_hip = (s_cx + (1 if s_tremble > 0 else 0), 46 + sob)
    s_sh = (s_cx + (1 if frame_idx >= 5 else 0) + s_tremble, 35 + s_tense + sob)
    s_head_ox = (-1 if frame_idx in (1, 2) else 1) + s_tremble
    s_head_oy = 1 if frame_idx >= 5 else 0
    s_head = (s_sh[0] + s_head_ox, s_sh[1] - 7 + s_head_oy)

    # Ponytail & pastel pink-lilac shawl behind Surni
    d.polygon([
        (s_head[0] - 3, s_head[1] - 3),
        (s_head[0] - 1, s_head[1] + 1),
        (s_head[0] - 7, s_head[1] + 8),
        (s_head[0] - 9, s_head[1] + 4),
    ], fill=SP["hair"])

    # Standing feet & full-length batik/songket skirt (matching surni_idle_battle height)
    d.rectangle([s_cx - 4, 59, s_cx, 62], fill=SP["gold"])
    d.rectangle([s_cx + 1, 59, s_cx + 5, 62], fill=SP["gold_hi"])
    d.polygon([
        (s_hip[0] - 4, s_hip[1]),
        (s_hip[0] + 4, s_hip[1]),
        (s_cx + 6, 59),
        (s_cx - 6, 59),
    ], fill=SP["batik"])
    d.line([(s_cx - 5, 59), (s_cx + 5, 59)], fill=SP["gold"], width=1)
    d.point((s_cx - 2, s_hip[1] + 4), fill=SP["gold_hi"])
    d.point((s_cx + 2, s_hip[1] + 7), fill=SP["gold_hi"])
    d.point((s_cx - 1, s_hip[1] + 10), fill=SP["gold_hi"])

    # Ivory kebaya & pastel pink shawl
    d.rectangle([s_sh[0] - 4, s_sh[1], s_sh[0] + 4, s_hip[1] + 1], fill=SP["kebaya"])
    d.rectangle([s_sh[0] - 4, s_sh[1], s_sh[0] + 4, s_sh[1] + 3], fill=SP["shawl"])
    d.point((s_sh[0] + 2, s_sh[1] + 4), fill=SP["gold_hi"])

    # Surni's head & face with glistening tears
    shx, shy = s_head
    d.rectangle([shx - 1, s_sh[1] - 2, shx + 1, s_sh[1]], fill=SP["skin_sh"])
    d.rectangle([shx - 4, shy - 4, shx + 4, shy + 4], fill=SP["skin"])
    d.rectangle([shx - 4, shy - 1, shx - 2, shy + 4], fill=SP["skin_sh"])
    eye_x = shx - 1 if frame_idx in (1, 2) else shx + 1
    d.rectangle([eye_x, shy - 1, eye_x + 1, shy], fill=SP["outline"])
    d.point((shx + 1, shy + 2), fill=SP["blush"])
    if frame_idx in (1, 2, 3, 4):
        # Biting her lip, trembling as she holds back the first tears
        d.point((shx + 1, shy + 2), fill=SP["skin_sh"])
    elif frame_idx >= 5:
        # Sobbing mouth opens as the tears finally spill
        d.rectangle([shx + 1, shy + 2, shx + 2, shy + 3], fill=SP["outline"])
    if frame_idx >= 4:
        tear_drop = 0 if frame_idx == 4 else (frame_idx - 5) % 3
        d.point((shx + 2, shy + 1), fill=tear_hi)
        d.point((shx + 2, shy + 2 + min(2, tear_drop)), fill=tear)

    # Hair cap, 2 front side locks & ornate gold hairpin
    d.rectangle([shx - 5, shy - 8, shx + 4, shy - 4], fill=SP["hair"])
    d.rectangle([shx - 5, shy - 6, shx - 3, shy + 1], fill=SP["hair"])
    d.line([(shx - 3, shy - 7), (shx + 2, shy - 7)], fill=SP["hair_hi"], width=1)
    d.rectangle([shx - 2, shy - 4, shx - 1, shy + 4], fill=SP["hair"])
    d.rectangle([shx + 3, shy - 4, shx + 4, shy + 3], fill=SP["hair"])
    d.rectangle([shx - 5, shy - 7, shx - 3, shy - 6], fill=SP["gold_hi"])

    # ---- 3. Brama's Two Embracing Arms & Surni's Raised Hand (matching cg_ending_a_hug.png) ----
    # Lower arm (left arm) wrapping around Surni's waist/ribs (visible from f3 onward)
    if frame_idx >= 3:
        waist_x = s_hip[0] + (1 if frame_idx == 3 else 3)
        waist_hand = (waist_x, s_hip[1] - 2 + sob)
        draw_poly_limb(d, (r_sh[0] + 1, r_sh[1] + 9), waist_hand, 3.4, RP["armor_red_sh"])
        d.rectangle([waist_hand[0] - 1, waist_hand[1] - 1, waist_hand[0] + 2, waist_hand[1] + 1], fill=RP["skin_sh"])
        d.point((waist_hand[0] - 2, waist_hand[1]), fill=RP["gold"])

    # Upper arm (right arm) cradling ribs (f0-f1), reaching (f2), wrapping across Surni's upper chest (f3-f11)
    if frame_idx == 0:
        r_elbow = (r_sh[0] + 1, r_sh[1] + 7)
        r_hand = (r_sh[0] + 2, r_sh[1] + 11)
    elif frame_idx == 1:
        r_elbow = (r_sh[0] + 3, r_sh[1] + 7)
        r_hand = (r_sh[0] + 6, r_sh[1] + 8)
    elif frame_idx == 2:
        r_elbow = (r_sh[0] + 5, r_sh[1] + 6)
        r_hand = (s_sh[0] - 2, s_sh[1] + 4)
    elif frame_idx == 3:
        r_elbow = (r_sh[0] + 7, r_sh[1] + 5)
        r_hand = (s_sh[0] + 1, s_sh[1] + 3)
    elif frame_idx == 4:
        r_elbow = (r_sh[0] + 8, r_sh[1] + 5)
        r_hand = (s_sh[0] + 3, s_sh[1] + 3)
    else:
        r_elbow = (r_sh[0] + 8, r_sh[1] + 5 + breath)
        r_hand = (s_sh[0] + 4, s_sh[1] + 3 + sob)

    draw_poly_limb(d, (r_sh[0] + 2, r_sh[1] + 2), r_elbow, 4.0, RP["armor_red_hi"])
    draw_poly_limb(d, r_elbow, r_hand, 3.6, RP["armor_red"])
    d.point((round((r_elbow[0] + r_hand[0]) * 0.5), round((r_elbow[1] + r_hand[1]) * 0.5) - 1), fill=RP["gold_hi"])
    d.rectangle([round(r_hand[0] - 1), round(r_hand[1] - 1), round(r_hand[0] + 2), round(r_hand[1] + 1)], fill=RP["skin"])

    # Surni's right hand: at chest (f0-f3), then lifted to touch/rest on Brama's upper forearm (f4-f11) as in cg_ending_a_hug.png
    if frame_idx < 4:
        s_hand = (s_sh[0] + 4, s_sh[1] + 5 + sob)
    else:
        s_hand = (s_sh[0] + 2, s_sh[1] + 2 + sob)
    draw_poly_limb(d, (s_sh[0] + 2, s_sh[1] + 5), s_hand, 2.5, SP["kebaya_hi"])
    d.rectangle([s_hand[0] - 1, s_hand[1] - 1, s_hand[0] + 1, s_hand[1] + 1], fill=SP["skin"])

    outlined = add_outline(body, RP["outline"])
    return add_ground_shadow(outlined, 21, 64, 61)


# ------------------------------------------------------------------ Surni Rig & Sheets (64x64)

def render_surni_frame(pose: dict) -> Image.Image:
    """
    Renders a single 64x64 pixel-art frame of Putri Surni facing RIGHT (~41px petite height).
    Features ponytail + gold hairpin, 2 iconic front side locks, ivory kebaya, lavender shawl, batik skirt.
    """
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    is_wedding = pose.get("wedding", False)
    P = SURNI_WEDDING_PAL if is_wedding else SURNI_PAL

    cx = 31 + pose.get("ox", 0)
    cy = 62 + pose.get("oy", 0)
    crouch = pose.get("crouch", 0)
    lean = pose.get("lean", 0)

    hip_x = cx
    hip_y = cy - 16 + crouch
    sh_x = hip_x + lean
    sh_y = hip_y - 11
    head_x = sh_x + pose.get("head_ox", lean * 0.25)
    head_y = sh_y - 7 + pose.get("head_oy", 0)

    flow = pose.get("flow", -2)

    # Flowing multi-strand black ponytail behind head (ref_surni.png)
    pony_pts = [
        (round(head_x - 3), round(head_y - 4)),
        (round(head_x - 1), round(head_y)),
        (round(head_x - 6 + flow * 0.9), round(head_y + 9)),
        (round(head_x - 10 + flow * 1.15), round(head_y + 5)),
        (round(head_x - 9 + flow * 0.8), round(head_y + 1)),
    ]
    d.polygon(pony_pts, fill=P["hair"])
    d.line([(round(head_x - 4), round(head_y - 2)), (round(head_x - 8 + flow * 0.95), round(head_y + 4))], fill=P["hair_hi"], width=1)

    # Back pastel pink-lilac shawl ribbons fluttering behind (2-layer wave from ref_surni.png)
    shawl_wave = pose.get("shawl_wave", 0)
    shawl_tail = [
        (round(sh_x - 3), round(sh_y + 1)),
        (round(sh_x + 1), round(sh_y + 3)),
        (round(hip_x - 4 + flow * 0.9), round(hip_y + 9 + shawl_wave)),
        (round(hip_x - 11 + flow * 1.4), round(hip_y + 6 - shawl_wave)),
        (round(hip_x - 8 + flow * 0.75), round(hip_y + 1)),
    ]
    d.polygon(shawl_tail, fill=P["shawl"])
    d.line([(round(hip_x - 4 + flow * 0.9), round(hip_y + 9 + shawl_wave)), (round(hip_x - 11 + flow * 1.4), round(hip_y + 6 - shawl_wave))], fill=P["shawl_sh"], width=1)
    d.line([(round(sh_x - 2), round(sh_y + 2)), (round(hip_x - 9 + flow * 1.25), round(hip_y + 5 - shawl_wave))], fill=P["shawl_hi"], width=1)

    if pose.get("reach_both", False):
        ba_ang = math.radians(pose.get("ba_ang", pose.get("fa_ang", -18) - 10))
        ba_len = pose.get("fa_len", 8)
        far_hand = (sh_x + 3 + math.cos(ba_ang) * ba_len, sh_y + 1 + math.sin(ba_ang) * ba_len)
        draw_poly_limb(d, (sh_x + 2, sh_y + 1), far_hand, 2.4, P["kebaya_sh"])
        d.rectangle([round(far_hand[0] - 1), round(far_hand[1] - 1), round(far_hand[0] + 1), round(far_hand[1] + 1)], fill=P["skin_sh"])

    # Striding legs / feet (golden royal slippers from ref_surni.png)
    fl_x = cx + pose.get("fl_x", 3)
    fl_y = cy + pose.get("fl_y", 0)
    bl_x = cx + pose.get("bl_x", -3)
    bl_y = cy + pose.get("bl_y", 0)

    draw_poly_limb(d, (hip_x - 1, hip_y + 5), (bl_x, bl_y - 1), 3.2, P["batik_sh"])
    d.rectangle([round(bl_x - 2), round(bl_y - 2), round(bl_x + 2), round(bl_y)], fill=P["gold"])
    draw_poly_limb(d, (hip_x + 1, hip_y + 5), (fl_x, fl_y - 1), 3.2, P["batik_sh"])
    d.rectangle([round(fl_x - 2), round(fl_y - 2), round(fl_x + 2), round(fl_y)], fill=P["gold_hi"])

    # Golden-brown Songket/Batik skirt with crisp diamond weave & cloth folds (ref_surni.png)
    skirt_flare = pose.get("skirt_flare", 0)
    skirt_lift = pose.get("skirt_lift", 0)
    skirt_pts = [
        (round(hip_x - 4), round(hip_y)),
        (round(hip_x + 4), round(hip_y)),
        (round(hip_x + 5 + skirt_flare), round(cy - 3 - skirt_lift)),
        (round(hip_x - 6 - skirt_flare + flow * 0.3), round(cy - 3 - skirt_lift)),
    ]
    d.polygon(skirt_pts, fill=P["batik"])
    d.line([(round(hip_x - 4), round(hip_y + 1)), (round(hip_x - 5 - skirt_flare + flow * 0.25), round(cy - 4 - skirt_lift))], fill=P["batik_sh"], width=2)
    d.line([(round(hip_x), round(hip_y + 1)), (round(hip_x), round(cy - 4 - skirt_lift))], fill=P["batik_sh"], width=1)
    d.line([(round(hip_x + 2), round(hip_y + 1)), (round(hip_x + 3 + skirt_flare * 0.6), round(cy - 4 - skirt_lift))], fill=P["batik_hi"], width=1)
    d.line([(round(hip_x - 5 - skirt_flare + flow * 0.3), round(cy - 3 - skirt_lift)), (round(hip_x + 5 + skirt_flare), round(cy - 3 - skirt_lift))], fill=P["gold"], width=1)
    d.line([(round(hip_x - 4 - skirt_flare * 0.6 + flow * 0.2), round(cy - 4 - skirt_lift)), (round(hip_x + 4 + skirt_flare * 0.8), round(cy - 4 - skirt_lift))], fill=P["gold_hi"], width=1)
    for dx, dy in ((-3, 3), (1, 3), (-1, 5), (3, 5), (-3, 7), (1, 7), (-1, 9), (2, 9), (-2, 11), (1, 11)):
        d.point((round(hip_x + dx), round(hip_y + dy)), fill=P["gold_hi"])
    if is_wedding:
        # Jasmine buds & gold thread glinting along the moving bridal hem
        hem_wave = pose.get("hem_wave", 0)
        for jx in (-4, 0, 4):
            d.point((round(hip_x + jx + hem_wave * 0.5), round(cy - 4 - skirt_lift)), fill=P["jasmine"])
        d.point((round(hip_x + 3 + hem_wave * 0.5), round(cy - 5 - skirt_lift)), fill=P["gold_hi"])

    # Embroidered Ivory Kebaya torso + Golden V-Lapel + Layered Chest Brooch (ref_surni.png)
    torso_pts = [
        (round(sh_x - 4), round(sh_y)),
        (round(sh_x + 4), round(sh_y)),
        (round(hip_x + 5), round(hip_y + 2)),
        (round(hip_x - 4), round(hip_y + 2)),
    ]
    d.polygon(torso_pts, fill=P["kebaya"])
    d.line([(round(sh_x - 3), round(sh_y + 1)), (round(hip_x - 3), round(hip_y))], fill=P["kebaya_sh"], width=1)
    d.line([(round(sh_x + 2), round(sh_y + 1)), (round(hip_x + 3), round(hip_y))], fill=P["kebaya_hi"], width=1)
    # Gold embroidered lapel trim & scalloped lower hem
    d.line([(round(sh_x + 1), round(sh_y + 1)), (round(hip_x + 1), round(hip_y + 1))], fill=P["gold"], width=1)
    d.line([(round(hip_x - 3), round(hip_y + 1)), (round(hip_x + 4), round(hip_y + 1))], fill=P["gold"], width=1)
    d.rectangle([round(sh_x), round(sh_y + 2), round(sh_x + 2), round(sh_y + 4)], fill=P["gold_hi"])
    d.point((round(sh_x + 1), round(sh_y + 3)), fill=P["kebaya_hi"])

    # Subtle crimson blood dot on kebaya (for hit recoil frames in surni_down)
    if pose.get("blood", False):
        bx, by = round(sh_x + 1), round(sh_y + 4)
        d.rectangle([bx - 1, by, bx + 1, by + 2], fill=P["blood"])
        d.point((bx, by + 1), fill=P["blood_dark"])

    # Draped pastel pink-lilac shawl across shoulders + front trailing drape
    d.rectangle([round(sh_x - 4), round(sh_y), round(sh_x + 4), round(sh_y + 3)], fill=P["shawl"])
    d.line([(round(sh_x - 3), round(sh_y)), (round(sh_x + 3), round(sh_y))], fill=P["shawl_hi"], width=1)
    d.line([(round(sh_x - 4), round(sh_y + 2)), (round(sh_x + 3), round(sh_y + 4))], fill=P["shawl_sh"], width=1)

    # Front arm w/ ivory sleeve + translucent pink shawl loop
    fa_ang = math.radians(pose.get("fa_ang", 55))
    fa_len = pose.get("fa_len", 7)
    hand = (sh_x + 1 + math.cos(fa_ang) * fa_len, sh_y + 2 + math.sin(fa_ang) * fa_len)
    if is_wedding and pose.get("anxious", False):
        # Both trembling hands clasped protectively over her anxious heart
        draw_poly_limb(d, (sh_x - 2, sh_y + 2), (sh_x, sh_y + 5), 2.5, P["kebaya_sh"])
        draw_poly_limb(d, (sh_x + 3, sh_y + 2), (sh_x + 2, sh_y + 5), 2.7, P["kebaya_hi"])
        d.rectangle([sh_x - 1, sh_y + 4, sh_x + 2, sh_y + 6], fill=P["skin"])
        d.point((sh_x + 1, sh_y + 5), fill=P["skin_sh"])
        d.point((sh_x, sh_y + 4), fill=P["gold_hi"])
    else:
        draw_poly_limb(d, (sh_x + 1, sh_y + 2), hand, 2.8, P["kebaya_hi"])
        # Shawl trailing loop from forearm
        d.polygon([
            (round(hand[0] - 1), round(hand[1] + 1)),
            (round(hand[0] + 1), round(hand[1] + 1)),
            (round(hand[0] - 2 + flow * 0.4), round(hand[1] + 5 + shawl_wave * 0.5)),
            (round(hand[0] - 4 + flow * 0.5), round(hand[1] + 4)),
        ], fill=P["shawl"])
        d.rectangle([round(hand[0] - 1), round(hand[1] - 1), round(hand[0] + 1), round(hand[1] + 1)], fill=P["skin"])

    # Neck & petite anime head
    d.rectangle([round(sh_x - 1), round(sh_y - 2), round(sh_x + 1), round(sh_y)], fill=P["skin_sh"])
    hx, hy = round(head_x), round(head_y)
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["skin_sh"])
    d.point((hx + 3, hy), fill=P["skin_hi"])
    # Expressive warm anime eye (with sparkle / optional blink) & soft rosy blush
    if pose.get("blink", False):
        d.line([(hx + 1, hy), (hx + 2, hy)], fill=P["outline"], width=1)
    else:
        d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
        d.point((hx + 2, hy - 1), fill=P["kebaya_hi"])
    d.rectangle([hx + 1, hy + 1, hx + 2, hy + 2], fill=P["blush"])
    # Optional glistening tears & sobbing mouth for the Ending A crying sheets
    tear_stage = int(pose.get("tears", 0))
    if tear_stage:
        tear = (208, 236, 255, 255)
        tear_hi = (242, 250, 255, 255)
        d.point((hx + 3, hy + 1), fill=tear_hi)
        d.point((hx + 3, hy + 1 + min(2, tear_stage)), fill=tear)
        if tear_stage >= 2:
            d.point((hx - 3, hy + 1), fill=tear_hi)
            d.point((hx - 3, hy + 1 + min(2, tear_stage - 1)), fill=tear)
    if pose.get("cry_mouth", False):
        d.rectangle([hx + 1, hy + 2, hx + 2, hy + 3], fill=P["outline"])
        d.point((hx + 1, hy + 3), fill=P["skin_sh"])
    if pose.get("anxious", False):
        # Worried knit brow & a small trembling parted mouth
        d.point((hx + 1, hy - 2), fill=P["hair"])
        d.point((hx + 2, hy + 3), fill=P["outline"])
    # Hair cap & bun + iconic 2 front side locks + ornate dangling gold hairpin (ref_surni.png)
    d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["hair"])
    d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["hair_hi"], width=1)
    # 2 iconic side locks framing cheeks w/ soft sheen
    d.rectangle([hx - 2, hy - 4, hx - 1, hy + 4], fill=P["hair"])
    d.point((hx - 2, hy - 2), fill=P["hair_hi"])
    d.rectangle([hx + 3, hy - 4, hx + 4, hy + 3], fill=P["hair"])
    # Ornate branching gold hairpin / tusuk konde + dangling gold tassel bead
    d.rectangle([hx - 6, hy - 9, hx - 3, hy - 6], fill=P["gold"])
    d.point((hx - 5, hy - 9), fill=P["gold_hi"])
    d.point((hx - 4, hy - 8), fill=P["gold_hi"])
    d.point((hx - 6, hy - 5), fill=P["gold_hi"])
    d.point((hx - 6, hy - 4), fill=P["gold"])
    if is_wedding:
        d.point((hx - 4, hy - 5), fill=P["jasmine"])
        d.point((hx - 5, hy - 4), fill=P["jasmine"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, round(cx - 8), round(cx + 8), 61)


def render_surni_down_frame(frame_idx: int) -> Image.Image:
    """
    Renders 6-frame tragic collapse for Putri Surni (64x64) with subtle crimson blood accents:
    f0 struck recoil -> f1 knees buckling -> f2 kneeling slump -> f3 falling to floor
    -> f4 landing flat -> f5 final peaceful horizontal rest on marble.
    """
    if frame_idx == 0:
        return render_surni_frame({
            "ox": 2, "crouch": 2, "lean": -3, "head_ox": -2,
            "fl_x": 4, "bl_x": -4, "fa_ang": -15, "fa_len": 6,
            "flow": 5, "skirt_flare": 1, "blood": True,
        })
    if frame_idx == 1:
        return render_surni_frame({
            "ox": 2, "crouch": 6, "lean": -2, "head_ox": -1,
            "fl_x": 5, "bl_x": -5, "fa_ang": 15, "fa_len": 6,
            "flow": 4, "skirt_flare": 2, "blood": True,
        })

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = SURNI_PAL

    if frame_idx == 2:
        # Dropping to knees & slumping backward
        hip = (32, 54)
        sh = (25, 44)
        head = (22, 37)
        # Kneeling skirt on marble
        d.polygon([(29, 51), (36, 51), (42, 61), (25, 61)], fill=P["batik"])
        d.line([(26, 61), (41, 61)], fill=P["gold"], width=1)
        d.point((33, 56), fill=P["gold_hi"])
        # Shawl sliding behind
        d.polygon([(23, 44), (28, 47), (16, 56), (13, 52)], fill=P["shawl_sh"])
        # Kebaya torso slumping
        draw_poly_limb(d, sh, hip, 7.5, P["kebaya"])
        d.rectangle([27, 47, 29, 50], fill=P["blood"])
        d.point((28, 48), fill=P["blood_dark"])
        # Neck connecting head cleanly to shoulders
        d.rectangle([sh[0] - 2, sh[1] - 4, sh[0] + 1, sh[1] + 1], fill=P["skin_sh"])
        d.rectangle([sh[0] - 3, sh[1], sh[0] + 4, sh[1] + 3], fill=P["shawl"])
        draw_poly_limb(d, (sh[0] + 1, sh[1] + 2), (30, 49), 2.8, P["shawl"])
        d.rectangle([29, 48, 31, 50], fill=P["skin"])
        hx, hy = head
        d.polygon([(hx - 3, hy - 3), (hx - 1, hy), (13, 44), (11, 40)], fill=P["hair"])
        d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
        d.rectangle([hx - 5, hy - 7, hx + 3, hy - 3], fill=P["hair"])
        d.rectangle([hx - 2, hy - 3, hx - 1, hy + 3], fill=P["hair"])
        d.rectangle([hx - 5, hy - 6, hx - 3, hy - 5], fill=P["gold_hi"])
        d.line([(hx + 1, hy), (hx + 3, hy)], fill=P["outline"], width=1)
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 21, 44, 61)

    if frame_idx == 3:
        # Collapsing gently toward marble floor
        hip = (35, 57)
        sh = (23, 52)
        head = (18, 49)
        d.polygon([(31, 54), (39, 54), (48, 61), (29, 61)], fill=P["batik"])
        d.point((38, 58), fill=P["gold_hi"])
        d.polygon([(19, 52), (25, 54), (12, 60), (9, 57)], fill=P["shawl_sh"])
        draw_poly_limb(d, sh, hip, 7.5, P["kebaya"])
        d.rectangle([27, 53, 29, 56], fill=P["blood"])
        # Neck connecting head cleanly to shoulders
        d.rectangle([sh[0] - 4, sh[1] - 2, sh[0], sh[1] + 2], fill=P["skin_sh"])
        d.rectangle([sh[0] - 2, sh[1] - 2, sh[0] + 3, sh[1] + 2], fill=P["shawl"])
        draw_poly_limb(d, (sh[0] + 1, sh[1] + 1), (30, 56), 2.6, P["shawl"])
        hx, hy = head
        d.polygon([(hx - 3, hy), (hx, hy + 2), (9, 57), (8, 53)], fill=P["hair"])
        d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
        d.rectangle([hx - 5, hy - 5, hx + 1, hy - 1], fill=P["hair"])
        d.line([(hx + 1, hy - 1), (hx + 3, hy - 1)], fill=P["outline"], width=1)
        outlined = add_outline(body, P["outline"])
        return add_ground_shadow(outlined, 12, 49, 61)

    # Frame 4 (landing flat) & Frame 5 (final peaceful tragic rest flat on floor)
    dy = -1 if frame_idx == 4 else 0
    # Long black hair & pastel lavender shawl fanned gracefully on left floor
    d.polygon([(8, 60 + dy), (19, 56 + dy), (20, 62), (9, 62)], fill=P["hair"])
    d.line([(10, 59 + dy), (15, 58 + dy)], fill=P["hair_hi"], width=1)
    d.polygon([(14, 58 + dy), (28, 57 + dy), (29, 62), (12, 62)], fill=P["shawl_sh"])

    # Feet & batik skirt resting flat to the right
    d.rectangle([49, 58 + dy, 53, 62 + dy], fill=P["batik_sh"])
    d.rectangle([34, 56 + dy, 49, 62 + dy], fill=P["batik"])
    d.line([(48, 56 + dy), (48, 61 + dy)], fill=P["gold"], width=1)
    d.point((38, 58 + dy), fill=P["gold_hi"])
    d.point((43, 60 + dy), fill=P["gold_hi"])

    # Ivory kebaya torso flat on floor
    d.rectangle([23, 55 + dy, 35, 62 + dy], fill=P["kebaya"])
    d.line([(24, 60 + dy), (34, 60 + dy)], fill=P["kebaya_sh"], width=1)
    d.rectangle([23, 55 + dy, 27, 60 + dy], fill=P["shawl"])

    # Subtle crimson blood accent on kebaya
    d.rectangle([28, 56 + dy, 31, 59 + dy], fill=P["blood"])
    d.point((29, 57 + dy), fill=P["blood_dark"])

    # Gentle resting arm over torso/floor
    draw_poly_limb(d, (25, 58 + dy), (33, 61 + dy), 2.5, P["shawl"])
    d.rectangle([33, 60 + dy, 35, 62 + dy], fill=P["skin"])

    # Head lying peacefully on left (eyes gently closed, side lock draped)
    d.rectangle([16, 55 + dy, 23, 61 + dy], fill=P["skin"])
    d.rectangle([17, 59 + dy, 23, 61 + dy], fill=P["skin_sh"])
    d.rectangle([13, 55 + dy, 17, 61 + dy], fill=P["hair"])
    d.rectangle([16, 54 + dy, 20, 56 + dy], fill=P["hair"])
    d.line([(18, 57 + dy), (20, 57 + dy)], fill=P["outline"], width=1)
    d.point((20, 58 + dy), fill=P["blush"])

    # Fallen gold hairpin near her hair on f5
    if frame_idx == 5:
        d.rectangle([11, 59, 12, 60], fill=P["gold_hi"])

    outlined = add_outline(body, P["outline"])

    # Subtle grounded shadow + delicate crimson blood pixel accent on marble beneath torso
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rectangle([9, 61, 54, 62], fill=P["shadow"])
    if frame_idx == 4:
        sd.rectangle([27, 61, 31, 62], fill=P["blood_dark"])
    else:
        sd.rectangle([25, 61, 33, 62], fill=P["blood_dark"])
        sd.rectangle([27, 60, 31, 61], fill=P["blood"])
    sh.alpha_composite(outlined)
    return sh


def render_surni_kneel_cry_frame(frame_idx: int, wedding: bool = False) -> Image.Image:
    """
    Renders 8-frame tragic kneel-and-weep sequence for Putri Surni facing RIGHT (64x64):
    f0 urgent pleading reach -> f1 braking -> f2 knees buckling halfway down ->
    f3 dropping onto knees -> f4 landed kneeling with first tear -> f5-f7 gentle sobbing loop.
    """
    if frame_idx == 0:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "crouch": 1, "lean": 5,
            "fl_x": 5, "bl_x": -4,
            "fa_ang": -20, "fa_len": 9,
            "ba_ang": -32, "reach_both": True,
            "flow": -6, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 1:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "oy": 1, "crouch": 3, "lean": 4,
            "fl_x": 4, "bl_x": -4,
            "fa_ang": -8, "fa_len": 9,
            "ba_ang": -20, "reach_both": True,
            "flow": -4, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 2:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 1, "oy": 4, "crouch": 6, "lean": 3,
            "fl_x": 3, "bl_x": -4,
            "fa_ang": 34, "fa_len": 7,
            "flow": -3, "skirt_flare": 3, "skirt_lift": 0,
        })

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = SURNI_WEDDING_PAL if wedding else SURNI_PAL
    tear = (208, 236, 255, 255)
    tear_hi = (242, 250, 255, 255)

    drop = -3 if frame_idx == 3 else 0
    sob = 1 if frame_idx == 5 else 0
    head_dip = 1 if frame_idx == 6 else 0

    cx = 32
    hip_y = 51 + drop + sob
    sh_x = cx + (2 if frame_idx == 3 else 1)
    sh_y = hip_y - 11
    head_x = sh_x + 1
    head_y = sh_y - 7 + head_dip

    # Flowing ponytail & shawl behind
    d.polygon([
        (head_x - 3, head_y - 3),
        (head_x - 1, head_y + 1),
        (head_x - 7, head_y + 8),
        (head_x - 9, head_y + 4),
    ], fill=P["hair"])
    d.polygon([
        (sh_x - 3, sh_y + 1),
        (sh_x + 1, sh_y + 3),
        (cx - 7, hip_y + 5),
        (cx - 10, hip_y + 1),
    ], fill=P["shawl_sh"])

    # Pooled batik skirt resting on marble floor (wider flare on initial drop f3)
    flare = 2 if frame_idx == 3 else 0
    d.polygon([
        (cx - 5, hip_y),
        (cx + 5, hip_y),
        (cx + 7 + flare, 62),
        (cx - 9 - flare, 62),
    ], fill=P["batik"])
    d.line([(cx - 8 - flare, 61), (cx + 6 + flare, 61)], fill=P["gold"], width=1)
    d.point((cx - 2, hip_y + 4), fill=P["gold_hi"])
    d.point((cx + 3, hip_y + 6), fill=P["gold_hi"])

    # Ivory kebaya & lavender shawl
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, hip_y], fill=P["kebaya"])
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, sh_y + 3], fill=P["shawl"])
    d.point((sh_x + 1, sh_y + 4), fill=P["gold"])

    # Hand lowering onto lap on drop (f3), then pressed weakly to chest (f4-f7)
    hand = (sh_x + 5, sh_y + 7) if frame_idx == 3 else (sh_x + 5, sh_y + 4 - sob)
    draw_poly_limb(d, (sh_x + 1, sh_y + 2), hand, 2.7, P["shawl"])
    d.rectangle([hand[0] - 1, hand[1] - 1, hand[0] + 1, hand[1] + 1], fill=P["skin"])

    # Head with glistening tears rolling progressively down cheek
    d.rectangle([sh_x - 1, sh_y - 2, sh_x + 1, sh_y], fill=P["skin_sh"])
    hx, hy = head_x, head_y
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["skin_sh"])
    d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
    d.point((hx + 1, hy + 2), fill=P["blush"])
    if frame_idx >= 4:
        tear_step = 0 if frame_idx == 4 else (frame_idx - 5) % 3
        d.point((hx + 2, hy + 1), fill=tear_hi)
        d.point((hx + 2, hy + 2 + tear_step), fill=tear)

    # Hair, 2 front side locks, gold hairpin
    d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["hair"])
    d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["hair_hi"], width=1)
    d.rectangle([hx - 2, hy - 4, hx - 1, hy + 4], fill=P["hair"])
    d.rectangle([hx + 3, hy - 4, hx + 4, hy + 3], fill=P["hair"])
    d.rectangle([hx - 5, hy - 7, hx - 3, hy - 6], fill=P["gold_hi"])
    if wedding:
        d.point((hx - 4, hy - 5), fill=P["jasmine"])
        d.point((hx - 5, hy - 4), fill=P["jasmine"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, cx - 9 - flare, cx + 8 + flare, 61)


def build_surni_sheets():
    # 22. surni_idle_battle (8 frames): Gentle petite breathing w/ blink & waving pastel shawl
    idle_frames = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = 1 if math.sin(phase) > 0.35 else 0
        wave = round(math.sin(phase) * 1.6)
        idle_frames.append(render_surni_frame({
            "crouch": b,
            "lean": 0,
            "fl_x": 3, "bl_x": -3,
            "fa_ang": 52 + math.sin(phase) * 4, "fa_len": 7,
            "flow": -2 + round(math.sin(phase - 0.5) * 1.5),
            "shawl_wave": wave,
            "blink": i == 5,
        }))
    save_sheet("surni_idle_battle", idle_frames)

    # 22b. surni_scuba_dance (16 frames): Smooth symmetrical left-right Cat Scuba / Juke Dance.
    save_sheet(
        "surni_scuba_dance",
        [render_surni_scuba_dance_frame(i) for i in range(16)],
    )

    # 22c. cat_scuba_bubble (16 frames, 80x64): Merged cloud thought bubble with dancing grey-white kitten.
    save_sheet(
        "cat_scuba_bubble",
        [render_cat_scuba_bubble_frame(i) for i in range(16)],
    )

    # 23. surni_run (8 frames): Graceful hurried run w/ billowing pastel shawl & trailing hair (ref_surni.png)
    run_strides = [(-6, 6), (-5, 5), (-1, 1), (4, -4), (6, -6), (5, -5), (1, -1), (-4, 4)]
    run_bobs = [0, 0, -1, -1, 0, 0, -1, -1]
    run_frames = []
    for i, (fl, bl) in enumerate(run_strides):
        phase = (i / 8.0) * math.pi * 2
        run_frames.append(render_surni_frame({
            "oy": run_bobs[i],
            "crouch": 1 if run_bobs[i] == 0 else 0,
            "lean": 3,
            "fl_x": fl, "bl_x": bl,
            "fa_ang": 48 + math.sin(phase) * 20, "fa_len": 7,
            "flow": -6 - round(math.sin(phase * 2) * 1.8),
            "shawl_wave": round(math.sin(phase) * 2.2),
            "skirt_flare": 2 + (1 if abs(fl) >= 5 else 0),
            "skirt_lift": 2,
        }))
    save_sheet("surni_run", run_frames)

    # 24. surni_down (6 frames): Tragic collapse & lying flat on floor with subtle crimson accents
    down_frames = [render_surni_down_frame(i) for i in range(6)]
    save_sheet("surni_down", down_frames)

    # 24b. surni_intercept (6 frames): Panicked lunge with arms flung wide open to shield/stop the strike
    intercept_strides = [(-5, 5), (-2, 3), (3, -3), (7, -6), (6, -5), (4, -4)]
    intercept_leans = [2, 4, 6, 8, 6, 5]
    intercept_arms = [20, -4, -22, -30, -24, -16]
    intercept_crouch = [1, 2, 3, 4, 4, 3]
    intercept_frames = []
    for i, (fl, bl) in enumerate(intercept_strides):
        intercept_frames.append(render_surni_intercept_frame({
            "ox": i - 1 if i <= 3 else (4 if i == 4 else 3),
            "oy": -1 if i in (1, 2) else 0,
            "crouch": intercept_crouch[i],
            "lean": intercept_leans[i],
            "fl_x": fl, "bl_x": bl,
            "fa_ang": intercept_arms[i], "fa_len": 8,
            "flow": -6 - (i % 2) * 2,
            "skirt_flare": 3 + (1 if i >= 3 else 0),
            "skirt_lift": 2 if i < 4 else 1,
        }))
    save_sheet("surni_intercept", intercept_frames)

    # 24c. surni_dying (6 frames): Supine wounded pose weakly lifting trembling arm -> falling limp motionless
    save_sheet("surni_dying", [render_surni_dying_frame(i) for i in range(6)])

    # 24d. surni_kneel_cry (8 frames): Pleading reach -> braking -> buckling -> kneeling -> weeping loop
    save_sheet("surni_kneel_cry", [render_surni_kneel_cry_frame(i) for i in range(8)])

    # 24d2. surni_stand_cry (8 frames): Standing reach -> pulling hands to chest -> weeping loop (Ending A)
    save_sheet("surni_stand_cry", [render_surni_stand_cry_frame(i) for i in range(8)])

    # 24e. Wedding gown variants for Ending D (white gold-embroidered kebaya & bridal skirt)
    # Anxious bride idle: hands clasped over her heart, nervous shallow breathing, trembling hem.
    wedding_idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = 1 if math.sin(phase) > 0.2 else 0
        wave = round(math.sin(phase) * 1.2)
        wedding_idle.append(render_surni_frame({
            "wedding": True,
            "anxious": True,
            "crouch": b,
            "lean": 0,
            "head_oy": 1 if b else 0,
            "fl_x": 3, "bl_x": -3,
            "fa_ang": 78, "fa_len": 4,
            "flow": -2 + round(math.sin(phase - 0.5) * 1.2),
            "shawl_wave": wave,
            "hem_wave": round(math.sin(phase * 2) * 1.2),
            "skirt_flare": 0,
            "blink": i == 5,
        }))
    save_sheet("surni_wedding_idle", wedding_idle)

    # 24e2. surni_wedding_scream (6 frames): panicked bridal warning shriek, both arms flung
    # forward toward Asep as she cries out "ASEP, MENGHINDAR!!".
    scream_specs = [
        {"ox": -1, "crouch": 1, "lean": -1, "fl_x": 3, "bl_x": -3, "fa_ang": 34, "fa_len": 7, "flow": -4, "tears": 1, "cry_mouth": True},
        {"ox": 1, "crouch": 1, "lean": 2, "fl_x": 4, "bl_x": -3, "fa_ang": -24, "fa_len": 9, "ba_ang": -38, "reach_both": True, "flow": -7, "tears": 1, "cry_mouth": True, "skirt_flare": 1},
        {"ox": 2, "crouch": 0, "lean": 5, "fl_x": 5, "bl_x": -3, "fa_ang": -40, "fa_len": 10, "ba_ang": -54, "reach_both": True, "flow": -9, "tears": 2, "cry_mouth": True, "skirt_flare": 2},
        {"ox": 2, "crouch": 1, "lean": 5, "fl_x": 5, "bl_x": -4, "fa_ang": -34, "fa_len": 10, "ba_ang": -50, "reach_both": True, "flow": -8, "tears": 2, "cry_mouth": True, "skirt_flare": 2},
        {"ox": 1, "crouch": 1, "lean": 4, "fl_x": 4, "bl_x": -4, "fa_ang": -30, "fa_len": 9, "ba_ang": -44, "reach_both": True, "flow": -7, "tears": 2, "cry_mouth": True, "skirt_flare": 1},
        {"ox": 0, "crouch": 2, "lean": 2, "fl_x": 3, "bl_x": -4, "fa_ang": -12, "fa_len": 8, "ba_ang": -26, "reach_both": True, "flow": -5, "tears": 1, "cry_mouth": True},
    ]
    scream_frames = []
    for p in scream_specs:
        scream_frames.append(render_surni_frame({
            "wedding": True,
            **p,
        }))
    save_sheet("surni_wedding_scream", scream_frames)

    wedding_run = []
    for i, (fl, bl) in enumerate(run_strides):
        phase = (i / 8.0) * math.pi * 2
        wedding_run.append(render_surni_frame({
            "wedding": True,
            "oy": run_bobs[i],
            "crouch": 1 if run_bobs[i] == 0 else 0,
            "lean": 3,
            "fl_x": fl, "bl_x": bl,
            "fa_ang": 48 + math.sin(phase) * 20, "fa_len": 7,
            "flow": -6 - round(math.sin(phase * 2) * 1.8),
            "shawl_wave": round(math.sin(phase) * 2.2),
            "skirt_flare": 2 + (1 if abs(fl) >= 5 else 0),
            "skirt_lift": 2,
        }))
    save_sheet("surni_wedding_run", wedding_run)

    save_sheet("surni_wedding_kneel_cry", [render_surni_kneel_cry_frame(i, wedding=True) for i in range(8)])


def render_surni_intercept_frame(pose: dict) -> Image.Image:
    """Renders Surni lunging forward with BOTH arms flung wide open to intercept the blade."""
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = SURNI_PAL

    cx = 31 + pose.get("ox", 0)
    cy = 62 + pose.get("oy", 0)
    crouch = pose.get("crouch", 1)
    lean = pose.get("lean", 3)
    hip_x = cx
    hip_y = cy - 16 + crouch
    sh_x = hip_x + lean
    sh_y = hip_y - 11
    head_x = sh_x + lean * 0.25
    head_y = sh_y - 7
    flow = pose.get("flow", -6)

    # Flowing ponytail & shawl trailing urgently behind
    d.polygon([
        (round(head_x - 3), round(head_y - 4)),
        (round(head_x - 1), round(head_y)),
        (round(head_x - 8 + flow), round(head_y + 7)),
        (round(head_x - 10 + flow), round(head_y + 3)),
    ], fill=P["hair"])
    d.polygon([
        (round(sh_x - 3), round(sh_y + 1)),
        (round(sh_x + 1), round(sh_y + 3)),
        (round(hip_x - 7 + flow * 1.1), round(hip_y + 6)),
        (round(hip_x - 10 + flow * 1.2), round(hip_y + 2)),
    ], fill=P["shawl_sh"])

    # Back arm stretched wide backward/upward in shielding gesture
    ba_hand = (sh_x - 7, sh_y - 1)
    draw_poly_limb(d, (sh_x - 2, sh_y + 2), ba_hand, 2.8, P["shawl_sh"])
    d.rectangle([round(ba_hand[0] - 1), round(ba_hand[1] - 1), round(ba_hand[0] + 1), round(ba_hand[1] + 1)], fill=P["skin_sh"])

    # Striding legs & skirt
    fl_x = cx + pose.get("fl_x", 4)
    bl_x = cx + pose.get("bl_x", -4)
    draw_poly_limb(d, (hip_x - 1, hip_y + 5), (bl_x, cy - 1), 3.2, P["batik_sh"])
    d.rectangle([round(bl_x - 2), round(cy - 2), round(bl_x + 2), round(cy)], fill=P["hair"])
    draw_poly_limb(d, (hip_x + 1, hip_y + 5), (fl_x, cy - 1), 3.2, P["batik_sh"])
    d.rectangle([round(fl_x - 2), round(cy - 2), round(fl_x + 2), round(cy)], fill=P["hair"])

    skirt_flare = pose.get("skirt_flare", 3)
    skirt_lift = pose.get("skirt_lift", 2)
    d.polygon([
        (round(hip_x - 4), round(hip_y)),
        (round(hip_x + 4), round(hip_y)),
        (round(hip_x + 5 + skirt_flare), round(cy - 3 - skirt_lift)),
        (round(hip_x - 6 - skirt_flare + flow * 0.3), round(cy - 3 - skirt_lift)),
    ], fill=P["batik"])
    d.line([(round(hip_x - 5 - skirt_flare + flow * 0.3), round(cy - 3 - skirt_lift)), (round(hip_x + 5 + skirt_flare), round(cy - 3 - skirt_lift))], fill=P["gold"], width=1)

    # Kebaya & shawl
    d.polygon([
        (round(sh_x - 4), round(sh_y)),
        (round(sh_x + 4), round(sh_y)),
        (round(hip_x + 4), round(hip_y)),
        (round(hip_x - 4), round(hip_y)),
    ], fill=P["kebaya"])
    d.rectangle([round(sh_x - 4), round(sh_y), round(sh_x + 4), round(sh_y + 3)], fill=P["shawl"])

    # Front arm flung wide forward to stop the strike
    fa_ang = math.radians(pose.get("fa_ang", -15))
    fa_len = pose.get("fa_len", 8)
    hand = (sh_x + 2 + math.cos(fa_ang) * fa_len, sh_y + 2 + math.sin(fa_ang) * fa_len)
    draw_poly_limb(d, (sh_x + 2, sh_y + 2), hand, 2.8, P["shawl"])
    d.rectangle([round(hand[0] - 1), round(hand[1] - 1), round(hand[0] + 1), round(hand[1] + 1)], fill=P["skin"])

    # Head with panicked wide eyes
    d.rectangle([round(sh_x - 1), round(sh_y - 2), round(sh_x + 1), round(sh_y)], fill=P["skin_sh"])
    hx, hy = round(head_x), round(head_y)
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["skin_sh"])
    d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
    d.point((hx + 2, hy + 2), fill=P["outline"])  # small gasped mouth
    d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["hair"])
    d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.rectangle([hx - 2, hy - 4, hx - 1, hy + 4], fill=P["hair"])
    d.rectangle([hx + 3, hy - 4, hx + 4, hy + 3], fill=P["hair"])
    d.rectangle([hx - 5, hy - 7, hx - 3, hy - 6], fill=P["gold_hi"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, round(cx - 8), round(cx + 8), 61)


def render_surni_dying_frame(frame_idx: int) -> Image.Image:
    """
    Renders 6-frame final moments of Surni lying on the marble floor (64x64):
    f0-f3 weakly lifting one trembling arm/hand upward toward Asep ->
    f4 arm falling halfway -> f5 arm resting limp & eyes closed motionless.
    """
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = SURNI_PAL

    # Base supine body matching surni_down frame 5 exactly
    d.polygon([(8, 60), (19, 56), (20, 62), (9, 62)], fill=P["hair"])
    d.line([(10, 59), (15, 58)], fill=P["hair_hi"], width=1)
    d.polygon([(14, 58), (28, 57), (29, 62), (12, 62)], fill=P["shawl_sh"])
    d.rectangle([49, 58, 53, 62], fill=P["batik_sh"])
    d.rectangle([34, 56, 49, 62], fill=P["batik"])
    d.line([(48, 56), (48, 61)], fill=P["gold"], width=1)
    d.point((38, 58), fill=P["gold_hi"])
    d.point((43, 60), fill=P["gold_hi"])
    d.rectangle([23, 55, 35, 62], fill=P["kebaya"])
    d.line([(24, 60), (34, 60)], fill=P["kebaya_sh"], width=1)
    d.rectangle([23, 55, 27, 60], fill=P["shawl"])
    d.rectangle([28, 56, 31, 59], fill=P["blood"])
    d.point((29, 57), fill=P["blood_dark"])

    # Trembling lifted arm -> limp drop
    hand_targets = [
        (28, 49),
        (27, 45),
        (28, 46),
        (30, 50),
        (32, 55),
        (33, 61),
    ]
    hx_t, hy_t = hand_targets[frame_idx]
    draw_poly_limb(d, (25, 58), (hx_t, hy_t), 2.5, P["shawl"])
    d.rectangle([hx_t - 1, hy_t - 1, hx_t + 1, hy_t + 1], fill=P["skin"])

    # Head: weakly half-open eye in f0..f3, closed peaceful eye in f4..f5
    d.rectangle([16, 55, 23, 61], fill=P["skin"])
    d.rectangle([17, 59, 23, 61], fill=P["skin_sh"])
    d.rectangle([13, 55, 17, 61], fill=P["hair"])
    d.rectangle([16, 54, 20, 56], fill=P["hair"])
    if frame_idx <= 3:
        d.point((19, 57), fill=P["outline"])
    else:
        d.line([(18, 57), (20, 57)], fill=P["outline"], width=1)
    d.point((20, 58), fill=P["blush"])
    d.rectangle([11, 59, 12, 60], fill=P["gold_hi"])

    outlined = add_outline(body, P["outline"])
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rectangle([9, 61, 54, 62], fill=P["shadow"])
    sd.rectangle([25, 61, 33, 62], fill=P["blood_dark"])
    sd.rectangle([27, 60, 31, 61], fill=P["blood"])
    sh.alpha_composite(outlined)
    return sh


def render_surni_kneel_cry_frame(frame_idx: int, wedding: bool = False) -> Image.Image:
    """
    Renders 8-frame tragic kneel-and-weep sequence for Putri Surni facing RIGHT (64x64):
    f0 urgent pleading reach -> f1 braking -> f2 knees buckling halfway down ->
    f3 dropping onto knees -> f4 landed kneeling with first tear -> f5-f7 gentle sobbing loop.
    """
    if frame_idx == 0:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "crouch": 1, "lean": 5,
            "fl_x": 5, "bl_x": -4,
            "fa_ang": -20, "fa_len": 9,
            "ba_ang": -32, "reach_both": True,
            "flow": -6, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 1:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 0, "oy": 1, "crouch": 3, "lean": 4,
            "fl_x": 4, "bl_x": -4,
            "fa_ang": -8, "fa_len": 9,
            "ba_ang": -20, "reach_both": True,
            "flow": -4, "skirt_flare": 2, "skirt_lift": 1,
        })

    if frame_idx == 2:
        return render_surni_frame({
            "wedding": wedding,
            "ox": 1, "oy": 4, "crouch": 6, "lean": 3,
            "fl_x": 3, "bl_x": -4,
            "fa_ang": 34, "fa_len": 7,
            "flow": -3, "skirt_flare": 3, "skirt_lift": 0,
        })

    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = SURNI_WEDDING_PAL if wedding else SURNI_PAL
    tear = (208, 236, 255, 255)
    tear_hi = (242, 250, 255, 255)

    drop = -3 if frame_idx == 3 else 0
    sob = 1 if frame_idx == 5 else 0
    head_dip = 1 if frame_idx == 6 else 0

    cx = 32
    hip_y = 51 + drop + sob
    sh_x = cx + (2 if frame_idx == 3 else 1)
    sh_y = hip_y - 11
    head_x = sh_x + 1
    head_y = sh_y - 7 + head_dip

    # Flowing ponytail & shawl behind
    d.polygon([
        (head_x - 3, head_y - 3),
        (head_x - 1, head_y + 1),
        (head_x - 7, head_y + 8),
        (head_x - 9, head_y + 4),
    ], fill=P["hair"])
    d.polygon([
        (sh_x - 3, sh_y + 1),
        (sh_x + 1, sh_y + 3),
        (cx - 7, hip_y + 5),
        (cx - 10, hip_y + 1),
    ], fill=P["shawl_sh"])

    # Pooled batik skirt resting on marble floor (wider flare on initial drop f3)
    flare = 2 if frame_idx == 3 else 0
    d.polygon([
        (cx - 5, hip_y),
        (cx + 5, hip_y),
        (cx + 7 + flare, 62),
        (cx - 9 - flare, 62),
    ], fill=P["batik"])
    d.line([(cx - 8 - flare, 61), (cx + 6 + flare, 61)], fill=P["gold"], width=1)
    d.point((cx - 2, hip_y + 4), fill=P["gold_hi"])
    d.point((cx + 3, hip_y + 6), fill=P["gold_hi"])

    # Ivory kebaya & lavender shawl
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, hip_y], fill=P["kebaya"])
    d.rectangle([sh_x - 4, sh_y, sh_x + 4, sh_y + 3], fill=P["shawl"])
    d.point((sh_x + 1, sh_y + 4), fill=P["gold"])

    # Hand lowering onto lap on drop (f3), then pressed weakly to chest (f4-f7)
    hand = (sh_x + 5, sh_y + 7) if frame_idx == 3 else (sh_x + 5, sh_y + 4 - sob)
    draw_poly_limb(d, (sh_x + 1, sh_y + 2), hand, 2.7, P["shawl"])
    d.rectangle([hand[0] - 1, hand[1] - 1, hand[0] + 1, hand[1] + 1], fill=P["skin"])

    # Head with glistening tears rolling progressively down cheek
    d.rectangle([sh_x - 1, sh_y - 2, sh_x + 1, sh_y], fill=P["skin_sh"])
    hx, hy = head_x, head_y
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["skin_sh"])
    d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
    d.point((hx + 1, hy + 2), fill=P["blush"])
    if frame_idx >= 4:
        tear_step = 0 if frame_idx == 4 else (frame_idx - 5) % 3
        d.point((hx + 2, hy + 1), fill=tear_hi)
        d.point((hx + 2, hy + 2 + tear_step), fill=tear)

    # Hair, 2 front side locks, gold hairpin
    d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["hair"])
    d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["hair_hi"], width=1)
    d.rectangle([hx - 2, hy - 4, hx - 1, hy + 4], fill=P["hair"])
    d.rectangle([hx + 3, hy - 4, hx + 4, hy + 3], fill=P["hair"])
    d.rectangle([hx - 5, hy - 7, hx - 3, hy - 6], fill=P["gold_hi"])
    if wedding:
        d.point((hx - 4, hy - 5), fill=P["jasmine"])
        d.point((hx - 5, hy - 4), fill=P["jasmine"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, cx - 9 - flare, cx + 8 + flare, 61)


def render_surni_stand_cry_frame(frame_idx: int) -> Image.Image:
    """
    Renders an 8-frame standing reach-and-weep sequence for Putri Surni facing RIGHT (64x64)
    for Ending A Balairung, using the proportional Surni rig throughout (no rigid box torso):
    f0-f1 plead with both hands out -> f2 pulls hands back -> f3-f4 clasp at the chest, first tear ->
    f5-f7 sobbing loop with soft shawl sway and glistening tears.
    """
    flow_sway = [0, 1, 1, 0, -1, 1, -1, 0][frame_idx % 8]
    stages = [
        # f0: urgent pleading reach, leaning toward Asep
        {"ox": 0, "crouch": 1, "lean": 5, "fl_x": 5, "bl_x": -4,
         "fa_ang": -20, "fa_len": 9, "ba_ang": -32, "reach_both": True,
         "flow": -6 + flow_sway, "skirt_flare": 2, "skirt_lift": 1},
        # f1: braking, hands still out, knees dipping
        {"ox": 0, "oy": 1, "crouch": 3, "lean": 4, "fl_x": 4, "bl_x": -4,
         "fa_ang": -6, "fa_len": 9, "ba_ang": -18, "reach_both": True,
         "flow": -4 + flow_sway, "skirt_flare": 2, "skirt_lift": 1},
        # f2: pulling both hands back toward her chest
        {"ox": 1, "crouch": 3, "lean": 2, "fl_x": 4, "bl_x": -3,
         "fa_ang": 54, "fa_len": 7, "ba_ang": 40, "reach_both": True,
         "flow": -3 + flow_sway, "skirt_flare": 1, "tears": 1},
        # f3: hands clasped over the chest, first glistening tear
        {"ox": 1, "crouch": 3, "lean": 1, "head_oy": 1, "fl_x": 4, "bl_x": -3,
         "fa_ang": 78, "fa_len": 6, "ba_ang": 62, "reach_both": True,
         "flow": -2 + flow_sway, "tears": 1, "cry_mouth": True},
        # f4: first sob, shoulders dropping
        {"ox": 1, "oy": 1, "crouch": 4, "lean": 1, "head_oy": 1, "fl_x": 4, "bl_x": -3,
         "fa_ang": 84, "fa_len": 6, "ba_ang": 64, "reach_both": True,
         "flow": -1 + flow_sway, "tears": 2, "cry_mouth": True},
        # f5: sob peak, head dipped, chest heaving
        {"ox": 1, "oy": 1, "crouch": 5, "lean": 0, "head_oy": 2, "fl_x": 4, "bl_x": -3,
         "fa_ang": 88, "fa_len": 6, "ba_ang": 68, "reach_both": True,
         "flow": 0 + flow_sway, "tears": 2, "cry_mouth": True},
        # f6: heavy sob settling
        {"ox": 1, "crouch": 4, "lean": 1, "head_oy": 2, "fl_x": 4, "bl_x": -3,
         "fa_ang": 82, "fa_len": 6, "ba_ang": 62, "reach_both": True,
         "flow": -1 + flow_sway, "tears": 3, "cry_mouth": True},
        # f7: loop back into a quieter, trembling sob
        {"ox": 1, "crouch": 4, "lean": 1, "head_oy": 1, "fl_x": 4, "bl_x": -3,
         "fa_ang": 86, "fa_len": 6, "ba_ang": 66, "reach_both": True,
         "flow": -2 + flow_sway, "tears": 1, "cry_mouth": True},
    ]
    return render_surni_frame(stages[frame_idx % 8])


# ------------------------------------------------------------------ NPC Rigs & Sheets (64x64)

NPC_PAL = {
    "outline": (16, 14, 24, 255),
    "pants": (42, 38, 44, 255),
    "pants_hi": (56, 51, 60, 255),
    "boots": (34, 26, 24, 255),
    # Warga (earth tones + iket kepala)
    "warga_shirt": (110, 94, 79, 255),
    "warga_shirt_hi": (133, 115, 96, 255),
    "warga_shirt_sh": (82, 68, 56, 255),
    "warga_skin": (196, 157, 126, 255),
    "warga_skin_sh": (163, 125, 96, 255),
    "warga_iket": (79, 59, 46, 255),
    "warga_iket_hi": (102, 78, 62, 255),
    # Penjaga (4-tone slate-steel Nusantara palace guard + bronze trim + steel helm + spear)
    "guard_tunic": (68, 74, 92, 255),
    "guard_tunic_hi": (94, 102, 126, 255),
    "guard_tunic_rim": (128, 138, 166, 255),
    "guard_tunic_sh": (44, 48, 62, 255),
    "guard_bronze": (172, 132, 68, 255),
    "guard_bronze_hi": (222, 182, 104, 255),
    "guard_pennant": (78, 122, 178, 255),
    "guard_skin": (204, 168, 136, 255),
    "guard_skin_sh": (162, 128, 98, 255),
    "guard_helm": (88, 94, 114, 255),
    "guard_helm_hi": (136, 144, 168, 255),
    "guard_belt": (84, 56, 38, 255),
    "spear_wood": (104, 68, 42, 255),
    "spear_wood_hi": (138, 92, 58, 255),
    "spear_tip": (184, 198, 218, 255),
    "spear_tip_hi": (244, 248, 255, 255),
    # Pelayan (petite muted cream-taupe kebaya + brown jarik + konde bun)
    "pelayan_kebaya": (158, 146, 131, 255),
    "pelayan_kebaya_hi": (181, 169, 153, 255),
    "pelayan_kebaya_sh": (125, 114, 101, 255),
    "pelayan_skirt": (89, 75, 69, 255),
    "pelayan_skirt_sh": (66, 55, 50, 255),
    "pelayan_trim": (146, 126, 98, 255),
    "pelayan_skin": (201, 169, 141, 255),
    "pelayan_skin_sh": (166, 135, 109, 255),
    "pelayan_hair": (36, 30, 36, 255),
    "pelayan_hair_hi": (61, 52, 64, 255),
    # Bangsawan (wedding noble guests: beskap/blangkon & kebaya/selendang + gold trim)
    "noble_skin": (222, 178, 140, 255),
    "noble_skin_hi": (244, 206, 168, 255),
    "noble_skin_sh": (182, 138, 104, 255),
    "noble_pria_beskap": (58, 46, 74, 255),
    "noble_pria_beskap_hi": (82, 68, 104, 255),
    "noble_pria_beskap_sh": (38, 30, 50, 255),
    "noble_pria_batik": (126, 74, 44, 255),
    "noble_pria_batik_hi": (162, 104, 62, 255),
    "noble_pria_batik_sh": (88, 48, 28, 255),
    "noble_pria_blangkon": (46, 36, 60, 255),
    "noble_pria_blangkon_hi": (74, 60, 92, 255),
    "noble_gold": (206, 160, 74, 255),
    "noble_gold_hi": (246, 210, 122, 255),
    "noble_gold_sh": (150, 108, 42, 255),
    "noble_wanita_kebaya": (150, 46, 78, 255),
    "noble_wanita_kebaya_hi": (192, 74, 108, 255),
    "noble_wanita_kebaya_sh": (104, 30, 54, 255),
    "noble_wanita_jarik": (74, 52, 70, 255),
    "noble_wanita_jarik_hi": (108, 78, 98, 255),
    "noble_wanita_jarik_sh": (50, 34, 48, 255),
    "noble_wanita_selendang": (222, 180, 96, 255),
    "noble_wanita_selendang_hi": (248, 216, 140, 255),
    "noble_wanita_hair": (30, 24, 34, 255),
    "noble_wanita_hair_hi": (60, 48, 66, 255),
    "noble_jasmine": (250, 248, 236, 255),
}


def render_warga_frame(bob: int, sway: int) -> Image.Image:
    """Renders a 64x64 frame of Warga / Pedagang facing RIGHT (~43px tall)."""
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = NPC_PAL

    cx, cy = 31, 62
    hip_x, hip_y = cx, cy - 17 + bob
    sh_x, sh_y = hip_x, hip_y - 13
    hx, hy = sh_x, sh_y - 7

    # Legs & sandals
    draw_poly_limb(d, (hip_x - 2, hip_y), (cx - 4, cy - 2), 3.6, P["pants"])
    d.rectangle([cx - 6, cy - 3, cx - 1, cy], fill=P["boots"])
    draw_poly_limb(d, (hip_x + 2, hip_y), (cx + 4, cy - 2), 3.8, P["pants_hi"])
    d.rectangle([cx + 2, cy - 3, cx + 7, cy], fill=P["boots"])

    # Back arm
    draw_poly_limb(d, (sh_x - 3, sh_y + 2), (sh_x - 5, hip_y + 2), 3.0, P["warga_shirt_sh"])
    d.rectangle([sh_x - 6, hip_y + 1, sh_x - 4, hip_y + 3], fill=P["warga_skin_sh"])

    # Earth-toned Nusantara shirt & waist cloth
    d.polygon([
        (sh_x - 5, sh_y), (sh_x + 5, sh_y),
        (hip_x + 5, hip_y + 2), (hip_x - 5, hip_y + 2),
    ], fill=P["warga_shirt"])
    d.line([(sh_x + 2, sh_y + 2), (hip_x + 2, hip_y - 2)], fill=P["warga_shirt_hi"], width=2)
    d.rectangle([hip_x - 5, hip_y - 1, hip_x + 5, hip_y + 2], fill=P["warga_shirt_sh"])

    # Front arm relaxed at side
    draw_poly_limb(d, (sh_x + 2, sh_y + 2), (sh_x + 4 + sway, hip_y + 3), 3.2, P["warga_shirt_hi"])
    d.rectangle([sh_x + 3 + sway, hip_y + 2, sh_x + 5 + sway, hip_y + 4], fill=P["warga_skin"])

    # Neck & head
    d.rectangle([sh_x - 1, sh_y - 2, sh_x + 2, sh_y], fill=P["warga_skin_sh"])
    d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["warga_skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["warga_skin_sh"])
    d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
    d.rectangle([hx + 4, hy - 1, hx + 5, hy], fill=P["outline"])

    # Iket kepala headband + small rear knot tail
    d.rectangle([hx - 5, hy - 8, hx + 5, hy - 4], fill=P["warga_iket"])
    d.line([(hx - 3, hy - 7), (hx + 3, hy - 7)], fill=P["warga_iket_hi"], width=1)
    d.rectangle([hx - 7 - sway, hy - 7, hx - 5, hy - 4], fill=P["warga_iket"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 21, 41, 61)


def render_penjaga_frame(bob: int, spear_shift: int, pose: dict | None = None) -> Image.Image:
    """
    Renders a high-detail 64x64 frame of Penjaga Istana facing RIGHT (~45px body + royal spear).
    Supports both standing guard idle and smooth 8-frame marching/escort walk via optional `pose`.
    """
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = NPC_PAL
    cfg = pose or {}

    cx = 30 + cfg.get("ox", 0)
    cy = 62 + cfg.get("oy", 0)
    hip_x = cx
    hip_y = cy - 17 + bob + cfg.get("crouch", 0)
    lean = cfg.get("lean", 0)
    sh_x = hip_x + lean
    sh_y = hip_y - 13
    hx, hy = round(sh_x + lean * 0.25), round(sh_y - 8)

    fl_x = cx + cfg.get("fl_x", 4)
    bl_x = cx + cfg.get("bl_x", -4)
    sway = cfg.get("sway", 0)
    march = cfg.get("march", False)

    # Guard legs & armored greaves/boots
    bk_x = (hip_x + bl_x) * 0.5 + (1 if bl_x < cx else 2)
    bk_y = (hip_y + cy) * 0.5
    draw_poly_limb(d, (hip_x - 2, hip_y), (bk_x, bk_y), 3.8, P["pants"])
    draw_poly_limb(d, (bk_x, bk_y), (bl_x, cy - 2), 3.6, P["pants"])
    d.rectangle([round(bl_x - 2), cy - 3, round(bl_x + 3), cy], fill=P["boots"])
    d.point((round(bk_x + 1), round(bk_y)), fill=P["guard_bronze"])

    # Back arm resting at hip / swinging while marching
    ba_x = sh_x - 5 - cfg.get("ba_swing", 0)
    ba_y = hip_y + 1
    draw_poly_limb(d, (sh_x - 3, sh_y + 2), (ba_x, ba_y), 3.2, P["guard_tunic_sh"])
    d.rectangle([round(ba_x - 1), round(ba_y - 1), round(ba_x + 1), round(ba_y + 1)], fill=P["guard_skin_sh"])

    # Front leg
    fk_x = (hip_x + fl_x) * 0.5 + (2 if fl_x > cx else 1)
    fk_y = (hip_y + cy) * 0.5
    draw_poly_limb(d, (hip_x + 2, hip_y), (fk_x, fk_y), 4.0, P["pants_hi"])
    draw_poly_limb(d, (fk_x, fk_y), (fl_x, cy - 2), 3.6, P["pants"])
    d.rectangle([round(fl_x - 2), cy - 3, round(fl_x + 3), cy], fill=P["boots"])
    d.point((round(fk_x + 1), round(fk_y)), fill=P["guard_bronze_hi"])

    # Waist tasset skirt (Nusantara royal palace guard)
    d.polygon([
        (round(hip_x - 5), round(hip_y)),
        (round(hip_x + 5), round(hip_y)),
        (round(hip_x + 6), round(hip_y + 6)),
        (round(hip_x - 6 - sway), round(hip_y + 6)),
    ], fill=P["guard_tunic_sh"])
    d.line([(round(hip_x - 5 - sway), round(hip_y + 5)), (round(hip_x + 5), round(hip_y + 5))], fill=P["guard_bronze"], width=1)

    # 4-tone Slate-Steel Guard Cuirass + Diagonal Leather Strap + Bronze Buckle
    d.polygon([
        (round(sh_x - 5), round(sh_y)), (round(sh_x + 5), round(sh_y)),
        (round(hip_x + 5), round(hip_y + 1)), (round(hip_x - 5), round(hip_y + 1)),
    ], fill=P["guard_tunic"])
    d.line([(round(sh_x - 4), round(sh_y + 1)), (round(hip_x - 4), round(hip_y - 1))], fill=P["guard_tunic_sh"], width=2)
    d.line([(round(sh_x + 2), round(sh_y + 1)), (round(hip_x + 2), round(hip_y - 1))], fill=P["guard_tunic_hi"], width=2)
    d.line([(round(sh_x + 4), round(sh_y + 1)), (round(hip_x + 4), round(hip_y - 2))], fill=P["guard_tunic_rim"], width=1)
    d.line([(round(sh_x - 4), round(sh_y + 2)), (round(hip_x + 4), round(hip_y - 2))], fill=P["guard_belt"], width=2)
    d.rectangle([round(hip_x - 5), round(hip_y - 2), round(hip_x + 5), round(hip_y + 1)], fill=P["guard_belt"])
    d.rectangle([round(hip_x), round(hip_y - 2), round(hip_x + 2), round(hip_y)], fill=P["guard_bronze_hi"])
    # Layered steel-bronze shoulder pauldron
    d.rectangle([round(sh_x - 6), round(sh_y - 1), round(sh_x), round(sh_y + 4)], fill=P["guard_helm"])
    d.rectangle([round(sh_x - 5), round(sh_y - 1), round(sh_x - 1), round(sh_y + 1)], fill=P["guard_helm_hi"])
    d.line([(round(sh_x - 6), round(sh_y + 3)), (round(sh_x), round(sh_y + 3))], fill=P["guard_bronze"], width=1)

    # Royal Palace Spear (upright at idle, angled forward at ready when marching)
    if march:
        hand = (sh_x + 5, sh_y + 6 + bob)
        sp_ang = math.radians(-38 + cfg.get("spear_tilt", 0))
        dx, dy = math.cos(sp_ang), math.sin(sp_ang)
        px, py = -dy, dx
        rear = (hand[0] - dx * 16, hand[1] - dy * 16)
        collar = (hand[0] + dx * 15, hand[1] + dy * 15)
        tip = (hand[0] + dx * 22, hand[1] + dy * 22)
        draw_poly_limb(d, rear, collar, 2.0, P["spear_wood"], P["spear_wood_hi"])
        draw_poly_limb(d, (collar[0] + px * 2.5, collar[1] + py * 2.5), (collar[0] - px * 2.5, collar[1] - py * 2.5), 1.8, P["guard_bronze_hi"])
        d.polygon([
            (round(collar[0] - dx * 2), round(collar[1] - dy * 2)),
            (round(collar[0] - dx * 5 - sway), round(collar[1] + 4)),
            (round(collar[0] - dx * 7 - sway), round(collar[1] + 2)),
        ], fill=P["guard_pennant"])
        d.polygon([
            (round(collar[0] + px * 2.2), round(collar[1] + py * 2.2)),
            (round(tip[0]), round(tip[1])),
            (round(collar[0] - px * 2.2), round(collar[1] - py * 2.2)),
        ], fill=P["spear_tip"])
        d.line([(round(collar[0]), round(collar[1])), (round(tip[0]), round(tip[1]))], fill=P["spear_tip_hi"], width=1)
    else:
        sx = cx + 9
        spear_top = 14 + spear_shift
        d.rectangle([sx - 1, spear_top, sx, cy], fill=P["spear_wood"])
        d.line([(sx, spear_top), (sx, cy - 2)], fill=P["spear_wood_hi"], width=1)
        d.rectangle([sx - 2, spear_top, sx + 2, spear_top + 1], fill=P["guard_bronze_hi"])
        d.polygon([
            (sx - 1, spear_top + 2),
            (sx - 5 - sway, spear_top + 6),
            (sx - 3 - sway, spear_top + 8),
            (sx - 1, spear_top + 4),
        ], fill=P["guard_pennant"])
        d.polygon([(sx, spear_top - 7), (sx + 2, spear_top), (sx - 2, spear_top)], fill=P["spear_tip"])
        d.line([(sx, spear_top - 6), (sx, spear_top - 1)], fill=P["spear_tip_hi"], width=1)
        hand = (sx - 1, sh_y + 6)

    # Front arm gripping spear shaft
    draw_poly_limb(d, (sh_x + 3, sh_y + 2), hand, 3.4, P["guard_tunic_hi"])
    d.rectangle([round(hand[0] - 1), round(hand[1] - 1), round(hand[0] + 2), round(hand[1] + 2)], fill=P["guard_skin"])

    # Free-arm grab lock on the prisoner's shoulder (Ending C arrest) — spear stays put
    if cfg.get("grab", False):
        ga_y = sh_y + 1 + cfg.get("grab_dy", 0)
        ga_x = sh_x + 13
        d.line([(sh_x + 4, sh_y + 2), (sh_x + 9, ga_y)], fill=P["guard_tunic_sh"], width=1)
        draw_poly_limb(d, (sh_x + 3, sh_y + 1), (ga_x, ga_y), 3.4, P["guard_tunic_hi"])
        d.rectangle([round(ga_x - 1), round(ga_y - 2), round(ga_x + 3), round(ga_y + 2)], fill=P["guard_skin"])
        d.point((round(ga_x + 4), round(ga_y - 1)), fill=P["guard_skin"])
        d.point((round(ga_x + 4), round(ga_y + 1)), fill=P["guard_skin_sh"])
        d.point((round(ga_x - 2), round(ga_y + 3)), fill=P["guard_skin_sh"])

    # Neck & head
    d.rectangle([round(sh_x - 1), round(sh_y - 2), round(sh_x + 2), round(sh_y)], fill=P["guard_skin_sh"])
    d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=P["guard_skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["guard_skin_sh"])
    if cfg.get("blink", False):
        d.line([(hx + 1, hy), (hx + 2, hy)], fill=P["outline"], width=1)
        d.line([(hx + 4, hy), (hx + 5, hy)], fill=P["outline"], width=1)
    else:
        d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
        d.rectangle([hx + 4, hy - 1, hx + 5, hy], fill=P["outline"])

    # Crested Steel Nusantara Palace Guard Helm w/ bronze brow trim & rim highlight
    d.rectangle([hx - 5, hy - 8, hx + 5, hy - 3], fill=P["guard_helm"])
    d.rectangle([hx - 5, hy - 5, hx - 3, hy], fill=P["guard_tunic_sh"])
    d.line([(hx - 3, hy - 7), (hx + 4, hy - 7)], fill=P["guard_helm_hi"], width=1)
    d.line([(hx - 5, hy - 3), (hx + 5, hy - 3)], fill=P["guard_bronze"], width=1)
    d.rectangle([hx - 2, hy - 10, hx + 2, hy - 8], fill=P["guard_bronze_hi"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, round(cx - 10), round(cx + 12), 61)


def render_penjaga_grab_frame(frame_idx: int) -> Image.Image:
    """
    4-frame (64x64) Ending C arrest grab: Penjaga Istana locks his free arm on Brama's
    shoulder while the royal spear stays in the other hand. Tension breathing loop only.
    """
    idx = max(0, min(3, frame_idx))
    tension = [
        {"grab_dy": 0, "bob": 0},
        {"grab_dy": -1, "bob": 0},
        {"grab_dy": 0, "bob": 1},
        {"grab_dy": 0, "bob": 0},
    ][idx]
    return render_penjaga_frame(
        tension["bob"], 0, {"grab": True, "lean": 1, "blink": idx == 2, **tension}
    )


def render_pelayan_frame(bob: int, sway: int) -> Image.Image:
    """Renders a 64x64 frame of Pelayan Istana facing RIGHT (petite ~40px tall matching Surni scale)."""
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = NPC_PAL

    cx, cy = 31, 62
    hip_x, hip_y = cx, cy - 16 + bob
    sh_x, sh_y = hip_x, hip_y - 11
    hx, hy = sh_x, sh_y - 7

    # Feet under brown jarik skirt
    d.rectangle([cx - 4, cy - 2, cx - 1, cy], fill=P["boots"])
    d.rectangle([cx + 1, cy - 2, cx + 4, cy], fill=P["boots"])

    # Brown jarik skirt with muted trim
    d.polygon([
        (hip_x - 4, hip_y), (hip_x + 4, hip_y),
        (hip_x + 5, cy - 2), (hip_x - 5 - sway, cy - 2),
    ], fill=P["pelayan_skirt"])
    d.line([(hip_x - 4, cy - 3), (hip_x + 4, cy - 3)], fill=P["pelayan_trim"], width=1)
    d.line([(hip_x - 3, hip_y + 3), (hip_x - 3, cy - 4)], fill=P["pelayan_skirt_sh"], width=1)

    # Muted cream-taupe kebaya torso
    d.polygon([
        (sh_x - 4, sh_y), (sh_x + 4, sh_y),
        (hip_x + 4, hip_y), (hip_x - 4, hip_y),
    ], fill=P["pelayan_kebaya"])
    d.line([(sh_x + 1, sh_y + 1), (hip_x + 1, hip_y - 1)], fill=P["pelayan_kebaya_hi"], width=1)
    d.line([(sh_x - 3, sh_y + 1), (hip_x - 3, hip_y - 1)], fill=P["pelayan_kebaya_sh"], width=1)

    # Polite clasped front arm
    hand = (sh_x + 4, hip_y - 2 + sway)
    draw_poly_limb(d, (sh_x + 1, sh_y + 2), hand, 2.8, P["pelayan_kebaya_hi"])
    d.rectangle([hand[0] - 1, hand[1] - 1, hand[0] + 1, hand[1] + 1], fill=P["pelayan_skin"])

    # Neck & head
    d.rectangle([sh_x - 1, sh_y - 2, sh_x + 1, sh_y], fill=P["pelayan_skin_sh"])
    d.rectangle([hx - 4, hy - 4, hx + 4, hy + 4], fill=P["pelayan_skin"])
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=P["pelayan_skin_sh"])
    d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])

    # Dark hair + traditional konde bun at back
    d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["pelayan_hair"])
    d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["pelayan_hair"])
    d.rectangle([hx - 7, hy - 7, hx - 4, hy - 3], fill=P["pelayan_hair"])
    d.line([(hx - 3, hy - 7), (hx + 2, hy - 7)], fill=P["pelayan_hair_hi"], width=1)
    d.point((hx - 5, hy - 6), fill=P["pelayan_trim"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 23, 39, 61)


def render_bangsawan_frame(variant: str, bob: int, sway: int, shock: float = 0.0) -> Image.Image:
    """
    Renders a 64x64 Nusantara noble wedding guest facing RIGHT (~45px tall).
    variant 'pria' = beskap + blangkon + batik sarung; 'wanita' = kebaya + selendang + sanggul.
    shock: 0.0 calm idle -> 1.0 recoiling in alarm (lean back, arms flung up, wide eyes).
    """
    W, H = 64, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = NPC_PAL
    pria = variant == "pria"
    r = max(0.0, min(1.0, shock))

    cx, cy = 31, 62
    lean = int(round(-3 * r))
    crouch = bob + int(round(1 * r))
    hip_x, hip_y = cx, cy - 17 + crouch
    sh_x = hip_x + lean
    sh_y = hip_y - 13
    hx = sh_x + int(round(-1 * r))
    hy = sh_y - 8 + int(round(-1 * r))

    skin = P["noble_skin"]
    skin_hi = P["noble_skin_hi"]
    skin_sh = P["noble_skin_sh"]
    if pria:
        chest, chest_hi, chest_sh = (
            P["noble_pria_beskap"], P["noble_pria_beskap_hi"], P["noble_pria_beskap_sh"]
        )
        lower, lower_hi, lower_sh = (
            P["noble_pria_batik"], P["noble_pria_batik_hi"], P["noble_pria_batik_sh"]
        )
    else:
        chest, chest_hi, chest_sh = (
            P["noble_wanita_kebaya"], P["noble_wanita_kebaya_hi"], P["noble_wanita_kebaya_sh"]
        )
        lower, lower_hi, lower_sh = (
            P["noble_wanita_jarik"], P["noble_wanita_jarik_hi"], P["noble_wanita_jarik_sh"]
        )

    # Legs & sandals
    draw_poly_limb(d, (hip_x - 2, hip_y), (cx - 4, cy - 2), 3.4, P["pants"])
    d.rectangle([cx - 6, cy - 3, cx - 1, cy], fill=P["boots"])
    draw_poly_limb(d, (hip_x + 2, hip_y), (cx + 4, cy - 2), 3.6, P["pants_hi"])
    d.rectangle([cx + 2, cy - 3, cx + 7, cy], fill=P["boots"])

    # Lower garment: shallow batik sarung (pria) or long jarik (wanita)
    if pria:
        d.polygon([
            (hip_x - 5, hip_y - 1), (hip_x + 5, hip_y - 1),
            (hip_x + 6, cy - 3), (hip_x - 6 - sway, cy - 3),
        ], fill=lower)
        d.line([(hip_x - 5, cy - 8), (hip_x + 6, cy - 8)], fill=lower_hi, width=1)
        d.line([(hip_x, hip_y), (hip_x, cy - 4)], fill=lower_sh, width=1)
    else:
        d.polygon([
            (hip_x - 5, hip_y - 1), (hip_x + 5, hip_y - 1),
            (hip_x + 7, cy - 2), (hip_x - 7 - sway, cy - 2),
        ], fill=lower)
        d.line([(hip_x - 6, cy - 3), (hip_x + 6, cy - 3)], fill=lower_hi, width=1)
        d.line([(hip_x - 2, hip_y + 2), (hip_x - 2, cy - 4)], fill=lower_sh, width=1)

    # Back arm: flung upward in alarm, otherwise resting at the side
    if r > 0.35:
        b_hand = (sh_x - 6, sh_y - 2 - int(2 * r))
        draw_poly_limb(d, (sh_x - 3, sh_y + 2), b_hand, 2.8, chest_sh)
        d.rectangle([b_hand[0] - 1, b_hand[1] - 1, b_hand[0] + 1, b_hand[1] + 1], fill=skin_sh)
    else:
        draw_poly_limb(d, (sh_x - 3, sh_y + 2), (sh_x - 5, hip_y + 2), 2.8, chest_sh)
        d.rectangle([sh_x - 6, hip_y + 1, sh_x - 4, hip_y + 3], fill=skin_sh)

    # Torso: beskap (pria) / kebaya (wanita)
    d.polygon([
        (sh_x - 5, sh_y), (sh_x + 5, sh_y),
        (hip_x + 5, hip_y + 1), (hip_x - 5, hip_y + 1),
    ], fill=chest)
    d.line([(sh_x + 2, sh_y + 1), (hip_x + 2, hip_y - 1)], fill=chest_hi, width=2)
    d.line([(sh_x - 4, sh_y + 1), (hip_x - 4, hip_y - 1)], fill=chest_sh, width=1)

    if pria:
        for by in range(sh_y + 3, hip_y - 1, 3):
            d.point((sh_x + 1, by), fill=P["noble_gold_hi"])
        d.rectangle([hip_x - 5, hip_y - 2, hip_x + 5, hip_y], fill=lower_sh)
        d.rectangle([hip_x - 1, hip_y - 2, hip_x + 1, hip_y], fill=P["noble_gold_hi"])
        d.line([(hip_x + 2, hip_y + 1), (hip_x + 5, hip_y + 4)], fill=P["noble_gold"], width=1)
    else:
        d.line([(sh_x - 4, sh_y + 1), (hip_x + 3, hip_y - 1)], fill=P["noble_wanita_selendang"], width=2)
        d.line([(sh_x - 3, sh_y + 1), (hip_x + 4, hip_y - 1)], fill=P["noble_wanita_selendang_hi"], width=1)
        d.line([(sh_x + 3, sh_y), (hip_x + 3, hip_y)], fill=P["noble_gold"], width=1)

    # Front arm: raised in alarm, resting on hip (pria), or clasped (wanita)
    if r > 0.35:
        f_hand = (sh_x + 7, sh_y - 2 - int(3 * r))
        draw_poly_limb(d, (sh_x + 2, sh_y + 2), f_hand, 3.0, chest_hi)
        d.rectangle([f_hand[0] - 1, f_hand[1] - 1, f_hand[0] + 1, f_hand[1] + 1], fill=skin)
    elif pria:
        f_hand = (sh_x + 4, hip_y - 1 + sway)
        draw_poly_limb(d, (sh_x + 2, sh_y + 2), f_hand, 3.0, chest_hi)
        d.rectangle([f_hand[0] - 1, f_hand[1] - 1, f_hand[0] + 1, f_hand[1] + 1], fill=skin)
    else:
        f_hand = (sh_x + 4, hip_y - 2 + sway)
        draw_poly_limb(d, (sh_x + 1, sh_y + 2), f_hand, 2.8, chest_hi)
        d.rectangle([f_hand[0] - 1, f_hand[1] - 1, f_hand[0] + 1, f_hand[1] + 1], fill=skin)

    # Neck & head
    d.rectangle([sh_x - 1, sh_y - 2, sh_x + 2, sh_y], fill=skin_sh)
    d.rectangle([hx - 4, hy - 4, hx + 5, hy + 4], fill=skin)
    d.rectangle([hx - 4, hy - 1, hx - 2, hy + 4], fill=skin_sh)
    d.point((hx - 3, hy - 3), fill=skin_hi)

    # Face: wide fear eyes + open mouth when recoiling
    if r > 0.5:
        d.rectangle([hx + 1, hy - 2, hx + 3, hy], fill=P["outline"])
        d.rectangle([hx + 5, hy - 2, hx + 6, hy], fill=P["outline"])
        d.rectangle([hx + 2, hy + 2, hx + 4, hy + 3], fill=P["outline"])
    else:
        d.rectangle([hx + 1, hy - 1, hx + 2, hy], fill=P["outline"])
        d.rectangle([hx + 4, hy - 1, hx + 5, hy], fill=P["outline"])

    if pria:
        # Blangkon headwrap with gold batik folds + rear mondholan knot
        d.rectangle([hx - 5, hy - 8, hx + 5, hy - 4], fill=P["noble_pria_blangkon"])
        d.line([(hx - 4, hy - 7), (hx + 4, hy - 7)], fill=P["noble_pria_blangkon_hi"], width=1)
        d.line([(hx - 3, hy - 5), (hx + 3, hy - 5)], fill=P["noble_gold"], width=1)
        d.rectangle([hx - 8 - sway, hy - 7, hx - 5, hy - 4], fill=P["noble_pria_blangkon"])
    else:
        # Sanggul bun + jasmine garland
        d.rectangle([hx - 5, hy - 8, hx + 4, hy - 4], fill=P["noble_wanita_hair"])
        d.rectangle([hx - 5, hy - 6, hx - 3, hy + 1], fill=P["noble_wanita_hair"])
        d.rectangle([hx - 8, hy - 8, hx - 5, hy - 4], fill=P["noble_wanita_hair"])
        d.line([(hx - 3, hy - 7), (hx + 3, hy - 7)], fill=P["noble_wanita_hair_hi"], width=1)
        d.point((hx - 7, hy - 6), fill=P["noble_jasmine"])
        d.point((hx - 5, hy - 8), fill=P["noble_jasmine"])
        d.point((hx - 8, hy - 5), fill=P["noble_jasmine"])

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 21, 41, 61)


def render_pengawal_elit_frame(pose: dict) -> Image.Image:
    """
    Renders a single 80x64 pixel-art frame of Pengawal Elit Brama facing RIGHT.
    Derived from ref_brama_helm.png + raw_pengawal_elit.png: crested iron-gold helm,
    deep maroon & charcoal Nusantara cuirass, gilded pauldrons, ornate spear w/ red tassel.
    """
    W, H = 80, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    P = ELIT_PAL

    cx = 35 + pose.get("ox", 0)
    cy = 62 + pose.get("oy", 0)
    crouch = pose.get("crouch", 0)
    lean = pose.get("lean", 0)
    hip_x = cx
    hip_y = cy - 17 + crouch
    sh_x = hip_x + lean
    sh_y = hip_y - 14
    hx = round(sh_x + pose.get("head_ox", lean * 0.25))
    hy = round(sh_y - 8 + pose.get("head_oy", 0))

    fl_x = cx + pose.get("fl_x", 6)
    fl_y = cy + pose.get("fl_y", 0)
    bl_x = cx + pose.get("bl_x", -6)
    bl_y = cy + pose.get("bl_y", 0)

    # Back leg
    bk_x = (hip_x + bl_x) * 0.5 + pose.get("bk_bend", 1)
    bk_y = (hip_y + bl_y) * 0.5
    draw_poly_limb(d, (hip_x - 2, hip_y), (bk_x, bk_y), 4.2, P["iron_sh"])
    draw_poly_limb(d, (bk_x, bk_y), (bl_x, bl_y - 2), 4.0, P["iron"])
    d.rectangle([round(bl_x - 2), round(bl_y - 3), round(bl_x + 3), round(bl_y)], fill=P["iron_hi"])
    d.point((round(bk_x + 1), round(bk_y)), fill=P["gold"])

    # Back arm gripping rear of spear shaft
    ba_ang = math.radians(pose.get("ba_ang", 135))
    ba_len = pose.get("ba_len", 10)
    ba_hand = (sh_x - 3 + math.cos(ba_ang) * ba_len, sh_y + 3 + math.sin(ba_ang) * ba_len)
    draw_poly_limb(d, (sh_x - 3, sh_y + 3), ba_hand, 3.6, P["armor_red_sh"])

    # Front leg
    fk_x = (hip_x + fl_x) * 0.5 + pose.get("fk_bend", 2)
    fk_y = (hip_y + fl_y) * 0.5
    draw_poly_limb(d, (hip_x + 2, hip_y), (fk_x, fk_y), 4.4, P["iron"])
    draw_poly_limb(d, (fk_x, fk_y), (fl_x, fl_y - 2), 4.0, P["iron_sh"])
    d.rectangle([round(fl_x - 2), round(fl_y - 3), round(fl_x + 3), round(fl_y)], fill=P["iron_hi"])
    d.point((round(fk_x + 1), round(fk_y)), fill=P["gold"])

    # Sturdy Maroon + Charcoal Nusantara Cuirass + Gold Trim
    torso_pts = [
        (round(sh_x - 6), round(sh_y)),
        (round(sh_x + 6), round(sh_y)),
        (round(hip_x + 5), round(hip_y + 2)),
        (round(hip_x - 5), round(hip_y + 2)),
    ]
    d.polygon(torso_pts, fill=P["armor_red"])
    d.rectangle([round(sh_x - 2), round(sh_y + 2), round(sh_x + 4), round(hip_y - 1)], fill=P["iron"])
    d.line([(round(sh_x - 2), round(sh_y + 2)), (round(sh_x + 4), round(sh_y + 2))], fill=P["gold"], width=1)
    d.point((round(sh_x + 1), round(sh_y + 5)), fill=P["gold_hi"])
    d.point((round(sh_x + 1), round(sh_y + 8)), fill=P["gold"])
    # Belt & tassets
    d.rectangle([round(hip_x - 5), round(hip_y - 1), round(hip_x + 5), round(hip_y + 1)], fill=P["gold"])
    d.rectangle([round(hip_x - 5), round(hip_y + 1), round(hip_x + 5), round(hip_y + 4)], fill=P["armor_red_sh"])
    d.line([(round(hip_x - 5), round(hip_y + 4)), (round(hip_x + 5), round(hip_y + 4))], fill=P["gold"], width=1)
    # Gilded pauldrons
    d.rectangle([round(sh_x - 7), round(sh_y - 1), round(sh_x - 2), round(sh_y + 3)], fill=P["gold"])
    d.rectangle([round(sh_x + 2), round(sh_y - 1), round(sh_x + 7), round(sh_y + 3)], fill=P["gold_hi"])

    # Closed Crested Iron-Gold Soldier Helmet
    d.rectangle([hx - 5, hy - 5, hx + 5, hy + 4], fill=P["iron_hi"])
    d.rectangle([hx - 5, hy - 5, hx - 2, hy + 4], fill=P["iron"])
    # Visor T-slit + gold rim
    d.rectangle([hx, hy - 2, hx + 5, hy], fill=P["outline"])
    d.rectangle([hx + 1, hy - 2, hx + 2, hy + 3], fill=P["outline"])
    d.line([(hx - 3, hy - 3), (hx + 5, hy - 3)], fill=P["gold"], width=1)
    # Curved gold/crimson crest plume
    d.rectangle([hx - 5, hy - 9, hx + 2, hy - 5], fill=P["gold"])
    d.rectangle([hx - 3, hy - 10, hx + 1, hy - 8], fill=P["gold_hi"])
    d.rectangle([hx - 7, hy - 7, hx - 4, hy - 4], fill=P["tassel"])

    # Front arm + Ornate Nusantara Royal Spear w/ Crimson Tassel
    fa_ang = math.radians(pose.get("fa_ang", 25))
    fa_len = pose.get("fa_len", 10)
    fa_hand = (sh_x + 3 + math.cos(fa_ang) * fa_len, sh_y + 3 + math.sin(fa_ang) * fa_len)

    if pose.get("spear_visible", True):
        sp_ang = math.radians(pose.get("spear_ang", -32))
        dx, dy = math.cos(sp_ang), math.sin(sp_ang)
        px, py = -dy, dx
        rear = (fa_hand[0] - dx * 16, fa_hand[1] - dy * 16)
        collar = (fa_hand[0] + dx * 12, fa_hand[1] + dy * 12)
        tip = (fa_hand[0] + dx * 20, fa_hand[1] + dy * 20)
        draw_poly_limb(d, rear, collar, 2.2, P["wood"], P["wood_hi"])
        # Gold winged spear collar
        c1 = (collar[0] + px * 3.5, collar[1] + py * 3.5)
        c2 = (collar[0] - px * 3.5, collar[1] - py * 3.5)
        draw_poly_limb(d, c1, c2, 2.0, P["gold_hi"])
        # Crimson tassel waving under collar
        tw = pose.get("tassel_wave", 0)
        tassel_pts = [
            (round(collar[0] - dx * 2), round(collar[1] - dy * 2)),
            (round(collar[0] - dx * 4 + tw), round(collar[1] + 5)),
            (round(collar[0] - dx * 6 + tw), round(collar[1] + 4)),
        ]
        d.polygon(tassel_pts, fill=P["tassel"])
        d.point((round(collar[0] - dx * 3), round(collar[1] + 2)), fill=P["tassel_hi"])
        # Steel spearhead
        head_pts = [
            (round(collar[0] + px * 2.4), round(collar[1] + py * 2.4)),
            (round(tip[0]), round(tip[1])),
            (round(collar[0] - px * 2.4), round(collar[1] - py * 2.4)),
        ]
        d.polygon(head_pts, fill=P["blade"])
        d.line([(round(collar[0]), round(collar[1])), (round(tip[0]), round(tip[1]))], fill=P["blade_hi"], width=1)

    draw_poly_limb(d, (sh_x + 3, sh_y + 3), fa_hand, 3.8, P["armor_red_hi"])
    d.rectangle([round(fa_hand[0] - 2), round(fa_hand[1] - 2), round(fa_hand[0] + 2), round(fa_hand[1] + 2)], fill=P["gold"])

    outlined = add_outline(body, P["outline"])
    for sm in pose.get("smears", []):
        draw_smear_arc(outlined, *sm)
    return add_ground_shadow(outlined, round(cx - 12), round(cx + 12), 61)


def build_pengawal_elit_sheets():
    # pengawal_elit_idle (8 frames): Disciplined spearman breathing & crimson tassel wave
    idle = []
    for i in range(8):
        phase = (i / 8.0) * math.pi * 2
        b = 1 if math.sin(phase) > 0.3 else 0
        idle.append(render_pengawal_elit_frame({
            "crouch": 1 + b, "lean": 1,
            "fl_x": 6, "bl_x": -6,
            "fa_ang": 25 + math.sin(phase) * 3, "fa_len": 10,
            "ba_ang": 135 - math.sin(phase) * 2, "ba_len": 9,
            "spear_ang": -30 + math.sin(phase) * 2.5,
            "tassel_wave": round(math.sin(phase) * 1.8),
        }))
    save_sheet("pengawal_elit_idle", idle)

    # pengawal_elit_windup (8 frames): Spear pull-back anticipation coil
    windup = []
    for i in range(8):
        raw = i / 7.0
        # Ease-in anticipation: hold the guard a beat, then coil back sharply.
        u = raw ** 1.35
        # Crimson tassel whips out as the spear is wrenched back.
        whip = math.sin(raw * math.pi * 2.0) * (1.0 - raw) * 1.6
        windup.append(render_pengawal_elit_frame({
            "ox": round(-4 * u),
            "crouch": round(1 + 5 * u),
            "lean": round(1 - 5 * u),
            "fl_x": round(6 + 2 * u), "bl_x": round(-6 - 4 * u),
            "fa_ang": 25 + 125 * u, "fa_len": 10 - 2 * u,
            "ba_ang": 135 + 25 * u, "ba_len": 9,
            "spear_ang": -30 + 30 * u,
            "tassel_wave": round(-2 * u + whip),
        }))
    save_sheet("pengawal_elit_windup", windup)

    # pengawal_elit_thrust (8 frames): Explosive forward spear lunge w/ steel-gold thrust smear
    thrust = [
        {"ox": -5, "crouch": 6, "lean": 2, "fl_x": 8, "bl_x": -10, "fa_ang": 140, "fa_len": 9, "spear_ang": 0, "tassel_wave": -2},
        {"ox": 2, "crouch": 6, "lean": 8, "fl_x": 12, "bl_x": -11, "fa_ang": 4, "fa_len": 11, "spear_ang": 0, "tassel_wave": -4,
         "smears": [(54, 41, 20, 6, -24, 24, 9, (242, 204, 116, 235), (255, 255, 255, 255))]},
        {"ox": 4, "crouch": 6, "lean": 10, "fl_x": 13, "bl_x": -12, "fa_ang": 0, "fa_len": 12, "spear_ang": 0, "tassel_wave": -5,
         "smears": [
             (56, 41, 20, 7, -22, 22, 10, (218, 230, 248, 240), (255, 255, 255, 255)),
             (54, 41, 16, 5, -18, 18, 5, (242, 204, 116, 210), (255, 255, 255, 240)),
         ]},
        {"ox": 4, "crouch": 6, "lean": 9, "fl_x": 13, "bl_x": -12, "fa_ang": 2, "fa_len": 12, "spear_ang": 2, "tassel_wave": -4,
         "smears": [(56, 41, 18, 5, -18, 18, 5, (218, 230, 248, 140), (255, 255, 255, 190))]},
        {"ox": 3, "crouch": 5, "lean": 7, "fl_x": 11, "bl_x": -10, "fa_ang": 8, "fa_len": 11, "spear_ang": -4, "tassel_wave": -3,
         "smears": [(52, 41, 12, 4, -14, 14, 3, (218, 230, 248, 90), (255, 255, 255, 130))]},
        {"ox": 2, "crouch": 4, "lean": 5, "fl_x": 10, "bl_x": -8, "fa_ang": 15, "fa_len": 10, "spear_ang": -12, "tassel_wave": -2},
        {"ox": 1, "crouch": 2, "lean": 3, "fl_x": 8, "bl_x": -7, "fa_ang": 20, "fa_len": 10, "spear_ang": -22, "tassel_wave": -1},
        {"ox": 0, "crouch": 1, "lean": 1, "fl_x": 6, "bl_x": -6, "fa_ang": 25, "fa_len": 10, "spear_ang": -30, "tassel_wave": 0},
    ]
    save_sheet("pengawal_elit_thrust", [render_pengawal_elit_frame(p) for p in thrust])

    # pengawal_elit_stagger (6 frames): Knocked back & wide open after parry
    stagger = [
        {"ox": -5, "crouch": 2, "lean": -6, "fl_x": 4, "bl_x": -8, "fa_ang": -45, "fa_len": 10, "spear_ang": -78, "tassel_wave": 3},
        {"ox": -7, "crouch": 3, "lean": -8, "fl_x": 3, "bl_x": -9, "fa_ang": -52, "fa_len": 10, "spear_ang": -86, "tassel_wave": 4},
        {"ox": -6, "crouch": 4, "lean": -7, "fl_x": 4, "bl_x": -8, "fa_ang": -38, "fa_len": 10, "spear_ang": -72, "tassel_wave": 3},
        {"ox": -4, "crouch": 3, "lean": -4, "fl_x": 5, "bl_x": -7, "fa_ang": -18, "fa_len": 10, "spear_ang": -56, "tassel_wave": 1},
        {"ox": -2, "crouch": 2, "lean": -2, "fl_x": 6, "bl_x": -6, "fa_ang": 4, "fa_len": 10, "spear_ang": -42, "tassel_wave": 0},
        {"ox": 0, "crouch": 1, "lean": 0, "fl_x": 6, "bl_x": -6, "fa_ang": 20, "fa_len": 10, "spear_ang": -32, "tassel_wave": 0},
    ]
    save_sheet("pengawal_elit_stagger", [render_pengawal_elit_frame(p) for p in stagger])

    # pengawal_elit_down (5 frames): Defeated kneel-collapse on corridor floor (f4 = defeated kneel)
    down = [
        {"ox": -4, "crouch": 4, "lean": -5, "fl_x": 4, "bl_x": -7, "fa_ang": -30, "fa_len": 10, "spear_ang": -65, "tassel_wave": 3},
        {"ox": -5, "crouch": 8, "lean": -2, "fl_x": 5, "bl_x": -6, "fa_ang": 20, "fa_len": 9, "spear_ang": -20, "tassel_wave": 1},
        {"ox": -4, "crouch": 12, "lean": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 55, "fa_len": 9, "spear_ang": 18, "tassel_wave": 0},
        {"ox": -3, "crouch": 15, "lean": 5, "head_oy": 2, "fl_x": 6, "bl_x": -6, "fa_ang": 78, "fa_len": 8, "spear_visible": False},
        {"ox": -3, "crouch": 16, "lean": 6, "head_oy": 3, "fl_x": 6, "bl_x": -6, "fa_ang": 82, "fa_len": 8, "spear_visible": False},
    ]
    save_sheet("pengawal_elit_down", [render_pengawal_elit_frame(p) for p in down])

    # pengawal_elit_walk (8 frames): Disciplined heavy armored escort march for Ending C arrest
    walk_strides = [(-6, 6), (-4, 4), (-1, 1), (4, -4), (6, -6), (4, -4), (1, -1), (-4, 4)]
    walk_frames = []
    for i, (fl, bl) in enumerate(walk_strides):
        phase = (i / 8.0) * math.pi * 2
        bob = 1 if i in (1, 5) else 0
        walk_frames.append(render_pengawal_elit_frame({
            "crouch": 1 + bob,
            "lean": 2,
            "fl_x": fl, "bl_x": bl,
            "fa_ang": 22 + math.sin(phase) * 4, "fa_len": 10,
            "ba_ang": 136 - math.sin(phase) * 4, "ba_len": 9,
            "spear_ang": -28 + math.sin(phase) * 3,
            "tassel_wave": round(-2 + math.sin(phase * 2) * 1.6),
        }))
    save_sheet("pengawal_elit_walk", walk_frames)


def render_asep_surni_reunion_frame(frame_idx: int) -> Image.Image:
    """
    Renders 10-frame Ending C True Happy Ending reunion sprite sheet (96x64):
    Unarmed Asep on the left, Putri Surni steps in from the right (f0-f2), clasps hands (f3-f4),
    then a warm relieved embrace (f5-f9) with shawl & batik swaying in the dawn breeze.
    """
    W, H = 96, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    AP = ASEP_PAL
    SP = SURNI_PAL

    phase = (frame_idx / 10.0) * math.pi * 2
    breeze = round(math.sin(phase) * 2.0)
    breath = 1 if frame_idx in (6, 7) else 0

    # --- Asep on left (facing right, unarmed)
    a_cx = 36 + (1 if frame_idx >= 5 else 0)
    cy = 62
    a_hip_x = a_cx
    a_hip_y = cy - 17 + breath
    a_lean = 1 if frame_idx < 4 else 2
    a_sh_x = a_hip_x + a_lean
    a_sh_y = a_hip_y - 13
    a_hx = a_sh_x + (1 if frame_idx >= 4 else 0)
    a_hy = a_sh_y - 8 + (1 if frame_idx >= 5 else 0)

    draw_poly_limb(d, (a_hip_x - 2, a_hip_y), (a_cx - 4, cy - 2), 3.6, AP["pants"])
    d.rectangle([a_cx - 6, cy - 3, a_cx - 1, cy], fill=AP["boots"])
    draw_poly_limb(d, (a_hip_x + 2, a_hip_y), (a_cx + 5, cy - 2), 3.8, AP["pants_hi"])
    d.rectangle([a_cx + 3, cy - 3, a_cx + 8, cy], fill=AP["boots"])

    d.polygon([
        (a_hip_x - 5, a_hip_y - 2), (a_hip_x + 5, a_hip_y - 2),
        (a_hip_x + 6, a_hip_y + 7), (a_hip_x - 6 + breeze, a_hip_y + 7),
    ], fill=AP["batik"])
    d.line([(a_hip_x + 1, a_hip_y), (a_hip_x + 3, a_hip_y + 5)], fill=AP["batik_hi"], width=2)
    for dx, dy in ((-2, 2), (2, 2), (0, 4)):
        d.point((a_hip_x + dx, a_hip_y + dy), fill=AP["batik_dot"])
    d.rectangle([a_hip_x - 5, a_hip_y - 2, a_hip_x + 5, a_hip_y], fill=AP["sash"])
    d.polygon([
        (a_hip_x - 1, a_hip_y), (a_hip_x + 1, a_hip_y),
        (a_hip_x - 1 + breeze, a_hip_y + 8), (a_hip_x - 3 + breeze, a_hip_y + 7),
    ], fill=AP["sash"])

    d.polygon([
        (a_sh_x - 4, a_sh_y), (a_sh_x + 5, a_sh_y),
        (a_hip_x + 4, a_hip_y - 1), (a_hip_x - 4, a_hip_y - 1),
    ], fill=AP["tunic"])
    d.line([(a_sh_x - 3, a_sh_y + 1), (a_hip_x - 3, a_hip_y - 2)], fill=AP["tunic_sh"], width=2)
    d.line([(a_sh_x + 2, a_sh_y + 2), (a_hip_x + 2, a_hip_y - 2)], fill=AP["tunic_hi"], width=2)
    d.line([(a_sh_x - 3, a_sh_y + 2), (a_hip_x + 3, a_hip_y - 3)], fill=AP["leather"], width=2)
    d.rectangle([a_sh_x, a_sh_y + 5, a_sh_x + 1, a_sh_y + 6], fill=AP["buckle"])
    d.rectangle([a_sh_x - 5, a_sh_y - 1, a_sh_x + 1, a_sh_y + 4], fill=AP["leather"])
    d.rectangle([a_sh_x - 4, a_sh_y - 1, a_sh_x, a_sh_y + 1], fill=AP["leather_hi"])

    d.rectangle([a_sh_x - 1, a_sh_y - 3, a_sh_x + 2, a_sh_y], fill=AP["skin_sh"])
    d.rectangle([a_hx - 4, a_hy - 5, a_hx + 5, a_hy + 4], fill=AP["skin"])
    d.rectangle([a_hx - 4, a_hy - 2, a_hx - 2, a_hy + 4], fill=AP["skin_sh"])
    d.rectangle([a_hx - 5, a_hy - 9, a_hx + 5, a_hy - 4], fill=AP["hair"])
    d.rectangle([a_hx - 6, a_hy - 7, a_hx - 3, a_hy + 1], fill=AP["hair"])
    d.rectangle([a_hx - 4, a_hy - 11, a_hx - 1, a_hy - 8], fill=AP["hair"])
    d.rectangle([a_hx + 1, a_hy - 11, a_hx + 4, a_hy - 8], fill=AP["hair"])
    d.point((a_hx - 2, a_hy - 9), fill=AP["hair_hi"])
    d.point((a_hx + 2, a_hy - 9), fill=AP["hair_hi"])
    # Asep glasses + warm relieved gaze/smile
    d.rectangle([a_hx - 1, a_hy - 3, a_hx + 5, a_hy + 1], fill=AP["glass_frame"])
    d.rectangle([a_hx, a_hy - 2, a_hx + 1, a_hy], fill=AP["glass_lens"])
    d.rectangle([a_hx + 3, a_hy - 2, a_hx + 4, a_hy], fill=AP["glass_lens"])
    d.line([(a_hx - 4, a_hy - 2), (a_hx - 1, a_hy - 2)], fill=AP["glass_frame"], width=1)
    if frame_idx >= 5:
        d.point((a_hx + 3, a_hy + 2), fill=AP["skin_sh"])  # gentle relieved smile

    # --- Putri Surni on right (facing LEFT toward Asep)
    s_offsets = [62, 57, 52, 49, 47, 46, 46, 46, 46, 46]
    s_cx = s_offsets[frame_idx]
    s_bob = -1 if frame_idx in (0, 2) else 0
    s_hip_x = s_cx
    s_hip_y = cy - 16 + s_bob + breath
    s_lean = -1 if frame_idx < 3 else (-2 if frame_idx < 5 else -3)
    s_sh_x = s_hip_x + s_lean
    s_sh_y = s_hip_y - 11
    s_hx = s_sh_x - (1 if frame_idx >= 5 else 0)
    s_hy = s_sh_y - 7

    d.polygon([
        (s_hx + 3, s_hy - 4), (s_hx + 1, s_hy),
        (s_hx + 7 - breeze, s_hy + 9), (s_hx + 10 - breeze, s_hy + 4),
    ], fill=SP["hair"])
    d.line([(s_hx + 4, s_hy - 2), (s_hx + 8 - breeze, s_hy + 4)], fill=SP["hair_hi"], width=1)
    d.polygon([
        (s_sh_x + 3, s_sh_y + 1), (s_sh_x - 1, s_sh_y + 3),
        (s_hip_x + 5 - breeze, s_hip_y + 9 + breath),
        (s_hip_x + 12 - breeze * 1.4, s_hip_y + 5 - breath),
        (s_hip_x + 8 - breeze, s_hip_y + 1),
    ], fill=SP["shawl"])
    d.line([(s_sh_x + 2, s_sh_y + 2), (s_hip_x + 10 - breeze * 1.2, s_hip_y + 5)], fill=SP["shawl_hi"], width=1)

    d.rectangle([s_cx - 4, cy - 2, s_cx, cy], fill=SP["gold_hi"])
    d.rectangle([s_cx + 1, cy - 2, s_cx + 5, cy], fill=SP["gold"])
    d.polygon([
        (s_hip_x - 4, s_hip_y), (s_hip_x + 4, s_hip_y),
        (s_hip_x + 6 - breeze * 0.4, cy - 3), (s_hip_x - 5, cy - 3),
    ], fill=SP["batik"])
    d.line([(s_hip_x + 3, s_hip_y + 1), (s_hip_x + 5 - breeze * 0.3, cy - 4)], fill=SP["batik_sh"], width=2)
    d.line([(s_hip_x - 2, s_hip_y + 1), (s_hip_x - 3, cy - 4)], fill=SP["batik_hi"], width=1)
    d.line([(s_hip_x - 5, cy - 3), (s_hip_x + 6 - breeze * 0.4, cy - 3)], fill=SP["gold"], width=1)
    for dx, dy in ((-2, 3), (1, 4), (-1, 7), (2, 8), (-2, 10)):
        d.point((s_hip_x + dx, s_hip_y + dy), fill=SP["gold_hi"])

    d.polygon([
        (s_sh_x - 4, s_sh_y), (s_sh_x + 4, s_sh_y),
        (s_hip_x + 4, s_hip_y + 2), (s_hip_x - 4, s_hip_y + 2),
    ], fill=SP["kebaya"])
    d.line([(s_sh_x - 2, s_sh_y + 1), (s_hip_x - 2, s_hip_y)], fill=SP["kebaya_hi"], width=1)
    d.rectangle([s_sh_x - 2, s_sh_y + 2, s_sh_x, s_sh_y + 4], fill=SP["gold_hi"])
    d.rectangle([s_sh_x - 4, s_sh_y, s_sh_x + 4, s_sh_y + 3], fill=SP["shawl"])

    d.rectangle([s_sh_x - 1, s_sh_y - 2, s_sh_x + 1, s_sh_y], fill=SP["skin_sh"])
    d.rectangle([s_hx - 4, s_hy - 4, s_hx + 4, s_hy + 4], fill=SP["skin"])
    d.rectangle([s_hx + 2, s_hy - 1, s_hx + 4, s_hy + 4], fill=SP["skin_sh"])
    if frame_idx >= 5:
        d.line([(s_hx - 2, s_hy), (s_hx - 1, s_hy)], fill=SP["outline"], width=1)
    else:
        d.rectangle([s_hx - 2, s_hy - 1, s_hx - 1, s_hy], fill=SP["outline"])
    d.rectangle([s_hx - 2, s_hy + 1, s_hx - 1, s_hy + 2], fill=SP["blush"])
    d.rectangle([s_hx - 4, s_hy - 8, s_hx + 5, s_hy - 4], fill=SP["hair"])
    d.rectangle([s_hx + 3, s_hy - 6, s_hx + 5, s_hy + 1], fill=SP["hair"])
    d.line([(s_hx - 2, s_hy - 7), (s_hx + 3, s_hy - 7)], fill=SP["hair_hi"], width=1)
    d.rectangle([s_hx + 1, s_hy - 4, s_hx + 2, s_hy + 4], fill=SP["hair"])
    d.rectangle([s_hx - 4, s_hy - 4, s_hx - 3, s_hy + 3], fill=SP["hair"])
    d.rectangle([s_hx + 3, s_hy - 9, s_hx + 6, s_hy - 6], fill=SP["gold"])
    d.point((s_hx + 5, s_hy - 9), fill=SP["gold_hi"])

    if frame_idx >= 4:
        # Asep's far arm wrapping warmly around Surni's far shoulder
        draw_poly_limb(d, (a_sh_x + 4, a_sh_y + 2), (s_sh_x + 2, s_sh_y + 3 + breath), 2.8, AP["tunic_sh"])

    s_hand = (s_sh_x - 7, s_sh_y + 5) if frame_idx < 3 else (a_sh_x + 2, a_sh_y + 6 + breath)
    draw_poly_limb(d, (s_sh_x - 1, s_sh_y + 2), s_hand, 2.8, SP["kebaya_hi"])
    d.rectangle([round(s_hand[0] - 1), round(s_hand[1] - 1), round(s_hand[0] + 1), round(s_hand[1] + 1)], fill=SP["skin"])

    if frame_idx < 3:
        a_hand = (a_sh_x + 6, a_sh_y + 8)
    elif frame_idx < 5:
        a_hand = (s_sh_x - 2, s_sh_y + 5)
    else:
        a_hand = (s_sh_x + 3, s_sh_y + 4 + breath)
    draw_poly_limb(d, (a_sh_x + 2, a_sh_y + 2), a_hand, 3.4, AP["tunic_hi"])
    d.rectangle([round(a_hand[0] - 1), round(a_hand[1] - 1), round(a_hand[0] + 2), round(a_hand[1] + 2)], fill=AP["skin"])

    if frame_idx >= 5:
        # Subtle warm golden dawn rim-light on shoulders & hair
        d.point((a_hx + 4, a_hy - 8), fill=SP["gold_hi"])
        d.point((s_hx - 3, s_hy - 7), fill=SP["gold_hi"])

    outlined = add_outline(body, AP["outline"])
    return add_ground_shadow(outlined, 25, 66, 61)


# Surni's approach offsets: polite gap -> closing distance -> reaching -> clasped -> embracing.
DAWN_ROMANCE_S_OFFS = [64, 61, 58, 55, 52, 50, 48, 47, 46, 46, 46, 46]


def render_asep_surni_dawn_romance_frame(frame_idx: int) -> Image.Image:
    """
    12-frame (96x64) Ending C "Hapus Jarak" choreography on Teras Fajar:
    f0-f2 Surni steps in from a polite gap -> f3-f4 she reaches for his hand while Asep flusters
    -> f5-f6 hands clasp -> f7-f9 Asep answers the grip and pulls her into a warm embrace
    -> f10-f11 soft breathing loop with shawl & batik swaying in the dawn breeze.
    """
    W, H = 96, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    AP = ASEP_PAL
    SP = SURNI_PAL

    idx = max(0, min(11, frame_idx))
    phase = (idx / 12.0) * math.pi * 2
    breeze = round(math.sin(phase) * 2.2)
    breath = 1 if idx in (10, 11) else 0
    clasped = idx >= 5
    hugging = idx >= 7
    fluster = idx in (4, 5, 6)

    # --- Asep on the left (facing right, unarmed)
    a_cx = 34 + (1 if hugging else 0)
    cy = 62
    a_hip_x = a_cx
    a_hip_y = cy - 17 + breath
    a_lean = 2 if clasped else 1
    a_sh_x = a_hip_x + a_lean
    a_sh_y = a_hip_y - 13
    a_hx = a_sh_x + (1 if hugging else 0)
    a_hy = a_sh_y - 8 + (1 if hugging else 0)

    draw_poly_limb(d, (a_hip_x - 2, a_hip_y), (a_cx - 4, cy - 2), 3.6, AP["pants"])
    d.rectangle([a_cx - 6, cy - 3, a_cx - 1, cy], fill=AP["boots"])
    draw_poly_limb(d, (a_hip_x + 2, a_hip_y), (a_cx + 5, cy - 2), 3.8, AP["pants_hi"])
    d.rectangle([a_cx + 3, cy - 3, a_cx + 8, cy], fill=AP["boots"])

    d.polygon([
        (a_hip_x - 5, a_hip_y - 2), (a_hip_x + 5, a_hip_y - 2),
        (a_hip_x + 6, a_hip_y + 7), (a_hip_x - 6 + breeze, a_hip_y + 7),
    ], fill=AP["batik"])
    d.line([(a_hip_x + 1, a_hip_y), (a_hip_x + 3, a_hip_y + 5)], fill=AP["batik_hi"], width=2)
    for dx, dy in ((-2, 2), (2, 2), (0, 4)):
        d.point((a_hip_x + dx, a_hip_y + dy), fill=AP["batik_dot"])
    d.rectangle([a_hip_x - 5, a_hip_y - 2, a_hip_x + 5, a_hip_y], fill=AP["sash"])
    d.polygon([
        (a_hip_x - 1, a_hip_y), (a_hip_x + 1, a_hip_y),
        (a_hip_x - 1 + breeze, a_hip_y + 8), (a_hip_x - 3 + breeze, a_hip_y + 7),
    ], fill=AP["sash"])

    d.polygon([
        (a_sh_x - 4, a_sh_y), (a_sh_x + 5, a_sh_y),
        (a_hip_x + 4, a_hip_y - 1), (a_hip_x - 4, a_hip_y - 1),
    ], fill=AP["tunic"])
    d.line([(a_sh_x - 3, a_sh_y + 1), (a_hip_x - 3, a_hip_y - 2)], fill=AP["tunic_sh"], width=2)
    d.line([(a_sh_x + 2, a_sh_y + 2), (a_hip_x + 2, a_hip_y - 2)], fill=AP["tunic_hi"], width=2)
    d.line([(a_sh_x - 3, a_sh_y + 2), (a_hip_x + 3, a_hip_y - 3)], fill=AP["leather"], width=2)
    d.rectangle([a_sh_x, a_sh_y + 5, a_sh_x + 1, a_sh_y + 6], fill=AP["buckle"])
    d.rectangle([a_sh_x - 5, a_sh_y - 1, a_sh_x + 1, a_sh_y + 4], fill=AP["leather"])
    d.rectangle([a_sh_x - 4, a_sh_y - 1, a_sh_x, a_sh_y + 1], fill=AP["leather_hi"])

    d.rectangle([a_sh_x - 1, a_sh_y - 3, a_sh_x + 2, a_sh_y], fill=AP["skin_sh"])
    d.rectangle([a_hx - 4, a_hy - 5, a_hx + 5, a_hy + 4], fill=AP["skin"])
    d.rectangle([a_hx - 4, a_hy - 2, a_hx - 2, a_hy + 4], fill=AP["skin_sh"])
    d.rectangle([a_hx - 5, a_hy - 9, a_hx + 5, a_hy - 4], fill=AP["hair"])
    d.rectangle([a_hx - 6, a_hy - 7, a_hx - 3, a_hy + 1], fill=AP["hair"])
    d.rectangle([a_hx - 4, a_hy - 11, a_hx - 1, a_hy - 8], fill=AP["hair"])
    d.rectangle([a_hx + 1, a_hy - 11, a_hx + 4, a_hy - 8], fill=AP["hair"])
    d.point((a_hx - 2, a_hy - 9), fill=AP["hair_hi"])
    d.point((a_hx + 2, a_hy - 9), fill=AP["hair_hi"])
    # Iconic black square frames + warm relieved gaze
    d.rectangle([a_hx - 1, a_hy - 3, a_hx + 5, a_hy + 1], fill=AP["glass_frame"])
    d.rectangle([a_hx, a_hy - 2, a_hx + 1, a_hy], fill=AP["glass_lens"])
    d.rectangle([a_hx + 3, a_hy - 2, a_hx + 4, a_hy], fill=AP["glass_lens"])
    d.line([(a_hx - 4, a_hy - 2), (a_hx - 1, a_hy - 2)], fill=AP["glass_frame"], width=1)
    if fluster:
        # Awkward flustered beat: parted mouth + flushed cheek
        d.point((a_hx + 3, a_hy + 2), fill=AP["skin_sh"])
        d.point((a_hx + 4, a_hy + 2), fill=AP["skin_sh"])
        d.point((a_hx - 1, a_hy + 1), fill=AP["skin_sh"])
    elif hugging:
        d.point((a_hx + 3, a_hy + 2), fill=AP["skin_sh"])  # sincere relieved smile

    # --- Putri Surni on the right (facing LEFT toward Asep)
    s_cx = DAWN_ROMANCE_S_OFFS[idx]
    s_bob = -1 if idx in (0, 2) else 0
    s_hip_x = s_cx
    s_hip_y = cy - 16 + s_bob + breath
    s_lean = -1 if idx < 4 else (-2 if idx < 6 else -3)
    s_sh_x = s_hip_x + s_lean
    s_sh_y = s_hip_y - 11
    s_hx = s_sh_x - (1 if hugging else 0)
    s_hy = s_sh_y - 7

    d.polygon([
        (s_hx + 3, s_hy - 4), (s_hx + 1, s_hy),
        (s_hx + 7 - breeze, s_hy + 9), (s_hx + 10 - breeze, s_hy + 4),
    ], fill=SP["hair"])
    d.line([(s_hx + 4, s_hy - 2), (s_hx + 8 - breeze, s_hy + 4)], fill=SP["hair_hi"], width=1)
    d.polygon([
        (s_sh_x + 3, s_sh_y + 1), (s_sh_x - 1, s_sh_y + 3),
        (s_hip_x + 5 - breeze, s_hip_y + 9 + breath),
        (s_hip_x + 12 - breeze * 1.4, s_hip_y + 5 - breath),
        (s_hip_x + 8 - breeze, s_hip_y + 1),
    ], fill=SP["shawl"])
    d.line([(s_sh_x + 2, s_sh_y + 2), (s_hip_x + 10 - breeze * 1.2, s_hip_y + 5)], fill=SP["shawl_hi"], width=1)

    d.rectangle([s_cx - 4, cy - 2, s_cx, cy], fill=SP["gold_hi"])
    d.rectangle([s_cx + 1, cy - 2, s_cx + 5, cy], fill=SP["gold"])
    d.polygon([
        (s_hip_x - 4, s_hip_y), (s_hip_x + 4, s_hip_y),
        (s_hip_x + 6 - breeze * 0.4, cy - 3), (s_hip_x - 5, cy - 3),
    ], fill=SP["batik"])
    d.line([(s_hip_x + 3, s_hip_y + 1), (s_hip_x + 5 - breeze * 0.3, cy - 4)], fill=SP["batik_sh"], width=2)
    d.line([(s_hip_x - 2, s_hip_y + 1), (s_hip_x - 3, cy - 4)], fill=SP["batik_hi"], width=1)
    d.line([(s_hip_x - 5, cy - 3), (s_hip_x + 6 - breeze * 0.4, cy - 3)], fill=SP["gold"], width=1)
    for dx, dy in ((-2, 3), (1, 4), (-1, 7), (2, 8), (-2, 10)):
        d.point((s_hip_x + dx, s_hip_y + dy), fill=SP["gold_hi"])

    d.polygon([
        (s_sh_x - 4, s_sh_y), (s_sh_x + 4, s_sh_y),
        (s_hip_x + 4, s_hip_y + 2), (s_hip_x - 4, s_hip_y + 2),
    ], fill=SP["kebaya"])
    d.line([(s_sh_x - 2, s_sh_y + 1), (s_hip_x - 2, s_hip_y)], fill=SP["kebaya_hi"], width=1)
    d.rectangle([s_sh_x - 2, s_sh_y + 2, s_sh_x, s_sh_y + 4], fill=SP["gold_hi"])
    d.rectangle([s_sh_x - 4, s_sh_y, s_sh_x + 4, s_sh_y + 3], fill=SP["shawl"])

    d.rectangle([s_sh_x - 1, s_sh_y - 2, s_sh_x + 1, s_sh_y], fill=SP["skin_sh"])
    d.rectangle([s_hx - 4, s_hy - 4, s_hx + 4, s_hy + 4], fill=SP["skin"])
    d.rectangle([s_hx + 2, s_hy - 1, s_hx + 4, s_hy + 4], fill=SP["skin_sh"])
    if hugging:
        # Eyes softly closed in the embrace
        d.line([(s_hx - 2, s_hy), (s_hx - 1, s_hy)], fill=SP["outline"], width=1)
    else:
        d.rectangle([s_hx - 2, s_hy - 1, s_hx - 1, s_hy], fill=SP["outline"])
    d.rectangle([s_hx - 2, s_hy + 1, s_hx - 1, s_hy + 2], fill=SP["blush"])
    d.rectangle([s_hx - 4, s_hy - 8, s_hx + 5, s_hy - 4], fill=SP["hair"])
    d.rectangle([s_hx + 3, s_hy - 6, s_hx + 5, s_hy + 1], fill=SP["hair"])
    d.line([(s_hx - 2, s_hy - 7), (s_hx + 3, s_hy - 7)], fill=SP["hair_hi"], width=1)
    d.rectangle([s_hx + 1, s_hy - 4, s_hx + 2, s_hy + 4], fill=SP["hair"])
    d.rectangle([s_hx - 4, s_hy - 4, s_hx - 3, s_hy + 3], fill=SP["hair"])
    d.rectangle([s_hx + 3, s_hy - 9, s_hx + 6, s_hy - 6], fill=SP["gold"])
    d.point((s_hx + 5, s_hy - 9), fill=SP["gold_hi"])

    # --- Hands: she reaches first, he answers, then a warm double-arm embrace
    if idx < 4:
        s_hand = (s_sh_x - 6, s_sh_y + 6)
        a_hand = (a_sh_x + 6, a_sh_y + 8)
    elif idx < 6:
        s_hand = (a_sh_x + 3, a_sh_y + 6 + breath)
        a_hand = (a_sh_x + 2, a_sh_y + 6 + breath)
    else:
        s_hand = (a_sh_x + 2, a_sh_y + 5 + breath)
        a_hand = (a_sh_x + 2, a_sh_y + 6 + breath)

    draw_poly_limb(d, (s_sh_x - 1, s_sh_y + 2), s_hand, 2.8, SP["kebaya_hi"])
    d.rectangle([round(s_hand[0] - 1), round(s_hand[1] - 1), round(s_hand[0] + 1), round(s_hand[1] + 1)], fill=SP["skin"])

    if clasped:
        # Asep's far arm wrapping warmly around Surni's far shoulder
        draw_poly_limb(d, (a_sh_x + 4, a_sh_y + 2), (s_sh_x + 2, s_sh_y + 3 + breath), 2.8, AP["tunic_sh"])

    draw_poly_limb(d, (a_sh_x + 2, a_sh_y + 2), a_hand, 3.4, AP["tunic_hi"])
    d.rectangle([round(a_hand[0] - 1), round(a_hand[1] - 1), round(a_hand[0] + 2), round(a_hand[1] + 2)], fill=AP["skin"])

    if hugging:
        # Warm golden dawn rim-light on shoulders & hair
        d.point((a_hx + 4, a_hy - 8), fill=SP["gold_hi"])
        d.point((s_hx - 3, s_hy - 7), fill=SP["gold_hi"])

    outlined = add_outline(body, AP["outline"])
    return add_ground_shadow(outlined, 22, 68, 61)


def render_asep_surni_kiss_frame(frame_idx: int) -> Image.Image:
    """
    12-frame (96x64) Ending C first kiss on Teras Fajar. f0-f1 mirror the final embrace
    hold of asep_surni_dawn_romance exactly (seamless sheet-swap, zero pop); f2 Asep cups
    Surni's cheek; f3 she closes her eyes and tilts up; f4 lips meet with a dawn sparkle;
    f5-f11 hold the kiss: heads & lips stay locked while the chest breathes, the dawn
    breeze moves hair & shawl, blush pulses and golden motes drift upward.
    """
    idx = max(0, min(11, frame_idx))
    if idx <= 1:
        # Frame 0-1 reuse the last dawn-romance embrace pose verbatim.
        return render_asep_surni_dawn_romance_frame(11)

    W, H = 96, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    AP = ASEP_PAL
    SP = SURNI_PAL

    stage_tilt = idx == 3
    kissing = idx >= 4
    loop = idx - 5 if kissing else 0
    # Per-frame sway values keep the hold loop alive without wobbling the kiss contact.
    breeze = [0, 3, -1, 2, -2, 3, -1][loop]
    breath = 1 if loop in (2, 3, 4) else 0
    blush_on = loop in (1, 4, 6)
    motes = [(42, 15), (47, 12), (40, 13), (49, 16), (43, 11), (46, 14), (41, 15)][loop]

    # f1 dawn-embrace heads are Asep (38,26) & Surni (42,29). The heads ease into the
    # kiss on a short ramp while feet & hips stay planted, so the f1->f2 sheet swap
    # never teleports Surni across the frame (the old sheet jumped her ~9px).
    contact_t = {2: 0.4, 3: 0.75}.get(idx, 1.0)
    press = 1 if loop in (2, 3) else 0  # soft 1px press-in during the hold loop

    cy = 62

    # --- Asep on the left (taller, head bowed toward her, facing right)
    a_cx = 35
    a_hip_x = 35
    a_hip_y = cy - 17 + breath
    a_sh_x = 37
    a_sh_y = 33
    a_hx = 38
    a_hy = round(26 + 1 * contact_t)

    # --- Surni on the right (shorter, chin lifted up into the kiss, facing left)
    s_cx = 46
    s_hip_x = 46
    s_hip_y = cy - 15 + breath
    s_sh_x = round(43 + 2 * contact_t)
    s_sh_y = 36
    s_hx = round(42 + 4 * contact_t) - press
    s_hy = round(29 - 1 * contact_t)

    # Asep legs, sarong & sash (planted -> identical footfalls to f1)
    draw_poly_limb(d, (a_hip_x - 2, a_hip_y), (a_cx - 4, cy - 2), 3.6, AP["pants"])
    d.rectangle([a_cx - 6, cy - 3, a_cx - 1, cy], fill=AP["boots"])
    draw_poly_limb(d, (a_hip_x + 2, a_hip_y), (a_cx + 5, cy - 2), 3.8, AP["pants_hi"])
    d.rectangle([a_cx + 3, cy - 3, a_cx + 8, cy], fill=AP["boots"])

    d.polygon([
        (a_hip_x - 5, a_hip_y - 2), (a_hip_x + 5, a_hip_y - 2),
        (a_hip_x + 6, a_hip_y + 7), (a_hip_x - 6 + breeze, a_hip_y + 7),
    ], fill=AP["batik"])
    d.line([(a_hip_x + 1, a_hip_y), (a_hip_x + 3, a_hip_y + 5)], fill=AP["batik_hi"], width=2)
    for dx, dy in ((-2, 2), (2, 2), (0, 4)):
        d.point((a_hip_x + dx, a_hip_y + dy), fill=AP["batik_dot"])
    d.rectangle([a_hip_x - 5, a_hip_y - 2, a_hip_x + 5, a_hip_y], fill=AP["sash"])
    d.polygon([
        (a_hip_x - 1, a_hip_y), (a_hip_x + 1, a_hip_y),
        (a_hip_x - 1 + breeze, a_hip_y + 8), (a_hip_x - 3 + breeze, a_hip_y + 7),
    ], fill=AP["sash"])

    # Asep cuirass & shoulder guard (chest breathes, head & neck stay locked)
    a_torso_y = a_sh_y
    d.polygon([
        (a_sh_x - 4, a_torso_y), (a_sh_x + 5, a_torso_y),
        (a_hip_x + 4, a_hip_y - 1), (a_hip_x - 4, a_hip_y - 1),
    ], fill=AP["tunic"])
    d.line([(a_sh_x - 3, a_torso_y + 1), (a_hip_x - 3, a_hip_y - 2)], fill=AP["tunic_sh"], width=2)
    d.line([(a_sh_x + 2, a_torso_y + 2), (a_hip_x + 2, a_hip_y - 2)], fill=AP["tunic_hi"], width=2)
    d.line([(a_sh_x - 3, a_torso_y + 2), (a_hip_x + 3, a_hip_y - 3)], fill=AP["leather"], width=2)
    d.rectangle([a_sh_x, a_torso_y + 5, a_sh_x + 1, a_torso_y + 6], fill=AP["buckle"])
    d.rectangle([a_sh_x - 5, a_torso_y - 1, a_sh_x + 1, a_torso_y + 4], fill=AP["leather"])
    d.rectangle([a_sh_x - 4, a_torso_y - 1, a_sh_x, a_torso_y + 1], fill=AP["leather_hi"])

    # Asep far arm wrapping her back (hidden behind Surni's body)
    if kissing:
        draw_poly_limb(d, (a_sh_x + 3, a_sh_y + 3), (s_hip_x - 5, s_hip_y + 1), 2.8, AP["tunic_sh"])

    # Asep neck, head & hair
    d.rectangle([a_sh_x - 1, a_sh_y - 3, a_sh_x + 2, a_hy + 4], fill=AP["skin_sh"])
    d.rectangle([a_hx - 4, a_hy - 5, a_hx + 5, a_hy + 4], fill=AP["skin"])
    d.rectangle([a_hx - 4, a_hy - 2, a_hx - 2, a_hy + 4], fill=AP["skin_sh"])
    d.rectangle([a_hx - 5, a_hy - 9, a_hx + 5, a_hy - 4], fill=AP["hair"])
    d.rectangle([a_hx - 6, a_hy - 7, a_hx - 3, a_hy + 1], fill=AP["hair"])
    d.rectangle([a_hx - 4, a_hy - 11, a_hx - 1, a_hy - 8], fill=AP["hair"])
    d.rectangle([a_hx + 1, a_hy - 11, a_hx + 4, a_hy - 8], fill=AP["hair"])
    d.point((a_hx - 2, a_hy - 9), fill=AP["hair_hi"])
    d.point((a_hx + 2, a_hy - 9), fill=AP["hair_hi"])

    # Nose in profile (facing right) so the silhouette reads against Surni's.
    d.rectangle([a_hx + 5, a_hy, a_hx + 6, a_hy + 1], fill=AP["skin"])
    d.point((a_hx + 6, a_hy + 1), fill=AP["skin_sh"])

    # Thin profile glasses frame + soft closed eyelash (no heavy lens block).
    d.line([(a_hx, a_hy - 2), (a_hx + 3, a_hy - 2)], fill=AP["glass_frame"], width=1)
    d.line([(a_hx, a_hy - 2), (a_hx, a_hy + 1)], fill=AP["glass_frame"], width=1)
    d.line([(a_hx + 3, a_hy - 2), (a_hx + 3, a_hy + 1)], fill=AP["glass_frame"], width=1)
    d.line([(a_hx, a_hy + 1), (a_hx + 3, a_hy + 1)], fill=AP["glass_frame"], width=1)
    if kissing:
        d.line([(a_hx + 1, a_hy - 1), (a_hx + 3, a_hy - 1)], fill=AP["outline"], width=1)
    d.point((a_hx, a_hy - 2), fill=SP["gold_hi"])
    d.point((a_hx - 2, a_hy + 1), fill=SP["blush"])

    # Surni shawl & flowing hair behind her
    d.polygon([
        (s_hx + 3, s_hy - 4), (s_hx + 1, s_hy),
        (s_hx + 8 - breeze, s_hy + 9), (s_hx + 11 - breeze, s_hy + 4),
    ], fill=SP["hair"])
    d.line([(s_hx + 4, s_hy - 2), (s_hx + 9 - breeze, s_hy + 4)], fill=SP["hair_hi"], width=1)
    d.polygon([
        (s_sh_x + 4, s_sh_y + 1), (s_sh_x, s_sh_y + 3),
        (s_hip_x + 6 - breeze, s_hip_y + 10 + breath),
        (s_hip_x + 13 - breeze * 1.4, s_hip_y + 6 - breath),
        (s_hip_x + 9 - breeze, s_hip_y + 1),
    ], fill=SP["shawl"])
    d.line([(s_sh_x + 3, s_sh_y + 2), (s_hip_x + 11 - breeze, s_hip_y + 6)], fill=SP["shawl_hi"], width=1)

    # Surni feet, batik skirt & kebaya (planted -> identical footfalls to f1)
    d.rectangle([s_cx - 4, cy - 2, s_cx, cy], fill=SP["gold_hi"])
    d.rectangle([s_cx + 1, cy - 2, s_cx + 5, cy], fill=SP["gold"])
    d.polygon([
        (s_hip_x - 4, s_hip_y), (s_hip_x + 4, s_hip_y),
        (s_hip_x + 6 - breeze * 0.4, cy - 3), (s_hip_x - 5, cy - 3),
    ], fill=SP["batik"])
    d.line([(s_hip_x + 3, s_hip_y + 1), (s_hip_x + 5 - breeze * 0.3, cy - 4)], fill=SP["batik_sh"], width=2)
    d.line([(s_hip_x - 2, s_hip_y + 1), (s_hip_x - 3, cy - 4)], fill=SP["batik_hi"], width=1)
    d.line([(s_hip_x - 5, cy - 3), (s_hip_x + 6 - breeze * 0.4, cy - 3)], fill=SP["gold"], width=1)
    for dx, dy in ((-2, 3), (1, 4), (-1, 7), (2, 8), (-2, 10)):
        d.point((s_hip_x + dx, s_hip_y + dy), fill=SP["gold_hi"])

    s_torso_y = s_sh_y
    d.polygon([
        (s_sh_x - 4, s_torso_y), (s_sh_x + 4, s_torso_y),
        (s_hip_x + 4, s_hip_y + 2), (s_hip_x - 4, s_hip_y + 2),
    ], fill=SP["kebaya"])
    d.line([(s_sh_x - 2, s_torso_y + 1), (s_hip_x - 2, s_hip_y)], fill=SP["kebaya_hi"], width=1)
    d.rectangle([s_sh_x - 2, s_torso_y + 2, s_sh_x, s_torso_y + 4], fill=SP["gold_hi"])
    d.rectangle([s_sh_x - 4, s_torso_y, s_sh_x + 4, s_torso_y + 3], fill=SP["shawl"])

    # Surni neck & head (profile facing Asep, chin lifted)
    d.rectangle([s_sh_x - 1, s_hy + 1, s_sh_x + 2, s_sh_y], fill=SP["skin_sh"])
    d.rectangle([s_hx - 4, s_hy - 4, s_hx + 4, s_hy + 4], fill=SP["skin"])
    d.rectangle([s_hx + 2, s_hy - 1, s_hx + 4, s_hy + 4], fill=SP["skin_sh"])
    d.rectangle([s_hx - 4, s_hy - 8, s_hx + 5, s_hy - 4], fill=SP["hair"])
    d.rectangle([s_hx + 3, s_hy - 6, s_hx + 5, s_hy + 1], fill=SP["hair"])
    d.line([(s_hx - 2, s_hy - 7), (s_hx + 3, s_hy - 7)], fill=SP["hair_hi"], width=1)
    d.rectangle([s_hx + 1, s_hy - 4, s_hx + 2, s_hy + 4], fill=SP["hair"])
    d.rectangle([s_hx + 3, s_hy - 7, s_hx + 5, s_hy - 5], fill=SP["gold"])
    d.point((s_hx + 4, s_hy - 7), fill=SP["gold_hi"])

    # Surni nose bump (facing left) + closed eyes with lashes + pulsing blush
    d.rectangle([s_hx - 6, s_hy, s_hx - 5, s_hy + 1], fill=SP["skin"])
    d.point((s_hx - 6, s_hy + 1), fill=SP["skin_sh"])
    d.line([(s_hx - 3, s_hy), (s_hx - 2, s_hy)], fill=SP["outline"], width=1)
    d.point((s_hx - 4, s_hy - 1), fill=SP["outline"])
    d.rectangle([s_hx - 3, s_hy + 1, s_hx - 2, s_hy + 2], fill=SP["blush"])
    if blush_on:
        d.point((s_hx - 5, s_hy + 1), fill=SP["blush"])
        d.point((s_hx - 4, s_hy + 3), fill=SP["blush"])

    # --- Hands: cup her cheek, her hand on his chest, far arm behind her back
    cup_x = s_hx - 4
    cup_y = s_hy + 3
    draw_poly_limb(d, (a_sh_x + 3, a_sh_y + 2), (cup_x, cup_y), 3.0, AP["tunic_hi"])
    d.rectangle([cup_x - 1, cup_y - 1, cup_x + 1, cup_y + 1], fill=AP["skin"])

    draw_poly_limb(d, (s_sh_x - 2, s_sh_y + 2), (a_sh_x + 3, a_sh_y + 4), 2.6, SP["kebaya_hi"])
    d.rectangle([a_sh_x + 2, a_sh_y + 3, a_sh_x + 4, a_sh_y + 5], fill=SP["skin"])

    if kissing:
        # Lips meeting between the two profiles: a 2-3px warm lip + highlight.
        lip_y = a_hy + 2
        d.rectangle([a_hx + 3, lip_y, a_hx + 5, lip_y], fill=SP["blush"])
        d.point((a_hx + 3, lip_y - 1), fill="#fff6d8")
        d.point((a_hx + 5, lip_y), fill=SP["skin_sh"])
    elif stage_tilt:
        # Parted lips right before the contact
        d.point((a_hx + 4, a_hy + 2), fill=AP["skin_sh"])
        # Warm golden dawn rim-light on hair, shoulders & cheekbone
        d.line([(a_hx - 5, a_hy - 7), (a_hx + 1, a_hy - 9)], fill=SP["gold_hi"], width=1)
        d.line([(a_hx + 4, a_hy - 6), (a_hx + 5, a_hy - 3)], fill=SP["gold_hi"], width=1)
        d.point((s_hx + 4, s_hy - 7), fill=SP["gold_hi"])
        d.point((s_hx - 4, s_hy - 2), fill=SP["gold_hi"])
        mx, my = motes
        d.point((mx, my), fill=SP["gold_hi"])
        d.point((mx - 3, my + 3), fill=SP["gold_hi"])
        d.point((mx + 4, my + 2), fill="#fff6d8")

    if kissing:
        # Golden motes drifting upward during the hold loop
        mx, my = motes
        d.point((mx, my), fill=SP["gold_hi"])
        d.point((mx + 4, my + 3), fill="#fff6d8")
        # Warm dawn rim-light on both hair crowns
        d.point((a_hx + 4, a_hy - 8), fill=SP["gold_hi"])
        d.point((s_hx - 3, s_hy - 7), fill=SP["gold_hi"])

    outlined = add_outline(body, AP["outline"])
    return add_ground_shadow(outlined, 27, 53, 61)


def render_mutual_impale_clash_frame(frame_idx: int) -> Image.Image:
    """
    8-frame (112x64) Ending B mutual impale: Asep (left, facing right) and Brama (right, facing left)
    lunge in (f0-f1), simultaneously run each other through the chest (f2-f4), then tremble / recoil (f5-f7).
    """
    W, H = 112, 64
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    AP = ASEP_PAL
    RP = BRAMA_PAL
    BLOOD = (196, 24, 44, 255)
    BLOOD_D = (126, 14, 30, 255)
    SPARK = (255, 240, 190, 255)

    a_xs = [26, 34, 42, 44, 44, 42, 38, 36]
    r_xs = [86, 78, 70, 68, 68, 70, 74, 76]
    a_cx, r_cx = a_xs[frame_idx], r_xs[frame_idx]
    impaled = 2 <= frame_idx <= 5
    tremble = (1 if frame_idx % 2 == 0 else -1) if 3 <= frame_idx <= 6 else 0
    lean_a = 3 if frame_idx < 2 else (4 if frame_idx < 5 else 1)
    lean_r = 3 if frame_idx < 2 else (4 if frame_idx < 5 else 1)
    cy = 62
    hip_y = cy - 17
    sh_y = hip_y - 13

    def figure(cx, direction, pal, is_asep, lean, trem):
        # direction: +1 faces right, -1 faces left
        hx = cx + direction * lean
        hip_x = cx
        sh_x = cx + direction * (lean // 2 + 1)
        # legs (wide lunge stance)
        draw_poly_limb(d, (hip_x - direction * 2, hip_y), (cx - direction * 8, cy - 2), 3.8,
                       pal["pants"] if is_asep else pal["armor_dark"])
        draw_poly_limb(d, (hip_x + direction * 2, hip_y), (cx + direction * 6, cy - 2), 3.8,
                       pal["pants_hi"] if is_asep else pal["armor_dark_hi"])
        boot = pal["boots"] if is_asep else pal["armor_dark_rim"]
        d.rectangle([min(cx - direction * 10, cx - direction * 6), cy - 3, max(cx - direction * 10, cx - direction * 6), cy], fill=boot)
        d.rectangle([min(cx + direction * 5, cx + direction * 9), cy - 3, max(cx + direction * 5, cx + direction * 9), cy], fill=boot)
        # torso
        torso = pal["tunic"] if is_asep else pal["armor_red"]
        torso_hi = pal["tunic_hi"] if is_asep else pal["armor_red_hi"]
        d.polygon([(sh_x - 5, sh_y), (sh_x + 5, sh_y), (hip_x + 4, hip_y), (hip_x - 4, hip_y)], fill=torso)
        d.line([(sh_x + direction * 2, sh_y + 1), (hip_x + direction * 2, hip_y - 1)], fill=torso_hi, width=2)
        if is_asep:
            d.line([(sh_x - 3, sh_y + 1), (hip_x + 3, hip_y - 2)], fill=pal["leather"], width=2)
            d.rectangle([sh_x - 5, sh_y - 1, sh_x + 2, sh_y + 3], fill=pal["leather"])
            d.rectangle([sh_x - 4, sh_y - 1, sh_x + 1, sh_y + 1], fill=pal["leather_hi"])
            d.rectangle([hip_x - 5, hip_y - 2, hip_x + 5, hip_y], fill=pal["sash"])
            d.polygon([(hip_x - 5, hip_y), (hip_x + 5, hip_y), (hip_x + 6, hip_y + 7), (hip_x - 6, hip_y + 7)],
                      fill=pal["batik"])
            d.point((hip_x - 2, hip_y + 3), fill=pal["batik_hi"])
            d.point((hip_x + 2, hip_y + 2), fill=pal["batik_hi"])
            d.point((hip_x, hip_y + 5), fill=pal["batik_hi"])
            draw_scabbard(d, (hip_x - 2, hip_y + 1), 155, 13.0, False, pal)
        else:
            d.rectangle([sh_x - 7, sh_y - 2, sh_x + 7, sh_y + 3], fill=pal["gold_sh"])
            d.rectangle([sh_x - 6, sh_y - 2, sh_x + 6, sh_y + 2], fill=pal["gold"])
            d.rectangle([sh_x - 4, sh_y + 4, sh_x + 4, sh_y + 6], fill=pal["gold"])
            d.rectangle([hip_x - 5, hip_y - 2, hip_x + 5, hip_y], fill=pal["gold_sh"])
            # cape flows backward
            d.polygon([(sh_x - direction * 4, sh_y), (sh_x - direction * 4, sh_y + 4),
                       (sh_x - direction * 15, hip_y + 10), (sh_x - direction * 11, hip_y - 2)], fill=pal["cape"])
        # head
        hy = sh_y - 8
        hxx = hx + trem
        d.rectangle([sh_x - 1, sh_y - 3, sh_x + 2, sh_y], fill=pal["skin_sh"])
        d.rectangle([hxx - 4, hy - 5, hxx + 4, hy + 4], fill=pal["skin"])
        if is_asep:
            # Messy black hair + top spikes matching render_asep_frame
            d.rectangle([hxx - 4, hy - 2, hxx - 2, hy + 4], fill=pal["skin_sh"])
            d.rectangle([hxx - 5, hy - 9, hxx + 5, hy - 4], fill=pal["hair"])
            d.rectangle([hxx - 6, hy - 7, hxx - 3, hy + 1], fill=pal["hair"])
            d.rectangle([hxx - 4, hy - 11, hxx - 1, hy - 8], fill=pal["hair"])
            d.rectangle([hxx + 1, hy - 11, hxx + 4, hy - 8], fill=pal["hair"])
            d.rectangle([hxx - 6, hy - 8, hxx - 4, hy - 6], fill=pal["hair"])
            d.point((hxx - 2, hy - 9), fill=pal["hair_hi"])
            d.point((hxx + 2, hy - 9), fill=pal["hair_hi"])
            d.point((hxx + 1, hy - 10), fill=pal["hair_rim"])
            # Iconic square black-framed glasses with 1px bridge
            d.rectangle([hxx - 1, hy - 3, hxx + 5, hy + 1], fill=pal["glass_frame"])
            d.rectangle([hxx, hy - 2, hxx + 1, hy], fill=pal["glass_lens"])
            d.rectangle([hxx + 3, hy - 2, hxx + 4, hy], fill=pal["glass_lens"])
            d.point((hxx + 1, hy - 2), fill=pal["blade_hi"])
            d.point((hxx + 4, hy - 2), fill=pal["blade_hi"])
            d.line([(hxx - 4, hy - 2), (hxx - 1, hy - 2)], fill=pal["glass_frame"], width=1)
        else:
            # Unmasked Brama: slicked-back black hair + forehead curl + glowing crimson eye
            d.rectangle([hxx - 5, hy - 8, hxx + 6, hy - 4], fill=pal["hair"])
            d.rectangle([hxx + 3, hy - 6, hxx + 6, hy + 1], fill=pal["hair"])
            d.rectangle([hxx - 5, hy - 5, hxx - 3, hy - 3], fill=pal["hair"])
            d.line([(hxx - 3, hy - 7), (hxx + 3, hy - 7)], fill=pal["hair_hi"], width=1)
            d.rectangle([hxx - 4, hy - 2, hxx - 1, hy - 1], fill=pal["eye_p2"])
            d.point((hxx - 3, hy - 2), fill=pal["eye_p2_core"])
            d.line([(hxx, hy - 2), (hxx + 2, hy - 2)], fill=pal["eye_p2"], width=1)
        # pain / grimace mouth when impaled
        if impaled:
            d.line([(hxx + direction, hy + 2), (hxx + direction * 3, hy + 2)], fill=pal["outline"], width=1)
        return sh_x, sh_y

    a_sh_x, a_sh_y = figure(a_cx, 1, AP, True, lean_a, tremble)
    r_sh_x, r_sh_y = figure(r_cx, -1, RP, False, lean_r, -tremble)

    chest_y = sh_y + 6
    # Sword arms + blades
    if not impaled and frame_idx < 2:
        # lunging: blades thrust forward, still short of contact
        a_hand = (a_sh_x + 9, chest_y - 1)
        r_hand = (r_sh_x - 9, chest_y - 1)
        a_tip = (a_hand[0] + 14, chest_y - 1)
        r_tip = (r_hand[0] - 20, chest_y - 1)
    elif impaled:
        # blades fully through the opponent's chest
        a_hand = (a_sh_x + 7, chest_y)
        r_hand = (r_sh_x - 7, chest_y)
        a_tip = (r_cx + 10, chest_y - 1)
        r_tip = (a_cx - 12, chest_y)
    else:
        # frames 6-7: blades slipping free and angling down as the bodies begin to separate
        pull = 8 if frame_idx == 6 else 16
        a_hand = (a_sh_x + 6, chest_y + 1)
        r_hand = (r_sh_x - 6, chest_y + 1)
        a_tip = (a_hand[0] + 26 - pull, chest_y + 2)
        r_tip = (r_hand[0] - 32 + pull, chest_y + 2)

    draw_poly_limb(d, (a_sh_x + 2, a_sh_y + 3), a_hand, 3.2, AP["tunic_hi"])
    draw_poly_limb(d, (r_sh_x - 2, r_sh_y + 3), r_hand, 3.4, RP["armor_red_hi"])
    d.rectangle([round(a_hand[0] - 1), round(a_hand[1] - 1), round(a_hand[0] + 1), round(a_hand[1] + 1)], fill=AP["skin"])
    d.rectangle([round(r_hand[0] - 1), round(r_hand[1] - 1), round(r_hand[0] + 1), round(r_hand[1] + 1)], fill=RP["skin"])

    # Asep golok (short, steel) and Brama long gold-hilted sword
    d.line([a_hand, a_tip], fill=AP["blade"], width=2)
    d.line([(a_hand[0] + 2, a_hand[1] - 1), (a_tip[0], a_tip[1] - 1)], fill=AP["blade_hi"], width=1)
    d.rectangle([a_hand[0] + 1, a_hand[1] - 3, a_hand[0] + 2, a_hand[1] + 2], fill=AP["hilt"])
    d.line([r_hand, r_tip], fill=RP["blade"], width=2)
    d.line([(r_hand[0] - 2, r_hand[1] - 1), (r_tip[0], r_tip[1] - 1)], fill=RP["blade_hi"], width=1)
    d.rectangle([r_hand[0] - 2, r_hand[1] - 3, r_hand[0] - 1, r_hand[1] + 2], fill=RP["gold_hi"])

    # Blood bursts at both wounds + sparks at the point of impact
    if impaled:
        for (wx, flip) in ((r_cx, 1), (a_cx, -1)):
            for dx, dy in ((0, 0), (1, -2), (-1, 2), (2, 1), (-2, -1), (0, 3)):
                d.rectangle([wx + dx * flip, chest_y + dy, wx + dx * flip + 1, chest_y + dy + 1],
                            fill=BLOOD if (dx + dy) % 2 == 0 else BLOOD_D)
        if frame_idx in (2, 3):
            mid = (a_cx + r_cx) // 2
            for dx, dy in ((0, -8), (-5, -4), (5, -4), (-7, 2), (7, 2), (0, 6)):
                d.point((mid + dx, chest_y + dy), fill=SPARK)
                d.point((mid + dx + 1, chest_y + dy), fill=SPARK)
    if frame_idx >= 5:
        for i in range(3 + (frame_idx - 5)):
            bx = a_cx + 4 + i * 2
            d.point((bx, chest_y + 5 + i * 2), fill=BLOOD)
            d.point((r_cx - 4 - i * 2, chest_y + 6 + i * 2), fill=BLOOD)

    outlined = add_outline(body, AP["outline"])
    return add_ground_shadow(outlined, 14, 98, 61)


# ------------------------------------------------------------------ Shared Front-View Rig (Tahap 7)
# Reusable front-facing character rig for the Ending C "Cat Scuba / Juke Dance".
# Feet/ankles are pinned to the floor; only hip/torso/head shift on weight-shift.
# Arms are layered far arm -> torso -> near arm so the nose-pinch stays readable.

FRONT_RIG_BASE = {
    "asep": {
        "hip_y": 49,
        "sh_y": 36,
        "head_cy": 27,
        "hip_half": 4,
        "sh_half": 7,
        "ankle_spread": 6,
    },
    "surni": {
        "hip_y": 48,
        "sh_y": 37,
        "head_cy": 29,
        "hip_half": 3,
        "sh_half": 7,
        "ankle_spread": 6,
    },
}


def _front_arm(
    d: ImageDraw.ImageDraw,
    shoulder: tuple,
    elbow: tuple,
    wrist: tuple,
    sleeve_color,
    skin_color,
    hand_hi=None,
    open_hand: bool = False,
) -> None:
    """Draw a front-view arm: sleeve upper arm + skin forearm + small 2-3px hand."""
    draw_poly_limb(d, shoulder, elbow, 2.7, sleeve_color)
    draw_poly_limb(d, elbow, wrist, 2.2, skin_color)
    wx, wy = int(round(wrist[0])), int(round(wrist[1]))
    # 3px hand (never a 4x4 block) with a single highlight pixel.
    d.rectangle([wx - 1, wy, wx + 1, wy + 2], fill=skin_color)
    if open_hand:
        d.point((wx - 1, wy - 1), fill=skin_color)
        d.point((wx + 1, wy - 1), fill=skin_color)
    if hand_hi is not None:
        d.point((wx, wy), fill=hand_hi)


def _draw_front_asep_body(
    d: ImageDraw.ImageDraw,
    P: dict,
    torso_x: int,
    hip_y: int,
    sh_y: int,
    head_x: int,
    head_cy: int,
    head_dx: int,
    knees: list,
    weight_shift: int,
) -> None:
    # --- Legs: hips shift with the sway, ankles stay pinned to the floor ---
    for _hipx, _hip_y, kneex, knee_y, anklex, ankle_y in knees:
        draw_poly_limb(d, (_hipx, _hip_y), (kneex, knee_y), 3.2, P["pants"])
        draw_poly_limb(d, (kneex, knee_y), (anklex, ankle_y - 1), 3.0, P["pants"])
        d.rectangle(
            [int(round(anklex - 2)), ankle_y - 3, int(round(anklex + 2)), ankle_y],
            fill=P["boots"],
        )
        d.rectangle(
            [int(round(anklex - 2)), ankle_y - 3, int(round(anklex + 2)), ankle_y - 2],
            fill=P["boots_hi"],
        )

    cx = torso_x
    # --- Batik hips & sash ---
    d.polygon(
        [(cx - 8, hip_y - 2), (cx + 8, hip_y - 2), (cx + 9, hip_y + 6), (cx - 9, hip_y + 6)],
        fill=P["batik"],
    )
    d.line([(cx - 8, hip_y + 5), (cx + 8, hip_y + 5)], fill=P["batik_sh"], width=1)
    d.line([(cx - 2, hip_y - 1), (cx + 1, hip_y + 5)], fill=P["batik_hi"], width=2)
    for dx, dy in ((-4, 1), (0, 2), (4, 1), (-2, 4), (2, 4)):
        d.point((cx + dx, hip_y + dy), fill=P["batik_dot"])
    d.rectangle([cx - 8, hip_y - 2, cx + 8, hip_y], fill=P["sash"])
    d.line([(cx - 7, hip_y - 2), (cx + 7, hip_y - 2)], fill=P["sash_hi"], width=1)
    d.polygon(
        [
            (cx - 6, hip_y),
            (cx - 4, hip_y),
            (cx - 8 + weight_shift, hip_y + 7),
            (cx - 10 + weight_shift, hip_y + 6),
        ],
        fill=P["sash"],
    )

    # --- Tunic ---
    d.polygon(
        [(cx - 8, sh_y), (cx + 8, sh_y), (cx + 6, hip_y - 1), (cx - 6, hip_y - 1)],
        fill=P["tunic"],
    )
    d.line([(cx - 6, sh_y + 1), (cx - 5, hip_y - 2)], fill=P["tunic_sh"], width=2)
    d.line([(cx + 4, sh_y + 1), (cx + 4, hip_y - 2)], fill=P["tunic_hi"], width=2)
    d.line([(cx + 7, sh_y + 1), (cx + 6, hip_y - 2)], fill=P["tunic_rim"], width=1)
    d.line([(cx - 6, sh_y + 2), (cx + 5, hip_y - 4)], fill=P["leather_sh"], width=2)
    d.line([(cx - 5, sh_y + 2), (cx + 5, hip_y - 5)], fill=P["leather"], width=1)
    d.rectangle([cx - 1, sh_y + 6, cx + 1, sh_y + 7], fill=P["buckle"])

    # Shoulder pads
    d.rectangle([cx - 10, sh_y - 1, cx - 4, sh_y + 3], fill=P["leather"])
    d.rectangle([cx - 10, sh_y + 2, cx - 4, sh_y + 3], fill=P["leather_sh"])
    d.rectangle([cx + 4, sh_y - 1, cx + 10, sh_y + 3], fill=P["leather"])
    d.rectangle([cx + 4, sh_y + 2, cx + 10, sh_y + 3], fill=P["leather_sh"])
    d.point((cx - 7, sh_y), fill=P["buckle"])
    d.point((cx + 7, sh_y), fill=P["buckle"])

    d.rectangle([cx - 1, sh_y - 3, cx + 1, sh_y], fill=P["skin_sh"])

    # --- Head ---
    hx = head_x
    d.rectangle([hx - 4, head_cy - 4, hx + 4, head_cy + 4], fill=P["skin"])
    if head_dx <= 0:
        d.rectangle([hx + 2, head_cy - 1, hx + 4, head_cy + 4], fill=P["skin_sh"])
    else:
        d.rectangle([hx - 4, head_cy - 1, hx - 2, head_cy + 4], fill=P["skin_sh"])

    d.rectangle([hx - 5, head_cy - 9, hx + 5, head_cy - 3], fill=P["hair"])
    d.rectangle([hx - 6, head_cy - 6, hx - 4, head_cy + 2], fill=P["hair"])
    d.rectangle([hx + 4, head_cy - 6, hx + 6, head_cy + 1], fill=P["hair"])
    d.rectangle([hx - 4, head_cy - 11, hx - 2, head_cy - 8], fill=P["hair"])
    d.rectangle([hx, head_cy - 11, hx + 2, head_cy - 8], fill=P["hair"])
    d.point((hx - 2, head_cy - 9), fill=P["hair_hi"])
    d.point((hx + 2, head_cy - 9), fill=P["hair_hi"])
    d.point((hx + 1, head_cy - 10), fill=P["hair_rim"])

    # Asep's signature glasses
    d.rectangle([hx - 4, head_cy - 2, hx - 1, head_cy + 1], fill=P["glass_frame"])
    d.rectangle([hx + 1, head_cy - 2, hx + 4, head_cy + 1], fill=P["glass_frame"])
    d.rectangle([hx - 3, head_cy - 1, hx - 2, head_cy], fill=P["glass_lens"])
    d.rectangle([hx + 2, head_cy - 1, hx + 3, head_cy], fill=P["glass_lens"])
    d.line([(hx - 1, head_cy - 1), (hx + 1, head_cy - 1)], fill=P["glass_frame"], width=1)
    d.point((hx, head_cy + 3), fill=P["skin_sh"])


def _draw_front_surni_body(
    d: ImageDraw.ImageDraw,
    P: dict,
    torso_x: int,
    hip_y: int,
    sh_y: int,
    head_x: int,
    head_cy: int,
    head_dx: int,
    knees: list,
    weight_shift: int,
    flow: float,
    hip_drop: int,
) -> None:
    hx = head_x

    # Back hair trailing with the flow
    d.polygon(
        [
            (hx - 3, head_cy - 4),
            (hx - 1, head_cy + 1),
            (hx - 7 + flow, head_cy + 8),
            (hx - 11 + round(flow * 1.2), head_cy + 4),
            (hx - 8 + round(flow * 0.8), head_cy - 1),
        ],
        fill=P["hair"],
    )
    d.line([(hx - 4, head_cy - 2), (hx - 8 + flow, head_cy + 4)], fill=P["hair_hi"], width=1)

    # Selendang drape behind the shoulder
    d.polygon(
        [
            (torso_x - 6, sh_y + 1),
            (torso_x - 2, sh_y + 3),
            (torso_x - 8 + round(flow * 1.4), hip_y + 8),
            (torso_x - 13 + round(flow * 1.8), hip_y + 4),
            (torso_x - 9 + flow, hip_y - 1),
        ],
        fill=P["shawl"],
    )
    d.line(
        [(torso_x - 6, sh_y + 2), (torso_x - 12 + round(flow * 1.6), hip_y + 4)],
        fill=P["shawl_sh"],
        width=1,
    )

    # --- Legs (pinned ankles, knees bend on the dip) ---
    for _hipx, _hip_y, kneex, knee_y, anklex, ankle_y in knees:
        draw_poly_limb(d, (_hipx, hip_y + 3), (kneex, knee_y), 2.8, P["skin_sh"])
        draw_poly_limb(d, (kneex, knee_y), (anklex, ankle_y - 1), 2.6, P["skin"])
        d.rectangle(
            [int(round(anklex - 2)), ankle_y - 2, int(round(anklex + 2)), ankle_y],
            fill=P["gold_hi"],
        )
        d.point((int(round(anklex)), ankle_y), fill=P["gold"])

    # --- Bridal batik skirt ---
    skirt_flare = 2 if hip_drop >= 2 else (1 if hip_drop >= 1 else 0)
    hem_y = 58
    d.polygon(
        [
            (torso_x - 7, hip_y - 2),
            (torso_x + 7, hip_y - 2),
            (torso_x + 9 + skirt_flare, hem_y),
            (torso_x - 9 - skirt_flare + round(flow * 0.5), hem_y),
        ],
        fill=P["batik"],
    )
    d.line(
        [(torso_x - 7, hip_y), (torso_x - 9 - skirt_flare + round(flow * 0.5), hem_y - 1)],
        fill=P["batik_sh"],
        width=2,
    )
    d.line([(torso_x, hip_y), (torso_x, hem_y - 1)], fill=P["batik_sh"], width=1)
    d.line([(torso_x + 3, hip_y), (torso_x + 5, hem_y - 1)], fill=P["batik_hi"], width=1)
    d.line(
        [
            (torso_x - 9 - skirt_flare + round(flow * 0.5), hem_y - 1),
            (torso_x + 9 + skirt_flare, hem_y - 1),
        ],
        fill=P["gold"],
        width=1,
    )
    d.line([(torso_x - 8, hem_y - 2), (torso_x + 8, hem_y - 2)], fill=P["gold_hi"], width=1)
    for dx, dy in ((-4, 2), (-1, 3), (2, 2), (4, 4), (0, 5), (-3, 6), (2, 7), (-1, 9)):
        d.point((torso_x + dx, hip_y + dy), fill=P["gold_hi"])

    # --- Kebaya ---
    d.polygon(
        [(torso_x - 7, sh_y), (torso_x + 7, sh_y), (torso_x + 6, hip_y - 1), (torso_x - 6, hip_y - 1)],
        fill=P["kebaya"],
    )
    d.line([(torso_x - 6, sh_y + 1), (torso_x - 5, hip_y - 2)], fill=P["kebaya_sh"], width=1)
    d.line([(torso_x + 5, sh_y + 1), (torso_x + 4, hip_y - 2)], fill=P["kebaya_hi"], width=1)
    d.line([(torso_x, sh_y + 1), (torso_x, hip_y - 2)], fill=P["gold"], width=1)
    d.line([(torso_x - 6, hip_y - 1), (torso_x + 6, hip_y - 1)], fill=P["gold"], width=1)
    d.rectangle([torso_x - 2, sh_y + 3, torso_x + 2, sh_y + 5], fill=P["gold_hi"])
    d.point((torso_x, sh_y + 4), fill=P["kebaya_hi"])

    # Shawl collar
    d.rectangle([torso_x - 7, sh_y, torso_x + 7, sh_y + 3], fill=P["shawl"])
    d.line([(torso_x - 6, sh_y), (torso_x + 6, sh_y)], fill=P["shawl_hi"], width=1)
    d.line([(torso_x - 7, sh_y + 2), (torso_x + 6, sh_y + 4)], fill=P["shawl_sh"], width=1)

    d.rectangle([torso_x - 1, sh_y - 2, torso_x + 1, sh_y], fill=P["skin_sh"])

    # --- Head ---
    d.rectangle([hx - 4, head_cy - 4, hx + 4, head_cy + 4], fill=P["skin"])
    if head_dx <= 0:
        d.rectangle([hx + 2, head_cy - 1, hx + 4, head_cy + 3], fill=P["skin_sh"])
    else:
        d.rectangle([hx - 4, head_cy - 1, hx - 2, head_cy + 3], fill=P["skin_sh"])
    d.point((hx + 2, head_cy - 2), fill=P["skin_hi"])

    d.rectangle([hx - 3, head_cy - 1, hx - 2, head_cy], fill=P["outline"])
    d.rectangle([hx + 1, head_cy - 1, hx + 2, head_cy], fill=P["outline"])
    d.rectangle([hx - 4, head_cy + 1, hx - 3, head_cy + 2], fill=P["blush"])
    d.rectangle([hx + 3, head_cy + 1, hx + 4, head_cy + 2], fill=P["blush"])
    d.point((hx, head_cy + 3), fill=P["outline"])

    d.rectangle([hx - 5, head_cy - 9, hx + 5, head_cy - 3], fill=P["hair"])
    d.rectangle([hx - 6, head_cy - 6, hx - 4, head_cy + 2], fill=P["hair"])
    d.rectangle([hx + 4, head_cy - 6, hx + 6, head_cy + 1], fill=P["hair"])
    d.line([(hx - 3, head_cy - 8), (hx + 3, head_cy - 8)], fill=P["hair_hi"], width=1)
    d.rectangle([hx - 3, head_cy - 4, hx - 2, head_cy + 3], fill=P["hair"])
    d.rectangle([hx + 2, head_cy - 4, hx + 3, head_cy + 3], fill=P["hair"])
    d.point((hx - 3, head_cy - 2), fill=P["hair_hi"])

    d.rectangle([hx - 6, head_cy - 10, hx - 3, head_cy - 7], fill=P["gold"])
    d.point((hx - 5, head_cy - 10), fill=P["gold_hi"])
    d.point((hx - 4, head_cy - 9), fill=P["gold_hi"])
    d.point((hx - 6, head_cy - 6), fill=P["gold_hi"])


def render_front_character_frame(pose: dict) -> Image.Image:
    """Shared front-view rig: far arm -> torso -> near arm, ankles pinned.

    Keys in ``pose``: character, phase, weight_shift, hip_drop, head_dx,
    head_dy, lift_l, lift_r, flow.
    """
    character = pose.get("character", "asep")
    P = ASEP_PAL if character == "asep" else SURNI_PAL
    base = FRONT_RIG_BASE[character]

    weight = pose.get("weight_shift", 0)
    hip_drop = pose.get("hip_drop", 0)
    head_dx = pose.get("head_dx", 0)
    head_dy = pose.get("head_dy", 0)
    lift_l = pose.get("lift_l", 0)
    lift_r = pose.get("lift_r", 0)
    phase = pose.get("phase", 0.0)
    flow = pose.get("flow", 0.0)

    torso_x = 32 + weight
    hip_y = base["hip_y"] + hip_drop
    sh_y = base["sh_y"] + int(round(hip_drop * 0.7))
    head_cy = base["head_cy"] + int(round(hip_drop * 0.8)) + head_dy
    head_x = torso_x + head_dx

    ankle_spread = base["ankle_spread"]
    knees = []
    for side in (-1, 1):
        anklex = 32 + side * ankle_spread
        ankle_y = 61 - (lift_l if side < 0 else lift_r)
        hipx = torso_x + side * base["hip_half"]
        kneex = int(round(32 + side * (ankle_spread - 0.5 + hip_drop * 0.55)))
        knee_y = int(round((hip_y + ankle_y) * 0.5 + hip_drop * 0.25))
        knees.append((hipx, hip_y, kneex, knee_y, anklex, ankle_y))

    body = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    sleeve = P["tunic_hi"] if character == "asep" else P["kebaya_hi"]

    # Far arm (waving, viewer-right) -> torso -> near arm (nose pinch, viewer-left)
    sh_r = (torso_x + base["sh_half"], sh_y + 2)
    wave_wx = torso_x + 12 + int(round(2.0 * math.sin(phase)))
    wave_wy = head_cy - 1 + int(round(2.5 * math.sin(2 * phase)))
    wave_elbow = (sh_r[0] + 4, sh_r[1] - 4)
    _front_arm(
        d, sh_r, wave_elbow, (wave_wx, wave_wy), sleeve, P["skin"], P["skin_hi"], open_hand=True
    )

    if character == "asep":
        _draw_front_asep_body(
            d, P, torso_x, hip_y, sh_y, head_x, head_cy, head_dx, knees, weight
        )
    else:
        _draw_front_surni_body(
            d, P, torso_x, hip_y, sh_y, head_x, head_cy, head_dx, knees, weight, flow, hip_drop
        )

    sh_l = (torso_x - base["sh_half"], sh_y + 2)
    nose = (head_x, head_cy + 3)
    pinch_elbow = (sh_l[0] - 3, sh_l[1] - 1)
    _front_arm(
        d, sh_l, pinch_elbow, nose, sleeve, P["skin"], P["skin_hi"], open_hand=False
    )

    if character == "surni":
        # Selendang follow-through trailing the waving hand, 1-frame lag via flow
        trail = 3 + int(round(1.5 * math.sin(phase - 2 * math.pi / 16)))
        d.polygon(
            [
                (wave_wx - 1, wave_wy + 1),
                (wave_wx + 1, wave_wy + 1),
                (wave_wx + 2 + trail, wave_wy + 6),
                (wave_wx - 2 + trail, wave_wy + 5),
            ],
            fill=P["shawl"],
        )

    outlined = add_outline(body, P["outline"])
    return add_ground_shadow(outlined, 32 - 11, 32 + 11, 61)


def _scuba_pose(frame_idx: int, character: str) -> dict:
    """16-frame, 130 BPM 'Cat Scuba' choreography as rig pose params.

    Body sway + wave amplitude mirror smoothly (sinusoids), but the pinch hand
    always stays on the viewer-left and the waving hand on the viewer-right.
    """
    phase = 2.0 * math.pi * frame_idx / 16.0
    beat = 2.0 * math.pi * frame_idx / 4.0
    weight = int(round(2.0 * math.sin(phase)))
    hip_drop = max(0, int(round(1.0 + 1.5 * math.cos(beat))))
    return {
        "character": character,
        "phase": phase,
        "weight_shift": weight,
        "hip_drop": hip_drop,
        "head_dx": int(round(1.0 * math.cos(phase))),
        "head_dy": int(round(0.8 * math.cos(beat))),
        "lift_l": 1 if weight >= 2 else 0,
        "lift_r": 1 if weight <= -2 else 0,
        "flow": 2.0 * math.sin(phase - 2.0 * math.pi / 16.0),
    }


def render_asep_scuba_dance_frame(frame_idx: int) -> Image.Image:
    """Front-facing Asep doing the bouncy 'Cat Scuba / Juke Dance' loop."""
    return render_front_character_frame(_scuba_pose(frame_idx, "asep"))


def render_surni_scuba_dance_frame(frame_idx: int) -> Image.Image:
    """Front-facing Surni doing the bouncy 'Cat Scuba / Juke Dance' loop."""
    return render_front_character_frame(_scuba_pose(frame_idx, "surni"))


# ------------------------------------------------------------------ Cat Scuba Bubble (80x64, 16 frames)

CAT_BUBBLE_PAL = {
    "outline": (34, 32, 44, 255),
    "cloud": (255, 253, 248, 255),
    "cloud_sh": (220, 228, 240, 255),
    "fur": (95, 102, 114, 255),
    "fur_sh": (65, 70, 82, 255),
    "fur_hi": (138, 146, 160, 255),
    "white": (244, 241, 234, 255),
    "white_sh": (215, 209, 199, 255),
    "pink": (217, 164, 168, 255),
    "note_gold": (232, 184, 75, 255),
    "note_blue": (92, 104, 184, 255),
}


def _draw_pixel_note(d: ImageDraw.ImageDraw, x: int, y: int, color, double: bool = False) -> None:
    d.rectangle([x, y + 3, x + 2, y + 4], fill=color)
    d.line([(x + 2, y), (x + 2, y + 3)], fill=color, width=1)
    if double:
        d.rectangle([x + 4, y + 2, x + 6, y + 3], fill=color)
        d.line([(x + 6, y - 1), (x + 6, y + 2)], fill=color, width=1)
        d.line([(x + 2, y), (x + 6, y - 1)], fill=color, width=1)
    else:
        d.point((x + 3, y), fill=color)
        d.point((x + 4, y + 1), fill=color)


def render_cat_scuba_bubble_frame(frame_idx: int) -> Image.Image:
    """80x64 cloud thought bubble with a tiny grey-white kitten dancing in sync."""
    W, H = 80, 64
    P = CAT_BUBBLE_PAL
    phase = 2.0 * math.pi * frame_idx / 16.0
    beat = 2.0 * math.pi * frame_idx / 4.0

    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    # 1. Cloud silhouette from a single union mask -> one clean outline layer.
    mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(mask)
    for box in (
        (13, 12, 38, 34),
        (28, 6, 56, 32),
        (45, 12, 68, 34),
        (17, 22, 44, 42),
        (36, 22, 63, 42),
    ):
        md.ellipse(box, fill=255)
    md.ellipse([20, 30, 60, 43], fill=255)
    cloud = Image.new("RGBA", (W, H), P["cloud"])
    cloud.putalpha(mask)
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    sd.ellipse([20, 33, 60, 44], fill=P["cloud_sh"])
    shade = Image.composite(shade, Image.new("RGBA", (W, H), (0, 0, 0, 0)), mask)
    cloud.alpha_composite(shade)
    cloud = add_outline(cloud, P["outline"])
    img.alpha_composite(cloud)

    # 2. Two dotted trails pointing down toward Asep & Surni's heads.
    dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    for mx, my, sx, sy in ((24, 46, 21, 55), (56, 46, 59, 55)):
        dd.ellipse([mx - 3, my - 3, mx + 3, my + 3], fill=P["cloud"])
        dd.ellipse([sx - 2, sy - 2, sx + 2, sy + 2], fill=P["cloud"])
    dots = add_outline(dots, P["outline"])
    img.alpha_composite(dots)

    # 3. Tiny grey-and-white kitten bouncing on the beat.
    weight = int(round(2.0 * math.sin(phase)))
    dip = int(round(max(0, int(round(1.0 + 1.5 * math.cos(beat)))) * 0.6))
    sway = int(round(1.2 * math.sin(phase)))
    tilt = int(round(1.0 * math.sin(phase + math.pi / 2)))
    head_bob = int(round(0.6 * math.cos(beat)))
    lift_l = 1 if weight >= 2 else 0
    lift_r = 1 if weight <= -2 else 0

    cx = 40 + sway
    hip_y = 32 + dip
    sh_y = 25 + dip
    head_cy = 18 + dip + head_bob
    hx = cx + tilt

    cat = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    kd = ImageDraw.Draw(cat)

    for side in (-1, 1):
        stance = 4 if dip >= 1 else 3
        anklex = cx + side * stance
        ankley = 39 - (lift_l if side < 0 else lift_r)
        draw_poly_limb(kd, (cx + side * 2, hip_y), (anklex, ankley), 2.4, P["white"])
        kd.rectangle([anklex - 1, ankley - 1, anklex + 1, ankley + 1], fill=P["white"])

    kd.ellipse([cx - 6, sh_y - 1, cx + 6, hip_y + 4], fill=P["fur"])
    kd.ellipse([cx - 3, sh_y + 1, cx + 3, hip_y + 3], fill=P["white"])

    kd.ellipse([hx - 6, head_cy - 5, hx + 6, head_cy + 5], fill=P["white"])
    kd.chord([hx - 6, head_cy - 5, hx + 6, head_cy + 3], start=180, end=360, fill=P["fur"])
    kd.rectangle([hx - 6, head_cy - 2, hx - 3, head_cy + 1], fill=P["fur"])
    kd.rectangle([hx + 3, head_cy - 2, hx + 6, head_cy + 1], fill=P["fur"])
    kd.polygon(
        [(hx - 1, head_cy - 3), (hx + 1, head_cy - 3), (hx + 2, head_cy + 1), (hx - 2, head_cy + 1)],
        fill=P["white"],
    )

    kd.polygon([(hx - 6, head_cy - 2), (hx - 7, head_cy - 7), (hx - 2, head_cy - 4)], fill=P["fur"])
    kd.point((hx - 5, head_cy - 5), fill=P["pink"])
    kd.polygon([(hx + 6, head_cy - 2), (hx + 7, head_cy - 7), (hx + 2, head_cy - 4)], fill=P["fur"])
    kd.point((hx + 5, head_cy - 5), fill=P["pink"])

    kd.rectangle([hx - 3, head_cy, hx - 2, head_cy + 1], fill=P["outline"])
    kd.rectangle([hx + 2, head_cy, hx + 3, head_cy + 1], fill=P["outline"])
    kd.point((hx, head_cy + 2), fill=P["pink"])

    # Paws mirrored in sync with the beat (no role swap, just a cute wave).
    for side in (-1, 1):
        sh = (cx + side * 4, sh_y + 1)
        paw_lift = int(round(2.0 * math.sin(2 * phase + (0.0 if side > 0 else math.pi))))
        paw = (cx + side * (6 + int(round(1.5 * math.sin(phase)))), head_cy + 3 - paw_lift)
        elbow = (sh[0] + side * 2, sh[1] - 1)
        draw_poly_limb(kd, sh, elbow, 2.1, P["fur_hi"])
        draw_poly_limb(kd, elbow, paw, 1.9, P["white"])
        kd.rectangle([paw[0] - 1, paw[1] - 1, paw[0] + 1, paw[1] + 1], fill=P["white"])

    cat = add_outline(cat, P["outline"])
    img.alpha_composite(cat)

    # 4. Tiny floating pixel music notes (sinusoidal so the loop stays seamless).
    nd = ImageDraw.Draw(img)
    note_dy = int(round(1.3 * math.sin(phase)))
    note_dy2 = int(round(1.3 * math.sin(phase + math.pi)))
    _draw_pixel_note(nd, 17, 16 + note_dy, P["note_gold"], double=frame_idx < 8)
    _draw_pixel_note(nd, 58, 15 + note_dy2, P["note_blue"], double=frame_idx >= 8)

    return img

def build_npc_sheets():
    # 25. warga_idle (8 frames): Smooth breathing & iket/arm sway
    warga_seq = [(0, 0), (0, 0), (1, 0), (1, 1), (1, 1), (1, 0), (0, 0), (0, -1)]
    warga_frames = [render_warga_frame(b, s) for b, s in warga_seq]
    save_sheet("warga_idle", warga_frames)

    # 26. penjaga_idle (8 frames): High-detail guard breathing w/ pennant sway & blink
    penjaga_seq = [(0, 0, 0), (0, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0), (1, 0, 0), (0, 0, -1), (0, 0, 0)]
    penjaga_frames = [
        render_penjaga_frame(b, sh, {"sway": sw, "blink": i == 5})
        for i, (b, sh, sw) in enumerate(penjaga_seq)
    ]
    save_sheet("penjaga_idle", penjaga_frames)

    # 26b. penjaga_walk (8 frames): Palace Guard march for Ending C arrest
    guard_strides = [(-6, 6), (-4, 4), (-1, 1), (4, -4), (6, -6), (4, -4), (1, -1), (-4, 4)]
    penjaga_walk = []
    for i, (fl, bl) in enumerate(guard_strides):
        phase = (i / 8.0) * math.pi * 2
        bob = 1 if i in (1, 5) else 0
        penjaga_walk.append(render_penjaga_frame(bob, 0, {
            "march": True,
            "lean": 2,
            "fl_x": fl, "bl_x": bl,
            "ba_swing": round(math.sin(phase) * 3),
            "spear_tilt": math.sin(phase) * 4,
            "sway": round(1 + math.sin(phase * 2) * 1.2),
        }))
    save_sheet("penjaga_walk", penjaga_walk)

    # 26c. penjaga_grab (4 frames): Ending C arrest — free arm locked on Brama's shoulder
    save_sheet("penjaga_grab", [render_penjaga_grab_frame(i) for i in range(4)])

    # 27. pelayan_idle (8 frames): Polite keraton servant smooth breathing stance
    pelayan_seq = [(0, 0), (0, 0), (1, 0), (1, 1), (1, 1), (1, 0), (0, 0), (0, 0)]
    pelayan_frames = [render_pelayan_frame(b, s) for b, s in pelayan_seq]
    save_sheet("pelayan_idle", pelayan_frames)

    # 27a-27d. Bangsawan Nusantara wedding guests (Ending D witnesses)
    noble_idle_seq = [(0, 0), (0, 0), (1, 0), (1, 1), (1, 1), (1, 0), (0, 0), (0, -1)]
    save_sheet("bangsawan_pria_idle", [render_bangsawan_frame("pria", b, s) for b, s in noble_idle_seq])
    save_sheet("bangsawan_wanita_idle", [render_bangsawan_frame("wanita", b, s) for b, s in noble_idle_seq])
    noble_shock_seq = [
        (0.55, 1), (0.75, -1), (0.95, 1), (1.0, 0),
        (0.9, -1), (1.0, 1), (0.85, -1), (0.7, 0),
    ]
    save_sheet(
        "bangsawan_pria_shock",
        [render_bangsawan_frame("pria", i % 2, s, r) for i, (r, s) in enumerate(noble_shock_seq)],
    )
    save_sheet(
        "bangsawan_wanita_shock",
        [render_bangsawan_frame("wanita", i % 2, s, r) for i, (r, s) in enumerate(noble_shock_seq)],
    )

    # 28. asep_surni_reunion (10 frames, 96x64): Ending C True Happy Ending reunion embrace
    save_sheet("asep_surni_reunion", [render_asep_surni_reunion_frame(i) for i in range(10)])

    # 28b. asep_surni_dawn_romance (12 frames, 96x64): Teras Fajar "Hapus Jarak" choreography —
    # Surni closes the gap & reaches for Asep's hand, he answers, then a warm dawn embrace.
    save_sheet("asep_surni_dawn_romance", [render_asep_surni_dawn_romance_frame(i) for i in range(12)])
    # 28c. asep_surni_kiss (12 frames, 96x64): Ending C first-kiss hold loop after the embrace
    save_sheet("asep_surni_kiss", [render_asep_surni_kiss_frame(i) for i in range(12)])

    # 29. mutual_impale_clash (8 frames, 112x64): Ending B point-blank mutual impale
    save_sheet("mutual_impale_clash", [render_mutual_impale_clash_frame(i) for i in range(8)])


if __name__ == "__main__":
    build_asep_sheets()
    build_brama_sheets()
    build_surni_sheets()
    build_pengawal_elit_sheets()
    build_npc_sheets()
    validate_all()
    emit_battle_sheet_meta_ts()
    print("All 40+ upgraded fluid sprite sheets generated successfully!")
