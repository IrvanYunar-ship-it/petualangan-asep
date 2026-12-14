export type LocationId = 'alun_alun' | 'taman_istana' | 'koridor_istana' | 'balairung' | 'teras_fajar';

export type Direction = 'left' | 'right';

export type TimeOfDay = 'sore' | 'senja' | 'malam' | 'klimaks' | 'fajar';

export type CharacterVisualId =
  | 'asep'
  | 'surni'
  | 'raphael'
  | 'warga'
  | 'penjaga'
  | 'pelayan'
  | 'pengawal_elit';

export type GameMode =
  | 'title'
  | 'prolog'
  | 'explore'
  | 'dialogue'
  | 'battle'
  | 'ending'
  | 'epilogue';

export type EndingId = 'ending_a' | 'ending_b' | 'ending_c' | 'ending_d';

export type CustomSceneMode =
  | 'none'
  | 'ending_a_hill'
  | 'ending_a_hill_gaze'
  | 'ending_a_pan'
  | 'ending_b_tragedy'
  | 'ending_b_pan'
  | 'ending_c_pan';

export type BgmTrack =
  | 'none'
  | 'title'
  | 'alun_alun'
  | 'taman_istana'
  | 'koridor_istana'
  | 'koridor_skirmish'
  | 'battle'
  | 'battle_intense'
  | 'battle_phase3'
  | 'ending_a'
  | 'ending_b'
  | 'ending_b_requiem'
  | 'ending_c';

export type AmbientTrack =
  | 'none'
  | 'alun_alun'
  | 'taman_istana'
  | 'koridor_istana'
  | 'bukit_lonceng';

export type VoicePitch = 'asep' | 'surni' | 'raphael' | 'npc' | 'narrator';

export type DialogueSpeakerSide = 'left' | 'right' | 'center';

export type PortraitId =
  | 'asep_normal'
  | 'asep_sedih'
  | 'asep_tegas'
  | 'asep_terluka'
  | 'surni_lembut'
  | 'surni_sedih'
  | 'surni_cemas'
  | 'surni_menangis'
  | 'raphael_helm'
  | 'raphael_angkuh'
  | 'raphael_marah'
  | 'raphael_kalap'
  | 'npc_warga'
  | 'npc_penjaga'
  | 'npc_pelayan';

export type CgId =
  | 'prolog_bayangan'
  | 'taman_senja'
  | 'cutin_tekad'
  | 'cutin_helm_pecah'
  | 'cutin_mahkota_pecah'
  | 'surni_terluka'
  | 'raphael_berserk'
  | 'clash_split'
  | 'asep_lunge'
  | 'raphael_lunge'
  | 'mutual_impale'
  | 'ending_a'
  | 'ending_a_hug'
  | 'ending_b'
  | 'ending_c'
  | 'ending_c_arrest'
  | 'ending_c_embrace'
  | 'ending_c_romance'
  | 'ending_d_standoff'
  | 'ending_d_stomp'
  | 'ending_d_surni_cry';

export type SpritePose = 'idle' | 'walk1' | 'walk2' | 'unmasked';

export type BattleSheetId =
  | 'asep_idle_battle'
  | 'asep_explore_idle'
  | 'asep_explore_walk'
  | 'asep_draw'
  | 'asep_unarmed_idle'
  | 'asep_drop_golok'
  | 'asep_turn_shock'
  | 'asep_unarmed_walk'
  | 'asep_unarmed_pause'
  | 'asep_unarmed_walk_resolve'
  | 'asep_gaze_castle'
  | 'asep_hill_walk'
  | 'asep_hill_walk_front'
  | 'asep_wedding_guard'
  | 'asep_wedding_breach_slash'
  | 'asep_wedding_clash'
  | 'asep_wedding_rush'
  | 'asep_wedding_multipary'
  | 'asep_wedding_run_lower'
  | 'asep_wedding_run'
  | 'asep_wedding_turn_shock'
  | 'asep_wedding_death'
  | 'asep_sprint_swing'
  | 'asep_run'
  | 'asep_atk1'
  | 'asep_atk2'
  | 'asep_atk3'
  | 'asep_dash'
  | 'asep_parry'
  | 'asep_riposte'
  | 'asep_special'
  | 'asep_hurt'
  | 'asep_down'
  | 'asep_kneel'
  | 'asep_pickup_parry'
  | 'asep_p3_clash'
  | 'asep_p3_death'
  | 'asep_p3_idle'
  | 'asep_p3_critical_idle'
  | 'asep_p3_atk4'
  | 'asep_p3_followup'
  | 'asep_p3_ult_duka'
  | 'asep_skill_kilat'
  | 'asep_skill_wave'
  | 'asep_ult_surya'
  | 'raphael_p1_idle'
  | 'raphael_p1_walk'
  | 'raphael_p1_cleave'
  | 'raphael_p1_stagger'
  | 'raphael_p2_idle'
  | 'raphael_p2_walk'
  | 'raphael_p2_combo1'
  | 'raphael_p2_combo2'
  | 'raphael_p2_slam'
  | 'raphael_p2_lunge'
  | 'raphael_p2_stagger'
  | 'raphael_p2_enrage'
  | 'raphael_p2_down'
  | 'raphael_p3_pickup'
  | 'raphael_p3_leap'
  | 'raphael_p3_frenzy'
  | 'raphael_p3_death'
  | 'raphael_p3_idle'
  | 'raphael_p3_drag'
  | 'raphael_p3_slam_chain'
  | 'raphael_p3_desperation'
  | 'raphael_skill_crescent'
  | 'raphael_skill_eruption'
  | 'raphael_ult_eclipse'
  | 'raphael_unarmed_rise'
  | 'raphael_injured_walk'
  | 'raphael_surni_hug'
  | 'raphael_wedding_idle'
  | 'raphael_wedding_cleave'
  | 'raphael_wedding_clash'
  | 'raphael_wedding_arrogant'
  | 'raphael_wedding_crown_clash'
  | 'raphael_wedding_unmasked_idle'
  | 'raphael_wedding_frenzy'
  | 'raphael_wedding_rabid'
  | 'raphael_wedding_kneel_stagger'
  | 'raphael_wedding_kneel_turn'
  | 'raphael_wedding_ambush'
  | 'raphael_wedding_stomp'
  | 'surni_idle_battle'
  | 'surni_run'
  | 'surni_down'
  | 'surni_intercept'
  | 'surni_dying'
  | 'surni_kneel_cry'
  | 'surni_stand_cry'
  | 'surni_wedding_idle'
  | 'surni_wedding_run'
  | 'surni_wedding_scream'
  | 'surni_wedding_kneel_cry'
  | 'warga_idle'
  | 'penjaga_idle'
  | 'pelayan_idle'
  | 'bangsawan_pria_idle'
  | 'bangsawan_wanita_idle'
  | 'bangsawan_pria_shock'
  | 'bangsawan_wanita_shock'
  | 'pengawal_elit_idle'
  | 'pengawal_elit_windup'
  | 'pengawal_elit_thrust'
  | 'pengawal_elit_stagger'
  | 'pengawal_elit_down'
  | 'pengawal_elit_walk'
  | 'penjaga_walk'
  | 'asep_surni_reunion'
  | 'raphael_arrest_struggle'
  | 'raphael_arrest_escort'
  | 'asep_surni_dawn_romance'
  | 'asep_surni_kiss'
  | 'asep_scuba_dance'
  | 'surni_scuba_dance'
  | 'cat_scuba_bubble'
  | 'mutual_impale_clash';

export interface SpriteAnimFrame {
  sheet: BattleSheetId;
  frame: number;
  frameWidth: number;
  frameHeight: number;
}

export interface TelegraphGlint {
  color: string;
  intensity: number;
  offsetX: number;
  offsetY: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  interactPressed: boolean;
  interactHeld: boolean;
  attackPressed: boolean;
  /** True while the TEBAS input is physically held (keyboard or touch). */
  attackHeld: boolean;
  /** One-frame edge fired the moment the TEBAS input is released. */
  attackReleased: boolean;
  parryPressed: boolean;
  dashPressed: boolean;
  ultPressed: boolean;
}

export interface PortalDef {
  id: string;
  direction: Direction;
  xStart: number;
  xEnd: number;
  targetLocation: LocationId;
  targetSpawnX: number;
  targetFacing: Direction;
  label: string;
}

export interface NpcEntity {
  id: string;
  name: string;
  roleTitle: string;
  visual: CharacterVisualId;
  defaultPortrait: PortraitId;
  x: number;
  facing: Direction;
  previewNote: string;
  hidden?: boolean;
}

export type InteractivePropKind = 'poster' | 'lotus_pond' | 'sealed_letter';

export interface InteractiveProp {
  id: string;
  kind: InteractivePropKind;
  name: string;
  x: number;
  promptLabel?: string;
}

export interface LocationDef {
  id: LocationId;
  name: string;
  timeLabel: string;
  timeOfDay: TimeOfDay;
  worldWidth: number;
  groundY: number;
  spawnX: number;
  portals: PortalDef[];
  npcs: NpcEntity[];
  props?: InteractiveProp[];
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  facing: Direction;
  speed: number;
  walkCycle: number;
  idleTime: number;
  isMoving: boolean;
}

export interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

export interface StoryFlags {
  heardAlunRumor: boolean;
  spokeToPenjaga: boolean;
  talkedToSurni: boolean;
  confessedInGarden: boolean;
  spokeToPelayan: boolean;
  passedKoridorGuard: boolean;
  raphaelUnmasked: boolean;
  qteSuccessCount: number;
  inspectedPoster?: boolean;
  inspectedPond?: boolean;
  inspectedLetter?: boolean;
  endingDRoute?: boolean;
}

export interface DialogueChoice {
  id: string;
  text: string;
  sublabel?: string;
  onSelect?: () => void;
  nextLines?: DialogueLine[];
}

export interface DialogueLine {
  speaker: string;
  roleTitle?: string;
  portrait?: PortraitId;
  side?: DialogueSpeakerSide;
  voicePitch?: VoicePitch;
  text: string;
  choices?: DialogueChoice[];
  onEnter?: () => void;
  cgBackdrop?: CgId | 'clear';
}

export interface CutsceneActor {
  id: string;
  visual: CharacterVisualId;
  pose?: SpritePose;
  /** Optional horizontal battle sprite-sheet frame (falls back to `pose` if sheet not present). */
  anim?: SpriteAnimFrame;
  x: number;
  yOffset?: number;
  facing: Direction;
  alpha?: number;
  kneeling?: boolean;
  hidden?: boolean;
  /** Rotation (radians) around the feet; positive leans toward the facing direction. */
  lean?: number;
  /** Squash & stretch scale factors around the feet pivot. */
  scaleX?: number;
  scaleY?: number;
  /** Extra horizontal offset toward the facing direction (pixels). */
  shiftX?: number;
  /** 0..1 colour overlay used for hit flashes & telegraphs. */
  flash?: number;
  flashColor?: string;
  /** Draws a weapon glint telegraph instead of a static exclamation mark. */
  glint?: TelegraphGlint;
  /** Enables passive Dark Knight crimson-black smoke aura (Raphael Phase 2). */
  darkAura?: boolean;
  /** Enables Tekad Membara azure-gold aura (Asep 6s buff after Amarah Pengawal). */
  tekadAura?: boolean;
  /** Draws a red warning mark above the head (enemy attack telegraph). */
  alert?: boolean;
}

export interface SlashEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
  kind?: 'line' | 'arc';
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  startAngle?: number;
  endAngle?: number;
  coreColor?: string;
  facing?: number;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  grow: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ImpactRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

export interface GroundCrack {
  x: number;
  y: number;
  width: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface AfterimageGhost {
  visual: CharacterVisualId;
  pose: SpritePose;
  anim?: SpriteAnimFrame;
  x: number;
  yOffset: number;
  facing: Direction;
  lean: number;
  scaleX: number;
  scaleY: number;
  tint: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export type DroppedPropKind = 'helmet_shard' | 'raphael_sword' | 'asep_golok';

export interface DroppedProp {
  kind: DroppedPropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  bounced: boolean;
  groundY: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface BattleVfxState {
  texts: FloatingText[];
  active: boolean;
  flashAlpha: number;
  flashColor: string;
  /** 1-2 frame high-contrast impact flash on heavy clashes (Blasphemous style). */
  impactFlashFrames: number;
  impactFlashColor: string;
  sakugaInvertFrames?: number;
  speedlinesAlpha: number;
  letterboxAlpha: number;
  spotlightAlpha: number;
  spotlightX: number;
  slashes: SlashEffect[];
  sparks: SparkParticle[];
  dusts: DustParticle[];
  rings: ImpactRing[];
  groundCracks: GroundCrack[];
  afterimages: AfterimageGhost[];
  props: DroppedProp[];
  customScene: CustomSceneMode;
  actorOverrides: CutsceneActor[] | null;
  criticalPulse?: number;
  phase3Atmosphere?: boolean;
  endingAPanProgress?: number;
  endingBPanProgress?: number;
  endingCPanProgress?: number;
  endingBAsepX?: number;
  endingBSurniX?: number;
  endingBRaphaelX?: number;
  /** Ending A misty-hill choreography: 'walk' loops up the path, 'gaze' stops to look at the
   * distant palace while the wedding bell rings; 'accept'/'descend' are the two choice responses. */
  endingAHillMode?: 'walk' | 'gaze' | 'accept' | 'descend';
  /** Seconds elapsed inside the current 'accept'/'descend' response beat. */
  endingAHillResponseT?: number;
}
